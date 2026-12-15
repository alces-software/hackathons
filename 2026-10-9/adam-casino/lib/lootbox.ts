// Pure lodge-loot-box model: no DOM, no node:fs, so the client can import it and it can be
// Monte-Carlo tested in Node. One box costs LOOTBOX_PRICE moose bucks and disgorges exactly
// one cosmetic — never moose bucks, never bundles, no tiers, no pity, no guaranteed wins.
// The draw weight is inversely proportional to what the cosmetic would cost to own, so the
// cheap shelf-stuff is common and the top of the legend tier is rare.
//
// Pool rules: every gift-shop cosmetic is always in. Alces Pass cosmetics join only after
// their season has ended — while a pass is live its items stay out of every box.

import { PASS_CATALOG, SHOP_CATALOG, permanentPriceCosmetic, type CosmeticItem } from "./cosmeticsCatalog.ts";
import {
  FREE_COSMETIC_LEVELS,
  PREMIUM_COSMETIC_LEVELS,
  PREMIUM_PRICE,
  XpPerLevel,
  BATTLEPASS_LEVELS,
} from "./battlepassConstants.ts";

export const LOOTBOX_PRICE = 500;
/** The Alces Pass edition currently on sale; bump when a new season ships. */
export const CURRENT_PASS_SEASON = 1;
/** Set items ride their pass level too: the premium ladder's level-1 starter set and the top-level Nelson set. */
const PASS_SET_LEVELS: { cosmeticId: string; level: number; premium: boolean }[] = [
  { cosmeticId: "voyager-badge", level: 1, premium: true },
  { cosmeticId: "voyager-title", level: 1, premium: true },
  { cosmeticId: "lord-nelson-badge", level: BATTLEPASS_LEVELS, premium: true },
  { cosmeticId: "lord-nelson-title", level: BATTLEPASS_LEVELS, premium: true },
  { cosmeticId: "lord-nelson-card-skin", level: BATTLEPASS_LEVELS, premium: true },
  { cosmeticId: "lord-nelson-dice", level: BATTLEPASS_LEVELS, premium: true },
  { cosmeticId: "lord-nelson-wheel", level: BATTLEPASS_LEVELS, premium: true },
  { cosmeticId: "lord-nelson-table", level: BATTLEPASS_LEVELS, premium: true },
];
/**
 * Season each Alces Pass cosmetic belongs to. Cosmetic ids absent from these maps are from the
 * first pass. Seasons advance only when a NEW pass ships: a retired pass's items start dropping
 * from boxes at the moment its season number falls below the current one. The Car Match Pass's
 * own items stay out of every box while the pass is live (its season is never "ended" while it
 * is running — and it never expires, so they remain un-lootable for as long as it runs).
 */
const CAR_MATCH_PASS_ITEM_IDS = [
  "roadside-spare-badge", "piston-champ-title", "valet-mint-dice", "traffic-light-wheel", "pit-lane-table",
  "jam-garage-badge", "jam-garage-title", "checkered-flag-badge", "mystery-shuttle-title", "jam-garage-deck",
  "tail-light-dice", "neon-underglow-wheel", "grand-prix-felt",
  "grand-prix-badge", "grand-prix-title", "grand-prix-card-skin", "grand-prix-dice", "grand-prix-wheel", "grand-prix-table",
] as const;
const PASS_SEASON_OVERRIDES: Record<string, number> = Object.fromEntries(CAR_MATCH_PASS_ITEM_IDS.map((id) => [id, 2]));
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

/** Cumulative season XP needed to reach a level (level 1 costs nothing to reach). */
const XP_TO_LEVEL: number[] = (() => {
  const thresholds = [0];
  for (let level = 1; level <= BATTLEPASS_LEVELS; level += 1) thresholds.push(thresholds[level - 1] + XpPerLevel(level));
  return thresholds;
})();

/**
 * What a pass cosmetic is worth by its own ladder: the season XP a player burned to reach its
 * unlock level (one moose buck staked per point of XP), plus the premium pass price for
 * premium-track items, plus the box price itself (the automatic 500 on every valuation).
 */
export function passSpend(item: CosmeticItem): number {
  const milestone =
    FREE_COSMETIC_LEVELS.find((entry) => entry.cosmeticId === item.id) ??
    PREMIUM_COSMETIC_LEVELS.find((entry) => entry.cosmeticId === item.id) ??
    PASS_SET_LEVELS.find((entry) => entry.cosmeticId === item.id);
  if (!milestone) return 0; // unknown pass cosmetic falls back to shop pricing in lootSpend
  const xpCost = XP_TO_LEVEL[milestone.level - 1] ?? 0;
  const premium = "premium" in milestone ? milestone.premium : false;
  return round2(500 + xpCost * 1 + (premium ? PREMIUM_PRICE : 0));
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * What the cosmetic would cost to own from the shop (the anchor for its drop odds): the
 * permanent price for rentable items, the plain price otherwise.
 */
export function lootSpend(item: CosmeticItem): number {
  if (item.passReward) return passSpend(item);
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
