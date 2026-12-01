import { NextResponse } from "next/server";
import { resolveCosmeticBadge, resolveCosmeticTitle } from "@/lib/cosmetics";
import {
  applyConnect4Action,
  createConnect4Room,
  getConnect4Room,
  joinConnect4Room,
  markConnect4Connected,
  markConnect4Disconnected,
  spectateConnect4Room,
  verifyConnect4Token,
  viewConnect4Room,
  type Connect4Action,
  type Connect4Room,
} from "../../../../lib/connect4Multiplayer";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

const isMember = (room: Connect4Room, id: string) => !!id && [...room.players, ...room.spectators].some((member) => member.id === id);

/** Attaches the equipped badge and title of the joining player when valid cosmetic passes are supplied. */
function decorateConnect4Member(room: Connect4Room, playerId: string, cosmeticPass: string | undefined, titlePass: string | undefined) {
  const member = [...room.players, ...room.spectators].find((candidate) => candidate.id === playerId);
  if (!member) return;
  const badge = resolveCosmeticBadge(cosmeticPass);
  if (badge) member.badge = { id: badge.id, icon: badge.icon };
  const title = resolveCosmeticTitle(titlePass);
  if (title) member.title = { id: title.id, label: title.label, icon: title.icon };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const room = getConnect4Room(code);
  if (!room) return errorResponse("Room not found.", 404);
  const id = verifyConnect4Token(code, url.searchParams.get("playerToken") ?? "") ?? "";
  // Reject bad sessions up front. Failing inside the stream would make EventSource reconnect in a loop.
  if (!isMember(room, id)) return errorResponse("You are not in this room.", 403);

  if (url.searchParams.get("events") === "1") {
    const encoder = new TextEncoder();
    let last = 0;
    let lastWrite = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;
    // Idempotent: abort, cancel and error paths can all call this, but presence is released only once.
    const stop = () => {
      if (closed) return;
      closed = true;
      if (timer) clearTimeout(timer);
      markConnect4Disconnected(room.code, id);
    };
    const stream = new ReadableStream({
      start(controller) {
        // Spectators are ignored by markConnect4Connected, so this only tracks players.
        markConnect4Connected(room.code, id);
        const tick = () => {
          if (closed) return;
          try {
            const current = getConnect4Room(code);
            if (!current) {
              stop();
              controller.close();
              return;
            }
            if (current.updatedAt !== last) {
              last = current.updatedAt;
              lastWrite = Date.now();
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(viewConnect4Room(current, id))}\n\n`));
            } else if (Date.now() - lastWrite > 15000) {
              // Comment line keeps proxies from closing an idle connection.
              lastWrite = Date.now();
              controller.enqueue(encoder.encode(": ping\n\n"));
            }
          } catch {
            stop();
            try { controller.close(); } catch { /* already closed */ }
            return;
          }
          timer = setTimeout(tick, 500);
        };
        tick();
      },
      cancel() {
        stop();
      },
    });
    request.signal.addEventListener("abort", stop);
    return new Response(stream, {
      headers: {
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Content-Type": "text/event-stream",
        "X-Accel-Buffering": "no",
      },
    });
  }

  try {
    return NextResponse.json(viewConnect4Room(room, id));
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Could not read the room.", 403);
  }
}

export async function POST(request: Request) {
  let body: { action?: "create" | "join" | "spectate" | "move"; code?: string; playerToken?: string; name?: string; move?: Connect4Action; cosmeticPass?: string; titlePass?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return errorResponse("The request must be valid JSON.");
  }

  try {
    if (body.action === "create") {
      const result = createConnect4Room(body.name ?? "");
      decorateConnect4Member(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewConnect4Room(result.room, result.playerId) });
    }

    if (body.action === "join") {
      const existing = getConnect4Room(body.code ?? "");
      const existingId = verifyConnect4Token(body.code ?? "", body.playerToken ?? "");
      if (existing && existingId && isMember(existing, existingId)) return errorResponse("That browser is already connected to this room.", 409);
      const result = joinConnect4Room(body.code ?? "", body.name ?? "");
      decorateConnect4Member(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewConnect4Room(result.room, result.playerId) });
    }
    if (body.action === "spectate") {
      const result = spectateConnect4Room(body.code ?? "", body.name ?? "");
      decorateConnect4Member(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewConnect4Room(result.room, result.playerId) });
    }

    if (body.action === "move") {
      const room = getConnect4Room(body.code ?? "");
      const id = verifyConnect4Token(body.code ?? "", body.playerToken ?? "");
      if (!room) return errorResponse("Room not found.", 404);
      if (!id || !body.move) return errorResponse("A valid player session and move are required.", 403);
      applyConnect4Action(room, id, body.move);
      // Moves answer with the bare view (not wrapped in { room }), unlike create/join.
      return NextResponse.json(viewConnect4Room(room, id));
    }

    return errorResponse("Unknown room action.");
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "The room action failed.");
  }
}
