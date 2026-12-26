/**
 * A 5e character (SRD 5.2) at levels 1–5, created from 4d6-drop-lowest.
 *
 * Pure rules: dice come only from the `RandomSource` passed in, and every
 * derived number (HP, AC, attack, saves, skills, features) is computed from a
 * validated sheet and its class's definition (#300). A sheet names its class
 * by id; nothing here asks which class it is.
 * Each class definition holds its numbers.
 *
 * A sheet keeps what the character holds (its equipment, stowed gear,
 * ammunition, treasure and purse) apart from its ledger of what it has
 * earned: each treasure, coin or gear found and each XP award credited,
 * once. Settling a surviving adventure (`settleCharacter`) replaces the
 * possessions with what the character holds at the end and adds to the
 * ledger, so a find stays earned after the item is gone.
 */
import { DEFAULT_SETTINGS, type GameSettings } from "./settings-5e.js";
import {
  ABILITIES,
  ABILITY_SCORE_CAP,
  fightingStyleUse,
  FIGHTING_STYLES,
  SKILLS,
  titleCase,
  type Abilities,
  type Ability,
  type AbilityScoreImprovement,
  type ClassDefinition,
  type ClassId,
  type DivineOrderDefinition,
  type DivineOrderId,
  type FeatureDefinition,
  type FeatureEffect,
  type FeatureRecovery,
  type FightingStyle,
  type FightingStyleUse,
  type Level,
  type SkillId,
  type SpellChoices,
  type SpellcastingDefinition,
  SPELL_SLOT_RECOVERY,
} from "./class-5e.js";
import {
  AMMUNITION,
  carryingCapacity,
  equipmentProfile,
  formatCoins,
  isItemId,
  itemName,
  kitItems,
  kitPrice,
  loadWeight,
  MASTERIES,
  MASTERY_WEAPONS,
  proficientWith,
  POTION_WEIGHT,
  readLoadout,
  STARTING_KITS,
  TOOL_ITEMS,
  TREASURE_WEIGHT,
  untrainedArmour,
  untrainedSource,
  WEAPONS,
  type Ammunition,
  type AmmunitionId,
  type ArmourCategory,
  type AttackProfile,
  type ItemId,
  type KitData,
  type KitId,
  type ToolId,
  type WeaponId,
  type WeaponProficiency,
} from "./equipment-5e.js";
import { CLERIC } from "./cleric-5e.js";
import { FIGHTER } from "./fighter-5e.js";
import {
  ATTUNEMENT_LIMIT,
  attunementText,
  CASTER_ITEMS,
  copyCost,
  heldItemName,
  MAX_TOWN_ITEMS,
  readHeldMagicItems,
  rechargedBetweenAdventures,
  type Attunement,
  type AttunementState,
  type CasterItemId,
  type HeldMagicItem,
} from "./magic-items-5e.js";
import { isOneOf } from "./json-shape.js";
import type { RandomSource } from "./random.js";
import { ROGUE } from "./rogue-5e.js";
import {
  isSpellId,
  ordinal,
  slotLevelOf,
  slotUsesId,
  SPELLS,
  type SpellId,
} from "./spells-5e.js";
import { TEST_CASTER_CLASS } from "./test-caster-class-5e.js";
import { WIZARD } from "./wizard-5e.js";

/**
 * Every class a sheet can name, by id, in the order creation offers them.
 * Creation never offers a test-only class (#336): see `OFFERED_CLASS_IDS`.
 */
export const CLASSES: Readonly<Record<ClassId, ClassDefinition>> = {
  fighter: FIGHTER,
  rogue: ROGUE,
  cleric: CLERIC,
  wizard: WIZARD,
  "test-caster": TEST_CASTER_CLASS,
};

/** The classes creation offers, in order: every class but test-only ones. */
export const OFFERED_CLASS_IDS: readonly ClassId[] = (
  Object.keys(CLASSES) as ClassId[]
).filter((id) => CLASSES[id].testOnly !== true);

/**
 * The class creation starts with, and the balance harness, the gate and the
 * career simulation play unless told otherwise.
 */
export const DEFAULT_CLASS: ClassId = "fighter";

/** The definition of the class a sheet names. */
export function classOf(sheet: Pick<CharacterSheet, "class">): ClassDefinition {
  return CLASSES[sheet.class];
}

/**
 * Whether a character of `classId` may attune an item that requires
 * `attunement` (#537, D2): one requiring a spellcaster, if its class casts
 * spells; one naming classes, if its class is named.
 */
export function mayAttune(classId: ClassId, attunement: Attunement): boolean {
  return attunement.by === "spellcaster"
    ? CLASSES[classId].spellcasting !== undefined
    : attunement.by === "classes"
      ? attunement.classes.includes(classId)
      : true;
}

/**
 * Whether only a spellcaster may attune an item that requires `attunement`
 * (#537, D1): it requires a spellcaster, or names only classes that cast
 * spells. Such an item may fill a module's caster slot.
 */
export function casterOnly(attunement: Attunement | false): boolean {
  return attunement === false
    ? false
    : attunement.by === "spellcaster" ||
        (attunement.by === "classes" &&
          attunement.classes.every(
            (id) => CLASSES[id].spellcasting !== undefined,
          ));
}

/**
 * Whether `sheet` is attuned to each caster item it holds (#537), by its
 * id: attuned to the first `ATTUNEMENT_LIMIT` its class may attune, in the
 * order it found them (SRD 5.2's limit), and to none other, with why not.
 * Worked out from what it holds, never stored.
 */
export function attunement(
  sheet: Pick<CharacterSheet, "class" | "magicItems">,
): ReadonlyMap<string, AttunementState> {
  const states = new Map<string, AttunementState>();
  let attuned = 0;
  for (const { id, casterItem } of sheet.magicItems) {
    if (casterItem === undefined) {
      continue;
    }
    const required = CASTER_ITEMS[casterItem].attunement;
    if (!mayAttune(sheet.class, required)) {
      states.set(id, {
        attuned: false,
        reason: `a ${CLASSES[sheet.class].name} can't attune to it, as it requires attunement by ${attunementText(required)}.`,
      });
    } else if (attuned >= ATTUNEMENT_LIMIT) {
      states.set(id, {
        attuned: false,
        reason: `a character may be attuned to at most ${ATTUNEMENT_LIMIT} items at once.`,
      });
    } else {
      attuned += 1;
      states.set(id, { attuned: true });
    }
  }
  return states;
}

/** The caster items `sheet` is attuned to (#537), in the order it found them. */
export function attunedItems(
  sheet: Pick<CharacterSheet, "class" | "magicItems">,
): readonly CasterItemId[] {
  const states = attunement(sheet);
  return sheet.magicItems.flatMap(({ id, casterItem }) =>
    casterItem !== undefined && states.get(id)?.attuned === true
      ? [casterItem]
      : [],
  );
}

export function isClassId(value: unknown): value is ClassId {
  return typeof value === "string" && Object.hasOwn(CLASSES, value);
}

/** Four d6 in the order rolled; the lowest one is dropped. */
export type AbilityRoll = readonly [number, number, number, number];
/** The six rolls of one creation, in the order rolled. */
export type RolledDice = readonly AbilityRoll[];

/** The SRD 5.2 standard array (#509): six scores placed freely. */
export const STANDARD_ARRAY: readonly number[] = [15, 14, 13, 12, 10, 8];

/**
 * SRD 5.2 point buy (#509): the points to spend, the lowest and highest
 * score before the background increase, and each score's cost.
 */
export const POINT_BUY = {
  points: 27,
  min: 8,
  max: 15,
  costs: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 },
} as const satisfies Readonly<{
  points: number;
  min: number;
  max: number;
  costs: Readonly<Record<number, number>>;
}>;

/**
 * What a creation's scores come from (#509): its pending dice (4d6 drop
 * lowest, with or without the reroll), the standard array, or point buy.
 */
export type CreationBase = RolledDice | "standard-array" | "point-buy";

/** The scores before the background increase, by ability (#509). */
export type BaseScores = Readonly<Record<Ability, number>>;

/** The highest level a character reaches; XP above its threshold is kept. */
export const MAX_LEVEL: Level = 5;

/** The SRD 5.2 XP a character needs to reach each supported level. */
export const LEVEL_XP: Readonly<Record<Level, number>> = {
  1: 0,
  2: 300,
  3: 900,
  4: 2700,
  5: 6500,
};

export type BackgroundIncrease = Readonly<Partial<Record<Ability, 1 | 2>>>;
/**
 * The choices a level with an Ability Score Improvement asks for after
 * settling (#286): the improvement and, when the level brings one (the
 * Fighter's level 4, not the Rogue's, #308), its new weapon mastery.
 */
export type LevelChoice = Readonly<{
  increase: AbilityScoreImprovement;
  /**
   * The new kind of weapon mastered, from `MASTERY_WEAPONS`: exactly when
   * the level brings one.
   */
  mastery?: WeaponId;
}>;
export type Placement = Readonly<Record<Ability, number>>;

export type CreationChoices = Readonly<{
  /**
   * For each ability, the index of the roll (or standard array score, #509)
   * placed on it; exactly when the creation does not use point buy.
   */
  placement?: Placement;
  /** Each ability's bought score, exactly for point buy (#509). */
  scores?: BaseScores;
  increase: BackgroundIncrease;
  skills: readonly SkillId[];
  /** Exactly for a class with a Fighting Style. */
  fightingStyle?: FightingStyle;
  /** The skills chosen for Expertise, exactly for a class with it (#306). */
  expertise?: readonly SkillId[];
  /** Cantrips and prepared spells, exactly for a class that casts (#336). */
  spells?: SpellChoices;
  /** The Divine Order, exactly for a class with one (#339). */
  divineOrder?: DivineOrderId;
  /** The spellbook's spells, exactly for a class with one (#340). */
  spellbook?: readonly SpellId[];
  /** The starting kit, from `STARTING_KITS`. */
  kit: KitId;
  /** The kinds of weapon mastered, from `MASTERY_WEAPONS`. */
  masteries: readonly WeaponId[];
}>;

/** Story property already on character sheets outlives the modules that marked it. */
export function isRetiredQuestItem(id: string): boolean {
  return (
    id === "bramblecote-cider-house/christening-cup" ||
    id === "well-of-the-hollow-moon/hollow-moon"
  );
}

/**
 * A treasure found in an adventure. `id` is the adventure's id and the item's,
 * as `adventure/item`, so each is found once. `value` is what it is worth in
 * copper, and what a merchant pays for it (#239).
 */
export type TreasureRecord = Readonly<{
  id: string;
  name: string;
  description: string;
  value: number;
}>;

/**
 * One XP award: winning an encounter, or slipping past one whose module
 * awards XP for it (#302), under the encounter's id (`adventure/encounter/id`),
 * or reaching an ending (`adventure/ending/id`). Each is credited once per
 * character.
 */
export type XpAward = Readonly<{ id: string; name: string; xp: number }>;

/**
 * What a character holds: its equipment, its stowed gear, its ammunition, its
 * treasure and its purse.
 */
export type Possessions = Readonly<{
  /** What it has equipped: armour, then the weapon it attacks with, then any second weapon. */
  equipment: readonly ItemId[];
  /** Catalogue gear it carries but has not equipped. */
  stowed: readonly ItemId[];
  /** The arrows and bolts it carries, by count (#230). */
  ammunition: Ammunition;
  treasure: readonly TreasureRecord[];
  /** Its coin, in copper. */
  purse: number;
  /** Magic items, including purchased potions and scrolls. */
  magicItems: readonly HeldMagicItem[];
}>;

/**
 * Coin found in an adventure. `id` is `adventure/item`, like a treasure's,
 * so each is found once.
 */
export type CoinFind = Readonly<{ id: string; copper: number }>;

/** How a surviving adventure settles the character. */
export type Settlement = Readonly<{
  /** What the character holds at the end; it replaces its possessions. */
  possessions: Possessions;
  /** The XP awards not credited before. */
  xp: readonly XpAward[];
  /** The treasure found in this adventure and carried out, not found before. */
  finds: readonly TreasureRecord[];
  /**
   * The ids (`adventure/item`) of the treasure found in this adventure and
   * sold there (#239): each is still found once.
   */
  sold: readonly string[];
  /** The coin found in this adventure and carried out in the purse. */
  coin: readonly CoinFind[];
  /**
   * The ids (`adventure/item`) of the gear found in this adventure, kept or
   * not: each is found once.
   */
  gear: readonly string[];
}>;

const TREASURE_ID = /^[a-z][a-z0-9-]{0,47}\/[a-z][a-z0-9-]{0,47}$/;
const AWARD_ID =
  /^[a-z][a-z0-9-]{0,47}\/(encounter|ending)\/[a-z][a-z0-9-]{0,47}$/;
const MAX_EARNED = 1000;
/** The most one treasure may be worth, in copper: 100,000 gp. */
const MAX_TREASURE_VALUE = 10_000_000;
/** The most arrows or bolts of one kind a sheet may hold. */
export const MAX_AMMUNITION = 10_000;

export type CharacterSheet = Readonly<{
  id: string;
  name: string;
  /** Its class, whose definition (`CLASSES`) every derived number comes from. */
  class: ClassId;
  level: Level;
  xp: number;
  hp: number;
  /** The four dice placed on each ability, for a character made by rolling. */
  abilityRolls?: Readonly<Record<Ability, AbilityRoll>>;
  /**
   * Each ability's score before the background increase, instead of
   * `abilityRolls`, for a character made from the standard array or by point
   * buy (#509).
   */
  baseScores?: BaseScores;
  backgroundIncrease: BackgroundIncrease;
  /**
   * The Ability Score Improvements chosen, in level order (#286). A sheet
   * that has reached a level with one but not chosen it owes its level choice
   * (`pendingLevelChoice`).
   */
  abilityScoreImprovements: readonly AbilityScoreImprovement[];
  /**
   * Each score is its kept three dice (or base score, #509) plus its
   * background increase and its Ability Score Improvements.
   */
  abilities: Abilities;
  skills: readonly SkillId[];
  /** Its Fighting Style, present exactly when its class has one. */
  fightingStyle?: FightingStyle;
  /**
   * Its proficient skills whose proficiency bonus is doubled, present
   * exactly when its class has Expertise (#306).
   */
  expertise?: readonly SkillId[];
  /**
   * The cantrips it knows and the spells it has prepared, present exactly
   * when its class casts spells (#336).
   */
  spells?: SpellChoices;
  /** Its Divine Order, present exactly when its class has one (#339). */
  divineOrder?: DivineOrderId;
  /**
   * The levelled spells in its spellbook (#340), present exactly when its
   * class has one: it prepares only these.
   */
  spellbook?: readonly SpellId[];
  /**
   * The spells copied into its spellbook from scrolls (#346), beyond those
   * `spellbook` holds by level; present only for a class with a spellbook.
   * It prepares these too.
   */
  copiedSpells?: readonly SpellId[];
  /** The kinds of weapon whose mastery it can use. */
  weaponMasteries: readonly WeaponId[];
  /** What it has equipped; see `Possessions`. */
  equipment: readonly ItemId[];
  /** The catalogue gear it carries but has not equipped. */
  stowed: readonly ItemId[];
  /** The arrows and bolts it carries, by count (#230). */
  ammunition: Ammunition;
  /** The treasure the character holds. */
  treasure: readonly TreasureRecord[];
  /** The coin the character holds, in copper. */
  purse: number;
  /** Magic items, including purchased potions and scrolls. */
  magicItems: readonly HeldMagicItem[];
  /**
   * The ids of the treasure, coin, gear, scrolls and wands found, so none is
   * found twice.
   */
  finds: readonly string[];
  /** The ids of the XP awards credited, so none is credited twice. */
  xpAwards: readonly string[];
}>;

const SHEET_KEYS = [
  "id",
  "name",
  "class",
  "level",
  "xp",
  "hp",
  "backgroundIncrease",
  "abilityScoreImprovements",
  "abilities",
  "skills",
  "weaponMasteries",
  "equipment",
  "stowed",
  "ammunition",
  "treasure",
  "purse",
  "magicItems",
  "finds",
  "xpAwards",
];
/** The keys a sheet has exactly when its class makes the choice (#306). */
export const CLASS_CHOICE_KEYS: readonly string[] = [
  "fightingStyle",
  "expertise",
  "spells",
  "divineOrder",
  "spellbook",
];

