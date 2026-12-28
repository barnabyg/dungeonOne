// The shipped adventure modules in adventures/5e/ (#251): each loads and
// validates, names its monsters from the bestiary, fits its treasure budget,
// qualifies at its declared difficulty for every class (#310), and takes its
// place in the browser's adventure list. Control spells stay within
// their caps. The mapping tool draws each with no layout error (#456).
// The full career runs separately in shipped-career.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  encounterPlacements,
  DIFFICULTIES,
  FIFTH_ADVENTURE_FILES,
  findableValue,
  loadBuiltInFifthAdventures,
  orderFifthAdventures,
  validateFifthAdventure,
} from "../dist/adventure-5e.js";
import {
  clearsSurvival,
  DIFFICULTY_THRESHOLDS,
  GATE_CLASSES,
  gateModule,
  gateVerdictAt,
  renderGateResult,
  renderModuleGateResult,
} from "../dist/balance-5e.js";
import { CLASSES } from "../dist/character-5e.js";
import {
  GATE_VERDICTS_PATH,
  recordGateVerdicts,
} from "../dist/gate-verdicts-5e.js";
import { MONSTER_ICONS, OPPONENT_ICON } from "../dist/icons-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { TRADE_GOOD_LIMITS, treasureBudget } from "../dist/treasure-5e.js";
import { bestiary } from "./fixtures/bestiary.mjs";
import { ada } from "./fixtures/playthroughs.mjs";
import { selectedAdventures } from "./fixtures/content-tests.mjs";
import { gateInWorkers, JOB_TIMEOUT_MS } from "./fixtures/gate-workers.mjs";
import { main as drawMap } from "../scripts/map-5e.mjs";

const shipped = await loadBuiltInFifthAdventures();
const moduleFiles = Object.fromEntries(
  await Promise.all(
    Object.entries(FIFTH_ADVENTURE_FILES).map(async ([id, file]) => [
      id,
      JSON.parse(
        await readFile(new URL(`../adventures/5e/${file}`, import.meta.url)),
      ),
    ]),
  ),
);
/**
 * The modules this run gates: those `npm test -- --modules <id,id>` names
 * (scripts/run-tests.mjs passes them in DUNGEON_ONE_TEST_MODULES), or every
 * shipped module. The other gate checks read the recorded verdicts.
 */
const gated = selectedAdventures(shipped);
const recorded = JSON.parse(await readFile(GATE_VERDICTS_PATH, "utf8"));
/** The least survival margin over its difficulty's threshold a module keeps (#252). */
const SURVIVAL_SLACK = 0.03;
const monster = (id) => bestiary.monsters.find((entry) => entry.id === id);
const opponents = (module) =>
  module.encounters.flatMap((encounter) => encounter.opponents);

// Temporary inventory from 38817c5 (#813). Retire IDs as each review lands.
// Never extend this list to accommodate a new empty stop.
const pendingReview = {
  "goblin-kings-gold": ["warrens-crossing", "gate"],
};

// Module ID -> room ID -> what the player gains by stopping here.
const reviewedQuietRooms = {
  "smugglers-lantern": {
    rung: "Search the ladder for a split and disarm it, risk the climb for the spyglass or return to the pulley.",
  },
  "starless-menagerie": {
    antler:
      "Search for and disarm the spring bow or turn back before risking the armoury and its possible hunter.",
    landing:
      "Weigh the Owlbear guarding the pay chest against the safe route through the sluice.",
    arc: "Read the wolves’ approaches and the one-use swing before committing, then flee here to reach the lodge.",
  },
  "drowned-cathedral": {
    choir:
      "Decide between the dry braid to the crossing and the exposed silver bowl, with a warning while the Goblin Boss guards it.",
  },
  "giants-banquet": {
    fork: "The green hat and climbing hook let the player choose between a rescue detour and following the pepper prints.",
    spoon:
      "The player can read the pivot and see Honeyjaw bow before committing to the fight, or flee back here.",
  },
  "golden-eel": {
    hold: "Orient yourself by the lamps underfoot and choose the painted eel, the guarded arrows or Pip’s canvas when stretched.",
  },
  "iron-maw": {
    scree:
      "Spot the Mastiff and search for the slide before risking the pack, or turn back and take the stone steps.",
    gallery:
      "Inspect the rotten boards and look for the summoned guard before crossing to the bell rope.",
    landing:
      "Check the patrol from cover at the far end of the span before turning back for the watch pay.",
  },
};

function roomFindings(catalogue, selected, pending, reviewed) {
  const findings = [];
  const known = new Set(catalogue.map(({ id }) => id));
  for (const id of new Set([
    ...Object.keys(pending),
    ...Object.keys(reviewed),
  ])) {
    if (!known.has(id)) {
      for (const room of [
        ...(pending[id] ?? []),
        ...Object.keys(reviewed[id] ?? {}),
      ]) {
        findings.push(`${id}/${room}: unknown module`);
      }
    }
  }
  for (const module of selected) {
    const occupied = new Set(
      encounterPlacements(module).map(({ roomId }) => roomId),
    );
    const empty = new Set(
      module.rooms
        .filter(
          (room) =>
            !room.exit &&
            !room.restSite &&
            !room.features.length &&
            !room.creatures.length &&
            !room.items.length &&
            !occupied.has(room.id),
        )
        .map((room) => room.id),
    );
    const report = (room, reason) =>
      findings.push(`${module.id}/${room}: ${reason}`);
    for (const room of pending[module.id] ?? []) {
      if (!empty.delete(room)) {
        report(room, "stale or duplicate pending review");
      }
    }
    for (const [room, reason] of Object.entries(reviewed[module.id] ?? {})) {
      if (!empty.delete(room)) {
        report(room, "stale or duplicate quiet room");
      }
      if (typeof reason !== "string" || !reason.trim()) {
        report(room, "missing player benefit");
      }
    }
    for (const room of empty) {
      report(room, "unexplained empty room");
    }
  }
  return findings;
}

