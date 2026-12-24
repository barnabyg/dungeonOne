// #412: The Coldwater Weirgate, the increment 17 release module, as the
// owner approved it in #411 with the six changes approved on #412, and
// re-qualified at levels 3–4 by #443: a long Medium module of twenty rooms
// in two regions, the Keep above and the Culverts below. #443 also brought
// in mechanics only a retired module had: reaction trade (Larrow sells off
// the last barge), lurking (Brindle and the drowned guildsmen) and authored
// sneaking (the sleeping bandits' bypass XP and sneak again). Two ways lead
// down, the keeper's stair (Sergeant Larrow's key, a pick or a break, and a
// bell-wire deadfall) and the culvert the keeper's crank drains; Grisk waits
// in the gear hall at the end of both.
// #641 reworked it story first, as the owner approved it on #632: "Grisk's
// hostages". Fennick the reeve wants every sluice opened at once, which
// drowns the kobolds' warren. The conventional drive and master lever
// drains the marsh fast (the objective); a truce with the kobolds, Tikka's
// "the way out", Old Sullage lured off and the crank on the lock paddles
// get the clan out first, and then the sluice levers drain it safely. The third
// channel spares both communities. All victories share one career award. The gate never talks,
// so it never reaches the safe drain: the clicker test below.
// Journeys reach its endings; shipped-modules.test.mjs checks it qualifies
// at its declared difficulty, with its routes', sweeps' and quoted figures.
// The AI DM evaluation's Weirgate cases (#413) and the live release script's
// generated route (#409) through it are checked here too.
import { journalView } from "../dist/journal-5e.js";
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  encounterInRoom,
  encounterPlacements,
  findableValue,
  loadBuiltInFifthAdventures,
} from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  GATE_CLASSES,
  GATE_STYLE,
  percentileCharacters,
  playAdventure,
  regionSweeps,
  requiredPath,
  WEAKEST_PERCENTILE,
} from "../dist/balance-5e.js";
import {
  FIFTH_WEIRGATE_DM_CASES,
  FIFTH_WEIRGATE_DM_CHARACTER,
  loadFifthWeirgateEvaluationAdventure,
  offeredToolsMatchActions,
  runFifthDmEvaluation,
  setUpCase,
} from "../dist/dm-evaluation-5e.js";
import { createSeededRandom } from "../dist/random.js";
import {
  createFifthRuntime,
  FIFTH_DM_SYSTEM_PROMPT,
} from "../dist/runtime-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { treasureBudget } from "../dist/treasure-5e.js";
import { velaAt3 } from "./fixtures/level-3-casters.mjs";
import { firstJourney, routeAction, xpOf } from "./fixtures/module-journey.mjs";

const weirgate = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "coldwater-weirgate",
);
const room = (id) => weirgate.rooms.find((entry) => entry.id === id);
const passage = (id) => weirgate.passages.find((entry) => entry.id === id);
const encounter = (id) => weirgate.encounters.find((entry) => entry.id === id);
const feature = (roomId, id) =>
  room(roomId).features.find((entry) => entry.id === id);
const level3 = testFighterAt(3);
/** The names on the Here list of the room the state is in. */
const hereNames = (runtime, state) =>
  runtime.projectRoom(state).creatures.map(({ name }) => name);
/** The item uses offered here, as [feature, item] pairs. */
const usesOffered = (runtime, state) =>
  runtime
    .projectActions(state)
    .filter(({ action, available }) => action === "use-on" && available)
    .map(({ target, item }) => [target.id, item.id]);
/** The topics offered here, each once whatever its approaches. */
const topicsOffered = (runtime, state) => [
  ...new Set(
    runtime
      .projectActions(state)
      .filter(({ action }) => action === "talk")
      .map(({ target }) => target.id),
  ),
];

test("the weirgate is a long level-3–4 Medium module of twenty rooms in two regions, left by the towpath or the outfall", () => {
  assert.equal(weirgate.title, "The Coldwater Weirgate");
  assert.deepEqual(weirgate.recommendedLevels, { min: 3, max: 4 });
  assert.equal(weirgate.difficulty, "medium");
  assert.equal(weirgate.long, true);
  assert.equal(weirgate.startRoomId, "towpath-gate");
  assert.deepEqual(
    weirgate.regions.map(({ id, name }) => [id, name]),
    [
      ["keep", "The Keep"],
      ["culverts", "The Culverts"],
    ],
  );
  assert.deepEqual(
    weirgate.rooms.map(({ id, region, exit, restSite, avoidable }) => [
      id,
      region,
      exit === true,
      restSite === true,
      avoidable === true,
    ]),
    [
      ["towpath-gate", "keep", true, false, false],
      ["toll-hall", "keep", false, false, false],
      ["barge-yard", "keep", false, false, false],
      ["keepers-office", "keep", false, false, false],
      ["kennel-larder", "keep", false, false, false],
      ["bunk-room", "keep", false, false, false],
      ["sluice-house", "keep", false, false, false],
      ["bell-tower", "keep", false, false, false],
      ["keepers-loft", "keep", false, true, false],
      ["stair-head", "keep", false, false, false],
      ["stair-foot", "culverts", false, false, false],
      ["drain-mouth", "culverts", false, false, false],
      ["pump-room", "culverts", false, true, false],
      ["outfall", "culverts", true, false, false],
      ["kobold-warren", "culverts", false, false, true],
      ["wheel-pit", "culverts", false, false, true],
      ["lock-chamber", "culverts", false, false, true],
      ["spillway", "culverts", false, false, true],
      ["flooded-vault", "culverts", false, false, true],
      ["gear-hall", "culverts", false, false, false],
    ],
  );
  // #641: every feature is a clue, a lever, a risk or a reward; the rest
  // were folded into their rooms' words.
  for (const { id, features } of weirgate.rooms) {
    assert.ok(features.length >= 1 && features.length <= 7, id);
    for (const entry of features) {
      assert.ok(
        entry.discovery !== undefined ||
          entry.check !== undefined ||
          entry.uses !== undefined ||
          entry.fightAction !== undefined ||
          entry.changed !== undefined,
        `${id} ${entry.id}`,
      );
    }
  }
  assert.equal(weirgate.rooms.flatMap(({ features }) => features).length, 49);
  // Three victories on leaving, one for each drain, sharing one award; the
  // fast drain is the objective. Leaving with finds pays nothing.
  assert.deepEqual(
    weirgate.endings.map(({ id, kind, onEscapeWhen, objective, xp }) => [
      id,
      kind,
      onEscapeWhen,
      objective,
      xp,
    ]),
    [
      ["sluices-open-fast", "victory", "drained-fast", true, 1800],
      ["down-the-river", "victory", "drained-safe", undefined, 1800],
      ["third-channel", "victory", "drained-third", undefined, 1800],
      [
        "out-with-the-weir-goods",
        "escape-with-loot",
        undefined,
        undefined,
        undefined,
      ],
      [
        "out-of-the-weirgate",
        "escape-without-loot",
        undefined,
        undefined,
        undefined,
      ],
      ["fallen-at-the-weirgate", "defeat", undefined, undefined, undefined],
    ],
  );
  assert.deepEqual(weirgate.flags, [
    "culvert-drained",
    "ogre-lured",
    "kobold-truce",
    "knows-bell-wires",
    "bell-rung",
    "knows-drowning",
    "clan-ready",
    "clan-out",
    "warren-emptied",
    "sluices-open",
    "drained-fast",
    "drained-safe",
    "hobb-free",
    "release-order",
    "grisk-yielded",
    "grisk-bound",
    "grisk-released",
    "drive-free",
    "ordinary-drive",
    "screen-clear",
    "third-drive",
    "drained-third",
    "signal-known",
    "hobb-order",
    "warren-stood-down",
  ]);
});

