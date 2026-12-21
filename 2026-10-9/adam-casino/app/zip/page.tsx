"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import { browserRng, round2 } from "../../lib/arcade";
import {
  ZIP_DIFFICULTIES,
  ZIP_GRIDS,
  ZIP_HINT_PENALTY,
  ZIP_MAX_BET,
  ZIP_MULTIPLES,
  ZIP_NEAR_MISS_MULTIPLE,
  ZIP_TIME_LIMITS,
  dealZipPuzzle,
  isZipNearMiss,
  judgeZipPath,
  maximumZipPayout,
  zipHintCell,
  zipMultiple,
  zipNeighbours,
  type ZipDifficulty,
  type ZipPuzzle,
} from "../../lib/zip";

type HistoryRow = { id: number; bet: number; returned: number; difficulty: ZipDifficulty; hints: number; seconds: number | null };
type Confetti = { id: number; dx: number; dy: number; rot: number; delay: number; color: string };

const DIFFICULTY_LABELS: Record<ZipDifficulty, { name: string; blurb: string }> = {
  compact: { name: "Compact", blurb: "8×8 · 16 numbers · 2× clean · 0:42 clock · 1 wall strip (7 walls)" },
  classic: { name: "Classic", blurb: "12×12 · 34 numbers · 3× clean · 1:35 clock · 1 wall strip (11 walls)" },
  sprawl: { name: "Sprawl", blurb: "16×16 · 56 numbers · 5× clean · 2:40 clock · 2 wall strips (30 walls)" },
};

const CONFETTI_COLORS = ["#38bdf8", "#fbbf24", "#f97316", "#34d399", "#f472b6", "#ffffff"];

const css = `
.zp-cell{position:relative;aspect-ratio:1;border-radius:10px;background:#334155;box-shadow:inset 0 2px 5px #0005;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none}
button.zp-cell{cursor:pointer;transition:background .1s}
button.zp-cell:hover:not(:disabled){background:#3f4c63}
.zp-board{position:relative}
.zp-board svg{position:absolute;inset:0;pointer-events:none;z-index:2}
.zp-head{fill:#fff;opacity:.9;transform-box:fill-box;transform-origin:center;animation:zp-pulse 1.1s ease-in-out infinite}
.zp-trail{fill:none;stroke:#38bdf8;stroke-linecap:round;stroke-linejoin:round}
/* Rewind affordance: cells already painted flash amber on hover. */
.zp-rewind{inset:6%;background:#fbbf24;opacity:0;transition:opacity .12s}
button.zp-cell:hover:not(:disabled) .zp-rewind{opacity:.8}
.zp-numtext{font:900 4.6px system-ui;text-anchor:middle;dominant-baseline:central;fill:#fff3dc;paint-order:stroke;stroke:#0b2741;stroke-width:1.1px}
.zp-hover{position:absolute;inset:8%;border-radius:99px;background:#fff;opacity:.35;pointer-events:none}
@keyframes zp-pulse{0%,100%{transform:scale(.8);opacity:.5}50%{transform:scale(1.15);opacity:.95}}
/* ---------- cabinet chrome (matches the other arcade pages) ---------- */
.cg-bump{animation:cg-vbump .45s ease-out}
/* Dead-end flash sits above the SVG trail so the stamp is visible. */
.zp-dead{position:relative;z-index:3;background:#4c1d24!important;box-shadow:inset 0 2px 6px #000a,0 0 0 2px #f8717166;animation:zp-deadpulse .6s ease-in-out infinite}
@keyframes zp-deadpulse{0%,100%{box-shadow:inset 0 2px 6px #000a,0 0 0 2px #f8717166}50%{box-shadow:inset 0 2px 6px #000a,0 0 0 6px #f87171}}
@keyframes cg-vbump{0%{transform:scale(1)}35%{transform:scale(1.28)}100%{transform:scale(1)}}
.cg-fade{animation:cg-vfade .3s ease-out both}
@keyframes cg-vfade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
.cg-slide{overflow:hidden;animation:cg-vslide .4s ease-out both}
@keyframes cg-vslide{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:translateX(0)}}
.cg-shake{animation:cg-vshake .5s ease-in-out}
@keyframes cg-vshake{0%,100%{transform:translateX(0)}15%{transform:translateX(-8px)}30%{transform:translateX(7px)}45%{transform:translateX(-5px)}60%{transform:translateX(4px)}80%{transform:translateX(-2px)}}
.cg-pulse{animation:cg-vpulse 1.8s ease-out infinite}
@keyframes cg-vpulse{0%,100%{box-shadow:0 0 0 0 rgba(56,189,248,0.55)}70%{box-shadow:0 0 0 14px rgba(56,189,248,0)}}
.cg-flash{position:absolute;inset:0;pointer-events:none;opacity:0;animation:cg-vflash .7s ease-out both}
@keyframes cg-vflash{0%{opacity:.5}100%{opacity:0}}
.cg-confetti{position:absolute;width:8px;height:14px;border-radius:2px;pointer-events:none;opacity:0;animation:cg-vconfetti 1.5s cubic-bezier(.2,.7,.4,1) both}
.cg-float{position:absolute;left:50%;top:48%;pointer-events:none;font-weight:800;font-size:2.2rem;color:#fecdd3;text-shadow:0 3px 14px rgba(244,63,94,.8),0 0 2px #000;opacity:0;animation:cg-vfloat 1.8s ease-out both}
@keyframes cg-vconfetti{0%{opacity:1;transform:translate(0,0) rotate(0deg) scale(.6)}45%{opacity:1;transform:translate(calc(var(--dx)*.75),var(--dy)) rotate(calc(var(--rot)*.5)) scale(1)}100%{opacity:0;transform:translate(var(--dx),calc(var(--dy) + 190px)) rotate(var(--rot)) scale(.9)}}
@keyframes cg-vfloat{0%{opacity:0;transform:translate(-50%,0) scale(.6)}20%{opacity:1;transform:translate(-50%,-14px) scale(1.15)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}
@media (prefers-reduced-motion:reduce){.cg-bump,.cg-fade,.cg-slide,.cg-shake,.cg-pulse,.cg-flash,.cg-confetti,.cg-float{animation-duration:.01s;animation-iteration-count:1}}
`;