test("shipped rooms have a purpose or an outstanding review (#814)", () => {
  const findings = roomFindings(
    shipped,
    gated,
    pendingReview,
    reviewedQuietRooms,
  );
  assert.equal(findings.length, 0, findings.join("\n"));
});

test("room review recognises possible encounters and reports every unexplained or stale stop", () => {
  const room = (id, fields = {}) => ({
    id,
    features: [],
    creatures: [],
    items: [],
    ...fields,
  });
  const example = {
    id: "harbour",
    rooms: [
      room("quay", { exit: true }),
      room("inn", { restSite: true }),
      room("shop", { creatures: [{ id: "merchant" }] }),
      room("shed", { items: [{ id: "rope" }] }),
      room("tower", { features: [{ id: "lamp" }] }),
      room("gate", { encounterId: "watch" }),
      room("pier", { encounterId: "patrol" }),
      room("boat"),
      room("fork"),
      room("arch"),
      room("steps"),
    ],
    encounters: [
      { id: "watch", presentWhile: "alarm" },
      { id: "patrol", movesTo: { roomId: "boat", when: "tide" } },
    ],
    passages: [{ between: ["arch", "steps"], trap: { id: "snare" } }],
  };
  const catalogue = [
    example,
    { id: "new", rooms: [room("path")], encounters: [] },
  ];
  const reviewed = {
    harbour: {
      fork: "Compare the tide marks before choosing the pier or the boat.",
    },
  };
  const pending = { harbour: ["arch", "steps"] };
  assert.deepEqual(
    roomFindings(
      catalogue,
      selectedAdventures(catalogue, "harbour"),
      pending,
      reviewed,
    ),
    [],
  );
  assert.deepEqual(
    roomFindings(
      catalogue,
      catalogue,
      {},
      {
        harbour: {
          ...reviewed.harbour,
          inn: "Former fork",
          "*": "All corridors",
        },
      },
    ),
    [
      "harbour/inn: stale or duplicate quiet room",
      "harbour/*: stale or duplicate quiet room",
      "harbour/arch: unexplained empty room",
      "harbour/steps: unexplained empty room",
      "new/path: unexplained empty room",
    ],
  );
  assert.deepEqual(
    roomFindings(
      catalogue,
      [example],
      { harbour: ["arch", "steps", "gone"] },
      { harbour: { fork: " " } },
    ),
    [
      "harbour/gone: stale or duplicate pending review",
      "harbour/fork: missing player benefit",
    ],
  );
});

test("The release dungeons ship with recorded gate verdicts", () => {
  const expected = [
    "goblin-kings-gold",
    "iron-maw",
    "drowned-cathedral",
    "giants-banquet",
    "last-furnace",
    "smugglers-lantern",
    "golden-eel",
    "starless-menagerie",
  ];
  assert.deepEqual(
    shipped.map(({ id }) => id),
    expected,
  );
  assert.deepEqual(Object.keys(recorded.verdicts), expected.toSorted());
});

