"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import {
  CHERRY_INDEX,
  PANELS,
  QUEEN_INDEX,
  SYMBOLS,
  drawCard,
  maximumScratchPayout,
  pairPayout,
  scratchMatchLabel,
  triplePayout,
  scratchRTP,
} from "../../lib/scratchcards";

const CARD_MAX_STAKE = 25;
const CARD_MIN_STAKE = 0.1;
const SCARE_DELAY_MS = 666;

const returnToPlayerShare = scratchRTP();

type Panel = { id: number; cursed: boolean; panels: number[]; win: number; stake: number };
type Hit = { id: number; multiplier: number; cursed: boolean };

function cryptoRng(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] / 2 ** 32;
}

/** Multiplier label with float dust rounded to the cent. */
const fmtX = (multiplier: number) => `×${Math.round(multiplier * 100) / 100}`;

const PANEL_W = 112;
const PANEL_H = 92;
const CANVAS_SCALE = 2;
const BRUSH_RADIUS = 15;
const REVEAL_FRACTION = 0.55;

// A foil panel: canvas overlay that erases under the pointer until enough of
// it is cleared, then calls onReveal. The symbol underneath is just markup.
function ScratchPanel({ revealed, onReveal, children, index }: { revealed: boolean; onReveal: (index: number) => void; children: ReactNode; index: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const w = PANEL_W * CANVAS_SCALE;
    const h = PANEL_H * CANVAS_SCALE;
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#c79a3a");
    gradient.addColorStop(0.45, "#e9c877");
    gradient.addColorStop(0.72, "#f6e2a0");
    gradient.addColorStop(1, "#b78d30");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    for (let i = 0; i < 26; i += 1) ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 30 + 6, 1.5);
    ctx.fillStyle = "rgba(122, 74, 18, 0.6)";
    ctx.font = `800 ${11 * CANVAS_SCALE}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("ALCES LOTTO", w / 2, h / 2 + 12);
  }, []);

  function clearedFraction(canvas: HTMLCanvasElement): number {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return 0;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let total = 0;
    for (let y = 6; y < canvas.height; y += 10) {
      for (let x = 6; x < canvas.width; x += 10) {
        total += 1;
        if (data[(y * canvas.width + x) * 4 + 3] < 40) cleared += 1;
      }
    }
    return cleared / Math.max(1, total);
  }

  function erase(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * CANVAS_SCALE;
    const y = (event.clientY - rect.top) * CANVAS_SCALE;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, BRUSH_RADIUS * CANVAS_SCALE, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    pointsRef.current += 1;
    if (pointsRef.current % 6 === 0 && clearedFraction(canvas) >= REVEAL_FRACTION) onReveal(index);
  }

  function finish(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    if (clearedFraction(canvas) >= REVEAL_FRACTION) onReveal(index);
    else if (event.type === "pointerup") canvas.releasePointerCapture(event.pointerId);
  }

  return (
    <div className="relative h-[92px] w-[112px] overflow-hidden rounded-xl border-2 border-amber-900/30 bg-white shadow-inner">
      <div className={`absolute inset-0 flex flex-col items-center justify-center gap-1 transition-opacity duration-300 ${revealed ? "opacity-100" : "opacity-0"}`}>
        {children}
      </div>
      <canvas
        ref={canvasRef}
        width={PANEL_W * CANVAS_SCALE}
        height={PANEL_H * CANVAS_SCALE}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${revealed ? "pointer-events-none opacity-0" : "cursor-crosshair"}`}
        style={{ touchAction: "none" }}
        onPointerDown={(event) => { void event.currentTarget.setPointerCapture(event.pointerId); erase(event); }}
        onPointerMove={(event) => { if (event.buttons > 0) erase(event); }}
        onPointerUp={finish}
        onPointerCancel={finish}
        aria-label={`Panel ${index + 1}, ${revealed ? "revealed" : "covered"}`}
      />
    </div>
  );
}

