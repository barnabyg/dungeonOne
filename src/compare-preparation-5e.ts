/** Designer-only career and matched comparisons. No gate verdicts. */
import {
  saleableTreasure,
  type FifthAdventure,
  type FifthRoute,
} from "./adventure-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  requiredPath,
  WEAKEST_PERCENTILE,
  type CastingPolicy,
  type CheckPolicy,
  type PlayStyle,
} from "./balance-5e.js";
import {
  CLASSES,
  characterCarrying,
  attunedItems,
  levelUpChanges,
  validateCharacter,
  withOwedChoices,
  type CharacterSheet,
} from "./character-5e.js";
import type { ClassId, DivineOrderId, Level } from "./class-5e.js";
import { isArmourId, COIN_VALUES, type KitId } from "./equipment-5e.js";
import {
  profilePolicy,
  playProfileAdventure,
  prepareForAdventure,
  type Profile,
  type Receipt,
} from "./preparation-5e.js";
import { slotLevelOf } from "./spells-5e.js";
import { PLAYER_ID } from "./runtime-5e.js";
import { DEFAULT_SETTINGS, type GameSettings } from "./settings-5e.js";

export type Expedition = Readonly<{
  adventure: FifthAdventure;
  guardian?: string;
  /** Keep this local treasure id and sell other unprotected finds from this module. */
  trophy?: string;
  direct?: FifthRoute;
  thorough?: FifthRoute;
  style?: PlayStyle;
  checks?: CheckPolicy;
  casting?: CastingPolicy;
  allWatches?: boolean;
}>;

export type ComparisonOptions = Readonly<{
  classId: ClassId;
  kit?: KitId;
  divineOrder?: DivineOrderId;
  seeds: readonly number[];
  trialSeeds?: readonly number[];
  settings?: GameSettings;
  stockpile?: boolean;
  rogueReserve?: boolean;
  sellCrown?: boolean;
  sellTrophies?: boolean;
}>;

function policy(step: Expedition, profile: Profile) {
  const route =
    profile === "C"
      ? (step.thorough ??
        (step.adventure.id === "goblin-kings-gold" ? undefined : step.direct))
      : step.direct;
  return profilePolicy(step.adventure, profile, {
    ...step,
    ...(route ? { route } : {}),
  });
}

type Arrival = {
  seed: number;
  sheet: CharacterSheet;
  trades: Receipt[];
  before?: number;
  goal?: ReturnType<typeof prepareForAdventure>["goal"];
};

function play(
  step: Expedition,
  arrival: Arrival,
  settings: GameSettings,
  profile: Profile,
) {
  const { adventure, guardian } = step;
  const { seed, sheet, trades } = arrival;
  const { run, lastRoom, settled, remaining, remainingItems, events } =
    playProfileAdventure(adventure, sheet, seed, profile, {
      settings,
      ...policy(step, profile),
    });
  const slots = Object.entries(remaining.featureUses).reduce(
    (n, [key, value]) => (slotLevelOf(key) === undefined ? n : n + value),
    0,
  );
  const gear = events.flatMap((e) =>
    e.type === "gear" ? [e.change + ":" + e.item] : [],
  );
  const firstAttack = events.find(
    (e) => e.type === "attack" && e.targetId === PLAYER_ID,
  );
  const armour = events.flatMap((e) =>
    e.type === "gear" && e.change === "equip" && isArmourId(e.item)
      ? [
          {
            item: e.item,
            armorClass: e.armorClass,
            strengthShortfall: e.strengthShortfall,
          },
        ]
      : [],
  );
  const regainedSlots = events.flatMap((e) =>
    e.type === "slot-regained" ? [e.slotLevel] : [],
  );
  const scrollSpells = events.flatMap((e) =>
    e.type === "cast" && e.item?.kind === "scroll" ? [e.spellId] : [],
  );
  const weapons = events.flatMap((e) =>
    e.type === "attack" && !e.spell && e.actorId === PLAYER_ID
      ? [e.weapon]
      : [],
  );
  const shots = events.flatMap((e) =>
    e.type === "attack" && e.actorId === PLAYER_ID && e.ammunition
      ? [e.weapon]
      : [],
  );
  const potions = events.filter((e) => e.type === "potion");
  const scrolls = events.flatMap((e) =>
    e.type === "cast" && e.item?.kind === "scroll" ? [e.item.id] : [],
  );
  const resources = {
    hp: remaining.hp,
    slotsRegained: regainedSlots.length,
    slots,
    shortRests: run.healing.shortRests,
    longRests: run.healing.longRests,
    interruptedRests: run.healing.interruptedRests,
    secondWinds: run.healing.secondWinds,
    surges: events.filter((e) => e.type === "action-surge").length,
    channelDivinity: run.channelDivinity,
    potions: potions.length,
    townPotionsUsed: potions.filter((e) => e.itemId.startsWith("town:")).length,
    townPotionsLeft: remainingItems.filter((i) => i.potion).length,
    townScrollsLeft: remainingItems.filter(
      (i) => i.scroll && i.id.startsWith("town:"),
    ).length,
    lastStands: run.healing.lastStands,
    scrolls: scrolls.length,
    shots: shots.length,
  };
  const before = arrival.before ?? sheet.purse;
  const spent = trades.reduce(
    (sum, t, i) =>
      sum + Math.max(0, (trades[i - 1]?.purse ?? before) - t.purse),
    0,
  );
  const record = {
    market: {
      before,
      spent,
      goal: arrival.goal,
      proceeds: sheet.purse + spent - before,
    },
    treasure: sheet.treasure.map((t) => t.id),
    carrying: characterCarrying(sheet, settings.carryingCapacity),
    remainingItems,
    loadout: loadout(sheet),
    attuned: attunedItems(sheet),
    resources,
    featureUsesLeft: remaining.featureUses,
    used: {
      gear,
      armour,
      regainedSlots,
      scrollSpells,
      weapons,
      shots,
      potions,
      scrolls,
    },
    firstAttack:
      firstAttack?.type === "attack"
        ? {
            total: firstAttack.total,
            armorClass: firstAttack.armorClass,
            damage: firstAttack.damage,
          }
        : undefined,
    seed,
    level: sheet.level,
    startingXp: sheet.xp,
    purse: sheet.purse,
    trades,
    fights: run.encounters,
    rooms: run.roomIds,
    outcome: run.outcome,
    ending: run.endingId,
    guardianWin: run.encounters.some(
      (f) => f.id === guardian && f.outcome === "victory",
    ),
    lastRoom,
    xp: run.xp,
    endingLevel: settled?.level,
    endingPurse: settled?.purse,
  };
  return { record, settled };
}

