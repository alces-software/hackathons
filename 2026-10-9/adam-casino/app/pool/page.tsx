"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import {
  choosePoolAiShot,
  createPoolGame,
  maximumPoolPayout,
  shootPoolBall,
  type PoolFrame,
  type PoolGame,
  type PoolShot,
} from "../../lib/pool8";
import MultiplayerPool from "./MultiplayerPool";
import PoolTable from "./PoolTable";
import AccountStatus from "../components/AccountStatus";

type Mode = "ai" | "multiplayer";

export default function PoolPage() {
  const [mode, setMode] = useState<Mode>("ai");
  const [balance, setBalance] = useBankingBalance();
  const [stake, setStake] = useState(10);
  const [game, setGame] = useState<PoolGame | null>(null);
  const [frames, setFrames] = useState<PoolFrame[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Choose a stake and play 8-ball against the dealer.");
  const gameRef = useRef<PoolGame | null>(null);
  const stakeRef = useRef(0);
  const settledRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  async function startGame() {
    if (busy || (game && game.winner === null)) return;
    if (!Number.isFinite(stake) || stake < 1 || stake > 100 || stake > balance) {
      setMessage(`Choose a stake between 1 and 100 moose bucks within your balance.`);
      return;
    }
    setBusy(true);
    try {
      await bankingStake(stake, "pool8", maximumPoolPayout(stake));
      await syncBankingBalance(setBalance);
      const next = createPoolGame();
      next.turn = Math.random() < 0.5 ? 0 : 1;
      next.message = next.turn === 0 ? "You break. Aim, set your power, and shoot." : "The dealer breaks. Watch the rack.";
      gameRef.current = next;
      stakeRef.current = stake;
      settledRef.current = null;
      setFrames(null);
      setGame(next);
      setMessage(next.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start the pool game.");
    } finally {
      setBusy(false);
    }
  }

  const onAnimationComplete = useCallback(() => {
    setFrames(null);
    setBusy(false);
  }, []);

  const takeShot = useCallback((shooter: 0 | 1, shot: PoolShot) => {
    const current = gameRef.current;
    if (!current || current.winner !== null || busy) return;
    setBusy(true);
    try {
      const result = shootPoolBall(current, shooter, shot);
      gameRef.current = result.game;
      setGame(result.game);
      setFrames(result.frames);
      setMessage(result.game.message);
    } catch (error) {
      setBusy(false);
      setMessage(error instanceof Error ? error.message : "That shot could not be played.");
    }
  }, [busy]);

  const shootPlayer = useCallback((shot: PoolShot) => takeShot(0, shot), [takeShot]);

  useEffect(() => {
    if (mode !== "ai" || !game || game.turn !== 1 || game.winner !== null || busy || frames) return;
    const timer = window.setTimeout(() => {
      const current = gameRef.current;
      if (!current || current.turn !== 1 || current.winner !== null) return;
      try {
        takeShot(1, choosePoolAiShot(current, 1));
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "The dealer could not take a shot.");
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [mode, game, busy, frames, takeShot]);

  useEffect(() => {
    if (!game || game.winner === null || settledRef.current === game.winner) return;
    settledRef.current = game.winner;
    const roundStake = stakeRef.current;
    const won = game.winner === 0;
    void bankingReturn(roundStake)
      .then(() => won ? bankingPayout(roundStake) : bankingLoss(roundStake))
      .then(() => syncBankingBalance(setBalance))
      .then(() => setMessage(won
        ? `You legally cleared the table — ${roundStake.toFixed(2)} profit plus your stake returned.`
        : `The dealer cleared the table first. Your ${roundStake.toFixed(2)} moose buck stake is gone.`))
      .catch((error: unknown) => {
        if (mountedRef.current) setMessage(error instanceof Error ? error.message : "Pool settlement failed.");
      });
  }, [game, setBalance]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.2),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(37,99,235,0.16),_transparent_35%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-300 text-2xl text-[#071426]">🎱</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <AccountStatus />
      </nav>
      <section className="relative mx-auto max-w-7xl px-6 pb-16 pt-8 lg:px-10">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">The billiards room</p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">8-Ball Pool</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-sky-100/65">Pick solids or stripes, clear your group, then sink the 8 ball. Aim, pull the cue back for power, and release to shoot. Fouls give your opponent ball in hand.</p>
        </div>
        <div className="mb-6 flex flex-wrap gap-2">
          {(["ai", "multiplayer"] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => setMode(tab)} className={`rounded-full border px-5 py-2.5 text-sm font-bold transition ${mode === tab ? "border-emerald-300 bg-emerald-300/15 text-emerald-100" : "border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/[0.08]"}`}>
              {tab === "ai" ? "Against the dealer" : "Multiplayer"}
            </button>
          ))}
        </div>

        {mode === "ai" ? (
          <div className="space-y-5">
            {!game || game.winner !== null ? (
              <section className="flex flex-wrap items-end gap-4 rounded-2xl border border-emerald-300/20 bg-[#0b2741]/90 p-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">Banking balance</p>
                  <p className="mt-1 text-xl font-bold text-emerald-200">{balance.toFixed(2)} <span className="text-xs font-normal text-emerald-100/55">moose bucks</span></p>
                </div>
                <label htmlFor="pool-stake" className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">Stake
                  <input id="pool-stake" type="number" min={1} max={100} value={stake} onChange={(event) => setStake(Number(event.target.value) || 0)} disabled={busy} className="mt-2 block w-36 rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-base text-white" />
                </label>
                <button type="button" onClick={startGame} disabled={busy || stake < 1 || stake > 100 || stake > Math.floor(balance)} className="rounded-xl bg-emerald-300 px-5 py-3 text-sm font-black text-[#071426] hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Starting…" : game ? "Play again" : "Rack 'em up"}</button>
                <p className="w-full text-xs text-emerald-50/50">Winner receives their stake back plus an equal profit. The dealer may break first. Connect a banking account to bet — <Link href="/login?return=%2Fpool" className="font-bold underline transition hover:text-emerald-200">sign in</Link>.</p>
              </section>
            ) : null}
            {game && (
              <PoolTable
                game={game}
                playerSeat={0}
                playerName="You"
                opponentName="Dealer"
                canShoot={game.turn === 0 && game.winner === null}
                busy={busy || frames !== null}
                frames={frames}
                onShoot={shootPlayer}
                onAnimationComplete={onAnimationComplete}
              />
            )}
            {message && <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-sky-100/75" aria-live="polite">{message}</p>}
          </div>
        ) : <MultiplayerPool />}
      </section>
      <footer className="relative mx-auto max-w-7xl border-t border-white/10 px-6 py-7 text-xs text-sky-100/45 lg:px-10">8-ball rules · Turn-based online play · 18+</footer>
    </main>
  );
}
