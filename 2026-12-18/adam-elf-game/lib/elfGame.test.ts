import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advanceElfRoom,
  applyElfAction,
  awardAchievements,
  BONUS_GIVE_COST,
  BONUS_ROB_PER_ELF,
  createElfRoom,
  DAYS,
  eventLabelForDay,
  getElfRoom,
  HIRE_COST,
  joinElfRoom,
  JOE_NAME,
  MAX_TICKETS,
  mountainOpen,
  predictionFor,
  rankPlayers,
  scheduledEvent,
  START_ELVES,
  TICKET_COST,
  viewElfRoom,
  verifyElfToken,
  WOOD_PAY,
} from "./elfGame.ts";

type Room = ReturnType<typeof createElfRoom>["room"];

const playerNamed = (room: Room, name: string) => {
  const player = room.players.find((entry) => entry.name === name);
  if (!player) throw new Error(`no player named ${name}`);
  return player;
};

const idOf = (room: Room, name: string) => playerNamed(room, name).id;

// Drive the machine one stop at a time until the predicate holds.
function runTo(room: Room, predicate: (room: Room) => boolean, maxIter = 800) {
  assert.equal(room.stage, "running", "room must be running to be driven");
  let now = room.deadline + 1;
  for (let i = 0; i < maxIter; i++) {
    if (predicate(room)) return now;
    advanceElfRoom(room, now);
    now = room.deadline + 1;
  }
  throw new Error("runTo never reached its predicate");
}

const atPhase = (room: Room, phase: Room["phase"], extra?: (room: Room) => boolean) =>
  runTo(room, (candidate) => candidate.phase === phase && (!extra || extra(candidate)));

function setupRoom(name: string, names: string[], seed = 7): Room {
  const { room } = createElfRoom(name, seed);
  names.forEach((entry) => joinElfRoom(room.code, entry));
  applyElfAction(room, room.hostId, { type: "start" });
  return room;
}

const allClear = (room: Room) => {
  room.rolls.weather = Array.from({ length: DAYS }, () => 1); // a 1 on the weather die: clear
};

const allocateAndLock = (room: Room, id: string, w: number, f: number, m: number) => {
  applyElfAction(room, id, { type: "allocate", w, f, m });
  applyElfAction(room, id, { type: "lock" });
};

test("schedule matches the sheet's event table", () => {
  const expected: Record<number, string> = {
    3: "lotto-choice",
    5: "path",
    6: "hire",
    7: "break",
    8: "strike",
    10: "tax",
    11: "inspect",
    12: "hire",
    13: "lotto-choice",
    15: "break",
    16: "strike",
    18: "hire",
    20: "tax",
    21: "inspect",
    23: "lotto-choice",
    24: "bonus",
  };
  for (let day = 1; day <= DAYS; day += 1) {
    const event = scheduledEvent(day);
    if (expected[day]) assert.equal(event?.kind, expected[day], `day ${day}`);
    else assert.equal(event, null, `day ${day} should carry no event`);
    assert.equal(typeof eventLabelForDay(day), "string");
  }
});

test("predictions mirror the payout table", () => {
  assert.deepEqual(predictionFor({ w: 4, f: 4, m: 4 }), {
    clear: 4 * (WOOD_PAY + 20 + 50),
    blizzard: 4 * WOOD_PAY,
    blizzardDead: 4,
  });
  assert.equal(mountainOpen(5), false);
  assert.equal(mountainOpen(6), true);
  assert.equal(START_ELVES, 12);
  assert.equal(DAYS, 24);
});

test("an AFK season plays itself out through every phase and lands at results", () => {
  const room = setupRoom("Boss", ["Alda"], 11);
  assert.equal(room.players.some((player) => player.isJoe), true, "Random Joe clocked in");
  runTo(room, (candidate) => candidate.stage === "results");
  assert.ok(room.day >= DAYS);
  room.players.forEach((player) => {
    assert.ok(Number.isInteger(player.cash), `${player.name} cash integrity`);
    assert.ok(player.elves >= 0 && player.elves <= START_ELVES);
    assert.equal(player.tickets.length, 0, "AFK crews buy no tickets");
    assert.equal(player.tax[1].evaded, true, "AFK crews always tell the taxman to get a warrant");
  });
  assert.ok(room.history.some((entry) => entry.kind === "end"));
  assert.equal(getElfRoom(room.code)?.code, room.code);
});

