import {
  characterCarrying,
  classOf,
  isRetiredQuestItem,
  packWeight,
  MAX_AMMUNITION,
  toolProficiency,
  validateCharacter,
  type CharacterSheet,
} from "./character-5e.js";
import {
  AMMUNITION_BUNDLE,
  adjustedPrice,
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
  tooHeavyReason,
  type CatalogueId,
} from "./equipment-5e.js";
import { POTIONS } from "./treasure-5e.js";
import {
  heldItemName,
  heldItemText,
  nextTownItemId,
  scrollValue,
  TOWN_SCROLLS,
} from "./magic-items-5e.js";
import { SPELLS } from "./spells-5e.js";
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
  const carried = characterCarrying(sheet, carryingCapacity);
  const burden = {
    capacity: carried.capacity ?? Infinity,
    other: packWeight(sheet),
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
    .filter((t) => !questItems.has(t.id) && !isRetiredQuestItem(t.id))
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
  const itemId = nextTownItemId(sheet.magicItems);
  const supplies = [
    { potion: "potion-of-healing" } as const,
    ...TOWN_SCROLLS.map((scroll) => ({ scroll })),
  ].map((supply) => {
    const item = { id: itemId ?? "", ...supply };
    const potion = "potion" in supply ? POTIONS[supply.potion] : undefined;
    const value =
      "scroll" in supply
        ? scrollValue(supply.scroll)
        : POTIONS[supply.potion].value;
    const price = adjustedPrice(value, merchantPrices);
    const offer = {
      id:
        "buy:" +
        ("scroll" in supply ? "scroll-" + supply.scroll : supply.potion),
      group: potion ? "Healing supplies" : "Spell scrolls",
      name: heldItemName(item),
      price,
      weight: potion?.weight ?? 0,
      note: heldItemText(item),
    };
    const reader = classOf(sheet);
    if (
      "scroll" in supply &&
      !reader.spellcasting?.list.includes(supply.scroll)
    ) {
      return {
        ...offer,
        reason:
          SPELLS[supply.scroll].name +
          " is not on the " +
          reader.name +
          " spell list.",
      };
    }
    if (sheet.purse < price) {
      return {
        ...offer,
        reason: "You need " + formatCoins(price - sheet.purse) + " more.",
      };
    }
    if (!itemId) {
      return { ...offer, reason: "Use a town supply before buying another." };
    }
    const after = {
      ...sheet,
      purse: sheet.purse - price,
      magicItems: [...sheet.magicItems, item],
    };
    if (characterCarrying(after, carryingCapacity).weight > burden.capacity) {
      return {
        ...offer,
        reason: tooHeavyReason(
          offer.name,
          offer.weight,
          carried.weight,
          burden.capacity,
          "sell or drop something first",
        ),
      };
    }
    return { ...offer, after };
  });
  return [...offers, ...supplies, ...goods, ...gear];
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
      ...("note" in offer ? { note: offer.note, weight: offer.weight } : {}),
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
