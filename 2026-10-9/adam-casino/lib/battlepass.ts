import {
  findCosmetic,
  permanentPriceCosmetic,
  slotForKind,
  type CosmeticSlot,
} from "./cosmeticsCatalog.ts";
import { grantCosmetic, resetInventoriesForTests } from "./cosmetics.ts";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/* ---------- Alces Passes: XP ladders, tracks and rewards (server-side store) ---------- */

/**
 * Every pass is a free + premium two-track ladder over "season XP". XP is earned from settled
 * bets (every moose buck staked earns one XP — see app/api/banking/transfer/route.ts) and goes
 * to whichever pass the player selected as active, so the passes pay players back for playing
 * without changing any game odds.
 *
 * State lives server-side in .data/battlepass.json (env override BATTLEPASS_FILE for tests), so
 * a cookie wipe or browser refresh never loses progress or claimed rewards. Passing never
 * expires: retired ladders stay claimable forever, and premium purchases unlock per player+pass
 * (never re-charged, never re-billed).
 */

// Client-safe pass profiles live in ./battlepassConstants.ts (no node:fs there). The server
// imports the same registry so a profile can never drift between page and store.
import {
  PASS_PROFILES,
  passProfile,
  BATTLEPASS_LEVELS,
  XpPerLevel,
  XP_PER_BUCK,
  PREMIUM_LEVEL,
  NELSON_SET_ITEMS,
  VOYAGER_SET_ITEMS,
  JAM_SET_ITEMS,
  GRAND_PRIX_SET_ITEMS,
  type PassId,
  type PassProfile,
} from "./battlepassConstants.ts";

// Re-exports so existing server imports of these names keep resolving through this module.
export {
  BATTLEPASS_LEVELS,
  XpPerLevel,
  XP_PER_BUCK,
  PREMIUM_LEVEL,
  NELSON_SET_ITEMS,
  VOYAGER_SET_ITEMS,
  JAM_SET_ITEMS,
  GRAND_PRIX_SET_ITEMS,
  PASS_PROFILES,
  passProfile,
};

/** Cumulative XP needed to START each level: levelThresholds[0] = 0 (level 1) … [LEVELS-1] = max. */
const LEVEL_THRESHOLDS: number[] = (() => {
  const thresholds = [0];
  for (let level = 1; level < BATTLEPASS_LEVELS; level += 1) thresholds.push(thresholds[level - 1] + XpPerLevel(level));
  return thresholds;
})();
const MAX_XP = LEVEL_THRESHOLDS[BATTLEPASS_LEVELS - 1];

// Test/inspection hook: cumulative thresholds per level (XP needed to START each level).
export const LEVEL_THRESHOLDS_FOR_TESTS = LEVEL_THRESHOLDS;

/** Level for a total-XP value: the last level whose threshold the XP has reached. */
const levelForXp = (xp: number): number => {
  let level = 1;
  while (level < BATTLEPASS_LEVELS && xp >= LEVEL_THRESHOLDS[level]) level += 1;
  return level;
};

export type RewardSpec = { mooseBucks?: number; cosmeticId?: string };
/** Set handle inside a ladder definition: "starter" (level 1) or "grand" (top level). */
export type PremiumSetReward = { set: LevelSetHandle };
export type LevelSetHandle = "starter" | "grand";
export type TrackReward = { level: number; free: RewardSpec | null; premium: PremiumSetReward | RewardSpec | null };

export type SetRewards = { setLabel: string; blurb: string; itemIds: readonly string[] };
export type PassSetIds = { starterSet: SetRewards; grandSet: SetRewards };

/** Set ids a pass grants, derived from its profile (pass page + claim resolution agree). */
export function passSetIds(profile: PassProfile): PassSetIds {
  return { starterSet: profile.starterSet, grandSet: profile.grandSet };
}

/** Free-track reward at one level: cosmetics and buck milestones only — blank tiers keep the pass profitable for the casino. */
const freeRewardForLevel = (profile: PassProfile, level: number): RewardSpec | null => {
  if (profile.freeMoneyLevels[level]) return { mooseBucks: profile.freeMoneyLevels[level] };
  const cosmetic = profile.freeCosmeticLevels.find((entry) => entry.level === level);
  return cosmetic ? { cosmeticId: cosmetic.cosmeticId } : null;
};

