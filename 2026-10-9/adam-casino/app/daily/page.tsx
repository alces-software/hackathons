"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  bankingLoss,
  bankingPayout,
  bankingReturn,
  bankingStake,
  getStoredBankingCredentials,
  syncBankingBalance,
  useBankingBalance,
} from "@/lib/banking";
import type { BlackjackView, DailyView, MemoryView, MinesView, RouletteView } from "@/lib/daily";
import AccountStatus from "@/app/components/AccountStatus";

// Status payload from GET /api/daily (views are already redacted server-side).
type StatusBody = {
  day: string;
  variant?: { id: string; name: string; kicker: string; payout: number; houseLine: string; rules: string[] };
  error?: string;
  stakeMin?: number;
  stakeMax: number;
  settled: boolean;
  open: { variant: string; stake: number; view: DailyView } | null;
  history: { day: string; variant: string; stake: number; outcome: string; payout: number; finishedAt?: string }[];
};

type MoveBody = {
  view: DailyView;
  done: boolean;
  win: boolean;
  payout: number;
  detail?: string;
  error?: string;
};

// Safari reports malformed response bodies as cryptic DOM errors ("The string did not
// match the expected pattern"). Reading the body as text first turns every such case
// into one plain-English line instead.
async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text().catch(() => "");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(response.ok
      ? "The gauntlet service sent an unreadable response — try again."
      : `The gauntlet request failed (${response.status}) — try again.`);
  }
}

function StatusChip({ outcome }: { outcome: string }) {
  const won = outcome === "won";
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${won ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-300" : "border-rose-300/40 bg-rose-400/15 text-rose-300"}`}>
      {won ? "cleared" : "down"}
    </span>
  );
}

function MinesPanel({ view, onReveal, disabled }: { view: MinesView; onReveal: (position: number) => void; disabled: boolean }) {
  const over = view.status !== "playing";
  return (
    <div className="grid grid-cols-7 gap-2" role="grid" aria-label="daily minefield">
      {Array.from({ length: view.boardTiles }, (_, position) => {
        const revealed = view.revealed.includes(position);
        const hit = view.mineHits.includes(position);
        return (
          <button
            key={position}
            type="button"
            disabled={disabled || revealed}
            onClick={() => onReveal(position)}
            className={`aspect-square rounded-xl border text-lg transition ${
              hit ? "border-rose-300/60 bg-rose-500/30"
                : revealed ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-200"
                : "border-white/10 bg-white/[0.06] hover:border-sky-300/50 hover:bg-white/[0.1] disabled:hover:border-white/10 disabled:hover:bg-white/[0.06]"
            } ${over && !revealed && !hit ? "opacity-50" : ""}`}
            aria-label={hit ? `tile ${position + 1}: mine` : revealed ? `tile ${position + 1}: gem` : `tile ${position + 1}`}
          >
            {hit ? "💥" : revealed ? "💎" : ""}
          </button>
        );
      })}
    </div>
  );
}

function BlackjackPanel({ view }: { view: BlackjackView }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex justify-center gap-3">
        {view.hand.map((card, index) => (
          <div key={`${card.rank}${card.suit}${index}`} className="flex h-28 w-20 flex-col items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-slate-100 to-slate-300 text-2xl font-serif font-bold text-[#071426] shadow-lg" aria-label={`${card.rank} of ${card.suit}`}>
            <span>{card.rank}</span>
            <span className="text-lg">{card.suit}</span>
          </div>
        ))}
        {!view.drawn && <div className="flex h-28 w-20 items-center justify-center rounded-xl border border-dashed border-sky-300/40 text-3xl text-sky-300/70">?</div>}
      </div>
      <p className="text-sm text-sky-100/70">Total: <span className="font-bold text-sky-200">{view.total}</span> — exactly 21 across the three cards pays.</p>
    </div>
  );
}

