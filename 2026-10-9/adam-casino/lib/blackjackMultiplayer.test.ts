import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyBlackjackAction,
  blackjackScore,
  blackjackSoft,
  createBlackjackRoom,
  getBlackjackRoom,
  isBlackjackNatural,
  joinBlackjackRoom,
  spectateBlackjackRoom,
  verifyBlackjackToken,
  viewBlackjackRoom,
  BJ_MAX_BET,
} from "./blackjackMultiplayer.ts";
import { POKER_RESHUFFLE_AT, POKER_SHOE_SIZE } from "./pokerCore.ts";
import type { PokerCard } from "./pokerCore.ts";

function card(rank: number, suit: PokerCard["suit"], id: number): PokerCard {
  return { id, rank, suit };
}

// A hand of crafted cards takes the place of the random shoe before the deal fires.
function scriptedShoe(ranks: [number, PokerCard["suit"]][]): PokerCard[] {
  return ranks.map(([rank, suit], index) => card(rank, suit, index + 1));
}

test("blackjack scoring softens aces and spots naturals", () => {
  const king = card(13, "hearts", 1);
  const ace = card(14, "spades", 2);
  const nine = card(9, "clubs", 3);
  assert.equal(blackjackScore([king, ace]), 21);
  assert.ok(isBlackjackNatural([ace, king]));
  assert.equal(blackjackScore([ace, ace, nine]), 21);
  assert.ok(blackjackSoft([ace, ace, nine]));
  assert.ok(!isBlackjackNatural([ace, ace, nine]));
  assert.equal(blackjackScore([ace, card(12, "diamonds", 4), king]), 21);
  assert.equal(blackjackScore([card(10, "clubs", 5), card(10, "diamonds", 6), king]), 30);
});

test("the host creates the dealer table and players bet into the deal", () => {
  assert.throws(() => createBlackjackRoom("   "), /Enter a name/);
  assert.throws(() => createBlackjackRoom("Host", 0), /between 1 and 8 players/);
  const host = createBlackjackRoom("Host", 4);
  assert.equal(verifyBlackjackToken(host.room.code, host.playerToken), host.playerId);

  const guest = joinBlackjackRoom(host.room.code, "Guest");
  assert.throws(() => applyBlackjackAction(host.room, host.playerId, { type: "bet", amount: 25 }), /dealer does not bet/);
  assert.throws(() => applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 0 }), /between 1 and/);
  assert.throws(() => applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: BJ_MAX_BET + 1 }), /between 1 and/);

  host.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  assert.equal(host.room.stage, "playing");
  assert.equal(host.room.drawnCount, 4); // guest's two plus the dealer's two
  assert.equal(host.room.dealer.length, 2);
  assert.equal(blackjackScore(host.room.hands[guest.playerId].cards), 19); // K + 9
  assert.equal(host.room.turn, guest.playerId);
  // the hole card is withheld from the view while players act
  const guestView = viewBlackjackRoom(host.room, guest.playerId);
  assert.equal(guestView.dealerCards.length, 1);
  assert.equal(guestView.dealerScore, null);
  assert.equal(guestView.hand?.score, 19);
  const hostView = viewBlackjackRoom(host.room, host.playerId);
  assert.equal(hostView.role, "dealer");
  assert.equal(hostView.dealerCards.length, 2); // the dealer (host) sees their own hand
});

