import assert from "node:assert/strict";
import test from "node:test";
import {
  DIFFICULTY_THRESHOLDS,
  characterAtLevel,
  gateAdventure,
  gateVerdictAt,
  oneHitKillChance,
  percentileCharacters,
  PLAY_STYLES,
  playAdventure,
  passesGate,
  qualifyAdventure,
  renderBalanceResult,
  renderGateResult,
  requiredPath,
} from "../dist/balance-5e.js";
import { main, parseArguments } from "../scripts/balance-5e.mjs";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { validateModule } from "./fixtures/bestiary.mjs";
import {
  goblinBand,
  goblinBurrow,
  leverWeir,
  lintelBarrow,
  loneGoblin,
  ratTunnels,
  sealedCrypt,
  talkativeWeir,
  tollYard,
} from "./fixtures/modules.mjs";

const STRONG_DICE = [
  [6, 6, 6, 1],
  [5, 5, 5, 1],
  [4, 4, 4, 1],
  [3, 3, 3, 1],
  [2, 2, 2, 1],
  [1, 1, 1, 1],
];

test("a character is placed with the creation defaults at the level asked for", () => {
  const sheet = characterAtLevel(STRONG_DICE, 2);
  assert.equal(sheet.level, 2);
  assert.equal(sheet.xp, 300);
  assert.deepEqual(sheet.abilities, {
    strength: 20,
    constitution: 16,
    dexterity: 12,
    wisdom: 9,
    charisma: 6,
    intelligence: 3,
  });
  assert.deepEqual(sheet.skills, ["athletics", "perception"]);
  assert.equal(sheet.fightingStyle, "defense");
  // 10 + 3 at level 1, then 6 + 3 for level 2, at full health.
  assert.equal(sheet.hp, 22);
});

test("percentile characters come from the 4d6-drop-lowest distribution by total modifier", () => {
  const characters = percentileCharacters({ percentiles: [5, 50, 95] });
  assert.deepEqual(
    characters.map(({ percentile }) => percentile),
    [5, 50, 95],
  );
  const [weak, middle, strong] = characters.map(
    ({ totalModifier }) => totalModifier,
  );
  // Six 4d6-drop-lowest scores average about 12.2 each, +1 with the
  // background increase on Strength: roughly +5 in all at the median.
  assert.ok(middle >= 3 && middle <= 7, `median ${middle}`);
  assert.ok(weak <= 2, `5th percentile ${weak}`);
  assert.ok(strong >= 8, `95th percentile ${strong}`);
  for (const { dice, totalModifier } of characters) {
    const sheet = characterAtLevel(dice, 1);
    const total = Object.values(sheet.abilities).reduce(
      (sum, score) => sum + Math.floor((score - 10) / 2),
      0,
    );
    assert.equal(total, totalModifier);
  }
});

test("the same sample gives the same characters", () => {
  assert.deepEqual(
    percentileCharacters({ percentiles: [5, 95] }),
    percentileCharacters({ percentiles: [5, 95] }),
  );
});

test("the chance of killing an enemy with one attack counts hit chance and critical hits", () => {
  // Strength 20 at level 1: mace +7 to hit, 1d6 + 5, critical on a 20.
  const strong = characterAtLevel(STRONG_DICE, 1);
  const minion = { armorClass: 12, hitPoints: { average: 7 } };
  const warrior = { armorClass: 15, hitPoints: { average: 10 } };
  // Minion: 5–19 hit and kill on a d6 of 2+ (15/20 × 5/6); a 20 always kills.
  assert.ok(Math.abs(oneHitKillChance(strong, minion) - 0.675) < 1e-9);
  // Warrior: 8–19 hit and kill on a 5+ (12/20 × 2/6); a 20 kills unless 2d6 ≤ 4.
  assert.ok(
    Math.abs(oneHitKillChance(strong, warrior) - (0.2 + (1 / 20) * (30 / 36))) <
      1e-9,
  );
  // Level 3's Improved Critical makes a 19 a critical hit too.
  const champion = characterAtLevel(STRONG_DICE, 3);
  assert.ok(
    Math.abs(oneHitKillChance(champion, minion) - (14 / 20) * (5 / 6) - 0.1) <
      1e-9,
  );
});

