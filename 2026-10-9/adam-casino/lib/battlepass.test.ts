import assert from "node:assert/strict";
import { rmSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import {
  BATTLEPASS_LEVELS,
  NELSON_SET_ITEMS,
  PREMIUM_LEVEL,
  JAM_SET_ITEMS,
  VOYAGER_SET_ITEMS,
  GRAND_PRIX_SET_ITEMS,
  PASS_PROFILES,
  awardBattlePassXp,
  claimBattlePassReward,
  passRewardForLevel,
  resetBattlePassForTests,
  revertBattlePassClaim,
  setActivePassForTests,
  unlockPremiumForTests,
  LEVEL_THRESHOLDS_FOR_TESTS,
  XpPerLevel,
  viewBattlePass,
  passProfile,
} from "./battlepass.ts";
import { viewCosmeticInventory } from "./cosmetics.ts";
import { COSMETIC_CATALOG, PASS_CATALOG } from "./cosmeticsCatalog.ts";
import { lootPoolItems, passItemSeason } from "./lootbox.ts";

// BATTLEPASS_FILE / COSMETICS_FILE / UNO_SESSION_SECRET come from the test:battlepass npm script.
rmSync(".data/test-battlepass.json", { force: true });
rmSync(".data/test-cosmetics.json", { force: true });

const ALCES = "alces-pass";
const CARS = "car-match-pass";

/** Reaches `level` on the given pass by routing XP straight through the active-pass switcher.
 *  Loops under the per-settlement cap (2000/bet), topping up the remainder on the last grant. */
function reachLevel(username: string, passId: string, level: number) {
  setActivePassForTests(username, passId);
  const target = LEVEL_THRESHOLDS_FOR_TESTS[level - 1];
  while (viewBattlePass(username, passId).xp < target) {
    const remaining = target - viewBattlePass(username, passId).xp;
    awardBattlePassXp(username, Math.min(2000, remaining));
  }
  assert.ok(viewBattlePass(username, passId).level >= level);
}

test("catalog contains every Lord Nelson, Voyager, Jam Garage and Grand Prix pass item", () => {
  for (const id of [...NELSON_SET_ITEMS, ...VOYAGER_SET_ITEMS, ...JAM_SET_ITEMS, ...GRAND_PRIX_SET_ITEMS]) {
    assert.ok(COSMETIC_CATALOG.some((item) => item.id === id), `${id} missing from catalog`);
  }
});

test("both passes share the ladder shape", () => {
  assert.equal(PASS_PROFILES.length, 2);
  assert.deepEqual(PASS_PROFILES.map((profile) => profile.id), [ALCES, CARS]);
  const cars = passProfile(CARS);
  assert.equal(cars.name, "The Car Match Pass");
  assert.ok(cars.starterSet.itemIds.length > 0 && cars.grandSet.itemIds.length > 0);
});

test("XP ladder scales up: 250 XP for level 1, rising costs after", () => {
  resetBattlePassForTests();
  const view = viewBattlePass("ladder-player");
  assert.equal(view.level, 1);
  assert.equal(view.levelsTotal, BATTLEPASS_LEVELS);
  awardBattlePassXp("ladder-player", 100);
  assert.equal(viewBattlePass("ladder-player").level, 1);
  awardBattlePassXp("ladder-player", 150);
  assert.equal(viewBattlePass("ladder-player").level, 2);
  assert.equal(viewBattlePass("ladder-player").xpIntoLevel, 0);
  awardBattlePassXp("ladder-player", 10);
  const partial = viewBattlePass("ladder-player");
  assert.equal(partial.level, 2);
  assert.equal(partial.xpIntoLevel, 10);
  assert.equal(partial.xpForNextLevel, XpPerLevel(2));
});

test("per-settlement XP is capped and zero is ignored", () => {
  resetBattlePassForTests();
  awardBattlePassXp("cap-player", 0);
  awardBattlePassXp("cap-player", -50);
  assert.equal(viewBattlePass("cap-player").xp, 0);
  awardBattlePassXp("cap-player", 50_000);
  assert.equal(viewBattlePass("cap-player").xp, 2_000, "one settlement cannot exceed the per-settlement cap");
});

test("XP lands on the active pass and both passes keep independent progress", () => {
  resetBattlePassForTests();
  awardBattlePassXp("router", 120);
  assert.equal(viewBattlePass("router", CARS).xp, 120);
  assert.equal(viewBattlePass("router", ALCES).xp, 0);
  setActivePassForTests("router", ALCES);
  awardBattlePassXp("router", 50);
  assert.equal(viewBattlePass("router", ALCES).xp, 50);
  assert.equal(viewBattlePass("router", CARS).xp, 120, "switching passes never mixes progress");
  const view = viewBattlePass("router", ALCES);
  assert.ok(view.availablePasses.find((entry) => entry.passId === ALCES)?.active);
  assert.ok(!view.availablePasses.find((entry) => entry.passId === CARS)?.active);
});

test("legacy flat store shape migrates into the classic pass", () => {
  resetBattlePassForTests();
  setActivePassForTests("legacy", ALCES);
  awardBattlePassXp("legacy", 77);
  // Rewrite the on-disk store into the pre-multi-pass shape, then reload through a fresh view.
  const file = process.env.BATTLEPASS_FILE ?? ".data/test-battlepass.json";
  const legacy = {
    legacy: { xp: 91, claimedFree: [1], claimedPremium: [], premiumUnlockedAt: null },
  };
  writeFileSync(file, JSON.stringify(legacy), "utf8");
  resetBattlePassForTests();
  const store = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  void store;
  const view = readLegacyView("legacy");
  assert.equal(view.xp, 91);
  assert.deepEqual(view.claimedFree, [1]);
  assert.equal(view.passId, ALCES);
});

/** Re-loads the store after the legacy rewrite without re-running reset first. */
function readLegacyView(username: string) {
  // resetBattlePassForTests already reloaded the file; a plain view is enough.
  return viewBattlePass(username);
}

test("view marks reached levels, claims and blank tiers", () => {
  resetBattlePassForTests();
  awardBattlePassXp("view-player", 300);
  const view = viewBattlePass("view-player");
  assert.equal(view.level, 2);
  assert.ok(view.tracks.find((row) => row.level === 1)?.reached);
  assert.ok(!view.tracks.find((row) => row.level === 3)?.reached);
  const levelOnePremium = view.tracks.find((row) => row.level === 1)?.premium;
  assert.ok(levelOnePremium?.kind === "premium-set", "premium level 1 must be the starter set");
  if (levelOnePremium?.kind === "premium-set") {
    assert.equal(levelOnePremium.items.length, JAM_SET_ITEMS.length);
    assert.equal(levelOnePremium.setLevel, 1);
  }
  const kinds = new Set(view.tracks.map((row) => row.premium?.kind ?? "none"));
  assert.ok(kinds.has("premium-set") && kinds.has("cosmetic") && kinds.has("moose-bucks"));
  assert.ok(view.tracks.find((row) => row.level === 2)?.premium === null, "premium level 2 is a blank tier");
  const alces = viewBattlePass("view-player", ALCES);
  assert.ok(alces.tracks.find((row) => row.level === 6)?.premium?.kind === "moose-bucks");
  assert.ok(alces.tracks.find((row) => row.level === 39)?.premium?.kind === "cosmetic");
  assert.ok(alces.tracks.find((row) => row.level === PREMIUM_LEVEL)?.premium?.kind === "premium-set");
  assert.deepEqual(view.availablePasses.map((entry) => entry.passId), [ALCES, CARS]);
});

test("free claim works once and rejects duplicates, blank and locked levels", () => {
  resetBattlePassForTests();
  const rewards = claimBattlePassReward("claims-player", 1, "free");
  assert.equal(rewards.length, 1);
  assert.equal(rewards[0].kind, "moose-bucks");
  if (rewards[0].kind !== "moose-bucks") throw new Error("expected bucks");
  assert.equal(rewards[0].amount, 50);
  assert.throws(() => claimBattlePassReward("claims-player", 1, "free"), /already claimed/);
  assert.throws(() => claimBattlePassReward("claims-player", 5, "free"), /You unlock that level/);
  assert.throws(() => claimBattlePassReward("claims-player", 8, "free"), /no .*-track reward/);
  const view = viewBattlePass("claims-player");
  assert.ok(view.claimedFree.includes(1));
  assert.ok(view.tracks.find((row) => row.level === 1)?.freeClaimed);
});

test("premium claims stay locked without the premium pass", () => {
  resetBattlePassForTests();
  awardBattlePassXp("locked-player", 1_000);
  assert.throws(() => claimBattlePassReward("locked-player", 4, "premium"), /Buy the premium pass/);
  assert.equal(viewBattlePass("locked-player").claimedPremium.length, 0);
});

test("premium claim of the Lord Nelson set grants all six cosmetics", () => {
  resetBattlePassForTests();
  unlockPremiumForTests("nelson-player", ALCES);
  assert.ok(viewBattlePass("nelson-player", ALCES).premiumUnlocked);
  reachLevel("nelson-player", ALCES, PREMIUM_LEVEL);
  const rewards = claimBattlePassReward("nelson-player", PREMIUM_LEVEL, "premium", ALCES);
  assert.equal(rewards[0].kind, "premium-set");
  if (rewards[0].kind !== "premium-set") throw new Error("expected set reward");
  assert.equal(rewards[0].setLabel, "The Lord Nelson set");
  assert.equal(rewards[0].setLevel, PREMIUM_LEVEL);
  assert.equal(rewards[0].items.length, NELSON_SET_ITEMS.length);
  const inventory = viewCosmeticInventory("nelson-player");
  for (const id of NELSON_SET_ITEMS) assert.ok(inventory.owned.some((entry) => entry.itemId === id), `${id} granted`);
  assert.throws(() => claimBattlePassReward("nelson-player", PREMIUM_LEVEL, "premium", ALCES), /already claimed/);
});

test("premium claim of the Grand Prix set grants all six automotive cosmetics", () => {
  resetBattlePassForTests();
  unlockPremiumForTests("gp-player", CARS);
  reachLevel("gp-player", CARS, PREMIUM_LEVEL);
  const rewards = claimBattlePassReward("gp-player", PREMIUM_LEVEL, "premium", CARS);
  assert.equal(rewards[0].kind, "premium-set");
  if (rewards[0].kind !== "premium-set") throw new Error("expected set reward");
  assert.equal(rewards[0].setLabel, "The Grand Prix set");
  assert.equal(rewards[0].items.length, GRAND_PRIX_SET_ITEMS.length);
  const inventory = viewCosmeticInventory("gp-player");
  for (const id of GRAND_PRIX_SET_ITEMS) assert.ok(inventory.owned.some((entry) => entry.itemId === id), `${id} granted`);
  assert.throws(() => claimBattlePassReward("gp-player", PREMIUM_LEVEL, "premium", CARS), /already claimed/);
});

test("premium claim of the Jam Garage starter set grants badge and title", () => {
  resetBattlePassForTests();
  unlockPremiumForTests("jam-player", CARS);
  const rewards = claimBattlePassReward("jam-player", 1, "premium", CARS);
  assert.equal(rewards[0].kind, "premium-set");
  if (rewards[0].kind !== "premium-set") throw new Error("expected set reward");
  assert.equal(rewards[0].setLabel, "The Jam Garage set");
  assert.ok(JAM_SET_ITEMS.every((id) => rewards[0].kind === "premium-set" && rewards[0].items.some((item) => item.cosmeticId === id)));
  const inventory = viewCosmeticInventory("jam-player");
  for (const id of JAM_SET_ITEMS) assert.ok(inventory.owned.some((entry) => entry.itemId === id), `${id} granted`);
  // Starter and grand sets are independent tiers: claiming 1 does not claim 40.
  assert.ok(!viewBattlePass("jam-player", CARS).claimedPremium.includes(PREMIUM_LEVEL));
});

test("premium ladder rewards resolve to pass-exclusive items with blank tiers between", () => {
  for (const profile of PASS_PROFILES) {
    let filled = 0;
    for (let level = 1; level <= BATTLEPASS_LEVELS; level += 1) {
      const reward = passRewardForLevel(profile, level).premium;
      if (!reward) continue;
      filled += 1;
      if (level === BATTLEPASS_LEVELS || "set" in reward) continue;
      if (reward && "cosmeticId" in reward) {
        assert.ok(PASS_CATALOG.some((item) => item.id === reward.cosmeticId), `${reward.cosmeticId} must be pass-exclusive (${profile.id} level ${level})`);
      }
    }
    assert.ok(filled <= 20, `${profile.id} premium ladder must stay sparse (found ${filled})`);
    assert.ok(passRewardForLevel(profile, 2).premium === null, `${profile.id} premium level 2 is a blank tier`);
  }
});

test("both tracks pin the starter set at 1 and the grand set at the top", () => {
  for (const profile of PASS_PROFILES) {
    const first = passRewardForLevel(profile, 1).premium;
    assert.ok(first && "set" in first && first.set === "starter", `${profile.id} level 1 premium = starter set`);
    const last = passRewardForLevel(profile, PREMIUM_LEVEL).premium;
    assert.ok(last && "set" in last && last.set === "grand", `${profile.id} top premium = grand set`);
  }
  const carIds = PASS_PROFILES[1].premiumCosmeticLevels.map((entry) => entry.cosmeticId);
  assert.ok(carIds.includes("jam-garage-deck") && carIds.includes("neon-underglow-wheel"));
  assert.ok(!carIds.includes("maple-frost-wheels"), "the car pass never awards lodge cosmetics");
});

test("free track never repeats cosmetics and keeps pinned milestones", () => {
  for (const profile of PASS_PROFILES) {
    const freeCosmetics: string[] = [];
    const premiumCosmetics: string[] = [];
    for (let level = 1; level <= BATTLEPASS_LEVELS; level += 1) {
      const { free, premium } = passRewardForLevel(profile, level);
      if (free?.cosmeticId) freeCosmetics.push(free.cosmeticId);
      if (premium && "cosmeticId" in premium && premium.cosmeticId) premiumCosmetics.push(premium.cosmeticId);
    }
    assert.equal(new Set(freeCosmetics).size, freeCosmetics.length, `${profile.id} free cosmetics must not repeat`);
    const overlap = freeCosmetics.filter((id) => premiumCosmetics.includes(id));
    assert.ok(overlap.length === 0, `${profile.id} tracks must not share cosmetics`);
    assert.deepEqual(passRewardForLevel(profile, 1).free, { mooseBucks: 50 });
    assert.ok(passRewardForLevel(profile, 8).free === null, `${profile.id} level 8 stays a blank tier`);
  }
  assert.deepEqual(passRewardForLevel(PASS_PROFILES[0], 20).free, { cosmeticId: "maple-pips" });
  assert.deepEqual(passRewardForLevel(PASS_PROFILES[0], 12).free, { mooseBucks: 100 });
});

test("blank tiers cannot be claimed and never burn the claim state", () => {
  resetBattlePassForTests();
  reachLevel("blank-player", CARS, 11);
  assert.ok(viewBattlePass("blank-player", CARS).tracks.find((row) => row.level === 9)?.free === null, "car pass level 9 is a blank free tier");
  assert.throws(() => claimBattlePassReward("blank-player", 9, "free", CARS), /no .*-track reward/);
  const view = viewBattlePass("blank-player", CARS);
  assert.ok(!view.claimedFree.includes(9), "failed claims leave nothing behind");
  const money = claimBattlePassReward("blank-player", 10, "free", CARS);
  if (money[0].kind !== "moose-bucks") throw new Error("expected bucks");
  assert.equal(money[0].amount, 100);
});

test("revert makes a claim claimable again on the right pass", () => {
  resetBattlePassForTests();
  setActivePassForTests("revert-player", CARS);
  awardBattlePassXp("revert-player", 100);
  claimBattlePassReward("revert-player", 1, "free", CARS);
  assert.ok(viewBattlePass("revert-player", CARS).claimedFree.includes(1));
  revertBattlePassClaim("revert-player", 1, "free", CARS);
  assert.ok(!viewBattlePass("revert-player", CARS).claimedFree.includes(1));
});

test("unknown pass ids are refused and missing ids fall back to the active pass", () => {
  resetBattlePassForTests();
  setActivePassForTests("fall-back", CARS);
  assert.throws(() => viewBattlePass("fall-back", "nope-pass"), /Unknown pass/);
  assert.throws(() => claimBattlePassReward("fall-back", 1, "free", "nope-pass"), /Unknown pass/);
  assert.throws(() => setActivePassForTests("fall-back", "nope-pass"), /Unknown pass/);
  assert.equal(viewBattlePass("fall-back").passId, CARS);
});

test("car match pass cosmetics stay out of the loot box pool", () => {
  resetBattlePassForTests();
  const poolIds = lootPoolItems().map((item) => item.id);
  for (const id of ["jam-garage-badge", "grand-prix-badge", "neon-underglow-wheel", "valet-mint-dice"]) {
    assert.ok(!poolIds.includes(id), `${id} must not drop while the Car Match Pass runs`);
    assert.equal(passItemSeason(id), 2);
  }
  assert.ok(!poolIds.includes("howling-wolf"), "classic pass exclusives stay out of the current pool");
  assert.ok(poolIds.includes("pastel-deck"), "gift shop stock stays in every box");
});
