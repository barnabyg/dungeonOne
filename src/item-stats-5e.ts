// An item's stats as the page shows them when the player opens it (#504):
// what a weapon or armour is, and for a character what equipping it would
// do, worked out with the same rules as a real change of gear.
import {
  characterProfile,
  classOf,
  trainingOf,
  type CharacterProfile,
  type CharacterSheet,
} from "./character-5e.js";
import {
  ARMOUR,
  DONNING_MINUTES,
  MASTERIES,
  WEAPONS,
  ammunitionCount,
  equipItem,
  isArmourId,
  isBodyArmourId,
  isShieldId,
  isToolId,
  isWeaponId,
  itemName,
  itemWeight,
  magicItemText,
  proficientWith,
  swapWeapon,
  unequipItem,
  weaponKind,
  type ArmourData,
  type AttackProfile,
  type CatalogueId,
  type GearRefusalCode,
  type ItemId,
  type WeaponData,
  type WeaponId,
  type WeaponProperty,
} from "./equipment-5e.js";
import { gearArt } from "./market-art-5e.js";

export type ItemStats = Readonly<{
  /** What the item is, a fact a line. */
  facts: readonly string[];
  /**
   * What equipping it would do, set against what the character uses now,
   * or why it can't be equipped; absent for gear equipped, tools, and
   * without a character.
   */
  compare?: readonly string[];
}>;

const PROPERTY_NAMES: Readonly<Record<WeaponProperty, string>> = {
  ammunition: "Ammunition",
  finesse: "Finesse",
  heavy: "Heavy",
  light: "Light",
  loading: "Loading",
  "two-handed": "Two-Handed",
  versatile: "Versatile",
};

const CATEGORY_NAMES: Readonly<Record<ArmourData["category"], string>> = {
  light: "Light armour",
  medium: "Medium armour",
  heavy: "Heavy armour",
  shield: "Shield",
};

const signedText = (value: number) => (value < 0 ? "−" : "+") + Math.abs(value);

const pounds = (id: CatalogueId) => `Weight ${itemWeight(id)} lb`;

function weaponFacts(
  id: WeaponId,
  character: CharacterSheet | undefined,
): string[] {
  const weapon: WeaponData = WEAPONS[id];
  const ranged = weapon.ammunition !== undefined;
  const category = weapon.category === "simple" ? "Simple" : "Martial";
  const versatile =
    weapon.versatile === undefined
      ? ""
      : `; ${weapon.versatile.dice}d${weapon.versatile.sides} in two hands`;
  const properties = weapon.properties.map((property) =>
    property === "ammunition"
      ? `Ammunition (${weapon.ammunition})`
      : property === "heavy"
        ? `Heavy (${ranged ? "Dexterity" : "Strength"} 13, or disadvantage)`
        : PROPERTY_NAMES[property],
  );
  const mastery = MASTERIES[weapon.mastery];
  const mastered = character?.weaponMasteries.includes(weaponKind(id));
  const magic = magicItemText(id);
  const facts = [
    `${category} ${ranged ? "ranged" : "melee"} weapon`,
    ...(magic === undefined ? [] : [magic]),
    `Damage ${weapon.damage.dice}d${weapon.damage.sides} ${weapon.damageType}${versatile}`,
    `Attacks with ${ranged ? "Dexterity" : weapon.properties.includes("finesse") ? "Strength or Dexterity, whichever is higher" : "Strength"}`,
    ...(properties.length === 0
      ? []
      : [`Properties: ${properties.join(", ")}`]),
    // Only a mastery the character can use is explained.
    mastered === false
      ? `Mastery: ${weapon.mastery} (you haven't mastered it)`
      : `Mastery: ${weapon.mastery}${mastered === true ? " (you have mastered it)" : ""}. ${mastery.text}`,
  ];
  if (character !== undefined) {
    const { weaponProficiencies } = trainingOf(
      classOf(character),
      character.divineOrder,
    );
    facts.push(
      proficientWith(weaponProficiencies, id)
        ? "You are proficient with it."
        : "You are not proficient with it: no proficiency bonus to hit.",
    );
  }
  facts.push(pounds(id));
  return facts;
}

