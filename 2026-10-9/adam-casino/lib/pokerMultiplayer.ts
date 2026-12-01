import {
  applyPokerMove,
  createPokerTable,
  normalizePokerTable,
  pokerBuyIn,
  pokerPot,
  pokerScoreFor,
  pokerToCall,
  startPokerHand,
  POKER_BLIND_OPTIONS,
  POKER_DEFAULT_BLIND,
  POKER_MAX_PLAYERS,
  POKER_RESHUFFLE_AT,
  POKER_SHOE_SIZE,
  type PokerBlindRole,
  type PokerCard,
  type PokerMove,
  type PokerScore,
  type PokerStage,
  type PokerTable,
} from "./pokerCore.ts";
import { bankDecide } from "./pokerAI.ts";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { dirname, join } from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

export type PokerTitle = { id: string; label: string; icon: string };
export type PokerPlayer = { id: string; name: string; badge?: { id: string; icon: string } | null; title?: PokerTitle | null };
export type PokerSeatView = PokerPlayer & {
  stack: number;
  bet: number;
  chips: number;
  folded: boolean;
  allIn: boolean;
  acted: boolean;
  role: PokerBlindRole | null;
  isReady: boolean;
  isSettled: boolean;
};
export type PokerShowdownView = {
  handNumber: number;
  byFold: boolean;
  revealed: { seatId: string; name: string; cards: PokerCard[]; score: PokerScore }[];
  pots: { amount: number; winners: string[]; shares: Record<string, number> }[];
  nets: Record<string, number>;
};
export type PokerRoomView = {
  code: string;
  playerName: string;
  role: "player" | "spectator";
  roleSeatIndex: number | null;
  hostId: string;
  maxPlayers: number;
  players: PokerSeatView[];
  spectators: PokerPlayer[];
  blind: number;
  buyIn: number;
  stake: number | null;
  stage: PokerStage;
  handNumber: number;
  board: PokerCard[];
  hand: PokerCard[];
  holeCounts: number[];
  pot: number;
  currentBet: number;
  toCall: number;
  isYourTurn: boolean;
  turnName: string | null;
  turnIndex: number | null;
  dealerIndex: number;
  canConfigure: boolean;
  myNet: number | null;
  bestHandName: string | null;
  isReady: boolean;
  readyCount: number;
  allReady: boolean;
  settlementComplete: boolean;
  settledCount: number;
  showdown: PokerShowdownView | null;
  shoeRemaining: number;
  drawnCount: number;
  nextReshuffleIn: number;
  shoeSize: number;
  reshuffleAt: number;
  message: string;
  updatedAt: number;
};
export type PokerRoom = {
  code: string;
  hostId: string;
  maxPlayers: number;
  players: PokerPlayer[];
  spectators: PokerPlayer[];
  blind: number;
  stake: number | null;
  readyPlayers: string[];
  settledPlayers: string[];
  table: PokerTable;
  message: string; // lobby-level messages; hand messages live on the table
  updatedAt: number;
};
export type PokerRoomAction =
  | { type: "configure"; blind: number }
  | { type: "ready"; stake: number }
  | { type: "settle" }
  | PokerMove;

const rooms = new Map<string, PokerRoom>();
const roomsFile = process.env.POKER_ROOMS_FILE ?? join(process.cwd(), ".data/poker-rooms.json");
const sessionSecret = process.env.POKER_SESSION_SECRET ?? "local-development-only-change-me";
let roomsLoaded = false;

function touch(room: PokerRoom) {
  room.updatedAt = Date.now();
}

function requirePlayerName(name: string) {
  const normalized = name.trim();
  if (!normalized) throw new Error("Enter a name before joining a poker table.");
  return normalized.slice(0, 24);
}

function createRoomToken(code: string, playerId: string) {
  const payload = `${code}:${playerId}`;
  const signature = createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  return `${playerId}.${signature}`;
}

export function verifyPlayerToken(code: string, token: string) {
  const [playerId, signature] = token.split(".");
  if (!playerId || !signature) return null;
  const expected = createRoomToken(code.trim().toUpperCase(), playerId).split(".")[1];
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length || !timingSafeEqual(providedBuffer, expectedBuffer)) return null;
  return playerId;
}

function loadRooms() {
  if (roomsLoaded) return;
  roomsLoaded = true;
  if (!existsSync(/* turbopackIgnore: true */ roomsFile)) return;
  try {
    const savedRooms = JSON.parse(readFileSync(/* turbopackIgnore: true */ roomsFile, "utf8")) as PokerRoom[];
    savedRooms.forEach((room) => {
      room.hostId ??= room.players[0]?.id;
      room.maxPlayers ??= 2;
      room.blind ??= POKER_DEFAULT_BLIND;
      room.stake ??= null;
      room.readyPlayers ??= [];
      room.settledPlayers ??= [];
      room.spectators ??= [];
      room.updatedAt ??= Date.now();
      room.message ??= room.table?.message ?? "";
      normalizePokerTable(room.table);
      rooms.set(room.code, room);
    });
  } catch {
    // A corrupt persistence file should not prevent the casino from starting.
  }
}

