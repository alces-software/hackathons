"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import {
  SCAM_MAX_BET,
  SCAM_TEMPLATES,
  SCAM_WALK_FEE,
  browserRng,
  formatScamBody,
  planScamPitch,
  resolveScamPitch,
  scamHouseEdgePercent,
  scamTakeExpectedReturn,
  walkAwayReturns,
} from "../../lib/scam";
import type { ScamOutcome, ScamPitch } from "../../lib/scam";

type Phase = "idle" | "reading" | "waiting" | "resolved" | "walked" | "expired";
type HistoryRow = { id: number; sender: string; stake: number; outcome: string; delta: number };

const OUTCOME_STYLE: Record<Phase, { badge: string; dot: string; label: string }> = {
  idle: { badge: "border-white/15 bg-white/10 text-white", dot: "bg-white", label: "Inbox" },
  reading: { badge: "border-sky-200/40 bg-sky-400 text-[#071426]", dot: "bg-sky-300", label: "New pitch" },
  waiting: { badge: "border-amber-200/40 bg-amber-400 text-[#071426]", dot: "bg-amber-300", label: "Processing…" },
  resolved: { badge: "border-emerald-100/60 bg-emerald-400 text-[#071426]", dot: "bg-emerald-300", label: "Paid" },
  walked: { badge: "border-sky-200/40 bg-sky-500/80 text-white", dot: "bg-sky-300", label: "Walked away" },
  expired: { badge: "border-rose-200/60 bg-rose-500 text-white", dot: "bg-rose-300", label: "Scammed" },
};

const animationCss = `
@keyframes sc-slide { from { opacity: 0; transform: translateY(-16px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes sc-pop { 0% { opacity: 0; transform: scale(0.8); } 55% { opacity: 1; transform: scale(1.06); } 100% { transform: scale(1); } }
@keyframes sc-shake { 0%, 100% { transform: translateX(0); } 15% { transform: translateX(-8px); } 30% { transform: translateX(7px); } 45% { transform: translateX(-5px); } 60% { transform: translateX(4px); } 80% { transform: translateX(-2px); } }
@keyframes sc-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.55); } 70% { box-shadow: 0 0 0 14px rgba(251, 191, 36, 0); } }
@keyframes sc-spin { to { transform: rotate(360deg); } }
@keyframes sc-count { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes sc-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
.sc-card { animation: sc-slide 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.sc-badge { animation: sc-pop 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
.sc-shake { animation: sc-shake 0.5s ease-in-out; }
.sc-pulse { animation: sc-pulse 1.6s ease-out infinite; }
.sc-fade { animation: sc-fade 0.3s ease-out both; }
.sc-count { animation: sc-count 0.25s ease-out both; }
@media (prefers-reduced-motion: reduce) {
  .sc-card, .sc-badge, .sc-shake, .sc-fade, .sc-count { animation: none; }
  .sc-pulse { animation: none; }
}
`;

const tierStyle: Record<ScamPitch["template"]["tier"], { ring: string; chip: string; tag: string }> = {
  hot: { ring: "border-rose-300/40 bg-rose-500/10", chip: "bg-rose-500 text-white", tag: "Trending" },
  exclusive: { ring: "border-violet-300/40 bg-violet-500/10", chip: "bg-violet-500 text-white", tag: "By invitation" },
  wild: { ring: "border-amber-300/40 bg-amber-500/10", chip: "bg-amber-500 text-[#071426]", tag: "High risk" },
};

