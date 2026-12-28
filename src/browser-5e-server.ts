/**
 * The browser server: 5e is the browser's only mode (#137).
 *
 * It serves the 5e character library: start or resume a creation, project the
 * player's placement and choices (every score, modifier, cap and the skill
 * limit, so the page computes none), save a level 1 Fighter, read its sheet and
 * delete it. A saved Fighter can take on a built-in adventure module, where
 * the player explores by clicking Go to, Examine, Take or Drink, equips,
 * unequips, wields or drops gear, opens doors
 * with Force, Pick, Break or Unlock, deals with traps with Search and Disarm,
 * asks creatures about their topics with Talk, fights by
 * clicking an attack, Drink, Second Wind, Action Surge or End turn, or types
 * to the AI DM. In an exit room the player alone can choose Leave, ending the
 * adventure with or without the loot carried (treasure, or coin found). The session view projects
 * every action in the action bar with whether the engine would accept it now
 * and why not. Each session is saved after every action and continues after
 * a reload or a restart; an ended session settles its character in the
 * library (crediting XP, treasure and coin once), and stays viewable, read-only,
 * with its ending's kind, what it earned and any level-up. A character's
 * adventure in progress can be abandoned, crediting nothing. A level-4
 * Fighter's sheet asks for its Ability Score Improvement and fourth weapon
 * mastery (#286), projecting what each choice changes, and the server makes
 * the choice; until then the character starts no adventure.
 * A library in another format is refused before the server listens.
 */