test("the required path leads to a victory, or else out with treasure, through the fewest fights", () => {
  assert.deepEqual(requiredPath(ratTunnels), {
    objective: "victory",
    roomIds: ["stair-foot", "rat-cellar", "den"],
  });
  assert.deepEqual(requiredPath(sealedCrypt), {
    objective: "victory",
    roomIds: ["crypt-stair", "hall", "tomb"],
  });
  assert.deepEqual(requiredPath(lintelBarrow), {
    objective: "escape-with-loot",
    roomIds: ["barrow-mouth", "burial-hall"],
  });
  assert.deepEqual(requiredPath(goblinBurrow), {
    objective: "escape-with-loot",
    roomIds: ["warren-gate", "guard-tunnel", "boss-hall"],
  });
  assert.deepEqual(requiredPath(loneGoblin), {
    objective: "victory",
    roomIds: ["cellar"],
  });
});

test("the required path never goes through a way only talking opens, as no style talks", () => {
  // The strongroom's purse is the only loot with no fight on the way, but
  // only the keeper's topic opens its door (#297).
  assert.deepEqual(requiredPath(tollYard), {
    objective: "escape-with-loot",
    roomIds: ["toll-yard", "rat-cellar"],
  });
  const runs = [0, 1, 2].map((seed) => play(tollYard, "cautious", seed));
  assert.ok(runs.every(({ outcome }) => outcome === "escape-with-loot"));
  assert.ok(runs.every(({ roomIds }) => !roomIds.includes("strongroom")));
  // The gate judges the cellar: its cautious runs reach the objective.
  const { report } = qualifyAdventure(tollYard, {
    seeds: Array.from({ length: 20 }, (_, seed) => seed),
    styles: ["cautious"],
  });
  assert.ok(report.cells.every(({ completionRate }) => completionRate > 0.5));
});

test("a module whose objective only talking reaches fails the gate with a named reason", () => {
  const talkOnly = variant(tollYard, (module) => {
    const cellar = module.rooms.find(({ id }) => id === "rat-cellar");
    cellar.items = [];
    cellar.features = [];
  });
  const result = qualifyAdventure(talkOnly, { seeds: [0] });
  assert.equal(result.ok, false);
  assert.equal(result.failure.code, "unreachable-objective");
  assert.equal(
    result.failure.message,
    "toll-yard: no route reaches its escape-with-loot objective: no style talks, and only talking opens the way through toll-yard > strongroom.",
  );
});

test("a shortcut released from the far end cannot hide the longer route through a latch (#759)", () => {
  const loop = variant(ratTunnels, (module) => {
    module.flags = ["rope-down", "latch-open"];
    const den = module.rooms.find(({ id }) => id === "den");
    den.at = [2, 1];
    den.sets = "rope-down";
    module.rooms.find(({ id }) => id === "alcove").sets = "latch-open";
    module.passages.find(({ id }) => id === "stair-to-cellar").openWhen =
      "latch-open";
    module.passages.push({
      id: "return-rope",
      between: ["stair-foot", "den"],
      openWhen: "rope-down",
      description: "A rope drops from the den.",
    });
  });
  assert.deepEqual(requiredPath(loop).roomIds, [
    "stair-foot",
    "alcove",
    "rat-cellar",
    "den",
  ]);
  assert.equal(play(loop, "avoid-optional", 0).outcome, "victory");
});

// #645: a module whose objective ending is a victory on departure is
// planned toward its flag: the crank fetched, the notice read for the
// use's offeredWhile flag, the use made, and then out.
test("the required path plans toward an objective victory on departure: it sets the flag by a sure way, counting on a use whose flag condition the plan satisfies, then leaves (#645)", () => {
  assert.deepEqual(requiredPath(leverWeir), {
    objective: "victory",
    roomIds: ["weir-gate", "tool-shed", "lever-hall"],
    departure: { flag: "pond-drained", planned: true },
  });
  for (const style of ["cautious", "avoid-optional", "direct"]) {
    const runs = [0, 1, 2].map((seed) => play(leverWeir, style, seed));
    for (const run of runs) {
      assert.equal(run.endingId, "pond-drained-out", style);
      assert.equal(run.outcome, "victory", style);
      assert.ok(run.uses.includes("weir-lever:iron-crank"), style);
      assert.ok(run.roomIds.includes("lever-hall"), style);
    }
  }
  // Before #645 the runs left with the booth's silver: the avoid-optional
  // style still never looks into the booth.
  assert.ok(
    !play(leverWeir, "avoid-optional", 0).roomIds.includes("toll-booth"),
  );
});

