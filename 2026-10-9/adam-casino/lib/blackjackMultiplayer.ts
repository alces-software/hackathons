import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { dirname, join } from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildShoe, drawFromShoe, rankLabel, suitSymbols, POKER_RESHUFFLE_AT, POKER_SHOE_SIZE, round2, type PokerCard } from "./pokerCore.ts";

// Multiplayer blackjack: every seat is a player and the dealer is always a house AI that reveals
// and draws its own hand once the table finishes acting. Cards come out of the same ten-deck shoe
// the poker rooms use (reshuffled after 364 draws). House rules mirror the single-player table:
// bets 1..250, dealer hits soft 17, blackjack pays 3:2, doubles stake one extra bet and stand.
// The table creator is simply the first seated player (and keeps the room's keys for legacy saves).
export const BJ_MAX_BET = 250;
export const BJ_MAX_PLAYERS = 8;
export const BJ_MIN_PLAYERS = 1;

export type BlackjackMember = { id: string; name: string; badge?: { id: string; icon: string } | null; title?: { id: string; label: string; icon: string } | null };
export type BlackjackResult = "blackjack" | "win" | "push" | "lose" | "bust" | null;
export type BlackjackHand = { cards: PokerCard[]; bet: number; doubled: boolean; done: boolean; result: BlackjackResult; profit: number };
export type BlackjackStage = "waiting" | "playing" | "settled";
export type BlackjackRoom = {
  code: string;
  hostId: string;
  hostName: string;
  maxPlayers: number;
  players: BlackjackMember[];
  spectators: BlackjackMember[];
  stage: BlackjackStage;
  dealer: PokerCard[];
  hands: Record<string, BlackjackHand>;
  handNumber: number;
  turn: string | null;
  settledPlayers: string[]; // at settle: players who picked "go again"
  waitOut: string[]; // players sitting this hand out (no bet, no cards)
  shoe: PokerCard[];
  drawnCount: number;
  message: string;
  updatedAt: number;
};
export type BlackjackAction =
  | { type: "bet"; amount: number }
  | { type: "hit" }
  | { type: "stand" }
  | { type: "double" }
  | { type: "wait" }
  | { type: "again" }
  | { type: "leave" };

export type BlackjackRoomView = {
  code: string;
  playerName: string;
  role: "player" | "spectator";
  hostId: string;
  hostName: string;
  maxPlayers: number;
  players: { id: string; name: string; badge?: { id: string; icon: string } | null; title?: { id: string; label: string; icon: string } | null; hand: { cards: PokerCard[]; bet: number; doubled: boolean; done: boolean; result: BlackjackResult; profit: number; score: number } | null; isTurn: boolean; hasBet: boolean; isSettled: boolean; sittingOut: boolean; votedAgain: boolean }[];
  spectators: BlackjackMember[];
  stage: BlackjackStage;
  handNumber: number;
  dealerUp: PokerCard | null;
  dealerCards: PokerCard[]; // the hole card is withheld while players are still acting
  dealerScore: number | null;
  hand: { cards: PokerCard[]; bet: number; doubled: boolean; done: boolean; result: BlackjackResult; profit: number; score: number } | null;
  isYourTurn: boolean;
  turnName: string | null;
  canDouble: boolean;
  hasBet: boolean;
  isSettled: boolean;
  sittingOut: boolean;
  votedAgain: boolean;
  againCount: number;
  myResult: BlackjackResult;
  myProfit: number;
  settlementComplete: boolean;
  settledCount: number;
  playerCount: number;
  bettersCount: number;
  shoeRemaining: number;
  drawnCount: number;
  nextReshuffleIn: number;
  shoeSize: number;
  reshuffleAt: number;
  message: string;
  updatedAt: number;
};

const rooms = new Map<string, BlackjackRoom>();
const roomsFile = process.env.BLACKJACK_ROOMS_FILE ?? join(process.cwd(), ".data/blackjack-rooms.json");
const sessionSecret = process.env.BLACKJACK_SESSION_SECRET ?? process.env.UNO_SESSION_SECRET ?? "local-development-only-change-me";
let roomsLoaded = false;