/** Premium-track reward at one level: starter set at 1, grand set at the top, cosmetic milestones and buck checkpoints in between. */
const premiumRewardForLevel = (profile: PassProfile, level: number): PremiumSetReward | RewardSpec | null => {
  if (level === PREMIUM_LEVEL) return { set: "grand" };
  if (level === 1) return { set: "starter" };
  const cosmetic = profile.premiumCosmeticLevels.find((entry) => entry.level === level);
  if (cosmetic) return { cosmeticId: cosmetic.cosmeticId };
  if (profile.premiumMoneyLevels[level]) return { mooseBucks: profile.premiumMoneyLevels[level] };
  return null;
};

/** Ladder: cosmetic milestones and buck checkpoints; levels without either are blank tiers. */
export function passRewardForLevel(profile: PassProfile, level: number): TrackReward {
  return { level, free: freeRewardForLevel(profile, level), premium: premiumRewardForLevel(profile, level) };
}

/* ---------- Store (mirrors lib/cosmetics.ts file persistence) ---------- */

export type BattlePassState = {
  xp: number;
  claimedFree: number[];
  claimedPremium: number[];
  premiumUnlockedAt: number | null;
};

/** Per-player store: one pass state per pass id, plus the pass their earned XP routes to. */
export type PlayerPassState = {
  passes: Partial<Record<PassId, BattlePassState>>;
  activePass: PassId;
};

const DEFAULT_ACTIVE_PASS: PassId = "car-match-pass";

export type SetItemView = { cosmeticId: string; name: string; icon: string; slot: CosmeticSlot; passExclusive: true };
export type RewardView =
  | { kind: "moose-bucks"; amount: number }
  | { kind: "cosmetic"; cosmeticId: string; name: string; icon: string; slot: CosmeticSlot; passExclusive: boolean }
  | { kind: "premium-set"; setLabel: string; blurb: string; items: SetItemView[]; setLevel: number };

export type PassLevelView = {
  level: number;
  reached: boolean;
  free: RewardView | null;
  premium: RewardView | null;
  freeClaimed: boolean;
  premiumClaimed: boolean;
};

export type BattlePassView = {
  passId: PassId;
  passName: string;
  username: string;
  xp: number;
  level: number;
  levelsTotal: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  premiumUnlocked: boolean;
  premiumPrice: number;
  claimedFree: number[];
  claimedPremium: number[];
  tracks: PassLevelView[];
  /** Every pass this player may switch between (id, label, tiny progress summary). */
  availablePasses: { passId: PassId; passName: string; icon: string; active: boolean; level: number; xp: number }[];
};

const players = new Map<string, PlayerPassState>();
const battlePassFile = process.env.BATTLEPASS_FILE ?? join(process.cwd(), ".data/battlepass.json");
let storeLoaded = false;

function loadPlayers() {
  if (storeLoaded) return;
  storeLoaded = true;
  if (!existsSync(/* turbopackIgnore: true */ battlePassFile)) return;
  try {
    const saved = JSON.parse(readFileSync(/* turbopackIgnore: true */ battlePassFile, "utf8")) as Record<string, unknown>;
    Object.entries(saved).forEach(([username, value]) => {
      players.set(username, normalizePlayerState(username, value));
    });
  } catch {
    /* ignore corrupt runtime state */
  }
}

/** Accepts the fresh multi-pass shape and migrates the legacy flat shape (one implicit pass). */
function normalizePlayerState(username: string, value: unknown): PlayerPassState {
  if (value && typeof value === "object" && "passes" in value) {
    const raw = value as { passes: Record<string, BattlePassState | undefined>; activePass?: string };
    const passes: Partial<Record<PassId, BattlePassState>> = {};
    Object.entries(raw.passes ?? {}).forEach(([passId, state]) => {
      if (!PASS_PROFILES.some((profile) => profile.id === passId) || !state) return;
      passes[passId as PassId] = normalizePassState(state);
    });
    const activePass = PASS_PROFILES.some((profile) => profile.id === raw.activePass)
      ? (raw.activePass as PassId)
      : firstAvailablePass(passes);
    return { passes, activePass };
  }
  // Legacy: the pre-multi-pass store stored one pass's fields at the player level (that ladder
  // is the classic Alces Pass). Migrate to the nested shape, keeping every XP point and claim.
  const legacy = normalizePassState(value as BattlePassState);
  const passes: Partial<Record<PassId, BattlePassState>> =
    legacy.xp > 0 || legacy.claimedFree.length > 0 || legacy.claimedPremium.length > 0 || legacy.premiumUnlockedAt !== null
      ? { "alces-pass": legacy }
      : {};
  return { passes, activePass: passes["alces-pass"] ? "alces-pass" : DEFAULT_ACTIVE_PASS };
}