test("with no sure plan, as when only talking sets the use's flag, the runs fall back to loot carried out, and the verdict says so (#645)", () => {
  assert.deepEqual(requiredPath(talkativeWeir), {
    objective: "escape-with-loot",
    roomIds: ["weir-gate", "toll-booth"],
    departure: { flag: "pond-drained", planned: false },
  });
  const runs = [0, 1, 2].map((seed) => play(talkativeWeir, "cautious", seed));
  assert.ok(runs.every(({ endingId }) => endingId === "out-with-the-toll"));
  const planned = gateAdventure(leverWeir, { seeds: [0, 1] });
  assert.equal(planned.ok, true);
  assert.deepEqual(planned.verdict.departure, {
    flag: "pond-drained",
    planned: true,
  });
  assert.match(
    renderGateResult(leverWeir, planned),
    /\n {2}Objective: a victory on leaving once flag pond-drained is set; the runs plan to set it by a sure way, then leave\.\n/u,
  );
  const fallen = gateAdventure(talkativeWeir, { seeds: [0, 1] });
  assert.equal(fallen.ok, true);
  assert.match(
    renderGateResult(talkativeWeir, fallen),
    /\n {2}Objective: a victory on leaving once flag pond-drained is set, but nothing the runs do sets it for sure without talking, so they carry loot out instead\.\n/u,
  );
  // A module with no such objective says nothing of it.
  const plain = gateAdventure(lintelBarrow, { seeds: [0] });
  assert.equal(plain.verdict.departure, undefined);
  assert.doesNotMatch(renderGateResult(lintelBarrow, plain), /Objective:/u);
});

const MEDIAN = percentileCharacters({ percentiles: [50] })[0].dice;

/** A fixture module changed by `change`, validated again. */
function variant(adventure, change) {
  const copy = structuredClone(adventure);
  change(copy);
  return validateModule(copy);
}

/** The rat tunnels with a giant rat in the optional alcove too. */
const RAT_IN_ALCOVE = (() => {
  const module = structuredClone(ratTunnels);
  const rat = module.encounters.find(({ id }) => id === "cellar-rat");
  module.encounters.push({
    ...structuredClone(rat),
    id: "alcove-rat",
    opponents: rat.opponents.map((opponent) => ({
      ...opponent,
      id: "alcove-rat",
    })),
  });
  module.rooms.find(({ id }) => id === "alcove").encounterId = "alcove-rat";
  return validateModule(module);
})();

function play(adventure, style, seed, dice = STRONG_DICE, level = 1) {
  return playAdventure(
    createFifthRuntime(adventure, characterAtLevel(dice, level)),
    style,
    seed,
  );
}

test("a run is the same for the same seed", () => {
  for (const style of PLAY_STYLES) {
    assert.deepEqual(
      play(sealedCrypt, style, 7, MEDIAN),
      play(sealedCrypt, style, 7, MEDIAN),
    );
  }
});

test("avoid-optional keeps to the required rooms; cautious and direct look into quiet optional rooms", () => {
  const cellar = ratTunnels;
  const avoiding = play(cellar, "avoid-optional", 1);
  assert.equal(avoiding.outcome, "victory");
  assert.deepEqual(avoiding.roomIds, ["stair-foot", "rat-cellar", "den"]);
  for (const style of ["cautious", "direct"]) {
    const run = play(cellar, style, 1);
    assert.equal(run.outcome, "victory");
    assert.ok(run.roomIds.includes("alcove"), `${style} visits the alcove`);
  }
});

