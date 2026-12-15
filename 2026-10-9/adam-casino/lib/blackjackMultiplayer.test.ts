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

test("the creator seats themselves as the first player and bets like anyone", () => {
  assert.throws(() => createBlackjackRoom("   "), /Enter a name/);
  assert.throws(() => createBlackjackRoom("Host", 0), /between 1 and 8 players/);
  const table = createBlackjackRoom("Host", 4);
  assert.equal(table.room.players.length, 1, "the creator is seated at once — no dealer chair");
  assert.equal(table.room.players[0].id, table.playerId);
  assert.equal(table.room.players[0].name, "Host");
  assert.equal(verifyBlackjackToken(table.room.code, table.playerToken), table.playerId);

  const creatorView = viewBlackjackRoom(table.room, table.playerId);
  assert.equal(creatorView.role, "player", "the dealer chair is gone — the creator plays");
  assert.equal(creatorView.hasBet, false);

  const guest = joinBlackjackRoom(table.room.code, "Guest");
  assert.equal(table.room.players.length, 2);
  assert.throws(() => applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 0 }), /between 1 and/);
  assert.throws(() => applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: BJ_MAX_BET + 1 }), /between 1 and/);

  // both seated players bet; the deal fires with no human dealer needed
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [2, "spades"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "waiting", "the deal waits for the whole table");
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "playing");
  assert.equal(blackjackScore(table.room.hands[table.playerId].cards), 19); // creator K + 9
  assert.equal(blackjackScore(table.room.hands[guest.playerId].cards), 16); // guest 6 + J... 6 + 10
  assert.equal(table.room.turn, table.playerId); // seat one acts first
});

test("every player's hand is face-up to everyone at the table", () => {
  const table = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  const creatorView = viewBlackjackRoom(table.room, table.playerId);
  const guestView = viewBlackjackRoom(table.room, guest.playerId);
  const creatorCards = table.room.hands[table.playerId].cards;
  const guestCards = table.room.hands[guest.playerId].cards;
  // the creator sees the guest's exact cards and the guest sees the creator's
  const creatorGuestCards = creatorView.players.find((player) => player.id === guest.playerId)?.hand?.cards;
  const guestCreatorCards = guestView.players.find((player) => player.id === table.playerId)?.hand?.cards;
  assert.deepEqual(creatorGuestCards, guestCards, "guest cards are face-up to the creator");
  assert.deepEqual(guestCreatorCards, creatorCards, "creator cards are face-up to the guest");
  // and spectators get the same full view
  const watcher = spectateBlackjackRoom(table.room.code, "Watcher");
  const watcherGuestCards = viewBlackjackRoom(table.room, watcher.playerId).players.find((player) => player.id === guest.playerId)?.hand?.cards;
  assert.deepEqual(watcherGuestCards, guestCards, "spectators see player hands too");
});

test("the hole card is hidden from every human while the AI dealer plays", () => {
  const table = createBlackjackRoom("Host", 2);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [2, "spades"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "playing");
  // no viewer sees the hole card while the hand is live
  for (const viewerId of [table.playerId, guest.playerId]) {
    const view = viewBlackjackRoom(table.room, viewerId);
    assert.equal(view.dealerCards.length, 1, "hole card withheld");
    assert.equal(view.dealerScore, null);
    const holeCard = table.room.dealer[1];
    assert.equal(JSON.stringify(view).includes(JSON.stringify(holeCard)), false, "hole card leaked to a viewer");
  }
});

