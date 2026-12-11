// Jam Garage engine: tap cars out of a packed lot, match three of a colour.
// Every deal is built around a known winning tap order, so it is always solvable.
import { browserRng, round2, type Rng } from "./arcade.ts";

export const COLS = 7;
export const ROWS = 8;
export const TRAY_SIZE = 7;
export const CAR_MATCH_MAX_BET = 40;
// Payout ladder by boosters used: each power-up drops the clearing multiple
// a step further, so the second booster still costs real money.
export const CAR_MATCH_PAYOUT_LADDER = [2.4, 1.7, 0.85] as const;
export const CLEAN_MULTIPLE = CAR_MATCH_PAYOUT_LADDER[0]; // no boosters
export const ONE_BOOST_MULTIPLE = CAR_MATCH_PAYOUT_LADDER[1]; // one booster
export const BOOSTED_MULTIPLE = CAR_MATCH_PAYOUT_LADDER[2]; // both boosters
/** The clearing multiple after N boosters (clamped at the ladder's end). */
export function carMatchMultiple(boosterCount: number) {
  return CAR_MATCH_PAYOUT_LADDER[Math.max(0, Math.min(boosterCount, CAR_MATCH_PAYOUT_LADDER.length - 1))];
}
export const PAINTS = ["#ff4d5e", "#2f8cff", "#ffc928", "#32c56b", "#a45cff", "#ff8a2a", "#ff6fc4", "#19c7d4"];
export const maximumCarMatchPayout = (stake: number) => round2(stake * CLEAN_MULTIPLE);

/**
 * Force every completed match out of the tray, however the tray came to be.
 * This is the single invariant that keeps the bank from refusing a triple:
 * a settled tray must never hold all three cars of a colour, or the slot
 * logic strands them and the round is lost by overflow instead of clearing.
 */
export function normalizeTray(tray: number[]): number[] {
  let next = [...tray];
  let changed = true;
  while (changed) {
    changed = false;
    // Colours are tray entries (indices into PAINTS), so scan every value a
    // tray could legally hold rather than the paints themselves.
    for (const color in PAINTS) {
      if (next.filter((c) => c === Number(color)).length >= 3) {
        next = next.filter((c) => c !== Number(color));
        changed = true;
      }
    }
  }
  return next;
}

// Difficulty: three hidden tunnel queues, twelve cars deep, and half of the
// visible cars start face-down until their bay is reachable. Layout totals
// 84 cars (42 plain + 2×3 lift + 3×12 tunnel feed) = 28 exact triples.
export const TUNNELS = 3;
export const TUNNEL_DEPTH = 12;
export const MYSTERY_RATE = 0.5;

export type Car = { color: number; mystery: boolean };
export type Cell =
  | { type: "wall" }
  | { type: "tunnel"; to: number }
  // cars[0] is on show; the rest wait in a tunnel or elevator underneath.
  | { type: "floor"; cars: Car[]; feed?: "tunnel" | "lift" };

export function neighbours(i: number) {
  const r = Math.floor(i / COLS), c = i % COLS;
  return [r > 0 ? i - COLS : -1, r < ROWS - 1 ? i + COLS : -1, c > 0 ? i - 1 : -1, c < COLS - 1 ? i + 1 : -1].filter((n) => n >= 0);
}

/** Cars that can drive out: reachable from the bottom exit through empty bays. */
export function openCells(lot: Cell[]) {
  const open = new Set<number>();
  const seen = new Set<number>();
  const queue = Array.from({ length: COLS }, (_, i) => COLS * (ROWS - 1) + i);
  while (queue.length) {
    const i = queue.pop()!;
    if (seen.has(i)) continue;
    seen.add(i);
    const cell = lot[i];
    if (cell.type !== "floor") continue;
    if (cell.cars.length) open.add(i);
    else queue.push(...neighbours(i));
  }
  return open;
}

const pick = <T,>(rng: Rng, list: T[]) => list[Math.floor(rng() * list.length)];
const blank = (): Car => ({ color: 0, mystery: false });

