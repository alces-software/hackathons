// Zip, adapted from LinkedIn's daily path puzzle. The stake buys one deal:
// a grid where a handful of numbered waypoints are pinned to cells, and a
// prize is printed only if you can draw one continuous path that starts on
// the 1, visits the numbers in ascending order, and fills every cell exactly
// once. Hints (one revealed step of the dealer's stored solution at a time)
// step the payout ladder down, and a dead-end near-miss prints a token
// ticket. Like the rest of the arcade floor, the deal is honest: every
// puzzle is dealt around a complete solution by construction, with each
// region filled by a fresh randomized winding walk — so routes wiggle,
// spiral and zigzag instead of snaking row after row.

import { browserRng, round2, type Rng } from "./arcade.ts";

export { browserRng, round2 };

// --- Difficulty ------------------------------------------------------------

export type ZipDifficulty = "compact" | "classic" | "sprawl";

export const ZIP_DIFFICULTIES: readonly ZipDifficulty[] = ["compact", "classic", "sprawl"];

/** Grid side length and waypoint count per difficulty. */
export const ZIP_GRIDS: Record<ZipDifficulty, { size: number; numbers: number }> = {
  compact: { size: 8, numbers: 16 },
  classic: { size: 12, numbers: 34 },
  sprawl: { size: 16, numbers: 56 },
};

/** Clean payout multiples per difficulty, before any hint steps — pinned
 *  at or below the chance games' ladders, because a steady solver with a
 *  fat multiple prints money every round. */
export const ZIP_MULTIPLES: Record<ZipDifficulty, number> = {
  compact: 2,
  classic: 3,
  sprawl: 5,
};

/** Seconds on the countdown clock per difficulty — about 0.7s per open
 *  cell: a clean draw fits, any hesitation at the gates starves the run. */
export const ZIP_TIME_LIMITS: Record<ZipDifficulty, number> = {
  compact: 42,
  classic: 95,
  sprawl: 160,
};

/** Cell blocks a deal is expected to carry at full strength; deals
 *  short of this quota fall back to an honest open-board deal instead. */
const ZIP_WALL_COUNTS: Record<ZipDifficulty, number> = {
  compact: 7,
  classic: 11,
  sprawl: 30,
};

/** Full wall strips per difficulty — each strip is a blocked row (minus
 *  its one open gate cell) that cuts the free board in two. */
export const ZIP_STRIP_COUNTS: Record<ZipDifficulty, number> = {
  compact: 1,
  classic: 1,
  sprawl: 2,
};

/** Wall cells a deal always carries, exact — every wall strip blocks one
 *  cell per open column, so the quota is fixed per difficulty. */
export function zipWallCount(difficulty: ZipDifficulty): number {
  return ZIP_WALL_COUNTS[difficulty];
}

/** Multiplicative penalty for every hint taken — two hints drop the
 *  ticket to a quarter of a clean solve, and hint-fishing goes
 *  underwater after the first hint. */
export const ZIP_HINT_PENALTY = 0.5;

/** Token ticket for a dead-end that covered at least this share of the grid. */
export const ZIP_NEAR_MISS_SHARE = 0.9;
export const ZIP_NEAR_MISS_MULTIPLE = 0.15;

/** Maximum stake per round. */
export const ZIP_MAX_BET = 40;

/** Minimum straight-line gap between consecutive waypoints along the solution. */
export const ZIP_MIN_SPACING = 2;

/** One of the eight rigid symmetries (flips + transpose), applied to a
 *  single cell — used to vary the orientation of every dealt skeleton. */
function transformCell(cell: number, size: number, iso: number): number {
  let row = Math.floor(cell / size);
  let col = cell % size;
  if (iso & 1) row = size - 1 - row; // vertical flip
  if (iso & 2) col = size - 1 - col; // horizontal flip
  if (iso & 4) [row, col] = [col, row]; // transpose
  return row * size + col;
}