export function abilityModifier(score: number): number {
  if (!Number.isInteger(score) || score < 3 || score > ABILITY_SCORE_CAP) {
    throw new Error(`Invalid ability score (3–${ABILITY_SCORE_CAP}).`);
  }
  return Math.floor((score - 10) / 2);
}

export function proficiencyBonus(level: Level): number {
  return Math.ceil(level / 4) + 1;
}

/**
 * The level `xp` reaches, up to `cap`: `MAX_LEVEL`, or a class's own
 * `maxLevel` (#339).
 */
export function levelForXp(xp: number, cap: Level = MAX_LEVEL): Level {
  if (!Number.isSafeInteger(xp) || xp < 0) {
    throw new Error("Invalid experience points.");
  }
  let level: Level = 1;
  for (const next of [2, 3, 4, 5] as const) {
    if (next <= cap && xp >= LEVEL_XP[next]) {
      level = next;
    }
  }
  return level;
}

/**
 * XP needed for the next level, or undefined at the highest level: `cap`,
 * `MAX_LEVEL` or a class's own `maxLevel` (#339).
 */
export function nextLevelXp(
  level: Level,
  cap: Level = MAX_LEVEL,
): number | undefined {
  return level >= cap ? undefined : LEVEL_XP[(level + 1) as Level];
}

/** The highest level `definition` reaches yet (#339). */
export function classMaxLevel(definition: ClassDefinition): Level {
  return definition.maxLevel ?? MAX_LEVEL;
}

/** The levels at which `definition` brings an Ability Score Improvement. */
function improvementLevels(definition: ClassDefinition): readonly Level[] {
  return effects(definition, MAX_LEVEL, "ability-score-improvement").map(
    ({ feature }) => feature.level,
  );
}

/** How many Ability Score Improvements a character of `level` has. */
function abilityScoreImprovementCount(
  definition: ClassDefinition,
  level: Level,
): number {
  return improvementLevels(definition).filter((at) => at <= level).length;
}

/**
 * How many kinds of weapon a sheet masters: its class's count at the level
 * of its latest level choice made, or at level 1. A sheet that owes a level
 * choice has not yet chosen that level's new mastery (#286).
 */
function masteriesHeld(
  definition: ClassDefinition,
  improvements: number,
): number {
  const level =
    improvements === 0 ? 1 : improvementLevels(definition)[improvements - 1]!;
  return definition.weaponMasteries[level];
}

/** A feature a character has, and the subclass it comes from, if any. */
type HeldFeature = FeatureDefinition & Readonly<{ subclass?: string }>;

/**
 * Each definition's features by level, worked out once: a profile is
 * derived many times a step while the runtime dry-runs actions.
 */
const featuresByLevel = new WeakMap<
  ClassDefinition,
  Map<Level, readonly HeldFeature[]>
>();

/**
 * The class's features and its subclass's, gained by `level`: by level,
 * the class's before the subclass's at the same level, each in the order
 * the definition lists them. The first subclass is taken until there is a
 * choice of one.
 */
function classFeatures(
  definition: ClassDefinition,
  level: Level,
): readonly HeldFeature[] {
  let byLevel = featuresByLevel.get(definition);
  if (byLevel === undefined) {
    byLevel = new Map();
    featuresByLevel.set(definition, byLevel);
  }
  let held = byLevel.get(level);
  if (held === undefined) {
    const subclass = definition.subclasses[0];
    held = [
      ...definition.features,
      ...(subclass?.features.map((feature) => ({
        ...feature,
        subclass: subclass.name,
      })) ?? []),
    ]
      .filter((feature) => feature.level <= level)
      .sort((a, b) => a.level - b.level);
    byLevel.set(level, held);
  }
  return held;
}

/**
 * Each class's feature effects found so far, by level and kind (#347): the
 * balance gate looks them up at every step.
 */
const effectsByKind = new WeakMap<
  ClassDefinition,
  Map<
    string,
    readonly Readonly<{ feature: HeldFeature; effect: FeatureEffect }>[]
  >
>();

/** The effects of the features a character of `level` has, of one kind. */
function effects<K extends FeatureEffect["kind"]>(
  definition: ClassDefinition,
  level: Level,
  kind: K,
): readonly Readonly<{
  feature: HeldFeature;
  effect: Extract<FeatureEffect, { kind: K }>;
}>[] {
  let byKind = effectsByKind.get(definition);
  if (byKind === undefined) {
    byKind = new Map();
    effectsByKind.set(definition, byKind);
  }
  const key = `${level}:${kind}`;
  let found = byKind.get(key);
  if (found === undefined) {
    found = classFeatures(definition, level).flatMap((feature) =>
      ([] as readonly FeatureEffect[])
        .concat(feature.effect ?? [])
        .filter((effect) => effect.kind === kind)
        .map((effect) => ({ feature, effect })),
    );
    byKind.set(key, found);
  }
  return found as readonly Readonly<{
    feature: HeldFeature;
    effect: Extract<FeatureEffect, { kind: K }>;
  }>[];
}

/** Whether `definition` chooses a Fighting Style at level 1. */
function hasFightingStyle(definition: ClassDefinition): boolean {
  return effects(definition, 1, "fighting-style").length > 0;
}

/** How many skills a character of `level` has Expertise in (#306). */
function expertiseCount(definition: ClassDefinition, level: Level): number {
  return expertiseSlots(definition, level).length;
}

/**
 * Each Expertise a character of `level` has (#306, #343), in the order its
 * features give them: the feature's name, and the skills it may be in
 * (any proficient one when it names none).
 */
type ExpertiseSlot = Readonly<{
  feature: string;
  skills: readonly SkillId[] | undefined;
}>;

function expertiseSlots(
  definition: ClassDefinition,
  level: Level,
): readonly ExpertiseSlot[] {
  return effects(definition, level, "expertise").flatMap(
    ({ feature, effect }) =>
      Array.from({ length: effect.count }, () => ({
        feature: typeof feature.name === "string" ? feature.name : "Expertise",
        skills: effect.skills,
      })),
  );
}

/** "Arcana, History and Nature". */
const skillNames = (skills: readonly SkillId[]) => {
  const named = skills.map((id) => SKILLS[id].name);
  return named.length <= 1
    ? named.join("")
    : `${named.slice(0, -1).join(", ")} and ${named.at(-1)!}`;
};

/**
 * The skills `sheet`'s next Expertise may be in (#343): those it is
 * proficient in, of the ones the feature names, without Expertise yet.
 * Empty when it owes none.
 */
export function expertiseOptions(
  sheet: Pick<CharacterSheet, "class" | "level" | "skills" | "expertise">,
): readonly SkillId[] {
  const chosen = sheet.expertise ?? [];
  const slot = expertiseSlots(classOf(sheet), sheet.level)[chosen.length];
  return slot === undefined
    ? []
    : (slot.skills ?? sheet.skills).filter(
        (id) => sheet.skills.includes(id) && !chosen.includes(id),
      );
}

/** How many Expertise choices a new level left `sheet` to make (#343). */
export function expertiseOwed(
  sheet: Pick<CharacterSheet, "class" | "level" | "expertise">,
): number {
  return Math.max(
    0,
    expertiseCount(classOf(sheet), sheet.level) -
      (sheet.expertise?.length ?? 0),
  );
}

/**
 * A sheet's Expertise (#306, #343): its level-1 features' at least, and up
 * to every one its level gives; each in a skill it is proficient in, once,
 * and among the skills its feature names.
 */
function validateSheetExpertise(
  definition: ClassDefinition,
  level: Level,
  skills: readonly SkillId[],
  value: unknown,
): void {
  const slots = expertiseSlots(definition, level);
  const atCreation = expertiseCount(definition, 1);
  if (slots.length === 0) {
    if (value !== undefined) {
      throw new Error(`A ${definition.name} has no Expertise.`);
    }
    return;
  }
  if (value === undefined && atCreation === 0) {
    return;
  }
  if (
    !Array.isArray(value) ||
    value.length < atCreation ||
    value.length > slots.length ||
    new Set(value).size !== value.length
  ) {
    throw new Error(expertiseChoice(atCreation));
  }
  value.forEach((skill: unknown, index) => {
    const allowed = slots[index]!.skills;
    if (
      typeof skill !== "string" ||
      !isOneOf(skills, skill) ||
      (allowed !== undefined && !isOneOf(allowed, skill))
    ) {
      throw new Error(expertiseSlotChoice(slots[index]!, skills));
    }
  });
}

/** Why a skill can't have the Expertise of `slot` (#343). */
const expertiseSlotChoice = (
  slot: ExpertiseSlot,
  proficient: readonly SkillId[],
) =>
  slot.skills === undefined
    ? `${slot.feature} is in one of your skill proficiencies.`
    : `${slot.feature}'s Expertise is one of the skills you're proficient in among ${skillNames(slot.skills)}: ${proficient
        .filter((id) => slot.skills!.includes(id))
        .map((id) => SKILLS[id].name)
        .join(", ")}.`;

/** The Divine Order (#339) `divineOrder` names in `definition`, if any. */
function divineOrderOf(
  definition: ClassDefinition,
  divineOrder: DivineOrderId | undefined,
): DivineOrderDefinition | undefined {
  return divineOrder === undefined
    ? undefined
    : definition.divineOrders?.[divineOrder];
}

/**
 * The spells a character of `definition` and `level` always has prepared
 * (#341, the Life Domain's): they don't count against its prepared spells.
 */
export function alwaysPrepared(
  definition: ClassDefinition,
  level: Level,
): readonly SpellId[] {
  return effects(definition, level, "always-prepared").flatMap(
    ({ effect }) => effect.spells,
  );
}

/**
 * The levelled spells `sheet` may choose to prepare (#339, #341): those on
 * its class's list (or in its spellbook, #340) that it has slots for and
 * doesn't always have prepared.
 */
export function preparableSpells(
  sheet: Pick<CharacterSheet, "class" | "level" | "spellbook" | "copiedSpells">,
): readonly SpellId[] {
  const definition = classOf(sheet);
  const casting = definition.spellcasting;
  if (casting === undefined) {
    return [];
  }
  const highest = casting.slots[sheet.level].length;
  const always = alwaysPrepared(definition, sheet.level);
  return (spellbookOf(sheet) ?? casting.list).filter(
    (id) =>
      SPELLS[id].level >= 1 &&
      SPELLS[id].level <= highest &&
      !always.includes(id),
  );
}

/**
 * The cantrips and spells `sheet` still has to choose (#341): a new level
 * may let it prepare more, and its choices are made on the sheet before the
 * next adventure. Zeros when it owes none.
 */
export function spellsOwed(
  sheet: Pick<CharacterSheet, "class" | "level" | "spells" | "divineOrder">,
): Readonly<{ cantrips: number; prepared: number }> {
  if (sheet.spells === undefined) {
    return { cantrips: 0, prepared: 0 };
  }
  const counts = spellCounts(classOf(sheet), sheet.level, sheet.divineOrder);
  return {
    cantrips: Math.max(0, counts.cantrips - sheet.spells.cantrips.length),
    prepared: Math.max(0, counts.prepared - sheet.spells.prepared.length),
  };
}

/**
 * The cantrips `sheet` could learn (#342): those on its class's list it
 * doesn't know yet.
 */
export function learnableCantrips(
  sheet: Pick<CharacterSheet, "class" | "spells">,
): readonly SpellId[] {
  const casting = classOf(sheet).spellcasting;
  if (casting === undefined || sheet.spells === undefined) {
    return [];
  }
  const known = sheet.spells.cantrips;
  return casting.list.filter(
    (id) => SPELLS[id].level === 0 && !known.includes(id),
  );
}

/**
 * How many spells a new level left `sheet` to write into its spellbook
 * (#343): none for a class without one.
 */
export function spellbookOwed(
  sheet: Pick<CharacterSheet, "class" | "level" | "spellbook">,
): number {
  const size = spellbookSize(classOf(sheet).spellcasting, sheet.level);
  return size === undefined || sheet.spellbook === undefined
    ? 0
    : Math.max(0, size - sheet.spellbook.length);
}

/**
 * The spells `sheet` could write into its spellbook (#343): those on its
 * class's list it lacks, of a level it has slots for, the highest level
 * first and then in the list's order.
 */
export function spellbookOptions(
  sheet: Pick<CharacterSheet, "class" | "level" | "spellbook" | "copiedSpells">,
): readonly SpellId[] {
  const casting = classOf(sheet).spellcasting;
  // A spell copied from a scroll (#346) is in the book already.
  const book = spellbookOf(sheet);
  if (casting === undefined || book === undefined) {
    return [];
  }
  const highest = casting.slots[sheet.level].length;
  return casting.list
    .filter(
      (id) =>
        SPELLS[id].level >= 1 &&
        SPELLS[id].level <= highest &&
        !book.includes(id),
    )
    .sort((a, b) => SPELLS[b].level - SPELLS[a].level);
}

/**
 * The level each spell `sheet` owes its spellbook (#343) is owed for, and
 * the highest spell level its slots at that level allow, in owing order.
 */
export function owedSpellbookLevels(
  sheet: Pick<CharacterSheet, "class" | "level" | "spellbook">,
): readonly Readonly<{ level: Level; highest: number }>[] {
  const casting = classOf(sheet).spellcasting;
  const written = sheet.spellbook?.length ?? 0;
  const owed: { level: Level; highest: number }[] = [];
  for (let level = 2; level <= sheet.level; level++) {
    const from = Math.max(
      written,
      spellbookSize(casting, (level - 1) as Level)!,
    );
    const to = spellbookSize(casting, level as Level)!;
    for (let index = from; index < to; index++) {
      owed.push({
        level: level as Level,
        highest: casting!.slots[level as Level].length,
      });
    }
  }
  return owed;
}

/**
 * The first spells `sheet` may write into its spellbook (#343) for each
 * level it owes them for, in turn: each level's of a level its slots at
 * that level allow, so a character raised two levels at once writes what
 * it would have one level at a time.
 */
function owedSpellbookSpells(sheet: CharacterSheet): readonly SpellId[] {
  const casting = classOf(sheet).spellcasting;
  const book = sheet.spellbook;
  if (book === undefined) {
    return [];
  }
  let next = book;
  for (let level = 2; level <= sheet.level; level++) {
    const owed = spellbookSize(casting, level as Level)! - next.length;
    if (owed > 0) {
      next = [
        ...next,
        ...spellbookOptions({
          class: sheet.class,
          level: level as Level,
          spellbook: next,
        }).slice(0, owed),
      ];
    }
  }
  return next.slice(book.length);
}

/**
 * `sheet` with the choices a new level left it chosen, each the first it
 * may make: Expertise (#343), spellbook spells (#343), cantrips (#342) and
 * prepared spells (#341), the last two in its class list's order. The
 * balance harness's policy, and a player's default. Unchanged when it owes
 * none.
 */
export function withOwedChoices(sheet: CharacterSheet): CharacterSheet {
  const expert =
    expertiseOwed(sheet) === 0
      ? sheet
      : chooseExpertise(sheet, expertiseOptions(sheet).slice(0, 1));
  const writing = owedSpellbookSpells(expert);
  const written =
    writing.length === 0 ? expert : addToSpellbook(expert, writing);
  const { cantrips, prepared: owed } = spellsOwed(written);
  const learned =
    cantrips === 0
      ? written
      : learnCantrips(written, learnableCantrips(written).slice(0, cantrips));
  if (owed === 0 || learned.spells === undefined) {
    return learned;
  }
  const chosen = learned.spells.prepared;
  const more = preparableSpells(learned)
    .filter((id) => !chosen.includes(id))
    .slice(0, owed);
  return prepareSpells(learned, [...chosen, ...more]);
}

/**
 * "1 more cantrip to learn, 2 more spells to write into the spellbook and
 * 2 more spells to prepare": what `sheet` owes (#341, #342, #343), or
 * undefined.
 */