function RoulettePanel({ view }: { view: RouletteView }) {
  const bets = ["red", "black", "odd", "even", "low", "high"] as const;
  const last = view.spins.at(-1);
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-sky-100/70">Winning spins chained: <span className="font-bold text-sky-200">{view.chain} / {view.chainLength}</span></p>
      {last && (
        <p className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${last.won ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-300" : "border-rose-300/40 bg-rose-400/15 text-rose-300"}`}>
          Last spin: {last.bet} landed {last.pocket} — {last.won ? "holds the chain" : "the chain breaks"}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {bets.map((bet) => <span key={bet} className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs font-semibold text-white/70">{bet}</span>)}
      </div>
    </div>
  );
}

function MemoryPanel({ view, onFlip, disabled }: { view: MemoryView; onFlip: (position: number) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-sky-100/70">Pairs matched: <span className="font-bold text-sky-200">{view.matchedPairs} / {view.pairCount}</span> · moves left: <span className="font-bold text-sky-200">{view.movesLeft}</span></p>
      {view.shuffled && <p className="text-xs font-semibold text-amber-300">The face-down cards swapped places…</p>}
      <div className="grid grid-cols-6 gap-2" role="grid" aria-label="recall table">
        {Array.from({ length: view.pairCount * 2 }, (_, position) => {
          const pairId = view.faceUp[position];
          const up = pairId !== undefined;
          return (
            <button
              key={position}
              type="button"
              disabled={disabled || up}
              onClick={() => onFlip(position)}
              className={`flex aspect-square w-14 items-center justify-center rounded-xl border font-serif text-xl font-bold transition ${
                up ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-200"
                  : "border-white/10 bg-white/[0.06] text-transparent hover:border-sky-300/50 hover:bg-white/[0.1]"
              }`}
              aria-label={up ? `card ${position + 1}: pair ${pairId}` : `card ${position + 1}`}
            >
              {up ? "🃏" : "?"}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DailyPage() {
  const [balance, setBalance] = useBankingBalance();
  const [status, setStatus] = useState<StatusBody | null>(null);
  const [view, setView] = useState<DailyView | null>(null);
  const [stake, setStake] = useState(10);
  const [activeStake, setActiveStake] = useState(0);
  const [busy, setBusy] = useState(false);
  const [settled, setSettled] = useState(false);
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState("Take your one shot at the day's gauntlet.");
  const [loadError, setLoadError] = useState("");

  const refreshStatus = useCallback(async (username: string) => {
    try {
      const response = await fetch(`/api/daily?username=${encodeURIComponent(username)}`, { cache: "no-store" });
      const body = await readJson<StatusBody>(response);
      if (!response.ok) { setLoadError(body.error ?? "The gauntlet status could not be loaded."); return; }
      setLoadError("");
      setStatus(body);
      setSettled(body.settled);
      if (body.open) { setView(body.open.view); setActiveStake(body.open.stake); }
      else setView(null);
    } catch {
      setLoadError("The gauntlet status could not be loaded.");
    }
  }, []);

  useEffect(() => {
    const username = getStoredBankingCredentials()?.username ?? "";
    void refreshStatus(username);
  }, [refreshStatus]);

  async function settle(stake: number, didWin: boolean, payout: number) {
    try {
      await bankingReturn(stake);
      if (didWin) {
        const profit = payout - stake;
        if (profit > 0) await bankingPayout(profit);
      } else {
        await bankingLoss(stake);
      }
      await syncBankingBalance(setBalance);
      setSettled(true);
      setWon(didWin);
      setMessage(didWin
        ? `Gauntlet cleared — ${(payout - stake).toFixed(2)} profit plus your ${stake.toFixed(2)} stake returned. Come back tomorrow.`
        : `The gauntlet holds. Your ${stake.toFixed(2)} moose buck stake is gone — come back tomorrow.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Settlement failed — the gauntlet result stands.");
    }
  }

  async function begin() {
    if (busy) return;
    const username = getStoredBankingCredentials()?.username ?? "";
    if (!username) { setMessage("Connect a banking account before taking the gauntlet."); return; }
    const stakeMin = status?.stakeMin ?? 1;
    const stakeMax = status?.stakeMax ?? 50;
    if (stake < stakeMin || stake > stakeMax) {
      setMessage(`Stake a whole amount from ${stakeMin} to ${stakeMax} moose bucks.`);
      return;
    }
    if (stake > balance) {
      setMessage(`Your balance of ${balance.toFixed(2)} moose bucks can't cover a ${stake} stake.`);
      return;
    }
    setBusy(true);
    try {
      await bankingStake(stake, "daily");
      try {
        await syncBankingBalance(setBalance);
        const response = await fetch("/api/daily", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "begin", username, stake }),
        });
        const body = await readJson<MoveBody & { error?: string }>(response);
        if (!response.ok) {
          const reason = `${body.error ?? "The gauntlet could not begin."}${body.detail ? ` (${body.detail})` : ""}`;
          setMessage(reason);
          // The stake was already held at the bank but the gauntlet never started —
          // give the money back instead of silently consuming the player's funds.
          try {
            await bankingReturn(stake);
            await syncBankingBalance(setBalance);
            setMessage((previous) => `${previous} Your ${stake} moose buck stake was refunded.`);
          } catch {
            setMessage((previous) => `${previous} Refund failed — record the ${stake} moose buck stake manually.`);
          }
          return;
        }
        setView(body.view);
        setActiveStake(stake);
        setMessage("Gauntlet dealt — one shot, no cash-out.");
      } catch (error) {
        // Same refund rule for thrown failures (network, unreadable body, 500s).
        const reason = error instanceof Error ? error.message : "The gauntlet could not begin.";
        try {
          await bankingReturn(stake);
          await syncBankingBalance(setBalance);
          setMessage(`${reason} Your ${stake} moose buck stake was refunded.`);
        } catch {
          setMessage(`${reason} Refund failed — record the ${stake} moose buck stake manually.`);
        }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The gauntlet could not begin.");
    } finally {
      setBusy(false);
    }
  }

  async function move(move: Record<string, unknown>) {
    if (busy || !view || settled) return;
    const username = getStoredBankingCredentials()?.username ?? "";
    setBusy(true);
    try {
      const response = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "move", username, move }),
      });
      const body = await readJson<MoveBody>(response);
      if (!response.ok) { setMessage(`${body.error ?? "That move was refused."}${body.detail ? ` (${body.detail})` : ""}`); return; }
      setView(body.view);
      if (body.done) await settle(activeStake, body.win, body.payout);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That move was refused.");
    } finally {
      setBusy(false);
    }
  }

  const variant = status?.variant;
  const playing = view !== null && !settled && view.status === "playing";
  const over = view !== null && view.status !== "playing";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(217,70,239,0.2),transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(37,99,235,0.2),transparent_35%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-400 text-2xl text-[#071426]">🔥</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <AccountStatus />
      </nav>
      <section className="relative mx-auto max-w-5xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-fuchsia-300">One attempt · one day · UTC reset</p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">The Daily Gauntlet</h1>
          {variant && <p className="mt-3 text-sm text-sky-100/65">{variant.houseLine}</p>}
        </div>
        {loadError && <p className="mb-6 rounded-2xl border border-rose-300/40 bg-rose-400/10 px-5 py-4 text-sm text-rose-200">{loadError}</p>}
        {status && (
          <div className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
            <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
              <div>
                <p className="text-xs uppercase tracking-wider text-sky-100/65">Today&apos;s gauntlet</p>
                <p className="mt-1 font-serif text-3xl font-bold text-sky-200">{variant?.name} <span className="ml-2 rounded-full border border-fuchsia-300/40 bg-fuchsia-400/15 px-3 py-1 align-middle text-sm font-bold text-fuchsia-300">{variant?.payout}×</span></p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-sky-100/55">
                  {variant?.rules.map((rule) => <li key={rule}>{rule}</li>)}
                </ul>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p>
                <p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p>
              </div>
            </div>
            {settled ? (
              <p className={`rounded-2xl border px-5 py-8 text-center font-serif text-2xl font-bold ${won ? "border-emerald-300/40 bg-emerald-400/10 text-emerald-300" : "border-rose-300/40 bg-rose-400/10 text-rose-300"}`}>
                {won ? "Gauntlet cleared — take the credit and your bragging rights." : "The gauntlet holds. One shot a day — that was yours."}
              </p>
            ) : playing ? (
              <div className="flex flex-col items-center gap-5">
                {view?.kind === "minesweeper" && <MinesPanel view={view} disabled={busy} onReveal={(position) => void move({ kind: "reveal", position })} />}
                {view?.kind === "blackjack" && <BlackjackPanel view={view} />}
                {view?.kind === "roulette" && <RoulettePanel view={view} />}
                {view?.kind === "memory" && <MemoryPanel view={view} disabled={busy} onFlip={(position) => void move({ kind: "flip", position })} />}
                {view?.kind === "blackjack" && (
                  <button type="button" onClick={() => void move({ kind: "hit" })} disabled={busy} className="rounded-full bg-fuchsia-400 px-8 py-3 font-bold text-[#071426] transition hover:bg-fuchsia-300 disabled:opacity-50">Call for the third card</button>
                )}
                {view?.kind === "roulette" && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {(["red", "black", "odd", "even", "low", "high"] as const).map((bet) => (
                      <button key={bet} type="button" onClick={() => void move({ kind: "spin", bet })} disabled={busy} className="rounded-full border border-sky-300/30 bg-white/[0.06] px-5 py-2.5 text-sm font-bold capitalize text-white transition hover:border-sky-300/60 hover:bg-white/[0.12] disabled:opacity-50">{bet}</button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <label className="text-sm text-sky-100/70" htmlFor="daily-stake">Stake (1–50 moose bucks, paid up front, win or lose)</label>
                <input id="daily-stake" type="number" min={status.stakeMin} max={status.stakeMax} value={stake} onChange={(event) => setStake(Math.max(1, Math.min(status.stakeMax, Number(event.target.value) || 0)))} className="w-40 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-center text-lg font-bold text-white" />
                <button type="button" onClick={() => void begin()} disabled={busy} className="rounded-full bg-fuchsia-400 px-8 py-3 font-bold text-[#071426] transition hover:bg-fuchsia-300 disabled:opacity-50">Take the gauntlet</button>
                {over && <p className="text-sm text-sky-100/55">The board above is your finished attempt.</p>}
              </div>
            )}
            <p className="mt-6 border-t border-white/10 pt-4 text-center text-sm text-sky-100/55">{message}</p>
          </div>
        )}
        {status && status.history.length > 0 && (
          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-sky-300/70">Your last gauntlets</p>
            <ul className="divide-y divide-white/10">
              {status.history.map((entry) => (
                <li key={entry.day} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-sky-100/70">{entry.day} · {entry.variant} · {entry.stake.toFixed(2)} staked</span>
                  <span className="flex items-center gap-2"><StatusChip outcome={entry.outcome} /><span className="font-bold text-sky-200">{entry.payout > 0 ? `+${entry.payout.toFixed(2)}` : "—"}</span></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