export type ZipPuzzle = {
  difficulty: ZipDifficulty;
  size: number;
  /** Wall cells carved out of the board the path must weave between. */
  blocked: number[];
  /** Cell indices for numbers 1..n; index 0 is where the path must start. */
  checkpoints: number[];
  /**
   * The dealer's stored solution. Kept in page state only — the validator
   * never needs it, and hints are gated on the player's path being a
   * prefix of it.
   */
  solution: number[];
};

// --- Geometry --------------------------------------------------------------

/** Orthogonal neighbours of a cell on a `size × size` grid. */
export function zipNeighbours(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const list: number[] = [];
  if (row > 0) list.push(index - size);
  if (col > 0) list.push(index - 1);
  if (col < size - 1) list.push(index + 1);
  if (row < size - 1) list.push(index + size);
  return list;
}

export function zipCells(size: number): number {
  return size * size;
}

// --- Wall layout ------------------------------------------------------------

/** Cells of the half-open row band and full column range. */
function rectCells(size: number, rowStart: number, rowEnd: number): number[] {
  const cells: number[] = [];
  for (let r = rowStart; r < rowEnd; r += 1) {
    for (let c = 0; c < size; c += 1) cells.push(r * size + c);
  }
  return cells;
}

/** Places numbers 1..n along the solution: 1 at the head, the final number
 *  pinned to the very last cell — the zip always ends on a number — and the
 *  rest spread as evenly as the board allows between them. */
export function placeCheckpoints(solution: number[], count: number, rng: Rng): number[] {
  const total = solution.length;
  // Even spread of waypoint slots between the first and last cell.
  const maxGap = Math.floor((total - 1) / (count - 1));
  // Dense boards shrink the slot gap down to adjacent cells.
  const gap = Math.max(1, Math.min(ZIP_MIN_SPACING, maxGap));
  const checkpoints: number[] = [solution[0]];
  let previous = 0;
  for (let slot = 1; slot < count - 1; slot += 1) {
    const ideal = Math.round((slot * (total - 1)) / (count - 1));
    // Composers repeat; waypoint jitter carries extra deal variety, so
    // every slot wobbles ±3 along the walk (clamped by the spread).
    const jitter = Math.floor(rng() * 7) - 3;
    // Leave room for every remaining slot, including the pinned end cell.
    const upper = total - 1 - (count - 1 - slot) * gap;
    // Waypoints always land on open cells (never on walls), spaced `gap`
    // apart, jitter clamped between the previous slot and the remaining room.
    const position = Math.min(upper, Math.max(previous + gap, ideal + jitter));
    checkpoints.push(solution[position]);
    previous = position;
  }
  checkpoints.push(solution[total - 1]);
  return checkpoints;
}

// --- Winding walks ---------------------------------------------------------

/** Checkerboard colour of a cell: path parity — every step flips colour. */
function cellColour(cell: number, size: number): number {
  return (Math.floor(cell / size) + (cell % size)) % 2;
}

const WALK_BUDGET = 64;
const WALK_ATTEMPTS = 30;

/**
 * One randomized Hamiltonian walk over a region: pick the next cell by
 * Warnsdorff's rule (fewest unvisited neighbours, random tie-break) so the
 * head never strands its own frontier, with random pinch-backtracks when
 * cornered and a parity-checked pin that may only be entered last. Walk
 * must start on `entry`; `pinEnd`, when non-null, forces the final cell.
 * `variation` rotates the tie-breaks and pinch widths deterministically,
 * so repeated calls with a frozen rng still explore distinct trajectories.
 * Returns null if the budget dries up — callers retry with fresh regions.
 */