export function spellsOwedWords(
  sheet: Pick<
    CharacterSheet,
    "class" | "level" | "spells" | "divineOrder" | "spellbook"
  >,
): string | undefined {
  const { cantrips, prepared } = spellsOwed(sheet);
  const writing = spellbookOwed(sheet);
  const owed = [
    ...(cantrips === 0
      ? []
      : [
          `${cantrips} more ${cantrips === 1 ? "cantrip" : "cantrips"} to learn`,
        ]),
    ...(writing === 0
      ? []
      : [
          `${writing} more ${writing === 1 ? "spell" : "spells"} to write into the spellbook`,
        ]),
    ...(prepared === 0
      ? []
      : [`${prepared} more ${prepared === 1 ? "spell" : "spells"} to prepare`]),
  ];
  return owed.length <= 1
    ? owed[0]
    : `${owed.slice(0, -1).join(", ")} and ${owed.at(-1)!}`;
}

/**
 * The armour training and weapon proficiencies of a character of
 * `definition`: its class's, and its Divine Order's (#339).
 */
export function trainingOf(
  definition: ClassDefinition,
  divineOrder: DivineOrderId | undefined,
): Readonly<{
  armourTraining: readonly ArmourCategory[];
  weaponProficiencies: readonly WeaponProficiency[];
}> {
  const order = divineOrderOf(definition, divineOrder);
  return {
    armourTraining: [
      ...definition.armourTraining,
      ...(order?.armourTraining ?? []),
    ],
    weaponProficiencies: [
      ...definition.weaponProficiencies,
      ...(order?.weaponProficiencies ?? []),
    ],
  };
}

/**
 * What a sheet's Divine Order adds to a check with `skill` (#339): the
 * Thaumaturge's Wisdom modifier, at least +1, to Arcana and Religion, named
 * after the order; undefined when it adds nothing.
 */
export function orderCheckBonus(
  sheet: Pick<CharacterSheet, "class" | "divineOrder" | "abilities">,
  skill: SkillId,
): Readonly<{ source: string; value: number }> | undefined {
  const order = divineOrderOf(classOf(sheet), sheet.divineOrder);
  const bonus = order?.checkBonus;
  if (order === undefined || bonus === undefined) {
    return undefined;
  }
  return bonus.skills.includes(skill)
    ? {
        source: order.name,
        value: Math.max(
          bonus.minimum,
          abilityModifier(sheet.abilities[bonus.ability]),
        ),
      }
    : undefined;
}

/**
 * The weapons whose mastery `definition` can choose: every catalogue weapon
 * whose mastery is used and that the class is proficient with (#306).
 */
export function classMasteryWeapons(
  definition: ClassDefinition,
): readonly WeaponId[] {
  return MASTERY_WEAPONS.filter((id) =>
    proficientWith(definition.weaponProficiencies, id),
  );
}

export function rollAbilitySet(random: Pick<RandomSource, "roll">): RolledDice {
  return ABILITIES.map(
    () =>
      [random.roll(6), random.roll(6), random.roll(6), random.roll(6)] as const,
  );
}

/** The index of the dropped die: the first of the lowest. */
export function droppedDie(roll: AbilityRoll): number {
  return roll.indexOf(Math.min(...roll));
}

export function keptTotal(roll: AbilityRoll): number {
  return roll.reduce((sum, die) => sum + die, 0) - Math.min(...roll);
}

/**
 * The placement a fresh creation starts with: rolls sorted by kept total,
 * highest first, go down the class's ability priority. Tied totals keep their
 * roll order, so the earlier roll takes the higher-priority ability.
 */
export function defaultPlacement(
  dice: RolledDice,
  definition: ClassDefinition = CLASSES[DEFAULT_CLASS],
): Placement {
  const order = validateDice(dice)
    .map((roll, index) => ({ total: keptTotal(roll), index }))
    .sort((a, b) => b.total - a.total || a.index - b.index);
  return Object.fromEntries(
    definition.abilityPriority.map((ability, rank) => [
      ability,
      order[rank]!.index,
    ]),
  ) as Placement;
}

function isRoll(value: unknown): value is AbilityRoll {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((die) => Number.isInteger(die) && die >= 1 && die <= 6)
  );
}

export function validateDice(value: unknown): RolledDice {
  if (!Array.isArray(value) || value.length !== 6 || !value.every(isRoll)) {
    throw new Error("Invalid ability dice: six rolls of four d6 are needed.");
  }
  return value.map((roll) => [...roll] as unknown as AbilityRoll);
}

/**
 * The placement a fresh creation from the standard array starts with (#509):
 * its scores, highest first, down the class's ability priority.
 */
export function defaultArrayPlacement(
  definition: ClassDefinition = CLASSES[DEFAULT_CLASS],
): Placement {
  return Object.fromEntries(
    definition.abilityPriority.map((ability, rank) => [ability, rank]),
  ) as Placement;
}

/**
 * The scores a fresh point buy starts with (#509): the standard array, which
 * costs all 27 points, down the class's ability priority.
 */
export function defaultPointBuy(
  definition: ClassDefinition = CLASSES[DEFAULT_CLASS],
): BaseScores {
  return Object.fromEntries(
    definition.abilityPriority.map((ability, rank) => [
      ability,
      STANDARD_ARRAY[rank]!,
    ]),
  ) as BaseScores;
}

/** What point-bought `scores` cost (#509). */
export function pointBuyCost(scores: BaseScores): number {
  return ABILITIES.reduce(
    (sum, ability) =>
      sum + POINT_BUY.costs[scores[ability] as keyof typeof POINT_BUY.costs],
    0,
  );
}

/** Each ability's score from 8 to 15, as point buy offers (#509); the cost is not counted. */
function validatePointScores(value: unknown): BaseScores {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 6 ||
    !ABILITIES.every(
      (ability) =>
        Number.isInteger(value[ability]) &&
        (value[ability] as number) >= POINT_BUY.min &&
        (value[ability] as number) <= POINT_BUY.max,
    )
  ) {
    throw new Error(
      `Invalid point buy: each score is ${POINT_BUY.min}–${POINT_BUY.max} before the background increase.`,
    );
  }
  return Object.fromEntries(
    ABILITIES.map((ability) => [ability, value[ability]]),
  ) as BaseScores;
}

/** Refuses point-bought `scores` costing more than the points (#509). */
function checkPointBuyCost(scores: BaseScores): void {
  const cost = pointBuyCost(scores);
  if (cost > POINT_BUY.points) {
    throw new Error(
      `Point buy: these scores cost ${cost} points; you have ${POINT_BUY.points}.`,
    );
  }
}

/**
 * Each ability's score before the background increase from a creation's
 * base and choices (#509), and what the sheet records of it: the rolls placed
 * on each ability, or the base scores (the standard array placed, or point
 * buy). A point buy's cost is not counted here.
 */
function creationBase(
  base: CreationBase,
  choices: CreationChoices,
): Readonly<{
  scores: BaseScores;
  record:
    { abilityRolls: Record<Ability, AbilityRoll> } | { baseScores: BaseScores };
}> {
  if (base === "point-buy") {
    if (choices.placement !== undefined) {
      throw new Error("Point buy chooses scores, not a placement.");
    }
    const scores = validatePointScores(choices.scores);
    return { scores, record: { baseScores: scores } };
  }
  if (choices.scores !== undefined) {
    throw new Error("Only point buy chooses scores; place the values instead.");
  }
  const placement = validatePlacement(choices.placement);
  if (base === "standard-array") {
    const scores = Object.fromEntries(
      ABILITIES.map((ability) => [ability, STANDARD_ARRAY[placement[ability]]]),
    ) as BaseScores;
    return { scores, record: { baseScores: scores } };
  }
  const rolled = validateDice(base);
  const abilityRolls = Object.fromEntries(
    ABILITIES.map((ability) => [ability, rolled[placement[ability]]!]),
  ) as Record<Ability, AbilityRoll>;
  return {
    scores: Object.fromEntries(
      ABILITIES.map((ability) => [ability, keptTotal(abilityRolls[ability])]),
    ) as BaseScores,
    record: { abilityRolls },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const INVALID_INCREASE =
  "Invalid background increase: choose +2 and +1 for two abilities, or +1 for three.";

/** An increase that is complete or a +1 to three being ticked, and how many +1s it lacks. */
function validatePartialIncrease(value: unknown): {
  increase: BackgroundIncrease;
  missing: number;
} {
  if (
    !isRecord(value) ||
    !Object.keys(value).every((key) => isOneOf(ABILITIES, key))
  ) {
    throw new Error("Invalid background increase.");
  }
  const amounts = Object.values(value);
  const twos = amounts.filter((amount) => amount === 2).length;
  const ones = amounts.filter((amount) => amount === 1).length;
  // +2 and +1 is complete; +1s alone may still be being ticked, up to three.
  const missing =
    twos === 1 && ones === 1 ? 0 : twos === 0 && ones <= 3 ? 3 - ones : -1;
  if (twos + ones !== amounts.length || missing < 0) {
    throw new Error(INVALID_INCREASE);
  }
  return { increase: { ...(value as BackgroundIncrease) }, missing };
}

function validateIncrease(value: unknown): BackgroundIncrease {
  const { increase, missing } = validatePartialIncrease(value);
  if (missing > 0) {
    throw new Error(INVALID_INCREASE);
  }
  return increase;
}

const ASI_SHAPE =
  "An Ability Score Improvement is +2 to one ability or +1 to two different abilities.";

/**
 * An Ability Score Improvement being chosen: +2 to one ability (complete),
 * or +1s to up to two, and how many +1s it still lacks.
 */
function validatePartialImprovement(value: unknown): {
  increase: AbilityScoreImprovement;
  missing: number;
} {
  if (
    !isRecord(value) ||
    !Object.keys(value).every((key) => isOneOf(ABILITIES, key))
  ) {
    throw new Error(ASI_SHAPE);
  }
  const amounts = Object.values(value);
  const twos = amounts.filter((amount) => amount === 2).length;
  const ones = amounts.filter((amount) => amount === 1).length;
  const missing =
    twos === 1 && ones === 0 ? 0 : twos === 0 && ones <= 2 ? 2 - ones : -1;
  if (twos + ones !== amounts.length || missing < 0) {
    throw new Error(ASI_SHAPE);
  }
  return { increase: { ...(value as AbilityScoreImprovement) }, missing };
}

function validateImprovement(value: unknown): AbilityScoreImprovement {
  const { increase, missing } = validatePartialImprovement(value);
  if (missing > 0) {
    throw new Error(ASI_SHAPE);
  }
  return increase;
}

function validateImprovements(
  value: unknown,
): readonly AbilityScoreImprovement[] {
  if (!Array.isArray(value) || value.length > MAX_LEVEL) {
    throw new Error("Invalid Ability Score Improvements.");
  }
  return value.map(validateImprovement);
}

function validatePlacement(value: unknown): Placement {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 6 ||
    !ABILITIES.every(
      (ability) =>
        Number.isInteger(value[ability]) &&
        (value[ability] as number) >= 0 &&
        (value[ability] as number) <= 5,
    ) ||
    new Set(ABILITIES.map((ability) => value[ability])).size !== 6
  ) {
    throw new Error("Invalid placement: put each roll on exactly one ability.");
  }
  return value as Placement;
}

const skillChoice = ({ name, skillChoices }: ClassDefinition) =>
  `Choose ${skillChoices.count} different ${name} skill proficiencies.`;

/** Different skills of the class's options, however many are ticked so far. */
function validatePartialSkills(
  definition: ClassDefinition,
  value: unknown,
): readonly SkillId[] {
  if (
    !Array.isArray(value) ||
    new Set(value).size !== value.length ||
    !value.every(
      (skill) =>
        typeof skill === "string" &&
        isOneOf(definition.skillChoices.options, skill),
    )
  ) {
    throw new Error(skillChoice(definition));
  }
  return [...(value as SkillId[])];
}

function validateSkills(
  definition: ClassDefinition,
  value: unknown,
): readonly SkillId[] {
  const skills = validatePartialSkills(definition, value);
  if (skills.length !== definition.skillChoices.count) {
    throw new Error(skillChoice(definition));
  }
  return skills;
}

function validateFightingStyle(value: unknown): FightingStyle {
  if (typeof value !== "string" || !Object.hasOwn(FIGHTING_STYLES, value)) {
    throw new Error("Choose a supported Fighting Style.");
  }
  return value as FightingStyle;
}

/**
 * A Divine Order for a class with one (#339); none for any other.
 */
function validateDivineOrder(
  definition: ClassDefinition,
  value: unknown,
): DivineOrderId | undefined {
  const orders = definition.divineOrders;
  if (orders === undefined) {
    if (value !== undefined) {
      throw new Error(`A ${definition.name} has no Divine Order.`);
    }
    return undefined;
  }
  if (typeof value !== "string" || !Object.hasOwn(orders, value)) {
    throw new Error("Choose a Divine Order.");
  }
  return value as DivineOrderId;
}

/**
 * How many levelled spells the spellbook of a caster of `casting` holds at
 * `level` (#340, #343): those written at creation, and more at each level
 * after 1st. Undefined for a class without one.
 */
function spellbookSize(
  casting: SpellcastingDefinition | undefined,
  level: Level,
): number | undefined {
  return casting?.spellbook === undefined
    ? undefined
    : casting.spellbook + (casting.spellbookPerLevel ?? 0) * (level - 1);
}

/**
 * A spellbook for a class with one (#340), none for any other: different
 * levelled spells from the class's list, each of a level it has slots for
 * at `level`. As many as its spellbook holds at `level` (`exact`), or up to
 * that many (`partial`, a creation in progress), or, on a sheet, from its
 * creation's count up to that many: a new level may leave spells still to
 * write (#343).
 */
function validateSpellbook(
  definition: ClassDefinition,
  level: Level,
  value: unknown,
  range: "exact" | "partial" | "sheet" = "exact",
): readonly SpellId[] | undefined {
  const casting = definition.spellcasting;
  const count = spellbookSize(casting, level);
  if (casting === undefined || count === undefined) {
    if (value !== undefined) {
      throw new Error(`A ${definition.name} has no spellbook.`);
    }
    return undefined;
  }
  const least =
    range === "exact" ? count : range === "sheet" ? casting.spellbook! : 0;
  const highest = casting.slots[level].length;
  if (
    !Array.isArray(value) ||
    value.length < least ||
    value.length > count ||
    new Set(value).size !== value.length ||
    !value.every(
      (id) =>
        isSpellId(id) &&
        casting.list.includes(id) &&
        SPELLS[id].level >= 1 &&
        SPELLS[id].level <= highest,
    )
  ) {
    throw new Error(
      `A level ${level} ${definition.name}'s spellbook holds ${least === count ? count : `${least} to ${count}`} different levelled spells from its list that it has slots for.`,
    );
  }
  return [...(value as SpellId[])];
}

/**
 * The spells a sheet copied into its spellbook from scrolls (#346): only
 * for a class with a spellbook, different levelled spells from its list,
 * each of a level it has slots for and none already in `spellbook`.
 */
function validateCopiedSpells(
  definition: ClassDefinition,
  level: Level,
  spellbook: readonly SpellId[] | undefined,
  value: unknown,
): readonly SpellId[] {
  if (value === undefined) {
    return [];
  }
  const casting = definition.spellcasting;
  if (spellbook === undefined || casting === undefined) {
    throw new Error(`A ${definition.name} has no spellbook to copy into.`);
  }
  const highest = casting.slots[level].length;
  if (
    !Array.isArray(value) ||
    new Set(value).size !== value.length ||
    !value.every(
      (id) =>
        isSpellId(id) &&
        casting.list.includes(id) &&
        SPELLS[id].level >= 1 &&
        SPELLS[id].level <= highest &&
        !spellbook.includes(id),
    )
  ) {
    throw new Error(
      `A ${definition.name}'s copied spells are different levelled spells from its list that it has slots for, none already in its spellbook.`,
    );
  }
  return value as SpellId[];
}

/**
 * Every spell in `sheet`'s spellbook (#340): those written by level, then
 * those copied from scrolls (#346). Undefined for a class without one.
 */
export function spellbookOf(
  sheet: Pick<CharacterSheet, "spellbook" | "copiedSpells">,
): readonly SpellId[] | undefined {
  return sheet.spellbook === undefined
    ? undefined
    : [...sheet.spellbook, ...(sheet.copiedSpells ?? [])];
}

/**
 * How many cantrips and prepared spells a caster of `level` has (#336):
 * its class's counts, with its Divine Order's extra cantrips (#339).
 */
export function spellCounts(
  definition: ClassDefinition,
  level: Level,
  divineOrder?: DivineOrderId,
): Readonly<{ cantrips: number; prepared: number }> {
  const casting = definition.spellcasting;
  if (casting === undefined) {
    return { cantrips: 0, prepared: 0 };
  }
  const order = divineOrderOf(definition, divineOrder);
  return {
    cantrips: casting.cantrips[level] + (order?.extraCantrips ?? 0),
    prepared: casting.prepared[level],
  };
}

/**
 * A caster's spell choices at `level` (#336), however many are ticked so
 * far when `partial`: up to (exactly, unless partial) its count of
 * distinct cantrips and of distinct levelled spells it has slots for, each
 * on the class's list, and in its `spellbook` for a class with one (#340).
 * A class that casts nothing has none.
 */
function validateSpellChoices(
  definition: ClassDefinition,
  level: Level,
  value: unknown,
  {
    divineOrder,
    partial = false,
    spellbook,
  }: Readonly<{
    divineOrder?: DivineOrderId | undefined;
    partial?: boolean;
    spellbook?: readonly SpellId[] | undefined;
  }> = {},
): SpellChoices | undefined {
  const casting = definition.spellcasting;
  if (casting === undefined) {
    if (value !== undefined) {
      throw new Error(`A ${definition.name} casts no spells.`);
    }
    return undefined;
  }
  const choices = value as SpellChoices;
  if (
    !isRecord(value) ||
    Object.keys(value).sort().join(",") !== "cantrips,prepared" ||
    !Array.isArray(choices.cantrips) ||
    !Array.isArray(choices.prepared)
  ) {
    throw new Error("Invalid spell choices.");
  }
  const highest = casting.slots[level].length;
  const counts = spellCounts(definition, level, divineOrder);
  const pick = (
    ids: readonly unknown[],
    count: number,
    fits: (id: SpellId) => boolean,
    what: string,
  ): SpellId[] => {
    if (
      (partial ? ids.length > count : ids.length !== count) ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => isSpellId(id) && casting.list.includes(id) && fits(id))
    ) {
      throw new Error(
        `A level ${level} ${definition.name} ${what} ${count} different spells from its list.`,
      );
    }
    return [...(ids as SpellId[])];
  };
  const cantrips = pick(
    choices.cantrips,
    counts.cantrips,
    (id) => SPELLS[id].level === 0,
    "knows cantrips:",
  );
  // Its always-prepared spells (#341) aren't chosen.
  const always = alwaysPrepared(definition, level);
  const prepared = pick(
    choices.prepared,
    counts.prepared,
    (id) =>
      SPELLS[id].level >= 1 &&
      SPELLS[id].level <= highest &&
      !always.includes(id),
    always.length === 0
      ? "prepares levelled spells it has slots for:"
      : `prepares, besides ${always.map((id) => SPELLS[id].name).join(", ")}, levelled spells it has slots for:`,
  );
  // A Wizard prepares only spells in its spellbook (#340).
  if (
    spellbook !== undefined &&
    !prepared.every((id) => spellbook.includes(id))
  ) {
    throw new Error(
      `A ${definition.name} prepares only spells in its spellbook.`,
    );
  }
  return { cantrips, prepared };
}