type Trial = ReturnType<typeof play>["record"];
type Resources = Trial["resources"];

function means(runs: Trial[], baseline?: Trial[]): Resources | null {
  if (!runs.length) {
    return null;
  }
  const total = { ...runs[0]!.resources };
  for (const key of Object.keys(total) as (keyof Resources)[]) {
    total[key] =
      runs.reduce(
        (sum, r, i) =>
          sum + r.resources[key] - (baseline?.[i]?.resources[key] ?? 0),
        0,
      ) / runs.length;
  }
  return total;
}

function summary(
  runs: Trial[],
  starters: number,
  directRooms: readonly string[],
) {
  const victories = runs.filter((r) => r.outcome === "victory").length;
  const fallen = runs.filter((r) => r.outcome === "defeat");
  const counts = (list: string[]) => {
    const tally = new Map<string, number>();
    for (const key of list) {
      tally.set(key, (tally.get(key) ?? 0) + 1);
    }
    return Object.fromEntries(tally);
  };
  const mean = (values: number[]) =>
    values.length
      ? values.reduce((sum, n) => sum + n, 0) / values.length
      : null;
  const rooms = fallen.map((r) => r.lastRoom);
  return {
    starters,
    arrivals: runs.length,
    meanResources: means(runs),
    meanTownReservesPerStarter: starters
      ? runs.reduce(
          (sum, r) =>
            sum +
            (r.endingLevel
              ? r.resources.townPotionsLeft + r.resources.townScrollsLeft
              : 0),
          0,
        ) / starters
      : null,
    guardianWins: runs.filter((r) => r.guardianWin).length,
    victories,
    victoriesPerStarter: starters ? victories / starters : null,
    victoriesPerArrival: runs.length ? victories / runs.length : null,
    escapes: runs.filter((r) => r.outcome.startsWith("escape")).length,
    deaths: counts(rooms),
    branchDeaths: counts(rooms.filter((room) => !directRooms.includes(room))),
    sales: counts(
      runs.flatMap((r) =>
        r.trades
          .filter((t) => t.offer.startsWith("trade:"))
          .map((t) => t.offer),
      ),
    ),
    goals: counts(
      runs.flatMap((r) => (r.market.goal ? [r.market.goal.offer] : [])),
    ),
    weapons: counts(runs.flatMap((r) => r.used.weapons)),
    scrollSpells: counts(runs.flatMap((r) => r.used.scrollSpells)),
    meanProceeds: mean(runs.map((r) => r.market.proceeds)),
    purchases: counts(
      runs.flatMap((r) =>
        r.trades.map((t) => t.offer).filter((id) => id.startsWith("buy:")),
      ),
    ),
    gearChanges: counts(runs.flatMap((r) => r.used.gear)),
    levels: counts(runs.map((r) => String(r.level))),
    meanSpend: mean(runs.map((r) => r.market.spent)),
    meanPurse: mean(runs.map((r) => r.purse)),
    meanClosingPurse: mean(
      runs.flatMap((r) => (r.endingPurse === undefined ? [] : [r.endingPurse])),
    ),
  };
}

