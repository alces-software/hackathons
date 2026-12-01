import assert from "node:assert/strict";
import test from "node:test";
import {
  choosePoolAiShot,
  createPoolGame,
  shootPoolBall,
  type PoolGame,
} from "./pool8.ts";

function sparseGame(numbers: number[], turn: 0 | 1 = 0): PoolGame {
  const game = createPoolGame();
  game.shots = 1;
  game.turn = turn;
  game.balls.forEach((ball) => { ball.potted = true; });
  const cue = game.balls.find((ball) => ball.number === 0)!;
  cue.potted = false;
  cue.x = 800;
  cue.y = 100;
  for (const number of numbers) {
    const ball = game.balls.find((candidate) => candidate.number === number)!;
    ball.potted = false;
    ball.vx = 0;
    ball.vy = 0;
  }
  return game;
}

test("rack creates one cue ball and fifteen object balls", () => {
  const game = createPoolGame();
  assert.equal(game.balls.length, 16);
  assert.equal(game.balls.filter((ball) => ball.number !== 0).length, 15);
  assert.equal(game.balls.filter((ball) => !ball.potted).length, 16);
  const rack = game.balls.filter((ball) => ball.number !== 0);
  const eight = rack.find((ball) => ball.number === 8)!;
  assert.ok(Math.abs(eight.x - (rack[0].x + 2 * (rack[1].x - rack[0].x))) < 1e-9);
  assert.equal(eight.y, 250);
  const rearRow = rack.filter((ball) => ball.x === rack[rack.length - 1].x);
  assert.deepEqual([rearRow[0].number, rearRow[rearRow.length - 1].number], [6, 15]);
  assert.notEqual(rearRow[0].number < 8, rearRow[rearRow.length - 1].number < 8);
});

test("shot simulation follows collision into a pocket and keeps the shooter's turn", () => {
  const game = sparseGame([1]);
  const target = game.balls.find((ball) => ball.number === 1)!;
  target.x = 860;
  target.y = 40;
  const result = shootPoolBall(game, 0, { dx: 1, dy: -1, power: 1 });
  assert.equal(result.firstContact, 1);
  assert.deepEqual(result.potted, [1]);
  assert.equal(result.foul, false);
  assert.equal(result.game.turn, 0);
  assert.deepEqual(result.game.groups, ["solids", "stripes"]);
  assert.ok(result.frames.length > 1);
});

test("a ball entering the visible edge of a pocket is counted as potted", () => {
  const game = sparseGame([1]);
  const cue = game.balls.find((ball) => ball.number === 0)!;
  cue.x = 300;
  cue.y = 35;
  const target = game.balls.find((ball) => ball.number === 1)!;
  target.x = 360;
  target.y = 35;

  const result = shootPoolBall(game, 0, { dx: 1, dy: 0, power: 0.4 });

  assert.ok(result.potted.includes(1));
  assert.equal(result.game.balls.find((ball) => ball.number === 1)?.potted, true);
});

test("a break pot keeps the breaker's turn while groups stay open", () => {
  const game = createPoolGame();
  game.balls.forEach((ball) => { ball.potted = true; });
  const cue = game.balls.find((ball) => ball.number === 0)!;
  cue.potted = false;
  cue.x = 150;
  cue.y = 150;
  const target = game.balls.find((ball) => ball.number === 1)!;
  target.potted = false;
  target.x = 58;
  target.y = 58;
  const result = shootPoolBall(game, 0, { dx: -1, dy: -1, power: 0.6 });
  assert.deepEqual(result.potted, [1]);
  assert.equal(result.foul, false);
  assert.equal(result.game.turn, 0);
  assert.deepEqual(result.game.groups, [null, null]);
});

test("scratch is a foul, switches turn, and gives opponent ball in hand", () => {
  const game = sparseGame([1]);
  const cue = game.balls.find((ball) => ball.number === 0)!;
  cue.x = 45;
  cue.y = 45;
  const result = shootPoolBall(game, 0, { dx: -1, dy: -1, power: 0.6 });
  assert.equal(result.scratched, true);
  assert.equal(result.foul, true);
  assert.equal(result.game.turn, 1);
  assert.equal(result.game.ballInHand, true);
});