test("direct fights optional fights; cautious and avoid-optional skip them", () => {
  const fought = (style) =>
    play(RAT_IN_ALCOVE, style, 3).encounters.map(({ id }) => id);
  assert.deepEqual(fought("direct").sort(), [
    "alcove-rat",
    "cellar-rat",
    "den-goblin",
  ]);
  assert.deepEqual(fought("cautious"), ["cellar-rat", "den-goblin"]);
  assert.deepEqual(fought("avoid-optional"), ["cellar-rat", "den-goblin"]);
});

test("a loot run takes the treasure out and earns its XP", () => {
  const run = play(lintelBarrow, "avoid-optional", 2);
  assert.equal(run.outcome, "escape-with-loot");
  // The goblin's 50 XP and the ending's 250; the torc and the coin pouch.
  assert.equal(run.xp, 300);
  assert.equal(run.treasure, 2);
});

test("carrying treasure through an exit, direct still fights through the rooms beyond", () => {
  // The torc lies under the lintel by the way out instead of on the bier.
  const torcAtTheDoor = variant(lintelBarrow, (module) => {
    const [mouth, hall] = module.rooms;
    const torc = hall.items.find(({ id }) => id === "silver-torc");
    hall.items = hall.items.filter((item) => item !== torc);
    mouth.items.push({ ...torc, hiddenIn: "scratched-lintel" });
  });
  const direct = play(torcAtTheDoor, "direct", 2);
  assert.deepEqual(direct.roomIds, ["barrow-mouth", "burial-hall"]);
  assert.equal(direct.treasure, 2);
  // The hall's fight is optional now, so the other styles leave at once.
  for (const style of ["cautious", "avoid-optional"]) {
    const run = play(torcAtTheDoor, style, 2);
    assert.deepEqual(run.roomIds, ["barrow-mouth"], style);
    assert.equal(run.outcome, "escape-with-loot", style);
  }
});

test("each fight records the hit points it cost and how many rounds it lasted", () => {
  const run = play(loneGoblin, "direct", 5, MEDIAN);
  assert.equal(run.encounters.length, 1);
  const [fight] = run.encounters;
  assert.equal(fight.id, "lone-goblin");
  assert.ok(fight.rounds >= 1);
  assert.ok(fight.hpLost >= 0);
});

test("a run against an overwhelming enemy ends in defeat", () => {
  const deadly = variant(loneGoblin, (module) => {
    const block = module.encounters[0].opponents[0].statBlock;
    block.hitPoints.average = 300;
    const attack = block.attacks[0];
    attack.bonus = 20;
    attack.damage = { dice: 10, sides: 12, modifier: 20, type: "slashing" };
  });
  const run = play(deadly, "cautious", 1);
  assert.equal(run.outcome, "defeat");
  assert.equal(run.xp, 0);
  // The killing blow costs only the hit points left: 13 at the start, plus
  // whatever healing came before it.
  assert.equal(run.encounters[0].hpLost, 13 + run.healing.hp);
});

test("a trap sprung on the way is counted apart from the fights", () => {
  // Direct goes through the hall's trapped passage without searching.
  const runs = Array.from({ length: 20 }, (_, seed) =>
    play(sealedCrypt, "direct", seed, MEDIAN),
  );
  assert.ok(runs.some(({ trapDamage }) => trapDamage > 0));
  const careful = Array.from({ length: 20 }, (_, seed) =>
    play(sealedCrypt, "avoid-optional", seed, MEDIAN),
  );
  assert.ok(careful.every(({ trapDamage }) => trapDamage === 0));
});

test("an action the harness can't play fails the run with a named reason", () => {
  const runtime = createFifthRuntime(
    loneGoblin,
    characterAtLevel(STRONG_DICE, 1),
  );
  const teleporting = {
    ...runtime,
    projectActions: (state) => [
      ...runtime.projectActions(state),
      { action: "teleport", available: true },
    ],
  };
  assert.throws(() => playAdventure(teleporting, "direct", 1), {
    name: "BalanceError",
    code: "unsupported-action",
  });
});

