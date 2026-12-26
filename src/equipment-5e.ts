/**
 * Weapons and armour (SRD 5.2), the starting kits, and the one rules module
 * that derives armour class and attacks from what a character has equipped.
 *
 * Pure rules over data. Prices are in copper pieces and weights in pounds;
 * a character carries up to its Strength × 15 lb, coin included (#224). Each
 * item has an availability tier: starting kits use only common items, and
 * merchants and treasure are limited by tier. `docs/rules/gear.md` records
 * each abstraction and omission; this catalogue is the source of the numbers.
 *
 * Positions are not modelled, so masteries that need distance are omitted
 * (Slow), and a Strength requirement's speed penalty is recorded but has no
 * effect. Ranged weapons (#230) shoot arrows or bolts, counted one by one and
 * sold and found in bundles of 20; the encounter engine gives them
 * disadvantage from a fight's second round, when foes have closed. The
 * dagger's Thrown property stays deferred. Thieves' tools (#309) are carried,
 * never equipped: holding them is what lets a character pick a lock or
 * disarm a trap a module authors for them.
 */
import type { DamageType } from "./encounter-5e.js";

/** Availability tiers, from the easiest found to the hardest. */
export const TIERS = ["common", "uncommon", "rare"] as const;
export type Tier = (typeof TIERS)[number];

/** SRD 5.2 weapon mastery properties of the catalogue's weapons. */
export type MasteryName = "Graze" | "Nick" | "Sap" | "Slow" | "Topple" | "Vex";
/**
 * The masteries the game uses: Slow needs positions, and Topple (#340, the
 * quarterstaff's) waits for a class that masters a quarterstaff.
 */
export type UsedMastery = Exclude<MasteryName, "Slow" | "Topple">;

export type WeaponProperty =
  | "ammunition"
  | "finesse"
  | "heavy"
  | "light"
  | "loading"
  | "two-handed"
  | "versatile";

/** The damage types the catalogue's weapons deal. */
export type WeaponDamageType = Extract<
  DamageType,
  "bludgeoning" | "piercing" | "slashing"
>;

export type Dice = Readonly<{ dice: number; sides: number }>;

/** SRD 5.2 weapon categories; a class is proficient with some (#300). */
export type WeaponCategory = "simple" | "martial";

/**
 * Weapons a class is proficient with: a whole category, or the weapons of a
 * category that have any of `properties`, such as the Rogue's martial
 * weapons with Finesse or Light (#306).
 */
export type WeaponProficiency =
  | WeaponCategory
  | Readonly<{
      category: WeaponCategory;
      properties: readonly WeaponProperty[];
    }>;

/** Whether `proficiencies` cover the weapon `id`. */
export function proficientWith(
  proficiencies: readonly WeaponProficiency[],
  id: WeaponId,
): boolean {
  const weapon: WeaponData = WEAPONS[id];
  return proficiencies.some((proficiency) =>
    typeof proficiency === "string"
      ? proficiency === weapon.category
      : proficiency.category === weapon.category &&
        proficiency.properties.some((property) =>
          weapon.properties.includes(property),
        ),
  );
}

export type WeaponData = Readonly<{
  name: string;
  category: WeaponCategory;
  /** In copper pieces. */
  price: number;
  /** In pounds. */
  weight: number;
  damage: Dice;
  /** The damage held in two hands, for a versatile weapon. */
  versatile?: Dice;
  damageType: WeaponDamageType;
  properties: readonly WeaponProperty[];
  mastery: MasteryName;
  tier: Tier;
  /**
   * A ranged weapon's ammunition, each shot spending one; present exactly on
   * ranged weapons, which attack with Dexterity.
   */
  ammunition?: AmmunitionId;
  /** What makes it magic: present exactly on a +1 weapon (#345). */
  magic?: MagicItemData;
}>;

/** SRD 5.2 magic item rarities the catalogue holds (#345). */
export type Rarity = "uncommon";

/**
 * What makes a catalogue item a magic item (#345): the mundane item it is
 * made from, its bonus (to attack and damage rolls for a weapon, to AC for
 * armour or a shield), its rarity and whether it needs attunement: none
 * does, so any class may use it.
 */
export type MagicItemData = Readonly<{
  base: string;
  bonus: number;
  rarity: Rarity;
  attunement: false;
}>;

/**
 * What a magic item is worth, in copper, by rarity: SRD 5.2's magic item
 * values. No merchant buys or sells one, and a module's treasure budget
 * leaves it out (D10).
 */
export const MAGIC_ITEM_VALUES: Readonly<Record<Rarity, number>> = {
  uncommon: 40000,
};

/** The +1 version of a catalogue id: "shortsword-plus-1" (#345). */
export type PlusOne<Id extends string> = `${Id}-plus-1`;

/**
 * SRD 5.2's +1 Weapon, +1 Armor and +1 Shield (#345): the uncommon version
 * of each mundane item, named "+1 Shortsword" and worth an uncommon magic
 * item's value. Its tier is uncommon, or its mundane item's when rarer, so
 * it is found no earlier than either.
 */
function plusOne<Id extends string, Data extends WeaponData | ArmourData>(
  items: Readonly<Record<Id, Data>>,
): Record<PlusOne<Id>, Data> {
  return Object.fromEntries(
    (Object.entries(items) as [Id, Data][]).map(
      ([id, data]): [string, Data] => [
        `${id}-plus-1`,
        {
          ...data,
          name: `+1 ${data.name}`,
          price: MAGIC_ITEM_VALUES.uncommon,
          tier: data.tier === "common" ? "uncommon" : data.tier,
          magic: { base: id, bonus: 1, rarity: "uncommon", attunement: false },
        },
      ],
    ),
  ) as Record<PlusOne<Id>, Data>;
}

/**
 * SRD 5.2 ammunition, bought, sold and found in bundles of 20. Price and
 * weight are a bundle's; a character holds a count of each kind.
 */
export const AMMUNITION = {
  arrows: {
    name: "Arrows",
    price: 100,
    weight: 1,
    tier: "common",
  },
  bolts: {
    name: "Bolts",
    price: 100,
    weight: 1.5,
    tier: "common",
  },
} as const satisfies Record<
  string,
  Readonly<{ name: string; price: number; weight: number; tier: Tier }>
>;
export type AmmunitionId = keyof typeof AMMUNITION;
/** How many arrows or bolts a bundle holds (SRD 5.2). */
export const AMMUNITION_BUNDLE = 20;
/** The arrows and bolts a character holds, by count. */
export type Ammunition = Readonly<Record<AmmunitionId, number>>;
export const NO_AMMUNITION: Ammunition = { arrows: 0, bolts: 0 };

/**
 * SRD 5.2 melee weapons, then ranged weapons. Prices in copper: 1 sp = 10
 * cp, 1 gp = 100 cp.
 */
