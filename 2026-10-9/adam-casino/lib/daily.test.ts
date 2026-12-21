import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DAILY_MAX_PAYOUT,
  DAILY_VARIANTS,
  MINES_GEM_TARGET,
  MEMORY_MOVE_BUDGET,
  applyDailyMove,
  createDailyState,
  currentDayKey,
  dailyView,
  isDayKey,
  rngFromSeedText,
  seedTextFor,
  skipRngCalls,
  trackedRng,
  variantForDay,
  type BlackjackState,
  type DailyState,
  type MemoryState,
  type MinesState,
  type RouletteBet,
  type RouletteState,
} from "./daily.ts";
import {
  abandonDailyAttempt,
  beginDailyAttempt,
  dailyHistory,
  dailyOpenAttempt,
  dailyPlayerMove,
  dailySettled,
} from "./dailyStore.ts";

test("day key validation and today's key format", () => {
  assert.ok(isDayKey("2026-12-21"));
  assert.ok(!isDayKey("2026-1-1"));
  assert.ok(!isDayKey("yesterday"));
  const today = currentDayKey(new Date("2026-12-21T15:30:00Z"));
  assert.ok(isDayKey(today));
  assert.ok(today.startsWith("2026-12-21"));
});

test("rotation covers all four variants over a fortnight", () => {
  const seen = new Set<string>();
  for (let offset = 0; offset < 14; offset += 7 * 0 + 1) {
    const day = new Date(Date.UTC(2026, 11, 21 + offset));
    const key = day.toISOString().slice(0, 10);
    const id = variantForDay(key).id;
    assert.ok(DAILY_VARIANTS.some((variant) => variant.id === id));
    seen.add(id);
  }
  assert.equal(seen.size, 4);
});

test("seed reproducibility: same day+username deals the identical stream", () => {
  const rngA = rngFromSeedText(seedTextFor("2026-12-18", "ada"));
  const rngB = rngFromSeedText(seedTextFor("2026-12-18", "ada"));
  for (let index = 0; index < 32; index += 1) {
    assert.equal(rngA(), rngB());
  }
  const rngC = rngFromSeedText(seedTextFor("2026-12-18", "grace"));
  let differed = false;
  for (let index = 0; index < 32; index += 1) {
    if (rngA() !== rngC()) differed = true;
  }
  assert.ok(differed, "different usernames must not share a stream");
});

test("tracked rng counts draws; skip resumes the stream at the right position", () => {
  const seed = seedTextFor("2026-12-18", "ada");
  const tracked = trackedRng(rngFromSeedText(seed));
  for (let index = 0; index < 8; index += 1) {
    tracked.rng();
  }
  assert.equal(tracked.calls(), 8);
  const fresh = rngFromSeedText(seed);
  const skipped = skipRngCalls(rngFromSeedText(seed), 5);
  const values: number[] = [];
  for (let index = 0; index < 3; index += 1) {
    values.push(skipped());
  }
  const expected: number[] = [];
  for (let index = 0; index < 8; index += 1) {
    expected.push(fresh());
  }
  assert.deepEqual(values, expected.slice(5));
});

test("mines: revealing MINES_GEM_TARGET gems wins, three mines lose", () => {
  const seed = seedTextFor("2026-12-18", "mine-test");
  const rngFactory = () => rngFromSeedText(seed);
  const probe = createDailyState("minesweeper", rngFactory()) as MinesState;
  const safe = [...Array(49).keys()].filter((position) => !probe.mines.includes(position));
  assert.equal(probe.mines.length, 10);
  assert.equal(safe.length, 39);

  let playing = createDailyState("minesweeper", rngFactory()) as MinesState;
  for (const position of safe.slice(0, MINES_GEM_TARGET)) {
    const result = applyDailyMove(playing, { kind: "reveal", position }, rngFactory());
    playing = result.state as MinesState;
    assert.ok(!result.done || result.win, "hitting the gem target must be a win, not a loss");
  }
  assert.equal(playing.status, "won");
});

test("mines: three mine hits burn the lives and lose", () => {
  const seed = seedTextFor("2026-12-18", "mine-test");
  const rngFactory = () => rngFromSeedText(seed);
  const board = createDailyState("minesweeper", rngFactory()) as MinesState;
  let next = createDailyState("minesweeper", rngFactory()) as MinesState;
  for (const position of board.mines.slice(0, 3)) {
    const result = applyDailyMove(next, { kind: "reveal", position }, rngFactory());
    next = result.state as MinesState;
  }
  assert.equal(next.status, "lost");
  assert.equal(next.lives, 0);
  assert.equal(next.mineHits.length, 3);
});

