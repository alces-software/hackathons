import {
  applyPokerMove,
  createPokerTable,
  normalizePokerTable,
  pokerBuyIn,
  pokerPot,
  pokerScoreFor,
  pokerToCall,
  startPokerHand,
  type PokerMove,
  type PokerTable,
} from "./pokerCore.ts";
import { bankDecide } from "./pokerAI.ts";

// Single-player Texas Hold'em against the Bank. The Bank plays by the same two-player rules
// as a 2-seat table elsewhere (one blind, fixed bet sizing) — its brain lives in pokerAI.
export const LOCAL_PLAYER_ID = "you";
export const LOCAL_BANK_ID = "bank";
export const LOCAL_BANK_NAME = "The Bank";

export type LocalSession = {
  blind: number;
  stake: number; // the buy-in held by the bank for this session (50x the blind)
  table: PokerTable;
};

export function createLocalSession(blind: number): LocalSession {
  const stake = pokerBuyIn(blind);
  const table = createPokerTable([
    { id: LOCAL_PLAYER_ID, name: "You" },
    { id: LOCAL_BANK_ID, name: LOCAL_BANK_NAME },
  ], blind);
  table.seats.forEach((seat) => { seat.stack = stake; });
  return { blind, stake, table };
}

// Rehydrating a local session (for example from React state that had to be re-created).
export function normalizeLocalSession(session: LocalSession) {
  normalizePokerTable(session.table);
}

export function startLocalHand(session: LocalSession) {
  session.table.seats.forEach((seat) => { seat.stack = session.stake; });
  startPokerHand(session.table);
}

export function applyLocalMove(session: LocalSession, move: PokerMove) {
  applyPokerMove(session.table, LOCAL_PLAYER_ID, move);
}

// True when the Bank is on the clock; the page fires this after its AI delay.
export function bankTurnPending(session: LocalSession) {
  const bankIndex = session.table.seats.findIndex((seat) => seat.id === LOCAL_BANK_ID);
  return bankIndex >= 0 && session.table.turnIndex === bankIndex;
}

export function bankTakeTurn(session: LocalSession, rng: () => number = Math.random) {
  if (!bankTurnPending(session)) return false;
  const move = bankDecide(session.table, LOCAL_BANK_ID, rng);
  applyPokerMove(session.table, LOCAL_BANK_ID, move);
  return true;
}

export function localToCall(session: LocalSession) {
  const you = session.table.seats.find((seat) => seat.id === LOCAL_PLAYER_ID);
  return you ? pokerToCall(session.table, you) : 0;
}

export function localPot(session: LocalSession) {
  return pokerPot(session.table);
}

export function localScore(session: LocalSession) {
  return pokerScoreFor(session.table, LOCAL_PLAYER_ID);
}

export { pokerBuyIn };
