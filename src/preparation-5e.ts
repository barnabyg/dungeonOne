/** Preparation comparisons run alongside the career. No gate or browser mode. */
import {
  saleableTreasure,
  type FifthAdventure,
  type FifthRoute,
} from "./adventure-5e.js";
import {
  playAdventure,
  gateLevelChoice,
  type CastingPolicy,
  type CheckPolicy,
  type PlayStyle,
} from "./balance-5e.js";
import {
  applyLevelChoice,
  characterProfile,
  pendingLevelChoice,
  settleCharacter,
  withOwedChoices,
  type CharacterSheet,
} from "./character-5e.js";
import { combatant } from "./encounter-5e.js";
import {
  readLoadout,
  isWeaponId,
  isArmourId,
  isShieldId,
  equipItem,
  weaponKind,
  magicOf,
  WEAPONS,
  type ArmourId,
  type Gear,
} from "./equipment-5e.js";
import {
  createFifthRuntime,
  PLAYER_ID,
  startingResources,
  type FifthEvent,
  type ActionView,
  type FifthState,
  type FifthRuntime,
} from "./runtime-5e.js";
import { DEFAULT_SETTINGS, type GameSettings } from "./settings-5e.js";
import type { SpellId } from "./spells-5e.js";
import { makeMarketTrade, marketOffers } from "./town-market-5e.js";

export type Profile = "A" | "B" | "C";
export type Receipt = Readonly<{ offer: string; price: string; purse: number }>;

type ClassPreparation = {
  armour?: readonly ArmourId[];
  purchase?: string | undefined;
  afterPurchases?(gear: Gear): { reserve: boolean; goal?: string };
  scrolls?: readonly SpellId[];
  priority(state: FifthState, runtime: FifthRuntime): ActionView | undefined;
};

function fightingPlayer(state: FifthState) {
  return state.encounter?.outcome === "ongoing"
    ? combatant(state.encounter, PLAYER_ID)
    : undefined;
}

/** Only pursue a trained improvement. Ignore nominally better items
 * when an equally good find is already worn or waiting in the pack. */
function bestArmour(
  sheet: CharacterSheet,
  gear: Gear,
  options: readonly string[] = [],
) {
  const choices = [...gear.stowed, ...options].filter(isArmourId);
  if (!choices.length) {
    return undefined;
  }
  let ac = characterProfile({ ...sheet, ...gear }).armorClass;
  let upgrade;
  for (const id of choices) {
    const preview = equipItem(
      gear.stowed.includes(id)
        ? gear
        : { ...gear, stowed: [...gear.stowed, id] },
      id,
    );
    if (!preview.gear) {
      continue;
    }
    const next = characterProfile({ ...sheet, ...preview.gear });
    if (
      !next.untrainedArmour &&
      !next.untrainedShield &&
      next.armorClass > ac
    ) {
      ac = next.armorClass;
      upgrade = id;
    }
  }
  return upgrade;
}

function armourAction(
  sheet: CharacterSheet,
  state: FifthState,
  runtime: FifthRuntime,
) {
  if (sheet.level < 3 || fightingPlayer(state)) {
    return undefined;
  }
  const id = bestArmour(sheet, state.possessions);
  return id
    ? runtime
        .projectActions(state, new Set(["equip"]))
        .find((v) => v.available && v.target?.id === id)
    : undefined;
}

/** After the bow experiment at two, put the Rogue's blades back in hand.
 * Wield a suitable +1 weapon and restore the free-hand attack after a swap. */
function meleePreparation(sheet: CharacterSheet): ClassPreparation {
  const rogue = sheet.class === "rogue";
  const dual = rogue || !!readLoadout(sheet.equipment).offHand;
  const extra =
    rogue &&
    ![...sheet.stowed, ...sheet.equipment].some(
      (id) => isWeaponId(id) && weaponKind(id) === "dagger",
    );
  return {
    purchase: extra
      ? "buy:dagger"
      : !dual && ![...sheet.equipment, ...sheet.stowed].some(isShieldId)
        ? "buy:shield"
        : undefined,
    priority(state, runtime) {
      const { equipment, stowed } = state.possessions;
      const { mainHand, offHand } = readLoadout(equipment);
      const weapons = stowed.filter(isWeaponId);
      const preferred = !magicOf(mainHand)
        ? weapons.find(
            (id) =>
              magicOf(id) &&
              !WEAPONS[id].ammunition &&
              !WEAPONS[id].properties.includes("two-handed") &&
              (!dual || WEAPONS[id].properties.includes("light")) &&
              (!rogue || WEAPONS[id].properties.includes("finesse")),
          )
        : undefined;
      const swap =
        preferred ??
        (rogue && WEAPONS[mainHand].ammunition
          ? weapons.find((id) => weaponKind(id) === "shortsword")
          : undefined);
      const equip =
        dual && !offHand
          ? (weapons.find((id) => weaponKind(id) === "dagger") ??
            weapons.find((id) => WEAPONS[id].properties.includes("light")))
          : undefined;
      const item = swap ?? equip;
      if (!item) {
        return undefined;
      }
      return runtime
        .projectActions(state, new Set([swap ? "swap" : "equip"]))
        .find((v) => v.available && v.target?.id === item);
    },
  };
}