function normalizePassState(state: Partial<BattlePassState> | undefined): BattlePassState {
  return {
    xp: Math.max(0, Math.round(state?.xp ?? 0)),
    claimedFree: Array.isArray(state?.claimedFree) ? state!.claimedFree.filter(Number.isInteger) : [],
    claimedPremium: Array.isArray(state?.claimedPremium) ? state!.claimedPremium.filter(Number.isInteger) : [],
    premiumUnlockedAt: typeof state?.premiumUnlockedAt === "number" ? state.premiumUnlockedAt : null,
  };
}

/** The first pass with any progress, falling back to the default active pass. */
function firstAvailablePass(passes: Partial<Record<PassId, BattlePassState>>): PassId {
  const withProgress = PASS_PROFILES.map((profile) => profile.id).find((passId) => passes[passId]);
  return withProgress ?? DEFAULT_ACTIVE_PASS;
}

function savePlayers() {
  mkdirSync(dirname(battlePassFile), { recursive: true });
  writeFileSync(battlePassFile, JSON.stringify(Object.fromEntries(players)), "utf8");
}

function getPlayerState(username: string): PlayerPassState {
  loadPlayers();
  const state = players.get(username);
  if (state) return state;
  const fresh: PlayerPassState = { passes: {}, activePass: DEFAULT_ACTIVE_PASS };
  players.set(username, fresh);
  return fresh;
}

/** The player's state for one pass, created (empty) on first touch. */
function getPassState(player: PlayerPassState, passId: PassId): BattlePassState {
  const existing = player.passes[passId];
  if (existing) return existing;
  const fresh: BattlePassState = { xp: 0, claimedFree: [], claimedPremium: [], premiumUnlockedAt: null };
  player.passes[passId] = fresh;
  return fresh;
}

/** Test-only: clears the in-memory pass store between test cases. */
export function resetBattlePassForTests() {
  players.clear();
  storeLoaded = false;
  resetInventoriesForTests();
}

/** Test-only: flags a pass as premium-purchased without going through the banking service. */
export function unlockPremiumForTests(username: string, passId: PassId = "alces-pass") {
  const player = getPlayerState(username);
  const state = getPassState(player, passId);
  if (state.premiumUnlockedAt === null) state.premiumUnlockedAt = Date.now();
  savePlayers();
}

/** Test-only: routes a player's active pass without a store round-trip. */
export function setActivePassForTests(username: string, passId: string) {
  passProfile(passId); // refuses unknown ids
  const player = getPlayerState(username);
  player.activePass = passId as PassId;
  savePlayers();
}

/* ---------- XP ---------- */

/** Caps runaway per-settlement grants without clipping normal play (tables cap near 500/bet). */
const MAX_XP_PER_SETTLEMENT = 2_000;

/**
 * Awards XP for a settled game bet into the player's ACTIVE pass. Called from the banking
 * transfer route after the banking service settles; every full moose buck staked earns XP_PER_BUCK.
 */
export function awardBattlePassXp(username: string, amount: number) {
  const xp = Math.floor(Math.max(0, amount) * XP_PER_BUCK);
  if (xp <= 0 || !username) return;
  loadPlayers();
  const player = getPlayerState(username);
  const state = getPassState(player, player.activePass);
  state.xp = Math.min(MAX_XP, state.xp + Math.min(xp, MAX_XP_PER_SETTLEMENT));
  savePlayers();
}

/* ---------- Reward resolution ---------- */

const setRewardsOf = (profile: PassProfile, handle: LevelSetHandle): SetItemView[] => {
  const rewards = handle === "starter" ? profile.starterSet : profile.grandSet;
  return rewards.itemIds.flatMap((id): SetItemView[] => {
    const item = findCosmetic(id);
    return item ? [{ cosmeticId: id, name: item.name, icon: item.icon, slot: slotForKind[item.kind], passExclusive: true }] : [];
  });
};

