"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  bankingLoss,
  bankingPayout,
  bankingReturn,
  bankingStake,
  syncBankingBalance,
  useBankingBalance,
} from "../../lib/banking";
import {
  CODEBREAKER_MAX_BET,
  CODE_LENGTH,
  MAX_ATTEMPTS,
  MIN_GUARANTEED_ATTEMPTS,
  PAYOUT_ODDS,
  SYMBOL_COUNT,
  SYMBOLS,
  TOTAL_CODES,
  formatCode,
  generateCodeDigits,
  maximumCodebreakerReturn,
  payoutOddsForAttempt,
  payoutProfit,
  payoutTotal,
  scoreGuess,
} from "../../lib/codebreaker";

type Phase = "idle" | "playing" | "won" | "locked";
type Attempt = { guess: number[]; hits: number; blows: number };
type Round = { id: number; phase: Phase; code: number[]; attempts: Attempt[]; stake: number };

const emptyRound: Round = { id: 0, phase: "idle", code: [], attempts: [], stake: 0 };

const animationCss = `
@keyframes cb-fade { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
@keyframes cb-pop { 0% { opacity: 0; transform: scale(0.6); } 60% { opacity: 1; transform: scale(1.12); } 100% { opacity: 1; transform: scale(1); } }
@keyframes cb-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(125, 211, 252, 0.35); } 50% { box-shadow: 0 0 0 6px rgba(125, 211, 252, 0.12); } }
@keyframes cb-crack { 0% { transform: rotate(0deg) scale(1); } 30% { transform: rotate(-3deg) scale(1.04); } 60% { transform: rotate(2deg) scale(0.98); } 100% { transform: rotate(0deg) scale(1); } }
@keyframes cb-lock { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); } 60% { transform: translateX(-3px); } 80% { transform: translateX(2px); } }
@keyframes cb-glow { 0%, 100% { box-shadow: 0 0 8px rgba(74, 222, 128, 0.25); } 50% { box-shadow: 0 0 22px rgba(74, 222, 128, 0.65); } }
.cb-fade { animation: cb-fade 0.3s ease-out both; }
.cb-pop { animation: cb-pop 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.cb-pulse { animation: cb-pulse 1.6s ease-in-out infinite; }
.cb-crack { animation: cb-crack 0.5s ease-in-out both; }
.cb-lock { animation: cb-lock 0.5s ease-in-out both; }
.cb-win { animation: cb-glow 1.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .cb-fade, .cb-pop, .cb-pulse, .cb-crack, .cb-lock, .cb-win { animation: none; }
}
`;

function randomIntBelow(maxExclusive: number) {
  const range = 2 ** 32;
  const limit = range - (range % maxExclusive);
  const values = new Uint32Array(1);
  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);
  return values[0] % maxExclusive;
}

