// Pure code-breaker (hit and blow) vault logic: no DOM, so it can be tested in Node.
// A vault code is 4 hex digits from 0 to F, repeats allowed, so there are
// 16^4 = 65,536 codes (0000 to FFFF). A round gives 5 attempts; each miss is
// fed back as hits (right digit, right place) and blows (right digit, wrong
// place). The fifth miss is a lockout and pays nothing. Winnings follow a
// decaying odds ladder: the later you crack the code, the shorter the payout.

export const CODE_LENGTH = 4;
export const SYMBOLS = "0123456789ABCDEF";
export const SYMBOL_COUNT = SYMBOLS.length;
export const TOTAL_CODES = SYMBOL_COUNT ** CODE_LENGTH;
export const MAX_ATTEMPTS = 5;
export const CODEBREAKER_MAX_BET = 100;

// Profit odds (profit:stake) paid when the vault is cracked on the Nth guess.
// Any win also returns the stake, so a first-guess crack returns stake x 26 total.
export type PayoutOdds = { profitNumer: number; profitDenom: number; label: string };

export const PAYOUT_ODDS: PayoutOdds[] = [
  { profitNumer: 25, profitDenom: 1, label: "25:1" },
  { profitNumer: 5, profitDenom: 1, label: "5:1" },
  { profitNumer: 3, profitDenom: 2, label: "3:2" },
  { profitNumer: 1, profitDenom: 1, label: "1:1" },
  { profitNumer: 4, profitDenom: 5, label: "4:5" },
];

export type GuessFeedback = { hits: number; blows: number };

const round2 = (value: number) => Math.round(value * 100) / 100;

export function payoutOddsForAttempt(attempt: number): PayoutOdds {
  if (!Number.isInteger(attempt) || attempt < 1 || attempt > PAYOUT_ODDS.length) {
    throw new Error("Codebreaker payouts settle attempts 1 through 5 only.");
  }
  return PAYOUT_ODDS[attempt - 1];
}

export function payoutProfit(stake: number, attempt: number): number {
  const odds = payoutOddsForAttempt(attempt);
  return round2((stake * odds.profitNumer) / odds.profitDenom);
}

export function payoutTotal(stake: number, attempt: number): number {
  return round2(stake + payoutProfit(stake, attempt));
}

/**
 * Largest possible casino liability for a stake: a first-attempt crack pays
 * 25:1 profit plus the stake back (26x total), which is the route's
 * coverage requirement for every codebreaker hold.
 */
export function maximumCodebreakerReturn(stake: number): number {
  return round2(stake + payoutProfit(stake, 1));
}

/** Draw a random code as an array of 4 symbol indices via draw(max) => [0, max). */
export function generateCodeDigits(draw: (maxExclusive: number) => number): number[] {
  const digits: number[] = [];
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    const digit = draw(SYMBOL_COUNT);
    if (!Number.isInteger(digit) || digit < 0 || digit >= SYMBOL_COUNT) {
      throw new Error("The code draw produced a digit outside 0 to F.");
    }
    digits.push(digit);
  }
  return digits;
}

export function formatCode(digits: number[]): string {
  if (digits.length !== CODE_LENGTH) throw new Error("Codes must be 4 digits.");
  return digits.map((digit) => SYMBOLS[digit]).join("");
}

/** Accepts 4 characters from 0-9/A-F (case-insensitive); returns indices or null. */
export function parseCode(text: string): number[] | null {
  if (text.length !== CODE_LENGTH) return null;
  const digits = Array.from(text.toUpperCase(), (character) => SYMBOLS.indexOf(character));
  return digits.some((digit) => digit < 0) ? null : digits;
}

/**
 * Hit and blow scoring for 4 hex digits with repeats allowed. Hits are
 * counted position by position first; each pair of matched positions is then
 * spent, so blows are the per-value min of the leftover code and guess digits.
 */
export function scoreGuess(code: number[], guess: number[]): GuessFeedback {
  if (code.length !== CODE_LENGTH || guess.length !== CODE_LENGTH) {
    throw new Error("Codes must be 4 digits.");
  }
  const codeSpent = new Array<boolean>(CODE_LENGTH).fill(false);
  const guessSpent = new Array<boolean>(CODE_LENGTH).fill(false);
  let hits = 0;
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    if (guess[i] === code[i]) {
      codeSpent[i] = true;
      guessSpent[i] = true;
      hits += 1;
    }
  }
  const leftoverCode = new Array<number>(SYMBOL_COUNT).fill(0);
  const leftoverGuess = new Array<number>(SYMBOL_COUNT).fill(0);
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    if (!codeSpent[i]) leftoverCode[code[i]] += 1;
    if (!guessSpent[i]) leftoverGuess[guess[i]] += 1;
  }
  let blows = 0;
  for (let symbol = 0; symbol < SYMBOL_COUNT; symbol += 1) {
    blows += Math.min(leftoverCode[symbol], leftoverGuess[symbol]);
  }
  return { hits, blows };
}

/**
 * For 4 digits over 16 symbols exactly 14 (hits, blows) values are reachable,
 * including the win (4,0): the combination (3 hits, 1 blow) is impossible,
 * because the one unmatched position either matches (4 hits) or can never
 * carry a second copy of a digit into the code. So a guess splits any
 * consistent set into at most 13 surviving classes plus one unique winner.
 */
export const FEEDBACK_CLASS_COUNT = 14;

/**
 * Largest code set any strategy could possibly guarantee to finish within k
 * attempts: each guess ends the search for at most one code on its own and
 * routes the rest into 13 further classes that each restart the same budget.
 * f(5) = 1 + 13 x (1 + 13 x (1 + 13 x (1 + 13))) = 30,941 < 65,536 codes, so
 * five attempts provably cannot guarantee a crack; the logic floor is six.
 */
export function maxCodesGuaranteedWithin(attempts: number): number {
  let codes = 1;
  for (let spent = 1; spent < attempts; spent += 1) codes = 1 + (FEEDBACK_CLASS_COUNT - 1) * codes;
  return codes;
}

export const MIN_GUARANTEED_ATTEMPTS = (() => {
  for (let attempts = 1; attempts <= TOTAL_CODES; attempts += 1) {
    if (maxCodesGuaranteedWithin(attempts) >= TOTAL_CODES) return attempts;
  }
  return TOTAL_CODES;
})();
