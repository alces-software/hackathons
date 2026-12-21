// Estates tests: pure pricing maths + the server-side store against a throwaway
// JSON file (ESTATES_FILE), so no hand-run game state can pollute assertions.
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { test } from "node:test";

import {
  ESTATES,
  ESTATES_MAX_ASK,
  TRADE_COMMISSION_RATE,
  estateById,
  estatesView,
  houseBuyBackPrice,
  isEstateId,
  sellerProceeds,
  type EstateId,
} from "./estates.ts";
import {
  buyFromHouse,
  buyFromPlayer,
  estatesMarket,
  listEstate,
  recordClaim,
  removeClaim,
  sellToHouse,
  unlistEstate,
} from "./estatesStore.ts";

// Start every run on a fresh ledger — the npm script points ESTATES_FILE here.
rmSync(process.env.ESTATES_FILE ?? ".data/test-estates.json", { force: true });

test("catalog holds six distinct estates with sane prices", () => {
  assert.equal(ESTATES.length, 6);
  const ids = new Set(ESTATES.map((estate) => estate.id));
  assert.equal(ids.size, 6);
  for (const estate of ESTATES) {
    assert.ok(Number.isInteger(estate.basePrice) && estate.basePrice > 0, `${estate.id} price`);
    assert.ok(estate.basePrice <= ESTATES_MAX_ASK, `${estate.id} under the ask ceiling`);
    assert.ok(estate.name.length > 0 && estate.blurb.length > 0 && estate.icon.length > 0);
  }
  assert.equal(estateById("hotel").basePrice, 2500);
  assert.throws(() => estateById("igloo" as EstateId));
});

test("isEstateId accepts exactly the catalog ids", () => {
  for (const estate of ESTATES) assert.equal(isEstateId(estate.id), true);
  assert.equal(isEstateId(""), false);
  assert.equal(isEstateId("cabin "), false);
  assert.equal(isEstateId("bunkhouse"), false);
});

test("house buy-back is 75% of base, floored to whole bucks", () => {
  assert.equal(houseBuyBackPrice(150), 112); // 112.5 floored
  assert.equal(houseBuyBackPrice(350), 262); // 262.5 floored
  assert.equal(houseBuyBackPrice(700), 525);
  assert.equal(houseBuyBackPrice(1200), 900);
  assert.equal(houseBuyBackPrice(1800), 1350);
  assert.equal(houseBuyBackPrice(2500), 1875);
});

test("seller proceeds always take the 5% commission, rounded to 2dp", () => {
  assert.equal(TRADE_COMMISSION_RATE, 0.05);
  assert.equal(sellerProceeds(1000), 950);
  assert.equal(sellerProceeds(400), 380);
  assert.equal(sellerProceeds(1), 0.95);
  assert.equal(sellerProceeds(337), 320.15); // 337 * 0.95 = 320.15
});

test("estatesView redacts other owners but flags mine and their ask", () => {
  const owners = {
    cabin: { username: "wanderer", askPrice: null },
    maple: { username: "viewer", askPrice: 999 },
  };
  const view = estatesView(owners, "viewer");
  assert.equal(view.length, 6);
  const cabin = view.find((deed) => deed.id === "cabin");
  assert.deepEqual(cabin, {
    id: "cabin",
    name: "Cabin 12 at Moose Lake",
    icon: "🛖",
    blurb: estateById("cabin").blurb,
    basePrice: 150,
    buyBackPrice: 112,
    owner: "wanderer",
    mine: false,
    listedAsk: null,
  });
  const maple = view.find((deed) => deed.id === "maple");
  assert.equal(maple?.mine, true);
  assert.equal(maple?.owner, "viewer");
  assert.equal(maple?.listedAsk, 999);
  const hotel = view.find((deed) => deed.id === "hotel");
  assert.equal(hotel?.owner, null);
  assert.equal(hotel?.mine, false);
});

test("buyFromHouse records the deed and refuses double buys", () => {
  const first = buyFromHouse("cabin", "alice");
  assert.equal(first.ok, true);
  const market = estatesMarket("alice");
  assert.equal(market.owners.cabin?.username, "alice");
  assert.equal(market.owners.cabin?.askPrice, null);
  const again = buyFromHouse("cabin", "alice");
  assert.equal(again.ok, false);
  assert.equal((again as { conflict?: boolean }).conflict, true);
  const other = buyFromHouse("cabin", "bob");
  assert.equal(other.ok, false);
  assert.equal((other as { conflict?: boolean }).conflict, true);
});