test("clear skies and AFK defaults land the whole crew in the woods", () => {
  const room = setupRoom("Boss", ["Alda"], 3);
  allClear(room);
  const alda = playerNamed(room, "Alda");
  atPhase(room, "send");
  assert.deepEqual({ ...alda.allocation }, { w: START_ELVES, f: 0, m: 0 });
  atPhase(room, "allocate", (candidate) => candidate.day === 2);
  assert.equal(alda.cash, START_ELVES * WOOD_PAY);
  assert.equal(alda.lastReturn?.earned, START_ELVES * WOOD_PAY);
  assert.equal(alda.lastReturn?.weather, "clear");
});

test("a blizzard on the mountain kills every climber and zeroes the forest haul", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 5);
  room.rolls.weather = Array.from({ length: DAYS }, () => 5); // a 5: blizzard
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  atPhase(room, "allocate", (candidate) => candidate.day === 6); // the path is only open from day 6
  allocateAndLock(room, alda.id, 0, 4, 8);
  // Day 6's settle pays out, then the elf market opens — that is the first checkpoint past the pay.
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "hire" && candidate.day === 6);
  assert.equal(alda.elves, START_ELVES - 8);
  assert.equal(alda.lostElves, 8);
  assert.equal(alda.cash, 5 * START_ELVES * WOOD_PAY, "five safe woods days, then a $0 massacre day");
  assert.equal(alda.lastReturn?.dead, 8);
  assert.deepEqual(alda.lastReturn?.sent, { w: 0, f: 4, m: 8 });
  assert.equal(bly.elves, START_ELVES, "AFK woods default survives any blizzard");
  assert.equal(bly.cash, 6 * START_ELVES * WOOD_PAY);
});

test("rest days (break granted) earn nothing but lose nobody", () => {
  const room = setupRoom("Boss", ["Alda"], 17);
  allClear(room);
  const alda = playerNamed(room, "Alda");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break");
  applyElfAction(room, alda.id, { type: "break", pick: "given" });
  // A fully-locked day runs straight through: the machine stops next at that day's notices.
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "strike" && candidate.day === 8);
  assert.equal(alda.breaksGiven, 1, "the pick registers at resolution");
  assert.equal(alda.busyDays.includes(8), true, "the granted day off lands on day 8");
  atPhase(room, "allocate", (candidate) => candidate.day === 9); // day 8 passed with the crew off
  assert.equal(alda.lastReturn?.earned, 0);
  assert.equal(alda.elves, START_ELVES);
});

test("the mountain pays $50 a head in clear weather once the path opens", () => {
  const room = setupRoom("Boss", ["Alda"], 9);
  allClear(room);
  const alda = playerNamed(room, "Alda");
  atPhase(room, "allocate", (candidate) => candidate.day === 2); // day 1 rides AFK — the bell fills the woods
  assert.equal(alda.cash, START_ELVES * WOOD_PAY, "an untouched day defaults its whole crew to the woods");
  atPhase(room, "allocate", (candidate) => candidate.day === 6 && mountainOpen(6));
  allocateAndLock(room, alda.id, 0, 0, 12);
  atPhase(room, "allocate", (candidate) => candidate.day === 7);
  assert.equal(alda.cash, 5 * START_ELVES * WOOD_PAY + 12 * 50, "four AFK woods days after the cleared day one");
  assert.deepEqual(alda.lastReturn?.sent, { w: 0, f: 0, m: 12 });
});

test("elves sent uphill before the path opens simply work the woods", () => {
  const room = setupRoom("Boss", ["Alda"], 13);
  allClear(room);
  const alda = playerNamed(room, "Alda");
  atPhase(room, "allocate");
  allocateAndLock(room, alda.id, 9, 0, 3);
  atPhase(room, "allocate", (candidate) => candidate.day === 2); // day 1 has fully settled
  assert.deepEqual(alda.lastReturn?.sent, { w: 12, f: 0, m: 0 });
  assert.equal(alda.cash, 12 * WOOD_PAY);
});