const MUNDANE_WEAPONS = {
  club: {
    name: "Club",
    category: "simple",
    price: 10,
    weight: 2,
    damage: { dice: 1, sides: 4 },
    damageType: "bludgeoning",
    properties: ["light"],
    mastery: "Slow",
    tier: "common",
  },
  dagger: {
    name: "Dagger",
    category: "simple",
    price: 200,
    weight: 1,
    damage: { dice: 1, sides: 4 },
    damageType: "piercing",
    properties: ["finesse", "light"],
    mastery: "Nick",
    tier: "common",
  },
  mace: {
    name: "Mace",
    category: "simple",
    price: 500,
    weight: 4,
    damage: { dice: 1, sides: 6 },
    damageType: "bludgeoning",
    properties: [],
    mastery: "Sap",
    tier: "common",
  },
  // The Wizard's staff (#340).
  quarterstaff: {
    name: "Quarterstaff",
    category: "simple",
    price: 20,
    weight: 4,
    damage: { dice: 1, sides: 6 },
    versatile: { dice: 1, sides: 8 },
    damageType: "bludgeoning",
    properties: ["versatile"],
    mastery: "Topple",
    tier: "common",
  },
  shortsword: {
    name: "Shortsword",
    category: "martial",
    price: 1000,
    weight: 2,
    damage: { dice: 1, sides: 6 },
    damageType: "piercing",
    properties: ["finesse", "light"],
    mastery: "Vex",
    tier: "common",
  },
  longsword: {
    name: "Longsword",
    category: "martial",
    price: 1500,
    weight: 3,
    damage: { dice: 1, sides: 8 },
    versatile: { dice: 1, sides: 10 },
    damageType: "slashing",
    properties: ["versatile"],
    mastery: "Sap",
    tier: "uncommon",
  },
  greatsword: {
    name: "Greatsword",
    category: "martial",
    price: 5000,
    weight: 6,
    damage: { dice: 2, sides: 6 },
    damageType: "slashing",
    properties: ["heavy", "two-handed"],
    mastery: "Graze",
    tier: "uncommon",
  },
  shortbow: {
    name: "Shortbow",
    category: "simple",
    price: 2500,
    weight: 2,
    damage: { dice: 1, sides: 6 },
    damageType: "piercing",
    properties: ["ammunition", "two-handed"],
    mastery: "Vex",
    tier: "common",
    ammunition: "arrows",
  },
  "light-crossbow": {
    name: "Light crossbow",
    category: "simple",
    price: 2500,
    weight: 5,
    damage: { dice: 1, sides: 8 },
    damageType: "piercing",
    // Loading limits attacks per action, so it matters only with Extra
    // Attack (level 5).
    properties: ["ammunition", "loading", "two-handed"],
    mastery: "Slow",
    tier: "common",
    ammunition: "bolts",
  },
  longbow: {
    name: "Longbow",
    category: "martial",
    price: 5000,
    weight: 2,
    damage: { dice: 1, sides: 8 },
    damageType: "piercing",
    properties: ["ammunition", "heavy", "two-handed"],
    mastery: "Slow",
    tier: "uncommon",
    ammunition: "arrows",
  },
} as const satisfies Record<string, WeaponData>;
/** A mundane weapon: the kind a character masters and a +1 weapon is made from. */
export type MundaneWeaponId = keyof typeof MUNDANE_WEAPONS;
/** Every catalogue weapon: the mundane ones, then each one's +1 version (#345). */
export type WeaponId = MundaneWeaponId | PlusOne<MundaneWeaponId>;
export const WEAPONS: Readonly<Record<WeaponId, WeaponData>> = {
  ...MUNDANE_WEAPONS,
  ...plusOne<MundaneWeaponId, WeaponData>(MUNDANE_WEAPONS),
};

/** SRD 5.2 armour categories; a class is trained with some (#300). */
export type ArmourCategory = "light" | "medium" | "heavy" | "shield";

export type ArmourData = Readonly<{
  name: string;
  /** In copper pieces. */
  price: number;
  /** In pounds. */
  weight: number;
  category: ArmourCategory;
  /** Base AC for body armour; the bonus for a shield. */
  armorClass: number;
  /** The most Dexterity modifier it adds; absent for no limit. Heavy armour adds none, not even a penalty. */
  dexterityCap?: number;
  /** The Strength score its wearer needs, or its speed drops by 10 feet. */
  strength?: number;
  stealthDisadvantage: boolean;
  tier: Tier;
  /** What makes it magic: present exactly on +1 armour or a +1 shield (#345). */
  magic?: MagicItemData;
}>;

/** SRD 5.2 armour, and the shield. */
const MUNDANE_ARMOUR = {
  leather: {
    name: "Leather armour",
    price: 1000,
    weight: 10,
    category: "light",
    armorClass: 11,
    stealthDisadvantage: false,
    tier: "common",
  },
  "studded-leather": {
    name: "Studded leather armour",
    price: 4500,
    weight: 13,
    category: "light",
    armorClass: 12,
    stealthDisadvantage: false,
    tier: "uncommon",
  },
  "chain-shirt": {
    name: "Chain shirt",
    price: 5000,
    weight: 20,
    category: "medium",
    armorClass: 13,
    dexterityCap: 2,
    stealthDisadvantage: false,
    tier: "common",
  },
  breastplate: {
    name: "Breastplate",
    price: 40000,
    weight: 20,
    category: "medium",
    armorClass: 14,
    dexterityCap: 2,
    stealthDisadvantage: false,
    tier: "rare",
  },
  "chain-mail": {
    name: "Chain mail",
    price: 7500,
    weight: 55,
    category: "heavy",
    armorClass: 16,
    dexterityCap: 0,
    strength: 13,
    stealthDisadvantage: true,
    tier: "uncommon",
  },
  plate: {
    name: "Plate armour",
    price: 150000,
    weight: 65,
    category: "heavy",
    armorClass: 18,
    dexterityCap: 0,
    strength: 15,
    stealthDisadvantage: true,
    tier: "rare",
  },
  shield: {
    name: "Shield",
    price: 1000,
    weight: 6,
    category: "shield",
    armorClass: 2,
    stealthDisadvantage: false,
    tier: "common",
  },
} as const satisfies Record<string, ArmourData>;
export type MundaneArmourId = keyof typeof MUNDANE_ARMOUR;
/** Every catalogue armour and shield: the mundane ones, then each one's +1 version (#345). */
export type ArmourId = MundaneArmourId | PlusOne<MundaneArmourId>;
export const ARMOUR: Readonly<Record<ArmourId, ArmourData>> = {
  ...MUNDANE_ARMOUR,
  ...plusOne<MundaneArmourId, ArmourData>(MUNDANE_ARMOUR),
};

/**
 * SRD 5.2 tools (#309): carried, never equipped. Thieves' tools let a
 * character pick a lock or disarm a trap a module authors for them.
 */
export const TOOL_ITEMS = {
  "thieves-tools": {
    name: "Thieves' tools",
    price: 2500,
    weight: 1,
    tier: "common",
  },
} as const satisfies Record<
  string,
  Readonly<{ name: string; price: number; weight: number; tier: Tier }>
>;
export type ToolId = keyof typeof TOOL_ITEMS;

/**
 * A weapon, armour, the shield or a tool: gear a character carries. Weapons,
 * armour and the shield are equipped or stowed; a tool is always stowed.
 */