/** A Fighting Style for a class with one; none for any other. */
function validateClassStyle(
  definition: ClassDefinition,
  value: unknown,
): FightingStyle | undefined {
  if (hasFightingStyle(definition)) {
    return validateFightingStyle(value);
  }
  if (value !== undefined) {
    throw new Error(`A ${definition.name} has no Fighting Style.`);
  }
  return undefined;
}

const expertiseChoice = (count: number) =>
  `Choose ${count} of your skill proficiencies for Expertise.`;

/**
 * Different skills of `skills` chosen for Expertise, however many of
 * `count` are ticked so far; none for a class without it (#306).
 */
function validatePartialExpertise(
  definition: ClassDefinition,
  count: number,
  skills: readonly SkillId[],
  value: unknown,
): readonly SkillId[] | undefined {
  if (count === 0) {
    if (value !== undefined) {
      throw new Error(`A ${definition.name} has no Expertise.`);
    }
    return undefined;
  }
  if (
    !Array.isArray(value) ||
    value.length > count ||
    new Set(value).size !== value.length ||
    !value.every((skill) => typeof skill === "string" && isOneOf(skills, skill))
  ) {
    throw new Error(expertiseChoice(count));
  }
  return [...(value as SkillId[])];
}

function validateExpertise(
  definition: ClassDefinition,
  count: number,
  skills: readonly SkillId[],
  value: unknown,
): readonly SkillId[] | undefined {
  const expertise = validatePartialExpertise(definition, count, skills, value);
  if (expertise !== undefined && expertise.length !== count) {
    throw new Error(expertiseChoice(count));
  }
  return expertise;
}

function validateKit(definition: ClassDefinition, value: unknown): KitId {
  if (!isOneOf(definition.kits, value)) {
    throw new Error("Choose one of the starting kits.");
  }
  return value;
}

const masteryChoice = (count: number) =>
  `Choose ${count} different kinds of weapon to master.`;

/**
 * Different weapons whose mastery is used, however many of the class's
 * level-1 count are ticked so far.
 */
function validatePartialMasteries(
  definition: ClassDefinition,
  value: unknown,
): readonly WeaponId[] {
  const count = definition.weaponMasteries[1];
  const options: readonly string[] = classMasteryWeapons(definition);
  if (
    !Array.isArray(value) ||
    value.length > count ||
    new Set(value).size !== value.length ||
    !value.every((id) => typeof id === "string" && options.includes(id))
  ) {
    throw new Error(masteryChoice(count));
  }
  return [...(value as WeaponId[])];
}

function validateMasteries(
  definition: ClassDefinition,
  value: unknown,
): readonly WeaponId[] {
  const masteries = validatePartialMasteries(definition, value);
  if (masteries.length !== definition.weaponMasteries[1]) {
    throw new Error(masteryChoice(definition.weaponMasteries[1]));
  }
  return masteries;
}

/**
 * A sheet's masteries: `count` different weapons whose mastery is used and
 * that its class is proficient with.
 */
function validateSheetMasteries(
  definition: ClassDefinition,
  value: unknown,
  count: number,
): readonly WeaponId[] {
  const options: readonly string[] = classMasteryWeapons(definition);
  if (
    !Array.isArray(value) ||
    value.length !== count ||
    new Set(value).size !== value.length ||
    !value.every((id) => typeof id === "string" && options.includes(id))
  ) {
    throw new Error("Unsupported weapon mastery.");
  }
  return value as WeaponId[];
}

function plainText(value: unknown, max: number): boolean {
  return (
    typeof value === "string" &&
    value.trim() === value &&
    value.length >= 1 &&
    value.length <= max &&
    !/[\p{Cc}\p{Cs}]/u.test(value)
  );
}

function validateTreasure(value: unknown): readonly TreasureRecord[] {
  if (
    !Array.isArray(value) ||
    value.length > MAX_EARNED ||
    !value.every(
      (entry) =>
        isRecord(entry) &&
        Object.keys(entry).sort().join(",") === "description,id,name,value" &&
        typeof entry.id === "string" &&
        TREASURE_ID.test(entry.id) &&
        Number.isSafeInteger(entry.value) &&
        (entry.value as number) >= 0 &&
        (entry.value as number) <= MAX_TREASURE_VALUE &&
        plainText(entry.name, 60) &&
        plainText(entry.description, 2000),
    ) ||
    new Set(value.map(({ id }: TreasureRecord) => id)).size !== value.length
  ) {
    throw new Error("Invalid treasure.");
  }
  return value as TreasureRecord[];
}

/** A list of distinct ids, each matching `pattern`. */
function validateIds(
  value: unknown,
  pattern: RegExp,
  message: string,
): readonly string[] {
  if (
    !Array.isArray(value) ||
    value.length > MAX_EARNED ||
    !value.every((id) => typeof id === "string" && pattern.test(id)) ||
    new Set(value).size !== value.length
  ) {
    throw new Error(message);
  }
  return value as string[];
}

/** A count of each kind of ammunition, and no other key. */
function validateAmmunition(value: unknown): Ammunition {
  const kinds = Object.keys(AMMUNITION) as AmmunitionId[];
  if (
    !isRecord(value) ||
    Object.keys(value).sort().join(",") !== [...kinds].sort().join(",") ||
    !kinds.every(
      (kind) =>
        Number.isSafeInteger(value[kind]) &&
        (value[kind] as number) >= 0 &&
        (value[kind] as number) <= MAX_AMMUNITION,
    )
  ) {
    throw new Error("Invalid ammunition.");
  }
  return value as Ammunition;
}

function validateName(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.trim() !== value ||
    value.length < 1 ||
    value.length > 40 ||
    /[\p{Cc}\p{Cs}]/u.test(value)
  ) {
    throw new Error("Invalid character name (1–40 characters).");
  }
  return value;
}

/**
 * The ability scores a creation gives (#347): each placed roll's kept total
 * plus the background increase. Unchecked, so the balance harness can rank
 * thousands of creations without building each.
 */
export function creationAbilities(
  dice: RolledDice,
  placement: Placement,
  increase: Readonly<Partial<Record<Ability, number>>>,
): Abilities {
  return Object.fromEntries(
    ABILITIES.map((ability) => [
      ability,
      keptTotal(dice[placement[ability]]!) + (increase[ability] ?? 0),
    ]),
  ) as Abilities;
}

/**
 * A level 1 character of class `classId` with 0 XP at full health from one
 * creation's dice.
 */
export function buildCharacter(
  id: string,
  name: string,
  dice: CreationBase,
  choices: CreationChoices,
  classId: ClassId = DEFAULT_CLASS,
): CharacterSheet {
  const definition = CLASSES[classId];
  // The rolls placed, the standard array placed, or point buy (#509).
  const { scores, record } = creationBase(dice, choices);
  if (dice === "point-buy") {
    checkPointBuyCost(scores);
  }
  const increase = validateIncrease(choices.increase);
  const skills = validateSkills(definition, choices.skills);
  const fightingStyle = validateClassStyle(definition, choices.fightingStyle);
  const expertise = validateExpertise(
    definition,
    expertiseCount(definition, 1),
    skills,
    choices.expertise,
  );
  const divineOrder = validateDivineOrder(definition, choices.divineOrder);
  const spellbook = validateSpellbook(definition, 1, choices.spellbook);
  const spells = validateSpellChoices(definition, 1, choices.spells, {
    divineOrder,
    spellbook,
  });
  const base = {
    id,
    name: name.trim(),
    class: classId,
    level: 1 as const,
    xp: 0,
    hp: 0,
    ...record,
    backgroundIncrease: increase,
    abilityScoreImprovements: [],
    abilities: Object.fromEntries(
      ABILITIES.map((ability) => [
        ability,
        scores[ability] + (increase[ability] ?? 0),
      ]),
    ) as Abilities,
    skills,
    ...(fightingStyle === undefined ? {} : { fightingStyle }),
    ...(expertise === undefined ? {} : { expertise }),
    ...(spells === undefined ? {} : { spells }),
    ...(divineOrder === undefined ? {} : { divineOrder }),
    ...(spellbook === undefined ? {} : { spellbook }),
    weaponMasteries: validateMasteries(definition, choices.masteries),
    ...(() => {
      const kit: KitData = STARTING_KITS[validateKit(definition, choices.kit)];
      return { equipment: kit.equipment, stowed: kit.stowed ?? [] };
    })(),
    ammunition: { arrows: 0, bolts: 0 },
    treasure: [],
    purse: 0,
    magicItems: [],
    finds: [],
    xpAwards: [],
  };
  return validateCharacter({ ...base, hp: characterProfile(base).maxHp });
}

export type CreationRow = Readonly<{
  ability: Ability;
  score: number;
  modifier: number;
  /** Whether the score has reached ABILITY_SCORE_CAP. */
  atCap: boolean;
}>;

/** One starting kit as the creation screen offers it, with the numbers it gives. */
export type KitPreview = Readonly<{
  id: KitId;
  name: string;
  /** In copper pieces. */
  price: number;
  /** The price in mixed coins, such as "12 gp 1 sp". */
  value: string;
  /** The items, by name, in the kit's order. */
  items: readonly string[];
  armorClass: number;
  attack: AttackProfile;
  lightAttack?: AttackProfile;
}>;

/** What the creation screen shows for the choices made so far. */
export type CreationProjection = Readonly<{
  /** One row per ability, in ABILITIES order. */
  rows: readonly CreationRow[];
  /** The points a point buy spends, of those it has (#509). */
  pointBuy?: Readonly<{ spent: number; points: number }>;
  /** Skills ticked, the limit, and whether no more can be ticked. */
  skills: Readonly<{ chosen: number; limit: number; full: boolean }>;
  /** Masteries ticked, the limit, and whether no more can be ticked. */
  masteries: Readonly<{ chosen: number; limit: number; full: boolean }>;
  /**
   * Expertise ticked, the limit, and whether no more can be ticked, for a
   * class with Expertise (#306).
   */
  expertise?: Readonly<{ chosen: number; limit: number; full: boolean }>;
  /**
   * Cantrips and prepared spells ticked, the limits, and whether no more
   * can be ticked, for a class that casts (#339).
   */
  spells?: Readonly<{
    cantrips: Readonly<{ chosen: number; limit: number; full: boolean }>;
    prepared: Readonly<{ chosen: number; limit: number; full: boolean }>;
    /** The spellbook's spells, for a class with one (#340). */
    spellbook?: Readonly<{ chosen: number; limit: number; full: boolean }>;
  }>;
  /**
   * Every starting kit of the class with the AC and attacks it gives these
   * scores, Fighting Style and the masteries ticked so far.
   */
  kits: readonly KitPreview[];
  /**
   * Every Fighting Style, and whether it applies with the kit chosen; none
   * for a class without one.
   */
  fightingStyles: readonly FightingStyleUse[];
  /** Why a choice is not finished yet, keyed by the choice; empty when saving can go ahead. */
  unfinished: Readonly<{
    /** A point buy spending more than its points (#509). */
    scores?: string;
    increase?: string;
    skills?: string;
    expertise?: string;
    spells?: string;
    masteries?: string;
  }>;
  /**
   * The sheet's scores, profile and the weight its kit makes it carry,
   * present only when nothing is unfinished.
   */
  sheet?: Readonly<{
    abilities: Abilities;
    profile: CharacterProfile;
    carrying: Carrying;
  }>;
}>;

/**
 * Projects a creation's choices for the page: every row's score, modifier
 * and cap, and the skill limit, even while the +1 to three or the skills are
 * still being ticked. Choices no page could send are refused as by
 * `buildCharacter`, whose sheet is included once every choice is complete.
 */
