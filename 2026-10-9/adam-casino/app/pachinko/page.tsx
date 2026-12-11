"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import {
  MAX_BALL_PRICE,
  MIN_BALL_PRICE,
  SLOT_MULTIPLIERS,
  batchSettlement,
  buildVolley,
  maximumVolleyReturn,
  returnToPlayer,
  swallowFrequency,
  validateBallPrice,
  volleyReturn,
  volleyStake,
  type BallPath,
} from "../../lib/pachinko";

// The board is a circular machine: the launcher drawer at the front fires a
// steel ball through a one-way gate, it rides the rim past the two flag
// pockets (the antlers), falls into the radial pin field and settles in one
// of the pockets around the lower arc. Angles are degrees clockwise from
// twelve o'clock, so the bottom of the board is 180.
const VIEW_W = 470;
const VIEW_H = 570;
const CX = 235;
const CY = 245;
const R_OUT = 210;
const R_RIM = 192;
const RIDE_R = R_RIM - 9;
const POCKET_R = 170;
const RAIL_R = 178;
const BALL_R = 7;
const PEG_R = 2.5;
const DRAWER_Y = 492;
const FALL_MS = 170;
const RIDE_MS = 26;
const HOP_MS = 110;
const LAST_MS = 200;
const STAGGER_MS = 140;
const FLASH_MS = 550;

const pinRings = [
  { radius: 128, count: 18 },
  { radius: 94, count: 14 },
  { radius: 62, count: 10 },
];

const pocketNames = ["Rail stop", "Antler jackpot", "Pine stand", "Acorn cache", "Fairy ring", "Moss tuft", "the Drain", "Moss tuft", "Fairy ring", "Acorn cache", "Pine stand", "Antler jackpot", "Rail stop"];
const pocketEmojis = ["🪵", "🫎", "🌲", "🌰", "🍄", "🌿", "🕳️", "🌿", "🍄", "🌰", "🌲", "🫎", "🪵"];

const returnToPlayerShare = returnToPlayer();

type Pt = { x: number; y: number };
type Ball = { id: number; start: number; pocket: number; pts: Pt[]; durs: number[]; total: number; liftFrom: number };
type Hit = { pocket: number; time: number };
type Volley = { stake: number; price: number; volley: BallPath[]; settleStarted: boolean; settled: boolean };

const deg = (angle: number) => (angle * Math.PI) / 180;
const atPolar = (radius: number, angle: number): Pt => ({ x: CX + radius * Math.sin(deg(angle)), y: CY - radius * Math.cos(deg(angle)) });

/** Pocket p's angle: pockets spread 15 degrees apart from the drain (bottom) to the rails (the sides). */
function pocketAngle(pocket: number): number {
  const magnitude = Math.abs(pocket - 6);
  return 180 + (pocket < 6 ? 1 : -1) * magnitude * 15;
}

function cryptoRng(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] / 2 ** 32;
}