test("a run left with no way on and no way out fails with a named reason", () => {
  const runtime = createFifthRuntime(
    ratTunnels,
    characterAtLevel(STRONG_DICE, 1),
  );
  // As if the stair foot's ways out needed something no style does.
  const walled = {
    ...runtime,
    projectActions: (state) =>
      runtime.projectActions(state).filter(({ action }) => action !== "move"),
  };
  assert.throws(() => playAdventure(walled, "cautious", 1), {
    name: "BalanceError",
    code: "stranded",
    message: /rat-tunnels: a cautious run was stranded in stair-foot/u,
  });
});

const FEW_SEEDS = Array.from({ length: 20 }, (_, seed) => seed);

test("a report has metrics for each level, character percentile and style", () => {
  const result = qualifyAdventure(goblinBurrow, {
    seeds: FEW_SEEDS,
  });
  assert.equal(result.ok, true);
  const { report } = result;
  assert.equal(report.adventureId, "goblin-burrow");
  assert.equal(report.objective, "escape-with-loot");
  assert.deepEqual(
    report.cells.map(({ level, percentile, style }) => [
      level,
      percentile,
      style,
    ]),
    [2, 3].flatMap((level) =>
      [5, 95].flatMap((percentile) =>
        [
          "direct",
          "cautious",
          "avoid-optional",
          "stealth-first",
          "retreat",
          "use-room",
        ].map((style) => [level, percentile, style]),
      ),
    ),
  );
  for (const cell of report.cells) {
    assert.equal(cell.runs, 20);
    assert.ok(cell.survivalRate >= 0 && cell.survivalRate <= 1);
    assert.ok(cell.completionRate <= cell.survivalRate);
    assert.deepEqual(cell.encounters.map(({ id }) => id).sort(), [
      "boss-fight",
      "tunnel-guards",
    ]);
    for (const fight of cell.encounters) {
      assert.ok(fight.runs > 0 && fight.runs <= 20);
      assert.ok(fight.meanRounds >= 1);
      assert.ok(fight.meanHpLost >= 0);
    }
    assert.ok(cell.healing.meanSecondWinds <= 2);
    // Surviving runs earn the 650 XP of both fights and the ending at most.
    assert.ok(cell.meanXp > 0 && cell.meanXp <= 650);
    assert.ok(cell.meanTreasure > 0 && cell.meanTreasure <= 2);
    assert.deepEqual(
      cell.oneHitKill.map(({ opponentId }) => opponentId),
      ["tunnel-guard", "goblin-boss"],
    );
  }
});

test("a weak character survives a hard fight less often than a strong one", () => {
  const { report } = qualifyAdventure(goblinBand, {
    seeds: Array.from({ length: 100 }, (_, seed) => seed),
    styles: ["cautious"],
  });
  const [weak, strong] = report.cells;
  assert.equal(weak.percentile, 5);
  assert.ok(weak.survivalRate < strong.survivalRate);
  assert.ok(
    strong.oneHitKill.every(
      ({ opponentId }, index) =>
        weak.oneHitKill[index].opponentId === opponentId &&
        weak.oneHitKill[index].chance <= strong.oneHitKill[index].chance,
    ),
  );
});

test("the same seeds give the same report", () => {
  const options = { seeds: FEW_SEEDS, percentiles: [25] };
  assert.deepEqual(
    qualifyAdventure(sealedCrypt, options),
    qualifyAdventure(sealedCrypt, options),
  );
});