function windingWalk(
  size: number,
  region: number[],
  entry: number,
  pinEnd: number | null,
  rng: Rng,
  variation: number,
): number[] | null {
  if (!region.includes(entry)) return null;
  if (pinEnd !== null && !region.includes(pinEnd)) return null;
  // Steps flip checkerboard colour, so a walk over N cells can only end on
  // the entry colour exactly when N is odd — reject impossible pins early.
  if (pinEnd !== null && cellColour(pinEnd, size) !== (cellColour(entry, size) ^ ((region.length - 1) & 1))) {
    return null;
  }
  for (let attempt = 0; attempt < WALK_ATTEMPTS; attempt += 1) {
    // The effective variation advances with the inner attempt: under a
    // frozen rng every draw replays, so only the spin index separates
    // trajectories — one per (chainFill attempt, walk attempt) pair.
    const spin = variation + attempt;
    const unvisited = new Set<number>(region);
    unvisited.delete(entry);
    if (pinEnd !== null) unvisited.delete(pinEnd);
    const walk: number[] = [entry];
    let stalls = 0;
    let exhausted = false;
    while (walk.length < region.length && !exhausted) {
      const head = walk[walk.length - 1];
      if (pinEnd !== null && unvisited.size === 1 && unvisited.has(pinEnd)) {
        if (zipNeighbours(head, size).includes(pinEnd)) {
          walk.push(pinEnd);
          unvisited.delete(pinEnd);
        } else {
          exhausted = true;
        }
        break;
      }
      const options = zipNeighbours(head, size).filter(
        (n) => unvisited.has(n) && !(pinEnd !== null && n === pinEnd),
      );
      if (options.length === 0) {
        if (walk.length <= 1 || stalls > WALK_BUDGET) {
          exhausted = true;
          break;
        }
        stalls += 1;
        // Pinch width rotates across stalls as well as attempts — a frozen
        // rng otherwise regrows the same dead suffix every stall.
        const cutLimit = Math.min(walk.length - 1, 8);
        const cut = 1 + ((Math.floor(rng() * cutLimit) + spin + stalls) % cutLimit);
        const kept = walk.slice(0, walk.length - cut);
        walk.length = kept.length;
        unvisited.clear();
        for (const cell of region) if (!kept.includes(cell)) unvisited.add(cell);
        continue;
      }
      let best = Infinity;
      const lowest: number[] = [];
      for (const next of options) {
        const degree = zipNeighbours(next, size).filter((m) => unvisited.has(m) && m !== pinEnd).length;
        if (degree < best) {
          best = degree;
          lowest.length = 0;
          lowest.push(next);
        } else if (degree === best) {
          lowest.push(next);
        }
      }
      const pick = lowest[(Math.floor(rng() * lowest.length) + spin) % lowest.length];
      walk.push(pick);
      unvisited.delete(pick);
    }
    if (exhausted) continue;
    if (new Set(walk).size !== walk.length || walk.length !== region.length) continue;
    return walk;
  }
  return null;
}

/**
 * Builds one banded layout: full wall strips (each a blocked row with one
 * open gate on a board edge) plus the walk that threads every gate. The
 * band above each gate is filled by a chunk-chain walk that ends one cell
 * above the gate; the gate itself is the seam step down, and the next band
 * enters directly below it. Chunks compose along the path's own direction,
 * so no chunk is anchored at both ends. Solvable by construction — the
 * walk is composed, not searched.
 */