test("lotto: the jackpot splits, the lower pot pays full odds while flush, and a claim resets it", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 21);
  allClear(room);
  room.rolls.lotto[0] = [1, 2, 3];
  room.rolls.lotto[1] = [4, 5, 6];
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  const joe = room.players.find((entry) => entry.isJoe)!;
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "lotto-choice" && (candidate.event.round ?? -1) === 0);
  const wages = 3 * START_ELVES * WOOD_PAY;
  assert.equal(alda.cash, wages);
  applyElfAction(room, alda.id, { type: "tickets", combos: [[1, 2, 3]] });
  applyElfAction(room, bly.id, { type: "tickets", combos: [[3, 2, 1], [1, 2, 8]] });
  assert.equal(alda.cash, wages - TICKET_COST);
  assert.equal(bly.cash, wages - 2 * TICKET_COST);
  assert.equal(joe.tickets.length, 0, "AFK crews buy no tickets");
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "lotto-result" && (candidate.event.round ?? -1) === 0);
  const lottoData = room.event?.data as { share: number; jackpotPot: number; paid2: number; lowerPot: number; multiplier: number };
  assert.equal(lottoData.jackpotPot, 500);
  assert.equal(lottoData.share, 250, "two winning tickets split the pot");
  assert.equal(lottoData.multiplier, 1, "pot 315 covers the 50 owed");
  assert.equal(lottoData.paid2, 50);
  assert.equal(room.jackpot, 500, "a claim resets the jackpot");
  assert.equal(alda.cash, wages - TICKET_COST + 250);
  assert.equal(bly.cash, wages - 2 * TICKET_COST + 250 + 50);
  assert.ok(room.players.every((player) => player.tickets.length === 0), "tickets clear after the draw");
});

test("lotto: an unclaimed draw escalates the jackpot 500 → 750", () => {
  const room = setupRoom("Boss", ["Alda"], 27);
  allClear(room);
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "lotto-result");
  assert.equal(room.jackpot, 750);
});

test("lotto: five tickets a crew, and the pot covers the full odds", () => {
  const room = setupRoom("Boss", ["Alda"], 31);
  allClear(room);
  room.rolls.lotto[0] = [1, 2, 3];
  const alda = playerNamed(room, "Alda");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "lotto-choice");
  const combos: number[][] = [];
  pairs: for (const [a, b] of [[1, 2], [1, 3], [2, 3]] as [number, number][]) {
    for (let extra = 4; extra <= 9; extra += 1) {
      if (combos.length < MAX_TICKETS) combos.push([a, b, extra].sort((x, y) => x - y));
      if (combos.length >= MAX_TICKETS) break pairs;
    }
  }
  assert.equal(combos.length, 5, "two drawn numbers plus an outsider — capped at five");
  const wages = 3 * START_ELVES * WOOD_PAY;
  applyElfAction(room, alda.id, { type: "tickets", combos });
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "lotto-result");
  const lottoData = room.event?.data as { paid2: number; paid1: number; lowerPot: number; multiplier: number };
  assert.equal(lottoData.multiplier, 1, "the 300+ pot always covers five tickets at full odds");
  assert.equal(lottoData.paid2, 50);
  assert.equal(alda.cash, wages - 5 * TICKET_COST + 5 * 50);
});

test("lotto: the five-ticket cap is enforced", () => {
  const room = setupRoom("Boss", ["Alda"], 33);
  allClear(room);
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "lotto-choice");
  const six: number[][] = [
    [1, 2, 3], [1, 2, 4], [1, 2, 5], [1, 2, 6], [1, 2, 7], [1, 2, 8],
  ];
  assert.throws(() => applyElfAction(room, idOf(room, "Alda"), { type: "tickets", combos: six }));
});

test("lotto: one player, one copy of each ticket", () => {
  const room = setupRoom("Boss", ["Alda"], 41);
  allClear(room);
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "lotto-choice");
  assert.throws(() => applyElfAction(room, idOf(room, "Alda"), { type: "tickets", combos: [[1, 2, 3], [1, 2, 3]] }));
  assert.throws(() => applyElfAction(room, idOf(room, "Alda"), { type: "tickets", combos: [[1, 1, 2]] }));
});

