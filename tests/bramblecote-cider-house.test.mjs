// #440: The Bramblecote Cider House, the four-module set's level-1 module, as
// the owner approved it on #439 with the three changes approved on #440: a
// long level-1 Medium module of seventeen rooms in two regions, the Yard
// above and the Vaults below. Two ways lead down, the press-house trapdoor
// past Nib and the old well past Brack, whose climb opens the way in every
// band; Wick surrenders in the avoidable Hayloft and gives the strongroom
// key; the goblin tally in the cider press finds the goblins' cut in the
// cask gallery with no roll (#629); four resolutions share 300 XP. Since
// #543 a spare key in the parlour's clock, found by a check or by asking
// Ressa, opens the strongroom without the Hayloft fight, and breaking its
// door rouses the vaults and sends Corran Vey to wait at the river door.
// Journeys reach its endings by both ways; shipped-modules.test.mjs checks
// it qualifies at its declared difficulty, with its quoted figures.
import { journalView } from "../dist/journal-5e.js";
import { objectiveView } from "../dist/objectives-5e.js";
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  findableValue,
  loadBuiltInFifthAdventures,
} from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  GATE_CLASSES,
  GATE_STYLE,
  percentileCharacters,
  playAdventure,
  WEAKEST_PERCENTILE,
  XP_STYLE,
  regionSweeps,
  requiredPath,
} from "../dist/balance-5e.js";
import { createSeededRandom } from "../dist/random.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { treasureBudget } from "../dist/treasure-5e.js";
import {
  journey,
  firstJourney,
  routeAction,
  xpOf,
} from "./fixtures/module-journey.mjs";

const cider = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "bramblecote-cider-house",
);
const room = (id) => cider.rooms.find((entry) => entry.id === id);
const passage = (id) => cider.passages.find((entry) => entry.id === id);
const feature = (roomId, id) =>
  room(roomId).features.find((entry) => entry.id === id);
const level1 = testFighterAt(1);

test("the cider house is a long level-1 Medium module of seventeen rooms in two regions, left by the lane gate or the river door", () => {
  assert.equal(cider.title, "The Bramblecote Cider House");
  assert.deepEqual(cider.recommendedLevels, { min: 1, max: 1 });
  assert.equal(cider.difficulty, "medium");
  assert.equal(cider.long, true);
  assert.equal(cider.startRoomId, "lane-gate");
  assert.deepEqual(
    cider.regions.map(({ id, name }) => [id, name]),
    [
      ["yard", "The Yard"],
      ["vaults", "The Vaults"],
    ],
  );
  assert.deepEqual(
    cider.rooms.map(({ id, region, exit, restSite, avoidable }) => [
      id,
      region,
      exit === true,
      restSite === true,
      avoidable === true,
    ]),
    [
      ["lane-gate", "yard", true, false, false],
      ["dog-yard", "yard", false, false, false],
      ["kitchen", "yard", false, false, false],
      ["parlour", "yard", false, true, false],
      ["coopers-shed", "yard", false, false, false],
      ["press-house", "yard", false, false, false],
      ["hayloft", "yard", false, false, true],
      ["well-yard", "yard", false, false, false],
      // Avoidable since #440: with Dace in the Yard's sweep the weakest
      // level-1 Rogue survived it 72.0%.
      ["cart-shed", "yard", false, false, true],
      ["cellar-stair", "vaults", false, false, false],
      ["cask-gallery", "vaults", false, false, false],
      ["well-bottom", "vaults", false, false, false],
      ["pell-strongroom", "vaults", false, false, false],
      ["bottling-room", "vaults", false, true, false],
      ["cider-store", "vaults", false, false, false],
      ["flooded-sump", "vaults", false, false, true],
      ["river-door", "vaults", true, false, false],
    ],
  );
  for (const { id, features } of cider.rooms) {
    assert.ok(features.length >= 2 && features.length <= 4, id);
  }
  assert.deepEqual(
    cider.endings.map(({ id, kind, xp }) => [id, kind, xp]),
    [
      ["honest-businessman", "victory", 300],
      ["real-thief", "victory", 300],
      ["sound-investment", "victory", 300],
      ["out-with-the-pells-goods", "victory", 300],
      ["other-loot", "escape-with-loot", undefined],
      ["out-of-bramblecote", "escape-without-loot", undefined],
      ["fallen-at-bramblecote", "defeat", undefined],
    ],
  );
  // No merchant and no wandering monsters (#439).
  assert.ok(
    cider.rooms.every(({ creatures }) =>
      creatures.every(({ merchant }) => merchant === undefined),
    ),
  );
  assert.equal(cider.wanderingEncounter, undefined);
  assert.ok(cider.regions.every(({ wandering }) => wandering === undefined));
  assert.equal(cider.flags.length, 10);
  assert.equal(cider.alarm.flag, "vaults-roused");
  assert.equal(cider.alarm.fights, undefined);
});