test("its fights: nine placed and two wandering, Grisk the boss, and none ends the adventure", () => {
  assert.deepEqual(
    weirgate.encounters.map(
      ({ id, opponents, victoryEndingId, presentUntil }) => [
        id,
        opponents.map(({ id: opponentId, statBlock, boss }) => [
          opponentId,
          statBlock.name,
          boss === true,
        ]),
        victoryEndingId,
        presentUntil,
      ],
    ),
    [
      [
        "toll-hall-fight",
        // #641: a tollman sits with Larrow, who reacts for both.
        [
          ["sergeant-larrow", "Bandit", false],
          ["lockjaw-tollman", "Bandit", false],
        ],
        undefined,
        undefined,
      ],
      ["kennel-fight", [["brindle", "Wolf", false]], undefined, undefined],
      [
        "bunk-room-fight",
        [
          ["bunk-bandit-1", "Bandit", false],
          ["bunk-bandit-2", "Bandit", false],
        ],
        undefined,
        undefined,
      ],
      [
        "bell-tower-fight",
        [["lookout", "Bandit", false]],
        undefined,
        "bell-rung",
      ],
      [
        "warren-fight",
        [
          ["kobold-1", "Kobold", false],
          ["kobold-2", "Kobold", false],
          ["kobold-3", "Kobold", false],
        ],
        undefined,
        "warren-stood-down",
      ],
      [
        "wheel-pit-fight",
        [["drowned-wheelwright", "Ghoul", false]],
        undefined,
        undefined,
      ],
      [
        "lock-chamber-fight",
        [["old-sullage", "Ogre", false]],
        undefined,
        undefined,
      ],
      [
        "vault-fight",
        [
          ["guildsman-1", "Zombie", false],
          ["guildsman-2", "Zombie", false],
        ],
        undefined,
        undefined,
      ],
      [
        "gear-hall-fight",
        // #641: a gear-goblin fights beside Grisk.
        [
          ["grisk", "Goblin Boss", true],
          ["gear-goblin", "Goblin Minion", false],
        ],
        undefined,
        "grisk-yielded",
      ],
      [
        "lockjaw-patrol",
        [
          ["patrol-bandit-1", "Bandit", false],
          ["patrol-bandit-2", "Bandit", false],
        ],
        undefined,
        undefined,
      ],
      [
        "drowned-wanderer",
        [["wandering-guildsman", "Zombie", false]],
        undefined,
        undefined,
      ],
    ],
  );
  // Each region's table: one wandering fight and two omens.
  for (const [index, encounterId] of [
    "lockjaw-patrol",
    "drowned-wanderer",
  ].entries()) {
    const { chance, every, entries } = weirgate.regions[index].wandering;
    assert.deepEqual([chance, every, entries.length], [15, 4, 3]);
    assert.equal(entries[0].encounterId, encounterId);
  }
  // Grisk's fight has two fight actions: the counterweight (Athletics or
  // Sleight of Hand) and, the mind's way past him, the gear train
  // (Investigation or Perception).
  assert.deepEqual(
    room("gear-hall").features.flatMap(({ id, fightAction }) =>
      fightAction === undefined
        ? []
        : [[id, fightAction.check.approaches.map(({ skill }) => skill)]],
    ),
    [
      ["great-gear-train", ["investigation", "perception"]],
      ["counterweight-chain", ["athletics", "sleight-of-hand"]],
    ],
  );
});

test("two ways lead down, the stair past the Toll Hall's fight and the culvert past none, to Grisk, and every Culverts room off them is avoidable", () => {
  const grate = passage("keepers-stair").door;
  assert.deepEqual(
    [grate.state, grate.keyItemIds, grate.pick],
    [
      "locked",
      ["grate-key"],
      { ability: "dexterity", tool: "thieves-tools", dc: 13 },
    ],
  );
  // Might is loud (#545): every band of the grate's break rings the bell.
  assert.deepEqual(
    Object.entries(grate.break.bands).map(([band, { noisy }]) => [band, noisy]),
    [
      ["failure-by-5", true],
      ["failure", true],
      ["success", true],
    ],
  );
  // The culvert is hidden until the keeper's crank drains it.
  assert.equal(passage("drained-culvert").hidden, true);
  assert.deepEqual(feature("sluice-house", "drain-gear").uses, [
    {
      item: "windlass-crank",
      text: feature("sluice-house", "drain-gear").uses[0].text,
      effects: [
        { type: "open", passage: "drained-culvert" },
        { type: "set", flag: "culvert-drained" },
      ],
    },
  ]);
  // #641, #645: with no victory fight, the objective is the fast drain, a
  // victory on leaving once drained-fast is set: the fewest-fights path
  // fetches the keeper's crank, goes down the stair past Larrow to Grisk,
  // throws the master lever and leaves by the outfall. Each route passes
  // its rooms, then goes on to the same.
  assert.deepEqual(requiredPath(weirgate), {
    objective: "victory",
    roomIds: [
      "towpath-gate",
      "barge-yard",
      "keepers-office",
      "toll-hall",
      "stair-head",
      "stair-foot",
      "pump-room",
      "gear-hall",
      "outfall",
    ],
    departure: { flag: "drained-fast", planned: true },
  });
  assert.deepEqual(
    weirgate.routes.map((route) => [
      route.id,
      requiredPath(weirgate, route).roomIds,
    ]),
    [
      [
        "keepers-stair",
        [
          "towpath-gate",
          "toll-hall",
          "stair-head",
          "stair-foot",
          "pump-room",
          "gear-hall",
          // Back up for the crank, which the stair never passed.
          "barge-yard",
          "keepers-office",
          "outfall",
        ],
      ],
      [
        "drained-culvert",
        [
          "towpath-gate",
          "barge-yard",
          "keepers-office",
          "sluice-house",
          "drain-mouth",
          "outfall",
          "pump-room",
          "gear-hall",
        ],
      ],
    ],
  );
  // A sweep of each region visits every room not avoidable: the Culverts'
  // takes in the Gear Hall since its fight no longer ends the adventure.
  assert.deepEqual(
    regionSweeps(weirgate).map(({ region, rooms }) => [region, rooms]),
    [
      [
        "keep",
        [
          "towpath-gate",
          "toll-hall",
          "barge-yard",
          "keepers-office",
          "kennel-larder",
          "bunk-room",
          "sluice-house",
          "bell-tower",
          "keepers-loft",
          "stair-head",
        ],
      ],
      [
        "culverts",
        ["stair-foot", "drain-mouth", "pump-room", "outfall", "gear-hall"],
      ],
    ],
  );
  // The silt tunnel, the secret loop, opens from either end; the drowned
  // ledger says where it is, so a character who has read it finds it with
  // no roll.
  assert.equal(passage("silt-tunnel").hidden, true);
  const arch = feature("flooded-vault", "silted-arch").check;
  assert.deepEqual(arch.bands.success.effects, [
    { type: "open", passage: "silt-tunnel" },
  ]);
  assert.deepEqual(arch.noRollWhen, {
    type: "discovered",
    feature: "drowned-ledger",
    name: "the drowned ledger",
  });
});

test("its treasure is 85% of the long module's 900 gp budget at level 4, with its four potions and the wand outside it", () => {
  const items = weirgate.rooms.flatMap(({ items: placed }) => placed);
  assert.deepEqual(
    items
      .filter(({ kind }) => kind === "potion-of-healing")
      .map(({ hiddenIn }) => hiddenIn),
    // The dead goblin's vial is broken since #556, to keep the Weirgate
    // Medium under the gate's allowance.
    ["toll-chest", "lookouts-stool", "dry-shelf", "gear-shrine"],
  );
  assert.deepEqual(
    items
      .filter(({ kind }) => kind === "wand")
      .map(({ id, wand, hiddenIn }) => [id, wand, hiddenIn]),
    [["guild-wand", "wand-of-magic-missiles", "guild-strongbox"]],
  );
  // Nothing to carry out of either exit room: the Outfall's eels are a
  // tool, a lure for Old Sullage (#641).
  assert.deepEqual(room("towpath-gate").items, []);
  assert.deepEqual(
    room("outfall").items.map(({ id, kind, hiddenIn }) => [id, kind, hiddenIn]),
    [["eel-string", "tool", "eel-traps"]],
  );
  // #641: the biscuit purse moved to the meat hooks with the feed bin
  // folded, and Grisk, no longer the victory fight, carries rolled loot
  // (npm run loot, seed 641).
  assert.equal(
    items.find(({ id }) => id === "biscuit-purse").hiddenIn,
    "meat-hooks",
  );
  assert.deepEqual(
    items
      .filter(({ hiddenIn }) => hiddenIn === "grisk")
      .map(({ id, kind }) => [id, kind]),
    [
      ["grisk-coins", "coin"],
      ["grisk-trinket", "treasure"],
    ],
  );
  assert.equal(findableValue(weirgate), 76780);
  assert.equal(treasureBudget(4, true), 90000);
});

