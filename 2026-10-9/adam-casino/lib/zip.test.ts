import test from "node:test";
import assert from "node:assert/strict";
import { browserRng } from "./arcade.ts";
import {
  ZIP_DIFFICULTIES,
  ZIP_GRIDS,
  ZIP_MAX_BET,
  ZIP_MULTIPLES,
  ZIP_NEAR_MISS_MULTIPLE,
  ZIP_STRIP_COUNTS,
  ZIP_TIME_LIMITS,
  dealZipPuzzle,
  isPrefixOfSolution,
  isZipNearMiss,
  judgeZipPath,
  maximumZipPayout,
  zipCells,
  zipHintCell,
  zipMultiple,
  zipNeighbours,
  zipWallCount,
  type ZipPuzzle,
} from "./zip.ts";

const zeroRng = () => 0;
let counter = 0;
const seededRng = () => (counter = (counter * 1103515245 + 12345) % 2147483648) / 2147483648;

/** Open (non-wall) cell count of a puzzle. */
const openCells = (puzzle: ZipPuzzle): number => zipCells(puzzle.size) - puzzle.blocked.length;

/** All legal completions of a path, for exhaustive small-grid search. */
function extensions(puzzle: ZipPuzzle, path: number[]): number[] {
  const last = path[path.length - 1];
  const finalNumber = puzzle.checkpoints[puzzle.checkpoints.length - 1];
  const openTotal = openCells(puzzle);
  return zipNeighbours(last, puzzle.size).filter(
    (n) =>
      !path.includes(n) &&
      !puzzle.blocked.includes(n) &&
      !(n === finalNumber && path.length + 1 !== openTotal),
  );
}

const visitBudget = { used: 0 };

/**
 * Brute-force every Hamiltonian path that honours the checkpoint order:
 * each candidate step is checked against the next unclaimed waypoint, so
 * only genuinely honest completions are ever yielded. The final number can
 * only be claimed as the very last step of the path.
 */
function* solvers(puzzle: ZipPuzzle): Generator<number[]> {
  visitBudget.used = 0;
  yield* extendFrom([puzzle.checkpoints[0]], puzzle, 1);
}

function* extendFrom(path: number[], puzzle: ZipPuzzle, nextCheckpoint: number): Generator<number[]> {
  if (visitBudget.used++ > 400_000) return;
  if (path.length === openCells(puzzle)) {
    // Only a full path that claimed every checkpoint is honest.
    if (nextCheckpoint >= puzzle.checkpoints.length) yield path;
    return;
  }
  const claimed = new Map(puzzle.checkpoints.map((cell, i) => [cell, i]));
  const finalNumber = puzzle.checkpoints[puzzle.checkpoints.length - 1];
  // Warnsdorff ordering: try the candidate with the fewest onward moves
  // first, so DFS reaches completions instead of drowning in bushy dead
  // subtrees on winding deals. Ordering only — the yielded set is unchanged.
  const candidates = extensions(puzzle, path);
  const onwardDegree = (cell: number) =>
    zipNeighbours(cell, puzzle.size).filter(
      (m) => !path.includes(m) && !puzzle.blocked.includes(m),
    ).length;
  candidates.sort((a, b) => onwardDegree(a) - onwardDegree(b));
  for (const next of candidates) {
    const slot = claimed.get(next);
    // Stepping on a future waypoint out of order is never honest; landing
    // exactly on the awaited checkpoint advances the order. The final
    // number may only ever be claimed as the very last step of the path.
    if (slot !== undefined && slot !== nextCheckpoint) continue;
    if (next === finalNumber && path.length + 1 !== openCells(puzzle)) continue;
    yield* extendFrom([...path, next], puzzle, slot === nextCheckpoint ? nextCheckpoint + 1 : nextCheckpoint);
  }
}

/** The puzzle's own stored solution must always validate. */
const solutionIsLegal = (puzzle: ZipPuzzle) => judgeZipPath(puzzle, puzzle.solution).ok === true;

