// The King's Witness (#684). Keep tests of the existing obstacles alongside the new case.
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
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
  PLAY_STYLES,
  percentileCharacters,
  playAdventure,
  REACTION_POLICIES,
  regionSweeps,
  requiredPath,
  WEAKEST_PERCENTILE,
} from "../dist/balance-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { startSavedAdventureOverHttp } from "../dist/dm-evaluation-5e.js";
import { generateReleaseRun, playReleaseRun } from "../dist/release-run-5e.js";
import { createSeededRandom } from "../dist/random.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import {
  levelFourCareerLibrary,
  testFighterAt,
} from "../dist/test-fighter-5e.js";
import { treasureBudget } from "../dist/treasure-5e.js";
import { dice } from "./fixtures/engine-dice.mjs";
import { firstJourney, xpOf } from "./fixtures/module-journey.mjs";
import { narratingDm } from "./fixtures/session-layout.mjs";

const lodge = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "thornwood-lodge",
);
const room = (id) => lodge.rooms.find((entry) => entry.id === id);
const feature = (roomId, id) =>
  room(roomId).features.find((entry) => entry.id === id);

import { journalView } from "../dist/journal-5e.js";
import { objectiveView } from "../dist/objectives-5e.js";
import { settleCharacter } from "../dist/character-5e.js";
import { journey } from "./fixtures/module-journey.mjs";
const cut = ["move", "oak-cut"],
  gate = ["move", "forest-gate"];
const warrant = [
  ["examine", "reeves-notice"],
  ["take", "reeves-warrant"],
];
test("the 16-room plan puts the public warning ahead of both routes", () => {
  assert.equal(lodge.rooms.length, 16);
  assert.equal(lodge.passages.length, 20);
  assert.deepEqual(
    lodge.rooms.filter((r) => r.exit).map((r) => r.id),
    ["forest-gate", "drovers-camp"],
  );
  assert.deepEqual(
    lodge.rooms.filter((r) => r.restSite).map((r) => r.id),
    ["falconers-mews", "sheepfold"],
  );
  for (const r of lodge.rooms.filter((r) => r.exit)) {
    assert.ok(
      r.items.every(
        (i) => !["treasure", "coin", "caster-item", "gear"].includes(i.kind),
      ),
    );
  }
  assert.deepEqual(lodge.recommendedLevels, { min: 4, max: 5 });
  assert.match(room("oak-cut").description, /Bramble.*whistle/u);
  assert.deepEqual(requiredPath(lodge).departure, {
    flag: "job-paid",
    planned: true,
  });
  assert.ok(requiredPath(lodge).roomIds.includes("kennel-yard"));
  assert.ok(requiredPath(lodge).roomIds.includes("lodge-hall"));
  const conditional = structuredClone(lodge);
  const box = conditional.rooms
    .flatMap((r) => r.features)
    .find((f) => f.id === "hesk-strongbox");
  box.uses.find((u) => u.item === "spare-key").offeredWhile = "order-proved";
  assert.deepEqual(requiredPath(conditional).departure, {
    flag: "job-paid",
    planned: false,
  });
  assert.equal(lodge.routes[0].rooms[0], "oak-cut");
  assert.deepEqual(
    lodge.regions.map((r) => r.wandering.every),
    [4, 4],
  );
  assert.equal(findableValue(lodge), 90080);
  assert.ok(findableValue(lodge) + 27500 <= treasureBudget(5, true));
  assert.deepEqual(
    lodge.rooms.flatMap((r) =>
      r.creatures.flatMap((c) => (c.merchant ? [c.merchant.stock] : [])),
    ),
    [
      ["longsword", "greatsword"],
      ["shield", "chain-shirt", "chain-mail"],
    ],
  );
  assert.deepEqual(
    lodge.encounters
      .filter((e) => e.opponents.some((o) => o.boss))
      .map((e) => e.id),
    ["solar-captain", "keep-reaver"],
  );
  assert.equal(
    lodge.encounters.find((e) => e.id === "yard-hound").lurking,
    true,
  );
});
const level5 = testFighterAt(5);
const runtime = createFifthRuntime(lodge, level5);

function accepted(state, action, random) {
  const result = runtime.handleAction(state, action, random);
  assert.equal(result.rejection, undefined, result.rejection?.reason);
  if (random.remaining !== undefined) {
    assert.equal(random.remaining(), 0, "every queued die is drawn");
  }
  return result.state;
}

const begun = accepted(runtime.createSession(), { type: "begin" }, dice());
/** The exits offered from the current room, by passage. */
const exits = (state) =>
  runtime
    .projectActions(state)
    .filter(({ action, available }) => action === "move" && available)
    .map(({ target }) => target.id);
const POACHERS = { type: "talk", topicId: "the-poachers-path" };

const atCut = (s) =>
  accepted(s, { type: "move", destinationId: "oak-cut" }, dice());
test("winning Brann over with Persuasion opens the poachers' path to the hide", () => {
  assert.deepEqual(exits(begun), ["oak-cut"]);
  // 15 − 1 = 14 meets DC 14.
  const talked = accepted(
    begun,
    { ...POACHERS, approach: "persuasion" },
    dice([20, 15]),
  );
  assert.deepEqual(exits(atCut(talked)), [
    "forest-gate",
    "kennel-yard",
    "poachers-hide",
    "drovers-camp",
  ]);
});

test("failing to frighten Brann leaves the path hidden, and he won't be asked again", () => {
  // 10 − 1 = 9 misses DC 16.
  const talked = accepted(
    begun,
    { ...POACHERS, approach: "intimidation" },
    dice([20, 10]),
  );
  assert.deepEqual(exits(atCut(talked)), [
    "forest-gate",
    "kennel-yard",
    "drovers-camp",
  ]);
  const again = runtime.handleAction(
    talked,
    { ...POACHERS, approach: "persuasion" },
    dice(),
  );
  assert.equal(again.rejection?.code, "already-asked");
});

/** The Fighter at the drovers' camp, up the hunt ride. */
const atCamp = accepted(
  atCut(begun),
  { type: "move", destinationId: "drovers-camp" },
  dice(),
);
const TRACK = { type: "talk", topicId: "the-sheep-track" };

test("winning Wenna over with Persuasion opens the sheep track to the watchtower", () => {
  assert.deepEqual(exits(atCamp), ["oak-cut", "sheepfold", "outer-ditch"]);
  // 14 − 1 = 13 meets DC 13.
  const talked = accepted(
    atCamp,
    { ...TRACK, approach: "persuasion" },
    dice([20, 14]),
  );
  assert.deepEqual(exits(talked), [
    "oak-cut",
    "sheepfold",
    "watchtower",
    "outer-ditch",
  ]);
});