function saveRooms() {
  mkdirSync(dirname(roomsFile), { recursive: true });
  writeFileSync(roomsFile, JSON.stringify([...rooms.values()]), "utf8");
}

function validateBlind(blind: number) {
  if (!POKER_BLIND_OPTIONS.includes(blind as (typeof POKER_BLIND_OPTIONS)[number])) throw new Error("The host can choose blinds of 2, 5, 10 or 20.");
  return blind;
}

function seatFor(room: PokerRoom, playerId: string) {
  const index = room.table.seats.findIndex((seat) => seat.id === playerId);
  return { seat: room.table.seats[index], index };
}

function inRunningStage(room: PokerRoom) {
  return room.table.stage === "preflop" || room.table.stage === "flop" || room.table.stage === "turn" || room.table.stage === "river";
}

export function createPokerRoom(name: string, blind = POKER_DEFAULT_BLIND, maxPlayers = 2) {
  loadRooms();
  const playerName = requirePlayerName(name);
  const chosenBlind = validateBlind(blind);
  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > POKER_MAX_PLAYERS) throw new Error("Poker tables seat between 2 and 8 players.");
  const playerId = randomUUID();
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const player: PokerPlayer = { id: playerId, name: playerName };
  const room: PokerRoom = {
    code,
    hostId: playerId,
    maxPlayers,
    players: [player],
    spectators: [],
    blind: chosenBlind,
    stake: null,
    readyPlayers: [],
    settledPlayers: [],
    table: createPokerTable([player], chosenBlind),
    message: "Share the code — when another player joins, buy in and ready up.",
    updatedAt: Date.now(),
  };
  rooms.set(code, room);
  saveRooms();
  return { room, playerId, playerToken: createRoomToken(code, playerId) };
}

export function joinPokerRoom(code: string, name: string) {
  loadRooms();
  const playerName = requirePlayerName(name);
  const room = rooms.get(code.trim().toUpperCase());
  if (!room) throw new Error("Room not found.");
  if (room.players.length >= room.maxPlayers) throw new Error("That table is full.");
  if (inRunningStage(room)) throw new Error("A hand is in progress — join when the table is waiting.");
  const playerId = randomUUID();
  room.players.push({ id: playerId, name: playerName });
  room.table.seats.push({ id: playerId, name: playerName, stack: 0, bet: 0, chips: 0, hole: [], folded: false, allIn: false, acted: false, role: null });
  room.message = "Buy in and confirm when ready. Every seated player posts the same buy-in.";
  touch(room);
  saveRooms();
  return { room, playerId, playerToken: createRoomToken(room.code, playerId) };
}

export function spectatePokerRoom(code: string, name: string) {
  loadRooms();
  const playerName = requirePlayerName(name);
  const room = rooms.get(code.trim().toUpperCase());
  if (!room) throw new Error("Room not found.");
  const spectatorId = randomUUID();
  room.spectators.push({ id: spectatorId, name: playerName });
  touch(room);
  saveRooms();
  return { room, playerId: spectatorId, playerToken: createRoomToken(room.code, spectatorId) };
}

export function getPokerRoom(code: string) {
  loadRooms();
  return rooms.get(code.trim().toUpperCase());
}

export function applyPokerRoomAction(room: PokerRoom, playerId: string, action: PokerRoomAction) {
  const member = room.players.find((candidate) => candidate.id === playerId);
  if (!member) throw new Error("You are not seated at this table.");

  if (action.type === "configure") {
    if (room.hostId !== playerId) throw new Error("Only the host can set the blind.");
    if (inRunningStage(room) || room.readyPlayers.length > 0) throw new Error("The blind can only change while nobody has readied up.");
    room.blind = validateBlind(action.blind);
    room.stake = null;
    room.table.blind = room.blind;
    room.message = `The host set the blind to ${room.blind}. Buy-in is ${pokerBuyIn(room.blind)} chips.`;
    touch(room);
    saveRooms();
    return;
  }

  if (action.type === "ready") {
    if (room.players.length < 2) throw new Error("Waiting for another player to join.");
    if (room.table.stage !== "waiting" || room.settledPlayers.length > 0) throw new Error("A hand is still running — settle it first.");
    const buyIn = pokerBuyIn(room.blind);
    if (action.stake !== buyIn) throw new Error(`This table's buy-in is ${buyIn} (50x the ${room.blind} blind).`);
    if (!room.readyPlayers.includes(playerId)) room.readyPlayers.push(playerId);
    room.stake = buyIn;
    if (room.readyPlayers.length === room.players.length) {
      room.table.seats.forEach((seat) => { seat.stack = buyIn; });
      startPokerHand(room.table);
    } else {
      const name = room.players.find((candidate) => candidate.id === playerId)?.name ?? "A player";
      room.message = `${name} bought in for ${buyIn}. Waiting for everyone to confirm the buy-in.`;
    }
    touch(room);
    saveRooms();
    return;
  }

  if (action.type === "settle") {
    if (room.table.stage !== "showdown") throw new Error("The hand is not ready to settle.");
    if (!room.settledPlayers.includes(playerId)) room.settledPlayers.push(playerId);
    if (room.settledPlayers.length === room.players.length) {
      room.readyPlayers = [];
      room.settledPlayers = [];
      room.stake = null;
      room.table.stage = "waiting";
      room.table.showdown = null;
      room.table.board = [];
      room.table.turnIndex = null;
      room.message = "The next hand is open. Buy in and ready up when you want to play.";
    }
    touch(room);
    saveRooms();
    return;
  }

  applyPokerMove(room.table, playerId, action);
  if (room.table.stage === "showdown") room.message = room.table.message;
  touch(room);
  saveRooms();
}

