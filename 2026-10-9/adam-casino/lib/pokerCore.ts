export const POKER_DECKS = 10;
export const POKER_SHOE_SIZE = POKER_DECKS * 52; // 520 physical cards
export const POKER_RESHUFFLE_AT = Math.floor(POKER_SHOE_SIZE * 0.7); // reshuffle after 364 draws
export const POKER_BLIND_OPTIONS = [2, 5, 10, 20] as const;
export const POKER_DEFAULT_BLIND = 10;
export const POKER_BUY_IN_MULTIPLIER = 50; // every player rebuys the same stack each hand
export const POKER_WIN_RATE = 0.95; // winning nets are credited at 95%, matching the other tables
export const POKER_MAX_PLAYERS = 8;

export type PokerSuit = "spades" | "hearts" | "diamonds" | "clubs";
export type PokerCard = { id: number; rank: number; suit: PokerSuit };
export type PokerBlindRole = "dealer" | "half" | "full" | "single";
export type PokerStage = "waiting" | "preflop" | "flop" | "turn" | "river" | "showdown";
export type PokerScore = { category: number; tiebreak: number[]; name: string };
export type PokerPotResult = { amount: number; winners: string[]; shares: Record<string, number> };
export type PokerShowdown = {
  handNumber: number;
  byFold: boolean;
  revealed: { seatId: string; name: string; cards: PokerCard[]; score: PokerScore }[];
  pots: PokerPotResult[];
  nets: Record<string, number>;
};
export type PokerSeat = {
  id: string;
  name: string;
  stack: number; // chips left to bet with
  bet: number; // chips posted this betting round
  chips: number; // chips posted this hand (side pot contributions)
  hole: PokerCard[];
  folded: boolean;
  allIn: boolean;
  acted: boolean;
  role: PokerBlindRole | null;
};
export type PokerTable = {
  seats: PokerSeat[];
  shoe: PokerCard[];
  drawnCount: number;
  board: PokerCard[];
  stage: PokerStage;
  dealerIndex: number;
  blind: number;
  currentBet: number;
  turnIndex: number | null;
  handNumber: number;
  showdown: PokerShowdown | null;
  message: string;
};
export type PokerMove = { type: "fold" | "check" | "call" | "bet" | "raise" | "allin" };

const suits: PokerSuit[] = ["spades", "hearts", "diamonds", "clubs"];

export const suitSymbols: Record<PokerSuit, string> = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };

export function rankLabel(rank: number) {
  if (rank === 14) return "A";
  if (rank === 13) return "K";
  if (rank === 12) return "Q";
  if (rank === 11) return "J";
  return String(rank);
}

export function rankName(rank: number) {
  const plurals: Record<number, string> = { 2: "Twos", 3: "Threes", 4: "Fours", 5: "Fives", 6: "Sixes", 7: "Sevens", 8: "Eights", 9: "Nines", 10: "Tens", 11: "Jacks", 12: "Queens", 13: "Kings", 14: "Aces" };
  return plurals[rank] ?? String(rank);
}