export default function ScamOrNot() {
  const [balance, setBalance] = useBankingBalance();
  const [bet, setBet] = useState(25);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pitch, setPitch] = useState<ScamPitch | null>(null);
  const [outcome, setOutcome] = useState<ScamOutcome | null>(null);
  const [message, setMessage] = useState("An email has landed. Take the deal — or don't. There's a fee either way.");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [waiting, setWaiting] = useState(false);
  const [shake, setShake] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const roundRef = useRef(0);

  const busy = waiting;
  const decided = phase === "resolved" || phase === "expired" || phase === "walked";

  // The pitch's deadline comes from the odds module; tick it down in real time
  // while a decision is pending, and freeze it once the round leaves "reading".
  useEffect(() => {
    if (phase !== "reading") return;
    const timer = window.setInterval(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  async function placeStake() {
    if (busy) return;
    if (bet < 1 || bet > SCAM_MAX_BET || bet > balance) {
      setMessage(`Choose a stake between 1 and ${SCAM_MAX_BET} moose bucks within your available balance.`);
      return;
    }
    setWaiting(true);
    try {
      await bankingStake(bet, "scam", maximumPayoutFor(bet));
      await syncBankingBalance(setBalance);
    } catch (error) {
      setWaiting(false);
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
      return;
    }
    setWaiting(false);
    const nextRoundId = roundRef.current + 1;
    roundRef.current = nextRoundId;
    const nextPitch = planScamPitch(nextRoundId, bet, browserRng);
    setPitch(nextPitch);
    setOutcome(null);
    setSecondsLeft(nextPitch.expiresInSeconds);
    setPhase("reading");
    setMessage("Read it carefully. Take the deal, or walk away — the fee applies either way.");
  }

  function maximumPayoutFor(stake: number) {
    // The largest promise among the templates sets the ceiling.
    const worst = Math.max(...SCAM_TEMPLATES.map((template) => template.promiseMultiple));
    return stake * worst;
  }

  async function takeDeal() {
    if (!pitch || busy || phase !== "reading") return;
    setWaiting(true);
    setPhase("waiting");
    setMessage("Transferring your moose bucks to the counterparty…");
    // Theatrical delay: settlement over the wire takes a moment.
    await new Promise((resolve) => setTimeout(resolve, 1600));
    const resolved = resolveScamPitch(pitch, browserRng);
    const stake = pitch.stake;
    let returned = 0;
    let historyNote = "";
    try {
      if (resolved.kind === "paid") {
        returned = resolved.paid;
        const profit = returned - stake;
        await bankingReturn(stake);
        if (profit > 0) await bankingPayout(profit);
        else if (profit < 0) await bankingLoss(stake - returned);
        historyNote = resolved.converted ? "Paid after conversion" : resolved.disputed ? "Paid after review" : "Paid in full";
        setMessage(resolved.disputed
          ? `Compliance cleared the transfer — ${returned.toFixed(2)} moose bucks landed. The pitch was real this time.`
          : `The counterparty paid up — ${returned.toFixed(2)} moose bucks credited. The pitch was real.`);
      } else if (resolved.kind === "ghosted") {
        returned = 0;
        await bankingLoss(stake);
        historyNote = "Ghosted";
        setMessage("The counterparty read your transfer and vanished. The pitch was real — the person wasn't. Stake lost.");
      } else if (resolved.kind === "frozen") {
        returned = 0;
        await bankingLoss(stake);
        historyNote = "Frozen";
        setMessage("A compliance review froze the funds indefinitely. The pitch was real; the payment is not coming. Stake lost.");
      } else {
        returned = 0;
        await bankingLoss(stake);
        historyNote = "Fake pitch";
        setMessage("The address never existed. The whole pitch was a performance — for you. Stake lost.");
      }
      await syncBankingBalance(setBalance);
    } catch (error) {
      setWaiting(false);
      setMessage(error instanceof Error ? error.message : "Settlement failed.");
      return;
    }
    setWaiting(false);
    setOutcome(resolved);
    setPhase(resolved.kind === "paid" ? "resolved" : "expired");
    if (resolved.kind !== "paid") setShake((current) => current + 1);
    setHistory((current) => [{ id: pitch.roundId, sender: pitch.template.sender, stake, outcome: historyNote, delta: returned - stake }, ...current].slice(0, 8));
  }

  async function walkAway() {
    if (!pitch || busy || phase !== "reading") return;
    setWaiting(true);
    setPhase("waiting");
    setMessage("Requesting your refund minus the anti-fraud protection fee…");
    // Theatrical delay: the "bank" takes its time protecting you.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const returns = walkAwayReturns(pitch.stake);
    const fee = pitch.stake - returns;
    try {
      await bankingReturn(returns);
      await bankingLoss(fee);
      await syncBankingBalance(setBalance);
    } catch (error) {
      setWaiting(false);
      setMessage(error instanceof Error ? error.message : "Refund failed.");
      return;
    }
    setWaiting(false);
    setOutcome(null);
    setPhase("walked");
    setMessage(`You walked away. ${(fee).toFixed(2)} moose bucks anti-fraud fee applied — ${(returns).toFixed(2)} returned.`);
    setHistory((current) => [{ id: pitch.roundId, sender: pitch.template.sender, stake: pitch.stake, outcome: "Anti-fraud fee", delta: -fee }, ...current].slice(0, 8));
  }

  function resetInbox() {
    setPitch(null);
    setOutcome(null);
    setPhase("idle");
    setMessage("An email has landed. Take the deal — or don't. There's a fee either way.");
  }

  const showPitch = pitch !== null && phase !== "idle";
  const tier = pitch ? tierStyle[pitch.template.tier] : tierStyle.hot;
  const resolvedBadge = phase === "resolved" ? OUTCOME_STYLE.resolved : phase === "expired" ? OUTCOME_STYLE.expired : phase === "walked" ? OUTCOME_STYLE.walked : phase === "waiting" ? OUTCOME_STYLE.waiting : OUTCOME_STYLE.reading;
  const bodyCopy = pitch ? formatScamBody(pitch.template, pitch.stake) : "";
  const potential = pitch ? pitch.promisedPayout : bet * 2;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <style>{animationCss}</style>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(251,191,36,0.28),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(56,189,248,0.18),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🫎</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Exit to lodge</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Casino game</p><h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Scam or Not</h1><p className="mt-2 text-sm text-sky-100/65">Buy a pitch from the inbox, then decide whether the too-good-to-be-true offer is genuine. It usually isn&apos;t.</p></div>
        <section className={`rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8 ${shake % 2 === 1 ? "sc-shake" : ""}`} key={shake}>

          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
            <div><p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p><p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p></div>
            <p className="max-w-sm text-sm text-sky-100/55">Buying a pitch stakes your bet. Taking the deal wires it to a stranger. Walking away still costs the {(SCAM_WALK_FEE * 100).toFixed(0)}% anti-fraud protection fee.</p>
          </div>

          {showPitch ? (
            <div key={pitch!.roundId} className="sc-card rounded-3xl border p-6 sm:p-8" style={{ borderColor: "rgba(255,255,255,0.14)" }} data-tier={pitch!.template.tier}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${tier.chip}`}>{tier.tag}</div>
                <div className={`rounded-full border px-3 py-1 text-xs font-bold ${resolvedBadge.badge}`}>{resolvedBadge.label}</div>
              </div>
              <p className="text-xs text-sky-100/50">From: <span className="text-sky-100/80">{pitch.template.sender} &lt;{pitch.template.from}&gt;</span></p>
              <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">{pitch.template.subject}</h2>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-sky-100/80">{bodyCopy}</p>
              {!decided && (
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={takeDeal}
                    disabled={busy || secondsLeft <= 0}
                    className={`flex-1 rounded-2xl px-6 py-4 text-base font-bold transition ${busy || secondsLeft <= 0 ? "cursor-not-allowed bg-white/10 text-white/40" : "sc-pulse bg-gradient-to-r from-amber-400 to-orange-500 text-[#071426] hover:brightness-110"}`}
                  >
                    {waiting ? "Processing…" : secondsLeft <= 0 ? "Offer expired" : `${pitch.template.cta} · stake ${pitch.stake.toFixed(2)}`}
                  </button>
                  <button
                    type="button"
                    onClick={walkAway}
                    disabled={busy}
                    className={`rounded-2xl border px-6 py-4 text-base font-bold transition ${busy ? "cursor-not-allowed border-white/10 text-white/40" : "border-white/25 bg-white/5 text-white hover:bg-white/10"}`}
                  >
                    Delete &amp; walk away · get back {walkAwayReturns(pitch.stake).toFixed(2)}
                  </button>
                </div>
              )}
              <p className={`mt-3 text-center text-xs tabular-nums sc-count ${!decided && secondsLeft <= 10 ? "text-rose-300" : "text-sky-100/45"}`}>{decided ? "The offer is closed." : secondsLeft > 0 ? `The offer expires in ${secondsLeft}s.` : "The offer has expired."}{" "}Promised return: {potential.toFixed(2)} moose bucks.</p>
            </div>
          ) : (
            <div className="sc-fade">
              <label htmlFor="scam-bet" className="text-sm font-semibold text-sky-100/65">Stake for the next pitch</label>
              <div className="mt-2 flex items-center gap-2">
                <input
                  id="scam-bet"
                  type="number"
                  min="1"
                  max={SCAM_MAX_BET}
                  value={bet || ""}
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => setBet(Number(event.target.value))}
                  className="w-32 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-lg font-bold text-white focus:border-sky-300 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={placeStake}
                  disabled={busy}
                  className={`rounded-xl px-6 py-3 text-sm font-bold transition ${busy ? "cursor-not-allowed bg-white/10 text-white/40" : "bg-sky-400 text-[#071426] hover:bg-sky-300"}`}
                >
                  Buy a pitch
                </button>
              </div>
              <p className="mt-3 text-sm text-sky-100/55">{message}</p>
            </div>
          )}

          {(outcome || phase === "walked") && (
            <div className="sc-fade mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-300">Outcome</p>
              <p className="mt-1 text-sm text-sky-100/80">{message}</p>
            </div>
          )}

          {(phase === "resolved" || phase === "expired" || phase === "walked") && (
            <div className="mt-4 flex justify-center">
              <button type="button" onClick={resetInbox} className="rounded-full bg-white/10 px-6 py-2 text-sm font-semibold hover:bg-white/20">Next pitch ({bet} to stake)</button>
            </div>
          )}
        </section>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="font-serif text-xl font-bold">Known pitches in rotation</h2>
          <p className="mt-1 text-xs text-sky-100/50">Every template is house-money — the paytable gives away how much on average.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SCAM_TEMPLATES.map((template) => (
              <div key={template.id} className="rounded-2xl border border-white/10 bg-[#0b2741]/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{template.sender}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tierStyle[template.tier].chip}`}>{template.promiseMultiple}×</span>
                </div>
                <p className="mt-1 text-xs text-sky-100/55">{template.subject}</p>
                <p className="mt-2 text-xs text-sky-100/45">House edge ≈ {scamHouseEdgePercent(template)}%. EV/stake {scamTakeExpectedReturn(template).toFixed(3)}.</p>
              </div>
            ))}
          </div>
        </section>

        {history.length > 0 && (
          <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="font-serif text-xl font-bold">Recent pitches</h2>
            <ul className="mt-3 space-y-2">
              {history.map((row) => (
                <li key={row.id} className="sc-fade flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0b2741]/70 px-4 py-2 text-sm">
                  <span className="font-semibold">{row.sender}</span>
                  <span className={`font-mono text-xs ${row.delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{row.delta >= 0 ? "+" : ""}{row.delta.toFixed(2)}</span>
                  <span className="text-xs text-sky-100/50">{row.outcome}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </main>
  );
}
