/* Connect 4 multiplayer rooms. Room code + HMAC token pattern shared with the
   battleships lobby; the board is public so the server only arbitrates turns,
   legality, stakes, and the rigged payout math. */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { dirname, join } from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { c4Drop, C4_MAX_BET } from "./connect4.ts";

export const CONNECT4_GRACE_MS = 3 * 60 * 1000;

export type C4CosmeticBadge = { id: string; icon: string };
export type C4CosmeticTitle = { id: string; label: string; icon: string };
export type Connect4RoomPlayer = { id: string; name: string; badge?: C4CosmeticBadge | null; title?: C4CosmeticTitle | null };

export type Connect4LastDrop = { playerId: string; col: number; row: number; n: number };
export type Connect4DropAction = { type: "drop"; col: number };
export type Connect4ReadyAction = { type: "ready"; stake: number };
export type Connect4SettleAction = { type: "settle" };
export type Connect4Action = Connect4ReadyAction | Connect4DropAction | Connect4SettleAction;

export type C4RoomBoard = (string | null)[];
export type C4Board = (string | null)[];

export type Connect4Room = {
  code: string;
  hostId: string;
  players: Connect4RoomPlayer[];
  spectators: Connect4RoomPlayer[];
  boards: Record<string, C4RoomBoard>;
  readyPlayers: string[];
  settledPlayers: string[];
  stake: number | null;
  turn: string;
  nextStarterId: string | null;
  winner: string | null;
  winnerId: string | null;
  lastDrop: Connect4LastDrop | null;
  round: number;
  message: string;
  updatedAt: number;
  disconnectedAt: Record<string, number>;
  forfeitedId: string | null;
};

const rooms = new Map<string, Connect4Room>();
const roomsFile = process.env.CONNECT4_ROOMS_FILE ?? join(process.cwd(), ".data/connect4-rooms.json");
const secret = process.env.UNO_SESSION_SECRET ?? "local-development-only-change-me";
let loaded = false;

/* ---------- Presence and forfeit ---------- */

const connections = new Map<string, number>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const connKey = (code: string, id: string) => `${code}:${id}`;
const inMatch = (room: Connect4Room) => room.readyPlayers.length === 2 && !room.winner;

function scheduleForfeitCheck(room: Connect4Room, id: string) {
  const key = connKey(room.code, id);
  clearTimeout(timers.get(key));
  const at = room.disconnectedAt[id];
  if (at === undefined) return;
  const wait = Math.max(0, at + CONNECT4_GRACE_MS - Date.now()) + 500;
  const timer = setTimeout(() => { timers.delete(key); checkConnect4Forfeit(room); }, wait);
  timer.unref?.();
  timers.set(key, timer);
}

function forfeit(room: Connect4Room, loserId: string) {
  const loser = room.players.find((p) => p.id === loserId);
  const winner = room.players.find((p) => p.id !== loserId);
  if (!loser || !winner) return;
  room.winner = winner.name;
  room.winnerId = winner.id;
  room.forfeitedId = loserId;
  room.message = `${loser.name} left the table mid-match and forfeited. ${winner.name} takes the pot!`;
}

/** Ends the match if a player has been gone past the grace period while their opponent is still connected. */
export function checkConnect4Forfeit(room: Connect4Room) {
  if (!inMatch(room)) return false;
  const now = Date.now();
  for (const player of room.players) {
    const goneAt = room.disconnectedAt[player.id];
    const other = room.players.find((p) => p.id !== player.id);
    if (goneAt !== undefined && other && room.disconnectedAt[other.id] === undefined && now - goneAt >= CONNECT4_GRACE_MS) {
      forfeit(room, player.id);
      touch(room);
      return true;
    }
  }
  return false;
}

