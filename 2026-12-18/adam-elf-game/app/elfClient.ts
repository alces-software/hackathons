"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ElfAchievementId, ElfLogEntry, ElfRoomView } from "../lib/elfGame.ts";
import { THEMES, seasonDefault, useThemeFromMode, type Theme } from "./elfTheme";
import { GAME_BUILD as BUILD } from "../lib/elfBuild.ts";

export type { ElfLogEntry, ElfRoomView, ElfAchievementId } from "../lib/elfGame.ts";
export { GAME_BUILD, GAME_BUILD as BUILD } from "../lib/elfBuild.ts";

export { THEMES };
export type { Theme, ThemeId } from "./elfTheme";

// The board's skin: an explicit ?mode= wins, an explicit saved mode comes next, otherwise the
// calendar rules — December 1st–25th is Christmas, the rest of the year is Gilded-Age coal.
function useExternalString(get: () => string) {
  return useSyncExternalStore(
    () => () => {},
    get,
    () => ""
  );
}

const MOUNTED = Symbol.for("elf-mounted");

function useMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => "1",
    () => ""
  ) === "1";
}

export function useBoardTheme(): Theme {
  // Two immutable-per-load reads, no state and no clock read on the server: an explicit
  // ?mode= beats the calendar (Christmas through December 25th, Gilded-Age coal the rest of
  // the year). The calendar lives in a client-only snapshot so prerenders never touch the
  // wall clock, and no mode is remembered across visits — it is a per-link explicit choice.
  const mounted = useMounted();
  const param = useExternalString(() => new URLSearchParams(window.location.search).get("mode") ?? "");
  const seasonal = useExternalString(() => seasonDefault());
  if (!mounted) return THEMES.christmas; // the prerender shell; the true world lands after hydration
  return useThemeFromMode(param || seasonal || null, "coal");
}

function renderFeedEntry(entry: ElfLogEntry, theme: Theme): string {
  const workers = theme.workerPlural;
  const data = (entry.data ?? {}) as Record<string, unknown>;
  switch (entry.kind) {
    case "day": {
      const weather = data.weather === "blast" || data.weather === "blizzard" ? theme.weather.blast : theme.weather.clear;
      const deaths = (data.dead as number) ?? 0;
      return `🎲${data.face ?? "?"} ${weather.label} — paid out ${dollars((data.earned as number) ?? 0)}${deaths > 0 ? ` · ${deaths} ${workers} lost at ${theme.topGround}` : ""}`;
    }
    case "lotto": {
      const winners = (data.winners as number) ?? 0;
      return `Lotto drew ${(data.draw as number[])?.join(" · ")} — ${winners > 0 ? `${winners} split ${dollars((data.jackpotPot as number) ?? 0)}` : "no jackpot"} · lower pot ${dollars((data.lowerPot as number) ?? 0)} paid ${Math.round(((data.multiplier as number) ?? 1) * 100)}% of odds`;
    }
    case "strike": {
      const die = `🎲${data.face ?? "?"}${((data.face as number) ?? 1) % 2 === 0 ? "" : " (odds)"}`;
      if (data.passed) return `🪧 ${die} Strike — days ${(data.busyFrom as number)}–${(data.busyTo as number)} lost for ${(data.names as string[]).join(", ")}`;
      return `🤝 ${die} Strike wave ${(data.wave as number) + 1} fails — the ${workers} infight`;
    }
    case "break": {
      return `☕ Break demand: ${(data.givenCount as number) ?? 0} granted, ${(data.refusedCount as number) ?? 0} refused`;
    }
    case "tax": {
      return `💼 Taxman wave ${(data.wave as number) + 1}: ${(data.paidCount as number) ?? 0} paid, ${(data.evadedCount as number) ?? 0} evaded`;
    }
    case "inspect": {
      const caught = Boolean(data.caught);
      return caught
        ? `🚨 🎲${data.face ?? "?"} Inspection wave ${(data.wave as number) + 1}: the taxman caught the evaders`
        : `🕶️ 🎲${data.face ?? "?"} Inspection wave ${(data.wave as number) + 1}: every evader beat the IRS`;
    }
    case "hire": {
      const buyers = (data.buyers as { name: string; count: number }[]) ?? [];
      return `🧝 Market closed${buyers.length ? `: ${buyers.map((buyer) => `${buyer.name} +${buyer.count}`).join(", ")}` : " — no takers"}`;
    }
    case "bonus": {
      return `🎄 Bonus: 🎲${data.theftFace ?? "?"} — ${(data.givenCount as number) ?? 0} paid · ${(data.robbedCount as number) ?? 0} crews robbed of ${dollars((data.robbedTotal as number) ?? 0)}`;
    }
    case "path": {
      return `🪵 ${theme.grounds[2].name} opens — top pay, and a ${theme.hazardNoun} takes everyone there`;
    }
    case "rest": {
      return `😴 ${(data.names as string[])?.length ?? ""} ${theme.workerPlural} sat the day out`.replace("  ", " ");
    }
    case "end": {
      return `🏁 The books close${data.winner ? ` — ${data.winner} takes it` : ""}`;
    }
    default: {
      // Engine fallback text, lightly reskinned.
      return entry.text
        .replace(/elves/g, workers)
        .replace(/elf /g, `${theme.workerSingular} `)
        .replace(/Christmas/g, theme.id === "christmas" ? "Christmas" : "holiday")
        .replace(/Blizzard/g, theme.weather.blast.label)
        .replace(/blizzard/g, theme.hazardNoun)
        .replace(/mountain/g, theme.topGround.replace(/^the /, "the "))
        .replace(/Mountain/g, theme.grounds[2].name);
    }
  }
}