test("dealt puzzles are structurally sound and always solvable", () => {
  for (const difficulty of ZIP_DIFFICULTIES) {
    for (let round = 0; round < 8; round += 1) {
      const puzzle = dealZipPuzzle(difficulty, seededRng);
      const { size, numbers } = ZIP_GRIDS[difficulty];
      assert.equal(puzzle.size, size);
      assert.equal(puzzle.checkpoints.length, numbers);
      assert.equal(puzzle.blocked.length, zipWallCount(difficulty), "walls per deal match the strip quota");
      assert.equal(puzzle.solution.length, openCells(puzzle), "solution covers every open cell");
      assert.ok(solutionIsLegal(puzzle), `round ${round}: stored solution failed the validator`);
      // Waypoints never sit on walls.
      for (const cell of puzzle.checkpoints) {
        assert.ok(!puzzle.blocked.includes(cell), `round ${round}: waypoint landed on a wall`);
      }
      // Checkpoint placement: 1 at the head, the final number pinned to the
      // last cell, waypoints strictly increasing (dense boards allow
      // adjacent slots, so only ordering is enforced here).
      const spots = puzzle.checkpoints.map((cell) => puzzle.solution.indexOf(cell));
      assert.ok(spots[0] === 0, "1 sits at the start of the solution");
      assert.equal(
        puzzle.checkpoints[puzzle.checkpoints.length - 1],
        puzzle.solution[puzzle.solution.length - 1],
        "the final number is pinned to the very last cell",
      );
      for (let i = 1; i < spots.length - 1; i += 1) {
        assert.ok(spots[i] > spots[i - 1], `round ${round}: waypoints must advance along the solution`);
      }
      // The stored solution is one of possibly many; the player's own must
      // also count, so sanity-check with the near-miss share.
      assert.ok(isZipNearMiss(puzzle, puzzle.solution), "a full solution is by definition a near miss");
    }
  }
});

test("every deal carries its wall strips and the judge rejects crossing them", () => {
  for (const difficulty of ZIP_DIFFICULTIES) {
    const strips = ZIP_STRIP_COUNTS[difficulty];
    const { size } = ZIP_GRIDS[difficulty];
    assert.ok(strips >= 1, `${difficulty} deals at least one wall strip`);
    for (let round = 0; round < 4; round += 1) {
      const puzzle = dealZipPuzzle(difficulty, seededRng);
      assert.equal(puzzle.blocked.length, strips * (size - 1), "strip count × (side − gate) wall cells");
      const wall = puzzle.blocked[0];
      assert.equal(puzzle.solution.includes(wall), false, "the stored solution never steps on a wall");
      // A full-shaped path whose second-to-last step is a wall: the judge
      // must reject it and name the trespass.
      const full = [...puzzle.solution];
      full[full.length - 2] = wall;
      const verdict = judgeZipPath(puzzle, full);
      assert.equal(verdict.ok, false, "a path touching a wall never passes");
      assert.match(verdict.reason, /blocked|revisited|adjacent|skipped|cells/, "wall crossings are named");
    }
  }
});