// Waypoints: drawer -> one-way gate -> rim ride (with laps) -> for side holes
// the ride ends in the hole; for everything else three shallow hops drop the
// ball from the rim into its pocket on the lower arc. Only the hop segments
// arch; the rim segments hug the circle (liftFrom).
function buildBall(id: number, path: BallPath, start: number, speed: number): Ball {
  const targetAngle = pocketAngle(path.pocket);
  const sideHole = path.pocket === 0 || path.pocket === 12 || path.pocket === 1 || path.pocket === 11;
  const dir = path.jitter > 0 ? -1 : path.jitter < 0 ? 1 : path.flips[0] ? 1 : -1;
  const entryAngle = 166 + dir * 8;
  const bitValue = [path.flips[1], path.flips[2], path.flips[3], path.flips[4]].reduce((acc, flip) => acc * 2 + (flip ? 1 : 0), 0);
  const pts: Pt[] = [{ x: CX, y: DRAWER_Y - 8 }];
  const durs: number[] = [FALL_MS * speed];
  pts.push(atPolar(RIDE_R, entryAngle));
  let sweep: number;
  if (sideHole) {
    const direct = ((targetAngle - entryAngle) * dir + 360) % 360;
    sweep = direct + (bitValue % 2 === 0 ? 360 : 0);
  } else {
    sweep = 150 + bitValue * 15;
  }
  const rideSegments = 14;
  const rideStep = (sweep * dir) / rideSegments;
  for (let segment = 0; segment < rideSegments; segment += 1) {
    pts.push(atPolar(RIDE_R - (segment >= rideSegments / 2 ? 3 : 0), entryAngle + rideStep * (segment + 1)));
    durs.push(RIDE_MS * speed);
  }
  const liftFrom = pts.length - 1;
  if (sideHole) {
    pts.push(atPolar(POCKET_R + 16, targetAngle));
    durs.push((LAST_MS - 20) * speed);
  } else {
    const endAngle = entryAngle + rideStep * rideSegments;
    const delta = ((targetAngle - endAngle) * dir + 360) % 360;
    const shortWay = delta <= 180 ? delta : delta - 360;
    const steps = 3;
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      const wobble = step < steps ? (path.flips[5 + step] ? 1 : -1) * 6 * (1 - t) : 0;
      pts.push(atPolar(RIDE_R - (RIDE_R - POCKET_R) * t, endAngle + shortWay * dir * t + wobble));
      durs.push(HOP_MS * speed);
    }
    pts.push(atPolar(POCKET_R + 6, targetAngle));
    durs.push((LAST_MS - 20) * speed);
  }
  return { id, start, pocket: path.pocket, pts, durs, total: durs.reduce((sum, ms) => sum + ms, 0), liftFrom };
}

function positionAt(ball: Ball, elapsed: number): Pt {
  let acc = 0;
  for (let segment = 0; segment < ball.durs.length; segment += 1) {
    const dur = ball.durs[segment];
    if (elapsed < acc + dur) {
      const t = (elapsed - acc) / dur;
      const a = ball.pts[segment];
      const b = ball.pts[segment + 1];
      const lift = segment >= ball.liftFrom ? 5 : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * lift * t * (1 - t) };
    }
    acc += dur;
  }
  return ball.pts[ball.pts.length - 1];
}

function pocketStyle(pocket: number) {
  const multiplier = SLOT_MULTIPLIERS[pocket];
  if (multiplier >= 16) return { fill: "#ea580c", ring: "#7c2d12", text: "#fff7ed" };
  if (multiplier >= 4) return { fill: "#ca8a04", ring: "#713f12", text: "#fefce8" };
  if (multiplier >= 1) return { fill: "#0d9488", ring: "#115e59", text: "#f0fdfa" };
  if (multiplier > 0) return { fill: "#a16207", ring: "#713f12", text: "#fef9c3" };
  return { fill: "#292524", ring: "#1c1917", text: "#a8a29e" };
}

const fmt = (multiplier: number) => `${multiplier}×`;

