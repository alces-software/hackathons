import assert from "node:assert/strict";
import test from "node:test";
import {
  CODE_LENGTH,
  FEEDBACK_CLASS_COUNT,
  MAX_ATTEMPTS,
  MIN_GUARANTEED_ATTEMPTS,
  PAYOUT_ODDS,
  SYMBOL_COUNT,
  SYMBOLS,
  TOTAL_CODES,
  formatCode,
  generateCodeDigits,
  maxCodesGuaranteedWithin,
  maximumCodebreakerReturn,
  parseCode,
  payoutOddsForAttempt,
  payoutProfit,
  payoutTotal,
  scoreGuess,
} from "./codebreaker.ts";

const seqRng = (...values: number[]): (() => number) => {
  let i = 0;
  return () => values[i++ % values.length];
};

const digitsOf = (code: string): number[] =>
  Array.from(code, (character) => SYMBOLS.indexOf(character));

test("the vault is 4 hex digits with 65,536 possible codes", () => {
  assert.equal(CODE_LENGTH, 4);
  assert.equal(SYMBOL_COUNT, 16);
  assert.equal(TOTAL_CODES, 65536);
  assert.equal(SYMBOLS, "0123456789ABCDEF");
});

test("formatCode renders symbol indices as uppercase hex", () => {
  assert.equal(formatCode([0, 0, 0, 0]), "0000");
  assert.equal(formatCode([15, 15, 15, 15]), "FFFF");
  assert.equal(formatCode([10, 3, 15, 0]), "A3F0");
});

test("generateCodeDigits honours the injected draw and rejects bad draws", () => {
  assert.deepEqual(generateCodeDigits(seqRng(0)), [0, 0, 0, 0]);
  assert.deepEqual(generateCodeDigits(seqRng(15)), [15, 15, 15, 15]);
  assert.deepEqual(generateCodeDigits(() => 15), [15, 15, 15, 15]);
  assert.throws(() => generateCodeDigits(() => 16), /outside 0 to F/);
  assert.throws(() => generateCodeDigits(() => -1), /outside 0 to F/);
  assert.throws(() => generateCodeDigits(() => 2.5), /outside 0 to F/);
});

test("parseCode accepts 0-9/A-F in any case and rejects junk", () => {
  assert.deepEqual(parseCode("0000"), [0, 0, 0, 0]);
  assert.deepEqual(parseCode("ffff"), [15, 15, 15, 15]);
  assert.deepEqual(parseCode("A3F0"), [10, 3, 15, 0]);
  assert.equal(parseCode("a3f"), null); // short
  assert.equal(parseCode("A3F00"), null); // long
  assert.equal(parseCode("A3G0"), null); // G is not a hex symbol
  assert.equal(parseCode("A3 0"), null); // whitespace is not a symbol
});

test("scoreGuess counts hits and blows for the classic duplicate cases", () => {
  assert.deepEqual(scoreGuess(digitsOf("0000"), digitsOf("0000")), { hits: 4, blows: 0 });
  assert.deepEqual(scoreGuess(digitsOf("0000"), digitsOf("1111")), { hits: 0, blows: 0 });
  assert.deepEqual(scoreGuess(digitsOf("1234"), digitsOf("4321")), { hits: 0, blows: 4 });
  assert.deepEqual(scoreGuess(digitsOf("1234"), digitsOf("5678")), { hits: 0, blows: 0 });
  assert.deepEqual(scoreGuess(digitsOf("1234"), digitsOf("1235")), { hits: 3, blows: 0 });
  assert.deepEqual(scoreGuess(digitsOf("1235"), digitsOf("1234")), { hits: 3, blows: 0 });
});

test("scoreGuess never double-counts a hit as a blow", () => {
  // "0111" has three 1s; a guess of four 1s must score 3 hits and 0 blows.
  assert.deepEqual(scoreGuess(digitsOf("0111"), digitsOf("1111")), { hits: 3, blows: 0 });
  // ABBB vs BBB4: three Bs on each side — two line up as hits, the third pair
  // scores a single blow, and the unmatched A/4 stay unused.
  assert.deepEqual(scoreGuess(digitsOf("ABBB"), digitsOf("BBB4")), { hits: 2, blows: 1 });
  // Two leftover 1s pair as exactly two blows; the guess's spare 3s stay unused.
  assert.deepEqual(scoreGuess(digitsOf("1100"), digitsOf("3311")), { hits: 0, blows: 2 });
  // Leftover digits pair symmetrically without burning matched positions.
  assert.deepEqual(scoreGuess(digitsOf("0011"), digitsOf("0101")), { hits: 2, blows: 2 });
  assert.deepEqual(scoreGuess(digitsOf("0011"), digitsOf("0000")), { hits: 2, blows: 0 });
  assert.deepEqual(scoreGuess(digitsOf("F0F0"), digitsOf("0FF0")), { hits: 2, blows: 2 });
});