test("leaving any shipped module at its start warns of the unmet objective and any award lost (#475)", () => {
  const objectives = {
    "goblin-kings-gold": [
      "Objective not met: Grubnak and his goblins have been robbing caravans and hiding the plunder in a dwarven mine. Defeat Grubnak, reach his treasury and get out alive. What you take is up to you.",
      "The fall of Grubnak",
      300,
    ],
    "iron-maw": [
      "Objective not met: From the road you can see the wolf fortress’s single gold fang. It’s hollow, and every ransom ever paid at the jaws went straight into it. Follow the chain down the wolf’s throat, beat the Bandit gaoler and his Wolf, and come home with the gold cap small enough to fit in your fist. Reach the hollow and escape alive. The cap is yours to take or leave.",
      "Out of the jaws",
      600,
    ],
    "drowned-cathedral": [
      "Objective not met: A cut bell rope trails over the sill of the empty belfry. Far below, something tugs it in pairs of little jerks. Follow the rope, drain the nave and defeat the Giant Wolf Spider and her brood. Reach the fallen bell and get out alive. Its silver clapper is yours to take or leave.",
      "The last peal",
      1800,
    ],
    "giants-banquet": [
      "Objective not met: An Ogre has nailed tonight’s menu to a windmill. The last line reads “ONLY HONEYJAW MAY LICK THE SPOON.” Follow the floury thumbprints up to the banquet, defeat the Ogre’s trained Brown Bear and reach the salt cellar. Get home alive. The jewelled bowl is yours if you can carry it.",
      "A pinch of salt",
      3800,
    ],
    "last-furnace": [
      "Objective not met: The war ended before the last sword cooled, yet a gauntlet still beats the muster under the mountain. Follow the glowing runners of the buried forge. Divert the metal, defeat the Bandit Captain and hound and break the blade mould. Get home alive. The gold hilt alone would buy a farm.",
    ],
    "smugglers-lantern": [
      "Objective not met: A false lighthouse paints a bright road straight onto the teeth of the reef. Follow its beam through the caves, match a shutter to its shadow and defeat the Bandit who tends the lamp. Snuff the lantern and get home alive. Its ruby lens is worth more than your boat.",
      "A break in the dark",
      300,
    ],
    "golden-eel": [
      "Objective not met: The Eel lies belly up on the cliff, her anchor higher than her mast. Enter through the keel and read the lockers upside down. Defeat the Wolf in the dry cabin, reach the chart chest and get out alive. The captain swore his gold compass pointed home. Bring it back to see.",
    ],
    "starless-menagerie": [
      "Objective not met: They taught the beasts to hunt a moving star. The dome is black now, but something bright still swings below the keeper’s stair. Follow the silver rail and screen off the last animal to return. Defeat the Dire Wolf and its companion in the den, reach the nest of the star sapphire and get out alive.",
    ],
  };
  for (const module of shipped) {
    const runtime = createFifthRuntime(module, ada);
    const begun = runtime.handleAction(runtime.createSession(), {
      type: "begin",
    }).state;
    const { leaving } = runtime
      .projectActions(begun)
      .find(({ action }) => action === "leave");
    const [unmet, title, xp] = objectives[module.id];
    assert.equal(
      leaving.warning,
      unmet +
        (xp === undefined
          ? ""
          : ` Leaving now gives up the ${xp} XP for “${title}”.`) +
        " You keep the XP for any fights you have won.",
      module.id,
    );
  }
});

test("every shipped region names a backdrop (#517)", () => {
  for (const module of shipped) {
    assert.ok(module.regions.length > 0, module.id);
    for (const region of module.regions) {
      assert.ok(region.backdrop, `${module.id} region ${region.id}`);
    }
  }
});

test("the mapping tool draws every shipped module by id with no layout error (#456)", async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), "dungeon-456-shipped-"));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  for (const id of Object.keys(FIFTH_ADVENTURE_FILES)) {
    let text = "";
    const output = { write: (chunk) => (text += chunk) };
    assert.equal(await drawMap([id], { output, outDir }), 0, text);
    assert.match(text, /\nNo layout errors\.\n/u, id);
    assert.ok((await stat(join(outDir, `${id}.svg`))).isFile(), id);
  }
});

/** Each shipped module's full gate result for every class, reports included. */
const gates = new Map();
const gateOf = (adventure) => {
  if (!gates.has(adventure.id)) {
    gates.set(adventure.id, gateModule(adventure));
  }
  return gates.get(adventure.id);
};

test("every shipped opponent shows its own monster's icon (#377)", () => {
  for (const adventure of shipped) {
    for (const { opponents } of adventure.encounters) {
      for (const { id, icon } of opponents) {
        assert.notEqual(icon, OPPONENT_ICON, `${adventure.id} ${id}`);
      }
    }
  }
});

// Gated on worker threads (gate-workers.mjs), each module for each class
// stopped and failed past its timeout: a hang guard, not a performance
// budget (#469). This test's own timeout is a job's twice over, so a frozen
// job fails first, naming its module and class. The other gate tests
// below read the results this fills.
test(
  "every shipped module qualifies at its declared difficulty for every class (#310, #321, #348, #410, #412, #440, #443, #445, #447, #469)",
  { timeout: 2 * JOB_TIMEOUT_MS + 60_000 },
  async (t) => {
    assert.deepEqual(GATE_CLASSES, ["fighter", "rogue", "cleric", "wizard"]);
    const started = performance.now();
    for (const [id, gate] of await gateInWorkers(gated)) {
      gates.set(id, gate);
    }
    // For information only: the log shows how long each run's gate took.
    t.diagnostic(
      `the gate took ${((performance.now() - started) / 1000).toFixed(1)} s`,
    );
    for (const adventure of gated) {
      const gate = gateOf(adventure);
      if (!gate.qualified) {
        assert.fail(renderModuleGateResult(adventure, gate));
      }
    }
  },
);

test("a gate job still running at its timeout is stopped and fails, naming its module and class (#469)", async () => {
  // No module gates in a tenth of a second; the first job is the Fighter's.
  const gold = shipped.find(({ id }) => id === "goblin-kings-gold");
  const gating = gateInWorkers([gold], { workers: 1, timeoutMs: 100 });
  await assert.rejects(gating, {
    message:
      "Gating goblin-kings-gold for the fighter ran past its 0.1-second timeout and was stopped.",
  });
});

test("the recorded gate verdicts the browser offers modules by are the gate's (#310)", async () => {
  assert.deepEqual(
    {
      ...recorded,
      verdicts: Object.fromEntries(
        Object.entries(recorded.verdicts).filter(([id]) =>
          gated.some((adventure) => adventure.id === id),
        ),
      ),
    },
    recordGateVerdicts(gated, (adventure) => gateOf(adventure).qualified),
    "adventures/5e/gate-verdicts.json is out of date: run npm run gate:verdicts",
  );
});

