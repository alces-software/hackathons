import assert from "node:assert/strict";
import test from "node:test";
import {
  C4_COLS,
  C4_CELLS,
  C4_MAX_BET,
  createC4Board,
  c4Drop,
  c4DropRow,
  c4CellIndex,
  c4CheckWin,
  c4IsFull,
  c4CoinFlip,
  c4PickAiColumn,
  maximumConnect4Payout,
  connect4WinProfit,
  type C4Board,
  type C4Cell,
} from "./connect4.ts";

const seqRng = (...values: number[]): (() => number) => {
  let i = 0;
  return () => values[i++ % values.length];
};

function paint(board: C4Board, color: Exclude<C4Cell, null>, cells: number[]): C4Board {
  const next = board.slice();
  for (const cell of cells) next[cell] = color;
  return next;
}

function stack(col: number, count: number, color: Exclude<C4Cell, null>): C4Board {
  const board = createC4Board();
  for (let d = 0; d < count; d++) board[c4CellIndex(5 - d, col)] = color;
  return board;
}

test("board starts empty with 42 cells", () => {
  const board = createC4Board();
  assert.equal(board.length, C4_CELLS);
  assert.ok(board.every((cell) => cell === null));
});

test("c4DropRow returns bottom row on an empty column", () => {
  const board = createC4Board();
  assert.equal(c4DropRow(board, 0), 5);
  assert.equal(c4DropRow(board, 6), 5);
  assert.equal(c4DropRow(board, 3), 5);
});

test("c4Drop stacks chips up the column", () => {
  let board = createC4Board();
  for (let i = 0; i < 6; i++) {
    assert.equal(c4DropRow(board, 2), 5 - i);
    const result = c4Drop(board, 2, i % 2 === 0 ? "red" : "yellow");
    assert.ok(result.ok);
    board = result.ok ? result.board : board;
  }
  assert.equal(c4DropRow(board, 2), -1);
  const full = c4Drop(board, 2, "red");
  assert.equal(full.ok, false);
  if (!full.ok) assert.match(full.error, /full/i);
});

test("c4Drop rejects out-of-range columns", () => {
  const board = createC4Board();
  assert.equal(c4Drop(board, -1, "red").ok, false);
  assert.equal(c4Drop(board, 7, "red").ok, false);
  assert.equal(c4Drop(board, 3.5, "red").ok, false);
});

test("c4Drop never mutates the input board", () => {
  const board = createC4Board();
  const result = c4Drop(board, 0, "red");
  assert.ok(result.ok);
  assert.equal(board[35], null);
  assert.ok(result.ok && result.board[35] === "red");
});

test("win detection covers horizontal, vertical, and both diagonals", () => {
  // Horizontal: row 5, cols 0-3.
  let board = createC4Board();
  for (let c = 0; c < 4; c++) board[c4CellIndex(5, c)] = "red";
  assert.equal(c4CheckWin(board, "red"), true);
  assert.equal(c4CheckWin(board, "yellow"), false);

  // Vertical: col 6, rows 2-5.
  board = stack(6, 4, "yellow");
  assert.equal(c4CheckWin(board, "yellow"), true);

  // Diagonal ↘: (2,0)-(5,3).
  board = createC4Board();
  board[c4CellIndex(2, 0)] = "red";
  board[c4CellIndex(3, 1)] = "red";
  board[c4CellIndex(4, 2)] = "red";
  board[c4CellIndex(5, 3)] = "red";
  assert.equal(c4CheckWin(board, "red"), true);

  // Diagonal ↗: (5,0)-(2,3).
  board = createC4Board();
  board[c4CellIndex(5, 0)] = "yellow";
  board[c4CellIndex(4, 1)] = "yellow";
  board[c4CellIndex(3, 2)] = "yellow";
  board[c4CellIndex(2, 3)] = "yellow";
  assert.equal(c4CheckWin(board, "yellow"), true);

  // Broken line does not win.
  board = createC4Board();
  board[c4CellIndex(5, 0)] = "red";
  board[c4CellIndex(5, 1)] = "yellow";
  board[c4CellIndex(5, 2)] = "red";
  board[c4CellIndex(5, 3)] = "red";
  assert.equal(c4CheckWin(board, "red"), false);
});

test("c4Drop reports a win the moment four connect", () => {
  let board = createC4Board();
  for (let c = 0; c < 3; c++) {
    board = c4Drop(board, c, "red").ok ? (c4Drop(board, c, "red") as { board: C4Board }).board : board;
  }
  const finisher = c4Drop(board, 3, "red");
  assert.ok(finisher.ok);
  assert.ok(finisher.ok && finisher.winner === "red");
  assert.ok(finisher.ok && finisher.draw === false);
});