test("scoreGuess is symmetric in the multiset sense for disjoint positions", () => {
  assert.deepEqual(scoreGuess(digitsOf("0FF0"), digitsOf("F00F")), { hits: 0, blows: 4 });
  assert.deepEqual(scoreGuess(digitsOf("F00F"), digitsOf("0FF0")), { hits: 0, blows: 4 });
});

test("scoring is deterministic and the win feedback is (4,0)", () => {
  const code = digitsOf("7F3A");
  assert.deepEqual(scoreGuess(code, digitsOf("7F3A")), { hits: 4, blows: 0 });
  const repeated = scoreGuess(code, digitsOf("7F3A"));
  assert.deepEqual(repeated, scoreGuess(code, digitsOf("7F3A")));
});

test("feedback classes stay within 14, the win is (4,0), and (3 hits, 1 blow) is unreachable", () => {
  const classes = new Set<string>();
  const bruteForce = (guess: number[]) => {
    classes.clear();
    for (let value = 0; value < TOTAL_CODES; value += 1) {
      const code = [(value >> 12) & 15, (value >> 8) & 15, (value >> 4) & 15, value & 15];
      const { hits, blows } = scoreGuess(code, guess);
      classes.add(`${hits},${blows}`);
    }
  };
  const distinct = parseCode("0123") as number[];
  const repeating = parseCode("A0A0") as number[];
  const doubles = parseCode("00FF") as number[];
  for (const guess of [distinct, repeating, doubles]) {
    bruteForce(guess);
    // A repeating guess splits into fewer classes, which only tightens the
    // counting bound below; no guess can exceed the 14-class cap.
    assert.ok(classes.size <= FEEDBACK_CLASS_COUNT, `guess ${formatCode(guess)} exceeds the class cap`);
    assert.ok(!classes.has("3,1"), "(3 hits, 1 blow) is impossible");
    assert.ok(classes.has("4,0"), "the win class exists");
  }
  // An all-distinct guess really does split every code across all 14 classes.
  bruteForce(distinct);
  assert.equal(classes.size, FEEDBACK_CLASS_COUNT);
});

test("no strategy can force a crack in five attempts, so the floor is six", () => {
  // f(1) = 1, then every extra attempt multiplies the reachable codes by 13
  // (one unique winner plus 13 feedback classes) and adds one.
  assert.equal(maxCodesGuaranteedWithin(1), 1);
  assert.equal(maxCodesGuaranteedWithin(2), 14);
  assert.equal(maxCodesGuaranteedWithin(3), 183);
  assert.equal(maxCodesGuaranteedWithin(4), 2380);
  assert.equal(maxCodesGuaranteedWithin(5), 30941);
  assert.equal(maxCodesGuaranteedWithin(6), 402234);
  assert.ok(maxCodesGuaranteedWithin(5) < TOTAL_CODES, "five attempts cover fewer codes than exist");
  assert.ok(maxCodesGuaranteedWithin(6) >= TOTAL_CODES, "six attempts can in principle cover every code");
  assert.equal(MIN_GUARANTEED_ATTEMPTS, 6);
});

test("the payout ladder matches the table", () => {
  assert.deepEqual(PAYOUT_ODDS.map((odds) => `${odds.profitNumer}:${odds.profitDenom}`), [
    "25:1",
    "5:1",
    "3:2",
    "1:1",
    "4:5",
  ]);
  assert.equal(PAYOUT_ODDS.length, MAX_ATTEMPTS);
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    assert.deepEqual(payoutOddsForAttempt(attempt), PAYOUT_ODDS[attempt - 1]);
  }
});

test("payoutProfit converts fraction odds to profit with cent rounding", () => {
  assert.equal(payoutProfit(100, 1), 2500);
  assert.equal(payoutProfit(100, 2), 500);
  assert.equal(payoutProfit(100, 3), 150);
  assert.equal(payoutProfit(100, 4), 100);
  assert.equal(payoutProfit(100, 5), 80);
  assert.equal(payoutProfit(25, 1), 625);
  assert.equal(payoutProfit(7, 3), 10.5);
  assert.equal(payoutProfit(3, 3), 4.5);
  assert.equal(payoutProfit(5, 5), 4);
  assert.equal(payoutProfit(0.01, 5), 0.01); // rounds to the cent
  assert.throws(() => payoutProfit(10, 0), /1 through 5/);
  assert.throws(() => payoutProfit(10, 6), /1 through 5/);
  assert.throws(() => payoutProfit(10, 2.5), /1 through 5/);
});

test("payout total adds the stake back and the 25:1 tier sizes the house cover", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((attempt) => payoutTotal(100, attempt)), [2600, 600, 250, 200, 180]);
  assert.equal(maximumCodebreakerReturn(100), payoutTotal(100, 1));
  assert.equal(maximumCodebreakerReturn(7), 182);
});
