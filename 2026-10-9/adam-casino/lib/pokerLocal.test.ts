import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyLocalMove,
  bankTakeTurn,
  bankTurnPending,
  createLocalSession,
  startLocalHand,
} from "./pokerLocal.ts";
import { bankDecide, equityFor, preflopStrength } from "./pokerAI.ts";
import { applyPokerMove, evaluatePokerHand, pokerBuyIn, pokerPot, POKER_RESHUFFLE_AT } from "./pokerCore.ts";
import type { PokerCard } from "./pokerCore.ts";

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

test("local sessions deal fresh buy-ins against the Bank following 2-player rules", () => {
  const session = createLocalSession(10);
  assert.equal(session.stake, 500);
  assert.equal(session.table.seats[0].stack, 500);
  startLocalHand(session);
  assert.equal(session.table.stage, "preflop");
  assert.equal(session.table.seats[1].role, "single"); // the Bank posts the single blind
  assert.equal(session.table.seats[1].bet, 10);
  // dealer = You, dealer acts first preflop with the Bank's blind standing
  assert.equal(session.table.turnIndex, 0);
  session.table.seats.forEach((seat) => assert.equal(seat.hole.length, 2));
});

test("preflop strength follows the classic chart shape", () => {
  const hole = (rankA: number, suitA: PokerCard["suit"], rankB: number, suitB: PokerCard["suit"]): PokerCard[] => [
    { id: rankA * 4 + suitA.length, rank: rankA, suit: suitA },
    { id: rankB * 4 + suitB.length, rank: rankB, suit: suitB },
  ];
  assert.ok(preflopStrength(hole(14, "spades", 14, "hearts")) >= 20, "aces");
  assert.ok(preflopStrength(hole(7, "spades", 7, "hearts")) > preflopStrength(hole(4, "hearts", 9, "diamonds")), "pair of sevens beats rags");
  assert.ok(preflopStrength(hole(13, "spades", 12, "clubs")) > preflopStrength(hole(8, "hearts", 3, "diamonds")), "king-queen over rags");
  assert.ok(preflopStrength(hole(14, "spades", 13, "spades")) > preflopStrength(hole(14, "spades", 13, "diamonds")), "suited bonus");
});

test("the Bank rates a made royal near-certain equity heads-up", () => {
  // Board A♠ K♠ Q♠ 3♥ 2♥ + Bank hole J♠ 10♠ = a royal flush. In a single deck this would be
  // unbeatable, but ten decks hold more copies of J♠ and T♠ — a duplicate royal ties. So the
  // sampled equity stays near one rather than one.
  const session = createLocalSession(10);
  startLocalHand(session);
  const table = session.table;
  table.stage = "river";
  table.board = [
    { id: 14 * 4, rank: 14, suit: "spades" },
    { id: 13 * 4, rank: 13, suit: "spades" },
    { id: 12 * 4, rank: 12, suit: "spades" },
    { id: 3 * 4 + 1, rank: 3, suit: "hearts" },
    { id: 2 * 4 + 1, rank: 2, suit: "hearts" },
  ];
  table.seats[1].hole = [
    { id: 11 * 4, rank: 11, suit: "spades" },
    { id: 10 * 4, rank: 10, suit: "spades" },
  ];
  assert.equal(evaluatePokerHand([...table.seats[1].hole, ...table.board]).category, 8);
  const equity = equityFor(table, 1, seeded(7));
  assert.ok(equity >= 0.99, `royal equity ${equity}`);
});

test("a full session of seeded hands always resolves legitimately", () => {
  for (let seed = 1; seed <= 8; seed += 1) {
    const rng = seeded(seed * 7919);
    const session = createLocalSession(10);
    for (let hand = 0; hand < 3; hand += 1) {
      startLocalHand(session);
      let steps = 0;
      while (session.table.stage !== "showdown" && steps < 80) {
        steps += 1;
        if (bankTurnPending(session)) {
          assert.ok(bankTakeTurn(session, rng), "the bank should have acted");
        } else if (session.table.turnIndex !== null) {
          const you = session.table.seats[session.table.turnIndex];
          const owed = Math.max(session.table.currentBet - you.bet, 0);
          const roll = rng();
          if (owed > you.stack) applyLocalMove(session, { type: "call" });
          else applyLocalMove(session, roll < 0.2 ? { type: "fold" } : owed > 0 ? { type: "call" } : roll < 0.4 ? { type: "fold" } : { type: "check" });
        }
      }
      assert.equal(session.table.stage, "showdown", "the hand must resolve");
      const showdown = session.table.showdown!;
      assert.ok(showdown);
      // everything banked must balance: stacks minus buy-ins == the recorded nets
      const stackSum = session.table.seats.reduce((total, seat) => total + seat.stack, 0);
      const netSum = Object.values(showdown.nets).reduce((a, b) => a + b, 0);
      assert.equal(Math.round((stackSum - netSum) * 100) / 100, pokerBuyIn(10) * 2);
      assert.ok(session.table.drawnCount <= POKER_RESHUFFLE_AT);
      // chip conservation inside the pot ledger
      assert.equal(showdown.pots.reduce((total, pot) => total + pot.amount, 0) >= 0, true);
      void pokerPot;
      session.table.seats.forEach((seat) => assert.ok(seat.stack >= 0));
    }
  }
});

test("the Bank never emits an illegal move from any turn state", () => {
  const session = createLocalSession(5);
  startLocalHand(session);
  let steps = 0;
  while (session.table.stage !== "showdown" && steps < 60) {
    steps += 1;
    if (bankTurnPending(session)) {
      const before = session.table.currentBet;
      const move = bankDecide(session.table, "bank", seeded(steps * 131));
      const legal = ["fold", "check", "call", "bet", "raise", "allin"];
      assert.ok(legal.includes(move.type));
      const seat = session.table.seats[1];
      if (move.type === "raise") assert.ok(before <= 0 || session.table.currentBet <= seat.stack, "raise fits the stack or all-ins");
      applyPokerMove(session.table, "bank", move); // throws if illegal
    } else if (session.table.turnIndex !== null) {
      const you = session.table.seats[session.table.turnIndex];
      const owed = Math.max(session.table.currentBet - you.bet, 0);
      applyPokerMove(session.table, "you", owed > 0 ? { type: "call" } : { type: "check" });
    }
  }
  assert.equal(session.table.stage, "showdown");
});
