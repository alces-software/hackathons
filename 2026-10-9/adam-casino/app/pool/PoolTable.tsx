"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import {
  POOL_HEIGHT,
  POOL_POCKETS,
  POOL_WIDTH,
  type PoolFrame,
  type PoolGame,
  type PoolShot,
} from "../../lib/pool8";

type Aim = { dx: number; dy: number };
type Point = { x: number; y: number };
type AnimatedBall = Point & { rollAngle: number; scale: number };
type PullGesture = { pointerId: number; start: Point; aim: Aim };

// Derived from the previous layout (balls were 2.3% of table width, pockets 6.4%).
// If lib/pool8 exports the real radii, swap these two constants for them.
const BALL_R = POOL_WIDTH * 0.0115;
const POCKET_R = POOL_WIDTH * 0.032;
const MIN_POWER = 0.12;
const MAX_PULL = POOL_WIDTH * 0.16;

const BALL_COLORS: Record<number, string> = {
  1: "#f2c010", 2: "#1d4fb8", 3: "#d6302b", 4: "#6b2f98",
  5: "#f07c12", 6: "#16854a", 7: "#7d1f2e", 8: "#15171c",
};
const colorFor = (n: number) => (n === 0 ? "#f8f6ee" : BALL_COLORS[n > 8 ? n - 8 : n]);

/** One ball, centred on (0,0) with radius BALL_R. Gradients live in the table's <defs>. */
function BallGlyph({ number, dim = false, rollAngle = 0 }: { number: number; dim?: boolean; rollAngle?: number }) {
  const color = colorFor(number);
  const striped = number > 8;
  return (
    <g opacity={dim ? 0.22 : 1}>
      <g clipPath="url(#ball-clip)">
        <circle r={BALL_R} fill={striped || number === 0 ? "#f8f6ee" : color} />
        {striped && <rect x={-BALL_R} y={-BALL_R * 0.58} width={BALL_R * 2} height={BALL_R * 1.16} fill={color} />}
        {number !== 0 && (
          <>
            <circle r={BALL_R * 0.47} fill="#fbfaf5" />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              y={BALL_R * 0.04}
              fontSize={BALL_R * (number > 9 ? 0.56 : 0.66)}
              fontWeight={800}
              fill="#14161b"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {number}
            </text>
          </>
        )}
        {number === 0 && (
          <circle cx={BALL_R * 0.52} r={BALL_R * 0.13} fill="#b94337" transform={`rotate(${rollAngle})`} />
        )}
        <circle r={BALL_R} fill="url(#ball-shade)" />
      </g>
      <circle r={BALL_R} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={0.6} />
    </g>
  );
}

function MiniBall({ number, dim }: { number: number; dim: boolean }) {
  return (
    <svg viewBox={`${-BALL_R} ${-BALL_R} ${BALL_R * 2} ${BALL_R * 2}`} className="h-6 w-6" aria-label={`Ball ${number}${dim ? " (potted)" : ""}`}>
      <BallGlyph number={number} dim={dim} />
    </svg>
  );
}

