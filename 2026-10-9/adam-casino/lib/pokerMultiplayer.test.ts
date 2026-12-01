import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyPokerRoomAction,
  createPokerRoom,
  getPokerRoom,
  joinPokerRoom,
  spectatePokerRoom,
  verifyPlayerToken,
  viewPokerRoom,
} from "./pokerMultiplayer.ts";
import { applyPokerMove, pokerBuyIn } from "./pokerCore.ts";

test("host-created rooms set the 51WW blind and gate play behind the buy-in", () => {
  assert.throws(() => createPokerRoom("   "), /Enter a name/);
  assert.throws(() => createPokerRoom("Host", 15 as never), /blinds of 2, 5, 10 or 20/);
  assert.throws(() => createPokerRoom("Host", 10, 9), /between 2 and 8 players/);

  const host = createPokerRoom("Host", 10, 4);
  const guest = joinPokerRoom(host.room.code, "Guest");
  assert.equal(host.room.players.length, 2);
  assert.equal(host.room.table.seats.length, 2);
  assert.equal(verifyPlayerToken(host.room.code, host.playerToken), host.playerId);
  // room headcount caps at maxPlayers while open seats remain
  assert.throws(() => joinPokerRoom("NOPE123", "Nine"), /Room not found/);
  const tiny = createPokerRoom("Tiny", 5, 2);
  joinPokerRoom(tiny.room.code, "Nine");
  assert.throws(() => joinPokerRoom(tiny.room.code, "Tenth"), /table is full/);

  assert.throws(() => applyPokerRoomAction(host.room, guest.playerId, { type: "configure", blind: 5 }), /Only the host/);
  applyPokerRoomAction(host.room, host.playerId, { type: "configure", blind: 5 });
  assert.equal(host.room.blind, 5);
  assert.throws(() => applyPokerRoomAction(host.room, host.playerId, { type: "ready", stake: 999 }), /buy-in is 250/);
  assert.throws(() => applyPokerRoomAction(host.room, host.playerId, { type: "fold" }), /Waiting for the table/i);

  // seat the whole table: four or more players post the half + full blind pair
  joinPokerRoom(host.room.code, "Third");
  joinPokerRoom(host.room.code, "Fourth");
  applyPokerRoomAction(host.room, host.playerId, { type: "ready", stake: pokerBuyIn(5) });
  assert.equal(viewPokerRoom(host.room, host.playerId).allReady, false);
  applyPokerRoomAction(host.room, host.room.players.find((player) => player.name === "Third")!.id, { type: "ready", stake: pokerBuyIn(5) });
  applyPokerRoomAction(host.room, host.room.players.find((player) => player.name === "Fourth")!.id, { type: "ready", stake: pokerBuyIn(5) });
  applyPokerRoomAction(host.room, guest.playerId, { type: "ready", stake: pokerBuyIn(5) });

  const hostView = viewPokerRoom(host.room, host.playerId);
  const guestView = viewPokerRoom(host.room, guest.playerId);
  assert.equal(hostView.stage, "preflop");
  assert.equal(hostView.hand.length, 2);
  assert.equal(guestView.hand.length, 2);
  assert.equal(hostView.pot, 7.5); // 2.5 half blind + 5 full blind
  assert.equal(hostView.currentBet, 5);
  assert.equal(hostView.buyIn, 250);
  assert.equal(hostView.players.map((seat) => seat.role).join(","), "dealer,half,full,");
  assert.equal(hostView.players[1].bet, 2.5);
  assert.equal(hostView.players[2].bet, 5);
  assert.equal(hostView.players[0].stack, 250);
  assert.equal(hostView.players[1].stack, 247.5);
  assert.equal(hostView.players[2].stack, 245);
  assert.equal(hostView.players[3].stack, 250);
});

test("every view only ever carries the viewer's own hole cards", () => {
  const host = createPokerRoom("Host", 2);
  const guest = joinPokerRoom(host.room.code, "Guest");
  applyPokerRoomAction(host.room, host.playerId, { type: "ready", stake: pokerBuyIn(2) });
  applyPokerRoomAction(host.room, guest.playerId, { type: "ready", stake: pokerBuyIn(2) });

  const spectator = spectatePokerRoom(host.room.code, "Watcher");
  const spectatorView = viewPokerRoom(host.room, spectator.playerId);
  assert.equal(spectatorView.role, "spectator");
  assert.equal(spectatorView.hand.length, 0);
  assert.equal(spectatorView.stage, "preflop");

  const hostView = viewPokerRoom(host.room, host.playerId);
  const guestView = viewPokerRoom(host.room, guest.playerId);
  // seat views carry only public info — never raw hole cards
  assert.equal(Object.keys(hostView.players.find((seat) => seat.id === host.playerId) ?? {}).includes("hole"), false);
  assert.equal(Object.keys(guestView.players.find((seat) => seat.id === guest.playerId) ?? {}).includes("hole"), false);
  assert.equal(hostView.board.length, 0); // pre-flop: no board exposed
  // the serialized guest view must not contain anything from the host's actual cards
  const hostHole = getPokerRoom(host.room.code)!.table.seats[0].hole;
  const guestJson = JSON.stringify(guestView);
  hostHole.forEach((card) => assert.equal(guestJson.includes(JSON.stringify(card)), false, `leaked ${card.id}`));
});

