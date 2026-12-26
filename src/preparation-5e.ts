/** Preparation comparisons run alongside the career. No gate or browser mode. */
import type { FifthAdventure, FifthRoute } from "./adventure-5e.js";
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
import { readLoadout, isWeaponId } from "./equipment-5e.js";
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
import { makeMarketTrade, marketOffers } from "./town-market-5e.js";

export type Profile = "A" | "B" | "C";
export type Receipt = Readonly<{ offer: string; price: string; purse: number }>;

type ClassPreparation = {
  purchase: string | undefined;
  priority(state: FifthState, runtime: FifthRuntime): ActionView | undefined;
};

function fightingPlayer(state: FifthState) {
  return state.encounter?.outcome === "ongoing"
    ? combatant(state.encounter, PLAYER_ID)
    : undefined;
}

/** Keep each class's purchase together with its first legal use. */
function classPreparation(sheet: CharacterSheet): ClassPreparation | undefined {
  const owns = (id: "shield" | "shortbow") =>
    sheet.equipment.includes(id) || sheet.stowed.includes(id);
  switch (sheet.class) {
    case "fighter": {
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
          if (!stowed.includes("shield") || equipment.includes("shield")) {
            return undefined;
          }
          return runtime
            .projectActions(state, new Set(["equip"]))
            .find((view) => view.available && view.target?.id === "shield");
        },
      };
    }
    case "rogue":
      return {
        purchase: !owns("shortbow")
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
      const spell = sheet.class === "wizard" ? "magic-missile" : "cure-wounds";
      const maxHp = characterProfile(sheet).maxHp;
      return {
        purchase: sheet.magicItems.some((i) => i.scroll === spell)
          ? undefined
          : "buy:scroll-" + spell,
        priority(state, runtime) {
          const player = fightingPlayer(state);
          const hp = player?.hp ?? state.character.hp;
          const ready = sheet.class === "wizard" ? !!player : hp * 2 <= maxHp;
          if (
            !ready ||
            !state.possessions.magicItems.some((i) => i.scroll === spell)
          ) {
            return undefined;
          }
          return runtime
            .projectActions(state, new Set(["cast"]), new Set([spell]))
            .find(
              (view) =>
                view.available &&
                view.spell?.item?.kind === "scroll" &&
                view.spell.id === spell,
            );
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
  { sellCrown = false, stockpile = false } = {},
) {
  let sheet = arrival;
  const trades: Receipt[] = [];
  const market = { settings, questItems: new Set<string>() };
  const trade = (offer: string) => {
    const quote = marketOffers(sheet, market).find((o) => o.id === offer);
    if (!quote || "reason" in quote) {
      return;
    }
    sheet = makeMarketTrade(sheet, market, offer, quote.price);
    trades.push({ offer, price: quote.price, purse: sheet.purse });
  };
  if (profile === "A") {
    return { sheet, trades };
  }
  // Gold is the only source of saleable finds modelled so far. Never liquidate
  // quest property. Selling the crown is an explicit sensitivity run.
  const valuables = ["turquoise", "horn", "agate"];
  if (sellCrown) {
    valuables.push("crown");
  }
  for (const id of valuables) {
    const key = "goblin-kings-gold/" + id;
    if (sheet.treasure.some((t) => t.id === key)) {
      trade("trade:" + key);
    }
  }
  const purchase = classPreparation(sheet)?.purchase;
  const wantPotion = profile === "C" || purchase === "buy:potion-of-healing";
  if (purchase && purchase !== "buy:potion-of-healing") {
    trade(purchase);
  }
  if (stockpile || (wantPotion && !sheet.magicItems.some((i) => i.potion))) {
    do {
      const before = sheet;
      trade("buy:potion-of-healing");
      if (before === sheet) {
        break;
      }
    } while (stockpile);
  }
  return { sheet, trades };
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
  const played = playAdventure(runtime, style, seed, {
    casting,
    ...(route ? { route } : {}),
    preparation: {
      priority(state) {
        if (profile === "A" && !useFinds) {
          return undefined;
        }
        return preparation?.priority(state, runtime);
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
  // Some killing spells emit two consecutive "ended" events. Keep both
  // in the raw log. Only a fight with an initiative has a tally and an id.
  const run = {
    ...played,
    encounters: played.encounters.filter((f) => f.id !== undefined),
  };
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
