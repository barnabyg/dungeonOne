import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  marketHoldings,
  marketOffers,
  makeMarketTrade,
} from "../dist/town-market-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { marketCaster } from "./fixtures/town-market.mjs";
import { dice } from "./fixtures/engine-dice.mjs";
import { potionCellar } from "./fixtures/modules.mjs";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { changeTownGear } from "../dist/town-gear-5e.js";

const { sheet } = JSON.parse(
  await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
).characters[0];
const town = {
  settings: DEFAULT_SETTINGS,
  questItems: new Set(["yard/relic"]),
};

test("the market recognises carried magic gear and uses family art for other finds", () => {
  const hero = {
    ...sheet,
    stowed: ["shield-plus-1", "plate-plus-1"],
    treasure: [
      { id: "yard/crown", name: "Crown", description: "Tin.", value: 100 },
    ],
    magicItems: [
      { id: "yard/spell", scroll: "bless" },
      { id: "yard/wand", wand: "wand-of-magic-missiles", charges: 2 },
      { id: "yard/pearl", casterItem: "pearl-of-power" },
    ],
  };
  const held = marketHoldings(hero, marketOffers(hero, town));
  for (const [id, expected] of [
    ["sell:shield-plus-1", "shield"],
    ["sell:plate-plus-1", "plate"],
    ["trade:yard/crown", "valuables"],
    ["magic:yard/spell", "scroll"],
    ["magic:yard/wand", "wand"],
    ["magic:yard/pearl", "pearl-of-power"],
  ]) {
    assert.deepEqual(
      held.find((item) => item.id === id)?.art,
      ["/market/" + expected + ".webp"],
      id,
    );
  }
});

test("town sells only readable scrolls, even for a forged request", async () => {
  const wizard = JSON.parse(
    await readFile("tests/fixtures/libraries/level-3-vela.json", "utf8"),
  ).characters[0].sheet;
  const market = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5 },
  };
  const mirror = marketOffers({ ...wizard, purse: 15000 }, market).find(
    (offer) => offer.id === "buy:scroll-mirror-image",
  );
  assert.equal(mirror.price, "100 gp");
  assert.equal(mirror.purse, "50 gp");
  assert.match(mirror.note, /100 gp more .*200 gp total.*need 50 gp more/);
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

test("a breastplate unlocks at four, without opening sales of permanent magic", async () => {
  const junior = JSON.parse(
    await readFile("tests/fixtures/libraries/level-3-ada.json", "utf8"),
  ).characters[0].sheet;
  const locked = { ...junior, purse: 45000 };
  const offer = marketOffers(locked, town).find(
    (row) => row.id === "buy:breastplate",
  );
  assert.equal(offer?.price, "400 gp");
  assert.match(offer.reason, /level 4/);
  assert.throws(
    () => makeMarketTrade(locked, town, offer.id, "400 gp"),
    /level 4/,
  );
  const buyer = { ...sheet, purse: 45000 };
  const bought = makeMarketTrade(buyer, town, offer.id, "400 gp");
  assert.equal(bought.purse, 5000);
  assert.deepEqual(bought.stowed, ["breastplate"]);
  assert.throws(
    () => makeMarketTrade(buyer, town, "buy:breastplate-plus-1", "400 gp"),
    /changed/,
  );
});

test("inspecting a found Prayer of Healing scroll preserves its longer casting time", () => {
  const hero = {
    ...sheet,
    magicItems: [{ id: "yard/spell", scroll: "prayer-of-healing" }],
  };
  const held = marketHoldings(hero, marketOffers(hero, town));
  const prayer = held.find((row) => row.id === "magic:yard/spell");
  assert.match(prayer.note, /while exploring only.*Takes 10 minutes/);
});

test("level-four scrolls need the right level and class even with enough gold", async () => {
  const junior = JSON.parse(
    await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
  ).characters[0].sheet;
  const early = { ...junior, purse: 20000 };
  for (const id of [
    "buy:scroll-spiritual-weapon",
    "buy:scroll-scorching-ray",
  ]) {
    const offer = marketOffers(early, town).find((row) => row.id === id);
    assert.equal(offer?.price, "200 gp");
    assert.throws(() => makeMarketTrade(early, town, id, "200 gp"), /level 4/);
    assert.throws(
      () => makeMarketTrade({ ...sheet, purse: 20000 }, town, id, "200 gp"),
      /Fighter spell list/,
    );
    assert.match(offer.note, /Spell attack \+5/);
  }
  const weapon = marketOffers(early, town).find(
    (row) => row.id === "buy:scroll-spiritual-weapon",
  );
  assert.match(weapon.note, /Takes a bonus action with no slot/);
});