function buildBandedDeal(size: number, strips: number, rng: Rng): { blocked: number[]; solution: number[] } | null {
  const blocked: number[] = [];
  const solution: number[] = [];
  let row = 0;
  // Entry cell of each fill: null for the first band (free start), then
  // the cell directly below the previous gate.
  let seamStart: number | null = null;
  for (let s = 0; s < strips; s += 1) {
    // Band height cap: every remaining strip needs its gate row plus at
    // least a seven-row seam band (a corner-anchored band chunks sanely
    // only tall), and the tail below the last gate keeps three rows — a
    // cap that under-reserves makes later seam bands structurally dead.
    const cap = size - row - 1 - (strips - s - 1) * 8 - 3;
    // A seam band enters at a board corner and pins its walk just above
    // the gate corner, so only tall bands chunk sanely — anything under
    // seven rows forces a chunk against both fixed anchors at once.
    const minH = seamStart !== null ? 7 : 3;
    if (cap < minH) return null;
    // Band height: five-row tails have no split into bites of three or
    // more (5 = 3 + 2 wedges a two-row leftover), so the last strip skips
    // the height that would leave exactly one; free bands also skip five
    // (a five-row band is itself unchunkable).
    const heights: number[] = [];
    for (let h = minH; h <= cap; h += 1) {
      if (h === 5) continue;
      if (s === strips - 1 && size - row - h - 1 === 5) continue;
      heights.push(h);
    }
    if (heights.length === 0) return null;
    const height = heights[Math.floor(rng() * heights.length)];
    const gateRow = row + height;
    // Gate side: the pin cell above the gate must parity-match the walk
    // that enters this band (the chunk path is always even-sized, so the
    // entry colour is the pin colour flipped once). Each gate carries the
    // seam's colour; the first band (no seam yet) picks a side freely.
    let gateCol: number;
    if (seamStart !== null) {
      // The band holds an even number of cells, so its walk ends on the
      // entry colour flipped once — the pin must carry colour(seam) ^ 1.
      const wanted = cellColour(seamStart, size) ^ 1;
      const leftColour = cellColour((gateRow - 1) * size, size);
      gateCol = leftColour === wanted ? 0 : size - 1;
    } else {
      gateCol = rng() < 0.5 ? 0 : size - 1;
    }
    for (let c = 0; c < size; c += 1) {
      if (c !== gateCol) blocked.push(gateRow * size + c);
    }
    const head = chainFill(size, row, gateRow, (gateRow - 1) * size + gateCol, seamStart, rng);
    if (!head) return null;
    solution.push(...head);
    solution.push(gateRow * size + gateCol); // step down through the gate
    row = gateRow + 1;
    seamStart = (gateRow + 1) * size + gateCol; // next band enters below it
  }
  // Tail band: whatever rows remain, unpinned — any endpoint works.
  const tailHead = chainFill(size, row, size, null, seamStart, rng);
  if (!tailHead) return null;
  solution.push(...tailHead);
  // The composed walk must cover the open board exactly once.
  if (new Set(solution).size !== solution.length) return null;
  if (solution.length !== size * size - blocked.length) return null;
  return { blocked, solution };
}

/**
 * Splits a band's row span into chunks, listed gate-side first: chunks[0]
 * holds the band's last rows (where the gate pin lives) and the seam-side
 * chunk comes last. When the band's walk must end on the fixed gate pin,
 * that chunk is cut four or six rows tall up front — the only heights that
 * fill reliably against a pinned end — and the rest falls into
 * three-to-four-row bites (interior-anchored, so any height over three).
 */
function chunkSlices(
  rowStart: number,
  rowEnd: number,
  rng: Rng,
  gatePinned: boolean,
  attempt: number,
): Array<[number, number]> {
  const chunks: Array<[number, number]> = [];
  let limit = rowEnd;
  if (gatePinned) {
    const span = rowEnd - rowStart;
    // Heights whose remainder is empty or at least three rows — a leftover
    // of one or two rows would wedge a dead seam-side chunk.
    const candidates: number[] = [];
    if (span === 3) candidates.push(3);
    for (const h of [4, 6]) {
      const rest = span - h;
      if (rest === 0 || (rest >= 3 && rest !== 5)) candidates.push(h);
    }
    if (candidates.length === 0) return chunks;
    const height = candidates[Math.floor(rng() * candidates.length)];
    chunks.push([rowEnd - height, rowEnd]);
    limit = rowEnd - height;
  }
  let bottom = limit;
  while (bottom > rowStart) {
    const remaining = bottom - rowStart;
    // Five rows have no split into bites of three or more — abort the
    // split and let the caller redraw the heights.
    if (remaining === 5) return [];
    if (remaining <= 4) {
      chunks.push([rowStart, bottom]);
      break;
    }
    // Bite width rotates 3/4 with the attempt index, so a frozen rng
    // still redraws distinct splits instead of aborting at the same
    // five-row leftover every time.
    let height = 3 + ((Math.floor(rng() * 2) + attempt) % 2); // 3 or 4
    if (remaining - height < 3) height = remaining - 3;
    chunks.push([bottom - height, bottom]);
    bottom -= height;
  }
  return chunks;
}