test("players act in seat order, the AI dealer resolves, and the round settles", () => {
  const table = createBlackjackRoom("Host", 4);
  const first = joinBlackjackRoom(table.room.code, "First");
  const second = joinBlackjackRoom(table.room.code, "Second");
  // Creator: K+9 (19) stands. First: 6+10 (16) hits to 21. Second: 10+3 (13) hits to 21.
  // Dealer: 10+7 (17) stands. Draw order: creator, first, second, dealer, then hits.
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [3, "spades"], [10, "diamonds"], [7, "hearts"], [5, "spades"], [8, "clubs"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 50 });
  applyBlackjackAction(table.room, first.playerId, { type: "bet", amount: 50 });
  applyBlackjackAction(table.room, second.playerId, { type: "bet", amount: 50 });
  assert.equal(table.room.stage, "playing");
  assert.equal(table.room.turn, table.playerId);

  assert.throws(() => applyBlackjackAction(table.room, first.playerId, { type: "stand" }), /not your turn/);
  applyBlackjackAction(table.room, table.playerId, { type: "stand" }); // creator 19 stands
  assert.equal(table.room.turn, first.playerId);
  applyBlackjackAction(table.room, first.playerId, { type: "hit" }); // to 21, auto-stands
  assert.equal(table.room.turn, second.playerId);
  applyBlackjackAction(table.room, second.playerId, { type: "hit" }); // to 21, auto-stands
  assert.equal(table.room.stage, "settled");
  assert.equal(blackjackScore(table.room.dealer), 17); // 10+7 stays
  assert.equal(table.room.dealer.length, 2);

  // every seat resolved against the same AI dealer
  for (const viewerId of [table.playerId, first.playerId, second.playerId]) {
    const view = viewBlackjackRoom(table.room, viewerId);
    assert.equal(view.dealerCards.length, 2);
    assert.equal(view.dealerScore, 17);
    assert.equal(view.hand?.result, "win"); // each player beats 17 or holds 21
    assert.equal(view.myProfit, 50);
  }
  assert.equal(table.room.turn, null);

  // the table holds the last hand until every seat picks go again
  applyBlackjackAction(table.room, table.playerId, { type: "again" });
  assert.equal(viewBlackjackRoom(table.room, first.playerId).stage, "settled", "the table holds while seats decide");
  assert.throws(() => applyBlackjackAction(table.room, first.playerId, { type: "bet", amount: 25 }), /Wait for the current hand/);
  applyBlackjackAction(table.room, first.playerId, { type: "again" });
  applyBlackjackAction(table.room, second.playerId, { type: "again" });
  const settled = viewBlackjackRoom(table.room, table.playerId);
  assert.equal(settled.stage, "waiting");
  assert.equal(settled.bettersCount, 0);
  assert.equal(settled.hand, null);
  assert.equal(settled.drawnCount, 10); // the whole scripted shoe consumed
});