test("its fights: six single foes or pairs, none a boss, and Wick can surrender with the strongroom key", () => {
  assert.deepEqual(
    cider.encounters.map(({ id, opponents, victoryEndingId }) => [
      id,
      opponents.map(({ id: opponentId, statBlock, boss }) => [
        opponentId,
        statBlock.name,
        boss === true,
      ]),
      victoryEndingId,
    ]),
    [
      ["dog-yard-fight", [["brack", "Mastiff", false]], undefined],
      ["press-house-fight", [["nib", "Goblin Minion", false]], undefined],
      [
        "hayloft-fight",
        [
          ["snagtooth", "Goblin Warrior", false],
          ["wick", "Goblin Minion", false],
        ],
        undefined,
      ],
      ["cart-shed-fight", [["dace", "Bandit", false]], undefined],
      ["cider-store-fight", [["corran-vey", "Bandit", false]], undefined],
      ["sump-fight", [["drowned-sump-walker", "Zombie", false]], undefined],
    ],
  );
  const wick = cider.encounters
    .find(({ id }) => id === "hayloft-fight")
    .opponents.find(({ id }) => id === "wick");
  assert.equal(wick.surrender.xp, 25);
  assert.deepEqual(
    wick.surrender.topics.map(({ id, gives }) => [id, gives]),
    [
      ["the-key", ["strongroom-key"]],
      ["about-snagtooth", undefined],
      ["the-river-man", undefined],
      ["the-water", undefined],
    ],
  );
  assert.equal(
    room("hayloft").items.find(({ id }) => id === "strongroom-key").hiddenIn,
    "wick",
  );
  // Dace carries nothing (#440): his coin made the shed by the gate the
  // gate's nearest loot.
  assert.deepEqual(room("cart-shed").items, []);
});

test("two ways lead down, the trapdoor past Nib and the well past Brack, each one fight to the cask gallery", () => {
  assert.deepEqual(
    cider.routes.map((route) => [route.id, requiredPath(cider, route).roomIds]),
    [
      [
        "press-house",
        [
          "lane-gate",
          "kitchen",
          "press-house",
          "cellar-stair",
          "cask-gallery",
          "river-door",
        ],
      ],
      [
        "old-well",
        [
          "lane-gate",
          "dog-yard",
          "well-yard",
          "well-bottom",
          "cask-gallery",
          "river-door",
        ],
      ],
    ],
  );
  assert.deepEqual(
    regionSweeps(cider).map(({ region, rooms }) => [region, rooms]),
    [
      [
        "yard",
        [
          "lane-gate",
          "dog-yard",
          "kitchen",
          "parlour",
          "coopers-shed",
          "press-house",
          "well-yard",
        ],
      ],
      [
        "vaults",
        [
          "cellar-stair",
          "cask-gallery",
          "well-bottom",
          "pell-strongroom",
          "bottling-room",
          "cider-store",
          "river-door",
        ],
      ],
    ],
  );
  // The well opens in every band, at advantage with the rope (#282, #284).
  assert.equal(passage("well-shaft").hidden, true);
  const { check } = feature("well-yard", "well-head");
  for (const band of ["failure-by-5", "failure", "success", "success-by-5"]) {
    assert.ok(
      check.bands[band].effects.some(
        ({ type, passage: opened }) =>
          type === "open" && opened === "well-shaft",
      ),
      band,
    );
  }
  assert.deepEqual(
    check.approaches.map(({ skill, dc, advantage }) => [
      skill,
      dc,
      advantage.map(({ item }) => item),
    ]),
    [
      ["athletics", 12, ["coil-of-rope"]],
      ["acrobatics", 13, ["coil-of-rope"]],
    ],
  );
  // The strongroom door: Wick's key or the spare, pick or break, and the
  // break hurts no one (#440) but is loud in every band (#543).
  const { door } = passage("gallery-to-strongroom");
  assert.deepEqual(
    [door.state, door.keyItemIds, door.pick, door.break.skill, door.break.dc],
    [
      "locked",
      ["strongroom-key", "pells-spare-key"],
      { ability: "dexterity", tool: "thieves-tools", dc: 13 },
      "athletics",
      14,
    ],
  );
  assert.deepEqual(
    Object.entries(door.break.bands).map(([band, { noisy, effects }]) => [
      band,
      noisy,
      effects,
    ]),
    [
      ["failure-by-5", true, undefined],
      ["failure", true, undefined],
      ["success", true, undefined],
    ],
  );
});

