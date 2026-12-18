import { NextResponse } from "next/server";
import { seasonDefault } from "../../../elfTheme";
import {
  advanceElfRoom,
  applyElfAction,
  pruneElfRooms,
  createElfRoom,
  getElfRoom,
  joinElfRoom,
  listElfRooms,
  spectateElfRoom,
  verifyElfToken,
  viewElfRoom,
  type ElfAction,
  type ThemeMode,
} from "../../../../lib/elfGame";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// The room's clocks tick without waiting for anyone: every 250ms the runner advances rooms
// whose deadline has passed (or whose crews all locked in). A bare module interval dies with
// module reloads, so it is re-armed lazily on every request and guarded on globalThis.
const TICKER = Symbol.for("elf-game.ticker");
type TickerGlobal = typeof globalThis & { [TICKER]?: ReturnType<typeof setInterval> };

export function ensureTicker() {
  const holder = globalThis as TickerGlobal;
  if (holder[TICKER]) return;
  let lastPrune = 0;
  holder[TICKER] = setInterval(() => {
    const now = Date.now();
    listElfRooms().forEach((room) => advanceElfRoom(room, now));
    if (now - lastPrune > 60_000) {
      lastPrune = now;
      pruneElfRooms(); // abandoned rooms (two hours idle) are cleared from the books
    }
  }, 250);
}

function finishLog(started: number, tag: string) {
  console.log(`[elf-wire] -${Date.now() - started}ms DONE ${tag}`);
}

function responseDone(postStarted: number, body: { action?: string }) {
  console.log(`[elf-wire] -${Date.now() - postStarted}ms RESP ${body.action ?? "?"}`);
}

export async function GET(request: Request) {
  ensureTicker();
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const room = getElfRoom(code);
  if (!room) return errorResponse("Workshop not found.", 404);
  const playerId = verifyElfToken(room.code, url.searchParams.get("playerToken") ?? "") ?? "";
  try {
    if (url.searchParams.get("events") === "1") {
      const encoder = new TextEncoder();
      let lastUpdatedAt = 0;
      let closed = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const stream = new ReadableStream({
        start(controller) {
          const sendUpdate = () => {
            if (closed) return;
            const current = getElfRoom(code);
            if (!current) {
              closed = true;
              controller.close();
              return;
            }
            advanceElfRoom(current, Date.now());
            if (current.updatedAt !== lastUpdatedAt) {
              lastUpdatedAt = current.updatedAt;
              try {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(viewElfRoom(current, playerId))}\n\n`));
              } catch {
                closed = true;
                return;
              }
            }
            timer = setTimeout(sendUpdate, 500);
          };
          sendUpdate();
        },
        cancel() {
          closed = true;
          if (timer) clearTimeout(timer);
        },
      });
      request.signal.addEventListener("abort", () => {
        closed = true;
        if (timer) clearTimeout(timer);
      });
      return new Response(stream, {
        headers: {
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "Content-Type": "text/event-stream",
        },
      });
    }
    advanceElfRoom(room, Date.now());
    return NextResponse.json(viewElfRoom(room, playerId));
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Could not read the workshop.", 403);
  }
}

export async function POST(request: Request) {
  ensureTicker();
  const postStarted = Date.now();
  let body: {
    action?: "create" | "join" | "spectate" | "move";
    code?: string;
    playerToken?: string;
    name?: string;
    theme?: string;
    move?: ElfAction;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    finishLog(postStarted, "unparseable");
    return errorResponse("The request must be valid JSON.");
  }
  console.log(`[elf-wire] +${Date.now() - postStarted}ms POST ${body.action ?? "?"}${body.move?.type ? `:${body.move.type}` : ""} room=${body.code ?? "-"} (parsed)`);

  try {
    if (body.action === "create") {
      const requested = body.theme?.toLowerCase();
      const theme: ThemeMode | undefined =
        requested === "alces" || requested === "coal" || requested === "christmas"
          ? requested
          : seasonDefault();
      const result = createElfRoom(body.name ?? "", undefined, theme);
      const response = NextResponse.json({
        code: result.room.code,
        hostToken: result.hostToken,
        room: viewElfRoom(result.room, result.room.hostId),
      });
      responseDone(postStarted, body);
      return response;
    }
    if (body.action === "join") {
      const result = joinElfRoom(body.code ?? "", body.name ?? "");
      const response = NextResponse.json({
        code: result.room.code,
        playerToken: result.playerToken,
        room: viewElfRoom(result.room, result.room.players.at(-1)!.id),
      });
      responseDone(postStarted, body);
      return response;
    }
    if (body.action === "spectate") {
      const result = spectateElfRoom(body.code ?? "", body.name ?? "");
      const response = NextResponse.json({
        code: result.room.code,
        playerToken: result.playerToken,
        room: viewElfRoom(result.room, result.room.spectators.at(-1)!.id),
      });
      responseDone(postStarted, body);
      return response;
    }
    if (body.action === "move") {
      const room = getElfRoom(body.code ?? "");
      if (!room) return errorResponse("Workshop not found.", 404);
      const playerId = verifyElfToken(room.code, body.playerToken ?? "");
      if (!playerId || !body.move) return errorResponse("A valid session and move are required.", 403);
      advanceElfRoom(room, Date.now());
      applyElfAction(room, playerId, body.move);
      advanceElfRoom(room, Date.now());
      try {
        const response = NextResponse.json(viewElfRoom(room, playerId));
        responseDone(postStarted, body);
        return response;
      } catch {
        responseDone(postStarted, body);
        return NextResponse.json({ ok: true });
      }
    }
    return errorResponse("Unknown workshop action.");
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "The action failed.");
  }
}
