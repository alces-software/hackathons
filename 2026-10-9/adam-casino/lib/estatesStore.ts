// Server-side estates store: deed ownership, asking prices, and the house's
// claim ledger for credits owed to players (buy-backs and trade proceeds).
// Mirrors the daily/battlepass persistence pattern — env-overridable JSON file
// under .data/ (mount /data in the container; see Dockerfile ESTATES_FILE).
// Server-only: the client must never import this module.
//
// Concurrency note: every mutation validates and writes in ONE synchronous
// function (no await between read and write), so two buyers can't take the
// same deed within a single Node process.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  ESTATES_MAX_ASK,
  estateById,
  houseBuyBackPrice,
  isEstateId,
  sellerProceeds,
  type EstateId,
} from "./estates.ts";

export type EstateOwnership = {
  username: string;
  /** The owner's current asking price, whole positive moose bucks — null while kept. */
  askPrice: number | null;
  /** What the owner can always recover by selling back to the house. */
  paidPrice: number; // whole moose bucks actually paid (house sale or trade price)
};

export type EstateClaim = {
  id: string;
  username: string;
  amount: number; // 2dp moose bucks the house owes this player
  reason: "buyback" | "sold" | "refund"; // buy-back from house, trade proceeds, or rolled-back purchase
  detail: string; // human line, shown before collecting
  createdAt: string; // ISO instant
};

export type EstatesStoreFile = {
  owners: Partial<Record<EstateId, EstateOwnership>>;
  claims: EstateClaim[];
};

const estatesFile = process.env.ESTATES_FILE ?? join(process.cwd(), ".data/estates.json");

function houseBuyBackPriceValue(id: EstateId): number {
  return houseBuyBackPrice(estateById(id).basePrice);
}

let cachedStore: EstatesStoreFile | null = null;

function readStore(): EstatesStoreFile {
  if (cachedStore !== null) return cachedStore;
  try {
    if (existsSync(estatesFile)) {
      const saved = JSON.parse(readFileSync(/* turbopackIgnore: true */ estatesFile, "utf8")) as Partial<EstatesStoreFile>;
      cachedStore = {
        owners: saved.owners && typeof saved.owners === "object" ? saved.owners : {},
        claims: Array.isArray(saved.claims) ? saved.claims : [],
      };
      return cachedStore;
    }
  } catch {
    // A corrupt market must never take the casino floor with it — start clean.
  }
  cachedStore = { owners: {}, claims: [] };
  return cachedStore;
}

function writeStore(store: EstatesStoreFile) {
  cachedStore = store;
  mkdirSync(dirname(estatesFile), { recursive: true });
  writeFileSync(estatesFile, JSON.stringify(store, null, 2), "utf8");
}

/** Read-only snapshot: ownership map and this player's uncollected credits. */
export function estatesMarket(username: string): {
  owners: EstatesStoreFile["owners"];
  claims: EstateClaim[];
  netWorth: number;
} {
  const store = readStore();
  let netWorth = 0;
  for (const [id, ownership] of Object.entries(store.owners) as [EstateId, EstateOwnership][]) {
    if (ownership.username !== username) continue;
    const value = ownership.askPrice !== null
      ? Math.min(ownership.askPrice, houseBuyBackPriceValue(id))
      : houseBuyBackPriceValue(id);
    netWorth += value;
  }
  return {
    owners: store.owners,
    claims: store.claims
      .filter((claim) => claim.username === username)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    netWorth: Math.round(netWorth * 100) / 100,
  };
}

export type EstateActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; conflict?: boolean };

/** Buy an unowned deed from the house at base price. Banking moved the money already. */
export function buyFromHouse(id: EstateId, username: string): EstateActionResult {
  if (!isEstateId(id)) return { ok: false, error: "That deed is not part of the lodge." };
  const store = readStore();
  if (store.owners[id]) {
    return { ok: false, error: "Someone already holds that deed — make them an offer instead.", conflict: true };
  }
  const basePrice = estateById(id).basePrice;
  writeStore({
    ...store,
    owners: { ...store.owners, [id]: { username, askPrice: null, paidPrice: basePrice } },
  });
  return { ok: true, message: `Deed to ${id} recorded in your name.` };
}

/**
 * Sell a held deed back to the house at the guaranteed buy-back price.
 * Hands back ownership immediately and records a claim for the payout; the route
 * pays it straight away and calls removeClaim on success (or leaves it claimable).
 */