test("a non-scratch foul leaves the cue ball on the table", () => {
  const game = sparseGame([1]);
  const cue = game.balls.find((ball) => ball.number === 0)!;
  const target = game.balls.find((ball) => ball.number === 1)!;
  target.x = 500;
  target.y = 250;
  const result = shootPoolBall(game, 0, {
    dx: target.x - cue.x,
    dy: target.y - cue.y,
    power: 0.12,
  });
  assert.equal(result.foul, true);
  assert.equal(result.scratched, false);
  assert.equal(result.game.ballInHand, true);
  assert.equal(result.game.balls.find((ball) => ball.number === 0)?.potted, false);
  assert.match(result.game.message, /no object ball was hit/);
});

test("a full-power shot can cross the table", () => {
  const game = sparseGame([]);
  const cue = game.balls.find((ball) => ball.number === 0)!;
  cue.x = 100;
  cue.y = 250;
  const result = shootPoolBall(game, 0, { dx: 1, dy: 0, power: 1 });
  const farthestX = Math.max(...result.frames.map((frame) =>
    frame.balls.find((ball) => ball.number === 0)?.x ?? 0,
  ));
  assert.ok(farthestX >= 870, `cue ball reached only x=${farthestX}`);
});

test("8 ball wins only after the shooter's group is cleared", () => {
  const legal = sparseGame([8]);
  legal.groups = ["solids", "stripes"];
  const eight = legal.balls.find((ball) => ball.number === 8)!;
  eight.x = 860;
  eight.y = 40;
  const legalResult = shootPoolBall(legal, 0, { dx: 1, dy: -1, power: 1 });
  assert.equal(legalResult.game.winner, 0);
  assert.equal(legalResult.foul, false);

  const illegal = sparseGame([1, 8]);
  illegal.groups = ["solids", "stripes"];
  const one = illegal.balls.find((ball) => ball.number === 1)!;
  one.x = 300;
  one.y = 250;
  const illegalEight = illegal.balls.find((ball) => ball.number === 8)!;
  illegalEight.x = 860;
  illegalEight.y = 40;
  const illegalResult = shootPoolBall(illegal, 0, { dx: 1, dy: -1, power: 1 });
  assert.equal(illegalResult.game.winner, 1);
  assert.equal(illegalResult.foul, true);

  const openTable = sparseGame([1, 8]);
  const openEight = openTable.balls.find((ball) => ball.number === 8)!;
  openEight.x = 860;
  openEight.y = 40;
  const openResult = shootPoolBall(openTable, 0, { dx: 1, dy: -1, power: 1 });
  assert.equal(openResult.game.winner, 1);
});

test("ball in hand requires a clear valid cue-ball placement", () => {
  const game = sparseGame([1]);
  game.ballInHand = true;
  const target = game.balls.find((ball) => ball.number === 1)!;
  target.x = 860;
  target.y = 40;
  assert.throws(() => shootPoolBall(game, 0, { dx: 1, dy: 0, power: 0.5 }), /Place the cue ball/);
  assert.throws(() => shootPoolBall(game, 0, { dx: 1, dy: 0, power: 0.5, cue: { x: 900, y: 500 } }), /Place the cue ball/);
  const result = shootPoolBall(game, 0, { dx: 1, dy: -1, power: 1, cue: { x: 800, y: 100 } });
  assert.equal(result.game.ballInHand, false);
});

test("AI chooses a valid shot toward an available target", () => {
  const game = sparseGame([1]);
  const target = game.balls.find((ball) => ball.number === 1)!;
  target.x = 500;
  target.y = 250;
  const shot = choosePoolAiShot(game, 0);
  assert.ok(Number.isFinite(shot.dx) && Number.isFinite(shot.dy));
  assert.ok(Math.hypot(shot.dx, shot.dy) > 0);
  assert.ok(shot.power >= 0.12 && shot.power <= 1);
  assert.equal(shootPoolBall(game, 0, shot).foul, false);
});

test("AI uses enough power to make a legal break", () => {
  const game = createPoolGame();
  const shot = choosePoolAiShot(game, 0);
  assert.equal(shot.power, 1);
  assert.equal(shootPoolBall(game, 0, shot).foul, false);
});

test("rejects out-of-turn and invalid-power shots", () => {
  const game = sparseGame([1]);
  assert.throws(() => shootPoolBall(game, 1, { dx: 1, dy: 0, power: 0.5 }), /not your turn/);
  assert.throws(() => shootPoolBall(game, 0, { dx: 0, dy: 0, power: 0.5 }), /valid aim/);
  assert.throws(() => shootPoolBall(game, 0, { dx: 1, dy: 0, power: 1.1 }), /valid aim/);
  assert.throws(() => shootPoolBall(game, 0, { dx: Number.MAX_VALUE, dy: Number.MAX_VALUE, power: 0.5 }), /valid aim/);
});
