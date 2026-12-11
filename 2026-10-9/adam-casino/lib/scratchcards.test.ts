import assert from "node:assert/strict";
import test from "node:test";
import {
  CHERRY_INDEX,
  CURSED_TICKETS,
  LOG_INDEX,
  PANELS,
  QUEEN_INDEX,
  SCRATCH_OUTCOMES,
  SYMBOLS,
  WILD_WINS,
  WILD_INDEX,
  drawCard,
  drawPanel,
  maximumScratchPayout,
  pairPayout,
  scratchCardWin,
  scratchMatchLabel,
  scratchRTP,
  triplePayout,
  winFraction,
} from "./scratchcards.ts";

const symbolIndex = (id: string) => SYMBOLS.findIndex((symbol) => symbol.id === id);

const lcg = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};

test("the symbol table sums to exactly 100 weight with the queen unreachable", () => {
  const totalWeight = SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);
  assert.ok(Math.abs(totalWeight - 100) < 1e-9, `weights sum to ${totalWeight}`);
  const queen = SYMBOLS[QUEEN_INDEX];
  assert.equal(queen.id, "queen");
  assert.equal(queen.weight, 0);
  assert.equal(SYMBOLS[CHERRY_INDEX].value, 1, "two cherries are the base prize");
  assert.equal(SYMBOLS[WILD_INDEX].id, "moose");
  assert.equal(SYMBOLS[WILD_INDEX].wild, true);
});

test("the delivered win chance is exactly one in 3.48 tickets", () => {
  const fraction = winFraction();
  assert.ok(Math.abs(fraction - 1 / 3.48) < 1e-9, `delivered win rate ${fraction} vs 1/3.48 = ${1 / 3.48}`);
  assert.ok(Math.abs(fraction * 3.48 - 1) < 1e-11, `3.48 x fraction = ${fraction * 3.48}`);
});

test("two cherries pay the base and prize pairs respect the equal-bet floor", () => {
  const cherry = CHERRY_INDEX;
  const lemon = symbolIndex("lemon");
  const diamond = symbolIndex("diamond");
  const logIndex = LOG_INDEX;
  // two cherries are the base: exactly the stake back
  assert.equal(scratchCardWin([cherry, cherry, lemon]), 1);
  assert.equal(scratchCardWin([lemon, cherry, cherry]), 1);
  // prize pairs pay their stated value (never below the stake)
  assert.equal(pairPayout(SYMBOLS[lemon]), 1.99);
  assert.equal(scratchCardWin([lemon, lemon, cherry]), 1.99);
  assert.equal(scratchCardWin([diamond, diamond, cherry]), 314.5);
  // the log is the listed consolation tier: it pays below the stake by design
  assert.equal(pairPayout(SYMBOLS[logIndex]), 0.32);
  assert.equal(scratchCardWin([logIndex, logIndex, cherry]), 0.32);
  // mismatched panels pay nothing
  assert.equal(scratchCardWin([cherry, lemon, diamond]), 0);
});

test("three of a kind pays the stated prize in full", () => {
  const cherry = CHERRY_INDEX;
  const diamond = symbolIndex("diamond");
  const logIndex = LOG_INDEX;
  assert.equal(scratchCardWin([cherry, cherry, cherry]), 3);
  assert.equal(triplePayout(SYMBOLS[cherry]), 3);
  assert.equal(scratchCardWin([diamond, diamond, diamond]), 943.5);
  assert.equal(triplePayout(SYMBOLS[diamond]), 943.5);
  // the log triple is the consolation triple
  assert.equal(triplePayout(SYMBOLS[logIndex]), 0.96);
  assert.equal(scratchCardWin([logIndex, logIndex, logIndex]), 0.96);
});

