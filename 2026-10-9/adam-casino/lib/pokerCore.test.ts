import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyPokerMove,
  buildShoe,
  comparePokerScores,
  createPokerTable,
  drawShoeCard,
  evaluatePokerHand,
  pokerBuyIn,
  pokerPot,
  POKER_RESHUFFLE_AT,
  POKER_SHOE_SIZE,
  settlePokerShowdown,
  startPokerHand,
} from "./pokerCore.ts";
import type { PokerCard, PokerStage } from "./pokerCore.ts";

function card(rank: number, suit: PokerCard["suit"]): PokerCard {
  return { id: rank * 4 + ["spades", "hearts", "diamonds", "clubs"].indexOf(suit), rank, suit };
}

test("the shoe holds ten decks and reshuffles after 364 draws", () => {
  const shoe = buildShoe();
  assert.equal(shoe.length, POKER_SHOE_SIZE);
  assert.equal(new Set(shoe.map((entry) => entry.id)).size, POKER_SHOE_SIZE);
  assert.equal(POKER_RESHUFFLE_AT, 364); // 7/10 of the 520-card shoe

  const table = createPokerTable([{ id: "a", name: "A" }, { id: "b", name: "B" }], 10);
  table.shoe = buildShoe();
  table.drawnCount = POKER_RESHUFFLE_AT - 1;
  drawShoeCard(table);
  assert.equal(table.drawnCount, POKER_RESHUFFLE_AT);
  const oldShoe = table.shoe;
  drawShoeCard(table);
  assert.notEqual(table.shoe, oldShoe);
  assert.equal(table.shoe.length, POKER_SHOE_SIZE - 1);
  assert.equal(table.drawnCount, 1);
});

test("hand evaluation ranks nine categories with kickers and the wheel", () => {
  const high = evaluatePokerHand([card(14, "hearts"), card(11, "diamonds"), card(9, "clubs"), card(7, "spades"), card(4, "hearts"), card(3, "spades"), card(2, "diamonds")]);
  assert.equal(high.category, 0);
  assert.equal(high.name, "High Card, Ace high");

  const pair = evaluatePokerHand([card(14, "hearts"), card(14, "spades"), card(9, "clubs"), card(7, "spades"), card(4, "hearts")]);
  assert.equal(pair.category, 1);
  assert.equal(pair.name, "Pair of Aces");
  const pairLower = evaluatePokerHand([card(13, "hearts"), card(13, "spades"), card(9, "clubs"), card(7, "spades"), card(4, "hearts")]);
  assert.equal(comparePokerScores(pair, pairLower), "win");

  const twoPair = evaluatePokerHand([card(9, "hearts"), card(9, "spades"), card(4, "clubs"), card(4, "spades"), card(14, "hearts")]);
  assert.equal(twoPair.category, 2);
  assert.equal(twoPair.name, "Two Pair, Nines and Fours");

  const trips = evaluatePokerHand([card(8, "hearts"), card(8, "spades"), card(8, "clubs"), card(13, "spades"), card(4, "hearts")]);
  assert.equal(trips.category, 3);

  const straight = evaluatePokerHand([card(9, "hearts"), card(8, "spades"), card(7, "clubs"), card(6, "spades"), card(5, "hearts"), card(2, "diamonds"), card(2, "spades")]);
  assert.equal(straight.category, 4);
  assert.equal(straight.name, "Straight, Nine high");
  const wheel = evaluatePokerHand([card(14, "hearts"), card(5, "spades"), card(4, "clubs"), card(3, "spades"), card(2, "hearts")]);
  assert.equal(wheel.category, 4);
  assert.equal(wheel.name, "Straight, Five high");
  assert.equal(comparePokerScores(straight, wheel), "win");

  const flush = evaluatePokerHand([card(14, "spades"), card(11, "spades"), card(8, "spades"), card(6, "spades"), card(3, "spades"), card(13, "hearts"), card(13, "clubs")]);
  assert.equal(flush.category, 5);
  assert.equal(flush.name, "Flush, Ace high");
  assert.equal(comparePokerScores(flush, straight), "win");

  const house = evaluatePokerHand([card(9, "hearts"), card(9, "spades"), card(9, "clubs"), card(4, "spades"), card(4, "hearts")]);
  assert.equal(house.category, 6);
  assert.equal(house.name, "Full House, Nines over Fours");
  assert.equal(comparePokerScores(house, flush), "win");

  const quads = evaluatePokerHand([card(6, "hearts"), card(6, "spades"), card(6, "clubs"), card(6, "diamonds"), card(12, "hearts"), card(3, "diamonds"), card(2, "clubs")]);
  assert.equal(quads.category, 7);
  assert.equal(comparePokerScores(quads, house), "win");

  const straightFlush = evaluatePokerHand([card(9, "spades"), card(8, "spades"), card(7, "spades"), card(6, "spades"), card(5, "spades"), card(14, "hearts"), card(4, "spades")]);
  assert.equal(straightFlush.category, 8);
  assert.equal(comparePokerScores(straightFlush, quads), "win");
});