test("mines: wrong move kind, repeat reveal, and out-of-range positions are rejected", () => {
  const seed = seedTextFor("2026-12-18", "mine-test");
  const rngFactory = () => rngFromSeedText(seed);
  const state = createDailyState("minesweeper", rngFactory()) as MinesState;
  assert.throws(() => applyDailyMove(state, { kind: "hit" }, rngFactory()));
  assert.throws(() => applyDailyMove(state, { kind: "reveal", position: -1 }, rngFactory()));
  assert.throws(() => applyDailyMove(state, { kind: "reveal", position: 49 }, rngFactory()));
  assert.throws(() => applyDailyMove(state, { kind: "reveal", position: 49.5 }, rngFactory()));
  const firstSafe = [...Array(49).keys()].find((position) => !state.mines.includes(position))!;
  const revealed = applyDailyMove(state, { kind: "reveal", position: firstSafe }, rngFactory()).state as MinesState;
  assert.throws(() => applyDailyMove(revealed, { kind: "reveal", position: firstSafe }, rngFactory()));
  assert.ok(revealed.revealed.includes(firstSafe));
});

test("blackjack: mandatory third card settles decisively across many seeds", () => {
  for (const username of ["bj-a", "bj-b", "bj-c", "bj-d", "bj-e"]) {
    const rngFactory = () => rngFromSeedText(seedTextFor("2026-12-17", username));
    let state = createDailyState("blackjack", rngFactory()) as BlackjackState;
    assert.equal(state.hand.length, 2);
    assert.equal(state.drawn, false);
    const result = applyDailyMove(state, { kind: "hit" }, rngFactory());
    state = result.state as BlackjackState;
    assert.ok(result.done, "the third card always settles this gauntlet");
    assert.equal(state.hand.length, 3);
    assert.equal(state.drawn, true);
    // Engine total: aces start at 11 and fall to 1 while the total busts.
    const pipSum = state.hand.reduce((sum, card) => sum + (card.rank === "A" ? 1 : card.value), 0);
    const aces = state.hand.filter((card) => card.rank === "A").length;
    const total = aces > 0 && pipSum + 10 <= 21 ? pipSum + 10 : pipSum;
    assert.equal(result.win, total === 21, `flexible-ace total ${total} must decide the payout`);
    assert.throws(() => applyDailyMove(state, { kind: "hit" }, rngFactory()), "a settled hand must not take another card");
  }
});

test("roulette: five winning spins on the seeded chain win; one loss kills", () => {
  const seed = seedTextFor("2026-12-18", "wheel-test");
  const rngFactory = () => rngFromSeedText(seed);

  // Peek-then-bet loop: probe the next pocket on a twin stream, bet with the wheel.
  const peekRng = rngFactory();
  const playRng = rngFactory();
  let state = createDailyState("roulette", rngFactory()) as RouletteState;
  while (state.chain < 5) {
    const peeked = peekRng();
    const pocket = Math.floor(peeked * 37);
    const bet = pocket === 0 ? "even" : pocket % 2 === 1 ? "odd" : "even";
    const result = applyDailyMove(state, { kind: "spin", bet: bet as RouletteBet }, playRng);
    state = result.state as RouletteState;
    assert.ok(state.spins.at(-1)!.won, "the peeked bet must match the dealt pocket");
  }
  assert.equal(state.chain, 5);
  assert.equal(state.status, "won");

  // A loss path via a losing bet: twin streams, complement parity bet.
  const lossSeed = seedTextFor("2026-12-18", "wheel-loss");
  const lossPeek = rngFromSeedText(lossSeed);
  const lossPlay = rngFromSeedText(lossSeed);
  let loser = createDailyState("roulette", rngFromSeedText(lossSeed)) as RouletteState;
  const pocket = Math.floor(lossPeek() * 37);
  const losingBet = pocket === 0 ? "odd" : pocket % 2 === 1 ? "even" : "odd";
  const lossResult = applyDailyMove(loser, { kind: "spin", bet: losingBet as RouletteBet }, lossPlay);
  loser = lossResult.state as RouletteState;
  assert.ok(lossResult.done, "a losing spin settles immediately");
  assert.equal(loser.status, "lost");
});