test("its treasure is 95.34% of the long level-1 budget, and nothing to carry out is reachable without a fight", () => {
  const items = cider.rooms.flatMap(({ items: placed }) => placed);
  assert.deepEqual(
    items
      .filter(({ kind }) => kind === "potion-of-healing")
      .map(({ hiddenIn }) => hiddenIn),
    ["pantry", "corking-bench"],
  );
  assert.deepEqual(
    items
      .filter(({ kind }) => kind === "treasure")
      .map(({ id, treasure }) => [id, treasure]),
    [["christening-cup", "art-25gp"]],
  );
  assert.equal(findableValue(cider), 9534);
  assert.equal(treasureBudget(1, true), 10000);
  // The rooms reachable from the gate without entering a fight hold no
  // treasure or coin, so a cautious run can't take loot and leave unfought.
  const fightless = new Set();
  const frontier = [cider.startRoomId];
  while (frontier.length > 0) {
    const id = frontier.pop();
    if (fightless.has(id) || room(id).encounterId !== undefined) {
      continue;
    }
    fightless.add(id);
    for (const { between, hidden, door } of cider.passages) {
      if (between.includes(id) && hidden !== true && door === undefined) {
        frontier.push(between.find((other) => other !== id));
      }
    }
  }
  assert.deepEqual([...fightless].sort(), ["kitchen", "lane-gate", "parlour"]);
  for (const id of fightless) {
    assert.ok(
      room(id).items.every(
        ({ kind }) => kind !== "treasure" && kind !== "coin",
      ),
      id,
    );
  }
});

const PRESS_HOUSE = [
  ["move", "kitchen"],
  ["examine", "pantry"],
  ["take", "pantry-potion"],
  ["move", "press-house"],
  ["examine", "pomace-heap"],
  ["take", "nibs-hoard"],
  ["move", "cellar-stair"],
  ["move", "cask-gallery"],
  ["move", "river-door"],
  ["leave", "river-door"],
];

test("a level-1 Fighter beats Nib, takes his hoard down the trapdoor and leaves by the river door with encounter XP alone", () => {
  const { state, runtime } = firstJourney(
    cider,
    level1,
    PRESS_HOUSE,
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "other-loot");
  assert.deepEqual(state.clearedEncounterIds, ["press-house-fight"]);
  assert.deepEqual(xpOf(runtime, state), [["Defeated Nib", 25]]);
});

const pressed =
  (band) =>
  ({ checks }) =>
    checks.some(
      ({ id, band: made }) => id === "examine:cider-press" && made === band,
    );

test("with the goblin tally read, the great casks give up the goblins' cut with no roll (#629)", () => {
  const { check } = feature("cask-gallery", "great-casks");
  assert.deepEqual(
    check.approaches.map(({ skill, dc, advantage }) => [skill, dc, advantage]),
    [
      ["investigation", 15, undefined],
      ["perception", 16, undefined],
    ],
  );
  assert.deepEqual(check.noRollWhen, {
    type: "discovered",
    feature: "cider-press",
    name: "the goblin tally",
  });
  assert.deepEqual(
    room("cask-gallery")
      .items.filter((i) => i.hiddenIn === "great-casks")
      .map(({ id, kind, coins, hiddenIn }) => [id, kind, coins, hiddenIn]),
    [["goblins-cut", "coin", { sp: 44 }, "great-casks"]],
  );
  const toGallery = (band) =>
    firstJourney(
      cider,
      level1,
      [
        ["move", "kitchen"],
        ["move", "press-house"],
        ["examine", "cider-press", "investigation"],
        ["move", "cellar-stair"],
        ["move", "cask-gallery"],
      ],
      (state) => state.roomId === "cask-gallery" && pressed(band)(state),
    );
  const search = ({ state, runtime }, approach) =>
    runtime.handleAction(
      state,
      routeAction(["examine", "great-casks", approach]),
      createSeededRandom(0),
    ).events;
  // The tally read: no roll, and the cut is there to take.
  const known = search(toGallery("success"));
  assert.ok(!known.some(({ type }) => type === "check"));
  assert.ok(
    known.some(
      ({ type, itemId }) => type === "revealed" && itemId === "goblins-cut",
    ),
  );
  // Without the tally the search is rolled, by an approach.
  const searched = search(toGallery("failure"), "investigation");
  assert.equal(
    searched.find(({ type }) => type === "check").roll.mode,
    undefined,
  );
});

test("found by its tally, the goblins' cut comes out by the river door", () => {
  const { state } = firstJourney(
    cider,
    level1,
    [
      ["move", "kitchen"],
      ["move", "press-house"],
      ["examine", "pomace-heap"],
      ["take", "nibs-hoard"],
      ["examine", "cider-press", "investigation"],
      ["move", "cellar-stair"],
      ["move", "cask-gallery"],
      ["examine", "great-casks", "investigation"],
      ["take", "goblins-cut"],
      ["move", "river-door"],
      ["leave", "river-door"],
    ],
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "other-loot");
});