export function projectCreation(
  dice: CreationBase,
  choices: CreationChoices,
  classId: ClassId = DEFAULT_CLASS,
  perStrength: CarryingSetting = DEFAULT_SETTINGS.carryingCapacity,
): CreationProjection {
  const definition = CLASSES[classId];
  const skillCount = definition.skillChoices.count;
  const masteryCount = definition.weaponMasteries[1];
  // The rolls placed, the standard array placed, or point buy (#509).
  const { scores: base } = creationBase(dice, choices);
  const spent = dice === "point-buy" ? pointBuyCost(base) : undefined;
  const { increase, missing } = validatePartialIncrease(choices.increase);
  const skills = validatePartialSkills(definition, choices.skills);
  const fightingStyle = validateClassStyle(definition, choices.fightingStyle);
  const expertiseLimit = expertiseCount(definition, 1);
  // Expertise is among the skills ticked so far; untick a skill and its
  // Expertise must go too.
  const expertise = validatePartialExpertise(
    definition,
    expertiseLimit,
    skills,
    choices.expertise,
  );
  const kitChosen = validateKit(definition, choices.kit);
  const masteries = validatePartialMasteries(definition, choices.masteries);
  const divineOrder = validateDivineOrder(definition, choices.divineOrder);
  const training = trainingOf(definition, divineOrder);
  // Spells ticked so far (#339); the Divine Order may add a cantrip. A
  // Wizard prepares from the spells ticked for its spellbook (#340).
  const spellbook = validateSpellbook(
    definition,
    1,
    choices.spellbook,
    "partial",
  );
  const spells = validateSpellChoices(definition, 1, choices.spells, {
    divineOrder,
    partial: true,
    spellbook,
  });
  const spellLimits = spellCounts(definition, 1, divineOrder);
  const spellbookLimit = definition.spellcasting?.spellbook ?? 0;
  const rows = ABILITIES.map((ability) => {
    const score = base[ability] + (increase[ability] ?? 0);
    return {
      ability,
      score,
      modifier: abilityModifier(score),
      atCap: score >= ABILITY_SCORE_CAP,
    };
  });
  const unfinished = {
    // A point buy over its points (#509).
    ...(spent === undefined || spent <= POINT_BUY.points
      ? {}
      : {
          scores: `These scores cost ${spent} points; you have ${POINT_BUY.points}. Lower a score.`,
        }),
    ...(missing === 0
      ? {}
      : {
          increase: `Choose ${missing} more ${missing === 1 ? "ability" : "abilities"} for +1.`,
        }),
    ...(skills.length === skillCount
      ? {}
      : {
          skills: `Choose ${skillCount} skills; ${skills.length} chosen.`,
        }),
    ...(expertise === undefined || expertise.length === expertiseLimit
      ? {}
      : {
          expertise: `Choose ${expertiseLimit} skills for Expertise; ${expertise.length} chosen.`,
        }),
    ...(spells === undefined ||
    (spells.cantrips.length === spellLimits.cantrips &&
      spells.prepared.length === spellLimits.prepared &&
      (spellbook?.length ?? 0) === spellbookLimit)
      ? {}
      : {
          // A Wizard's spellbook first (#340).
          spells:
            spellbook === undefined
              ? `Choose ${spellLimits.cantrips} cantrips and ${spellLimits.prepared} spells to prepare; ${spells.cantrips.length} and ${spells.prepared.length} chosen.`
              : `Choose ${spellLimits.cantrips} cantrips, ${spellbookLimit} spells for your spellbook and ${spellLimits.prepared} of them to prepare; ${spells.cantrips.length}, ${spellbook.length} and ${spells.prepared.length} chosen.`,
        }),
    ...(masteries.length === masteryCount
      ? {}
      : {
          masteries: `Choose ${masteryCount} weapon masteries; ${masteries.length} chosen.`,
        }),
  };
  const score = (ability: Ability) =>
    rows.find((row) => row.ability === ability)!.score;
  const derive = (id: KitId, style: FightingStyle | undefined) =>
    equipmentProfile(STARTING_KITS[id].equipment, {
      modifiers: {
        strength: abilityModifier(score("strength")),
        dexterity: abilityModifier(score("dexterity")),
      },
      strengthScore: score("strength"),
      dexterityScore: score("dexterity"),
      proficiency: proficiencyBonus(1),
      ...training,
      masteries,
      ...(style === undefined ? {} : { fightingStyle: style }),
      criticalRange: criticalRange(definition, 1),
    });
  const kits = definition.kits.map((id) => {
    const kit = STARTING_KITS[id];
    const derived = derive(id, fightingStyle);
    return {
      id,
      name: kit.name,
      price: kitPrice(id),
      value: formatCoins(kitPrice(id)),
      items: kitItems(id).map(itemName),
      armorClass: derived.armorClass,
      attack: derived.attack,
      ...(derived.lightAttack === undefined
        ? {}
        : { lightAttack: derived.lightAttack }),
    };
  });
  const projection = {
    rows,
    // The points a point buy spends (#509).
    ...(spent === undefined
      ? {}
      : { pointBuy: { spent, points: POINT_BUY.points } }),
    skills: {
      chosen: skills.length,
      limit: skillCount,
      full: skills.length >= skillCount,
    },
    masteries: {
      chosen: masteries.length,
      limit: masteryCount,
      full: masteries.length >= masteryCount,
    },
    ...(expertise === undefined
      ? {}
      : {
          expertise: {
            chosen: expertise.length,
            limit: expertiseLimit,
            full: expertise.length >= expertiseLimit,
          },
        }),
    ...(spells === undefined
      ? {}
      : {
          spells: {
            cantrips: {
              chosen: spells.cantrips.length,
              limit: spellLimits.cantrips,
              full: spells.cantrips.length >= spellLimits.cantrips,
            },
            prepared: {
              chosen: spells.prepared.length,
              limit: spellLimits.prepared,
              full: spells.prepared.length >= spellLimits.prepared,
            },
            ...(spellbook === undefined
              ? {}
              : {
                  spellbook: {
                    chosen: spellbook.length,
                    limit: spellbookLimit,
                    full: spellbook.length >= spellbookLimit,
                  },
                }),
          },
        }),
    kits,
    fightingStyles:
      fightingStyle === undefined
        ? []
        : (Object.keys(FIGHTING_STYLES) as FightingStyle[]).map((style) =>
            fightingStyleUse(style, derive(kitChosen, style)),
          ),
    unfinished,
  };
  if (Object.keys(unfinished).length > 0) {
    return projection;
  }
  const sheet = buildCharacter(
    "0".repeat(32),
    "Preview",
    dice,
    choices,
    classId,
  );
  return {
    ...projection,
    sheet: {
      abilities: sheet.abilities,
      profile: characterProfile(sheet),
      carrying: characterCarrying(sheet, perStrength),
    },
  };
}

/** What a sheet's Ability Score Improvements add to `ability`. */
function improvementTo(
  improvements: readonly AbilityScoreImprovement[],
  ability: Ability,
): number {
  return improvements.reduce((sum, entry) => sum + (entry[ability] ?? 0), 0);
}

export function validateCharacter(value: unknown): CharacterSheet {
  if (
    !isRecord(value) ||
    !SHEET_KEYS.every((key) => Object.hasOwn(value, key)) ||
    !Object.keys(value).every(
      (key) =>
        SHEET_KEYS.includes(key) ||
        CLASS_CHOICE_KEYS.includes(key) ||
        key === "copiedSpells" ||
        // Dice or base scores (#509), checked below.
        key === "abilityRolls" ||
        key === "baseScores",
    )
  ) {
    throw new Error("Invalid character sheet.");
  }
  const sheet = value as CharacterSheet;
  if (typeof sheet.id !== "string" || !/^[a-f0-9]{32}$/.test(sheet.id)) {
    throw new Error("Invalid character identity.");
  }
  validateName(sheet.name);
  if (!isClassId(sheet.class)) {
    throw new Error("Unsupported character class.");
  }
  const definition = CLASSES[sheet.class];
  // Rolled dice, or base scores from the standard array or point buy
  // (#509): exactly one.
  const rolls = sheet.abilityRolls as unknown;
  let baseScore: (ability: Ability) => number;
  if (sheet.baseScores === undefined) {
    if (
      !isRecord(rolls) ||
      Object.keys(rolls).length !== 6 ||
      !ABILITIES.every((ability) => isRoll(rolls[ability]))
    ) {
      throw new Error("Invalid ability dice.");
    }
    baseScore = (ability) => keptTotal(sheet.abilityRolls![ability]);
  } else {
    if (rolls !== undefined) {
      throw new Error("Invalid ability scores: dice or base scores, not both.");
    }
    const scores = validatePointScores(sheet.baseScores);
    checkPointBuyCost(scores);
    baseScore = (ability) => scores[ability];
  }
  const increase = validateIncrease(sheet.backgroundIncrease);
  const improvements = validateImprovements(sheet.abilityScoreImprovements);
  if (
    !isRecord(sheet.abilities) ||
    Object.keys(sheet.abilities).length !== 6 ||
    !ABILITIES.every(
      (ability) =>
        sheet.abilities[ability] ===
        baseScore(ability) +
          (increase[ability] ?? 0) +
          improvementTo(improvements, ability),
    )
  ) {
    throw new Error(
      "Ability scores must equal their kept dice or base scores plus the background increase and any Ability Score Improvements.",
    );
  }
  for (const ability of ABILITIES) {
    abilityModifier(sheet.abilities[ability]);
  }
  const skills = validateSkills(definition, sheet.skills);
  validateClassStyle(definition, sheet.fightingStyle);
  try {
    readLoadout(sheet.equipment);
  } catch {
    throw new Error("Unsupported character equipment.");
  }
  if (!Array.isArray(sheet.stowed) || !sheet.stowed.every(isItemId)) {
    throw new Error("Invalid stowed gear.");
  }
  validateAmmunition(sheet.ammunition);
  validateTreasure(sheet.treasure);
  if (!Number.isSafeInteger(sheet.purse) || sheet.purse < 0) {
    throw new Error("Invalid purse.");
  }
  if (
    !Array.isArray(sheet.magicItems) ||
    sheet.magicItems.length > MAX_EARNED + MAX_TOWN_ITEMS
  ) {
    throw new Error("Invalid magic items.");
  }
  const held = readHeldMagicItems(sheet.magicItems, TREASURE_ID);
  if (held.filter(({ id }) => TREASURE_ID.test(id)).length > MAX_EARNED) {
    throw new Error("Invalid magic items.");
  }
  validateIds(sheet.finds, TREASURE_ID, "Invalid finds.");
  validateIds(sheet.xpAwards, AWARD_ID, "Invalid XP awards.");
  if (sheet.level !== levelForXp(sheet.xp, classMaxLevel(definition))) {
    throw new Error("Character level differs from experience points.");
  }
  // A new level may leave Expertise (#343) and spells (#341, `spellsOwed`)
  // still to choose, and spells to write into a spellbook (#343).
  validateSheetExpertise(definition, sheet.level, skills, sheet.expertise);
  const spellbook = validateSpellbook(
    definition,
    sheet.level,
    sheet.spellbook,
    "sheet",
  );
  const copied = validateCopiedSpells(
    definition,
    sheet.level,
    spellbook,
    sheet.copiedSpells,
  );
  validateSpellChoices(definition, sheet.level, sheet.spells, {
    divineOrder: validateDivineOrder(definition, sheet.divineOrder),
    spellbook: spellbook === undefined ? undefined : [...spellbook, ...copied],
    partial: true,
  });
  // Each level choice (#286) is an Ability Score Improvement and its level's
  // new masteries, made together; a sheet may still owe its latest one.
  if (
    improvements.length > abilityScoreImprovementCount(definition, sheet.level)
  ) {
    throw new Error("Too many Ability Score Improvements for the level.");
  }
  validateSheetMasteries(
    definition,
    sheet.weaponMasteries,
    masteriesHeld(definition, improvements.length),
  );
  if (
    !Number.isInteger(sheet.hp) ||
    sheet.hp < 0 ||
    sheet.hp > characterProfile(sheet).maxHp
  ) {
    throw new Error("Invalid character health.");
  }
  return structuredClone(sheet);
}

/** A feature as the sheet shows it. */
export type Feature = Readonly<{
  id: string;
  name: string;
  text: string;
}>;

export type CharacterProfile = Readonly<{
  level: Level;
  proficiencyBonus: number;
  maxHp: number;
  armorClass: number;
  initiative: number;
  modifiers: Readonly<Record<Ability, number>>;
  savingThrows: Readonly<
    Record<Ability, Readonly<{ bonus: number; proficient: boolean }>>
  >;
  skills: readonly Readonly<{
    id: SkillId;
    name: string;
    ability: Ability;
    bonus: number;
    proficient: boolean;
    /** Expertise doubles the proficiency bonus in `bonus` (#306). */
    expertise?: true;
  }>[];
  /** The tools it is proficient with, by name (#306); absent with none. */
  tools?: readonly string[];
  /** What it has equipped, by name, in the sheet's order. */
  equipment: readonly Readonly<{ id: ItemId; name: string }>[];
  /** The attack with the weapon it holds first. */
  attack: AttackProfile;
  /** The Light property's extra attack with a second light weapon. */
  lightAttack?: AttackProfile;
  /**
   * Whether the Fighting Style applies with what it has equipped, for a
   * class with one.
   */
  fightingStyle?: FightingStyleUse;
  /** Sneak Attack's extra damage dice, for a class with it (#306). */
  sneakAttack?: Readonly<{ dice: number; sides: number }>;
  /** Armour worn below its Strength requirement (speed -10 ft, not used without positions). */
  strengthShortfall?: Readonly<{ armour: string; strength: number }>;
  /**
   * Body armour worn without the class's training, by name: disadvantage on
   * Strength and Dexterity rolls (see `abilityDisadvantages`).
   */
  untrainedArmour?: string;
  /** A shield carried without the class's training: it adds no AC. */
  untrainedShield?: true;
  /** Second Wind's healing (dice + level), for a class that has it. */
  secondWind?: Readonly<{
    healing: Readonly<{ dice: number; sides: number; modifier: number }>;
  }>;
  /**
   * Each feature with uses at this level, by feature id (#333): how many,
   * and what a short and a long rest restore.
   */
  featureUses: Readonly<Record<string, FeatureUsesProfile>>;
  /** The hit-dice pool (#333): one die of the class's hit die per level. */
  hitDice: Readonly<{ count: number; sides: number }>;
  /** Its spellcasting (#336), for a class that casts spells. */
  spellcasting?: SpellcastingProfile;
  /**
   * Arcane Recovery (#340): once per long rest, a short rest regains spent
   * spell slots totalling up to `slotLevels` levels.
   */
  arcaneRecovery?: Readonly<{ slotLevels: number }>;
  /**
   * Channel Divinity (#341): the spell save DC its effects use, Divine
   * Spark's dice + Wisdom modifier, and Preserve Life's pool once it has
   * it (five times the level).
   */
  channelDivinity?: Readonly<{
    saveDc: number;
    divineSpark: Readonly<{ dice: number; sides: number; modifier: number }>;
    preserveLife?: number;
    /** Sear Undead's dice (#342): the Wisdom modifier, at least one. */
    searUndead?: Readonly<{ dice: number; sides: number }>;
  }>;
  /** Cunning Action (#307): it can Hide as a bonus action. */
  cunningAction?: true;
  /** Steady Aim (#307): a bonus action for advantage on its next attack. */
  steadyAim?: true;
  /** Fast Hands (#307): a second object interaction takes the bonus action. */
  fastHands?: true;
  /** Second-Story Work (#307): Dexterity for Strength to climb and jump. */
  secondStoryWork?: true;
  /**
   * Cunning Strike (#308): Sneak Attack dice can be given up for an effect,
   * whose saving throw is against `dc` (8 + Dexterity modifier + proficiency).
   */
  cunningStrike?: Readonly<{ dc: number }>;
  /** Uncanny Dodge (#308): its reaction halves a hit's damage. */
  uncannyDodge?: true;
  /** Attacks per Attack action: 2 with Extra Attack from level 5 (#287). */
  attacksPerAction: number;
  features: readonly Feature[];
  nextLevelXp: number | undefined;
}>;

/** The lowest d20 roll that is a critical hit at `level`: 20 unless a feature lowers it. */
function criticalRange(definition: ClassDefinition, level: Level): 19 | 20 {
  return effects(definition, level, "critical-range").reduce<19 | 20>(
    (range, { effect }) => (effect.range < range ? effect.range : range),
    20,
  );
}

/**
 * The features that give a character advantage on checks with `skill`, by
 * name, such as the Champion's Remarkable Athlete on Athletics.
 */
export function checkAdvantages(
  sheet: Pick<CharacterSheet, "class" | "level">,
  skill: SkillId,
): readonly string[] {
  return effects(classOf(sheet), sheet.level, "check-advantage")
    .filter(({ effect }) => effect.skills.includes(skill))
    .map(({ feature }) =>
      typeof feature.name === "string" ? feature.name : feature.id,
    );
}

