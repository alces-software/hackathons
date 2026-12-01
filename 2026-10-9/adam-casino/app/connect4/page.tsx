"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import {
  c4CheckWin,
  c4Drop,
  c4CellIndex,
  c4DropRow,
  c4PickAiColumn,
  connect4WinProfit,
  createC4Board,
  maximumConnect4Payout,
  C4_COLS,
  C4_ROWS,
  C4Board,
  C4Difficulty,
} from "../../lib/connect4";
import MultiplayerConnect4 from "./MultiplayerConnect4";
import { C4Styles, Confetti, fallMs } from "./Connect4Fx";

const MAX_BET = 100;
const CHIPS = [5, 25, 50, 100];
const AI_THINK_MS = 650;
const DIFFS: { key: C4Difficulty; label: string; blurb: string; odds: string }[] = [
  { key: "medium", label: "Floor Regular", blurb: "Blocks and refuses losing squares.", odds: "Pays 0.6× your stake" },
  { key: "high", label: "Pit Boss", blurb: "Sets double threats. Good luck.", odds: "Pays evens (1× your stake)" },
];

type Phase = "idle" | "playing" | "won" | "lost" | "draw";
type Tone = "neutral" | "good" | "bad" | "info";

const TONE_STYLES: Record<Tone, string> = {
  neutral: "border-sky-300/20 bg-sky-300/10 text-sky-100",
  good: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  bad: "border-rose-400/40 bg-rose-400/10 text-rose-200",
  info: "border-amber-300/40 bg-amber-300/10 text-amber-100",
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const fmt = (n: number) => n.toFixed(2);

const DISK = (color: "red" | "yellow") =>
  color === "red"
    ? "bg-[radial-gradient(circle_at_35%_30%,#fda4af,#e11d48_60%,#881337)] border-rose-200/60 text-transparent"
    : "bg-[radial-gradient(circle_at_35%_30%,#fde68a,#d97706_60%,#92400e)] border-amber-200/60 text-transparent";

function Coin({ color, fall }: { color: "red" | "yellow"; fall: number }) {
  return (
    <span
      aria-hidden
      style={{ "--fall": fall } as CSSProperties}
      className={`c4-coin pointer-events-none absolute inset-1.5 rounded-full border shadow-[inset_0_-3px_6px_rgba(0,0,0,0.35)] ${DISK(color)}`}
    >
      <span className="c4-coin-face absolute inset-0 flex items-center justify-center font-black">
        {color === "red" ? "R" : "Y"}
      </span>
    </span>
  );
}

/** Finds the first line of four for a colour, or [] if there is none. */
function findWinCells(next: C4Board, color: "red" | "yellow"): number[] {
  for (let row = 0; row < C4_ROWS; row++) {
    for (let col = 0; col < C4_COLS; col++) {
      if (next[c4CellIndex(row, col)] !== color) continue;
      for (const [dRow, dCol] of [[0, 1], [1, 0], [1, 1], [-1, 1]] as const) {
        const endRow = row + dRow * 3;
        const endCol = col + dCol * 3;
        if (endRow < 0 || endRow >= C4_ROWS || endCol < 0 || endCol >= C4_COLS) continue;
        const cells = [0, 1, 2, 3].map((step) => c4CellIndex(row + dRow * step, col + dCol * step));
        if (cells.every((cell) => next[cell] === color)) return cells;
      }
    }
  }
  return [];
}

export default function Connect4() {
  const [gameTab, setGameTab] = useState<"local" | "multiplayer">("local");
  const [balance, setBalance] = useBankingBalance();
  const [bet, setBet] = useState(25);
  const [phase, setPhase] = useState<Phase>("idle");
  const [board, setBoard] = useState<C4Board>(createC4Board);
  const [difficulty, setDifficulty] = useState<C4Difficulty>("medium");
  const [aiPending, setAiPending] = useState<number | null>(null); // column the dealer is hovering over
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [lastDrop, setLastDrop] = useState<number | null>(null); // cell index of the last placed chip
  const [winCells, setWinCells] = useState<number[] | null>(null);
  const [aiWinLine, setAiWinLine] = useState<number[] | null>(null);
  const [stake, setStake] = useState<number | null>(null);
  const [net, setNet] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Pick a stake, then drop your first chip.");
  const [tone, setTone] = useState<Tone>("neutral");
  const [moves, setMoves] = useState<{ side: string; n: number; col: number }[]>([]);

  const busyRef = useRef(false);
  const mounted = useRef(true);
  const round = useRef(0);
  const coinFlipRef = useRef<"red" | "yellow" | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /* ----- Mutable board mirror for mid-animation logic ----- */

  const boardMirror = useRef<C4Board>(board);
  const getBoard = () => boardMirror.current;

  function updateState(next: C4Board, lastCell: number) {
    boardMirror.current = next;
    setBoard(next);
    setLastDrop(lastCell);
  }

  function appendMove(side: string, col: number) {
    setMoves((prev) => [{ side, n: prev.length + 1, col }, ...prev].slice(0, 7));
  }

  const maxAllowed = Math.max(0, Math.min(MAX_BET, Math.floor(balance)));
  const playing = phase === "playing";
  const playerColor = "red";
  const aiColor = "yellow";

  function say(text: string, nextTone: Tone) {
    setMessage(text);
    setTone(nextTone);
  }

  function updateBet(next: number) {
    const safe = Number.isFinite(next) ? Math.round(next) : 1;
    setBet(Math.min(Math.max(safe, 1), MAX_BET));
  }

  /* ----- Settlement ----- */

  async function settle(roundStake: number, outcome: "win" | "lose" | "draw") {
    const winProfit = connect4WinProfit(roundStake, difficulty);
    try {
      await bankingReturn(roundStake);
      if (outcome === "win") {
        await bankingPayout(winProfit);
        await syncBankingBalance(setBalance);
        if (!mounted.current) return;
        setNet((n) => n + winProfit);
        const short = winProfit < roundStake;
        say(
          `Four across! ${fmt(winProfit)} profit on your ${fmt(roundStake)} stake${short ? " — the easier dealer pays less. Beat the Pit Boss for evens." : " plus your stake returned."}`,
          "good",
        );
      } else if (outcome === "lose") {
        await bankingLoss(roundStake);
        await syncBankingBalance(setBalance);
        if (!mounted.current) return;
        setNet((n) => n - roundStake);
        say(`The house connected four first. Your ${fmt(roundStake)} moose bucks stake is gone.`, "bad");
      } else {
        await syncBankingBalance(setBalance);
        if (!mounted.current) return;
        say("Board's full and nobody connected four — the house refunds your stake. Rematch?", "info");
      }
    } catch (error) {
      if (!mounted.current) return;
      say(error instanceof Error ? error.message : "Settlement failed.", "bad");
    }
  }

  /* ----- Game flow ----- */

  function finish(next: C4Board, outcome: "win" | "lose" | "draw", roundStake: number) {
    busyRef.current = false;
    round.current += 1;
    setAiPending(null);
    if (outcome === "win") {
      setWinCells(findWinCells(next, playerColor));
    } else if (outcome === "lose") {
      const line = findWinCells(next, aiColor);
      setAiWinLine(line.length ? line : null);
    }
    setPhase(outcome === "win" ? "won" : outcome === "lose" ? "lost" : "draw");
    setBusy(false);
    void settle(roundStake, outcome);
  }

  async function startGame() {
    if (busyRef.current) return;
    const roundStake = Math.min(Math.max(Math.round(bet * 100) / 100, 1), MAX_BET);
    try {
      await bankingStake(roundStake, "connect4", maximumConnect4Payout(roundStake + connect4WinProfit(roundStake, difficulty)));
      await syncBankingBalance(setBalance);
    } catch (error) {
      say(error instanceof Error ? error.message : "Could not place the stake.", "bad");
      return;
    }
    if (!mounted.current) {
      try { await bankingReturn(roundStake); } catch { /* ignore */ }
      return;
    }
    round.current += 1;
    coinFlipRef.current = Math.random() < 0.5 ? "red" : "yellow"; // the house decides who drops first
    boardMirror.current = createC4Board();
    setBoard(boardMirror.current);
    setWinCells(null);
    setAiWinLine(null);
    setLastDrop(null);
    setAiPending(null);
    setHoverCol(null);
    setStake(roundStake);
    setPhase("playing");
    setNet(0);
    setMoves([]);
    updateBet(roundStake);
    if (coinFlipRef.current === aiColor) {
      say("The house won the coin toss — the dealer drops first.", "info");
      void aiTurn(round.current, roundStake);
    } else {
      say("You won the coin toss, you are red — drop into a column to begin.", "good");
    }
  }

  function backToSetup() {
    if (busyRef.current) return;
    round.current += 1;
    setPhase("idle");
    boardMirror.current = createC4Board();
    setBoard(boardMirror.current);
    setWinCells(null);
    setAiWinLine(null);
    setLastDrop(null);
    setAiPending(null);
    setHoverCol(null);
    setStake(null);
    setMoves([]);
  }

  async function aiTurn(token: number, roundStake: number) {
    if (token !== round.current || !mounted.current) return;
    const release = () => {
      busyRef.current = false;
      setBusy(false);
      setAiPending(null);
    };
    busyRef.current = true;
    setBusy(true);
    const col = c4PickAiColumn(getBoard(), aiColor, Math.random, difficulty);
    if (col === -1) return release();

    // Dealer hovers over the column while "thinking"
    setAiPending(col);
    await sleep(AI_THINK_MS);
    if (token !== round.current || !mounted.current) return release();

    const drop = c4Drop(getBoard(), col, aiColor);
    setAiPending(null);
    if (!drop.ok) return release();
    updateState(drop.board, c4CellIndex(drop.row, drop.col));
    appendMove("Pit Boss", col);

    // Let the chip land before anything else happens
    await sleep(fallMs(drop.row));
    if (token !== round.current || !mounted.current) return release();

    if (drop.winner) return finish(drop.board, "lose", roundStake);
    if (drop.draw) return finish(drop.board, "draw", roundStake);
    release();
    say("You're on. Drop a chip.", "neutral");
  }

  async function finishFromPlayer(drop: ReturnType<typeof c4Drop>, roundStake: number, token: number) {
    if (!drop.ok) return;
    updateState(drop.board, c4CellIndex(drop.row, drop.col));
    appendMove("You", drop.col);
    await sleep(fallMs(drop.row)); // let the chip land before anything else happens
    if (token !== round.current || !mounted.current) {
      busyRef.current = false;
      setBusy(false);
      return;
    }
    if (c4CheckWin(drop.board, playerColor)) {
      finish(drop.board, "win", roundStake);
      return;
    }
    if (drop.draw) {
      finish(drop.board, "draw", roundStake);
      return;
    }
    void aiTurn(token, roundStake);
  }

  async function dropChip(col: number) {
    if (!playing || busyRef.current) return;
    const roundStake = stake;
    if (roundStake === null) return;
    const drop = c4Drop(getBoard(), col, playerColor);
    if (!drop.ok) {
      say(col < 0 || col >= C4_COLS ? "That column does not exist." : "That column is full — pick another.", "bad");
      return;
    }
    if (bet !== roundStake) updateBet(roundStake);
    busyRef.current = true;
    setBusy(true);
    await finishFromPlayer(drop, roundStake, round.current);
  }

  /* ----- Board renderers ----- */

  function renderCell(cell: number) {
    const row = Math.floor(cell / C4_COLS);
    const col = cell % C4_COLS;
    const color = board[cell];
    const colOpen = playing && !busy && c4DropRow(board, col) !== -1;
    const isLast = lastDrop === cell;
    const line = winCells ?? aiWinLine;
    const winIdx = line ? line.indexOf(cell) : -1;

    return (
      <button
        key={`${round.current}-${cell}`}
        type="button"
        onClick={() => void dropChip(col)}
        onMouseEnter={() => colOpen && setHoverCol(col)}
        onMouseLeave={() => setHoverCol(null)}
        onFocus={() => colOpen && setHoverCol(col)}
        aria-label={`Column ${col + 1}, row ${row + 1}${color ? `, ${color === playerColor ? "your chip" : "dealer chip"}` : ""}`}
        disabled={!colOpen}
        className={`relative flex aspect-square items-center justify-center overflow-visible rounded-full border transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
          colOpen ? "cursor-pointer border-amber-200/20 bg-[#12233f]/70" : "cursor-default border-white/10 bg-[#12233f]/50"
        } ${colOpen && hoverCol === col ? "!bg-[#1f4170]" : ""}`}
      >
        {color && <Coin color={color} fall={row + 1} />}
        {isLast && color && <span aria-hidden className="c4-lastring pointer-events-none absolute inset-0.5 rounded-full ring-2 ring-white/70" />}
        {winIdx >= 0 && (
          <span
            aria-hidden
            style={{ "--i": winIdx } as CSSProperties}
            className="c4-winring pointer-events-none absolute inset-0.5 rounded-full ring-4 ring-amber-300"
          />
        )}
      </button>
    );
  }

  const turnChip =
    phase === "playing"
      ? aiPending !== null
        ? { text: "Dealer thinking…", style: "border-amber-300/40 bg-amber-300/15 text-amber-100" }
        : busy
          ? { text: "Chip dropping…", style: "border-sky-300/20 bg-sky-300/10 text-sky-100" }
          : { text: "Your turn — drop a chip", style: "border-emerald-400/40 bg-emerald-400/20 text-emerald-100" }
      : { text: "Ready up", style: "border-sky-300/20 bg-sky-300/10 text-sky-100" };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <C4Styles />
      {phase === "won" && <Confetti />}

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(217,119,6,0.28),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(190,24,93,0.14),_transparent_32%)]" />

      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300 text-2xl text-[#3b2104]">🫎</span>
          <span className="font-serif text-xl font-bold">Alces Casino</span>
        </Link>
        <Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
          Exit to lodge
        </Link>
      </nav>

      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-6 lg:px-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">Casino game</p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Connect 4</h1>
          <p className="mt-2 text-sm text-amber-100/65">Drop chips, stack lines of four. Beat the easier dealer for a smaller payout; only the Pit Boss pays even money.</p>
        </div>

        <div className="mb-8 flex max-w-md rounded-xl border border-white/10 bg-slate-950/40 p-1" role="tablist" aria-label="Connect 4 game mode">
          <button role="tab" aria-selected={gameTab === "local"} onClick={() => setGameTab("local")} className={`flex-1 rounded-lg px-4 py-3 text-sm font-bold ${gameTab === "local" ? "bg-amber-300 text-[#3b2104]" : "text-amber-100/65 hover:bg-white/10"}`}>Local vs AI</button>
          <button role="tab" aria-selected={gameTab === "multiplayer"} onClick={() => setGameTab("multiplayer")} className={`flex-1 rounded-lg px-4 py-3 text-sm font-bold ${gameTab === "multiplayer" ? "bg-amber-300 text-[#3b2104]" : "text-amber-100/65 hover:bg-white/10"}`}>Multiplayer</button>
        </div>

        {gameTab === "multiplayer" && <MultiplayerConnect4 />}

        {gameTab === "local" && (
        <section className="rounded-3xl border border-amber-300/20 bg-[#151b2e]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
            <div className="flex gap-8">
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-100/65">Banking balance</p>
                <p className="mt-1 text-2xl font-bold text-amber-200">
                  {fmt(balance)} <span className="text-sm font-normal text-amber-100/55">moose bucks</span>
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-100/65">This session</p>
                <p className={`mt-1 text-2xl font-bold ${net > 0 ? "text-emerald-300" : net < 0 ? "text-rose-300" : "text-amber-200"}`}>
                  {net > 0 ? "+" : ""}
                  {fmt(net)}
                </p>
              </div>
            </div>
            <p className="max-w-sm text-sm text-amber-100/55">
              A coin toss picks who drops first. Your stake rides the whole match — win and the dealer pays your table&apos;s odds, lose and it stays with the house, draw and it&apos;s refunded.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
            <div className="rounded-2xl border border-amber-300/10 bg-[#0e1526]/70 p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${turnChip.style} ${phase === "playing" && aiPending === null && !busy ? "c4-pulse" : ""}`}>{turnChip.text}</span>
                {playing && <span className="text-xs text-amber-100/55">You are the red chips — line up four in any direction.</span>}
              </div>

              <div className="relative mx-auto max-w-xl">
                <div className="mb-2 grid grid-cols-7 gap-1.5 sm:gap-2" aria-hidden>
                  {Array.from({ length: C4_COLS }, (_, col) => (
                    <div key={`h-${col}`} className="flex justify-center">
                      <span
                        className={`h-3 w-3 rounded-full transition-all duration-150 ${
                          aiPending === col
                            ? "scale-125 bg-amber-400"
                            : playing && hoverCol === col && !busy
                              ? "scale-125 bg-rose-400/80"
                              : "bg-white/10"
                        }`}
                      />
                    </div>
                  ))}
                </div>
                <div
                  className={`grid grid-cols-7 gap-1.5 rounded-[2rem] bg-[linear-gradient(180deg,#2b5fb7,#1d3f8a)] p-2 shadow-[inset_0_4px_14px_rgba(0,0,0,0.5)] sm:gap-2 sm:p-3 ${phase === "lost" ? "c4-shake" : ""}`}
                  onMouseLeave={() => setHoverCol(null)}
                >
                  {Array.from({ length: C4_ROWS }, (_, row) => (
                    <Fragment key={`r-${row}`}>
                      {Array.from({ length: C4_COLS }, (_, col) => renderCell(c4CellIndex(row, col)))}
                    </Fragment>
                  ))}
                </div>
              </div>

              <p
                role="status"
                aria-live="polite"
                className={`mt-6 min-h-12 rounded-lg border px-4 py-3 text-center text-sm font-semibold transition-colors ${TONE_STYLES[tone]}`}
              >
                {message}
              </p>

              {moves.length > 0 && (
                <ul className="mt-4 space-y-1.5" aria-label="Drop log">
                  {moves.map((entry, i) => (
                    <li key={`${entry.side}-${entry.n}-${i}`} className={`flex items-center gap-2 text-xs ${i === 0 ? "text-amber-100" : "text-amber-100/50"}`}>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${entry.side === "You" ? "bg-rose-400" : "bg-amber-400"}`} />
                      <span>#{entry.n} · {entry.side} → column {entry.col + 1}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="connect4-bet" className="text-xs font-bold uppercase tracking-wider text-amber-100/65">Stake</label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    id="connect4-bet"
                    type="number"
                    min={1}
                    max={MAX_BET}
                    step={1}
                    value={bet}
                    onChange={(event) => updateBet(Number(event.target.value))}
                    disabled={phase !== "idle" || busy}
                    className="w-full rounded-lg border border-amber-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none focus:border-amber-300 disabled:opacity-60"
                  />
                  <span className="text-sm text-amber-100/65">moose bucks</span>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => updateBet(chip)}
                      disabled={phase !== "idle" || busy || chip > balance}
                      aria-pressed={bet === chip}
                      className={`rounded-lg border py-2 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-30 ${
                        bet === chip ? "border-amber-300 bg-amber-300 text-[#3b2104]" : "border-white/15 bg-white/[0.05] text-amber-100 hover:bg-white/10"
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-semibold">
                  <button type="button" onClick={() => updateBet(bet / 2)} disabled={phase !== "idle" || busy} className="rounded-lg border border-white/15 bg-white/[0.05] py-2 text-amber-100 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30">Half</button>
                  <button type="button" onClick={() => updateBet(Math.min(bet * 2, maxAllowed || 1))} disabled={phase !== "idle" || busy} className="rounded-lg border border-white/15 bg-white/[0.05] py-2 text-amber-100 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30">Double</button>
                  <button type="button" onClick={() => updateBet(maxAllowed || 1)} disabled={phase !== "idle" || busy || maxAllowed < 1} className="rounded-lg border border-white/15 bg-white/[0.05] py-2 text-amber-100 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30">Max</button>
                </div>

                {stake !== null && <p className="mt-3 text-xs text-amber-200/80">{fmt(stake)} moose bucks is riding on this match.</p>}
                {phase === "idle" && balance < 1 && <p className="mt-3 text-xs text-rose-300">You need at least 1 moose buck to play.</p>}
              </div>

              {phase === "idle" ? (
                <button
                  onClick={() => void startGame()}
                  disabled={busy || balance < 1}
                  className="w-full rounded-xl bg-amber-300 px-4 py-3 text-sm font-bold text-[#3b2104] transition hover:bg-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy ? "Tossing the coin…" : "Play the dealer"}
                </button>
              ) : playing ? (
                <button disabled className="w-full cursor-not-allowed rounded-xl bg-amber-300 px-4 py-3 text-sm font-bold text-[#3b2104] opacity-40">
                  Match in progress…
                </button>
              ) : (
                <button
                  onClick={backToSetup}
                  disabled={busy}
                  className="w-full rounded-xl bg-amber-300 px-4 py-3 text-sm font-bold text-[#3b2104] transition hover:bg-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Rematch the dealer
                  <span className="mt-0.5 block text-xs font-semibold opacity-75">Fresh coin toss, same stake box</span>
                </button>
              )}

              <div className="rounded-xl border border-white/15 bg-white/[0.03] p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-100/65">Dealer difficulty</p>
                <div className="mt-3 space-y-2">
                  {DIFFS.map((diff) => (
                    <button
                      type="button"
                      key={diff.key}
                      onClick={() => setDifficulty(diff.key)}
                      aria-pressed={difficulty === diff.key}
                      disabled={playing || busy}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-50 ${
                        difficulty === diff.key ? "border-amber-300 bg-amber-300/20 text-white" : "border-white/10 bg-white/[0.04] text-amber-100/80 hover:bg-white/10"
                      }`}
                    >
                      <span className="font-semibold">{diff.label}</span>
                      <span className="mt-0.5 block text-xs text-amber-100/60">{diff.blurb}</span>
                      <span className="mt-1 block text-xs font-bold text-amber-300/90">{diff.odds}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 border-t border-white/10 pt-2 text-xs text-amber-100/55">
                  The house edge hides in the coin toss, and payouts shrink on the easier dealer.
                </p>
              </div>
            </div>
          </div>
        </section>
        )}
      </section>
    </main>
  );
}