export type ItemId = WeaponId | ArmourId | ToolId;
/** Anything in the catalogue: gear, or a bundle of ammunition. */
export type CatalogueId = ItemId | AmmunitionId;

/**
 * SRD 5.2: the minutes body armour takes to don and to doff, by category. A
 * shield takes the Utilize action either way.
 */
export const DONNING_MINUTES = {
  light: { don: 1, doff: 1 },
  medium: { don: 5, doff: 1 },
  heavy: { don: 10, doff: 5 },
} as const;

/** Whether `value` names a catalogue weapon, armour, the shield or a tool. */
export function isItemId(value: unknown): value is ItemId {
  return (
    typeof value === "string" &&
    (isWeaponId(value) || isArmourId(value) || isToolId(value))
  );
}

/** Whether `id` names a catalogue tool (#309). */
export function isToolId(id: string): id is ToolId {
  return Object.hasOwn(TOOL_ITEMS, id);
}

/** Whether `id` names a catalogue weapon. */
export function isWeaponId(id: string): id is WeaponId {
  return Object.hasOwn(WEAPONS, id);
}

/** Whether `id` names catalogue armour or the shield. */
export function isArmourId(id: string): id is ArmourId {
  return Object.hasOwn(ARMOUR, id);
}

/** Whether `id` names a kind of ammunition. */
export function isAmmunitionId(id: string): id is AmmunitionId {
  return Object.hasOwn(AMMUNITION, id);
}

/** Whether `id` names a shield, mundane or +1 (#345). */
export function isShieldId(id: string): id is ArmourId {
  return isArmourId(id) && ARMOUR[id].category === "shield";
}

/** Whether `id` names body armour, mundane or +1 (#345). */
export function isBodyArmourId(id: string): id is ArmourId {
  return isArmourId(id) && ARMOUR[id].category !== "shield";
}

/** What makes a catalogue item magic, if it is (#345). */
export function magicOf(id: CatalogueId): MagicItemData | undefined {
  return isWeaponId(id)
    ? WEAPONS[id].magic
    : isArmourId(id)
      ? ARMOUR[id].magic
      : undefined;
}

/**
 * The kind of weapon `id` is: itself, or for a +1 weapon its mundane weapon,
 * whose mastery a character may have (#345).
 */
export function weaponKind(id: WeaponId): MundaneWeaponId {
  return (WEAPONS[id].magic?.base ?? id) as MundaneWeaponId;
}

/**
 * What a magic item's bonus does, as the sheet and "You carry" explain it:
 * "Uncommon magic weapon: +1 to attack and damage rolls." Undefined for a
 * mundane item.
 */
export function magicItemText(id: CatalogueId): string | undefined {
  const magic = magicOf(id);
  if (magic === undefined) {
    return undefined;
  }
  const rarity = magic.rarity.charAt(0).toUpperCase() + magic.rarity.slice(1);
  return isWeaponId(id)
    ? `${rarity} magic weapon: +${magic.bonus} to attack and damage rolls.`
    : `${rarity} magic ${isShieldId(id) ? "shield" : "armour"}: +${magic.bonus} to AC.`;
}

/** Whether `value` names anything in the catalogue, ammunition included. */
export function isCatalogueId(value: unknown): value is CatalogueId {
  return (
    typeof value === "string" && (isItemId(value) || isAmmunitionId(value))
  );
}

type CatalogueEntry = Readonly<{
  name: string;
  price: number;
  weight: number;
  tier: Tier;
}>;
const entry = (id: CatalogueId): CatalogueEntry =>
  isWeaponId(id)
    ? WEAPONS[id]
    : isArmourId(id)
      ? ARMOUR[id]
      : isToolId(id)
        ? TOOL_ITEMS[id]
        : AMMUNITION[id];

/**
 * An item's SRD 5.2 name, such as "Leather armour"; a bundle of ammunition
 * is "Arrows (20)".
 */
export function itemName(id: CatalogueId): string {
  return isAmmunitionId(id)
    ? `${AMMUNITION[id].name} (${AMMUNITION_BUNDLE})`
    : entry(id).name;
}

/** An item's price in copper pieces; a bundle's for ammunition. */
export function itemPrice(id: CatalogueId): number {
  return entry(id).price;
}

/** An item's SRD 5.2 weight in pounds; a bundle's for ammunition. */
export function itemWeight(id: CatalogueId): number {
  return entry(id).weight;
}

/** An item's availability tier. */
export function itemTier(id: CatalogueId): Tier {
  return entry(id).tier;
}

/**
 * How a message names an item after "the": "shortbow", or "bundle of 20
 * arrows".
 */
export function itemNoun(id: CatalogueId): string {
  return isAmmunitionId(id)
    ? `bundle of ${AMMUNITION_BUNDLE} ${id}`
    : itemName(id).toLowerCase();
}

/** "1 arrow", "20 bolts". */
export function ammunitionCount(id: AmmunitionId, count: number): string {
  return `${count} ${count === 1 ? id.slice(0, -1) : id}`;
}

/** Each kind of ammunition held, with its count, leaving out kinds with none. */
export function ammunitionHeld(
  ammunition: Ammunition,
): readonly Readonly<{ id: AmmunitionId; count: number }>[] {
  return (Object.keys(AMMUNITION) as AmmunitionId[])
    .filter((id) => ammunition[id] > 0)
    .map((id) => ({ id, count: ammunition[id] }));
}

/** What each mastery does here, and whether it is used. */
export const MASTERIES: Readonly<
  Record<MasteryName, Readonly<{ text: string; used: boolean }>>
> = {
  Graze: {
    text: "When your attack with it misses, the target still takes damage equal to the ability modifier you attacked with, if above 0.",
    used: true,
  },
  Nick: {
    text: "The extra attack with it from holding two light weapons is part of the Attack action, so it doesn't take your bonus action.",
    used: true,
  },
  Sap: {
    text: "A creature it hits has disadvantage on its next attack roll before the start of your next turn.",
    used: true,
  },
  Slow: {
    text: "Slow reduces a creature's speed; with no positions it is omitted.",
    used: false,
  },
  Topple: {
    text: "A creature it hits makes a Constitution saving throw or falls prone; not yet used, since no class here masters a quarterstaff.",
    used: false,
  },
  Vex: {
    text: "When it hits and deals damage, you have advantage on your next attack roll against that creature before the end of your next turn.",
    used: true,
  },
};

/**
 * The weapons a character can choose a mastery for: every catalogue weapon
 * whose mastery is used. The club's Slow needs positions; the quarterstaff's
 * Topple is not used yet (#340).
 */
export const MASTERY_WEAPONS: readonly WeaponId[] = (
  Object.keys(MUNDANE_WEAPONS) as MundaneWeaponId[]
).filter((id) => MASTERIES[WEAPONS[id].mastery].used);

