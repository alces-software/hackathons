/* Pass definitions shared with the client (the pass pages) without pulling the node:fs-backed
   battle pass store into the browser bundle. Keep in sync with lib/battlepass.ts.

   The casino runs several Alces Pass ladders side by side: every pass keeps its own XP,
   claim marks and premium unlock, and a player routes their earned XP to whichever pass
   they select as active. Passing never expires — retired ladders stay claimable forever. */

/** All passes share the ladder shape: 40 levels with the same XP curve. */
export const BATTLEPASS_LEVELS = 40;
/** Base XP needed to clear level 1; later levels cost more (tiered ladder). */
export const XpPerLevel = (level: number): number => 250 + Math.floor(Math.pow(Math.max(1, level) - 1, 1.6) / 10) * 25;
/** XP awarded per moose buck staked on a settled game bet. */
export const XP_PER_BUCK = 1;
/** The top level of every pass ladder. */
export const PREMIUM_LEVEL = BATTLEPASS_LEVELS;

/** Pass ids: the classic lodge pass and the permanent Jam Garage pass. */
export type PassId = "alces-pass" | "car-match-pass";

/** Client-safe per-pass profile: naming, theming, premium pricing and cosmetic milestones. */
export type PassProfile = {
  id: PassId;
  name: string;
  tagline: string;
  icon: string;
  /** Tailwind gradient for the pass selector and page accents. */
  gradientClass: string;
  accentTextClass: string;
  premiumPrice: number;
  /** Free-track cosmetic milestones by level (pass-exclusive, never sold in the shop). */
  freeCosmeticLevels: { level: number; cosmeticId: string }[];
  /** Premium-track cosmetic milestones by level (pass-exclusive). */
  premiumCosmeticLevels: { level: number; cosmeticId: string }[];
  /** Free-track buck milestones by level; unlisted cosmetic/buck levels stay blank. */
  freeMoneyLevels: Record<number, number>;
  /** Premium-track buck milestones by level. */
  premiumMoneyLevels: Record<number, number>;
  /** The premium set granted at level 1 (starter) as a cosmetic-id list... */
  starterSet: { setLabel: string; blurb: string; itemIds: readonly string[] };
  /** ...and the grand set at the top level. */
  grandSet: { setLabel: string; blurb: string; itemIds: readonly string[] };
};

/* ---------- Classic Alces Pass (season one, kept claimable forever) ---------- */

export const FREE_COSMETIC_LEVELS: { level: number; cosmeticId: string }[] = [
  { level: 5, cosmeticId: "pinecone-charm" },
  { level: 10, cosmeticId: "lucky-antlers" },
  { level: 15, cosmeticId: "campfire-rookie" },
  { level: 20, cosmeticId: "maple-pips" },
  { level: 25, cosmeticId: "aurora-royale-wheel" },
  { level: 30, cosmeticId: "timberline-felt" },
  { level: 34, cosmeticId: "north-passage-title" },
  { level: 39, cosmeticId: "alces-deck" },
];
export const PREMIUM_COSMETIC_LEVELS: { level: number; cosmeticId: string }[] = [
  { level: 4, cosmeticId: "snowflake-charm" },
  { level: 7, cosmeticId: "howling-wolf" },
  { level: 10, cosmeticId: "truenorth-title" },
  { level: 15, cosmeticId: "northwind-deck" },
  { level: 20, cosmeticId: "aurora-king-dice" },
  { level: 25, cosmeticId: "maple-frost-wheels" },
  { level: 30, cosmeticId: "moose-crest-felt" },
  { level: 32, cosmeticId: "sugar-shack-deck" },
  { level: 35, cosmeticId: "trapper-cap" },
  { level: 39, cosmeticId: "beaverwork-badge" },
];

/* ---------- Car Match Pass (the Jam Garage ladder, never expires) ---------- */

export const CAR_FREE_COSMETIC_LEVELS: { level: number; cosmeticId: string }[] = [
  { level: 5, cosmeticId: "roadside-spare-badge" },
  { level: 12, cosmeticId: "piston-champ-title" },
  { level: 20, cosmeticId: "valet-mint-dice" },
  { level: 27, cosmeticId: "traffic-light-wheel" },
  { level: 35, cosmeticId: "pit-lane-table" },
];
export const CAR_PREMIUM_COSMETIC_LEVELS: { level: number; cosmeticId: string }[] = [
  { level: 6, cosmeticId: "jam-garage-deck" },
  { level: 11, cosmeticId: "checkered-flag-badge" },
  { level: 17, cosmeticId: "mystery-shuttle-title" },
  { level: 23, cosmeticId: "tail-light-dice" },
  { level: 30, cosmeticId: "neon-underglow-wheel" },
  { level: 38, cosmeticId: "grand-prix-felt" },
];

