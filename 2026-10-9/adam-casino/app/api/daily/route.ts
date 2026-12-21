import { NextResponse } from "next/server";
import {
  DAILY_STAKE_MAX,
  DAILY_STAKE_MIN,
  DAILY_VARIANTS,
  currentDayKey,
  dailyView,
  isDayKey,
  variantForDay,
  type DailyMove,
  type RouletteBet,
} from "@/lib/daily";
import {
  beginDailyAttempt,
  dailyOpenAttempt,
  dailyPlayerMove,
  dailyHistory,
  dailySettled,
} from "@/lib/dailyStore";

type DailyBody = {
  action?: "begin" | "move";
  username?: string;
  stake?: number;
  move?: { kind?: string; position?: number; bet?: string };
};

const BETS: RouletteBet[] = ["red", "black", "odd", "even", "low", "high"];

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Builds a server-authoritative move from the untrusted body, or returns an error. */
function parseMove(raw: DailyBody["move"]): DailyMove | { error: string } {
  if (!raw || typeof raw.kind !== "string") return { error: "A move is required." };
  if (raw.kind === "hit") return { kind: "hit" };
  if (raw.kind === "reveal" || raw.kind === "flip") {
    if (typeof raw.position !== "number" || !Number.isInteger(raw.position)) {
      return { error: "Pick a tile or card position." };
    }
    return raw.kind === "reveal" ? { kind: "reveal", position: raw.position } : { kind: "flip", position: raw.position };
  }
  if (raw.kind === "spin") {
    if (typeof raw.bet !== "string" || !(BETS as readonly string[]).includes(raw.bet)) {
      return { error: "Bet red, black, odd, even, low or high." };
    }
    return { kind: "spin", bet: raw.bet as RouletteBet };
  }
  return { error: "Unknown gauntlet move." };
}

/** Read-only gauntlet status: today's variant, lock state, open attempt view, history. */
export async function GET(request: Request) {
  try {
    return await dailyGet(request);
  } catch (error) {
    console.error("[daily] GET failed:", error);
    return NextResponse.json(
      {
        error: "The gauntlet service hit an unexpected error — try again.",
        detail: error instanceof Error ? error.message : undefined,
      },
      { status: 500 },
    );
  }
}

async function dailyGet(request: Request) {
  const url = new URL(request.url);
  const username = url.searchParams.get("username")?.trim() ?? "";
  const day = currentDayKey();
  if (!isDayKey(day)) return errorResponse("The gauntlet calendar is misconfigured.", 503);
  const variant = variantForDay(day);
  if (!username) {
    return NextResponse.json({
      day,
      variant,
      roster: DAILY_VARIANTS,
      stakeMin: DAILY_STAKE_MIN,
      stakeMax: DAILY_STAKE_MAX,
      settled: false,
      open: null,
      history: [],
    });
  }
  const open = dailyOpenAttempt(day, username);
  return NextResponse.json({
    day,
    variant,
    roster: DAILY_VARIANTS,
    stakeMin: DAILY_STAKE_MIN,
    stakeMax: DAILY_STAKE_MAX,
    settled: dailySettled(day, username),
    open: open ? { variant: open.variant, stake: open.stake, view: dailyView(open.state) } : null,
    history: dailyHistory(username, 10),
  });
}

export async function POST(request: Request) {
  try {
    return await dailyPost(request);
  } catch (error) {
    // Any unexpected throw (state validation, RNG, disk write) must surface as a clean
    // JSON 500 — never an empty Next.js error body that the client can't parse. The
    // detail rides along (sans stack) so a player-reported message pins the culprit.
    console.error("[daily] POST failed:", error);
    return NextResponse.json(
      {
        error: "The gauntlet service hit an unexpected error — try again.",
        detail: error instanceof Error ? error.message : undefined,
      },
      { status: 500 },
    );
  }
}

async function dailyPost(request: Request) {
  let body: DailyBody;
  try {
    body = await request.json() as DailyBody;
  } catch {
    return errorResponse("The gauntlet request must be valid JSON.");
  }
  const username = body.username?.trim() ?? "";
  if (!username) return errorResponse("Sign in with your banking account to take the gauntlet.");
  const day = currentDayKey();
  if (!isDayKey(day)) return errorResponse("The gauntlet calendar is misconfigured.", 503);
  const variant = variantForDay(day);

  if (body.action === "begin") {
    const stake = body.stake;
    if (typeof stake !== "number" || !Number.isInteger(stake) || stake < DAILY_STAKE_MIN || stake > DAILY_STAKE_MAX) {
      return errorResponse(`The gauntlet stake must be a whole amount from ${DAILY_STAKE_MIN} to ${DAILY_STAKE_MAX} moose bucks.`);
    }
    const result = beginDailyAttempt(day, username, stake);
    if (!result.ok) return errorResponse(result.error, result.alreadyPlayed ? 409 : 400);
    return NextResponse.json({
      variant,
      stake: result.attempt.stake,
      view: result.view,
      done: false,
      win: false,
      payout: 0,
    });
  }

  if (body.action === "move") {
    const parsed = parseMove(body.move);
    if ("error" in parsed) return errorResponse(parsed.error);
    const open = dailyOpenAttempt(day, username);
    if (!open) return errorResponse("No open gauntlet for today — begin one first.", 409);
    const result = dailyPlayerMove(day, username, parsed);
    if (!result.ok) return errorResponse(result.error, result.error.includes("already") ? 409 : 400);
    return NextResponse.json({
      variant,
      stake: open.stake,
      view: result.view,
      done: result.done,
      win: result.win,
      payout: result.done && result.win ? open.stake * variant.payout : 0,
      rngCalls: result.rngCalls,
    });
  }

  return errorResponse("Unknown gauntlet action.");
}