/** What a character has equipped, read from its equipment list. */
export type Loadout = Readonly<{
  armour?: ArmourId;
  shield: boolean;
  /** The weapon it attacks with. */
  mainHand: WeaponId;
  /** A second light weapon, for the Light property's extra attack. */
  offHand?: WeaponId;
  /** Whether the main weapon is held in two hands. */
  twoHanded: boolean;
}>;

/**
 * Reads an equipment list as a loadout, refusing one no character could
 * hold: unknown items, more than one body armour or shield, no weapon or more
 * than two, a shield with two weapons, a two-handed weapon with a shield or a
 * second weapon, or a second weapon when the two are not both light (the only
 * use for a second weapon is the Light extra attack). The first weapon listed
 * is the one attacked with. A versatile weapon is held in two hands when
 * nothing else is held.
 */
export function readLoadout(equipment: readonly string[]): Loadout {
  if (
    !Array.isArray(equipment) ||
    !equipment.every(
      (id) => typeof id === "string" && (isWeaponId(id) || isArmourId(id)),
    )
  ) {
    throw new Error("Unsupported character equipment.");
  }
  const ids = equipment as readonly ItemId[];
  const body = ids.filter(isBodyArmourId);
  const shields = ids.filter(isShieldId).length;
  const weapons = ids.filter(isWeaponId);
  if (body.length > 1 || shields > 1) {
    throw new Error("A character wears at most one armour and one shield.");
  }
  if (weapons.length === 0 || weapons.length > 2) {
    throw new Error("A character holds one weapon, or two light weapons.");
  }
  const [mainHand, offHand] = weapons as [WeaponId, WeaponId | undefined];
  const main: WeaponData = WEAPONS[mainHand];
  const shield = shields === 1;
  if (main.properties.includes("two-handed") && (shield || offHand)) {
    throw new Error(
      `The ${main.name.toLowerCase()} needs both hands: no shield or second weapon.`,
    );
  }
  if (offHand !== undefined) {
    const off: WeaponData = WEAPONS[offHand];
    if (shield) {
      throw new Error("Two weapons and a shield need three hands.");
    }
    if (
      !main.properties.includes("light") ||
      !off.properties.includes("light")
    ) {
      throw new Error("A second weapon must be light, and so must the first.");
    }
  }
  return {
    ...(body[0] === undefined ? {} : { armour: body[0] }),
    shield,
    mainHand,
    ...(offHand === undefined ? {} : { offHand }),
    twoHanded:
      main.properties.includes("two-handed") ||
      (main.properties.includes("versatile") && !shield && !offHand),
  };
}

/**
 * The catalogue gear a character carries: what it has equipped (armour, then
 * the weapon it attacks with and any second light weapon) and what it has
 * stowed, carried but not equipped.
 */
export type Gear = Readonly<{
  equipment: readonly ItemId[];
  stowed: readonly ItemId[];
}>;

/** Why a change of gear is refused; `reason` is the sentence players read. */
export type GearRefusalCode =
  | "not-carried"
  | "not-a-weapon"
  | "not-equippable"
  | "already-held"
  | "two-handed"
  | "hands-full"
  | "not-light"
  | "not-equipped"
  | "last-weapon"
  | "still-equipped";

export type GearChange =
  | Readonly<{
      gear: Gear;
      /** What the change took off or put away to make room, if anything. */
      replaced: readonly ItemId[];
      refusal?: never;
    }>
  | Readonly<{
      refusal: Readonly<{ code: GearRefusalCode; reason: string }>;
      gear?: never;
    }>;

const lower = (id: ItemId) => itemName(id).toLowerCase();
const refuse = (code: GearRefusalCode, reason: string): GearChange => ({
  refusal: { code, reason },
});

/** `list` without its first `id`. */
function withoutOne(list: readonly ItemId[], id: ItemId): ItemId[] {
  const index = list.indexOf(id);
  return index === -1 ? [...list] : list.filter((_, at) => at !== index);
}

/** Equipment in the sheet's order: body armour, shield, then weapons. */
function ordered(equipment: readonly ItemId[]): ItemId[] {
  const rank = (id: ItemId) => (isWeaponId(id) ? 2 : isShieldId(id) ? 1 : 0);
  return [...equipment]
    .map((id, index) => ({ id, index }))
    .sort((a, b) => rank(a.id) - rank(b.id) || a.index - b.index)
    .map(({ id }) => id);
}

function changed(
  equipment: readonly ItemId[],
  stowed: readonly ItemId[],
  replaced: readonly ItemId[] = [],
): GearChange {
  const gear = { equipment: ordered(equipment), stowed: [...stowed] };
  readLoadout(gear.equipment);
  return { gear, replaced: [...replaced] };
}

/** The weapons held, the one attacked with first. */
const heldWeapons = (gear: Gear) => gear.equipment.filter(isWeaponId);

/** Why a weapon can't be held with what else is equipped, if it can't. */
function twoHandedRefusal(gear: Gear, id: WeaponId): GearChange | undefined {
  return (WEAPONS[id] as WeaponData).properties.includes("two-handed") &&
    gear.equipment.some(isShieldId)
    ? refuse(
        "two-handed",
        `The ${lower(id)} needs both hands, and your shield is on your arm.`,
      )
    : undefined;
}

/**
 * Wields a stowed weapon in place of the weapons held, which are stowed. A
 * two-handed weapon can't be wielded with a shield.
 */
export function swapWeapon(gear: Gear, id: ItemId): GearChange {
  if (!gear.stowed.includes(id)) {
    return gear.equipment.includes(id) && isWeaponId(id)
      ? refuse("already-held", `You already hold the ${lower(id)}.`)
      : refuse("not-carried", `You don't carry a ${lower(id)} to wield.`);
  }
  if (!isWeaponId(id)) {
    return refuse("not-a-weapon", `The ${lower(id)} is not a weapon.`);
  }
  const blocked = twoHandedRefusal(gear, id);
  if (blocked !== undefined) {
    return blocked;
  }
  const held = heldWeapons(gear);
  return changed(
    [...gear.equipment.filter((item) => !isWeaponId(item)), id],
    [...withoutOne(gear.stowed, id), ...held],
    held,
  );
}

/**
 * Equips a stowed item: body armour (the armour worn is stowed), a shield
 * (the shield carried is stowed), or a second light weapon beside a light
 * weapon held, for the Light extra attack. Any other weapon is swapped in
 * with `swapWeapon`. A shield and a second weapon each need a free hand.
 */
