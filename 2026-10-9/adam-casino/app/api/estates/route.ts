import { NextResponse } from "next/server";
import {
  estateById,
  estatesView,
  isEstateId,
  type EstateId,
} from "@/lib/estates";
import {
  buyFromHouse,
  buyFromPlayer,
  estatesMarket,
  listEstate,
  recordClaim,
  removeClaim,
  sellToHouse,
  unlistEstate,
} from "@/lib/estatesStore";

// The banking API moves money only between a player and the house service
// account, so every estates payment is two legs: the player's credential pays
// (or gets paid), and the ownership/claim ledger records the result. Credits
// owed BY the house (buy-backs, trade proceeds) are claimed by the player
// through the claim ledger — the house never needs their password proactively.

type EstatesBody = {
  action?: "buy" | "sellback" | "unlist" | "collect" | "trade" | "list";
  username?: string;
  deedId?: string;
  askPrice?: number;
  claimId?: string;
  password?: string;
};

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function parseInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

/** Read-only market snapshot for one signed-in viewer. */
export async function GET(request: Request) {
  try {
    return await estatesGet(request);
  } catch (error) {
    console.error("[estates] GET failed:", error);
    return NextResponse.json(
      {
        error: "The estates office hit an unexpected error — try again.",
        detail: error instanceof Error ? error.message : undefined,
      },
      { status: 500 },
    );
  }
}

async function estatesGet(request: Request) {
  const url = new URL(request.url);
  const username = url.searchParams.get("username")?.trim() ?? "";
  const market = estatesMarket(username);
  return NextResponse.json({
    deed: estatesView(market.owners, username),
    claims: market.claims,
    netWorth: market.netWorth,
  });
}

export async function POST(request: Request) {
  try {
    return await estatesPost(request);
  } catch (error) {
    console.error("[estates] POST failed:", error);
    return NextResponse.json(
      {
        error: "The estates office hit an unexpected error — try again.",
        detail: error instanceof Error ? error.message : undefined,
      },
      { status: 500 },
    );
  }
}

/**
 * Moves money through the existing transfer proxy using the player's own
 * credentials, so the banking service always sees the real account holder.
 * direction "stake" debits the player; "payout" credits them.
 */
async function bankingTransferProxy(
  origin: string,
  username: string,
  password: string,
  amount: number,
  direction: "stake" | "payout",
  reason: string,
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
  const response = await fetch(new URL("/api/banking/transfer", origin), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, amount, direction, maximumPayout: 1, game: "estates" }),
    cache: "no-store",
  });
  if (response.ok) return { ok: true };
  const detail = (await response.json().catch(() => null) as { error?: string } | null)?.error;
  return {
    ok: false,
    status: response.status,
    message: detail || `${reason} could not be moved through the bank.`,
  };
}