/**
 * The sides of Tactical Mind's die (#315), for a character with it: a use of
 * Second Wind adds one such die to a check it has just failed.
 */
export function tacticalMindDie(
  sheet: Pick<CharacterSheet, "class" | "level">,
): number | undefined {
  return effects(classOf(sheet), sheet.level, "tactical-mind")[0]?.effect.sides;
}

/**
 * The features that give a character advantage on its initiative rolls
 * (#315), by name, such as the Champion's Remarkable Athlete.
 */
export function initiativeAdvantages(
  sheet: Pick<CharacterSheet, "class" | "level">,
): readonly string[] {
  return effects(classOf(sheet), sheet.level, "initiative-advantage").map(
    ({ feature }) =>
      typeof feature.name === "string" ? feature.name : feature.id,
  );
}

/**
 * The named sources of disadvantage on every D20 Test `sheet` makes with
 * `ability`: its checks, its saving throws and, for Dexterity, its
 * initiative. Body armour worn without the class's training gives it on
 * Strength and Dexterity (SRD 5.2), as "Chain mail (untrained)". Attack rolls
 * get the same source from the equipment profile.
 */
export function abilityDisadvantages(
  sheet: Pick<CharacterSheet, "class" | "equipment" | "divineOrder">,
  ability: Ability,
): readonly string[] {
  if (ability !== "strength" && ability !== "dexterity") {
    return [];
  }
  const armour = untrainedArmour(
    sheet.equipment,
    trainingOf(classOf(sheet), sheet.divineOrder).armourTraining,
  );
  return armour === undefined ? [] : [untrainedSource(armour)];
}

/** The fields a profile is derived from. */
type ProfiledSheet = Pick<
  CharacterSheet,
  | "class"
  | "abilities"
  | "abilityScoreImprovements"
  | "level"
  | "skills"
  | "fightingStyle"
  | "expertise"
  | "spells"
  | "divineOrder"
  | "spellbook"
  | "copiedSpells"
  | "equipment"
  | "weaponMasteries"
  | "magicItems"
>;

/** Whether `sheet` has Expertise in `skill` (#306). */
export function hasExpertise(
  sheet: Pick<CharacterSheet, "expertise">,
  skill: SkillId,
): boolean {
  return sheet.expertise?.includes(skill) === true;
}

/**
 * The proficiency bonus a check with `skill` adds: none without the skill,
 * the bonus with it, and twice the bonus with Expertise in it (#306).
 */
export function skillProficiency(
  sheet: Pick<CharacterSheet, "level" | "skills" | "expertise">,
  skill: SkillId,
): number {
  const proficiency = proficiencyBonus(sheet.level);
  return hasExpertise(sheet, skill)
    ? proficiency * 2
    : sheet.skills.includes(skill)
      ? proficiency
      : 0;
}

/**
 * The proficiency bonus a check with `tool` adds (#309): the bonus when the
 * sheet's class is proficient with it, none otherwise.
 */
export function toolProficiency(
  sheet: Pick<CharacterSheet, "class" | "level">,
  tool: ToolId,
): number {
  return classOf(sheet).toolProficiencies.includes(tool)
    ? proficiencyBonus(sheet.level)
    : 0;
}

/**
 * The fields `characterProfile` reads, in a fixed order. A field missing
 * here fails to compile, so the cache below never ignores one.
 */
const PROFILED_FIELDS = Object.keys({
  class: true,
  abilities: true,
  abilityScoreImprovements: true,
  level: true,
  skills: true,
  fightingStyle: true,
  expertise: true,
  spells: true,
  divineOrder: true,
  spellbook: true,
  copiedSpells: true,
  equipment: true,
  weaponMasteries: true,
  magicItems: true,
} satisfies Record<keyof ProfiledSheet, true>) as (keyof ProfiledSheet)[];

/**
 * The last profile made for each equipment list, with the fields it was made
 * from (#321). The engine builds a fresh sheet for each look at the
 * character, but from the same field objects, and sheets are never mutated,
 * so the same objects mean the same profile.
 */
const profiles = new WeakMap<
  ProfiledSheet["equipment"],
  Readonly<{ fields: readonly unknown[]; profile: CharacterProfile }>
>();

/**
 * Every number derived from a sheet's class, scores, level, equipment and
 * choices.
 */
export function characterProfile(sheet: ProfiledSheet): CharacterProfile {
  const fields = PROFILED_FIELDS.map((field) => sheet[field]);
  const cached = profiles.get(sheet.equipment);
  if (cached?.fields.every((value, i) => value === fields[i]) === true) {
    return cached.profile;
  }
  const profile = profileOf(sheet);
  profiles.set(sheet.equipment, { fields, profile });
  return profile;
}

function profileOf(sheet: ProfiledSheet): CharacterProfile {
  const definition = classOf(sheet);
  const level = sheet.level;
  const proficiency = proficiencyBonus(level);
  const modifiers = Object.fromEntries(
    ABILITIES.map((ability) => [
      ability,
      abilityModifier(sheet.abilities[ability]),
    ]),
  ) as Record<Ability, number>;
  const gear = equipmentProfile(sheet.equipment, {
    modifiers,
    strengthScore: sheet.abilities.strength,
    dexterityScore: sheet.abilities.dexterity,
    proficiency,
    ...trainingOf(definition, sheet.divineOrder),
    masteries: sheet.weaponMasteries,
    ...(sheet.fightingStyle === undefined
      ? {}
      : { fightingStyle: sheet.fightingStyle }),
    criticalRange: criticalRange(definition, level),
  });
  const styleUse =
    sheet.fightingStyle === undefined
      ? undefined
      : fightingStyleUse(sheet.fightingStyle, gear);
  // The DC of a save against the character's Dexterity-based features,
  // such as Cunning Strike (#308): 8 + Dexterity modifier + proficiency.
  const dexterityDc = 8 + modifiers.dexterity + proficiency;
  const features = classFeatures(definition, level).map((feature) => {
    const context = {
      level,
      uses: feature.uses?.[level] ?? 0,
      weaponMasteries: sheet.weaponMasteries,
      ...(sheet.fightingStyle === undefined || styleUse === undefined
        ? {}
        : { fightingStyle: sheet.fightingStyle, fightingStyleUse: styleUse }),
      expertise: sheet.expertise ?? [],
      ...(sheet.divineOrder === undefined
        ? {}
        : { divineOrder: sheet.divineOrder }),
      abilityScoreImprovements: sheet.abilityScoreImprovements,
      dexterityDc,
      modifiers,
    };
    const name =
      typeof feature.name === "string" ? feature.name : feature.name(context);
    return {
      id: feature.id,
      // A subclass feature is named after its subclass: "Champion: …".
      name:
        feature.subclass === undefined ? name : `${feature.subclass}: ${name}`,
      text:
        typeof feature.text === "string" ? feature.text : feature.text(context),
    };
  });
  const [wind] = effects(definition, level, "second-wind");
  const [sneak] = effects(definition, level, "sneak-attack");
  const [channel] = effects(definition, level, "channel-divinity");
  const [preserve] = effects(definition, level, "preserve-life");
  const [sear] = effects(definition, level, "sear-undead");
  const always = alwaysPrepared(definition, level);
  const casting = definition.spellcasting;
  const has = (kind: FeatureEffect["kind"]) =>
    effects(definition, level, kind).length > 0;
  const hitDie = definition.hitDie;
  return {
    level,
    proficiencyBonus: proficiency,
    maxHp:
      hitDie +
      modifiers.constitution +
      (level - 1) * (hitDie / 2 + 1 + modifiers.constitution),
    armorClass: gear.armorClass,
    equipment: sheet.equipment.map((id) => ({ id, name: itemName(id) })),
    initiative: modifiers.dexterity,
    modifiers,
    savingThrows: Object.fromEntries(
      ABILITIES.map((ability) => {
        const proficient = definition.savingThrows.includes(ability);
        return [
          ability,
          {
            bonus: modifiers[ability] + (proficient ? proficiency : 0),
            proficient,
          },
        ];
      }),
    ) as Record<Ability, { bonus: number; proficient: boolean }>,
    skills: (Object.keys(SKILLS) as SkillId[]).map((id) => {
      const { name, ability } = SKILLS[id];
      return {
        id,
        name,
        ability,
        // A Divine Order may add to some skills (#339).
        bonus:
          modifiers[ability] +
          skillProficiency(sheet, id) +
          (orderCheckBonus(sheet, id)?.value ?? 0),
        proficient: sheet.skills.includes(id),
        ...(sheet.expertise?.includes(id) === true
          ? { expertise: true as const }
          : {}),
      };
    }),
    ...(definition.toolProficiencies.length === 0
      ? {}
      : {
          tools: definition.toolProficiencies.map((id) => TOOL_ITEMS[id].name),
        }),
    attack: gear.attack,
    ...(gear.lightAttack === undefined
      ? {}
      : { lightAttack: gear.lightAttack }),
    ...(styleUse === undefined ? {} : { fightingStyle: styleUse }),
    ...(sneak === undefined
      ? {}
      : {
          sneakAttack: {
            dice: sneak.effect.dice[level],
            sides: sneak.effect.sides,
          },
        }),
    ...(gear.strengthShortfall === undefined
      ? {}
      : { strengthShortfall: gear.strengthShortfall }),
    ...(gear.untrainedArmour === undefined
      ? {}
      : { untrainedArmour: gear.untrainedArmour }),
    ...(gear.untrainedShield === true
      ? { untrainedShield: true as const }
      : {}),
    ...(wind === undefined
      ? {}
      : {
          secondWind: { healing: { ...wind.effect.healing, modifier: level } },
        }),
    featureUses: Object.fromEntries([
      ...classFeatures(definition, level).flatMap(({ id, uses, recovery }) =>
        uses === undefined || uses[level] === 0
          ? []
          : [[id, { max: uses[level], recovery }]],
      ),
      // Spell slots (#336) recover as feature uses do.
      ...(casting?.slots[level] ?? []).map((max, index) => [
        slotUsesId(index + 1),
        { max, recovery: SPELL_SLOT_RECOVERY },
      ]),
    ]),
    hitDice: { count: level, sides: hitDie },
    ...(casting === undefined || sheet.spells === undefined
      ? {}
      : {
          spellcasting: {
            ability: casting.ability,
            modifier: modifiers[casting.ability],
            // An attuned caster item's bonus (#537).
            attackBonus:
              proficiency +
              modifiers[casting.ability] +
              attunedItems(sheet).reduce(
                (sum, id) => sum + (CASTER_ITEMS[id].spellAttack ?? 0),
                0,
              ),
            saveDc: 8 + proficiency + modifiers[casting.ability],
            cantrips: sheet.spells.cantrips,
            prepared: sheet.spells.prepared,
            slots: casting.slots[level],
            // A Wizard's spellbook (#340), with what it copied (#346).
            ...(sheet.spellbook === undefined
              ? {}
              : { spellbook: spellbookOf(sheet)! }),
            // The Life Domain's (#341).
            ...(always.length === 0 ? {} : { alwaysPrepared: always }),
            ...(has("disciple-of-life")
              ? { discipleOfLife: true as const }
              : {}),
            // The Evoker's (#343).
            ...(has("potent-cantrip") ? { potentCantrip: true as const } : {}),
            // Memorize Spell (#344).
            ...(has("memorize-spell") ? { memorizeSpell: true as const } : {}),
          },
        }),
    // Channel Divinity (#341), against the spell save DC.
    ...(channel === undefined || casting === undefined
      ? {}
      : {
          channelDivinity: {
            saveDc: 8 + proficiency + modifiers[casting.ability],
            divineSpark: {
              dice: channel.effect.divineSpark.dice[level],
              sides: channel.effect.divineSpark.sides,
              modifier: modifiers[casting.ability],
            },
            ...(preserve === undefined
              ? {}
              : { preserveLife: preserve.effect.perLevel * level }),
            // Sear Undead (#342).
            ...(sear === undefined
              ? {}
              : {
                  searUndead: {
                    dice: Math.max(1, modifiers[casting.ability]),
                    sides: sear.effect.sides,
                  },
                }),
          },
        }),
    // Arcane Recovery (#340): spell slot levels a short rest regains.
    ...(has("arcane-recovery")
      ? { arcaneRecovery: { slotLevels: Math.ceil(level / 2) } }
      : {}),
    ...(has("cunning-action") ? { cunningAction: true as const } : {}),
    ...(has("steady-aim") ? { steadyAim: true as const } : {}),
    ...(has("fast-hands") ? { fastHands: true as const } : {}),
    ...(has("second-story-work") ? { secondStoryWork: true as const } : {}),
    ...(has("cunning-strike") ? { cunningStrike: { dc: dexterityDc } } : {}),
    ...(has("uncanny-dodge") ? { uncannyDodge: true as const } : {}),
    attacksPerAction: effects(definition, level, "extra-attack").reduce(
      (most, { effect }) => Math.max(most, effect.attacks),
      1,
    ),
    features,
    nextLevelXp: nextLevelXp(level, classMaxLevel(definition)),
  };
}

/** What the character holds, as an adventure starts with it. */
export function possessionsOf(sheet: CharacterSheet): Possessions {
  return {
    equipment: sheet.equipment,
    stowed: sheet.stowed,
    ammunition: sheet.ammunition,
    treasure: sheet.treasure,
    purse: sheet.purse,
    magicItems: sheet.magicItems,
  };
}

/** The carrying capacity setting (#506): pounds per point of Strength. */
export type CarryingSetting = GameSettings["carryingCapacity"];

/**
 * The weight a character carries and the most it can, in pounds; no
 * capacity when the setting is unlimited (#506).
 */
export type Carrying = Readonly<{ weight: number; capacity?: number }>;

/** Weight carried in addition to gear, ammunition and coins between adventures. */
export function packWeight(
  sheet: Pick<CharacterSheet, "treasure" | "magicItems">,
) {
  return (
    sheet.treasure.length * TREASURE_WEIGHT +
    sheet.magicItems.filter(({ potion }) => potion !== undefined).length *
      POTION_WEIGHT
  );
}

/**
 * What a sheet carries between adventures: its gear, its ammunition, its
 * treasure and its purse, against its Strength score × the carrying
 * capacity setting (#224, #506).
 */
export function characterCarrying(
  sheet: Pick<
    CharacterSheet,
    | "abilities"
    | "equipment"
    | "stowed"
    | "ammunition"
    | "treasure"
    | "purse"
    | "magicItems"
  >,
  perStrength: CarryingSetting = DEFAULT_SETTINGS.carryingCapacity,
): Carrying {
  const capacity = carryingCapacity(sheet.abilities.strength, perStrength);
  return {
    weight: loadWeight({
      equipment: sheet.equipment,
      stowed: sheet.stowed,
      ammunition: sheet.ammunition,
      purse: sheet.purse,
      other: packWeight(sheet),
    }),
    ...(Number.isFinite(capacity) ? { capacity } : {}),
  };
}

/**
 * The sheet after a surviving adventure: its possessions are replaced with
 * what it held at the end, each find and XP award not earned before is added
 * to the ledger, the level follows the XP, and the rest between adventures
 * restores every hit point. Settling the same adventure again changes
 * nothing.
 */
