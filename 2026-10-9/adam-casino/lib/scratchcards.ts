// Pure lodge-lottery scratch card model: no DOM, so it can be Monte-Carlo tested in Node.
// A card shows three foil panels, each printed with a fruit-machine symbol.
// Matching is the whole game: two of a kind pays at least the stake back (a
// third of the stated prize for symbols above it), three of a kind pays the
// stated prize in full. The moose is wild: it pairs with the better panel
// and completes a real pair to a triple; two wilds pay 2x the bet and three
// wilds pay exactly 3x the bet. One ticket in 3.48 wins by these rules, and
// one ticket in a thousand is cursed: it prints cherry, cherry and a third
// panel nobody asked for, and it pays nothing at all.

export const PANELS = 3;
export const CURSED_TICKETS = 1;
export const SCRATCH_OUTCOMES = 1000;
export const PAIR_MIN = 1;
export const WILD_WINS = { pair: 2, triple: 3 };

export type ScratchSymbol = { id: string; emoji: string; value: number; weight: number; wild?: boolean };

// Weights sum to exactly 100 and are solved so the delivered win chance is
// exactly 1 in 3.48 tickets. Every symbol is listed with its stated prize;
// the log is the consolation tier (its listed 0.32 pair and 0.96 triple sit
// below break-even by design), and the moose is the wild.
export const SYMBOLS: ScratchSymbol[] = [
  { id: "log", emoji: "🪵", value: 0.32, weight: 35.735484658 },
  { id: "cherry", emoji: "🍒", value: 1, weight: 30.569801167 },
  { id: "lemon", emoji: "🍋", value: 1.99, weight: 10.189933722 },
  { id: "bell", emoji: "🔔", value: 4.42, weight: 7.4726180630 },
  { id: "star", emoji: "⭐", value: 7.32, weight: 5.9780944504 },
  { id: "moose", emoji: "🫎", value: 0, weight: 2.7173156593, wild: true },
  { id: "acorn", emoji: "🌰", value: 16.25, weight: 4.3477050548 },
  { id: "seven", emoji: "7️⃣", value: 74.93, weight: 2.0379867445 },
  { id: "diamond", emoji: "💎", value: 314.5, weight: 0.95106048075 },
  // Never drawn; the cursed ticket prints it on the third panel.
  { id: "queen", emoji: "🤖", value: 0, weight: 0 },
];

const symbolIndex = new Map(SYMBOLS.map((symbol, index) => [symbol.id, index]));
export const WILD_INDEX = symbolIndex.get("moose") as number;
export const CHERRY_INDEX = symbolIndex.get("cherry") as number;
export const LOG_INDEX = symbolIndex.get("log") as number;
export const QUEEN_INDEX = symbolIndex.get("queen") as number;

export type ScratchRng = () => number;
export type ScratchCard = { cursed: boolean; panels: number[]; win: number };

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Draw one panel symbol index by weight. Zero-weight symbols are unreachable. */
export function drawPanel(rng: ScratchRng): number {
  let roll = rng() * 100;
  for (let index = 0; index < SYMBOLS.length; index += 1) {
    roll -= SYMBOLS[index].weight;
    if (roll < 0) return index;
  }
  return 0;
}

/** Wild-aware match payout for three panel indices. */
export function scratchCardWin(panels: number[]): number {
  const wilds = panels.filter((panel) => panel === WILD_INDEX).length;
  if (wilds === PANELS) return WILD_WINS.triple; // three wilds pay exactly 3x the bet
  let best = wilds === 2 ? WILD_WINS.pair : 0; // two wilds pair up for 2x
  for (const symbol of SYMBOLS) {
    if (symbol.wild) continue;
    const index = SYMBOLS.indexOf(symbol);
    const naturals = panels.filter((panel) => panel === index).length;
    if (naturals === 3) best = Math.max(best, round2(3 * symbol.value)); // natural triple
    else if (naturals === 2 && wilds >= 1) best = Math.max(best, round2(3 * symbol.value)); // the moose completes the pair
    else if (naturals === 2) {
      // natural pair: the equal-bet floor applies, except the log consolation tier
      const pair = symbol.id === "log" ? symbol.value : Math.max(symbol.value, PAIR_MIN);
      best = Math.max(best, round2(pair));
    }
    // a lone moose beside unmatched panels does nothing
  }
  return round2(best);
}