test("listEstate validates ownership, whole amounts and the ask ceiling", () => {
  // Not the owner yet:
  assert.equal(listEstate("maple", "alice", 10).ok, false);
  // Bad asks on an owned deed:
  assert.equal(listEstate("cabin", "alice", 0).ok, false);
  assert.equal(listEstate("cabin", "alice", -20).ok, false);
  assert.equal(listEstate("cabin", "alice", 12.5).ok, false);
  assert.equal(listEstate("cabin", "alice", ESTATES_MAX_ASK + 1).ok, false);
  assert.equal(listEstate("cabin", "alice", ESTATES_MAX_ASK).ok, true);
  assert.equal(listEstate("cabin", "alice", 500).ok, true);
  assert.equal(estatesMarket("alice").owners.cabin?.askPrice, 500);
});

test("unlistEstate clears the ask and refuses non-owners", () => {
  assert.equal(unlistEstate("cabin", "bob").ok, false);
  assert.equal(unlistEstate("cabin", "alice").ok, true);
  assert.equal(estatesMarket("alice").owners.cabin?.askPrice, null);
});

test("buyFromPlayer pays the seller's cut onto the claim ledger", () => {
  // Unlisted trades are refused:
  assert.equal(buyFromPlayer("cabin", "bob").ok, false);
  assert.equal(listEstate("cabin", "alice", 400).ok, true);
  const trade = buyFromPlayer("cabin", "bob");
  assert.deepEqual(trade, { ok: true, seller: "alice", netToSeller: 380 });
  const market = estatesMarket("bob");
  assert.equal(market.owners.cabin?.username, "bob");
  assert.equal(market.owners.cabin?.askPrice, null);
  assert.equal(market.owners.cabin?.paidPrice, 400);
  const sellers = estatesMarket("alice");
  const claim = sellers.claims.find((entry) => entry.reason === "sold");
  assert.ok(claim);
  assert.equal(claim.amount, 380);
  assert.equal(claim.username, "alice");
});

test("sellToHouse pays the guaranteed buy-back and frees the deed", () => {
  assert.equal(sellToHouse("cabin", "alice").ok, false); // not the owner anymore
  const sale = sellToHouse("cabin", "bob");
  assert.ok(sale.ok);
  assert.equal(sale.ok ? sale.payout : 0, 112);
  assert.equal(estatesMarket("bob").owners.cabin, undefined);
  const claim = estatesMarket("bob").claims.find((entry) => entry.reason === "buyback");
  assert.ok(claim);
  assert.equal(claim.amount, 112);
  // The freed deed can be bought from the house again:
  assert.equal(buyFromHouse("cabin", "carol").ok, true);
});

test("claims are per-player, removable once collected, and counted in net worth", () => {
  const refundId = recordClaim("carol", 55.5, "refund", "Rollback refund for carol.");
  const market = estatesMarket("carol");
  assert.equal(market.claims.length, 1);
  assert.equal(market.claims[0].id, refundId);
  assert.equal(market.claims[0].amount, 55.5);
  assert.equal(estatesMarket("dave").claims.length, 0);

  assert.equal(removeClaim(refundId, "dave"), false); // wrong player
  assert.equal(removeClaim("nope", "carol"), false); // unknown id
  assert.equal(removeClaim(refundId, "carol"), true);
  assert.equal(estatesMarket("carol").claims.length, 0);

  // Net worth values a deed at min(ask, buy-back), or the buy-back unlisted:
  assert.equal(buyFromHouse("lounge", "erin").ok, true);
  assert.equal(estatesMarket("erin").netWorth, 900); // 1200 * 0.75 floored
  assert.equal(listEstate("lounge", "erin", 2000).ok, true);
  assert.equal(estatesMarket("erin").netWorth, 900); // capped at the buy-back
  assert.equal(listEstate("lounge", "erin", 800).ok, true);
  assert.equal(estatesMarket("erin").netWorth, 800); // conservative: the live ask
});