type Pair = { origin: number | null; before: Trial; after: Trial };

function contrast(pairs: Pair[], directRooms: readonly string[]) {
  const won = (r: Trial) => r.outcome === "victory";
  const gains = pairs.filter((p) => !won(p.before) && won(p.after)).length;
  const reversals = pairs.filter((p) => won(p.before) && !won(p.after)).length;
  const both = pairs.filter((p) => won(p.before) && won(p.after));
  const describe = (side: "before" | "after") => {
    return summary(
      pairs.map((p) => p[side]),
      pairs.length,
      directRooms,
    );
  };
  return {
    trials: pairs.length,
    gains,
    reversals,
    points: pairs.length ? (100 * (gains - reversals)) / pairs.length : null,
    before: describe("before"),
    after: describe("after"),
    bothWon: {
      count: both.length,
      delta: means(
        both.map((p) => p.after),
        both.map((p) => p.before),
      ),
    },
    pairs,
  };
}

// Keep only the earned loadout. Enter a new adventure with the same XP,
// ledger, cash, treasure and rested choices on both sides. Never settle
// these controlled trials back into a career.
function loadout({
  equipment,
  stowed,
  magicItems,
  ammunition,
}: CharacterSheet) {
  return { equipment, stowed, magicItems, ammunition };
}
function outfitted(base: CharacterSheet, arrival: CharacterSheet) {
  return validateCharacter({ ...base, ...loadout(arrival) });
}