export function viewPokerRoom(room: PokerRoom, playerId: string): PokerRoomView {
  const isPlayer = room.players.some((player) => player.id === playerId);
  const isSpectator = room.spectators.some((spectator) => spectator.id === playerId);
  if (!isPlayer && !isSpectator) throw new Error("You are not in this room.");
  const table = room.table;
  const seatIndex = isPlayer ? room.players.findIndex((player) => player.id === playerId) : null;
  const viewerSeat = seatIndex !== null ? table.seats[seatIndex] : null;
  const showdown = table.stage === "showdown" ? table.showdown : null;
  const players: PokerSeatView[] = room.players.map((player, index) => ({
    ...player,
    stack: table.seats[index]?.stack ?? 0,
    bet: table.seats[index]?.bet ?? 0,
    chips: table.seats[index]?.chips ?? 0,
    folded: table.seats[index]?.folded ?? false,
    allIn: table.seats[index]?.allIn ?? false,
    acted: table.seats[index]?.acted ?? false,
    role: table.seats[index]?.role ?? null,
    isReady: room.readyPlayers.includes(player.id),
    isSettled: room.settledPlayers.includes(player.id),
  }));
  const liveScore = seatIndex !== null && playerIsRunning(table, seatIndex) ? pokerScoreFor(table, playerId) : null;
  return {
    code: room.code,
    playerName: (isPlayer ? room.players.find((player) => player.id === playerId) : room.spectators.find((player) => player.id === playerId))?.name ?? "Player",
    role: isSpectator ? "spectator" : "player",
    roleSeatIndex: seatIndex,
    hostId: room.hostId,
    maxPlayers: room.maxPlayers,
    players,
    spectators: room.spectators,
    blind: room.blind,
    buyIn: pokerBuyIn(room.blind),
    stake: room.stake,
    stage: table.stage,
    handNumber: table.handNumber,
    board: [...table.board],
    hand: viewerSeat ? viewerSeat.hole.map((card) => card) : [],
    holeCounts: table.seats.map((seat) => seat.hole.length),
    pot: pokerPot(table),
    currentBet: table.currentBet,
    toCall: viewerSeat ? pokerToCall(table, viewerSeat) : 0,
    isYourTurn: seatIndex !== null && table.turnIndex === seatIndex,
    turnName: table.turnIndex === null ? null : table.seats[table.turnIndex]?.name ?? null,
    turnIndex: table.turnIndex,
    dealerIndex: table.dealerIndex,
    canConfigure: room.hostId === playerId && room.readyPlayers.length === 0 && !inRunningStage(room),
    myNet: showdown?.nets[playerId] ?? null,
    bestHandName: liveScore?.name ?? null,
    isReady: room.readyPlayers.includes(playerId),
    readyCount: room.readyPlayers.length,
    allReady: room.readyPlayers.length === room.players.length && room.players.length >= 2,
    settlementComplete: room.settledPlayers.includes(playerId),
    settledCount: room.settledPlayers.length,
    showdown: showdown ? { handNumber: showdown.handNumber, byFold: showdown.byFold, revealed: showdown.revealed, pots: showdown.pots, nets: showdown.nets } : null,
    shoeRemaining: table.shoe.length,
    drawnCount: table.drawnCount,
    nextReshuffleIn: Math.max(POKER_RESHUFFLE_AT - table.drawnCount, 0),
    shoeSize: POKER_SHOE_SIZE,
    reshuffleAt: POKER_RESHUFFLE_AT,
    message: inRunningStage(room) ? table.message : (room.message || table.message),
    updatedAt: room.updatedAt,
  };
}

function playerIsRunning(table: PokerTable, seatIndex: number) {
  return (table.stage === "flop" || table.stage === "turn" || table.stage === "river" || table.stage === "showdown") && !table.seats[seatIndex]?.folded;
}