import {
  currentMechanism,
  failedDisturbance,
  operations,
} from "./mechanism-5e.js";
import { handoutPicture } from "./handouts-5e.js";
import { readMarketArt } from "./market-art-5e.js";
import { journalView } from "./journal-5e.js";
import { objectiveView } from "./objectives-5e.js";
import { createHmac, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import {
  FERRY_ISLAND,
  inDefaultCareer,
  loadBuiltInFifthAdventures,
  objectiveEnding,
  orderFifthAdventures,
  saleableTreasure,
  type FifthAdventure,
} from "./adventure-5e.js";
import {
  CHARTER_LEVEL,
  CHARTER_PRICE,
  FifthCharacterLibrary,
  MAX_CHARACTER_FILE_BYTES,
  pendingBase,
  type FifthLibraryData,
  type PendingCreation,
} from "./character-library-5e.js";
import { DM_TURN_LIMITS, type DmModel } from "./dm-turn.js";
import {
  arrivalFacts,
  arrivalProse,
  openRoomNarrator,
  type RoomNarrator,
} from "./room-narration-5e.js";
import {
  createOpenAiDmModel,
  listOpenAiModelIds,
  probeReasoningEfforts,
} from "./openai-dm-model.js";
import {
  dmModelChoices,
  type OpenAiReasoningEffort,
} from "./openai-dm-models.js";

import {
  FifthSession,
  savedAdventureVisits,
  settleFifthSession,
  startFifthAdventure,
} from "./session-5e.js";
import {
  PLAYER_ID,
  potionOf,
  spellSummary,
  type FifthAction,
  type FifthEvent,
} from "./runtime-5e.js";
import type { DamageType } from "./encounter-5e.js";
import { SPELLS, type CurseId, type SpellId } from "./spells-5e.js";
import { loadGateVerdicts, recordedOrGated } from "./gate-verdicts-5e.js";
import { isOneOf, isRecord } from "./json-shape.js";
import {
  ammunitionCount,
  ammunitionHeld,
  formatCoins,
  itemName,
  magicItemText,
  MASTERIES,
  STARTING_KITS,
  WEAPONS,
} from "./equipment-5e.js";
import {
  CLASSES,
  classMasteryWeapons,
  classOf,
  DEFAULT_CLASS,
  defaultPlacement,
  defaultArrayPlacement,
  defaultPointBuy,
  POINT_BUY,
  STANDARD_ARRAY,
  isClassId,
  OFFERED_CLASS_IDS,
  droppedDie,
  characterCarrying,
  characterProfile,
  keptTotal,
  CLASS_CHOICE_KEYS,
  MAX_LEVEL,
  levelUpChanges,
  masteryOptions,
  pendingLevelUp,
  preparableSpells,
  spellCounts,
  spellsOwed,
  learnableCantrips,
  spellbookOf,
  spellbookOptions,
  copyableScrolls,
  spellbookOwed,
  owedSpellbookLevels,
  expertiseOptions,
  expertiseOwed,
  projectCreation,
  projectLevelChoice,
  settleCharacter,
  attunement,
  type CreationChoices,
  type TreasureRecord,
} from "./character-5e.js";
import { heldItemName, heldItemText } from "./magic-items-5e.js";
import { catalogueIcon } from "./icons-5e.js";
import { marketHoldings, marketOffers } from "./town-market-5e.js";
import { itemStats } from "./item-stats-5e.js";
import type { ClassId } from "./class-5e.js";
import {
  ABILITIES,
  ABILITY_SCORE_CAP,
  SKILLS,
  FIGHTING_STYLES,
} from "./class-5e.js";
import {
  json,
  readBody,
  rejectForeignRequest,
  respond,
} from "./browser-http.js";
import {
  FIFTH_BROWSER_CSS,
  FIFTH_BROWSER_SCRIPT,
  FIFTH_DM_OFF_NOTICE,
  fifthBrowserHtml,
} from "./browser-5e-page.js";
import { readSound, soundAt, soundType } from "./sounds-5e.js";
import {
  FifthSettingsStore,
  SETTINGS,
  settingsPathFor,
  settingsView,
  type DmEffortOffer,
  type DmModelOffer,
  type GameSettings,
} from "./settings-5e.js";

export type FifthBrowserOptions = Readonly<{
  libraryPath: string;
  seed: number;
  /** For the AI DM; typed messages are refused without it. */
  apiKey?: string;
  /** Replaces the OpenAI DM for every model, for tests. */
  dmModel?: DmModel;
  /** Replaces the independent, tool-free room description request for tests. */
  roomNarrator?: RoomNarrator;
  /**
   * Opens the DM for a model id in place of OpenAI's, for tests (#510): a
   * typed message uses the model its session's settings name.
   */
  openDmModel?: (
    model: string,
    reasoningEffort: OpenAiReasoningEffort | undefined,
  ) => DmModel;
  /**
   * Lists the model ids OpenAI offers the key, in place of OpenAI's model
   * list, for tests (#587); the Settings page offers those the DM can use.
   */
  listDmModels?: () => Promise<readonly string[]>;
  /**
   * Learns the reasoning efforts a model takes, in place of asking OpenAI,
   * for tests (#589); undefined when they can't be learned.
   */
  probeDmEfforts?: (model: string) => Promise<readonly string[] | undefined>;
  /**
   * Which modules are offered; the balance gate at each module's declared
   * difficulty (its recorded verdict where one matches the module) unless
   * replaced, for tests.
   */
  qualifies?: (adventure: FifthAdventure) => boolean;
  /** The modules to offer in place of the built-in ones, for tests. */
  adventures?: readonly FifthAdventure[];
  /**
   * Whether the page has sound (#480), on unless the launcher turns it off:
   * then the page has no sound controls and no sound file is served.
   */
  sound?: boolean;
}>;

/**
 * The setup hint when there is no AI DM. It is for whoever launched the
 * server, so it goes to the launcher's terminal output; the player reads
 * FIFTH_DM_OFF_NOTICE instead.
 */
export const FIFTH_DM_SETUP_HINT =
  "The AI Dungeon Master is off: OPENAI_API_KEY is not set. Players can still use the buttons; to let them type to the Dungeon Master, set OPENAI_API_KEY and restart.\n";

/**
 * The rules, the library and request validation raise errors for the player
 * to read and fix. System errors (they carry a `code`, and their messages can
 * hold paths) get the fallback instead.
 */
function playerMessage(error: unknown, fallback: string): string {
  return error instanceof Error && !("code" in error)
    ? error.message
    : fallback;
}

function adventureView(adventure: FifthAdventure) {
  return {
    id: adventure.id,
    title: adventure.title,
    objective: adventure.objective,
    difficulty: adventure.difficulty,
    recommendedLevels: adventure.recommendedLevels,
  };
}

/**
 * What a surviving ending earned, from the character as the session started:
 * each XP award, treasure and coin found, then holdings after spending and
 * the new XP and level. Settling credits exactly this.
 */
function rewardsView(session: FifthSession) {
  const settlement = session.runtime.projectSettlement(session.state);
  if (settlement === undefined) {
    return undefined;
  }
  const before = session.character;
  const after = settleCharacter(before, settlement);
  const levelUp = levelUpChanges(before, after);
  return {
    xp: settlement.xp.map(({ name, xp }) => ({ name, xp })),
    treasure: settlement.finds.map(treasureView),
    // The final pack is still visible. Its local potions end here, while
    // bought potions live in the character's permanent possessions.
    ...(session.adventure.rooms.some(({ items }) =>
      items.some(
        (item) =>
          session.state.inventory.includes(item.id) &&
          potionOf(item) !== undefined,
      ),
    )
      ? { expeditionPotions: true }
      : {}),
    ...(settlement.coin.length === 0
      ? {}
      : {
          coin: formatCoins(
            settlement.coin.reduce((sum, { copper }) => sum + copper, 0),
          ),
        }),
    purse: after.purse === 0 ? "empty" : formatCoins(after.purse),
    unsold:
      after.treasure.length === 0
        ? "none"
        : formatCoins(
            after.treasure.reduce((sum, item) => sum + item.value, 0),
          ),
    totalXp: after.xp,
    level: after.level,
    ...(levelUp === undefined ? {} : { levelUp }),
  };
}

/** A treasure as the sheet and the ending show it, with its value in coins (#239). */
function treasureView({ name, description, value }: TreasureRecord) {
  return { name, description, value: formatCoins(value) };
}

// Tactical Mind can regrade an examination. Check each result separately
// so a discovery from another tool in the reply cannot open the viewer.
function examinationEvents(events: readonly FifthEvent[]) {
  return events.some((event) => event.type === "examined") ? events : [];
}

/** Only earned features have a player-facing description, label or URL. */
function earnedHandouts({ adventure, runtime, state }: FifthSession) {
  return adventure.rooms.flatMap((room) =>
    room.features.flatMap(({ id, name, handout, discovery }) =>
      handout && discovery && runtime.discoveryMade(state, id)
        ? [{ id, name, room: room.name, handout, discovery }]
        : [],
    ),
  );
}

// Publish only earned artwork, offered destinations and effects already
// visible. The authored mechanism (including its solution) stays here.
function mechanismViews(
  session: FifthSession,
  actions: ReturnType<FifthSession["runtime"]["projectActions"]>,
) {
  const { adventure, state, runtime } = session;
  const room = adventure.rooms.find((r) => r.id === state.roomId)!;
  const offered = new Set(
    actions
      .filter((a) => a.action === "operate" && a.available)
      .map((a) => a.target?.id),
  );
  const mechanisms = room.features.flatMap((feature) => {
    const { id, name, mechanism, discovery, check } = feature;
    const visual = mechanism?.visual;
    if (
      !mechanism ||
      !visual ||
      (visual.kind !== "board" && !runtime.discoveryMade(state, visual.handout))
    ) {
      return [];
    }
    const progress = currentMechanism(state.mechanisms, id, mechanism);
    const solved = state.flags.includes(mechanism.sets);
    const disturbed =
      mechanism.disturbance && state.flags.includes(mechanism.disturbance.sets);
    const moves = solved
      ? []
      : operations(mechanism, progress).filter((move) => offered.has(move.id));
    const settings = (positions: readonly number[]) =>
      Object.fromEntries(
        mechanism.controls.map((control, i) => [control.id, positions[i]!]),
      );
    if (visual.kind === "board" && !solved && !moves.length) {
      return [];
    }
    const { effects, ...art } = visual;
    const current = settings(progress.positions);
    const slip = failedDisturbance(mechanism, progress);
    const board = visual.kind === "board" ? visual : undefined;
    // An outcome can have several illustrated variants. Send only the
    // confirmed still, never the variants for other settings.
    const still = (layers: NonNullable<typeof board>["layers"] = []) =>
      layers.flatMap((layer) => {
        const frame = layer.frames[layer.control ? current[layer.control]! : 0];
        return frame ? [frame] : [];
      });
    return [
      {
        id,
        name,
        // A plain diagram is safe to inspect locally. Preserve the engine's
        // first look when it can earn a clue, resolve a check or find loot.
        needsExamination:
          !runtime.discoveryMade(state, id) &&
          (discovery !== undefined ||
            check !== undefined ||
            room.items.some((item) => item.hiddenIn === id)),
        visual:
          art.kind === "board"
            ? {
                ...art,
                handouts: art.handouts.filter((h) =>
                  runtime.discoveryMade(state, h),
                ),
              }
            : art,
        solved,
        settings: current,
        moves: moves
          .filter((m) => !m.attempt)
          .map((m) => ({ target: m.id, settings: settings(m.positions) })),
        attempt: moves.find((m) => m.attempt)?.id,
        result: solved
          ? mechanism.success
          : progress.failed
            ? (slip?.failure ?? mechanism.failure)
            : undefined,
        ...(visual.kind === "discs" && session.hasFailedAttempt(id)
          ? { linked: true }
          : {}),
        ...(disturbed && !board
          ? {
              mark: "disturbance" in effects ? effects.disturbance : undefined,
              strike: mechanism.disturbance!.text,
              evidence:
                visual.kind === "sockets"
                  ? "A dent remains in the gong."
                  : "The disturbance has already occurred.",
            }
          : {}),
        ...(board
          ? {
              position: mechanism.controls
                .map((c, i) => c.positions[progress.positions[i]!]!)
                .join(" "),
              damage: disturbed ? still(board.effects.damage) : [],
              effect: solved
                ? still(board.effects.success)
                : progress.failed
                  ? still(
                      slip ? board.effects.disturbance : board.effects.failure,
                    )
                  : [],
              ...(disturbed
                ? {
                    strike: mechanism.disturbance!.text,
                    evidence:
                      board.effects.damageText ??
                      "The disturbance has already occurred.",
                  }
                : {}),
            }
          : solved
            ? { effect: effects.success }
            : progress.failed && !slip
              ? { effect: effects.failure }
              : {}),
      },
    ];
  });
  return {
    mechanisms,
    // Group text operations even before their illustration is discovered.
    illustratedFeatures: room.features
      .filter((feature) => feature.mechanism?.visual)
      .map((feature) => feature.id),
  };
}

function sessionView(session: FifthSession) {
  const actions = session.runtime.projectActions(session.state);
  const { state, runtime, adventure } = session;
  const ending = adventure.endings.find(({ id }) => id === state.endingId);
  const rewards = rewardsView(session);
  return {
    id: session.id,
    characterId: session.character.id,
    sequence: session.transitions.length,
    adventure: adventureView(adventure),
    room: runtime.projectRoom(state),
    journal: journalView(session),
    handouts: earnedHandouts(session).map(({ handout, ...entry }) => ({
      ...entry,
      label: handout.label,
      url: `/api/5e/handouts/${session.id}/${entry.id}`,
    })),
    objectiveProgress: objectiveView(session),
    // The known rooms (#405), by region, each visited one with its record.
    knownRooms: runtime.projectKnownRooms(state),
    // The fog-of-war map (#457): the rooms visited and the passages out of them.
    map: runtime.projectMap(state),
    status: state.status,
    ...(ending === undefined
      ? {}
      : {
          ending: {
            kind: ending.kind,
            title: ending.title,
            text: ending.text,
            // Whether it meets the module's objective, for its sound (#487).
            objective:
              ending.kind === "victory" ||
              ending.id === objectiveEnding(adventure)?.id,
            ...(rewards === undefined ? {} : { rewards }),
          },
        }),
    ...runtime.projectFight(state),
    hitDice: runtime.projectHitDice(state),
    // The character's ongoing spell effects (#337).
    effects: runtime.projectEffects(state),
    shortRests: runtime.projectRests(state, "short"),
    longRests: runtime.projectRests(state, "long"),
    actions,
    ...mechanismViews(session, actions),
    history: session.history,
  };
}

function libraryView(
  data: FifthLibraryData,
  adventures: readonly FifthAdventure[],
  settings: GameSettings,
  visits: ReadonlyMap<string, ReadonlySet<string>>,
  adventureTitles: ReadonlyMap<string, string>,
) {
  const pending = data.pendingCreation;
  return {
    revision: data.revision,
    adventures: adventures.map(adventureView),
    ...(adventures.some((a) => a.id === FERRY_ISLAND) && {
      ferry: {
        island: FERRY_ISLAND,
        price: CHARTER_PRICE,
        level: CHARTER_LEVEL,
      },
    }),
    abilities: ABILITIES,
    // Each class creation offers (#306), the default first, with what its
    // creation chooses from and starts with.
    classes: CLASS_IDS.map((id) => {
      const definition = CLASSES[id];
      return {
        id,
        name: definition.name,
        hitDie: definition.hitDie,
        savingThrows: definition.savingThrows,
        skills: definition.skillChoices.options.map((skill) => ({
          id: skill,
          ...SKILLS[skill],
        })),
        skillCount: definition.skillChoices.count,
        expertiseCount: definition.defaults.expertise?.length ?? 0,
        fightingStyle: definition.defaults.fightingStyle !== undefined,
        kits: definition.kits.map((kit) => ({
          id: kit,
          name: STARTING_KITS[kit].name,
        })),
        masteryWeapons: classMasteryWeapons(definition).map((weapon) => ({
          id: weapon,
          name: WEAPONS[weapon].name,
          mastery: WEAPONS[weapon].mastery,
          text: MASTERIES[WEAPONS[weapon].mastery].text,
        })),
        masteryCount: definition.weaponMasteries[1],
        // A caster's spell list and counts, and a Cleric's Divine Orders
        // (#339).
        ...(definition.spellcasting === undefined
          ? {}
          : {
              spellcasting: {
                spells: definition.spellcasting.list.map(spellView),
                cantrips: definition.spellcasting.cantrips[1],
                prepared: definition.spellcasting.prepared[1],
                // A Wizard's spellbook (#340): how many it holds.
                ...(definition.spellcasting.spellbook === undefined
                  ? {}
                  : { spellbook: definition.spellcasting.spellbook }),
              },
            }),
        ...(definition.divineOrders === undefined
          ? {}
          : {
              divineOrders: Object.entries(definition.divineOrders).map(
                ([order, { name, text, extraCantrips }]) => ({
                  id: order,
                  name,
                  text,
                  extraCantrips: extraCantrips ?? 0,
                }),
              ),
            }),
        defaults: definition.defaults,
      };
    }),
    fightingStyles: Object.entries(FIGHTING_STYLES).map(([id, style]) => ({
      id,
      ...style,
    })),
    ...(pending === undefined
      ? {}
      : {
          pendingCreation: {
            number: pending.number,
            // How its scores are made (#509), as when it started.
            method: pending.method,
            ...pendingScoresView(pending),
            rules: { scoreCap: ABILITY_SCORE_CAP },
          },
        }),
    characters: data.characters.map((record) => {
      const { sheet, session, defeated, ferryCharter } = record;
      const visited = new Set(visits.get(sheet.id));
      if (session) {
        visited.add(session.adventureId);
      }
      // A visit or an encounter award alone says nothing about the objective.
      // Only the actual ending award is evidence, even when scaled to zero.
      const credited = adventures
        .filter((adventure) => {
          const objective = objectiveEnding(adventure);
          return adventure.endings.some(
            (ending) =>
              (ending.kind === "victory" || ending.id === objective?.id) &&
              sheet.xpAwards.includes(`${adventure.id}/ending/${ending.id}`),
          );
        })
        .map(({ id }) => id);
      // At the cap the player can take either finale, including after a visit.
      // Neither awards ending XP, so the ledger cannot rank them by completion.
      const finaleOptions =
        !session && !defeated && sheet.level === MAX_LEVEL
          ? adventures
              .filter(
                ({ recommendedLevels }) => recommendedLevels.min === MAX_LEVEL,
              )
              .map(({ id }) => id)
          : [];
      const recommended =
        !session && !defeated && !finaleOptions.length
          ? adventures.find(
              (adventure) =>
                inDefaultCareer(adventure) &&
                !credited.includes(adventure.id) &&
                adventure.recommendedLevels.min <= sheet.level &&
                sheet.level <= adventure.recommendedLevels.max,
            )
          : undefined;
      const levelUp = pendingLevelUp(sheet);
      // The scrolls a Wizard may copy into its spellbook (#346).
      const copyable = copyableScrolls(sheet);
      const attuned = attunement(sheet);
      return {
        sheet,
        ...(ferryCharter && { ferryCharter }),
        creditedAdventures: credited,
        recommendedAdventure: recommended?.id,
        finaleOptions,
        visitedAdventures: [...visited]
          .map((id) => ({ id, title: adventureTitles.get(id) ?? id }))
          .sort((a, b) => a.title.localeCompare(b.title)),
        className: classOf(sheet).name,
        profile: characterProfile(sheet),
        purse: formatCoins(sheet.purse),
        carrying: characterCarrying(sheet, settings.carryingCapacity),
        stowed: sheet.stowed.map(itemName),
        // Each kind of gear, equipped then carried, with its stats (#504).
        gear: [
          ...sheet.equipment.map((id) => ({ id, state: "Equipped" })),
          ...[...new Set(sheet.stowed)].map((id) => ({ id, state: "Carried" })),
        ].flatMap(({ id, state }) => {
          const stats = itemStats(id, sheet, { compare: false });
          const count = sheet.stowed.filter((item) => item === id).length;
          return stats === undefined
            ? []
            : [
                {
                  name:
                    state === "Carried" && count > 1
                      ? `${itemName(id)} (${count})`
                      : itemName(id),
                  icon: catalogueIcon(id),
                  state,
                  stats,
                },
              ];
        }),
        // Each kind of magic item held, its bonus explained (#345), then
        // each spell scroll and wand (#346), a scroll a Wizard may copy
        // with its cost, or why it can't.
        magicItems: [
          ...[...new Set([...sheet.equipment, ...sheet.stowed])].flatMap(
            (id) => {
              const text = magicItemText(id);
              return text === undefined ? [] : [{ name: itemName(id), text }];
            },
          ),
          ...sheet.magicItems.map((item) => {
            const copy = copyable.find(({ id }) => id === item.id);
            return {
              id: item.id,
              name: heldItemName(item),
              // A caster item says whether it is attuned (#537).
              text: heldItemText(item, attuned.get(item.id)),
              ...(copy === undefined
                ? {}
                : {
                    copy: {
                      cost: formatCoins(copy.cost),
                      ...(copy.reason === undefined
                        ? {}
                        : { reason: copy.reason }),
                    },
                  }),
            };
          }),
        ],
        ammunition: ammunitionHeld(sheet.ammunition).map(({ id, count }) =>
          ammunitionCount(id, count),
        ),
        treasure: sheet.treasure.map(treasureView),
        // A caster's spells (#339), and the spells it may prepare between
        // adventures.
        ...(sheet.spells === undefined
          ? {}
          : {
              spells: {
                cantrips: sheet.spells.cantrips.map((id) => spellView(id)),
                prepared: sheet.spells.prepared.map((id) => spellView(id)),
                // A Wizard prepares from its spellbook (#340); spells
                // without a slot, or always prepared (#341), aren't offered.
                preparable: preparableSpells(sheet).map(spellView),
                // How many it prepares at its level, and how many more a
                // new level lets it choose (#341).
                limit: spellCounts(
                  classOf(sheet),
                  sheet.level,
                  sheet.divineOrder,
                ).prepared,
                owed: spellsOwed(sheet).prepared,
                // The cantrips a new level lets it learn (#342).
                cantripsOwed: spellsOwed(sheet).cantrips,
                learnable: learnableCantrips(sheet).map(spellView),
                alwaysPrepared: (
                  characterProfile(sheet).spellcasting?.alwaysPrepared ?? []
                ).map(spellView),
                // A Wizard's spellbook (#340), and the spells a new level
                // lets it write into it (#343).
                ...(sheet.spellbook === undefined
                  ? {}
                  : {
                      // With the spells copied from scrolls (#346).
                      spellbook: spellbookOf(sheet)!.map(spellView),
                      spellbookOwed: spellbookOwed(sheet),
                      spellbookLimits: owedSpellbookLevels(sheet).map(
                        ({ highest }) => highest,
                      ),
                      writable: spellbookOptions(sheet).map(spellView),
                    }),
              },
            }),
        // Scholar's Expertise a new level asks for (#343).
        ...(expertiseOwed(sheet) === 0
          ? {}
          : {
              expertise: {
                owed: expertiseOwed(sheet),
                options: expertiseOptions(sheet).map((id) => ({
                  id,
                  name: SKILLS[id].name,
                  summary: SKILLS[id].summary,
                })),
              },
            }),
        ...(session === undefined ? {} : { session }),
        defeated: defeated === true,
        // The level choice still to make (#286), with the level's changes.
        ...(levelUp === undefined
          ? {}
          : {
              levelChoice: {
                levelUp,
                // A level with no new mastery offers none (#308).
                masteries: levelUp.choices.includes("weapon-mastery")
                  ? masteryOptions(sheet)
                  : [],
                scoreCap: ABILITY_SCORE_CAP,
              },
            }),
      };
    }),
  };
}

/** A spell as creation and the sheet show it (#339): its name, level and what it does. */
function spellView(id: SpellId) {
  const spell = SPELLS[id];
  return {
    id,
    name: spell.name,
    level: spell.level,
    summary: spellSummary(spell),
  };
}

/** Every class creation offers (#306), the default first: never a test-only one (#336). */
const CLASS_IDS: readonly ClassId[] = [
  DEFAULT_CLASS,
  ...OFFERED_CLASS_IDS.filter((id) => id !== DEFAULT_CLASS),
];

/**
 * What a pending creation places or buys (#509). A rolling method's rolls,
 * each with its dice, or the standard array's scores, with each class's
 * default placement; a point buy's points, score range and costs, with each
 * class's default scores; and whether a reroll is left.
 */
function pendingScoresView(pending: PendingCreation) {
  const base = pendingBase(pending);
  if (base === "point-buy") {
    return {
      pointBuy: {
        points: POINT_BUY.points,
        min: POINT_BUY.min,
        max: POINT_BUY.max,
        costs: Object.entries(POINT_BUY.costs).map(([score, cost]) => ({
          score: Number(score),
          cost,
        })),
      },
      // Each class buys the standard array in its own order.
      defaultScores: Object.fromEntries(
        CLASS_IDS.map((id) => [id, defaultPointBuy(CLASSES[id])]),
      ),
    };
  }
  return {
    rolls:
      base === "standard-array"
        ? STANDARD_ARRAY.map((total) => ({ total }))
        : base.map((dice) => ({
            dice,
            dropped: droppedDie(dice),
            total: keptTotal(dice),
          })),
    // Each class fills the abilities in its own order.
    defaultPlacements: Object.fromEntries(
      CLASS_IDS.map((id) => [
        id,
        base === "standard-array"
          ? defaultArrayPlacement(CLASSES[id])
          : defaultPlacement(base, CLASSES[id]),
      ]),
    ),
    ...(pending.rerolled === undefined
      ? {}
      : { reroll: { used: pending.rerolled } }),
  };
}

/**
 * A creation request's class (the default unless it names one, #306) and
 * its choices. The character module validates them for that class.
 */
function choicesFrom(
  body: Record<string, unknown>,
): Readonly<{ classId: ClassId; choices: CreationChoices }> {
  if (
    body.class !== undefined &&
    (!isClassId(body.class) || !CLASS_IDS.includes(body.class))
  ) {
    throw new Error("Choose a class to create.");
  }
  return {
    classId: body.class ?? DEFAULT_CLASS,
    choices: {
      // A placement, or a point buy's scores (#509).
      ...(body.placement === undefined
        ? {}
        : {
            placement: body.placement as NonNullable<
              CreationChoices["placement"]
            >,
          }),
      ...(body.scores === undefined
        ? {}
        : { scores: body.scores as NonNullable<CreationChoices["scores"]> }),
      increase: body.increase as CreationChoices["increase"],
      skills: body.skills as CreationChoices["skills"],
      ...(body.fightingStyle === undefined
        ? {}
        : {
            fightingStyle: body.fightingStyle as NonNullable<
              CreationChoices["fightingStyle"]
            >,
          }),
      ...(body.expertise === undefined
        ? {}
        : {
            expertise: body.expertise as NonNullable<
              CreationChoices["expertise"]
            >,
          }),
      // A caster's spells and a Cleric's Divine Order (#339), and a
      // Wizard's spellbook (#340).
      ...(body.spellbook === undefined
        ? {}
        : {
            spellbook: body.spellbook as NonNullable<
              CreationChoices["spellbook"]
            >,
          }),
      ...(body.spells === undefined
        ? {}
        : { spells: body.spells as NonNullable<CreationChoices["spells"]> }),
      ...(body.divineOrder === undefined
        ? {}
        : {
            divineOrder: body.divineOrder as NonNullable<
              CreationChoices["divineOrder"]
            >,
          }),
      kit: body.kit as CreationChoices["kit"],
      masteries: body.masteries as CreationChoices["masteries"],
    },
  };
}

/** Whether `body` has every key of `keys`, and others only from `optional`. */
function hasExactKeys(
  body: Record<string, unknown>,
  keys: string[],
  optional: readonly string[] = [],
): boolean {
  return (
    keys.every((key) => Object.hasOwn(body, key)) &&
    Object.keys(body).every(
      (key) => keys.includes(key) || optional.includes(key),
    )
  );
}

const CHOICE_KEYS = ["increase", "skills", "kit", "masteries"];
/**
 * The choices only some classes make, and the class itself (#306); and a
 * placement or a point buy's scores, as the creation's method needs (#509).
 */
const CLASS_KEYS = ["class", ...CLASS_CHOICE_KEYS, "placement", "scores"];
/** The clicked actions that take no target. */
const CLICK_ACTIONS = [
  "second-wind",
  "action-surge",
  "hide",
  "steady-aim",
  // Cunning Action's Disengage (#396).
  "disengage",
  // Channel Divinity (#341).
  "turn-undead",
  "preserve-life",
  "end-turn",
  // The answers to a hit Uncanny Dodge could halve (#308).
  "uncanny-dodge",
  "take-hit",
  // Falling rather than taking Last Stand (#499).
  "fall",
  // On the check just failed (#315).
  "tactical-mind",
] as const;
/**
 * The clicked actions that make a check, which may name its approach (#283)
 * and ask for another try (#284); a parley (#305) names its approach, and
 * the engine refuses a retry.
 */
const APPROACH_ACTIONS: readonly string[] = [
  "react",
  "examine",
  "force",
  "pick",
  "break",
  "disarm",
  "talk",
  // A fight action (#402).
  "use-feature",
];
/** The clicked exploring actions, and the action each makes from its target. */
const EXPLORE_ACTIONS: Record<string, (target: string) => FifthAction> = {
  move: (destinationId) => ({ type: "move", destinationId }),
  sneak: (destinationId) => ({ type: "sneak", destinationId }),
  // Fleeing the fight here through an exit (#396).
  flee: (destinationId) => ({ type: "flee", destinationId }),
  ambush: (roomId) => ({ type: "ambush", roomId }),
  react: (option) => ({ type: "react", option }),
  operate: (operation) => ({ type: "operate", operation }),
  examine: (targetId) => ({ type: "examine", targetId }),
  take: (itemId) => ({ type: "take", itemId }),
  use: (itemId) => ({ type: "use-item", itemId }),
  // A Pearl of Power (#538), by its held id.
  "regain-slot": (itemId) => ({ type: "use-item", itemId }),
  // Using a carried item on a feature (#400): `featureId:itemId`.
  "use-on": (target) => {
    const [featureId = "", itemId = ""] = target.split(":", 2);
    return { type: "use-on", featureId, itemId };
  },
  // A fight action (#402): `featureId:targetId`, the opponent it is used
  // against.
  "use-feature": (target) => {
    const [featureId = "", targetId = ""] = target.split(":", 2);
    return { type: "use-feature", featureId, targetId };
  },
  force: (doorId) => ({ type: "force", doorId }),
  pick: (doorId) => ({ type: "pick", doorId }),
  break: (doorId) => ({ type: "break", doorId }),
  unlock: (doorId) => ({ type: "unlock", doorId }),
  search: (roomId) => ({ type: "search", roomId }),
  disarm: (trapId) => ({ type: "disarm", trapId }),
  talk: (topicId) => ({ type: "talk", topicId }),
  leave: (roomId) => ({ type: "leave", roomId }),
  equip: (itemId) => ({ type: "equip", itemId }),
  unequip: (itemId) => ({ type: "unequip", itemId }),
  swap: (itemId) => ({ type: "swap", itemId }),
  drop: (itemId) => ({ type: "drop", itemId }),
  buy: (itemId) => ({ type: "buy", itemId }),
  sell: (itemId) => ({ type: "sell", itemId }),
  // Sent only once the player has confirmed the sale in the panel.
  "sell-equipped": (itemId) => ({ type: "sell", itemId, equipped: true }),
  "sell-treasure": (itemId) => ({ type: "sell-treasure", itemId }),
};

export async function startFifthBrowserServer(options: FifthBrowserOptions) {
  if (
    !Number.isInteger(options.seed) ||
    options.seed < 0 ||
    options.seed > 0xffffffff
  ) {
    throw new Error("Seed must be an integer from 0 to 4294967295.");
  }
  const library = new FifthCharacterLibrary(options.libraryPath, options.seed);
  // Refuse an old or invalid library, or a broken module, before listening.
  await library.read();
  // The settings file beside the library (#506), refused before listening
  // when it is invalid. Between adventures the sheet shows them; each
  // adventure keeps the copy it started with.
  const settingsStore = new FifthSettingsStore(
    settingsPathFor(options.libraryPath),
  );
  let settings = await settingsStore.read();
  const readSettings = async () => (settings = await settingsStore.read());
  const adventures = options.adventures ?? (await loadBuiltInFifthAdventures());
  const questItems = new Set(
    adventures.flatMap((a) =>
      a.rooms.flatMap((room) =>
        room.items
          .filter(
            (item) => item.kind === "treasure" && !saleableTreasure(a, item),
          )
          .map((item) => a.id + "/" + item.id),
      ),
    ),
  );
  const apiKey = options.apiKey?.trim() ?? "";
  // The AI DM for each model a session's settings name (#510), opened when
  // a message first needs it and kept for the next; none without a key.
  // Each model and thinking level pair is opened once (#587).
  const { dmModel } = options;
  const open:
    | ((
        model: string,
        reasoningEffort: OpenAiReasoningEffort | undefined,
      ) => DmModel)
    | undefined =
    dmModel !== undefined
      ? () => dmModel
      : (options.openDmModel ??
        (apiKey.length === 0
          ? undefined
          : (model, reasoningEffort) =>
              createOpenAiDmModel({
                apiKey,
                model,
                ...(reasoningEffort === undefined ? {} : { reasoningEffort }),
              })));
  const models = new Map<string, DmModel>();
  const modelFor =
    open &&
    ((session: FifthSession): DmModel => {
      const { dmModel: id, dmReasoning } = session.settings;
      const effort = dmReasoning === "default" ? undefined : dmReasoning;
      const key = `${id} ${dmReasoning}`;
      const model = models.get(key) ?? open(id, effort);
      models.set(key, model);
      return model;
    });
  // The models the Settings page offers the DM (#587), fetched from OpenAI
  // when first needed and kept for the launch; a failed fetch is tried
  // again the next time.
  const listModels =
    options.listDmModels ??
    (apiKey.length === 0 ? undefined : () => listOpenAiModelIds(apiKey));
  // One fetch at a time is shared by every request that needs the list.
  let offeredModels: Promise<readonly string[]> | undefined;
  const dmModelOffer = async (): Promise<DmModelOffer> => {
    if (listModels === undefined) {
      return {
        unavailable:
          "Set OPENAI_API_KEY and restart to choose from OpenAI's models.",
      };
    }
    const pending = (offeredModels ??= listModels().then(dmModelChoices));
    try {
      return { models: await pending };
    } catch {
      if (offeredModels === pending) {
        offeredModels = undefined;
      }
      return {
        unavailable:
          "OpenAI's model list could not be loaded. Open Settings again to retry.",
      };
    }
  };
  // The thinking levels each model takes (#589), learned from OpenAI when a
  // model is first shown or chosen and kept for the launch; a model whose
  // levels couldn't be learned is tried again the next time.
  const probeEfforts =
    options.probeDmEfforts ??
    (apiKey.length === 0
      ? undefined
      : (model: string) => probeReasoningEfforts(apiKey, model));
  const efforts = new Map<string, Promise<readonly string[] | undefined>>();
  const dmEffortOffer = async (
    model: string,
  ): Promise<DmEffortOffer | undefined> => {
    if (probeEfforts === undefined) {
      return undefined;
    }
    let pending = efforts.get(model);
    if (pending === undefined) {
      pending = probeEfforts(model).catch(() => undefined);
      efforts.set(model, pending);
    }
    const learned = await pending;
    if (learned === undefined) {
      if (efforts.get(model) === pending) {
        efforts.delete(model);
      }
      return { unknown: true };
    }
    return { efforts: learned };
  };
  // Only modules that qualify at their declared difficulty are offered or
  // can be started; a session already under way plays on. The shipped
  // modules' verdicts are recorded, so only a changed one is gated here.
  const offered = orderFifthAdventures(
    adventures,
    options.qualifies ?? recordedOrGated(await loadGateVerdicts(), adventures),
  );
  const readVisits = savedAdventureVisits(library.sessionDirectory);
  const adventureTitles = new Map(
    adventures.map(({ id, title }) => [id, title]),
  );
  const view = async (data: FifthLibraryData) =>
    libraryView(
      data,
      offered,
      settings,
      await readVisits(data.sessionsStarted),
      adventureTitles,
    );
  /**
   * The Settings page: every setting, whether an adventure is under way, and
   * the library, whose sheets show the settings of the moment.
   */
  const settingsResponse = async (current: GameSettings, notice?: string) => {
    const data = await library.read();
    return {
      settings: settingsView(
        current,
        await dmModelOffer(),
        await dmEffortOffer(current.dmModel),
      ),
      ...(notice === undefined ? {} : { notice }),
      adventureInProgress: data.characters.some(
        ({ session }) => session !== undefined,
      ),
      library: await view(data),
    };
  };
  const sound = options.sound ?? true;
  const html = fifthBrowserHtml(sound);
  // The file lock fails rather than waits, so this server's own changes queue.
  let queue: Promise<unknown> = Promise.resolve();
  const serialized = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work, work);
    queue = next.catch(() => undefined);
    return next;
  };

  // Loaded sessions, by id. A session whose save fails is dropped, so the
  // next request reloads it from its file.
  const sessions = new Map<string, FifthSession>();
  const activeSession = async (sessionId: unknown) => {
    const record = (await library.read()).characters.find(
      ({ session }) => session !== undefined && session.id === sessionId,
    );
    if (record?.session === undefined || typeof sessionId !== "string") {
      return undefined;
    }
    let session = sessions.get(sessionId);
    if (session === undefined) {
      const path = library.sessionPath(sessionId);
      try {
        session = await FifthSession.load(path, adventures);
      } catch (error) {
        if (
          error instanceof Error &&
          "code" in error &&
          error.code === "ENOENT" &&
          "path" in error &&
          error.path === path
        ) {
          throw new Error(
            `The session file for ${record.session.adventureId} is missing: ${path}. Stop the game. Restore the character library and its adventure directory together from a matching backup into a separate folder. Continue that copy on the matching build to finish and settle the adventure. Abandoning from the character sheet forfeits pending rewards.`,
          );
        }
        throw error;
      }
      if (session.character.id !== record.sheet.id) {
        throw new Error("There is no such adventure in progress.");
      }
      sessions.set(sessionId, session);
    }
    return session;
  };
  const openSession = async (sessionId: unknown): Promise<FifthSession> => {
    const session = await activeSession(sessionId);
    if (!session) {
      throw new Error("There is no such adventure in progress.");
    }
    return session;
  };
  /**
   * An ended session of a character still in the library, to show its
   * ending again (#158). It is never cached, so no action can reach it.
   */
  const openEnded = async (sessionId: unknown): Promise<FifthSession> => {
    const refused = new Error("There is no such adventure.");
    if (typeof sessionId !== "string") {
      throw refused;
    }
    let session: FifthSession;
    try {
      session = await FifthSession.load(
        library.sessionPath(sessionId),
        adventures,
      );
    } catch (error) {
      if (error instanceof Error && "code" in error) {
        throw refused;
      }
      throw error;
    }
    const known = (await library.read()).characters.some(
      ({ sheet }) => sheet.id === session.character.id,
    );
    if (session.state.status === "playing" || !known) {
      throw refused;
    }
    return session;
  };
  const persist = async (session: FifthSession) => {
    try {
      await session.persist();
    } catch (error) {
      sessions.delete(session.id);
      throw error;
    }
  };
  const dmAvailable = modelFor !== undefined;
  const narrator =
    options.roomNarrator ?? (apiKey ? openRoomNarrator(apiKey) : undefined);
  const arrivals = new WeakMap<
    FifthSession,
    { index: number; done: Promise<void> }
  >();
  function beginArrival(session: FifthSession) {
    const index = session.history.length - 1;
    const entry = session.history[index]!;
    const card = session.arrivalCard;
    if (!narrator || !card || !entry.cards.includes(card.original)) {
      return;
    }
    const { dmModel: id, dmReasoning } = session.settings;
    const facts = arrivalFacts(session);
    const generate = async () => {
      const prose = arrivalProse(await narrator(facts, id, dmReasoning));
      if (!prose) {
        return;
      }
      await serialized(async () => {
        if (
          sessions.get(session.id) !== session ||
          session.history.at(-1) !== entry
        ) {
          return;
        }
        const revised = card.describe(prose);
        session.history[index] = {
          ...entry,
          reply:
            entry.reply === card.original.text ? revised.text : entry.reply,
          cards: entry.cards.map((part) =>
            part === card.original ? revised : part,
          ),
        };
        await persist(session);
      });
    };
    const done = generate()
      .catch(() => undefined)
      .finally(() => {
        if (arrivals.get(session)?.index === index) {
          arrivals.delete(session);
        }
      });
    arrivals.set(session, { index, done });
  }
  /** The session view, with whether the player can type to the AI DM. */
  const projectSession = (session: FifthSession) => ({
    ...sessionView(session),
    dmAvailable,
    ...(arrivals.get(session)?.index === session.history.length - 1
      ? { pendingArrival: session.history.length - 1 }
      : {}),
  });
  /** The response to a session request: the library and the session. */
  const respondWith = async (session: FifthSession) => ({
    library: await view(await library.read()),
    session: projectSession(session),
  });
  /**
   * Saves the session, then settles its character if it ended: keeping what
   * it holds after a victory or escape, or recording a defeat.
   */
  const save = async (
    session: FifthSession,
    previouslyVisited = session.state.visitedRoomIds.length,
    examinations: readonly FifthEvent[] = [],
  ) => {
    await persist(session);
    const data = await settleFifthSession(library, session);
    if (session.state.status !== "playing") {
      sessions.delete(session.id);
    } else if (session.state.visitedRoomIds.length > previouslyVisited) {
      beginArrival(session);
    }
    const response = {
      library: await view(data),
      session: projectSession(session),
    };
    // Only this reply's resolved examinations can open the viewer. Prior
    // discoveries remain available in the journal, including after a reload.
    const presented = examinations.flatMap((event) =>
      event.type === "discovered"
        ? [event.featureId]
        : event.type === "examined" && event.discovery !== undefined
          ? [event.targetId]
          : [],
    );
    if (!presented.length) {
      return response;
    }
    const earned = new Set(response.session.handouts.map(({ id }) => id));
    return {
      ...response,
      presentHandouts: presented.filter((id) => earned.has(id)),
    };
  };
  const requireCurrent = (session: FifthSession, sequence: unknown) => {
    if (sequence !== session.transitions.length) {
      throw new Error(
        "This adventure has moved on since the page last saw it; refresh before acting.",
      );
    }
  };

  /** Resolves a clicked action; a refusal changes, draws and saves nothing. */
  const click = (body: Record<string, unknown>, action: FifthAction) =>
    serialized(async () => {
      const session = await openSession(body.sessionId);
      // A second page may have adjusted the mechanism while this one
      // was open. Return the current settings without retrying a press.
      if (
        action.type === "operate" &&
        body.sequence !== session.transitions.length
      ) {
        return {
          ...(await respondWith(session)),
          rejection:
            "The adventure moved on. Settings refreshed. No action taken.",
        };
      }
      requireCurrent(session, body.sequence);
      const previouslyVisited = session.state.visitedRoomIds.length;
      const { result, rolls } = session.act(action, "click");
      if (result.rejection !== undefined) {
        return {
          ...(await respondWith(session)),
          rejection: result.rejection.reason,
        };
      }
      session.history.push({
        reply: "",
        cards: [session.card(result, rolls)],
      });
      return save(session, previouslyVisited, examinationEvents(result.events));
    });

  let url = "";
  const handlePost = async (path: string, body: Record<string, unknown>) => {
    switch (path) {
      case "/api/5e/adventures/start": {
        if (
          !hasExactKeys(body, ["revision", "characterId", "adventureId"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid adventure request.");
        }
        const adventure = offered.find(({ id }) => id === body.adventureId);
        if (adventure === undefined) {
          throw new Error("There is no such adventure.");
        }
        return serialized(async () => {
          const session = await startFifthAdventure(
            library,
            options.seed,
            body.characterId as string,
            adventure,
            body.revision as string,
            // The settings as the file has them now, never as the page says.
            await readSettings(),
          );
          if (session.state.status === "playing") {
            sessions.set(session.id, session);
            beginArrival(session);
          }
          return respondWith(session);
        });
      }
      case "/api/5e/adventures/abandon": {
        if (
          !hasExactKeys(body, ["revision", "characterId"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid adventure request.");
        }
        return serialized(async () => {
          const before = (await library.read()).characters.find(
            ({ sheet }) => sheet.id === body.characterId,
          );
          // A session that ended before its character was settled (a crash
          // between the two saves) has its ending recorded, never discarded.
          let ended: FifthSession | undefined;
          if (before?.session !== undefined) {
            try {
              const session = await openSession(before.session.id);
              if (session.state.status !== "playing") {
                ended = session;
              }
            } catch {
              // An unreadable session is exactly what abandoning is for.
            }
          }
          if (ended !== undefined) {
            await save(ended);
            throw new Error(
              `${before!.sheet.name}'s adventure had already ended; its ending is now recorded. Refresh to see it.`,
            );
          }
          const data = await library.abandonSession(
            body.characterId as string,
            body.revision as string,
          );
          // The abandoned session takes no more actions.
          if (before?.session !== undefined) {
            sessions.delete(before.session.id);
          }
          return view(data);
        });
      }
      case "/api/5e/session/arrival": {
        const index = body.index;
        if (
          !hasExactKeys(body, ["sessionId", "index"]) ||
          typeof index !== "number" ||
          !Number.isSafeInteger(index) ||
          index < 0
        ) {
          throw new Error("Invalid adventure request.");
        }
        const session = await serialized(() => openSession(body.sessionId));
        // Waiting for prose must never hold the action queue.
        const pending = arrivals.get(session);
        if (pending?.index === index) {
          await pending.done;
        }
        return serialized(async () => ({
          entry: (await openSession(body.sessionId)).history[index],
        }));
      }
      case "/api/5e/session":
        if (!hasExactKeys(body, ["sessionId"])) {
          throw new Error("Invalid adventure request.");
        }
        return serialized(async () => {
          const session = await activeSession(body.sessionId);
          if (!session) {
            return respondWith(await openEnded(body.sessionId));
          }
          // A session that ended before its character was settled (a crash
          // between the two saves) is settled now.
          if (session.state.status !== "playing") {
            return save(session);
          }
          await settleFifthSession(library, session);
          return respondWith(session);
        });
      case "/api/5e/session/attack":
      case "/api/5e/session/light-attack": {
        // Cunning Strike's effect (#308) may come with an attack; the
        // runtime refuses one it doesn't know, and the engine one it
        // wouldn't offer.
        const strike = body.cunningStrike !== undefined;
        if (
          !hasExactKeys(body, [
            "sessionId",
            "sequence",
            "actorId",
            "targetId",
            ...(strike ? ["cunningStrike"] : []),
          ]) ||
          typeof body.actorId !== "string" ||
          typeof body.targetId !== "string" ||
          (strike && typeof body.cunningStrike !== "string")
        ) {
          throw new Error("Invalid attack request.");
        }
        return click(body, {
          type: path.endsWith("/light-attack") ? "light-attack" : "attack",
          actorId: body.actorId,
          targetId: body.targetId,
          ...(strike ? { cunningStrike: body.cunningStrike } : {}),
        } as FifthAction);
      }
      case "/api/5e/session/divine-spark":
        // Divine Spark (#341) at a target, with what it does; the runtime
        // refuses a mode it doesn't know.
        if (
          !hasExactKeys(body, ["sessionId", "sequence", "targetId", "mode"]) ||
          typeof body.targetId !== "string" ||
          typeof body.mode !== "string"
        ) {
          throw new Error("Invalid Divine Spark request.");
        }
        return click(body, {
          type: "divine-spark",
          actorId: PLAYER_ID,
          targetId: body.targetId,
          mode: body.mode,
        } as FifthAction);
      case "/api/5e/session/spectral-attack":
      case "/api/5e/session/drain-attack":
        // Spiritual Weapon's attack (#341), Vampiric Touch's again (#344).
        if (
          !hasExactKeys(body, ["sessionId", "sequence", "targetId"]) ||
          typeof body.targetId !== "string"
        ) {
          throw new Error("Invalid attack request.");
        }
        return click(body, {
          type: path.endsWith("drain-attack")
            ? "drain-attack"
            : "spectral-attack",
          actorId: PLAYER_ID,
          targetId: body.targetId,
        });
      case "/api/5e/session/action":
        if (
          !hasExactKeys(body, ["sessionId", "sequence", "action"]) ||
          !isOneOf(CLICK_ACTIONS, body.action)
        ) {
          throw new Error("Invalid action request.");
        }
        return click(
          body,
          body.action === "tactical-mind"
            ? { type: "tactical-mind" }
            : {
                type: body.action as Exclude<
                  (typeof CLICK_ACTIONS)[number],
                  "tactical-mind"
                >,
                actorId: PLAYER_ID,
              },
        );
      case "/api/5e/session/rest": {
        // A short rest (#334) with the number of hit dice to spend, and
        // Memorize Spell's swap (#344) when chosen; the engine refuses a
        // number or a swap it doesn't accept.
        const { memorize } = body;
        if (
          !hasExactKeys(
            body,
            ["sessionId", "sequence", "hitDice"],
            ["memorize"],
          ) ||
          !Number.isInteger(body.hitDice) ||
          (memorize !== undefined &&
            !(
              isRecord(memorize) &&
              hasExactKeys(memorize, ["forget", "learn"]) &&
              typeof memorize.forget === "string" &&
              typeof memorize.learn === "string"
            ))
        ) {
          throw new Error("Invalid rest request.");
        }
        return click(body, {
          type: "rest",
          hitDice: body.hitDice as number,
          ...(memorize === undefined
            ? {}
            : {
                memorize: {
                  forget: memorize.forget as SpellId,
                  learn: memorize.learn as SpellId,
                },
              }),
        });
      }
      case "/api/5e/session/cast":
        // A spell (#337) with its slot level (null for a cantrip) and its
        // targets (#338); the runtime and the engine refuse what they
        // wouldn't take.
        if (
          !hasExactKeys(
            body,
            ["sessionId", "sequence", "spellId", "slotLevel", "targetIds"],
            // Resistance's damage type (#339), Bestow Curse's curse (#342),
            // the scroll or wand cast from (#346).
            ["damageType", "curse", "itemId"],
          ) ||
          (body.damageType !== undefined &&
            typeof body.damageType !== "string") ||
          (body.curse !== undefined && typeof body.curse !== "string") ||
          (body.itemId !== undefined && typeof body.itemId !== "string") ||
          typeof body.spellId !== "string" ||
          !Array.isArray(body.targetIds) ||
          !body.targetIds.every((id) => typeof id === "string") ||
          (body.slotLevel !== null && !Number.isInteger(body.slotLevel))
        ) {
          throw new Error("Invalid cast request.");
        }
        return click(body, {
          type: "cast",
          actorId: PLAYER_ID,
          spellId: body.spellId,
          targetIds: body.targetIds as string[],
          ...(body.slotLevel === null
            ? {}
            : { slotLevel: body.slotLevel as number }),
          ...(body.damageType === undefined
            ? {}
            : { damageType: body.damageType as DamageType }),
          ...(body.curse === undefined ? {} : { curse: body.curse as CurseId }),
          ...(body.itemId === undefined
            ? {}
            : { itemId: body.itemId as string }),
        });
      case "/api/5e/session/long-rest":
        // A long rest at a rest site (#335); the engine refuses it elsewhere.
        if (!hasExactKeys(body, ["sessionId", "sequence"])) {
          throw new Error("Invalid long rest request.");
        }
        return click(body, { type: "long-rest" });
      case "/api/5e/session/explore": {
        // A check's approach (#283) and a retry (#284) come with the
        // actions that make checks.
        const approach = typeof body.approach === "string";
        const retry = body.retry === true;
        if (
          !hasExactKeys(body, [
            "sessionId",
            "sequence",
            "action",
            "target",
            ...(approach ? ["approach"] : []),
            ...(retry ? ["retry"] : []),
          ]) ||
          typeof body.action !== "string" ||
          !Object.hasOwn(EXPLORE_ACTIONS, body.action) ||
          typeof body.target !== "string" ||
          ((approach || retry) && !APPROACH_ACTIONS.includes(body.action)) ||
          // A fight action (#402) names its approach, but is never retried.
          (retry && body.action === "use-feature")
        ) {
          throw new Error("Invalid exploring request.");
        }
        const action = EXPLORE_ACTIONS[body.action]!(body.target);
        return click(body, {
          ...action,
          ...(approach ? { approach: body.approach } : {}),
          ...(retry ? { retry: true } : {}),
        } as FifthAction);
      }
      case "/api/5e/session/message": {
        if (
          !hasExactKeys(body, ["sessionId", "sequence", "message"]) ||
          typeof body.message !== "string"
        ) {
          throw new Error("Invalid message request.");
        }
        const message = body.message.trim();
        if (
          message.length === 0 ||
          message.length > DM_TURN_LIMITS.maxPlayerInputCharacters
        ) {
          throw new Error(
            `Write a message of 1–${DM_TURN_LIMITS.maxPlayerInputCharacters} characters.`,
          );
        }
        if (modelFor === undefined) {
          throw new Error(FIFTH_DM_OFF_NOTICE);
        }
        return serialized(async () => {
          const session = await openSession(body.sessionId);
          requireCurrent(session, body.sequence);
          // Save each committed action, and settle the character if it
          // ended the fight, before the reply is written.
          const previouslyVisited = session.state.visitedRoomIds.length;
          const { turn } = await session.converse(
            message,
            modelFor(session),
            async () => {
              await persist(session);
              await settleFifthSession(library, session);
            },
          );
          const examinations = turn.toolResults.flatMap(
            ({ result: { engineResult } }) =>
              engineResult && "events" in engineResult
                ? examinationEvents(
                    engineResult.events as readonly FifthEvent[],
                  )
                : [],
          );
          return save(session, previouslyVisited, examinations);
        });
      }
      case "/api/5e/creation":
        if (!hasExactKeys(body, [])) {
          throw new Error("Invalid character creation request.");
        }
        // A new creation takes the method the settings file has now (#509);
        // one already pending keeps its own.
        return view(
          await serialized(async () =>
            library.startCreation((await readSettings()).abilityScores),
          ),
        );
      case "/api/5e/creation/discard":
        if (
          !hasExactKeys(body, ["revision"]) ||
          typeof body.revision !== "string"
        ) {
          throw new Error("Invalid discard creation request.");
        }
        return view(
          await serialized(() =>
            library.discardCreation(body.revision as string),
          ),
        );
      case "/api/5e/creation/reroll":
        // The one reroll of "4d6 drop lowest, one reroll" (#509).
        if (
          !hasExactKeys(body, ["revision"]) ||
          typeof body.revision !== "string"
        ) {
          throw new Error("Invalid reroll request.");
        }
        return view(
          await serialized(() => library.reroll(body.revision as string)),
        );
      case "/api/5e/creation/preview": {
        if (!hasExactKeys(body, CHOICE_KEYS, CLASS_KEYS)) {
          throw new Error("Invalid character creation request.");
        }
        const pending = (await library.read()).pendingCreation;
        if (pending === undefined) {
          throw new Error("There is no pending creation to preview.");
        }
        const { classId, choices } = choicesFrom(body);
        return projectCreation(
          pendingBase(pending),
          choices,
          classId,
          settings.carryingCapacity,
        );
      }
      case "/api/5e/characters":
        if (
          !hasExactKeys(
            body,
            ["revision", "name", ...CHOICE_KEYS],
            CLASS_KEYS,
          ) ||
          typeof body.revision !== "string" ||
          typeof body.name !== "string"
        ) {
          throw new Error("Invalid character creation request.");
        }
        const { classId, choices } = choicesFrom(body);
        return view(
          await serialized(async () =>
            library.create(
              (body.name as string).trim(),
              choices,
              body.revision as string,
              classId,
              // Its starting coin (#507) as the file has it now.
              await readSettings(),
            ),
          ),
        );
      case "/api/5e/characters/level-choice/preview": {
        if (
          !hasExactKeys(body, ["characterId", "increase", "mastery"]) ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid level choice request.");
        }
        const record = (await library.read()).characters.find(
          ({ sheet }) => sheet.id === body.characterId,
        );
        if (record === undefined) {
          throw new Error("There is no such character in the library.");
        }
        return projectLevelChoice(
          record.sheet,
          { increase: body.increase, mastery: body.mastery },
          settings.carryingCapacity,
        );
      }
      case "/api/5e/characters/level-choice":
        if (
          !hasExactKeys(body, [
            "revision",
            "characterId",
            "increase",
            "mastery",
          ]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid level choice request.");
        }
        return view(
          await serialized(() =>
            library.chooseLevel(
              body.characterId as string,
              // A Rogue's level 4 (#308) has no mastery to choose: null.
              {
                increase: body.increase,
                ...(body.mastery === null ? {} : { mastery: body.mastery }),
              },
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/prepare-spells":
        // Prepared spells change only between adventures (#339, D8); the
        // library refuses a character on one.
        if (
          !hasExactKeys(body, ["revision", "characterId", "prepared"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid prepared spells request.");
        }
        return view(
          await serialized(() =>
            library.prepareSpells(
              body.characterId as string,
              body.prepared,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/learn-cantrips":
        // A new level's cantrips (#342), learned between adventures.
        if (
          !hasExactKeys(body, ["revision", "characterId", "cantrips"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid cantrips request.");
        }
        return view(
          await serialized(() =>
            library.learnCantrips(
              body.characterId as string,
              body.cantrips,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/ferry": {
        const { characterId, revision, choice } = body;
        if (
          !hasExactKeys(body, ["characterId", "revision", "choice"]) ||
          typeof characterId !== "string" ||
          typeof revision !== "string" ||
          typeof choice !== "string" ||
          !offered.some((a) => a.id === FERRY_ISLAND)
        ) {
          throw new Error("Invalid ferry request.");
        }
        return serialized(async () =>
          view(await library.charterFerry(characterId, revision, choice)),
        );
      }
      case "/api/5e/characters/gear": {
        const { characterId, revision, action, item } = body;
        if (
          !hasExactKeys(body, ["characterId", "revision", "action", "item"]) ||
          typeof characterId !== "string" ||
          typeof revision !== "string" ||
          typeof action !== "string" ||
          typeof item !== "string"
        ) {
          throw new Error("Invalid town gear request.");
        }
        return serialized(async () =>
          view(
            await library.changeTownGear(characterId, revision, action, item),
          ),
        );
      }
      case "/api/5e/characters/market": {
        const { characterId, revision, offer, price, terms } = body;
        const preview = hasExactKeys(body, ["characterId", "revision"]);
        if (
          typeof characterId !== "string" ||
          typeof revision !== "string" ||
          (!preview &&
            !hasExactKeys(body, [
              "characterId",
              "revision",
              "offer",
              "price",
              "terms",
            ]))
        ) {
          throw new Error("Invalid market request.");
        }
        return serialized(async () => {
          const current = await readSettings();
          const market = { settings: current, questItems };
          const quote = JSON.stringify([
            characterId,
            revision,
            current.carryingCapacity,
            current.merchantPrices,
            current.merchantBuyBack,
          ]);
          if (preview) {
            const data = await library.read();
            const record = data.characters.find(
              (c) => c.sheet.id === characterId,
            );
            if (
              data.revision !== revision ||
              !record ||
              record.session ||
              record.defeated
            ) {
              throw new Error(
                "Town unavailable. Refresh the character library.",
              );
            }
            const offers = marketOffers(record.sheet, market);
            return {
              terms: quote,
              offers,
              holdings: marketHoldings(record.sheet, offers),
              carrying: characterCarrying(
                record.sheet,
                current.carryingCapacity,
              ),
            };
          }
          if (
            terms !== quote ||
            typeof offer !== "string" ||
            typeof price !== "string"
          ) {
            throw new Error("Market terms changed.");
          }
          return view(
            await library.tradeInTown(
              characterId,
              revision,
              market,
              offer,
              price,
            ),
          );
        });
      }
      case "/api/5e/characters/copy-scroll":
        // A spell scroll copied into a Wizard's spellbook (#346), between
        // adventures.
        if (
          !hasExactKeys(body, ["revision", "characterId", "scrollId"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string" ||
          typeof body.scrollId !== "string"
        ) {
          throw new Error("Invalid copy request.");
        }
        return view(
          await serialized(() =>
            library.copyScroll(
              body.characterId as string,
              body.scrollId as string,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/write-spellbook":
        // A new level's spellbook spells (#343), written between adventures.
        if (
          !hasExactKeys(body, ["revision", "characterId", "spells"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid spellbook request.");
        }
        return view(
          await serialized(() =>
            library.addToSpellbook(
              body.characterId as string,
              body.spells,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/choose-expertise":
        // Scholar's Expertise (#343), chosen between adventures.
        if (
          !hasExactKeys(body, ["revision", "characterId", "skills"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid Expertise request.");
        }
        return view(
          await serialized(() =>
            library.chooseExpertise(
              body.characterId as string,
              body.skills,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/export":
        if (
          !hasExactKeys(body, ["characterId"]) ||
          typeof body.characterId !== "string"
        ) {
          throw new Error("Invalid character save request.");
        }
        return library.exportCharacter(body.characterId);
      case "/api/5e/characters/import":
        if (
          !hasExactKeys(body, ["revision", "fileName", "text"]) ||
          typeof body.revision !== "string" ||
          typeof body.fileName !== "string" ||
          body.fileName.length > 255 ||
          typeof body.text !== "string"
        ) {
          throw new Error("Invalid character load request.");
        }
        return view(
          await serialized(() =>
            library.importCharacter(
              body.text as string,
              body.fileName as string,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/characters/delete":
        if (
          !hasExactKeys(body, ["revision", "characterId", "name"]) ||
          typeof body.revision !== "string" ||
          typeof body.characterId !== "string" ||
          typeof body.name !== "string"
        ) {
          throw new Error("Invalid character deletion request.");
        }
        return view(
          await serialized(() =>
            library.delete(
              body.characterId as string,
              body.name as string,
              body.revision as string,
            ),
          ),
        );
      case "/api/5e/settings":
        if (!hasExactKeys(body, ["id", "value"])) {
          throw new Error("Invalid settings request.");
        }
        return serialized(async () => {
          const current = await readSettings();
          // A model must be one the Settings page offers (#587); the file
          // itself takes any well-formed model id.
          if (body.id === "dmModel") {
            const offered = settingsView(current, await dmModelOffer()).find(
              ({ id }) => id === "dmModel",
            );
            if (!offered?.choices.some(({ value }) => value === body.value)) {
              throw new Error("Dungeon Master model has no such choice.");
            }
            // A level the new model doesn't take goes back to Model
            // default with it (#589).
            const offer = await dmEffortOffer(String(body.value));
            const level = current.dmReasoning;
            if (
              offer !== undefined &&
              "efforts" in offer &&
              level !== "default" &&
              !offer.efforts.includes(level)
            ) {
              await settingsStore.change("dmModel", body.value);
              settings = await settingsStore.change("dmReasoning", "default");
              const label = SETTINGS.dmReasoning.choices.find(
                ({ value }) => value === level,
              )?.label;
              return settingsResponse(
                settings,
                `Dungeon Master model: ${String(body.value)}. Saved. It doesn't take ${String(label)}, so Dungeon Master thinking is back to Model default.`,
              );
            }
          }
          // A level must be one the model takes, when that is known (#589).
          if (body.id === "dmReasoning" && body.value !== "default") {
            const offer = await dmEffortOffer(current.dmModel);
            if (
              offer !== undefined &&
              "efforts" in offer &&
              !offer.efforts.includes(String(body.value))
            ) {
              throw new Error("Dungeon Master thinking has no such choice.");
            }
          }
          return settingsResponse(
            (settings = await settingsStore.change(body.id, body.value)),
          );
        });
      case "/api/5e/settings/reset":
        if (!hasExactKeys(body, [])) {
          throw new Error("Invalid settings request.");
        }
        return serialized(async () =>
          settingsResponse((settings = await settingsStore.reset())),
        );
      default:
        return undefined;
    }
  };

  // A copied URL must stop working when this browser switches characters.
  // Bind images to the session just opened, even if another character also
  // has an adventure in progress. Keep the session id out of localhost cookies.
  const key = randomBytes(32);
  const handoutCookie = (id: string) =>
    "handout-" +
    new URL(url).port +
    "=" +
    createHmac("sha256", key).update(id).digest("hex");
  const server = createServer((request, response) => {
    void (async () => {
      if (rejectForeignRequest(request, response, url)) {
        return;
      }
      if (request.method === "POST") {
        try {
          // A character file may be bigger than any other request.
          const body = await readBody(
            request,
            request.url === "/api/5e/characters/import"
              ? MAX_CHARACTER_FILE_BYTES + 8192
              : undefined,
          );
          if (
            body === null ||
            typeof body !== "object" ||
            Array.isArray(body)
          ) {
            throw new Error("Invalid character creation request.");
          }
          const result = await handlePost(
            request.url ?? "",
            body as Record<string, unknown>,
          );
          if (result === undefined) {
            json(response, 404, { error: "Unknown endpoint." });
          } else {
            if ("session" in result) {
              response.setHeader(
                "Set-Cookie",
                handoutCookie(result.session.id) +
                  "; HttpOnly; SameSite=Strict; Path=/api/5e/handouts/",
              );
            }
            json(response, 200, result);
          }
        } catch (error) {
          json(response, 409, {
            error: playerMessage(
              error,
              "Local storage could not be updated. Refresh, and check that the library folder is writable.",
            ),
          });
        }
        return;
      }
      if (request.method !== "GET") {
        json(response, 405, { error: "Method not allowed." });
        return;
      }
      const asset =
        /^\/api\/5e\/handouts\/([a-f0-9]{32})\/([a-z][a-z0-9-]{0,47})$/u.exec(
          request.url ?? "",
        );
      if (asset) {
        const [, sessionId, featureId] = asset;
        const picture = await serialized(async () => {
          if (
            !request.headers.cookie
              ?.split("; ")
              .includes(handoutCookie(sessionId!))
          ) {
            return undefined;
          }
          const session =
            (await activeSession(sessionId)) ?? (await openEnded(sessionId));
          const earned = earnedHandouts(session).find(
            ({ id }) => id === featureId,
          );
          return earned && handoutPicture(earned.handout);
        }).catch(() => undefined);
        if (picture) {
          respond(response, 200, "image/png", picture);
        } else {
          json(response, 404, { error: "Unknown handout." });
        }
        return;
      }
      if (request.url?.startsWith("/market/")) {
        const picture = await readMarketArt(request.url)?.catch(
          () => undefined,
        );
        if (picture) {
          respond(response, 200, "image/webp", picture);
        } else {
          json(response, 404, { error: "Unknown market illustration." });
        }
        return;
      }
      const playable = sound ? soundAt(request.url ?? "") : undefined;
      if (playable !== undefined) {
        respond(response, 200, soundType(playable), await readSound(playable));
        return;
      }
      switch (request.url) {
        case "/":
          respond(response, 200, "text/html; charset=utf-8", html);
          break;
        case "/app.css":
          respond(response, 200, "text/css; charset=utf-8", FIFTH_BROWSER_CSS);
          break;
        case "/app.js":
          respond(
            response,
            200,
            "text/javascript; charset=utf-8",
            FIFTH_BROWSER_SCRIPT,
          );
          break;
        case "/api/5e/settings":
          try {
            json(response, 200, await settingsResponse(await readSettings()));
          } catch (error) {
            json(response, 409, {
              error: playerMessage(error, "Unable to read the settings."),
            });
          }
          break;
        case "/api/5e/library":
          try {
            json(response, 200, await view(await library.read()));
          } catch (error) {
            json(response, 409, {
              error: playerMessage(
                error,
                "Unable to read the character library.",
              ),
            });
          }
          break;
        default:
          json(response, 404, { error: "Unknown endpoint." });
      }
    })().catch(() => {
      json(response, 500, { error: "Unable to read the character library." });
    });
  });
  server.requestTimeout = 5000;
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Unable to determine the local browser port.");
  }
  url = `http://127.0.0.1:${address.port}`;
  return {
    url,
    /** Whether players can type to the AI DM; false without a key. */
    dmAvailable,
    async close(): Promise<void> {
      await queue;
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeIdleConnections();
        server.closeAllConnections();
      });
    },
  };
}