function requirePlayerName(name: string) {
  const normalized = name.trim();
  if (!normalized) throw new Error("Enter a name before joining a blackjack table.");
  return normalized.slice(0, 24);
}

function createRoomToken(code: string, playerId: string) {
  const payload = `${code}:${playerId}`;
  const signature = createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  return `${playerId}.${signature}`;
}

export function verifyBlackjackToken(code: string, token: string) {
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
    const savedRooms = JSON.parse(readFileSync(/* turbopackIgnore: true */ roomsFile, "utf8")) as BlackjackRoom[];
    savedRooms.forEach((room) => {
      room.hostId ??= "";
      room.hostName ??= "The host";
      room.maxPlayers ??= 4;
      room.stage ??= "waiting";
      room.dealer ??= [];
      room.hands ??= {};
      room.handNumber ??= 0;
      room.settledPlayers ??= [];
      room.waitOut ??= [];
      room.spectators ??= [];
      room.drawnCount ??= 0;
      room.updatedAt ??= Date.now();
      room.message ??= "";
      // Rooms saved before the AI-dealer change had the creator unseated behind the dealer chair.
      if (room.hostId && room.players.every((player) => player.id !== room.hostId)) {
        room.players.push({ id: room.hostId, name: room.hostName });
      }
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

function touch(room: BlackjackRoom) {
  room.updatedAt = Date.now();
}

export function blackjackScore(cards: PokerCard[]): number {
  let total = cards.reduce((sum, card) => sum + (card.rank === 14 ? 11 : Math.min(card.rank, 10)), 0);
  let aces = cards.filter((card) => card.rank === 14).length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

export function blackjackSoft(cards: PokerCard[]) {
  // "Soft" = some ace can still count as 11, i.e. the all-aces-as-one total accepts a ten more.
  if (!cards.some((card) => card.rank === 14)) return false;
  const hard = cards.reduce((sum, card) => sum + (card.rank === 14 ? 1 : Math.min(card.rank, 10)), 0);
  return hard + 10 <= 21;
}

export function isBlackjackNatural(cards: PokerCard[]) {
  return cards.length === 2 && blackjackScore(cards) === 21;
}

export function describeBlackjackCard(card: PokerCard) {
  return `${suitSymbols[card.suit]}${rankLabel(card.rank)}`;
}

export function createBlackjackRoom(name: string, maxPlayers = 4) {
  loadRooms();
  const hostName = requirePlayerName(name);
  if (!Number.isInteger(maxPlayers) || maxPlayers < BJ_MIN_PLAYERS || maxPlayers > BJ_MAX_PLAYERS) throw new Error("Blackjack tables seat between 1 and 8 players.");
  const hostId = randomUUID();
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const room: BlackjackRoom = {
    code,
    hostId,
    hostName,
    maxPlayers,
    players: [{ id: hostId, name: hostName }],
    spectators: [],
    stage: "waiting",
    dealer: [],
    hands: {},
    handNumber: 0,
    turn: null,
    settledPlayers: [],
    waitOut: [],
    shoe: buildShoe(),
    drawnCount: 0,
    message: "Share the code. When every player has posted a bet, the cards come out.",
    updatedAt: Date.now(),
  };
  rooms.set(code, room);
  room.message = "You are seated. Share the code — when every player has posted a bet, the cards come out.";
  saveRooms();
  return { room, playerId: hostId, playerToken: createRoomToken(code, hostId) };
}

export function joinBlackjackRoom(code: string, name: string) {
  loadRooms();
  const playerName = requirePlayerName(name);
  const room = rooms.get(code.trim().toUpperCase());
  if (!room) throw new Error("Room not found.");
  if (room.players.length >= room.maxPlayers) throw new Error("That table is full.");
  if (room.stage !== "waiting") throw new Error("A hand is running — join between hands.");
  const playerId = randomUUID();
  room.players.push({ id: playerId, name: playerName });
  room.message = "Post a bet to take your seat in the next deal.";
  touch(room);
  saveRooms();
  return { room, playerId, playerToken: createRoomToken(room.code, playerId) };
}

export function spectateBlackjackRoom(code: string, name: string) {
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

export function getBlackjackRoom(code: string) {
  loadRooms();
  return rooms.get(code.trim().toUpperCase());
}

function drawCard(room: BlackjackRoom): PokerCard | null {
  return drawFromShoe(room, () => {
    room.message = `The shoe was reshuffled after ${POKER_RESHUFFLE_AT} cards.`;
  });
}

// Dealing starts the moment every seated player has posted a bet: two cards each from the
// shared shoe, then the dealer's two.
function dealIfReady(room: BlackjackRoom) {
  if (room.players.length === 0) return;
  // every seat must choose (bet or sit this hand out), and somebody must actually bet
  const undecided = room.players.filter((player) => !room.hands[player.id] && !room.waitOut.includes(player.id));
  if (undecided.length > 0) return;
  const betters = room.players.filter((player) => room.hands[player.id]);
  if (betters.length === 0) {
    room.message = "The whole table is sitting this hand out — bet to deal.";
    return;
  }
  room.handNumber += 1;
  room.stage = "playing";
  room.settledPlayers = [];
  betters.forEach((player) => {
    const hand = room.hands[player.id];
    hand.cards = [drawCard(room), drawCard(room)].filter(Boolean) as PokerCard[];
    hand.done = false;
    hand.doubled = false;
    hand.result = null;
    hand.profit = 0;
  });
  room.dealer = [drawCard(room), drawCard(room)].filter(Boolean) as PokerCard[];
  const dealerNatural = isBlackjackNatural(room.dealer);
  if (dealerNatural) {
    // The house has blackjack: naturals push, everyone else loses without any turns.
    room.players.forEach((player) => {
      const hand = room.hands[player.id];
      if (!hand) return; // sitting this hand out
      hand.done = true;
      if (isBlackjackNatural(hand.cards)) hand.result = "push";
      else hand.result = "lose";
    });
    room.turn = null;
    room.stage = "settled";
    room.message = "Dealer has blackjack — naturals push, the rest of the table loses.";
    return;
  }
  room.players.forEach((player) => {
    const hand = room.hands[player.id];
    if (!hand) return; // sitting this hand out
    if (isBlackjackNatural(hand.cards)) {
      hand.done = true;
      hand.result = "blackjack";
    }
  });
  // the dealt summary lists only players with cards (sitters hold none)
  const summary = room.players
    .map((player) => (room.hands[player.id] ? `${player.name} ${room.hands[player.id].bet}` : `${player.name} sits out`))
    .join(", ");
  room.turn = nextPlayerTurn(room, null);
  if (room.turn === null) {
    // everyone drew a natural — no turns to play, settle right away
    finishDealer(room);
    return;
  }
  room.message = `Hand #${room.handNumber} dealt (bets: ${summary}). Card actions to ${room.players.find((player) => player.id === room.turn)?.name ?? "the table"}.`;
}

function nextPlayerTurn(room: BlackjackRoom, afterId: string | null): string | null {
  const order = room.players.map((player) => player.id);
  const startIndex = afterId === null ? -1 : order.indexOf(afterId);
  for (let step = 1; step <= order.length; step += 1) {
    const index = (((startIndex + step) % order.length) + order.length) % order.length;
    const candidate = order[index];
    if (!room.hands[candidate] || room.hands[candidate].done) continue;
    return candidate;
  }
  return null;
}

// Once the last player is done, the dealer reveals, draws while the score is short of 17
// (soft 17 included, matching the single-player table), and the round settles.
function finishDealer(room: BlackjackRoom, forcedMessage?: string) {
  const liveHands = room.players.filter((player) => {
    const hand = room.hands[player.id];
    return hand !== undefined && hand.result === null && blackjackScore(hand.cards) <= 21;
  });
  if (liveHands.length > 0) {
    while (blackjackScore(room.dealer) < 17 || (blackjackScore(room.dealer) === 17 && blackjackSoft(room.dealer))) {
      const card = drawCard(room);
      if (!card) break;
      room.dealer.push(card);
    }
  }
  const dealerScore = blackjackScore(room.dealer);
  room.players.forEach((player) => {
    const hand = room.hands[player.id];
    if (!hand) return; // sitting this hand out
    if (hand.result === "blackjack") {
      hand.profit = round2(hand.bet * 0.5); // pays 3:2 of the original stake
      return;
    }
    if (hand.result !== null) return; // pushes against a dealer natural and busts: already decided
    const score = blackjackScore(hand.cards);
    if (score > 21) {
      hand.result = "bust";
      hand.profit = 0;
      return;
    }
    if (dealerScore > 21 || score > dealerScore) {
      hand.result = "win";
      hand.profit = hand.bet;
      return;
    }
    if (score === dealerScore) {
      hand.result = "push";
      hand.profit = 0;
      return;
    }
    hand.result = "lose";
    hand.profit = 0;
  });
  room.turn = null;
  room.stage = "settled";
  room.message = forcedMessage ?? `Dealer stands on ${dealerScore}. Wins pay 1:1, blackjack 3:2, pushes return.`;
}

function advanceTurn(room: BlackjackRoom, finishedId: string) {
  const next = nextPlayerTurn(room, finishedId);
  if (next) {
    room.turn = next;
    return;
  }
  finishDealer(room);
}

export function applyBlackjackAction(room: BlackjackRoom, playerId: string, action: BlackjackAction) {
  const isHost = room.hostId === playerId;
  const isPlayer = room.players.some((player) => player.id === playerId);
  if (!isHost && !isPlayer) throw new Error("You are not at this table.");

  if (action.type === "bet") {
    if (room.stage !== "waiting") throw new Error("Wait for the current hand to settle before betting.");
    if (!isPlayer) throw new Error("Join the table before placing a bet.");
    const amount = round2(action.amount);
    if (!Number.isFinite(amount) || amount < 1 || amount > BJ_MAX_BET) throw new Error(`Bets sit between 1 and ${BJ_MAX_BET} moose bucks.`);
    room.hands[playerId] = { cards: [], bet: amount, doubled: false, done: false, result: null, profit: 0 };
    room.waitOut = room.waitOut.filter((entry) => entry !== playerId);
    const waiting = room.players.filter((player) => !room.hands[player.id] && !room.waitOut.includes(player.id)).map((player) => player.name);
    if (waiting.length === 0) dealIfReady(room);
    else room.message = `Bet of ${amount} taken. Still waiting on ${waiting.join(", ")}.`;
    touch(room);
    saveRooms();
    return;
  }

  if (action.type === "wait") {
    // Sitting a hand out: no bet, no cards — unlocked once somebody else has bet.
    if (room.stage !== "waiting") throw new Error("Wait for the current hand to settle before sitting out.");
    if (!isPlayer) throw new Error("Join the table before choosing to sit out.");
    if (room.hands[playerId]) throw new Error("You already posted a bet for the next deal.");
    if (room.waitOut.includes(playerId)) throw new Error("You are already sitting this hand out.");
    const otherBets = room.players.filter((player) => player.id !== playerId && room.hands[player.id]).length;
    if (otherBets === 0) throw new Error("Sitting out unlocks after somebody else posts a bet.");
    room.waitOut.push(playerId);
    const chosen = room.players.filter((player) => room.hands[player.id] || room.waitOut.includes(player.id));
    if (chosen.length === room.players.length) dealIfReady(room);
    else room.message = `${room.players.find((player) => player.id === playerId)?.name ?? "A player"} sits this hand out (${chosen.length}/${room.players.length} chosen).`;
    touch(room);
    saveRooms();
    return;
  }

  if (action.type === "again") {
    // Picked "go again": the table holds the last hand on the felt until every seat chooses.
    if (room.stage !== "settled") throw new Error("Wait for the dealer to finish the current hand.");
    if (!isPlayer) throw new Error("Only seated players pick up another hand.");
    if (!room.settledPlayers.includes(playerId)) room.settledPlayers.push(playerId);
    const seated = room.players.length;
    if (room.settledPlayers.length >= seated) {
      room.stage = "waiting";
      room.hands = {};
      room.dealer = [];
      room.settledPlayers = [];
      room.waitOut = [];
      room.message = "Bets are open for the next deal — each player sets a fresh bet.";
    } else {
      room.message = `The last hand holds on the felt while the table decides (${room.settledPlayers.length}/${seated} picked go again).`;
    }
    touch(room);
    saveRooms();
    return;
  }

  if (action.type === "leave") {
    // Back to the lobby: the seat opens up wherever the table is in the round.
    if (!isPlayer) throw new Error("You are not seated at this table.");
    const leaver = room.players.find((player) => player.id === playerId);
    room.players = room.players.filter((player) => player.id !== playerId);
    room.hands = Object.fromEntries(Object.entries(room.hands).filter(([owned]) => owned !== playerId));
    room.settledPlayers = room.settledPlayers.filter((entry) => entry !== playerId);
    room.waitOut = room.waitOut.filter((entry) => entry !== playerId);
    if (room.players.length === 0) room.message = `${leaver?.name ?? "The player"} headed back to the lobby. The table is empty.`;
    else room.message = `${leaver?.name ?? "A player"} headed back to the lobby (${room.players.length} seated).`;
    const seated = room.players.length;
    if (room.stage === "settled" && seated > 0 && room.settledPlayers.length >= seated) {
      room.stage = "waiting";
      room.hands = {};
      room.dealer = [];
      room.settledPlayers = [];
      room.waitOut = [];
      room.message = "Bets are open for the next deal.";
    }
    touch(room);
    saveRooms();
    return;
  }

  if (room.stage !== "playing") throw new Error("No hand is running right now.");
  if (room.turn !== playerId) throw new Error("It is not your turn.");
  const hand = room.hands[playerId];
  if (!hand) throw new Error("You are sitting this hand out.");

  if (action.type === "hit") {
    const card = drawCard(room);
    if (!card) throw new Error("The shoe could not furnish a card.");
    hand.cards.push(card);
    const score = blackjackScore(hand.cards);
    if (score > 21) {
      hand.done = true;
      hand.result = "bust";
      room.message = `${room.players.find((player) => player.id === playerId)?.name ?? "A player"} busts on ${score}.`;
      advanceTurn(room, playerId);
    } else if (score === 21) {
      hand.done = true;
      room.message = `${room.players.find((player) => player.id === playerId)?.name ?? "A player"} drew ${describeBlackjackCard(card)} and stands on 21.`;
      advanceTurn(room, playerId);
    } else {
      room.message = `You drew ${describeBlackjackCard(card)} — ${score}. Hit, stand, or double?`;
    }
  } else if (action.type === "stand") {
    hand.done = true;
    room.message = `${room.players.find((player) => player.id === playerId)?.name ?? "A player"} stands.`;
    advanceTurn(room, playerId);
  } else if (action.type === "double") {
    if (hand.cards.length !== 2 || hand.doubled) throw new Error("Doubles are only an opening move.");
    if (round2(hand.bet * 2) > BJ_MAX_BET) throw new Error(`Doubling would pass the ${BJ_MAX_BET} moose buck table limit.`);
    const card = drawCard(room);
    if (!card) throw new Error("The shoe could not furnish a card.");
    hand.bet = round2(hand.bet * 2);
    hand.doubled = true;
    hand.cards.push(card);
    const score = blackjackScore(hand.cards);
    hand.done = true;
    if (score > 21) room.message = `${room.players.find((player) => player.id === playerId)?.name ?? "A player"} doubles and busts on ${score}.`;
    else room.message = `${room.players.find((player) => player.id === playerId)?.name ?? "A player"} doubles to ${hand.bet} and stands on ${score}.`;
    advanceTurn(room, playerId);
  } else {
    throw new Error("Unknown blackjack action.");
  }

  touch(room);
  saveRooms();
}

export function viewBlackjackRoom(room: BlackjackRoom, playerId: string): BlackjackRoomView {
  const isHost = room.hostId === playerId;
  const isPlayer = room.players.some((player) => player.id === playerId);
  const isSpectator = room.spectators.some((spectator) => spectator.id === playerId);
  if (!isHost && !isPlayer && !isSpectator) throw new Error("You are not in this room.");
  const holeHidden = room.stage === "playing"; // the AI dealer's hole card hides from every human
  const settled = room.stage === "settled";
  const presentHand = (hand: BlackjackHand | undefined) => {
    if (!hand) return null;
    return {
      cards: [...hand.cards],
      bet: hand.bet,
      doubled: hand.doubled,
      done: hand.done,
      result: settled ? hand.result : null,
      profit: settled ? hand.profit : 0,
      score: hand.cards.length > 0 ? blackjackScore(hand.cards) : 0,
    };
  };
  const ownHand = presentHand(room.hands[playerId]);
  return {
    code: room.code,
    playerName: room.players.find((player) => player.id === playerId)?.name ?? room.spectators.find((spectator) => spectator.id === playerId)?.name ?? (isHost ? room.hostName : "Player"),
    role: isPlayer ? "player" : "spectator",
    hostId: room.hostId,
    hostName: room.hostName,
    maxPlayers: room.maxPlayers,
    againCount: room.settledPlayers.length,
    players: room.players.map((player) => ({
      ...player,
      hand: presentHand(room.hands[player.id]),
      isTurn: room.turn === player.id,
      hasBet: Boolean(room.hands[player.id]),
      isSettled: room.settledPlayers.includes(player.id),
      sittingOut: room.waitOut.includes(player.id),
      votedAgain: room.settledPlayers.includes(player.id),
    })),
    spectators: room.spectators,
    stage: room.stage,
    handNumber: room.handNumber,
    dealerUp: room.dealer[0] ?? null,
    dealerCards: holeHidden ? room.dealer.slice(0, 1) : room.dealer,
    dealerScore: holeHidden ? null : room.dealer.length > 0 ? blackjackScore(room.dealer) : null,
    hand: isPlayer ? ownHand : null,
    isYourTurn: room.turn === playerId,
    turnName: room.turn ? room.players.find((player) => player.id === room.turn)?.name ?? null : null,
    canDouble: Boolean(ownHand && room.stage === "playing" && room.turn === playerId && ownHand.cards.length === 2 && !ownHand.doubled && round2(ownHand.bet * 2) <= BJ_MAX_BET),
    hasBet: Boolean(room.hands[playerId]),
    sittingOut: room.waitOut.includes(playerId),
    votedAgain: room.settledPlayers.includes(playerId),
    isSettled: room.settledPlayers.includes(playerId),
    myResult: settled && room.hands[playerId] ? room.hands[playerId].result : null,
    myProfit: settled && room.hands[playerId] ? room.hands[playerId].profit : 0,
    settlementComplete: room.settledPlayers.includes(playerId),
    settledCount: room.settledPlayers.length,
    playerCount: room.players.length,
    bettersCount: room.players.filter((player) => room.hands[player.id]).length,
    shoeRemaining: room.shoe.length,
    drawnCount: room.drawnCount,
    nextReshuffleIn: Math.max(POKER_RESHUFFLE_AT - room.drawnCount, 0),
    shoeSize: POKER_SHOE_SIZE,
    reshuffleAt: POKER_RESHUFFLE_AT,
    message: room.message,
    updatedAt: room.updatedAt,
  };
}