export function comparePreparation(
  steps: readonly Expedition[],
  options: ComparisonOptions,
) {
  const {
    classId,
    kit = CLASSES[classId].defaults.kit,
    divineOrder = CLASSES[classId].defaults.divineOrder,
    seeds,
    trialSeeds = seeds,
    settings = DEFAULT_SETTINGS,
    stockpile = false,
    rogueReserve = false,
    sellCrown = false,
    sellTrophies = false,
  } = options;
  for (const list of [seeds, trialSeeds]) {
    if (!list.length || list.length !== new Set(list).size) {
      throw new Error("Provide a nonempty list of distinct seeds.");
    }
  }
  if (settings.abilityScores !== "roll") {
    throw new Error("Preparation uses rolled characters.");
  }
  const { dice } = percentileCharacters({
    classId,
    percentiles: [WEAKEST_PERCENTILE],
  })[0]!;
  function starter(level: Level) {
    const sheet = characterAtLevel(dice, level, kit, false, undefined, classId);
    return validateCharacter(
      withOwedChoices({
        ...sheet,
        purse: settings.startingCoin * COIN_VALUES.gp,
        ...(divineOrder ? { divineOrder } : {}),
      }),
    );
  }
  const fresh = starter(1);
  const starts = new Map(
    seeds.map((seed) => [seed, { seed, sheet: fresh, trades: [] }]),
  );
  const arrivals: Record<Profile, Map<number, Arrival>> = {
    A: starts,
    B: starts,
    C: starts,
  };
  const stages = steps.map((requested, index) => {
    const { adventure } = requested;
    const trophy =
      requested.trophy ??
      (adventure.id === "goblin-kings-gold"
        ? "crown"
        : adventure.id === "iron-maw"
          ? "cap"
          : undefined);
    const valuables = adventure.rooms
      .flatMap((r) => r.items)
      .filter((i) => saleableTreasure(adventure, i));
    if (trophy !== undefined && !valuables.some((i) => i.id === trophy)) {
      throw new Error(
        "Unknown or protected trophy " + adventure.id + "/" + trophy,
      );
    }
    const sellTrophy =
      sellTrophies ||
      (sellCrown && adventure.id === "goblin-kings-gold" && trophy === "crown");
    const bosses = adventure.encounters.filter((e) =>
      e.opponents.some((o) => o.boss),
    );
    const guardian =
      requested.guardian ??
      (adventure.id === "smugglers-lantern"
        ? "keeper-watch"
        : bosses.length === 1
          ? bosses[0]!.id
          : undefined);
    if (
      guardian !== undefined &&
      !adventure.encounters.some((f) => f.id === guardian)
    ) {
      throw new Error("Unknown guardian " + guardian);
    }
    const step = { ...requested, ...(guardian ? { guardian } : {}) };
    const direct = policy(step, "B");
    const directRooms = requiredPath(adventure, direct.route).roomIds;
    const incoming = { ...arrivals };
    function careers(profile: Profile) {
      const runs: Trial[] = [];
      const next = new Map<number, Arrival>();
      const stalls: number[] = [];
      for (const arrival of incoming[profile].values()) {
        if (arrival.sheet.level < adventure.recommendedLevels.min) {
          stalls.push(arrival.seed);
          continue;
        }
        const { settled, record } = play(step, arrival, settings, profile);
        runs.push(record);
        if (settled && steps[index + 1]) {
          next.set(arrival.seed, {
            seed: arrival.seed,
            before: settled.purse,
            ...prepareForAdventure(settled, profile, settings, {
              stockpile,
              rogueReserve,
              source: { adventure, trophy, sellTrophy },
            }),
          });
        }
      }
      arrivals[profile] = next;
      return { ...summary(runs, seeds.length, directRooms), stalls, runs };
    }
    const career = { A: careers("A"), B: careers("B"), C: careers("C") };
    // Opening kits coincide and B already follows the controlled policy.
    const opening = new Map(career.B.runs.map((r) => [r.seed, r]));
    function trial(sheet: CharacterSheet, seed: number): Trial {
      if (index === 0 && sheet.level === 1 && opening.has(seed)) {
        return opening.get(seed)!;
      }
      return play(step, { seed, sheet, trades: [] }, settings, "B").record;
    }
    function compareKits(
      level: Level,
      first: Profile,
      second: Profile,
      sourceLevel = level,
    ) {
      const base = starter(level);
      // Build separate pools. A fallen explorer must not discard an A/B pair.
      const pool = [];
      const missing = [];
      for (const seed of seeds) {
        const left = incoming[first].get(seed)?.sheet;
        const right = incoming[second].get(seed)?.sheet;
        if (left?.level === sourceLevel && right?.level === sourceLevel) {
          pool.push({
            origin: seed,
            left: outfitted(base, left),
            right: outfitted(base, right),
          });
        } else {
          missing.push({
            seed,
            [first]: left?.level ?? null,
            [second]: right?.level ?? null,
          });
        }
      }
      const pairs: Pair[] = [];
      if (pool.length) {
        // Rotate scarce arrivals over the independent trial seeds. Preserve
        // the origin so repeated exposures cannot masquerade as new careers.
        for (const [i, seed] of trialSeeds.entries()) {
          const { origin, left, right } = pool[i % pool.length]!;
          const before = trial(left, seed);
          const after = index === 0 ? before : trial(right, seed);
          pairs.push({ origin, before, after });
        }
      }
      const result = contrast(pairs, directRooms);
      const delta = result.bothWon.delta;
      // #764 prompts a closer look at flat runs. Never a qualification gate.
      const review =
        level > 1 && result.trials === 200
          ? {
              netWins: result.gains - result.reversals >= 2,
              savedSlots: delta && Number(delta.slots.toFixed(2)) >= 0.35,
              savedSecondWinds:
                delta && Number(delta.secondWinds.toFixed(2)) <= -0.12,
              retainedSupply:
                delta && delta.townPotionsLeft + delta.townScrollsLeft > 0,
            }
          : null;
      return { matches: pool.length, missing, review, ...result };
    }
    const { min, max } = adventure.recommendedLevels;
    const equipment = Array.from({ length: max - min + 1 }, (_, i) => {
      const level = (min + i) as Level;
      const AB = compareKits(level, "A", "B");
      const BC = compareKits(level, "B", "C");
      // If nobody arrived at the upper level matched, try only gear earned
      // at the minimum, with the same higher-level choices on both sides.
      const projection =
        level > min && (!AB.matches || !BC.matches)
          ? {
              from: min,
              AB: AB.matches
                ? null
                : compareKits(level, "A", "B", min as Level),
              BC: BC.matches
                ? null
                : compareKits(level, "B", "C", min as Level),
            }
          : null;
      return { level, AB, BC, projection };
    });
    function compareLevel() {
      if (min === 1) {
        return null;
      }
      const lower = starter((min - 1) as Level);
      const intended = starter(min as Level);
      const pairs = trialSeeds.map((seed) => ({
        origin: null,
        before: trial(lower, seed),
        after: trial(intended, seed),
      }));
      return {
        changes: levelUpChanges(lower, intended)!,
        ...contrast(pairs, directRooms),
      };
    }
    return {
      adventure: adventure.id,
      trophy,
      sellTrophy,
      guardian,
      policies: { A: policy(step, "A"), B: direct, C: policy(step, "C") },
      career,
      equipment,
      level: compareLevel(),
    };
  });
  return {
    classId,
    kit,
    divineOrder,
    percentile: WEAKEST_PERCENTILE,
    dice,
    seeds,
    trialSeeds,
    settings,
    stockpile,
    rogueReserve,
    sellCrown,
    sellTrophies,
    stages,
  };
}