test("five of a kind from the duplicate-rich shoe folds into quads, not a crash", () => {
  const five = evaluatePokerHand([card(11, "hearts"), card(11, "hearts"), card(11, "spades"), card(11, "clubs"), card(11, "diamonds"), card(3, "hearts"), card(2, "spades")]);
  assert.equal(five.category, 7);
  assert.equal(five.name, "Four of a Kind, Jacks");
});

test("a four-seat hand posts half and full blinds, deals, and plays to showdown", () => {
  const table = createPokerTable([
    { id: "a", name: "A" },
    { id: "b", name: "B" },
    { id: "c", name: "C" },
    { id: "d", name: "D" },
  ], 10);
  table.seats.forEach((seat) => { seat.stack = 500; });
  startPokerHand(table);

  assert.equal(table.stage, "preflop");
  assert.equal(table.seats[0].role, "dealer");
  assert.equal(table.seats[1].role, "half");
  assert.equal(table.seats[2].role, "full");
  assert.equal(table.seats[1].bet, 5);
  assert.equal(table.seats[2].bet, 10);
  assert.equal(table.currentBet, 10);
  assert.equal(pokerPot(table), 15);
  assert.equal(table.turnIndex, 3); // the seat after the full blind
  table.seats.forEach((seat) => assert.equal(seat.hole.length, 2));
  // hole cards were drawn from the shared shoe
  assert.equal(table.drawnCount, 8);

  // round the table to showdown: call, call, bb checks, dealer folds
  applyPokerMove(table, "d", { type: "raise" }); // to 20, action reopens everyone
  applyPokerMove(table, "a", { type: "call" });
  applyPokerMove(table, "b", { type: "call" });
  applyPokerMove(table, "c", { type: "call" });
  assert.equal(table.stage, "flop");
  assert.equal(table.board.length, 3);
  assert.equal(table.currentBet, 0);
  assert.equal(table.turnIndex, table.seats.findIndex((seat) => seat.role === "half"));
  applyPokerMove(table, "b", { type: "bet" }); // the half-blind seat opens the flop
  assert.equal(table.currentBet, 10);
  applyPokerMove(table, "c", { type: "fold" });
  // run the streets down: plain calls/checks settle the hand
  let guard = 0;
  let running = true;
  while (running && guard < 40) {
    guard += 1;
    if (table.turnIndex === null) break;
    const seat = table.seats[table.turnIndex];
    const toCall = Math.max(table.currentBet - seat.bet, 0);
    applyPokerMove(table, seat.id, toCall > 0 ? { type: "call" } : { type: "check" });
    running = (table.stage as PokerStage) !== "showdown";
  }
  assert.equal(table.stage, "showdown");
  assert.ok(table.showdown);
  assert.ok(table.showdown.revealed.length >= 2);
  const distributed = table.showdown.pots.flatMap((pot) => Object.values(pot.shares)).reduce((a, b) => a + b, 0);
  assert.equal(distributed, table.showdown.pots.reduce((total, pot) => total + pot.amount, 0));
  assert.equal(table.seats.reduce((total, seat) => total + seat.stack, 0), 2000); // chips conserved
  table.seats.forEach((seat) => assert.equal(seat.chips, 0)); // the pot was paid out
});