test("level five lets a Fighter spend hard-earned savings on plate or keep an affordable fallback", () => {
  const direct = { ...sheet, purse: 122500 };
  const earlier = { ...direct, level: 4, xp: 2700, purse: 150000 };
  const plate = marketOffers(earlier, town).find(
    (row) => row.id === "buy:plate",
  );
  assert.equal(plate?.price, "1500 gp");
  assert.throws(
    () => makeMarketTrade(earlier, town, plate.id, plate.price),
    /level 5/,
  );
  assert.throws(
    () => makeMarketTrade(direct, town, plate.id, plate.price),
    /need 275 gp more/,
  );
  assert.equal(
    makeMarketTrade(direct, town, "buy:chain-mail", "75 gp").purse,
    115000,
  );
  const saver = { ...direct, purse: 150000 };
  const strict = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, carryingCapacity: 5 },
  };
  // Payment removes 30 lb of coin. 14 lb kit, 65 lb plate and spare 13 lb suit exceed 90 lb.
  assert.throws(
    () =>
      makeMarketTrade(
        { ...saver, stowed: ["studded-leather"] },
        strict,
        plate.id,
        plate.price,
      ),
    /Strength/,
  );
  const bought = makeMarketTrade(saver, strict, plate.id, plate.price);
  assert.deepEqual(bought.stowed, ["plate"]);
  assert.equal(bought.purse, 0);
});

test("third-level scrolls require level five, the right list and the current price", async () => {
  const junior = JSON.parse(
    await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
  ).characters[0].sheet;
  const early = marketCaster(junior, 4, 400);
  const cleric = marketCaster(junior, 5, 400);
  const dear = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 2 },
  };
  for (const id of [
    "buy:scroll-spirit-guardians",
    "buy:scroll-lightning-bolt",
  ]) {
    const offer = marketOffers(early, town).find((row) => row.id === id);
    assert.equal(offer?.price, "200 gp");
    assert.match(offer.note, /save DC 15/);
    assert.throws(() => makeMarketTrade(early, town, id, "200 gp"), /level 5/);
    assert.throws(() => makeMarketTrade(cleric, dear, id, "200 gp"), /changed/);
  }
  assert.throws(
    () => makeMarketTrade(cleric, dear, "buy:scroll-lightning-bolt", "400 gp"),
    /Cleric spell list/,
  );
  assert.equal(
    makeMarketTrade(cleric, dear, "buy:scroll-spirit-guardians", "400 gp")
      .purse,
    0,
  );
});

test("a level-five shopper can still spend 900 gp on eighteen separate basic potions", () => {
  let buyer = { ...sheet, purse: 90000 };
  const id = "buy:potion-of-healing";
  for (let i = 0; i < 18; i++) {
    buyer = makeMarketTrade(buyer, town, id, "50 gp");
  }
  assert.equal(buyer.purse, 0);
  assert.equal(new Set(buyer.magicItems.map((item) => item.id)).size, 18);
  const offers = marketOffers(buyer, town);
  const supply = marketHoldings(buyer, offers).find(
    (row) => row.id === "magic:town:potion-of-healing",
  );
  assert.equal(supply.count, 18);
  assert.throws(() => makeMarketTrade(buyer, town, id, "50 gp"), /need 50 gp/);
});