/** Resolves a ladder spec or set handle exactly against the pass it came from. */
function resolveReward(profile: PassProfile, spec: RewardSpec | PremiumSetReward | null): RewardView | null {
  if (!spec) return null;
  if ("set" in spec) {
    const rewards = spec.set === "starter" ? profile.starterSet : profile.grandSet;
    return {
      kind: "premium-set",
      setLabel: rewards.setLabel,
      blurb: rewards.blurb,
      items: setRewardsOf(profile, spec.set),
      setLevel: spec.set === "starter" ? 1 : PREMIUM_LEVEL,
    };
  }
  if (spec.cosmeticId) {
    const item = findCosmetic(spec.cosmeticId);
    if (!item) return null;
    return { kind: "cosmetic", cosmeticId: item.id, name: item.name, icon: item.icon, slot: slotForKind[item.kind], passExclusive: Boolean(item.passReward) };
  }
  if (spec.mooseBucks) return { kind: "moose-bucks", amount: spec.mooseBucks };
  return null;
}

/**
 * Full view of one pass for a player: ladder progress plus every level's free and premium
 * rewards with claim state. Levels run 1..BATTLEPASS_LEVELS. Unknown ids fall back to the
 * player's active pass so a bad query can never 500 — it just shows the default ladder.
 */
export function viewBattlePass(username: string, passId?: string): BattlePassView {
  loadPlayers();
  const player = getPlayerState(username);
  const profile = readProfile(player, passId);
  const state = getPassState(player, profile.id);
  const level = levelForXp(state.xp);
  const maxXpIntoLevel = level >= BATTLEPASS_LEVELS ? XpPerLevel(level) : LEVEL_THRESHOLDS[level] - LEVEL_THRESHOLDS[level - 1];
  const tracks: PassLevelView[] = [];
  for (let lvl = 1; lvl <= BATTLEPASS_LEVELS; lvl += 1) {
    const reward = passRewardForLevel(profile, lvl);
    tracks.push({
      level: lvl,
      reached: lvl <= level,
      free: resolveReward(profile, reward.free),
      premium: resolveReward(profile, reward.premium),
      freeClaimed: state.claimedFree.includes(lvl),
      premiumClaimed: state.claimedPremium.includes(lvl),
    });
  }
  const availablePasses = PASS_PROFILES.map((entry) => {
    const passState = getPassState(player, entry.id);
    return {
      passId: entry.id,
      passName: entry.name,
      icon: entry.icon,
      active: entry.id === player.activePass,
      level: levelForXp(passState.xp),
      xp: passState.xp,
    };
  });
  return {
    passId: profile.id,
    passName: profile.name,
    username,
    xp: state.xp,
    level,
    levelsTotal: BATTLEPASS_LEVELS,
    xpIntoLevel: state.xp - LEVEL_THRESHOLDS[level - 1],
    xpForNextLevel: maxXpIntoLevel,
    premiumUnlocked: state.premiumUnlockedAt !== null,
    premiumPrice: profile.premiumPrice,
    claimedFree: state.claimedFree,
    claimedPremium: state.claimedPremium,
    tracks,
    availablePasses,
  };
}

/** Every pass the player may route XP to, in registry order. */
export function listPasses(): { passId: PassId; passName: string; icon: string }[] {
  return PASS_PROFILES.map((profile) => ({ passId: profile.id, passName: profile.name, icon: profile.icon }));
}

/**
 * Resolves the profile for one request: an explicit pass id must exist (unknown ids are a
 * client bug, so they throw), while omitting the id falls back to the player's current
 * routing so a stale query never breaks the page.
 */
const readProfile = (player: PlayerPassState, passId?: string): PassProfile => {
  if (typeof passId === "string" && passId.length > 0) return passProfile(passId);
  return passProfile(player.activePass);
};

/* ---------- Claims and premium unlock ---------- */

const setItemIdsOf = (profile: PassProfile, handle: LevelSetHandle): readonly string[] =>
  handle === "starter" ? profile.starterSet.itemIds : profile.grandSet.itemIds;

/**
 * Marks a level/track claimed on one pass and grants the reward. Cosmetic rewards are granted
 * permanently into the inventory via grantCosmetic (no banking debit — the pass already
 * collected XP). Moose-buck rewards are credited by the API route through the banking service;
 * this returns what the route should pay out. Throws when the claim is not valid.
 */