test("down the old well with the cooper's rope: past Brack, the climb opens the shaft, and the wishing coins come out", () => {
  const { state } = firstJourney(
    cider,
    level1,
    [
      ["move", "dog-yard"],
      ["move", "coopers-shed"],
      ["examine", "tool-rack"],
      ["take", "coil-of-rope"],
      ["move", "dog-yard"],
      ["move", "well-yard"],
      ["examine", "well-head", "athletics"],
      ["move", "well-bottom"],
      ["examine", "silted-floor"],
      ["take", "wishing-coins"],
      ["move", "cask-gallery"],
      ["move", "river-door"],
      ["leave", "river-door"],
    ],
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "other-loot");
  assert.deepEqual(state.clearedEncounterIds, ["dog-yard-fight"]);
});

test("a failed climb by 5 or more still opens the well, for 1d4 bludgeoning", () => {
  const { state: won } = firstJourney(
    cider,
    level1,
    [["move", "dog-yard"]],
    ({ status, clearedEncounterIds }) =>
      status === "playing" && clearedEncounterIds.includes("dog-yard-fight"),
  );
  const failing = createFifthRuntime(cider, level1, { checks: "always-fail" });
  const random = createSeededRandom(0);
  let { state } = failing.handleAction(
    won,
    { type: "move", destinationId: "well-yard" },
    random,
  );
  const before = state.character.hp;
  ({ state } = failing.handleAction(
    state,
    routeAction(["examine", "well-head", "athletics"]),
    random,
  ));
  const lost = before - state.character.hp;
  assert.ok(lost >= 1 && lost <= 4, `lost ${lost}`);
  const down = failing.handleAction(
    state,
    { type: "move", destinationId: "well-bottom" },
    random,
  );
  assert.equal(down.rejection, undefined);
  assert.equal(down.state.roomId, "well-bottom");
});

test("Wick surrenders when Snagtooth falls and hands over the key, which opens the Pells' strongroom", () => {
  const { state, runtime } = firstJourney(
    cider,
    level1,
    [
      ["move", "kitchen"],
      ["move", "press-house"],
      ["move", "hayloft"],
      ["talk", "the-key"],
      ["take", "strongroom-key"],
      ["move", "press-house"],
      ["move", "cellar-stair"],
      ["move", "cask-gallery"],
      ["unlock", "strongroom-door"],
      ["move", "pell-strongroom"],
      ["examine", "iron-chest"],
      ["take", "christening-cup"],
      ["take", "pell-savings"],
      ["move", "cask-gallery"],
      ["move", "river-door"],
      ["leave", "river-door"],
    ],
    ({ status, surrenderedOpponents }) =>
      status === "victory" &&
      surrenderedOpponents.some(({ opponentId }) => opponentId === "wick"),
    { limit: 200 },
  );
  assert.equal(state.endingId, "out-with-the-pells-goods");
  assert.ok(state.openedDoorIds.includes("strongroom-door"));
  assert.ok(state.inventory.includes("christening-cup"));
  assert.ok(
    xpOf(runtime, state).some(([name]) => /Wick/u.test(name)),
    JSON.stringify(xpOf(runtime, state)),
  );
});