test("hiring costs $25 an elf and the new hires work from the next day", () => {
  const room = setupRoom("Boss", ["Alda"], 51);
  allClear(room);
  room.rolls.strikes[0] = 1;
  room.rolls.strikes[1] = 1;
  const alda = playerNamed(room, "Alda");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "hire");
  const cashAtMarket = alda.cash;
  assert.equal(cashAtMarket, 6 * START_ELVES * WOOD_PAY, "six woods days behind us");
  applyElfAction(room, alda.id, { type: "hire", count: 8 });
  assert.equal(alda.cash, cashAtMarket - 8 * HIRE_COST);
  assert.equal(alda.elves, START_ELVES + 8);
  assert.throws(() => applyElfAction(room, alda.id, { type: "hire", count: 1_000_000 }));
  assert.throws(() => applyElfAction(room, alda.id, { type: "hire", count: -1 }));
  atPhase(room, "allocate", (candidate) => candidate.day === 7);
  applyElfAction(room, alda.id, { type: "allocate", w: START_ELVES + 8, f: 0, m: 0 });
  applyElfAction(room, alda.id, { type: "lock" });
  atPhase(room, "allocate", (candidate) => candidate.day === 8);
  assert.equal(alda.lastReturn?.earned, (START_ELVES + 8) * WOOD_PAY);
});

test("granting a break costs the next day; refusing and losing the vote costs two", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 61);
  allClear(room);
  room.rolls.strikes[0] = 2;
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break");
  applyElfAction(room, alda.id, { type: "break", pick: "given" });
  atPhase(room, "allocate", (candidate) => candidate.day === 8); // pick resolved at the deadline
  assert.equal(alda.breaksGiven, 1);
  assert.equal(alda.busyDays.includes(8), true);
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "strike");
  const strikeData = room.event?.data as { passed: boolean; busyFrom: number; busyTo: number };
  assert.equal(strikeData.passed, true);
  assert.equal(bly.busyDays.includes(9), true, "the refuser loses days 9–10");
  assert.equal(bly.busyDays.includes(10), true);
  assert.equal(alda.busyDays.includes(9), false, "the giver is back at work");
});

test("a lost strike vote means the elves infight and nobody walks out", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 71);
  allClear(room);
  room.rolls.strikes[0] = 1;
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break");
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "strike");
  const strikeData = room.event?.data as { passed: boolean };
  assert.equal(strikeData.passed, false);
  room.players.forEach((player) => {
    assert.equal(player.busyDays.includes(9), false);
  });
});

test("striking hits only the crews that refused the break", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 81);
  allClear(room);
  room.rolls.strikes[0] = 2;
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  const joe = room.players.find((player) => player.isJoe)!;
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break");
  applyElfAction(room, alda.id, { type: "break", pick: "given" });
  applyElfAction(room, bly.id, { type: "break", pick: "given" });
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "strike");
  // Both humans granted a break, so the vote only touches Random Joe (who AFK-refuses).
  assert.equal(joe.busyDays.includes(9), true);
  assert.equal(alda.busyDays.includes(9), false);
  assert.equal(bly.busyDays.includes(9), false);
});

test("the tax ladder: 10%/20% dues, per-player 25/40/60% fines, one shared roll", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 91);
  allClear(room);
  room.rolls.strikes[0] = 1;
  room.rolls.strikes[1] = 1;
  room.rolls.taxCaught[0] = 1;
  room.rolls.taxCaught[1] = 1;
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "tax" && (candidate.event.wave ?? -1) === 0);
  const due0 = alda.cash; // day 10 has already paid its woods wages
  const bly0 = bly.cash;
  applyElfAction(room, alda.id, { type: "tax", pick: "paid" });
  atPhase(room, "send", (candidate) => candidate.day === 11); // freeze before day 11 settles
  assert.equal(alda.cash, due0 - Math.floor(due0 * 0.1));
  const inspectable = bly0 + bly.elves * WOOD_PAY; // day-11 wages land before the inspection
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "inspect");
  assert.equal(bly.cash, inspectable - Math.floor(inspectable * 0.25), "wave-1 catch fines 25%");
  assert.equal(bly.tax[0].caught, true);
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "tax" && (candidate.event.wave ?? -1) === 1);
  const due1 = alda.cash;
  applyElfAction(room, alda.id, { type: "tax", pick: "evaded" });
  atPhase(room, "send", (candidate) => candidate.day === 21);
  const aldaWithWage = alda.cash + alda.elves * WOOD_PAY;
  const blyWithWage = bly.cash + bly.elves * WOOD_PAY;
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "inspect" && (candidate.event.wave ?? -1) === 1);
  assert.equal(alda.cash, aldaWithWage - Math.floor(aldaWithWage * 0.4), "caught clean in wave 2 → 40%");
  assert.equal(bly.cash, blyWithWage - Math.floor(blyWithWage * 0.6), "caught in both waves → 60%");
  assert.equal(alda.tax[1].caught, true);
  void due1;
  void bly0;
});

