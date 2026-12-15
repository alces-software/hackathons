import { NextResponse } from "next/server";
import { resolveCosmeticBadge, resolveCosmeticTitle } from "@/lib/cosmetics";
import { applyBlackjackAction, createBlackjackRoom, getBlackjackRoom, joinBlackjackRoom, spectateBlackjackRoom, verifyBlackjackToken, viewBlackjackRoom, type BlackjackAction, type BlackjackMember, type BlackjackRoom } from "../../../../lib/blackjackMultiplayer";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Attaches the equipped badge and title of the joining player when valid cosmetic passes are supplied. */
function decorateBlackjackMember(room: BlackjackRoom, playerId: string, cosmeticPass: string | undefined, titlePass: string | undefined) {
  const member = [...room.players, ...room.spectators].find((candidate: BlackjackMember) => candidate.id === playerId);
  if (!member) return;
  const badge = resolveCosmeticBadge(cosmeticPass);
  if (badge) member.badge = { id: badge.id, icon: badge.icon };
  const title = resolveCosmeticTitle(titlePass);
  if (title) member.title = { id: title.id, label: title.label, icon: title.icon };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const playerId = verifyBlackjackToken(code, url.searchParams.get("playerToken") ?? "") ?? "";
  const room = getBlackjackRoom(code);
  if (!room) return errorResponse("Room not found.", 404);
  try {
    if (url.searchParams.get("events") === "1") {
      const encoder = new TextEncoder();
      let lastUpdatedAt = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let closed = false;
      const stream = new ReadableStream({
        start(controller) {
          const sendUpdate = () => {
            if (closed) return;
            const currentRoom = getBlackjackRoom(code);
            if (!currentRoom) {
              controller.close();
              return;
            }
            if (currentRoom.updatedAt !== lastUpdatedAt) {
              lastUpdatedAt = currentRoom.updatedAt;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(viewBlackjackRoom(currentRoom, playerId))}\n\n`));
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
    return NextResponse.json(viewBlackjackRoom(room, playerId));
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Could not read the room.", 403);
  }
}

export async function POST(request: Request) {
  let body: { action?: "create" | "join" | "spectate" | "move"; code?: string; playerId?: string; playerToken?: string; name?: string; maxPlayers?: number; move?: BlackjackAction; cosmeticPass?: string; titlePass?: string };
  try {
    body = await request.json() as typeof body;
  } catch {
    return errorResponse("The request must be valid JSON.");
  }

  try {
    if (body.action === "create") {
      const result = createBlackjackRoom(body.name ?? "", body.maxPlayers ?? 4);
      decorateBlackjackMember(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewBlackjackRoom(result.room, result.playerId) });
    }
    if (body.action === "join") {
      const existingRoom = getBlackjackRoom(body.code ?? "");
      const existingPlayerId = verifyBlackjackToken(body.code ?? "", body.playerToken ?? "");
      if (existingRoom && existingPlayerId && (existingRoom.players.some((player) => player.id === existingPlayerId) || existingRoom.spectators.some((spectator) => spectator.id === existingPlayerId))) {
        return errorResponse("That browser is already connected to this room.", 409);
      }
      const result = joinBlackjackRoom(body.code ?? "", body.name ?? "");
      decorateBlackjackMember(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewBlackjackRoom(result.room, result.playerId) });
    }
    if (body.action === "spectate") {
      const result = spectateBlackjackRoom(body.code ?? "", body.name ?? "");
      decorateBlackjackMember(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewBlackjackRoom(result.room, result.playerId) });
    }
    if (body.action === "move") {
      const room = getBlackjackRoom(body.code ?? "");
      if (!room) return errorResponse("Room not found.", 404);
      const playerId = verifyBlackjackToken(body.code ?? "", body.playerToken ?? "");
      if (!playerId || !body.move) return errorResponse("A valid player session and move are required.", 403);
      applyBlackjackAction(room, playerId, body.move);
      if (body.move && body.move.type === "leave") return NextResponse.json({ left: true, message: room.message });
      return NextResponse.json(viewBlackjackRoom(room, playerId));
    }
    return errorResponse("Unknown room action.");
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "The room action failed.");
  }
}