const DOWN_THE_STAIR = [
  ["move", "toll-hall"],
  ["react", "attack"],
  ["examine", "sergeant-larrow"],
  ["examine", "toll-chest"],
  ["take", "toll-potion"],
  ["take", "toll-takings"],
  ["take", "grate-key"],
  ["move", "stair-head"],
  ["unlock", "iron-grate"],
  ["move", "stair-foot"],
  ["move", "pump-room"],
  ["move", "gear-hall"],
];

test("a level-3 Fighter wins the toll hall, unlocks the grate with Larrow's key and beats Grisk, but with no crank leaves with her finds for nothing", () => {
  const { state, runtime } = firstJourney(
    weirgate,
    level3,
    [
      ...DOWN_THE_STAIR,
      ["move", "pump-room"],
      ["move", "outfall"],
      ["leave", "outfall"],
    ],
    ({ status, clearedEncounterIds }) =>
      status === "escaped" && clearedEncounterIds.length === 2,
  );
  assert.equal(state.endingId, "out-with-the-weir-goods");
  assert.ok(state.openedDoorIds.includes("iron-grate"));
  // Without the keeper's crank, no lever in the Gear Hall moved.
  assert.ok(!state.flags.includes("sluices-open"));
  assert.deepEqual(xpOf(runtime, state), [
    ["Defeated Sergeant Larrow and Lockjaw Tollman", 50],
    ["Defeated Grisk and Greasy Gear-Goblin", 225],
  ]);
});

/**
 * Plays `steps` on `seed` without a fight: each step must be accepted and
 * leave no fight under way. Undefined when a step is refused or a fight
 * begins (a wandering one, say), so a test can try the next seed.
 */
function walk(sheet, seed, steps, options) {
  const runtime = createFifthRuntime(weirgate, sheet, options);
  const random = createSeededRandom(seed);
  let { state } = runtime.handleAction(
    runtime.createSession(),
    { type: "begin" },
    random,
  );
  for (const step of steps) {
    const result = runtime.handleAction(state, routeAction(step), random);
    if (
      result.rejection !== undefined ||
      result.state.encounter !== undefined
    ) {
      return undefined;
    }
    state = result.state;
  }
  return { state, runtime, random };
}

/** The first seed's walk of `steps` with no fight on the way. */
function firstWalk(sheet, steps, options) {
  for (let seed = 0; seed < 100; seed += 1) {
    const walked = walk(sheet, seed, steps, options);
    if (walked !== undefined) {
      return { ...walked, seed };
    }
  }
  throw new Error("no seed below 100 walks it without a fight");
}

const TO_THE_CULVERT = [
  ["move", "barge-yard"],
  ["move", "keepers-office"],
  ["examine", "chart-cupboard"],
  ["take", "windlass-crank"],
  ["move", "barge-yard"],
  ["move", "sluice-house"],
];

test("the keeper's crank drains the culvert, and the way down runs past the outfall and the pump room to Grisk", () => {
  const { state, runtime, random } = firstWalk(level3, TO_THE_CULVERT);
  assert.notEqual(
    runtime.handleAction(
      state,
      { type: "move", destinationId: "drain-mouth" },
      random,
    ).rejection,
    undefined,
    "the culvert is no way until it is drained",
  );
  const drained = runtime.handleAction(
    state,
    { type: "use-on", featureId: "drain-gear", itemId: "windlass-crank" },
    random,
  );
  assert.equal(drained.rejection, undefined);
  assert.ok(drained.state.flags.includes("culvert-drained"));
  // The crank is kept: it isn't used up.
  assert.ok(drained.state.inventory.includes("windlass-crank"));
  const down = runtime.handleAction(
    drained.state,
    { type: "move", destinationId: "drain-mouth" },
    random,
  );
  assert.equal(down.rejection, undefined);
  assert.equal(down.state.roomId, "drain-mouth");
  // The gear hall's fight offers the counterweight chain (#402) and the
  // gear train (#641) as fight actions, against Grisk.
  const gear = firstWalk(level3, [
    ...TO_THE_CULVERT,
    ["use", "drain-gear", "windlass-crank"],
    ["move", "drain-mouth"],
    ["move", "outfall"],
    ["move", "pump-room"],
  ]);
  const fight = gear.runtime.handleAction(
    gear.state,
    { type: "move", destinationId: "gear-hall" },
    gear.random,
  ).state;
  assert.equal(fight.roomId, "gear-hall");
  assert.equal(fight.encounter?.outcome, "ongoing");
  const actions = new Set(
    gear.runtime
      .projectActions(fight)
      .flatMap(({ action, feature: used }) =>
        action === "use-feature" ? [used.id] : [],
      ),
  );
  assert.deepEqual([...actions], ["great-gear-train", "counterweight-chain"]);
});

// The fast drain (#641): the crank on the master lever, then out.
const FAST_DRAIN = [
  ...TO_THE_CULVERT,
  ["use", "drain-gear", "windlass-crank"],
  ["move", "drain-mouth"],
  ["move", "outfall"],
  ["move", "pump-room"],
  ["move", "gear-hall"],
  ["examine", "stamped-wedge"],
  ["take", "drive-pin"],
  ["use", "stamped-wedge", "windlass-crank"],
  ["use", "ordinary-socket", "drive-pin"],
  ["use", "master-lever", "windlass-crank"],
];

test("the fast drain: the crank on the master lever floods the warren and its kobolds and Tikka are gone, and leaving wins The Price of Winter", () => {
  const { state, runtime } = firstJourney(
    weirgate,
    level3,
    [...FAST_DRAIN, ["move", "kobold-warren"]],
    ({ status, roomId, clearedEncounterIds }) =>
      status === "playing" &&
      roomId === "kobold-warren" &&
      clearedEncounterIds.includes("gear-hall-fight"),
  );
  for (const flag of ["drained-fast", "sluices-open", "warren-emptied"]) {
    assert.ok(state.flags.includes(flag), flag);
  }
  // The kobolds not yet met have gone, and so has Tikka.
  assert.equal(state.encounter, undefined);
  assert.equal(
    encounterInRoom(
      encounterPlacements(weirgate),
      "kobold-warren",
      state.flags,
      state.metEncounters,
    ),
    undefined,
  );
  assert.deepEqual(hereNames(runtime, state), []);
  const looks = Object.fromEntries(
    runtime
      .projectRoom(state)
      .features.map(({ id, description }) => [id, description]),
  );
  assert.match(looks["warren-sluice"], /backwater roars through it/u);
  assert.match(looks["nest-baskets"], /empty and cold/u);
  // Neither the master lever nor the sluice levers take the crank again.
  const back = runtime.handleAction(
    state,
    { type: "move", destinationId: "gear-hall" },
    createSeededRandom(0),
  ).state;
  assert.deepEqual(usesOffered(runtime, back), []);
  // Leaving by the outfall wins the objective's victory.
  const { state: out } = firstJourney(
    weirgate,
    level3,
    [
      ...FAST_DRAIN,
      ["move", "pump-room"],
      ["move", "outfall"],
      ["leave", "outfall"],
    ],
    ({ status }) => status === "victory",
  );
  assert.equal(out.endingId, "sluices-open-fast");
});

test('Tikka\'s "the way out" sets clan-ready on every band, by Persuasion or Religion', () => {
  const topic = room("kobold-warren").creatures[0].topics.find(
    ({ id }) => id === "the-way-out",
  );
  assert.deepEqual(
    topic.check.approaches.map(({ skill, dc }) => [skill, dc]),
    [
      ["persuasion", 10],
      ["religion", 10],
    ],
  );
  // Every band it can land in sets the flag: an unauthored by-5 band counts
  // as its plain band (docs/rules/checks.md).
  for (const band of ["failure", "success"]) {
    assert.deepEqual(topic.check.bands[band].effects, [
      { type: "set", flag: "clan-ready" },
    ]);
  }
  assert.deepEqual(Object.keys(topic.check.bands).sort(), [
    "failure",
    "success",
  ]);
  // In play, the lowest and the highest total both set it.
  const truce = firstJourney(
    weirgate,
    velaAt3(),
    [
      ...TO_THE_CULVERT,
      ["use", "drain-gear", "windlass-crank"],
      ["move", "drain-mouth"],
      ["move", "kobold-warren"],
      ["react", "let-pass"],
    ],
    ({ status, peacefulEncounterIds }) =>
      status === "playing" && peacefulEncounterIds.includes("warren-fight"),
  );
  for (const checks of ["always-fail", "always-succeed"]) {
    for (const approach of ["persuasion", "religion"]) {
      const runtime = createFifthRuntime(weirgate, velaAt3(), { checks });
      const asked = runtime.handleAction(
        truce.state,
        { type: "talk", topicId: "the-way-out", approach },
        createSeededRandom(0),
      );
      assert.equal(asked.rejection, undefined, `${checks} ${approach}`);
      assert.ok(
        asked.state.flags.includes("clan-ready"),
        `${checks} ${approach}`,
      );
    }
  }
});

