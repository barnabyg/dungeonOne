/**
 * How well matched a fight is: a rough guide for the player, shown as a
 * word on the waiting opponents' card and as a bar in the fight. It changes
 * nothing in the game and no gate reads it.
 *
 * The estimate is expected damage, not a simulation. Each side's damage per
 * round comes from its hit chance against the other's AC, its average
 * damage and critical hits, and the target's damage defences. The character
 * then drops the foes one at a time, the most dangerous for the time it
 * takes first; the damage it takes meanwhile, against the HP it has now and
 * the healing it carries (potions and Second Wind), makes the rating.
 * Healing spells, conditions, areas and slot spells are left out.
 */
import {
  armorClassOf,
  type Combatant,
  type Damage,
  type DamageType,
  type Healing,
  type Weapon,
} from "./encounter-5e.js";
import type { SpellDefinition } from "./spells-5e.js";

/** The ratings, from least to most dangerous. */
export const MATCHUPS = ["easy", "even", "tough", "deadly"] as const;
export type Matchup = (typeof MATCHUPS)[number];

/**
 * The share of its HP the character's side would lose before winning, below
 * which each rating holds: under a quarter is easy, under 60% even, under
 * all of it tough, and the rest deadly.
 */
const LOSS_BELOW: Readonly<Record<Exclude<Matchup, "deadly">, number>> = {
  easy: 0.25,
  even: 0.6,
  tough: 1,
};

export type MatchupView = Readonly<{
  matchup: Matchup;
  /**
   * The character's side's share of the bar, 0 to 1 in hundredths:
   * 1 / (1 + the share of its HP it would lose), so a fight it would only
   * just survive stands at a half.
   */
  share: number;
}>;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const averageDice = (dice: number, sides: number) => (dice * (sides + 1)) / 2;

/** What `target`'s defences make of a point of `type` damage. */
function defenceFactor(target: Combatant, type: DamageType): number {
  if (target.immunities?.includes(type)) {
    return 0;
  }
  if (target.resistances?.includes(type)) {
    return 0.5;
  }
  if (target.vulnerabilities?.includes(type)) {
    return 2;
  }
  return 1;
}

/** The chance a d20 + `bonus` attack hits `armorClass`: a 1 misses, a 20 hits. */
function hitChance(bonus: number, armorClass: number): number {
  return clamp((21 - armorClass + bonus) / 20, 0.05, 0.95);
}

/** The chance at least one of two rolls with chance `p` succeeds. */
const advantaged = (p: number) => 1 - (1 - p) ** 2;

/** One attack's expected damage, with its chance to hit `p`. */
function expectedHit(
  damage: Damage | (Omit<Damage, "modifier"> & { modifier?: number }),
  p: number,
  critical: number,
  target: Combatant,
  missHalf = false,
): number {
  const dice = averageDice(damage.dice, damage.sides);
  const onHit = Math.max(0, dice + (damage.modifier ?? 0));
  // A critical hit doubles the dice; it is among the hits.
  const expected =
    p * onHit +
    critical * dice +
    (missHalf ? (1 - p) * Math.floor(dice / 2) : 0);
  return expected * defenceFactor(target, damage.type);
}

/** A weapon attack's expected damage on `target`. */
function weaponHit(
  weapon: Weapon,
  target: Combatant,
  advantage: boolean,
): number {
  const base = hitChance(weapon.bonus, armorClassOf(target));
  const disadvantage = (weapon.disadvantage?.length ?? 0) > 0;
  // Advantage and disadvantage cancel out.
  const p =
    advantage === disadvantage
      ? base
      : advantage
        ? advantaged(base)
        : base ** 2;
  const critical = (21 - weapon.criticalRange) / 20;
  return expectedHit(
    weapon.damage,
    p,
    Math.min(critical, p),
    target,
    weapon.missHalf,
  );
}

/** A damaging cantrip's expected damage on `target`, or 0. */
function cantripHit(
  spell: SpellDefinition,
  caster: NonNullable<Combatant["spellcasting"]>,
  target: Combatant,
): number {
  const { effect } = spell;
  if (spell.level !== 0 || spell.castingTime !== "action") {
    return 0;
  }
  if (effect.kind === "attack") {
    const p = hitChance(caster.attackBonus, armorClassOf(target));
    const one = expectedHit(
      { ...effect.damage, modifier: 0 },
      p,
      Math.min(0.05, p),
      target,
      effect.missHalf === true || caster.potentCantrip === true,
    );
    return one * (effect.rays ?? 1);
  }
  if (effect.kind === "save") {
    // A save has no automatic success or failure.
    const fail = clamp(
      (caster.saveDc - 1 - target.saves[effect.ability]) / 20,
      0,
      1,
    );
    const dice = averageDice(effect.damage.dice, effect.damage.sides);
    const half =
      effect.onSuccess === "half" || caster.potentCantrip === true ? 0.5 : 0;
    return (
      (fail + (1 - fail) * half) *
      dice *
      defenceFactor(target, effect.damage.type)
    );
  }
  return 0;
}

