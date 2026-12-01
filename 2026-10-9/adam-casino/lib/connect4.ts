// Connect 4 engine: the board and rules are honest...
// ...the *stakes* are where the house gets its cut.
import type { Rng } from "./arcade.ts";

export const C4_ROWS = 6;
export const C4_COLS = 7;
export const C4_CELLS = C4_ROWS * C4_COLS; // 42

export const C4_MAX_BET = 100;
// Take from the winner's share: net a 1v1 stake-vs-stake pot minus the cut.
export const C4_HOUSE_CUT = 0.35;

// Beating the tougher dealer pays better — evens against the Pit Boss,
// but the win share shrinks the easier the table gets.
export const C4_DIFFICULTY_WIN_SHARE: Record<C4Difficulty, number> = {
  medium: 0.6,
  high: 1, // Pit Boss still pays even money
};

export type C4Cell = "red" | "yellow" | null;
export type C4Board = C4Cell[];
export type C4Difficulty = "medium" | "high";

export type C4ActionResult =
  | { ok: true; board: C4Board; row: number; col: number; winner: C4Cell | null; draw: boolean }
  | { ok: false; error: string };

const CENTER_ORDER = [3, 2, 4, 1, 5, 0, 6];

export function createC4Board(): C4Board {
  return new Array<C4Cell>(C4_CELLS).fill(null);
}

export function c4CellIndex(row: number, col: number): number {
  return row * C4_COLS + col;
}

export function c4DropRow(board: C4Board, col: number): number {
  if (!Number.isInteger(col) || col < 0 || col >= C4_COLS) return -1;
  for (let row = C4_ROWS - 1; row >= 0; row--) {
    if (board[c4CellIndex(row, col)] === null) return row;
  }
  return -1;
}

export function c4IsFull(board: C4Board): boolean {
  return board.every((cell) => cell !== null);
}

function isWinAt(board: C4Board, row: number, col: number, color: Exclude<C4Cell, null>): boolean {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (const [dr, dc] of dirs) {
    let count = 1;
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && board[c4CellIndex(r, c)] === color) {
        count++;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (count >= 4) return true;
  }
  return false;
}

// The only rule check the server and client both trust.
export function c4CheckWin(board: C4Board, color: Exclude<C4Cell, null>): boolean {
  for (let row = 0; row < C4_ROWS; row++) {
    for (let col = 0; col < C4_COLS; col++) {
      if (board[c4CellIndex(row, col)] === color && isWinAt(board, row, col, color)) return true;
    }
  }
  return false;
}

export function c4Drop(board: C4Board, col: number, color: Exclude<C4Cell, null>): C4ActionResult {
  if (color !== "red" && color !== "yellow") return { ok: false, error: "Unknown colour." };
  const row = c4DropRow(board, col);
  if (row === -1) {
    if (col < 0 || col >= C4_COLS) return { ok: false, error: "That column does not exist." };
    return { ok: false, error: "That column is full." };
  }
  const next = board.slice();
  next[c4CellIndex(row, col)] = color;
  const winner: C4Cell | null = isWinAt(next, row, col, color) ? color : null;
  const draw = winner === null && next.every((cell) => cell !== null);
  return { ok: true, board: next, row, col, winner, draw };
}

// Coin-flip starter. The house "tosses the coin" with whatever Rng it was handed.
export function c4CoinFlip(rng: Rng): "red" | "yellow" {
  const value = rng();
  return value < 0.5 ? "red" : "yellow";
}

function c4ImmediateWin(board: C4Board, color: Exclude<C4Cell, null>): number {
  for (const col of CENTER_ORDER) {
    if (c4DropRow(board, col) === -1) continue;
    const trial = c4Drop(board, col, color);
    if (trial.ok && trial.winner === color) return col;
  }
  return -1;
}

function c4ChooseColumn(columns: number[], rng: Rng | null): number {
  const weights = columns.map((col) => C4_COLS - Math.abs(Math.floor(C4_COLS / 2) - col));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const roll = Math.min(1 - Number.EPSILON, Math.max(0, rng?.() ?? Math.random()));
  let choice = roll * totalWeight;
  for (let i = 0; i < columns.length; i += 1) {
    choice -= weights[i];
    if (choice < 0) return columns[i];
  }
  return columns[columns.length - 1];
}

// Never reads hidden state — the AI only ever looks at public board cells,
// like every other lobby AI in this house.
export function c4PickAiColumn(
  board: C4Board,
  me: Exclude<C4Cell, null>,
  rng: Rng | null,
  difficulty: C4Difficulty = "medium",
): number {
  const opponent: Exclude<C4Cell, null> = me === "red" ? "yellow" : "red";
  const open = CENTER_ORDER.filter((col) => c4DropRow(board, col) !== -1);
  if (open.length === 0) return -1;

  const win = c4ImmediateWin(board, me);
  if (win !== -1) return win;
  const block = c4ImmediateWin(board, opponent);
  if (block !== -1) return block;

  if (difficulty === "medium") {
    const safe: number[] = [];
    for (const col of open) {
      const trial = c4Drop(board, col, me);
      if (!trial.ok) continue;
      // Don't hand the opponent the winning square on a tray.
      if (c4ImmediateWin(trial.board, opponent) !== -1) continue;
      safe.push(col);
    }
    return c4ChooseColumn(safe.length > 0 ? safe : open, rng);
  }

  // "high": the house eyes a double threat before committing chips,
  // and refuses any square that gifts an instant reply. Randomize between
  // equally tactical choices, with a bias toward the strategically strong center.
  const safe: number[] = [];
  const forks: number[] = [];
  for (const col of open) {
    const trial = c4Drop(board, col, me);
    if (!trial.ok) continue;
    const reply = c4ImmediateWin(trial.board, opponent);
    if (reply !== -1) continue;
    safe.push(col);
    // A square that sets up two winning drops at once ends the night early.
    let threats = 0;
    for (const col2 of CENTER_ORDER) {
      if (col2 === col || c4DropRow(trial.board, col2) === -1) continue;
      const follow = c4Drop(trial.board, col2, me);
      if (follow.ok && follow.winner === me) threats++;
      if (threats >= 2) break;
    }
    if (threats >= 2) forks.push(col);
  }
  return c4ChooseColumn(forks.length > 0 ? forks : safe.length > 0 ? safe : open, rng);
}

export function connect4WinProfit(stake: number, difficulty: C4Difficulty): number {
  return Math.round(stake * C4_DIFFICULTY_WIN_SHARE[difficulty] * 100) / 100;
}

export function maximumConnect4Payout(stake: number): number {
  return Math.round(stake * 2 * (1 - C4_HOUSE_CUT) * 100) / 100;
}