export function claimBattlePassReward(username: string, level: number, track: "free" | "premium", passId?: string): RewardView[] {
  if (!Number.isInteger(level) || level < 1 || level > BATTLEPASS_LEVELS) throw new Error("That pass level does not exist.");
  loadPlayers();
  const player = getPlayerState(username);
  const profile = readProfile(player, passId);
  const state = getPassState(player, profile.id);
  const reward = passRewardForLevel(profile, level);
  const spec = track === "free" ? reward.free : reward.premium;
  if (!spec) throw new Error(`Level ${level} has no ${track}-track reward on the ${profile.name}.`);
  const reachedLevel = levelForXp(state.xp);
  if (level > reachedLevel) throw new Error(`You unlock that level at ${LEVEL_THRESHOLDS[level - 1]} ${profile.name} XP.`);
  if (track === "premium") {
    if (state.premiumUnlockedAt === null) throw new Error("Buy the premium pass before claiming its rewards.");
    if (state.claimedPremium.includes(level)) throw new Error("That premium reward is already claimed.");
    state.claimedPremium = [...state.claimedPremium, level].sort((a, b) => a - b);
  } else {
    if (state.claimedFree.includes(level)) throw new Error("That free reward is already claimed.");
    state.claimedFree = [...state.claimedFree, level].sort((a, b) => a - b);
  }
  const granted = grantReward(profile, spec, username);
  savePlayers();
  if (granted.length === 0) throw new Error("That reward could not be granted — contact the lodge.");
  return granted;
}

/** Grants cosmetics permanently (pass rewards are never rentals). */
function grantReward(profile: PassProfile, spec: RewardSpec | PremiumSetReward, username: string): RewardView[] {
  const view = resolveReward(profile, spec);
  if (!view) return [];
  const grantItems = (ids: readonly string[]) => {
    for (const id of ids) {
      const item = findCosmetic(id);
      if (!item) continue;
      grantCosmetic(username, id, item.rental && item.permanentPrice == null ? item.price : permanentPriceCosmetic(item));
    }
  };
  if (view.kind === "cosmetic") grantItems([view.cosmeticId]);
  if (view.kind === "premium-set" && "set" in spec) grantItems(setItemIdsOf(profile, spec.set));
  return [view];
}

/** Routes a player's earned XP to a different pass. Both passes keep their independent progress. */
export function setActiveBattlePass(username: string, passId: string): BattlePassView {
  passProfile(passId); // refuses unknown ids
  loadPlayers();
  const player = getPlayerState(username);
  player.activePass = passId as PassId;
  savePlayers();
  return viewBattlePass(username, passId);
}

/**
 * Route fallback: removes a just-made claim when its moose-buck payout could not be credited
 * through the banking service, so the reward stays claimable (no free re-credits, no losses).
 */
export function revertBattlePassClaim(username: string, level: number, track: "free" | "premium", passId?: string) {
  loadPlayers();
  const player = players.get(username);
  if (!player) return;
  const wanted = passId && PASS_PROFILES.some((profile) => profile.id === passId) ? (passId as PassId) : player.activePass;
  const state = player.passes[wanted];
  if (!state) return;
  if (track === "premium") state.claimedPremium = state.claimedPremium.filter((entry) => entry !== level);
  else state.claimedFree = state.claimedFree.filter((entry) => entry !== level);
  savePlayers();
}

/**
 * Unlocks the premium track of ONE pass for its premium price in moose bucks, debited through
 * the banking service (same shape as the gift shop purchase). The unlock is stored
 * server-side and never re-charged; each pass's premium track bills separately.
 */
export async function buyPremiumBattlePass(
  username: string,
  banking: { username: string; password: string },
  passId?: string,
): Promise<BattlePassView> {
  const bankingApiUrl = process.env.BANKING_API_URL ?? "http://10.151.0.85:3000/api/v1";
  const serviceToken = process.env.BANKING_SERVICE_TOKEN;
  const casinoUsername = process.env.CASINO_USERNAME;
  if (!serviceToken || !casinoUsername) throw new Error("The pass is not configured (missing banking service token).");
  loadPlayers();
  const player = getPlayerState(username);
  const profile = readProfile(player, passId);
  const state = getPassState(player, profile.id);
  if (state.premiumUnlockedAt !== null) throw new Error("Your premium pass is already unlocked.");
  const debit = await fetch(`${bankingApiUrl}/services/transaction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: banking.username, password: banking.password, serviceToken, amount: profile.premiumPrice, type: "loss" }),
  });
  if (debit.status === 401) throw new Error("Banking credentials were rejected — connect your banking account again.");
  if (!debit.ok && debit.status !== 204) throw new Error(`The banking service refused the pass purchase (HTTP ${debit.status}).`);
  state.premiumUnlockedAt = Date.now();
  savePlayers();
  return viewBattlePass(username, profile.id);
}
