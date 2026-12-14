// Pure lodge-loot-box model: no DOM, no node:fs, so the client can import it and it can be
// Monte-Carlo tested in Node. One box costs LOOTBOX_PRICE moose bucks and disgorges exactly
// one cosmetic — never moose bucks, never bundles, no tiers, no pity, no guaranteed wins.
// The draw weight is inversely proportional to what the cosmetic would cost to own, so the
// cheap shelf-stuff is common and the top of the legend tier is rare.
//
// Pool rules: every gift-shop cosmetic is always in. Alces Pass cosmetics join only after
// their season has ended — while a pass is live its items stay out of every box.

import { PASS_CATALOG, SHOP_CATALOG, permanentPriceCosmetic, type CosmeticItem } from "./cosmeticsCatalog.ts";

export const LOOTBOX_PRICE = 500;
/** The Alces Pass edition currently on sale; bump when a new season ships. */
export const CURRENT_PASS_SEASON = 1;
/**
 * Season each Alces Pass cosmetic belongs to. Cosmetic ids absent from this map are from the
 * first pass. When a new season ships: tag its reward ids here and bump CURRENT_PASS_SEASON —
 * from that moment the old season's exclusives start dropping from loot boxes.
 */
const PASS_SEASON_OVERRIDES: Record<string, number> = {};
const DEFAULT_PASS_SEASON = 1;

export function passItemSeason(id: string): number {
  return PASS_SEASON_OVERRIDES[id] ?? DEFAULT_PASS_SEASON;
}

/**
 * Every cosmetic a box can currently hold: the whole gift shop plus the cosmetics of any
 * Alces Pass season that has already ended.
 */
export function lootPoolItems(currentSeason = CURRENT_PASS_SEASON): CosmeticItem[] {
  return [...SHOP_CATALOG, ...PASS_CATALOG.filter((item) => passItemSeason(item.id) < currentSeason)];
}

/**
 * What the cosmetic would cost to own from the shop (the anchor for its drop odds): the
 * permanent price for rentable items, the plain price otherwise.
 */
export function lootSpend(item: CosmeticItem): number {
  return item.rental ? permanentPriceCosmetic(item) : item.price;
}

const SHARE_SCALE = 250_000;

/**
 * Integer drop shares, proportional to 1 over each item's spend. Rounding keeps the draw
 * exact in integers; every listed item keeps a share of at least one no matter its price.
 */
export function lootShares(pool: CosmeticItem[] = lootPoolItems()): { item: CosmeticItem; share: number }[] {
  return pool
    .map((item) => ({ item, share: Math.max(1, Math.round(SHARE_SCALE / lootSpend(item))) }))
    .sort((a, b) => b.share - a.share);
}

/** Chance for each item, cheapest first — exposed so the shop can show its real odds. */
export function lootOdds(pool: CosmeticItem[] = lootPoolItems()): { item: CosmeticItem; chance: number }[] {
  const shares = lootShares(pool);
  const total = shares.reduce((sum, entry) => sum + entry.share, 0);
  return shares.map(({ item, share }) => ({ item, chance: share / total }));
}

/** One weighted draw: exactly one cosmetic, duplicates allowed, nothing guaranteed. */
export function drawLoot(rng: (maxExclusive: number) => number, pool: CosmeticItem[] = lootPoolItems()): CosmeticItem {
  const shares = lootShares(pool);
  const total = shares.reduce((sum, entry) => sum + entry.share, 0);
  let roll = rng(total);
  for (const entry of shares) {
    roll -= entry.share;
    if (roll < 0) return entry.item;
  }
  return shares[shares.length - 1].item;
}