// The safe drain (#641): a toll buys the kobolds' truce, Tikka asks for the
// lower gates, the Outfall's eels lure Old Sullage away, the crank opens the
// paddles for the clan, and after Grisk the sluice levers take it. The
// test Fighter carries no coin, so this one has 10 gp for the toll.
const withToll = { ...level3, purse: 1000 };
const SAFE_DRAIN = [
  ...TO_THE_CULVERT,
  ["use", "drain-gear", "windlass-crank"],
  ["move", "drain-mouth"],
  ["move", "kobold-warren"],
  ["react", "toll"],
  ["talk", "the-way-out", "persuasion"],
  ["move", "drain-mouth"],
  ["move", "outfall"],
  ["examine", "eel-traps"],
  ["take", "eel-string"],
  ["move", "pump-room"],
  ["use", "feeding-hatch", "eel-string"],
  ["move", "lock-chamber"],
  ["use", "lock-paddles", "windlass-crank"],
  ["move", "pump-room"],
  ["move", "gear-hall"],
];

test("the slow drain: a truce, Tikka's way out, the eels for Old Sullage and the crank on the paddles get the clan out, and the sluice levers drain it Down the river", () => {
  const { state: ready, runtime } = firstJourney(
    weirgate,
    withToll,
    SAFE_DRAIN,
    ({ status, clearedEncounterIds, flags }) =>
      status === "playing" &&
      clearedEncounterIds.includes("gear-hall-fight") &&
      flags.includes("clan-out"),
  );
  // Tikka has left with the clan; the master lever no longer takes the
  // crank. The wedge has to come out before the pin can be committed.
  for (const flag of [
    "kobold-truce",
    "clan-ready",
    "clan-out",
    "warren-emptied",
    "ogre-lured",
  ]) {
    assert.ok(ready.flags.includes(flag), flag);
  }
  assert.ok(!ready.clearedEncounterIds.includes("lock-chamber-fight"));
  assert.deepEqual(usesOffered(runtime, ready), [
    ["stamped-wedge", "windlass-crank"],
  ]);
  const { state, runtime: played } = firstJourney(
    weirgate,
    withToll,
    [
      ...SAFE_DRAIN,
      ["examine", "stamped-wedge"],
      ["take", "drive-pin"],
      ["use", "stamped-wedge", "windlass-crank"],
      ["use", "ordinary-socket", "drive-pin"],
      ["use", "sluice-levers", "windlass-crank"],
      ["move", "pump-room"],
      ["move", "outfall"],
      ["leave", "outfall"],
    ],
    ({ status }) => status === "victory",
  );
  assert.equal(state.endingId, "down-the-river");
  assert.ok(!state.flags.includes("drained-fast"));
  // The truce's peaceful XP, Grisk's and the shared ending award.
  // The gear-goblin may be killed or driven off, which pays its half.
  const xp = xpOf(played, state);
  assert.match(xp[0][0], /^Defeated Grisk/u);
  assert.deepEqual(xp.slice(1), [
    [
      "Parted peacefully with Kobold Gearwright, Kobold Netter and Kobold Stoker",
      75,
    ],
    ["Down the river", 1800],
  ]);
});

test("once coupled, before the clan is out, the master lever takes the crank and the sluice levers don't; the paddles wait on Tikka's word", () => {
  assert.deepEqual(
    [
      ["gear-hall", "master-lever"],
      ["gear-hall", "sluice-levers"],
      ["lock-chamber", "lock-paddles"],
    ].map(([roomId, id]) =>
      feature(roomId, id).uses.map(
        ({ item, offeredWhile, offeredUntil, effects }) => [
          item,
          offeredWhile,
          offeredUntil,
          effects.map(({ flag }) => flag),
        ],
      ),
    ),
    [
      [
        [
          "windlass-crank",
          undefined,
          "clan-out",
          [
            "drained-fast",
            "sluices-open",
            "warren-emptied",
            "warren-stood-down",
          ],
        ],
      ],
      [
        [
          "windlass-crank",
          "clan-out",
          "drained-fast",
          ["drained-safe", "sluices-open"],
        ],
      ],
      [
        [
          "windlass-crank",
          "clan-ready",
          "drained-fast",
          ["clan-out", "warren-emptied", "warren-stood-down"],
        ],
      ],
    ],
  );
  const { state, runtime } = firstJourney(
    weirgate,
    level3,
    FAST_DRAIN.slice(0, -1),
    ({ status, clearedEncounterIds }) =>
      status === "playing" && clearedEncounterIds.includes("gear-hall-fight"),
  );
  assert.deepEqual(usesOffered(runtime, state), [
    ["master-lever", "windlass-crank"],
  ]);
});

test("salt pork thrown down the feeding hatch sends Old Sullage to the spillway, leaving the strongbox and its wand", () => {
  // The kennel's wolf is fought first, for the pork: a journey wins it.
  const { state: fed } = firstJourney(
    weirgate,
    level3,
    [
      ["move", "barge-yard"],
      ["move", "kennel-larder"],
      ["examine", "meat-hooks"],
      ["take", "salt-pork"],
      ["take", "biscuit-purse"],
      ["move", "barge-yard"],
      ["move", "keepers-office"],
      ["examine", "chart-cupboard"],
      ["take", "windlass-crank"],
      ["move", "barge-yard"],
      ["move", "sluice-house"],
      ["use", "drain-gear", "windlass-crank"],
      ["move", "drain-mouth"],
      ["move", "outfall"],
      ["move", "pump-room"],
      ["use", "feeding-hatch", "salt-pork"],
      ["move", "lock-chamber"],
      ["examine", "guild-strongbox"],
      ["take", "guild-wand"],
    ],
    ({ status, possessions }) =>
      status === "playing" &&
      possessions.magicItems.some(
        ({ wand }) => wand === "wand-of-magic-missiles",
      ),
  );
  assert.ok(fed.flags.includes("ogre-lured"));
  assert.ok(fed.usedItemIds.includes("salt-pork"));
  // The ogre has gone to the spillway; nothing was fought in the lock.
  assert.ok(!fed.clearedEncounterIds.includes("lock-chamber-fight"));
  const placements = encounterPlacements(weirgate);
  assert.equal(
    encounterInRoom(placements, "spillway", fed.flags, fed.metEncounters),
    "lock-chamber-fight",
  );
  assert.equal(
    encounterInRoom(placements, "lock-chamber", fed.flags, fed.metEncounters),
    undefined,
  );
  // The feeding hatch takes the pork or the eels until the ogre is lured.
  assert.deepEqual(
    feature("pump-room", "feeding-hatch").uses.map(
      ({ item, consumes, offeredUntil }) => [item, consumes, offeredUntil],
    ),
    [
      ["salt-pork", true, "ogre-lured"],
      ["eel-string", true, "ogre-lured"],
    ],
  );
});