export default function LodgeLottery() {
  const [balance, setBalance] = useBankingBalance();
  const [live, setLive] = useState(false);
  const [stakeText, setStakeText] = useState("1");
  const [message, setMessage] = useState("Pick your stake and buy a Lodge Lottery ticket.");
  const [card, setCard] = useState<Panel | null>(null);
  const [revealed, setRevealed] = useState<boolean[]>(new Array(PANELS).fill(false));
  const [net, setNet] = useState(0);
  const [history, setHistory] = useState<Hit[]>([]);
  const [scare, setScare] = useState(false);
  const [scareDismissed, setScareDismissed] = useState(false);

  const cardRef = useRef<Panel | null>(null);
  const revealedRef = useRef<boolean[]>(new Array(PANELS).fill(false));
  const settledRef = useRef(true);
  const scareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const netRef = useRef(0);
  const nextIdRef = useRef(0);
  const busyRef = useRef(false);

  useEffect(() => {
    // The ticket's outcome is decided when it is printed; if the player leaves
    // before finishing it, the predetermined result settles instead of
    // stranding the banking hold.
    return () => {
      if (scareTimerRef.current) clearTimeout(scareTimerRef.current);
      const pending = cardRef.current;
      if (pending && !settledRef.current) {
        settledRef.current = true;
        const profit = Number((pending.win - pending.stake).toFixed(2));
        bankingReturn(pending.stake).then(() => {
          if (profit > 0) return bankingPayout(profit);
          if (profit < 0) return bankingLoss(Number((-profit).toFixed(2)));
          return undefined;
        }).catch(() => undefined);
      }
    };
  }, []);

  async function settle(pending: Panel) {
    if (settledRef.current) return;
    settledRef.current = true;
    const profit = Number((pending.win - pending.stake).toFixed(2));
    try {
      await bankingReturn(pending.stake);
      if (profit > 0) await bankingPayout(profit);
      else if (profit < 0) await bankingLoss(Number((-profit).toFixed(2)));
      await syncBankingBalance(setBalance);
    } catch (error) {
      setLive(false);
      setMessage(error instanceof Error ? error.message : "Settlement failed.");
      return;
    }
    netRef.current = Number((netRef.current + pending.win - pending.stake).toFixed(2));
    setNet(netRef.current);
    setHistory((current) => [{ id: pending.id, multiplier: Number((pending.win / pending.stake).toFixed(2)), cursed: pending.cursed }, ...current].slice(0, 12));
    setLive(false);
    const multiplier = Number((pending.win / pending.stake).toFixed(2));
    if (pending.cursed) setMessage("cherry… cherry… 🤖 the machine keeps the ticket.");
    else if (multiplier > 0) setMessage(`Ticket #${pending.id} — ${scratchMatchLabel(pending.panels)} pays ${multiplier.toFixed(2)}× stake: ${pending.win.toFixed(2)} moose bucks credited (${profit >= 0 ? profit.toFixed(2) + " profit" : (pending.stake - pending.win).toFixed(2) + " kept by the lottery"}${profit > 0 ? " + stake returned" : ""}).`);
    else setMessage(`Ticket #${pending.id} — no match; the lottery keeps ${pending.stake.toFixed(2)}.`);
  }

  function revealPanel(index: number) {
    const pending = cardRef.current;
    if (!pending || settledRef.current || revealedRef.current[index]) return;
    revealedRef.current[index] = true;
    setRevealed([...revealedRef.current]);
    if (pending.cursed && index === PANELS - 1) {
      scareTimerRef.current = setTimeout(() => setScare(true), SCARE_DELAY_MS);
    }
    if (revealedRef.current.every(Boolean)) void settle(pending);
  }

  async function buyTicket() {
    if (live || busyRef.current) return;
    const stake = Number(stakeText.replace(",", ".")) || 0;
    if (stake < CARD_MIN_STAKE || stake > CARD_MAX_STAKE || Math.abs(stake * 100 - Math.round(stake * 100)) > 1e-9) {
      setMessage(`Tickets cost whole cents between ${CARD_MIN_STAKE.toFixed(2)} and ${CARD_MAX_STAKE.toFixed(2)} moose bucks.`);
      return;
    }
    if (stake > balance) {
      setMessage(`A ticket costs ${stake.toFixed(2)} moose bucks — more than your available balance.`);
      return;
    }
    busyRef.current = true;
    try {
      await bankingStake(stake, "scratchcards", maximumScratchPayout(stake));
      await syncBankingBalance(setBalance);
    } catch (error) {
      busyRef.current = false;
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
      return;
    }
    busyRef.current = false;
    nextIdRef.current += 1;
    // Test hook: /scratchcards?rig=robot forces every new ticket on that page
    // to the cursed robot card so the jumpscare can be checked on demand.
    // It can never pay anything, so there is nothing to exploit.
    const rigged = new URLSearchParams(window.location.search).get("rig") === "robot";
    const draw = rigged
      ? { cursed: true, panels: [CHERRY_INDEX, CHERRY_INDEX, QUEEN_INDEX], win: 0 }
      : drawCard(cryptoRng);
    const ticket: Panel = { id: nextIdRef.current, cursed: draw.cursed, panels: draw.panels, win: draw.win, stake };
    cardRef.current = ticket;
    settledRef.current = false;
    revealedRef.current = new Array(PANELS).fill(false);
    setRevealed([...revealedRef.current]);
    setCard(ticket);
    setScareDismissed(false);
    setLive(true);
    setMessage(rigged ? `TEST RIG: ticket #${ticket.id} is the robot card — scratch all three panels.` : `Ticket #${ticket.id} printed — scratch all three panels.`);
  }

  const stake = Number(stakeText.replace(",", ".")) || 0;
  const revealedCount = revealed.filter(Boolean).length;
  const finished = card !== null && revealedCount === PANELS;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(244,63,94,0.22),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(2,132,199,0.2),_transparent_32%)]" />
      {scare && (
        <div role="button" aria-label="Dismiss the scare" onClick={() => { setScare(false); setScareDismissed(true); setMessage("🤖🤖🤖 the robot kept your stake."); }} className="fixed inset-0 z-50 cursor-pointer overflow-hidden bg-[#0b0b0b]">
          <img src="/jumpscare-queen.png" alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
          <span className="sc-hint absolute bottom-4 right-5 rounded-full bg-black/50 px-3 py-1 text-xs font-bold text-white">click to clear</span>
        </div>
      )}
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🫎</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Exit to lodge</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Casino game · the lottery</p><h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Lodge Lottery</h1><p className="mt-2 text-sm text-sky-100/65">Fruit-machine scratch cards — your prize is the total of your three panels, from nibbles to the diamond triple. One ticket in a thousand doesn&apos;t finish quietly.</p></div>
        <section className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start"><div><p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p><p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p></div><p className="max-w-sm text-sm text-sky-100/55">Each ticket is staked when printed and settles once its panels are scratched.</p></div>
          <div className="grid gap-8 py-2 lg:grid-cols-[1fr_280px]">
            <div>
              <div className="mx-auto w-full max-w-[420px] rounded-2xl border-2 border-dashed border-amber-200/30 bg-[#120c08] p-3">
                <div className="rounded-2xl bg-gradient-to-br from-[#fdf6e3] via-[#f6e7c2] to-[#ecd9a8] p-4 text-[#5b3a12] shadow-inner">
                  <div className="flex items-center justify-between border-b border-amber-800/15 pb-2">
                    <p className="font-serif text-sm font-black tracking-wide">ALCES LODGE LOTTERY</p>
                    <p className="rounded-full bg-amber-900/10 px-2 py-0.5 text-[10px] font-bold">{card ? `TICKET #${String(card.id).padStart(4, "0")}` : "TICKET #----"}</p>
                  </div>
                  {card ? (
                    <div className="mt-3">
                      <div className="flex justify-center gap-3">
                        {card.panels.map((panelIndex, index) => {
                          const queenOut = card.cursed && scareDismissed;
                          const shownIndex = queenOut ? QUEEN_INDEX : panelIndex;
                          const symbol = SYMBOLS[shownIndex];
                          return (
                            <ScratchPanel key={`${card.id}-${index}`} index={index} revealed={revealed[index]} onReveal={revealPanel}>
                              {symbol.id === "queen" ? (
                                <img src="/jumpscare-queen.png" alt="" draggable={false} className="h-14 w-14 rounded-sm border border-amber-900/40 object-cover" />
                              ) : (
                                <>
                                  <span className="text-4xl leading-none" aria-hidden="true">{symbol.emoji}</span>
                                  <span className="text-xs font-black">{symbol.wild ? "WILD" : symbol.value > 0 ? fmtX(symbol.value) : "×0"}</span>
                                </>
                              )}
                            </ScratchPanel>
                          );
                        })}
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] font-bold">
                        <span>Stake {card.stake.toFixed(2)}</span>
                        <span>{revealedCount === PANELS ? `Ticket worth ×${(card.win / card.stake).toFixed(2)}` : `${revealedCount}/${PANELS} scratched`}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-[92px] items-center justify-center text-sm font-bold opacity-60">your ticket prints here</div>
                  )}
                </div>
              </div>
              {card && !finished && (
                <div className="mx-auto mt-3 flex max-w-[420px] justify-center">
                  <button onClick={() => { for (let index = 0; index < PANELS; index += 1) revealPanel(index); }} className="rounded-xl border border-sky-300/40 px-4 py-2 text-xs font-semibold text-sky-100/80 transition hover:bg-sky-300/10 active:scale-95">Scratch it all</button>
                </div>
              )}
              {history.length > 0 && (
                <div className="mx-auto mt-4 flex max-w-[420px] flex-wrap justify-center gap-1.5" aria-label="Recent tickets">
                  {history.map((entry) => <span key={entry.id} className={`rounded-md px-2 py-1 text-xs font-black ${entry.cursed ? "bg-rose-800 text-rose-100" : entry.multiplier >= 1 ? "bg-emerald-500 text-slate-950" : entry.multiplier > 0 ? "bg-amber-600 text-amber-50" : "bg-slate-700 text-sky-100/80"}`}>{entry.cursed ? "🤖" : fmtX(entry.multiplier)}</span>)}
                </div>
              )}
              <p className="mt-5 min-h-6 text-center text-sm font-semibold text-sky-100" aria-live="polite">{message}</p>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="lottery-stake" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Stake per ticket</label>
                <div className="mt-2 flex items-center gap-2">
                  <input id="lottery-stake" type="number" min="0.1" step="0.1" max={CARD_MAX_STAKE} value={stakeText.replace(",", ".") || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setStakeText(event.target.value)} disabled={live} className="w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none focus:border-sky-400" />
                  <span className="text-sm text-sky-100/65">moose bucks</span>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">Whole cents · {CARD_MIN_STAKE.toFixed(2)}–{CARD_MAX_STAKE.toFixed(2)} per ticket</p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[["10¢", "0.1"], ["1", "1"], ["5", "5"], ["Max", "25"]].map(([label, value]) => <button key={label} onClick={() => setStakeText(value)} disabled={live} className="rounded-lg border border-white/15 py-1.5 text-xs font-semibold text-sky-100/80 hover:bg-white/10 disabled:opacity-40">{label}</button>)}
                </div>
              </div>
              <button onClick={() => void buyTicket()} disabled={live} className="w-full rounded-xl bg-sky-400 px-4 py-3 text-sm font-bold text-[#071426] transition active:scale-95 hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50">Buy ticket · {stake.toFixed(2)}</button>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3"><p className="text-xs uppercase tracking-wider text-sky-100/55">Tickets</p><p className="mt-1 text-xl font-bold text-sky-200">{history.length}</p></div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3"><p className="text-xs uppercase tracking-wider text-sky-100/55">Session</p><p className={`mt-1 text-xl font-bold ${net > 0 ? "text-emerald-300" : net < 0 ? "text-rose-300" : "text-sky-200"}`}>{net > 0 ? "+" : ""}{net.toFixed(2)}</p></div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Prize ladder</p>
                <div className="mt-2 max-w-full overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Prize for two and three matching panels</caption>
                  <thead><tr className="text-xs text-sky-100/45"><th scope="col" className="py-1 pl-2 text-left font-semibold whitespace-nowrap">Symbol</th><th scope="col" className="px-2 py-1 text-right font-semibold whitespace-nowrap">2 match</th><th scope="col" className="py-1 pr-2 text-right font-semibold whitespace-nowrap">3 match</th></tr></thead>
                  <tbody>
                    {["diamond", "seven", "moose", "acorn", "star", "bell", "lemon", "cherry", "log"].map((id) => {
                      const symbol = SYMBOLS.find((entry) => entry.id === id) as (typeof SYMBOLS)[number];
                      return (
                        <tr key={symbol.id} className={`border-t border-white/5 ${symbol.wild ? "text-amber-200" : "text-sky-100/70"}`}>
                          <td className="py-1 pl-1.5 text-left whitespace-nowrap"><span aria-hidden="true">{symbol.emoji}</span> {symbol.id}{symbol.wild && <span className="ml-1 text-[10px] font-black uppercase tracking-wider opacity-80">wild</span>}</td>
                          <td className="py-1 px-1.5 text-right whitespace-nowrap tabular-nums">{fmtX(pairPayout(symbol))}{symbol.id === "log" && <span className="ml-1 text-[9px] font-bold opacity-60">listed</span>}</td>
                          <td className="py-1 pr-1.5 text-right whitespace-nowrap tabular-nums">{fmtX(triplePayout(symbol))}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">Two of a kind always returns at least your stake; three pays the full stated prize. The log is the consolation tier — it pays its listed value even below the stake.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4"><p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">How it works</p><p className="mt-2 text-sm leading-6 text-sky-100/65">Buy a ticket and scratch the foil (drag, or use &quot;Scratch it all&quot;). Two cherries are the base win — any other pair pays its symbol&apos;s listed value, never less than your stake back — and three of a kind pays the full stated prize. The moose is wild: it joins a real pair to complete it, two moose pay 2× and three moose pay 3× your bet. Exactly 1 in 3.48 tickets wins (expected return about {(returnToPlayerShare * 100).toFixed(1)}%). The log is the consolation tier — listed, but below break-even. And one ticket in a thousand has a third panel you won&apos;t see coming: it covers the screen shortly after and it keeps your stake. Click to clear it.</p></div>
            </div>
          </div>
        </section>
      </section>
      <style>{`
@keyframes sc-hint { to { opacity: 0.8; } }
.sc-hint { opacity: 0; animation: sc-hint 0.6s ease-out 1.4s forwards; }
@media (prefers-reduced-motion: reduce) { .sc-hint { animation: none; opacity: 0.8; } }
`}</style>
    </main>
  );
}