/** Keep each class's purchase together with its first legal use. */
function classPreparation(
  sheet: CharacterSheet,
  rogueReserve = false,
): ClassPreparation | undefined {
  const owns = (id: "shield" | "shortbow") =>
    sheet.equipment.includes(id) || sheet.stowed.includes(id);
  switch (sheet.class) {
    case "fighter": {
      if (sheet.level >= 3) {
        return {
          ...meleePreparation(sheet),
          armour: ["plate", "chain-mail"],
          afterPurchases({ equipment, stowed }) {
            return equipment.includes("plate") || stowed.includes("plate")
              ? { reserve: false }
              : { reserve: sheet.level === 5, goal: "buy:plate" };
          },
        };
      }
      const { offHand, twoHanded } = readLoadout(sheet.equipment);
      return {
        purchase:
          offHand || twoHanded
            ? "buy:potion-of-healing"
            : owns("shield")
              ? undefined
              : "buy:shield",
        priority(state, runtime) {
          const { equipment, stowed } = state.possessions;
          if (!stowed.includes("shield") || equipment.some(isShieldId)) {
            return undefined;
          }
          return runtime
            .projectActions(state, new Set(["equip"]))
            .find((view) => view.available && view.target?.id === "shield");
        },
      };
    }
    case "rogue":
      if (sheet.level >= 3) {
        return {
          ...meleePreparation(sheet),
          armour: ["studded-leather"],
          afterPurchases: () => ({ reserve: sheet.level >= 4 }),
        };
      }
      return {
        purchase:
          rogueReserve && sheet.level === 2
            ? "buy:potion-of-healing"
            : !owns("shortbow")
              ? "buy:shortbow+arrows"
              : sheet.ammunition.arrows === 0
                ? "buy:arrows"
                : undefined,
        priority(state, runtime) {
          const { equipment, stowed, ammunition } = state.possessions;
          const arrows = (fightingPlayer(state)?.ammunition ?? ammunition)
            .arrows;
          const weapon =
            arrows > 0
              ? "shortbow"
              : equipment.includes("shortbow")
                ? stowed.find(isWeaponId)
                : undefined;
          if (
            !weapon ||
            !stowed.includes(weapon) ||
            equipment.includes(weapon)
          ) {
            return undefined;
          }
          return runtime
            .projectActions(state, new Set(["swap"]))
            .find(
              (view) =>
                view.available &&
                view.action === "swap" &&
                view.target?.id === weapon,
            );
        },
      };
    case "wizard":
    case "cleric": {
      const scrolls: SpellId[] =
        sheet.class === "wizard"
          ? ["magic-missile"]
          : sheet.level < 3
            ? ["cure-wounds"]
            : ["guiding-bolt"];
      if (sheet.level >= 4) {
        scrolls.unshift(
          sheet.class === "wizard" ? "scorching-ray" : "spiritual-weapon",
        );
      }
      if (sheet.level >= 5) {
        scrolls.unshift(
          sheet.class === "wizard" ? "lightning-bolt" : "spirit-guardians",
        );
      }
      const maxHp = characterProfile(sheet).maxHp;
      return {
        armour:
          sheet.class === "cleric" && sheet.level >= 3
            ? ["chain-mail", "breastplate"]
            : [],
        scrolls,
        priority(state, runtime) {
          const player = fightingPlayer(state);
          const hp = player?.hp ?? state.character.hp;
          const ready: SpellId[] = [];
          if (hp * 2 <= maxHp) {
            ready.push("cure-wounds");
          }
          if (player) {
            ready.push(...scrolls.filter((id) => id !== "cure-wounds"));
          }
          for (const spell of ready) {
            if (!state.possessions.magicItems.some((i) => i.scroll === spell)) {
              continue;
            }
            const cast = runtime
              .projectActions(state, new Set(["cast"]), new Set([spell]))
              .find(
                (view) =>
                  view.available &&
                  view.spell?.item?.kind === "scroll" &&
                  view.spell.id === spell,
              );
            if (cast) {
              return cast;
            }
          }
          return undefined;
        },
      };
    }
    case "test-caster":
      return undefined;
  }
}