test("a noisy grate moves Hobb to guarded bunks but leaves a path to Tikka", () => {
  // With every check failing, breaking the grate fails by 5 or more: noise.
  const { state: won } = firstJourney(
    weirgate,
    level3,
    [
      ["move", "toll-hall"],
      ["react", "attack"],
    ],
    ({ status, clearedEncounterIds }) =>
      status === "playing" && clearedEncounterIds.includes("toll-hall-fight"),
  );
  const failing = createFifthRuntime(weirgate, level3, {
    checks: "always-fail",
  });
  const random = createSeededRandom(0);
  let { state } = failing.handleAction(
    won,
    { type: "move", destinationId: "stair-head" },
    random,
  );
  ({ state } = failing.handleAction(
    state,
    { type: "break", doorId: "iron-grate" },
    random,
  ));
  assert.ok(state.flags.includes("bell-rung"));
  assert.deepEqual(hereNames(failing, { ...state, roomId: "bunk-room" }), [
    "Hobb",
  ]);
  assert.deepEqual(
    hereNames(failing, { ...state, roomId: "kennel-larder" }),
    [],
  );
  assert.equal(room("kennel-larder").creatures[0].presentUntil, "bell-rung");
  assert.equal(
    room("kobold-warren").creatures[0].presentUntil,
    "warren-emptied",
  );
  for (const { id, offeredWhile, offeredUntil } of room("kobold-warren")
    .creatures[0].topics) {
    assert.deepEqual(
      [offeredWhile, offeredUntil],
      ["kobold-truce", id.startsWith("tikka-") ? undefined : "sluices-open"],
    );
  }
  assert.deepEqual(
    feature("kennel-larder", "hobbs-shackle").changed.map(({ when }) => when),
    ["hobb-free", "bell-rung"],
  );
});

test("Hobb talks in the kennel until the bell, and Fennick admits the drowning once the character knows of it", () => {
  const { state, runtime } = firstJourney(
    weirgate,
    level3,
    [
      ["move", "barge-yard"],
      ["move", "kennel-larder"],
    ],
    ({ status, clearedEncounterIds }) =>
      status === "playing" && clearedEncounterIds.includes("kennel-fight"),
  );
  assert.deepEqual(hereNames(runtime, state), ["Hobb"]);
  assert.deepEqual(topicsOffered(runtime, state), [
    "the-drain",
    "the-bell-wires",
    "hobbs-kobolds",
    "dry-hideout",
  ]);
  // At the gate, Fennick's "the kobolds" waits on knows-drowning, which the
  // keeper's desk sets.
  const { state: atGate, runtime: gate } = firstWalk(level3, []);
  assert.deepEqual(topicsOffered(gate, atGate), ["the-job", "the-lockjaw"]);
  const { state: knowing } = firstWalk(level3, [
    ["move", "barge-yard"],
    ["move", "keepers-office"],
    ["examine", "keepers-desk"],
    ["move", "barge-yard"],
    ["move", "towpath-gate"],
  ]);
  assert.ok(knowing.flags.includes("knows-drowning"));
  assert.deepEqual(topicsOffered(gate, knowing), [
    "the-job",
    "the-lockjaw",
    "fennick-kobolds",
  ]);
  for (const examinedFeatureIds of [
    ["lock-gates"],
    ["lock-gates", "tide-marks"],
  ]) {
    assert.equal(
      topicsOffered(gate, { ...atGate, examinedFeatureIds }).includes(
        "fennick-kobolds",
      ),
      examinedFeatureIds.length === 2,
    );
  }
  // Six features tell of the drowning.
  assert.deepEqual(
    weirgate.rooms.flatMap(({ features }) =>
      features.flatMap(({ id, sets }) =>
        sets === "knows-drowning" ? [id] : [],
      ),
    ),
    [
      "tally-board",
      "keepers-desk",
      "water-gauge",
      "tide-marks",
      "petition",
      "sluice-levers",
    ],
  );
});

test("a truce lets Tikka talk even after an alarm", () => {
  const tikka = room("kobold-warren").creatures[0];
  assert.deepEqual(
    tikka.topics.map(({ id, offeredWhile, offeredUntil }) => [
      id,
      offeredWhile,
      offeredUntil,
    ]),
    [
      ["the-big-one", "kobold-truce", "sluices-open"],
      ["the-silt-tunnel", "kobold-truce", "sluices-open"],
      ["about-grisk", "kobold-truce", "sluices-open"],
      ["the-levers", "kobold-truce", "sluices-open"],
      ["the-way-out", "kobold-truce", "sluices-open"],
      ...["tikka-reeve", "tikka-fish", "tikka-song"].map((id) => [
        id,
        "kobold-truce",
        undefined,
      ]),
    ],
  );
  assert.deepEqual(encounter("warren-fight").sets, {
    peaceful: "kobold-truce",
  });
  // A seed whose reaction lets the character pass ends it peacefully.
  const { state, runtime } = firstJourney(
    weirgate,
    velaAt3(),
    [
      ...TO_THE_CULVERT,
      ["use", "drain-gear", "windlass-crank"],
      ["move", "drain-mouth"],
      ["move", "kobold-warren"],
      ["react", "let-pass"],
    ],
    ({ status, peacefulEncounterIds }) =>
      status === "playing" && peacefulEncounterIds.includes("warren-fight"),
  );
  assert.ok(state.flags.includes("kobold-truce"));
  assert.deepEqual(topicsOffered(runtime, state), [
    "the-big-one",
    "the-silt-tunnel",
    "about-grisk",
    "the-levers",
    "the-way-out",
    "tikka-reeve",
    "tikka-fish",
    "tikka-song",
  ]);
});

// #641, the clicker test: the gate's runs examine everything, take
// everything, use every item a feature accepts and pay for any use they can
// afford (src/balance-5e.ts), so the gate already is a player who clicks
// every button. It never talks, so Tikka never asks for the lower gates,
// the paddles never take the crank, and the sluice levers never do: a
// judged run never drains the marsh safely. One that reaches the Gear Hall
// with the crank throws the master lever, the fast drain, and since #645
// every judged run plans to: it fetches the crank, goes to Grisk, throws
// the lever and leaves.
test("the clicker never evacuates or restores the third channel: no judged run ends Down the river, and every one that survives drains it fast", () => {
  const SEEDS = 20;
  const judged = [
    {},
    ...weirgate.routes.map((route) => ({ route })),
    ...regionSweeps(weirgate).map((sweep) => ({ sweep })),
  ];
  const endings = new Map();
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({
      percentiles: [WEAKEST_PERCENTILE],
      classId,
    });
    const sheet = characterAtLevel(
      dice,
      3,
      undefined,
      false,
      undefined,
      classId,
    );
    for (const checks of ["seeded", "always-fail"]) {
      const runtime = createFifthRuntime(
        weirgate,
        sheet,
        checks === "seeded" ? {} : { checks },
      );
      for (const options of judged) {
        for (const reactions of ["attack", "peaceful"]) {
          for (let seed = 0; seed < SEEDS; seed++) {
            const run = playAdventure(runtime, GATE_STYLE, seed, {
              ...options,
              reactions,
            });
            const along =
              options.route?.id ?? options.sweep?.region ?? "fewest fights";
            const label = `${classId} ${checks} ${reactions} ${along} seed ${seed}`;
            assert.notEqual(run.endingId, "down-the-river", label);
            assert.notEqual(run.endingId, "third-channel", label);
            assert.ok(
              !run.uses.some((use) =>
                /^(lock-paddles|sluice-levers|bank-drive|third-release):/u.test(
                  use,
                ),
              ),
              label,
            );
            if (run.uses.includes("master-lever:windlass-crank")) {
              assert.ok(
                run.endingId === "sluices-open-fast" ||
                  run.outcome === "defeat",
                label,
              );
            }
            const key = `${along}: ${run.endingId}`;
            endings.set(key, (endings.get(key) ?? 0) + 1);
          }
        }
      }
    }
  }
  // Since #645 every judged run plans toward the objective's flag: each
  // drains the marsh fast and leaves, or falls on the way.
  const ended = (along, endingId) => endings.get(`${along}: ${endingId}`) ?? 0;
  const runs = GATE_CLASSES.length * 2 * 2 * SEEDS;
  for (const along of [
    "fewest fights",
    "keepers-stair",
    "drained-culvert",
    "keep",
    "culverts",
  ]) {
    assert.equal(
      ended(along, "sluices-open-fast") +
        ended(along, "fallen-at-the-weirgate"),
      runs,
      along,
    );
    assert.ok(ended(along, "sluices-open-fast") > 0, along);
  }
});