test("a scripted two-seat hand runs to showdown and settles back to waiting", () => {
  const host = createPokerRoom("Host", 10);
  const guest = joinPokerRoom(host.room.code, "Guest");
  applyPokerRoomAction(host.room, host.playerId, { type: "ready", stake: pokerBuyIn(10) });
  applyPokerRoomAction(host.room, guest.playerId, { type: "ready", stake: pokerBuyIn(10) });

  const room = host.room;
  const hostId = host.playerId;
  const guestId = guest.playerId;
  assert.equal(viewPokerRoom(room, hostId).isYourTurn, true); // dealer acts first heads-up

  let guard = 0;
  while (room.table.stage !== "showdown" && guard < 20) {
    guard += 1;
    if (room.table.turnIndex === null) break;
    const action = room.table.turnIndex === 0 ? hostId : guestId;
    const seat = room.table.seats[room.table.turnIndex];
    const owed = Math.max(room.table.currentBet - seat.bet, 0);
    applyPokerRoomAction(room, action, owed > 0 ? { type: "call" } : { type: "check" });
  }

  assert.equal(room.table.stage, "showdown");
  assert.ok(room.table.showdown);
  const buyIn = pokerBuyIn(10);
  const netSum = Object.values(room.table.showdown.nets).reduce((a, b) => a + b, 0);
  assert.equal(netSum, (room.table.seats.reduce((total, seat) => total + seat.stack, 0)) - buyIn * 2);

  const hostView = viewPokerRoom(room, hostId);
  assert.ok(hostView.showdown);
  assert.equal(hostView.showdown.handNumber, 1);
  assert.equal(hostView.myNet, hostView.showdown.nets[hostId]);
  assert.equal(hostView.settlementComplete, false);

  applyPokerRoomAction(room, guestId, { type: "settle" });
  assert.equal(viewPokerRoom(room, hostId).stage, "showdown"); // waits for everyone
  applyPokerRoomAction(room, hostId, { type: "settle" });
  const settled = viewPokerRoom(room, hostId);
  assert.equal(settled.stage, "waiting");
  assert.equal(settled.readyCount, 0);
  assert.equal(settled.showdown, null);
});

test("the table cannot be rejoined mid-hand but seats between hands", () => {
  const host = createPokerRoom("Host", 2, 3);
  const second = joinPokerRoom(host.room.code, "Second");
  applyPokerRoomAction(host.room, host.playerId, { type: "ready", stake: pokerBuyIn(2) });
  applyPokerRoomAction(host.room, second.playerId, { type: "ready", stake: pokerBuyIn(2) });
  assert.throws(() => joinPokerRoom(host.room.code, "Late"), /A hand is in progress/);
  // end the hand quickly: fold everyone
  let guard = 0;
  while (host.room.table.stage !== "showdown" && guard < 12) {
    guard += 1;
    if (host.room.table.turnIndex === null) break;
    const seat = host.room.table.seats[host.room.table.turnIndex];
    applyPokerRoomAction(host.room, seat.id, { type: "fold" });
  }
  applyPokerRoomAction(host.room, host.playerId, { type: "settle" });
  applyPokerRoomAction(host.room, second.playerId, { type: "settle" });
  const third = joinPokerRoom(host.room.code, "Third");
  assert.equal(host.room.players.length, 3);
  viewPokerRoom(host.room, third.playerId); // the new player has a valid view
});

test("moves are rejected out of turn", () => {
  const host = createPokerRoom("Host", 2);
  const guest = joinPokerRoom(host.room.code, "Guest");
  applyPokerRoomAction(host.room, host.playerId, { type: "ready", stake: pokerBuyIn(2) });
  applyPokerRoomAction(host.room, guest.playerId, { type: "ready", stake: pokerBuyIn(2) });
  assert.throws(() => applyPokerMove(getPokerRoom(host.room.code)!.table, guest.playerId, { type: "check" }), /not your turn/i);
  assert.throws(() => applyPokerRoomAction(host.room, guest.playerId, { type: "check" }), /turn/i);
});