test("every shipped module declares the strictest difficulty every class passes with 3 points of slack (#252, #310, #348, #556)", () => {
  // Survival, credited the 2-point allowance for play the gate doesn't
  // model (#556), must clear the threshold by at least 3 points for every class,
  // and no stricter difficulty may also pass with that slack: the label is
  // what the weakest class measures.
  for (const adventure of gated) {
    const verdicts = gateOf(adventure).classes.map(({ classId, result }) => {
      assert.equal(result.ok, true, `${adventure.id} ${classId}`);
      return result.verdict;
    });
    // A caster's survival below level 3 is reported, not judged (#348), so
    // it sets no label.
    const passes = (difficulty) =>
      verdicts.every((measures) => {
        const verdict = gateVerdictAt(measures, difficulty);
        return (
          verdict.qualified &&
          (verdict.survival.reported === true ||
            clearsSurvival(
              verdict.survival.rate,
              DIFFICULTY_THRESHOLDS[difficulty].survival,
              SURVIVAL_SLACK,
            ))
        );
      });
    assert.equal(
      DIFFICULTIES.find(passes),
      adventure.difficulty,
      `${adventure.id} survives ${verdicts
        .map(({ classId, survival }) => `${survival.rate} (${classId})`)
        .join(", ")}`,
    );
  }
});

/**
 * The gate figures each module's proposal or handoff quotes, for each class
 * named: the weakest character's survival as [level, kit, rate], its
 * [level, rate] when every check fails, the ids of the ordinary enemies over
 * the one-hit-kill cap, each enemy's one-hit-kill chance in percent, the XP
 * available, and each declared route's and region sweep's survival as
 * [id, level, kit, rate]. They are checked here, beside the gate run they read, rather
 * than in each module's own tests, so the gate plays each module once. A
 * speed-up of the gate must leave every one as it is (#410).
 */
