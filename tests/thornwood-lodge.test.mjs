// #291, #445, #642: The Thornwood Lodge, the long level 4–5 Hard module.
// Since #642 it tells a story, The Witness in the Lodge, as the owner
// approved it on #633: the Forest Reeve sends the character for the King's
// Verderer's horn, held by Captain Hesk, whom the Reeve calls the
// verderer's murderer. Hesk saw the Wolfstone Reaver kill the verderer for
// the Reeve's money, and keeps the horn in a strongbox in his hall as
// proof. A charcoal-burner trades at the forest gate, the hound and a
// mastiff hold the kennel yard, whose kennel hides Hesk's spare key, a bear
// that can be fed baits in the hall, and Hesk talks through his solar door;
// the Wolfstone above, the Hillfort's six rooms (#289) with a sheepfold and
// a guardroom, holds the Reaver, his wolf, two ghouls (#557) and the
// Reeve's letter under a false bottom, and a drover who sells another for
// the Reeve's warrant and 40 gp. A letter slid under the solar door makes
// Hesk yield and walk out as the king's witness; killing his hound, taking
// the verderer's sword or the horn, or fighting him closes his door. Forcing
// the portcullis sends the Reaver down to the falconer's mews. Journeys
// reach its endings and its checks; shipped-modules.test.mjs checks it
// qualifies at its declared difficulty, with the gate figures its proposal
// quotes.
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
/** The items in a room, with what each is hidden in. */
const itemsIn = (roomId) =>
  room(roomId).items.map(({ id, kind, hiddenIn }) => [id, kind, hiddenIn]);
const roomIds = (keep) => lodge.rooms.filter(keep).map(({ id }) => id);

