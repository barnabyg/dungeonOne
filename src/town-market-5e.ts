import {
  characterCarrying,
  MAX_AMMUNITION,
  toolProficiency,
  validateCharacter,
  type CharacterSheet,
} from "./character-5e.js";
import {
  AMMUNITION_BUNDLE,
  isAmmunitionId,
  isToolId,
  isWeaponId,
  WEAPONS,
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

type Bundle = readonly [CatalogueId, ...CatalogueId[]];
const stock: Readonly<Record<string, readonly Bundle[]>> = {
  "Ranged weapons": [
    ["shortbow", "arrows"],
    ["shortbow"],
    ["light-crossbow", "bolts"],
    ["light-crossbow"],
  ],
  "Melee weapons": [
    ["club"],
    ["dagger"],
    ["mace"],
    ["quarterstaff"],
    ["shortsword"],
  ],
  Ammunition: [["arrows"], ["bolts"]],
  "Armour and shields": [["shield"], ["chain-shirt"], ["leather"]],
  Tools: [["thieves-tools"]],
};

const purchases = Object.entries(stock).flatMap(([group, items]) =>
  items.map((ids) => ({ group, ids })),
);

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
  const offers = purchases.map(({ group, ids }) => {
    const price = ids.reduce(
      (sum, id) => sum + merchantPrice(id, merchantPrices),
      0,
    );
    const name = ids.map(itemName).join(" + ");
    const offer = {
      id: "buy:" + ids.join("+"),
      group,
      name,
      price,
      ids,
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
            group: "Sell carried gear",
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
      group: "Sell valuables",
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

function purchaseNote(ids: Bundle, sheet: CharacterSheet) {
  const id = ids[0];
  if (isToolId(id)) {
    const bonus = toolProficiency(sheet, id);
    return bonus
      ? `You are proficient. Add +${bonus} to tool checks.`
      : "You are not proficient. You can still attempt tool checks without a proficiency bonus.";
  }
  const ammo = isWeaponId(id) ? WEAPONS[id].ammunition : undefined;
  if (ammo && !ids.includes(ammo) && sheet.ammunition[ammo] === 0) {
    return `Stowed on purchase. You have no ${ammo} to fire it. Choose the bundle or buy ammunition separately.`;
  }
  return isAmmunitionId(id)
    ? "Ammunition goes into your pack."
    : "Gear is stowed until equipped.";
}

export function marketOffers(sheet: CharacterSheet, market: Market) {
  return exchanges(sheet, market).map((offer) => {
    const after = "after" in offer ? offer.after : undefined;
    return {
      id: offer.id,
      group: offer.group,
      name: offer.name,
      price: formatCoins(offer.price),
      ...("ids" in offer
        ? {
            stats: itemStats(offer.ids[0], sheet),
            weight: offer.weight,
            note: purchaseNote(offer.ids, sheet),
          }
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
