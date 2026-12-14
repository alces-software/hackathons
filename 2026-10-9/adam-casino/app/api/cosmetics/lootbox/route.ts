import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { drawLoot, lootPoolItems, lootSpend, LOOTBOX_PRICE } from "@/lib/lootbox";
import { grantCosmetic, viewCosmeticInventory } from "@/lib/cosmetics";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * One Lodge Loot Box: 500 moose bucks debited straight to the casino (cosmetics only, nothing
 * paid back), then one server-side weighted draw. The winner is granted as permanent ownership
 * — duplicates are allowed and settle as repeats, exactly like opening a physical duplicate.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; password?: string };
    const username = body.username?.trim();
    const password = body.password ?? "";
    if (!username) throw Object.assign(new Error("Sign in with your banking account to open loot boxes."), { statusCode: 401 });
    if (!password) throw new Error("Confirm your banking password to open a loot box.");
    if (!Number.isInteger(LOOTBOX_PRICE)) throw new Error("The loot box price is not configured.");

    const bankingApiUrl = process.env.BANKING_API_URL ?? "http://10.151.0.85:3000/api/v1";
    const serviceToken = process.env.BANKING_SERVICE_TOKEN;
    const casinoUsername = process.env.CASINO_USERNAME;
    if (!serviceToken || !casinoUsername) throw new Error("Loot boxes are not configured (missing banking service token).");

    // The full box price is the casino's take: debited once, never returned, never topped up.
    const debit = await fetch(`${bankingApiUrl}/services/transaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${serviceToken}` },
      body: JSON.stringify({ username, password, serviceToken, amount: LOOTBOX_PRICE, type: "loss" }),
    });
    if (debit.status === 401) throw Object.assign(new Error("Banking credentials were rejected — connect your banking account again."), { statusCode: 401 });
    if (!debit.ok && debit.status !== 204) throw new Error(`The banking service refused the loot box purchase (HTTP ${debit.status}).`);

    // Server-side draw so the odds never live in the client.
    const pool = lootPoolItems();
    const item = pool.length > 0 ? drawLoot((maxExclusive) => randomInt(0, maxExclusive), pool) : null;
    if (!item) throw new Error("The loot pool is empty — the gift shop has no stock to box up.");

    const before = viewCosmeticInventory(username);
    const duplicate = before.owned.some((entry) => entry.itemId === item.id);
    try {
      // Grants permanent ownership; the amount matches the item's shop price, so the store accepts it.
      grantCosmetic(username, item.id, lootSpend(item));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      // Already owning the draw settles as a repeat — the box still resolves.
      if (!/already own/i.test(message)) throw error;
    }

    const inventory = viewCosmeticInventory(username);
    const owned = inventory.owned.some((entry) => entry.itemId === item.id);
    return NextResponse.json({
      item: { id: item.id, name: item.name, icon: item.icon, kind: item.kind, tier: item.tier, passExclusive: Boolean(item.passReward), spend: lootSpend(item) },
      duplicate,
      owned,
      inventory,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The loot box could not be opened.";
    const status = (error as { statusCode?: number }).statusCode ?? 400;
    return errorResponse(message, status);
  }
}
