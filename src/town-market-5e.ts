import {
  attunement,
  characterCarrying,
  CLASSES,
  OFFERED_CLASS_IDS,
  classOf,
  isRetiredQuestItem,
  packWeight,
  spellbookOf,
  MAX_AMMUNITION,
  toolProficiency,
  trainingOf,
  validateCharacter,
  type CharacterSheet,
} from "./character-5e.js";
import {
  TREASURE_WEIGHT,
  POTION_WEIGHT,
  magicOf,
  AMMUNITION_BUNDLE,
  adjustedPrice,
  ammunitionHeld,
  ammunitionCount,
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
  untrainedArmour,
  type AmmunitionId,
  type CatalogueId,
  type ToolId,
} from "./equipment-5e.js";
import { POTIONS } from "./treasure-5e.js";
import {
  gearArt,
  magicItemArt,
  marketArt,
  treasureArt,
} from "./market-art-5e.js";
import {
  copyCost,
  heldItemName,
  type HeldMagicItem,
  heldItemText,
  MAX_TOWN_ITEMS,
  nextTownItemId,
  scrollCasting,
  scrollValue,
  supplyKey,
  TOWN_POTIONS,
  TOWN_SCROLLS,
} from "./magic-items-5e.js";
import { SPELLS, usableWhileExploring } from "./spells-5e.js";
import { itemStats, marketComparison } from "./item-stats-5e.js";
import { townGearActions } from "./town-gear-5e.js";
import type { GameSettings } from "./settings-5e.js";

type Bundle = readonly [CatalogueId, ...CatalogueId[]];
// Town has its own unlocks, independent of adventure and starting kit tiers.
function stock(
  level: number,
  groups: Readonly<Record<string, readonly Bundle[]>>,
) {
  return Object.entries(groups).flatMap(([group, items]) =>
    items.map((ids) => ({ group, ids, level })),
  );
}

const purchases = [
  ...stock(1, {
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
  }),
  ...stock(2, {
    "Ranged weapons": [["longbow", "arrows"], ["longbow"]],
    "Melee weapons": [["longsword"], ["greatsword"]],
  }),
  ...stock(3, {
    "Armour and shields": [["studded-leather"], ["chain-mail"]],
  }),
  ...stock(4, {
    "Armour and shields": [["breastplate"]],
  }),
  ...stock(5, {
    "Armour and shields": [["plate"]],
  }),
];

export type Market = Readonly<{
  settings: GameSettings;
  questItems: ReadonlySet<string>;
}>;

const supplyStock = [...TOWN_POTIONS, ...TOWN_SCROLLS];

function supplyNote(
  sheet: CharacterSheet,
  item: HeldMagicItem,
  price?: number,
) {
  const { scroll } = item;
  if (!scroll) {
    return (
      "Any class can use this potion on an adventure. " + heldItemText(item)
    );
  }
  const readers = OFFERED_CLASS_IDS.map((id) => CLASSES[id]).filter((reader) =>
    reader.spellcasting?.list.includes(scroll),
  );
  const spell = SPELLS[scroll];
  const time = {
    action: "an action",
    "bonus-action": "a bonus action",
    minutes: "10 minutes",
    reaction: "a reaction",
  }[spell.castingTime];
  const when =
    spell.castingTime === "minutes"
      ? "while exploring only"
      : usableWhileExploring(spell.effect)
        ? "while exploring or in a fight"
        : "in a fight only";
  const roll =
    spell.effect.kind === "attack" || spell.effect.kind === "spectral-weapon"
      ? " Spell attack +" + scrollCasting(scroll).attackBonus + "."
      : spell.effect.kind === "save" || spell.effect.kind === "guardians"
        ? " Spell save DC " + scrollCasting(scroll).saveDc + "."
        : "";
  const armour = untrainedArmour(
    sheet.equipment,
    trainingOf(classOf(sheet), sheet.divineOrder).armourTraining,
  );
  const warning = armour
    ? ` You can't cast spells from scrolls until you remove your ${armour.toLowerCase()} (untrained).`
    : "";
  const note =
    readers.map((reader) => reader.name).join(" or ") +
    " · Level " +
    spell.level +
    " spell. Read once " +
    when +
    ". Takes " +
    time +
    " with no slot or preparation." +
    roll +
    warning;
  const book = spellbookOf(sheet);
  if (!book || !readers.includes(classOf(sheet))) {
    return note;
  }
  if (book.includes(scroll)) {
    return note + " This spell is already in your spellbook.";
  }
  const cost = copyCost(scroll);
  const total = (price ?? 0) + cost;
  const shortfall =
    sheet.purse < total
      ? ` You need ${formatCoins(total - sheet.purse)} more ${price === undefined ? "to copy it" : "to do both"}.`
      : "";
  const budget =
    price === undefined ? "" : " more (" + formatCoins(total) + " total)";
  return (
    note +
    ` You can copy it into your spellbook for ${formatCoins(cost)}${budget}. Copy and prepare separately on your sheet. Copying uses up the scroll.` +
    shortfall
  );
}

