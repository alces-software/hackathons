// The Daily Gauntlet — one brutally hard casino-game variant per calendar day (UTC),
// one attempt per player per day (win or lose burns the attempt).
// This module is pure and client-safe: day keys, the roster, the player/day seeded
// PRNG, and the four game engines. Anything touching node:fs or node:crypto lives
// in lib/dailyStore.ts and the API route.

export type DailyVariant = "minesweeper" | "blackjack" | "roulette" | "memory";

export type DailyVariantInfo = {
  id: DailyVariant;
  name: string;
  kicker: string;
  payout: number; // multiple of stake paid clean on a win
  houseLine: string;
  rules: string[];
};

export const DAILY_STAKE_MIN = 1;
export const DAILY_STAKE_MAX = 50;

/** The four daily gauntlet variants — payout reflects how brutal each run is. */
export const DAILY_VARIANTS: DailyVariantInfo[] = [
  {
    id: "minesweeper",
    name: "Minefield Black",
    kicker: "Minesweeper variant",
    payout: 43,
    houseLine: "Clear 24 gems on a 7×7 field hiding 10 mines — with three lives and no cash-out.",
    rules: [
      "A 7×7 field hides 10 mines beneath 49 tiles.",
      "Clear 24 gems before your third mine to take the 43× payout.",
      "Two mines just hurt and burn a life out; the third mine ends the run.",
    ],
  },
  {
    id: "blackjack",
    name: "Twenty-One Noir",
    kicker: "Blackjack variant",
    payout: 10,
    houseLine: "The house deals you two cards — only a third card building exactly 21 pays.",
    rules: [
      "Six-deck shoe: two cards dealt face up, then you call for the third — one shot only.",
      "Exactly 21 across the three cards pays the full ladder; bust or fall short and the stake is gone.",
      "Aces count 11 first and re-count as 1 when the total would bust. No naturals, no side bets.",
    ],
  },
  {
    id: "roulette",
    name: "Single Zero Gauntlet",
    kicker: "Roulette variant",
    payout: 32,
    houseLine: "Chain five winning spins on one even-money bet — a single loss kills the run.",
    rules: [
      "Single-zero wheel: 37 pockets, no double zero, one losing pocket.",
      "Pick red, black, odd, even, low or high and chain five winning spins on it.",
      "You may switch bets between spins — the chain survives only winning outcomes.",
    ],
  },
  {
    id: "memory",
    name: "Lodge Recall",
    kicker: "Memory variant",
    payout: 13,
    houseLine: "Clear 12 pairs inside 26 moves while the deck quietly reshuffles.",
    rules: [
      "12 pairs (24 cards) dealt face-down; a move flips two cards.",
      "Matched pairs stay up; every mismatch burns a move from the 26-move budget.",
      "After every third matched pair the remaining face-down cards swap positions.",
    ],
  },
];

const variantIds = DAILY_VARIANTS.map((variant) => variant.id);
export const DAILY_VARIANT_IDS: DailyVariant[] = variantIds;

/** Rotation order through the roster — day-of-epoch picks an index from this list. */
const DAILY_ROTATION: DailyVariant[] = ["blackjack", "memory", "roulette", "minesweeper", "blackjack", "roulette", "minesweeper"];

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

/** UTC calendar day key (YYYY-MM-DD) for a given date — the gauntlet flips at midnight UTC. */
export function currentDayKey(now = new Date()): string {
  const year = now.getUTCFullYear();

  const month = `${now.getUTCMonth() + 1}`.padStart(2, "0");

  const date = `${now.getUTCDate()}`.padStart(2, "0");
  return `${year}-${month}-${date}`;
}

export function isDayKey(key: string): boolean {
  return dayPattern.test(key);
}

/**
 * Deterministic seed text for a player's attempt: the same day + username always
 * deal the identical board, and one player's board reveals nothing about another's.
 */