export function equipItem(gear: Gear, id: ItemId): GearChange {
  if (!gear.stowed.includes(id)) {
    return gear.equipment.includes(id)
      ? refuse("already-held", `You already have the ${lower(id)} equipped.`)
      : refuse("not-carried", `You don't carry a ${lower(id)} to equip.`);
  }
  if (isToolId(id)) {
    return refuse(
      "not-equippable",
      `${itemName(id)} are carried, not equipped: you use them from your pack.`,
    );
  }
  const stowed = withoutOne(gear.stowed, id);
  const held = heldWeapons(gear);
  const main = held[0]!;
  if (isWeaponId(id)) {
    const blocked = twoHandedRefusal(gear, id);
    if (blocked !== undefined) {
      return blocked;
    }
    const shield = gear.equipment.find(isShieldId);
    if (shield !== undefined || held.length > 1) {
      return refuse(
        "hands-full",
        `Your hands are full: unequip the ${lower(shield ?? held[1]!)} first, or swap to wield the ${lower(id)} instead.`,
      );
    }
    const light = (weapon: WeaponId) =>
      (WEAPONS[weapon] as WeaponData).properties.includes("light");
    if (!light(main) || !light(id)) {
      return refuse(
        "not-light",
        `A second weapon must be light, and so must the ${lower(main)}: swap to wield the ${lower(id)} instead.`,
      );
    }
    return changed([...gear.equipment, id], stowed);
  }
  if (isShieldId(id)) {
    if ((WEAPONS[main] as WeaponData).properties.includes("two-handed")) {
      return refuse(
        "two-handed",
        `The ${lower(main)} needs both hands: there is no hand for a shield.`,
      );
    }
    if (held.length > 1) {
      return refuse(
        "hands-full",
        `Your hands are full: unequip the ${lower(held[1]!)} first.`,
      );
    }
    // A +1 shield (#345) takes the place of the shield carried.
    const carried: ItemId[] = gear.equipment.filter(isShieldId);
    return changed(
      [...gear.equipment.filter((item) => !carried.includes(item)), id],
      [...stowed, ...carried],
      carried,
    );
  }
  const worn: ItemId[] = gear.equipment.filter(isBodyArmourId);
  return changed(
    [...gear.equipment.filter((item) => !worn.includes(item)), id],
    [...stowed, ...worn],
    worn,
  );
}

/**
 * Stows an equipped item. The last weapon held stays: swap to another
 * instead. Stowing the weapon attacked with leaves the second in hand.
 */
export function unequipItem(gear: Gear, id: ItemId): GearChange {
  if (!gear.equipment.includes(id)) {
    return refuse("not-equipped", `You don't have a ${lower(id)} equipped.`);
  }
  if (isWeaponId(id) && heldWeapons(gear).length === 1) {
    return refuse(
      "last-weapon",
      "You would have no weapon in hand: swap to the weapon you want instead.",
    );
  }
  return changed(withoutOne(gear.equipment, id), [...gear.stowed, id]);
}

/** Drops a stowed item. Equipped gear is unequipped first. */
export function dropItem(gear: Gear, id: ItemId): GearChange {
  if (!gear.stowed.includes(id)) {
    return gear.equipment.includes(id)
      ? refuse("still-equipped", `Unequip the ${lower(id)} before you drop it.`)
      : refuse("not-carried", `You don't carry a ${lower(id)}.`);
  }
  return changed(gear.equipment, withoutOne(gear.stowed, id));
}

export type AbilityModifiers = Readonly<{
  strength: number;
  dexterity: number;
}>;

/** One weapon attack as the combat engine makes it. */
export type AttackProfile = Readonly<{
  weaponId: WeaponId;
  weapon: string;
  /**
   * The ability the attack and its damage use: finesse takes the higher, and
   * a ranged weapon uses Dexterity.
   */
  ability: "strength" | "dexterity";
  /**
   * A ranged weapon's ammunition: each attack spends one, and from a fight's
   * second round it has disadvantage (close combat).
   */
  ammunition?: AmmunitionId;
  /** Loading: one shot per action, whatever Extra Attack allows (#291). */
  loading?: true;
  grip: "one-handed" | "two-handed";
  bonus: number;
  damage: Readonly<{
    dice: number;
    sides: number;
    modifier: number;
    type: WeaponDamageType;
  }>;
  criticalRange: 19 | 20;
  /**
   * The weapon's mastery, present only when the character has mastered it and
   * it acts on this attack (Nick acts only on the extra attack).
   */
  mastery?: UsedMastery;
  /**
   * Sources of disadvantage on every attack with it: a heavy melee weapon
   * below Strength 13, or a heavy ranged weapon below Dexterity 13.
   */
  disadvantage: readonly string[];
  /**
   * Great Weapon Fighting: a 1 or 2 on a damage die counts as 3. Present only
   * with that style and a two-handed weapon or a versatile one in two hands.
   */
  greatWeaponFighting?: true;
  /**
   * A +1 weapon's bonus (#345), already in `bonus` and the damage modifier;
   * Graze's damage on a miss leaves it out, as it is the ability modifier.
   */
  magicBonus?: number;
}>;

/** Everything a character's equipment gives it in a fight. */
export type EquipmentProfile = Readonly<{
  loadout: Loadout;
  armorClass: number;
  attack: AttackProfile;
  /**
   * The Light property's extra attack with the second light weapon: no
   * ability modifier on its damage unless that is negative, or with
   * Two-Weapon Fighting.
   */
  lightAttack?: AttackProfile;
  /** Armour worn below its Strength requirement: speed -10 ft (no effect without positions). */
  strengthShortfall?: Readonly<{ armour: string; strength: number }>;
  /** Armour that gives disadvantage on Dexterity (Stealth) checks. */
  stealthDisadvantage: boolean;
  /**
   * Body armour worn without training, by name (SRD 5.2): disadvantage on
   * every D20 Test with Strength or Dexterity, its attacks among them.
   */
  untrainedArmour?: string;
  /** A shield carried without training (SRD 5.2): it adds no AC. */
  untrainedShield?: true;
}>;

/** The SRD 5.2 Fighting Style feats. */
export type FightingStyleId =
  "archery" | "defense" | "great-weapon-fighting" | "two-weapon-fighting";

export type EquipmentContext = Readonly<{
  modifiers: AbilityModifiers;
  strengthScore: number;
  dexterityScore: number;
  proficiency: number;
  /** The weapons whose attacks add `proficiency`. */
  weaponProficiencies: readonly WeaponProficiency[];
  /** The armour categories the class is trained with (SRD 5.2). */
  armourTraining: readonly ArmourCategory[];
  masteries: readonly WeaponId[];
  /**
   * Archery: +2 to hit with a ranged weapon. Defense: +1 AC while wearing
   * armour. Great Weapon Fighting: 1s and 2s on damage dice count as 3 with a
   * weapon in two hands. Two-Weapon Fighting: the Light extra attack adds the
   * ability modifier.
   */
  fightingStyle?: FightingStyleId;
  criticalRange: 19 | 20;
}>;

/**
 * The source an untrained armour's disadvantage names, such as "Chain mail
 * (untrained)".
 */
export const untrainedSource = (armour: string): string =>
  `${armour} (untrained)`;

// Only these armour penalties also suppress casting (SRD 5.2.1 p. 92).
const UNTRAINED_ARMOUR = new Set(
  Object.values(ARMOUR)
    .filter(({ category }) => category !== "shield")
    .map(({ name }) => untrainedSource(name)),
);

export const isUntrainedArmourSource = (source: string): boolean =>
  UNTRAINED_ARMOUR.has(source);

/**
 * The body armour in `equipment` its wearer is not trained with, by name, or
 * undefined (SRD 5.2): every D20 Test with Strength or Dexterity, attack rolls
 * among them, has disadvantage while it is worn.
 */