export default function Pachinko() {
  const [balance, setBalance] = useBankingBalance();
  const [live, setLive] = useState(false);
  const [priceText, setPriceText] = useState("0.1");
  const [message, setMessage] = useState("Steel balls are priced per volley from 10 moose cents — pull the launcher and let the machine decide.");
  const [net, setNet] = useState(0);
  const [fired, setFired] = useState(0);
  const [volleySize, setVolleySize] = useState(0);
  const [returned, setReturned] = useState(0);
  const [tallies, setTallies] = useState<number[]>(new Array(13).fill(0));
  const [history, setHistory] = useState<{ id: number; multiplier: number }[]>([]);
  const [view, setView] = useState<{ now: number; balls: Ball[]; hit: Hit | null }>({ now: 0, balls: [], hit: null });

  const ballsRef = useRef<Ball[]>([]);
  const volleyRef = useRef<Volley | null>(null);
  const volleySizeRef = useRef(0);
  const ballPriceRef = useRef(MIN_BALL_PRICE);
  const hitRef = useRef<Hit | null>(null);
  const flashRef = useRef<{ text: string; until: number } | null>(null);
  const returnedRef = useRef(0);
  const netRef = useRef(0);
  const rafRef = useRef(0);
  const nextIdRef = useRef(0);

  useEffect(() => {
    // Every ball's pocket is decided when the volley fires, so if the player
    // leaves mid-volley the predetermined result settles instead of stranding
    // the banking hold.
    return () => {
      cancelAnimationFrame(rafRef.current);
      const pending = volleyRef.current;
      if (pending && !pending.settled && !pending.settleStarted) {
        pending.settled = true;
        const { profit, loss } = batchSettlement(pending.stake, volleyReturn(pending.volley, pending.price));
        bankingReturn(pending.stake).then(() => {
          if (profit > 0) return bankingPayout(profit);
          if (loss > 0) return bankingLoss(loss);
          return undefined;
        }).catch(() => undefined);
      }
    };
  }, []);

  async function settleVolley(info: Volley) {
    info.settleStarted = true;
    const returnedTotal = volleyReturn(info.volley, info.price);
    const jackpots = info.volley.filter((ball) => SLOT_MULTIPLIERS[ball.pocket] >= 16).length;
    const { profit, loss } = batchSettlement(info.stake, returnedTotal);
    try {
      await bankingReturn(info.stake);
      if (profit > 0) await bankingPayout(profit);
      else if (loss > 0) await bankingLoss(loss);
      await syncBankingBalance(setBalance);
    } catch (error) {
      volleyRef.current = null;
      flashRef.current = null;
      setLive(false);
      setMessage(error instanceof Error ? error.message : "Settlement failed.");
      return;
    }
    volleyRef.current = null;
    flashRef.current = null;
    netRef.current = Number((netRef.current + (profit - loss)).toFixed(2));
    setNet(netRef.current);
    if (profit > 0) setMessage(`Volley finished — ${jackpots > 0 ? `${jackpots} antler hit${jackpots === 1 ? "" : "s"} · ` : ""}returned ${returnedTotal.toFixed(2)} of ${info.stake.toFixed(2)} staked: ${profit.toFixed(2)} profit + stake credited.`);
    else if (loss > 0) setMessage(`Volley finished — returned ${returnedTotal.toFixed(2)} of ${info.stake.toFixed(2)} staked; the parlour keeps ${loss.toFixed(2)}.`);
    else setMessage(`Volley finished — returned exactly ${returnedTotal.toFixed(2)}; a wash.`);
  }

  function needMore(now: number) {
    return ballsRef.current.length > 0 || (volleyRef.current !== null && !volleyRef.current.settled) || (hitRef.current !== null && now - hitRef.current.time < FLASH_MS);
  }

  function loop(now: number) {
    const landed = ballsRef.current.filter((ball) => now - ball.start >= ball.total);
    if (landed.length > 0) {
      ballsRef.current = ballsRef.current.filter((ball) => now - ball.start < ball.total);
      for (const ball of landed) {
        const multiplier = SLOT_MULTIPLIERS[ball.pocket];
        const ballValue = Number((ballPriceRef.current * multiplier).toFixed(2));
        returnedRef.current = Number((returnedRef.current + ballValue).toFixed(2));
        setReturned(returnedRef.current);
        setFired((current) => current + 1);
        setTallies((current) => current.map((count, index) => (index === ball.pocket ? count + 1 : count)));
        setHistory((current) => [{ id: ball.id, multiplier }, ...current].slice(0, 12));
        hitRef.current = { pocket: ball.pocket, time: now };
        if (multiplier >= 4) flashRef.current = { text: `${pocketEmojis[ball.pocket]} ${pocketNames[ball.pocket]} — ${fmt(multiplier)} returns ${ballValue.toFixed(2)}`, until: now + 1400 };
      }
    }
    const pending = volleyRef.current;
    if (pending && !pending.settled && ballsRef.current.length === 0) {
      void settleVolley(pending);
    }
    if (pending && !pending.settled) {
      setMessage(flashRef.current && now < flashRef.current.until ? flashRef.current.text : `${volleySizeRef.current - ballsRef.current.length} of ${volleySizeRef.current} balls fired · returned ${returnedRef.current.toFixed(2)}`);
    }
    setView({ now, balls: [...ballsRef.current], hit: hitRef.current });
    if (!needMore(now)) {
      rafRef.current = 0;
      setLive(false);
      return;
    }
    rafRef.current = requestAnimationFrame(loop);
  }

  // The stake is held on the banking service, then the pre-decided volley is
  // handed to the next animation frame, which stamps the launch times and
  // starts the render loop. All animation state lives in the raf callbacks,
  // never in render.
  async function buyVolley(count: number) {
    if (live) return;
    let price: number;
    try {
      price = validateBallPrice(Number(priceText.replace(",", ".")) || 0);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Choose a ball price between 0.1 and 100.");
      return;
    }
    const stake = volleyStake(count, price);
    if (stake > balance) {
      setMessage(`A volley of ${count} balls costs ${stake.toFixed(2)} moose bucks — more than your available balance.`);
      return;
    }
    try {
      await bankingStake(stake, "pachinko", maximumVolleyReturn(stake));
      await syncBankingBalance(setBalance);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
      return;
    }
    const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.4 : 1;
    const volley = buildVolley(count, cryptoRng);
    volleySizeRef.current = count;
    ballPriceRef.current = price;
    returnedRef.current = 0;
    setReturned(0);
    setFired(0);
    setVolleySize(count);
    setTallies(new Array(13).fill(0));
    setHistory([]);
    setLive(true);
    setMessage(`Firing ${count} balls at ${price.toFixed(2)} — ${count > 25 ? "the machine is running..." : "pulling the launcher..."}`);
    requestAnimationFrame((frameTime) => {
      volleyRef.current = { stake, price, volley, settleStarted: false, settled: false };
      ballsRef.current = volley.map((path, index) => {
        nextIdRef.current += 1;
        return buildBall(nextIdRef.current, path, frameTime + index * STAGGER_MS * speed, speed);
      });
      if (!rafRef.current) rafRef.current = requestAnimationFrame(loop);
    });
  }

  const flash = view.hit && view.now - view.hit.time < FLASH_MS ? 1 - (view.now - view.hit.time) / FLASH_MS : 0;
  const inPlay = view.balls.length;
  const ballPrice = Number(priceText.replace(",", ".")) || 0;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(217,119,6,0.25),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(2,132,199,0.18),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🫎</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Exit to lodge</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Casino game · pachinko parlour</p><h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Moose Pachinko</h1><p className="mt-2 text-sm text-sky-100/65">Steel balls from 10 moose cents apiece out of the front drawer — they sweep the rim past the antler flags, cascade through the pin field, and the machine takes its bite.</p></div>
        <section className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start"><div><p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p><p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p></div><p className="max-w-sm text-sm text-sky-100/55">A volley settles as one banking batch once every ball is pocketed.</p></div>
          <div className="grid gap-8 py-2 lg:grid-cols-[1fr_280px]">
            <div>
              <div className="mx-auto w-full max-w-[470px] overflow-hidden rounded-2xl border border-amber-200/15 bg-[#120c08] p-2">
                <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label="Circular pachinko machine" className="block h-auto w-full">
                  {/* housing */}
                  <circle cx={CX} cy={CY} r={R_OUT} fill="#f3e8d0" stroke="#92400e" strokeWidth="5" />
                  <circle cx={CX} cy={CY} r={R_RIM} fill="#faf3e3" stroke="#b45309" strokeWidth="2.5" />
                  <circle cx={CX} cy={CY} r={R_RIM - 7} fill="none" stroke="#d6bfa0" strokeWidth="1" />
                  {Array.from({ length: 60 }, (_, tick) => {
                    const angle = tick * 6;
                    const outer = atPolar(R_RIM + 4, angle);
                    const inner = atPolar(R_RIM + (tick % 5 === 0 ? 11 : 8), angle);
                    return <line key={tick} x1={outer.x} y1={outer.y} x2={inner.x} y2={inner.y} stroke="#a16207" strokeWidth={tick % 5 === 0 ? 1.6 : 0.8} opacity="0.75" />;
                  })}
                  {/* rim wedges and band, like the painted rim segments */}
                  <path d={`M ${atPolar(R_OUT - 4, 34).x} ${atPolar(R_OUT - 4, 34).y} A ${R_OUT - 4} ${R_OUT - 4} 0 0 1 ${atPolar(R_OUT - 4, 146).x} ${atPolar(R_OUT - 4, 146).y}`} fill="none" stroke="#dc2626" strokeWidth="7" opacity="0.85" />
                  <path d={`M ${atPolar(R_OUT - 4, 14).x} ${atPolar(R_OUT - 4, 14).y} A ${R_OUT - 4} ${R_OUT - 4} 0 0 1 ${atPolar(R_OUT - 4, 34).x} ${atPolar(R_OUT - 4, 34).y}`} fill="none" stroke="#16a34a" strokeWidth="7" opacity="0.85" />
                  <path d={`M ${atPolar(R_OUT - 4, 146).x} ${atPolar(R_OUT - 4, 146).y} A ${R_OUT - 4} ${R_OUT - 4} 0 0 1 ${atPolar(R_OUT - 4, 166).x} ${atPolar(R_OUT - 4, 166).y}`} fill="none" stroke="#16a34a" strokeWidth="7" opacity="0.85" />
                  {/* pin field and centrepiece */}
                  {pinRings.map((ring) =>
                    Array.from({ length: ring.count }, (_, pin) => {
                      const position = atPolar(ring.radius, (360 / ring.count) * pin + ring.radius);
                      return <circle key={`${ring.radius}-${pin}`} cx={position.x} cy={position.y} r={PEG_R} fill="#78350f" opacity="0.6" />;
                    }),
                  )}
                  {Array.from({ length: 8 }, (_, petal) => {
                    const petalAngle = petal * 45;
                    return <path key={petal} d={`M ${CX} ${CY - 36} Q ${CX + 14} ${CY - 22} ${CX} ${CY - 8} Q ${CX - 14} ${CY - 22} ${CX} ${CY - 36} Z`} transform={`rotate(${petalAngle} ${CX} ${CY})`} fill={petal % 2 === 0 ? "#ea580c" : "#0d9488"} opacity="0.8" />;
                  })}
                  <circle cx={CX} cy={CY} r="8" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
                  <circle cx={CX} cy={CY} r="3" fill="#fff7ed" />
                  {/* pockets around the lower arc and the two side holes */}
                  {SLOT_MULTIPLIERS.map((multiplier, pocket) => {
                    const style = pocketStyle(pocket);
                    const lit = view.hit?.pocket === pocket ? flash : 0;
                    const angle = pocketAngle(pocket);
                    const sideHole = pocket === 0 || pocket === 12;
                    const antler = multiplier >= 16;
                    const centre = atPolar(sideHole ? RAIL_R : POCKET_R, angle);
                    if (sideHole) {
                      return (
                        <g key={pocket} transform={`translate(0 ${(lit * 4).toFixed(2)})`}>
                          <rect x={centre.x - 14} y={centre.y - 6} width={28} height={12} rx="5" fill={style.fill} stroke={style.ring} strokeWidth="1.5" />
                          <rect x={centre.x - 14} y={centre.y - 6} width={28} height={12} rx="5" fill="#ffffff" opacity={(lit * 0.65).toFixed(2)} />
                          {tallies[pocket] > 0 && volleySize > 0 && inPlay === 0 && <text x={centre.x} y={centre.y - 11} textAnchor="middle" fontSize="9" fontWeight="800" fill="#92400e">{tallies[pocket]}</text>}
                        </g>
                      );
                    }
                    const pocketRadius = antler ? 16 : 13;
                    return (
                      <g key={pocket} transform={`translate(0 ${(lit * 4).toFixed(2)})`}>
                        {antler && <path d={`M ${centre.x + (pocket < 6 ? -26 : 20)} ${centre.y - 6} l 10 -4 l -2 9 Z`} fill="#ea580c" />}
                        {antler && <path d={`M ${centre.x + (pocket < 6 ? -30 : 24)} ${centre.y + 2} l 11 3 l -8 6 Z`} fill="#fb923c" />}
                        <circle cx={centre.x} cy={centre.y} r={pocketRadius} fill={style.fill} stroke={style.ring} strokeWidth="2" />
                        <circle cx={centre.x} cy={centre.y} r={pocketRadius} fill="#ffffff" opacity={(lit * 0.6).toFixed(2)} />
                        <text x={centre.x} y={centre.y - 1} textAnchor="middle" fontSize="8">{pocketEmojis[pocket]}</text>
                        <text x={centre.x} y={centre.y + 10} textAnchor="middle" fontSize="8.5" fontWeight="900" fill={style.text}>{fmt(multiplier)}</text>
                        {tallies[pocket] > 0 && volleySize > 0 && inPlay === 0 && <text x={centre.x} y={centre.y - pocketRadius - 5} textAnchor="middle" fontSize="9" fontWeight="800" fill="#92400e">{tallies[pocket]}</text>}
                      </g>
                    );
                  })}
                  {/* balls */}
                  {view.balls.filter((ball) => view.now >= ball.start).map((ball) => {
                    const { x, y } = positionAt(ball, view.now - ball.start);
                    return (
                      <g key={ball.id}>
                        <circle cx={x + 1.5} cy={y + 2.5} r={BALL_R} fill="#000" opacity="0.25" />
                        <circle cx={x} cy={y} r={BALL_R} fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.2" />
                        <circle cx={x - 2.2} cy={y - 2.4} r="2" fill="#ffffff" opacity="0.85" />
                      </g>
                    );
                  })}
                  {/* launcher drawer */}
                  <rect x={CX - 132} y={DRAWER_Y - 14} width={264} height={46} rx="10" fill="#f3e8d0" stroke="#92400e" strokeWidth="3" />
                  <rect x={CX - 78} y={DRAWER_Y - 6} width={156} height={22} rx="9" fill="#78350f" stroke="#451a03" strokeWidth="2" />
                  <circle cx={CX - 60} cy={DRAWER_Y + 5} r="3" fill="#fbbf24" opacity="0.7" />
                  <circle cx={CX + 60} cy={DRAWER_Y + 5} r="3" fill="#fbbf24" opacity="0.7" />
                  <rect x={CX - 118} y={DRAWER_Y + 22} width={236} height={12} rx="6" fill="#ea580c" stroke="#7c2d12" strokeWidth="2" />
                  <circle cx={CX + 148} cy={DRAWER_Y + 4} r="11" fill="#fdba74" stroke="#7c2d12" strokeWidth="2.5" />
                  {Array.from({ length: 6 }, (_, spoke) => {
                    const spokeAngle = (spoke * Math.PI) / 3;
                    return <line key={spoke} x1={CX + 148 - 8 * Math.cos(spokeAngle)} y1={DRAWER_Y + 4 - 8 * Math.sin(spokeAngle)} x2={CX + 148 + 8 * Math.cos(spokeAngle)} y2={DRAWER_Y + 4 + 8 * Math.sin(spokeAngle)} stroke="#7c2d12" strokeWidth="1.5" />;
                  })}
                  <rect x={CX + 40} y={DRAWER_Y - 10} width={62} height={14} rx="7" fill="#faf3e3" stroke="#b45309" strokeWidth="1.5" />
                  <text x={CX + 71} y={DRAWER_Y} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#7c2d12">{live ? `${Math.max(0, volleySize - fired)} left` : `${volleySize || 0} balls`}</text>
                  {inPlay > 0 && <circle cx={CX} cy={DRAWER_Y - 8} r={BALL_R} fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.2" opacity="0.9" />}
                </svg>
              </div>
              <div className="mx-auto mt-4 grid max-w-[470px] grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5"><p className="text-[10px] uppercase tracking-wider text-sky-100/55">Fired</p><p className="mt-0.5 text-lg font-bold text-sky-200">{fired}{volleySize > 0 ? `/${volleySize}` : ""}</p></div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5"><p className="text-[10px] uppercase tracking-wider text-sky-100/55">Returned</p><p className="mt-0.5 text-lg font-bold text-emerald-300">{returned.toFixed(2)}</p></div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5"><p className="text-[10px] uppercase tracking-wider text-sky-100/55">Session</p><p className={`mt-0.5 text-lg font-bold ${net > 0 ? "text-emerald-300" : net < 0 ? "text-rose-300" : "text-sky-200"}`}>{net > 0 ? "+" : ""}{net.toFixed(2)}</p></div>
              </div>
              {volleySize > 0 && (
                <div className="mx-auto mt-3 h-2 max-w-[470px] overflow-hidden rounded-full bg-slate-900"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-200 transition-all duration-200" style={{ width: `${Math.min(100, (fired / volleySize) * 100)}%` }} /></div>
              )}
              {history.length > 0 && (
                <div className="mx-auto mt-3 flex max-w-[470px] flex-wrap justify-center gap-1.5" aria-label="Recent pockets">
                  {history.map((entry, index) => <span key={entry.id} className={`rounded-md px-2 py-1 text-xs font-black ${entry.multiplier >= 4 ? "bg-amber-500 text-slate-950" : entry.multiplier >= 1 ? "bg-sky-600 text-white" : "bg-slate-700 text-sky-100/80"} ${index === 0 ? "ring-2 ring-white/70" : "opacity-80"}`}>{fmt(entry.multiplier)}</span>)}
                </div>
              )}
              <p className="mt-5 min-h-6 text-center text-sm font-semibold text-sky-100" aria-live="polite">{message}</p>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="pachinko-price" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Ball price</label>
                <div className="mt-2 flex items-center gap-2">
                  <input id="pachinko-price" type="number" min="0.1" step="0.1" max={MAX_BALL_PRICE} value={priceText.replace(",", ".") || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setPriceText(event.target.value)} className="w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none focus:border-sky-400" />
                  <span className="text-sm text-sky-100/65">moose bucks</span>
                </div>
                <p className="mt-2 text-xs text-sky-100/45">Whole cents from {MIN_BALL_PRICE.toFixed(2)} to {MAX_BALL_PRICE.toFixed(2)} per ball</p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[["10¢", "0.1"], ["1", "1"], ["10", "10"], ["Max", "100"]].map(([label, value]) => <button key={label} onClick={() => setPriceText(value)} className="rounded-lg border border-white/15 py-1.5 text-xs font-semibold text-sky-100/80 hover:bg-white/10">{label}</button>)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[10, 25, 50, 100].map((count) => (
                  <button key={count} onClick={() => void buyVolley(count)} disabled={live} className="rounded-xl bg-sky-400 px-3 py-3 text-sm font-bold text-[#071426] transition active:scale-95 hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50">Fire {count} · {volleyStake(count, ballPrice).toFixed(2)}</button>
                ))}
              </div>
              <p className="text-center text-xs text-sky-100/45">Ball price whole moose cents · volleys of 10 to 100</p>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Pocket ladder</p>
                <table className="mt-2 w-full text-sm">
                  <caption className="sr-only">Pocket payouts per ball</caption>
                  <thead><tr className="text-xs text-sky-100/45"><th scope="col" className="py-1 text-left font-semibold">Pocket</th><th scope="col" className="text-right font-semibold">Pays</th></tr></thead>
                  <tbody>
                    {[["🫎 Antler flag (side holes)", "16×"], ["🌲 Pine stand", "4×"], ["🌰 Acorn cache", "1.6×"], ["🍄 Fairy ring", "0.8×"], ["🌿 Moss tuft", "0.5×"], ["🕳️ Drain & rail stops", "0×"]].map(([name, pays]) => (
                      <tr key={name} className="border-t border-white/5 text-sky-100/70"><td className="py-1.5">{name}</td><td className="text-right">{pays}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4"><p className="text-xs font-bold uppercase tracking-wider text-sky-100/55">How it works</p><p className="mt-2 text-sm leading-6 text-sky-100/65">The drawer fires each ball around the rim; some sweep a whole lap before falling into the field. The two flag holes on the sides pay 16× when the ride ends in them, the lower arc pays small nibbles, and the drain plus rail stops swallow {(swallowFrequency() * 100).toFixed(1)}% of balls whole. Expected return is about {(returnToPlayerShare * 100).toFixed(1)}% — the machine is priced to be spammed cheaply, not beaten.</p></div>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