function PlayerCard({
  name,
  you,
  active,
  group,
  balls,
  eightLeft,
}: {
  name: string;
  you: boolean;
  active: boolean;
  group: "solids" | "stripes" | null;
  balls: { number: number; potted: boolean }[];
  eightLeft: boolean;
}) {
  const left = balls.filter((ball) => !ball.potted).length;
  return (
    <div className={`rounded-xl border p-3 transition ${active ? "border-emerald-300/60 bg-emerald-300/10 shadow-[0_0_0_3px_rgba(110,231,183,0.12)]" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-bold">{name}{you ? " (you)" : ""}</p>
        {active && <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />At the table</span>}
      </div>
      {group ? (
        <>
          <p className="mt-1 text-xs capitalize text-emerald-50/60">{group} · {left === 0 ? (eightLeft ? "sink the 8" : "done") : `${left} left`}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {balls.map((ball) => <MiniBall key={ball.number} number={ball.number} dim={ball.potted} />)}
            {left === 0 && eightLeft && <MiniBall number={8} dim={false} />}
          </div>
        </>
      ) : (
        <p className="mt-1 text-xs text-emerald-50/50">Open table — first legal pot picks a group</p>
      )}
    </div>
  );
}

export default function PoolTable({
  game,
  playerSeat,
  playerName,
  opponentName,
  canShoot,
  busy,
  frames,
  onShoot,
  onAnimationComplete,
}: {
  game: PoolGame;
  playerSeat: 0 | 1;
  playerName: string;
  opponentName: string;
  canShoot: boolean;
  busy: boolean;
  frames: PoolFrame[] | null;
  onShoot: (shot: PoolShot) => void;
  onAnimationComplete: () => void;
}) {
  const cueBall = game.balls.find((ball) => ball.number === 0)!;
  const [aim, setAim] = useState<Aim>({ dx: 1, dy: 0 });
  const [power, setPower] = useState(MIN_POWER);
  const [cuePlacement, setCuePlacement] = useState<Point | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  const [animation, setAnimation] = useState<{ frames: PoolFrame[]; positions: Map<number, AnimatedBall> } | null>(null);
  const [cueStrokeActive, setCueStrokeActive] = useState(false);
  const [cueStroke, setCueStroke] = useState<number | null>(null);
  const pullGesture = useRef<PullGesture | null>(null);
  const initialPositions = useMemo(
    () => new Map((frames?.[0]?.balls ?? []).map((ball) => [ball.number, { x: ball.x, y: ball.y, rollAngle: 0, scale: 1 }])),
    [frames],
  );
  const displayPositions = frames
    ? animation?.frames === frames ? animation.positions : initialPositions
    : null;

  useEffect(() => {
    if (!frames?.length) return;
    let raf = 0;
    const last = frames[frames.length - 1];
    const duration = Math.max(700, Math.min(2800, last.t * 520));
    const started = performance.now();
    const framePositions = frames.map((frame) => new Map(frame.balls.map((ball) => [ball.number, ball])));
    const pocketPositions = new Map<number, Point>();
    for (let i = 0; i < frames.length - 1; i += 1) {
      const current = framePositions[i];
      const next = framePositions[i + 1];
      for (const [number, ball] of current) {
        if (next.has(number)) continue;
        const pocket = POOL_POCKETS.reduce((nearest, candidate) =>
          Math.hypot(candidate.x - ball.x, candidate.y - ball.y) <
            Math.hypot(nearest.x - ball.x, nearest.y - ball.y) ? candidate : nearest,
        );
        pocketPositions.set(number, pocket);
      }
    }
    const rollAngles: Map<number, number>[] = [
      new Map(frames[0].balls.map((ball) => [ball.number, 0])),
    ];
    for (let i = 0; i < frames.length - 1; i += 1) {
      const current = framePositions[i];
      const next = framePositions[i + 1];
      const angles = new Map(rollAngles[i]);
      for (const [number, position] of current) {
        const nextPosition = next.get(number);
        if (!nextPosition) continue;
        const distance = Math.hypot(nextPosition.x - position.x, nextPosition.y - position.y);
        angles.set(number, (angles.get(number) ?? 0) + distance / BALL_R * (180 / Math.PI));
      }
      rollAngles.push(angles);
    }
    const animate = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const time = progress * last.t;
      let index = 0;
      while (index < frames.length - 2 && frames[index + 1].t < time) index += 1;
      const from = frames[index];
      const to = frames[index + 1];
      const span = to.t - from.t;
      const segmentProgress = span > 0 ? Math.min(1, Math.max(0, (time - from.t) / span)) : 1;
      const nextPositions = framePositions[index + 1];
      const nextAngles = rollAngles[index + 1];
      const positions = new Map<number, AnimatedBall>(from.balls.map((ball) => {
        const destination = nextPositions.get(ball.number);
        if (!destination) {
          const pocket = pocketPositions.get(ball.number);
          if (!pocket) return [ball.number, { x: ball.x, y: ball.y, rollAngle: rollAngles[index].get(ball.number) ?? 0, scale: 1 }];
          return [ball.number, {
            x: ball.x + (pocket.x - ball.x) * segmentProgress,
            y: ball.y + (pocket.y - ball.y) * segmentProgress,
            rollAngle: rollAngles[index].get(ball.number) ?? 0,
            scale: 1 - segmentProgress,
          }];
        }
        return [ball.number, {
          x: ball.x + (destination.x - ball.x) * segmentProgress,
          y: ball.y + (destination.y - ball.y) * segmentProgress,
          rollAngle: (rollAngles[index].get(ball.number) ?? 0) +
            ((nextAngles.get(ball.number) ?? 0) - (rollAngles[index].get(ball.number) ?? 0)) * segmentProgress,
          scale: 1,
        }];
      }));
      setAnimation({ frames, positions });
      if (progress < 1) raf = requestAnimationFrame(animate);
      else onAnimationComplete();
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [frames, onAnimationComplete]);

  useEffect(() => {
    if (!cueStrokeActive) return;
    const started = performance.now();
    let raf = 0;
    const animateStroke = (now: number) => {
      const progress = Math.min(1, (now - started) / 130);
      setCueStroke(progress);
      if (progress < 1) raf = requestAnimationFrame(animateStroke);
      else {
        setCueStroke(null);
        setCueStrokeActive(false);
      }
    };
    raf = requestAnimationFrame(animateStroke);
    return () => cancelAnimationFrame(raf);
  }, [cueStrokeActive]);

  const cuePosition: Point | null = (game.ballInHand ? cuePlacement : null) ?? displayPositions?.get(0) ?? (cueBall.potted ? null : cueBall);
  const aiming = canShoot && !busy && (!game.ballInHand || !!cuePlacement) && !!cuePosition;

  // Aim line, ghost ball and object-ball direction
  const guide = useMemo(() => {
    if (!cuePosition) return null;
    const magnitude = Math.hypot(aim.dx, aim.dy) || 1;
    const dx = aim.dx / magnitude;
    const dy = aim.dy / magnitude;
    const wall = Math.min(
      dx > 0 ? (POOL_WIDTH - BALL_R - cuePosition.x) / dx : dx < 0 ? (BALL_R - cuePosition.x) / dx : Infinity,
      dy > 0 ? (POOL_HEIGHT - BALL_R - cuePosition.y) / dy : dy < 0 ? (BALL_R - cuePosition.y) / dy : Infinity,
    );
    let hit = Infinity;
    let target: Point | null = null;
    for (const ball of game.balls) {
      if (ball.potted || ball.number === 0) continue;
      const fx = ball.x - cuePosition.x;
      const fy = ball.y - cuePosition.y;
      const along = fx * dx + fy * dy;
      if (along <= 0) continue;
      const perp2 = fx * fx + fy * fy - along * along;
      const reach = (BALL_R * 2) ** 2;
      if (perp2 >= reach) continue;
      const t = along - Math.sqrt(reach - perp2);
      if (t > 0 && t < hit) { hit = t; target = ball; }
    }
    const length = Math.max(0, Math.min(wall, hit));
    const end = { x: cuePosition.x + dx * length, y: cuePosition.y + dy * length };
    let object: { from: Point; to: Point } | null = null;
    if (target && hit <= wall) {
      const ox = target.x - end.x;
      const oy = target.y - end.y;
      const om = Math.hypot(ox, oy) || 1;
      object = { from: { x: target.x, y: target.y }, to: { x: target.x + (ox / om) * BALL_R * 6, y: target.y + (oy / om) * BALL_R * 6 } };
    }
    return { dx, dy, end, ghost: target && hit <= wall, object };
  }, [aim, cuePosition, game.balls]);

  function toTable(event: { clientX: number; clientY: number; currentTarget: HTMLElement }): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * POOL_WIDTH,
      y: (event.clientY - rect.top) / rect.height * POOL_HEIGHT,
    };
  }

  function onMove(event: ReactPointerEvent<HTMLDivElement>) {
    if ((!pullGesture.current && event.pointerType !== "mouse") || !canShoot || busy) return;
    const point = toTable(event);
    if (pullGesture.current) {
      const gesture = pullGesture.current;
      const magnitude = Math.hypot(gesture.aim.dx, gesture.aim.dy) || 1;
      const direction = { x: gesture.aim.dx / magnitude, y: gesture.aim.dy / magnitude };
      const movement = { x: point.x - gesture.start.x, y: point.y - gesture.start.y };
      const pulled = Math.min(MAX_PULL, Math.max(0, -(movement.x * direction.x + movement.y * direction.y)));
      setPower(MIN_POWER + (pulled / MAX_PULL) * (1 - MIN_POWER));
    } else if (game.ballInHand) {
      setHover(point);
      if (cuePlacement) setAim({ dx: point.x - cuePlacement.x, dy: point.y - cuePlacement.y });
    } else if (cuePosition) {
      const magnitude = Math.hypot(aim.dx, aim.dy) || 1;
      const direction = { x: aim.dx / magnitude, y: aim.dy / magnitude };
      const offset = { x: point.x - cuePosition.x, y: point.y - cuePosition.y };
      const alongCue = offset.x * direction.x + offset.y * direction.y;
      const acrossCue = Math.abs(offset.x * direction.y - offset.y * direction.x);
      if (alongCue < -BALL_R && alongCue > -(pull + cueLength) && acrossCue < BALL_R * 1.4) return;
      setAim({ dx: point.x - cuePosition.x, dy: point.y - cuePosition.y });
    }
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canShoot || busy) return;
    const point = toTable(event);
    if (game.ballInHand && !cuePlacement) {
      setCuePlacement(point);
      return;
    }
    const origin = game.ballInHand ? cuePlacement : cuePosition;
    if (!origin) return;
    const grabbingCue = event.target instanceof Element && !!event.target.closest("[data-pool-cue]");
    const direction = { dx: point.x - origin.x, dy: point.y - origin.y };
    const nextAim = grabbingCue || Math.hypot(direction.dx, direction.dy) <= BALL_R ? aim : direction;
    setAim(nextAim);
    pullGesture.current = { pointerId: event.pointerId, start: point, aim: nextAim };
    setPower(MIN_POWER);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = pullGesture.current;
    if (!gesture || gesture.pointerId !== event.pointerId || !canShoot || busy) return;
    const point = toTable(event);
    const magnitude = Math.hypot(gesture.aim.dx, gesture.aim.dy) || 1;
    const direction = { x: gesture.aim.dx / magnitude, y: gesture.aim.dy / magnitude };
    const movement = { x: point.x - gesture.start.x, y: point.y - gesture.start.y };
    const pulled = Math.min(MAX_PULL, Math.max(0, -(movement.x * direction.x + movement.y * direction.y)));
    const shotPower = MIN_POWER + (pulled / MAX_PULL) * (1 - MIN_POWER);
    pullGesture.current = null;
    setPower(shotPower);
    setCueStroke(0);
    setCueStrokeActive(true);
    onShoot({ ...gesture.aim, power: shotPower, ...(game.ballInHand && cuePlacement ? { cue: cuePlacement } : {}) });
    setCuePlacement(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (pullGesture.current?.pointerId !== event.pointerId) return;
    pullGesture.current = null;
    setPower(MIN_POWER);
  }

  function shootWithKeyboard(event: ReactKeyboardEvent<HTMLDivElement>) {
    if ((event.key !== "Enter" && event.key !== " ") || !canShoot || busy || (game.ballInHand && !cuePlacement) || !cuePosition) return;
    event.preventDefault();
    onShoot({ ...aim, power, ...(game.ballInHand && cuePlacement ? { cue: cuePlacement } : {}) });
    setCuePlacement(null);
  }

  function adjustAim(degrees: number) {
    const angle = Math.atan2(aim.dy, aim.dx) + degrees * Math.PI / 180;
    setAim({ dx: Math.cos(angle), dy: Math.sin(angle) });
  }

  const seatBalls = (seat: 0 | 1) => {
    const group = game.groups[seat];
    if (!group) return [];
    return game.balls
      .filter((ball) => (group === "solids" ? ball.number >= 1 && ball.number <= 7 : ball.number >= 9))
      .sort((a, b) => a.number - b.number)
      .map((ball) => ({ number: ball.number, potted: ball.potted }));
  };
  const eight = game.balls.find((ball) => ball.number === 8);
  const opponentSeat = playerSeat === 0 ? 1 : 0;
  const stateLabel = game.winner !== null ? "Game over" : game.ballInHand ? "Ball in hand" : canShoot ? "Your shot" : "Opponent's shot";
  const cueAngle = guide ? (Math.atan2(guide.dy, guide.dx) * 180) / Math.PI : 0;
  const pull = BALL_R * 1.05 + ((power - MIN_POWER) / (1 - MIN_POWER)) * MAX_PULL;
  const cuePull = cueStroke === null ? pull : BALL_R * 1.05 + (pull - BALL_R * 1.05) * (1 - cueStroke);
  const cueLength = POOL_WIDTH * 0.4;
  const showPlacement = game.ballInHand && canShoot && !busy;
  const placementPoint = cuePlacement ?? (showPlacement ? hover : null);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div>
        <div className="rounded-[1.6rem] bg-[linear-gradient(135deg,#8a5230,#5a2f18_40%,#7a4526_60%,#4a2512)] p-3 shadow-[0_22px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-[18px]">
        <div className="relative rounded-[0.9rem] bg-[#0a5a3a] p-[2.5%]">
          {/* rail trim + diamonds */}
          <div className="pointer-events-none absolute inset-0 rounded-[0.9rem] shadow-[inset_0_0_0_2px_rgba(214,170,98,0.55),inset_0_0_26px_rgba(0,0,0,0.5)]" />
          {[12.5, 25, 37.5, 62.5, 75, 87.5].map((left) => (
            <span key={`d${left}`}>
              <span className="pointer-events-none absolute -top-[9px] hidden h-1.5 w-1.5 rotate-45 bg-amber-100/80 sm:block" style={{ left: `${left}%` }} />
              <span className="pointer-events-none absolute -bottom-[9px] hidden h-1.5 w-1.5 rotate-45 bg-amber-100/80 sm:block" style={{ left: `${left}%` }} />
            </span>
          ))}
          {[25, 50, 75].map((top) => (
            <span key={`s${top}`}>
              <span className="pointer-events-none absolute -left-[9px] hidden h-1.5 w-1.5 rotate-45 bg-amber-100/80 sm:block" style={{ top: `${top}%` }} />
              <span className="pointer-events-none absolute -right-[9px] hidden h-1.5 w-1.5 rotate-45 bg-amber-100/80 sm:block" style={{ top: `${top}%` }} />
            </span>
          ))}

          <div
            className={`relative aspect-[9/5] overflow-hidden rounded-lg ${canShoot && !busy ? "cursor-crosshair" : "cursor-default"}`}
            onPointerDown={onPointerDown}
            onPointerMove={onMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onPointerLeave={() => { if (!pullGesture.current) setHover(null); }}
            onKeyDown={shootWithKeyboard}
            style={{ touchAction: "none" }}
            role="button"
            tabIndex={0}
            aria-label={game.ballInHand ? "Choose a clear cue-ball placement" : "Aim by pointing, then pull back and release to shoot"}
          >
            <svg viewBox={`0 0 ${POOL_WIDTH} ${POOL_HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full select-none">
              <defs>
                <radialGradient id="felt" cx="50%" cy="46%" r="75%">
                  <stop offset="0" stopColor="#1f8a5b" />
                  <stop offset="0.65" stopColor="#146b46" />
                  <stop offset="1" stopColor="#0a4a30" />
                </radialGradient>
                <filter id="cloth" x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <radialGradient id="pocket" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#000" />
                  <stop offset="0.72" stopColor="#05090c" />
                  <stop offset="1" stopColor="#1b2a2c" />
                </radialGradient>
                <radialGradient id="ball-shade" cx="0.36" cy="0.3" r="0.85">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
                  <stop offset="0.22" stopColor="#fff" stopOpacity="0.12" />
                  <stop offset="0.6" stopColor="#000" stopOpacity="0" />
                  <stop offset="1" stopColor="#000" stopOpacity="0.5" />
                </radialGradient>
                <clipPath id="ball-clip"><circle r={BALL_R} /></clipPath>
                <filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={BALL_R * 0.28} /></filter>
                <linearGradient id="cue-wood" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#24150c" />
                  <stop offset="0.38" stopColor="#3a2113" />
                  <stop offset="0.64" stopColor="#d7ae78" />
                  <stop offset="0.95" stopColor="#ecd9b0" />
                  <stop offset="0.955" stopColor="#f3efe2" />
                  <stop offset="0.985" stopColor="#f3efe2" />
                  <stop offset="1" stopColor="#4f9bd0" />
                </linearGradient>
              </defs>

              <rect width={POOL_WIDTH} height={POOL_HEIGHT} fill="url(#felt)" />
              <rect width={POOL_WIDTH} height={POOL_HEIGHT} filter="url(#cloth)" opacity="0.09" />
              {/* head string and spots */}
              <line x1={POOL_WIDTH * 0.25} y1={0} x2={POOL_WIDTH * 0.25} y2={POOL_HEIGHT} stroke="rgba(255,255,255,.10)" strokeWidth="1.2" />
              <circle cx={POOL_WIDTH * 0.25} cy={POOL_HEIGHT / 2} r="2.4" fill="rgba(255,255,255,.25)" />
              <circle cx={POOL_WIDTH * 0.75} cy={POOL_HEIGHT / 2} r="2.4" fill="rgba(255,255,255,.25)" />

              {POOL_POCKETS.map((pocket, index) => (
                <g key={index}>
                  <circle cx={pocket.x} cy={pocket.y} r={POCKET_R * 1.12} fill="#2a1a0e" />
                  <circle cx={pocket.x} cy={pocket.y} r={POCKET_R * 1.12} fill="none" stroke="rgba(214,170,98,.5)" strokeWidth="1.6" />
                  <circle cx={pocket.x} cy={pocket.y} r={POCKET_R} fill="url(#pocket)" />
                </g>
              ))}

              {/* aim guide */}
              {aiming && guide && cuePosition && (
                <g pointerEvents="none">
                  <line x1={cuePosition.x} y1={cuePosition.y} x2={guide.end.x} y2={guide.end.y} stroke="rgba(255,255,255,.7)" strokeWidth="1.4" strokeDasharray="6 6" />
                  {guide.ghost ? (
                    <circle cx={guide.end.x} cy={guide.end.y} r={BALL_R} fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.85)" strokeWidth="1.2" />
                  ) : (
                    <circle cx={guide.end.x} cy={guide.end.y} r="3" fill="rgba(255,255,255,.7)" />
                  )}
                  {guide.object && (
                    <line x1={guide.object.from.x} y1={guide.object.from.y} x2={guide.object.to.x} y2={guide.object.to.y} stroke="rgba(252,211,77,.85)" strokeWidth="1.6" strokeLinecap="round" />
                  )}
                </g>
              )}

              {/* shadows */}
              {game.balls.map((ball) => {
                const position = displayPositions?.get(ball.number);
                if (ball.potted && !position) return null;
                if (ball.number === 0 && game.ballInHand && cuePlacement) return null;
                const current = position ?? ball;
                return <ellipse key={`s${ball.number}`} cx={current.x + BALL_R * 0.22} cy={current.y + BALL_R * 0.38} rx={BALL_R * 1.02 * (position?.scale ?? 1)} ry={BALL_R * 0.95 * (position?.scale ?? 1)} fill="rgba(0,0,0,.5)" filter="url(#soft)" />;
              })}

              {/* balls */}
              {game.balls.map((ball) => {
                const position = displayPositions?.get(ball.number);
                if (ball.potted && !position) return null;
                if (ball.number === 0 && game.ballInHand && cuePlacement) return null;
                const current = position ?? ball;
                return (
                  <g key={ball.number} transform={`translate(${current.x} ${current.y}) scale(${position?.scale ?? 1})`}>
                    <BallGlyph number={ball.number} rollAngle={position?.rollAngle ?? 0} />
                  </g>
                );
              })}

              {/* ball in hand */}
              {placementPoint && (
                <g transform={`translate(${placementPoint.x} ${placementPoint.y})`} opacity={cuePlacement ? 1 : 0.55} pointerEvents="none">
                  <circle r={BALL_R * 1.5} fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="1.2" strokeDasharray="3 3" />
                  <BallGlyph number={0} />
                </g>
              )}

              {/* cue stick */}
              {(aiming || cueStrokeActive) && guide && cuePosition && (
                <g transform={`translate(${cuePosition.x} ${cuePosition.y}) rotate(${cueAngle})`}>
                  <path data-pool-cue d={`M ${-pull} 0 L ${-pull - cueLength} 0`} fill="none" stroke="transparent" strokeWidth={BALL_R * 2.4} pointerEvents="stroke" />
                  <path d={`M ${-cuePull} ${-BALL_R * 0.3} L ${-cuePull - cueLength} ${-BALL_R * 0.62} L ${-cuePull - cueLength} ${BALL_R * 0.62} L ${-cuePull} ${BALL_R * 0.3} Z`} fill="rgba(0,0,0,.35)" transform={`translate(0 ${BALL_R * 0.9})`} filter="url(#soft)" pointerEvents="none" />
                  <path d={`M ${-cuePull} ${-BALL_R * 0.3} L ${-cuePull - cueLength} ${-BALL_R * 0.62} L ${-cuePull - cueLength} ${BALL_R * 0.62} L ${-cuePull} ${BALL_R * 0.3} Z`} fill="url(#cue-wood)" pointerEvents="none" />
                </g>
              )}
            </svg>
            {/* cushion vignette + overhead light */}
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_46px_rgba(0,0,0,0.5)]" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,255,255,0.10),transparent_60%)]" />
          </div>
        </div>
        </div>
      </div>

      <aside className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-200/70">{stateLabel}</p>
          <p className="mt-1 font-serif text-lg font-bold">
            {game.winner !== null
              ? game.winner === playerSeat
                ? playerName === "You" ? "You win!" : `${playerName} wins!`
                : opponentName === "You" ? "You win!" : `${opponentName} wins!`
              : game.turn === playerSeat ? playerName : opponentName}
          </p>
          <p className="mt-1 text-sm leading-5 text-emerald-50/60">{game.message}</p>
        </div>

        <PlayerCard
          name={playerName}
          you
          active={game.winner === null && game.turn === playerSeat}
          group={game.groups[playerSeat]}
          balls={seatBalls(playerSeat)}
          eightLeft={!!eight && !eight.potted}
        />
        <PlayerCard
          name={opponentName}
          you={false}
          active={game.winner === null && game.turn === opponentSeat}
          group={game.groups[opponentSeat]}
          balls={seatBalls(opponentSeat)}
          eightLeft={!!eight && !eight.potted}
        />

        {canShoot && game.winner === null && (
          <>
            {(!game.ballInHand || !!cuePlacement) && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">Fine aim · 1°</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => adjustAim(-1)} disabled={busy} aria-label="Aim 1 degree left" className="h-9 w-9 rounded-lg border border-white/15 bg-white/5 text-lg font-bold hover:bg-white/10 disabled:opacity-50">−</button>
                  <span className="w-14 text-center font-mono text-sm text-emerald-100">{((Math.round(Math.atan2(aim.dy, aim.dx) * 180 / Math.PI) + 360) % 360)}°</span>
                  <button type="button" onClick={() => adjustAim(1)} disabled={busy} aria-label="Aim 1 degree right" className="h-9 w-9 rounded-lg border border-white/15 bg-white/5 text-lg font-bold hover:bg-white/10 disabled:opacity-50">+</button>
                </div>
              </div>
            )}
            <div>
              <div className="flex items-baseline justify-between text-xs font-bold uppercase tracking-wider text-emerald-100/65">
                <span>Pull-back power</span>
                <span className="font-mono text-sm normal-case text-emerald-100">{Math.round(power * 100)}%</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-amber-300 to-rose-400 transition-[width] duration-100" style={{ width: `${power * 100}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-emerald-50/45">Pull the cue backward farther for a stronger shot.</p>
            </div>
            {game.ballInHand
              ? <p className="text-xs text-amber-200">{cuePlacement ? "Cue ball placed. Tap or point in the direction you want to shoot." : "Tap a clear spot on the felt to place the cue ball."}</p>
              : <p className="text-xs text-emerald-50/50">Point at a target, grab the cue stick, pull it backward, then release to shoot. Pull farther for more power. Fine-tune with the 1° controls.</p>}
            {game.ballInHand && cuePlacement && (
              <button type="button" onClick={() => setCuePlacement(null)} className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/80 hover:bg-white/10">
                Move cue ball
              </button>
            )}
            {!game.ballInHand && <p className="rounded-xl bg-emerald-300 px-4 py-3 text-center text-sm font-black text-[#071426]">Pull back and release to shoot</p>}
          </>
        )}
        {game.winner !== null && <p className="text-xs text-emerald-100/50">Winner takes the match.</p>}
      </aside>
    </div>
  );
}