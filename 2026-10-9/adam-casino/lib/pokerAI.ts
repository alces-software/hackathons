import {
  comparePokerScores,
  evaluatePokerHand,
  POKER_DECKS,
  type PokerCard,
  type PokerMove,
  type PokerTable,
  pokerPot,
  pokerToCall,
} from "./pokerCore.ts";

export type Rng = () => number;

const SIMULATIONS = 220;

// Rough heads-up starter strength (Chen-style score). Ten or more means play hard; below
// about three is throwaway even heads-up.
export function preflopStrength(hole: PokerCard[]): number {
  const [a, b] = hole;
  if (!a || !b) return 0;
  const cardValue = (rank: number) => (rank === 14 ? 10 : rank === 13 ? 8 : rank === 12 ? 7 : rank === 11 ? 6 : rank / 2);
  if (a.rank === b.rank) return Math.min(20, Math.max(5, cardValue(a.rank) * 2));
  const high = Math.max(a.rank, b.rank);
  const low = Math.min(a.rank, b.rank);
  let score = cardValue(high);
  if (a.suit === b.suit) score += 2;
  const gap = high - low - 1;
  if (gap === 1) score -= 1;
  else if (gap === 2) score -= 2;
  else if (gap === 3) score -= 4;
  else if (gap >= 4) score -= 5;
  if (gap <= 1 && high < 12) score += 1;
  return Math.ceil(score);
}

// The bank only knows its own hole cards and the board: the unknown pool is a fresh ten-deck
// multiset with every known card removed, sampled without replacement per simulation.
export function equityFor(table: PokerTable, seatIndex: number, rng: Rng, simulations = SIMULATIONS): number {
  const seat = table.seats[seatIndex];
  const hole = seat.hole;
  if (hole.length < 2) return 0.5;
  const suitsInDeck = 4;
  const counts = new Array<number>(52).fill(POKER_DECKS);
  const forget = (cards: PokerCard[]) => cards.forEach((card) => { counts[card.id % 52] -= 1; });
  forget(hole);
  forget(table.board);
  const pool: number[] = [];
  counts.forEach((count, withinDeck) => {
    for (let copy = 0; copy < count; copy += 1) pool.push(withinDeck);
  });
  const boardNeeded = 5 - table.board.length;
  const sampleSize = 2 + boardNeeded;
  const suitOrder: PokerCard["suit"][] = ["spades", "hearts", "diamonds", "clubs"];
  const toCard = (withinDeck: number): PokerCard => ({ id: withinDeck, rank: 2 + (withinDeck % 13), suit: suitOrder[Math.floor(withinDeck / 13)] });

  let score = 0;
  for (let simulation = 0; simulation < simulations; simulation += 1) {
    for (let pick = 0; pick < sampleSize; pick += 1) {
      const swap = pick + Math.floor(rng() * (pool.length - pick));
      [pool[pick], pool[swap]] = [pool[swap], pool[pick]];
    }
    const drawn = pool.slice(0, sampleSize).map(toCard);
    const myHole = [...hole];
    const opponentHole = drawn.slice(0, 2);
    const fullBoard = [...table.board, ...drawn.slice(2)];
    const mine = evaluatePokerHand([...myHole, ...fullBoard]);
    const theirs = evaluatePokerHand([...opponentHole, ...fullBoard]);
    const order = comparePokerScores(mine, theirs);
    if (order === "win") score += 1;
    else if (order === "tie") score += 0.5;
  }
  return score / simulations;
}

// The Bank plays the same two-player rules the table uses: single blind, fixed bet sizing.
export function bankDecide(table: PokerTable, seatId: string, rng: Rng = Math.random): PokerMove {
  const index = table.seats.findIndex((seat) => seat.id === seatId);
  if (index < 0 || table.turnIndex !== index) throw new Error("The Bank cannot act right now.");
  const seat = table.seats[index];
  const toCall = pokerToCall(table, seat);
  const pot = pokerPot(table);
  const blind = table.blind;

  if (table.stage === "preflop") {
    const strength = preflopStrength(seat.hole);
    if (toCall <= 0) {
      if (strength >= 9 && rng() < 0.75) return { type: "raise" };
      if (strength >= 6 && rng() < 0.3) return { type: "raise" };
      return { type: "check" };
    }
    const potOdds = toCall / (pot + toCall);
    const equity = Math.min(0.92, 0.33 + strength * 0.028 + (strength >= 10 ? 0.1 : 0));
    if (strength >= 10) return { type: "raise" };
    if (equity >= potOdds + 0.15 && rng() < 0.5 && toCall <= blind * 3) return { type: "raise" };
    if (toCall > seat.stack * 0.6 && strength < 9) return { type: "fold" };
    if (equity >= potOdds - 0.02) return { type: "call" };
    return { type: "fold" };
  }

  const equity = equityFor(table, index, rng);
  if (toCall <= 0) {
    if (equity > 0.62) return { type: "bet" };
    if (equity > 0.38 && rng() < 0.15) return { type: "bet" }; // the occasional semi-bluff
    return { type: "check" };
  }
  const potOdds = toCall / (pot + toCall);
  if (equity > 0.75 && rng() < 0.6) return { type: "raise" };
  if (equity > 0.6 && rng() < 0.25) return { type: "raise" };
  if (equity < potOdds - 0.04) {
    if (toCall <= blind && equity > potOdds - 0.12 && rng() < 0.3) return { type: "call" };
    return { type: "fold" };
  }
  return { type: "call" };
}