test("players act in turn, the dealer resolves, and the round settles", () => {
  const host = createBlackjackRoom("Host", 4);
  const first = joinBlackjackRoom(host.room.code, "First");
  const second = joinBlackjackRoom(host.room.code, "Second");
  // First: K+9 (19). Second: 6+10 (16) -> hits to 21. Dealer: 10+3 then draws 4 -> 17.
  host.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [3, "spades"], [5, "diamonds"], [4, "clubs"]]);
  applyBlackjackAction(host.room, first.playerId, { type: "bet", amount: 50 });
  applyBlackjackAction(host.room, second.playerId, { type: "bet", amount: 50 });
  assert.equal(host.room.stage, "playing");
  assert.equal(host.room.turn, first.playerId);

  assert.throws(() => applyBlackjackAction(host.room, second.playerId, { type: "stand" }), /not your turn/);
  applyBlackjackAction(host.room, first.playerId, { type: "stand" });
  assert.equal(host.room.turn, second.playerId);
  applyBlackjackAction(host.room, second.playerId, { type: "hit" }); // to 21, auto-stands
  assert.equal(host.room.stage, "settled");
  assert.equal(host.room.dealer.length, 3); // 10+3+4 = 17
  assert.equal(blackjackScore(host.room.dealer), 17);

  const firstView = viewBlackjackRoom(host.room, first.playerId);
  assert.equal(firstView.dealerCards.length, 3); // hole card revealed plus the 4 the dealer drew
  assert.equal(firstView.dealerScore, 17);
  assert.equal(firstView.hand?.result, "win"); // 19 beats 17
  assert.equal(firstView.myProfit, 50);
  assert.equal(firstView.myResult, "win");
  const secondView = viewBlackjackRoom(host.room, second.playerId);
  assert.equal(secondView.myProfit, 50);

  // settle closes the hand and reopens bets
  applyBlackjackAction(host.room, first.playerId, { type: "settle" });
  assert.equal(viewBlackjackRoom(host.room, second.playerId).stage, "settled");
  applyBlackjackAction(host.room, second.playerId, { type: "settle" });
  const settled = viewBlackjackRoom(host.room, first.playerId);
  assert.equal(settled.stage, "waiting");
  assert.equal(settled.bettersCount, 0);
  assert.equal(settled.hand, null);
  assert.equal(settled.drawnCount, 8); // the whole scripted shoe was consumed
});

