import {
  characterCarrying,
  MAX_AMMUNITION,
  validateCharacter,
  type CharacterSheet,
} from "./character-5e.js";
import {
  AMMUNITION_BUNDLE,
  isAmmunitionId,
  buyItem,
  sellItem,
  formatCoins,
  itemName,
  itemWeight,
  merchantPrice,
  resalePrice,
  TREASURE_WEIGHT,
  type CatalogueId,
} from "./equipment-5e.js";
import { itemStats } from "./item-stats-5e.js";
import type { GameSettings } from "./settings-5e.js";

const stock: readonly CatalogueId[][] = [
  ["shortbow", "arrows"],
  ["shortbow"],
  ["arrows"],
  ["bolts"],
  ["shield"],
  ["chain-shirt"],
  ["leather"],
  ["thieves-tools"],
];

export type Market = Readonly<{
  settings: GameSettings;
  questItems: ReadonlySet<string>;
}>;

// Generate the very same exchanges at preview and inside the library write.
// The browser receives only the quote, never a sheet to submit back.
function exchanges(sheet: CharacterSheet, { settings, questItems }: Market) {
  const { merchantPrices, merchantBuyBack, carryingCapacity } = settings;
  const burden = {
    capacity: characterCarrying(sheet, carryingCapacity).capacity ?? Infinity,
    other: sheet.treasure.length * TREASURE_WEIGHT,
  };
  const offers = stock.map((ids) => {
    const price = ids.reduce(
      (sum, id) => sum + merchantPrice(id, merchantPrices),
      0,
    );
    const name = ids.map(itemName).join(" + ");
    const offer = {
      id: "buy:" + ids.join("+"),
      name,
      price,
      gear: ids[0],
      weight: ids.reduce((sum, id) => sum + itemWeight(id), 0),
    };
    if (sheet.purse < price) {
      return {
        ...offer,
        reason: "You need " + formatCoins(price - sheet.purse) + " more.",
      };
    }
    let after = sheet;
    for (const id of ids) {
      if (
        isAmmunitionId(id) &&
        after.ammunition[id] + AMMUNITION_BUNDLE > MAX_AMMUNITION
      ) {
        return {
          ...offer,
          reason:
            "You cannot keep more than " + MAX_AMMUNITION + " " + id + ".",
        };
      }
      const trade = buyItem(
        after,
        id,
        burden,
        merchantPrice(id, merchantPrices),
      );
      if (trade.refusal) {
        return { ...offer, reason: trade.refusal.reason };
      }
      after = { ...after, ...trade.holding };
    }
    return { ...offer, after };
  });
  const gear = [
    ...new Set<CatalogueId>([...sheet.stowed, "arrows", "bolts"]),
  ].flatMap((id) => {
    const price = resalePrice(id, merchantBuyBack);
    const trade = sellItem(sheet, id, false, price);
    return trade.holding
      ? [
          {
            id: "sell:" + id,
            name: itemName(id),
            price,
            after: { ...sheet, ...trade.holding },
          },
        ]
      : [];
  });
  const goods = sheet.treasure
    .filter((t) => !questItems.has(t.id))
    .map((t) => ({
      id: "trade:" + t.id,
      name: t.name,
      price: t.value,
      after: {
        ...sheet,
        treasure: sheet.treasure.filter((item) => item.id !== t.id),
        purse: sheet.purse + t.value,
      },
    }));
  return [...offers, ...goods, ...gear];
}

export function marketOffers(sheet: CharacterSheet, market: Market) {
  return exchanges(sheet, market).map((offer) => {
    const after = "after" in offer ? offer.after : undefined;
    return {
      id: offer.id,
      name: offer.name,
      price: formatCoins(offer.price),
      ...("gear" in offer && offer.gear
        ? { stats: itemStats(offer.gear, sheet), weight: offer.weight }
        : {}),
      ...("reason" in offer ? { reason: offer.reason } : {}),
      ...(after
        ? {
            purse: formatCoins(after.purse),
            carrying: characterCarrying(
              after,
              market.settings.carryingCapacity,
            ),
          }
        : {}),
    };
  });
}

export function makeMarketTrade(
  sheet: CharacterSheet,
  market: Market,
  id: string,
  price: string,
) {
  const offer = exchanges(sheet, market).find((o) => o.id === id);
  if (!offer || formatCoins(offer.price) !== price) {
    throw new Error("This offer has changed. Reopen the market.");
  }
  if ("reason" in offer) {
    throw new Error(offer.reason);
  }
  return validateCharacter(offer.after);
}