test("the moose is wild: it completes pairs, and two or three wilds pay their tiers", () => {
  const cherry = CHERRY_INDEX;
  const diamond = symbolIndex("diamond");
  const moose = WILD_INDEX;
  const lemon = symbolIndex("lemon");
  const logIndex = LOG_INDEX;
  // the moose joins a real pair to complete the triple
  assert.equal(scratchCardWin([cherry, cherry, moose]), 3);
  assert.equal(scratchCardWin([moose, diamond, diamond]), 943.5);
  // two wilds pair up for 2x regardless of the third panel
  assert.equal(scratchCardWin([moose, moose, cherry]), 2);
  assert.equal(scratchCardWin([moose, moose, diamond]), 2);
  // three wilds pay exactly 3x the bet
  assert.equal(scratchCardWin([moose, moose, moose]), 3);
  // a lone moose beside unmatched panels does nothing
  assert.equal(scratchCardWin([moose, diamond, lemon]), 0);
  assert.equal(scratchCardWin([lemon, moose, moose]), 2);
  // the wild completes the log consulation into its listed triple
  assert.equal(scratchCardWin([logIndex, logIndex, moose]), 0.96);
});

test("match labels read naturally", () => {
  const lemon = symbolIndex("lemon");
  const cherry = CHERRY_INDEX;
  const moose = WILD_INDEX;
  const bell = symbolIndex("bell");
  assert.equal(scratchMatchLabel([lemon, cherry, cherry]), "a pair of cherries");
  assert.equal(scratchMatchLabel([lemon, lemon, lemon]), "three lemons");
  assert.equal(scratchMatchLabel([cherry, lemon, cherry]), "a pair of cherries");
  assert.equal(scratchMatchLabel([cherry, cherry, moose]), "three cherries (the moose joined)");
  assert.equal(scratchMatchLabel([moose, moose, lemon]), "a pair of wilds");
  assert.equal(scratchMatchLabel([moose, moose, moose]), "three wilds");
  assert.equal(scratchMatchLabel([cherry, lemon, bell]), "no match");
});

test("drawPanel never deals the queen and respects the odds", () => {
  const rng = lcg(2026);
  const counts = new Array(SYMBOLS.length).fill(0);
  const draws = 100000;
  for (let i = 0; i < draws; i += 1) {
    const index = drawPanel(rng);
    assert.notEqual(index, QUEEN_INDEX, "the queen must only print on cursed tickets");
    counts[index] += 1;
  }
  for (let index = 0; index < SYMBOLS.length; index += 1) {
    const expected = SYMBOLS[index].weight / 100;
    assert.ok(Math.abs(counts[index] / draws - expected) < 0.005, `symbol ${SYMBOLS[index].id}`);
  }
});

test("exactly one ticket in a thousand is cursed and pays nothing", () => {
  const rng = lcg(77);
  const draws = 200000;
  let cursed = 0;
  let misprinted = false;
  for (let i = 0; i < draws; i += 1) {
    const card = drawCard(rng);
    if (card.cursed) {
      cursed += 1;
      if (card.win !== 0) misprinted = true;
    }
  }
  assert.ok(!misprinted, "the robot keeps the whole stake");
  const frequency = cursed / draws;
  assert.ok(frequency > 0.0007 && frequency < 0.0013, `cursed frequency ${frequency}`);
  assert.equal(CURSED_TICKETS / SCRATCH_OUTCOMES, 0.001);
});

test("cursed tickets print cherry, cherry and the queen", () => {
  const rng = lcg(1000);
  let card = null;
  for (let i = 0; i < 50000 && !card; i += 1) {
    const draw = drawCard(rng);
    if (draw.cursed) card = draw;
  }
  assert.ok(card, "a cursed ticket should appear within 50,000 draws");
  assert.deepEqual(card.panels, [CHERRY_INDEX, CHERRY_INDEX, QUEEN_INDEX]);
  assert.equal(card.win, 0);
});

test("return to player is priced near 94 and honoured by simulation", () => {
  const exact = scratchRTP();
  assert.ok(exact > 0.935 && exact < 0.945, `RTP ${exact}`);
  const rng = lcg(31415);
  const cards = 400000;
  let empirical = 0;
  for (let i = 0; i < cards; i += 1) empirical += drawCard(rng).win;
  assert.ok(Math.abs(empirical / cards - exact) < 0.02, `empirical ${empirical / cards} vs ${exact}`);
});

test("the biggest cover is a diamond triple, 943.5x the stake", () => {
  assert.equal(maximumScratchPayout(1), 943.5);
  assert.equal(maximumScratchPayout(0.5), 471.75);
  assert.equal(maximumScratchPayout(25), 23587.5);
  assert.equal(WILD_WINS.pair, 2);
  assert.equal(WILD_WINS.triple, 3);
  void PANELS;
});