async function estatesPost(request: Request) {
  let body: EstatesBody;
  try {
    body = await request.json() as EstatesBody;
  } catch {
    return errorResponse("The estates request must be valid JSON.");
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username) return errorResponse("Sign in with your banking account to visit the estates office.");
  const origin = new URL(request.url).origin;

  // ── Collect a credit the house owes ──────────────────────────────────────
  if (body.action === "collect") {
    if (typeof body.claimId !== "string" || !body.claimId) return errorResponse("Pick the credit to collect.");
    if (!password) return errorResponse("Confirm your banking password to collect.");
    const market = estatesMarket(username);
    const claim = market.claims.find((entry) => entry.id === body.claimId);
    if (!claim) return errorResponse("That credit has already been collected.", 409);
    const transfer = await bankingTransferProxy(origin, username, password, claim.amount, "payout", "The credit");
    if (!transfer.ok) {
      return errorResponse(`${transfer.message} The credit stays on your ledger.`, transfer.status >= 500 ? 502 : transfer.status);
    }
    removeClaim(claim.id, username);
    return NextResponse.json({ collected: claim.amount, message: `${claim.amount} moose bucks collected — ${claim.detail}` });
  }

  if (!isEstateId(body.deedId ?? "")) return errorResponse("That deed is not part of the lodge.");
  const deedId = body.deedId as EstateId;
  const estate = estateById(deedId);

  // ── Buy an unowned deed from the house at base price ────────────────────
  if (body.action === "buy") {
    if (!password) return errorResponse("Confirm your banking password to buy the deed.");
    const transfer = await bankingTransferProxy(origin, username, password, estate.basePrice, "stake", `The ${estate.basePrice}-moose-buck price`);
    if (!transfer.ok) return errorResponse(transfer.message, transfer.status >= 500 ? 502 : transfer.status);
    const result = buyFromHouse(deedId, username);
    if (!result.ok) {
      // Someone claimed the deed between our money move and the write — refund.
      const refund = await bankingTransferProxy(origin, username, password, estate.basePrice, "payout", "The refund");
      if (!refund.ok) {
        recordClaim(username, estate.basePrice, "refund", `Refund after the ${estate.name} deed was claimed first.`);
      }
      return errorResponse(result.error ?? "That deed was claimed first.", 409);
    }
    return NextResponse.json({ message: result.message });
  }

  // ── Hand a held deed back to the house at the guaranteed 75% buy-back ────
  if (body.action === "sellback") {
    if (!password) return errorResponse("Confirm your banking password to sell back.");
    const result = sellToHouse(deedId, username);
    if (!result.ok) return errorResponse(result.error);
    const transfer = await bankingTransferProxy(origin, username, password, result.payout, "payout", "The buy-back");
    if (!transfer.ok) {
      return NextResponse.json({
        message: `${estate.name} handed back — ${result.payout} moose bucks wait in your credits (the bank refused the instant payout).`,
        claimId: result.claimId,
        pending: result.payout,
      });
    }
    removeClaim(result.claimId, username);
    return NextResponse.json({ message: `${estate.name} handed back — ${result.payout} moose bucks paid to your balance.`, paid: result.payout });
  }

  // ── Buy a listed deed from another player at their asking price ──────────
  if (body.action === "trade") {
    if (!password) return errorResponse("Confirm your banking password to trade.");
    const market = estatesMarket(username);
    const ownership = market.owners[deedId];
    if (!ownership) return errorResponse("The house still holds that deed — buy it directly.", 409);
    if (ownership.username === username) return errorResponse("That deed is already yours.");
    if (ownership.askPrice === null) return errorResponse("That deed isn't listed for sale.", 409);
    const ask = ownership.askPrice;
    const seller = ownership.username;
    const transfer = await bankingTransferProxy(origin, username, password, ask, "stake", `The ${ask}-moose-buck trade`);
    if (!transfer.ok) return errorResponse(transfer.message, transfer.status >= 500 ? 502 : transfer.status);
    const result = buyFromPlayer(deedId, username);
    if (!result.ok) {
      const refund = await bankingTransferProxy(origin, username, password, ask, "payout", "The refund");
      if (!refund.ok) {
        recordClaim(username, ask, "refund", `Refund after the ${estate.name} trade fell through.`);
      }
      return errorResponse(result.error, result.conflict ? 409 : 400);
    }
    return NextResponse.json({ message: `${estate.name} bought from ${seller} for ${ask} — their cut is on the ledger.` });
  }

  if (body.action === "list") {
    const ask = parseInteger(body.askPrice);
    if (ask === null) return errorResponse("Ask a whole amount in moose bucks.");
    const result = listEstate(deedId, username, ask);
    if (!result.ok) return errorResponse(result.error);
    return NextResponse.json({ message: result.message });
  }

  if (body.action === "unlist") {
    const result = unlistEstate(deedId, username);
    if (!result.ok) return errorResponse(result.error);
    return NextResponse.json({ message: result.message });
  }

  return errorResponse("Unknown estates action.");
}
