export const POOL_WIDTH = 900;
export const POOL_HEIGHT = 500;
export const POOL_BALL_RADIUS = 10;
export const POOL_MAX_STAKE = 100;
export const POOL_POCKETS = [
  { x: 0, y: 0 },
  { x: POOL_WIDTH / 2, y: 0 },
  { x: POOL_WIDTH, y: 0 },
  { x: 0, y: POOL_HEIGHT },
  { x: POOL_WIDTH / 2, y: POOL_HEIGHT },
  { x: POOL_WIDTH, y: POOL_HEIGHT },
] as const;

export type PoolGroup = "solids" | "stripes";
export type PoolBall = { number: number; x: number; y: number; vx: number; vy: number; potted: boolean };
export type PoolShot = { dx: number; dy: number; power: number; cue?: { x: number; y: number } };
export type PoolFrame = { t: number; balls: { number: number; x: number; y: number }[] };
export type PoolGame = {
  balls: PoolBall[];
  turn: 0 | 1;
  groups: [PoolGroup | null, PoolGroup | null];
  ballInHand: boolean;
  winner: 0 | 1 | null;
  shots: number;
  message: string;
};
export type PoolShotResult = {
  game: PoolGame;
  frames: PoolFrame[];
  foul: boolean;
  potted: number[];
  firstContact: number | null;
  scratched: boolean;
};

const POCKET_RADIUS = 29;
const POCKET_CAPTURE_RADIUS = POCKET_RADIUS + POOL_BALL_RADIUS;
const BALL_DIAMETER = POOL_BALL_RADIUS * 2;
const FIXED_STEP = 1 / 120;
const MAX_STEPS = 2400;
const FRICTION = 0.988;
const STOP_SPEED = 7;
const RACK_SPACING = BALL_DIAMETER * 1.02;
const MAX_POWER = 1;

const groupOf = (number: number): PoolGroup | null => number === 0 || number === 8 ? null : number < 8 ? "solids" : "stripes";

export function createPoolGame(): PoolGame {
  const balls: PoolBall[] = [
    { number: 0, x: POOL_WIDTH * 0.27, y: POOL_HEIGHT / 2, vx: 0, vy: 0, potted: false },
  ];
  const apexX = POOL_WIDTH * 0.66;
  const centerY = POOL_HEIGHT / 2;
  const rackNumbers = [[1], [9, 2], [3, 8, 10], [11, 4, 12, 5], [6, 13, 7, 14, 15]];
  for (let row = 0; row < 5; row += 1) {
    for (let offset = 0; offset <= row; offset += 1) {
      balls.push({
        number: rackNumbers[row][offset],
        x: apexX + row * RACK_SPACING * Math.sqrt(3) / 2,
        y: centerY + (offset - row / 2) * RACK_SPACING,
        vx: 0,
        vy: 0,
        potted: false,
      });
    }
  }
  return {
    balls,
    turn: 0,
    groups: [null, null],
    ballInHand: false,
    winner: null,
    shots: 0,
    message: "Player 1 breaks. Aim, set your power, and shoot.",
  };
}

function isPocketed(x: number, y: number) {
  return POOL_POCKETS.some((pocket) =>
    Math.hypot(x - pocket.x, y - pocket.y) <= POCKET_CAPTURE_RADIUS,
  );
}

function crossesPocket(fromX: number, fromY: number, toX: number, toY: number) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const lengthSquared = dx * dx + dy * dy;
  return POOL_POCKETS.some((pocket) => {
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((pocket.x - fromX) * dx + (pocket.y - fromY) * dy) / lengthSquared));
    const nearestX = fromX + projection * dx;
    const nearestY = fromY + projection * dy;
    return Math.hypot(nearestX - pocket.x, nearestY - pocket.y) <= POCKET_CAPTURE_RADIUS;
  });
}

function validCuePlacement(game: PoolGame, cue: PoolBall, placement: { x: number; y: number }) {
  if (!Number.isFinite(placement.x) || !Number.isFinite(placement.y)) return false;
  if (placement.x < POOL_BALL_RADIUS || placement.x > POOL_WIDTH - POOL_BALL_RADIUS ||
      placement.y < POOL_BALL_RADIUS || placement.y > POOL_HEIGHT - POOL_BALL_RADIUS ||
      isPocketed(placement.x, placement.y)) return false;
  return game.balls.every((ball) => ball.number === cue.number || ball.potted ||
    Math.hypot(ball.x - placement.x, ball.y - placement.y) >= BALL_DIAMETER);
}