/** A resolved, surviving arrival goes to town. Prices come from the live quotes. */
export function prepareForAdventure(
  arrival: CharacterSheet,
  profile: Profile,
  settings = DEFAULT_SETTINGS,
  {
    sellCrown = false,
    stockpile = false,
    rogueReserve = false,
    source,
  }: {
    sellCrown?: boolean;
    stockpile?: boolean;
    rogueReserve?: boolean;
    source?: {
      adventure: FifthAdventure;
      trophy: string | undefined;
      sellTrophy: boolean;
    };
  } = {},
) {
  let sheet = arrival;
  const trades: Receipt[] = [];
  const market = { settings, questItems: new Set<string>() };
  const trade = (offer: string) => {
    const quote = marketOffers(sheet, market).find((o) => o.id === offer);
    if (!quote || "reason" in quote) {
      return false;
    }
    sheet = makeMarketTrade(sheet, market, offer, quote.price);
    trades.push({ offer, price: quote.price, purse: sheet.purse });
    return true;
  };
  if (profile === "A") {
    return { sheet, trades };
  }
  // Only the completed module may volunteer unprotected valuables.
  // Standalone pilot callers have the original explicit Gold sale list.
  const sales = source
    ? source.adventure.rooms.flatMap((room) =>
        room.items
          .filter(
            (item) =>
              saleableTreasure(source.adventure, item) &&
              source.trophy !== undefined &&
              (item.id !== source.trophy || source.sellTrophy),
          )
          .map((item) => source.adventure.id + "/" + item.id),
      )
    : ["turquoise", "horn", "agate", ...(sellCrown ? ["crown"] : [])].map(
        (id) => "goblin-kings-gold/" + id,
      );
  for (const key of sales) {
    if (sheet.treasure.some((t) => t.id === key)) {
      trade("trade:" + key);
    }
  }
  const { armour, purchase, scrolls, afterPurchases } =
    classPreparation(sheet, rogueReserve) ?? {};
  for (const id of armour ?? []) {
    if (
      bestArmour(sheet, sheet, [id]) === id &&
      !sheet.stowed.includes(id) &&
      trade("buy:" + id)
    ) {
      break;
    }
  }

  for (const spell of scrolls ?? []) {
    if (
      sheet.magicItems.some((i) => i.scroll === spell) ||
      trade("buy:scroll-" + spell)
    ) {
      break;
    }
  }

  if (purchase && purchase !== "buy:potion-of-healing") {
    trade(purchase);
  }
  const plan = afterPurchases?.(sheet);
  const needReserve =
    plan?.reserve &&
    !stockpile &&
    !sheet.magicItems.some((i) => i.potion === "potion-of-greater-healing");
  const fallback = needReserve && !trade("buy:potion-of-greater-healing");
  const wantPotion =
    profile === "C" || purchase === "buy:potion-of-healing" || fallback;
  if (
    stockpile ||
    (wantPotion &&
      !sheet.magicItems.some((i) => i.potion === "potion-of-healing"))
  ) {
    do {
      if (!trade("buy:potion-of-healing")) {
        break;
      }
    } while (stockpile);
  }
  const goal =
    plan?.goal ??
    (sheet.level >= 3
      ? scrolls
        ? "buy:scroll-" + scrolls[0]
        : "buy:potion-of-greater-healing"
      : "buy:potion-of-healing");
  const quote = marketOffers(sheet, market).find((o) => o.id === goal);
  return {
    sheet,
    trades,
    goal: {
      offer: goal,
      bank: sheet.purse,
      price: quote?.price,
      reason: quote?.reason,
    },
  };
}

const marked: FifthRoute = {
  id: "marked",
  name: "Marked descent",
  rooms: [
    "sorting-shed",
    "cart-tracks",
    "loading-bay",
    "landing",
    "guard-post",
    "warrens-crossing",
    "chasm",
    "gate",
    "gallery",
    "pillars",
    "royal-doors",
    "throne",
    "treasury",
    "service-exit",
  ],
};

// Use the three free cuts documented in Gold's browser walkthrough.
const cuts: FifthRoute = {
  id: "cuts",
  name: "Marked descent with shortcuts",
  rooms: marked.rooms.filter(
    (id) => !["cart-tracks", "guard-post", "pillars"].includes(id),
  ),
};
const thorough: FifthRoute = {
  id: "thorough",
  name: "Descent with detours",
  rooms: [
    "cart-tracks",
    "office",
    "nest",
    "loading-bay",
    "landing",
    "guard-post",
    "barracks",
    "pens",
    "farm",
    "chasm",
    "shrine",
    "gate",
    "armoury",
    "pillars",
    "tomb",
    "royal-doors",
    "throne",
    "treasury",
    "service-exit",
  ],
};