test("a run that never ends fails qualification with a named reason", () => {
  const result = qualifyAdventure(ratTunnels, {
    seeds: FEW_SEEDS,
    stepLimit: 3,
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure.code, "step-limit");
  assert.match(result.failure.message, /rat-tunnels/);
});

test("the report reads as text, and a failure names its reason", () => {
  const cellar = loneGoblin;
  const text = renderBalanceResult(
    cellar,
    qualifyAdventure(cellar, { seeds: [0, 1], styles: ["cautious"] }),
  );
  assert.match(
    text,
    /^The Lone Goblin \(lone-goblin\) for the Fighter\nObjective: victory, through cellar$/mu,
  );
  assert.match(
    text,
    /Level 1, 5th percentile Fighter\. One-hit kill: Goblin Warrior \d+\.\d%/u,
  );
  assert.match(text, /cautious: survived \d+\.\d%, completed \d+\.\d% of 2;/u);
  assert.match(text, /lone-goblin: fought in 2, lost \d+\.\d%/u);
  assert.equal(
    renderBalanceResult(cellar, {
      ok: false,
      failure: { code: "step-limit", message: "A run never ended." },
    }),
    "The Lone Goblin (lone-goblin) fails: step-limit. A run never ended.",
  );
});

test("npm run balance qualifies the modules it is given for every class, or the classes asked for (#310)", async () => {
  let written = "";
  const run = async (args) => {
    written = "";
    const code = await main(args, { write: (text) => (written += text) });
    const [result] = JSON.parse(written);
    // The gate judges every class, whatever --classes says.
    assert.deepEqual(
      result.gate.classes.map(({ classId }) => classId),
      ["fighter", "rogue", "cleric", "wizard"],
    );
    assert.equal(code, result.gate.qualified ? 0 : 1);
    return result;
  };
  const args = [
    "--seeds",
    "3",
    "--styles",
    "direct",
    "--json",
    "tests/fixtures/lone-goblin.json",
  ];
  const result = await run(args);
  assert.equal(result.adventureId, "lone-goblin");
  assert.deepEqual(
    result.reports.map(({ classId, ok }) => [classId, ok]),
    [
      ["fighter", true],
      ["rogue", true],
      ["cleric", true],
      ["wizard", true],
    ],
  );
  for (const { report } of result.reports) {
    assert.deepEqual(
      report.cells.map(({ percentile, style, runs }) => [
        percentile,
        style,
        runs,
      ]),
      [
        [5, "direct", 3],
        [95, "direct", 3],
      ],
    );
  }
  const rogue = await run(["--classes", "rogue", ...args]);
  assert.deepEqual(
    rogue.reports.map(({ classId, report }) => [classId, report.classId]),
    [["rogue", "rogue"]],
  );
  assert.deepEqual(parseArguments(["--classes", "rogue,fighter"]).classes, [
    "rogue",
    "fighter",
  ]);
  assert.deepEqual(
    parseArguments(["--percentiles", "10,50"]).percentiles,
    [10, 50],
  );
  for (const bad of [
    ["--seeds", "0"],
    ["--styles", "reckless"],
    ["--classes", "test-caster"],
    ["--fast"],
    ["--seeds"],
  ]) {
    assert.throws(() => parseArguments(bad), /Usage: npm run balance/u);
  }
});

test("the difficulty thresholds are the settled parameter table", () => {
  assert.deepEqual(DIFFICULTY_THRESHOLDS, {
    easy: { survival: 0.95, oneHitKillCap: 0.5 },
    medium: { survival: 0.85, oneHitKillCap: 0.4 },
    hard: { survival: 0.75, oneHitKillCap: 0.3 },
  });
});

const GOBLIN_PAIR = await loadFifthAdventure(
  "tests/fixtures/gate-goblin-pair.json",
);
const MINION_YARD = await loadFifthAdventure(
  "tests/fixtures/gate-minion-yard.json",
);
const declared = (adventure, difficulty) =>
  validateModule({ ...adventure, difficulty });
// The one-hit-kill and XP measures are worked out, not played, so one seed
// gives them as the default 200 do; a verdict that turns on them alone does
// too. Survival, and any qualified verdict, needs the default seeds.
const SEED_FREE = { seeds: [0] };
// The Goblin Pair gated as declared (medium) and one step harder, once for
// every test that judges them.
let goblinPairGates;
const goblinPair = () =>
  (goblinPairGates ??= {
    medium: gateAdventure(GOBLIN_PAIR),
    hard: gateAdventure(declared(GOBLIN_PAIR, "hard")),
  });

test("a module too deadly for its difficulty is rejected, and passes declared one step harder", () => {
  const { medium, hard } = goblinPair();
  assert.equal(medium.ok, true);
  const { verdict } = medium;
  assert.equal(verdict.difficulty, "medium");
  assert.equal(verdict.qualified, false);
  assert.equal(verdict.survival.ok, false);
  assert.deepEqual(
    [
      verdict.survival.level,
      verdict.survival.percentile,
      verdict.survival.style,
    ],
    [3, 5, "cautious"],
  );
  assert.equal(verdict.survival.runs, 200);
  assert.ok(
    verdict.survival.rate >= 0.75 && verdict.survival.rate < 0.85,
    `survived ${verdict.survival.rate}`,
  );
  assert.equal(verdict.oneHitKill.ok, true);
  assert.equal(verdict.xp.ok, true);
  assert.match(
    renderGateResult(GOBLIN_PAIR, medium),
    /^The Goblin Pair \(goblin-pair\) does not qualify as medium for the Fighter\.\n {2}Too deadly, FAIL: the level 3, 5th percentile Fighter playing cautious survived \d+\.\d% of 200 runs with its weakest kit, mace \(mace level 3 \d+\.\d%, two-daggers level 3 \d+\.\d%, club-and-dagger level 3 \d+\.\d%\); with the allowance for play the gate doesn't model, that counts as \d+\.\d%, and medium needs 85\.0%\.$/mu,
  );

  assert.equal(hard.verdict.qualified, true);
  assert.equal(hard.verdict.survival.rate, verdict.survival.rate);
  assert.match(
    renderGateResult(GOBLIN_PAIR, hard),
    /^The Goblin Pair \(goblin-pair\) qualifies as hard for the Fighter\.$/mu,
  );
});

test("a module whose ordinary enemies a strong level-1 Fighter usually one-shots is rejected, naming them", () => {
  for (const difficulty of ["easy", "medium", "hard"]) {
    const result = gateAdventure(declared(MINION_YARD, difficulty), SEED_FREE);
    const { oneHitKill } = result.verdict;
    assert.equal(result.verdict.qualified, false, difficulty);
    assert.equal(oneHitKill.ok, false, difficulty);
    assert.deepEqual([oneHitKill.level, oneHitKill.percentile], [1, 95]);
    assert.equal(
      oneHitKill.cap,
      DIFFICULTY_THRESHOLDS[difficulty].oneHitKillCap,
    );
    assert.deepEqual(
      oneHitKill.overCap.map(({ name }) => name),
      ["Goblin Minion 1", "Goblin Minion 2"],
    );
    for (const { chance } of oneHitKill.enemies) {
      assert.ok(chance > 0.5, `usually one-shot: ${chance}`);
    }
  }
  const medium = gateAdventure(MINION_YARD);
  assert.equal(medium.verdict.survival.ok, true);
  assert.match(
    renderGateResult(MINION_YARD, medium),
    /^ {2}Too easy, FAIL: the level 1, 95th percentile Fighter kills 2 of 2 ordinary enemies with one attack more than 40\.0% of the time: Goblin Minion 1 \d+\.\d% \(mace\), Goblin Minion 2 \d+\.\d% \(mace\)\. No more than half may be\.$/mu,
  );
});

test("bosses are exempt from the one-hit-kill cap, and half the ordinary enemies may exceed it", () => {
  const withBoss = (bosses) =>
    validateModule({
      ...MINION_YARD,
      encounters: MINION_YARD.encounters.map((encounter) => ({
        ...encounter,
        opponents: encounter.opponents.map((opponent) =>
          bosses.includes(opponent.id) ? { ...opponent, boss: true } : opponent,
        ),
      })),
    });
  const oneBoss = gateAdventure(withBoss(["gate-minion"]), SEED_FREE).verdict
    .oneHitKill;
  assert.deepEqual(
    oneBoss.enemies.map(({ opponentId }) => opponentId),
    ["yard-minion"],
  );
  assert.equal(oneBoss.ok, false);
  const allBosses = gateAdventure(withBoss(["gate-minion", "yard-minion"]));
  assert.deepEqual(allBosses.verdict.oneHitKill.enemies, []);
  assert.equal(allBosses.verdict.oneHitKill.ok, true);
  assert.equal(allBosses.verdict.qualified, true);
  // One minion of two over the cap is half, not most.
  const tunnels = gateAdventure(declared(ratTunnels, "hard"), SEED_FREE).verdict
    .oneHitKill;
  assert.deepEqual(
    tunnels.overCap.map(({ name }) => name),
    ["Giant Rat"],
  );
  assert.equal(tunnels.enemies.length, 2);
  assert.equal(tunnels.ok, true);
});

test("a module whose XP could carry a character past its maximum level + 1 is rejected", () => {
  // Level 2 at most: from 899 XP, 100 XP reaches level 3; 1,801 more reach 4.
  const rich = (xp) =>
    validateModule({
      ...GOBLIN_PAIR,
      recommendedLevels: { min: 2, max: 2 },
      difficulty: "hard",
      endings: GOBLIN_PAIR.endings.map((ending) =>
        ending.kind === "victory" ? { ...ending, xp } : ending,
      ),
    });
  // The always-succeed branch earns no more than the module offers.
  const { alwaysSucceed, ...within } = gateAdventure(rich(1700), SEED_FREE)
    .verdict.xp;
  assert.ok(alwaysSucceed.mostXp <= 1800);
  assert.deepEqual(within, {
    ok: true,
    available: 1800,
    startXp: 899,
    endLevel: 3,
    levelLimit: 3,
  });
  const over = gateAdventure(rich(1701), SEED_FREE);
  const overXp = { ...over.verdict.xp };
  delete overXp.alwaysSucceed;
  assert.deepEqual(overXp, {
    ok: false,
    available: 1801,
    startXp: 899,
    endLevel: 4,
    levelLimit: 3,
  });
  assert.equal(over.verdict.qualified, false);
  assert.match(
    renderGateResult(GOBLIN_PAIR, over),
    /^ {2}XP, FAIL: its 1801 XP takes a character from 899 XP to level 4; the limit is level 3\.$/mu,
  );
});

test("a module the harness can't play fails the gate with a named reason", () => {
  const result = gateAdventure(GOBLIN_PAIR, { stepLimit: 1 });
  assert.equal(result.ok, false);
  assert.equal(result.failure.code, "step-limit");
  assert.equal(
    renderGateResult(GOBLIN_PAIR, result),
    `The Goblin Pair (goblin-pair) does not qualify: step-limit. ${result.failure.message}`,
  );
});

test("npm run balance reports the gate and fails when a module doesn't qualify", async () => {
  let written = "";
  const write = { write: (text) => (written += text) };
  assert.equal(
    await main(
      [
        "--seeds",
        "20",
        "--styles",
        "cautious",
        "tests/fixtures/gate-goblin-pair.json",
      ],
      write,
    ),
    1,
  );
  assert.match(
    written,
    /^The Goblin Pair \(goblin-pair\) does not qualify as medium for the Fighter\.$/mu,
  );
  written = "";
  assert.equal(
    await main(
      ["--seeds", "20", "--json", "tests/fixtures/sealed-crypt.json"],
      write,
    ),
    0,
  );
  const [result] = JSON.parse(written);
  assert.equal(result.gate.qualified, true);
  for (const { result: gate } of result.gate.classes) {
    assert.equal(gate.ok, true);
    assert.equal(gate.verdict.qualified, true);
    assert.equal(gate.verdict.survival.runs, 20);
  }
});

test("passesGate is the gate's verdict at the defaults, as the browser offers modules", () => {
  assert.equal(passesGate(sealedCrypt), true);
  // Medium suits the Rogue (93.0%) and the Wizard (94.5%), but the weakest
  // level-3 Fighter survives the pair 78.5% with its mace kit and the Cleric
  // 81.0%: every class must qualify (#348).
  assert.equal(passesGate(GOBLIN_PAIR), false);
  // Hard suits every class since the Cleric's kits wear a chain shirt and
  // shield (#541); in leather it survived 71.0%.
  assert.equal(passesGate(declared(GOBLIN_PAIR, "hard")), true);
});

test("gateVerdictAt judges a verdict's measurements as the gate does at another difficulty", () => {
  const medium = goblinPair().medium.verdict;
  const hard = goblinPair().hard.verdict;
  assert.equal(medium.qualified, false);
  assert.equal(hard.qualified, true);
  assert.deepEqual(gateVerdictAt(medium, "hard"), hard);
  assert.deepEqual(gateVerdictAt(hard, "medium"), medium);
  assert.deepEqual(gateVerdictAt(medium, "medium"), medium);
});