test("draw is detected when the last square fills", () => {
  // Striping that provably keeps every four-in-a-row off the board when full.
  const board = createC4Board();
  const base: Exclude<C4Cell, null>[] = ["red", "red", "yellow", "yellow"];
  for (let col = 0; col < C4_COLS; col++) {
    const start = (col * 2) % 4;
    for (let depth = 0; depth < 6; depth++) {
      board[c4CellIndex(depth, col)] = base[(depth + start) % 4];
    }
  }
  assert.equal(c4IsFull(board), true);
  assert.equal(c4CheckWin(board, "red"), false);
  assert.equal(c4CheckWin(board, "yellow"), false);
});

test("c4CoinFlip honours the injected rng", () => {
  const seqRng = (...values: number[]) => {
    let i = 0;
    return () => values[i++ % values.length];
  };
  assert.equal(c4CoinFlip(seqRng(0.1)), "red");
  assert.equal(c4CoinFlip(seqRng(0.5)), "yellow");
  assert.equal(c4CoinFlip(seqRng(0.9)), "yellow");
});

test("AI never plays a full or invalid column", () => {
  let board = createC4Board();
  // Fill columns 0, 1, 5, 6 to the brim.
  for (const col of [0, 1, 5, 6]) {
    for (let i = 0; i < 6; i++) {
      const result = c4Drop(board, col, i % 2 === 0 ? "red" : "yellow");
      if (result.ok) board = result.board;
    }
    assert.equal(c4DropRow(board, col), -1);
  }
  for (const difficulty of ["medium", "high"] as const) {
    for (const me of ["red", "yellow"] as const) {
      const col = c4PickAiColumn(board, me, seqRng(0.1, 0.7, 0.3, 0.9), difficulty);
      assert.ok(col >= 0 && col < C4_COLS, `illegal AI column ${col} at ${difficulty}`);
      assert.ok(c4DropRow(board, col) !== -1);
    }
  }
});

test("AI takes an immediate win at medium and high", () => {
  const board = paint(createC4Board(), "yellow", [c4CellIndex(5, 0), c4CellIndex(5, 1), c4CellIndex(5, 2)]);
  for (const difficulty of ["medium", "high"] as const) {
    assert.equal(c4PickAiColumn(board, "yellow", seqRng(0.5), difficulty), 3);
  }
});

test("AI blocks an obvious horizontal threat", () => {
  const board = paint(createC4Board(), "red", [c4CellIndex(5, 2), c4CellIndex(5, 3), c4CellIndex(5, 4)]);
  for (const difficulty of ["medium", "high"] as const) {
    const col = c4PickAiColumn(board, "yellow", seqRng(0.5), difficulty);
    assert.ok([1, 5].includes(col), `expected block at 1 or 5, got ${col}`);
  }
});

test("AI varies its opening while keeping a center bias", () => {
  const board = createC4Board();
  for (const difficulty of ["medium", "high"] as const) {
    assert.equal(c4PickAiColumn(board, "yellow", seqRng(0), difficulty), 3, `${difficulty} should still favor the center`);
    const centerWeightedPick = c4PickAiColumn(board, "yellow", seqRng(0.5), difficulty);
    const outerWeightedPick = c4PickAiColumn(board, "yellow", seqRng(0.99), difficulty);
    assert.notEqual(centerWeightedPick, 3, `${difficulty} should not always open in the center`);
    assert.notEqual(outerWeightedPick, 3, `${difficulty} should allow varied openings`);
    assert.notEqual(centerWeightedPick, outerWeightedPick, `${difficulty} should vary with the injected RNG`);
  }
});

test("maximum payout applies the house cut to the pot", () => {
  assert.equal(maximumConnect4Payout(10), 13);
  assert.equal(maximumConnect4Payout(50), 65);
  assert.equal(maximumConnect4Payout(C4_MAX_BET), 130);
  assert.equal(maximumConnect4Payout(7), 9.1);
});

test("the easier dealer pays a smaller win share than the Pit Boss", () => {
  assert.equal(connect4WinProfit(25, "high"), 25); // evens against the Pit Boss
  assert.equal(connect4WinProfit(25, "medium"), 15); // 0.6× against the Floor Regular
  assert.equal(connect4WinProfit(7, "medium"), 4.2); // rounds to the cent
  assert.ok(connect4WinProfit(50, "medium") < connect4WinProfit(50, "high"));
});

test("board width helper matches the exported column count", () => {
  assert.equal(C4_COLS, 7);
  assert.equal(c4CellIndex(5, 6), C4_CELLS - 1);
});