/** The room's world beats the browser's: once a view lands, its theme is the theme. */
export function resolveTheme(mode: string | null | undefined, fallback: Theme): Theme {
  return THEMES[(mode as Theme["id"]) ?? ""] ?? fallback;
}

export function feedLine(entry: ElfLogEntry, theme: Theme) {
  return renderFeedEntry(entry, theme);
}

export function achievementName(id: ElfAchievementId, theme: Theme) {
  return theme.achievementNames[id] ?? id;
}


// ── seats: per role, per room ────────────────────────────────────────────────

// A browser carries separate seats for every role and every game, so hosting room A while
// spectating room B (and playing room C) never steps on itself. The URL carries the game id:
// /host/{code} · /spectator/{code} · /player/{code}/{playerId}.

export type ElfRole = "host" | "player" | "spectator";
export type Seat = { code: string; token: string; name: string };

const BUCKET_KEY: Record<ElfRole, string> = {
  host: "elfSeatsHost",
  player: "elfSeatsPlayer",
  spectator: "elfSeatsSpectator",
};
const RECENT_KEY = "elfRecentSeat";
const LEGACY_KEYS = ["elfCode", "elfToken", "elfName", "elfRole"];

export function seatKey(role: ElfRole, code: string, name?: string | null) {
  return role === "player" ? `${code}::${name ?? ""}` : code;
}

// Same-tab writes don't raise the storage event, so the writers poke the store manually.
const sessionListeners = new Set<() => void>();

function notifySession() {
  sessionListeners.forEach((listener) => listener());
}

const sessionSubscribe = (onStoreChange: () => void) => {
  window.addEventListener("storage", onStoreChange);
  sessionListeners.add(onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    sessionListeners.delete(onStoreChange);
  };
};

function readBucket(role: ElfRole): Record<string, Seat> {
  try {
    // One-time migration from the pre-coded-URL single-seat storage.
    const legacyCode = localStorage.getItem("elfCode");
    const legacyRole = (localStorage.getItem("elfRole") ?? "") as ElfRole | "";
    const bucket = JSON.parse(localStorage.getItem(BUCKET_KEY[role]) ?? "{}") as Record<string, Seat>;
    if (legacyCode && legacyRole === role) {
      const legacyName = localStorage.getItem("elfName") ?? "";
      bucket[seatKey(role, legacyCode, legacyName)] ??= { code: legacyCode, token: localStorage.getItem("elfToken") ?? "", name: legacyName };
      LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    }
    return bucket;
  } catch {
    return {};
  }
}

function writeBucket(role: ElfRole, bucket: Record<string, Seat>) {
  try {
    localStorage.setItem(BUCKET_KEY[role], JSON.stringify(bucket));
  } catch {
    // Storage blocked: seats live for this visit only.
  }
  notifySession();
}