const QUOTED_FIGURES = {
  // Gold (#725): the cart and supper bell divert the unalerted guards.
  // The mine sweep still recovers the key and braves the Spider.
  "goblin-kings-gold": {
    fighter: {
      survival: [1, "mace", 0.87],
      alwaysFail: [1, 0.87],
      overCap: ["track-sentry", "pack-spider", "post-sentry", "knight"],
      enemyCount: 8,
      xp: 660,
      routes: [["watched-road", 1, "mace", 0.87]],
      sweeps: [
        ["mine", 1, "mace", 0.835],
        ["warrens", 1, "mace", 0.87],
        ["halls", 1, "mace", 0.87],
      ],
    },
    rogue: {
      survival: [1, "shortsword", 0.88],
      alwaysFail: [1, 0.88],
      overCap: ["track-sentry", "pack-spider", "post-sentry"],
      xp: 660,
      routes: [["watched-road", 1, "shortsword", 0.88]],
      sweeps: [
        ["mine", 1, "shortsword", 0.78],
        ["warrens", 1, "shortsword", 0.88],
        ["halls", 1, "shortsword", 0.88],
      ],
    },
    cleric: {
      survival: [1, "mace-and-shield", 0.91],
      alwaysFail: [1, 0.91],
      overCap: ["pack-spider"],
      xp: 660,
      routes: [["watched-road", 1, "mace-and-shield", 0.91]],
      sweeps: [
        ["mine", 1, "mace-and-shield", 0.735],
        ["warrens", 1, "mace-and-shield", 0.91],
        ["halls", 1, "mace-and-shield", 0.91],
      ],
    },
    wizard: {
      survival: [1, "quarterstaff-and-dagger", 0.885],
      alwaysFail: [1, 0.885],
      overCap: ["pack-spider"],
      xp: 660,
      routes: [["watched-road", 1, "quarterstaff-and-dagger", 0.885]],
      sweeps: [
        ["mine", 1, "quarterstaff-and-dagger", 0.6],
        ["warrens", 1, "quarterstaff-and-dagger", 0.885],
        ["halls", 1, "quarterstaff-and-dagger", 0.885],
      ],
    },
  },
  // The Iron Maw (#764), including the two optional healing finds.
  "iron-maw": {
    fighter: {
      survival: [2, "mace", 0.895],
      alwaysFail: [2, 0.85],
      xp: 850,
      overCap: ["hound"],
      routes: [
        ["trough", 2, "mace", 0.895],
        ["gallery", 2, "mace", 0.895],
      ],
      sweeps: [
        ["jaws", 2, "mace", 0.89],
        ["throat", 2, "mace", 0.885],
      ],
      enemyCount: 5,
    },
    rogue: {
      survival: [2, "shortsword", 0.79],
      alwaysFail: [2, 0.8],
      xp: 850,
      overCap: ["hound"],
      routes: [
        ["trough", 2, "shortsword", 0.79],
        ["gallery", 2, "shortsword", 0.79],
      ],
      sweeps: [
        ["jaws", 2, "shortsword", 0.78],
        ["throat", 2, "shortsword", 0.78],
      ],
      enemyCount: 5,
    },
    cleric: {
      survival: [2, "mace-and-shield", 0.81],
      alwaysFail: [2, 0.74],
      xp: 850,
      overCap: ["hound"],
      routes: [
        ["trough", 2, "mace-and-shield", 0.81],
        ["gallery", 2, "mace-and-shield", 0.81],
      ],
      sweeps: [
        ["jaws", 2, "mace-and-shield", 0.775],
        ["throat", 2, "mace-and-shield", 0.755],
      ],
      enemyCount: 5,
    },
    wizard: {
      survival: [2, "quarterstaff-and-dagger", 0.835],
      alwaysFail: [2, 0.755],
      xp: 850,
      overCap: ["hound"],
      routes: [
        ["trough", 2, "quarterstaff-and-dagger", 0.835],
        ["gallery", 2, "quarterstaff-and-dagger", 0.835],
      ],
      sweeps: [
        ["jaws", 2, "quarterstaff-and-dagger", 0.815],
        ["throat", 2, "quarterstaff-and-dagger", 0.78],
      ],
      enemyCount: 5,
    },
  },
  // Cathedral (#824). Braid, diving and nave share the required-path minima.
  "drowned-cathedral": {
    fighter: {
      survival: [3, "mace", 0.81],
      alwaysFail: [3, 0.825],
      xp: 2420,
      overCap: ["striped", "russet", "bones-foe"],
      enemyCount: 6,
      routes: [
        ["braid", 3, "mace", 0.81],
        ["diving", 3, "mace", 0.81],
      ],
      sweeps: [
        ["belfry", 3, "mace", 0.79],
        ["nave", 3, "mace", 0.81],
      ],
    },
    rogue: {
      survival: [3, "shortsword", 0.85],
      alwaysFail: [3, 0.86],
      xp: 2420,
      overCap: ["striped", "russet"],
      enemyCount: 6,
      routes: [
        ["braid", 3, "shortsword", 0.85],
        ["diving", 3, "shortsword", 0.85],
      ],
      sweeps: [
        ["belfry", 3, "shortsword", 0.84],
        ["nave", 3, "shortsword", 0.85],
      ],
    },
    cleric: {
      survival: [3, "mace-and-shield", 0.915],
      alwaysFail: [3, 0.91],
      xp: 2420,
      overCap: ["striped", "russet"],
      enemyCount: 6,
      routes: [
        ["braid", 3, "mace-and-shield", 0.915],
        ["diving", 3, "mace-and-shield", 0.915],
      ],
      sweeps: [
        ["belfry", 3, "mace-and-shield", 0.77],
        ["nave", 3, "mace-and-shield", 0.915],
      ],
    },
    wizard: {
      survival: [3, "quarterstaff-and-dagger", 0.95],
      alwaysFail: [3, 0.96],
      xp: 2420,
      overCap: ["striped", "russet"],
      enemyCount: 6,
      routes: [
        ["braid", 3, "quarterstaff-and-dagger", 0.95],
        ["diving", 3, "quarterstaff-and-dagger", 0.95],
      ],
      sweeps: [
        ["belfry", 3, "quarterstaff-and-dagger", 0.895],
        ["nave", 3, "quarterstaff-and-dagger", 0.95],
      ],
    },
  },
  // Banquet (#787). The kitchen sweep adds the kennel.
  "giants-banquet": {
    fighter: {
      survival: [4, "mace", 0.97],
      alwaysFail: [4, 0.95],
      xp: 4850,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["split", 4, "mace", 0.97],
        ["tankard", 4, "mace", 0.97],
      ],
      sweeps: [
        ["pantry", 4, "two-daggers", 0.89],
        ["table", 4, "mace", 0.97],
      ],
    },
    rogue: {
      survival: [4, "shortsword", 0.97],
      alwaysFail: [4, 0.96],
      xp: 4850,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["split", 4, "shortsword", 0.97],
        ["tankard", 4, "shortsword", 0.97],
      ],
      sweeps: [
        ["pantry", 4, "shortsword", 0.89],
        ["table", 4, "shortsword", 0.97],
      ],
    },
    cleric: {
      survival: [4, "mace-and-shield", 0.91],
      alwaysFail: [4, 0.94],
      xp: 4850,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["split", 4, "mace-and-shield", 0.91],
        ["tankard", 4, "mace-and-shield", 0.91],
      ],
      sweeps: [
        ["pantry", 4, "mace-and-shield", 0.815],
        ["table", 4, "mace-and-shield", 0.91],
      ],
    },
    wizard: {
      survival: [4, "quarterstaff-and-dagger", 0.96],
      alwaysFail: [4, 0.97],
      xp: 4850,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["split", 4, "quarterstaff-and-dagger", 0.96],
        ["tankard", 4, "quarterstaff-and-dagger", 0.96],
      ],
      sweeps: [
        ["pantry", 4, "quarterstaff-and-dagger", 0.805],
        ["table", 4, "quarterstaff-and-dagger", 0.96],
      ],
    },
  },
  // The Last Furnace · docs/acceptance/last-furnace.md
  "last-furnace": {
    fighter: {
      survival: [5, "mace", 0.955],
      alwaysFail: [5, 0.965],
      xp: 1575,
      overCap: ["dog"],
      enemyCount: 4,
      routes: [
        ["cool", 5, "mace", 0.955],
        ["rescue", 5, "mace", 0.955],
      ],
      sweeps: [
        ["forge", 5, "mace", 0.955],
        ["watch", 5, "mace", 0.94],
      ],
    },
    rogue: {
      survival: [5, "shortsword-and-dagger", 0.995],
      alwaysFail: [5, 0.995],
      xp: 1575,
      overCap: ["dog"],
      enemyCount: 4,
      routes: [
        ["cool", 5, "shortsword-and-dagger", 0.995],
        ["rescue", 5, "shortsword-and-dagger", 0.995],
      ],
      sweeps: [
        ["forge", 5, "shortsword-and-dagger", 0.995],
        ["watch", 5, "shortsword-and-dagger", 0.995],
      ],
    },
    cleric: {
      survival: [5, "mace-and-shield", 0.935],
      alwaysFail: [5, 0.92],
      xp: 1575,
      overCap: ["dog"],
      enemyCount: 4,
      routes: [
        ["cool", 5, "mace-and-shield", 0.935],
        ["rescue", 5, "mace-and-shield", 0.935],
      ],
      sweeps: [
        ["forge", 5, "mace-and-shield", 0.935],
        ["watch", 5, "mace-and-shield", 0.875],
      ],
    },
    wizard: {
      survival: [5, "quarterstaff-and-dagger", 0.89],
      alwaysFail: [5, 0.94],
      xp: 1575,
      overCap: ["dog"],
      enemyCount: 4,
      routes: [
        ["cool", 5, "quarterstaff-and-dagger", 0.89],
        ["rescue", 5, "quarterstaff-and-dagger", 0.89],
      ],
      sweeps: [
        ["forge", 5, "quarterstaff-and-dagger", 0.89],
        ["watch", 5, "quarterstaff-and-dagger", 0.755],
      ],
    },
  },
  // The Smugglers’ Lantern · docs/acceptance/smugglers-lantern.md
  "smugglers-lantern": {
    fighter: {
      survival: [1, "mace", 0.94],
      alwaysFail: [1, 0.93],
      xp: 350,
      overCap: ["dog-foe"],
      enemyCount: 2,
      routes: [
        ["shells", 1, "mace", 0.94],
        ["shore", 1, "mace", 0.94],
      ],
      sweeps: [
        ["caves", 1, "mace", 0.9],
        ["beacon", 1, "mace", 0.94],
      ],
    },
    rogue: {
      survival: [1, "shortsword", 0.935],
      alwaysFail: [1, 0.92],
      xp: 350,
      overCap: ["dog-foe"],
      enemyCount: 2,
      routes: [
        ["shells", 1, "shortsword", 0.935],
        ["shore", 1, "shortsword", 0.935],
      ],
      sweeps: [
        ["caves", 1, "shortsword", 0.885],
        ["beacon", 1, "shortsword", 0.935],
      ],
    },
    cleric: {
      survival: [1, "mace-and-shield", 0.9],
      alwaysFail: [1, 0.905],
      xp: 350,
      overCap: ["dog-foe"],
      enemyCount: 2,
      routes: [
        ["shells", 1, "mace-and-shield", 0.9],
        ["shore", 1, "mace-and-shield", 0.9],
      ],
      sweeps: [
        ["caves", 1, "mace-and-shield", 0.77],
        ["beacon", 1, "mace-and-shield", 0.9],
      ],
    },
    wizard: {
      survival: [1, "quarterstaff-and-dagger", 0.88],
      alwaysFail: [1, 0.88],
      xp: 350,
      overCap: ["dog-foe"],
      enemyCount: 2,
      routes: [
        ["shells", 1, "quarterstaff-and-dagger", 0.88],
        ["shore", 1, "quarterstaff-and-dagger", 0.88],
      ],
      sweeps: [
        ["caves", 1, "quarterstaff-and-dagger", 0.75],
        ["beacon", 1, "quarterstaff-and-dagger", 0.88],
      ],
    },
  },
  // The Wreck of the Golden Eel · docs/acceptance/golden-eel.md
  "golden-eel": {
    fighter: {
      survival: [2, "mace", 0.975],
      alwaysFail: [2, 0.98],
      xp: 125,
      overCap: [],
      enemyCount: 2,
      routes: [
        ["paint", 2, "mace", 0.975],
        ["rescue", 2, "mace", 0.975],
      ],
      sweeps: [],
    },
    rogue: {
      survival: [2, "shortsword", 0.935],
      alwaysFail: [2, 0.885],
      xp: 125,
      overCap: [],
      enemyCount: 2,
      routes: [
        ["paint", 2, "shortsword", 0.935],
        ["rescue", 2, "shortsword", 0.935],
      ],
      sweeps: [],
    },
    cleric: {
      survival: [2, "mace-and-shield", 0.925],
      alwaysFail: [2, 0.92],
      xp: 125,
      overCap: [],
      enemyCount: 2,
      routes: [
        ["paint", 2, "mace-and-shield", 0.925],
        ["rescue", 2, "mace-and-shield", 0.925],
      ],
      sweeps: [],
    },
    wizard: {
      survival: [2, "quarterstaff-and-dagger", 0.86],
      alwaysFail: [2, 0.805],
      xp: 125,
      overCap: [],
      enemyCount: 2,
      routes: [
        ["paint", 2, "quarterstaff-and-dagger", 0.86],
        ["rescue", 2, "quarterstaff-and-dagger", 0.86],
      ],
      sweeps: [],
    },
  },
  // The Starless Menagerie · docs/acceptance/starless-menagerie.md
  "starless-menagerie": {
    fighter: {
      survival: [5, "mace", 1],
      alwaysFail: [5, 1],
      xp: 1150,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["straw", 5, "mace", 1],
        ["keeper", 5, "mace", 1],
      ],
      sweeps: [
        ["dome", 5, "mace", 1],
        ["dens", 5, "mace", 1],
      ],
    },
    rogue: {
      survival: [5, "shortsword", 0.935],
      alwaysFail: [5, 0.945],
      xp: 1150,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["straw", 5, "shortsword", 0.935],
        ["keeper", 5, "shortsword", 0.935],
      ],
      sweeps: [
        ["dome", 5, "shortsword", 0.935],
        ["dens", 5, "shortsword", 0.935],
      ],
    },
    cleric: {
      survival: [5, "mace-and-shield", 0.98],
      alwaysFail: [5, 0.975],
      xp: 1150,
      overCap: [],
      enemyCount: 3,
      routes: [
        ["straw", 5, "mace-and-shield", 0.98],
        ["keeper", 5, "mace-and-shield", 0.98],
      ],
      sweeps: [
        ["dome", 5, "mace-and-shield", 0.98],
        ["dens", 5, "mace-and-shield", 0.98],
      ],
    },
    wizard: {
      survival: [5, "quarterstaff-and-dagger", 0.96],
      alwaysFail: [5, 0.98],
      xp: 1150,
      overCap: ["cub"],
      enemyCount: 3,
      routes: [
        ["straw", 5, "quarterstaff-and-dagger", 0.96],
        ["keeper", 5, "quarterstaff-and-dagger", 0.96],
      ],
      sweeps: [
        ["dome", 5, "quarterstaff-and-dagger", 0.96],
        ["dens", 5, "quarterstaff-and-dagger", 0.96],
      ],
    },
  },
};