/**
 * Fills a band's row span [rowStart..rowEnd) into one walk, composed along
 * the path's own direction. The seam cell (or, for the first band, a free
 * head drawn anywhere in its chunk) starts the first chunk's walk, and
 * every junction is a single down-step: a chunk's walk ends on its seam-
 * ward boundary row and the next chunk's walk starts directly below it in
 * that column. End columns are redrawn across the walk's own parity class
 * until the chunk fills, so no chunk is ever anchored at both ends, and
 * the one fixed corner pin (the gate) is given a four-or-six-row chunk and
 * an interior entry column handed down from the chunk below.
 */
function chainFill(
  size: number,
  rowStart: number,
  rowEnd: number,
  pinCell: number | null,
  startCell: number | null,
  rng: Rng,
): number[] | null {
  if (startCell !== null && Math.floor(startCell / size) !== rowStart) return null;
  if (pinCell !== null && Math.floor(pinCell / size) !== rowEnd - 1) return null;
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const chunks = chunkSlices(rowStart, rowEnd, rng, pinCell !== null, attempt);
    if (chunks.length === 0) continue;
    // Walk the chunks in path order: seam-side chunk first.
    const pathOrder = [...chunks].reverse();
    const walks: number[][] = [];
    let junctionCol: number | null = null; // column handed down the path
    let failed = false;
    for (let i = 0; i < pathOrder.length && !failed; i += 1) {
      const [top, bottom] = pathOrder[i];
      const region = rectCells(size, top, bottom);
      const count = region.length;
      // Entry: the seam cell, a parity-safe head for a gate-pinned band,
      // or a freely drawn head for the first chunk; the cell directly
      // below the previous walk's end for the rest.
      let entry: number;
      if (i === 0) {
        if (startCell !== null) {
          entry = startCell;
        } else if (pinCell !== null) {
          // Gate-pinned band with a free head: the fixed pin fixes the
          // head's parity class (the chunk is one walk), and a corner
          // head anchors the walk into its deadest shape — draw the head
          // from the required colour, top-corner cells excluded.
          const wanted = cellColour(pinCell, size) ^ ((count - 1) & 1);
          const heads = region.filter(
            (cell) =>
              cellColour(cell, size) === wanted &&
              cell > top * size &&
              cell < top * size + size - 1,
          );
          // The attempt index rotates through the head class, so retries
          // under a frozen rng explore distinct entries instead of always
          // redrawing the first one.
          entry = heads.length > 0
            ? heads[(Math.floor(rng() * heads.length) + attempt) % heads.length]
            : region[Math.floor(rng() * region.length)];
        } else {
          entry = region[Math.floor(rng() * region.length)];
        }
      } else if (junctionCol === null) {
        failed = true;
        break;
      } else {
        entry = top * size + junctionCol;
      }
      // Every chunk's walk ends on its seam-ward boundary row; only the
      // column is free, drawn from the walk's own parity class — except
      // the gate-pinned chunk, whose end is the fixed gate cell.
      const entryColour = cellColour(entry, size);
      const pinColour = entryColour ^ ((count - 1) & 1);
      const fixed = i === pathOrder.length - 1 && pinCell !== null;
      let walk: number[] | null = null;
      if (fixed) {
        // The attempt index doubles as the deterministic variation, so a
        // frozen rng still produces a distinct walk per retry.
        walk = windingWalk(size, region, entry, pinCell, rng, attempt);
      } else {
        const usable: number[] = [];
        for (let c = 0; c < size; c += 1) {
          const cell = (bottom - 1) * size + c;
          if (cellColour(cell, size) === pinColour) usable.push(cell);
        }
        // A corner-anchored chunk's living pin class depends on its
        // height: a three-row chunk crosses back to the entry's side of
        // the row (near pins fill, far pins wedge against the far
        // corner), while a taller chunk sweeps past the entry and must
        // pin at least half a board away — the sweep-verified classes
        // for every size, including the spin-zero pins the static test
        // rng relies on.
        if (i === 0 && startCell !== null && pinCell === null) {
          const cornerCol = startCell % size;
          const near = usable.filter((cell) => {
            const distance = Math.abs((cell % size) - cornerCol);
            return bottom - top <= 3 ? distance <= 7 : distance >= size - 8;
          });
          if (near.length > 0) usable.splice(0, usable.length, ...near);
        } else if (i === pathOrder.length - 2 && pinCell !== null) {
          const gateCol = pinCell % size;
          const far = usable.filter((cell) => Math.abs((cell % size) - gateCol) >= 3);
          if (far.length > 0) usable.splice(0, usable.length, ...far);
        }
        const base = Math.floor(rng() * usable.length);
        for (let draw = 0; draw < usable.length && !walk; draw += 1) {
          walk = windingWalk(size, region, entry, usable[(base + draw) % usable.length], rng, attempt);
        }
      }
      if (!walk) {
        failed = true;
        break;
      }
      walks.push(walk);
      junctionCol = walk[walk.length - 1] % size;
    }
    if (failed) continue;
    // Stitch in path order: full walks, plain concatenation — each
    // junction is one vertical step between neighbouring cells.
    const assembled: number[] = [];
    for (const walk of walks) assembled.push(...walk);
    if (assembled.length !== (rowEnd - rowStart) * size) continue;
    if (new Set(assembled).size !== assembled.length) continue;
    if (startCell !== null && assembled[0] !== startCell) continue;
    if (pinCell !== null && assembled[assembled.length - 1] !== pinCell) continue;
    return assembled;
  }
  return null;
}