export function untrainedArmour(
  equipment: readonly string[],
  armourTraining: readonly ArmourCategory[],
): string | undefined {
  const id = readLoadout(equipment).armour;
  if (id === undefined) {
    return undefined;
  }
  const armour: ArmourData = ARMOUR[id];
  return armourTraining.includes(armour.category) ? undefined : armour.name;
}

function attackWith(
  weaponId: WeaponId,
  grip: "one-handed" | "two-handed",
  extra: boolean,
  context: EquipmentContext,
  untrained: string | undefined,
): AttackProfile {
  const weapon: WeaponData = WEAPONS[weaponId];
  const { strength, dexterity } = context.modifiers;
  const ranged = weapon.ammunition !== undefined;
  const ability =
    ranged || (weapon.properties.includes("finesse") && dexterity > strength)
      ? "dexterity"
      : "strength";
  const modifier = context.modifiers[ability];
  // A +1 weapon adds its bonus to attack and damage rolls (#345).
  const magic = weapon.magic?.bonus ?? 0;
  const dice =
    grip === "two-handed" && weapon.versatile !== undefined
      ? weapon.versatile
      : weapon.damage;
  return {
    weaponId,
    weapon: weapon.name,
    ability,
    ...(weapon.ammunition === undefined
      ? {}
      : { ammunition: weapon.ammunition }),
    ...(weapon.properties.includes("loading")
      ? { loading: true as const }
      : {}),
    grip,
    // Archery: +2 to hit with a ranged weapon, never to its damage.
    bonus:
      modifier +
      (proficientWith(context.weaponProficiencies, weaponId)
        ? context.proficiency
        : 0) +
      (ranged && context.fightingStyle === "archery" ? 2 : 0) +
      magic,
    damage: {
      dice: dice.dice,
      sides: dice.sides,
      // The Light extra attack adds the modifier only when it is negative,
      // or with Two-Weapon Fighting; a +1 weapon's bonus always.
      modifier:
        (extra && context.fightingStyle !== "two-weapon-fighting"
          ? Math.min(0, modifier)
          : modifier) + magic,
      type: weapon.damageType,
    },
    criticalRange: context.criticalRange,
    // Nick acts only on the extra attack; an unused mastery never applies.
    // A +1 weapon is its mundane weapon's kind, so shares its mastery.
    ...(context.masteries.includes(weaponKind(weaponId)) &&
    MASTERIES[weapon.mastery].used &&
    (weapon.mastery !== "Nick" || extra)
      ? { mastery: weapon.mastery as UsedMastery }
      : {}),
    // SRD 5.2 Heavy: Strength 13 for a melee weapon, Dexterity 13 for a
    // ranged one. Untrained armour: every weapon attack uses Strength or
    // Dexterity.
    disadvantage: [
      ...(weapon.properties.includes("heavy") &&
      (ranged ? context.dexterityScore : context.strengthScore) < 13
        ? ["Heavy"]
        : []),
      ...(untrained === undefined ? [] : [untrainedSource(untrained)]),
    ],
    ...(context.fightingStyle === "great-weapon-fighting" &&
    grip === "two-handed"
      ? { greatWeaponFighting: true as const }
      : {}),
    ...(magic === 0 ? {} : { magicBonus: magic }),
  };
}

/**
 * Derives armour class and attacks from an equipment list: body armour's
 * base AC plus the Dexterity modifier up to its cap (10 + Dexterity with
 * none), +2 for a shield, +1 for Defense while wearing body armour, and +1
 * for each of +1 armour and a +1 shield (#345); the main weapon's attack
 * (finesse uses the higher of Strength and Dexterity, a versatile weapon
 * held in two hands its larger die, a ranged weapon uses Dexterity, +2 to
 * hit with Archery, a heavy weapon below Strength 13, or a heavy ranged one
 * below Dexterity 13, has disadvantage, and Great Weapon Fighting marks a
 * weapon in two hands); and the Light extra attack when a second light
 * weapon is held (with its ability modifier under Two-Weapon Fighting). A
 * mastery applies only to a weapon the character has mastered and is
 * holding, or the +1 version of one, and a +1 weapon adds 1 to its attack
 * and damage rolls (#345). Without the class's training (SRD 5.2), body
 * armour gives every attack disadvantage and a shield adds no AC.
 */
export function equipmentProfile(
  equipment: readonly string[],
  context: EquipmentContext,
): EquipmentProfile {
  const loadout = readLoadout(equipment);
  const dexterity = context.modifiers.dexterity;
  const armour: ArmourData | undefined =
    loadout.armour === undefined ? undefined : ARMOUR[loadout.armour];
  const body =
    armour === undefined
      ? 10 + dexterity
      : armour.category === "heavy"
        ? armour.armorClass
        : armour.armorClass +
          Math.min(dexterity, armour.dexterityCap ?? Number.POSITIVE_INFINITY);
  const untrained = untrainedArmour(equipment, context.armourTraining);
  // SRD 5.2: a shield gives its AC only with training.
  const untrainedShield =
    loadout.shield && !context.armourTraining.includes("shield");
  const shield = equipment.find(isShieldId);
  const armorClass =
    body +
    // +1 armour and a +1 shield add their bonus (#345).
    (armour?.magic?.bonus ?? 0) +
    (shield !== undefined && !untrainedShield
      ? ARMOUR[shield].armorClass + (ARMOUR[shield].magic?.bonus ?? 0)
      : 0) +
    (context.fightingStyle === "defense" && armour !== undefined ? 1 : 0);
  return {
    loadout,
    armorClass,
    attack: attackWith(
      loadout.mainHand,
      loadout.twoHanded ? "two-handed" : "one-handed",
      false,
      context,
      untrained,
    ),
    ...(loadout.offHand === undefined
      ? {}
      : {
          lightAttack: attackWith(
            loadout.offHand,
            "one-handed",
            true,
            context,
            untrained,
          ),
        }),
    ...(armour?.strength !== undefined &&
    context.strengthScore < armour.strength
      ? {
          strengthShortfall: {
            armour: armour.name,
            strength: armour.strength,
          },
        }
      : {}),
    stealthDisadvantage: armour?.stealthDisadvantage ?? false,
    ...(untrained === undefined ? {} : { untrainedArmour: untrained }),
    ...(untrainedShield ? { untrainedShield: true as const } : {}),
  };
}

export type KitData = Readonly<{
  name: string;
  /** Armour first, then the weapon attacked with, then any second weapon. */
  equipment: readonly ItemId[];
  /** What the kit packs, carried but not equipped: a Rogue's thieves' tools (#309). */
  stowed?: readonly ItemId[];
}>;

/**
 * The starting kits: common-tier items only, and a little of each. Early
 * levels are dangerous, so better gear is found, bought or earned. Each
 * class offers its own (`ClassDefinition.kits`): the Fighter the first
 * three, the Rogue (#306) the shortsword kits, each with thieves' tools
 * (#309), the Cleric (#339) a chain shirt and shield, as SRD 5.2's option
 * A (#541), with a mace or with a club and a dagger stowed, and the Wizard
 * (#340), with no armour training, a quarterstaff with a dagger stowed or
 * two daggers.
 */
