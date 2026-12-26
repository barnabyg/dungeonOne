// The shipped adventure modules in adventures/5e/ (#251): each loads and
// validates, names its monsters from the bestiary, fits its treasure budget,
// qualifies at its declared difficulty for every class (#310), and takes its
// place in the browser's adventure list; and a new character's career
// through them reaches the required level in every class (#290, #310), and
// the gate judges Turn Undead in every undead module (#349) and Sleep and
// Hold Person in every module (#369); and the mapping tool draws each with
// no layout error (#456).
// Besides each released module's own content and release tests, these are
// the only tests that read a shipped module; engine tests play the fixtures
// in tests/fixtures/.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DIFFICULTIES,
  FIFTH_ADVENTURE_FILES,
  findableValue,
  inDefaultCareer,
  loadBuiltInFifthAdventures,
  orderFifthAdventures,
  validateFifthAdventure,
} from "../dist/adventure-5e.js";
import {
  clearsSurvival,
  earlierModules,
  DIFFICULTY_THRESHOLDS,
  GATE_CLASSES,
  gateModule,
  gateVerdictAt,
  renderGateResult,
  renderModuleGateResult,
} from "../dist/balance-5e.js";
import {
  CAREER_REQUIRED_LEVEL,
  renderCareerResult,
  simulateCareer,
} from "../dist/career-5e.js";
import { CLASSES } from "../dist/character-5e.js";
import {
  GATE_VERDICTS_PATH,
  recordGateVerdicts,
} from "../dist/gate-verdicts-5e.js";
import { TURN_UNDEAD_ID } from "../dist/encounter-5e.js";
import { MONSTER_ICONS, OPPONENT_ICON } from "../dist/icons-5e.js";
import { createFifthRuntime, creatureTypeOf } from "../dist/runtime-5e.js";
import { TRADE_GOOD_LIMITS, treasureBudget } from "../dist/treasure-5e.js";
import { bestiary } from "./fixtures/bestiary.mjs";
import { ada } from "./fixtures/playthroughs.mjs";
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
const named = (process.env.DUNGEON_ONE_TEST_MODULES ?? "")
  .split(",")
  .filter(Boolean);
const gated =
  named.length === 0
    ? shipped
    : named.map(
        (id) =>
          shipped.find((adventure) => adventure.id === id) ??
          assert.fail(`${id} is not a shipped module`),
      );
const recorded = JSON.parse(await readFile(GATE_VERDICTS_PATH, "utf8"));
/** The least survival margin over its difficulty's threshold a module keeps (#252). */
const SURVIVAL_SLACK = 0.03;
const monster = (id) => bestiary.monsters.find((entry) => entry.id === id);
const opponents = (module) =>
  module.encounters.flatMap((encounter) => encounter.opponents);

test("the built-in modules include the four career adventures, alternative opener, island and both level-5 expeditions", () => {
  assert.deepEqual(
    shipped.map(({ id }) => id),
    [
      "abandoned-delve",
      "bell-twice",
      "bramblecote-cider-house",
      "coldwater-weirgate",
      "goblin-kings-gold",
      "last-shift-at-cinder-mint",
      "thornwood-lodge",
      "well-of-the-hollow-moon",
    ],
  );
});

