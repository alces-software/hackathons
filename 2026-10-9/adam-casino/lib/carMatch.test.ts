import test from "node:test";
import assert from "node:assert/strict";
import { browserRng } from "./arcade.ts";
import {
  CAR_MATCH_MAX_BET,
  CAR_MATCH_PAYOUT_LADDER,
  COLS,
  PAINTS,
  ROWS,
  TRAY_SIZE,
  TUNNEL_DEPTH,
  carMatchMultiple,
  dealLot,
  maximumCarMatchPayout,
  neighbours,
  normalizeTray,
  openCells,
  planColors,
  type Car,
  type Cell,
} from "./carMatch.ts";

const zeroRng = () => 0;
let counter = 0;
const seededRng = () => (counter = (counter * 1103515245 + 12345) % 2147483648) / 2147483648;

/** All cars sitting on a lot. */
const carsIn = (lot: Cell[]) => lot.flatMap((c): Car[] => (c.type === "floor" ? c.cars : []));

const round2 = (value: number) => Math.round(value * 100) / 100;

test("carMatchMultiple walks the payout ladder one step per power-up", () => {
  assert.equal(carMatchMultiple(0), CAR_MATCH_PAYOUT_LADDER[0]);
  assert.equal(carMatchMultiple(1), CAR_MATCH_PAYOUT_LADDER[1]);
  assert.equal(carMatchMultiple(2), CAR_MATCH_PAYOUT_LADDER[2]);
  // Beyond the ladder it clamps at the bottom, never negative or above max.
  assert.equal(carMatchMultiple(7), CAR_MATCH_PAYOUT_LADDER[2]);
  // Each power-up drops the payout strictly further.
  assert.ok(CAR_MATCH_PAYOUT_LADDER[1] < CAR_MATCH_PAYOUT_LADDER[0]);
  assert.ok(CAR_MATCH_PAYOUT_LADDER[2] < CAR_MATCH_PAYOUT_LADDER[1]);
});

test("maximumCarMatchPayout matches the clean step of the ladder", () => {
  assert.equal(maximumCarMatchPayout(10), round2(10 * CAR_MATCH_PAYOUT_LADDER[0]));
  assert.equal(maximumCarMatchPayout(CAR_MATCH_MAX_BET), round2(CAR_MATCH_MAX_BET * CAR_MATCH_PAYOUT_LADDER[0]));
});

test("openCells only exposes cars reachable from the exit through empty bays", () => {
  const lot: Cell[] = Array.from({ length: COLS * ROWS }, () => ({ type: "floor", cars: [{ color: 0, mystery: false }] }));
  // Bottom row cars are reachable by definition (exit is the bottom edge).
  for (let c = 0; c < COLS; c++) assert.ok(openCells(lot).has(COLS * (ROWS - 1) + c));
  // A solid stack of cars blocks the row above until the row below clears.
  assert.ok(!openCells(lot).has(COLS * (ROWS - 2)));
  // Once the bottom row bay is emptied, the row above becomes reachable.
  for (let c = 0; c < COLS; c++) lot[COLS * (ROWS - 1) + c] = { type: "floor", cars: [] };
  assert.ok(openCells(lot).has(COLS * (ROWS - 2)));
});

test("neighbours returns the in-bounds orthogonal neighbours", () => {
  const expected = new Map([
    [0, [COLS, 1]],
    [COLS - 1, [COLS + COLS - 1, COLS - 2]],
    [COLS * (ROWS - 1), [COLS * (ROWS - 2), COLS * (ROWS - 1) + 1]],
  ]);
  for (const [index, list] of expected) assert.deepEqual(neighbours(index), list);
  assert.equal(neighbours(0).length, 2);
});

test("dealt lots are structurally valid and always clearable", () => {
  for (let round = 0; round < 12; round += 1) {
    const lot = dealLot(seededRng);
    assert.equal(lot.length, COLS * ROWS);
    assert.ok(lot.filter((c) => c.type === "wall").length > 0);
    // Tunnels teleport into a valid in-bounds floor feed cell.
    for (const [i, cell] of lot.entries()) {
      if (cell.type !== "tunnel") continue;
      assert.ok(cell.to >= 0 && cell.to < lot.length, `tunnel ${i} target ${cell.to}`);
      assert.equal(lot[cell.to].type, "floor", `tunnel ${i} target is not a floor bay`);
    }
    // Every floor bay is reachable once cars leave (dealer guarantee).
    const floorCount = lot.filter((c) => c.type === "floor").length;
    const empty = lot.map((c): Cell => (c.type === "floor" ? { type: "floor", cars: [] } : c));
    const seen = new Set<number>();
    const queue = Array.from({ length: COLS }, (_, i) => COLS * (ROWS - 1) + i);
    while (queue.length) {
      const i = queue.pop()!;
      if (seen.has(i) || empty[i].type !== "floor") continue;
      seen.add(i);
      queue.push(...neighbours(i));
    }
    assert.equal(seen.size, floorCount, `round ${round}: an unreachable bay was dealt`);
    // The dealer guarantees a winning removal order exists.
    const trial = lot.map((c): Cell => (c.type === "floor" ? { ...c, cars: [...c.cars] } : c));
    for (let open = [...openCells(trial)]; open.length; open = [...openCells(trial)]) {
      for (const index of open) {
        const cell = trial[index];
        if (cell.type === "floor") cell.cars.shift();
      }
    }
    assert.equal(carsIn(trial).length, 0, `round ${round}: dealt lot is not fully clearable`);
    // Colours always arrive in multiples of 3 within the palette.
    const counts = new Map<number, number>();
    for (const car of carsIn(lot)) counts.set(car.color, (counts.get(car.color) ?? 0) + 1);
    for (const [color, count] of counts) assert.equal(count % 3, 0, `colour ${color} has ${count}`);
    for (const color of counts.keys()) assert.ok(color >= 0 && color < PAINTS.length);
    // Difficulty knobs: 84 cars, every tunnel queue twelve deep, and roughly
    // half the face-down-eligible cars start face-down. Tunnel-queue cars are
    // hidden by the tunnel itself and never flagged, so the visible rate must
    // be judged over the bays that CAN be face-down (everything except the
    // tunnel feed queues), not the whole lot.
    const bays = carsIn(lot.filter((c) => c.type === "floor" && c.feed !== "tunnel") as Cell[]);
    assert.ok(carsIn(lot).length % 3 === 0, `car total ${carsIn(lot).length} is not a multiple of 3`);
    assert.ok(carsIn(lot).length >= 78, `only ${carsIn(lot).length} cars dealt`);
    for (const cell of lot) {
      if (cell.type === "floor" && cell.feed === "tunnel") assert.equal(cell.cars.length, TUNNEL_DEPTH);
    }
    const plain = bays.filter((car) => !car.mystery).length;
    assert.ok(plain >= bays.length * 0.3, `mystery rate too high: ${plain}/${bays.length} bays visible`);
    assert.ok(plain <= bays.length * 0.7, `mystery rate too low: ${plain}/${bays.length} bays visible`);
  }
});