test("failing to win Wenna over leaves the track closed, and she won't be asked again", () => {
  // 10 − 1 = 9 misses DC 15.
  const talked = accepted(
    atCamp,
    { ...TRACK, approach: "intimidation" },
    dice([20, 10]),
  );
  assert.ok(!exits(talked).includes("watchtower"));
  assert.equal(
    runtime.handleAction(talked, { ...TRACK, approach: "persuasion" }, dice())
      .rejection?.code,
    "already-asked",
  );
});

/** A level-5 Fighter who has won the kennel yard on a seed, with what `route` took. */
const afterKennel = (route) =>
  firstJourney(
    lodge,
    level5,
    [cut, ["move", "kennel-yard"], ...route],
    ({ status, encounter }) =>
      status === "playing" && encounter?.outcome !== "ongoing",
  ).state;
const yard = afterKennel([]);
const FEED = [
  ["move", "lodge-kitchen"],
  ["examine", "larder-hooks"],
  ["take", "venison-haunch"],
  ["use", "serving-hatch", "venison-haunch"],
];
const kitchen = afterKennel(FEED);

test("from the kennel yard the way into the hall is through the kitchen, which the poachers' hide reaches round the yard", () => {
  assert.deepEqual(exits(yard), ["oak-cut", "falconers-mews", "lodge-kitchen"]);
  assert.deepEqual(exits(kitchen), [
    "poachers-hide",
    "kennel-yard",
    "lodge-hall",
  ]);
});

test("the haunch thrown through the serving hatch feeds the bear, which lets you into the hall without a fight", () => {
  assert.ok(kitchen.flags.includes("bear-fed"));
  // The haunch is gone into the pit.
  assert.ok(!kitchen.inventory.includes("venison-haunch"));
  assert.ok(kitchen.usedItemIds.includes("venison-haunch"));
  const inside = accepted(
    kitchen,
    { type: "move", destinationId: "lodge-hall" },
    dice([100, 99]),
  );
  assert.equal(inside.roomId, "lodge-hall");
  assert.equal(inside.encounter, undefined);
  // The hatch and the chain say the bear is busy; a fed bear gives no XP.
  for (const [roomId, id] of [
    ["lodge-kitchen", "serving-hatch"],
    ["lodge-hall", "bear-chain"],
  ]) {
    assert.equal(feature(roomId, id).changed[0].when, "bear-fed");
  }
  assert.ok(!inside.clearedEncounterIds.includes("hall-bear"));
});

test("an unfed bear fights, and its chain is a fight action that can haul it off its feet", () => {
  const fight = runtime.handleAction(
    afterKennel([["move", "lodge-kitchen"]]),
    { type: "move", destinationId: "lodge-hall" },
    createSeededRandom(0),
  ).state;
  assert.equal(fight.encounter?.outcome, "ongoing");
  assert.deepEqual(
    runtime
      .projectActions(fight)
      .filter(({ action }) => action === "use-feature")
      .map(({ feature: used, target, approach }) => [
        used.id,
        target.id,
        approach.id,
      ]),
    [
      ["bear-chain", "baiting-bear", "athletics"],
      ["bear-chain", "baiting-bear", "strength"],
    ],
  );
  const { fightAction } = feature("lodge-hall", "bear-chain");
  assert.equal(fightAction.once, "fight");
  assert.deepEqual(fightAction.bands.success.effects, [
    { type: "condition", condition: "prone", turns: 1 },
  ]);
  assert.equal(fightAction.bands.failure.effects, undefined);
});

/** A level-5 Fighter in the hall, the bear fed, with what `route` took. */
const inHall = (route = []) =>
  afterKennel([...route, ...FEED, ["move", "lodge-hall"]]);
const hall = inHall();
const TROPHY = { type: "examine", targetId: "trophy-wall" };
const visible = (state) =>
  runtime
    .projectActions(state)
    .filter(({ action, available }) => action === "take" && available)
    .map(({ target }) => target.id);

test("a success on the trophy wall reveals the topaz", () => {
  // 12 + 3 = 15 meets DC 15.
  const found = accepted(
    hall,
    { ...TROPHY, approach: "perception" },
    dice([20, 12]),
  );
  assert.deepEqual(visible(found), ["trophy-topaz"]);
  const wall = runtime
    .projectRoom(found)
    .features.find(({ id }) => id === TROPHY.targetId);
  assert.equal(wall.foundItems, "Topaz");
  assert.doesNotMatch(wall.outcome, /vial/u);
});

test("a success by 5 on the trophy wall reveals the topaz and a potion", () => {
  // 12 + 1 = 13 meets History's DC 13; 17 + 1 = 18 is 5 over.
  const found = accepted(
    hall,
    { ...TROPHY, approach: "history" },
    dice([20, 17]),
  );
  assert.deepEqual(visible(found), ["trophy-topaz", "trophy-potion"]);
});

test("a failure by 5 on the trophy wall brings the antlers down for 1d6 piercing", () => {
  // 2 + 3 = 5, failure by 5 or more against DC 15.
  const hurt = accepted(
    hall,
    { ...TROPHY, approach: "perception" },
    dice([20, 2], [6, 4]),
  );
  assert.equal(hurt.character.hp, hall.character.hp - 4);
  assert.deepEqual(visible(hurt), []);
});

test("the trophy wall may be searched again only once you hold the Hooded Lantern", () => {
  // 8 + 3 = 11: failure, not by 5.
  const missed = accepted(
    hall,
    { ...TROPHY, approach: "perception" },
    dice([20, 8]),
  );
  const refused = runtime.handleAction(
    missed,
    { ...TROPHY, approach: "perception", retry: true },
    dice(),
  );
  assert.deepEqual(refused.rejection, {
    code: "no-retry",
    reason: "Nothing lets you try the Trophy Wall again.",
  });
  const lit = { ...missed, inventory: [...missed.inventory, "hooded-lantern"] };
  const found = accepted(
    lit,
    { ...TROPHY, approach: "perception", retry: true },
    dice([20, 12]),
  );
  assert.deepEqual(visible(found), ["trophy-topaz"]);
});

test("the King's Hanger hangs over the hearth", () => {
  const found = accepted(
    hall,
    { type: "examine", targetId: "hall-hearth" },
    dice(),
  );
  assert.ok(visible(found).includes("oath-blade"));
});