function simulateShot(balls: PoolBall[]): { frames: PoolFrame[]; potted: number[]; firstContact: number | null; scratched: boolean; railAfterContact: boolean } {
  const frames: PoolFrame[] = [];
  const potted: number[] = [];
  let firstContact: number | null = null;
  let scratched = false;
  let railAfterContact = false;
  let step = 0;

  const record = (t: number) => frames.push({
    t,
    balls: balls.filter((ball) => !ball.potted).map(({ number, x, y }) => ({ number, x, y })),
  });
  record(0);

  for (; step < MAX_STEPS; step += 1) {
    const active = balls.filter((ball) => !ball.potted);
    if (active.every((ball) => Math.hypot(ball.vx, ball.vy) < STOP_SPEED)) break;

    for (const ball of active) {
      const previousX = ball.x;
      const previousY = ball.y;
      ball.x += ball.vx * FIXED_STEP;
      ball.y += ball.vy * FIXED_STEP;
      if (crossesPocket(previousX, previousY, ball.x, ball.y)) {
        ball.potted = true;
        ball.vx = 0;
        ball.vy = 0;
        if (ball.number === 0) scratched = true;
        else potted.push(ball.number);
        continue;
      }

      const nearTopPocket = ball.x < POCKET_RADIUS + POOL_BALL_RADIUS ||
        ball.x > POOL_WIDTH - POCKET_RADIUS - POOL_BALL_RADIUS ||
        Math.abs(ball.x - POOL_WIDTH / 2) < POCKET_RADIUS + POOL_BALL_RADIUS;
      const nearSidePocket = ball.y < POCKET_RADIUS + POOL_BALL_RADIUS ||
        ball.y > POOL_HEIGHT - POCKET_RADIUS - POOL_BALL_RADIUS;
      if (ball.x < POOL_BALL_RADIUS && !nearSidePocket) {
        ball.x = POOL_BALL_RADIUS;
        ball.vx = Math.abs(ball.vx);
        if (firstContact !== null) railAfterContact = true;
      } else if (ball.x > POOL_WIDTH - POOL_BALL_RADIUS && !nearSidePocket) {
        ball.x = POOL_WIDTH - POOL_BALL_RADIUS;
        ball.vx = -Math.abs(ball.vx);
        if (firstContact !== null) railAfterContact = true;
      }
      if (ball.y < POOL_BALL_RADIUS && !nearTopPocket) {
        ball.y = POOL_BALL_RADIUS;
        ball.vy = Math.abs(ball.vy);
        if (firstContact !== null) railAfterContact = true;
      } else if (ball.y > POOL_HEIGHT - POOL_BALL_RADIUS &&
        !nearTopPocket) {
        ball.y = POOL_HEIGHT - POOL_BALL_RADIUS;
        ball.vy = -Math.abs(ball.vy);
        if (firstContact !== null) railAfterContact = true;
      }
    }

    for (let i = 0; i < active.length; i += 1) {
      const a = active[i];
      if (a.potted) continue;
      for (let j = i + 1; j < active.length; j += 1) {
        const b = active[j];
        if (b.potted) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        if (distance === 0 || distance >= BALL_DIAMETER) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = BALL_DIAMETER - distance;
        a.x -= nx * overlap / 2;
        a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2;
        b.y += ny * overlap / 2;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) {
          a.vx += relative * nx;
          a.vy += relative * ny;
          b.vx -= relative * nx;
          b.vy -= relative * ny;
          if (firstContact === null && (a.number === 0 || b.number === 0)) {
            firstContact = a.number === 0 ? b.number : a.number;
          }
        }
      }
    }

    for (const ball of active) {
      if (ball.potted) continue;
      ball.vx *= FRICTION;
      ball.vy *= FRICTION;
      if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED) {
        ball.vx = 0;
        ball.vy = 0;
      }
    }
    if (step % 8 === 7) record((step + 1) * FIXED_STEP);
  }
  for (const ball of balls) {
    if (Math.hypot(ball.vx, ball.vy) < STOP_SPEED || step >= MAX_STEPS) {
      ball.vx = 0;
      ball.vy = 0;
    }
  }
  record((step + 1) * FIXED_STEP);
  return { frames, potted, firstContact, scratched, railAfterContact };
}

function countGroup(balls: PoolBall[], group: PoolGroup) {
  return balls.filter((ball) => !ball.potted && groupOf(ball.number) === group).length;
}

function respotEightBall(balls: PoolBall[]) {
  const eight = balls.find((ball) => ball.number === 8);
  if (!eight) return;
  eight.potted = false;
  eight.vx = 0;
  eight.vy = 0;
  const candidates = [
    { x: POOL_WIDTH * 0.7, y: POOL_HEIGHT / 2 },
    ...Array.from({ length: 20 }, (_, i) => ({ x: POOL_WIDTH * 0.7 + i * BALL_DIAMETER, y: POOL_HEIGHT / 2 })),
  ];
  const spot = candidates.find(({ x, y }) => balls.every((ball) => ball.number === 8 || ball.potted || Math.hypot(ball.x - x, ball.y - y) >= BALL_DIAMETER));
  if (spot) {
    eight.x = spot.x;
    eight.y = spot.y;
  }
}