export function rankNameSingular(rank: number) {
  const names: Record<number, string> = { 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine", 10: "Ten", 11: "Jack", 12: "Queen", 13: "King", 14: "Ace" };
  return names[rank] ?? String(rank);
}

export function describeCard(card: PokerCard) {
  return `${suitSymbols[card.suit]}${rankLabel(card.rank)}`;
}

export function round2(value: number) {
  return Math.round(value * 100) / 100;
}

export function pokerBuyIn(blind: number) {
  return round2(blind * POKER_BUY_IN_MULTIPLIER);
}

function shuffle(cards: PokerCard[]) {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

// Ten decks in one shoe: identical cards are possible, so ids stay unique per physical card
// while rank+suit may repeat within a single hand.
export function buildShoe() {
  const shoe: PokerCard[] = [];
  for (let deck = 0; deck < POKER_DECKS; deck += 1) {
    suits.forEach((suit, suitIndex) => {
      for (let rank = 2; rank <= 14; rank += 1) shoe.push({ id: deck * 52 + suitIndex * 13 + (rank - 2), rank, suit });
    });
  }
  return shuffle(shoe);
}

function straightHighFrom(ranks: number[]): number | null {
  const present = new Set(ranks);
  for (let high = 14; high >= 6; high -= 1) {
    let run = true;
    for (let card = high - 4; card <= high; card += 1) if (!present.has(card)) { run = false; break; }
    if (run) return high;
  }
  if (present.has(14) && present.has(5) && present.has(4) && present.has(3) && present.has(2)) return 5; // the wheel
  return null;
}

const categoryNames: Record<number, (tiebreak: number[]) => string> = {
  0: (tb) => `High Card, ${rankNameSingular(tb[0])} high`,
  1: (tb) => `Pair of ${rankName(tb[0])}`,
  2: (tb) => `Two Pair, ${rankName(tb[0])} and ${rankName(tb[1])}`,
  3: (tb) => `Three of a Kind, ${rankName(tb[0])}`,
  4: (tb) => `Straight, ${rankNameSingular(tb[0])} high`,
  5: (tb) => `Flush, ${rankNameSingular(tb[0])} high`,
  6: (tb) => `Full House, ${rankName(tb[0])} over ${rankName(tb[1])}`,
  7: (tb) => `Four of a Kind, ${rankName(tb[0])}`,
  8: (tb) => `Straight Flush, ${rankNameSingular(tb[0])} high`,
};

// Best five-card hand from five to seven cards. With ten decks more than four copies of one
// rank is possible; counts >= 4 fold into the quads category, and flushes need five distinct
// ranks of the suit (duplicate copies of one card cannot extend a flush).
export function evaluatePokerHand(cards: PokerCard[]): PokerScore {
  const rankCounts = new Map<number, number>();
  const suitRanks = new Map<PokerSuit, Set<number>>();
  cards.forEach((card) => {
    rankCounts.set(card.rank, (rankCounts.get(card.rank) ?? 0) + 1);
    const forSuit = suitRanks.get(card.suit) ?? new Set<number>();
    forSuit.add(card.rank);
    suitRanks.set(card.suit, forSuit);
  });
  const distinct = [...rankCounts.keys()].sort((a, b) => b - a);
  const grouped = [...rankCounts.entries()].sort((a, b) => (b[1] - a[1]) || (b[0] - a[0]));
  const kickers = (taken: number[]) => distinct.filter((rank) => !taken.includes(rank));

  for (const ranks of suitRanks.values()) {
    if (ranks.size < 5) continue;
    const high = straightHighFrom([...ranks]);
    if (high !== null) return finish(8, [high]);
  }

  const quad = grouped.find(([, count]) => count >= 4);
  if (quad) return finish(7, [quad[0], ...kickers([quad[0]]).slice(0, 1)]);

  const triple = grouped.find(([, count]) => count >= 3);
  const pairForHouse = triple ? grouped.find(([rank, count]) => count >= 2 && rank !== triple[0]) : null;
  if (triple && pairForHouse) return finish(6, [triple[0], pairForHouse[0]]);

  const flushSuit = [...suitRanks.entries()].find(([, ranks]) => ranks.size >= 5);
  if (flushSuit) return finish(5, [...flushSuit[1]].sort((a, b) => b - a).slice(0, 5));

  const high = straightHighFrom(distinct);
  if (high !== null) return finish(4, [high]);

  if (triple) return finish(3, [triple[0], ...kickers([triple[0]]).slice(0, 2)]);
  const pairs = grouped.filter(([, count]) => count >= 2).map(([rank]) => rank).sort((a, b) => b - a);
  if (pairs.length >= 2) return finish(2, [pairs[0], pairs[1], ...kickers([pairs[0], pairs[1]]).slice(0, 1)]);
  if (pairs.length === 1) return finish(1, [pairs[0], ...kickers([pairs[0]]).slice(0, 3)]);
  return finish(0, distinct.slice(0, 5));

  function finish(category: number, tiebreak: number[]): PokerScore {
    return { category, tiebreak, name: categoryNames[category](tiebreak) };
  }
}

/** "win" / "tie" / "lose" from the first score's point of view. */
export function comparePokerScores(a: PokerScore, b: PokerScore): "win" | "tie" | "lose" {
  if (a.category !== b.category) return a.category > b.category ? "win" : "lose";
  const length = Math.max(a.tiebreak.length, b.tiebreak.length);
  for (let index = 0; index < length; index += 1) {
    const left = a.tiebreak[index] ?? 0;
    const right = b.tiebreak[index] ?? 0;
    if (left !== right) return left > right ? "win" : "lose";
  }
  return "tie";
}

export function pokerPot(table: PokerTable) {
  return round2(table.seats.reduce((total, seat) => total + seat.chips, 0));
}

export function pokerToCall(table: PokerTable, seat: PokerSeat) {
  return Math.min(Math.max(table.currentBet - seat.bet, 0), seat.stack);
}

function seatAfter(table: PokerTable, index: number, steps = 1) {
  const count = table.seats.length;
  return (((index + steps) % count) + count) % count;
}

function firstLiveActorAfter(table: PokerTable, fromIndex: number) {
  const count = table.seats.length;
  for (let step = 1; step <= count; step += 1) {
    const index = seatAfter(table, fromIndex, step);
    const seat = table.seats[index];
    if (!seat.folded && !seat.allIn && seat.stack > 0) return index;
  }
  return null;
}

function postChips(table: PokerTable, seatIndex: number, amount: number) {
  const seat = table.seats[seatIndex];
  const posted = Math.min(round2(Math.max(amount, 0)), seat.stack);
  seat.stack = round2(seat.stack - posted);
  seat.bet = round2(seat.bet + posted);
  seat.chips = round2(seat.chips + posted);
  if (seat.stack <= 0) seat.allIn = true;
  return posted;
}

/** Sets up one hand: rotate the button, post blinds (51 Worldwide style), deal two cards each. */
export function startPokerHand(table: PokerTable) {
  const count = table.seats.length;
  if (count < 2) throw new Error("The table needs at least two players.");
  table.handNumber += 1;
  table.dealerIndex = seatAfter(table, table.dealerIndex, 1);
  table.board = [];
  table.currentBet = 0;
  table.showdown = null;
  table.stage = "preflop";
  table.turnIndex = null;
  table.seats.forEach((seat, index) => {
    seat.bet = 0;
    seat.chips = 0;
    seat.folded = false;
    seat.allIn = false;
    seat.acted = false;
    seat.role = null;
    seat.hole = [];
    if (index === table.dealerIndex) seat.role = "dealer";
  });
  // 51 Worldwide blinds: with four or more players the two seats left of the dealer post a half
  // blind and a full blind; with two or three players there is one blind. The standing bet is
  // whatever was actually posted, in case a short-stacked seat is all-in less than the blind.
  if (count >= 4) {
    const halfIndex = seatAfter(table, table.dealerIndex, 1);
    const fullIndex = seatAfter(table, table.dealerIndex, 2);
    table.seats[halfIndex].role = "half";
    const halfPost = postChips(table, halfIndex, round2(table.blind / 2));
    table.seats[fullIndex].role = "full";
    const fullPost = postChips(table, fullIndex, table.blind);
    table.currentBet = Math.max(halfPost, fullPost);
  } else {
    const singleIndex = seatAfter(table, table.dealerIndex, 1);
    table.seats[singleIndex].role = "single";
    table.currentBet = postChips(table, singleIndex, table.blind);
  }
  for (let round = 0; round < 2; round += 1) {
    for (let step = 1; step <= count; step += 1) {
      const index = seatAfter(table, table.dealerIndex, step);
      const card = drawShoeCard(table);
      if (card) table.seats[index].hole.push(card);
    }
  }
  const lastBlindIndex = count >= 4 ? seatAfter(table, table.dealerIndex, 2) : seatAfter(table, table.dealerIndex, 1);
  table.turnIndex = firstLiveActorAfter(table, lastBlindIndex);
  const half = table.seats.find((seat) => seat.role === "half");
  const full = table.seats.find((seat) => seat.role === "full");
  const single = table.seats.find((seat) => seat.role === "single");
  table.message = count >= 4
    ? `${half?.name ?? "?"} posts the ${round2(table.blind / 2)} half blind, ${full?.name ?? "?"} posts the ${table.blind} blind.`
    : `${single?.name ?? "?"} posts the single ${table.blind} blind.`;
}

/** Pulls one card off the shoe, reshuffling once 364 cards have been drawn. Operates on any
 *  state that keeps a ten-deck shoe — poker tables and blackjack rooms both use it. */
export type ShoeState = { shoe: PokerCard[]; drawnCount: number };

export function drawFromShoe(state: ShoeState, onReshuffle?: () => void): PokerCard | null {
  if (state.drawnCount >= POKER_RESHUFFLE_AT) {
    state.shoe = buildShoe();
    state.drawnCount = 0;
    onReshuffle?.();
  }
  const card = state.shoe.shift();
  if (card) state.drawnCount += 1;
  return card ?? null;
}

/** Pulls one card off a poker table's shoe. */
export function drawShoeCard(table: PokerTable): PokerCard | null {
  return drawFromShoe(table, () => {
    table.message = `The shoe was reshuffled after ${POKER_RESHUFFLE_AT} cards.`;
  });
}

function reopenAction(table: PokerTable, raiserIndex: number) {
  table.seats.forEach((seat, index) => {
    if (index === raiserIndex || seat.folded || seat.allIn) return;
    seat.acted = false;
  });
}

export function applyPokerMove(table: PokerTable, seatId: string, move: PokerMove) {
  if (table.stage === "waiting") throw new Error("Waiting for the table to ready up.");
  if (table.stage === "showdown") throw new Error("The hand is over.");
  if (table.turnIndex === null) throw new Error("No player may act right now.");
  const index = table.seats.findIndex((seat) => seat.id === seatId);
  if (index < 0) throw new Error("You are not seated at this table.");
  if (table.turnIndex !== index) throw new Error("It is not your turn.");
  const seat = table.seats[index];
  if (seat.folded) throw new Error("You have already folded this hand.");
  if (seat.stack <= 0) throw new Error("You have no chips left in this hand.");
  const toCall = pokerToCall(table, seat);

  if (move.type === "fold") {
    seat.folded = true;
  } else if (move.type === "check") {
    if (toCall > 0) throw new Error(`There is a bet of ${toCall} to call.`);
  } else if (move.type === "call") {
    if (toCall > 0) postChips(table, index, toCall); // calling with nothing owed behaves as a check
  } else if (move.type === "allin") {
    const level = round2(seat.bet + seat.stack);
    postChips(table, index, seat.stack);
    if (level > table.currentBet) {
      table.currentBet = level;
      reopenAction(table, index);
    }
  } else {
    // bet / raise with the 51WW fixed sizing: an opening bet is the blind and a raise adds the
    // blind on top of the current bet; falling short all-in only calls.
    if (table.currentBet <= 0 && move.type === "raise") throw new Error("Nothing to raise — bet instead.");
    if (table.currentBet > 0 && move.type === "bet") throw new Error("A bet is already standing — raise instead.");
    const target = table.currentBet <= 0 ? table.blind : round2(table.currentBet + table.blind);
    const due = round2(target - seat.bet);
    postChips(table, index, due);
    const level = seat.bet;
    if (level > table.currentBet) {
      table.currentBet = level;
      reopenAction(table, index);
    }
  }
  seat.acted = true;
  progressTable(table, index);
}

/** Closes betting rounds, runs out the board when nobody else can act, and settles the hand. */
export function progressTable(table: PokerTable, actorIndex: number) {
  while (true) {
    const live = table.seats.filter((seat) => !seat.folded);
    if (live.length <= 1) {
      awardByFold(table, live[0] ?? null);
      return;
    }
    const closed = live.every((seat) => seat.allIn || (seat.acted && seat.bet === table.currentBet));
    if (!closed) {
      table.turnIndex = nextTurnIndex(table, actorIndex);
      return;
    }
    if (table.stage === "river") {
      settlePokerShowdown(table);
      return;
    }
    dealNextStreet(table);
    const actors = live.filter((seat) => seat.stack > 0 && !seat.allIn);
    if (actors.length < 2) {
      // Fewer than two players can act — no more betting: reveal the rest of the board.
      table.seats.forEach((seat) => { seat.acted = true; seat.bet = 0; });
      continue;
    }
    table.currentBet = 0;
    table.turnIndex = firstActorAfter(table, table.dealerIndex);
    return;
  }
}

function nextTurnIndex(table: PokerTable, actorIndex: number): number | null {
  const count = table.seats.length;
  for (let step = 1; step <= count; step += 1) {
    const index = seatAfter(table, actorIndex, step);
    const seat = table.seats[index];
    if (seat.folded || seat.allIn || seat.stack <= 0) continue;
    if (!seat.acted || seat.bet < table.currentBet) return index;
  }
  return null;
}

function firstActorAfter(table: PokerTable, fromIndex: number) {
  const count = table.seats.length;
  for (let step = 1; step <= count; step += 1) {
    const index = seatAfter(table, fromIndex, step);
    const seat = table.seats[index];
    if (!seat.folded && !seat.allIn && seat.stack > 0) return index;
  }
  return null;
}

function dealNextStreet(table: PokerTable) {
  const streetDraws: Record<string, number> = { preflop: 3, flop: 1, turn: 1 };
  const count = streetDraws[table.stage] ?? 1;
  for (let index = 0; index < count; index += 1) {
    const card = drawShoeCard(table);
    if (card) table.board.push(card);
  }
  table.stage = table.stage === "preflop" ? "flop" : table.stage === "flop" ? "turn" : "river";
  table.seats.forEach((seat) => { seat.bet = 0; seat.acted = false; });
  table.currentBet = 0;
}

function awardByFold(table: PokerTable, winner: PokerSeat | null) {
  const pot = pokerPot(table);
  if (winner) winner.stack = round2(winner.stack + pot);
  const nets: Record<string, number> = {};
  const buyIn = pokerBuyIn(table.blind);
  table.seats.forEach((seat) => { nets[seat.id] = round2(seat.stack - buyIn); });
  table.showdown = {
    handNumber: table.handNumber,
    byFold: true,
    revealed: [],
    pots: winner ? [{ amount: pot, winners: [winner.id], shares: { [winner.id]: pot } }] : [],
    nets,
  };
  table.stage = "showdown";
  table.turnIndex = null;
  table.currentBet = 0;
  table.seats.forEach((seat) => { seat.bet = 0; seat.chips = 0; }); // the pot is paid out
  table.message = winner ? `${winner.name} wins the pot of ${pot} — everyone else folded.` : "The hand ended.";
}

/** Settles the hand at showdown: layered side pots, splits, and stacked chips. Also exported
 *  for tests that craft finished tables. Side pots are cut at each distinct contribution level:
 *  everyone who posted at least that much funds the layer, folded players are dead money, only
 *  live callers that reached the level are eligible, and unclaimed money rides with the champion. */
export function settlePokerShowdown(table: PokerTable) {
  const live = table.seats.filter((seat) => !seat.folded);
  const scored = live.map((seat) => ({ seat, score: evaluatePokerHand([...seat.hole, ...table.board]) }));
  scored.sort((a, b) => {
    const order = comparePokerScores(a.score, b.score);
    return order === "win" ? -1 : order === "lose" ? 1 : 0;
  });
  const revealed = scored.map((entry) => ({ seatId: entry.seat.id, name: entry.seat.name, cards: [...entry.seat.hole], score: entry.score }));

  const levels = [...new Set(table.seats.map((seat) => seat.chips).filter((value) => value > 0))].sort((a, b) => a - b);
  const layers: { amount: number; eligibleIds: string[] }[] = [];
  let prev = 0;
  let dead = 0;
  for (const level of levels) {
    let amount = 0;
    for (const seat of table.seats) {
      if (seat.chips >= level) amount = round2(amount + level - prev);
      else if (seat.chips > prev) amount = round2(amount + seat.chips - prev);
    }
    const eligibleIds = table.seats.filter((seat) => !seat.folded && seat.chips >= level).map((seat) => seat.id);
    if (eligibleIds.length === 0) dead = round2(dead + amount);
    else layers.push({ amount, eligibleIds });
    prev = level;
  }
  if (dead > 0 && scored.length > 0) layers.push({ amount: dead, eligibleIds: [scored[0].seat.id] });

  const pots: PokerPotResult[] = layers.map((layer) => ({ amount: layer.amount, winners: [], shares: {} }));
  layers.forEach((layer, potIndex) => {
    const pot = pots[potIndex];
    const contenders = scored.filter((entry) => layer.eligibleIds.includes(entry.seat.id));
    if (contenders.length === 0) return;
    const best = contenders[0].score;
    const winners = contenders
      .filter((entry) => comparePokerScores(entry.score, best) === "tie")
      .map((entry) => entry.seat.id)
      .sort((a, b) => {
        const count = table.seats.length;
        const offset = (seatIndex: number) => (((seatIndex - table.dealerIndex) % count) + count) % count;
        return offset(table.seats.findIndex((seat) => seat.id === a)) - offset(table.seats.findIndex((seat) => seat.id === b));
      });
    let remaining = pot.amount;
    winners.forEach((winnerId, index) => {
      const count = winners.length - index;
      const share = index === winners.length - 1 ? remaining : round2(remaining / count);
      remaining = round2(remaining - share);
      pot.shares[winnerId] = round2((pot.shares[winnerId] ?? 0) + share);
      const seat = table.seats.find((candidate) => candidate.id === winnerId);
      if (seat) seat.stack = round2(seat.stack + share);
    });
    pot.winners = winners;
  });

  const nets: Record<string, number> = {};
  const buyIn = pokerBuyIn(table.blind);
  table.seats.forEach((seat) => { nets[seat.id] = round2(seat.stack - buyIn); });
  table.showdown = { handNumber: table.handNumber, byFold: false, revealed, pots, nets };
  table.stage = "showdown";
  table.turnIndex = null;
  table.currentBet = 0;
  table.seats.forEach((seat) => { seat.bet = 0; seat.chips = 0; }); // the pot is paid out
  const summary = pots
    .filter((pot) => pot.winners.length > 0)
    .map((pot) => {
      const names = pot.winners.map((winnerId) => table.seats.find((seat) => seat.id === winnerId)?.name ?? "?");
      const score = scored.find((entry) => entry.seat.id === pot.winners[0])?.score.name ?? "";
      const verb = pot.winners.length === 1 ? "takes" : "split";
      return `${names.join(" & ")} ${verb} ${pot.amount} with ${score}`;
    })
    .join("; ");
  table.message = summary ? `Showdown — ${summary}.` : "Showdown — the pot was returned.";
}

/** Live score for one seat (hole cards + board) while the hand is still running. */
export function pokerScoreFor(table: PokerTable, seatId: string): PokerScore | null {
  const seat = table.seats.find((candidate) => candidate.id === seatId);
  if (!seat || seat.folded) return null;
  if (seat.hole.length < 2 || table.board.length < 3) return null;
  return evaluatePokerHand([...seat.hole, ...table.board]);
}

export function createPokerTable(players: { id: string; name: string }[], blind: number): PokerTable {
  return {
    seats: players.map((player) => ({ id: player.id, name: player.name, stack: 0, bet: 0, chips: 0, hole: [], folded: false, allIn: false, acted: false, role: null })),
    shoe: buildShoe(),
    drawnCount: 0,
    board: [],
    stage: "waiting",
    dealerIndex: -1, // startPokerHand rotates the button, so the first hand opens with seat 0
    blind,
    currentBet: 0,
    turnIndex: null,
    handNumber: 0,
    showdown: null,
    message: "Waiting for the table to ready up.",
  };
}

// Rehydrating a persisted table: fill in fields that predate the current save shape.
export function normalizePokerTable(table: PokerTable) {
  table.seats.forEach((seat) => {
    seat.bet ??= 0;
    seat.chips ??= 0;
    seat.hole ??= [];
    seat.folded ??= false;
    seat.allIn ??= false;
    seat.acted ??= false;
    seat.role ??= null;
  });
  table.handNumber ??= 0;
  table.board ??= [];
}
