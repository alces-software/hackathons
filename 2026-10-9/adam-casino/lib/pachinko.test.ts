import assert from "node:assert/strict";
import test from "node:test";
import {
  BALL_PRICE,
  MAX_BALL_PRICE,
  MAX_BALLS,
  POCKET_COUNT,
  SLOT_MULTIPLIERS,
  batchSettlement,
  buildVolley,
  fireBall,
  maximumVolleyReturn,
  pocketDistribution,
  returnToPlayer,
  swallowFrequency,
  validateBallPrice,
  volleyReturn,
  volleyStake,
  winFrequency,
} from "./pachinko.ts";

const lcg = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};

test("the parlour is 13 pockets with the antler pockets paying 16x", () => {
  assert.equal(POCKET_COUNT, 13);
  assert.equal(SLOT_MULTIPLIERS.length, POCKET_COUNT);
  assert.equal(BALL_PRICE, 0.1);
  assert.equal(MAX_BALLS, 100);
  // symmetric payout ladder, nibbles pay under par, rails and drain pay zero
  for (let pocket = 0; pocket < POCKET_COUNT; pocket += 1) {
    assert.equal(SLOT_MULTIPLIERS[pocket], SLOT_MULTIPLIERS[POCKET_COUNT - 1 - pocket]);
  }
  assert.equal(SLOT_MULTIPLIERS[6], 0);
  assert.equal(SLOT_MULTIPLIERS[1], 16);
  assert.equal(Math.max(...SLOT_MULTIPLIERS), 16);
});

test("the exact pocket distribution sums to one and matches the priced model", () => {
  const distribution = pocketDistribution();
  assert.equal(distribution.length, POCKET_COUNT);
  const total = distribution.reduce((sum, probability) => sum + probability, 0);
  assert.ok(Math.abs(total - 1) < 1e-9, `distribution sums to ${total}`);
  const centre = distribution[6];
  assert.ok(centre > 0.2 && centre < 0.23, `centre probability ${centre}`);
  assert.ok(distribution[1] > 0.004 && distribution[1] < 0.006, `antler probability ${distribution[1]}`);
});

test("payout table is priced to the real odds (RTP about 90 percent)", () => {
  const exact = returnToPlayer();
  assert.ok(exact > 0.88 && exact < 0.92, `RTP ${exact}`);
  assert.ok(winFrequency() > 0.16 && winFrequency() < 0.18, `win frequency ${winFrequency()}`);
  assert.ok(swallowFrequency() > 0.2 && swallowFrequency() < 0.22, `swallow frequency ${swallowFrequency()}`);

  // Independent Monte Carlo cross-check of the analytic distribution.
  const rng = lcg(20261211);
  const samples = 400000;
  let empirical = 0;
  const tallies = new Array<number>(POCKET_COUNT).fill(0);
  for (let i = 0; i < samples; i += 1) {
    const pocket = fireBall(rng).pocket;
    tallies[pocket] += 1;
    empirical += SLOT_MULTIPLIERS[pocket];
  }
  assert.ok(Math.abs(empirical / samples - exact) < 0.01, `empirical RTP ${empirical / samples} vs ${exact}`);
  for (let pocket = 0; pocket < POCKET_COUNT; pocket += 1) {
    assert.ok(Math.abs(tallies[pocket] / samples - pocketDistribution()[pocket]) < 0.005, `pocket ${pocket}`);
  }
});

test("fireBall always lands in range and buildVolley is deterministic under a seed", () => {
  const rng = lcg(7);
  for (let i = 0; i < 10000; i += 1) {
    const pocket = fireBall(rng).pocket;
    assert.ok(pocket >= 0 && pocket < POCKET_COUNT);
  }
  const seeded = lcg(99);
  const volley = buildVolley(25, seeded).map((ball) => ball.pocket);
  const replay = buildVolley(25, lcg(99)).map((ball) => ball.pocket);
  assert.deepEqual(volley, replay);
});

test("buildVolley validates its size in both directions", () => {
  assert.throws(() => buildVolley(0, lcg(1)), /between 1 and 100/);
  assert.throws(() => buildVolley(101, lcg(1)), /between 1 and 100/);
  assert.throws(() => buildVolley(10.5, lcg(1)), /between 1 and 100/);
  assert.equal(buildVolley(100, lcg(2)).length, 100);
});

test("volley return scales with the ball price", () => {
  // A seeded volley returns something in range; a hand-fed antler pays per its
  // price; a hand-fed drain pays nothing.
  const balls = buildVolley(50, lcg(4));
  assert.equal(balls.length, 50);
  const returned = volleyReturn(balls, BALL_PRICE);
  assert.ok(returned >= 0 && returned <= BALL_PRICE * 16 * 50);
  const singleJackpot = [{ jitter: 2, flips: [], pocket: 1 }];
  assert.equal(volleyReturn(singleJackpot, BALL_PRICE), 1.6);
  assert.equal(volleyReturn(singleJackpot, 100), 1600);
  const emptied = [{ jitter: 0, flips: [], pocket: 6 }];
  assert.equal(volleyReturn(emptied, BALL_PRICE), 0);
});

test("batch settlement splits profit and loss without double counting", () => {
  assert.deepEqual(batchSettlement(10, 12), { profit: 2, loss: 0 });
  assert.deepEqual(batchSettlement(10, 7.5), { profit: 0, loss: 2.5 });
  assert.deepEqual(batchSettlement(10, 10), { profit: 0, loss: 0 });
  assert.deepEqual(batchSettlement(3 * BALL_PRICE, 0.25), { profit: 0, loss: 0.05 });
  assert.deepEqual(batchSettlement(0, 0), { profit: 0, loss: 0 });
});

test("stake helpers round cleanly for the banking route", () => {
  assert.equal(volleyStake(10, BALL_PRICE), 1);
  assert.equal(volleyStake(25, BALL_PRICE), 2.5);
  assert.equal(volleyStake(100, BALL_PRICE), 10);
  assert.equal(volleyStake(7, BALL_PRICE), 0.7);
  assert.equal(volleyStake(25, 0.15), 3.75);
  assert.equal(volleyStake(10, MAX_BALL_PRICE), 1000);
  assert.equal(volleyStake(100, MAX_BALL_PRICE), 10000);
  assert.equal(maximumVolleyReturn(1000), 16000);
  assert.equal(maximumVolleyReturn(2.5), 40);
});

test("ball price validates the full plinko range in whole cents", () => {
  assert.equal(validateBallPrice(BALL_PRICE), 0.1);
  assert.equal(validateBallPrice(MAX_BALL_PRICE), 100);
  assert.equal(validateBallPrice(1), 1);
  assert.equal(validateBallPrice(2.5), 2.5);
  assert.throws(() => validateBallPrice(0.09), /between 0.1 and 100/);
  assert.throws(() => validateBallPrice(0), /between 0.1 and 100/);
  assert.throws(() => validateBallPrice(100.01), /between 0.1 and 100/);
  assert.throws(() => validateBallPrice(NaN), /between 0.1 and 100/);
  assert.throws(() => validateBallPrice(1.005), /whole moose cents/);
  assert.throws(() => validateBallPrice(0.333), /whole moose cents/);
});