test("a two-seat hand posts a single blind and the dealer acts first preflop", () => {
  const table = createPokerTable([{ id: "a", name: "A" }, { id: "b", name: "B" }], 10);
  table.seats.forEach((seat) => { seat.stack = 500; });
  startPokerHand(table);
  assert.equal(table.seats[0].role, "dealer");
  assert.equal(table.seats[1].role, "single");
  assert.equal(table.seats[1].bet, 10);
  assert.equal(pokerPot(table), 10);
  assert.equal(table.currentBet, 10);
  assert.equal(table.turnIndex, 0); // seat left of the blind, i.e. the dealer
  applyPokerMove(table, "a", { type: "call" });
  assert.equal(table.turnIndex, 1); // blind poster acts last preflop
  applyPokerMove(table, "b", { type: "check" });
  assert.equal(table.stage, "flop");
  assert.equal(table.turnIndex, 1); // blind poster acts first postflop
});

test("a short all-in stacks into layered pots during a live hand", () => {
  const table = createPokerTable([
    { id: "a", name: "A" },
    { id: "b", name: "B" },
    { id: "c", name: "C" },
  ], 10);
  table.seats[0].stack = 25; // A is short: a raise attempt all-ins them for less than the level
  table.seats[1].stack = 500;
  table.seats[2].stack = 500;
  startPokerHand(table); // dealer A; single blind B (10); C acts first
  assert.equal(table.turnIndex, 2);

  applyPokerMove(table, "c", { type: "raise" }); // to 20
  assert.equal(table.currentBet, 20);
  applyPokerMove(table, "a", { type: "raise" }); // targets 30 but posts all 25
  const aSeat = table.seats[0];
  assert.equal(aSeat.allIn, true);
  assert.equal(aSeat.bet, 25);
  assert.equal(table.currentBet, 25); // the standing bet is what was actually posted
  assert.equal(table.turnIndex, 1);
  applyPokerMove(table, "b", { type: "raise" }); // to 35 over the 25
  applyPokerMove(table, "c", { type: "call" });
  assert.equal(table.stage, "flop"); // A is all-in: B and C continue between themselves
  assert.equal(pokerPot(table), 95); // A 25 + B 35 + C 35
  // run the streets down: plain calls/checks settle the hand
  let guard = 0;
  let running = true;
  while (running && guard < 40) {
    guard += 1;
    if (table.turnIndex === null) break;
    const seat = table.seats[table.turnIndex];
    const owed = Math.max(table.currentBet - seat.bet, 0);
    applyPokerMove(table, seat.id, owed > 0 ? { type: "call" } : { type: "check" });
    running = (table.stage as PokerStage) !== "showdown";
  }
  assert.equal(table.stage, "showdown");
  const stacks = table.seats.map((seat) => seat.stack).reduce((acc, value) => acc + value, 0);
  assert.equal(stacks, 25 + 500 + 500);
  assert.ok(table.seats[0].stack <= 25 * 3, "A can only ever take the 25-level layer");
});

test("a hand won by folds awards the whole pot without a showdown", () => {
  const table = createPokerTable([{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }], 10);
  table.seats.forEach((seat) => { seat.stack = 500; });
  startPokerHand(table); // dealer A; B posted the single 10 blind; C acts first
  let guard = 0;
  let running = true;
  while (running && guard < 20) {
    guard += 1;
    if (table.turnIndex === null) break;
    const seat = table.seats[table.turnIndex];
    applyPokerMove(table, seat.id, { type: "fold" });
    running = (table.stage as PokerStage) !== "showdown";
  }
  assert.equal(table.stage, "showdown");
  assert.ok(table.showdown);
  assert.equal(table.showdown.byFold, true);
  assert.equal(table.showdown.pots[0].winners[0], "b"); // B never folded — the blind folded to them
  const winner = table.seats.find((seat) => !seat.folded);
  assert.ok(winner);
  assert.equal(winner.stack, 500); // collected the 10 blind
  assert.equal(pokerPot(table), 0);
});

