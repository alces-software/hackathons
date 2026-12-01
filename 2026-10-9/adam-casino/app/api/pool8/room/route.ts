import { NextResponse } from "next/server";
import {
  applyPoolRoomAction,
  createPoolRoom,
  getPoolRoom,
  joinPoolRoom,
  verifyPoolPlayerToken,
  viewPoolRoom,
  type PoolRoomAction,
} from "@/lib/pool8Multiplayer";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const room = getPoolRoom(code);
  if (!room) return errorResponse("Pool table not found.", 404);
  const playerId = verifyPoolPlayerToken(code, url.searchParams.get("playerToken") ?? "");
  if (!playerId) return errorResponse("A valid player session is required.", 403);

  try {
    if (url.searchParams.get("events") !== "1") {
      return NextResponse.json(viewPoolRoom(room, playerId));
    }

    const encoder = new TextEncoder();
    let lastUpdatedAt = 0;
    let lastHeartbeat = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;
    const stream = new ReadableStream({
      start(controller) {
        const tick = () => {
          if (closed) return;
          try {
            const current = getPoolRoom(code);
            if (!current) {
              controller.close();
              return;
            }
            if (current.updatedAt !== lastUpdatedAt) {
              lastUpdatedAt = current.updatedAt;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(viewPoolRoom(current, playerId))}\n\n`));
              lastHeartbeat = Date.now();
            } else if (Date.now() - lastHeartbeat >= 15_000) {
              controller.enqueue(encoder.encode(": keepalive\n\n"));
              lastHeartbeat = Date.now();
            }
          } catch (error) {
            console.error("Pool room event stream failed:", error);
            try { controller.close(); } catch { /* already closed */ }
            return;
          }
          timer = setTimeout(tick, 500);
        };
        tick();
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
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Could not read the pool table.", 403);
  }
}

export async function POST(request: Request) {
  let body: {
    action?: "create" | "join" | "move";
    code?: string;
    playerToken?: string;
    name?: string;
    move?: PoolRoomAction;
  };
  try {
    body = await request.json() as typeof body;
  } catch {
    return errorResponse("The request must be valid JSON.");
  }

  try {
    if (body.action === "create") {
      const result = createPoolRoom(body.name ?? "");
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewPoolRoom(result.room, result.playerId) });
    }
    if (body.action === "join") {
      const existing = getPoolRoom(body.code ?? "");
      const existingId = verifyPoolPlayerToken(body.code ?? "", body.playerToken ?? "");
      if (existing && existingId && existing.players.some((player) => player.id === existingId)) {
        return errorResponse("That browser is already connected to this pool table.", 409);
      }
      const result = joinPoolRoom(body.code ?? "", body.name ?? "");
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewPoolRoom(result.room, result.playerId) });
    }
    if (body.action === "move") {
      const room = getPoolRoom(body.code ?? "");
      if (!room) return errorResponse("Pool table not found.", 404);
      const playerId = verifyPoolPlayerToken(body.code ?? "", body.playerToken ?? "");
      if (!playerId || !body.move) return errorResponse("A valid player session and move are required.", 403);
      applyPoolRoomAction(room, playerId, body.move);
      return NextResponse.json(viewPoolRoom(room, playerId));
    }
    return errorResponse("Unknown pool room action.");
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "The pool room action failed.");
  }
}