export function saveSeat(role: ElfRole, code: string, token: string, name: string) {
  const bucket = readBucket(role);
  bucket[seatKey(role, code, name)] = { code, token, name };
  writeBucket(role, bucket);
  try {
    const recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "{}") as Partial<Record<ElfRole, string>>;
    recent[role] = seatKey(role, code, name);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // Recent hints are a nicety.
  }
}

export function clearSeat(role: ElfRole, code: string, name?: string | null) {
  const bucket = readBucket(role);
  const key = seatKey(role, code, name);
  if (bucket[key]) {
    delete bucket[key];
    writeBucket(role, bucket);
  }
}

function recentSeatKey(role: ElfRole) {
  try {
    const recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "{}") as Partial<Record<ElfRole, string>>;
    return recent[role] ?? null;
  } catch {
    return null;
  }
}

/** The player seats this browser already holds at a given game — for the name picker. */
export function usePlayerSeats(code: string | null) {
  const snapshot = useSyncExternalStore(
    sessionSubscribe,
    () => JSON.stringify(listPlayerSeats(code)),
    () => "[]"
  );
  return JSON.parse(snapshot) as { name: string }[];
}

function listPlayerSeats(code: string | null) {
  const bucket = readBucket("player");
  if (!code) {
    const recent = recentSeatKey("player");
    const seat = recent ? bucket[recent] : Object.values(bucket)[0];
    return seat ? [seat] : [];
  }
  const wanted = code.toUpperCase();
  return Object.values(bucket).filter((seat) => seat.code.toUpperCase() === wanted);
}

function anySeatCodeSync(role: ElfRole) {
  const bucket = readBucket(role);
  const recent = recentSeatKey(role);
  if (recent && bucket[recent]) return bucket[recent].code.toUpperCase();
  const first = Object.keys(bucket)[0];
  return first ? bucket[first].code.toUpperCase() : null;
}

/** Subscribed version: hydration-safe for the no-code shortcut routes. */
export function useAnySeatCode(role: ElfRole) {
  const snapshot = useSyncExternalStore(
    sessionSubscribe,
    () => anySeatCodeSync(role) ?? "",
    () => ""
  );
  return snapshot || null;
}

/** The browser's seat at (role, code) — or, with no code given, its most recent seat of the role. */
// Seats are memoized per token: the pages key effects off the seat object, so a fresh object
// every render would tear down and re-open the live wire each tick (and exhaust Safari's
// per-host connection cap, freezing every button). One object per seat, always.
const emittedSeats = new Map<string, Seat>();

function stableSeat(seat: Seat): Seat {
  const key = `${seat.code}|${seat.token}`;
  const hit = emittedSeats.get(key);
  if (hit) return hit;
  emittedSeats.set(key, seat);
  return seat;
}

export function useSeat(role: ElfRole, code: string | null | undefined, playerName?: string | null): Seat | null {
  const seatPresent = useSyncExternalStore(
    sessionSubscribe,
    () => {
      const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
      return `${key}:${key in readBucket(role) ? "1" : "0"}`;
    },
    () => "none"
  );
  void seatPresent;
  const bucket = readBucket(role);
  const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
  const found = bucket[key];
  return found ? stableSeat(found) : null;
}

// Seats are linkable: ?code=&token=&role=&name= is honoured once, saved into that role's
// bucket, then the bar is cleaned so a refresh behaves like a seat taken at the desk.
export function applySeatFromUrl() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const role = params.get("role") ?? "";
  const code = params.get("code") ?? "";
  const token = params.get("token") ?? "";
  if (code && token && (role === "host" || role === "player" || role === "spectator")) {
    saveSeat(role, code, token, params.get("name") ?? role);
    window.history.replaceState(null, "", window.location.pathname);
  }
}


export async function postElf(input: Record<string, unknown>) {
  const response = await fetch("/api/elf/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = (await response.json()) as Record<string, unknown> & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? "The workshop refused that.");
  return payload as { error?: string; code?: string; playerToken?: string; hostToken?: string } & ElfRoomView;
}

export const dollars = (amount: number) => `$${Math.round(amount).toLocaleString()}`;

/** Local beat so countdowns animate without a server round-trip. */
export function useBeat(intervalMs = 250) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
}

