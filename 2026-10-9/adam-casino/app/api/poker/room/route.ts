import { NextResponse } from "next/server";
import { resolveCosmeticBadge, resolveCosmeticTitle } from "@/lib/cosmetics";
import { applyPokerRoomAction, createPokerRoom, getPokerRoom, joinPokerRoom, spectatePokerRoom, verifyPlayerToken, viewPokerRoom, type PokerPlayer, type PokerRoom, type PokerRoomAction } from "../../../../lib/pokerMultiplayer";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Attaches the equipped badge and title of the joining player when valid cosmetic passes are supplied. */
function decoratePokerMember(room: PokerRoom, playerId: string, cosmeticPass: string | undefined, titlePass: string | undefined) {
  const member = [...room.players, ...room.spectators].find((candidate: PokerPlayer) => candidate.id === playerId);
  if (!member) return;
  const badge = resolveCosmeticBadge(cosmeticPass);
  if (badge) member.badge = { id: badge.id, icon: badge.icon };
  const title = resolveCosmeticTitle(titlePass);
  if (title) member.title = { id: title.id, label: title.label, icon: title.icon };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const playerId = verifyPlayerToken(code, url.searchParams.get("playerToken") ?? "") ?? "";
  const room = getPokerRoom(code);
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
            const currentRoom = getPokerRoom(code);
            if (!currentRoom) {
              controller.close();
              return;
            }
            if (currentRoom.updatedAt !== lastUpdatedAt) {
              lastUpdatedAt = currentRoom.updatedAt;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(viewPokerRoom(currentRoom, playerId))}\n\n`));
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
    return NextResponse.json(viewPokerRoom(room, playerId));
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Could not read the room.", 403);
  }
}

export async function POST(request: Request) {
  let body: { action?: "create" | "join" | "spectate" | "move"; code?: string; playerId?: string; playerToken?: string; name?: string; blind?: number; maxPlayers?: number; move?: PokerRoomAction; cosmeticPass?: string; titlePass?: string };
  try {
    body = await request.json() as typeof body;
  } catch {
    return errorResponse("The request must be valid JSON.");
  }

  try {
    if (body.action === "create") {
      const result = createPokerRoom(body.name ?? "", body.blind ?? 10, body.maxPlayers ?? 2);
      decoratePokerMember(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewPokerRoom(result.room, result.playerId) });
    }
    if (body.action === "join") {
      const existingRoom = getPokerRoom(body.code ?? "");
      const existingPlayerId = verifyPlayerToken(body.code ?? "", body.playerToken ?? "");
      if (existingRoom && existingPlayerId && (existingRoom.players.some((player) => player.id === existingPlayerId) || existingRoom.spectators.some((spectator) => spectator.id === existingPlayerId))) {
        return errorResponse("That browser is already connected to this room.", 409);
      }
      const result = joinPokerRoom(body.code ?? "", body.name ?? "");
      decoratePokerMember(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewPokerRoom(result.room, result.playerId) });
    }
    if (body.action === "spectate") {
      const result = spectatePokerRoom(body.code ?? "", body.name ?? "");
      decoratePokerMember(result.room, result.playerId, body.cosmeticPass, body.titlePass);
      return NextResponse.json({ playerId: result.playerId, playerToken: result.playerToken, room: viewPokerRoom(result.room, result.playerId) });
    }
    if (body.action === "move") {
      const room = getPokerRoom(body.code ?? "");
      if (!room) return errorResponse("Room not found.", 404);
      const playerId = verifyPlayerToken(body.code ?? "", body.playerToken ?? "");
      if (!playerId || !body.move) return errorResponse("A valid player session and move are required.", 403);
      applyPokerRoomAction(room, playerId, body.move);
      return NextResponse.json(viewPokerRoom(room, playerId));
    }
    return errorResponse("Unknown room action.");
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "The room action failed.");
  }
}
