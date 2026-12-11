"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import { browserRng, round2 } from "../../lib/arcade";
import { CAR_MATCH_MAX_BET, CAR_MATCH_PAYOUT_LADDER, COLS, PAINTS, TRAY_SIZE, carMatchMultiple, dealLot, neighbours, normalizeTray, openCells, type Car, type Cell } from "../../lib/carMatch";

type Booster = "Shuffle" | "Magnet";
type Game = { lot: Cell[]; tray: number[] };
type HistoryRow = { id: number; bet: number; returned: number; powerUps: number };
type Confetti = { id: number; dx: number; dy: number; rot: number; delay: number; color: string };

const BOOSTERS: [Booster, string][] = [["Shuffle", "🔀"], ["Magnet", "🧲"]];
const CONFETTI_COLORS = ["#38bdf8", "#fbbf24", "#f97316", "#34d399", "#f472b6", "#ffffff"];

const css = `
.jg-tile{position:relative;aspect-ratio:1;border-radius:9px;background:#55607a;box-shadow:inset 0 2px 5px #0005;display:flex;align-items:center;justify-content:center;padding:0}
.jg-wall{background:repeating-linear-gradient(135deg,#d9dfec 0 6px,#b4bdd1 6px 12px);box-shadow:0 4px 0 #7d879f}
.jg-tunnel{background:radial-gradient(circle at 50% 60%,#05070d 45%,#8b93a8 48%,#c7cddd 70%);border-radius:50% 50% 8px 8px}
.jg-lift{outline:3px dashed #ffe27a;outline-offset:-3px}
.jg-car{width:84%;height:96%;filter:drop-shadow(0 4px 0 #0006);transition:transform .12s}
button.jg-tile:enabled .jg-car{transform:translateY(-3px)}
button.jg-tile:enabled:active .jg-car{transform:translateY(-9px) scale(1.08)}
button.jg-tile:disabled .jg-car{filter:brightness(.72)}
.jg-box{width:84%;height:84%;border-radius:7px;background:#c98d4b;border:3px solid #94602b;display:grid;place-items:center;font-weight:900;font-size:1.3rem;color:#fff3dc}
.jg-badge{position:absolute;right:-3px;bottom:-3px;min-width:20px;border-radius:99px;background:#fff;color:#1b2340;font-size:12px;font-weight:900;text-align:center;z-index:2}
.jg-fly{position:fixed;margin:0;z-index:50;pointer-events:none}
.jg-land{animation:jg-land .28s ease-out}
.jg-clear{animation:jg-clear .34s ease-in forwards}
@keyframes jg-land{35%{transform:translateY(5px) scale(1.18,.8)}65%{transform:translateY(-4px) scale(.93,1.1)}}
@keyframes jg-clear{35%{transform:scale(1.3);filter:brightness(1.8)}to{transform:translateY(-34px) scale(0) rotate(14deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.jg-land,.jg-clear{animation:none}.jg-car{transition:none}}
/* ---------- cabinet chrome (matches the other arcade pages) ---------- */
.cg-bump{animation:cg-bump .45s ease-out}
@keyframes cg-bump{0%{transform:scale(1)}35%{transform:scale(1.28)}100%{transform:scale(1)}}
.cg-fade{animation:cg-fade .3s ease-out both}
@keyframes cg-fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
.cg-slide{overflow:hidden;animation:cg-slide .4s ease-out both}
@keyframes cg-slide{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:translateX(0)}}
.cg-shake{animation:cg-shake .5s ease-in-out}
@keyframes cg-shake{0%,100%{transform:translateX(0)}15%{transform:translateX(-8px)}30%{transform:translateX(7px)}45%{transform:translateX(-5px)}60%{transform:translateX(4px)}80%{transform:translateX(-2px)}}
.cg-pulse{animation:cg-pulse 1.8s ease-out infinite}
@keyframes cg-pulse{0%,100%{box-shadow:0 0 0 0 rgba(56,189,248,0.55)}70%{box-shadow:0 0 0 14px rgba(56,189,248,0)}}
.cg-flash{position:absolute;inset:0;pointer-events:none;opacity:0;animation:cg-flash .7s ease-out both}
@keyframes cg-flash{0%{opacity:.5}100%{opacity:0}}
.cg-confetti{position:absolute;width:8px;height:14px;border-radius:2px;pointer-events:none;opacity:0;animation:cg-confetti 1.5s cubic-bezier(.2,.7,.4,1) both}
.cg-float{position:absolute;left:50%;top:48%;pointer-events:none;font-weight:800;font-size:2.2rem;color:#fecdd3;text-shadow:0 3px 14px rgba(244,63,94,.8),0 0 2px #000;opacity:0;animation:cg-float 1.8s ease-out both}
@keyframes cg-confetti{0%{opacity:1;transform:translate(0,0) rotate(0deg) scale(.6)}45%{opacity:1;transform:translate(calc(var(--dx)*.75),var(--dy)) rotate(calc(var(--rot)*.5)) scale(1)}100%{opacity:0;transform:translate(var(--dx),calc(var(--dy) + 190px)) rotate(var(--rot)) scale(.9)}}
@keyframes cg-float{0%{opacity:0;transform:translate(-50%,0) scale(.6)}20%{opacity:1;transform:translate(-50%,-14px) scale(1.15)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}
@media (prefers-reduced-motion:reduce){.cg-bump,.cg-fade,.cg-slide,.cg-shake,.cg-pulse,.cg-flash,.cg-confetti,.cg-float{animation-duration:.01s;animation-iteration-count:1}}
`;