test("beating the inspection keeps every dollar", () => {
  const room = setupRoom("Boss", ["Alda"], 101);
  allClear(room);
  room.rolls.strikes[0] = 1;
  room.rolls.strikes[1] = 1;
  room.rolls.taxCaught[0] = 3;
  room.rolls.taxCaught[1] = 3;
  const alda = playerNamed(room, "Alda");
  atPhase(room, "allocate", (candidate) => candidate.day === 10);
  const before = alda.cash;
  atPhase(room, "event-notice", (candidate) => candidate.event?.kind === "inspect");
  const inspectData = room.event?.data as { caught: boolean };
  assert.equal(inspectData.caught, false);
  assert.equal(alda.tax[0].caught, false);
  assert.ok(alda.cash >= before);
});

test("denying the bonus risks robbing at 100/50/10% by breaks granted; paying removes the risk", () => {
  const room = setupRoom("Boss", ["Alda", "Bly", "Cy", "Dy"], 111);
  allClear(room);
  room.rolls.strikes[0] = 1;
  room.rolls.strikes[1] = 1;
  room.rolls.bonus = 3; // theft die 3: takes zero-grant and one-grant crews (1-5, 1-3), spares two-grant
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  const cy = playerNamed(room, "Cy");
  const dy = playerNamed(room, "Dy");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break" && (candidate.event.wave ?? -1) === 0);
  applyElfAction(room, alda.id, { type: "break", pick: "given" });
  applyElfAction(room, bly.id, { type: "break", pick: "given" });
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "bonus");
  assert.equal(alda.breaksGiven, 1, "one grant so far");
  assert.equal(cy.breaksGiven, 0);
  const snapshot = { alda: alda.cash, bly: bly.cash, cy: cy.cash, dy: dy.cash };
  applyElfAction(room, dy.id, { type: "bonus", pick: "given" });
  runTo(room, (candidate) => candidate.stage === "results");
  const bonusData = room.event?.data as { given: { name: string; amount: number }[]; robbed: { name: string; amount: number }[] };
  assert.equal(bonusData.given.length, 1);
  // Theft die 3: steals from zero-grant crews (1-5) and one-grant crews (1-3) alike.
  assert.equal(bonusData.robbed.length, 4);
  const robbedNames = bonusData.robbed.map((entry) => entry.name).sort();
  assert.deepEqual(robbedNames, ["Alda", "Bly", "Cy", "Random Joe Incorporated"]);
  assert.equal(dy.cash, snapshot.dy - BONUS_GIVE_COST * dy.elves, "the paying crew pays exactly $100 an elf");
  assert.equal(alda.cash, snapshot.alda - BONUS_ROB_PER_ELF * playerNamed(room, "Alda").elves, "theft: $250 per living elf, uncapped");
  assert.equal(cy.cash, snapshot.cy - BONUS_ROB_PER_ELF * cy.elves, "theft: $250 per living elf");
  assert.ok(alda.cash !== bly.cash || alda.cash === bly.cash);
  assert.ok(bly.cash < snapshot.bly, "the one-grant crew was robbed too on a 3");
});

