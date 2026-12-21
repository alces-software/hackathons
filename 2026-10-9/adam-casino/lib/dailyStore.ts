// Server-side daily gauntlet: the one-attempt-per-day lock, open-attempt
// persistence, and the finished-attempts ledger. Mirrors the pool8/battlepass
// persistence pattern — env-overridable JSON file under .data/. Server-only:
// the client must never import this module; raw states (mine positions, memory
// layout) never leave this module unredacted.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  applyDailyMove,
  createDailyState,
  dailyView,
  isDayKey,
  rngFromSeedText,
  seedTextFor,
  skipRngCalls,
  trackedRng,
  variantForDay,
  type DailyMove,
  type DailyState,
  type DailyVariant,
  type DailyView,
} from "./daily.ts";

export type DailyAttempt = {
  day: string;
  username: string;
  variant: DailyVariant;
  stake: number;
  state: DailyState;
  rngCalls: number; // draws consumed so far — resumes the seed stream exactly
  startedAt: string; // ISO instant
};

export type DailySettledEntry = {
  day: string;
  username: string;
  variant: DailyVariant;
  stake: number;
  outcome: "won" | "lost";
  payout: number;
  finishedAt: string; // ISO instant
};

type DailyStoreFile = { attempts: DailyAttempt[]; entries: DailySettledEntry[] };

const dailyFile = process.env.DAILY_FILE ?? join(process.cwd(), ".data/daily.json");

let cachedStore: DailyStoreFile | null = null;

function readStore(): DailyStoreFile {
  if (cachedStore !== null) return cachedStore;
  try {
    if (existsSync(dailyFile)) {
      const saved = JSON.parse(readFileSync(/* turbopackIgnore: true */ dailyFile, "utf8")) as Partial<DailyStoreFile>;
      cachedStore = {
        attempts: Array.isArray(saved.attempts) ? saved.attempts : [],
        entries: Array.isArray(saved.entries) ? saved.entries : [],
      };
      return cachedStore;
    }
  } catch {
    // A corrupt ledger must never take the casino floor with it — start clean.
  }
  cachedStore = { attempts: [], entries: [] };
  return cachedStore;
}

function writeStore(store: DailyStoreFile) {
  cachedStore = store;
  mkdirSync(dirname(dailyFile), { recursive: true });
  writeFileSync(dailyFile, JSON.stringify(store, null, 2), "utf8");
}

/** Has this player already finished the day's gauntlet (win or lose)? */
export function dailySettled(day: string, username: string): boolean {
  if (!isDayKey(day)) return false;
  return readStore().entries.some((entry) => entry.day === day && entry.username === username);
}

/** The open (unfinished) attempt for a player, if any. */
export function dailyOpenAttempt(day: string, username: string): DailyAttempt | null {
  return readStore().attempts.find((attempt) => attempt.day === day && attempt.username === username) ?? null;
}

/** A player's finished gauntlet attempts, newest first. */
export function dailyHistory(username: string, limit = 10): DailySettledEntry[] {
  return readStore()
    .entries.filter((entry) => entry.username === username)
    .slice(-limit)
    .reverse();
}

export type DailyBeginResult =
  | { ok: true; view: DailyView; attempt: DailyAttempt }
  | { ok: false; error: string; alreadyPlayed?: boolean };

/** Deal a fresh deterministic attempt for today's variant, redacted for the client. */
export function beginDailyAttempt(day: string, username: string, stake: number): DailyBeginResult {
  if (!isDayKey(day)) return { ok: false, error: "That day key is malformed." };
  if (dailySettled(day, username)) {
    return { ok: false, error: "You have already taken your shot today. Come back after midnight UTC.", alreadyPlayed: true };
  }
  const open = dailyOpenAttempt(day, username);
  if (open) return { ok: true, view: dailyView(open.state), attempt: open };

  const variant = variantForDay(day).id;
  const tracked = trackedRng(rngFromSeedText(seedTextFor(day, username)));
  const state = createDailyState(variant, tracked.rng);
  const attempt: DailyAttempt = {
    day,
    username,
    variant,
    stake,
    state,
    rngCalls: tracked.calls(),
    startedAt: new Date().toISOString(),
  };
  const store = readStore();
  writeStore({ attempts: [...store.attempts, attempt], entries: store.entries });
  return { ok: true, view: dailyView(state), attempt };
}

export type DailyMoveResult =
  | { ok: true; view: DailyView; done: boolean; win: boolean; rngCalls: number }
  | { ok: false; error: string };

/** Apply a move to the open attempt and persist the new state + stream position. */
export function dailyPlayerMove(day: string, username: string, move: DailyMove): DailyMoveResult {
  const attempt = dailyOpenAttempt(day, username);
  if (!attempt) return { ok: false, error: "No open gauntlet for today — begin one first." };
  const base = skipRngCalls(rngFromSeedText(seedTextFor(day, username)), attempt.rngCalls);
  const tracked = trackedRng(base);
  let applied: ReturnType<typeof applyDailyMove>;
  try {
    applied = applyDailyMove(attempt.state, move, tracked.rng);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "That move is not allowed." };
  }
  const updated: DailyAttempt = { ...attempt, state: applied.state, rngCalls: attempt.rngCalls + tracked.calls() };

  if (!applied.done) {
    replaceAttempt(updated);
    return { ok: true, view: dailyView(updated.state), done: false, win: false, rngCalls: updated.rngCalls };
  }

  const payout = applied.win ? attempt.stake * variantForDay(day).payout : 0;
  const entry: DailySettledEntry = {
    day,
    username,
    variant: attempt.variant,
    stake: attempt.stake,
    outcome: applied.win ? "won" : "lost",
    payout,
    finishedAt: new Date().toISOString(),
  };
  const store = readStore();
  writeStore({
    attempts: store.attempts.filter((item) => !(item.day === day && item.username === username)),
    entries: [...store.entries, entry],
  });
  return { ok: true, view: dailyView(updated.state), done: true, win: applied.win, rngCalls: updated.rngCalls };
}

function replaceAttempt(attempt: DailyAttempt) {
  const store = readStore();
  writeStore({
    attempts: store.attempts.map((item) =>
      item.day === attempt.day && item.username === attempt.username ? attempt : item,
    ),
    entries: store.entries,
  });
}

/** Settle an open attempt without further moves (defensive escape hatch, not part of the flow). */
export function abandonDailyAttempt(day: string, username: string): boolean {
  const store = readStore();
  const before = store.attempts.length;
  const attempts = store.attempts.filter((item) => !(item.day === day && item.username === username));
  if (attempts.length === before) return false;
  writeStore({ attempts, entries: store.entries });
  return true;
}