function CarArt({ color }: { color: number }) {
  return (
    <svg viewBox="0 0 40 52" className="jg-car" aria-hidden="true">
      <path d="M2 17h5v5H2zM33 17h5v5h-5z" fill={PAINTS[color]} />
      <rect x="5" y="2" width="30" height="48" rx="11" fill={PAINTS[color]} stroke="#0004" strokeWidth="2" />
      <path d="M10 18q10-6 20 0l-2 7H12zM12 38h16l2 6q-10 4-20 0z" fill="#17305c" />
      <rect x="11" y="25" width="18" height="13" rx="3" fill="#fff" opacity=".28" />
      <path d="M10 6h6M24 6h6" stroke="#fffbe0" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Same colours sit together in the tray; three of a kind drive off. */
function park(tray: number[], color: number) {
  const next = [...tray];
  const last = next.lastIndexOf(color);
  next.splice(last < 0 ? next.length : last + 1, 0, color);
  return next.filter((c) => c === color).length >= 3 ? next.filter((c) => c !== color) : next;
}

const copyLot = (lot: Cell[]) => lot.map((c): Cell => (c.type === "floor" ? { ...c, cars: [...c.cars] } : c));
const carsIn = (lot: Cell[]) => lot.flatMap((c) => (c.type === "floor" ? c.cars : []));

// Eases a displayed number toward its target (used for the banking balance).
function useCountUp(target: number, ms = 700) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = performance.now();
    let raf = 0;
    const step = (frame: number) => {
      const progress = Math.min(1, (frame - start) / ms);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      fromRef.current = next;
      setValue(next);
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export default function CarMatchPage() {
  const [balance, setBalance] = useBankingBalance();
  const shownBalance = useCountUp(balance);
  const [bet, setBet] = useState(10);
  const [game, setGame] = useState<Game | null>(null);
  const [used, setUsed] = useState<Booster[]>([]);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Choose a bet and open the garage.");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [celebrate, setCelebrate] = useState<{ id: number; amount: number; confetti: Confetti[] } | null>(null);
  const [shake, setShake] = useState(0);
  const stakeRef = useRef(0);
  const liveRef = useRef(false);
  const powerUpsRef = useRef(0);
  const idRef = useRef(0);
  const lockRef = useRef(false); // true while a car is on its way to a slot
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [fx, setFx] = useState<{ land?: number; clear?: number }>({});

  const open = game ? openCells(game.lot) : new Set<number>();
  const multiple = carMatchMultiple(used.length);

  async function finish(won: boolean, payMultiple = carMatchMultiple(powerUpsRef.current)) {
    if (!liveRef.current) return;
    liveRef.current = false;
    setPlaying(false);
    setBusy(true);
    const stake = stakeRef.current;
    const returned = won ? round2(stake * payMultiple) : 0;
    try {
      await bankingReturn(stake);
      if (returned > stake) await bankingPayout(round2(returned - stake));
      else if (returned < stake) await bankingLoss(round2(stake - returned));
      await syncBankingBalance(setBalance);
      setMessage(
        won
          ? returned > stake
            ? `Lot cleared. You won ${returned.toFixed(2)}.`
            : `Lot cleared, but the power-ups cost you — only ${returned.toFixed(2)} printed back.`
          : "Round over. The stake stays in the garage.",
      );
      setHistory((current) => [{ id: ++idRef.current, bet: stake, returned, powerUps: powerUpsRef.current }, ...current].slice(0, 10));
      if (returned > 0) {
        const count = returned > stake ? 36 : 22;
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

  async function start() {
    if (playing || busy) return;
    if (bet < 1 || bet > CAR_MATCH_MAX_BET || bet > balance) {
      setMessage(`Bet between 1 and ${CAR_MATCH_MAX_BET}, within your balance.`);
      return;
    }
    setBusy(true);
    try {
      await bankingStake(bet, "carmatch");
      await syncBankingBalance(setBalance);
      stakeRef.current = bet;
      liveRef.current = true;
      powerUpsRef.current = 0;
      setCelebrate(null);
      setFx({});
      setGame({ lot: dealLot(browserRng), tray: [] });
      setUsed([]);
      setPlaying(true);
      setMessage("Tap a raised car. Match three before all seven spaces fill.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
    }
    setBusy(false);
  }

  function apply(next: Game, payMultiple = multiple) {
    // Safety net for the reported "three in the bank won't clear" bug:
    // however a settle or stale closure reached here, a completed match is
    // always driven off before the tray is shown or judged for a loss.
    next = { ...next, tray: normalizeTray(next.tray) };
    setGame(next);
    if (next.tray.length >= TRAY_SIZE) void finish(false);
    else if (!carsIn(next.lot).length && !next.tray.length) void finish(true, payMultiple);
  }

  /** Hops a copy of the car from its bay into the slot. Cosmetic only. */
  async function fly(from: Element, to: Element | null) {
    try {
      if (!to) return;
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const ghost = from.cloneNode(true) as SVGElement;
      ghost.classList.add("jg-fly");
      Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
      document.body.appendChild(ghost);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const anim = ghost.animate(
        [
          { transform: "translate(0, 0) scale(1)" },
          { transform: `translate(${dx * 0.35}px, ${dy * 0.3 - 45}px) scale(1.4) rotate(${dx > 0 ? 12 : -12}deg)`, offset: 0.4 },
          { transform: `translate(${dx}px, ${dy}px) scale(1)` },
        ],
        { duration: still ? 0 : 420, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" },
      );
      // Wait on a plain timer, never on .finished: a cancelled or replaced
      // animation rejects that promise, which used to strand the ghost clone
      // mid-flight and wedge the whole tap flow behind the lock.
      await new Promise((resolve) => setTimeout(resolve, still ? 0 : 420));
      anim.cancel();
      ghost.remove();
    } catch {
      // The flight is decoration: never let it break the round.
    }
  }

  async function tapCar(i: number, button: HTMLElement) {
    if (lockRef.current || !playing || !game || !open.has(i)) return;
    const lot = copyLot(game.lot);
    const cell = lot[i];
    const art = button.querySelector("svg");
    if (cell.type !== "floor" || !art) return;
    lockRef.current = true;
    const color = cell.cars.shift()!.color;
    const last = game.tray.lastIndexOf(color);
    const at = last < 0 ? game.tray.length : last + 1;
    const gap = [...game.tray];
    gap.splice(at, 0, -1); // neighbours shuffle over to make room
    setFx({});
    setGame({ lot, tray: gap });
    let settled = false;
    try {
      await fly(art, slotRefs.current[at] ?? null);
      const filled = gap.map((c) => (c < 0 ? color : c));
      setGame({ lot, tray: filled });
      setFx({ land: at });
      const cleared = filled.filter((c) => c === color).length >= 3;
      if (cleared) {
        await new Promise((resolve) => setTimeout(resolve, 280));
        setFx({ clear: color });
        await new Promise((resolve) => setTimeout(resolve, 340));
        setFx({});
      }
      settled = true;
      // Drive off from the tray we actually rendered, never the stale closure.
      apply({ lot, tray: cleared ? filled.filter((c) => c !== color) : filled });
    } catch {
      // An interrupted tap must never wedge the round or strand a phantom car:
      // settle from the pre-tap tray, which erases the reserved slot instead.
      if (!settled) {
        setFx({});
        apply({ lot, tray: park(game.tray, color) });
      }
    } finally {
      lockRef.current = false;
    }
  }

  const canUse = (name: Booster) => playing && !!game && !used.includes(name);

  function boost(name: Booster) {
    if (lockRef.current || !game || !canUse(name)) return;
    setFx({});
    const next: Game = { lot: copyLot(game.lot), tray: [...game.tray] };
    if (name === "Shuffle") {
      const colors = carsIn(next.lot).map((c) => c.color);
      for (let i = colors.length - 1; i > 0; i--) {
        const j = Math.floor(browserRng() * (i + 1));
        [colors[i], colors[j]] = [colors[j], colors[i]];
      }
      let k = 0;
      next.lot = next.lot.map((c) => (c.type === "floor" ? { ...c, cars: c.cars.map((car): Car => ({ ...car, color: colors[k++] })) } : c));
    }
    if (name === "Magnet") {
      const count = (c: number) => next.tray.filter((t) => t === c).length;
      const color = [...next.tray].sort((a, b) => count(b) - count(a))[0] ?? carsIn(next.lot)[0].color;
      let need = 3 - count(color);
      next.tray = next.tray.filter((c) => c !== color);
      next.lot = next.lot.map((c) => (c.type === "floor" ? { ...c, cars: c.cars.filter((car) => !(car.color === color && need > 0 && need--)) } : c));
    }
    powerUpsRef.current = used.length + 1;
    setUsed([...used, name]);
    apply(next, carMatchMultiple(used.length + 1));
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <style>{css}</style>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(244,63,94,0.22),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(37,99,235,0.16),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/arcade" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-400 text-2xl text-[#071426]">🚗</span><span className="font-serif text-xl font-bold">Alces Arcade</span></Link>
        <Link href="/arcade" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">← Back to the arcade</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-rose-300">Arcade cabinet</p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Car Match</h1>
          <p className="mt-2 text-sm text-rose-100/65">Tap reachable cars out of the jam lot — three of a colour drives off. Clear every car to bank the multiple, and mind the ladder: every power-up steps the payout down.</p>
        </div>
        <section className="rounded-3xl border border-rose-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p>
              <p className="mt-1 text-2xl font-bold text-sky-200"><span key={Math.round(balance * 100)} className="cg-bump inline-block">{shownBalance.toFixed(2)}</span> <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p>
            </div>
            <p className="max-w-sm text-sm text-sky-100/55">Settlements are processed through your connected banking account.</p>
          </div>
          <div className="grid gap-8 py-2 lg:grid-cols-[1fr_300px]">
            <div>
              <div key={shake} className={`relative overflow-hidden rounded-2xl border border-rose-300/15 bg-[radial-gradient(circle_at_50%_0%,_rgba(244,63,94,0.14),_transparent_55%),#08304f] p-4 shadow-[inset_0_0_40px_rgba(0,0,0,0.35)] sm:p-6 ${shake ? "cg-shake" : ""}`}>
                {game && (
                  <div className="mx-auto max-w-[430px]">
                    <div className="rounded-3xl border-4 border-[#e8ecf8] bg-[#3d465e] p-2 shadow-[0_10px_0_#1a1e4a]">
                      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
                        {game.lot.map((cell, i) => {
                          if (cell.type === "wall") return <div key={i} className="jg-tile jg-wall" />;
                          if (cell.type === "tunnel") {
                            const target = game.lot[cell.to];
                            const waiting = target.type === "floor" ? Math.max(0, target.cars.length - 1) : 0;
                            const arrow = ["↑", "↓", "←", "→"][[i - COLS, i + COLS, i - 1, i + 1].indexOf(neighbours(i).find((n) => n === cell.to)!)];
                            return <div key={i} className="jg-tile jg-tunnel" aria-label={`Tunnel, ${waiting} cars waiting`}><b>{arrow}</b><span className="jg-badge">{waiting}</span></div>;
                          }
                          const car = cell.cars[0];
                          return (
                            <button key={i} onClick={(e) => void tapCar(i, e.currentTarget)} disabled={!playing || !open.has(i)} className={`jg-tile ${cell.feed === "lift" && car ? "jg-lift" : ""}`} aria-label={car ? "Car" : "Empty space"}>
                              {car && (car.mystery && !open.has(i) ? <span className="jg-box">?</span> : <CarArt key={cell.cars.length} color={car.color} />)}
                              {cell.feed === "lift" && cell.cars.length > 1 && <span className="jg-badge">{cell.cars.length}</span>}
                            </button>
                          );
                        })}
                      </div>
                      <p className="pt-1 text-center text-xs font-black text-[#ffe27a]">▼ Exit ▼</p>
                    </div>
                    <div className="mt-3 grid grid-cols-7 gap-1 rounded-2xl border-4 border-white/70 bg-[#272c52] p-2" aria-label="Parking spaces">
                      {Array.from({ length: TRAY_SIZE }, (_, i) => {
                        const color = game.tray[i] ?? -1;
                        const anim = fx.clear === color && color >= 0 ? "jg-clear" : fx.land === i ? "jg-land" : "";
                        return (
                          <div key={i} ref={(el) => { slotRefs.current[i] = el; }} className="jg-tile">
                            {color >= 0 && <div className={`flex h-full w-full items-center justify-center ${anim}`}><CarArt color={color} /></div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {celebrate && (
                  <div key={celebrate.id} className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                    <div className="cg-flash bg-rose-300/40" />
                    {celebrate.confetti.map((piece) => (
                      <span key={piece.id} className="cg-confetti" style={{ left: "50%", top: "45%", background: piece.color, animationDelay: `${piece.delay}s`, "--dx": `${piece.dx}px`, "--dy": `${piece.dy}px`, "--rot": `${piece.rot}deg` } as CSSProperties} />
                    ))}
                    <span className="cg-float">+{celebrate.amount.toFixed(2)}</span>
                  </div>
                )}
              </div>
              {playing && (
                <>
                  <div className="mx-auto mt-4 grid max-w-[430px] grid-cols-2 gap-2">
                    {BOOSTERS.map(([name, icon]) => (
                      <button key={name} onClick={() => boost(name)} disabled={!canUse(name)} className="rounded-xl bg-emerald-400 px-4 py-3 text-sm font-black text-[#071426] transition duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0">
                        <span className="mr-2 text-lg">{icon}</span>{name}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-xs font-semibold text-sky-100">
                    {used.length < BOOSTERS.length
                      ? `Clearing now pays ${multiple}×. The next power-up drops it to ${carMatchMultiple(used.length + 1)}×.`
                      : `Clearing now pays ${multiple}× — the ladder is bottomed out.`}
                  </p>
                  <button onClick={() => !lockRef.current && void finish(false)} className="mx-auto mt-2 block text-sm underline decoration-white/40 hover:decoration-white">Give up round</button>
                </>
              )}
              <p key={message} className="cg-fade mt-6 min-h-6 text-center text-sm font-semibold text-sky-100" aria-live="polite">{message}</p>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="carmatch-bet" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Bet amount</label>
                <div className="mt-2 flex items-center gap-2">
                  <input id="carmatch-bet" type="number" min="1" max={CAR_MATCH_MAX_BET} value={bet || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setBet(Number(event.target.value) || 0)} disabled={playing} className="w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none transition focus:border-sky-400 focus:shadow-[0_0_0_3px_rgba(56,189,248,0.25)] disabled:opacity-60" />
                  <span className="text-sm text-sky-100/65">moose bucks</span>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">Cabinet limit: {CAR_MATCH_MAX_BET} moose bucks</p>
              </div>
              <button onClick={start} disabled={playing || busy} className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${playing ? "bg-amber-400 text-[#071426]" : "bg-sky-400 text-[#071426] hover:bg-sky-300 cg-pulse"}`}>
                {playing ? (busy ? "Printing ticket…" : "Round running…") : game ? "Play again" : "Insert coins"}
              </button>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">How it works</p>
                <p className="mt-2 text-sm leading-6 text-sky-100/65">One stake buys a jam lot that is always clearable. Tap a car you can reach out of its bay into the run-out; three of a colour drive off together and free the spaces. The run-out fills up and the round ends with nothing printed if you fill all seven — plan the order, or spend a power-up, which each drop the clearing multiple a step:</p>
                <p className="mt-2 rounded-lg border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm font-bold text-amber-200">Payout ladder: {CAR_MATCH_PAYOUT_LADDER.map((step, index) => `${step}×${index === 0 ? " clean" : index === 1 ? " after one" : " after both"}`).join(" → ")}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">Last {history.length || 0} rounds</p>
                {history.length === 0 ? <p className="mt-2 text-sm text-sky-100/45">No rounds played yet.</p> : (
                  <ul className="mt-2 space-y-1.5">
                    {history.map((row) => (
                      <li key={row.id} className="cg-slide flex items-center justify-between text-sm">
                        <span className="text-sky-100/70">{`bet ${row.bet.toFixed(2)} · ${row.powerUps} power-up${row.powerUps === 1 ? "" : "s"}`}</span>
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
    </main>
  );
}