/**
 * Builds one weave layout — the third wall family, complementing banded
 * (rows) and panel (columns): wall rows keep the same full-row-minus-one
 * shape, but the gate wanders anywhere along the row instead of hugging
 * an edge — interior gates open varied corridors through the strip.
 * Solvable by construction — the same chainFill band machinery fills
 * every region between walls, with the pin colour pinned by the gate.
 */
function buildWeaveDeal(size: number, strips: number, rng: Rng): { blocked: number[]; solution: number[] } | null {
  const blocked: number[] = [];
  const solution: number[] = [];
  let row = 0;
  let seamStart: number | null = null;
  for (let s = 0; s < strips; s += 1) {
    // Reserve rows so every remaining strip's seam band keeps ≥7 rows
    // (both anchors are fixed for seam bands) and the tail keeps ≥2.
    const cap = size - row - 1 - (strips - s - 1) * 9 - 2;
    const minH = seamStart !== null ? 7 : 3;
    if (cap < minH) return null;
    const heights: number[] = [];
    for (let h = minH; h <= cap; h += 1) {
      if (h === 5 || h === 9) continue;
      if (s === strips - 1 && size - row - h - 1 === 5) continue;
      heights.push(h);
    }
    if (heights.length === 0) return null;
    const height = heights[Math.floor(rng() * heights.length)];
    const gateRow = row + height;
    // Gate column: interior gates weave; the parity of the seam entry
    // forces the pin colour, so only matching columns open. The first
    // band draws any column: edge or interior, whatever parity allows —
    // with a free entry the band's head walk adapts to either.
    let gateCol: number;
    if (seamStart !== null) {
      const wanted = cellColour(seamStart, size) ^ 1;
      const candidates: number[] = [];
      for (let c = 0; c < size; c += 1) {
        if (cellColour((gateRow - 1) * size + c, size) === wanted) candidates.push(c);
      }
      gateCol = candidates[Math.floor(rng() * candidates.length)];
    } else {
      // Free first band: any column whose pin colour a fresh head walk
      // can satisfy (both colour classes exist in a row), corner excluded.
      const corner = rng() < 0.5 ? 0 : size - 1;
      const candidates: number[] = [];
      for (let c = 0; c < size; c += 1) {
        if (c === corner) continue;
        candidates.push(c);
      }
      gateCol = rng() < 0.5 ? corner : candidates[Math.floor(rng() * candidates.length)];
    }
    // Wall row: block every column except the gate. Full row minus one
    // gate keeps the wall quota exact (size − 1 per strip) and keeps
    // every band rectangular — chainFill needs no holes to dodge.
    for (let c = 0; c < size; c += 1) {
      if (c === gateCol) continue;
      blocked.push(gateRow * size + c);
    }
    const pinCell = (gateRow - 1) * size + gateCol;
    const head = chainFill(size, row, gateRow, pinCell, seamStart, rng);
    if (!head) return null;
    solution.push(...head);
    solution.push(gateRow * size + gateCol); // step down through the gate
    row = gateRow + 1;
    seamStart = (gateRow + 1) * size + gateCol; // next band enters below it
  }
  // Tail band: whatever rows remain, unpinned — any endpoint works.
  const tailHead = chainFill(size, row, size, null, seamStart, rng);
  if (!tailHead) return null;
  solution.push(...tailHead);
  if (new Set(solution).size !== solution.length) return null;
  if (solution.length !== size * size - blocked.length) return null;
  return { blocked, solution };
}