test("the lodge is a fifteen-room long level 4–5 Hard module in two regions, left by the forest gate or the drovers' camp", () => {
  assert.equal(lodge.title, "The Thornwood Lodge");
  assert.equal(
    lodge.objective,
    "The Forest Reeve wants the King's Verderer's horn back from Captain Hesk, the deserter who murdered him, at his lodge in the Thornwood. Bring the horn out.",
  );
  assert.deepEqual(lodge.recommendedLevels, { min: 4, max: 5 });
  assert.equal(lodge.difficulty, "hard");
  assert.equal(lodge.long, true);
  assert.equal(lodge.startRoomId, "forest-gate");
  assert.deepEqual(
    lodge.regions.map(({ id, name }) => [
      id,
      name,
      roomIds(({ region }) => region === id),
    ]),
    [
      [
        "lodge",
        "The Lodge",
        [
          "forest-gate",
          "poachers-hide",
          "kennel-yard",
          "falconers-mews",
          "lodge-kitchen",
          "lodge-hall",
          "captains-solar",
        ],
      ],
      [
        "wolfstone",
        "The Wolfstone",
        [
          "drovers-camp",
          "sheepfold",
          "watchtower",
          "outer-ditch",
          "gatehouse",
          "guardroom",
          "undercroft",
          "keep-hall",
        ],
      ],
    ],
  );
  assert.deepEqual(
    roomIds(({ exit }) => exit),
    ["forest-gate", "drovers-camp"],
  );
  assert.deepEqual(
    roomIds(({ restSite }) => restSite),
    ["falconers-mews", "sheepfold"],
  );
  // The hide only talking opens, Hesk's solar, and the whole fort but its
  // camp and fold (#633, decision 4): the fort is the optional road to the
  // Reeve's letter, so each route and sweep holds the kennel fight alone.
  assert.deepEqual(
    roomIds(({ avoidable }) => avoidable),
    [
      "poachers-hide",
      "captains-solar",
      "watchtower",
      "outer-ditch",
      "gatehouse",
      "guardroom",
      "undercroft",
      "keep-hall",
    ],
  );
  assert.deepEqual(lodge.flags, [
    "bear-fed",
    "wolfstone-roused",
    "reaver-roused",
    "hesk-closed",
    "hesk-yields",
  ]);
  // Only noise raises the alarm, and no fight runs long enough to (#544).
  assert.equal(lodge.alarm.flag, "wolfstone-roused");
  assert.equal(lodge.alarm.fights, undefined);
  // The Wolfstone's gate route went with the fort's rooms (#633).
  assert.deepEqual(
    lodge.routes.map(({ id, rooms }) => [id, rooms]),
    [["lodge-hall", ["kennel-yard", "lodge-kitchen", "lodge-hall"]]],
  );
  // The witness and the horn share one award (#633): a character earns it
  // once, whichever it reaches.
  assert.deepEqual(
    lodge.endings.map(
      ({ id, kind, xp, objective, needsItem, onEscapeWhen }) => [
        id,
        kind,
        xp,
        objective,
        needsItem,
        onEscapeWhen,
      ],
    ),
    [
      [
        "the-kings-witness",
        "victory",
        3800,
        undefined,
        undefined,
        "hesk-yields",
      ],
      [
        "out-with-the-horn",
        "escape-with-loot",
        3800,
        true,
        "hunting-horn",
        undefined,
      ],
      [
        "out-empty-handed",
        "escape-without-loot",
        undefined,
        undefined,
        undefined,
        undefined,
      ],
      [
        "fallen-in-the-thornwood",
        "defeat",
        undefined,
        undefined,
        undefined,
        undefined,
      ],
    ],
  );
  // Two exits: the endings name neither.
  for (const { text } of lodge.endings) {
    assert.doesNotMatch(text, /forest gate|drovers' camp/iu);
  }
});

test("the hunt ride joins the two holds, the poachers' hide leads round the yard into the kitchen, and the hall door from the kennels is nailed shut", () => {
  assert.deepEqual(
    lodge.passages.map(({ id, between, hidden, trap, door }) => [
      id,
      between,
      hidden === true,
      trap?.id ?? door?.id,
    ]),
    [
      ["gate-to-yard", ["forest-gate", "kennel-yard"], false, undefined],
      ["gate-to-hide", ["forest-gate", "poachers-hide"], true, undefined],
      ["hide-to-kitchen", ["poachers-hide", "lodge-kitchen"], false, undefined],
      ["yard-to-mews", ["kennel-yard", "falconers-mews"], false, undefined],
      ["yard-to-kitchen", ["kennel-yard", "lodge-kitchen"], false, undefined],
      ["kitchen-to-hall", ["lodge-kitchen", "lodge-hall"], false, undefined],
      [
        "hall-to-solar",
        ["lodge-hall", "captains-solar"],
        false,
        "gallery-man-trap",
      ],
      ["hunt-ride", ["forest-gate", "drovers-camp"], false, undefined],
      ["camp-to-fold", ["drovers-camp", "sheepfold"], false, undefined],
      ["camp-to-watchtower", ["drovers-camp", "watchtower"], true, undefined],
      ["camp-to-ditch", ["drovers-camp", "outer-ditch"], false, undefined],
      [
        "ditch-to-gatehouse",
        ["outer-ditch", "gatehouse"],
        false,
        "rusted-portcullis",
      ],
      ["wolfs-run", ["outer-ditch", "guardroom"], true, undefined],
      ["gatehouse-to-guardroom", ["gatehouse", "guardroom"], false, undefined],
      [
        "gatehouse-to-undercroft",
        ["gatehouse", "undercroft"],
        false,
        undefined,
      ],
      ["undercroft-to-keep", ["undercroft", "keep-hall"], false, undefined],
      ["gatehouse-to-keep-bridge", ["gatehouse", "keep-hall"], true, undefined],
    ],
  );
  assert.match(room("kennel-yard").description, /hall door is nailed shut/u);
});

test("its fights are sturdy beasts, the undercroft's ghouls and the two bosses: the bear until it is fed, Hesk until he yields, and the Reaver down at the mews once the portcullis is forced", () => {
  assert.deepEqual(
    lodge.encounters.map(({ id, opponents, presentUntil, movesTo, sets }) => [
      id,
      lodge.rooms.find(({ encounterId }) => encounterId === id)?.id,
      presentUntil ?? movesTo,
      sets,
      opponents.map(({ name, boss, statBlock }) => [
        name,
        boss,
        statBlock.challengeRating,
      ]),
    ]),
    [
      [
        "yard-hound",
        "kennel-yard",
        undefined,
        // Killing Hesk's hound, or driving it off, closes his door (#633).
        { won: "hesk-closed", fled: "hesk-closed" },
        [
          ["Hesk's Hound", undefined, "1"],
          // One mastiff since #310: two made the yard too deadly for a
          // level-4 Rogue.
          ["Kennel Mastiff", undefined, "1/8"],
        ],
      ],
      [
        "hall-bear",
        "lodge-hall",
        "bear-fed",
        undefined,
        [["Baiting Bear", undefined, "1"]],
      ],
      [
        "solar-captain",
        "captains-solar",
        "hesk-yields",
        { won: "hesk-closed", fled: "hesk-closed" },
        [["Captain Hesk", true, "3"]],
      ],
      [
        "ditch-wolf",
        "outer-ditch",
        undefined,
        undefined,
        [["Reaver's Wolf", undefined, "1"]],
      ],
      [
        "guardroom-gaoler",
        "guardroom",
        undefined,
        undefined,
        [["Reaver's Gaoler", undefined, "1"]],
      ],
      [
        // Ghouls since #557, so Turn Undead and Sear Undead have a foe here.
        "undercroft-ghouls",
        "undercroft",
        undefined,
        undefined,
        [
          ["Barrow Ghoul", undefined, "1"],
          ["Barrow Hag-Ghoul", undefined, "1"],
        ],
      ],
      [
        // To the mews, not the kitchen (#633, decision 3): in the kitchen he
        // sat on every way to the horn.
        "keep-reaver",
        "keep-hall",
        { roomId: "falconers-mews", when: "reaver-roused" },
        undefined,
        [["The Wolfstone Reaver", true, "2"]],
      ],
      [
        "loose-mastiff",
        undefined,
        undefined,
        undefined,
        [["Loose Mastiff", undefined, "1/8"]],
      ],
      [
        "crag-wolf",
        undefined,
        undefined,
        undefined,
        [["Crag Wolf", undefined, "1/4"]],
      ],
    ],
  );
  assert.deepEqual(
    lodge.regions.map(({ id, wandering }) => [
      id,
      wandering.chance,
      wandering.every,
      wandering.entries.map(({ encounterId }) => encounterId),
    ]),
    [
      ["lodge", 15, 4, ["loose-mastiff", undefined, undefined]],
      ["wolfstone", 15, 4, ["crag-wolf", undefined, undefined]],
    ],
  );
  // Words about the bear and the Reaver go with their fights (#621).
  assert.deepEqual(
    [
      room("lodge-hall").presence.encounter,
      room("falconers-mews").presence.encounter,
      room("keep-hall").presence.encounter,
      lodge.passages.find(({ id }) => id === "yard-to-mews").presence.encounter,
    ],
    ["hall-bear", "keep-reaver", "keep-reaver", "keep-reaver"],
  );
});

test("Brann sells the weapons at the gate and Wenna the armour at the camp; each tells of Hesk, and Wenna of the Reeve's letters until the portcullis is forced", () => {
  const [brann] = room("forest-gate").creatures;
  assert.equal(brann.name, "Brann the Charcoal-burner");
  assert.deepEqual(brann.merchant, {
    stock: ["longsword", "greatsword"],
    minutes: 10,
  });
  assert.deepEqual(
    brann.topics.map(({ id, check, offeredUntil }) => [
      id,
      check !== undefined,
      offeredUntil,
    ]),
    [
      ["the-lodge", false, undefined],
      ["hesk", false, "hesk-closed"],
      ["the-hound", false, "hesk-closed"],
      ["the-poachers-path", true, undefined],
    ],
  );
  // His word on the lodge points to the kitchen, where the bear is fed, and
  // on Hesk to the Reeve's paper at the Wolfstone.
  assert.match(brann.topics[0].reply, /feeds it from the kitchen/u);
  assert.match(brann.topics[1].reply, /Reeve's word on paper/u);
  assert.match(brann.topics[3].reply, /kitchen woodstore/u);
  const [wenna] = room("drovers-camp").creatures;
  assert.equal(wenna.name, "Wenna the Drover");
  assert.deepEqual(wenna.merchant, {
    stock: ["shield", "chain-shirt", "chain-mail"],
    minutes: 10,
  });
  assert.deepEqual(
    wenna.topics.map(({ id, check, offeredUntil }) => [
      id,
      check !== undefined,
      offeredUntil,
    ]),
    [
      ["the-hillfort", false, undefined],
      ["the-verderers-ride", false, undefined],
      ["the-letters", false, "reaver-roused"],
      ["hesk-and-the-hound", false, undefined],
      ["the-bear", false, undefined],
      ["the-sheep-track", true, undefined],
    ],
  );
  assert.match(wenna.topics[0].reply, /ride down to the lodge/u);
});

test("Hesk talks through his solar door until his door is closed, and leaves it once he yields", () => {
  const [door] = room("lodge-hall").creatures;
  assert.equal(door.id, "hesk-at-the-door");
  assert.equal(door.presentUntil, "hesk-yields");
  assert.deepEqual(
    door.topics.map(({ id, offeredUntil }) => [id, offeredUntil]),
    [
      ["the-verderer", "hesk-closed"],
      ["the-reeve", "hesk-closed"],
      ["proof", "hesk-closed"],
      ["my-sword", "hesk-closed"],
      ["the-reaver", "hesk-closed"],
    ],
  );
  const [solar] = room("captains-solar").creatures;
  assert.deepEqual(
    solar.topics.map(({ id, offeredWhile }) => [id, offeredWhile]),
    [
      ["the-murder", "hesk-yields"],
      ["the-reeves-seal", "hesk-yields"],
      ["the-road-home", "hesk-yields"],
    ],
  );
  // The door's words: open once he yields, silent once it is closed.
  assert.deepEqual(
    feature("lodge-hall", "solar-door").changed.map(({ when }) => when),
    ["hesk-yields", "hesk-closed"],
  );
});

test("no loot lies in an exit or a rest site: the first loot is behind the kennel fight", () => {
  // The Pearl of Power (#540) is a caster item, not loot; the Reeve's
  // warrant and letters are tools.
  // The woodpile's potion moved to the mews in #556, after the kennel yard.
  assert.deepEqual(itemsIn("forest-gate"), [
    ["reeves-warrant", "tool", "reeves-notice"],
    ["hooded-lantern", "tool", "woodpile"],
    ["oilskin-pearl", "caster-item", "woodpile"],
  ]);
  assert.deepEqual(itemsIn("drovers-camp"), [
    ["cart-potion", "potion-of-healing", "drovers-cart"],
    ["crowbar", "tool", "drovers-cart"],
    ["reeves-second-letter", "tool", "wennas-satchel"],
  ]);
  assert.deepEqual(itemsIn("falconers-mews"), [
    ["mews-potion", "potion-of-healing", "falconers-bench"],
  ]);
  assert.deepEqual(itemsIn("sheepfold"), []);
  assert.deepEqual(requiredPath(lodge).roomIds, [
    "forest-gate",
    "kennel-yard",
    "lodge-kitchen",
    "lodge-hall",
  ]);
  assert.deepEqual(itemsIn("kennel-yard"), [
    ["hunting-cup", "treasure", "hounds-kennel"],
    ["kennel-gold", "coin", "hounds-kennel"],
    ["spare-key", "key", "hounds-kennel"],
  ]);
  assert.deepEqual(itemsIn("lodge-kitchen"), [
    ["venison-haunch", "tool", "larder-hooks"],
    ["cooks-purse", "coin", "larder-hooks"],
  ]);
  assert.deepEqual(itemsIn("lodge-hall"), [
    ["trophy-topaz", "treasure", "trophy-wall"],
    ["trophy-potion", "potion-of-healing", "trophy-wall"],
    ["kings-hanger", "gear", "hall-hearth"],
    ["hunting-horn", "treasure", "hesk-strongbox"],
    ["hesk-gold", "coin", "hesk-strongbox"],
  ]);
  assert.deepEqual(itemsIn("captains-solar"), [
    ["captain-hesk-coins", "coin", "captain-hesk"],
    ["hesks-key", "key", "captain-hesk"],
  ]);
  assert.deepEqual(itemsIn("guardroom"), [
    ["guardroom-winnings", "coin", "dice-table"],
    ["ivory-dice", "treasure", "dice-table"],
    ["reavers-gaoler-coins", "coin", "reavers-gaoler"],
    ["reavers-gaoler-trinket", "treasure", "reavers-gaoler"],
  ]);
  assert.deepEqual(itemsIn("keep-hall"), [
    ["drinking-horn", "treasure", "reaver-strongbox"],
    ["reaver-gold", "coin", "reaver-strongbox"],
    ["wolfstone-reaver-coins", "coin", "wolfstone-reaver"],
    ["keep-jade", "treasure", "reaver-strongbox"],
    ["reeves-letter", "tool", "reaver-strongbox"],
  ]);
});

const ROLLED_GAOLER_COINS = { sp: 8 };

test("its treasure is 87% of the long level-5 budget, the Gaoler's silver and gem rolled from its treasure type, and its one magic item the King's Hanger", () => {
  // Rolled with `npm run loot -- adventures/5e/thornwood-lodge.json --seed 445`;
  // Hesk's and the Reaver's coins came over with their modules (seeds 291
  // and 289).
  const carried = (roomId, id) =>
    room(roomId).items.find((item) => item.id === id);
  assert.deepEqual(
    carried("guardroom", "reavers-gaoler-coins").coins,
    ROLLED_GAOLER_COINS,
  );
  assert.equal(
    carried("guardroom", "reavers-gaoler-trinket").treasure,
    "gem-10gp",
  );
  assert.deepEqual(carried("captains-solar", "captain-hesk-coins").coins, {
    gp: 8,
  });
  assert.deepEqual(carried("keep-hall", "wolfstone-reaver-coins").coins, {
    gp: 6,
  });
  // 1,039 gp of coin, gems and art placed, the Gaoler's 10 gp gem and 8 sp:
  // the owlbear's jade moved to the keep's false bottom (#633), so the
  // total is unchanged.
  assert.equal(findableValue(lodge), 103900 + 1000 + 80);
  assert.equal(treasureBudget(5, true), 120000);
  const hanger = carried("lodge-hall", "kings-hanger");
  assert.deepEqual(
    [hanger.name, hanger.gear, hanger.sets],
    ["King's Hanger", "shortsword-plus-1", "hesk-closed"],
  );
  assert.equal(carried("lodge-hall", "hunting-horn").sets, "hesk-closed");
});

// The checks, with scripted dice. testFighterAt(5): Perception +3,
// History +1, Persuasion −1, Intimidation −1, Dexterity +2.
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

test("winning Brann over with Persuasion opens the poachers' path to the hide", () => {
  assert.deepEqual(exits(begun), ["kennel-yard", "drovers-camp"]);
  // 15 − 1 = 14 meets DC 14.
  const talked = accepted(
    begun,
    { ...POACHERS, approach: "persuasion" },
    dice([20, 15]),
  );
  assert.deepEqual(exits(talked), [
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
  assert.deepEqual(exits(talked), ["kennel-yard", "drovers-camp"]);
  const again = runtime.handleAction(
    talked,
    { ...POACHERS, approach: "persuasion" },
    dice(),
  );
  assert.equal(again.rejection?.code, "already-asked");
});

/** The Fighter at the drovers' camp, up the hunt ride. */
const atCamp = accepted(
  begun,
  { type: "move", destinationId: "drovers-camp" },
  dice(),
);
const TRACK = { type: "talk", topicId: "the-sheep-track" };

test("winning Wenna over with Persuasion opens the sheep track to the watchtower", () => {
  assert.deepEqual(exits(atCamp), ["forest-gate", "sheepfold", "outer-ditch"]);
  // 14 − 1 = 13 meets DC 13.
  const talked = accepted(
    atCamp,
    { ...TRACK, approach: "persuasion" },
    dice([20, 14]),
  );
  assert.deepEqual(exits(talked), [
    "forest-gate",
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
    [["move", "kennel-yard"], ...route],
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
  assert.deepEqual(exits(yard), [
    "forest-gate",
    "falconers-mews",
    "lodge-kitchen",
  ]);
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
    dice(),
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
  assert.ok(visible(found).includes("kings-hanger"));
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
  assert.ok(taken.flags.includes("hesk-closed"));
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
    ["move", "poachers-hide"],
    ...FEED,
    ["move", "lodge-hall"],
  ],
  ({ status, roomId, encounter }) =>
    status === "playing" && roomId === "lodge-hall" && encounter === undefined,
  { limit: 200 },
).state;
const DOOR_TOPICS = [
  "the-verderer",
  "the-reeve",
  "proof",
  "my-sword",
  "the-reaver",
];

test("round the yard by the poachers' hide, Hesk talks through his solar door", () => {
  assert.ok(!quiet.flags.includes("hesk-closed"));
  assert.ok(
    !(quiet.metEncounters ?? []).some(
      ({ encounterId }) => encounterId === "yard-hound",
    ),
  );
  assert.deepEqual(topicsOffered(quiet), DOOR_TOPICS);
  // Killing his hound closed it: in the yard's way in, he is silent.
  assert.ok(hall.flags.includes("hesk-closed"));
  assert.deepEqual(topicsOffered(hall), []);
  assert.equal(
    runtime.handleAction(
      holding(hall, "reeves-letter"),
      USE("solar-door", "reeves-letter"),
      dice(),
    ).rejection?.code !== undefined,
    true,
  );
});

test("a Reeve's letter slid under the solar door makes Hesk yield: he leaves the door, his fight is gone and his strongbox stays shut", () => {
  const yielded = accepted(
    holding(quiet, "reeves-second-letter", "spare-key"),
    USE("solar-door", "reeves-second-letter"),
    dice(),
  );
  assert.ok(yielded.flags.includes("hesk-yields"));
  assert.ok(!yielded.inventory.includes("reeves-second-letter"));
  // He has left the door: none of its topics is offered.
  assert.deepEqual(topicsOffered(yielded), []);
  // The strongbox's keys are refused once he yields.
  assert.notEqual(
    runtime.handleAction(yielded, USE("hesk-strongbox", "spare-key"), dice())
      .rejection,
    undefined,
  );
  // Up the stair, he waits in the solar to walk out, and there is no fight.
  const placements = encounterPlacements(lodge);
  assert.equal(
    encounterInRoom(
      placements,
      "captains-solar",
      yielded.flags,
      yielded.metEncounters,
    ),
    undefined,
  );
  const upstairs = runtime.handleAction(
    yielded,
    { type: "move", destinationId: "captains-solar" },
    createSeededRandom(0),
  ).state;
  assert.equal(upstairs.roomId, "captains-solar");
  assert.equal(upstairs.encounter, undefined);
  assert.deepEqual(topicsOffered(upstairs), [
    "the-murder",
    "the-reeves-seal",
    "the-road-home",
  ]);
});

test("taking the verderer's sword from the hearth, or the horn, closes Hesk's door", () => {
  const sword = accepted(
    accepted(quiet, { type: "examine", targetId: "hall-hearth" }, dice()),
    { type: "take", itemId: "kings-hanger" },
    dice(),
  );
  assert.ok(sword.flags.includes("hesk-closed"));
  assert.deepEqual(topicsOffered(sword), []);
  assert.notEqual(
    runtime.handleAction(
      holding(sword, "reeves-letter"),
      USE("solar-door", "reeves-letter"),
      dice(),
    ).rejection,
    undefined,
  );
  const horn = accepted(
    accepted(
      holding(quiet, "hesks-key"),
      USE("hesk-strongbox", "hesks-key"),
      dice(),
    ),
    { type: "take", itemId: "hunting-horn" },
    dice(),
  );
  assert.ok(horn.flags.includes("hesk-closed"));
  assert.deepEqual(topicsOffered(horn), []);
});

test("Hesk walks out of the Thornwood with you as the king's witness, for the horn's 3,800 XP", () => {
  const { state, runtime: played } = firstJourney(
    lodge,
    level5,
    [
      ["examine", "reeves-notice"],
      ["take", "reeves-warrant"],
      ["talk", "the-poachers-path", "persuasion"],
      ["move", "poachers-hide"],
      ...FEED,
      ["take", "cooks-purse"],
      ["move", "poachers-hide"],
      ["move", "forest-gate"],
      ["move", "drovers-camp"],
    ],
    ({ status, roomId }) => status === "playing" && roomId === "drovers-camp",
    { limit: 200 },
  );
  // 15 gp from the cook's purse; Wenna's price is 40.
  const paid = { ...state, possessions: { ...state.possessions, purse: 4000 } };
  const tooPoor = played.handleAction(
    state,
    USE("wennas-satchel", "reeves-warrant"),
    dice(),
  );
  assert.match(
    tooPoor.rejection.reason,
    /^Using the Reeve's Warrant on the Drover's Satchel costs 40 gp, /u,
  );
  const bought = played.handleAction(
    paid,
    USE("wennas-satchel", "reeves-warrant"),
    dice(),
  );
  assert.equal(bought.rejection, undefined, bought.rejection?.reason);
  assert.equal(bought.state.possessions.purse, 0);
  const lettered = played.handleAction(
    bought.state,
    { type: "take", itemId: "reeves-second-letter" },
    dice(),
  ).state;
  assert.ok(lettered.inventory.includes("reeves-second-letter"));
  const random = createSeededRandom(1);
  let walked = lettered;
  for (const action of [
    { type: "move", destinationId: "forest-gate" },
    { type: "move", destinationId: "poachers-hide" },
    { type: "move", destinationId: "lodge-kitchen" },
    { type: "move", destinationId: "lodge-hall" },
    USE("solar-door", "reeves-second-letter"),
    { type: "move", destinationId: "lodge-kitchen" },
    { type: "move", destinationId: "poachers-hide" },
    { type: "move", destinationId: "forest-gate" },
    { type: "leave", roomId: "forest-gate" },
  ]) {
    const result = played.handleAction(walked, action, random);
    assert.equal(result.rejection, undefined, result.rejection?.reason);
    walked = result.state;
  }
  assert.equal(walked.status, "victory");
  assert.equal(walked.endingId, "the-kings-witness");
  assert.deepEqual(xpOf(played, walked), [["The king's witness", 3800]]);
});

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
  assert.deepEqual(check.bands.success.effects.slice(-2), [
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
    [["move", "drovers-camp"], ...route, ["move", "outer-ditch"]],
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
    wolfstone.handleAction(wolfstone.createSession(), { type: "begin" }, dice())
      .state,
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
  ["move", "forest-gate"],
  ["leave", "forest-gate"],
];

test("a level-4 Fighter wins the kennel yard, opens Hesk's strongbox with his spare key and walks out with the horn", () => {
  const { state, runtime: played } = firstJourney(
    lodge,
    level4,
    [...POTION_AND_LANTERN, ...KENNEL_LOOT, ...HORN, ...OUT],
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "out-with-the-horn");
  assert.ok(state.inventory.includes("hunting-horn"));
  assert.equal(state.possessions.purse, 3000 + 3000);
  // The career's path through the Lodge (#444): a career enters at level 4
  // with about 2,950 XP, and the kennel fight and the ending's 3,800 take it
  // past level 5's 6,500.
  const [fought, ending] = xpOf(played, state);
  assert.match(fought[0], /Hesk's Hound/u);
  assert.ok(fought[1] >= 200);
  assert.deepEqual(ending, ["Out with the horn", 3800]);
  assert.ok(2950 + fought[1] + ending[1] >= 6500);
});

test("the kennel yard can still win at level 4, potion and all", () => {
  const { state } = firstJourney(
    lodge,
    level4,
    [...POTION_AND_LANTERN, ["move", "kennel-yard"]],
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
      ["move", "drovers-camp"],
      ["examine", "drovers-cart"],
      ["take", "cart-potion"],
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
  assert.equal(state.endingId, "out-empty-handed");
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
      ["take", "cooks-purse"],
      ["move", "lodge-hall"],
      ["use", "hesk-strongbox", "spare-key"],
      ["take", "hunting-horn"],
      ["examine", "hall-hearth"],
      ["take", "kings-hanger"],
      ["examine", "trophy-wall", "history"],
      ["take", "trophy-topaz"],
      ...OUT,
    ],
    ({ status }) => status === "escaped",
  );
  assert.equal(state.endingId, "out-with-the-horn");
  assert.ok(!state.clearedEncounterIds.includes("hall-bear"));
  // Taken gear is stowed until it is wielded.
  assert.ok(state.possessions.stowed.includes("shortsword-plus-1"));
});

/**
 * The release run's seed: Ada escapes with loot on its generated route, every
 * step offered: since #642 seed 1 fails the trophy wall it means to search.
 */
const RELEASE_SEED = 0;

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
    assert.equal(session.status, "escaped");
    assert.equal(session.ending.kind, "escape-with-loot");
    assert.deepEqual(
      turns.filter(({ skipped }) => skipped !== undefined),
      [],
    );
    assert.ok(turns.some(({ phase }) => phase === "fight"));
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
    assert.ok(session.ending.rewards.totalXp >= sheet.xp + 200 + 3800);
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
    assert.equal(report.ending.kind, "escape-with-loot");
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
// examine everything, take everything and use every item a feature accepts,
// so they are a player who clicks every button and chooses nothing. The
// witness ending needs a choice they never make: in the hall they take the
// verderer's sword from the hearth, which closes Hesk's door, before they
// can use a letter on it, and in the yard they kill his hound.
test("the clicker never brings Hesk out: no gate run uses a letter on the solar door or ends in The king's witness", () => {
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
              !run.uses.some((use) => use.startsWith("solar-door:")),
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