export function settleCharacter(
  sheet: CharacterSheet,
  settlement: Settlement,
): CharacterSheet {
  const awards = settlement.xp.filter(({ id }) => !sheet.xpAwards.includes(id));
  const finds = [
    ...[...settlement.finds, ...settlement.coin].map(({ id }) => id),
    ...settlement.sold,
    ...settlement.gear,
  ].filter(
    (id, index, all) => !sheet.finds.includes(id) && all.indexOf(id) === index,
  );
  const xp = sheet.xp + awards.reduce((sum, award) => sum + award.xp, 0);
  const level = levelForXp(xp, classMaxLevel(classOf(sheet)));
  // A spell its new level always prepares (#341) frees its choice.
  const always = alwaysPrepared(classOf(sheet), level);
  const raised = {
    ...sheet,
    xp,
    level,
    ...(sheet.spells === undefined
      ? {}
      : {
          spells: {
            cantrips: sheet.spells.cantrips,
            prepared: sheet.spells.prepared.filter(
              (id) => !always.includes(id),
            ),
          },
        }),
  };
  return validateCharacter({
    ...raised,
    hp: characterProfile(raised).maxHp,
    equipment: settlement.possessions.equipment,
    stowed: settlement.possessions.stowed,
    ammunition: settlement.possessions.ammunition,
    treasure: settlement.possessions.treasure.map(
      ({ id, name, description, value }) => ({ id, name, description, value }),
    ),
    purse: settlement.possessions.purse,
    // The rest between adventures gives each wand all its charges (#346).
    magicItems: rechargedBetweenAdventures(settlement.possessions.magicItems),
    finds: [...sheet.finds, ...finds],
    xpAwards: [...sheet.xpAwards, ...awards.map(({ id }) => id)],
  });
}

/**
 * A caster's numbers (#336): its spellcasting ability and modifier, spell
 * attack bonus (proficiency + modifier + its attuned caster items' bonus,
 * #537), spell save DC (8 + proficiency + modifier), cantrips known, spells prepared and spell slots by level, 1st
 * first. Its slots are also feature uses, `spell-slots-1` and on, so rests
 * restore them as they restore features.
 */
export type SpellcastingProfile = Readonly<{
  ability: Ability;
  modifier: number;
  attackBonus: number;
  saveDc: number;
  cantrips: readonly SpellId[];
  prepared: readonly SpellId[];
  slots: readonly number[];
  /** The spells in its spellbook (#340), for a class with one. */
  spellbook?: readonly SpellId[];
  /** The spells always prepared (#341, the Life Domain's), when any. */
  alwaysPrepared?: readonly SpellId[];
  /** Disciple of Life (#341): slot healing heals 2 + the slot level more. */
  discipleOfLife?: true;
  /** Potent Cantrip (#343): a cantrip's miss or saved damage is halved. */
  potentCantrip?: true;
  /**
   * Memorize Spell (#344): a short rest may swap one prepared levelled spell
   * for another in the spellbook, for the rest of the adventure.
   */
  memorizeSpell?: true;
}>;

/**
 * The name of the feature, or the spell slots (#336), whose uses
 * `featureId` tracks: "Second Wind", "1st-level spell slots".
 */
export function featureUsesName(
  profile: Pick<CharacterProfile, "features">,
  featureId: string,
): string {
  const slotLevel = slotLevelOf(featureId);
  if (slotLevel !== undefined) {
    return `${ordinal(slotLevel)}-level spell slots`;
  }
  return profile.features.find(({ id }) => id === featureId)?.name ?? featureId;
}

/** The feature-uses id Arcane Recovery's use is tracked under (#340). */
export const ARCANE_RECOVERY = "arcane-recovery";

/** The lowest spell slot level Arcane Recovery can't regain (SRD 5.2). */
const ARCANE_RECOVERY_SLOT_LIMIT = 6;

/** Why Arcane Recovery (#340) regains nothing now. */
export type ArcaneRecoveryRefusal = Readonly<{
  code:
    | "no-arcane-recovery"
    | "not-short-rest"
    | "arcane-recovery-used"
    | "no-slot-spent";
  reason: string;
}>;

/**
 * Arcane Recovery (#340, SRD 5.2) on a rest of kind `rest`, for a
 * character with `profile` and `uses` left of each feature: once per long
 * rest, on a short rest only, it regains spent spell slots totalling up to
 * its `slotLevels`, highest slots first, none of 6th level or higher. The
 * slots regained by level, each with its uses after; or why none are.
 */
export function arcaneRecovery(
  profile: Pick<CharacterProfile, "arcaneRecovery" | "featureUses">,
  uses: Readonly<Record<string, number>>,
  rest: "short" | "long",
):
  | Readonly<{
      regained: readonly Readonly<{
        featureId: string;
        level: number;
        count: number;
        uses: number;
        max: number;
      }>[];
    }>
  | Readonly<{ rejection: ArcaneRecoveryRefusal }> {
  const refuse = (
    code: ArcaneRecoveryRefusal["code"],
    reason: string,
  ): Readonly<{ rejection: ArcaneRecoveryRefusal }> => ({
    rejection: { code, reason },
  });
  if (profile.arcaneRecovery === undefined) {
    return refuse("no-arcane-recovery", "You don't have Arcane Recovery.");
  }
  if (rest !== "short") {
    return refuse(
      "not-short-rest",
      "Arcane Recovery works only on a short rest.",
    );
  }
  const max = profile.featureUses[ARCANE_RECOVERY]?.max ?? 0;
  if ((uses[ARCANE_RECOVERY] ?? max) === 0) {
    return refuse(
      "arcane-recovery-used",
      "You have used Arcane Recovery since your last long rest.",
    );
  }
  let budget = profile.arcaneRecovery.slotLevels;
  const regained = Object.entries(profile.featureUses)
    .flatMap(([featureId, { max: most }]) => {
      const level = slotLevelOf(featureId);
      return level === undefined || level >= ARCANE_RECOVERY_SLOT_LIMIT
        ? []
        : [{ featureId, level, max: most, left: uses[featureId] ?? most }];
    })
    .sort((a, b) => b.level - a.level)
    .flatMap(({ featureId, level, max: most, left }) => {
      const count = Math.min(most - left, Math.floor(budget / level));
      budget -= count * level;
      return count === 0
        ? []
        : [{ featureId, level, count, uses: left + count, max: most }];
    });
  return regained.length === 0
    ? refuse("no-slot-spent", "You have no spent spell slot to regain.")
    : { regained };
}

/** A feature's uses at a level and how they come back (#333). */
export type FeatureUsesProfile = Readonly<{
  max: number;
  recovery: FeatureRecovery;
}>;

/** A choice a new level asks for, made on the sheet (#286). */
export type LevelUpChoice = "ability-score-improvement" | "weapon-mastery";

/** What changed when a character went up a level, for the level-up card. */
export type LevelUpChanges = Readonly<{
  from: Level;
  to: Level;
  maxHp: Readonly<{ before: number; after: number }>;
  proficiencyBonus: Readonly<{ before: number; after: number }>;
  /** Second Wind's uses and healing modifier (1d10 + level), for a class with it. */
  secondWind?: Readonly<{
    before: Readonly<{ uses: number; modifier: number }>;
    after: Readonly<{ uses: number; modifier: number }>;
  }>;
  /** Sneak Attack's dice, for a class with it, when they grow (#307). */
  sneakAttack?: Readonly<{ before: number; after: number }>;
  /** How many kinds of weapon the character masters. */
  weaponMasteries: Readonly<{ before: number; after: number }>;
  /**
   * A caster's spells (#341): its slots and prepared count before and
   * after, the spells now always prepared, the spells of a new slot level
   * it may now prepare, and how many more it must prepare before the next
   * adventure.
   */
  spells?: Readonly<{
    slots: Readonly<{ before: readonly number[]; after: readonly number[] }>;
    /** Cantrips known (#342): a new one is learned on the sheet. */
    cantrips: Readonly<{ before: number; after: number }>;
    prepared: Readonly<{ before: number; after: number }>;
    alwaysPrepared: readonly SpellId[];
    newSpells: readonly SpellId[];
    owed: number;
    /** Cantrips still to learn before the next adventure (#342). */
    cantripsOwed: number;
    /**
     * For a class with a spellbook (#343): the spells still to write into
     * it before the next adventure, and those it may write.
     */
    spellbookOwed?: number;
    spellbookOptions?: readonly SpellId[];
  }>;
  /**
   * Expertise a new feature asks for (#343, Scholar): how many to choose on
   * the sheet before the next adventure, and the skills it may be in.
   */
  expertise?: Readonly<{ owed: number; options: readonly SkillId[] }>;
  /** The class features gained, in the sheet's order. */
  features: readonly Feature[];
  /**
   * The choices still to make before the next adventure: an Ability Score
   * Improvement and its level's new weapon mastery.
   */
  choices: readonly LevelUpChoice[];
}>;

/** The changes from `before` to `after`, or undefined if the level held. */
export function levelUpChanges(
  before: ProfiledSheet,
  after: ProfiledSheet,
): LevelUpChanges | undefined {
  if (after.level === before.level) {
    return undefined;
  }
  const definition = classOf(after);
  const was = characterProfile(before);
  const now = characterProfile(after);
  const known = new Set(was.features.map(({ id }) => id));
  const wind = ({ secondWind, featureUses }: CharacterProfile) =>
    secondWind === undefined
      ? { uses: 0, modifier: 0 }
      : {
          uses: featureUses["second-wind"]?.max ?? 0,
          modifier: secondWind.healing.modifier,
        };
  return {
    from: before.level,
    to: after.level,
    maxHp: { before: was.maxHp, after: now.maxHp },
    proficiencyBonus: {
      before: was.proficiencyBonus,
      after: now.proficiencyBonus,
    },
    ...(now.secondWind === undefined
      ? {}
      : { secondWind: { before: wind(was), after: wind(now) } }),
    ...(now.sneakAttack === undefined ||
    now.sneakAttack.dice === was.sneakAttack?.dice
      ? {}
      : {
          sneakAttack: {
            before: was.sneakAttack?.dice ?? 0,
            after: now.sneakAttack.dice,
          },
        }),
    weaponMasteries: {
      before: definition.weaponMasteries[before.level],
      after: definition.weaponMasteries[after.level],
    },
    ...(definition.spellcasting === undefined || after.spells === undefined
      ? {}
      : { spells: spellChanges(definition, before, after) }),
    // Scholar's Expertise (#343), chosen on the sheet.
    ...(expertiseOwed(after) === 0
      ? {}
      : {
          expertise: {
            owed: expertiseOwed(after),
            options: expertiseOptions(after),
          },
        }),
    features: now.features.filter(({ id }) => !known.has(id)),
    choices: levelChoicesOwed(after),
  };
}

/** A caster's spell changes from `before` to `after` (#341). */
function spellChanges(
  definition: ClassDefinition,
  before: ProfiledSheet,
  after: ProfiledSheet,
): NonNullable<LevelUpChanges["spells"]> {
  const casting = definition.spellcasting!;
  const was = alwaysPrepared(definition, before.level);
  const highest = casting.slots[before.level].length;
  const owed = spellsOwed({ ...after, spells: after.spells! });
  return {
    slots: {
      before: casting.slots[before.level],
      after: casting.slots[after.level],
    },
    cantrips: {
      before: spellCounts(definition, before.level, before.divineOrder)
        .cantrips,
      after: spellCounts(definition, after.level, after.divineOrder).cantrips,
    },
    prepared: {
      before: casting.prepared[before.level],
      after: casting.prepared[after.level],
    },
    alwaysPrepared: alwaysPrepared(definition, after.level).filter(
      (id) => !was.includes(id),
    ),
    newSpells: preparableSpells(after).filter(
      (id) => SPELLS[id].level > highest,
    ),
    owed: owed.prepared,
    cantripsOwed: owed.cantrips,
    // A Wizard's spellbook (#343).
    ...(after.spellbook === undefined
      ? {}
      : {
          spellbookOwed: spellbookOwed(after),
          spellbookOptions: spellbookOptions(after),
        }),
  };
}

/**
 * The choices the sheet's pending level choice asks for: an Ability Score
 * Improvement and, when that level brings one, a new weapon mastery (#308:
 * the Rogue's level 4 brings none). Empty when no choice is owed.
 */
export function levelChoicesOwed(
  sheet: Pick<CharacterSheet, "class" | "level" | "abilityScoreImprovements">,
): readonly LevelUpChoice[] {
  if (pendingLevelChoice(sheet) === undefined) {
    return [];
  }
  const definition = classOf(sheet);
  const made = sheet.abilityScoreImprovements.length;
  return masteriesHeld(definition, made + 1) > masteriesHeld(definition, made)
    ? ["ability-score-improvement", "weapon-mastery"]
    : ["ability-score-improvement"];
}

/** "Ability Score Improvement and weapon mastery", or the improvement alone. */
export function levelChoiceWords(
  sheet: Pick<CharacterSheet, "class" | "level" | "abilityScoreImprovements">,
): string {
  return levelChoicesOwed(sheet).includes("weapon-mastery")
    ? "Ability Score Improvement and weapon mastery"
    : "Ability Score Improvement";
}

/**
 * The level whose choice (an Ability Score Improvement and its new weapon
 * mastery, #286) the sheet still owes, or undefined. A character that owes
 * one cannot start another adventure.
 */
export function pendingLevelChoice(
  sheet: Pick<CharacterSheet, "class" | "level" | "abilityScoreImprovements">,
): Level | undefined {
  const next = improvementLevels(classOf(sheet))[
    sheet.abilityScoreImprovements.length
  ];
  return next !== undefined && next <= sheet.level ? next : undefined;
}

/**
 * The level-up card's view of the level a pending choice belongs to: from
 * the level below it to that level.
 */
export function pendingLevelUp(
  sheet: CharacterSheet,
): LevelUpChanges | undefined {
  const level = pendingLevelChoice(sheet);
  if (level === undefined) {
    return undefined;
  }
  return levelUpChanges(
    { ...sheet, level: (level - 1) as Level },
    { ...sheet, level },
  );
}

const capMessage = (ability: Ability, score: number) =>
  `${titleCase(ability)} is ${score}: an Ability Score Improvement can't raise a score above ${ABILITY_SCORE_CAP}.`;

/**
 * The weapons whose mastery `sheet` could add: every used one its class is
 * proficient with and that it has not mastered yet.
 */
export function masteryOptions(
  sheet: Pick<CharacterSheet, "class" | "weaponMasteries">,
): readonly WeaponId[] {
  return classMasteryWeapons(classOf(sheet)).filter(
    (id) => !sheet.weaponMasteries.includes(id),
  );
}

function validateNewMastery(sheet: CharacterSheet, value: unknown): WeaponId {
  if (
    typeof value !== "string" ||
    !isOneOf(classMasteryWeapons(classOf(sheet)), value)
  ) {
    throw new Error("Choose a kind of weapon to master.");
  }
  if (sheet.weaponMasteries.includes(value)) {
    throw new Error(
      `${sheet.name} already masters the ${WEAPONS[value].name.toLowerCase()}; choose another kind of weapon.`,
    );
  }
  return value;
}

/** The scores after `increase`, refusing any above ABILITY_SCORE_CAP. */
function improvedAbilities(
  abilities: Abilities,
  increase: AbilityScoreImprovement,
): Abilities {
  for (const ability of ABILITIES) {
    if (abilities[ability] + (increase[ability] ?? 0) > ABILITY_SCORE_CAP) {
      throw new Error(capMessage(ability, abilities[ability]));
    }
  }
  return Object.fromEntries(
    ABILITIES.map((ability) => [
      ability,
      abilities[ability] + (increase[ability] ?? 0),
    ]),
  ) as Abilities;
}

/**
 * The sheet with its pending level choice made: the Ability Score
 * Improvement raises its scores (none above ABILITY_SCORE_CAP) and the new
 * mastery is added. Every number is derived again from the new scores, so a
 * Constitution increase raises the maximum hit points for every level, and
 * current hit points rise with them. Refused unless a choice is pending and
 * `choice` is complete and legal.
 */
export function applyLevelChoice(
  sheet: CharacterSheet,
  choice: unknown,
): CharacterSheet {
  if (pendingLevelChoice(sheet) === undefined) {
    throw new Error(`${sheet.name} has no level choice to make.`);
  }
  // A level that brings no new mastery (#308) takes the improvement alone.
  const mastering = levelChoicesOwed(sheet).includes("weapon-mastery");
  if (
    !isRecord(choice) ||
    Object.keys(choice).sort().join(",") !==
      (mastering ? "increase,mastery" : "increase")
  ) {
    throw new Error("Invalid level choice.");
  }
  const increase = validateImprovement(choice.increase);
  const improved = {
    ...sheet,
    abilityScoreImprovements: [...sheet.abilityScoreImprovements, increase],
    abilities: improvedAbilities(sheet.abilities, increase),
    weaponMasteries: mastering
      ? [...sheet.weaponMasteries, validateNewMastery(sheet, choice.mastery)]
      : sheet.weaponMasteries,
  };
  const maxHp = characterProfile(improved).maxHp;
  const gained = maxHp - characterProfile(sheet).maxHp;
  return validateCharacter({
    ...improved,
    hp: Math.min(maxHp, Math.max(0, sheet.hp + gained)),
  });
}