export const VOYAGER_BADGE = "voyager-badge";
export const VOYAGER_TITLE = "voyager-title";
export const VOYAGER_SET_ITEMS = [VOYAGER_BADGE, VOYAGER_TITLE] as const;

export const NELSON_BADGE = "lord-nelson-badge";
export const NELSON_TITLE = "lord-nelson-title";
export const NELSON_SKINS = ["lord-nelson-card-skin", "lord-nelson-dice", "lord-nelson-wheel", "lord-nelson-table"] as const;
export const NELSON_SET_ITEMS = [NELSON_BADGE, NELSON_TITLE, ...NELSON_SKINS] as const;

export const JAM_BADGE = "jam-garage-badge";
export const JAM_TITLE = "jam-garage-title";
export const JAM_SET_ITEMS = [JAM_BADGE, JAM_TITLE] as const;
export const GRAND_PRIX_BADGE = "grand-prix-badge";
export const GRAND_PRIX_TITLE = "grand-prix-title";
export const GRAND_PRIX_SKINS = ["grand-prix-card-skin", "grand-prix-dice", "grand-prix-wheel", "grand-prix-table"] as const;
export const GRAND_PRIX_SET_ITEMS = [GRAND_PRIX_BADGE, GRAND_PRIX_TITLE, ...GRAND_PRIX_SKINS] as const;

const ALCES_PASS: PassProfile = {
  id: "alces-pass",
  name: "The Alces Pass",
  tagline: "The classic lodge season — frozen at level 40 forever, still paying out.",
  icon: "⚓",
  gradientClass: "from-amber-400 to-amber-300",
  accentTextClass: "text-amber-300",
  premiumPrice: 750,
  freeCosmeticLevels: FREE_COSMETIC_LEVELS,
  premiumCosmeticLevels: PREMIUM_COSMETIC_LEVELS,
  freeMoneyLevels: { 1: 50, 12: 100, 24: 100, 36: 150, 40: 400 },
  premiumMoneyLevels: { 6: 100, 13: 100, 18: 100, 23: 100, 28: 100, 33: 100, 38: 100 },
  starterSet: {
    setLabel: "The Voyager set",
    blurb: "The starter set — a matching badge and title to open the premium track with.",
    itemIds: VOYAGER_SET_ITEMS,
  },
  grandSet: {
    setLabel: "The Lord Nelson set",
    blurb: "The badge, the title, and a skin for every game with cosmetics.",
    itemIds: NELSON_SET_ITEMS,
  },
};

const CAR_MATCH_PASS: PassProfile = {
  id: "car-match-pass",
  name: "The Car Match Pass",
  tagline: "The Jam Garage ladder — permanent, no season, no expiry. Built for drivers.",
  icon: "🚗",
  gradientClass: "from-sky-400 to-orange-400",
  accentTextClass: "text-sky-300",
  premiumPrice: 750,
  freeCosmeticLevels: CAR_FREE_COSMETIC_LEVELS,
  premiumCosmeticLevels: CAR_PREMIUM_COSMETIC_LEVELS,
  freeMoneyLevels: { 1: 50, 10: 100, 22: 100, 33: 150, 40: 400 },
  premiumMoneyLevels: { 4: 100, 14: 100, 20: 100, 26: 100, 32: 100, 36: 100 },
  starterSet: {
    setLabel: "The Jam Garage set",
    blurb: "Pit-crew badge and title the moment the premium track opens.",
    itemIds: JAM_SET_ITEMS,
  },
  grandSet: {
    setLabel: "The Grand Prix set",
    blurb: "The checkered crown of the Jam Garage: badge, title, and a skin for every cosmetic game.",
    itemIds: GRAND_PRIX_SET_ITEMS,
  },
};

/** Registry: every pass the casino runs, newest last. The order drives the page's pass tabs. */
export const PASS_PROFILES: readonly PassProfile[] = [ALCES_PASS, CAR_MATCH_PASS];

/** Refuses unknown ids so a typo can never silently resolve. */
export function passProfile(passId: string): PassProfile {
  const profile = PASS_PROFILES.find((entry) => entry.id === passId);
  if (!profile) throw new Error(`Unknown pass: ${passId}`);
  return profile;
}

/** Back-compat aliases for the original module shape. */
export const PREMIUM_PRICE = ALCES_PASS.premiumPrice;