/**
 * Builds one panel layout: the exact transpose of a banded layout —
 * wall strips run as full COLUMNS minus one gate on the top or bottom
 * edge, and the chunk-chain fill runs down the columns instead of
 * across the rows. Transposing the finished banded skeleton with the
 * flip (r, c) → (c, r) makes the two families exact mirror images with
 * zero duplicated logic.
 */
function buildPanelDeal(size: number, strips: number, rng: Rng): { blocked: number[]; solution: number[] } | null {
  const layout = buildBandedDeal(size, strips, rng);
  if (!layout) return null;
  const transpose = (cell: number): number => {
    const row = Math.floor(cell / size);
    const col = cell % size;
    return col * size + row;
  };
  return {
    blocked: layout.blocked.map(transpose).sort((a, b) => a - b),
    solution: layout.solution.map(transpose),
  };
}

/**
 * Deals one guaranteed-solvable walled puzzle: pick one of three wall
 * Deals one guaranteed-solvable walled puzzle: pick one of three wall
 * families (banded rows, panel columns, weave rows with gates wandering
 * anywhere along the strip), carve the difficulty's wall quota, compose the
 * walk through the gates, scramble the whole layout with a random rigid
 * symmetry, then lay waypoints along the final walk. The walls are not
 * decoration — each gate row physically separates the board, and its
 * gate is the only crossing.
 */
export function dealZipPuzzle(difficulty: ZipDifficulty, rng: Rng = browserRng): ZipPuzzle {
  const { size, numbers } = ZIP_GRIDS[difficulty];
  for (let attempt = 0; attempt < 24; attempt += 1) {
    // Three wall families keep the boards from reading alike: banded
    // deals draw edge-gated horizontal strips, panel deals draw their
    // transposed columns, and weave deals wander the gate anywhere along
    // the wall rows — every region is filled with a fresh winding walk.
    const familyRoll = rng();
    const layout = familyRoll < 1 / 3
      ? buildBandedDeal(size, ZIP_STRIP_COUNTS[difficulty], rng)
      : familyRoll < 2 / 3
        ? buildPanelDeal(size, ZIP_STRIP_COUNTS[difficulty], rng)
        : buildWeaveDeal(size, ZIP_STRIP_COUNTS[difficulty], rng);
    if (!layout) continue;
    const iso = Math.floor(rng() * 8);
    const move = (cell: number) => transformCell(cell, size, iso);
    const blocked = layout.blocked.map(move).sort((a, b) => a - b);
    const solution = layout.solution.map(move);
    const checkpoints = placeCheckpoints(solution, numbers, rng);
    if (new Set(checkpoints).size !== checkpoints.length) continue;
    return { difficulty, size, blocked, checkpoints, solution };
  }
  // Degenerate rng fallback: an honest open-board deal beats no deal.
  const fallback: number[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) fallback.push(r * size + (r % 2 === 0 ? c : size - 1 - c));
  }
  return { difficulty, size, blocked: [], checkpoints: placeCheckpoints(fallback, numbers, rng), solution: fallback };
}