export default function Codebreaker() {
  const [balance, setBalance] = useBankingBalance();
  const [bet, setBet] = useState(25);
  const [round, setRound] = useState<Round>(emptyRound);
  const [draft, setDraft] = useState<number[]>([]);
  const [message, setMessage] = useState("Pick your stake and try to crack the vault in five.");
  const [settling, setSettling] = useState(false);
  const busyRef = useRef(false);

  const playing = round.phase === "playing";
  const over = round.phase === "won" || round.phase === "locked";
  const attempts = round.attempts.length;
  const nextAttempt = attempts + 1;
  const nextOdds = payoutOddsForAttempt(Math.min(nextAttempt, MAX_ATTEMPTS));
  const previewStake = playing ? round.stake : bet;

  function changeBetTo(amount: number) {
    if (playing) return;
    setBet(amount);
  }

  async function startRound() {
    if (playing || busyRef.current) return;
    if (bet < 1 || bet > CODEBREAKER_MAX_BET || bet > balance) {
      setMessage(`Choose a bet between 1 and ${CODEBREAKER_MAX_BET} moose bucks within your available balance.`);
      return;
    }
    busyRef.current = true;
    try {
      await bankingStake(bet, "codebreaker", maximumCodebreakerReturn(bet));
      await syncBankingBalance(setBalance);
    } catch (error) {
      busyRef.current = false;
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
      return;
    }
    busyRef.current = false;
    setRound((current) => ({ id: current.id + 1, phase: "playing", code: generateCodeDigits(randomIntBelow), attempts: [], stake: bet }));
    setDraft([]);
    setMessage("Vault sealed — five attempts before lockout.");
  }

  function reset() {
    if (playing || settling) return;
    setRound((current) => ({ ...emptyRound, id: current.id }));
    setDraft([]);
    setMessage("Pick your stake and try to crack the vault in five.");
  }

  async function settleWin(finished: Round, attemptIndex: number) {
    setSettling(true);
    busyRef.current = true;
    const profit = payoutProfit(finished.stake, attemptIndex);
    const returned = payoutTotal(finished.stake, attemptIndex);
    try {
      await bankingReturn(finished.stake);
      if (profit > 0) await bankingPayout(profit);
      await syncBankingBalance(setBalance);
    } catch (error) {
      setSettling(false);
      busyRef.current = false;
      setMessage(error instanceof Error ? error.message : "Payout failed.");
      return;
    }
    busyRef.current = false;
    setRound({ ...finished, phase: "won" });
    setSettling(false);
    setMessage(`Cracked on attempt ${attemptIndex} at ${payoutOddsForAttempt(attemptIndex).label} — ${profit.toFixed(2)} profit + ${finished.stake.toFixed(2)} stake returned = ${returned.toFixed(2)} moose bucks credited.`);
  }

  async function settleLockout(finished: Round) {
    setSettling(true);
    busyRef.current = true;
    try {
      await bankingReturn(finished.stake);
      await bankingLoss(finished.stake);
      await syncBankingBalance(setBalance);
    } catch (error) {
      setSettling(false);
      busyRef.current = false;
      setMessage(error instanceof Error ? error.message : "Loss could not be recorded.");
      return;
    }
    busyRef.current = false;
    setRound({ ...finished, phase: "locked" });
    setSettling(false);
    setMessage(`Lockout — the vault code was ${formatCode(finished.code)}. ${finished.stake.toFixed(2)} moose bucks lost.`);
  }

  async function submitGuess() {
    if (!playing || settling || busyRef.current || draft.length !== CODE_LENGTH) return;
    busyRef.current = true;
    const feedback = scoreGuess(round.code, draft);
    const attempt: Attempt = { guess: draft, hits: feedback.hits, blows: feedback.blows };
    const attemptsSoFar = [...round.attempts, attempt];
    const attemptIndex = attemptsSoFar.length;
    const finished: Round = { ...round, attempts: attemptsSoFar };
    setRound(finished);
    setDraft([]);
    busyRef.current = false;
    if (feedback.hits === CODE_LENGTH) {
      await settleWin(finished, attemptIndex);
      return;
    }
    if (attemptIndex >= MAX_ATTEMPTS) {
      await settleLockout(finished);
      return;
    }
    const remaining = MAX_ATTEMPTS - attemptIndex;
    setMessage(`${feedback.hits} hit${feedback.hits === 1 ? "" : "s"} · ${feedback.blows} blow${feedback.blows === 1 ? "" : "s"} — ${remaining === 1 ? "last attempt, the 4:5 tier is live" : `${remaining} attempts remain, next tier pays ${nextOdds.label}`}.`);
  }

  // Hex keypad: 0-9 and A-F type a digit, Backspace erases, Enter locks in.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (!playing || settling) return;
      if (event.key.length === 1 && /^[0-9a-f]$/i.test(event.key)) {
        setDraft((current) => (current.length < CODE_LENGTH ? [...current, SYMBOLS.indexOf(event.key.toUpperCase())] : current));
        return;
      }
      if (event.key === "Backspace") {
        event.preventDefault();
        setDraft((current) => current.slice(0, -1));
        return;
      }
      if (event.key === "Enter" && draft.length === CODE_LENGTH) {
        event.preventDefault();
        void submitGuess();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, settling, draft, round]);

  const stakeControls: [string, () => number][] = [
    ["½", () => Math.max(1, Math.floor(bet / 2))],
    ["2×", () => Math.min(CODEBREAKER_MAX_BET, Math.max(1, bet * 2))],
    ["Max", () => Math.min(CODEBREAKER_MAX_BET, Math.max(1, Math.floor(balance)))],
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <style>{animationCss}</style>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(139,92,246,0.28),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(2,132,199,0.2),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🫎</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Exit to lodge</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Casino game · hit &amp; blow</p><h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Code Breaker</h1><p className="mt-2 text-sm text-sky-100/65">A sealed 4-digit hex vault code from 0000 to FFFF. Crack it before the fifth miss locks you out — the later you crack it, the shorter the odds.</p></div>
        <section className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start"><div><p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p><p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p></div><p className="max-w-sm text-sm text-sky-100/55">Settlements are processed through your connected banking account.</p></div>
          <div className="grid gap-8 py-2 lg:grid-cols-[1fr_300px]">
            <div>
              <div className="mx-auto max-w-[560px]">
                <div className={`rounded-2xl border ${round.phase === "won" ? "border-emerald-300/30 bg-[#072b22]" : round.phase === "locked" ? "border-rose-300/25 bg-[#2b0f19]" : "border-sky-300/15 bg-[#061c33]"} p-4 shadow-[inset_0_0_40px_rgba(0,0,0,0.35)] sm:p-6 ${round.phase === "locked" ? "cb-lock" : round.phase === "won" ? "cb-crack" : ""}`}>
                  <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-sky-100/50">{round.phase === "won" ? `Vault cracked on attempt ${attempts}` : round.phase === "locked" ? "Lockout — vault code" : "Vault code · 0000 to FFFF"}</p>
                  <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
                    {(over ? round.code : new Array(CODE_LENGTH).fill(null)).map((digit, index) => (
                      <div
                        key={index}
                        className={`cb-pop flex h-16 items-center justify-center rounded-xl border font-mono text-3xl font-bold sm:h-20 sm:text-4xl ${over ? (round.phase === "won" ? "cb-win border-emerald-300/40 bg-emerald-400/10 text-emerald-200" : "border-rose-300/40 bg-rose-400/10 text-rose-200") : "border-white/10 bg-slate-950/50 text-sky-100/25"}`}
                        style={{ animationDelay: over ? `${index * 90}ms` : "0ms" } as CSSProperties}
                      >
                        {digit === null ? "•" : SYMBOLS[digit]}
                      </div>
                    ))}
                  </div>
                </div>
                {playing && (
                  <div className="mt-5">
                    <div className="grid grid-cols-4 gap-2 sm:gap-3">
                      {Array.from({ length: CODE_LENGTH }, (_, index) => (
                        <div key={index} className={`flex h-14 items-center justify-center rounded-xl border font-mono text-2xl font-bold ${draft[index] === undefined ? (draft.length === index && !settling ? "border-sky-300/40 bg-slate-950/60 text-sky-100/30 cb-pulse" : "border-white/10 bg-slate-950/40 text-sky-100/20") : "border-sky-300/30 bg-sky-400/10 text-sky-100"}`}>
                          {draft[index] === undefined ? "·" : SYMBOLS[draft[index]]}
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {SYMBOLS.split("").map((symbol) => (
                        <button key={symbol} onClick={() => setDraft((current) => (current.length < CODE_LENGTH ? [...current, SYMBOLS.indexOf(symbol)] : current))} disabled={settling} aria-label={`Type digit ${symbol}`} className="rounded-xl border border-white/15 bg-white/[0.06] py-2.5 font-mono text-lg font-bold text-sky-100 transition active:scale-95 hover:border-sky-300/50 hover:bg-sky-300/10 disabled:opacity-40">{symbol}</button>
                      ))}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button onClick={() => setDraft((current) => current.slice(0, -1))} disabled={draft.length === 0 || settling} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-sky-100/80 transition hover:bg-white/10 active:scale-95 disabled:opacity-40">⌫ Erase</button>
                      <button onClick={() => setDraft(Array.from({ length: CODE_LENGTH }, () => randomIntBelow(16)))} disabled={settling} className="rounded-xl border border-sky-300/40 px-4 py-2.5 text-sm font-semibold text-sky-100/80 transition hover:bg-sky-300/10 active:scale-95 disabled:opacity-40">🎲 Random guess</button>
                    </div>
                  </div>
                )}
                <button
                  onClick={playing ? () => void submitGuess() : over ? reset : startRound}
                  disabled={playing && (draft.length !== CODE_LENGTH || settling)}
                  className={`mt-4 w-full rounded-xl px-4 py-3.5 text-sm font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${playing && draft.length === CODE_LENGTH ? "bg-sky-400 text-[#071426] hover:bg-sky-300" : playing ? "bg-sky-400/40 text-[#071426]" : "bg-sky-400 text-[#071426] hover:bg-sky-300"}`}
                >
                  {playing ? `Lock in attempt ${nextAttempt} of ${MAX_ATTEMPTS} · pays ${nextOdds.label}` : over ? `Play again — the vault re-seals` : `Start round · stake ${bet.toFixed(2)} moose bucks`}
                </button>
                {attempts > 0 && (
                  <ul role="list" aria-label="Attempt history" className="mt-5 space-y-2">
                    {round.attempts.map((attempt, index) => {
                      const pipColor = (pip: number) => (pip < attempt.hits ? "bg-emerald-400" : pip < attempt.hits + attempt.blows ? "bg-amber-300" : "bg-slate-600");
                      return (
                        <li key={index} className="cb-fade flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/40 px-4 py-2.5">
                          <span className="w-12 text-xs font-bold uppercase tracking-wider text-sky-100/45">#{index + 1}</span>
                          <span className="font-mono text-lg font-bold tracking-widest text-sky-100">{attempt.guess.map((digit) => SYMBOLS[digit]).join("")}</span>
                          <span className="flex gap-1.5" aria-hidden="true">
                            {Array.from({ length: CODE_LENGTH }, (_, pip) => <span key={pip} className={`h-3 w-3 rounded-full ${pipColor(pip)}`} />)}
                          </span>
                          <span className="ml-auto text-xs font-semibold text-sky-100/55" aria-label={`${attempt.hits} hits and ${attempt.blows} blows`}>{attempt.hits === 4 ? "cracked!" : `${attempt.hits} hit${attempt.hits === 1 ? "" : "s"} · ${attempt.blows} blow${attempt.blows === 1 ? "" : "s"}`}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p key={message} className="cb-fade mt-6 min-h-6 text-center text-sm font-semibold text-sky-100" aria-live="polite">{message}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="codebreaker-bet" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Bet amount</label>
                <div className="mt-2 flex items-center gap-2">
                  <input id="codebreaker-bet" type="number" min="1" max={CODEBREAKER_MAX_BET} value={bet || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setBet(Number(event.target.value) || 0)} disabled={playing} className="w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none focus:border-sky-400" />
                  <span className="text-sm text-sky-100/65">moose bucks</span>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">Table limit: {CODEBREAKER_MAX_BET} moose bucks</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {stakeControls.map(([label, compute]) => <button key={label} onClick={() => changeBetTo(compute())} disabled={playing} className="rounded-lg border border-white/15 py-1.5 text-xs font-semibold text-sky-100/80 hover:bg-white/10 disabled:opacity-40">{label}</button>)}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Payout ladder</p>
                <div className="mt-2 overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Payout odds by attempt</caption>
                  <thead>
                    <tr className="text-xs text-sky-100/45"><th scope="col" className="py-1 text-left font-semibold">Crack on</th><th scope="col" className="text-right font-semibold">Odds</th><th scope="col" className="text-right font-semibold">Profit</th></tr>
                  </thead>
                  <tbody>
                    {PAYOUT_ODDS.map((odds, index) => {
                      const attempt = index + 1;
                      const isNext = playing && nextAttempt === attempt;
                      const isWin = over && round.phase === "won" && attempts === attempt;
                      return (
                        <tr key={attempt} className={`border-t border-white/5 ${isWin ? "font-bold text-emerald-300" : isNext ? "font-bold text-sky-200" : "text-sky-100/70"}`}>
                          <td className="py-1.5 text-left">Attempt {attempt}{isNext ? " · live" : ""}</td>
                          <td className="text-right">{odds.label}</td>
                          <td className="text-right">{payoutProfit(previewStake, attempt).toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">A win also returns the stake; a lockout pays nothing. A first-attempt crack returns {maximumCodebreakerReturn(previewStake).toFixed(2)} in total.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">How it works</p>
                <p className="mt-2 text-sm leading-6 text-sky-100/65">{TOTAL_CODES.toLocaleString("en-GB")} possible codes, repeats allowed. Each guess answers with hits (right digit, right place) and blows (right digit, wrong place). Spend five misses and the vault locks — the whole stake is gone. And there is no safe route: with {SYMBOL_COUNT} symbols and {CODE_LENGTH} digit slots, even a perfect solver cannot guarantee a crack inside five attempts (the provable floor is {MIN_GUARANTEED_ATTEMPTS}), so every round is a real gamble.</p>
              </div>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
