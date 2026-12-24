import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { marketOffers, makeMarketTrade } from "../dist/town-market-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";

const { sheet } = JSON.parse(
  await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
).characters[0];
const town = {
  settings: DEFAULT_SETTINGS,
  questItems: new Set(["yard/relic"]),
};

test("market quotes cannot sell equipped items, quest property or magic, or substitute a forged price", () => {
  const hero = {
    ...sheet,
    purse: 10000,
    stowed: ["dagger", "dagger-plus-1"],
    treasure: [
      { id: "yard/relic", name: "Relic", description: "A relic.", value: 100 },
    ],
    finds: ["yard/relic"],
  };
  const sales = marketOffers(hero, town).filter(
    (o) => !o.id.startsWith("buy:"),
  );
  assert.deepEqual(
    sales.map((o) => o.id),
    ["sell:dagger"],
  );
  for (const id of [
    "sell:mace",
    "sell:dagger-plus-1",
    "trade:yard/relic",
    "buy:plate",
    "buy:shield",
  ]) {
    assert.throws(
      () => makeMarketTrade(hero, town, id, "1 gp"),
      /offer has changed/,
    );
  }
  assert.deepEqual(makeMarketTrade(hero, town, "sell:dagger", "1 gp").stowed, [
    "dagger-plus-1",
  ]);
});

test("a bow that fits without its ammunition cannot be charged as a bundle", () => {
  // 90 lb limit. Leather, mace, plate and shield weigh 85 lb. Add two daggers and one arrow.
  const hero = {
    ...sheet,
    purse: 2600,
    ammunition: { arrows: 1, bolts: 0 },
    stowed: ["plate", "shield", "dagger", "dagger"],
  };
  const market = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, carryingCapacity: 5 },
  };
  const options = marketOffers(hero, market);
  assert.equal(options.find((o) => o.id === "buy:shortbow").purse, "1 gp");
  assert.ok(options.find((o) => o.id === "buy:shortbow+arrows").reason);
  assert.throws(() =>
    makeMarketTrade(hero, market, "buy:shortbow+arrows", "26 gp"),
  );
  assert.equal(hero.purse, 2600);
});

test("changing from cheap stock to maximum buy-back cannot turn the bundle into a profit", () => {
  const cheap = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5 },
  };
  const generous = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantBuyBack: 100 },
  };
  const bought = makeMarketTrade(
    { ...sheet, purse: 1300 },
    cheap,
    "buy:shortbow+arrows",
    "13 gp",
  );
  const resold = makeMarketTrade(
    bought,
    generous,
    "sell:shortbow",
    "12 gp 5 sp",
  );
  assert.equal(
    makeMarketTrade(resold, generous, "sell:arrows", "5 sp").purse,
    1300,
  );
});