/** Human description of a card's match, for the settlement message. */
export function scratchMatchLabel(panels: number[]): string {
  const plurals: Record<string, string> = { cherry: "cherries", moose: "moose" };
  const label = (id: string) => plurals[id] ?? `${id}s`;
  const wilds = panels.filter((panel) => panel === WILD_INDEX).length;
  if (wilds === PANELS) return "three wilds";
  for (const symbol of SYMBOLS) {
    if (symbol.wild) continue;
    const naturals = panels.filter((panel) => panel === SYMBOLS.indexOf(symbol)).length;
    if (naturals === 3) return `three ${label(symbol.id)}`;
    if (naturals === 2 && wilds >= 1) return `three ${label(symbol.id)} (the moose joined)`;
    if (naturals === 2) return `a pair of ${label(symbol.id)}`;
    if (naturals === 1 && wilds >= 2) return "a pair of wilds";
  }
  return "no match";
}

/** Draw a full card. Cursed tickets are replaced by cherry, cherry, the queen — and win nothing. */
export function drawCard(rng: ScratchRng): ScratchCard {
  if (rng() < CURSED_TICKETS / SCRATCH_OUTCOMES) {
    return { cursed: true, panels: [CHERRY_INDEX, CHERRY_INDEX, QUEEN_INDEX], win: 0 };
  }
  const panels = [drawPanel(rng), drawPanel(rng), drawPanel(rng)];
  return { cursed: false, panels, win: scratchCardWin(panels) };
}

/**
 * Exact expected return per stake, enumerated over every panel combination
 * with the wild rules, then the cursed ticket knocks a thousandth off.
 */
export function scratchRTP(): number {
  const totalWeight = SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);
  let expected = 0;
  for (const a of SYMBOLS) {
    for (const b of SYMBOLS) {
      for (const c of SYMBOLS) {
        const weight = (a.weight * b.weight * c.weight) / totalWeight ** 3;
        if (weight === 0) continue;
        expected += weight * scratchCardWin([SYMBOLS.indexOf(a), SYMBOLS.indexOf(b), SYMBOLS.indexOf(c)]);
      }
    }
  }
  return (1 - CURSED_TICKETS / SCRATCH_OUTCOMES) * expected;
}

/** Share of tickets that pay at least the stake back (the "win" in the 1-in-3.48 odds). */
export function winFraction(): number {
  const totalWeight = SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);
  let winning = 0;
  for (const a of SYMBOLS) {
    for (const b of SYMBOLS) {
      for (const c of SYMBOLS) {
        const weight = (a.weight * b.weight * c.weight) / totalWeight ** 3;
        if (weight === 0) continue;
        if (scratchCardWin([SYMBOLS.indexOf(a), SYMBOLS.indexOf(b), SYMBOLS.indexOf(c)]) >= 1) winning += weight;
      }
    }
  }
  return (1 - CURSED_TICKETS / SCRATCH_OUTCOMES) * winning;
}

/** Largest possible casino cover: a diamond triple. */
export function maximumScratchPayout(stake: number): number {
  const top = SYMBOLS.filter((symbol) => !symbol.wild).reduce((max, symbol) => Math.max(max, symbol.value), 0);
  return round2(stake * PANELS * top);
}

/** What a pair of a symbol pays (mirrors scratchCardWin: the floor applies to listed symbols, the log is the consolation tier). */
export function pairPayout(symbol: ScratchSymbol): number {
  if (symbol.wild) return WILD_WINS.pair;
  if (symbol.id === "log") return round2(symbol.value);
  return symbol.value > 0 ? round2(Math.max(symbol.value, PAIR_MIN)) : 0;
}

/** What three of a symbol pay (three wilds pay their fixed 3x tier). */
export function triplePayout(symbol: ScratchSymbol): number {
  if (symbol.wild) return WILD_WINS.triple;
  return round2(3 * symbol.value);
}