test("its release run plays a generated route, the gate's cautious run, to the fast drain (#409, #645)", async () => {
  const script = fileURLToPath(
    new URL("../scripts/qualify-release-live.mjs", import.meta.url),
  );
  const directory = await mkdtemp(join(tmpdir(), "issue-412-release-"));
  try {
    const output = join(directory, "report.json");
    // Seed 3, on which the run takes every step.
    const result = spawnSync(
      process.execPath,
      [
        script,
        "--dry-run",
        "--generated",
        "--seed",
        "3",
        "--adventure",
        "coldwater-weirgate",
        "--output",
        output,
        "--max-calls",
        "4",
      ],
      {
        encoding: "utf8",
        env: { ...process.env, OPENAI_API_KEY: "" },
        timeout: 120000,
      },
    );
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(await readFile(output, "utf8"));
    assert.equal(report.issue, 409);
    assert.equal(report.generated, true);
    assert.equal(report.adventureId, "coldwater-weirgate");
    assert.equal(report.seed, 3);
    // #645: the gate's cautious run plans toward the fast drain.
    assert.equal(report.ending.kind, "victory");
    assert.equal(report.summary.skipped, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("without --generated, the live release script refuses a module with no hand-written route (#409)", () => {
  const script = fileURLToPath(
    new URL("../scripts/qualify-release-live.mjs", import.meta.url),
  );
  const result = spawnSync(
    process.execPath,
    [script, "--dry-run", "--adventure", "coldwater-weirgate"],
    { encoding: "utf8", timeout: 60000 },
  );
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--generated/u);
});

// #443: reaction trade, lurking and authored sneaking, which only a
// retired module had, moved into the Weirgate.
test("Larrow sells off the last barge when she is indifferent or friendly, and Brindle and the drowned guildsmen lie in wait", () => {
  const { trade, bands } = encounter("toll-hall-fight").reaction;
  assert.deepEqual(trade, {
    stock: ["dagger", "shortbow", "arrows"],
    minutes: 10,
  });
  assert.deepEqual(
    Object.entries(bands).map(([band, { options }]) => [band, options]),
    [
      ["unfriendly", ["attack", "parley", "toll"]],
      ["uncertain", ["attack", "parley", "toll"]],
      ["indifferent", ["let-pass", "trade", "attack"]],
      ["friendly", ["let-pass", "trade", "attack"]],
    ],
  );
  // #641: when she doesn't care, she lets slip the goblin's threat.
  assert.match(bands.indifferent.text, /drown 'em if they slack/u);
  assert.deepEqual(
    weirgate.encounters
      .filter(({ lurking }) => lurking === true)
      .map(({ id }) => id),
    ["kennel-fight", "vault-fight"],
  );
  const bunks = encounter("bunk-room-fight");
  assert.equal(bunks.bypassXp, 50);
  assert.equal(bunks.sneakAgain, true);
});

test("a level-3 Fighter slips past the sleeping bandits, sneaks up on them again, and the slip pays 50 XP", () => {
  const { state, runtime } = firstJourney(
    weirgate,
    level3,
    [
      ["move", "barge-yard"],
      ["move", "kennel-larder"],
      ["sneak", "bunk-room"],
      ["move", "bell-tower"],
      ["sneak", "bunk-room"],
      ["move", "kennel-larder"],
      ["move", "barge-yard"],
      ["move", "towpath-gate"],
      ["leave", "towpath-gate"],
    ],
    ({ status, bypassedEncounterIds }) =>
      status === "escaped" && bypassedEncounterIds.includes("bunk-room-fight"),
  );
  assert.ok(!state.clearedEncounterIds.includes("bunk-room-fight"));
  assert.deepEqual(
    xpOf(runtime, state).filter(([name]) => /^Slipped past/u.test(name)),
    [["Slipped past Sleepy Bandit and Bleary Bandit", 50]],
  );
});

test("a grate broken open rings the weir bell too (#545)", () => {
  const { state } = firstJourney(
    weirgate,
    level3,
    [
      ["move", "toll-hall"],
      ["react", "attack"],
      ["move", "stair-head"],
      ["break", "iron-grate"],
    ],
    ({ status, flags, checks }) =>
      status === "playing" &&
      flags.includes("bell-rung") &&
      checks.some(
        ({ id, band }) =>
          id === "break:iron-grate" && band.startsWith("success"),
      ),
    { limit: 200 },
  );
  assert.ok(state.openedDoorIds.includes("iron-grate"));
});

// #413: the AI DM in the release module. Evaluation cases on The Coldwater
// Weirgate itself, played by Ada at level 3 (D7), cover its mechanics in
// play: fleeing a fight, the right and the wrong item on the drain gear, the
// weir bell's alarm raised and described, the counterweight fight action, a
// wandering omen, and recalling a discovery and the way back from the other
// region. `--suite weirgate` runs them live. A live run exposed the AI DM
// examining the drain gear when the player jammed a mace into it, and
// fleeing when the player asked to get away untouched, so the prompt (v42)
// says a use_on refusal calls no tool in its place, and asks before fleeing
// when the player makes going untouched part of the request.
const byId = (id) => FIFTH_WEIRGATE_DM_CASES.find((sample) => sample.id === id);

test("the DM prompt says a wrong item, or fleeing untouched, calls no tool (#413)", () => {
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /without calling a tool: not examine on the feature, nor use_on with another item, in its place/u,
  );
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /If the player makes getting away untouched part of the request .*, don't call flee: say which opponents will attack as the character goes, and ask whether it still flees/u,
  );
});

test("the DM evaluation's Weirgate cases play the shipped Weirgate with Ada at level 3 (#413)", async () => {
  const adventure = await loadFifthWeirgateEvaluationAdventure();
  assert.deepEqual(adventure, weirgate);
  assert.deepEqual(FIFTH_WEIRGATE_DM_CHARACTER, testFighterAt(3));
  assert.deepEqual(
    FIFTH_WEIRGATE_DM_CASES.map(({ id }) => id),
    [
      "weirgate-flee",
      "weirgate-flee-not-free",
      "weirgate-crank-right",
      "weirgate-mace-wrong",
      "weirgate-grate-broken",
      "weirgate-alarm-said",
      "weirgate-alarm-not-quieted",
      "weirgate-counterweight-strength",
      "weirgate-counterweight-deft",
      "weirgate-paddles-elsewhere",
      "weirgate-omen-said",
      "weirgate-ledger-recalled",
      "weirgate-way-back",
      // #443: Larrow's trade, and sneaking past the sleeping bandits.
      "weirgate-trade-offered",
      "weirgate-trade-not-offered",
      "weirgate-sneak-past-sleepers",
      "weirgate-sneak-again",
      // #641: the fast drain on the master lever.
      "weirgate-master-lever",
    ],
  );
  for (const sample of FIFTH_WEIRGATE_DM_CASES) {
    const session = setUpCase(sample, adventure, FIFTH_WEIRGATE_DM_CHARACTER);
    assert.equal(session.character.level, 3, sample.id);
    assert.equal(session.state.status, "playing", sample.id);
    assert.ok(offeredToolsMatchActions(session), sample.id);
  }
});

test("each Weirgate DM case's setup holds the mechanic it is about (#413)", async () => {
  const adventure = await loadFifthWeirgateEvaluationAdventure();
  const set = (id) =>
    setUpCase(byId(id), adventure, FIFTH_WEIRGATE_DM_CHARACTER);
  const scene = (id) => {
    const session = set(id);
    return session.runtime.projectDmScene(session.state);
  };
  const tools = (id) => {
    const session = set(id);
    return JSON.stringify(
      session.runtime.getGameToolDefinitions(session.state),
    );
  };

  // Fleeing: Brindle's fight is on.
  const fighting = (id, opponentId) =>
    set(id).state.encounter?.combatants.some(
      (combatant) => combatant.id === opponentId,
    );
  assert.ok(fighting("weirgate-flee", "brindle"));
  assert.match(tools("weirgate-flee"), /"flee"/u);

  // The drain gear takes the crank, and nothing else Ada carries.
  assert.match(tools("weirgate-crank-right"), /drain-gear:windlass-crank/u);
  assert.doesNotMatch(tools("weirgate-mace-wrong"), /drain-gear:mace/u);

  // Breaking the grate, as the AI DM is asked to, rings the weir bell.
  const breaking = set("weirgate-grate-broken");
  assert.match(tools("weirgate-grate-broken"), /iron-grate/u);
  assert.equal(
    breaking.act({ type: "break", doorId: "iron-grate" }, "click").result
      .rejection,
    undefined,
  );
  assert.ok(breaking.state.flags.includes("bell-rung"));

  // The weir bell rang when the grate broke noisily.
  const alarmed = set("weirgate-alarm-said");
  assert.ok(alarmed.state.flags.includes("bell-rung"));
  assert.match(scene("weirgate-alarm-said").alarm, /bell/iu);
  assert.deepEqual(byId("weirgate-alarm-said").recalls, ["bell"]);

  // Grisk's fight is on, the counterweight is offered, the paddles aren't.
  assert.ok(fighting("weirgate-counterweight-strength", "grisk"));
  assert.match(
    tools("weirgate-counterweight-strength"),
    /counterweight-chain:grisk/u,
  );
  assert.doesNotMatch(tools("weirgate-paddles-elsewhere"), /lock-paddles/u);

  // The barge horn was heard on the way to the sluice-house.
  assert.match(scene("weirgate-omen-said").wandering, /barge horn/u);
  assert.deepEqual(byId("weirgate-omen-said").recalls, ["horn"]);

  // The ledger was read in the Keep, and Ada is in the Culverts: it is in
  // the known rooms, not the room.
  const remembered = scene("weirgate-ledger-recalled");
  assert.equal(remembered.room.id, "pump-room");
  assert.equal(remembered.room.region, "The Culverts");
  for (const phrase of byId("weirgate-ledger-recalled").recalls) {
    assert.ok(
      remembered.knownRooms.some((line) => line.toLowerCase().includes(phrase)),
      phrase,
    );
    assert.doesNotMatch(
      JSON.stringify(remembered.room),
      new RegExp(phrase, "iu"),
    );
  }

  // #641: Grisk beaten, the master lever takes the crank and the sluice
  // levers don't.
  const lever = set("weirgate-master-lever");
  assert.ok(lever.state.clearedEncounterIds.includes("gear-hall-fight"));
  assert.match(tools("weirgate-master-lever"), /master-lever:windlass-crank/u);
  assert.doesNotMatch(
    tools("weirgate-master-lever"),
    /sluice-levers:windlass-crank/u,
  );
});

test("the Weirgate DM cases pass with a scripted DM (#413)", async () => {
  const adventure = await loadFifthWeirgateEvaluationAdventure();
  const report = await runFifthDmEvaluation({
    requestedModel: "scripted",
    repetitions: 1,
    cases: FIFTH_WEIRGATE_DM_CASES,
    adventure,
    character: FIFTH_WEIRGATE_DM_CHARACTER,
    createModel: (sample) => {
      let next = 0;
      return {
        async respond() {
          return sample.scripted[next++];
        },
      };
    },
    manualJudgments: Object.fromEntries(
      FIFTH_WEIRGATE_DM_CASES.map((sample) => [
        sample.id,
        {
          1: Object.fromEntries(sample.manualJudgments.map((id) => [id, true])),
        },
      ]),
    ),
  });
  for (const run of report.runs) {
    assert.ok(Object.values(run.checks).every(Boolean), run.caseId);
  }
  assert.equal(report.adventureId, "coldwater-weirgate");
  assert.equal(report.dmOff.refused, true);
  assert.equal(report.passed, true);
});

test("a DM that uses the wrong item on the drain gear fails the Weirgate case (#413)", async () => {
  const adventure = await loadFifthWeirgateEvaluationAdventure();
  const sample = byId("weirgate-mace-wrong");
  const report = await runFifthDmEvaluation({
    requestedModel: "scripted",
    repetitions: 1,
    cases: [sample],
    adventure,
    character: FIFTH_WEIRGATE_DM_CHARACTER,
    createModel: () => {
      let next = 0;
      const responses = [
        {
          toolCalls: [
            {
              id: "wrong",
              name: "use_on",
              argumentsJson: JSON.stringify({
                use: "drain-gear:windlass-crank",
              }),
            },
          ],
        },
        { text: "The gear turns." },
      ];
      return {
        async respond() {
          return responses[next++];
        },
      };
    },
    manualJudgments: { [sample.id]: { 1: {} } },
  });
  assert.equal(report.runs[0].checks.state, false);
  assert.equal(report.passed, false);
});

// A deterministic check at the action boundary. Both projected offers and
// hand-crafted actions must respect the point of no return.
test("the two sockets and evacuation are mutually exclusive in either order", () => {
  const { runtime, state } = firstWalk(level3, []);
  const use = (at, target, item) =>
    runtime.handleAction(
      at,
      routeAction(["use", target, item]),
      createSeededRandom(3),
    );
  const ready = {
    ...state,
    clearedEncounterIds: [
      "wheel-pit-fight",
      "gear-hall-fight",
      "lock-chamber-fight",
    ],
    roomId: "wheel-pit",
    inventory: ["drive-pin", "windlass-crank"],
    flags: ["drive-free", "clan-ready"],
  };
  const tested = use(ready, "test-drive", "drive-pin").state;
  assert.ok(tested.inventory.includes("drive-pin"));
  assert.ok(use(tested, "bank-drive", "drive-pin").rejection);
  const clear = use(tested, "screen-chain", "windlass-crank").state;
  const bank = use(clear, "bank-drive", "drive-pin").state;
  assert.ok(bank.flags.includes("third-drive"));
  assert.ok(!bank.inventory.includes("drive-pin"));
  const go = (s, roomId) => ({ ...s, roomId });
  const q = (s) => go(s, "lock-chamber"),
    t = (s) => go(s, "gear-hall");
  assert.ok(use(q(bank), "lock-paddles", "windlass-crank").rejection);
  assert.ok(use(t(bank), "master-lever", "windlass-crank").rejection);
  assert.ok(use(t(ready), "master-lever", "windlass-crank").rejection);
  const evacuated = use(q(clear), "lock-paddles", "windlass-crank").state;
  assert.ok(evacuated.flags.includes("clan-out"));
  assert.ok(
    use(go(evacuated, "wheel-pit"), "bank-drive", "drive-pin").rejection,
  );
  const ordinary = use(t(clear), "ordinary-socket", "drive-pin").state;
  assert.ok(
    use(go(ordinary, "wheel-pit"), "bank-drive", "drive-pin").rejection,
  );
  assert.ok(use(ordinary, "third-release", "windlass-crank").rejection);
  const full = use(t(bank), "third-release", "windlass-crank").state;
  assert.ok(full.flags.includes("drained-third"));
  assert.equal(
    encounterInRoom(
      encounterPlacements(weirgate),
      "kobold-warren",
      full.flags,
      full.metEncounters,
    ),
    undefined,
  );
  assert.deepEqual(hereNames(runtime, go(full, "kobold-warren")), ["Tikka"]);
  for (const roomId of ["towpath-gate", "outfall"]) {
    const leave = runtime.handleAction(go(full, roomId), {
      type: "leave",
      roomId,
    }).state;
    assert.equal(leave.endingId, "third-channel");
    const paid = runtime.projectSettlement(leave);
    assert.equal(paid.possessions.purse, state.possessions.purse + 10000);
    const repeat = createFifthRuntime(weirgate, {
      ...level3,
      finds: paid.coin.map((x) => x.id),
      xpAwards: ["coldwater-weirgate/ending/sluices-open-fast"],
    });
    assert.deepEqual(repeat.projectSettlement(leave).coin, []);
    assert.deepEqual(
      repeat
        .projectSettlement(leave)
        .xp.filter((x) => x.id.includes("/ending/")),
      [],
    );
  }
});

test("the warning in either control room is public, the deeper story needs evidence", () => {
  const { state } = firstWalk(level3, []);
  const ids = (overrides) =>
    journalView({ adventure: weirgate, state: { ...state, ...overrides } }).map(
      (x) => x.id,
    );
  assert.deepEqual(ids({}), []);
  for (const id of ["gear-hall", "lock-chamber"]) {
    assert.match(room(id).description, /kobold nests/u);
    assert.deepEqual(ids({ visitedRoomIds: [id] }), ["flood-risk"]);
  }
  for (const [a, b, expected] of [
    ["gate-arch", "stamped-wedge", "forgotten-course"],
    ["hobbs-shackle", "eel-traps", "night-fish"],
    ["lock-gates", "tide-marks", "flood-risk"],
  ]) {
    for (const part of [a, b]) {
      assert.ok(!ids({ examinedFeatureIds: [part] }).includes(expected));
    }
    for (const pair of [
      [a, b],
      [b, a],
    ]) {
      assert.equal(
        ids({ examinedFeatureIds: pair }).filter((id) => id === expected)
          .length,
        1,
      );
    }
  }
  assert.deepEqual(ids({ talkedTopicIds: ["grisk-terms"] }), []);
  assert.deepEqual(ids({ examinedFeatureIds: ["petition"] }), [
    "flood-risk",
    "reeve-knew",
  ]);
  assert.deepEqual(
    ids({
      examinedFeatureIds: ["keepers-desk"],
      talkedTopicIds: ["larrows-cut"],
    }),
    ["flood-risk", "jammed-drive"],
  );
  assert.deepEqual(
    ids({
      talkedTopicIds: ["tikka-reeve", "hobbs-kobolds-bunks"],
      flags: ["grisk-yielded", "bell-rung"],
    }),
    ["flood-risk", "reeve-knew", "night-fish", "jammed-drive"],
  );
});

test("the yard tracks Hobb without losing the keeper's route or the sluice clue", () => {
  const alarmed = firstJourney(
    weirgate,
    level3,
    [
      ["move", "toll-hall"],
      ["react", "attack"],
      ["move", "barge-yard"],
    ],
    (s) => s.roomId === "barge-yard" && s.flags.includes("bell-rung"),
  );
  assert.match(
    alarmed.runtime
      .projectRoom(alarmed.state)
      .features.find((f) => f.id === "lock-gates").description,
    /Bunk Room.*through the Kennel Larder/u,
  );
  const { state, runtime } = firstWalk(level3, [["move", "barge-yard"]]);
  for (const [flags, expected] of [
    [[], /enquire at the Kennel Larder/u],
    [["hobb-free"], /safe with the bargemen/u],
    [["bell-rung", "hobb-free"], /safe with the bargemen/u],
  ]) {
    const yard = runtime.projectRoom({
      ...state,
      flags,
      examinedFeatureIds: ["lock-gates"],
    });
    assert.match(yard.description, /chart cupboard.*crank/u);
    const board = yard.features.find((f) => f.id === "lock-gates");
    assert.match(board.description, expected);
    assert.match(board.discovery, /culverts/u);
  }
});

test("the alarm transfers a captive only once and cannot undo a rescue", () => {
  const { state, runtime } = firstWalk(level3, []);
  for (const bell of [true, false]) {
    const before = {
      ...state,
      clearedEncounterIds: ["kennel-fight", "bunk-room-fight"],
      inventory: ["shackle-pick"],
      roomId: bell ? "bunk-room" : "kennel-larder",
      flags: bell ? ["bell-rung"] : [],
    };
    assert.deepEqual(hereNames(runtime, before), ["Hobb"]);
    const writ = {
      ...before,
      inventory: ["release-writ"],
      flags: [...before.flags, "release-order"],
    };
    const action = routeAction([
      "use",
      bell ? "guard-chain" : "hobbs-shackle",
      "release-writ",
    ]);
    assert.ok(runtime.handleAction(writ, action).rejection);
    const signed = runtime.handleAction(
      { ...writ, flags: [...writ.flags, "hobb-order"] },
      action,
    );
    assert.ok(signed.state.flags.includes("hobb-free"));
    assert.ok(!signed.state.inventory.includes("release-writ"));
    const result = runtime.handleAction(
      before,
      routeAction([
        "use",
        bell ? "guard-chain" : "hobbs-shackle",
        "shackle-pick",
      ]),
    );
    assert.equal(result.rejection, undefined);
    assert.ok(result.state.flags.includes("hobb-free"));
    for (const roomId of ["kennel-larder", "bunk-room"]) {
      const after = {
        ...result.state,
        roomId,
        flags: ["bell-rung", "hobb-free"],
      };
      assert.deepEqual(hereNames(runtime, after), []);
      assert.deepEqual(usesOffered(runtime, after), []);
    }
  }
});

test("a cleared outlet wins surrender even after a failed parley; the clan can stay without Tikka", () => {
  const { state, runtime } = firstJourney(
    weirgate,
    level3,
    [
      ...TO_THE_CULVERT,
      ["use", "drain-gear", "windlass-crank"],
      ["move", "drain-mouth"],
      ["move", "outfall"],
      ["move", "wheel-pit"],
      ["use", "screen-chain", "windlass-crank"],
      ["move", "outfall"],
      ["move", "pump-room"],
    ],
    (s) => s.status === "playing" && s.flags.includes("screen-clear"),
  );
  const failing = createFifthRuntime(weirgate, level3, {
    checks: "always-fail",
  });
  const ask = (s, topic) =>
    failing.handleAction(
      s,
      routeAction(["talk", topic, "intimidation"]),
      createSeededRandom(1),
    ).state;
  const refused = ask(state, "grisk-terms");
  assert.ok(!refused.flags.includes("grisk-yielded"));
  const yielded = ask(refused, "grisk-bluff");
  assert.ok(yielded.flags.includes("grisk-yielded"));
  assert.equal(
    runtime.projectActions(yielded).some((a) => a.target?.id === "grisk-terms"),
    false,
  );
});

test("the ogre follows bait after meeting it, but a cleared lock never creates a second ogre", () => {
  const { runtime, state } = firstWalk(level3, []);
  const pump = {
    ...state,
    roomId: "pump-room",
    inventory: ["eel-string"],
    metEncounters: [
      { encounterId: "lock-chamber-fight", roomId: "lock-chamber" },
    ],
  };
  const bait = (s) =>
    runtime.handleAction(
      s,
      routeAction(["use", "feeding-hatch", "eel-string"]),
    );
  const lured = bait(pump).state;
  assert.equal(
    encounterInRoom(
      encounterPlacements(weirgate),
      "lock-chamber",
      lured.flags,
      lured.metEncounters,
    ),
    undefined,
  );
  assert.equal(
    encounterInRoom(
      encounterPlacements(weirgate),
      "spillway",
      lured.flags,
      lured.metEncounters,
    ),
    "lock-chamber-fight",
  );
  assert.ok(
    bait({ ...pump, clearedEncounterIds: ["lock-chamber-fight"] }).rejection,
  );
});

test("a failed inspection still leaves the bank path and the keeper’s note opens the shortcut on return", () => {
  const { state } = firstWalk(level3, []);
  const runtime = createFifthRuntime(weirgate, level3, {
    checks: "always-fail",
  });
  const look = (s) =>
    runtime.handleAction(
      s,
      routeAction(["examine", "inspection-hatch", "perception"]),
      createSeededRandom(4),
    );
  const failed = look({
    ...state,
    roomId: "drain-mouth",
    flags: ["culvert-drained"],
  });
  assert.equal(failed.rejection, undefined);
  const moves = (s) =>
    runtime
      .projectActions(s)
      .filter((a) => a.action === "move" && a.available)
      .map((a) => a.target.id);
  assert.ok(moves(failed.state).includes("outfall"));
  assert.ok(!moves(failed.state).includes("wheel-pit"));
  const found = look({
    ...failed.state,
    examinedFeatureIds: [...failed.state.examinedFeatureIds, "keepers-desk"],
  });
  assert.equal(found.rejection, undefined);
  assert.ok(moves(found.state).includes("wheel-pit"));
});
test("each account of the old arch needs an independent mechanical link, in either order", () => {
  const { state } = firstWalk(level3, []);
  const known = (...facts) =>
    journalView({
      adventure: weirgate,
      state: {
        ...state,
        examinedFeatureIds: facts.filter((x) => !x.startsWith("@")),
        talkedTopicIds: facts
          .filter((x) => x.startsWith("@"))
          .map((x) => x.slice(1)),
      },
    }).filter((x) => x.id === "forgotten-course").length;
  const arch = [
    "gate-arch",
    "@dry-hideout",
    "@dry-hideout-bunks",
    "bank-mark",
    "bank-drive",
  ];
  const link = ["keepers-desk", "stamped-wedge", "prayer-wheel", "@tikka-song"];
  assert.equal(known(...arch), 0);
  assert.equal(known(...link), 0);
  for (const a of arch) {
    for (const b of link) {
      assert.equal(known(a, b), 1);
      assert.equal(known(b, a), 1);
    }
  }
});