test("a solo table works: the creator plays alone against the AI dealer", () => {
  const table = createBlackjackRoom("Host", 2);
  // creator 9+10 (19) stands; dealer A+6 (soft 17) draws the ace to 18 and stands.
  table.room.shoe = scriptedShoe([[9, "spades"], [10, "hearts"], [14, "clubs"], [6, "diamonds"], [14, "hearts"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "playing"); // no second player needed to open the table
  applyBlackjackAction(table.room, table.playerId, { type: "stand" });
  assert.equal(table.room.stage, "settled");
  assert.equal(table.room.dealer.length, 3);
  assert.equal(blackjackScore(table.room.dealer), 18); // soft 17 was hit, then it stood at 18
  assert.equal(viewBlackjackRoom(table.room, table.playerId).hand?.result, "win");
});

test("naturals pay 3:2 and a dealer natural pushes them", () => {
  const table = createBlackjackRoom("Host", 2);
  // creator: A+K natural; dealer: 9+8 (17)
  table.room.shoe = scriptedShoe([[14, "spades"], [13, "hearts"], [9, "clubs"], [8, "hearts"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 40 });
  assert.equal(table.room.stage, "settled"); // a natural settles immediately
  const view = viewBlackjackRoom(table.room, table.playerId);
  assert.equal(view.myResult, "blackjack");
  assert.equal(view.myProfit, 20); // 3:2 of 40
  assert.equal(view.dealerScore, 17);
  assert.equal(view.dealerCards.length, 2);

  // dealer natural: everyone's plain hands lose without turns
  const table2 = createBlackjackRoom("Host2", 3);
  const one = joinBlackjackRoom(table2.room.code, "One");
  const two = joinBlackjackRoom(table2.room.code, "Two");
  // three seats bet: creator 10+6 (16), one A+10 natural, two 10+9 (19); dealer A+10 natural
  table2.room.shoe = scriptedShoe([[10, "clubs"], [6, "diamonds"], [14, "clubs"], [10, "hearts"], [10, "diamonds"], [9, "spades"], [14, "spades"], [10, "hearts"]]);
  applyBlackjackAction(table2.room, table2.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table2.room, one.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table2.room, two.playerId, { type: "bet", amount: 25 });
  assert.equal(table2.room.stage, "settled"); // the house natural settled the round at once
  const creatorView = viewBlackjackRoom(table2.room, table2.playerId);
  const oneView = viewBlackjackRoom(table2.room, one.playerId);
  const twoView = viewBlackjackRoom(table2.room, two.playerId);
  assert.equal(twoView.myResult, "lose");
  assert.equal(creatorView.myResult, "lose");
  assert.equal(oneView.myResult, "push");
  assert.equal(oneView.myProfit, 0);
  assert.equal(table2.room.turn, null);
});

test("doubling doubles the hand bet, draws once, and settles", () => {
  const table = createBlackjackRoom("Host", 2);
  // creator 9+9 (18) doubles into 2 -> 20. Dealer 4+8 = 12, draws 3 (15) then 9 (bust at 24).
  table.room.shoe = scriptedShoe([[9, "spades"], [9, "hearts"], [4, "clubs"], [8, "diamonds"], [2, "spades"], [3, "hearts"], [9, "clubs"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "playing");
  applyBlackjackAction(table.room, table.playerId, { type: "double" });
  const hand = table.room.hands[table.playerId];
  assert.equal(hand.bet, 50);
  assert.equal(hand.doubled, true);
  assert.equal(hand.cards.length, 3); // 9+9+2 = 20, stands after the double
  assert.equal(table.room.stage, "settled");
  assert.equal(blackjackScore(table.room.dealer), 24);
  const view = viewBlackjackRoom(table.room, table.playerId);
  assert.equal(view.hand?.result, "win");
  assert.equal(view.myProfit, 50);
  assert.throws(() => applyBlackjackAction(table.room, table.playerId, { type: "hit" }), /No hand is running/);
});

test("busted tables never make the AI dealer draw", () => {
  const table = createBlackjackRoom("Host", 2);
  // creator busts on the very first hit; the dealer's own pair stays untouched
  table.room.shoe = scriptedShoe([[10, "spades"], [10, "hearts"], [10, "clubs"], [10, "diamonds"], [9, "spades"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, table.playerId, { type: "hit" }); // 29 -> bust
  assert.equal(table.room.stage, "settled");
  assert.equal(table.room.dealer.length, 2); // no live hand left, so no dealer draw
  assert.equal(viewBlackjackRoom(table.room, table.playerId).hand?.result, "bust");
  assert.equal(viewBlackjackRoom(table.room, table.playerId).dealerScore, 20); // revealed at settle
});


test("wait hands: sitting out skips the deal unless somebody bet first", () => {
  const table = createBlackjackRoom("Host", 3);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  assert.throws(() => { applyBlackjackAction(table.room, table.playerId, { type: "wait" }); }, /somebody else posts a bet/);
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [8, "diamonds"], [3, "clubs"]]);
  // order: creator K9 (19) stands, guest dealt 6+10 (16) stands on 24?? no — 16 stands; dealer J8 (18) wins
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  const view = viewBlackjackRoom(table.room, table.playerId);
  assert.ok(view.players.find((player) => player.id === table.playerId)?.sittingOut === false);
  // the creator sits out AFTER the guest bets, so the deal fires with guest-only cards
  applyBlackjackAction(table.room, table.playerId, { type: "wait" });
  applyBlackjackAction(table.room, guest.playerId, { type: "stand" });
  assert.equal(viewBlackjackRoom(table.room, table.playerId).stage, "settled");
  const settled = viewBlackjackRoom(table.room, table.playerId);
  assert.equal(settled.sittingOut, true, "the viewer sat out");
  assert.equal(settled.hand, null, "no cards when sitting out");
  assert.equal(settled.players.find((player) => player.id === table.playerId)?.hand, null);
  const guestHand = settled.players.find((player) => player.id === guest.playerId)?.hand;
  assert.equal(guestHand?.cards.length, 2);
  assert.ok(guestHand.cards.every((card) => table.room.shoe.includes(card) === false), "the guest owns the dealt cards");
});

test("go again holds the table until every seat picks, then bets reopen", () => {
  const table = createBlackjackRoom("Host", 3);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [8, "diamonds"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  // creator K9 (19) stands; guest 6+10 (16) stands; dealer J8 (18) wins both
  applyBlackjackAction(table.room, table.playerId, { type: "stand" });
  applyBlackjackAction(table.room, guest.playerId, { type: "stand" });
  assert.equal(table.room.stage, "settled");
  applyBlackjackAction(table.room, table.playerId, { type: "again" });
  assert.equal(table.room.stage, "settled", "the table holds on the felt for the other seat");
  assert.equal(table.room.hands[table.playerId].cards.length, 2, "the settled hand stays on display");
  assert.throws(() => applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 }), /Wait for the current hand/);
  applyBlackjackAction(table.room, guest.playerId, { type: "again" });
  assert.equal(table.room.stage, "waiting");
  assert.equal(table.room.hands[guest.playerId], undefined, "fresh bet slate");
});

test("back to lobby frees the seat wherever the table stands", () => {
  const table = createBlackjackRoom("Host", 3);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  table.room.shoe = scriptedShoe([[13, "spades"], [9, "hearts"], [6, "diamonds"], [10, "clubs"], [10, "hearts"], [8, "diamonds"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, table.playerId, { type: "stand" });
  applyBlackjackAction(table.room, guest.playerId, { type: "stand" });
  assert.equal(table.room.stage, "settled");
  // settling out of the results: the guest leaves before the vote completes
  applyBlackjackAction(table.room, table.playerId, { type: "again" });
  applyBlackjackAction(table.room, guest.playerId, { type: "leave" });
  assert.equal(table.room.players.map((player) => player.id).includes(guest.playerId), false);
  assert.equal(table.room.stage, "waiting", "the remaining go-again vote reopens the table");
  assert.equal(table.room.hands[guest.playerId], undefined);
});

test("the shoe reshuffles mid-deal after 364 draws", () => {
  const table = createBlackjackRoom("Host", 2);
  table.room.shoe = scriptedShoe([[10, "spades"], [9, "hearts"], [10, "clubs"], [8, "diamonds"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "playing");
  applyBlackjackAction(table.room, table.playerId, { type: "stand" }); // 19; the dealer's 18 already stands
  assert.equal(table.room.stage, "settled");
  applyBlackjackAction(table.room, table.playerId, { type: "again" });
  assert.equal(table.room.stage, "waiting");
  const before = table.room.shoe;
  table.room.drawnCount = POKER_RESHUFFLE_AT; // force the reshuffle before the next deal
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  assert.notEqual(table.room.shoe, before);
  assert.equal(table.room.drawnCount, 4); // the fresh shoe dealt two + two
  assert.equal(table.room.shoe.length, POKER_SHOE_SIZE - 4);
  assert.equal(table.room.handNumber, 2);
});

test("spectators see the full table and cannot touch it", () => {
  const table = createBlackjackRoom("Host", 2);
  table.room.shoe = scriptedShoe([[10, "spades"], [10, "hearts"], [9, "clubs"], [9, "diamonds"], [10, "clubs"], [10, "diamonds"]]);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  const watcher = spectateBlackjackRoom(table.room.code, "Watcher");
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  const watcherView = viewBlackjackRoom(table.room, watcher.playerId);
  assert.equal(watcherView.role, "spectator");
  assert.equal(watcherView.dealerCards.length, 1); // hole still hidden from spectators
  assert.equal(watcherView.hand, null);
  const holeCard = table.room.dealer[1];
  assert.equal(JSON.stringify(watcherView).includes(JSON.stringify(holeCard)), false, "hole card leaked");
  // spectators still see every player's full hand
  const creatorCards = table.room.hands[table.playerId].cards;
  assert.deepEqual(watcherView.players.find((player) => player.id === table.playerId)?.hand?.cards, creatorCards);
  assert.throws(() => applyBlackjackAction(table.room, watcher.playerId, { type: "hit" }), /not at this table/);
});

test("joining mid-hand is refused; the table reopens after everyone settles", () => {
  const table = createBlackjackRoom("Host", 3);
  const guest = joinBlackjackRoom(table.room.code, "Guest");
  // creator 2+3 (5) stands into a dealer 19; guest 10+10 (20) wins
  table.room.shoe = scriptedShoe([[2, "spades"], [3, "hearts"], [10, "clubs"], [10, "diamonds"], [10, "hearts"], [9, "clubs"]]);
  applyBlackjackAction(table.room, table.playerId, { type: "bet", amount: 25 });
  applyBlackjackAction(table.room, guest.playerId, { type: "bet", amount: 25 });
  assert.equal(table.room.stage, "playing"); // creator 5, guest 20; dealer 10+4 draws to 19
  assert.throws(() => joinBlackjackRoom(table.room.code, "Interloper"), /A hand is running/);
  assert.equal(table.room.turn, table.playerId); // seat order: the creator acts first
  applyBlackjackAction(table.room, table.playerId, { type: "stand" }); // creator 5
  applyBlackjackAction(table.room, guest.playerId, { type: "stand" }); // guest 20
  assert.equal(table.room.stage, "settled");
  assert.throws(() => joinBlackjackRoom(table.room.code, "StillSettling"), /A hand is running/);
  applyBlackjackAction(table.room, table.playerId, { type: "again" });
  applyBlackjackAction(table.room, guest.playerId, { type: "again" });
  const late = joinBlackjackRoom(table.room.code, "LateJoiner");
  assert.equal(table.room.players.length, 3);
  assert.equal(getBlackjackRoom(table.room.code)!.players.length, 3);
  viewBlackjackRoom(table.room, late.playerId);
});