function armourDexterity(armour: ArmourData) {
  if (armour.category === "heavy") {
    return "no Dexterity";
  }
  return armour.dexterityCap === undefined
    ? "Dexterity modifier"
    : `Dexterity modifier (max ${armour.dexterityCap})`;
}

function armourFacts(
  id: ItemId & keyof typeof ARMOUR,
  character: CharacterSheet | undefined,
): string[] {
  const armour: ArmourData = ARMOUR[id];
  const base = armour.armorClass + (armour.magic?.bonus ?? 0);
  const magic = magicItemText(id);
  const facts = [
    CATEGORY_NAMES[armour.category],
    ...(magic === undefined ? [] : [magic]),
    armour.category === "shield"
      ? `+${base} AC`
      : armour.category === "heavy"
        ? `AC ${base} (${armourDexterity(armour)})`
        : `AC ${base} + ${armourDexterity(armour)}`,
  ];
  if (armour.strength !== undefined) {
    const short =
      character !== undefined && character.abilities.strength < armour.strength;
    facts.push(
      `Needs Strength ${armour.strength}, or your speed drops by 10 ft${short ? ` (yours is ${character.abilities.strength})` : ""}`,
    );
  }
  if (armour.stealthDisadvantage) {
    facts.push("Disadvantage on Dexterity (Stealth) checks");
  }
  if (character !== undefined) {
    const { armourTraining } = trainingOf(
      classOf(character),
      character.divineOrder,
    );
    const kind =
      armour.category === "shield" ? "shields" : `${armour.category} armour`;
    if (armourTraining.includes(armour.category)) {
      facts.push(`You are trained with ${kind}.`);
    } else if (armour.category === "shield") {
      facts.push("You are not trained with shields: it adds no AC.");
    } else {
      facts.push(
        `You are not trained with ${kind}: disadvantage on Strength and Dexterity rolls, attacks among them.`,
        "You can't cast spells while wearing it, even from scrolls or wands.",
      );
    }
  }
  if (armour.category !== "shield") {
    const { don, doff } = DONNING_MINUTES[armour.category];
    facts.push(
      `Takes ${don} minute${don === 1 ? "" : "s"} to don and ${doff} to doff, never in a fight`,
    );
  }
  facts.push(pounds(id));
  return facts;
}

/** "Mace +5 to hit, 1d6 + 3 bludgeoning, Sap". */
function attackLine(attack: AttackProfile): string {
  const { dice, sides, modifier, type } = attack.damage;
  return `${attack.weapon} ${signedText(attack.bonus)} to hit, ${dice}d${sides}${modifier === 0 ? "" : ` ${modifier < 0 ? "−" : "+"} ${Math.abs(modifier)}`} ${type}${attack.grip === "two-handed" ? ", two-handed" : ""}${attack.mastery === undefined ? "" : `, ${attack.mastery}`}${attack.disadvantage.map((source) => `, disadvantage (${source})`).join("")}${attack.criticalRange === 19 ? ", critical on 19–20" : ""}`;
}

/** The attacks a profile makes, the Light extra attack after the first. */
const attacksLine = (profile: CharacterProfile) =>
  attackLine(profile.attack) +
  (profile.lightAttack === undefined
    ? ""
    : `; ${attackLine(profile.lightAttack)} as an extra attack`);

/** What wearing what `profile` has on costs beyond its AC. */
function armourCosts(
  profile: CharacterProfile,
  equipment: readonly ItemId[],
): string {
  const body = equipment.find(isBodyArmourId);
  return [
    ...(profile.strengthShortfall === undefined
      ? []
      : [
          `speed −10 ft (Strength below ${profile.strengthShortfall.strength})`,
        ]),
    ...(body !== undefined && ARMOUR[body].stealthDisadvantage
      ? ["Stealth disadvantage"]
      : []),
    ...(profile.untrainedArmour === undefined
      ? []
      : [
          "disadvantage on Strength and Dexterity rolls (untrained); can't cast spells",
        ]),
    ...(profile.untrainedShield === true
      ? ["the shield adds no AC (untrained)"]
      : []),
  ]
    .map((cost) => `, ${cost}`)
    .join("");
}