test("its release run plays a generated route out with the Pells' goods (#409, #440)", async () => {
  const script = fileURLToPath(
    new URL("../scripts/qualify-release-live.mjs", import.meta.url),
  );
  const directory = await mkdtemp(join(tmpdir(), "issue-440-release-"));
  try {
    const output = join(directory, "report.json");
    // Seed 1: on seeds 0 and 3 the harness reads the goblin tally but the
    // replayed press check fails, so the replay's search of the great casks
    // is rolled and misses the goblins' cut, and its take is skipped (#629).
    const result = spawnSync(
      process.execPath,
      [
        script,
        "--dry-run",
        "--generated",
        "--seed",
        "1",
        "--adventure",
        "bramblecote-cider-house",
        "--output",
        output,
        "--max-calls",
        "1",
      ],
      {
        encoding: "utf8",
        env: { ...process.env, OPENAI_API_KEY: "" },
        timeout: 120000,
      },
    );
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(await readFile(output, "utf8"));
    assert.equal(report.generated, true);
    assert.equal(report.adventureId, "bramblecote-cider-house");
    assert.equal(report.ending.kind, "victory");
    assert.equal(report.summary.skipped, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

// #543: a mind or voice way into the strongroom.
const TO_PARLOUR = [
  ["move", "kitchen"],
  ["move", "parlour"],
];
const clocked =
  (band) =>
  ({ checks }) =>
    checks.some(
      ({ id, band: made }) => id === "examine:long-case-clock" && made === band,
    );
const asked =
  (band) =>
  ({ checks }) =>
    checks.some(
      ({ id, band: made }) => id.endsWith("a-spare-key") && made === band,
    );
const tryTake = ({ state, runtime }, itemId) =>
  runtime.handleAction(state, { type: "take", itemId }, createSeededRandom(0));

test("Mr Pell's spare key hangs in the parlour clock, found by Investigation or Perception, and Ressa can tell of it", () => {
  const { check, discovery } = feature("parlour", "long-case-clock");
  assert.deepEqual(
    check.approaches.map(({ skill, dc }) => [skill, dc]),
    [
      ["investigation", 13],
      ["perception", 14],
    ],
  );
  assert.equal(check.bands.failure.text, "Weights, a pendulum, dust.");
  assert.deepEqual(check.bands.success.effects, [
    { type: "discovery", feature: "long-case-clock" },
    { type: "item", item: "pells-spare-key" },
  ]);
  assert.match(discovery, /key/u);
  assert.deepEqual(
    room("parlour").items.map(({ id, kind, hiddenIn }) => [id, kind, hiddenIn]),
    [["pells-spare-key", "key", "long-case-clock"]],
  );
  const ressa = room("lane-gate").creatures.find(
    ({ id }) => id === "ressa-pell",
  );
  const topic = ressa.topics.find(({ id }) => id === "a-spare-key");
  assert.deepEqual(
    topic.check.approaches.map(({ skill, dc }) => [skill, dc]),
    [
      ["insight", 12],
      ["persuasion", 12],
    ],
  );
  // Her answer makes the clock's discovery as a search would.
  assert.deepEqual(
    topic.check.bands.success.effects,
    check.bands.success.effects,
  );
  assert.match(topic.reply, /clock/u);
  assert.match(topic.failure, /I can't think/u);
});

test("a failed search of the clock finds only dust, and the key stays hidden", () => {
  const played = firstJourney(
    cider,
    level1,
    [...TO_PARLOUR, ["examine", "long-case-clock", "investigation"]],
    clocked("failure"),
  );
  assert.notEqual(tryTake(played, "pells-spare-key").rejection, undefined);
});

test("Ressa, asked about a spare key, either sends you to the clock, revealing the key, or is unsure", () => {
  const told = firstJourney(
    cider,
    level1,
    [["talk", "a-spare-key", "persuasion"], ...TO_PARLOUR],
    asked("success"),
  );
  // The key lies revealed in the parlour: taken without searching the clock.
  const taken = tryTake(told, "pells-spare-key");
  assert.equal(taken.rejection, undefined);
  assert.ok(taken.state.inventory.includes("pells-spare-key"));
  const refused = firstJourney(
    cider,
    level1,
    [["talk", "a-spare-key", "insight"], ...TO_PARLOUR],
    asked("failure"),
  );
  assert.notEqual(tryTake(refused, "pells-spare-key").rejection, undefined);
});

test("the spare key opens the Pells' strongroom without the Hayloft fight", () => {
  const { state } = firstJourney(
    cider,
    level1,
    [
      ...TO_PARLOUR,
      ["examine", "long-case-clock", "investigation"],
      ["take", "pells-spare-key"],
      ["move", "kitchen"],
      ["move", "press-house"],
      ["move", "cellar-stair"],
      ["move", "cask-gallery"],
      ["unlock", "strongroom-door"],
      ["move", "pell-strongroom"],
      ["examine", "iron-chest"],
      ["take", "christening-cup"],
      ["take", "pell-savings"],
      ["move", "cask-gallery"],
      ["move", "river-door"],
      ["leave", "river-door"],
    ],
    ({ status }) => status === "victory",
  );
  assert.equal(state.endingId, "out-with-the-pells-goods");
  assert.ok(state.openedDoorIds.includes("strongroom-door"));
  assert.ok(!state.clearedEncounterIds.includes("hayloft-fight"));
  assert.ok(!state.flags.includes("vaults-roused"));
  assert.ok(state.inventory.includes("christening-cup"));
});

test("breaking the strongroom door rouses the vaults, and Corran Vey waits for you at the river door", () => {
  const { state } = firstJourney(
    cider,
    level1,
    [
      ["move", "kitchen"],
      ["move", "press-house"],
      ["move", "cellar-stair"],
      ["move", "cask-gallery"],
      ["break", "strongroom-door"],
      ["move", "pell-strongroom"],
      ["examine", "iron-chest"],
      ["take", "christening-cup"],
      ["move", "cask-gallery"],
      ["move", "river-door"],
      ["leave", "river-door"],
    ],
    ({ status, flags, checks }) =>
      status === "victory" &&
      flags.includes("vaults-roused") &&
      checks.some(
        ({ id, band }) => id === "break:strongroom-door" && band === "success",
      ),
  );
  assert.equal(state.endingId, "out-with-the-pells-goods");
  // He came to the river door from the cider store, which was never entered.
  assert.ok(state.clearedEncounterIds.includes("cider-store-fight"));
  assert.ok(!state.visitedRoomIds.includes("cider-store"));
});

const toPress = [
  ["move", "kitchen"],
  ["move", "press-house"],
];
const down = [
  ["move", "cellar-stair"],
  ["move", "cask-gallery"],
];
const rack = [
  ["examine", "spigot-rack"],
  ["take", "press-seal"],
  ["take", "receipt"],
];
const getOrders = [
  ["move", "bottling-room"],
  ["examine", "farmhands-cot"],
  ["take", "orders"],
  ["move", "cask-gallery"],
];
const up = [
  ["move", "cellar-stair"],
  ["move", "press-house"],
];
const gate = [
  ["move", "kitchen"],
  ["move", "lane-gate"],
];
const post = ["use", "loading-pegs", "receipt"];
const sign = ["use", "bond", "press-seal"];
const river = [
  ["move", "river-door"],
  ["leave", "river-door"],
];
const leave = ["leave", "lane-gate"];
const gallery = [...toPress, ...down, ...rack];
const backed = [
  ...gallery,
  ...getOrders,
  ...up,
  ["examine", "loading-pegs"],
  post,
];
const play = (steps, sheet = level1, seed = 0) =>
  journey(cider, sheet, seed, steps);
const uses = ({ runtime, state }) =>
  runtime
    .projectActions(state)
    .filter((a) => a.action === "use-on" && a.available)
    .map((a) => a.item.id)
    .sort();
const refused = ({ runtime, state }, step) =>
  assert.ok(
    runtime.handleAction(state, routeAction(step), createSeededRandom(0))
      .rejection,
    step.join(" "),
  );

test("either descent recovers the seal without a check on the rack or any conversation", () => {
  for (const path of [
    [...toPress, ...down],
    [
      ["move", "dog-yard"],
      ["move", "well-yard"],
      ["examine", "well-head", "athletics"],
      ["move", "well-bottom"],
      ["move", "cask-gallery"],
    ],
  ]) {
    const { state, runtime } = play([...path, ...rack, ...river]);
    assert.equal(state.endingId, "out-with-the-pells-goods");
    assert.deepEqual(xpOf(runtime, state).at(-1), ["A few things saved", 300]);
  }
  assert.equal(play([leave]).state.endingId, "out-of-bramblecote");
});

test("the seal signs irrevocably even after a promise of testimony and without collecting", () => {
  const offer = play(gallery);
  assert.deepEqual(uses(offer), ["press-seal"]);
  refused(offer, ["take", "settlement"]);
  refused(play([...gallery, ["examine", "cashbox", "investigation"]]), [
    "take",
    "settlement",
  ]);
  const signed = [...backed, ...down, sign];
  const home = play([...signed, ...up, ...gate]);
  assert.deepEqual(uses(home), []);
  refused(home, ["use", "deposition", "orders"]);
  refused(home, ["use", "deposition", "receipt"]);
  const result = play([...signed, ...river]);
  assert.equal(result.state.endingId, "sound-investment");
  assert.equal(result.state.possessions.purse, 0);
});

test("a previous settlement exhausts the cashbox and the shared career award across outcomes", () => {
  const { state, runtime } = play([
    ...gallery,
    sign,
    ["take", "settlement"],
    ...river,
  ]);
  const { xp, coin, possessions } = runtime.projectSettlement(state);
  assert.equal(possessions.purse, 2000);
  assert.deepEqual(coin, [{ id: cider.id + "/settlement", copper: 2000 }]);
  assert.equal(xp.at(-1).xp, 300);
  const prior = {
    ...level1,
    finds: coin.map((x) => x.id),
    xpAwards: xp.map((x) => x.id),
  };
  refused(play([...gallery, sign], prior), ["take", "settlement"]);
  const again = play([...gallery, ...river], prior);
  assert.equal(again.state.endingId, "out-with-the-pells-goods");
  assert.deepEqual(xpOf(again.runtime, again.state), []);
});

test("the ladder shows the prize and the pegs warn what climbing costs before any examination", () => {
  const scene = ({ runtime, state }) => runtime.projectRoom(state);
  const ladder = (room) =>
    room.exits.find((exit) => exit.id === "hayloft").description;
  const pegs = (room) =>
    room.features.find((entry) => entry.id === "loading-pegs").description;
  for (const route of [toPress, [...gallery, ...up]]) {
    const room = scene(play(route));
    assert.match(ladder(room), /Two blades.*strongroom key.*Wick/u);
    assert.match(
      pegs(room),
      /receipt from the vaults.*I keep the key.*talking’s over/u,
    );
    assert.doesNotMatch(pegs(room), /testify/u);
  }
  const allied = scene(play(backed));
  assert.doesNotMatch(ladder(allied), /Two blades/u);
  assert.match(pegs(allied), /agreed to testify/u);
  assert.doesNotMatch(pegs(allied), /send up/u);
});

test("the tally and receipt avert the loft fight and leave both filings open until the first is lodged", () => {
  refused(play([...gallery, ...up]), post);
  const home = [
    ...backed,
    ["move", "hayloft"],
    ["examine", "snagtooths-sack"],
    ["take", "sack-coins"],
    ["move", "press-house"],
    ...gate,
  ];
  const ready = play(home);
  assert.deepEqual(ready.state.clearedEncounterIds, ["press-house-fight"]);
  assert.deepEqual(uses(ready), ["orders", "receipt"]);
  for (const [item, id] of [
    ["orders", "real-thief"],
    ["receipt", "honest-businessman"],
  ]) {
    const lodged = [...home, ["use", "deposition", item]];
    const { runtime, state } = play(lodged);
    assert.deepEqual(uses({ runtime, state }), []);
    assert.deepEqual(
      runtime.projectActions(state).find((a) => a.leaving).leaving,
      {
        ending: {
          id,
          kind: "victory",
          title: cider.endings.find((e) => e.id === id).title,
          xp: 300,
        },
      },
    );
    const out = play([...lodged, leave]);
    assert.equal(out.state.endingId, id);
    assert.equal(xpOf(runtime, out.state).at(-1)[1], 300);
    refused(play([...lodged, ...toPress, ...down]), sign);
  }
});

test("an early loft fight loses the alliance but documents survive even a noisy return", () => {
  const fight = [
    ...toPress,
    ["move", "hayloft"],
    ["move", "press-house"],
    ...down,
    ...rack,
    ...getOrders,
  ];
  const late = play([...fight, ...up, ["examine", "loading-pegs"]], level1, 4);
  assert.equal(journal(late).length, 4);
  assert.deepEqual(progress(late).completed, ["Pell press seal"]);
  assert.ok(late.state.clearedEncounterIds.includes("hayloft-fight"));
  assert.deepEqual(late.state.surrenderedOpponents, []);
  refused(late, post);
  for (const [path, seed] of [
    [fight, 4],
    [[...toPress, ...down, ["break", "strongroom-door"], ...getOrders], 0],
  ]) {
    const { state } = play(
      [...path, ...up, ...gate, ["use", "deposition", "orders"], leave],
      level1,
      seed,
    );
    assert.equal(state.endingId, "real-thief");
    assert.ok(!state.flags.includes("backed"));
    if (seed === 0) {
      assert.ok(state.flags.includes("vaults-roused"));
    }
  }
});

test("meeting Vey before the alarm closes his offer and leaves no second guard at the river", () => {
  const met = [
    ...gallery,
    ["move", "cider-store"],
    ["move", "cask-gallery"],
    ["break", "strongroom-door"],
  ];
  const atGallery = firstJourney(
    cider,
    level1,
    met,
    (s) =>
      s.status === "playing" &&
      s.flags.includes("offer-over") &&
      s.flags.includes("vaults-roused"),
  );
  refused(atGallery, sign);
  const view = atGallery.runtime.projectRoom(atGallery.state);
  assert.doesNotMatch(
    view.exits.find((e) => e.name === "River Door").description,
    /scimitar/u,
  );
});

test("defeat overrides recovery even with the seal", () => {
  const { state } = firstJourney(
    cider,
    level1,
    [...gallery, ...up, ["move", "hayloft"]],
    (s) => s.endingId === "fallen-at-bramblecote",
    { limit: 500 },
  );
  assert.ok(state.flags.includes("family"));
});

test("fleeing the loft or Vey closes that negotiation", () => {
  for (const [route, destinationId, blocked] of [
    [gallery, "cider-store", sign],
    [[...gallery, ...up, ["examine", "loading-pegs"]], "hayloft", post],
  ]) {
    const { state, runtime } = play(route);
    assert.ok(uses({ state, runtime }).includes(blocked[2]));
    const random = createSeededRandom(0);
    const entered = runtime.handleAction(
      state,
      { type: "move", destinationId },
      random,
    );
    const away = runtime.handleAction(
      entered.state,
      { type: "flee", destinationId: state.roomId },
      random,
    );
    assert.equal(away.rejection, undefined);
    assert.equal(away.state.roomId, state.roomId);
    refused({ runtime, state: away.state }, blocked);
    if (destinationId === "hayloft") {
      assert.deepEqual(
        progress({ runtime, state: away.state }),
        progress({ runtime, state }),
      );
      assert.deepEqual(journal(away), journal({ state }));
    }
  }
});

test("the settlement follows treasure settings and pays only on collection", () => {
  for (const treasureFound of [50, 75, 100, 150]) {
    const runtime = createFifthRuntime(
      cider,
      level1,
      {},
      { ...DEFAULT_SETTINGS, treasureFound },
    );
    const random = createSeededRandom(0);
    // The approach collects no coin or art, so each setting starts from the same signed state.
    let { state } = play([...gallery, sign]);
    for (const step of [["take", "settlement"], ...river]) {
      const result = runtime.handleAction(state, routeAction(step), random);
      assert.equal(result.rejection, undefined);
      state = result.state;
    }
    assert.equal(state.endingId, "sound-investment");
    assert.equal(
      runtime.projectSettlement(state).possessions.purse,
      20 * treasureFound,
    );
  }
});

test("indiscriminate interaction never files a case across four classes and six paths", () => {
  const paths = [
    {},
    ...cider.routes.map((route) => ({ route })),
    ...regionSweeps(cider).map((sweep) => ({ sweep })),
  ].map((options) => [GATE_STYLE, options]);
  let signed = 0;
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({
      percentiles: [WEAKEST_PERCENTILE],
      classId,
    });
    const sheet = characterAtLevel(
      dice,
      1,
      undefined,
      false,
      undefined,
      classId,
    );
    for (const [style, options] of [...paths, [XP_STYLE, {}]]) {
      for (let seed = 0; seed < 50; seed++) {
        const run = playAdventure(
          createFifthRuntime(cider, sheet),
          style,
          seed,
          options,
        );
        if (run.uses.includes("bond:press-seal")) {
          signed++;
        }
        assert.ok(
          !run.uses.some((id) => id.startsWith("deposition:")),
          [classId, style, seed, run.endingId].join(" "),
        );
      }
    }
  }
  assert.ok(signed > 0);
});

const journal = ({ state }) => journalView({ adventure: cider, state });
const progress = ({ state, runtime }) =>
  objectiveView({ adventure: cider, state, runtime });
test("the journal separates buyer, payee, deliveries and commission without relying on dialogue", () => {
  const ids = (steps) => journal(play(steps)).map((entry) => entry.id);
  assert.deepEqual(ids([leave]), []);
  assert.deepEqual(ids([...toPress, ...down]), ["shipment", "buyer"]);
  assert.deepEqual(ids(gallery), ["shipment", "buyer"]);
  const count = ["examine", "loading-pegs"];
  const early = [...toPress, count, ...down, ...rack];
  const late = [...gallery, ...up, count];
  assert.deepEqual(ids(early), ["shipment", "buyer", "shortfall"]);
  assert.deepEqual(ids(late), ids(early));
  assert.deepEqual(ids([...late, count]), ids(early));
  assert.deepEqual(ids([...late, post]), [
    "shipment",
    "buyer",
    "commission",
    "shortfall",
  ]);
  assert.deepEqual(progress(play([...late, post])), progress(play(late)));
  assert.deepEqual(ids([...early, ...getOrders]), ids([...late, post]));
  assert.deepEqual(progress(play(early)).completed, ["Pell press seal"]);
  const signed = play([...early, sign, ...getOrders]);
  assert.equal(journal(signed).length, 4);
  assert.match(progress(signed).decision, /case is closed/u);
  assert.deepEqual(progress(signed).completed, ["Pell press seal"]);
  const filed = play([...backed, ...gate, ["use", "deposition", "orders"]]);
  assert.match(progress(filed).decision, /Orders filed/u);
  assert.deepEqual(progress(filed).completed, ["Pell press seal"]);
});

test("alternate observations support only their own claims", () => {
  const { state } = play(gallery);
  for (const observation of [
    { talkedTopicIds: ["the-river-man"] },
    { examinedFeatureIds: ["spigot-rack", "chalk-tally"] },
    { examinedFeatureIds: ["spigot-rack", "tally-slate"] },
  ]) {
    const entries = journal({ state: { ...state, ...observation } });
    assert.deepEqual(
      entries.map((e) => e.id),
      ["shipment", "buyer", "shortfall"],
    );
    assert.match(entries.at(-1).evidence.join(" "), /twelve.*seven/u);
  }
  const well = journal({
    state: {
      ...state,
      visitedRoomIds: ["lane-gate", "well-yard", "well-bottom"],
      examinedFeatureIds: [],
    },
  });
  assert.deepEqual(
    well.map((e) => e.id),
    ["shipment", "buyer"],
  );
  assert.doesNotMatch(JSON.stringify(well), /receipt|Snagtooth|hired/u);
});
