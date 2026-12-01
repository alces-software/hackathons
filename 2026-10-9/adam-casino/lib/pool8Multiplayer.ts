import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { dirname, join } from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createPoolGame, POOL_MAX_STAKE, shootPoolBall, type PoolGame, type PoolFrame, type PoolShot } from "./pool8.ts";

export type PoolPlayer = { id: string; name: string };
export type PoolRoom = {
  code: string;
  hostId: string;
  players: PoolPlayer[];
  game: PoolGame;
  readyPlayers: string[];
  settledPlayers: string[];
  stake: number | null;
  lastShot: { by: string; frames: PoolFrame[]; foul: boolean; potted: number[] } | null;
  round: number;
  message: string;
  updatedAt: number;
};
export type PoolRoomAction =
  | { type: "ready"; stake: number }
  | { type: "shot"; shot: PoolShot }
  | { type: "settle" };

const rooms = new Map<string, PoolRoom>();
const roomsFile = process.env.POOL8_ROOMS_FILE ?? join(process.cwd(), ".data/pool8-rooms.json");
const secret = process.env.UNO_SESSION_SECRET ?? "local-development-only-change-me";
let loaded = false;

function load() {
  if (loaded) return;
  loaded = true;
  if (!existsSync(/* turbopackIgnore: true */ roomsFile)) return;
  try {
    const saved = JSON.parse(readFileSync(/* turbopackIgnore: true */ roomsFile, "utf8")) as PoolRoom[];
    saved.forEach((room) => rooms.set(room.code, room));
  } catch (error) {
    throw new Error(`Could not load pool rooms: ${error instanceof Error ? error.message : "invalid room data"}`);
  }
}

function save() {
  mkdirSync(dirname(roomsFile), { recursive: true });
  writeFileSync(roomsFile, JSON.stringify([...rooms.values()]), "utf8");
}

function touch(room: PoolRoom) {
  room.updatedAt = Date.now();
  save();
}

function nameRequired(rawName: string) {
  const name = rawName.trim();
  if (!name) throw new Error("Enter a name before joining a pool table.");
  return name.slice(0, 24);
}

function sign(code: string, id: string) {
  const signature = createHmac("sha256", secret).update(`${code}:${id}`).digest("base64url");
  return `${id}.${signature}`;
}

export function verifyPoolPlayerToken(code: string, value: string) {
  const [id, signature] = value.split(".");
  if (!id || !signature) return null;
  const expected = sign(code.trim().toUpperCase(), id).split(".")[1];
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes) ? id : null;
}

export function getPoolRoom(code: string) {
  load();
  return rooms.get(code.trim().toUpperCase()) ?? null;
}

export function createPoolRoom(rawName: string) {
  load();
  const id = randomUUID();
  let code = "";
  do {
    code = randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
  } while (rooms.has(code));
  const name = nameRequired(rawName);
  const room: PoolRoom = {
    code,
    hostId: id,
    players: [{ id, name }],
    game: createPoolGame(),
    readyPlayers: [],
    settledPlayers: [],
    stake: null,
    lastShot: null,
    round: 1,
    message: "Waiting for an opponent to join.",
    updatedAt: Date.now(),
  };
  rooms.set(code, room);
  save();
  return { room, playerId: id, playerToken: sign(code, id) };
}

export function joinPoolRoom(rawCode: string, rawName: string) {
  const room = getPoolRoom(rawCode);
  if (!room) throw new Error("Pool table not found.");
  if (room.players.length >= 2) throw new Error("That pool table is full.");
  if (room.game.winner !== null || room.readyPlayers.length > 0) throw new Error("That pool game has already started.");
  const id = randomUUID();
  room.players.push({ id, name: nameRequired(rawName) });
  room.message = "Both players ready up with a matching stake to start.";
  touch(room);
  return { room, playerId: id, playerToken: sign(room.code, id) };
}

export function applyPoolRoomAction(room: PoolRoom, playerId: string, action: PoolRoomAction) {
  const seat = room.players.findIndex((player) => player.id === playerId);
  if (seat < 0) throw new Error("You are not a player at this pool table.");

  if (action.type === "ready") {
    if (room.readyPlayers.length === 2 || room.game.winner !== null) throw new Error("The pool game has already started.");
    if (room.readyPlayers.includes(playerId)) throw new Error("You have already readied up.");
    if (room.players.length !== 2) throw new Error("Waiting for another player to join.");
    const stake = Math.round(Number(action.stake) * 100) / 100;
    if (!Number.isFinite(stake) || stake < 1 || stake > POOL_MAX_STAKE) {
      throw new Error(`Stake must be between 1 and ${POOL_MAX_STAKE} moose bucks.`);
    }
    if (room.stake !== null && room.stake !== stake) {
      throw new Error(`Both players must use the ${room.stake.toFixed(2)} moose buck stake.`);
    }
    room.stake = stake;
    room.readyPlayers.push(playerId);
    room.message = room.readyPlayers.length === 2
      ? `${room.players[room.game.turn]?.name ?? "Player 1"} breaks. Good luck.`
      : `${room.players[seat].name} is ready. Waiting for the other player.`;
    touch(room);
    return;
  }

  if (action.type === "settle") {
    if (room.game.winner === null || room.stake === null) throw new Error("The pool game is not finished.");
    if (!room.settledPlayers.includes(playerId)) room.settledPlayers.push(playerId);
    if (room.settledPlayers.length === 2) {
      room.game = createPoolGame();
      room.readyPlayers = [];
      room.settledPlayers = [];
      room.stake = null;
      room.lastShot = null;
      room.round += 1;
      room.message = "Rematch! Both players ready up again.";
    }
    touch(room);
    return;
  }

  if (room.readyPlayers.length !== 2 || room.game.winner !== null) throw new Error("The pool game has not started.");
  if (room.game.turn !== seat) throw new Error("It is not your turn.");
  const result = shootPoolBall(room.game, seat as 0 | 1, action.shot);
  room.game = result.game;
  room.lastShot = { by: playerId, frames: result.frames, foul: result.foul, potted: result.potted };
  room.message = `${room.players[seat].name}: ${result.game.message}`;
  touch(room);
}

export function viewPoolRoom(room: PoolRoom, playerId: string) {
  const seat = room.players.findIndex((player) => player.id === playerId);
  if (seat < 0) throw new Error("You are not a player at this pool table.");
  const opponent = room.players[1 - seat] ?? null;
  return {
    code: room.code,
    players: room.players,
    playerId,
    seat,
    opponent,
    game: room.game,
    readyCount: room.readyPlayers.length,
    isReady: room.readyPlayers.includes(playerId),
    isYourTurn: room.game.turn === seat,
    winner: room.game.winner,
    youWon: room.game.winner === seat,
    hasSettled: room.settledPlayers.includes(playerId),
    settledCount: room.settledPlayers.length,
    stake: room.stake,
    lastShot: room.lastShot,
    round: room.round,
    message: room.message,
    updatedAt: room.updatedAt,
  };
}