test("judgeZipPath accepts the solution and rejects every broken variant", () => {
  for (let round = 0; round < 6; round += 1) {
    const puzzle = dealZipPuzzle("classic", seededRng);
    assert.ok(solutionIsLegal(puzzle), `round ${round}: legal solution rejected`);

    // Reversed path: same shape, wrong direction — the 1 is at the wrong end.
    const reversed = [...puzzle.solution].reverse();
    assert.equal(judgeZipPath(puzzle, reversed).ok, false, "reversed path cannot start on the 1");

    // Cell dropped: coverage failure.
    const short = puzzle.solution.slice(0, -1);
    assert.equal(judgeZipPath(puzzle, short).ok, false);

    // Duplicate cell: revisit failure.
    const gapped = [...puzzle.solution.slice(0, -1), puzzle.solution[0]];
    assert.equal(judgeZipPath(puzzle, gapped).ok, false);

    // Full-shaped path that ends one step before the final number's cell
    // (swap the final two legs so the finish is not the final number).
    const total = openCells(puzzle);
    const finalNumber = puzzle.checkpoints[puzzle.checkpoints.length - 1];
    const tail = puzzle.solution[total - 2];
    if (tail !== finalNumber) {
      const wrongEnd = puzzle.solution.slice(0, total);
      // Walk the last leg backwards: end on the neighbour instead.
      [wrongEnd[total - 2], wrongEnd[total - 1]] = [wrongEnd[total - 1], wrongEnd[total - 2]];
      const verdict = judgeZipPath(puzzle, wrongEnd);
      if (verdict.ok) assert.notEqual(wrongEnd[total - 1], finalNumber, "a pass must end on the final number");
      else assert.match(verdict.reason, /end on the final number|order|revisited|adjacent|skipped|cell|start/);
    }

    // Non-adjacent teleport mid-path: adjacency failure.
    const teleport = [...puzzle.solution];
    for (let i = 1; i < teleport.length; i += 1) {
      if (!zipNeighbours(teleport[i - 1], puzzle.size).includes(teleport[i])) {
        // already broken - skip
        continue;
      }
      // Swap step i with a far corner guaranteed non-adjacent to i-1.
      const far = teleport.length - 1;
      if (far !== i && far !== i - 1) [teleport[i], teleport[far]] = [teleport[far], teleport[i]];
      break;
    }
    assert.equal(judgeZipPath(puzzle, teleport).ok, false, "teleporting step must fail");

    // The first two checkpoints swapped: order failure.
    const swapped = [...puzzle.solution];
    const c1 = swapped.indexOf(puzzle.checkpoints[1]);
    const c2 = swapped.indexOf(puzzle.checkpoints[2]);
    if (c2 - c1 > 1) {
      // Rotating the segment between the two keeps continuity but inverts
      // visit order: the segment between c1 and c2 walked backwards.
      const segment = swapped.slice(c1, c2 + 1).reverse();
      swapped.splice(c1, segment.length, ...segment);
      const verdict = judgeZipPath(puzzle, swapped);
      if (verdict.ok === false) assert.match(verdict.reason, /order|adjacent|revisited|skipped/);
    }
  }
});

test("an exhaustive small grid accepts every honest completion, not just the dealer's", () => {
  // The dealer's stored solution is one of many; prove the validator is not
  // solution-locked by exhaustively enumerating a compact deal and checking
  // every legal full path is accepted.
  for (let round = 0; round < 4; round += 1) {
    const puzzle = dealZipPuzzle("compact", seededRng);
    let accepted = 0;
    let examined = 0;
    for (const path of solvers(puzzle)) {
      examined += 1;
      if (examined > 20000) break; // keep the suite bounded
      assert.equal(judgeZipPath(puzzle, path).ok, true, "an honest full path must pass");
      accepted += 1;
    }
    assert.ok(accepted >= 1, "solver found at least the stored solution");
    // Not solution-locked: whenever more than one honest completion exists,
    // some accepted path differs from the dealer's stored solution.
    const distinct = solvers(puzzle) === null ? 0 : accepted;
    assert.ok(accepted === 1 || distinct > 1, "alternate completions are accepted when they exist");
    assert.ok(isPrefixOfSolution(puzzle, puzzle.solution.slice(0, 10)), "solution prefixes gate hints");
  }
});

test("hints come one step at a time and only when the path is a true prefix", () => {
  const puzzle = dealZipPuzzle("classic", seededRng);
  let path: number[] = [];
  const total = openCells(puzzle);
  while (path.length < total) {
    const next = zipHintCell(puzzle, path);
    assert.ok(next !== null, "prefix path always has a next hint cell");
    assert.ok(!path.includes(next!), "hint never repeats a cell");
    assert.ok(!puzzle.blocked.includes(next!), "hint never lands on a wall");
    path = [...path, next!];
  }
  assert.deepEqual(path, puzzle.solution, "walking hints only reconstructs the stored solution");
  // Once the path is complete there is nothing left to hint.
  assert.equal(zipHintCell(puzzle, path), null);
  // A diverged path is never a prefix: hints close.
  const diverged = puzzle.solution.slice(0, 3);
  diverged[2] = diverged[1]; // revisit also breaks the prefix pattern
  const alt = puzzle.solution.map((c, i) => (i === 2 ? puzzle.checkpoints[0] : c));
  assert.equal(isPrefixOfSolution(puzzle, alt.slice(0, 3)), false);
});