/**
 * What to do to hold a shield the character's hands can't (#515): it can
 * always be carried in the pack, so the line says how to free a hand. The
 * weapons are in the order equipping a shield names them.
 */
export function shieldRefusal(
  code: GearRefusalCode,
  character: CharacterSheet,
): string | undefined {
  const [main, second] = character.equipment
    .filter(isWeaponId)
    .map((weapon) => itemName(weapon).toLowerCase());
  return code === "hands-full" && second !== undefined
    ? `To hold it, unequip the ${second} first.`
    : code === "two-handed" && main !== undefined
      ? `To hold it, swap the ${main} for a one-handed weapon first.`
      : undefined;
}

/** Any lasting disadvantage cancels the advantage a solo Rogue needs. */
function sneakAttackLine({ attack, lightAttack }: CharacterProfile) {
  const attacks = lightAttack ? [attack, lightAttack] : [attack];
  const eligible = attacks.filter((a) => {
    const weapon: WeaponData = WEAPONS[a.weaponId];
    return a.ammunition || weapon.properties.includes("finesse");
  });
  if (!eligible.length) {
    return "No Sneak Attack with these weapons";
  }
  const usable = eligible.filter((a) => !a.disadvantage.length);
  if (!usable.length) {
    return "No Sneak Attack because disadvantage cancels advantage";
  }
  return (
    "Sneak Attack possible with advantage" +
    (usable.length < attacks.length ? " (" + usable[0]!.weapon + " only)" : "")
  );
}

/** A market preview keeps the actual hand and armour changes beside the attacks. */
export function loadout(profile: CharacterProfile, item: CatalogueId) {
  const { attack, fightingStyle, attacksPerAction } = profile;
  const equipment = profile.equipment.map((item) => item.id);
  const armour: string[] = [];
  if (isBodyArmourId(item)) {
    const body = equipment.find(isBodyArmourId);
    armour.push(
      body
        ? itemName(body) + " · " + armourDexterity(ARMOUR[body])
        : "Unarmoured",
    );
    if (profile.spellcasting && !profile.untrainedArmour) {
      armour.push("Can cast spells");
    }
  }
  const hands = equipment
    .filter((id) => isWeaponId(id) || isShieldId(id))
    .map(itemName);
  return {
    attack: attacksLine(profile),
    art: gearArt(...equipment),
    details: [
      "AC " + profile.armorClass + armourCosts(profile, equipment),
      hands.length === 2
        ? hands.join(" + ")
        : hands[0] +
          (attack.grip === "two-handed" ? " in both hands" : " + free hand"),
      ...armour,
      ...(fightingStyle
        ? [
            fightingStyle.name +
              (fightingStyle.applies ? " active" : " inactive"),
          ]
        : []),
      ...(attack.ammunition
        ? [
            ammunitionCount(attack.ammunition, 1) +
              " per shot, disadvantage from round 2",
          ]
        : []),
      ...(attack.loading
        ? [
            "Loading allows one shot per action" +
              (attacksPerAction > 1 ? ", even with Extra Attack" : ""),
          ]
        : attacksPerAction > 1
          ? [attacksPerAction + " attacks per action"]
          : []),
      ...(profile.sneakAttack ? [sneakAttackLine(profile)] : []),
    ],
  };
}