test("crafted showdowns settle layered pots exactly, splitting tied hands", () => {
  const table = createPokerTable([
    { id: "a", name: "A" },
    { id: "b", name: "B" },
    { id: "c", name: "C" },
  ], 10);
  // A holds the straight flush, B jacks up, C stays with deuces; A is short.
  table.stage = "river";
  table.board = [card(14, "spades"), card(13, "spades"), card(12, "spades"), card(3, "hearts"), card(2, "clubs")];
  table.seats[0].hole = [card(11, "spades"), card(10, "spades")]; // royal flush
  table.seats[1].hole = [card(14, "hearts"), card(14, "diamonds")]; // trips aces
  table.seats[2].hole = [card(2, "hearts"), card(2, "diamonds")]; // trips deuces
  table.seats[0].folded = false;
  table.seats[1].folded = false;
  table.seats[2].folded = false;
  table.seats[0].chips = 100;
  table.seats[1].chips = 300;
  table.seats[2].chips = 200;
  table.seats[0].stack = 0;
  table.seats[1].stack = 200;
  table.seats[2].stack = 0;
  table.dealerIndex = 0;
  table.handNumber = 1;
  table.turnIndex = null;

  settlePokerShowdown(table);

  assert.ok(table.showdown);
  const pots = table.showdown.pots;
  // layer 1: 0-100 funded by all three -> A (royal) wins 300
  // layer 2: 100-200 funded by B and C -> B (aces beat deuces) wins 200
  // layer 3: 200-300 funded only by B -> B retrieves 100
  const main = pots.find((pot) => pot.amount === 300);
  const second = pots.find((pot) => pot.amount === 200);
  const third = pots.find((pot) => pot.amount === 100);
  assert.ok(main && second && third);
  assert.deepEqual(main.winners, ["a"]);
  assert.deepEqual(second.winners, ["b"]);
  assert.deepEqual(third.winners, ["b"]);
  assert.equal(table.seats[0].stack, 300);
  assert.equal(table.seats[1].stack, 500);
  assert.equal(table.seats[2].stack, 0);
  assert.equal(table.showdown.nets.a, -200); // bought in at 500 (50x the blind)
  assert.equal(table.showdown.nets.b, 0);
  assert.equal(table.showdown.nets.c, -500);
});

test("split pots divide evenly with the odd remainder going left of the button", () => {
  const table = createPokerTable([
    { id: "a", name: "A" },
    { id: "b", name: "B" },
  ], 10);
  table.stage = "river";
  table.board = [card(14, "spades"), card(13, "hearts"), card(12, "diamonds"), card(3, "clubs"), card(2, "hearts")];
  // two identical trips from the ten-deck shoe: same ranks, kickers all on the board
  table.seats[0].hole = [card(9, "spades"), card(9, "hearts")];
  table.seats[1].hole = [card(9, "clubs"), card(9, "diamonds")];
  table.seats[0].folded = false;
  table.seats[1].folded = false;
  table.seats[0].chips = 45;
  table.seats[1].chips = 45;
  table.seats[0].stack = 455;
  table.seats[1].stack = 455;
  table.dealerIndex = 0;
  table.handNumber = 1;
  table.turnIndex = null;

  settlePokerShowdown(table);
  assert.ok(table.showdown);
  assert.equal(table.showdown.pots[0].winners.length, 2);
  assert.equal(table.seats[0].stack, 500);
  assert.equal(table.seats[1].stack, 500);
});

test("buy-in scales with the host blind", () => {
  assert.equal(pokerBuyIn(2), 100);
  assert.equal(pokerBuyIn(10), 500);
});
