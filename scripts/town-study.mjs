// Standalone experiment for #694. No library writes or gate verdicts.
import {
  inDefaultCareer,
  loadBuiltInFifthAdventures,
  orderFifthAdventures,
} from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  gateLevelChoice,
  percentileCharacters,
  playAdventure,
} from "../dist/balance-5e.js";
import {
  applyLevelChoice,
  characterCarrying,
  pendingLevelChoice,
  settleCharacter,
  withOwedChoices,
  validateCharacter,
} from "../dist/character-5e.js";
import {
  buyItem,
  merchantPrice,
  salePrice,
  sellItem,
} from "../dist/equipment-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";

import { marketOffers, makeMarketTrade } from "../dist/town-market-5e.js";

const modules = orderFifthAdventures(
  await loadBuiltInFifthAdventures(),
  inDefaultCareer,
);
const sum = (items, value) =>
  items.reduce((total, item) => total + value(item), 0);
const cases = {
  default: {},
  poor: { treasureFound: 50 },
  rich: { treasureFound: 150 },
  cheap: { merchantPrices: 0.5 },
  dear: { merchantPrices: 2 },
  low: { merchantBuyBack: 25 },
  high: { merchantBuyBack: 100 },
};

// #695 comparison. Leave the original paper economy available for #694.
const townSaver = process.argv.includes("--town-saver");
const questItems = new Set(
  modules.flatMap((a) =>
    a.rooms.flatMap((room) =>
      room.items
        .filter((item) => item.kind === "treasure" && item.sets)
        .map((item) => a.id + "/" + item.id),
    ),
  ),
);
function visitTown(sheet, settings) {
  const rules = { settings, questItems };
  const held = new Set(sheet.equipment);
  const ids = sheet.treasure.map((t) => "trade:" + t.id);
  for (const id of sheet.stowed) {
    if (held.has(id)) {
      ids.push("sell:" + id);
    }
    held.add(id);
  }
  for (const id of ids) {
    const offer = marketOffers(sheet, rules).find((o) => o.id === id);
    if (offer && !offer.reason) {
      sheet = makeMarketTrade(sheet, rules, id, offer.price);
    }
  }
  return { sheet, spent: 0 };
}

function market(sheet, policy, settings) {
  if (townSaver) {
    return visitTown(sheet, settings);
  }
  sheet = {
    ...sheet,
    purse: sheet.purse + sum(sheet.treasure, (t) => t.value),
    treasure: [],
  };
  // Keep unique equipment. Sell only spare ordinary copies.
  const held = new Set(sheet.equipment);
  for (const id of sheet.stowed) {
    if (held.has(id)) {
      const trade = sellItem(
        sheet,
        id,
        false,
        salePrice(id, settings.merchantBuyBack),
      );
      if (trade.holding) {
        sheet = { ...sheet, ...trade.holding };
      }
    }
    held.add(id);
  }
  const receipts = sheet.purse;
  if (policy === "buyer" && sheet.purse >= 500) {
    sheet = { ...sheet, purse: sheet.purse - 500 };
  }
  if (policy === "upgrader" && !held.has("shortbow")) {
    const burden = {
      capacity: characterCarrying(sheet).capacity,
      other: sheet.treasure.length,
    };
    const bow = buyItem(
      sheet,
      "shortbow",
      burden,
      merchantPrice("shortbow", settings.merchantPrices),
    );
    if (bow.holding) {
      const arrows = buyItem(
        bow.holding,
        "arrows",
        burden,
        merchantPrice("arrows", settings.merchantPrices),
      );
      if (arrows.holding) {
        sheet = { ...sheet, ...arrows.holding };
      }
    }
  }
  return { sheet: validateCharacter(sheet), spent: receipts - sheet.purse };
}

function career(start, seed, policy, settings) {
  let sheet = start;
  const steps = [];
  for (const adventure of modules) {
    if (sheet.level < adventure.recommendedLevels.min) {
      continue;
    }
    if (pendingLevelChoice(sheet)) {
      sheet = applyLevelChoice(sheet, gateLevelChoice(sheet));
    }
    sheet = withOwedChoices(sheet);
    const heldValue = sum(sheet.treasure, (t) => t.value);
    const before = sheet.purse;
    const visit =
      policy === "baseline"
        ? { sheet, spent: 0 }
        : market(sheet, policy, settings);
    sheet = visit.sheet;
    const entry = sheet.purse;
    const style = policy === "explorer" ? "direct" : "cautious";
    const run = playAdventure(
      createFifthRuntime(adventure, sheet, {}, settings),
      style,
      seed,
    );
    const step = {
      id: adventure.id,
      entry,
      spent: visit.spent,
      heldValue,
      resale:
        entry +
        visit.spent -
        before -
        heldValue +
        sum(sheet.treasure, (t) => t.value),
      outcome: run.outcome,
      ending: run.endingId,
    };
    steps.push(step);
    if (!run.settlement) {
      break;
    }
    sheet = settleCharacter(sheet, run.settlement);
    const cash = sum(run.settlement.coin, (c) => c.copper);
    const goods = sum(run.settlement.finds, (t) => t.value);
    Object.assign(step, {
      cash,
      goods,
      used: entry + cash - sheet.purse,
      exit: sheet.purse,
    });
  }
  return { seed, steps };
}

for (const classId of ["fighter", "rogue", "cleric", "wizard"]) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [50] });
  const start = characterAtLevel(dice, 1, undefined, false, undefined, classId);
  for (const [scenario, changes] of Object.entries(cases)) {
    const policies =
      scenario === "default"
        ? ["baseline", "saver", "explorer", "buyer", "upgrader"]
        : ["upgrader"];
    if (townSaver && scenario !== "default") {
      continue;
    }
    for (const policy of townSaver ? ["town-saver"] : policies) {
      const runs = Array.from({ length: 20 }, (_, seed) =>
        career(start, seed, policy, { ...DEFAULT_SETTINGS, ...changes }),
      );
      console.log(JSON.stringify({ classId, scenario, policy, runs }));
    }
  }
}