function layout(rng: Rng): Cell[] | null {
  const lot: Cell[] = Array.from({ length: COLS * ROWS }, () => ({ type: "floor", cars: [blank()] }));
  const free = () => lot.flatMap((cell, i) => (i < COLS * (ROWS - 1) && cell.type === "floor" && !cell.feed ? [i] : []));
  for (let n = 0; n < 6; n++) lot[pick(rng, free())] = { type: "wall" };
  for (let n = 0; n < TUNNELS; n++) {
    const options = free().flatMap((at) => neighbours(at).filter((to) => free().includes(to)).map((to) => [at, to]));
    if (!options.length) return null;
    const [at, to] = pick(rng, options);
    lot[at] = { type: "tunnel", to };
    lot[to] = { type: "floor", feed: "tunnel", cars: Array.from({ length: TUNNEL_DEPTH }, blank) };
  }
  for (let n = 0; n < 2; n++) lot[pick(rng, free())] = { type: "floor", feed: "lift", cars: [blank(), blank(), blank()] };
  // Every floor bay must be reachable once the cars around it have left.
  const empty = lot.map((c): Cell => (c.type === "floor" ? { type: "floor", cars: [] } : c));
  const seen = new Set<number>();
  const queue = Array.from({ length: COLS }, (_, i) => COLS * (ROWS - 1) + i);
  while (queue.length) {
    const i = queue.pop()!;
    if (seen.has(i) || empty[i].type !== "floor") continue;
    seen.add(i);
    queue.push(...neighbours(i));
  }
  return seen.size === empty.filter((c) => c.type === "floor").length ? lot : null;
}

export function dealLot(rng: Rng = browserRng): Cell[] {
  let lot = layout(rng);
  while (!lot) lot = layout(rng);

  // 1. Find a legal removal order (one entry per car).
  const trial = lot.map((c): Cell => (c.type === "floor" ? { ...c, cars: [...c.cars] } : c));
  const order: Car[] = [];
  for (let open = [...openCells(trial)]; open.length; open = [...openCells(trial)]) {
    const cell = trial[pick(rng, open)];
    if (cell.type === "floor") order.push(cell.cars.shift()!);
  }

  // 2. Colour along that order and flag mysteries.
  planColors(order, rng);
  for (const cell of lot) {
    if (cell.type === "floor" && cell.feed !== "tunnel") cell.cars.forEach((car) => (car.mystery = rng() < MYSTERY_RATE));
  }
  return lot;
}

/**
 * Colour the removal order's cars so the tray never overflows when cars are
 * tapped in exactly this order: triples are interleaved so the run-out rides
 * close to full, but any completed group frees its spaces before a new colour
 * opens. Mutates each car's color in place.
 */
export function planColors(order: Car[], rng: Rng): void {
  let groups: { color: number; have: number }[] = [];
  order.forEach((car, i) => {
    const load = groups.reduce((sum, g) => sum + g.have, 0);
    const need = groups.reduce((sum, g) => sum + 3 - g.have, 0);
    const pair = groups.find((g) => g.have === 2);
    const singles = groups.filter((g) => g.have === 1);
    const unused = PAINTS.map((_, c) => c).filter((c) => !groups.some((g) => g.color === c));

    const canStart = order.length - i >= need + 3 && unused.length > 0 && (load < 6 || (load === 6 && !!pair));
    let group: { color: number; have: number };
    if (canStart && (!groups.length || rng() < 0.75)) {
      group = { color: pick(rng, unused), have: 0 };
      groups.push(group);
    } else if (singles.length && load < 6 && (!pair || rng() < 0.6)) {
      group = pick(rng, singles);
    } else if (pair) {
      group = pair;
    } else if (groups.length) {
      group = pick(rng, groups);
    } else {
      // Degenerate order tail: nothing is open and cars remain, so a new
      // colour must open regardless (only reachable off the real deals).
      group = unused.length ? { color: pick(rng, unused), have: 0 } : { color: 0, have: 0 };
      groups.push(group);
    }
    car.color = group.color;
    group.have += 1;
    groups = groups.filter((g) => g.have < 3);
  });
}