export function shootPoolBall(game: PoolGame, shooter: 0 | 1, shot: PoolShot): PoolShotResult {
  if (game.winner !== null) throw new Error("This pool game is already over.");
  if (game.turn !== shooter) throw new Error("It is not your turn.");
  if (!Number.isFinite(shot.dx) || !Number.isFinite(shot.dy) || !Number.isFinite(shot.power) ||
      shot.power < 0.12 || shot.power > MAX_POWER || !Number.isFinite(Math.hypot(shot.dx, shot.dy)) ||
      Math.hypot(shot.dx, shot.dy) < 0.001) {
    throw new Error("Choose a valid aim and shot power.");
  }

  const next: PoolGame = {
    ...game,
    balls: game.balls.map((ball) => ({ ...ball })),
    groups: [...game.groups],
    shots: game.shots + 1,
  };
  const cue = next.balls.find((ball) => ball.number === 0);
  if (!cue) throw new Error("The cue ball is missing.");
  if (game.ballInHand) {
    if (!shot.cue || !validCuePlacement(game, cue, shot.cue)) throw new Error("Place the cue ball in a clear spot on the table.");
    cue.x = shot.cue.x;
    cue.y = shot.cue.y;
    cue.potted = false;
  } else if (shot.cue) {
    throw new Error("The cue ball can only be placed after a foul.");
  }
  next.ballInHand = false;
  const magnitude = Math.hypot(shot.dx, shot.dy);
  cue.vx = shot.dx / magnitude * 1500 * shot.power;
  cue.vy = shot.dy / magnitude * 1500 * shot.power;

  const wasBreak = game.shots === 0;
  const shooterGroupBefore = game.groups[shooter];
  const opponent = (1 - shooter) as 0 | 1;
  const simulation = simulateShot(next.balls);
  const eightPotted = simulation.potted.includes(8);
  let groups = next.groups;

  const wrongTarget = shooterGroupBefore !== null && simulation.firstContact !== null &&
    (simulation.firstContact === 8
      ? countGroup(game.balls, shooterGroupBefore) > 0
      : groupOf(simulation.firstContact) !== shooterGroupBefore);
  const hitEightOnOpenTable = shooterGroupBefore === null && simulation.firstContact === 8 &&
    next.balls.some((ball) => !ball.potted && ball.number !== 0 && ball.number !== 8);
  const noContact = simulation.firstContact === null;
  const noRailOrPot = simulation.potted.length === 0 && !simulation.railAfterContact;
  const foul = simulation.scratched || noContact || wrongTarget || hitEightOnOpenTable || noRailOrPot;

  if (eightPotted && wasBreak) {
    respotEightBall(next.balls);
  }

  if (!wasBreak && groups[0] === null && !foul) {
    const firstGroup = simulation.potted.map(groupOf).find((group): group is PoolGroup => group !== null);
    if (firstGroup) {
      const updated: [PoolGroup | null, PoolGroup | null] = [...groups];
      updated[shooter] = firstGroup;
      updated[opponent] = firstGroup === "solids" ? "stripes" : "solids";
      groups = updated;
    }
  }
  next.groups = groups;

  if (eightPotted && !wasBreak) {
    const assignedGroup = groups[shooter];
    const legallyCleared = shooterGroupBefore !== null && assignedGroup !== null &&
      countGroup(next.balls, assignedGroup) === 0 &&
      (countGroup(game.balls, assignedGroup) === 0 ||
        simulation.potted.some((number) => groupOf(number) === assignedGroup));
    next.winner = !foul && legallyCleared ? shooter : opponent;
  }

  if (next.winner === null) {
    const ownGroup = groups[shooter];
    const pottedOwn = wasBreak
      ? simulation.potted.some((number) => number !== 8)
      : ownGroup !== null && simulation.potted.some((number) => groupOf(number) === ownGroup);
    next.turn = !foul && pottedOwn ? shooter : opponent;
    next.ballInHand = foul;
  }
  const message = next.winner !== null
    ? next.winner === shooter ? "You legally pocketed the 8 ball and won!" : "The 8 ball was pocketed illegally. You lose."
    : wasBreak && eightPotted
      ? "The 8 ball was respotted after the break. Your opponent is up."
      : foul
        ? simulation.scratched
          ? "Foul — the cue ball was pocketed. Your opponent gets ball in hand."
          : noContact
            ? "Foul — no object ball was hit. Your opponent gets ball in hand."
            : wrongTarget || hitEightOnOpenTable
              ? "Foul — the wrong ball was hit first. Your opponent gets ball in hand."
              : "Foul — no ball was pocketed or reached a cushion after contact. Your opponent gets ball in hand."
      : next.turn === shooter
        ? "Nice pot. You stay at the table."
        : "Shot complete. Your opponent is up.";
  next.message = message;
  return {
    game: next,
    frames: simulation.frames,
    potted: simulation.potted,
    firstContact: simulation.firstContact,
    scratched: simulation.scratched,
    foul,
  };
}