export function seedTextFor(day: string, username: string): string {
  let primary = 5381;
  let secondary = 52711;
  const text = `gauntlet:${day}:${username}`;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    primary = ((primary << 5) + primary + code) | 0;
    secondary = ((secondary << 5) + secondary + code + 0x9e3779b9) | 0;
  }
  return `${(primary >>> 0).toString(36)}-${(secondary >>> 0).toString(36)}`;
}

/** mulberry32 PRNG seeded from the deterministic seed text — reproducible boards. */
export function rngFromSeedText(seedText: string): () => number {
  let a = 0;
  for (let index = 0; index < seedText.length; index += 1) {
    a = ((a << 5) + a + seedText.charCodeAt(index)) | 0;
  }
  a >>>= 0;
  if (a === 0) a = 0x9e3779b9;
  return function next(): number {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The deterministic variant selection: day-of-epoch rotates through DAILY_ROTATION. */
export function variantForDay(day: string): DailyVariantInfo {
  const dayNumber = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
  const rotationId = DAILY_ROTATION[((dayNumber % DAILY_ROTATION.length) + DAILY_ROTATION.length) % DAILY_ROTATION.length];
  const picked = DAILY_VARIANTS.find((variant) => variant.id === rotationId);
  if (!picked) throw new Error(`Daily roster is missing ${rotationId}.`);
  return picked;
}
/** The largest single payout any variant can produce — the casino reserves against this. */
export const DAILY_MAX_PAYOUT = Math.max(...DAILY_VARIANTS.map((variant) => variant.payout));

// ---------------------------------------------------------------------------
// Game state — serialisable, server-authoritative. The API route stores the state
// in the daily ledger; the client only ever sees redacted projections.
// ---------------------------------------------------------------------------

export type DailyCard = { rank: string; value: number; suit: string };

export type DailyStatus = "playing" | "won" | "lost";

export type MinesState = {
  kind: "minesweeper";
  status: DailyStatus;
  lives: number;
  mines: number[]; // board positions hiding mines
  revealed: number[]; // gem positions in reveal order
  mineHits: number[]; // positions that cost a life (client feedback)
};

export type BlackjackState = {
  kind: "blackjack";
  status: DailyStatus;
  hand: DailyCard[]; // two dealt cards, then the drawn third
  drawn: boolean;
};

export type RouletteSpin = { bet: RouletteBet; pocket: number; won: boolean };

export type RouletteBet = "red" | "black" | "odd" | "even" | "low" | "high";

export type RouletteState = {
  kind: "roulette";
  status: DailyStatus;
  chain: number; // winning spins so far, 0..5
  spins: RouletteSpin[];
};

export type MemoryState = {
  kind: "memory";
  status: DailyStatus;
  layout: number[]; // position -> pair id (0..11), each id twice
  matched: boolean[]; // matched positions stay face-up
  matchedPairs: number;
  movesLeft: number;
  pending: number | null; // first flipped card awaiting its partner
  shuffled: boolean; // set on the move that reshuffled the face-down cards
};

export type DailyState = MinesState | BlackjackState | RouletteState | MemoryState;

export type DailyMove =
  | { kind: "reveal"; position: number }
  | { kind: "hit" }
  | { kind: "spin"; bet: RouletteBet }
  | { kind: "flip"; position: number };

export type DailyApplyResult = {
  state: DailyState;
  done: boolean;
  win: boolean;
};

const ROULETTE_BETS: RouletteBet[] = ["red", "black", "odd", "even", "low", "high"];

const SUITS = ["♠", "♥", "♦", "♣"];

/** A 6-deck shoe reduced to ranks: 24 aces, 96 ten-valued, 192 pips (2-9). */
function drawCard(rng: () => number): DailyCard {
  const slot = Math.floor(rng() * 312);
  const suit = SUITS[Math.floor(rng() * 4)];
  if (slot < 24) return { rank: "A", value: 11, suit };
  if (slot < 120) return { rank: ["10", "J", "Q", "K"][Math.floor((slot - 24) / 24)], value: 10, suit };
  const pip = 2 + Math.floor((slot - 120) / 24);
  return { rank: `${pip}`, value: pip, suit };
}

/** Best total with aces falling from 11 to 1 as needed. */
function handTotal(hand: DailyCard[]): number {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    total += card.value;
    if (card.rank === "A") aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function shuffledPositions(count: number, rng: () => number): number[] {
  const positions = Array.from({ length: count }, (_, index) => index);
  for (let index = count - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [positions[index], positions[swap]] = [positions[swap], positions[index]];
  }
  return positions;
}

export const MINES_BOARD_TILES = 49;
export const MINES_MINE_COUNT = 10;
export const MINES_GEM_COUNT = MINES_BOARD_TILES - MINES_MINE_COUNT;
export const MINES_GEM_TARGET = 24; // gems to clear for the win — matches the 43× payout calibration
export const MINES_LIVES = 3;

export const BLACKJACK_TARGET = 21; // exactly 21 built from exactly three cards

export const ROULETTE_CHAIN_LENGTH = 5;
export const ROULETTE_POCKETS = 37; // 0..36 single zero

export const MEMORY_PAIRS = 12;
export const MEMORY_CARDS = MEMORY_PAIRS * 2;
export const MEMORY_MOVE_BUDGET = 26;
export const MEMORY_RESHUFFLE_EVERY = 3;

/** Deal a fresh attempt state for the variant — the rng stream is deterministic. */
export function createDailyState(variantId: DailyVariant, rng: () => number): DailyState {
  if (variantId === "minesweeper") {
    const order = shuffledPositions(MINES_BOARD_TILES, rng);
    const mines = order.slice(0, MINES_MINE_COUNT);
    return { kind: "minesweeper", status: "playing", lives: MINES_LIVES, mines, revealed: [], mineHits: [] };
  }
  if (variantId === "blackjack") {
    const hand = [drawCard(rng), drawCard(rng)];
    return { kind: "blackjack", status: "playing", hand, drawn: false };
  }
  if (variantId === "roulette") {
    return { kind: "roulette", status: "playing", chain: 0, spins: [] };
  }
  const layout = shuffledPositions(MEMORY_CARDS, rng).map((position) => position % MEMORY_PAIRS);
  return {
    kind: "memory",
    status: "playing",
    layout,
    matched: Array(MEMORY_CARDS).fill(false),
    matchedPairs: 0,
    movesLeft: MEMORY_MOVE_BUDGET,
    pending: null,
    shuffled: false,
  };
}

function applyMinesMove(state: MinesState, move: DailyMove): DailyApplyResult {
  if (move.kind !== "reveal") throw new Error("This gauntlet takes a tile to reveal.");
  if (state.status !== "playing") throw new Error("This attempt is already settled.");
  if (!Number.isInteger(move.position) || move.position < 0 || move.position >= MINES_BOARD_TILES) {
    throw new Error("Pick a tile on the 7×7 field.");
  }
  if (state.revealed.includes(move.position)) throw new Error("That tile is already revealed.");
  if (state.mines.includes(move.position)) {
    const lives = state.lives - 1;
    const mineHits = [...state.mineHits, move.position];
    if (lives <= 0) return { state: { ...state, lives: 0, mineHits, status: "lost" }, done: true, win: false };
    return { state: { ...state, lives, mineHits }, done: false, win: false };
  }
  const revealed = [...state.revealed, move.position];
  if (revealed.length === MINES_GEM_TARGET) return { state: { ...state, revealed, status: "won" }, done: true, win: true };
  return { state: { ...state, revealed }, done: false, win: false };
}

function applyBlackjackMove(state: BlackjackState, move: DailyMove, rng: () => number): DailyApplyResult {
  if (move.kind !== "hit") throw new Error("This gauntlet takes the third-card decision.");
  if (state.status !== "playing") throw new Error("This attempt is already settled.");
  if (state.drawn) throw new Error("The third card has already been drawn.");
  const hand = [...state.hand, drawCard(rng)];
  const total = handTotal(hand);
  return {
    state: { kind: "blackjack", status: total === BLACKJACK_TARGET ? "won" : "lost", hand, drawn: true },
    done: true,
    win: total === BLACKJACK_TARGET,
  };
}

function applyRouletteMove(state: RouletteState, move: DailyMove, rng: () => number): DailyApplyResult {
  if (move.kind !== "spin") throw new Error("This gauntlet takes an even-money bet to spin.");
  if (state.status !== "playing") throw new Error("This attempt is already settled.");
  if (!ROULETTE_BETS.includes(move.bet)) throw new Error("Bet red, black, odd, even, low or high.");
  const pocket = Math.floor(rng() * ROULETTE_POCKETS);
  const won = pocket !== 0 && betWins(move.bet, pocket);
  const spins = [...state.spins, { bet: move.bet, pocket, won }];
  if (!won) return { state: { ...state, spins, status: "lost" }, done: true, win: false };
  const chain = state.chain + 1;
  if (chain === ROULETTE_CHAIN_LENGTH) return { state: { ...state, spins, chain, status: "won" }, done: true, win: true };
  return { state: { ...state, spins, chain }, done: false, win: false };
}

function betWins(bet: RouletteBet, pocket: number): boolean {
  if (bet === "red") return RED_POCKETS.has(pocket);
  if (bet === "black") return !RED_POCKETS.has(pocket);
  if (bet === "odd") return pocket % 2 === 1;
  if (bet === "even") return pocket % 2 === 0;
  if (bet === "low") return pocket >= 1 && pocket <= 18;
  return pocket >= 19; // high
}

const RED_POCKETS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function applyMemoryMove(state: MemoryState, move: DailyMove, rng: () => number): DailyApplyResult {
  if (move.kind !== "flip") throw new Error("This gauntlet takes a card to flip.");
  if (state.status !== "playing") throw new Error("This attempt is already settled.");
  if (!Number.isInteger(move.position) || move.position < 0 || move.position >= MEMORY_CARDS) {
    throw new Error("Pick a card on the table.");
  }
  if (state.matched[move.position]) throw new Error("That pair is already matched.");
  if (state.pending === move.position) throw new Error("That card is already face up.");
  if (state.movesLeft <= 0) return { state: { ...state, status: "lost" }, done: true, win: false };

  if (state.pending === null) {
    return { state: { ...state, pending: move.position }, done: false, win: false };
  }

  const movesLeft = state.movesLeft - 1;
  const first = state.layout[state.pending];
  const second = state.layout[move.position];
  if (first !== second) {
    if (movesLeft <= 0) return { state: { ...state, movesLeft: 0, pending: null, status: "lost" }, done: true, win: false };
    return { state: { ...state, movesLeft, pending: null, shuffled: false }, done: false, win: false };
  }

  const matched = [...state.matched];
  matched[state.pending] = true;
  matched[move.position] = true;
  const matchedPairs = state.matchedPairs + 1;
  if (matchedPairs === MEMORY_PAIRS) {
    return { state: { ...state, matched, matchedPairs, movesLeft, pending: null, status: "won" }, done: true, win: true };
  }
  if (matchedPairs % MEMORY_RESHUFFLE_EVERY === 0) {
    // The remaining face-down cards quietly swap places.
    const faceDown = matched.map((isMatched, position) => (isMatched ? -1 : position)).filter((position) => position >= 0);
    const layout = [...state.layout];
    const ids = faceDown.map((position) => layout[position]);
    for (let index = ids.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(rng() * (index + 1));
      [ids[index], ids[swap]] = [ids[swap], ids[index]];
    }
    faceDown.forEach((position, index) => {
      layout[position] = ids[index];
    });
    if (movesLeft <= 0) return { state: { ...state, layout, matched, matchedPairs, movesLeft: 0, pending: null, shuffled: true, status: "lost" }, done: true, win: false };
    return { state: { ...state, layout, matched, matchedPairs, movesLeft, pending: null, shuffled: true }, done: false, win: false };
  }
  if (movesLeft <= 0) return { state: { ...state, matched, matchedPairs, movesLeft: 0, pending: null, status: "lost" }, done: true, win: false };
  return { state: { ...state, matched, matchedPairs, movesLeft, pending: null, shuffled: false }, done: false, win: false };
}

export function applyDailyMove(state: DailyState, move: DailyMove, rng: () => number): DailyApplyResult {
  if (state.kind === "minesweeper") return applyMinesMove(state, move);
  if (state.kind === "blackjack") return applyBlackjackMove(state, move, rng);
  if (state.kind === "roulette") return applyRouletteMove(state, move, rng);
  return applyMemoryMove(state, move, rng);
}

// ---------------------------------------------------------------------------
// Deterministic continuity — the server replays the same seed stream across every
// request. The tracker counts draws so a partially-played attempt resumes at the
// exact stream position it paused at.
// ---------------------------------------------------------------------------

export type TrackedRng = {
  rng: () => number;
  calls(): number;
};

/** Wrap a base rng and count how many numbers it has produced. */
export function trackedRng(base: () => number): TrackedRng {
  let count = 0;
  return {
    rng: () => {
      count += 1;
      return base();
    },
    calls: () => count,
  };
}

/** Skip the first `calls` draws of a stream — resumes a saved attempt exactly. */
export function skipRngCalls(base: () => number, calls: number): () => number {
  for (let index = 0; index < calls; index += 1) base();
  return base;
}

// ---------------------------------------------------------------------------
// Redacted client views — the raw state (mines list, memory layout) never leaves
// the server. These projections are safe to send over the wire.
// ---------------------------------------------------------------------------

export type MinesView = {
  kind: "minesweeper";
  status: DailyStatus;
  lives: number;
  revealed: number[];
  mineHits: number[];
  boardTiles: number;
  mineCount: number;
  gemTarget: number;
};

export type BlackjackView = {
  kind: "blackjack";
  status: DailyStatus;
  hand: DailyCard[];
  drawn: boolean;
  total: number;
};

export type RouletteView = {
  kind: "roulette";
  status: DailyStatus;
  chain: number;
  spins: RouletteSpin[];
  chainLength: number;
};

export type MemoryView = {
  kind: "memory";
  status: DailyStatus;
  matched: boolean[];
  pending: number | null;
  /** Pair id for positions currently face up: matched cards (id) or the pending card. Null for face-down. */
  faceUp: Record<number, number>;
  matchedPairs: number;
  movesLeft: number;
  shuffled: boolean;
  pairCount: number;
};

export type DailyView = MinesView | BlackjackView | RouletteView | MemoryView;

/** Project a server state into its client-safe view. */
export function dailyView(state: DailyState): DailyView {
  if (state.kind === "minesweeper") {
    return {
      kind: "minesweeper",
      status: state.status,
      lives: state.lives,
      revealed: [...state.revealed],
      mineHits: [...state.mineHits],
      boardTiles: MINES_BOARD_TILES,
      mineCount: MINES_MINE_COUNT,
      gemTarget: MINES_GEM_TARGET,
    };
  }
  if (state.kind === "blackjack") {
    return {
      kind: "blackjack",
      status: state.status,
      hand: state.hand.map((card) => ({ ...card })),
      drawn: state.drawn,
      total: handTotal(state.hand),
    };
  }
  if (state.kind === "roulette") {
    return {
      kind: "roulette",
      status: state.status,
      chain: state.chain,
      spins: state.spins.map((spin) => ({ ...spin })),
      chainLength: ROULETTE_CHAIN_LENGTH,
    };
  }
  const faceUp: Record<number, number> = {};
  for (let position = 0; position < MEMORY_CARDS; position += 1) {
    if (state.matched[position] || position === state.pending) {
      faceUp[position] = state.layout[position];
    }
  }
  return {
    kind: "memory",
    status: state.status,
    matched: [...state.matched],
    pending: state.pending,
    faceUp,
    matchedPairs: state.matchedPairs,
    movesLeft: state.movesLeft,
    shuffled: state.shuffled,
    pairCount: MEMORY_PAIRS,
  };
}