export function sellToHouse(id: EstateId, username: string):
  | { ok: true; payout: number; claimId: string }
  | { ok: false; error: string } {
  if (!isEstateId(id)) return { ok: false, error: "That deed is not part of the lodge." };
  const store = readStore();
  const ownership = store.owners[id];
  if (!ownership || ownership.username !== username) {
    return { ok: false, error: "You don't hold that deed." };
  }
  const payout = houseBuyBackPrice(estateById(id).basePrice);
  const { [id]: _removed, ...owners } = store.owners;
  void _removed;
  const claim = makeClaim(username, payout, "buyback", `The house bought ${id} back for ${payout} moose bucks.`);
  writeStore({ owners, claims: [...store.claims, claim] });
  return { ok: true, payout, claimId: claim.id };
}

/** List a held deed for sale at an asking price (whole moose bucks). */
export function listEstate(id: EstateId, username: string, askPrice: number): EstateActionResult {
  if (!isEstateId(id)) return { ok: false, error: "That deed is not part of the lodge." };
  if (!Number.isInteger(askPrice) || askPrice < 1 || askPrice > ESTATES_MAX_ASK) {
    return { ok: false, error: `Ask a whole amount from 1 to ${ESTATES_MAX_ASK} moose bucks.` };
  }
  const store = readStore();
  const ownership = store.owners[id];
  if (!ownership || ownership.username !== username) {
    return { ok: false, error: "You don't hold that deed." };
  }
  writeStore({
    ...store,
    owners: { ...store.owners, [id]: { ...ownership, askPrice } },
  });
  return { ok: true, message: `${id} listed at ${askPrice} moose bucks.` };
}

/** Take a held deed off the market. */
export function unlistEstate(id: EstateId, username: string): EstateActionResult {
  if (!isEstateId(id)) return { ok: false, error: "That deed is not part of the lodge." };
  const store = readStore();
  const ownership = store.owners[id];
  if (!ownership || ownership.username !== username) {
    return { ok: false, error: "You don't hold that deed." };
  }
  writeStore({
    ...store,
    owners: { ...store.owners, [id]: { ...ownership, askPrice: null } },
  });
  return { ok: true, message: `${id} taken off the market.` };
}

export type TradeResult =
  | { ok: true; seller: string; netToSeller: number }
  | { ok: false; error: string; conflict?: boolean };

/** Buy a listed deed from another player at their asking price. Money moved already. */
export function buyFromPlayer(id: EstateId, username: string): TradeResult {
  if (!isEstateId(id)) return { ok: false, error: "That deed is not part of the lodge." };
  const store = readStore();
  const ownership = store.owners[id];
  if (!ownership) return { ok: false, error: "The house still holds that deed — buy it directly.", conflict: true };
  if (ownership.username === username) return { ok: false, error: "That deed is already yours." };
  if (ownership.askPrice === null) return { ok: false, error: "That deed isn't listed for sale.", conflict: true };
  const askPrice = ownership.askPrice;
  const net = sellerProceeds(askPrice);
  const claim = makeClaim(
    ownership.username,
    net,
    "sold",
    `Sold ${id} for ${askPrice} — ${net} after the house's commission.`,
  );
  writeStore({
    owners: { ...store.owners, [id]: { username, askPrice: null, paidPrice: askPrice } },
    claims: [...store.claims, claim],
  });
  return { ok: true, seller: ownership.username, netToSeller: net };
}

/** Remove a claim that was successfully paid out by the banking service. */
export function removeClaim(claimIdValue: string, username: string): boolean {
  const store = readStore();
  const before = store.claims.length;
  const claims = store.claims.filter((claim) => !(claim.id === claimIdValue && claim.username === username));
  if (claims.length === before) return false;
  writeStore({ ...store, claims });
  return true;
}

/**
 * Record a credit the house owes (refund after a rolled-back purchase). Used by
 * the route when the ledger write must happen even though no store action did.
 */
export function recordClaim(username: string, amount: number, reason: EstateClaim["reason"], detail: string): string {
  const store = readStore();
  const claim = makeClaim(username, amount, reason, detail);
  writeStore({ ...store, claims: [...store.claims, claim] });
  return claim.id;
}

function makeClaim(username: string, amount: number, reason: EstateClaim["reason"], detail: string): EstateClaim {
  return {
    id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    username,
    amount: Math.round(amount * 100) / 100,
    reason,
    detail,
    createdAt: new Date().toISOString(),
  };
}