/** The marked descent and its detours are diagnostic waypoints only. */
export function goldProfileRoute(profile: Profile, allWatches = false) {
  return profile === "C" ? thorough : allWatches ? marked : cuts;
}

type ProfileOptions = Readonly<{
  /** Gold sensitivity run with every watch. */
  allWatches?: boolean;
  /** Match the use of newly encountered finds independently of town purchases. */
  useFinds?: boolean;
  style?: PlayStyle;
  casting?: CastingPolicy;
  checks?: CheckPolicy;
  route?: FifthRoute;
}>;

// Signal before crossing the watch, then release the prisoner before the rack.
// This includes an avoidable room and belongs only to the career comparison.
const mawDetours: FifthRoute = {
  id: "thorough",
  name: "The scout, signal, prisoner and rack",
  rooms: [
    "scree",
    "scout",
    "head",
    "gallery",
    "rope",
    "span",
    "cistern",
    "bars",
    "bend",
    "rack",
    "gaol",
  ],
};

/** Resolve the same defaults for play and for the designer's report. */
export function profilePolicy(
  adventure: FifthAdventure,
  profile: Profile,
  {
    style = adventure.id === "goblin-kings-gold"
      ? "cautious"
      : "avoid-optional",
    allWatches = false,
    useFinds = profile !== "A",
    casting = adventure.id === "goblin-kings-gold" ? "spend-early" : "conserve",
    checks = "seeded",
    route = adventure.id === "goblin-kings-gold"
      ? goldProfileRoute(profile, allWatches)
      : adventure.id === "iron-maw" && profile === "C"
        ? mawDetours
        : undefined,
  }: ProfileOptions = {},
) {
  return {
    style,
    allWatches,
    useFinds,
    casting,
    checks,
    ...(route ? { route } : {}),
  };
}

/** Use the same action projection and seeded play loop as the gate. Record
 * the runtime events, room of departure or death, and only settle survivors.
 * Profiles enter with their own actual sheets. Other adventures may supply
 * their own route or use the harness's default path. */
export function playProfileAdventure(
  adventure: FifthAdventure,
  sheet: CharacterSheet,
  seed: number,
  profile: Profile,
  {
    settings = DEFAULT_SETTINGS,
    ...options
  }: ProfileOptions & { settings?: GameSettings } = {},
) {
  const { style, allWatches, useFinds, casting, checks, route } = profilePolicy(
    adventure,
    profile,
    options,
  );
  const runtime = createFifthRuntime(
    adventure,
    sheet,
    { checks },
    settings,
    seed,
  );
  const preparation = classPreparation(sheet);
  const events: FifthEvent[] = [];
  let lastRoom = adventure.startRoomId;
  // Capture before town refills HP, slots and other feature uses.
  let remaining = startingResources(sheet);
  let remainingItems = sheet.magicItems;
  const items = new Map(
    adventure.rooms.flatMap((r) =>
      r.items.map((item) => [item.id, item] as const),
    ),
  );
  const run = playAdventure(runtime, style, seed, {
    casting,
    ...(route ? { route } : {}),
    preparation: {
      priority(state) {
        if (profile === "A" && !useFinds) {
          return undefined;
        }
        return (
          armourAction(sheet, state, runtime) ??
          preparation?.priority(state, runtime)
        );
      },
      accepts({ action, target }) {
        if (
          action === "examine" &&
          adventure.id === "goblin-kings-gold" &&
          // The cart diversion removes the only wages key. The explorer
          // chooses to fight for it. Ringing the dinner bell costs no finds.
          (target!.id === "cart-release" ||
            (allWatches && target!.id === "dinner-bell"))
        ) {
          return false;
        }
        if (action === "take" && !useFinds) {
          const item = items.get(target!.id)!;
          return (
            ["key", "tool", "treasure", "coin"].includes(item.kind) ||
            !!item.sets
          );
        }
        return true;
      },
      record(state, outcomes) {
        events.push(...outcomes);
        lastRoom = state.roomId;
        remaining = state.character;
        remainingItems = state.possessions.magicItems;
      },
    },
  });
  if (!run.settlement) {
    return { run, events, lastRoom, remaining, remainingItems };
  }
  let settled = settleCharacter(sheet, run.settlement);
  if (pendingLevelChoice(settled)) {
    settled = applyLevelChoice(settled, gateLevelChoice(settled));
  }
  return {
    run,
    events,
    lastRoom,
    remaining,
    remainingItems,
    settled: withOwedChoices(settled),
  };
}