// #633: Hesk's strongbox in the hall, opened by his spare key or his own,
// and his solar door, which a letter of the Reeve's opens.
const BOX = { type: "examine", targetId: "hesk-strongbox" };
const USE = (featureId, itemId) => ({ type: "use-on", featureId, itemId });
/** `state` holding `items` as well, as if found. */
const holding = (state, ...items) => ({
  ...state,
  inventory: [...state.inventory, ...items],
});
const topicsOffered = (state) =>
  runtime
    .projectActions(state)
    .filter(({ action, available }) => action === "talk" && available)
    .map(({ target }) => target.id);

test("the hall's only way on is the gallery stair to the solar", () => {
  assert.deepEqual(exits(hall), ["lodge-kitchen", "captains-solar"]);
});

test("reading Hesk's strongbox with Insight finds the lid scratched: the horn is held for the King", () => {
  const read = runtime.handleAction(
    hall,
    { ...BOX, approach: "insight" },
    dice([20, 20]),
  );
  assert.equal(read.rejection, undefined);
  assert.match(
    runtime.renderResult(read),
    /"The horn of the King's Verderer, held for the King\."/u,
  );
  // Reading it opens nothing: the box needs a key.
  assert.deepEqual(visible(read.state), []);
  const missed = accepted(
    hall,
    { ...BOX, approach: "investigation" },
    dice([20, 1]),
  );
  assert.deepEqual(visible(missed), []);
});

test("Hesk's spare key from the kennel opens the strongbox on the verderer's horn and Hesk's gold", () => {
  const keyed = inHall([
    ["examine", "hounds-kennel"],
    ["take", "spare-key"],
  ]);
  const opened = accepted(keyed, USE("hesk-strongbox", "spare-key"), dice());
  assert.deepEqual(visible(opened), ["hunting-horn", "hesk-gold"]);
  const taken = accepted(
    opened,
    { type: "take", itemId: "hunting-horn" },
    dice(),
  );
  assert.ok(taken.flags.includes("horn-held"));
  // His own key opens it too.
  accepted(
    holding(hall, "hesks-key"),
    USE("hesk-strongbox", "hesks-key"),
    dice(),
  );
});

/**
 * A level-5 Fighter in the hall who never set foot in the kennel yard: she
 * talked Brann round for the poachers' path, came round the yard into the
 * kitchen and fed the bear. Hesk's door is still open to her.
 */
const quiet = firstJourney(
  lodge,
  level5,
  [
    ["talk", "the-poachers-path", "persuasion"],
    cut,
    ["move", "poachers-hide"],
    ...FEED,
    ["move", "lodge-hall"],
  ],
  ({ status, roomId, encounter }) =>
    status === "playing" && roomId === "lodge-hall" && encounter === undefined,
  { limit: 200 },
).state;
test("Wenna sells the Reeve's letter only until the portcullis is forced, and her satchel tells where the Reaver keeps the rest", () => {
  const camp = holding(atCamp, "reeves-warrant");
  const roused = { ...camp, flags: [...camp.flags, "reaver-roused"] };
  assert.ok(topicsOffered(camp).includes("the-letters"));
  assert.ok(!topicsOffered(roused).includes("the-letters"));
  assert.notEqual(
    runtime.handleAction(
      { ...roused, possessions: { ...roused.possessions, purse: 4000 } },
      USE("wennas-satchel", "reeves-warrant"),
      dice(),
    ).rejection,
    undefined,
  );
  // Insight finds the clue to the keep's false bottom, which then needs no
  // roll there.
  const read = accepted(
    atCamp,
    { type: "examine", targetId: "wennas-satchel", approach: "insight" },
    dice([20, 20]),
  );
  assert.ok(
    runtime
      .projectRoom(read)
      .features.find(({ id }) => id === "wennas-satchel")
      .discovery.includes("false bottom"),
  );
  const { check } = feature("keep-hall", "reaver-strongbox");
  assert.deepEqual(check.noRollWhen, {
    type: "discovered",
    feature: "wennas-satchel",
    name: "Wenna's word on the false bottom",
  });
  assert.deepEqual(check.bands.success.effects.slice(-3, -1), [
    { type: "item", item: "reeves-letter" },
    { type: "item", item: "keep-jade" },
  ]);
  assert.deepEqual(
    check.approaches.map(({ skill, dc }) => [skill, dc]),
    [
      ["investigation", 14],
      ["arcana", 14],
    ],
  );
});

const SEARCH = { type: "search", roomId: "lodge-hall" };
const DISARM = { type: "disarm", trapId: "gallery-man-trap" };