export function choosePoolAiShot(game: PoolGame, player: 0 | 1 = game.turn): PoolShot {
  const foundCue = game.balls.find((ball) => ball.number === 0);
  if (!foundCue) throw new Error("The cue ball is missing.");
  const placementCandidates = [
    { x: POOL_WIDTH * 0.27, y: POOL_HEIGHT / 2 },
    ...Array.from({ length: 15 }, (_, row) =>
      Array.from({ length: 27 }, (_, column) => ({ x: 28 + column * 32, y: 28 + row * 32 })),
    ).flat(),
  ];
  const cuePlacement = game.ballInHand
    ? placementCandidates.find((position) => validCuePlacement(game, foundCue, position))
    : undefined;
  const cue = cuePlacement ? { ...foundCue, ...cuePlacement, potted: false } : foundCue;
  const placement = cuePlacement ? { cue: cuePlacement } : {};
  if (game.shots === 0) {
    const apex = game.balls.find((ball) => ball.number === 1);
    if (apex) return { dx: apex.x - cue.x, dy: apex.y - cue.y, power: 1, ...placement };
  }
  const group = game.groups[player];
  const targets = game.balls.filter((ball) => !ball.potted && ball.number !== 0 && ball.number !== 8 &&
    (group === null || groupOf(ball.number) === group));
  if (targets.length === 0) {
    const eight = game.balls.find((ball) => ball.number === 8 && !ball.potted);
    if (eight && (group === null || countGroup(game.balls, group) === 0)) targets.push(eight);
  }
  if (targets.length === 0) {
    const first = game.balls.find((ball) => !ball.potted && ball.number !== 0);
    if (!first) return { dx: 1, dy: 0, power: 0.5, ...placement };
    return { dx: first.x - cue.x, dy: first.y - cue.y, power: 0.68, ...placement };
  }

  const candidates: { dx: number; dy: number; power: number; score: number }[] = [];
  for (const target of targets) {
    for (const pocket of POOL_POCKETS) {
      const pocketDx = pocket.x - target.x;
      const pocketDy = pocket.y - target.y;
      const pocketDistance = Math.hypot(pocketDx, pocketDy);
      if (!pocketDistance) continue;
      const ux = pocketDx / pocketDistance;
      const uy = pocketDy / pocketDistance;
      const contactX = target.x - ux * BALL_DIAMETER;
      const contactY = target.y - uy * BALL_DIAMETER;
      const dx = contactX - cue.x;
      const dy = contactY - cue.y;
      const cueDistance = Math.hypot(dx, dy);
      if (cueDistance < 1) continue;
      const anglePenalty = Math.abs((dx * pocketDx + dy * pocketDy) / (cueDistance * pocketDistance));
      const score = cueDistance + pocketDistance * 0.35 + (1 - anglePenalty) * 120;
      candidates.push({ dx, dy, power: Math.max(0.24, Math.min(1, (cueDistance + pocketDistance * 0.45) / 650)), score });
    }
    const dx = target.x - cue.x;
    const dy = target.y - cue.y;
    const cueDistance = Math.hypot(dx, dy);
    if (cueDistance >= 1) candidates.push({ dx, dy, power: Math.max(0.55, Math.min(1, cueDistance / 500)), score: cueDistance + 240 });
  }
  if (candidates.length === 0) return { dx: targets[0].x - cue.x, dy: targets[0].y - cue.y, power: 0.8, ...placement };

  candidates.sort((a, b) => a.score - b.score);
  let bestLegal: { shot: PoolShot; score: number } | null = null;
  for (const candidate of candidates.slice(0, 8)) {
    const powers = [...new Set([candidate.power, 0.65, 0.8, 1])].sort((a, b) => a - b);
    for (const power of powers) {
      const shot = { dx: candidate.dx, dy: candidate.dy, power, ...placement };
      const result = shootPoolBall(game, player, shot);
      if (result.foul) continue;
      const ownGroup = game.groups[player];
      const ownPots = result.potted.filter((number) =>
        number !== 8 && (ownGroup === null || groupOf(number) === ownGroup),
      ).length;
      const score = candidate.score + power * 60 - ownPots * 220;
      if (!bestLegal || score < bestLegal.score) bestLegal = { shot, score };
    }
  }
  if (bestLegal) return bestLegal.shot;
  const best = candidates[0];
  return { dx: best.dx, dy: best.dy, power: Math.max(best.power, 0.8), ...placement };
}

export function maximumPoolPayout(stake: number) {
  return Math.round(stake * 2 * 100) / 100;
}
