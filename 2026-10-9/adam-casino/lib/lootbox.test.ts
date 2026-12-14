import assert from "node:assert/strict";
import test from "node:test";
import {
  CURRENT_PASS_SEASON,
  LOOTBOX_PRICE,
  lootOdds,
  lootPoolItems,
  lootSpend,
  drawLoot,
} from "./lootbox.ts";

const lcg = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};
const pickInt = (rng: () => number, maxExclusive: number): number => Math.floor(rng() * maxExclusive);

test("one box costs 500 moose bucks and holds exactly one cosmetic draw", () => {
  assert.equal(LOOTBOX_PRICE, 500);
  assert.equal(CURRENT_PASS_SEASON, 1);
  const pool = lootPoolItems();
  assert.ok(pool.length > 10, `pool holds ${pool.length} cosmetics`);
  const drawn = drawLoot(pickInt.bind(null, lcg(9)), pool);
  assert.ok(pool.includes(drawn));
});

test("the season-one pool is shop-only: pass exclusives stay out while the pass is live", () => {
  const pool = lootPoolItems().map((item) => item.id);
  assert.ok(pool.includes("pastel-deck"), "gift shop stock is in every box");
  assert.ok(!pool.includes("howling-wolf"), "a live Alces Pass exclusive stays out of the boxes");
  assert.ok(!pool.includes("lucky-antlers"), "season-one pass rewards wait for their season to end");
  assert.ok(!pool.includes("lord-nelson-badge"), "set items wait with the rest of the pass");
});

test("ended seasons hand their pass cosmetics to the loot pool", () => {
  const pool = lootPoolItems(CURRENT_PASS_SEASON + 1).map((item) => item.id);
  assert.ok(pool.includes("howling-wolf"), "a finished pass's exclusives join the boxes");
  assert.ok(pool.includes("lord-nelson-badge"));
  assert.ok(pool.includes("pastel-deck"), "gift shop stock never leaves");
});

test("drop odds are inversely proportional to each item's spend", () => {
  const odds = lootOdds();
  const total = odds.reduce((sum, entry) => sum + entry.chance, 0);
  assert.ok(Math.abs(total - 1) < 1e-9, `odds sum to ${total}`);
  // cheapest first, and chance strictly falls (never rises) as the spend rises
  const sorted = [...odds].sort((a, b) => lootSpend(a.item) - lootSpend(b.item));
  for (let i = 1; i < sorted.length; i += 1) {
    assert.ok(lootSpend(sorted[i].item) >= lootSpend(sorted[i - 1].item));
    assert.ok(sorted[i].chance <= sorted[i - 1].chance + 1e-12, `chance rose with spend at ${sorted[i].item.id}`);
  }
  // inverse scaling on the real endpoints: cheapest listed vs dearest listed
  const cheapest = sorted[0];
  const dearest = sorted[sorted.length - 1];
  assert.ok(lootSpend(dearest.item) > lootSpend(cheapest.item) * 5, "the price spread is wide enough to matter");
  const ratio = dearest.chance / cheapest.chance;
  assert.ok(Math.abs(ratio - lootSpend(cheapest.item) / lootSpend(dearest.item)) < 0.2, "odds track 1/spend");
});

test("draws land in the pool, repeat deterministically, and allow repeats", () => {
  const rng = lcg(20261214);
  const pick = (maxExclusive: number): number => Math.floor(rng() * maxExclusive);
  const pool = lootPoolItems();
  for (let i = 0; i < 5000; i += 1) assert.ok(pool.includes(drawLoot(pick, pool)));
  const fresh = lcg(2026);
  const first = drawLoot((maxExclusive) => Math.floor(fresh() * maxExclusive), pool);
  const again = lcg(2026);
  const replay = drawLoot((maxExclusive) => Math.floor(again() * maxExclusive), pool);
  assert.equal(first.id, replay.id, "the seeded draw replays identically");
  // duplicates are wins too: nothing stops the same id twice
  let repeats = 0;
  for (let i = 1; i < 5000; i += 1) if (drawLoot(pick, pool).id === first.id) repeats += 1;
  assert.ok(repeats > 0, "gifts can repeat (the model never dedupes)");
});

test("the empirical draw matches the priced odds", () => {
  const rng = lcg(9);
  const pick = (maxExclusive: number): number => Math.floor(rng() * maxExclusive);
  const pool = lootPoolItems();
  const odds = new Map(lootOdds(pool).map((entry) => [entry.item.id, entry.chance]));
  const counts = new Map<string, number>();
  const draws = 200000;
  for (let i = 0; i < draws; i += 1) {
    const item = drawLoot(pick, pool);
    counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  }
  for (const [id, chance] of odds) {
    const observed = (counts.get(id) ?? 0) / draws;
    assert.ok(Math.abs(observed - chance) < 0.002, `${id}: observed ${observed.toFixed(5)} vs ${chance.toFixed(5)}`);
  }
});

test("pass cosmetics are valued by their ladder climb", () => {
  const spend = (id: string): number => {
    const item = lootPoolItems(2).find((entry) => entry.id === id);
    assert.ok(item, `${id} must be in the ended-season pool`);
    return lootSpend(item);
  };
  // every valuation includes the automatic 500, the XP climb (1 XP : 1 buck), and the premium price
  const antlers = spend("lucky-antlers");
  assert.ok(antlers > LOOTBOX_PRICE, "free pass cosmetics price above the box itself");
  const beaverwork = spend("beaverwork-badge");
  assert.ok(beaverwork > antlers, "late-ladder rewards cost more than early ones");
  const nelson = spend("lord-nelson-badge");
  assert.ok(nelson > 10000, "the level-40 Nelson set is the rarest drop in the rotation");
  const voyager = spend("voyager-badge");
  assert.ok(Math.abs(voyager - (LOOTBOX_PRICE + 750)) < 1, "the level-1 set is premium plus the automatic 500 exactly");

  void beaverworkPremium;
});