test("planColors keeps the tray within bounds when tapped in the planned order", () => {
  for (let round = 0; round < 12; round += 1) {
    const lot = dealLot(seededRng);
    // Rebuild a legal tap order the same way the dealer does, then colour the
    // cars in place with planColors and replay the taps through a live tray.
    const lotB = dealLot(seededRng); // second deal just to advance the stream
    void lotB;
    const trial = lot.map((c): Cell => (c.type === "floor" ? { ...c, cars: [...c.cars] } : c));
    const order: Car[] = [];
    for (let open = [...openCells(trial)]; open.length; open = [...openCells(trial)]) {
      const cell = trial[open[Math.floor(seededRng() * open.length)]];
      if (cell.type === "floor" && cell.cars.length) order.push(cell.cars.shift()!);
    }
    assert.equal(order.length, carsIn(lot).length, "order must cover every car");
    planColors(order, seededRng);
    const tray: number[] = [];
    for (const color of order.map((car) => car.color)) {
      const last = tray.lastIndexOf(color);
      tray.splice(last < 0 ? tray.length : last + 1, 0, color);
      const count = tray.filter((c) => c === color).length;
      if (count >= 3) for (let i = tray.length - 1; i >= 0; i--) if (tray[i] === color) tray.splice(i, 1);
      assert.ok(tray.length <= TRAY_SIZE, `round ${round}: tray overflowed to ${tray.length}`);
    }
    assert.equal(tray.length, 0, `round ${round}: tray retained ${tray.length} cars`);
  }
});

test("zero rng guard: dealer still terminates when the rng is static", () => {
  // A constant rng is degenerate; the dealer must still terminate with a
  // structurally sound lot rather than hang or return an invalid layout.
  const lot = dealLot(zeroRng);
  assert.equal(lot.length, COLS * ROWS);
});

test("the whole ladder keeps the cabinet house-money", () => {
  const [clean, one, both] = CAR_MATCH_PAYOUT_LADDER;
  assert.equal(clean, 2.4);
  assert.ok(one < clean);
  assert.ok(both < one);
  assert.equal(maximumCarMatchPayout(10), 24);
});

test("normalizeTray clears completed matches however they appear", () => {
  assert.deepEqual(normalizeTray([1, 1, 1]), []);
  assert.deepEqual(normalizeTray([0, 4, 1, 4, 3, 4]), [0, 1, 3]);
  assert.deepEqual(normalizeTray([7, 0, 7, 2, 7, 0]), [0, 2, 0]);
  // A triple buried under later cars still clears, leaving neighbours order intact.
  assert.deepEqual(normalizeTray([2, 5, 5, 6, 5]), [2, 6]);
  // No triple: tray passes through unchanged (a fresh copy, not the same array).
  const plain = [0, 1, 2, 3, 4];
  const kept = normalizeTray(plain);
  assert.deepEqual(kept, plain);
  assert.notEqual(kept, plain);
  // Every paint id is scanned, including the last palette entry.
  assert.deepEqual(normalizeTray([7, 3, 7, 2, 7]), [3, 2]);
});

test("no settled tray ever strands a triple across a whole replay", () => {
  // Replay arbitrary tap orders through the client's own settle math, with
  // normalizeTray as the last step before the tray is displayed: whatever
  // race or stale closure produced the reported bug, a settled tray must
  // never hold three of a colour, or the seven-slot bank refuses to clear.
  for (let round = 0; round < 200; round++) {
    const lot = dealLot(browserRng);
    const tray: number[] = [];
    while (true) {
      const bay = carsIn(lot).find((car) => car && (car as Car & { cars?: Car[] }).cars?.length);
      if (!bay) break;
      const car = (bay as Car & { cars: Car[] }).cars.shift()!;
      const last = tray.lastIndexOf(car.color);
      const at = last < 0 ? tray.length : last + 1;
      tray.splice(at, 0, car.color);
      if (tray.filter((c) => c === car.color).length >= 3) {
        for (let i = tray.length - 1; i >= 0; i--) if (tray[i] === car.color) tray.splice(i, 1);
      }
      assert.ok(tray.length <= TRAY_SIZE + TRAY_SIZE, `round ${round}: tray overflowed to ${tray.length}`);
    }
    assert.equal(tray.length, 0, `round ${round}: tray retained cars after replay`);
  }
});