export const STARTING_KITS = {
  mace: { name: "Mace and leather", equipment: ["leather", "mace"] },
  "two-daggers": {
    name: "Two daggers and leather",
    equipment: ["leather", "dagger", "dagger"],
  },
  "club-and-dagger": {
    name: "Club, dagger and leather",
    equipment: ["leather", "club", "dagger"],
  },
  shortsword: {
    name: "Shortsword and leather",
    equipment: ["leather", "shortsword"],
    stowed: ["thieves-tools"],
  },
  "shortsword-and-dagger": {
    name: "Shortsword, dagger and leather",
    equipment: ["leather", "shortsword", "dagger"],
    stowed: ["thieves-tools"],
  },
  "mace-and-shield": {
    name: "Mace, chain shirt and shield",
    equipment: ["chain-shirt", "shield", "mace"],
  },
  "club-and-shield": {
    name: "Club, dagger, chain shirt and shield",
    equipment: ["chain-shirt", "shield", "club"],
    stowed: ["dagger"],
  },
  "quarterstaff-and-dagger": {
    name: "Quarterstaff and dagger",
    equipment: ["quarterstaff"],
    stowed: ["dagger"],
  },
  daggers: { name: "Two daggers", equipment: ["dagger", "dagger"] },
} as const satisfies Record<string, KitData>;
export type KitId = keyof typeof STARTING_KITS;
/** Every starting kit's id, in the order creation offers them. */
export const KIT_IDS = Object.keys(STARTING_KITS) as readonly KitId[];

/**
 * The most two of one class's kits' prices may differ by, in copper: they
 * are of equal value. Kits of different classes may differ more (#306).
 */
export const KIT_VALUE_TOLERANCE = 300;

/** Everything a kit holds: its equipment, then what it packs. */
export function kitItems(kit: KitId): readonly ItemId[] {
  const data: KitData = STARTING_KITS[kit];
  return [...data.equipment, ...(data.stowed ?? [])];
}

/** A kit's value: the sum of its items' prices, in copper. */
export function kitPrice(kit: KitId): number {
  return kitItems(kit).reduce((sum, id) => sum + itemPrice(id), 0);
}

/** Whether `value` names a starting kit. */
export function isKitId(value: unknown): value is KitId {
  return typeof value === "string" && Object.hasOwn(STARTING_KITS, value);
}

/** SRD 5.2 coins by value in copper. Purses are held in copper. */
export const COIN_VALUES = { gp: 100, sp: 10, cp: 1 } as const;
export type Coin = keyof typeof COIN_VALUES;
/** An authored amount of coin, by denomination. */
export type Coins = Readonly<Partial<Record<Coin, number>>>;

/** An amount of coin in copper. */
export function coinsInCopper(coins: Coins): number {
  return (Object.keys(COIN_VALUES) as Coin[]).reduce(
    (sum, coin) => sum + (coins[coin] ?? 0) * COIN_VALUES[coin],
    0,
  );
}

/** An amount in copper (a price or a purse) as mixed coins, largest first: "12 gp 1 sp". */
export function formatCoins(copper: number): string {
  const gold = Math.floor(copper / 100);
  const silver = Math.floor((copper % 100) / 10);
  const parts = [
    ...(gold > 0 ? [`${gold} gp`] : []),
    ...(silver > 0 ? [`${silver} sp`] : []),
    ...(copper % 10 > 0 ? [`${copper % 10} cp`] : []),
  ];
  return parts.length === 0 ? "0 cp" : parts.join(" ");
}

/**
 * The copper that `formatCoins` words name: the shop (#515) works out what
 * a trade leaves in the purse from the prices it shows. Self-contained, as
 * the page embeds it.
 */
export function parseCoins(text: string): number {
  const worth: Readonly<Record<string, number>> = { gp: 100, sp: 10, cp: 1 };
  return [...text.matchAll(/(\d+) (gp|sp|cp)/gu)].reduce(
    (copper, [, count, coin]) => copper + Number(count) * worth[coin!]!,
    0,
  );
}

/**
 * What a character holds that it can trade: its gear, its purse in copper,
 * and its arrows and bolts (none when absent).
 */
export type Holding = Gear &
  Readonly<{ purse: number; ammunition?: Ammunition }>;

/** SRD 5.2: fifty coins weigh a pound. */
export const COINS_PER_POUND = 50;

/**
 * SRD 5.2 weighs no treasure, so each carried treasure weighs a pound. A
 * module item's weight comes from its kind (#224); a key weighs nothing, as
 * SRD 5.2 weighs none (one comes with its lock).
 */
export const TREASURE_WEIGHT = 1;
/** SRD 5.2: a Potion of Healing weighs half a pound. */
export const POTION_WEIGHT = 0.5;

/**
 * The coins a purse holds. It is held in copper and carried as the fewest
 * coins worth that much, largest first, as `formatCoins` shows it.
 */
export function coinCount(copper: number): number {
  return (
    Math.floor(copper / COIN_VALUES.gp) +
    Math.floor((copper % COIN_VALUES.gp) / COIN_VALUES.sp) +
    (copper % COIN_VALUES.sp)
  );
}

/** Everything a character carries: its gear, its purse, and `other` pounds besides. */
export type Load = Holding & Readonly<{ other: number }>;

/**
 * The units a load is summed in, per pound: a coin weighs 4 (fifty to the
 * pound), an arrow 10 and a bolt 15 (twenty to a bundle of 1 or 1.5 lb).
 */
const UNITS_PER_POUND = 200;

/**
 * The weight of a load in pounds: its gear, its coin, its ammunition and the
 * rest. Exact for whole and half pounds, and for coin, arrows and bolts,
 * which are summed as counts, not as fractions of a pound.
 */
export function loadWeight(load: Load): number {
  const pounds = [...load.equipment, ...load.stowed].reduce(
    (sum, id) => sum + itemWeight(id),
    load.other,
  );
  const ammunition = load.ammunition ?? NO_AMMUNITION;
  const units =
    Math.round(pounds * UNITS_PER_POUND) +
    (coinCount(load.purse) * UNITS_PER_POUND) / COINS_PER_POUND +
    (Object.keys(AMMUNITION) as AmmunitionId[]).reduce(
      (sum, id) =>
        sum +
        (ammunition[id] * AMMUNITION[id].weight * UNITS_PER_POUND) /
          AMMUNITION_BUNDLE,
      0,
    );
  return units / UNITS_PER_POUND;
}

/**
 * The most a character with this Strength score carries, in pounds, under
 * the carrying capacity setting (#506): Strength × `perStrength` lb, by
 * default × 15 as SRD 5.2 has a Small or Medium creature carry, or
 * Infinity when it is unlimited.
 */
export function carryingCapacity(
  strength: number,
  perStrength: number | "unlimited",
): number {
  return perStrength === "unlimited" ? Infinity : strength * perStrength;
}

/** A weight in pounds as players read it: "17.5 lb". */
export function formatWeight(pounds: number): string {
  return `${pounds} lb`;
}