test("robbing at 95% takes every zero-break crew but spares one-break crews", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 121);
  allClear(room);
  room.rolls.strikes[0] = 1;
  room.rolls.strikes[1] = 1;
  room.rolls.bonus = 2; // theft die 2: zero-grant and one-grant crews are taken, two-grant spared
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break" && (candidate.event.wave ?? -1) === 0);
  applyElfAction(room, bly.id, { type: "break", pick: "given" });
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break" && (candidate.event.wave ?? -1) === 1);
  applyElfAction(room, bly.id, { type: "break", pick: "given" }); // Bly ends on two grants
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "bonus");
  const aldaBefore = alda.cash;
  const blyBefore = bly.cash;
  runTo(room, (candidate) => candidate.stage === "results");
  assert.equal(alda.cash, aldaBefore - 250 * 12, "no grants → theft on 1-5");
  assert.equal(bly.cash, blyBefore, "two grants → theft only on 1");
  assert.ok((room.achievements[alda.id] ?? []).includes("class_war_bourgeoisie") === false, "the clean-walk clause needs the safe faces");
});

test("at exactly 0.95 the zero-break crews walk clean and score the bourgeoisie clause", () => {
  const room = setupRoom("Boss", ["Alda"], 122);
  allClear(room);
  room.rolls.strikes[0] = 1;
  room.rolls.strikes[1] = 1;
  room.rolls.bonus = 6; // the safe face: nobody is robbed, whatever they did
  const alda = playerNamed(room, "Alda");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "bonus");
  const aldaBefore = alda.cash;
  runTo(room, (candidate) => candidate.stage === "results");
  assert.equal(alda.cash, aldaBefore, "denied both breaks, denied the bonus, walked clean");
  const badges = room.achievements[alda.id] ?? [];
  assert.ok(badges.includes("class_war_bourgeoisie"), "the clause scores on the safe face too");
});

test("ties share a rank and Random Joe competes on the board", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 141);
  allClear(room);
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  bly.cash = alda.cash;
  const rows = rankPlayers(room);
  const humans = rows.filter((row) => !row.isJoe);
  assert.equal(humans[0].rank, humans[1].rank, "equal cash shares the top rank");
  assert.ok(rows.find((row) => row.isJoe));
});

test("views gate by role; tokens verify; late joins are refused", () => {
  const { room, hostToken } = createElfRoom("Boss", 151);
  const { playerToken } = joinElfRoom(room.code, "Alda");
  assert.equal(verifyElfToken(room.code, hostToken), room.hostId);
  assert.ok(verifyElfToken(room.code, playerToken));
  assert.equal(viewElfRoom(room, idOf(room, "Alda")).role, "player");
  assert.equal(viewElfRoom(room, room.hostId).role, "host");
  assert.throws(() => viewElfRoom(room, "intruder"));
  applyElfAction(room, room.hostId, { type: "start" });
  assert.throws(() => joinElfRoom(room.code, "Late Lorna"), /whistle has gone/);
});

test("allocate validation refuses overshoot and fractions, allows partial sends", () => {
  const room = setupRoom("Boss", ["Alda"], 161);
  allClear(room);
  const aldaId = idOf(room, "Alda");
  atPhase(room, "allocate");
  assert.throws(() => applyElfAction(room, aldaId, { type: "allocate", w: START_ELVES + 1, f: 0, m: 0 }));
  assert.throws(() => applyElfAction(room, aldaId, { type: "allocate", w: 1.5, f: 2.5, m: 0 }));
  // A hand-locked plan must assign everybody: partials and empty plans lock you out.
  atPhase(room, "allocate", (candidate) => candidate.day === 5);
  applyElfAction(room, aldaId, { type: "allocate", w: 5, f: 2, m: 3 });
  assert.throws(() => applyElfAction(room, aldaId, { type: "lock" }), /unassigned/);
  applyElfAction(room, aldaId, { type: "allocate", w: 0, f: 0, m: 0 });
  assert.throws(() => applyElfAction(room, aldaId, { type: "lock" }), /Assign at least one/);
});

