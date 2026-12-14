/* Pass constants shared with the client (the Alces Pass page) without pulling the node:fs-backed
   battle pass store into the browser bundle. Keep in sync with lib/battlepass.ts. */

export const BATTLEPASS_LEVELS = 40;
/** Base XP needed to clear level 1; later levels cost more (tiered ladder). */
export const XpPerLevel = (level: number): number => 250 + Math.floor(Math.pow(Math.max(1, level) - 1, 1.6) / 10) * 25;
/** XP awarded per moose buck staked on a settled game bet. */
export const XP_PER_BUCK = 1;
/** Premium track unlock price, debited through the banking service. */
export const PREMIUM_PRICE = 750;
/** The top level, whose premium reward is the Lord Nelson set. */
export const PREMIUM_LEVEL = BATTLEPASS_LEVELS;

/** Free-track cosmetic milestones by pass level (all pass-exclusive, never sold). */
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
/** Premium-track cosmetic milestones by pass level (all pass-exclusive). */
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