test("the gate gives each released module the figures its proposal quotes (#291, #410, #412, #440, #442, #443, #445)", () => {
  for (const [id, classes] of Object.entries(QUOTED_FIGURES)) {
    const adventure = gated.find((entry) => entry.id === id);
    if (adventure === undefined) {
      continue;
    }
    const gate = gateOf(adventure);
    for (const [classId, quoted] of Object.entries(classes)) {
      const { verdict } = gate.classes.find(
        (entry) => entry.classId === classId,
      ).result;
      const label = `${id} ${classId}`;
      const { survival, alwaysFail, oneHitKill, xp } = verdict;
      assert.deepEqual(
        [survival.level, survival.kit, survival.rate],
        quoted.survival,
        label,
      );
      if (quoted.alwaysFail !== undefined) {
        assert.deepEqual(
          [alwaysFail.level, alwaysFail.rate],
          quoted.alwaysFail,
          label,
        );
      }
      assert.deepEqual(
        oneHitKill.overCap.map(({ opponentId }) => opponentId),
        quoted.overCap,
        label,
      );
      if (quoted.enemies !== undefined) {
        assert.deepEqual(
          oneHitKill.enemies.map(({ opponentId, chance }) => [
            opponentId,
            Math.round(chance * 1000) / 10,
          ]),
          quoted.enemies,
          label,
        );
      }
      if (quoted.enemyCount !== undefined) {
        assert.equal(oneHitKill.enemies.length, quoted.enemyCount, label);
      }
      assert.equal(xp.available, quoted.xp, label);
      // Each declared route's and region sweep's figures (#445), where quoted.
      const figures = ({ level, kit, rate }) => [level, kit, rate];
      if (quoted.routes !== undefined) {
        assert.deepEqual(
          verdict.routes.map(({ id: route, survival: way }) => [
            route,
            ...figures(way),
          ]),
          quoted.routes,
          label,
        );
      }
      if (quoted.sweeps !== undefined) {
        assert.deepEqual(
          (verdict.sweeps ?? []).map(({ region, survival: way }) => [
            region,
            ...figures(way),
          ]),
          quoted.sweeps,
          label,
        );
      }
    }
  }
});