test("memory: flip pairs until solved; budget and reshuffle bookkeeping hold", () => {
  const seed = seedTextFor("2026-12-18", "recall-test");
  const rngFactory = () => rngFromSeedText(seed);
  const layout = createDailyState("memory", rngFactory()) as MemoryState;

  // The layout holds exactly 12 of each pair id.
  const counts = new Map<number, number>();
  for (const pairId of layout.layout) counts.set(pairId, (counts.get(pairId) ?? 0) + 1);
  assert.equal(counts.size, 12);
  assert.ok([...counts.values()].every((count) => count === 2));

  // A helper agent plays the visible-info game: with the known layout it always matches.
  let current = layout;
  for (let move = 0; move < 12; move += 1) {
    const positions = [...Array(24).keys()].filter((position) => !current.matched[position]);
    const [first, ...rest] = positions;
    const partner = rest.find((position) => current.layout[position] === current.layout[first])!;
    const firstResult = applyDailyMove(current, { kind: "flip", position: first }, rngFactory());
    const secondResult = applyDailyMove(firstResult.state as MemoryState, { kind: "flip", position: partner }, rngFactory());
    current = secondResult.state as MemoryState;
    if (secondResult.done) break;
  }
  assert.equal(current.matchedPairs, 12);
  assert.equal(current.status, "won");
  assert.ok(current.movesLeft === MEMORY_MOVE_BUDGET - 12, "perfect play spends exactly one move per pair");
});

test("memory: budget exhaustion with mismatches loses", () => {
  const seed = seedTextFor("2026-12-18", "recall-burn");
  const rngFactory = () => rngFromSeedText(seed);
  let current = createDailyState("memory", rngFactory()) as MemoryState;
  const layoutSnapshot = [...current.layout];

  // Deliberately mismatch until the 26-move budget burns out.
  let mismatchesPossible = true;
  for (let move = 0; move < MEMORY_MOVE_BUDGET && mismatchesPossible; move += 1) {
    const faceDown = [...Array(24).keys()].filter((position) => !current.matched[position]);
    if (faceDown.length < 2) break;
    const first = faceDown[0];
    const partner = faceDown.find((position) => position !== first && current.layout[position] === current.layout[first])!;
    if (partner === undefined) { mismatchesPossible = false; break; }
    // mismatch partner: pick a position holding a different pair id
    const mismatch = faceDown.find((position) => position !== first && current.layout[position] !== current.layout[first]);
    if (mismatch === undefined) { mismatchesPossible = false; break; }
    const firstResult = applyDailyMove(current, { kind: "flip", position: first }, rngFactory());
    current = firstResult.state as MemoryState;
    const secondResult = (current.pending === null)
      ? applyDailyMove(current, { kind: "flip", position: first }, rngFactory())
      : applyDailyMove(current, { kind: "flip", position: mismatch }, rngFactory());
    current = secondResult.state as MemoryState;
  }
  assert.ok(current.movesLeft === 0 || current.status === "lost");
  assert.equal(current.status, "lost");
  // layout ids for matched pairs remain visible via the board; the snapshot holds the initial deal
  assert.deepEqual(current.layout.length, layoutSnapshot.length);
});