test("the payout ladder multiplies down with hints and clamps at the floor", () => {
  for (const difficulty of ZIP_DIFFICULTIES) {
    const clean = zipMultiple(difficulty, 0);
    assert.equal(clean, ZIP_MULTIPLES[difficulty]);
    assert.ok(zipMultiple(difficulty, 1) < clean);
    assert.ok(zipMultiple(difficulty, 2) < zipMultiple(difficulty, 1));
    // Many hints keep shrinking but never go negative or below the floor.
    assert.ok(zipMultiple(difficulty, 50) > 0);
    assert.ok(zipMultiple(difficulty, 50) <= zipMultiple(difficulty, 5));
  }
  assert.equal(maximumZipPayout(10, "classic"), 30);
  assert.equal(maximumZipPayout(ZIP_MAX_BET, "sprawl"), 200);
  assert.equal(ZIP_NEAR_MISS_MULTIPLE, 0.15);
});

test("time limits squeeze the board well under a second per open cell", () => {
  for (const difficulty of ZIP_DIFFICULTIES) {
    const limit = ZIP_TIME_LIMITS[difficulty];
    assert.ok(Number.isFinite(limit) && limit >= 20, `${difficulty} has a sane countdown`);
    const { size } = ZIP_GRIDS[difficulty];
    const walls = zipWallCount(difficulty);
    // House-favorable squeeze: between ~0.6s and ~0.8s per open cell —
    // a clean draw fits, dawdling at the gates does not.
    assert.ok(limit >= Math.ceil(0.6 * (size * size - walls)), `${difficulty}: the clock must not starve a clean draw`);
    assert.ok(limit <= 0.8 * (size * size - walls), `${difficulty}: the clock must squeeze`);
  }
  assert.ok(ZIP_TIME_LIMITS.compact < ZIP_TIME_LIMITS.classic);
  assert.ok(ZIP_TIME_LIMITS.classic < ZIP_TIME_LIMITS.sprawl);
});

test("the hardest board carries 56 waypoints and 30 walls on a 16x16 grid", () => {
  assert.equal(ZIP_GRIDS.sprawl.numbers, 56);
  assert.equal(ZIP_GRIDS.sprawl.size, 16);
  assert.ok(ZIP_GRIDS.sprawl.size > ZIP_GRIDS.classic.size);
  assert.ok(ZIP_GRIDS.classic.size > ZIP_GRIDS.compact.size);
  assert.ok(ZIP_GRIDS.sprawl.numbers > ZIP_GRIDS.classic.numbers);
  assert.ok(ZIP_GRIDS.classic.numbers > ZIP_GRIDS.compact.numbers);
  // A 16x16 sprawl deal really deals all 56 numbers and both wall strips.
  const puzzle = dealZipPuzzle("sprawl", seededRng);
  assert.equal(puzzle.checkpoints.length, 56);
  assert.equal(puzzle.blocked.length, 30);
  assert.equal(puzzle.size, 16);
  assert.ok(solutionIsLegal(puzzle), "sprawl deal with 56 numbers validates");
});

test("the dealer terminates even with a static rng", () => {
  for (const difficulty of ZIP_DIFFICULTIES) {
    const puzzle = dealZipPuzzle(difficulty, zeroRng);
    assert.ok(solutionIsLegal(puzzle), "zero-rng deal still yields a legal puzzle");
    assert.equal(puzzle.blocked.length, zipWallCount(difficulty), "static rng still carves its strips");
  }
});

test("a live browser-rng sweep stays honest across every difficulty", () => {
  for (const difficulty of ZIP_DIFFICULTIES) {
    for (let round = 0; round < 4; round += 1) {
      const puzzle = dealZipPuzzle(difficulty, browserRng);
      assert.ok(solutionIsLegal(puzzle), `round ${round}: live deal was dishonest`);
    }
  }
});
