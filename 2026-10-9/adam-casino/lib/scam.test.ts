import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SCAM_CONVERT_LOSS,
  SCAM_CONVERT_RATE,
  SCAM_DISPUTE_CLEAR_RATE,
  SCAM_DISPUTE_RATE,
  SCAM_TEMPLATES,
  SCAM_WALK_FEE,
  SCAM_WALK_EXPECTED_RETURN,
  SCAM_WINNER_FEE,
  everyTemplateIsHouseMoney,
  formatScamBody,
  maximumScamPayout,
  planScamPitch,
  resolveScamPitch,
  scamHouseEdgePercent,
  scamSettleSurvival,
  scamTakeExpectedReturn,
  walkAwayReturns,
} from "./scam.ts";
import type { ScamTemplate } from "./scam.ts";

/** Deterministic RNG that walks a fixed sequence, wrapping around. */
function sequenceRng(values: number[]) {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

/** Small, well-mixing PRNG for Monte-Carlo runs. */
function makePrng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

const templateById = (id: string): ScamTemplate => {
  const found = SCAM_TEMPLATES.find((candidate) => candidate.id === id);
  assert.ok(found, `missing template ${id}`);
  return found;
};

const pitchFor = (template: ScamTemplate, stake = 10, roundId = 1) => ({
  roundId,
  template,
  stake,
  promisedPayout: Math.round(stake * template.promiseMultiple * 100) / 100,
  expiresInSeconds: 60,
});

test("every template is house money when taking the deal", () => {
  assert.equal(everyTemplateIsHouseMoney(), true);
  for (const template of SCAM_TEMPLATES) {
    const edge = scamHouseEdgePercent(template);
    assert.ok(edge > 0, `${template.id} should have a positive house edge, got ${edge}`);
    assert.ok(edge < 100, `${template.id} edge should stay sane, got ${edge}`);
  }
});

test("walking away always loses exactly the protection fee", () => {
  assert.equal(walkAwayReturns(100), Math.round(100 * (1 - SCAM_WALK_FEE) * 100) / 100);
  assert.equal(walkAwayReturns(1), 1 - SCAM_WALK_FEE);
  assert.ok(SCAM_WALK_EXPECTED_RETURN < 1);
});

test("expected return decomposes into survival, multiple, fee and conversion factors", () => {
  for (const template of SCAM_TEMPLATES) {
    const survival = scamSettleSurvival();
    const expected = template.genuineRate * template.paysRate * survival
      * template.promiseMultiple * (1 - SCAM_WINNER_FEE) * (1 - SCAM_CONVERT_RATE * SCAM_CONVERT_LOSS);
    assert.ok(
      Math.abs(scamTakeExpectedReturn(template) - expected) < 1e-9,
      `${template.id} closed form drifted`,
    );
  }
});

test("failing the genuine roll fakes the pitch", () => {
  const template = templateById("moose-doubler");
  // First roll 0.9 >= genuineRate 0.66 -> fake before any other roll happens.
  const outcome = resolveScamPitch(pitchFor(template), () => 0.9);
  assert.deepEqual(outcome, { kind: "fake" });
});

test("genuine pitch but counterparty never pays ghosts the deal", () => {
  const template = templateById("moose-doubler");
  // 0.1 < 0.66 genuine; 0.9 >= 0.85 pays -> ghosted. The single-value RNG
  // returns 0.9 for every roll, which the first branch cannot reach again.
  const outcome = resolveScamPitch(pitchFor(template), sequenceRng([0.1, 0.9, 0.05, 0.05]));
  assert.deepEqual(outcome, { kind: "ghosted" });
});

test("a paying genuine pitch returns the stake times the promised multiple, fee-clipped", () => {
  const template = templateById("moose-doubler");
  // 0.1 genuine, 0.1 pays, 0.9 not disputed, 0.9 not converted.
  const outcome = resolveScamPitch(pitchFor(template), sequenceRng([0.1, 0.1, 0.9, 0.9]));
  assert.deepEqual(outcome, { kind: "paid", paid: 18.8, converted: false, disputed: false });
  // 10 x 2 x 0.94 = 18.8, exactly.
});

test("converted payments lose the conversion cut", () => {
  const template = templateById("legit-lookalike");
  // 0.1 genuine, 0.1 pays, 0.9 not disputed, 0.1 converted.
  const outcome = resolveScamPitch(pitchFor(template, 100), sequenceRng([0.1, 0.1, 0.9, 0.1]));
  const expected = Math.round(100 * 2 * (1 - SCAM_WINNER_FEE) * (1 - SCAM_CONVERT_LOSS) * 100) / 100;
  assert.deepEqual(outcome, { kind: "paid", paid: expected, converted: true, disputed: false });
});

test("frozen: disputed payments occasionally never clear", () => {
  const template = templateById("legit-lookalike");
  // 0.1 genuine, 0.1 pays, 0.1 disputed, 0.95 >= 0.92 clear-rate -> frozen.
  const outcome = resolveScamPitch(pitchFor(template, 50), sequenceRng([0.1, 0.1, 0.1, 0.95]));
  assert.deepEqual(outcome, { kind: "frozen" });
});

test("disputed payments that clear still pay, flagged as disputed", () => {
  const template = templateById("legit-lookalike");
  // 0.1 genuine, 0.1 pays, 0.1 disputed, 0.1 clears, 0.9 not converted.
  const outcome = resolveScamPitch(pitchFor(template, 50), sequenceRng([0.1, 0.1, 0.1, 0.1, 0.9]));
  assert.equal(outcome.kind, "paid");
  if (outcome.kind === "paid") {
    assert.equal(outcome.disputed, true);
    assert.equal(outcome.paid, Math.round(50 * 2 * (1 - SCAM_WINNER_FEE) * 100) / 100);
  }
});

test("Monte-Carlo take EV matches the closed form within tolerance", () => {
  const trials = 200_000;
  for (const template of SCAM_TEMPLATES) {
    const rng = makePrng(0x5f37a91 + template.promiseMultiple * 7919);
    let returned = 0;
    for (let trial = 0; trial < trials; trial += 1) {
      const outcome = resolveScamPitch(pitchFor(template, 1, trial), rng);
      if (outcome.kind === "paid") returned += outcome.paid;
    }
    const simulated = returned / trials;
    const closed = scamTakeExpectedReturn(template);
    assert.ok(
      Math.abs(simulated - closed) < 0.025,
      `${template.id}: simulated ${simulated.toFixed(4)} vs closed ${closed.toFixed(4)}`,
    );
  }
});

test("Monte-Carlo: every outcome kind occurs for a mid-rate template", () => {
  const seen = new Set<string>();
  const rng = makePrng(42);
  for (let trial = 0; trial < 5000; trial += 1) {
    seen.add(resolveScamPitch(pitchFor(templateById("trippler-prince"), 1, trial), rng).kind);
  }
  for (const kind of ["fake", "ghosted", "paid", "frozen"]) {
    assert.ok(seen.has(kind), `expected to observe ${kind} at least once`);
  }
});

test("planScamPitch picks every template and honours the stake", () => {
  const seen = new Set<string>();
  const rng = makePrng(7);
  for (let trial = 0; trial < 1000; trial += 1) {
    const pitch = planScamPitch(trial, 25, rng);
    seen.add(pitch.template.id);
    assert.equal(pitch.stake, 25);
    assert.equal(pitch.promisedPayout, Math.round(25 * pitch.template.promiseMultiple * 100) / 100);
    assert.ok(pitch.expiresInSeconds >= 45 && pitch.expiresInSeconds < 115);
  }
  assert.equal(seen.size, SCAM_TEMPLATES.length);
});

test("formatScamBody fills the placeholders with figures", () => {
  const body = formatScamBody(templateById("moose-doubler"), 40);
  assert.ok(body.includes("40.00 moose bucks"));
  assert.ok(body.includes("80.00 moose bucks"));
  assert.ok(!body.includes("{{"));
});

test("maximum payout covers the resolver's real worst case", () => {
  const worst = Math.max(...SCAM_TEMPLATES.map((template) => template.promiseMultiple));
  const stake = 100;
  const maximum = maximumScamPayout(stake);
  assert.ok(maximum >= stake * worst * (1 - SCAM_WINNER_FEE), `maximum ${maximum} must cover the clipped multiple`);
  assert.ok(maximum <= stake * worst + 0.01, "maximum should stay near the worst promise");
});

test("settle survival matches the dispute knobs", () => {
  assert.equal(scamSettleSurvival(), (1 - SCAM_DISPUTE_RATE) + SCAM_DISPUTE_RATE * SCAM_DISPUTE_CLEAR_RATE);
});