test("level-three supplies enforce level, class, adjusted prices and carrying capacity", async () => {
  const market = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5, carryingCapacity: 5 },
  };
  const ada = JSON.parse(
    await readFile("tests/fixtures/libraries/level-2-ada.json", "utf8"),
  ).characters[0].sheet;
  const early = { ...ada, purse: 20000 };
  const potion = "buy:potion-of-greater-healing";
  for (const id of [potion, "buy:scroll-aid", "buy:scroll-mirror-image"]) {
    const offer = marketOffers(early, town).find((o) => o.id === id);
    assert.equal(offer?.price, "200 gp", id);
    assert.match(offer.reason, /level 3/);
    assert.throws(() => makeMarketTrade(early, town, id, "200 gp"), /level 3/);
    if (id !== potion) {
      assert.throws(
        () => makeMarketTrade({ ...sheet, purse: 10000 }, market, id, "100 gp"),
        /Fighter spell list/,
      );
    }
  }
  const loaded = {
    ...sheet,
    purse: 10000,
    stowed: [
      "plate",
      "shield",
      "dagger",
      "dagger",
      "dagger",
      "dagger",
      "dagger",
    ],
  };
  assert.throws(
    () => makeMarketTrade(loaded, market, potion, "100 gp"),
    /Strength/,
  );
  assert.equal(
    makeMarketTrade({ ...sheet, purse: 10000 }, market, potion, "100 gp").purse,
    0,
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
  const full = marketOffers(buyer, town).find(
    (o) => o.id === "buy:scroll-cure-wounds",
  );
  assert.match(full.reason, /1,000 town supplies/);
  assert.equal(full.weight, 0);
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

test("level-three armour uses the current price, capacity and resale settings", async () => {
  const junior = JSON.parse(
    await readFile("tests/fixtures/libraries/level-2-ada.json", "utf8"),
  ).characters[0].sheet;
  for (const [id, price] of [
    ["studded-leather", "45 gp"],
    ["chain-mail", "75 gp"],
  ]) {
    assert.throws(
      () =>
        makeMarketTrade({ ...junior, purse: 7500 }, town, "buy:" + id, price),
      /Available from level 3/,
    );
  }
  const bargain = {
    ...town,
    settings: {
      ...DEFAULT_SETTINGS,
      merchantPrices: 0.5,
      merchantBuyBack: 25,
      carryingCapacity: 5,
    },
  };
  // At Strength 18, the 14 lb kit, a 20 lb shirt and 55 lb of mail fit by 1 lb.
  const buyer = { ...sheet, purse: 3750, stowed: ["chain-shirt"] };
  assert.throws(
    () =>
      makeMarketTrade(
        { ...buyer, stowed: [...buyer.stowed, "club"] },
        bargain,
        "buy:chain-mail",
        "37 gp 5 sp",
      ),
    /Strength/,
  );
  const bought = makeMarketTrade(
    buyer,
    bargain,
    "buy:chain-mail",
    "37 gp 5 sp",
  );
  assert.equal(bought.purse, 0);
  const sold = makeMarketTrade(
    bought,
    bargain,
    "sell:chain-mail",
    "18 gp 7 sp 5 cp",
  );
  assert.equal(sold.purse, 1875);
  assert.deepEqual(sold.stowed, buyer.stowed);
});

test("town compares found armour, keeps the shield and protects worn and magic suits", () => {
  const hero = {
    ...sheet,
    equipment: ["leather", "shield", "mace"],
    stowed: ["chain-shirt-plus-1"],
    finds: ["yard/mail"],
  };
  const inspect = (owner, id) =>
    marketHoldings(owner, marketOffers(owner, town)).find(
      (row) => row.id === id,
    );
  const found = inspect(hero, "sell:chain-shirt-plus-1");
  assert.match(found.reason, /magic/);
  assert.deepEqual(
    found.gear.map((choice) => choice.action),
    ["equip"],
  );
  const [change] = found.gear;
  assert.deepEqual(change.stowed, ["Leather armour"]);
  assert.match(
    change.comparison.proposed.details.join(" "),
    /AC 19.*\+1 Chain shirt.*Dexterity modifier \(max 2\)/,
  );
  assert.throws(() => changeTownGear(hero, "wield", found.item), /Invalid/);
  const worn = changeTownGear(hero, "equip", found.item);
  assert.deepEqual(worn.equipment, ["chain-shirt-plus-1", "shield", "mace"]);
  assert.deepEqual(worn.stowed, ["leather"]);
  const stock = marketOffers(worn, town).find(
    (row) => row.id === "buy:chain-mail",
  );
  assert.match(
    stock.comparison.current.details.join(" "),
    /AC 19.*\+1 Chain shirt/,
  );
  assert.match(
    stock.comparison.proposed.details.join(" "),
    /AC 19.*Stealth disadvantage.*Chain mail.*no Dexterity/,
  );
  assert.throws(
    () => makeMarketTrade(hero, town, "sell:leather", "5 gp"),
    /changed/,
  );
  const bare = changeTownGear(worn, "unequip", found.item);
  assert.deepEqual(bare.equipment, ["shield", "mace"]);
  assert.deepEqual(bare.stowed, ["leather", found.item]);
  const inspected = inspect(bare, "sell:leather");
  assert.match(
    inspected.gear[0].comparison.current.details.join(" "),
    /AC 14.*Defense inactive/,
  );
  assert.throws(
    () => makeMarketTrade(bare, town, found.id, "25 gp"),
    /changed/,
  );
  assert.deepEqual(bare.finds, hero.finds);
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

test("town separates equipped and spare copies and quotes only whole bundles at adjusted resale", () => {
  const hero = {
    ...sheet,
    stowed: ["mace", "mace", "dagger-plus-1"],
    ammunition: { arrows: 19, bolts: 32 },
  };
  const market = {
    ...town,
    settings: { ...DEFAULT_SETTINGS, merchantBuyBack: 25 },
  };
  const held = marketHoldings(hero, marketOffers(hero, market));
  const item = (id) => held.find((row) => row.id === id);
  assert.match(item("equipped:mace").reason, /equipped/i);
  assert.equal(item("sell:mace").count, 2);
  assert.equal(item("sell:mace").price, "1 gp 2 sp 5 cp");
  assert.match(item("sell:dagger-plus-1").reason, /magic/);
  assert.match(item("sell:arrows").reason, /19 arrows.*20/);
  assert.throws(
    () => makeMarketTrade(hero, market, "sell:arrows", "2 sp 5 cp"),
    /changed/,
  );
  assert.equal(item("sell:bolts").count, 32);
  assert.equal(item("sell:bolts").price, "2 sp 5 cp");
  const sold = makeMarketTrade(hero, market, "sell:bolts", "2 sp 5 cp");
  assert.deepEqual(sold.ammunition, { arrows: 19, bolts: 12 });
  const remaining = makeMarketTrade(
    sold,
    market,
    "sell:mace",
    "1 gp 2 sp 5 cp",
  );
  assert.deepEqual(remaining.equipment, hero.equipment);
  assert.deepEqual(remaining.stowed, ["mace", "dagger-plus-1"]);
});

test("each find keeps its own value and identity while story property and town supplies stay protected", () => {
  const treasure = [
    "yard/relic",
    "well-of-the-hollow-moon/hollow-moon",
    "yard/gem",
    "cave/gem",
  ].map((id, i) => ({
    id,
    name: "Ruby",
    description: "Red stone.",
    value: (i + 1) * 100,
  }));
  const hero = {
    ...sheet,
    treasure,
    finds: treasure.map((t) => t.id),
    magicItems: [
      { id: "town:1", potion: "potion-of-healing" },
      { id: "town:2", potion: "potion-of-healing" },
      { id: "town:3", scroll: "cure-wounds" },
    ],
  };
  const held = marketHoldings(hero, marketOffers(hero, town));
  const gems = held.filter((row) => row.group === "Treasure");
  for (const gem of gems.slice(0, 2)) {
    assert.match(gem.reason, /story/i);
    assert.equal(gem.price, undefined);
    assert.throws(() => makeMarketTrade(hero, town, gem.id, "2 gp"), /changed/);
  }
  assert.deepEqual(
    gems.slice(2).map((gem) => gem.price),
    ["3 gp", "4 gp"],
  );
  const sold = makeMarketTrade(hero, town, "trade:cave/gem", "4 gp");
  assert.deepEqual(sold.treasure, treasure.slice(0, 3));
  assert.deepEqual(sold.finds, hero.finds);
  const supplies = held.filter((row) => row.group === "Town supplies");
  assert.deepEqual(
    supplies.map((row) => row.count),
    [2, 1],
  );
  assert.match(supplies[0].reason, /potion/i);
  assert.match(supplies[1].reason, /scroll/i);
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

test("town moves one copy at a time and keeps a weapon in hand", () => {
  const hero = {
    ...sheet,
    equipment: ["leather", "dagger"],
    stowed: ["dagger", "dagger", "shortbow", "shield"],
    ammunition: { arrows: 7, bolts: 0 },
  };
  assert.throws(() => changeTownGear(hero, "unequip", "dagger"), /no weapon/);
  assert.throws(() => changeTownGear(hero, "equip", "shortbow"), /light/);
  assert.throws(() => changeTownGear(hero, "wield", "shield"), /Invalid/);
  assert.throws(() => changeTownGear(hero, "wield", "longbow"), /don't carry/);
  const paired = changeTownGear(hero, "equip", "dagger");
  assert.deepEqual(paired.equipment, ["leather", "dagger", "dagger"]);
  assert.deepEqual(paired.stowed, ["dagger", "shortbow", "shield"]);
  assert.throws(
    () => changeTownGear(paired, "equip", "dagger"),
    /hands are full/,
  );
  assert.throws(
    () => changeTownGear(paired, "equip", "shield"),
    /hands are full/,
  );
  assert.deepEqual(
    changeTownGear(paired, "unequip", "dagger").equipment,
    hero.equipment,
  );
  const bow = changeTownGear(paired, "wield", "shortbow");
  assert.deepEqual(bow.equipment, ["leather", "shortbow"]);
  assert.deepEqual(bow.stowed, ["dagger", "shield", "dagger", "dagger"]);
  assert.deepEqual(bow.ammunition, { arrows: 7, bolts: 0 });
  const guarded = changeTownGear(hero, "equip", "shield");
  assert.throws(
    () => changeTownGear(guarded, "wield", "shortbow"),
    /needs both hands/,
  );
});

test("a shield preview explains occupied hands and the cost of lacking training", async () => {
  const vex = JSON.parse(
    await readFile("tests/fixtures/libraries/level-2-vex.json", "utf8"),
  ).characters[0].sheet;
  vex.stowed.push("shield");
  const inspect = (hero) =>
    marketHoldings(hero, marketOffers(hero, town)).find(
      (row) => row.id === "sell:shield",
    ).gear[0];
  const blocked = inspect(vex);
  assert.match(blocked.reason, /unequip the dagger/);
  assert.ok(blocked.comparison.current.details.includes("Shortsword + Dagger"));
  assert.equal(blocked.comparison.proposed, undefined);
  const allowed = inspect({ ...vex, equipment: ["leather", "shortsword"] });
  assert.match(
    allowed.comparison.proposed.details[0],
    /shield adds no AC \(untrained\)/,
  );
  assert.equal(allowed.reason, undefined);
});

test("only the owner between adventures can change a found shield, once per revision", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "town-gear-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const libraryPath = join(dir, "characters.json");
  const data = JSON.parse(
    await readFile("tests/fixtures/libraries/level-2-ada.json", "utf8"),
  );
  const ada = data.characters[0].sheet;
  ada.stowed = ["shield-plus-1"];
  ada.finds = ["finds-yard/shield"];
  const bea = { ...ada, name: "Bea", id: "b".repeat(32), stowed: [] };
  data.characters.push({ sheet: bea, revision: 1 });
  const away = { ...ada, name: "Cy", id: "c".repeat(32) };
  const defeated = { ...ada, name: "Dee", id: "d".repeat(32), hp: 0 };
  data.sessionsStarted = 1;
  data.characters.push(
    {
      sheet: away,
      revision: 2,
      session: { id: "1".repeat(32), adventureId: potionCellar.id },
    },
    { sheet: defeated, revision: 2, defeated: true },
  );
  await writeFile(libraryPath, JSON.stringify(data));
  const server = await startFifthBrowserServer({
    libraryPath,
    seed: 0,
    adventures: [potionCellar],
  });
  t.after(() => server.close());
  const gear = async (changes = {}) => {
    const response = await fetch(server.url + "/api/5e/characters/gear", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: server.url },
      body: JSON.stringify({
        characterId: ada.id,
        revision: data.revision,
        action: "equip",
        item: "shield-plus-1",
        ...changes,
      }),
    });
    return response.json();
  };
  for (const forged of [
    { sheet: ada },
    { armorClass: 100 },
    { action: "sell" },
    { item: ["shield-plus-1"] },
    { item: "shield" },
    { characterId: bea.id },
  ]) {
    assert.ok((await gear(forged)).error, JSON.stringify(forged));
  }
  const read = async () => JSON.parse(await readFile(libraryPath, "utf8"));
  assert.match((await gear({ characterId: away.id })).error, /on an adventure/);
  assert.match((await gear({ characterId: defeated.id })).error, /defeated/);
  assert.deepEqual(await read(), data);
  const equipped = await gear();
  assert.equal(equipped.error, undefined);
  assert.match((await gear()).error, /stale/);
  const saved = await read();
  assert.deepEqual(saved.characters[0].sheet, {
    ...ada,
    equipment: ["leather", "shield-plus-1", "mace"],
    stowed: [],
  });
  assert.deepEqual(saved.characters[1], data.characters[1]);
  const stowed = await gear({ action: "unequip", revision: equipped.revision });
  assert.equal(stowed.error, undefined);
  assert.deepEqual((await read()).characters[0].sheet, ada);
});

test("the armourer quotes future stock but refuses early and cross-character confirmation", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "armourer-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const libraryPath = join(dir, "characters.json");
  const data = JSON.parse(
    await readFile("tests/fixtures/libraries/level-2-ada.json", "utf8"),
  );
  const ada = data.characters[0].sheet;
  ada.purse = 5100;
  const bea = {
    ...ada,
    name: "Bea",
    id: "b".repeat(32),
    level: 1,
    xp: 0,
    hp: 12,
  };
  data.characters.push({ sheet: bea, revision: 1 });
  await writeFile(libraryPath, JSON.stringify(data));
  const server = await startFifthBrowserServer({
    libraryPath,
    seed: 0,
    adventures: [potionCellar],
  });
  t.after(() => server.close());
  async function post(path, body) {
    const response = await fetch(server.url + "/api/5e/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: server.url },
      body: JSON.stringify(body),
    });
    return response.json();
  }
  const market = (hero, confirmation) =>
    post("characters/market", {
      characterId: hero.id,
      revision: data.revision,
      ...confirmation,
    });
  const early = await market(bea);
  assert.equal(early.error, undefined);
  const ready = await market(ada);
  for (const [offer, price] of [
    ["buy:longsword", "15 gp"],
    ["buy:greatsword", "50 gp"],
    ["buy:longbow", "50 gp"],
    ["buy:longbow+arrows", "51 gp"],
    ["buy:scroll-guiding-bolt", "50 gp"],
  ]) {
    const later = early.offers.find((o) => o.id === offer);
    assert.equal(later?.price, price, offer);
    assert.match(later.reason, /level 2/);
    assert.match(
      (await market(bea, { terms: early.terms, offer, price })).error,
      /level 2/,
    );
    const now = ready.offers.find((o) => o.id === offer);
    assert.equal(now.price, price);
    if (offer.includes("scroll")) {
      assert.match(now.reason, /spell list/);
    } else {
      assert.equal(now.reason, undefined);
    }
  }
  const trade = {
    terms: ready.terms,
    offer: "buy:longbow+arrows",
    price: "51 gp",
  };
  assert.match(
    (await market(bea, { ...trade, offer: "buy:shield", price: "10 gp" }))
      .error,
    /terms changed/,
  );
  assert.match(
    (await market(ada, { ...trade, price: "50 gp" })).error,
    /offer has changed/,
  );
  assert.match(
    (
      await market(ada, {
        ...trade,
        offer: "buy:scroll-guiding-bolt",
        price: "50 gp",
      })
    ).error,
    /spell list/,
  );
  for (const [id, value] of [
    ["merchantPrices", 0.5],
    ["merchantBuyBack", 25],
    ["carryingCapacity", 5],
  ]) {
    await post("settings", { id, value });
    assert.match((await market(ada, trade)).error, /terms changed/);
    if (id === "merchantPrices") {
      assert.equal(
        (await market(bea)).offers.find((o) => o.id === trade.offer).price,
        "25 gp 5 sp",
      );
    }
    await post("settings", { id, value: DEFAULT_SETTINGS[id] });
  }
  assert.deepEqual(JSON.parse(await readFile(libraryPath, "utf8")), data);
  await market(ada, trade);
  assert.match((await market(ada, trade)).error, /stale/);
  const { characters } = JSON.parse(await readFile(libraryPath, "utf8"));
  assert.deepEqual(characters[0].sheet, {
    ...ada,
    purse: 0,
    stowed: ["longbow"],
    ammunition: { arrows: 20, bolts: 0 },
  });
  assert.deepEqual(characters[1].sheet, bea);
});