test("Sleep is judged and only the reported foes exceed the control cap", () => {
  const expected = {
    "drowned-cathedral": {
      cleric: ["sentry-foe", "bones-foe"],
      wizard: ["raider-foe"],
    },
    "giants-banquet": { wizard: ["host"] },
    "last-furnace": { cleric: ["soldier"], wizard: ["soldier"] },
  };
  for (const adventure of gated) {
    for (const classId of ["wizard", "cleric"]) {
      const { control } = gateOf(adventure).classes.find(
        (entry) => entry.classId === classId,
      ).result.verdict;
      const label = adventure.id + " " + classId;
      if (classId === "wizard") {
        assert.ok(
          control?.enemies.some(({ control: used }) => used === "sleep"),
          label,
        );
      }
      if (control) {
        assert.equal(control.ok, true, label);
      }
      assert.deepEqual(
        control?.overCap.map(({ opponentId }) => opponentId) ?? [],
        expected[adventure.id]?.[classId] ?? [],
        label,
      );
    }
  }
});

/** `text` as a regular expression that matches it literally. */
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

test("the gate names every class and reports the stealth-first style for every shipped module (#302, #310, #348)", () => {
  for (const adventure of gated) {
    const gate = gateOf(adventure);
    assert.deepEqual(
      gate.classes.map(({ classId }) => classId),
      GATE_CLASSES,
    );
    const text = renderModuleGateResult(adventure, gate);
    for (const { classId, result } of gate.classes) {
      const { name } = CLASSES[classId];
      assert.match(
        text,
        new RegExp(
          `^${literal(`${adventure.title} (${adventure.id}) qualifies as ${adventure.difficulty} for the ${name}.`)}$`,
          "mu",
        ),
      );
      const { stealthFirst } = result.verdict;
      assert.equal(stealthFirst.style, "stealth-first", adventure.id);
      assert.equal(stealthFirst.runs, 200, adventure.id);
      assert.match(
        renderGateResult(adventure, result),
        new RegExp(
          `^ {2}Stealth-first, reported \\(not judged\\): the level \\d, 5th percentile ${name} playing stealth-first survived \\d+\\.\\d% of 200 runs .*; over every kit and level it completed \\d+\\.\\d%, slipped past \\d+\\.\\d fights and earned \\d+\\.\\d XP a run\\.$`,
          "mu",
        ),
        adventure.id,
      );
    }
  }
});

