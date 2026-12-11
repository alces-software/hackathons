// Pure moose-pachinko parlour model: no DOM, so it can be Monte-Carlo tested in Node.
// A volley of steel balls is bought up front at BALL_PRICE per ball. Every ball
// fires into a lattice of PEG_ROWS peg rows (with a wobbling launcher and a
// 50/50 bounce at every peg) and settles into one of 13 pockets: the two rail
// pockets and the centre drain pay nothing, the near-centre nibbles pay back
// less than the ball, and the antler pockets pay 16x. Every ball's pocket is
// decided as it fires, so a whole volley settles as one banking batch even if
// the animation is cut short.

export const BALL_PRICE = 0.1;
export const MAX_BALLS = 100;
export const PEG_ROWS = 12;
export const POCKET_COUNT = 13;
export const MAX_POCKET_MULTIPLIER = 16;

// Pocket multipliers, pocket 0 is the far left rail, 6 the centre drain.
export const SLOT_MULTIPLIERS = [0, 16, 4, 1.6, 0.8, 0.5, 0, 0.5, 0.8, 1.6, 4, 16, 0];

// Launcher wobble: the ball enters one pocket off-centre with these weights.
export const LAUNCHER_JITTER: { offset: number; weight: number }[] = [
  { offset: 1, weight: 0.2 },
  { offset: 0, weight: 0.6 },
  { offset: -1, weight: 0.2 },
];

export type PachinkoRng = () => number;
export type BallPath = { jitter: number; flips: boolean[]; pocket: number };

const round2 = (value: number) => Math.round(value * 100) / 100;

function binomialRowProbability(row: number): number[] {
  const weights: number[] = [];
  let coefficient = 1;
  for (let rights = 0; rights <= row; rights += 1) {
    if (rights > 0) coefficient = (coefficient * (row - rights + 1)) / rights;
    weights.push(coefficient / 2 ** row);
  }
  return weights;
}

/**
 * Exact pocket distribution: mixture over launcher jitters of the PEG_ROWS
 * Bernoulli bounce walk, with extreme walks absorbed by the rails.
 */
export function pocketDistribution(): number[] {
  const weights = binomialRowProbability(PEG_ROWS);
  const distribution = new Array<number>(POCKET_COUNT).fill(0);
  for (const { offset, weight } of LAUNCHER_JITTER) {
    for (let rights = 0; rights <= PEG_ROWS; rights += 1) {
      const pocket = Math.max(0, Math.min(POCKET_COUNT - 1, rights + offset));
      distribution[pocket] += weight * weights[rights];
    }
  }
  return distribution;
}

/** Exact expected return per ball as a multiple of BALL_PRICE (~0.9). */
export function returnToPlayer(): number {
  const distribution = pocketDistribution();
  return distribution.reduce((sum, probability, pocket) => sum + probability * SLOT_MULTIPLIERS[pocket], 0);
}

/** Share of balls that return the stake or better (~17%). */
export function winFrequency(): number {
  const distribution = pocketDistribution();
  return distribution.reduce((sum, probability, pocket) => (SLOT_MULTIPLIERS[pocket] >= 1 ? sum + probability : sum), 0);
}

/** Share of balls the drain or rails swallow whole (~21%). */
export function swallowFrequency(): number {
  const distribution = pocketDistribution();
  return distribution[6] + distribution[0] + distribution[POCKET_COUNT - 1];
}

/** Fire one ball: launcher wobble, PEG_ROWS coin-flip bounces, rail clamped. */
export function fireBall(rng: PachinkoRng): BallPath {
  let remaining = rng();
  let jitter = LAUNCHER_JITTER[LAUNCHER_JITTER.length - 1].offset;
  for (const { offset, weight } of LAUNCHER_JITTER) {
    if (remaining < weight) {
      jitter = offset;
      break;
    }
    remaining -= weight;
  }
  const flips: boolean[] = [];
  for (let row = 0; row < PEG_ROWS; row += 1) flips.push(rng() < 0.5);
  const rights = flips.filter((flip) => flip).length;
  return { jitter, flips, pocket: Math.max(0, Math.min(POCKET_COUNT - 1, jitter + rights)) };
}

export function buildVolley(count: number, rng: PachinkoRng): BallPath[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_BALLS) {
    throw new Error(`A volley holds between 1 and ${MAX_BALLS} balls.`);
  }
  return Array.from({ length: count }, () => fireBall(rng));
}

/** Total moose bucks a pre-decided volley returns (0 if every ball is swallowed). */
export function volleyReturn(volley: BallPath[]): number {
  return round2(volley.reduce((sum, ball) => sum + BALL_PRICE * SLOT_MULTIPLIERS[ball.pocket], 0));
}

/**
 * Batch settlement against the held stake: the hold is released in full and
 * then either the net profit pays out or the net shortfall is recorded lost.
 */
export function batchSettlement(stake: number, returned: number): { profit: number; loss: number } {
  const profit = round2(returned - stake);
  const loss = round2(stake - returned);
  return { profit: profit > 0 ? profit : 0, loss: loss > 0 ? loss : 0 };
}

/** Largest possible casino cover for a volley stake (a 16 x pocket per ball). */
export function maximumVolleyReturn(stake: number): number {
  return round2(stake * MAX_POCKET_MULTIPLIER);
}

export const volleyStake = (count: number) => round2(count * BALL_PRICE);
