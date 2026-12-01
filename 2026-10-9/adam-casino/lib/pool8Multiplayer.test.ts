import assert from "node:assert/strict";
import test from "node:test";
import {
  applyPoolRoomAction,
  createPoolRoom,
  joinPoolRoom,
  verifyPoolPlayerToken,
  viewPoolRoom,
} from "./pool8Multiplayer.ts";

test("pool room creation and join issue valid private player tokens", () => {
  const first = createPoolRoom("Ada");
  const second = joinPoolRoom(first.room.code.toLowerCase(), "Sam");
  assert.equal(first.room.players.length, 2);
  assert.equal(verifyPoolPlayerToken(first.room.code, first.playerToken), first.playerId);
  assert.equal(verifyPoolPlayerToken(first.room.code, second.playerToken), second.playerId);
  assert.equal(verifyPoolPlayerToken(first.room.code, "invalid"), null);
});

test("both pool players must be ready with matching stakes before shots", () => {
  const first = createPoolRoom("Ada");
  assert.throws(() => applyPoolRoomAction(first.room, first.playerId, { type: "ready", stake: 10 }), /Waiting for another player/);
  const second = joinPoolRoom(first.room.code, "Sam");
  applyPoolRoomAction(first.room, first.playerId, { type: "ready", stake: 10 });
  assert.throws(() => applyPoolRoomAction(first.room, second.playerId, { type: "ready", stake: 5 }), /must use/);
  applyPoolRoomAction(first.room, second.playerId, { type: "ready", stake: 10 });
  assert.equal(viewPoolRoom(first.room, first.playerId).readyCount, 2);
});

test("pool room accepts only the current player shot and publishes server result", () => {
  const first = createPoolRoom("Ada");
  const second = joinPoolRoom(first.room.code, "Sam");
  applyPoolRoomAction(first.room, first.playerId, { type: "ready", stake: 10 });
  applyPoolRoomAction(first.room, second.playerId, { type: "ready", stake: 10 });
  assert.throws(() => applyPoolRoomAction(first.room, second.playerId, {
    type: "shot",
    shot: { dx: 1, dy: 0, power: 0.6 },
  }), /not your turn/);
  applyPoolRoomAction(first.room, first.playerId, {
    type: "shot",
    shot: { dx: 1, dy: 0, power: 0.75 },
  });
  assert.equal(first.room.game.shots, 1);
  assert.ok(first.room.lastShot);
  assert.equal(viewPoolRoom(first.room, first.playerId).game.shots, 1);
});

test("both players must settle before a rematch resets the room", () => {
  const first = createPoolRoom("Ada");
  const second = joinPoolRoom(first.room.code, "Sam");
  applyPoolRoomAction(first.room, first.playerId, { type: "ready", stake: 10 });
  applyPoolRoomAction(first.room, second.playerId, { type: "ready", stake: 10 });
  first.room.game.winner = 0;
  applyPoolRoomAction(first.room, first.playerId, { type: "settle" });
  assert.equal(viewPoolRoom(first.room, first.playerId).hasSettled, true);
  assert.equal(first.room.game.winner, 0);

  applyPoolRoomAction(first.room, second.playerId, { type: "settle" });
  const rematch = viewPoolRoom(first.room, first.playerId);
  assert.equal(rematch.round, 2);
  assert.equal(rematch.winner, null);
  assert.equal(rematch.stake, null);
  assert.equal(rematch.readyCount, 0);
});