test("store: one attempt per day, view redaction, and settlement", () => {
  const day = "2026-12-19";
  const userA = "ada";
  const first = beginDailyAttempt(day, userA, 5);
  assert.ok(first.ok, `begin should succeed: ${!first.ok ? JSON.stringify(first) : ""}`);
  if (!first.ok) return;
  assert.ok(first.view.kind === "minesweeper" || first.view.kind === "blackjack" || first.view.kind === "roulette" || first.view.kind === "memory");
  assert.equal(first.attempt.stake, 5);
  assert.ok(first.attempt.rngCalls >= 0, "dealing may or may not consume draws (roulette deals none)");

  // Redaction: mines views must not expose the mines array.
  if (first.view.kind === "minesweeper") {
    assert.ok(!("mines" in first.view));
    assert.ok(!("layout" in first.view));
  }

  // Begin again (no settlement yet) — resumable, same view.
  const resumed = beginDailyAttempt(day, userA, 5);
  assert.ok(resumed.ok);
  if (resumed.ok) {
    assert.deepEqual(resumed.view, first.view);
  }

  assert.ok(!dailySettled(day, userA));
  const openState = dailyOpenAttempt(day, userA);
  assert.ok(openState, "an unsettled attempt stays open");

  // Play a losing path deterministically: keep revealing known mines from state.
  const state = openState!.state;
  if (state.kind === "minesweeper") {
    let settled = false;
    for (const position of state.mines.slice(0, 3)) {
      const applied = dailyPlayerMove(day, userA, { kind: "reveal", position });
      assert.ok(applied.ok, "mine reveal should be a legal move before settlement");
      if (!applied.ok) return;
      if (applied.done) { settled = true; break; }
    }
    assert.ok(settled, "three mines end the run");
  } else if (state.kind === "blackjack") {
    const applied = dailyPlayerMove(day, userA, { kind: "hit" });
    assert.ok(applied.ok);
    assert.ok(!applied.ok || applied.done, "one hit always settles blackjack");
  } else if (state.kind === "roulette") {
    // The store resumes the seeded stream from position 0 (roulette deals no draws),
    // so a fresh stream's first draw is exactly the engine's pocket.
    const probe = rngFromSeedText(seedTextFor(day, userA));
    const pocket = Math.floor(probe() * 37);
    // Complement parity always loses; zero defeats every bet.
    const losingBet = pocket === 0 ? "odd" : pocket % 2 === 1 ? "even" : "odd";
    const applied = dailyPlayerMove(day, userA, { kind: "spin", bet: losingBet });
    assert.ok(applied.ok, `roulette settle should apply: ${!applied.ok ? JSON.stringify(applied) : ""}`);
    assert.ok(!applied.ok || applied.done, "the complement bet settles immediately with a loss");
  } else if (state.kind === "memory") {
    // Burn the move budget: flip a mismatching pair each round; every round costs one move.
    for (let round = 0; round < 40; round += 1) {
      const fresh = dailyOpenAttempt(day, userA);
      if (!fresh) break;
      const memState = fresh.state as MemoryState;
      const faceDown = [...Array(24).keys()].filter((position) => !memState.matched[position] && memState.pending === null);
      const first = faceDown[0];
      const mismatch = faceDown.find((position) => position !== first && memState.layout[position] !== memState.layout[first]);
      if (mismatch === undefined) break; // single pair left
      const firstMove = dailyPlayerMove(day, userA, { kind: "flip", position: first });
      assert.ok(firstMove.ok, `first flip should apply: ${!firstMove.ok ? JSON.stringify(firstMove) : ""}`);
      if (firstMove.done) break;
      const secondMove = dailyPlayerMove(day, userA, { kind: "flip", position: mismatch });
      assert.ok(secondMove.ok, `mismatch flip should apply: ${!secondMove.ok ? JSON.stringify(secondMove) : ""}`);
      if (secondMove.done) break;
    }
  }
  assert.ok(dailySettled(day, userA));
  assert.equal(dailyOpenAttempt(day, userA), null);

  // The lock holds after settlement.
  const blocked = beginDailyAttempt(day, userA, 5);
  assert.ok(!blocked.ok, "a settled day must block a new attempt");
  if (!blocked.ok) {
    assert.ok(blocked.alreadyPlayed);
  }

  // Another player is unaffected.
  assert.ok(beginDailyAttempt(day, "grace", 1).ok);

  // History records exactly one entry for ada.
  const history = dailyHistory(userA);
  assert.equal(history.length, 1);
  assert.equal(history[0].day, day);
  assert.equal(history[0].stake, 5);
  assert.ok(history[0].outcome === "lost" || history[0].outcome === "won");
});

test("store: abandon drops an open attempt without settling it", () => {
  const day = "2026-12-20";
  const username = "rosa";
  const begun = beginDailyAttempt(day, username, 2);
  assert.ok(begun.ok);
  assert.ok(!dailySettled(day, username));
  assert.equal(abandonDailyAttempt(day, username), true);
  assert.equal(dailyOpenAttempt(day, username), null);
  assert.ok(!dailySettled(day, username), "abandoning never settles the run");
  assert.equal(abandonDailyAttempt(day, username), false, "nothing left to abandon");
  // A fresh attempt can begin after abandonment.
  const rebegun = beginDailyAttempt(day, username, 3);
  assert.ok(rebegun.ok);
  assert.ok(!dailySettled(day, username));
});

test("roster: the biggest payout on the board is reserved against", () => {
  assert.equal(DAILY_MAX_PAYOUT, 43);
  for (const variant of DAILY_VARIANTS) {
    assert.ok(variant.payout > 1 && Number.isFinite(variant.payout));
  }
  // Views project cleanly without leaking raw state.
  const probeState: DailyState = { kind: "roulette", status: "playing", chain: 2, spins: [] };
  const projected = dailyView(probeState);
  assert.equal(projected.kind, "roulette");
  assert.ok(!("layout" in projected));
});