// Generate the very same exchanges at preview and inside the library write.
// The browser receives only the quote, never a sheet to submit back.
function exchanges(sheet: CharacterSheet, { settings, questItems }: Market) {
  const { merchantPrices, merchantBuyBack, carryingCapacity } = settings;
  const carried = characterCarrying(sheet, carryingCapacity);
  const burden = {
    capacity: carried.capacity ?? Infinity,
    other: packWeight(sheet),
  };
  const locked = (level: number) =>
    sheet.level < level ? "Available from level " + level + "." : undefined;
  const shortfall = (price: number) =>
    sheet.purse < price
      ? "You need " + formatCoins(price - sheet.purse) + " more."
      : undefined;
  const offers = purchases.map(({ group, ids, level }) => {
    const price = ids.reduce(
      (sum, id) => sum + merchantPrice(id, merchantPrices),
      0,
    );
    const name = ids.map(itemName).join(" + ");
    const offer = {
      kind: "stock" as const,
      id: "buy:" + ids.join("+"),
      group,
      level,
      name,
      price,
      ids,
      weight: ids.reduce((sum, id) => sum + itemWeight(id), 0),
    };
    const reason = [locked(level), shortfall(price)].filter(Boolean).join(" ");
    if (reason) {
      return { ...offer, reason };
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
            kind: "sale" as const,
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
      kind: "sale" as const,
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
  const supplies = supplyStock.map(({ level, ...supply }) => {
    const item = { id: itemId ?? "", ...supply };
    const potion = "potion" in supply ? POTIONS[supply.potion] : undefined;
    const value =
      "scroll" in supply
        ? scrollValue(supply.scroll)
        : POTIONS[supply.potion].value;
    const price = adjustedPrice(value, merchantPrices);
    const key = supplyKey(item);
    const offer = {
      kind: "stock" as const,
      id: "buy:" + key,
      group: potion ? "Healing supplies" : "Spell scrolls",
      art: marketArt(key),
      level,
      name: heldItemName(item),
      price,
      weight: potion?.weight ?? 0,
      note: supplyNote(sheet, item, price),
      scroll: "scroll" in supply ? supply.scroll : undefined,
    };
    const reader = classOf(sheet);
    const restrictions = [
      locked(level),
      "scroll" in supply && !reader.spellcasting?.list.includes(supply.scroll)
        ? SPELLS[supply.scroll].name +
          " is not on the " +
          reader.name +
          " spell list."
        : undefined,
      shortfall(price),
    ].filter(Boolean);
    if (!itemId || restrictions.length) {
      if (!itemId) {
        restrictions.push(
          `You hold the maximum of ${MAX_TOWN_ITEMS.toLocaleString("en-US")} town supplies. Use a town supply before buying another.`,
        );
      }
      return { ...offer, reason: restrictions.join(" ") };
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

function toolNote(sheet: CharacterSheet, id: ToolId) {
  const bonus = toolProficiency(sheet, id);
  const training = bonus
    ? `You are proficient. Add +${bonus} to tool checks.`
    : "You are not proficient. You can still attempt tool checks without a proficiency bonus.";
  return (
    "Use outside fights to pick locks or disarm traps where offered. " +
    training
  );
}

function shotsOnHand(sheet: CharacterSheet, ammo: AmmunitionId) {
  const held = sheet.ammunition[ammo];
  return held
    ? ammunitionCount(ammo, held) + " on hand."
    : `You have no ${ammo} to fire it.`;
}

function purchaseNote(ids: Bundle, sheet: CharacterSheet) {
  const id = ids[0];
  if (isToolId(id)) {
    return toolNote(sheet, id);
  }
  const ammo = isWeaponId(id)
    ? WEAPONS[id].ammunition
    : isAmmunitionId(id)
      ? id
      : undefined;
  if (ammo && !ids.includes(ammo)) {
    return `Stowed on purchase. No ${ammo} included. ${shotsOnHand(sheet, ammo)} Choose the bundle or buy ammunition separately.`;
  }
  const note = isAmmunitionId(id)
    ? "Ammunition goes into your pack."
    : "Gear is stowed until equipped.";
  if (!ammo) {
    return note;
  }
  const held = sheet.ammunition[ammo];
  return (
    note +
    " " +
    ammunitionCount(ammo, held) +
    " now, " +
    ammunitionCount(ammo, held + AMMUNITION_BUNDLE) +
    " after purchase."
  );
}

export function marketOffers(sheet: CharacterSheet, market: Market) {
  return exchanges(sheet, market).map((offer) => {
    const after = "after" in offer ? offer.after : undefined;
    return {
      id: offer.id,
      kind: offer.kind,
      group: offer.group,
      name: offer.name,
      price: formatCoins(offer.price),
      ...(offer.kind === "stock" ? { level: offer.level } : {}),
      ...("ids" in offer
        ? {
            item: offer.ids[0],
            art: marketArt(...offer.ids),
            stats: itemStats(offer.ids[0], sheet, { compare: false }),
            comparison: marketComparison(offer.ids[0], sheet),
            weight: offer.weight,
            note: purchaseNote(offer.ids, sheet),
          }
        : {}),
      ...("note" in offer
        ? {
            note: offer.note,
            weight: offer.weight,
            scroll: offer.scroll,
            art: offer.art,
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

export const HOLDING_LABELS = {
  equipped: "Equipped",
  stowed: "Stowed",
  ammunition: "Ammunition",
  treasure: "Treasure",
  supplies: "Town supplies",
  magic: "Magic items",
};

function holding(state: keyof typeof HOLDING_LABELS) {
  return { kind: "holding" as const, state, group: HOLDING_LABELS[state] };
}

/** Quote a possession only when the same exchange is available for settlement. */
export function marketHoldings(
  sheet: CharacterSheet,
  offers: ReturnType<typeof marketOffers>,
) {
  const sales = new Map(offers.map((offer) => [offer.id, offer]));
  function gear(
    item: CatalogueId,
    count: number,
    state: "equipped" | "stowed" | "ammunition",
  ) {
    const equipped = state === "equipped";
    const id = (equipped ? "equipped:" : "sell:") + item;
    const ammo = isAmmunitionId(item);
    const required = isWeaponId(item) ? WEAPONS[item].ammunition : undefined;
    const sale = sales.get(id);
    return {
      ...sale,
      id,
      item,
      art: gearArt(item),
      count,
      ...holding(state),
      name: ammo ? ammunitionCount(item, count) : itemName(item),
      quantity: ammo ? AMMUNITION_BUNDLE : 1,
      note: isToolId(item)
        ? toolNote(sheet, item)
        : ammo
          ? itemWeight(item) + " lb per bundle of " + AMMUNITION_BUNDLE + "."
          : required
            ? shotsOnHand(sheet, required)
            : "",
      stats: itemStats(item, sheet, { compare: false }),
      gear: townGearActions(sheet, item, equipped),
      reason: sale
        ? undefined
        : equipped && !magicOf(item)
          ? "Equipped. Stow this item before selling it."
          : sellItem(sheet, item).refusal?.reason,
    };
  }
  function copies(
    items: CharacterSheet["equipment"],
    state: "equipped" | "stowed",
  ) {
    return Array.from(new Set(items), (id) =>
      gear(id, items.filter((item) => item === id).length, state),
    );
  }
  const attuned = attunement(sheet);
  const magic = new Map<string, { item: HeldMagicItem; count: number }>();
  for (const item of sheet.magicItems) {
    const key =
      item.id.startsWith("town:") && (item.potion || item.scroll)
        ? "town:" + supplyKey(item)
        : item.id;
    const stack = magic.get(key);
    if (stack) {
      stack.count++;
    } else {
      magic.set(key, { item, count: 1 });
    }
  }
  return [
    ...copies(sheet.equipment, "equipped"),
    ...copies(sheet.stowed, "stowed"),
    ...ammunitionHeld(sheet.ammunition).map(({ id, count }) =>
      gear(id, count, "ammunition"),
    ),
    ...sheet.treasure.map((t) => {
      const id = "trade:" + t.id;
      const sale = sales.get(id);
      return {
        ...sale,
        id,
        name: t.name,
        ...holding("treasure"),
        count: 1,
        quantity: 1,
        source: t.id,
        art: treasureArt(t.id),
        note: t.description + " " + TREASURE_WEIGHT + " lb.",
        reason: sale ? undefined : "Story property. This find cannot be sold.",
      };
    }),
    ...Array.from(magic, ([key, { item, count }]) => ({
      id: "magic:" + key,
      count,
      ...holding(item.id.startsWith("town:") ? "supplies" : "magic"),
      name: heldItemName(item),
      scroll: item.scroll,
      art: magicItemArt(item),
      note:
        (item.scroll || item.potion
          ? supplyNote(sheet, item)
          : heldItemText(item, attuned.get(item.id))) +
        " " +
        (item.potion ? POTION_WEIGHT : 0) +
        " lb.",
      reason: item.potion
        ? "The shopkeeper does not buy potions."
        : item.scroll
          ? "The shopkeeper does not buy scrolls."
          : "The shopkeeper does not buy magic items.",
    })),
  ];
}

export function makeMarketTrade(
  sheet: CharacterSheet,
  market: Market,
  id: string,
  price: string,
) {
  const offer = exchanges(sheet, market).find((o) => o.id === id);
  if (!offer || formatCoins(offer.price) !== price) {
    throw new Error("This offer has changed.");
  }
  if ("reason" in offer) {
    throw new Error(offer.reason);
  }
  return validateCharacter(offer.after);
}
