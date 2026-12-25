import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { marketOffers, makeMarketTrade } from "../dist/town-market-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { dice } from "./fixtures/engine-dice.mjs";
import { potionCellar } from "./fixtures/modules.mjs";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";

const { sheet } = JSON.parse(
  await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
).characters[0];
const town = {
  settings: DEFAULT_SETTINGS,
  questItems: new Set(["yard/relic"]),
};

test("town sells only readable scrolls, even for a forged request", async () => {
  const wizard = JSON.parse(
    await readFile("tests/fixtures/libraries/level-3-vela.json", "utf8"),
  ).characters[0].sheet;
  const market = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5 },
  };
  const buyer = { ...wizard, purse: 2500 };
  const id = "buy:scroll-magic-missile";
  const bought = makeMarketTrade(buyer, market, id, "25 gp");
  assert.equal(bought.purse, 0);
  assert.equal(bought.magicItems[0].scroll, "magic-missile");
  assert.deepEqual(bought.finds, []);
  assert.throws(
    () => makeMarketTrade(bought, market, id, "25 gp"),
    /need 25 gp/,
  );
  assert.throws(() => makeMarketTrade(buyer, town, id, "25 gp"), /changed/);
  assert.throws(
    () => makeMarketTrade({ ...sheet, purse: 5000 }, town, id, "50 gp"),
    /spell list/,
  );
  assert.throws(
    () => makeMarketTrade(buyer, market, "buy:scroll-cure-wounds", "25 gp"),
    /spell list/,
  );
});

test("weightless town scrolls leave room for finds and are readable only once by the right class", async () => {
  const mira = JSON.parse(
    await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
  ).characters[0].sheet;
  const scroll = "cure-wounds";
  const purse = 10000;
  const holding = [
    { id: "town/scroll", scroll },
    ...Array.from({ length: 999 }, (_, i) => ({
      id: "town:" + (i + 1),
      scroll,
    })),
  ];
  const buyer = makeMarketTrade(
    { ...mira, hp: 1, purse, magicItems: holding },
    town,
    "buy:scroll-cure-wounds",
    "50 gp",
  );
  assert.throws(
    () => makeMarketTrade(buyer, town, "buy:scroll-cure-wounds", "50 gp"),
    /Use a town supply/,
  );
  const last = buyer.magicItems.at(-1);
  const read = {
    type: "cast",
    actorId: "pc",
    spellId: scroll,
    targetIds: ["pc"],
    itemId: last.id,
  };
  const use = (hero, random) => {
    const runtime = createFifthRuntime(potionCellar, hero);
    const begun = runtime.handleAction(runtime.createSession(), {
      type: "begin",
    });
    const result = runtime.handleAction(begun.state, read, random);
    return { runtime, result };
  };
  const stolen = use({ ...sheet, hp: 1, magicItems: [last] }, dice());
  assert.equal(stolen.result.rejection.code, "not-on-list");
  const { runtime, result } = use(buyer, dice([8, 2], [8, 1]));
  assert.ok(result.state.character.hp > 1);
  assert.equal(
    runtime.handleAction(result.state, read, dice()).rejection.code,
    "no-item",
  );
});

test("a purchased potion uses the bonus action, and its id cannot spend the dungeon potion", () => {
  const buyer = makeMarketTrade(
    { ...sheet, hp: 1, purse: 5000 },
    town,
    "buy:potion-of-healing",
    "50 gp",
  );
  const runtime = createFifthRuntime(potionCellar, buyer);
  const start = runtime.handleAction(runtime.createSession(), {
    type: "begin",
  });
  const found = runtime.handleAction(start.state, {
    type: "take",
    itemId: "healing-potion",
  });
  const fight = runtime.handleAction(
    found.state,
    { type: "move", destinationId: "cellar" },
    dice([20, 18], [20, 3], [20, 2]),
  );
  const drink = { type: "use-item", itemId: buyer.magicItems[0].id };
  const healed = runtime.handleAction(fight.state, drink, dice([4, 3], [4, 2]));
  assert.equal(healed.state.character.hp, 8);
  assert.equal(
    runtime.handleAction(healed.state, drink).rejection.code,
    "not-carried",
  );
  const second = runtime.handleAction(
    healed.state,
    { ...drink, itemId: "healing-potion" },
    dice(),
  );
  assert.match(second.rejection.reason, /bonus action/i);
});

test("the load after payment includes every potion in later trades", () => {
  const market = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, carryingCapacity: 5 },
  };
  // 90 lb capacity. Equipped kit, plate and shield weigh 85 lb.
  const loaded = {
    ...sheet,
    purse: 5100,
    stowed: ["plate", "shield", "dagger", "dagger", "dagger", "dagger"],
    ammunition: { arrows: 10, bolts: 0 },
  };
  assert.throws(
    () => makeMarketTrade(loaded, market, "buy:potion-of-healing", "50 gp"),
    /Strength/,
  );
  const fits = { ...loaded, ammunition: { arrows: 0, bolts: 0 } };
  const bought = makeMarketTrade(
    fits,
    market,
    "buy:potion-of-healing",
    "50 gp",
  );
  assert.throws(
    () => makeMarketTrade(bought, market, "buy:arrows", "1 gp"),
    /Strength/,
  );
  assert.throws(
    () => makeMarketTrade(bought, market, "sell:potion-of-healing", "25 gp"),
    /changed/,
  );
});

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