/**
 * `attacker`'s expected damage on `target` in a round: the better of its
 * attacks (Multiattack, Extra Attack, a light weapon's extra attack and
 * Sneak Attack) and its best damaging cantrip. `allies` gives Pack Tactics
 * its advantage.
 */
export function damagePerRound(
  attacker: Combatant,
  target: Combatant,
  allies = false,
): number {
  const advantage =
    (attacker.packTactics === true && allies) || attacker.steadyAim === true;
  let weapons: number;
  if (attacker.multiattack !== undefined) {
    const { attacks, weapons: picks } = attacker.multiattack;
    const each =
      picks.reduce(
        (sum, weapon) => sum + weaponHit(weapon, target, advantage),
        0,
      ) / Math.max(1, picks.length);
    weapons = attacks * each;
  } else {
    const attacks = attacker.attack.loading
      ? 1
      : (attacker.attacksPerAction ?? 1);
    weapons = attacks * weaponHit(attacker.attack, target, advantage);
    if (attacker.lightAttack !== undefined) {
      weapons += weaponHit(attacker.lightAttack, target, advantage);
    }
    if (attacker.sneakAttack !== undefined) {
      const base = hitChance(attacker.attack.bonus, armorClassOf(target));
      const p = advantage ? advantaged(base) : base;
      const { dice, sides } = attacker.sneakAttack;
      weapons +=
        p *
        averageDice(dice, sides) *
        defenceFactor(target, attacker.attack.damage.type);
    }
  }
  const caster = attacker.spellcasting;
  const cantrips =
    caster === undefined
      ? 0
      : Math.max(
          0,
          ...caster.spells.map((spell) => cantripHit(spell, caster, target)),
        );
  return Math.max(weapons, cantrips);
}

const averageHealing = ({ dice, sides, modifier }: Healing) =>
  averageDice(dice, sides) + modifier;

/** The healing `member` carries into the fight: its potions and Second Wind. */
function carried(member: Combatant): number {
  const potions = (member.potions ?? []).reduce(
    (sum, potion) => sum + averageHealing(potion.healing),
    0,
  );
  const wind = member.secondWind;
  return (
    potions +
    (wind === undefined ? 0 : wind.uses * averageHealing(wind.healing))
  );
}

/**
 * How well `side` (the character, with any allies) is matched against
 * `foes`, each as it stands now, or undefined when either side has no one
 * standing.
 */
export function matchupOf(
  side: readonly Combatant[],
  foes: readonly Combatant[],
): MatchupView | undefined {
  const standing = side.filter(({ hp }) => hp > 0);
  const opposed = foes.filter(({ hp }) => hp > 0);
  if (standing.length === 0 || opposed.length === 0) {
    return undefined;
  }
  const hp = standing.reduce(
    (sum, member) => sum + member.hp + carried(member),
    0,
  );
  // The one the foes go for: the first of the side, the character.
  const victim = standing[0]!;
  const several = opposed.length > 1;
  const jobs = opposed.map((foe) => {
    const dealt = standing.reduce(
      (sum, member) => sum + damagePerRound(member, foe, standing.length > 1),
      0,
    );
    return {
      time: dealt > 0 ? foe.hp / dealt : Infinity,
      threat: damagePerRound(foe, victim, several),
    };
  });
  // The most damage for the time it takes first (Smith's rule) keeps the
  // damage taken least.
  // A foe the side cannot hurt goes last.
  const rate = ({ time, threat }: (typeof jobs)[number]) =>
    Number.isFinite(time) ? threat / time : 0;
  jobs.sort((a, b) => rate(b) - rate(a));
  let elapsed = 0;
  let taken = 0;
  for (const { time, threat } of jobs) {
    elapsed += time;
    taken += threat === 0 ? 0 : threat * elapsed;
  }
  const loss = taken / hp;
  const matchup: Matchup =
    loss < LOSS_BELOW.easy
      ? "easy"
      : loss < LOSS_BELOW.even
        ? "even"
        : loss < LOSS_BELOW.tough
          ? "tough"
          : "deadly";
  const share = Number.isFinite(loss) ? Math.round(100 / (1 + loss)) / 100 : 0;
  return { matchup, share };
}