/** Preview a legal sequence without freeing hands on the actual sheet. */
export function marketComparison(id: CatalogueId, character: CharacterSheet) {
  if (!isWeaponId(id) && !isArmourId(id)) {
    return undefined;
  }
  const now = characterProfile(character);
  const current = loadout(now, id);
  const gear = {
    equipment: character.equipment,
    stowed: [...character.stowed, id],
  };
  const weapon = isWeaponId(id);
  const second = weapon ? equipItem(gear, id).gear : undefined;
  const equipped =
    second && loadout(characterProfile({ ...character, ...second }), id);
  if (!weapon && character.equipment.includes(id)) {
    return {
      current,
      advice: "Already equipped. This copy would stay stowed.",
    };
  }
  let change = weapon ? swapWeapon(gear, id) : equipItem(gear, id);
  const shield = character.equipment.find(isShieldId);
  const removeShield =
    weapon && shield && change.refusal?.code === "two-handed";
  if (removeShield) {
    const stowed = unequipItem(gear, shield);
    if (stowed.gear) {
      change = swapWeapon(stowed.gear, id);
    }
  }
  if (change.refusal) {
    return {
      current,
      advice:
        (isShieldId(id) && shieldRefusal(change.refusal.code, character)) ||
        change.refusal.reason,
    };
  }
  const then = characterProfile({ ...character, ...change.gear });
  const loss = now.armorClass - then.armorClass;
  let advice;
  if (removeShield) {
    advice =
      "Unequip your " +
      itemName(shield).toLowerCase() +
      " first" +
      (loss ? ". You lose " + loss + " AC." : ".");
  } else if (isBodyArmourId(id) && loss >= 0) {
    advice = loss
      ? `Wearing this would lower your AC by ${loss}.`
      : `Your AC would stay at ${now.armorClass}.`;
  }
  return {
    current,
    proposed: loadout(then, id),
    equipped,
    action: removeShield
      ? "If wielded without shield"
      : weapon
        ? "If wielded"
        : isShieldId(id)
          ? "With shield"
          : "If worn",
    advice,
  };
}

function compareWith(
  id: ItemId,
  character: CharacterSheet,
): readonly string[] | undefined {
  if (character.equipment.includes(id) || isToolId(id)) {
    return undefined;
  }
  // Loot and wares are compared as if carried already.
  const gear = {
    equipment: character.equipment,
    stowed: character.stowed.includes(id)
      ? character.stowed
      : [...character.stowed, id],
  };
  const weapon = isWeaponId(id);
  const verb = weapon ? "wielded" : isShieldId(id) ? "carried" : "worn";
  const change = weapon ? swapWeapon(gear, id) : equipItem(gear, id);
  if (change.refusal !== undefined) {
    return [
      (isShieldId(id) && shieldRefusal(change.refusal.code, character)) ||
        `Can't be ${verb} with what you have now: ${change.refusal.reason}`,
    ];
  }
  const now = characterProfile(character);
  const then = characterProfile({
    ...character,
    equipment: change.gear.equipment,
  });
  if (weapon) {
    const { weaponProficiencies } = trainingOf(
      classOf(character),
      character.divineOrder,
    );
    return [
      `If wielded: ${attacksLine(then)}${proficientWith(weaponProficiencies, id) ? "" : ", not proficient"}`,
      `Now: ${attacksLine(now)}`,
    ];
  }
  // A shield takes the second hand from a versatile weapon.
  const attacks = (profile: CharacterProfile) =>
    attacksLine(then) === attacksLine(now) ? "" : `; ${attacksLine(profile)}`;
  return [
    `If ${verb}: AC ${then.armorClass}${armourCosts(then, change.gear.equipment)}${attacks(then)}`,
    `Now: AC ${now.armorClass}${armourCosts(now, character.equipment)}${attacks(now)}`,
  ];
}

/**
 * The stats of catalogue gear: a weapon's damage, properties and mastery,
 * armour's AC, Strength and Stealth, a tool's use, and weight. For a
 * character, whether it is proficient or trained and, with `compare`, what
 * equipping it would do. Undefined for ammunition, whose entry says enough.
 */
export function itemStats(
  id: CatalogueId,
  character?: CharacterSheet,
  options: Readonly<{ compare?: boolean }> = {},
): ItemStats | undefined {
  if (isWeaponId(id) || isArmourId(id)) {
    const facts = isWeaponId(id)
      ? weaponFacts(id, character)
      : armourFacts(id, character);
    const compare =
      character === undefined || options.compare === false
        ? undefined
        : compareWith(id, character);
    return { facts, ...(compare === undefined ? {} : { compare }) };
  }
  if (isToolId(id)) {
    return { facts: ["Tool: used from your pack, never equipped", pounds(id)] };
  }
  return undefined;
}