test("every shipped opponent names its bestiary monster instead of an inline stat block (#231)", () => {
  for (const [id, module] of Object.entries(moduleFiles)) {
    for (const opponent of opponents(module)) {
      assert.equal("statBlock" in opponent, false, `${id} ${opponent.id}`);
      assert.ok(monster(opponent.monster), `${id} ${opponent.id}`);
    }
  }
  // Moving to the bestiary changed nothing: each module plays exactly as it
  // did with every stat block inline.
  for (const adventure of shipped) {
    const inline = structuredClone(moduleFiles[adventure.id]);
    for (const opponent of opponents(inline)) {
      const { statBlock, description } = monster(opponent.monster);
      opponent.name ??= statBlock.name;
      opponent.description ??= description;
      opponent.statBlock = structuredClone(statBlock);
      // Its monster's icon goes with it (#377).
      opponent.icon ??= MONSTER_ICONS[opponent.monster];
      delete opponent.monster;
    }
    assert.deepEqual(
      validateFifthAdventure(inline, { ...bestiary, monsters: [] }),
      adventure,
      adventure.id,
    );
  }
});

test("every shipped module's treasure fits its budget (#239)", () => {
  for (const module of shipped) {
    const budget = treasureBudget(module.recommendedLevels.max, module.long);
    assert.ok(
      findableValue(module) <= budget,
      `${module.id} is worth ${findableValue(module)} cp, over ${budget}`,
    );
  }
});

test("every shipped module holds 75–100% of its budget, a mixed hoard from level 3 (#252, #446)", () => {
  // Each was designed against the budget; from level 3, where gems and art
  // objects aren't counted, with more than one class of them.
  for (const module of shipped) {
    const { id } = module;
    const budget = treasureBudget(module.recommendedLevels.max, module.long);
    const value = findableValue(module);
    assert.ok(
      value >= budget * 0.75 && value <= budget,
      `${id} is worth ${value} cp of ${budget}`,
    );
    const classes = new Set(
      module.rooms.flatMap(({ items }) =>
        items.flatMap(({ treasure }) =>
          treasure === undefined ? [] : [treasure],
        ),
      ),
    );
    if (TRADE_GOOD_LIMITS[module.recommendedLevels.max] === undefined) {
      assert.ok(classes.size >= 2, `${id} holds ${[...classes].join(", ")}`);
    }
  }
});

test("only bestiary monsters with a treasure type carry loot in the shipped modules (#240)", () => {
  const carriers = shipped.flatMap((adventure) =>
    adventure.rooms.flatMap(({ items }) =>
      items.flatMap(({ id, hiddenIn }) =>
        adventure.encounters.some(({ opponents }) =>
          opponents.some((opponent) => opponent.id === hiddenIn),
        )
          ? [`${adventure.id}/${id}@${hiddenIn}`]
          : [],
      ),
    ),
  );
  assert.deepEqual(carriers.sort(), [
    "goblin-kings-gold/office-key@track-sentry",
    "goblin-kings-gold/royal-key@grubnak",
  ]);
});

test("the browser offers the shipped modules by level, then difficulty (#165)", () => {
  assert.deepEqual(
    orderFifthAdventures(shipped, (adventure) =>
      gated.includes(adventure)
        ? gateOf(adventure).qualified
        : recorded.verdicts[adventure.id].qualified,
    ).map(({ id, recommendedLevels: { min, max }, difficulty }) => [
      id,
      `${min}–${max}`,
      difficulty,
    ]),
    [
      ["goblin-kings-gold", "1–1", "medium"],
      ["smugglers-lantern", "1–1", "medium"],
      ["golden-eel", "2–2", "medium"],

      ["iron-maw", "2–2", "hard"],
      ["drowned-cathedral", "3–4", "hard"],
      ["giants-banquet", "4–5", "medium"],
      ["last-furnace", "5–5", "medium"],
      ["starless-menagerie", "5–5", "medium"],
    ],
  );
});