test("the man-trap on the gallery stair is found with Perception and disarmed at advantage with the Trapper's Tongs", () => {
  // 11 + 3 = 14 meets the find DC 14.
  const found = accepted(hall, SEARCH, dice([20, 11]));
  // 3 + 2 = 5 fails; 12 + 2 = 14 meets DC 14, at advantage.
  const tonged = { ...found, inventory: [...found.inventory, "trap-tongs"] };
  const disarmed = runtime.handleAction(
    tonged,
    DISARM,
    dice([20, 3], [20, 12]),
  );
  assert.equal(disarmed.rejection, undefined, disarmed.rejection?.reason);
  assert.match(
    runtime.renderResult(disarmed),
    /at advantage \(Trapper's Tongs\)/u,
  );
  // Without the tongs, one d20: 12 + 2 = 14 disarms it as well.
  accepted(found, DISARM, dice([20, 12]));
});

// The Wolfstone's checks (#289), at level 4: Athletics +5, Acrobatics +2.
const level4 = testFighterAt(4);
const wolfstone = createFifthRuntime(lodge, level4);

/**
 * A level-4 Fighter who has killed the Reaver's wolf on a seed and stands in
 * the ditch before the portcullis, with the crowbar or without.
 */
const ditchAfterWolf = (route) =>
  firstJourney(
    lodge,
    level4,
    [cut, ["move", "drovers-camp"], ...route, ["move", "outer-ditch"]],
    ({ status, roomId, encounter }) =>
      status === "playing" &&
      roomId === "outer-ditch" &&
      encounter?.outcome !== "ongoing",
  ).state;
const atPortcullis = ditchAfterWolf([
  ["examine", "drovers-cart"],
  ["take", "crowbar"],
]);
const FORCE = { type: "force", doorId: "rusted-portcullis" };
const levelFourExits = (state) =>
  wolfstone
    .projectActions(state)
    .filter(({ action, available }) => action === "move" && available)
    .map(({ target }) => target.id);

function forced(state, action, random) {
  const result = wolfstone.handleAction(state, action, random);
  assert.equal(result.rejection, undefined, result.rejection?.reason);
  assert.equal(random.remaining(), 0, "every queued die is drawn");
  return result;
}

// Forcing the portcullis is loud in every band (#544): it rouses the
// Wolfstone, which rolls the region's wandering table (a d100 of 99 brings
// nothing).
test("with the crowbar, Remarkable Athlete forces the portcullis at advantage: the better of two d20s", () => {
  // 4 + 5 = 9 fails; 12 + 5 = 17 beats DC 15.
  const result = forced(
    atPortcullis,
    FORCE,
    dice([20, 4], [20, 12], [100, 99]),
  );
  assert.match(
    wolfstone.renderResult(result),
    /^Athletics check, at advantage \(Remarkable Athlete\)/u,
  );
  assert.ok(levelFourExits(result.state).includes("gatehouse"));
});

test("without a lever, the portcullis cancels Remarkable Athlete: one d20", () => {
  // 12 + 5 = 17 beats DC 15, on a single die.
  const result = forced(ditchAfterWolf([]), FORCE, dice([20, 12], [100, 99]));
  assert.ok(levelFourExits(result.state).includes("gatehouse"));
});

test("a portcullis that holds may be tried again for 1d4 bludgeoning damage", () => {
  // The alarm's wandering roll waits while Tactical Mind is offered for the
  // failed check (and the retry, taking that offer away, doesn't roll it).
  const held = forced(atPortcullis, FORCE, dice([20, 3], [20, 4])).state;
  assert.ok(!levelFourExits(held).includes("gatehouse"));
  assert.ok(held.flags.includes("wolfstone-roused"));
  const { state } = forced(
    held,
    { ...FORCE, retry: true },
    dice([4, 2], [20, 15], [20, 1]),
  );
  assert.equal(state.character.hp, held.character.hp - 2);
  assert.ok(levelFourExits(state).includes("gatehouse"));
});

test("the rampart's loose stones are a fight action against the wolf, once an adventure, for 2d6", () => {
  const camp = wolfstone.handleAction(
    atCut(begun),
    { type: "move", destinationId: "drovers-camp" },
    dice(),
  ).state;
  const fight = wolfstone.handleAction(
    camp,
    { type: "move", destinationId: "outer-ditch" },
    createSeededRandom(0),
  ).state;
  assert.equal(fight.encounter?.outcome, "ongoing");
  assert.deepEqual(
    wolfstone
      .projectActions(fight)
      .filter(({ action }) => action === "use-feature")
      .map(({ feature: used, target }) => [used.id, target.id]),
    [
      ["rampart-stones", "reavers-wolf"],
      ["rampart-stones", "reavers-wolf"],
    ],
  );
  const { fightAction } = feature("outer-ditch", "rampart-stones");
  assert.equal(fightAction.once, "adventure");
  assert.deepEqual(
    fightAction.check.approaches.map(({ skill, ability, dc }) => [
      skill ?? ability,
      dc,
    ]),
    [
      ["athletics", 14],
      ["strength", 14],
    ],
  );
  assert.deepEqual(fightAction.bands.success.effects, [
    {
      type: "damage",
      dice: 2,
      sides: 6,
      modifier: 0,
      damageType: "bludgeoning",
    },
  ]);
});

/** The same Fighter in the gatehouse, the portcullis forced. */
const inGatehouse = forced(
  forced(atPortcullis, FORCE, dice([20, 20], [20, 20], [100, 99])).state,
  { type: "move", destinationId: "gatehouse" },
  dice(),
).state;
const CROSS = { type: "examine", targetId: "rope-bridge" };

test("crossing the rope bridge with Acrobatics opens the way to the keep", () => {
  assert.deepEqual(levelFourExits(inGatehouse), [
    "outer-ditch",
    "guardroom",
    "undercroft",
  ]);
  // 11 + 2 = 13 meets DC 13.
  const { state } = forced(
    inGatehouse,
    { ...CROSS, approach: "acrobatics" },
    dice([20, 11]),
  );
  assert.deepEqual(levelFourExits(state), [
    "outer-ditch",
    "guardroom",
    "undercroft",
    "keep-hall",
  ]);
});

test("the Knotted Rope gives the Acrobatics approach advantage", () => {
  // 2 + 2 = 4 fails; 11 + 2 = 13 meets DC 13, at advantage.
  const roped = {
    ...inGatehouse,
    inventory: [...inGatehouse.inventory, "knotted-rope"],
  };
  const { state } = forced(
    roped,
    { ...CROSS, approach: "acrobatics" },
    dice([20, 2], [20, 11]),
  );
  assert.ok(levelFourExits(state).includes("keep-hall"));
});

test("failing the bridge by 5 drops you 2d6 and closes it for good: the undercroft is still the way on", () => {
  // 1 + 2 = 3, failure by 5 or more against DC 13.
  const { state } = forced(
    inGatehouse,
    { ...CROSS, approach: "acrobatics" },
    dice([20, 1], [6, 3], [6, 4]),
  );
  assert.equal(state.character.hp, inGatehouse.character.hp - 7);
  assert.deepEqual(levelFourExits(state), [
    "outer-ditch",
    "guardroom",
    "undercroft",
  ]);
  assert.equal(
    wolfstone.handleAction(
      state,
      { ...CROSS, approach: "acrobatics", retry: true },
      dice(),
    ).rejection?.code,
    "no-retry",
  );
});

test("a plain failure on the bridge may be tried again for 1d4 bludgeoning damage", () => {
  // 8 + 2 = 10: failure, not by 5.
  const balked = forced(
    inGatehouse,
    { ...CROSS, approach: "acrobatics" },
    dice([20, 8]),
  ).state;
  assert.ok(!levelFourExits(balked).includes("keep-hall"));
  const { state } = forced(
    balked,
    { ...CROSS, approach: "acrobatics", retry: true },
    dice([4, 1], [20, 15]),
  );
  assert.equal(state.character.hp, balked.character.hp - 1);
  assert.ok(levelFourExits(state).includes("keep-hall"));
});

const POTION_AND_LANTERN = [
  ["examine", "woodpile"],
  ["take", "hooded-lantern"],
];
const KENNEL_LOOT = [
  cut,
  ["move", "kennel-yard"],
  ["examine", "hounds-kennel"],
  ["take", "hunting-cup"],
  ["take", "kennel-gold"],
  ["take", "spare-key"],
];
/** Into the hall with the bear fed, then the horn out of Hesk's strongbox. */
const HORN = [
  ...FEED,
  ["move", "lodge-hall"],
  ["use", "hesk-strongbox", "spare-key"],
  ["take", "hunting-horn"],
  ["take", "hesk-gold"],
];
const OUT = [
  ["move", "lodge-kitchen"],
  ["move", "kennel-yard"],
  cut,
  gate,
  ["use", "receiving-desk", "hunting-horn"],
  ["leave", "forest-gate"],
];

test("a level-4 Fighter wins the kennel yard, opens Hesk's strongbox with his spare key and walks out with the horn", () => {
  const { state, runtime: played } = firstJourney(
    lodge,
    level4,
    [...POTION_AND_LANTERN, ...KENNEL_LOOT, ...HORN, ...OUT],
    ({ status }) => status === "victory",
  );
  assert.equal(state.endingId, "out-with-the-horn");
  assert.ok(state.usedItemIds.includes("hunting-horn"));
  assert.equal(state.possessions.purse, 3000 + 3000);
  // The career's path through the Lodge (#444): a career enters at level 4
  // with about 2,950 XP, and the kennel fight and the ending's 3,800 take it
  // past level 5's 6,500.
  const [fought, ending] = xpOf(played, state);
  assert.match(fought[0], /Bramble/u);
  assert.ok(fought[1] >= 200);
  assert.deepEqual(ending, ["An honest day's work", 3800]);
  assert.ok(2950 + fought[1] + ending[1] >= 6500);
});

test("the kennel yard can still win at level 4, potion and all", () => {
  const { state } = firstJourney(
    lodge,
    level4,
    [...POTION_AND_LANTERN, cut, ["move", "kennel-yard"]],
    ({ status }) => status === "defeat",
  );
  assert.equal(state.endingId, "fallen-in-the-thornwood");
});

test("taking the lantern and leaving is escaping without the horn", () => {
  const { state, runtime: played } = firstJourney(
    lodge,
    level4,
    [...POTION_AND_LANTERN, ["leave", "forest-gate"]],
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "out-empty-handed");
  assert.deepEqual(xpOf(played, state), []);
});

test("a level-4 Fighter kills the Reaver's wolf, forces the portcullis and leaves by the drovers' camp with the bell and the bloodstone, but not the horn: no ending award", () => {
  const { state, runtime: played } = firstJourney(
    lodge,
    level4,
    [
      cut,
      ["move", "drovers-camp"],
      ["examine", "drovers-cart"],

      ["take", "crowbar"],
      ["move", "outer-ditch"],
      ["examine", "wolf-lair", "survival"],
      ["take", "drovers-purse"],
      ["take", "silver-bell"],
      ["force", "rusted-portcullis"],
      ["move", "gatehouse"],
      ["examine", "guard-locker"],
      ["take", "bloodstone"],
      ["move", "outer-ditch"],
      ["move", "drovers-camp"],
      ["leave", "drovers-camp"],
    ],
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "left-with-finds");
  for (const id of ["silver-bell", "bloodstone"]) {
    assert.ok(state.inventory.includes(id), id);
  }
  assert.deepEqual(xpOf(played, state), [["Defeated Reaver's Wolf", 200]]);
  // The noise at the gate sent the Reaver down to the falconer's mews.
  assert.ok(state.flags.includes("reaver-roused"));
});

test("a level-5 Fighter feeds the bear, takes the King's Hanger, the topaz and the horn, and walks out", () => {
  const { state } = firstJourney(
    lodge,
    level5,
    [
      ...POTION_AND_LANTERN,
      ...KENNEL_LOOT,
      ...FEED,

      ["move", "lodge-hall"],
      ["use", "hesk-strongbox", "spare-key"],
      ["take", "hunting-horn"],
      ["examine", "hall-hearth"],
      ["take", "oath-blade"],
      ["examine", "trophy-wall", "history"],
      ["take", "trophy-topaz"],
      ...OUT,
    ],
    ({ status }) => status === "victory",
  );
  assert.equal(state.endingId, "out-with-the-horn");
  assert.ok(!state.clearedEncounterIds.includes("hall-bear"));
  // Taking the oath token is not a royal award.
  assert.ok(!state.possessions.stowed.includes("shortsword-plus-1"));
});
const RELEASE_SEED = 1;

test("the release run plays the lodge's generated route from the saved 4,100 XP Ada, feeds the bear and walks out with the horn at level 5, through the server to the library file", async () => {
  const directory = await mkdtemp(join(tmpdir(), "issue-291-"));
  const libraryPath = join(directory, "characters.json");
  await writeFile(libraryPath, JSON.stringify(levelFourCareerLibrary()));
  const server = await startFifthBrowserServer({
    libraryPath,
    seed: RELEASE_SEED,
    dmModel: narratingDm(),
    // shipped-modules.test.mjs gates every shipped module; skip it here.
    qualifies: () => true,
  });
  try {
    const [{ sheet }] = levelFourCareerLibrary().characters;
    const { session, turns } = await playReleaseRun({
      url: server.url,
      session: await startSavedAdventureOverHttp(server.url, "thornwood-lodge"),
      ...generateReleaseRun(lodge, sheet, { seed: RELEASE_SEED }),
    });
    assert.equal(session.status, "victory");
    assert.equal(session.ending.kind, "victory");
    assert.deepEqual(
      turns.filter(({ skipped }) => skipped !== undefined),
      [],
    );
    assert.ok(turns.some(({ intent }) => intent === "use-on kennel-call"));
    // The cautious run feeds the bear on its way through the kitchen, so
    // the hall is no fight.
    assert.ok(turns.some(({ intent }) => intent === "use-on serving-hatch"));
    // The objective needs the horn (#633): the kennel's spare key opens
    // Hesk's strongbox on it.
    assert.ok(turns.some(({ intent }) => intent === "take hunting-horn"));
    assert.ok(
      !turns.some(
        ({ phase, room }) => phase === "fight" && room === "lodge-hall",
      ),
    );
    assert.match(turns.at(-1).intent, /^leave /u);
    // The ending's 3,800 and a fight take Ada from level 4 to level 5.
    assert.ok(session.ending.rewards.totalXp >= sheet.xp + 3800);
    assert.equal(session.ending.rewards.level, 5);
    const [ada] = JSON.parse(await readFile(libraryPath, "utf8")).characters;
    assert.equal(ada.session, undefined);
    assert.deepEqual(
      [ada.sheet.level, ada.sheet.xp],
      [5, session.ending.rewards.totalXp],
    );
  } finally {
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("the live release script plays the lodge's generated route with --adventure thornwood-lodge", async () => {
  const script = fileURLToPath(
    new URL("../scripts/qualify-release-live.mjs", import.meta.url),
  );
  const env = { ...process.env, OPENAI_API_KEY: "" };
  const directory = await mkdtemp(join(tmpdir(), "issue-291-script-"));
  try {
    const output = join(directory, "report.json");
    const result = spawnSync(
      process.execPath,
      [
        script,
        "--dry-run",
        "--adventure",
        "thornwood-lodge",
        "--output",
        output,
        "--max-calls",
        "10",
      ],
      { encoding: "utf8", env, timeout: 60000 },
    );
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(await readFile(output, "utf8"));
    assert.equal(report.issue, 291);
    assert.equal(report.generated, true);
    assert.equal(report.adventureId, "thornwood-lodge");
    assert.equal(report.seed, RELEASE_SEED);
    assert.equal(report.providerCalls, 10);
    assert.equal(report.ending.kind, "victory");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

// #544: a mind way past the portcullis, and the portcullis is loud.
const examinedLair =
  (band) =>
  ({ checks }) =>
    checks.some(
      ({ id, band: made }) => id === "examine:wolf-lair" && made === band,
    );
const TO_LAIR = [
  cut,
  ["move", "drovers-camp"],
  ["move", "outer-ditch"],
  ["examine", "wolf-lair", "nature"],
];

test("the wolf's lair is searched with Nature or Survival: either band finds the purse and the bell, and success finds the run under the rampart", () => {
  const { check } = feature("outer-ditch", "wolf-lair");
  assert.deepEqual(
    check.approaches.map(({ skill, dc }) => [skill, dc]),
    [
      ["nature", 14],
      ["survival", 14],
    ],
  );
  const loot = [
    { type: "discovery", feature: "wolf-lair" },
    { type: "item", item: "drovers-purse" },
    { type: "item", item: "silver-bell" },
  ];
  assert.equal(check.bands.failure.text, "Fur and old bones.");
  assert.deepEqual(check.bands.failure.effects, loot);
  assert.deepEqual(check.bands.success.effects, [
    ...loot,
    { type: "open", passage: "wolfs-run" },
  ]);
  const run = lodge.passages.find(({ id }) => id === "wolfs-run");
  assert.deepEqual(
    [run.between, run.hidden],
    [["outer-ditch", "guardroom"], true],
  );
});

test("finding the wolf's run leads into the guardroom without forcing the portcullis", () => {
  const { state } = firstJourney(
    lodge,
    level4,
    [...TO_LAIR, ["take", "silver-bell"], ["move", "guardroom"]],
    (reached) =>
      reached.status === "playing" &&
      reached.roomId === "guardroom" &&
      examinedLair("success")(reached),
  );
  assert.ok(state.inventory.includes("silver-bell"));
  assert.ok(!state.openedDoorIds.includes("rusted-portcullis"));
  assert.ok(!state.flags.includes("wolfstone-roused"));
  // The Gaoler was at his post, and the way on is the gatehouse.
  assert.ok(state.clearedEncounterIds.includes("guardroom-gaoler"));
  assert.ok(levelFourExits(state).includes("gatehouse"));
});

test("a failed search of the lair still finds the purse and the bell, but not the run", () => {
  const { state } = firstJourney(
    lodge,
    level4,
    [...TO_LAIR, ["take", "drovers-purse"], ["take", "silver-bell"]],
    (reached) =>
      reached.status === "playing" && examinedLair("failure")(reached),
  );
  assert.ok(state.inventory.includes("silver-bell"));
  assert.ok(!levelFourExits(state).includes("guardroom"));
});

test("forcing the portcullis rouses the Wolfstone, rolling its wandering table, and scatters the gaoler's dice", () => {
  const { bands } = lodge.passages.find(({ id }) => id === "ditch-to-gatehouse")
    .door.force;
  assert.deepEqual(
    Object.entries(bands).map(([band, { noisy }]) => [band, noisy]),
    [
      ["failure-by-5", true],
      ["failure", true],
      ["success", true],
    ],
  );
  // inGatehouse's force rolled the table (a d100 of 99: nothing came).
  assert.ok(inGatehouse.flags.includes("wolfstone-roused"));
  assert.deepEqual(feature("guardroom", "dice-table").changed, [
    {
      when: "wolfstone-roused",
      description:
        "A barrel-head table strewn with cups, two of them knocked over and their dice scattered by the racket at the gate.",
    },
  ]);
});

// #633, decision 9: every band of forcing the portcullis sets reaver-roused,
// held or forced, and the Reaver, not yet met, leaves his keep for the
// falconer's mews to wait for Hesk.
test("forcing the portcullis, in any band, sends the Reaver down to the falconer's mews", () => {
  const { bands } = lodge.passages.find(({ id }) => id === "ditch-to-gatehouse")
    .door.force;
  for (const { effects } of Object.values(bands)) {
    assert.deepEqual(effects, [{ type: "set", flag: "reaver-roused" }]);
  }
  const placements = encounterPlacements(lodge);
  const at = (state, roomId) =>
    encounterInRoom(placements, roomId, state.flags, state.metEncounters);
  assert.equal(at(atPortcullis, "keep-hall"), "keep-reaver");
  assert.equal(at(atPortcullis, "falconers-mews"), undefined);
  // A held portcullis (3 + 5 and 4 + 5 miss DC 15) is loud enough.
  const held = forced(atPortcullis, FORCE, dice([20, 3], [20, 4])).state;
  assert.ok(!levelFourExits(held).includes("gatehouse"));
  for (const state of [held, inGatehouse]) {
    assert.ok(state.flags.includes("reaver-roused"));
    assert.equal(at(state, "keep-hall"), undefined);
    assert.equal(at(state, "falconers-mews"), "keep-reaver");
  }
});

// #633, the clicker test (docs/module-authoring.md): the gate's runs
// examine everything, take everything and use every item a feature accepts.
test("the clicker can open the strongbox but never sends Hesk to court", () => {
  const SEEDS = 20;
  const WITNESS = "the-kings-witness";
  const ways = [
    {},
    ...lodge.routes.map((route) => ({ route })),
    ...regionSweeps(lodge).map((sweep) => ({ sweep })),
  ];
  let runs = 0;
  let yarded = 0;
  for (const classId of GATE_CLASSES) {
    const [{ dice: rolled }] = percentileCharacters({
      percentiles: [WEAKEST_PERCENTILE],
      classId,
    });
    const sheet = characterAtLevel(
      rolled,
      4,
      undefined,
      false,
      undefined,
      classId,
    );
    const play = createFifthRuntime(lodge, sheet);
    for (const style of PLAY_STYLES) {
      for (const reactions of REACTION_POLICIES) {
        for (const way of ways) {
          for (let seed = 0; seed < SEEDS; seed++) {
            const run = playAdventure(play, style, seed, {
              ...way,
              reactions,
            });
            const label = `${classId} ${style} ${reactions} ${way.route?.id ?? way.sweep?.region ?? "fewest fights"} seed ${seed}`;
            runs += 1;
            assert.notEqual(run.endingId, WITNESS, label);
            assert.ok(
              !run.uses.includes("escort-dispatch:hunting-horn"),
              label,
            );
            if (run.uses.includes("hesk-strongbox:spare-key")) {
              yarded += 1;
            }
          }
        }
      }
    }
  }
  assert.equal(
    runs,
    GATE_CLASSES.length *
      PLAY_STYLES.length *
      REACTION_POLICIES.length *
      ways.length *
      SEEDS,
  );
  // The clicker does open the strongbox, with the key from the kennel.
  assert.ok(yarded > 0);
});

const pay = [
  ...warrant,
  cut,
  ["move", "drovers-camp"],
  ["talk", "the-verderers-ride"],
  ["use", "wennas-satchel", "reeves-warrant"],
  ["take", "reeves-second-letter"],
  cut,
];
const goQuiet = [
  ["use", "wagon", "reeves-warrant"],
  ["move", "poachers-hide"],
  ...FEED,
  ["move", "lodge-hall"],
];
const compare = ["use", "seal-board", "reeves-second-letter"];
const escort = ["use", "solar-door", "reeves-warrant"];
const extract = ["use", "cradle", "hunting-horn"];
const returnRoad = [
  ["move", "lodge-kitchen"],
  ["move", "poachers-hide"],
  cut,
  gate,
];
const documented = [
  ...pay,
  ...goQuiet,
  compare,
  escort,
  ["take", "hunting-horn"],
  extract,
  ...returnRoad,
];
const rich = { ...level5, purse: 5000 };
const entries = (state) =>
  journalView({ adventure: lodge, state }).map((e) => e.id);
test("The King's Witness: a signed order, witness and opened horn compete with the purse", () => {
  const { state, runtime: played } = journey(lodge, rich, 0, documented, {
    browser: true,
  });
  assert.equal(state.roomId, "forest-gate");
  assert.deepEqual(entries(state), [
    "hesk-doubt",
    "stolen-oak",
    "paired-blades",
    "reeve-commission",
    "hollow-horn",
  ]);
  assert.equal(played.projectObjective(state), "pending");
  const ways = played
    .projectActions(state)
    .filter((a) => a.action === "use-on" && a.available)
    .map((a) => a.target.id);
  assert.ok(
    played.handleAction(state, USE("seal-desk", "reeves-second-letter"))
      .rejection,
  );
  assert.deepEqual(ways, ["private-offer", "escort-dispatch"]);
  assert.equal(
    objectiveView({ adventure: lodge, state, runtime: played }).total,
    1,
  );
  for (const [target, id, payout] of [
    ["private-offer", "price-of-silence", 27500],
    ["escort-dispatch", "the-kings-witness", 5000],
  ]) {
    const choice = played.handleAction(
      state,
      USE(target, "hunting-horn"),
    ).state;
    assert.deepEqual(
      played
        .projectActions(choice)
        .filter((a) => a.available)
        .map((a) => a.action),
      ["leave"],
    );
    assert.ok(
      played.handleAction(choice, USE("dispatch", "hunting-horn")).rejection,
    );
    const out = played.handleAction(choice, {
      type: "leave",
      roomId: "forest-gate",
    }).state;
    assert.equal(out.endingId, id);
    const result = played.projectSettlement(out);
    const updated = settleCharacter(rich, result);
    assert.equal(updated.purse, 1000 + payout);
    assert.equal(
      updated.stowed.includes("shortsword-plus-1"),
      target === "escort-dispatch",
    );
    assert.equal(updated.xp, rich.xp + 3800);
    const replay = createFifthRuntime(lodge, updated).projectSettlement(out);
    assert.equal(replay.xp.length, 0);
    assert.equal(replay.coin.length, 0);
    assert.equal(replay.gear.length, 0);
    // The old commission ending and blade keep their IDs across the rework.
    const veteran = createFifthRuntime(lodge, {
      ...rich,
      xpAwards: [...rich.xpAwards, "thornwood-lodge/ending/out-with-the-horn"],
      finds: [
        ...rich.finds,
        "thornwood-lodge/kings-hanger",
        "thornwood-lodge/commission",
      ],
    }).projectSettlement(out);
    assert.deepEqual([veteran.xp, veteran.coin, veteran.gear], [[], [], []]);
    assert.ok(!veteran.possessions.stowed.includes("shortsword-plus-1"));
  }
});
test("Bramble's loss needs a pledge, but a retreat or an escaped hound does not", () => {
  const s = holding(quiet, "reeves-warrant", "reeves-second-letter");
  const signed = accepted(s, USE("seal-board", "reeves-second-letter"), dice());
  for (const change of [
    { fledEncounterIds: ["yard-hound"] },
    {
      clearedEncounterIds: ["yard-hound"],
      fledOpponents: [{ encounterId: "yard-hound", opponentId: "hesks-hound" }],
    },
  ]) {
    assert.ok(
      accepted(
        { ...signed, ...change },
        USE("solar-door", "reeves-warrant"),
        dice(),
      ).flags.includes("hesk-escorted"),
    );
  }
  const killed = { ...signed, clearedEncounterIds: ["yard-hound"] };
  assert.ok(
    runtime.handleAction(killed, USE("solar-door", "reeves-warrant")).rejection,
  );
  const restored = accepted(killed, USE("pledge", "reeves-warrant"), dice());
  assert.ok(
    accepted(
      restored,
      USE("solar-door", "reeves-warrant"),
      dice(),
    ).flags.includes("hesk-escorted"),
  );
  assert.ok(topicsOffered(quiet).includes("request-horn"));
});
test("the interception follows actual placement and a permanent bar secures the retreat", () => {
  const s = holding(
    quiet,
    "reeves-warrant",
    "reeves-second-letter",
    "iron-bar",
  );
  const signed = accepted(s, USE("seal-board", "reeves-second-letter"), dice());
  const threatened = { ...signed, flags: [...signed.flags, "reaver-roused"] };
  const send = USE("solar-door", "reeves-warrant");
  assert.ok(runtime.handleAction(threatened, send).rejection);
  const barred = accepted(threatened, USE("crossbar", "iron-bar"), dice());
  assert.ok(accepted(barred, send, dice()).flags.includes("hesk-escorted"));
  assert.ok(
    runtime.handleAction(barred, USE("service-shutter", "reeves-warrant"))
      .rejection,
  );
  const safe = accepted(
    threatened,
    USE("mews-terms", "reeves-warrant"),
    dice(),
  );
  assert.ok(visible(safe).includes("assault-order"));
  assert.ok(accepted(safe, send, dice()).flags.includes("hesk-escorted"));
  assert.ok(
    accepted(
      {
        ...threatened,
        metEncounters: [{ encounterId: "keep-reaver", roomId: "keep-hall" }],
      },
      send,
      dice(),
    ).flags.includes("hesk-escorted"),
  );
});
test("journal evidence survives reordering, with no self-corroboration or free opening", () => {
  const single = {
    ...begun,
    examinedFeatureIds: ["hesk-desk"],
    talkedTopicIds: ["the-verderer", "the-reeve"],
  };
  assert.deepEqual(entries(single), ["stolen-oak"]);
  const fail = {
    ...single,
    checks: [{ id: "examine:verderers-remains", band: "failure" }],
  };
  assert.deepEqual(entries(fail), entries(single));
  assert.ok(
    entries({
      ...fail,
      checks: [{ id: "examine:verderers-remains", band: "success" }],
    }).includes("paired-blades"),
  );
  assert.deepEqual(
    entries({ ...begun, flags: ["horn-held", "catch-known"] }),
    [],
  );
  assert.deepEqual(entries({ ...begun, flags: ["records-found"] }), [
    "stolen-oak",
    "hollow-horn",
  ]);
  assert.deepEqual(entries({ ...begun, flags: ["order-proved"] }), []);
  assert.deepEqual(entries({ ...begun, flags: ["rusk-released"] }), [
    "hesk-doubt",
    "paired-blades",
  ]);
  assert.deepEqual(
    entries({
      ...begun,
      flags: ["rusk-released"],
      examinedFeatureIds: ["guard-locker", "hesk-desk"],
    }),
    ["hesk-doubt", "stolen-oak", "paired-blades", "reeve-commission"],
  );
  assert.deepEqual(entries(begun), []);
});

test("the attack raises doubt before the yard, but orders cannot corroborate the blows", () => {
  const cutState = { ...begun, visitedRoomIds: ["forest-gate", "oak-cut"] };
  assert.deepEqual(entries(cutState), ["hesk-doubt"]);
  const paidOrder = {
    ...cutState,
    flags: ["order-proved", "hesk-escorted"],
    featureUses: [{ featureId: "seal-board", itemId: "reeves-second-letter" }],
  };
  assert.deepEqual(entries(paidOrder), ["hesk-doubt"]);
  const pursued = { ...paidOrder, talkedTopicIds: ["the-verderers-ride"] };
  assert.deepEqual(entries(pursued), [
    "hesk-doubt",
    "paired-blades",
    "reeve-commission",
  ]);
  const original = {
    ...paidOrder,
    featureUses: [{ featureId: "seal-desk", itemId: "reeves-letter" }],
  };
  assert.deepEqual(entries(original), ["hesk-doubt", "reeve-commission"]);
});

test("the books alone let you press Voss, withdraw or sell silence without proving murder", () => {
  const books = {
    ...holding(begun, "hunting-horn"),
    flags: ["records-found", "horn-held"],
  };
  const sell = USE("private-offer", "hunting-horn");
  assert.ok(runtime.handleAction(books, sell).rejection);
  const challenged = accepted(books, USE("press-voss", "hunting-horn"), dice());
  assert.ok(challenged.inventory.includes("hunting-horn"));
  assert.ok(
    runtime.handleAction(challenged, USE("receiving-desk", "hunting-horn"))
      .rejection,
  );
  assert.ok(
    runtime.handleAction(challenged, USE("dispatch", "hunting-horn")).rejection,
  );
  assert.ok(
    accepted(challenged, sell, dice()).flags.includes("silence-bought"),
  );
  assert.ok(!entries(challenged).includes("reeve-commission"));
});

test("both letters can be authenticated in either order without making the follow-up a witness", () => {
  for (const pair of [
    ["reeves-second-letter", "reeves-letter"],
    ["reeves-letter", "reeves-second-letter"],
  ]) {
    let state = holding(quiet, "reeves-warrant", ...pair);
    for (const letter of pair) {
      state = accepted(state, USE("seal-board", letter), dice());
    }
    assert.ok(entries(state).includes("reeve-commission"));
    assert.ok(!entries(state).includes("paired-blades"));
  }
});

test("a sketch or matched order resolves the collar before or after failure, without extracting the roll", () => {
  const read = { type: "examine", targetId: "collar" };
  const carried = holding(
    quiet,
    "hunting-horn",
    "reeves-warrant",
    "reeves-letter",
  );
  const failed = accepted(
    carried,
    { ...read, approach: "insight" },
    dice([20, 1]),
  );
  const open = USE("cradle", "hunting-horn");
  for (const start of [carried, failed]) {
    assert.ok(runtime.handleAction(start, open).rejection);
    const sketched = accepted(
      {
        ...start,
        examinedFeatureIds: [...start.examinedFeatureIds, "hesk-desk"],
      },
      read,
      dice(),
    );
    const matched = accepted(start, USE("seal-board", "reeves-letter"), dice());
    for (const ready of [sketched, matched]) {
      assert.ok(!entries(ready).includes("hollow-horn"));
      assert.ok(entries(accepted(ready, open, dice())).includes("hollow-horn"));
    }
  }
});

test("a returning character sees that neither handover pays a second commission", () => {
  const returning = createFifthRuntime(lodge, {
    ...rich,
    finds: [...rich.finds, "thornwood-lodge/commission"],
  });
  for (const [id, flags] of [
    ["receiving-desk", []],
    ["receiving-desk", ["records-found"]],
    ["private-offer", ["voss-admitted", "records-found"]],
  ]) {
    const desk = returning
      .projectRoom({
        ...holding(begun, "hunting-horn"),
        flags: ["horn-held", ...flags],
      })
      .features.find((f) => f.id === id);
    assert.match(desk.description, /already been paid/u);
    assert.doesNotMatch(desk.name + " " + desk.description, /100 gp|275 gp/u);
  }
});