test("the dealer hits soft 17 and stands once hard", () => {
  const host = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(host.room.code, "Guest");
  // Guest stands on 19; dealer is dealt A+6 (soft 17) and must draw: A next makes 18 hard.
  host.room.shoe = scriptedShoe([[9, "spades"], [10, "hearts"], [14, "clubs"], [6, "diamonds"], [14, "hearts"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(host.room, guest.playerId, { type: "stand" });
  assert.equal(host.room.stage, "settled");
  assert.equal(host.room.dealer.length, 3);
  assert.equal(blackjackScore(host.room.dealer), 18); // soft 17 was hit, then it stood at 18
  assert.equal(viewBlackjackRoom(host.room, guest.playerId).hand?.result, "win");
});

test("naturals pay 3:2 and a dealer natural pushes them", () => {
  const host = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(host.room.code, "Guest");
  // single player: guest takes cards 1-2 (A+K natural), the dealer takes cards 3-4 (9+8 = 17)
  host.room.shoe = scriptedShoe([[14, "spades"], [13, "hearts"], [9, "clubs"], [8, "hearts"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 40 });
  assert.equal(host.room.stage, "settled"); // a natural settles immediately
  const view = viewBlackjackRoom(host.room, guest.playerId);
  assert.equal(view.myResult, "blackjack");
  assert.equal(view.myProfit, 20); // 3:2 of 40
  assert.equal(view.dealerScore, 17);
  assert.equal(view.dealerCards.length, 2);

  // dealer natural: the guest's natural pushes and a plain 20 loses without turns
  const host2 = createBlackjackRoom("Host2", 2);
  const one = joinBlackjackRoom(host2.room.code, "One");
  const two = joinBlackjackRoom(host2.room.code, "Two");
  host2.room.shoe = scriptedShoe([[14, "spades"], [13, "hearts"], [10, "clubs"], [7, "diamonds"], [14, "clubs"], [10, "hearts"]]);
  applyBlackjackAction(host2.room, one.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(host2.room, two.playerId, { type: "bet", amount: 25 });
  assert.equal(host2.room.stage, "settled");
  const oneView = viewBlackjackRoom(host2.room, one.playerId);
  const twoView = viewBlackjackRoom(host2.room, two.playerId);
  assert.equal(oneView.myResult, "push");
  assert.equal(oneView.myProfit, 0);
  assert.equal(twoView.myResult, "lose");
  assert.equal(host2.room.turn, null);
});

test("doubling doubles the hand bet, draws once, and settles", () => {
  const host = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(host.room.code, "Guest");
  // Guest 9+9 = 18, doubles into 2 -> 20. Dealer 4+8 = 12, draws 3 (15) then 9 (bust at 24).
  host.room.shoe = scriptedShoe([[9, "spades"], [9, "hearts"], [4, "clubs"], [8, "diamonds"], [2, "spades"], [3, "hearts"], [9, "clubs"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  assert.equal(host.room.stage, "playing");
  applyBlackjackAction(host.room, guest.playerId, { type: "double" });
  const hand = host.room.hands[guest.playerId];
  assert.equal(hand.bet, 50);
  assert.equal(hand.doubled, true);
  assert.equal(hand.cards.length, 3); // 9+9+2 = 20, stands after the double
  assert.equal(host.room.stage, "settled");
  assert.equal(blackjackScore(host.room.dealer), 24);
  const view = viewBlackjackRoom(host.room, guest.playerId);
  assert.equal(view.hand?.result, "win");
  assert.equal(view.myProfit, 50);
  assert.throws(() => applyBlackjackAction(host.room, guest.playerId, { type: "hit" }), /No hand is running/);
});

test("busted tables never make the dealer draw", () => {
  const host = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(host.room.code, "Guest");
  // guest [10♠,10♥] busts on the very first hit; the dealer's own pair [10♣,10♦] stays untouched
  host.room.shoe = scriptedShoe([[10, "spades"], [10, "hearts"], [10, "clubs"], [10, "diamonds"], [9, "spades"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(host.room, guest.playerId, { type: "hit" }); // 29 -> bust
  assert.equal(host.room.stage, "settled");
  assert.equal(host.room.dealer.length, 2); // no live hand left, so no dealer draw
  assert.equal(viewBlackjackRoom(host.room, guest.playerId).hand?.result, "bust");
  assert.equal(viewBlackjackRoom(host.room, guest.playerId).dealerScore, 20); // revealed at settle
});

test("the shoe reshuffles mid-deal after 364 draws", () => {
  const host = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(host.room.code, "Guest");
  // a full scripted first hand: guest 19 against a dealer 18, then settle
  host.room.shoe = scriptedShoe([[10, "spades"], [9, "hearts"], [10, "clubs"], [8, "diamonds"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  assert.equal(host.room.stage, "playing");
  applyBlackjackAction(host.room, guest.playerId, { type: "stand" }); // 19; the dealer's 18 already stands
  assert.equal(host.room.stage, "settled");
  applyBlackjackAction(host.room, guest.playerId, { type: "settle" });
  assert.equal(host.room.stage, "waiting");
  const before = host.room.shoe; // the scripted shoe is spent
  host.room.drawnCount = POKER_RESHUFFLE_AT; // force the reshuffle before the next deal
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  assert.notEqual(host.room.shoe, before);
  assert.equal(host.room.drawnCount, 4); // the fresh shoe dealt two + two
  assert.equal(host.room.shoe.length, POKER_SHOE_SIZE - 4);
  assert.equal(host.room.handNumber, 2);
});

test("spectators see everything except the hole card and cannot touch the table", () => {
  const host = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(host.room.code, "Guest");
  const watcher = spectateBlackjackRoom(host.room.code, "Watcher");
  host.room.shoe = scriptedShoe([[10, "spades"], [10, "hearts"], [9, "clubs"], [9, "diamonds"], [10, "clubs"], [10, "diamonds"]]);
  applyBlackjackAction(host.room, guest.playerId, { type: "bet", amount: 25 });
  const watcherView = viewBlackjackRoom(host.room, watcher.playerId);
  assert.equal(watcherView.role, "spectator");
  assert.equal(watcherView.dealerCards.length, 1);
  assert.equal(watcherView.hand, null);
  const holeCard = host.room.dealer[1];
  assert.equal(JSON.stringify(watcherView).includes(JSON.stringify(holeCard)), false, "hole card leaked");
  assert.throws(() => applyBlackjackAction(host.room, watcher.playerId, { type: "hit" }), /not at this table/);
});

test("joining mid-hand is refused; the table reopens after everyone settles", () => {
  const host = createBlackjackRoom("Host", 2);
  const player = joinBlackjackRoom(host.room.code, "Player");
  host.room.shoe = scriptedShoe([[2, "spades"], [3, "hearts"], [10, "clubs"], [4, "diamonds"], [5, "spades"], [6, "hearts"], [10, "diamonds"]]);
  applyBlackjackAction(host.room, player.playerId, { type: "bet", amount: 25 });
  assert.equal(host.room.stage, "playing"); // 5, dealer 10+4 = 14 draws to 17+
  assert.throws(() => joinBlackjackRoom(host.room.code, "Interloper"), /A hand is running/);
  applyBlackjackAction(host.room, player.playerId, { type: "stand" }); // 5
  assert.equal(host.room.stage, "settled");
  assert.throws(() => joinBlackjackRoom(host.room.code, "StillSettling"), /A hand is running/);
  applyBlackjackAction(host.room, player.playerId, { type: "settle" });
  const late = joinBlackjackRoom(host.room.code, "LateJoiner");
  assert.equal(host.room.players.length, 2);
  assert.equal(getBlackjackRoom(host.room.code)!.players.length, 2);
  viewBlackjackRoom(host.room, late.playerId);
});