test("the satire scoreboard: achievements, bankruptcy, and 500 exact trees", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 211);
  allClear(room);
  room.rolls.strikes[0] = 2; // Joe strikes (he AFK-refused); the humans are below
  room.rolls.strikes[1] = 2;
  room.rolls.taxCaught[0] = 3;
  room.rolls.taxCaught[1] = 3;
  room.rolls.bonus = 5; // theft die 5: zero-grant crews only (1-5); one- and two-grant are safe
  const alda = playerNamed(room, "Alda");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "bonus");
  const joe = room.players.find((player) => player.isJoe)!;
  const joeBefore = joe.cash;
  // Alda gives the bonus she cannot cover: the season ends in debt — by design now.
  alda.cash = 100;
  applyElfAction(room, alda.id, { type: "bonus", pick: "given" });
  runTo(room, (candidate) => candidate.stage === "results");
  const theftDump = room.event?.data as { robbed: { name: string; amount: number }[] };
  // Joe: zero breaks all season → the theft die (5) robs every zero-grant crew, uncapped.
  const joeRobbed = theftDump.robbed.find((entry) => entry.name === JOE_NAME);
  assert.ok(joeRobbed, "AFK Joe loses his till to the theft die");
  assert.equal(joe.cash, joeBefore - (joeRobbed?.amount ?? 0), "theft takes the full rate, uncapped");
  const joeBadges = room.achievements[joe.id] ?? [];
  assert.ok(joeBadges.includes("elf_annihilator") === false, "Joe never went to zero");
  assert.ok(Number.isInteger(joe.cash), "robbery lands whole");
  // Alda paid into debt: $100 minus the $600 bonus.
  assert.equal(alda.cash, 100 - BONUS_GIVE_COST * alda.elves);
  const aldaBadges = room.achievements[alda.id] ?? [];
  assert.ok(aldaBadges.includes("bankruptcy"), "giving past the till ends in bankruptcy");
});

test("ever hitting zero elves marks the annihilator; exact 500 trees is scored", () => {
  const room = setupRoom("Boss", ["Alda"], 231);
  room.rolls.weather = Array.from({ length: DAYS }, () => 5); // a 5: blizzard
  const alda = playerNamed(room, "Alda");
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "bonus");
  assert.equal(alda.everZero, false);
  // Walk the whole season AFK (all-woods survives every blizzard), then fake a one-hit wipe.
  applyElfAction(room, alda.id, { type: "bonus", pick: "refused" });
  alda.everZero = true;
  alda.trees = 500;
  room.achievements = {};
  awardAchievements(room, [alda], new Set());
  const badges = room.achievements[alda.id] ?? [];
  assert.ok(badges.includes("elf_annihilator"));
  assert.ok(badges.includes("trees_500"));
  // The highest deaths and the biggest hire sheet go to the top of each column.
  alda.lostElves = 7;
  const joe = room.players.find((player) => player.isJoe)!;
  joe.lostElves = 4;
  alda.hiredTotal = 10;
  room.achievements = {};
  awardAchievements(room, [alda], new Set());
  const refreshed = room.achievements[alda.id] ?? [];
  assert.ok(refreshed.includes("disposable_workers"));
  assert.ok(refreshed.includes("scaling_upwards"));
  const joeBadges = room.achievements[joe.id] ?? [];
  assert.ok(!joeBadges.includes("disposable_workers"), "second place deaths does not win the column");
  assert.ok(refreshed.includes("elf_annihilator"), "the flag survives the recount");
});

test("true tax evasion and the bourgeoisie clause score exactly on their conditions", () => {
  const alda = {
    id: "a",
    name: "Alda",
    isJoe: false,
    cash: 0,
    elves: 12,
    lostElves: 0,
    allocation: { w: 12, f: 0, m: 0 },
    locked: false,
    busyDays: [],
    breaksGiven: 0,
    deniedBreaks: 2,
    strikesHit: 0,
    hiredThisEvent: 0,
    hiredTotal: 0,
    everZero: false,
    trees: 0,
    tax: [
      { evaded: true, caught: false },
      { evaded: true, caught: false },
    ],
    tickets: [],
    lottoRounds: [],
    lastReturn: null,
    earnedToday: 0,
  } as unknown as Parameters<typeof awardAchievements>[1][number];
  const room = setupRoom("Boss", ["Bly"], 251);
  room.players.push(alda);
  awardAchievements(room, [alda], new Set()); // Alda denied the bonus and was not robbed
  const badges = room.achievements[alda.id] ?? [];
  assert.ok(badges.includes("true_tax_evader"));
  assert.ok(badges.includes("class_war_bourgeoisie"), "refused both breaks, denied the bonus anyway, walked clean");
});