// Eases a displayed number toward its target (used for the banking balance).
function useCountUp(target: number, ms = 700) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const rafRef = useRef(0);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = performance.now();
    const step = (frame: number) => {
      const progress = Math.min(1, (frame - start) / ms);
      const eased = 1 - Math.pow(1 - progress, 3);
      fromRef.current = from + (target - from) * eased;
      setValue(fromRef.current);
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, ms]);
  return value;
}

export default function ZipPage() {
  const [balance, setBalance] = useBankingBalance();
  const shownBalance = useCountUp(balance);
  const [bet, setBet] = useState(10);
  const [difficulty, setDifficulty] = useState<ZipDifficulty>("classic");
  const [puzzle, setPuzzle] = useState<ZipPuzzle | null>(null);
  const [path, setPath] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Pick a grid and stake a zip.");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [celebrate, setCelebrate] = useState<{ id: number; amount: number; confetti: Confetti[] } | null>(null);
  const [shake, setShake] = useState(0);
  const [deadEnd, setDeadEnd] = useState<number | null>(null);
  const [hoverCell, setHoverCell] = useState<number | null>(null);
  const stakeRef = useRef(0);
  const liveRef = useRef(false);
  const idRef = useRef(0);
  const draggingRef = useRef(false);
  const [hints, setHints] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const pathRef = useRef<number[]>([]);
  const puzzleRef = useRef<ZipPuzzle | null>(null);
  const hintsRef = useRef(0);
  const deadlineRef = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const startStampRef = useRef<number | null>(null);
  const lastStampRef = useRef<number | null>(null);
  const settleRef = useRef(settle);
  const expireRef = useRef<() => void>(() => {});

  // Solve clock in event-domain timeStamps: the stake click starts the
  // round and every forward move stamps the head, so the elapsed time
  // never needs a Date.now() call inside an event handler.
  function stampRound(stamp: number | undefined) {
    if (typeof stamp !== "number" || !Number.isFinite(stamp)) return;
    lastStampRef.current = stamp;
  }
  function solveSeconds(): number | null {
    const start = startStampRef.current;
    const last = lastStampRef.current;
    if (start === null || last === null || last < start) return null;
    return Math.round(((last - start) / 1000) * 10) / 10;
  }

  const grid = ZIP_GRIDS[difficulty].size;
  const multiple = zipMultiple(difficulty, hints);
  // SVG trail geometry: the overlay's viewBox is 0..100 across the grid box
  // and cells are gap-free, so every cell centre is exactly one unit step.
  const puzzleSize = puzzle?.size ?? 0;
  const unit = puzzleSize ? 100 / puzzleSize : 0;
  const centreOf = (cell: number) => ({ x: ((cell % puzzleSize) + 0.5) * unit, y: (Math.floor(cell / puzzleSize) + 0.5) * unit });
  const trailPoints = puzzle && path.length >= 2
    ? path.map((cell) => { const p = centreOf(cell); return `${p.x.toFixed(3)},${p.y.toFixed(3)}`; }).join(" ")
    : null;
  const solvedTrail = puzzleSize > 0 && path.length === puzzleSize * puzzleSize;
  const head = path.length > 0 ? centreOf(path[path.length - 1]) : null;
  const secondsLeft = Math.ceil(timeLeft / 1000);
  const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  async function settle(won: boolean, payMultiple: number, token: number, pathLen: number, seconds: number | null, hintCount = hints, note?: string) {
    if (!liveRef.current) return;
    liveRef.current = false;
    setPlaying(false);
    setBusy(true);
    deadlineRef.current = null;
    const stake = stakeRef.current;
    const returned = won ? round2(stake * payMultiple) : token;
    try {
      await bankingReturn(stake);
      if (returned > stake) await bankingPayout(round2(returned - stake));
      else if (returned < stake) await bankingLoss(round2(stake - returned));
      await syncBankingBalance(setBalance);
      const timeNote = seconds === null ? "" : ` in ${seconds.toFixed(1)}s`;
      setMessage(
        note ??
          (won
            ? `Zipped! All ${pathLen} cells in order${timeNote} — ${(payMultiple).toFixed(2)}× prints ${returned.toFixed(2)}.`
            : token > 0
              ? `So close — the zip jammed${timeNote} with ${pathLen} cells painted. Consolation: ${returned.toFixed(2)}.`
              : `Round over${timeNote}. The stake stays in the machine.`),
      );
      setHistory((current) => [{ id: ++idRef.current, bet: stake, returned, difficulty, hints: hintCount, seconds }, ...current].slice(0, 10));
      if (returned > 0) {
        const count = returned > stake ? 36 : 20;
        const confetti: Confetti[] = Array.from({ length: count }, (_, i) => ({
          id: i,
          dx: (Math.random() - 0.5) * 460,
          dy: -(60 + Math.random() * 190),
          rot: (Math.random() - 0.5) * 900,
          delay: Math.random() * 0.15,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        }));
        setCelebrate({ id: ++idRef.current, amount: returned, confetti });
      } else {
        setShake((current) => current + 1);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Settlement failed.");
    }
    setBusy(false);
  }

  async function start(stamp?: number) {
    if (playing || busy) return;
    if (bet < 1 || bet > ZIP_MAX_BET || bet > balance) {
      setMessage(`Bet between 1 and ${ZIP_MAX_BET}, within your balance.`);
      return;
    }
    setBusy(true);
    try {
      await bankingStake(bet, "zip", maximumZipPayout(bet, difficulty));
      await syncBankingBalance(setBalance);
      stakeRef.current = bet;
      liveRef.current = true;
      setHints(0);
      hintsRef.current = 0;
      setCelebrate(null);
      setDeadEnd(null);
      startStampRef.current = stamp ?? null;
      lastStampRef.current = null;
      const fresh = dealZipPuzzle(difficulty, browserRng);
      puzzleRef.current = fresh;
      setPuzzle(fresh);
      pathRef.current = [];
      setPath([]);
      startedAtRef.current = null;
      deadlineRef.current = null;
      setTimeLeft(ZIP_TIME_LIMITS[difficulty] * 1000);
      setPlaying(true);
      setMessage(`Start on the 1 and drag through every open cell before the ${ZIP_TIME_LIMITS[difficulty]}s clock runs out — weaving around the walls. Waypoints in order; the zip ends on the final number.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
    }
    setBusy(false);
  }

  /** Legal next move from the live path end, else null. */
  const legalFrom = (cell: number): boolean => {
    if (!puzzle || cell < 0 || cell >= grid * grid) return false;
    if (puzzle.blocked.includes(cell)) return false;
    if (path.length === 0) return cell === puzzle.checkpoints[0];
    if (!zipNeighbours(path[path.length - 1], puzzle.size).includes(cell)) return false;
    if (path.includes(cell)) return false;
    // Waypoints must be landed on in ascending order: stepping on a later
    // checkpoint early is an illegal move, not a mistake to undo.
    const slot = puzzle.checkpoints.indexOf(cell);
    if (slot > 0) {
      const claimed = puzzle.checkpoints.slice(1, slot).every((c) => path.includes(c));
      if (!claimed) return false;
    }
    return true;
  };

  function deadEndNow(next: number[], from: number): boolean {
    if (!puzzle) return false;
    // A head is stuck when every orthogonal neighbour is either already
    // painted or a wall; if the round isn't otherwise won, that's a jam.
    const stuck = zipNeighbours(from, puzzle.size).every(
      (n) => next.includes(n) || puzzle.blocked.includes(n),
    );
    const open = puzzle.size * puzzle.size - puzzle.blocked.length;
    return stuck && next.length < open && !judgeZipPath(puzzle, next).ok;
  }

  /** Cut the path back to a painted cell (rapid rectification): keep that
   *  cell as the new head, drop everything after it. If the head was
   *  dead-ended, clicking any painted cell unwedges the round. */
  function rewindTo(cell: number) {
    if (!playing || !puzzle || busy) return;
    const at = path.indexOf(cell);
    if (at < 0) return;
    const next = path.slice(0, at + 1);
    pathRef.current = next;
    setPath(next);
    setDeadEnd(null);
  }

  function move(cell: number, stamp?: number) {
    if (!playing || !puzzle || busy) return;
    // Clicking the previous cell steps back one; clicking any other painted
    // cell rewinds the head to it instantly for rapid error fixing.
    if (path.length > 1 && cell === path[path.length - 2]) {
      const back = path.slice(0, -1);
      pathRef.current = back;
      setPath(back);
      setDeadEnd(null);
      return;
    }
    if (path.includes(cell)) {
      if (deadEnd !== null || cell !== path[path.length - 1]) rewindTo(cell);
      return;
    }
    // A dead-ended head has no legal extensions — a fresh click can't move
    // forward, so reroute through rewind-on-painted-cells (handled above).
    if (deadEnd) return;
    if (!legalFrom(cell)) return;
    const next = [...path, cell];
    pathRef.current = next;
    setPath(next);
    setDeadEnd(null);
    stampRound(stamp);
    if (judgeZipPath(puzzle, next).ok) {
      void settle(true, zipMultiple(difficulty, hints), 0, next.length, solveSeconds(), hints);
      return;
    }
    if (deadEndNow(next, cell)) {
      setDeadEnd(cell);
      const token = isZipNearMiss(puzzle, next) ? round2(stakeRef.current * ZIP_NEAR_MISS_MULTIPLE) : 0;
      const jamElapsed = solveSeconds();
      window.setTimeout(() => void settle(false, 0, token, next.length, jamElapsed), 650);
    }
  }

  function takeHint(stamp?: number) {
    if (!playing || !puzzle) return;
    const cell = zipHintCell(puzzle, path);
    if (cell === null) return;
    const nextHints = hints + 1;
    setHints(nextHints);
    hintsRef.current = nextHints;
    // The hint extends the path along the dealer's stored solution.
    const next = [...path, cell];
    pathRef.current = next;
    setPath(next);
    setDeadEnd(null);
    stampRound(stamp);
    if (judgeZipPath(puzzle, next).ok) void settle(true, zipMultiple(difficulty, nextHints), 0, next.length, solveSeconds(), nextHints);
  }

  const canRestart = path.length > 1 && playing && !busy;

  function resetPath() {
    if (!playing || !puzzle) return;
    pathRef.current = [puzzle.checkpoints[0]];
    setPath([puzzle.checkpoints[0]]);
    setDeadEnd(null);
  }

  /** The clock ran out: settle with the same near-miss token rules. */
  function expireRound() {
    const donePuzzle = puzzleRef.current;
    const donePath = pathRef.current;
    const duration = ZIP_TIME_LIMITS[donePuzzle?.difficulty ?? "classic"];
    const clockOut = `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}`;
    const token = donePuzzle && isZipNearMiss(donePuzzle, donePath) ? round2(stakeRef.current * ZIP_NEAR_MISS_MULTIPLE) : 0;
    void settleRef.current(
      false,
      0,
      token,
      donePath.length,
      duration,
      hintsRef.current,
      token > 0 ? `Time's up after ${clockOut} — your jammed zip still prints a token.` : `Time's up after ${clockOut} — the clock beat the zip. The stake stays put.`,
    );
  }

  // Keep settle/expiry fresh across renders without widening timer deps.
  useEffect(() => {
    settleRef.current = settle;
    expireRef.current = expireRound;
  });

  // Countdown: ticks a quarter-second pace while a round is live. The
  // deadline is stamped on the first tick after (re)starting a round, so
  // the impure Date.now call never runs inside an event handler.
  useEffect(() => {
    if (!playing) return;
    const duration = (ZIP_TIME_LIMITS[puzzleRef.current?.difficulty ?? "classic"] || 60) * 1000;
    const deadline = (startedAtRef.current ?? (startedAtRef.current = Date.now())) + duration;
    deadlineRef.current = deadline;
    const tick = () => {
      const remaining = Math.max(0, deadline - Date.now());
      setTimeLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(id);
        if (liveRef.current) expireRef.current();
      }
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <style>{css}</style>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(56,189,248,0.18),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(37,99,235,0.16),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/arcade" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🧩</span><span className="font-serif text-xl font-bold">Alces Arcade</span></Link>
        <Link href="/arcade" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">← Back to the arcade</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Arcade cabinet</p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Zip</h1>
          <p className="mt-2 text-sm text-sky-100/65">One stake buys one zip: a grid with numbered waypoints pinned inside and walls blocking cells. Draw a single path from the 1 through every number in order that covers all open cells — solve it and the multiple prints. Every hint steps the payout down.</p>
        </div>
        <section className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p>
              <p className="mt-1 text-2xl font-bold text-sky-200"><span key={Math.round(balance * 100)} className="cg-bump inline-block">{shownBalance.toFixed(2)}</span> <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p>
            </div>
            <p className="max-w-sm text-sm text-sky-100/55">Settlements are processed through your connected banking account.</p>
          </div>
          <div className="grid gap-8 py-2 lg:grid-cols-[1fr_300px]">
            <div>
              <div key={shake} className={`relative overflow-hidden rounded-2xl border border-sky-300/15 bg-[radial-gradient(circle_at_50%_0%,_rgba(56,189,248,0.14),_transparent_55%),#08304f] p-4 shadow-[inset_0_0_40px_rgba(0,0,0,0.35)] sm:p-6 ${shake ? "cg-shake" : ""}`}>
                {puzzle && (
                  <div className="mx-auto" style={{ maxWidth: `${Math.min(520, grid * 46)}px` }}>
                    <div className="rounded-3xl border-4 border-[#e8ecf8] bg-[#1b2340] p-2 shadow-[0_10px_0_#101735]">
                      <div className="zp-board">
                        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${puzzle.size}, 1fr)` }} onPointerUp={() => { draggingRef.current = false; setHoverCell(null); }}>
                          {Array.from({ length: puzzle.size * puzzle.size }, (_, i) => {
                            const checkpointSlot = puzzle.checkpoints.indexOf(i);
                            const painted = path.includes(i);
                            const walled = puzzle.blocked.includes(i);
                            const reachable = playing && !busy && !deadEnd && !walled && legalFrom(i);
                            const rewindable = playing && !busy && painted && path[path.length - 1] !== i;
                            const cellStyle: CSSProperties = walled
                              ? { background: "#0b1226", boxShadow: "inset 0 0 0 2px #1e293b, inset 0 4px 8px #000c", cursor: "not-allowed" }
                              : checkpointSlot >= 0
                                ? { background: `hsl(${180 + checkpointSlot * 28} 80% 34%)` }
                                : {};
                            return (
                              <button
                                key={i}
                                className={`zp-cell ${deadEnd === i ? "zp-dead" : ""}`}
                                style={cellStyle}
                                disabled={!playing || busy || walled}
                                onPointerDown={(event) => {
                                  if (!playing || busy || walled) return;
                                  event.preventDefault();
                                  draggingRef.current = true;
                                  if (painted && path[path.length - 1] !== i) rewindTo(i);
                                  else move(i, event.timeStamp);
                                }}
                                onPointerEnter={(event) => {
                                  setHoverCell(i);
                                  if (draggingRef.current && playing && !busy) {
                                    // Drag over a painted cell rewinds; drag over a
                                    // fresh cell extends — dead ends unwind by drag.
                                    if (path.includes(i) && path[path.length - 1] !== i) rewindTo(i);
                                    else move(i, event.timeStamp);
                                  }
                                }}
                                aria-label={checkpointSlot >= 0 ? `Waypoint ${checkpointSlot + 1}` : "Cell"}
                              >
                                {rewindable && hoverCell === i && <span className="zp-rewind" />}
                                {reachable && hoverCell === i && !rewindable && <span className="zp-hover" />}
                              </button>
                            );
                          })}
                        </div>
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                          {trailPoints && (
                            <polyline
                              points={trailPoints}
                              className="zp-trail"
                              strokeWidth={unit * 0.62}
                              style={solvedTrail ? { stroke: "#fbbf24" } : undefined}
                            />
                          )}
                          {path.length > 0 && head && (
                            <circle cx={head.x} cy={head.y} r={unit * 0.3} className="zp-head" />
                          )}
                          {puzzle.checkpoints.map((cell, slot) => {
                            const p = centreOf(cell);
                            return (
                              <text key={cell} x={p.x} y={p.y} className="zp-numtext" style={{ fontSize: unit * 0.62, ...(solvedTrail ? { fill: "#fff7e0" } : {}) }}>{slot + 1}</text>
                            );
                          })}
                        </svg>
                      </div>
                    </div>
                    <p className="pt-2 text-center text-xs font-semibold text-sky-100/60">
                      {playing
                        ? `Painted ${path.length} of ${puzzle.size * puzzle.size - puzzle.blocked.length} open cells · pays ${multiple.toFixed(2)}× · clock ${clock}`
                        : "Stake a round to deal a grid."}
                    </p>
                  </div>
                )}
                {celebrate && (
                  <div key={celebrate.id} className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                    <div className="cg-flash bg-sky-300/40" />
                    {celebrate.confetti.map((piece) => (
                      <span key={piece.id} className="cg-confetti" style={{ left: "50%", top: "45%", background: piece.color, animationDelay: `${piece.delay}s`, "--dx": `${piece.dx}px`, "--dy": `${piece.dy}px`, "--rot": `${piece.rot}deg` } as CSSProperties} />
                    ))}
                    <span className="cg-float">+{celebrate.amount.toFixed(2)}</span>
                  </div>
                )}
              </div>
              {playing && (
                <>
                  <div className="mx-auto mt-4 grid max-w-[520px] grid-cols-2 gap-2">
                    <button onClick={(event) => takeHint(event.timeStamp)} disabled={busy || zipHintCell(puzzle!, path) === null} className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-[#071426] transition duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0">
                      <span className="mr-2 text-lg">💡</span>Hint {(ZIP_HINT_PENALTY * 100).toFixed(0)}%
                    </button>
                    <button onClick={resetPath} disabled={!canRestart} className="rounded-xl bg-slate-400 px-4 py-3 text-sm font-black text-[#071426] transition duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0">
                      <span className="mr-2 text-lg">↩</span>Restart path
                    </button>
                  </div>
                  <p className="mt-3 text-center text-xs font-semibold text-sky-100">
                    {hints === 0
                      ? `Solving clean pays ${ZIP_MULTIPLES[difficulty]}×. A hint drops it to ${zipMultiple(difficulty, 1)}×.`
                      : `With ${hints} hint${hints === 1 ? "" : "s"} this pays ${multiple.toFixed(2)}× — a deep ladder floors at ${ZIP_NEAR_MISS_MULTIPLE}×.`}
                  </p>
                </>
              )}
              <p key={message} className="cg-fade mt-6 min-h-6 text-center text-sm font-semibold text-sky-100" aria-live="polite">{message}</p>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Grid</p>
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {ZIP_DIFFICULTIES.map((option) => (
                    <button key={option} onClick={() => setDifficulty(option)} disabled={playing} className={`rounded-lg px-2 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${option === difficulty ? "bg-sky-400 text-[#071426]" : "bg-white/10 text-sky-100 hover:bg-white/20"}`} title={DIFFICULTY_LABELS[option].blurb}>
                      {DIFFICULTY_LABELS[option].name}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-sky-100/45">{DIFFICULTY_LABELS[difficulty].blurb}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="zip-bet" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Bet amount</label>
                <div className="mt-2 flex items-center gap-2">
                  <input id="zip-bet" type="number" min="1" max={ZIP_MAX_BET} value={bet || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setBet(Number(event.target.value) || 0)} disabled={playing} className="w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none transition focus:border-sky-400 focus:shadow-[0_0_0_3px_rgba(56,189,248,0.25)] disabled:opacity-60" />
                  <span className="text-sm text-sky-100/65">moose bucks</span>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">Cabinet limit: {ZIP_MAX_BET} moose bucks</p>
              </div>
              <button onClick={(event) => void start(event.timeStamp)} disabled={playing || busy} className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${playing ? "bg-amber-400 text-[#071426]" : "bg-sky-400 text-[#071426] hover:bg-sky-300 cg-pulse"}`}>
                {playing ? (busy ? "Printing ticket…" : "Zip in progress…") : puzzle ? "Play again" : "Insert coins"}
              </button>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">How it works</p>
                <p className="mt-2 text-sm leading-6 text-sky-100/65">Every deal is dealt around a hidden solution, so a solve always exists — and every zip ends on the final number, with no squares after it. Some cells are walled off entirely, with a single gate per wall strip: your path must weave through those gates to get around. Drag from the 1 through every open cell exactly once, taking the numbered waypoints in ascending order before the clock runs out ({ZIP_TIME_LIMITS.compact}s / {ZIP_TIME_LIMITS.classic}s / {ZIP_TIME_LIMITS.sprawl}s by grid). Fill every open cell and the multiple prints; dead-end and the stake is gone (fill 90% of the open cells first and a token {ZIP_NEAR_MISS_MULTIPLE}× prints). Each hint reveals one cell of the dealer&apos;s path and steps the payout down:</p>
                <p className="mt-2 rounded-lg border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm font-bold text-amber-200">Payout ladder: {ZIP_DIFFICULTIES.map((option) => `${DIFFICULTY_LABELS[option].name} ${ZIP_MULTIPLES[option]}×`).join(" · ")} — hints ×{ZIP_HINT_PENALTY} each, floored at {ZIP_NEAR_MISS_MULTIPLE}×</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">Last {history.length || 0} rounds</p>
                {history.length === 0 ? <p className="mt-2 text-sm text-sky-100/45">No rounds played yet.</p> : (
                  <ul className="mt-2 space-y-1.5">
                    {history.map((row) => (
                      <li key={row.id} className="cg-slide flex items-center justify-between text-sm">
                        <span className="text-sky-100/70">{`bet ${row.bet.toFixed(2)} · ${DIFFICULTY_LABELS[row.difficulty].name.toLowerCase()} · ${row.hints} hint${row.hints === 1 ? "" : "s"}${row.seconds === null ? "" : ` · ${row.seconds.toFixed(1)}s`}`}</span>
                        <span className={row.returned > row.bet ? "font-bold text-emerald-300" : row.returned > 0 ? "text-amber-300" : "text-rose-300"}>{row.returned > 0 ? `+${row.returned.toFixed(2)}` : "no ticket"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      </section>
      <div className="pb-10 text-center">
        <Link href="/" className="text-sm underline decoration-white/40 hover:decoration-white">← Back to the casino floor</Link>
      </div>
    </main>
  );
}