test("leaving any shipped module at its start warns of the objective's award lost (#475)", () => {
  const objectives = {
    // Its objective names carrying the garrison's pay out (#607, #611):
    // paying the dead at the muster bell is found in play, never named.
    "abandoned-delve": [
      "Objective not met: Recover the old lord’s treasure and escape from the abandoned keep.",
      "An Honourable Agreement",
      600,
    ],
    "bramblecote-cider-house": [
      "Objective not met: Recover a family treasure for the Pells and get out alive.",
      "A few things saved",
      300,
    ],
    "goblin-kings-gold": [
      "Objective not met: Grubnak and his goblins have been robbing caravans and hiding the plunder in a dwarven mine. Defeat Grubnak, reach his treasury and get out alive. What you take is up to you.",
      "The fall of Grubnak",
      300,
    ],
    // Its objective names the fast drain (#641): draining the marsh
    // safely, once the kobolds are out, is found in play, never named.
    "coldwater-weirgate": [
      "Objective not met: Fennick offers 100 gp to drain the marsh tonight. Frost will ruin the seed in the flooded barns. Find the keeper’s crank, open every sluice together in the Gear Hall and get out.",
      "The Price of Winter",
      1800,
    ],
    // Its objective names bringing the verderer's horn out (#642): Hesk
    // walking out as the king's witness is found in play, never named.
    "thornwood-lodge": [
      "Objective not met: Recover the King's Verderer's horn from Captain Hesk at the Thornwood Lodge and return it to Forest Reeve Aldren Voss.",
      "An honest day's work",
      3800,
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
    const emptyEnding = {
      "bell-twice": "out-of-fog",
      "last-shift-at-cinder-mint": "left-the-six",
      "well-of-the-hollow-moon": "dry-hands",
    }[module.id];
    if (emptyEnding !== undefined) {
      assert.equal(leaving.ending.id, emptyEnding);
      assert.equal(
        leaving.warning,
        `Objective not met: ${module.objective} You keep the XP for any fights you have won.`,
      );
      continue;
    }
    const [unmet, title, xp] = objectives[module.id];
    assert.equal(
      leaving.warning,
      `${unmet} Leaving now gives up the ${xp} XP for “${title}”. You keep the XP for any fights you have won.`,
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
  const bramblecote = shipped.find(
    ({ id }) => id === "bramblecote-cider-house",
  );
  const gating = gateInWorkers([bramblecote], { workers: 1, timeoutMs: 100 });
  await assert.rejects(gating, {
    message:
      "Gating bramblecote-cider-house for the fighter ran past its 0.1-second timeout and was stopped.",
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

test("a new character's career through the shipped modules reaches the required level in every class (#290, #310, #348, #404, #412)", () => {
  // A career can reach level 5 without a charter. No later gate can
  // assume that the character collected anything from the island.
  const career = shipped.filter(inDefaultCareer);
  assert.deepEqual(
    shipped.filter((module) => !career.includes(module)).map(({ id }) => id),
    ["bell-twice", "goblin-kings-gold"],
  );
  for (const module of shipped) {
    assert.ok(
      earlierModules(module, shipped).every(inDefaultCareer),
      module.id,
    );
  }
  for (const classId of GATE_CLASSES) {
    const report = simulateCareer(career, { classId });
    assert.equal(report.classId, classId);
    assert.equal(report.requiredLevel, CAREER_REQUIRED_LEVEL);
    assert.equal(report.ok, true, renderCareerResult(report));
    // Every module is played by some career.
    assert.ok(
      report.modules.every(({ played }) => played > 0),
      renderCareerResult(report),
    );
  }
});

test("each class can open with Gold, start the Delve at level two and reach five", (t) => {
  const gold = gated.find(({ id }) => id === "goblin-kings-gold");
  if (!gold) {
    return t.skip("Only run when gating the alternative opener");
  }
  const career = [
    gold,
    ...shipped.filter(
      (module) => inDefaultCareer(module) && module.recommendedLevels.min > 1,
    ),
  ];
  for (const classId of GATE_CLASSES) {
    const report = simulateCareer(career, { classId });
    const [first, next] = report.modules;
    assert.equal(first.adventureId, gold.id);
    assert.equal(next.adventureId, "abandoned-delve");
    assert.deepEqual(next.levels, { min: 2, max: 2 });
    assert.equal(next.played, first.survived);
    assert.ok(report.ok, renderCareerResult(report));
    t.diagnostic(
      `${classId} starting with Gold: ${next.played} entered the Delve, ${report.reaching} reached level five`,
    );
  }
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
  // The Last Payday (#688) stays Medium. Both routes now give the weakest Rogue 92.5%.
  // The two skeletons of seven ordinary foes are over the cap. Every
  // fight's XP, the wandering zombie's included, and one ending's 600: the
  // victory and the escape with loot share it (#610).
  "abandoned-delve": {
    fighter: {
      survival: [2, "mace", 0.975],
      alwaysFail: [2, 0.93],
      overCap: ["skeleton-sergeant", "skeleton-guard"],
      enemyCount: 7,
      xp: 50 + 100 + 50 + 200 + 200 + 25 + 50 + 600,
      routes: [
        ["shrine-stair", 2, "mace", 0.975],
        ["old-well", 2, "mace", 0.975],
      ],
      sweeps: [
        ["cellars", 2, "mace", 0.95],
        ["crypts", 2, "mace", 0.975],
      ],
    },
    rogue: {
      survival: [2, "shortsword-and-dagger", 0.925],
      alwaysFail: [2, 0.86],
      overCap: [],
      xp: 1275,
      routes: [
        ["shrine-stair", 2, "shortsword-and-dagger", 0.925],
        ["old-well", 2, "shortsword-and-dagger", 0.925],
      ],
      sweeps: [
        ["cellars", 2, "shortsword", 0.89],
        ["crypts", 2, "shortsword-and-dagger", 0.925],
      ],
    },
  },
  // The island's short job is safe. Its only XP comes from the optional wreck (#701).
  "bell-twice": {
    fighter: {
      survival: [2, "mace", 1],
      alwaysFail: [2, 1],
      overCap: [],
      enemies: [["scavenger", 0]],
      xp: 200,
    },
  },
  // Long and level 1 (#440): Medium, as the Rogue's 94.5% is 6.5 points
  // over the 88% Medium needs with its slack and under Easy's 98%. Brack,
  // Nib and Wick of seven ordinary foes are over the cap, no more than half.
  // Every fight's XP, Wick's 25 for sparing him counted as the greater
  // (#238), and the ending's 300.
  "bramblecote-cider-house": {
    fighter: {
      survival: [1, "two-daggers", 0.985],
      alwaysFail: [1, 0.985],
      overCap: ["brack", "nib", "wick"],
      enemyCount: 7,
      xp: 25 + 25 + 50 + (12 + 25) + 25 + 25 + 50 + 300,
    },
    rogue: {
      survival: [1, "shortsword", 0.945],
      alwaysFail: [1, 0.945],
      overCap: ["brack", "nib", "wick"],
      xp: 537,
    },
  },
  // Long (#412), levels 3–4 since #443, reworked story first by #641: the
  // objective is the fast drain, a victory on leaving (#645), so the
  // fewest-fights path fetches the crank, fights Larrow and her tollman and
  // Grisk and his gear-goblin, throws the master lever and leaves. Medium,
  // as the Cleric's 89.5% there, 91.5% with the gate's 2-point allowance,
  // is 6.5 points under the 98% Easy needs with its slack and 3.5 over the
  // 88% Medium needs. The tollman and the gear-goblin joined for #641 so
  // the module reads Medium honestly (it measured Easy without them). The
  // dead goblin's vial is broken since #556.
  // Three kobolds and, for the Fighter and Rogue, the gear-goblin of 17
  // ordinary foes are over the cap at level 4, the level too easy judges;
  // Grisk is the boss. The survival figures are level 3's. Every fight's
  // XP, the wandering ones' included, and the 1,800 all three releases share.
  "coldwater-weirgate": {
    fighter: {
      survival: [3, "mace", 0.95],
      alwaysFail: [3, 0.935],
      overCap: ["kobold-1", "kobold-2", "kobold-3", "gear-goblin"],
      enemyCount: 17,
      xp:
        25 +
        25 +
        50 +
        50 +
        25 +
        75 +
        200 +
        450 +
        100 +
        200 +
        25 +
        50 +
        50 +
        1800,
      routes: [
        ["keepers-stair", 3, "mace", 0.945],
        ["drained-culvert", 3, "mace", 0.97],
      ],
      sweeps: [
        ["keep", 3, "two-daggers", 0.925],
        ["culverts", 3, "mace", 0.95],
      ],
    },
    rogue: {
      survival: [3, "shortsword", 0.955],
      alwaysFail: [3, 0.96],
      overCap: ["kobold-1", "kobold-2", "kobold-3", "gear-goblin"],
      xp: 3125,
      routes: [
        ["keepers-stair", 3, "shortsword-and-dagger", 0.95],
        ["drained-culvert", 3, "shortsword", 0.96],
      ],
      sweeps: [
        ["keep", 3, "shortsword", 0.93],
        ["culverts", 3, "shortsword", 0.955],
      ],
    },
    cleric: {
      survival: [3, "mace-and-shield", 0.935],
      alwaysFail: [3, 0.94],
      overCap: ["kobold-1", "kobold-2", "kobold-3"],
      xp: 3125,
      routes: [
        ["keepers-stair", 3, "mace-and-shield", 0.92],
        ["drained-culvert", 3, "mace-and-shield", 0.985],
      ],
      sweeps: [
        ["keep", 3, "mace-and-shield", 0.79],
        ["culverts", 3, "mace-and-shield", 0.935],
      ],
    },
    // The Wizard finds the keeper's wand on its way (#540).
    wizard: {
      survival: [3, "quarterstaff-and-dagger", 0.97],
      alwaysFail: [3, 0.975],
      overCap: ["kobold-1", "kobold-2", "kobold-3"],
      xp: 3125,
      routes: [
        ["keepers-stair", 3, "quarterstaff-and-dagger", 0.95],
        ["drained-culvert", 3, "quarterstaff-and-dagger", 0.995],
      ],
      sweeps: [
        ["keep", 3, "quarterstaff-and-dagger", 0.935],
        ["culverts", 3, "quarterstaff-and-dagger", 0.97],
      ],
    },
  },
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
  // The safe route pens the hounds and feeds the bear (#684).
  "thornwood-lodge": {
    fighter: {
      survival: [4, "mace", 1],
      alwaysFail: [4, 1],
      overCap: ["kennel-mastiff", "loose-mastiff", "crag-wolf"],
      enemyCount: 9,
      xp: 200 + 25 + 200 + 700 + 200 + 200 + 400 + 450 + 25 + 50 + 3800,
      routes: [["lodge-hall", 4, "mace", 1]],
      sweeps: [
        ["lodge", 4, "mace", 1],
        ["wolfstone", 4, "mace", 1],
      ],
    },
    rogue: {
      survival: [4, "shortsword-and-dagger", 1],
      alwaysFail: [4, 1],
      overCap: ["kennel-mastiff", "loose-mastiff"],
      xp: 6250,
      routes: [["lodge-hall", 4, "shortsword-and-dagger", 1]],
      sweeps: [
        ["lodge", 4, "shortsword-and-dagger", 1],
        ["wolfstone", 4, "shortsword-and-dagger", 1],
      ],
    },
    cleric: {
      survival: [4, "mace-and-shield", 1],
      alwaysFail: [4, 1],
      overCap: ["kennel-mastiff", "loose-mastiff"],
      xp: 6250,
      routes: [["lodge-hall", 4, "mace-and-shield", 1]],
      sweeps: [
        ["lodge", 4, "mace-and-shield", 1],
        ["wolfstone", 4, "mace-and-shield", 1],
      ],
    },
    wizard: {
      survival: [4, "quarterstaff-and-dagger", 1],
      alwaysFail: [4, 1],
      overCap: ["kennel-mastiff", "loose-mastiff", "crag-wolf"],
      xp: 6250,
      routes: [["lodge-hall", 4, "quarterstaff-and-dagger", 1]],
      sweeps: [
        ["lodge", 4, "quarterstaff-and-dagger", 1],
        ["wolfstone", 4, "quarterstaff-and-dagger", 1],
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
          verdict.sweeps.map(({ region, survival: way }) => [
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

/**
 * Turn Undead in each shipped module with undead opponents (#349): the cap
 * the module's difficulty sets and, for each ordinary undead enemy, the
 * Cleric's chance in percent that one use at the fight's opening keeps it
 * out of the fight, pinned here so a change that moves them is noticed.
 */
const TURN_UNDEAD_FIGURES = {
  // Medium's cap since #499 (Hard's 0.3 before).
  "abandoned-delve": {
    cap: 0.4,
    enemies: [
      ["zombie", 27.5],
      ["skeleton-sergeant", 34.3],
      ["skeleton-guard", 34.3],
      ["dead-delver", 27.5],
    ],
  },
  "bell-twice": { cap: 0.5, enemies: [["scavenger", 27.5]] },
  // At level 4 since #443 (27.5% each at level 3).
  "coldwater-weirgate": {
    cap: 0.4,
    enemies: [
      ["drowned-wheelwright", 34.3],
      ["guildsman-1", 34.3],
      ["guildsman-2", 34.3],
      ["wandering-guildsman", 34.3],
    ],
  },
  // The quiet commission meets the Easy threshold. The ghouls are optional.
  "thornwood-lodge": {
    cap: 0.5,
    enemies: [
      ["barrow-ghoul-1", 42.2],
      ["barrow-ghoul-2", 42.2],
    ],
  },
};

test("in every undead module the gate judges the Cleric's Turn Undead against the control cap (#348, #349)", () => {
  // A Cleric gains Channel Divinity at level 2 (SRD 5.2), so a level-1
  // module's undead (the Bramblecote Cider House's zombie, #440) are never
  // turned and the gate judges no control there.
  const CHANNEL_DIVINITY_LEVEL = 2;
  const undeadIn = (adventure) =>
    adventure.recommendedLevels.max < CHANNEL_DIVINITY_LEVEL
      ? []
      : opponents(adventure)
          .filter(
            ({ boss, statBlock }) =>
              boss !== true && creatureTypeOf(statBlock.type) === "undead",
          )
          .map(({ id }) => id);
  assert.deepEqual(
    shipped
      .filter((adventure) => undeadIn(adventure).length > 0)
      .map(({ id }) => id),
    Object.keys(TURN_UNDEAD_FIGURES),
  );
  for (const adventure of gated) {
    const quoted = TURN_UNDEAD_FIGURES[adventure.id];
    if (quoted === undefined) {
      continue;
    }
    const { control } = gateOf(adventure).classes.find(
      ({ classId }) => classId === "cleric",
    ).result.verdict;
    assert.ok(control, `${adventure.id} judges no control`);
    assert.equal(control.ok, true, adventure.id);
    assert.equal(control.cap, quoted.cap, adventure.id);
    const undead = undeadIn(adventure);
    assert.deepEqual(
      control.enemies
        .filter(({ opponentId }) => undead.includes(opponentId))
        .map(({ opponentId, control: used, chance }) => [
          opponentId,
          used,
          Math.round(chance * 1000) / 10,
        ]),
      quoted.enemies.map(([id, chance]) => [id, TURN_UNDEAD_ID, chance]),
      adventure.id,
    );
  }
});

/**
 * Hold Person's chance in percent of keeping each ordinary humanoid foe out
 * of the fight, for the Cleric and the Wizard (#369), in the one shipped
 * module of level 3 or more with such foes (#412): the Lockjaw bandits.
 */
const HOLD_PERSON_FIGURES = {
  "last-shift-at-cinder-mint": [
    ["mess-collector", 42.2],
    ["store-sergeant", 42.2],
    ["bond-watch", 42.2],
    ["bond-captain", 27.5],
    ["wharf-mate", 42.2],
  ],
  // At level 4 since #443 (27.5% each at level 3).
  "coldwater-weirgate": [
    ["sergeant-larrow", 34.3],
    ["lockjaw-tollman", 34.3],
    ["bunk-bandit-1", 34.3],
    ["bunk-bandit-2", 34.3],
    ["lookout", 34.3],
    ["patrol-bandit-1", 34.3],
    ["patrol-bandit-2", 34.3],
  ],
};

// At Medium the four ordinary mint bandits exceed the 40% cap.
const mintHoldPerson = [
  ["mess-collector", "hold-person"],
  ["store-sergeant", "hold-person"],
  ["bond-watch", "hold-person"],
  ["wharf-mate", "hold-person"],
];

/** The ordinary foes one control takes out over the cap, by module and class. */
const CONTROL_OVER_CAP = {
  "last-shift-at-cinder-mint cleric": mintHoldPerson,
  "last-shift-at-cinder-mint wizard": mintHoldPerson,
  // At level 4 since #443, Sleep takes the kobolds and Old Sullage out
  // 41.0% of the time: four of fifteen foes, no more than half.
  "coldwater-weirgate wizard": [
    ["kobold-1", "sleep"],
    ["kobold-2", "sleep"],
    ["kobold-3", "sleep"],
    ["old-sullage", "sleep"],
  ],
};

test("in every shipped module the gate judges the casters' Sleep and Hold Person, and only the pinned ordinary foes are over the cap (#369, #412, #442, #443, #445)", () => {
  for (const adventure of gated) {
    for (const classId of ["wizard", "cleric"]) {
      const { control } = gateOf(adventure).classes.find(
        (entry) => entry.classId === classId,
      ).result.verdict;
      const label = `${adventure.id} ${classId}`;
      if (classId === "wizard") {
        // Sleep is a 1st-level spell: every Wizard has it.
        assert.ok(control, `${label} judges no control`);
      }
      if (control === undefined) {
        continue;
      }
      assert.equal(control.ok, true, label);
      // The Lodge's optional gaoler and ghouls now fall below Easy's cap.
      assert.deepEqual(
        control.overCap.map(({ opponentId, control: used }) => [
          opponentId,
          used,
        ]),
        CONTROL_OVER_CAP[`${adventure.id} ${classId}`] ?? [],
        label,
      );
      assert.deepEqual(
        control.enemies
          .filter(
            ({ control: used, chance }) => used === "hold-person" && chance > 0,
          )
          .map(({ opponentId, chance }) => [
            opponentId,
            Math.round(chance * 1000) / 10,
          ]),
        HOLD_PERSON_FIGURES[adventure.id] ?? [],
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
  // Undead and beasts carry none: the Delve's purse and goblet lie in the
  // room.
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
    "abandoned-delve/mags-corrow-coins@mags-corrow",
    // A key, not loot (#601): the Castellan's roll, which the muster needs.
    "abandoned-delve/pay-roll@ghoul",
    "bramblecote-cider-house/corran-vey-coins@corran-vey",
    "bramblecote-cider-house/nib-coins@nib",
    "bramblecote-cider-house/snagtooth-coins@snagtooth",
    "bramblecote-cider-house/strongroom-key@wick",
    "bramblecote-cider-house/wick-coins@wick",
    "coldwater-weirgate/bunk-bandit-1-coins@bunk-bandit-1",
    "coldwater-weirgate/bunk-bandit-2-coins@bunk-bandit-2",
    "coldwater-weirgate/grate-key@sergeant-larrow",
    // Grisk carries loot since his fight no longer ends the adventure (#641).
    "coldwater-weirgate/grisk-coins@grisk",
    "coldwater-weirgate/grisk-trinket@grisk",
    "coldwater-weirgate/kobold-1-coins@kobold-1",
    "coldwater-weirgate/kobold-2-coins@kobold-2",
    "coldwater-weirgate/kobold-3-coins@kobold-3",
    "coldwater-weirgate/lookout-coins@lookout",
    "coldwater-weirgate/old-sullage-coins@old-sullage",
    "coldwater-weirgate/sergeant-larrow-coins@sergeant-larrow",
    "goblin-kings-gold/office-key@track-sentry",
    "goblin-kings-gold/royal-key@grubnak",
    "last-shift-at-cinder-mint/collectors-key@mess-collector",
    "last-shift-at-cinder-mint/mess-silver@mess-collector",
    "thornwood-lodge/captain-hesk-coins@captain-hesk",
    // A key, not loot (#642): Hesk's own key to his strongbox.
    "thornwood-lodge/hesks-key@captain-hesk",
    "thornwood-lodge/reavers-gaoler-coins@reavers-gaoler",
    "thornwood-lodge/reavers-gaoler-trinket@reavers-gaoler",
    "thornwood-lodge/rusk-key@wolfstone-reaver",
    "thornwood-lodge/wolfstone-reaver-coins@wolfstone-reaver",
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
      ["bramblecote-cider-house", "1–1", "medium"],
      ["goblin-kings-gold", "1–1", "medium"],
      ["bell-twice", "2–2", "easy"],
      // Medium since #499's Last Stand; Hard from #442 (its expansion).
      ["abandoned-delve", "2–2", "medium"],
      // Levels 3–4 since #443 (level 3 before).
      ["coldwater-weirgate", "3–4", "medium"],
      ["thornwood-lodge", "4–5", "easy"],
      ["last-shift-at-cinder-mint", "5–5", "medium"],
      ["well-of-the-hollow-moon", "5–5", "medium"],
    ],
  );
});