/**
 * Live room feed: Server-Sent Events when the browser allows them, plus a one-second poll that
 * runs in every browser no matter what. The poll alone can carry a whole season — the wire is
 * only ever a speed upgrade — so a step always arrives without a manual reload.
 */
export function useElfStream(session: Seat | null) {
  const [view, setView] = useState<ElfRoomView | null>(null);
  const [staleBuild, setStaleBuild] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const startedRef = useRef("");
  const offsetRef = useRef(0);
  // The wire is keyed on the seat's identity fields only: object identity may churn every
  // render (polls, timers, server frames) and the stream must not.
  const seatCode = session?.code ?? "";
  const seatToken = session?.token ?? "";

  const serverNow = () => Date.now() + offsetRef.current;

  useEffect(() => {
    if (!seatCode || !seatToken) return;
    if (startedRef.current === `${seatCode}:${seatToken}`) return;
    startedRef.current = `${seatCode}:${seatToken}`;
    const baseUrl = `/api/elf/room?code=${encodeURIComponent(seatCode)}&playerToken=${encodeURIComponent(seatToken)}`;

    const readOnce = async () => {
      try {
        const response = await fetch(baseUrl, { cache: "no-store" });
        if (!response.ok) return;
        const next = (await response.json()) as ElfRoomView;
        offsetRef.current = next.serverNow - Date.now();
        setView(next);
        setStaleBuild(typeof next.build === "number" && next.build > BUILD);
      } catch {
        // A missed poll is harmless; the next one is a second away.
      }
    };
    void readOnce();

    // The poller: every browser, every 800ms. Server-Sent Events were retired client-side —
    // one long-lived connection per tab gave Safari'ssix-socket pool a stranglehold on every
    // button; the 1-second poll carries the whole season without one.
    const poller = setInterval(() => void readOnce(), 800);

    return () => {
      clearInterval(poller);
    };
  }, [seatCode, seatToken]);

  return { view, streamError: streamError, serverNow, setView, staleBuild };
}

export function useMove(code: string, token: string, applyView?: (view: ElfRoomView) => void) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const send = async (move: Record<string, unknown>) => {
    if (busy) return false;
    setBusy(true);
    try {
      const payload = await postElf({ action: "move", code, playerToken: token, move });
      if (payload.day !== undefined && applyView) applyView(payload);
      setNotice(null);
      return true;
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "The foreman waved that off.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { send, busy, notice, clearNotice: () => setNotice(null) };
}

export const PHASE_LABEL: Record<string, string> = {
  allocate: "Crew allocation",
  send: "Elves march out",
  weather: "Weather report",
  settle: "Pay & returns",
  "event-choice": "Event",
  "event-notice": "Bulletin",
};

export const KIND_TITLES: Record<string, string> = {
  "lotto-choice": "🎰 The Lotto",
  "lotto-result": "🎰 Lotto results",
  path: "🪵 The mountain path opens",
  hire: "🧝 Elves for hire",
  break: "☕ The crew demands a break",
  strike: "🪧 Strike vote",
  tax: "💼 The Taxman at the door",
  inspect: "🔍 Taxman inspection",
  bonus: "🎄 The Christmas bonus",
};

export const secondsLeft = (phaseEndsAt: number, serverNow: () => number) =>
  Math.max(0, Math.ceil((phaseEndsAt - serverNow()) / 1000));

export function rankRowsForRail(view: ElfRoomView) {
  // The standings rail: your row with the neighbours above and below, and first place held
  // apart at the top — unless you already sit in the top three, where it stays continuous.
  const rows = view.players;
  const me = view.me;
  const index = me ? rows.findIndex((row) => row.id === me.id) : -1;
  if (index === -1) return { top: rows.slice(0, Math.min(5, rows.length)), gap: false, middle: [] as ElfRoomView["players"] };
  const myRank = me?.rank ?? 0;
  if (myRank <= 3) {
    const top = rows.slice(0, Math.min(rows.length, Math.max(index + 2, 3)));
    return { top, gap: false, middle: [] as ElfRoomView["players"] };
  }
  const first = rows[0];
  const start = Math.max(1, index - 1);
  const middle = rows.slice(start, Math.min(rows.length, index + 2));
  return { top: [first], gap: true, middle: middle };
}

export function trendIcon(trend: number) {
  if (trend > 0) return "▲";
  if (trend < 0) return "▼";
  return "—";
}