/**
 * What limits a trade or a find by weight: the character's capacity, and the
 * weight of what it carries besides its gear and purse, in pounds.
 */
export type Burden = Readonly<{ capacity: number; other: number }>;

/**
 * The refusal sentence for taking on `what` (named with its article, such as
 * "The chain shirt") at `weight` lb while carrying `carried` lb of `capacity`.
 */
export function tooHeavyReason(
  what: string,
  weight: number,
  carried: number,
  capacity: number,
  remedy = "drop something first",
): string {
  return `${what} weighs ${formatWeight(weight)}, and you carry ${formatWeight(carried)} of the ${formatWeight(capacity)} your Strength allows: ${remedy}.`;
}

/** Why a trade is refused; `reason` is the sentence players read. */
export type TradeRefusalCode =
  | "too-little-coin"
  | "too-heavy"
  | "sale-unconfirmed"
  /** Ammunition sells by the bundle of 20, and fewer are carried. */
  | "short-bundle"
  /** No merchant buys a magic item (#345, D10). */
  | "magic-item"
  /** Selling equipped gear unequips it first, which may refuse. */
  | GearRefusalCode;

export type Trade =
  | Readonly<{
      holding: Holding;
      /** The copper paid for a purchase, or received for a sale. */
      price: number;
      /** A sale only: the equipped item it took off first, if any. */
      replaced?: readonly ItemId[];
      refusal?: never;
    }>
  | Readonly<{
      refusal: Readonly<{ code: TradeRefusalCode; reason: string }>;
      holding?: never;
    }>;

/**
 * What a merchant charges for an item under the merchant prices setting
 * (#507): its catalogue price times `factor`, rounded to the nearest copper
 * and at least 1 cp.
 */
export function merchantPrice(id: CatalogueId, factor = 1): number {
  return adjustedPrice(itemPrice(id), factor);
}

/** Apply the merchant prices setting to a catalogue value in copper. */
export function adjustedPrice(value: number, factor: number): number {
  return Math.max(1, Math.round(value * factor));
}

/**
 * What a merchant pays for an item: `percent` of its price, rounded down,
 * by default half, as the merchant buy-back setting has it (#507).
 */
export function salePrice(id: CatalogueId, percent = 50): number {
  return Math.floor((itemPrice(id) * percent) / 100);
}

/** A later settings change must never make reselling stock profitable. */
export function resalePrice(id: CatalogueId, percent: number): number {
  return Math.min(salePrice(id, percent), merchantPrice(id, 0.5));
}

/** `ammunition` with `change` more of `id`. */
function addAmmunition(
  ammunition: Ammunition | undefined,
  id: AmmunitionId,
  change: number,
): Ammunition {
  const held = ammunition ?? NO_AMMUNITION;
  return { ...held, [id]: held[id] + change };
}

/** `holding`'s ammunition, as a field to spread, when it has any. */
const ammunitionField = (holding: Holding) =>
  holding.ammunition === undefined ? {} : { ammunition: holding.ammunition };

/**
 * Buys an item at `price`, by default its catalogue price: the purse pays,
 * and the item is stowed, or a bundle of ammunition adds 20 to the count.
 * Refused with too little coin, or when the character would carry more than
 * its capacity once the coin is paid.
 */
export function buyItem(
  holding: Holding,
  id: CatalogueId,
  burden: Burden,
  price = itemPrice(id),
): Trade {
  if (holding.purse < price) {
    return {
      refusal: {
        code: "too-little-coin",
        reason: `The ${itemNoun(id)} costs ${formatCoins(price)}, and your purse ${holding.purse === 0 ? "is empty" : `holds only ${formatCoins(holding.purse)}`}.`,
      },
    };
  }
  const bought: Holding = isAmmunitionId(id)
    ? {
        equipment: [...holding.equipment],
        stowed: [...holding.stowed],
        purse: holding.purse - price,
        ammunition: addAmmunition(holding.ammunition, id, AMMUNITION_BUNDLE),
      }
    : {
        equipment: [...holding.equipment],
        stowed: [...holding.stowed, id],
        purse: holding.purse - price,
        ...ammunitionField(holding),
      };
  if (loadWeight({ ...bought, other: burden.other }) > burden.capacity) {
    return {
      refusal: {
        code: "too-heavy",
        reason: tooHeavyReason(
          `The ${itemNoun(id)}`,
          itemWeight(id),
          loadWeight({ ...holding, other: burden.other }),
          burden.capacity,
          "sell or drop something first",
        ),
      },
    };
  }
  return { holding: bought, price };
}

/**
 * Sells an item for `price`, by default half its price. A stowed copy is sold unless `equipped`
 * confirms selling the one equipped, which is taken off first; selling what
 * is only equipped needs that confirmation. The last weapon held is never
 * sold. Ammunition sells by the bundle of 20. No merchant buys a magic
 * item (#345): its worth is outside every treasure budget (D10).
 */
export function sellItem(
  holding: Holding,
  id: CatalogueId,
  equipped = false,
  price = salePrice(id),
): Trade {
  if (magicOf(id) !== undefined) {
    return {
      refusal: {
        code: "magic-item",
        reason: `No merchant here deals in magic items: you keep the ${lower(id as ItemId)}.`,
      },
    };
  }
  if (isAmmunitionId(id)) {
    const held = (holding.ammunition ?? NO_AMMUNITION)[id];
    if (held === 0) {
      return {
        refusal: { code: "not-carried", reason: `You don't carry any ${id}.` },
      };
    }
    if (held < AMMUNITION_BUNDLE) {
      return {
        refusal: {
          code: "short-bundle",
          reason: `You carry only ${ammunitionCount(id, held)}, and a merchant buys them by the ${AMMUNITION_BUNDLE}.`,
        },
      };
    }
    return {
      holding: {
        equipment: [...holding.equipment],
        stowed: [...holding.stowed],
        purse: holding.purse + price,
        ammunition: addAmmunition(holding.ammunition, id, -AMMUNITION_BUNDLE),
      },
      price,
      replaced: [],
    };
  }
  const sold = (gear: Gear, replaced: readonly ItemId[]): Trade => ({
    holding: {
      equipment: [...gear.equipment],
      stowed: withoutOne(gear.stowed, id),
      purse: holding.purse + price,
      ...ammunitionField(holding),
    },
    price,
    replaced: [...replaced],
  });
  if (!equipped) {
    if (holding.stowed.includes(id)) {
      return sold(holding, []);
    }
    if (!holding.equipment.includes(id)) {
      return {
        refusal: {
          code: "not-carried",
          reason: `You don't carry a ${lower(id)}.`,
        },
      };
    }
    return {
      refusal: {
        code: "sale-unconfirmed",
        reason: `You are ${isWeaponId(id) ? "holding" : "wearing"} the ${lower(id)}. Selling it needs your confirmation.`,
      },
    };
  }
  const change = unequipItem(holding, id);
  if (change.refusal !== undefined) {
    return { refusal: change.refusal };
  }
  return sold(change.gear, [id]);
}