/**
 * `sheet` with `prepared` as its prepared spells (#339, D8): its class's
 * count of different levelled spells from its list that it has slots for,
 * and from its spellbook for a class with one (#340). Its cantrips stay.
 * The library allows it only between adventures.
 */
export function prepareSpells(
  sheet: CharacterSheet,
  prepared: unknown,
): CharacterSheet {
  if (sheet.spells === undefined) {
    throw new Error(`${sheet.name} casts no spells.`);
  }
  if (!Array.isArray(prepared)) {
    throw new Error("Invalid prepared spells.");
  }
  // Every spell the level allows is chosen (#341).
  const { prepared: count } = spellCounts(
    classOf(sheet),
    sheet.level,
    sheet.divineOrder,
  );
  if (prepared.length !== count) {
    throw new Error(
      `Choose ${count} spells to prepare; ${prepared.length} chosen.`,
    );
  }
  return validateCharacter({
    ...sheet,
    spells: { cantrips: sheet.spells.cantrips, prepared: [...prepared] },
  });
}

/**
 * `sheet` having learned `learned` (#342), the cantrips a new level lets it
 * add: exactly as many as it owes, each on its class's list and not yet
 * known. Its cantrips are never swapped.
 */
export function learnCantrips(
  sheet: CharacterSheet,
  learned: unknown,
): CharacterSheet {
  if (sheet.spells === undefined) {
    throw new Error(`${sheet.name} casts no spells.`);
  }
  if (!Array.isArray(learned)) {
    throw new Error("Invalid cantrips.");
  }
  const { cantrips: owed } = spellsOwed(sheet);
  if (owed === 0) {
    throw new Error(`${sheet.name} has no cantrip to learn.`);
  }
  if (learned.length !== owed) {
    throw new Error(
      `Choose ${owed} ${owed === 1 ? "cantrip" : "cantrips"} to learn; ${learned.length} chosen.`,
    );
  }
  const open = learnableCantrips(sheet);
  if (
    new Set(learned).size !== learned.length ||
    !learned.every((id) => isOneOf(open, id))
  ) {
    throw new Error(
      `${sheet.name} learns only cantrips on its list it doesn't know: ${open.map((id) => SPELLS[id].name).join(", ")}.`,
    );
  }
  return validateCharacter({
    ...sheet,
    spells: {
      cantrips: [...sheet.spells.cantrips, ...(learned as SpellId[])],
      prepared: sheet.spells.prepared,
    },
  });
}

/**
 * `sheet` having written `written` into its spellbook (#343), the spells a
 * new level adds: exactly as many as it owes, each on its class's list,
 * not yet in the book, and of a level it has slots for.
 */
export function addToSpellbook(
  sheet: CharacterSheet,
  written: unknown,
): CharacterSheet {
  if (sheet.spellbook === undefined) {
    throw new Error(`${sheet.name} has no spellbook.`);
  }
  if (!Array.isArray(written)) {
    throw new Error("Invalid spellbook spells.");
  }
  const owed = spellbookOwed(sheet);
  if (owed === 0) {
    throw new Error(`${sheet.name} has no spells to write into the spellbook.`);
  }
  if (written.length !== owed) {
    throw new Error(
      `Choose ${owed} ${owed === 1 ? "spell" : "spells"} for your spellbook; ${written.length} chosen.`,
    );
  }
  const open = spellbookOptions(sheet);
  if (
    new Set(written).size !== written.length ||
    !written.every((id) => isOneOf(open, id))
  ) {
    throw new Error(
      `${sheet.name} writes into the spellbook only ${classOf(sheet).name} spells it lacks of a level it has slots for: ${open.map((id) => SPELLS[id].name).join(", ")}.`,
    );
  }
  // Each level's spells are of a level its own slots allowed (#343): with
  // several levels owed, the lowest spells fill the earliest levels.
  const levels = owedSpellbookLevels(sheet);
  const spellLevels = (written as SpellId[])
    .map((id) => SPELLS[id].level)
    .sort((a, b) => a - b);
  const over = spellLevels.findIndex(
    (level, index) => level > levels[index]!.highest,
  );
  if (over !== -1) {
    const { level, highest } = levels[over]!;
    const higher = levels.filter((owed) => owed.highest > highest).length;
    throw new Error(
      `${sheet.name}'s level ${level} spells are of a level its slots at level ${level} allow: at most ${higher} of these may be ${ordinal(highest + 1)}-level.`,
    );
  }
  return validateCharacter({
    ...sheet,
    spellbook: [...sheet.spellbook, ...(written as SpellId[])],
  });
}

/**
 * Why `sheet` can't copy the spell scroll it holds as `scrollId` into its
 * spellbook (#346), or undefined when it can: it needs a spellbook, the
 * scroll's spell on its class's list, of a level it has slots for and not
 * in its spellbook yet, and the coin.
 */
export function copyScrollRefusal(
  sheet: CharacterSheet,
  scrollId: string,
): string | undefined {
  const scroll = sheet.magicItems.find(({ id }) => id === scrollId);
  if (scroll?.scroll === undefined) {
    return `${sheet.name} holds no such spell scroll.`;
  }
  const book = spellbookOf(sheet);
  const casting = classOf(sheet).spellcasting;
  if (book === undefined || casting === undefined) {
    return `${sheet.name} has no spellbook to copy a spell into.`;
  }
  const spell = SPELLS[scroll.scroll];
  if (!casting.list.includes(scroll.scroll)) {
    return `${spell.name} isn't a ${classOf(sheet).name} spell.`;
  }
  if (book.includes(scroll.scroll)) {
    return `${spell.name} is in the spellbook already.`;
  }
  if (spell.level > casting.slots[sheet.level].length) {
    return `${spell.name} is ${ordinal(spell.level)}-level, and ${sheet.name} has no slots of that level yet.`;
  }
  const cost = copyCost(scroll.scroll);
  return sheet.purse < cost
    ? `Copying ${spell.name} costs ${formatCoins(cost)}, and ${sheet.name} has ${sheet.purse === 0 ? "no coin" : formatCoins(sheet.purse)}.`
    : undefined;
}

/**
 * `sheet` with the spell of the scroll it holds as `scrollId` copied into
 * its spellbook between adventures (#346, SRD 5.2): 50 gp a spell level
 * leaves its purse, and copying uses up the scroll. It may prepare the spell
 * from then on. Throws with `copyScrollRefusal`'s reason when it can't.
 */
export function copyScroll(
  sheet: CharacterSheet,
  scrollId: string,
): CharacterSheet {
  const refusal = copyScrollRefusal(sheet, scrollId);
  if (refusal !== undefined) {
    throw new Error(refusal);
  }
  const scroll = sheet.magicItems.find(({ id }) => id === scrollId)!;
  const spell = scroll.scroll!;
  return validateCharacter({
    ...sheet,
    copiedSpells: [...(sheet.copiedSpells ?? []), spell],
    purse: sheet.purse - copyCost(spell),
    magicItems: sheet.magicItems.filter(({ id }) => id !== scrollId),
  });
}

/** The scrolls `sheet` could copy into its spellbook now (#346), with what each costs. */
export function copyableScrolls(sheet: CharacterSheet): readonly Readonly<{
  id: string;
  name: string;
  cost: number;
  reason?: string;
}>[] {
  return sheet.magicItems.flatMap((item) => {
    if (item.scroll === undefined || spellbookOf(sheet) === undefined) {
      return [];
    }
    const reason = copyScrollRefusal(sheet, item.id);
    return [
      {
        id: item.id,
        name: heldItemName(item),
        cost: copyCost(item.scroll),
        ...(reason === undefined ? {} : { reason }),
      },
    ];
  });
}

/**
 * `sheet` with `chosen` as the Expertise a new level gives (#343, Scholar):
 * exactly as many as it owes, each a skill its feature allows that it is
 * proficient in and has no Expertise in yet.
 */
export function chooseExpertise(
  sheet: CharacterSheet,
  chosen: unknown,
): CharacterSheet {
  const owed = expertiseOwed(sheet);
  if (owed === 0) {
    throw new Error(`${sheet.name} has no Expertise to choose.`);
  }
  if (!Array.isArray(chosen)) {
    throw new Error("Invalid Expertise.");
  }
  if (chosen.length !== owed) {
    throw new Error(
      `Choose ${owed} ${owed === 1 ? "skill" : "skills"} for Expertise; ${chosen.length} chosen.`,
    );
  }
  const had = sheet.expertise ?? [];
  const slots = expertiseSlots(classOf(sheet), sheet.level);
  chosen.forEach((skill: unknown, index) => {
    const slot = slots[had.length + index]!;
    if (
      typeof skill !== "string" ||
      !isOneOf(sheet.skills, skill) ||
      isOneOf(had, skill) ||
      (slot.skills !== undefined && !isOneOf(slot.skills, skill))
    ) {
      throw new Error(expertiseSlotChoice(slot, sheet.skills));
    }
  });
  return validateCharacter({
    ...sheet,
    expertise: [...had, ...(chosen as SkillId[])],
  });
}

/** One ability's row in the level choice: its score before and after. */
export type LevelChoiceRow = Readonly<{
  ability: Ability;
  before: number;
  score: number;
  modifier: number;
  /** How far the score can still rise before ABILITY_SCORE_CAP. */
  room: number;
}>;

/** What the sheet's level-up card shows for the level choice made so far. */
export type LevelChoiceProjection = Readonly<{
  level: Level;
  rows: readonly LevelChoiceRow[];
  /** The weapons whose mastery can be added. */
  masteries: readonly WeaponId[];
  /** Why the choice is not finished yet; empty when it can be confirmed. */
  unfinished: Readonly<{ increase?: string; mastery?: string }>;
  /** Every number the finished choice changes, in words, once finished. */
  changes?: readonly string[];
}>;

/**
 * Projects a pending level choice for the sheet: each score and modifier for
 * the improvement chosen so far, the masteries offered, what is unfinished
 * (including an improvement past ABILITY_SCORE_CAP) and, once it is
 * finished, every change it makes. `mastery` is null until chosen.
 */
export function projectLevelChoice(
  sheet: CharacterSheet,
  choice: Readonly<{ increase: unknown; mastery: unknown }>,
  perStrength: CarryingSetting = DEFAULT_SETTINGS.carryingCapacity,
): LevelChoiceProjection {
  const level = pendingLevelChoice(sheet);
  if (level === undefined) {
    throw new Error(`${sheet.name} has no level choice to make.`);
  }
  const { increase, missing } = validatePartialImprovement(choice.increase);
  const mastering = levelChoicesOwed(sheet).includes("weapon-mastery");
  if (choice.mastery !== null) {
    if (!mastering) {
      throw new Error("Invalid level choice.");
    }
    validateNewMastery(sheet, choice.mastery);
  }
  const rows = ABILITIES.map((ability) => {
    const before = sheet.abilities[ability];
    const score = before + (increase[ability] ?? 0);
    return {
      ability,
      before,
      score,
      modifier: abilityModifier(Math.min(score, ABILITY_SCORE_CAP)),
      room: ABILITY_SCORE_CAP - before,
    };
  });
  const over = rows.find(({ score }) => score > ABILITY_SCORE_CAP);
  const unfinished = {
    ...(over !== undefined
      ? { increase: capMessage(over.ability, over.before) }
      : missing === 0
        ? {}
        : {
            increase:
              missing === 2
                ? "Choose the ability score to improve."
                : "Choose one more ability for +1.",
          }),
    ...(mastering && choice.mastery === null
      ? { mastery: "Choose a fourth kind of weapon to master." }
      : {}),
  };
  const projection = {
    level,
    rows,
    masteries: mastering ? masteryOptions(sheet) : [],
    unfinished,
  };
  if (Object.keys(unfinished).length > 0) {
    return projection;
  }
  return {
    ...projection,
    changes: levelChoiceChanges(
      sheet,
      applyLevelChoice(sheet, {
        increase,
        ...(mastering ? { mastery: choice.mastery } : {}),
      }),
      perStrength,
    ),
  };
}

const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`);

function damageWords(damage: AttackProfile["damage"]): string {
  const { dice, sides, modifier } = damage;
  const added =
    modifier === 0 ? "" : modifier > 0 ? ` + ${modifier}` : ` − ${-modifier}`;
  return `${dice}d${sides}${added}`;
}

function attackChange(
  label: string,
  was: AttackProfile | undefined,
  now: AttackProfile | undefined,
): readonly string[] {
  if (
    was === undefined ||
    now === undefined ||
    (was.bonus === now.bonus &&
      was.damage.modifier === now.damage.modifier &&
      was.mastery === now.mastery)
  ) {
    return [];
  }
  const mastery =
    now.mastery === was.mastery
      ? ""
      : `, now with ${now.mastery ?? "no mastery"}`;
  return [
    `${label}: ${signed(was.bonus)} → ${signed(now.bonus)} to hit, ${damageWords(was.damage)} → ${damageWords(now.damage)} ${now.damage.type}${mastery}.`,
  ];
}

/**
 * Every number that differs from `before` to `after` once a level choice is
 * made, in words: scores and modifiers, hit points, AC, initiative, attacks,
 * saving throws, skills, carrying capacity and the mastery added.
 */
export function levelChoiceChanges(
  before: CharacterSheet,
  after: CharacterSheet,
  perStrength: CarryingSetting = DEFAULT_SETTINGS.carryingCapacity,
): readonly string[] {
  const was = characterProfile(before);
  const now = characterProfile(after);
  const lines: string[] = [];
  for (const ability of ABILITIES) {
    if (before.abilities[ability] !== after.abilities[ability]) {
      lines.push(
        `${titleCase(ability)} ${before.abilities[ability]} → ${after.abilities[ability]} (modifier ${signed(was.modifiers[ability])} → ${signed(now.modifiers[ability])}).`,
      );
    }
  }
  if (was.maxHp !== now.maxHp) {
    lines.push(
      `Hit points ${was.maxHp} → ${now.maxHp}: the Constitution modifier counts at every level.`,
    );
  }
  if (was.armorClass !== now.armorClass) {
    lines.push(`AC ${was.armorClass} → ${now.armorClass}.`);
  }
  if (was.initiative !== now.initiative) {
    lines.push(
      `Initiative ${signed(was.initiative)} → ${signed(now.initiative)}.`,
    );
  }
  lines.push(
    ...attackChange(now.attack.weapon, was.attack, now.attack),
    ...attackChange(
      `${now.lightAttack?.weapon ?? ""} (extra attack)`,
      was.lightAttack,
      now.lightAttack,
    ),
  );
  for (const ability of ABILITIES) {
    const from = was.savingThrows[ability].bonus;
    const to = now.savingThrows[ability].bonus;
    if (from !== to) {
      lines.push(
        `${titleCase(ability)} saving throw ${signed(from)} → ${signed(to)}.`,
      );
    }
  }
  for (const skill of now.skills) {
    const from = was.skills.find(({ id }) => id === skill.id)!.bonus;
    if (from !== skill.bonus) {
      lines.push(`${skill.name} ${signed(from)} → ${signed(skill.bonus)}.`);
    }
  }
  const carried = characterCarrying(before, perStrength).capacity;
  const carries = characterCarrying(after, perStrength).capacity;
  if (carried !== carries) {
    lines.push(`Carrying capacity ${carried} → ${carries} lb.`);
  }
  for (const id of after.weaponMasteries) {
    if (!before.weaponMasteries.includes(id)) {
      const mastery = WEAPONS[id].mastery;
      lines.push(
        `Weapon Mastery: ${WEAPONS[id].name} (${mastery}): ${MASTERIES[mastery].text} It applies only while you wield it.`,
      );
    }
  }
  return lines;
}