// --- Validation ------------------------------------------------------------

export type ZipVerdict = { ok: true } | { ok: false; reason: string };

/**
 * Judges a full claimed path: must start on the 1, step only between
 * orthogonal neighbours, never revisit a cell, cover the whole grid, and
 * pass the waypoints in ascending order. A partial (unsolved) path is never
 * judged here — the client validates extensions directly and only calls
 * this on a completed claim.
 */
export function judgeZipPath(puzzle: ZipPuzzle, path: number[]): ZipVerdict {
  const total = zipCells(puzzle.size);
  if (path.length !== total - puzzle.blocked.length) {
    return { ok: false, reason: `Path covers ${path.length} of ${total - puzzle.blocked.length} cells.` };
  }
  if (path[0] !== puzzle.checkpoints[0]) return { ok: false, reason: "The path must start on the 1." };
  const finalNumber = puzzle.checkpoints[puzzle.checkpoints.length - 1];
  if (path[path.length - 1] !== finalNumber) {
    return { ok: false, reason: "The zip must end on the final number — no squares after it." };
  }
  const visited = new Set<number>();
  for (const cell of path) {
    if (!Number.isInteger(cell) || cell < 0 || cell >= total) return { ok: false, reason: "Path left the grid." };
    if (visited.has(cell)) return { ok: false, reason: "Path revisited a cell." };
    visited.add(cell);
    if (puzzle.blocked.includes(cell)) return { ok: false, reason: "Path crossed blocked cells." };
  }
  for (let step = 1; step < path.length; step += 1) {
    if (!zipNeighbours(path[step - 1], puzzle.size).includes(path[step])) {
      return { ok: false, reason: "Path skipped between non-adjacent cells." };
    }
  }
  const order = puzzle.checkpoints.map((cell) => path.indexOf(cell));
  if (order.some((at) => at < 0)) return { ok: false, reason: "Path missed a waypoint." };
  for (let i = 1; i < order.length; i += 1) {
    if (order[i] <= order[i - 1]) return { ok: false, reason: "Waypoints were passed out of order." };
  }
  return { ok: true };
}

// --- Hints -----------------------------------------------------------------

/**
 * True when the player's drawn path is a genuine prefix of the dealer's
 * solution — the gate for offering a hint that is guaranteed sound.
 */
export function isPrefixOfSolution(puzzle: ZipPuzzle, path: number[]): boolean {
  if (path.length >= puzzle.solution.length) return false;
  return path.every((cell, i) => cell === puzzle.solution[i]);
}

/** Next unseen cell of the stored solution, for the hint button. */
export function zipHintCell(puzzle: ZipPuzzle, path: number[]): number | null {
  if (!isPrefixOfSolution(puzzle, path)) return null;
  return puzzle.solution[path.length];
}

// --- Payout ----------------------------------------------------------------

/** Payout multiple after hints: clean × penalty^hints, floored at the token ticket. */
export function zipMultiple(difficulty: ZipDifficulty, hints: number): number {
  const clean = ZIP_MULTIPLES[difficulty];
  const penalized = clean * Math.pow(ZIP_HINT_PENALTY, hints);
  // Deep in the ladder the multiple bottoms out at the token ticket — the
  // consolation is the floor, not zero, so hint-fishing never starves a solve.
  return round2(Math.max(ZIP_NEAR_MISS_MULTIPLE, penalized));
}

/** Highest payout the cabinet can print for a stake at a difficulty. */
export function maximumZipPayout(stake: number, difficulty: ZipDifficulty): number {
  return round2(stake * ZIP_MULTIPLES[difficulty]);
}

/** Token consolation for a dead-end that filled most of the grid. */
export function isZipNearMiss(puzzle: ZipPuzzle, path: number[]): boolean {
  const openCells = zipCells(puzzle.size) - puzzle.blocked.length;
  return path.length >= Math.ceil(openCells * ZIP_NEAR_MISS_SHARE);
}