export function markConnect4Connected(code: string, id: string) {
  const room = getConnect4Room(code);
  if (!room || !room.players.some((p) => p.id === id)) return;
  const key = connKey(room.code, id);
  connections.set(key, (connections.get(key) ?? 0) + 1);
  clearTimeout(timers.get(key));
  timers.delete(key);
  if (room.disconnectedAt[id] !== undefined) {
    delete room.disconnectedAt[id];
    touch(room);
  }
  checkConnect4Forfeit(room); // in case the opponent's grace period already ran out
}

export function markConnect4Disconnected(code: string, id: string) {
  const room = getConnect4Room(code);
  if (!room || !room.players.some((p) => p.id === id)) return;
  const key = connKey(room.code, id);
  const remaining = (connections.get(key) ?? 1) - 1;
  if (remaining > 0) { connections.set(key, remaining); return; }
  connections.delete(key);
  room.disconnectedAt[id] = Date.now();
  touch(room);
  scheduleForfeitCheck(room, id);
}

/* ---------- Tokens and persistence ---------- */

function nameRequired(value: string) {
  const name = value.trim();
  if (!name) throw new Error("Enter a name before joining a Connect 4 table.");
  return name.slice(0, 24);
}

function token(code: string, id: string) {
  const signature = createHmac("sha256", secret).update(`${code}:${id}`).digest("base64url");
  return `${id}.${signature}`;
}