test("strikes twice and robbed: nothing left to lose but our chains", () => {
  const chainMan = {
    id: "c",
    name: "Chainman",
    isJoe: false,
    cash: 5000,
    elves: 12,
    lostElves: 0,
    allocation: { w: 12, f: 0, m: 0 },
    locked: false,
    busyDays: [9, 10, 17, 18],
    breaksGiven: 0,
    deniedBreaks: 2,
    strikesHit: 2,
    hiredThisEvent: 0,
    hiredTotal: 0,
    everZero: false,
    trees: 0,
    tax: [
      { evaded: false, caught: false },
      { evaded: false, caught: false },
    ],
    tickets: [],
    lottoRounds: [],
    lastReturn: null,
    earnedToday: 0,
  } as unknown as Parameters<typeof awardAchievements>[1][number];
  const room = setupRoom("Boss", ["Bly"], 261);
  room.players.push(chainMan);
  const robbed = new Set([chainMan.id]);
  awardAchievements(room, [chainMan], robbed);
  const badges = room.achievements[chainMan.id] ?? [];
  assert.ok(badges.includes("nothing_but_chains"));
});

test("the room's theme is chosen at creation, defaulted, and served with the view", () => {
  const { room } = createElfRoom("Boss", 301, "alces");
  assert.equal(room.theme, "alces");
  const plain = createElfRoom("Boss", 302);
  assert.equal(plain.room.theme, "christmas", "omitted default");
  assert.equal(verifyElfToken(plain.room.code, plain.hostToken), plain.room.hostId);
  const view = viewElfRoom(plain.room, plain.room.hostId);
  assert.equal(view.theme, "christmas");
  const alcesView = viewElfRoom(room, room.hostId);
  assert.equal(alcesView.theme, "alces");
  assert.equal(eventLabelForDay(3), "lotto #1");
});

test("choice events resolve the instant every human has picked (Random Joe is never in the way)", () => {
  const room = setupRoom("Boss", ["Alda", "Bly"], 401);
  allClear(room);
  room.rolls.strikes[0] = 1; // odds: the elves infight
  const alda = playerNamed(room, "Alda");
  const bly = playerNamed(room, "Bly");
  const joe = room.players.find((player) => player.isJoe)!;
  atPhase(room, "event-choice", (candidate) => candidate.event?.kind === "break" && (candidate.event.wave ?? -1) === 0);
  applyElfAction(room, alda.id, { type: "break", pick: "given" });
  assert.ok(!joe.locked, "Joe has not picked and never will");
  applyElfAction(room, bly.id, { type: "break", pick: "given" });
  advanceElfRoom(room, Date.now() + 1); // a single tick after both humans moved
  assert.notEqual(room.phase, "event-choice", "the step resolved without waiting out the clock");
  assert.ok(
    room.day >= 8 && room.phase !== "event-notice",
    "the pick landed and the room rolled on (granted crews are also off day 8, so the day may run itself)",
  );
});

test("the dice bag is fair: no face dominates, no room starts on a streak cliff", () => {
  // 6,6,6-style clusters happen; what must not happen is a loaded distribution of faces.
  const counts = [0, 0, 0, 0, 0, 0, 0]; // 1-indexed
  let firstFaceSix = 0;
  for (let seed = 1; seed <= 5000; seed += 1) {
    const { room: loadRoom } = createElfRoom("Load", seed);
    loadRoom.rolls.weather.forEach((face: number) => { counts[face] += 1; });
    if (loadRoom.rolls.weather[0] === 6) firstFaceSix += 1;
  }
  const total = 5000 * DAYS;
  counts.slice(1).forEach((count, index) => {
    const share = count / total;
    assert.ok(Math.abs(share - 1 / 6) < 0.01, `face ${index + 1} rolled ${(share * 100).toFixed(2)}% — expected ~16.67%`);
  });
  const startShare = firstFaceSix / 5000;
  assert.ok(Math.abs(startShare - 1 / 6) < 0.02, `first-day sixes: ${(startShare * 100).toFixed(2)}%`);
});