export function verifyConnect4Token(code: string, value: string) {
  const [id, signature] = value.split(".");
  if (!id || !signature) return null;
  const expected = token(code.trim().toUpperCase(), id).split(".")[1];
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

function emptyBoard(): C4RoomBoard {
  return Array.from({ length: 42 }, () => null);
}

function load() {
  if (loaded) return;
  loaded = true;
  if (!existsSync(/* turbopackIgnore: true */ roomsFile)) return;
  try {
    (JSON.parse(readFileSync(/* turbopackIgnore: true */ roomsFile, "utf8")) as Connect4Room[]).forEach((room) => {
      room.spectators ??= [];
      room.readyPlayers ??= [];
      room.settledPlayers ??= [];
      room.boards ??= {};
      room.stake ??= null;
      room.round ??= 0;
      room.lastDrop ??= null;
      room.nextStarterId ??= null;
      room.winnerId ??= room.winner ? room.players.find((player) => player.name === room.winner)?.id ?? null : null;
      room.disconnectedAt ??= {};
      room.forfeitedId ??= null;
      rooms.set(room.code, room);
    });
    // In-memory connections are gone after a restart, so give everyone in a live match a fresh grace period.
    rooms.forEach((room) => {
      if (!inMatch(room)) return;
      const now = Date.now();
      room.players.forEach((p) => { room.disconnectedAt[p.id] = now; scheduleForfeitCheck(room, p.id); });
    });
  } catch {
    /* ignore corrupt runtime state */
  }
}

function save() {
  mkdirSync(dirname(roomsFile), { recursive: true });
  writeFileSync(roomsFile, JSON.stringify([...rooms.values()]), "utf8");
}

function touch(room: Connect4Room) {
  room.updatedAt = Date.now();
  save();
}

/* ---------- Rooms ---------- */

/** Clears the board and stakes so the same two players can go again. Loser of the coin flip swaps side. */
function resetRound(room: Connect4Room) {
  room.players.forEach((player) => {
    room.boards[player.id] = emptyBoard();
  });
  room.readyPlayers = [];
  room.settledPlayers = [];
  room.stake = null;
  room.winner = null;
  room.winnerId = null;
  room.forfeitedId = null;
  room.lastDrop = null;
  const loser = room.players.find((player) => player.id !== room.nextStarterId) ?? room.players[1];
  room.nextStarterId = loser?.id ?? room.players[0]?.id ?? room.turn;
  room.turn = room.nextStarterId;
  room.round += 1;
  room.message = "Rematch! Both players ready up again — the first drop swaps over.";
}

export function createConnect4Room(rawName: string) {
  load();
  const id = randomUUID();
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const name = nameRequired(rawName);
  const room: Connect4Room = {
    code,
    hostId: id,
    players: [{ id, name }],
    spectators: [],
    boards: { [id]: emptyBoard() },
    readyPlayers: [],
    settledPlayers: [],
    stake: null,
    turn: id,
    nextStarterId: id,
    winner: null,
    winnerId: null,
    lastDrop: null,
    round: 0,
    message: "Waiting for another player to sit down.",
    updatedAt: Date.now(),
    disconnectedAt: {},
    forfeitedId: null,
  };
  rooms.set(code, room);
  save();
  return { room, playerId: id, playerToken: token(code, id) };
}

export function getConnect4Room(code: string) {
  load();
  const room = rooms.get(code.trim().toUpperCase());
  if (room) checkConnect4Forfeit(room);
  return room;
}

export function joinConnect4Room(code: string, rawName: string) {
  load();
  const room = getConnect4Room(code);
  if (!room) throw new Error("Room not found.");
  if (room.players.length >= 2) throw new Error("That table is full.");
  const id = randomUUID();
  room.players.push({ id, name: nameRequired(rawName) });
  room.boards[id] = emptyBoard();
  room.message = "Both players ready up with a matching stake to start.";
  touch(room);
  return { room, playerId: id, playerToken: token(room.code, id) };
}

export function spectateConnect4Room(code: string, rawName: string) {
  const room = getConnect4Room(code);
  if (!room) throw new Error("Room not found.");
  const id = randomUUID();
  room.spectators.push({ id, name: nameRequired(rawName) });
  touch(room);
  return { room, playerId: id, playerToken: token(room.code, id) };
}

export function applyConnect4Action(room: Connect4Room, id: string, action: Connect4Action) {
  if (!room.players.some((player) => player.id === id)) throw new Error("Spectators cannot perform game actions.");
  const player = room.players.find((item) => item.id === id)!;
  const other = room.players.find((item) => item.id !== id);

  if (action.type === "ready") {
    if (room.winner || room.readyPlayers.length === 2) throw new Error("The match has already started.");
    if (room.readyPlayers.includes(id)) throw new Error("You have already readied up.");
    if (room.players.length < 2) throw new Error("Waiting for another player to sit down.");
    const stake = Math.round(Number(action.stake) * 100) / 100;
    if (!Number.isFinite(stake) || stake < 1 || stake > C4_MAX_BET) throw new Error(`Stake must be between 1 and ${C4_MAX_BET} moose bucks.`);
    if (room.stake !== null && room.stake !== stake) throw new Error(`Both players must use the ${room.stake.toFixed(2)} moose buck stake.`);
    room.stake = stake;
    room.readyPlayers.push(id);
    if (room.readyPlayers.length === 2) {
      room.turn = room.nextStarterId ?? room.players[0].id;
      room.message = `The house coin flip put ${room.players.find((p) => p.id === room.turn)?.name ?? "a player"} first. Good luck.`;
      // Anyone already gone when the match starts begins their grace period now.
      room.players.forEach((p) => scheduleForfeitCheck(room, p.id));
    } else {
      room.message = `${player.name} is ready with a ${stake.toFixed(2)} moose buck stake. Waiting for the other seat.`;
    }
    touch(room);
    return;
  }

  if (action.type === "settle") {
    if (!room.winner || room.stake === null) throw new Error("The round is not finished.");
    if (!room.settledPlayers.includes(id)) room.settledPlayers.push(id);
    // Once both players have settled their bank, reset for a rematch.
    if (room.settledPlayers.length === room.players.length) resetRound(room);
    touch(room);
    return;
  }

  if (room.readyPlayers.length !== 2 || room.winner || !other) throw new Error("The match has not started.");
  if (room.turn !== id) throw new Error("It is not your turn.");
  const drop = c4Drop((room.boards[id] ?? emptyBoard()) as Parameters<typeof c4Drop>[0], Number(action.col), id === room.players[0].id ? "red" : "yellow");
  if (!drop.ok) throw new Error(drop.error);

  room.boards[id] = drop.board.map((cell) => cell ?? null) as C4RoomBoard;
  room.boards[other.id] = drop.board.map((cell) => cell ?? null) as C4RoomBoard;
  room.lastDrop = { playerId: id, col: drop.col, row: drop.row, n: dropCount(room) };
  if (drop.winner) {
    room.winner = player.name;
    room.winnerId = id;
    room.message = `${player.name} connected four and takes the pot!`;
  } else if (drop.draw) {
    // The house never lets a stalemate eat the stake: automatic rematch, starter swaps.
    room.message = "The board filled up. Nobody wins, nobody pays — rematch is spinning up.";
    resetRound(room);
  } else {
    room.turn = other.id;
    room.message = `${player.name} dropped into column ${drop.col + 1}.`;
  }
  touch(room);
}

function dropCount(room: Connect4Room) {
  const board = room.boards[room.players[0]?.id ?? ""];
  if (!board) return 0;
  return 42 - board.filter((cell) => cell === null).length;
}

export function viewConnect4Room(room: Connect4Room, id: string) {
  const player = room.players.some((item) => item.id === id);
  const spectator = room.spectators.some((item) => item.id === id);
  if (!player && !spectator) throw new Error("You are not in this room.");
  const opponent = room.players.find((item) => item.id !== id) ?? null;
  const matchOn = room.readyPlayers.length === 2 && !room.winner;
  const oppGoneAt = player && opponent ? room.disconnectedAt[opponent.id] : undefined;
  const view = {
    code: room.code,
    role: spectator ? ("spectator" as const) : ("player" as const),
    playerName: [...room.players, ...room.spectators].find((item) => item.id === id)?.name ?? "Player",
    hostId: room.hostId,
    players: room.players,
    spectators: room.spectators,
    opponent: player ? opponent : null,
    board: player ? room.boards[id] ?? emptyBoard() : emptyBoard(),
    lastDrop: room.lastDrop
      ? { byYou: room.lastDrop.playerId === id, byName: room.players.find((m) => m.id === room.lastDrop!.playerId)?.name ?? "Player", col: room.lastDrop.col, row: room.lastDrop.row, n: room.lastDrop.n }
      : null,
    turnName: matchOn ? room.players.find((member) => member.id === room.turn)?.name ?? null : null,
    turnBadge: matchOn ? room.players.find((member) => member.id === room.turn)?.badge ?? null : null,
    turnTitle: matchOn ? room.players.find((member) => member.id === room.turn)?.title ?? null : null,
    youAreRed: player ? id === room.players[0].id : true,
    readyCount: room.readyPlayers.length,
    isReady: room.readyPlayers.includes(id),
    isYourTurn: player && room.turn === id,
    winner: room.winner,
    youWon: player && room.winnerId === id,
    hasSettled: room.settledPlayers.includes(id),
    round: room.round,
    stake: room.stake,
    settledCount: room.settledPlayers.length,
    message: room.message,
    updatedAt: room.updatedAt,
    opponentDisconnected: matchOn && oppGoneAt !== undefined,
    opponentForfeitInMs: matchOn && oppGoneAt !== undefined ? Math.max(0, oppGoneAt + CONNECT4_GRACE_MS - Date.now()) : null,
    forfeited: room.forfeitedId !== null,
    youForfeited: room.forfeitedId === id,
  };
  return {
    ...view,
    // Spectators watch the same public board twice over — once per seat — for parity with battleships.
    watch: spectator
      ? room.players.map((member, index) => ({
          name: member.name,
          badge: member.badge ?? null,
          title: member.title ?? null,
          board: room.boards[member.id] ?? emptyBoard(),
          opponentName: room.players[1 - index]?.name ?? "Opponent",
        }))
      : [],
  };
}