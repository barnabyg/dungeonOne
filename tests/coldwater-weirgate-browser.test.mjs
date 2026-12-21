// Browser → API → storage: three level-3 journeys through The Coldwater
// Weirgate, each on its own library (tests/fixtures/libraries/) and seed:
// - Scenario 1: the level-3 Fighter Ada beats Sergeant Larrow and her
//   tollman for the grate key, the long fight ringing the weir bell (#641),
//   fails to break the grate, unlocks it, and
//   drops the counterweight on Grisk in the gear hall. On the way, the map
//   shows the Toll Hall's record without moving her. With no crank, she
//   leaves by the outfall with her finds, for no ending XP (#641).
// - Scenario 2: the level-3 Rogue Vex finds the keeper's crank and drains
//   the culvert with it, beats the Lockjaw patrol that wanders into the
//   sluice-house, disengages and flees Old Sullage in the lock chamber,
//   beats Grisk and throws every sluice open with the crank on the master
//   lever: the fast drain (#641).
// - Scenario 3 (#641): Ada drains the marsh safely. The kobolds let her
//   pass, Tikka asks her to open the lower gates, the Outfall's eels lure
//   Old Sullage away, the crank opens the lock paddles for the clan, she
//   throws Grisk into the gear train, and the sluice levers take the crank.
// The library file holds what each ending says.
import assert from "node:assert/strict";
import test from "node:test";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { levelThreeLibrary } from "../dist/test-fighter-5e.js";
import { rogueLibrary } from "../dist/test-rogue-5e.js";
import {
  clickAction,
  settled,
  startAdventure,
  text,
} from "./fixtures/browser-journey.mjs";
import { journey } from "./fixtures/module-journey.mjs";
import { readAda } from "./fixtures/save-files.mjs";
import { launch } from "./fixtures/session-layout.mjs";

const input = (path) =>
  fileURLToPath(new URL(`./fixtures/libraries/${path}`, import.meta.url));
const ADA_LIBRARY = input("level-3-ada.json");
const VEX_LIBRARY = input("level-3-vex.json");

const weirgate = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "coldwater-weirgate",
);

/** A browser on a server for `libraryPath` on `seed`, and its page. */
async function open(libraryPath, seed) {
  const server = await startFifthBrowserServer({
    libraryPath,
    seed,
    // shipped-modules.test.mjs gates every shipped module; skip it here.
    qualifies: () => true,
  });
  const browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  page.setDefaultTimeout(8000);
  await page.goto(server.url);
  return {
    page,
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}

/**
 * The button for a route step, as the handoff lists it: a step's third
 * part is the item a `use` uses, or else the approach of a check (#641).
 */
function button(page, [action, target, item]) {
  if (action === "use") {
    return page.locator(
      `button.act[data-action="use-on"][data-target="${target}"][data-item="${item}"]`,
    );
  }
  return page
    .locator(
      `button.act[data-action="${action}"][data-target="${target}"]${
        item === undefined ? "" : `[data-approach="${item}"]`
      }`,
    )
    .first();
}

/** Whether a fight is on: the turn line names a round. */
const fighting = async (page) =>
  ((await page.locator("#turn").textContent()) ?? "").startsWith("Round");

/**
 * The handoff's special fight actions, as a `journey` chooser: in the Lock
 * Chamber, Disengage, then flee to the Pump Room; with `gear`, a fight
 * action's [feature, approach], in the Gear Hall, use it while it is
 * offered.
 */
const COUNTERWEIGHT = ["counterweight-chain", "athletics"];
const GEAR_TRAIN = ["great-gear-train", "investigation"];
const special = (gear) => (views, state) => {
  if (state.roomId === "lock-chamber") {
    return (
      views.find(
        ({ action, available }) => action === "disengage" && available,
      ) ??
      views.find(
        ({ action, available, target }) =>
          action === "flee" && available && target.id === "pump-room",
      )
    );
  }
  if (gear !== undefined && state.roomId === "gear-hall") {
    return views.find(
      ({ action, available, feature, approach }) =>
        action === "use-feature" &&
        available &&
        feature.id === gear[0] &&
        approach?.id === gear[1],
    );
  }
  return undefined;
};

/**
 * One fight turn by the handoff's rule, the clicks a `journey` with the
 * `special` chooser makes: with `gear`, in the Gear Hall, use that fight
 * action by its approach; otherwise attack, make the extra attack
 * with a second light weapon, or end the turn. Vex's flight from the Lock
 * Chamber is clicked by its test, step by step. Neither character has a
 * reaction to answer a hit with at level 3, so no turn offers Take the hit.
 */
async function fightTurn(page, gear) {
  const enabled = async (locator) =>
    (await locator.count()) > 0 && (await locator.first().isEnabled());
  const room = await page.locator("#room-title").textContent();
  const choices = [
    ...(gear !== undefined && room === "Gear Hall"
      ? [
          page.locator(
            `button.act[data-action="use-feature"][data-feature="${gear[0]}"][data-approach="${gear[1]}"]`,
          ),
        ]
      : []),
    page.locator("#encounter button.attack"),
    page.locator('button.act[data-action="light-attack"]'),
  ];
  for (const choice of choices) {
    if (await enabled(choice)) {
      return settled(page, () => choice.first().click());
    }
  }
  return clickAction(page, "end-turn");
}

/** The character's HP as the status strip shows it, "13/28". */
const hp = async (page) =>
  /\d+\/\d+/u.exec(await page.locator("#character-hp").textContent())[0];

/**
 * Clicks each step of `route`, fighting each fight a step starts to its
 * end by the handoff's rule, and pushes the HP each fight ends at onto
 * `ends`; returns the history's text. A `leave` is answered Yes (#641).
 */
async function play(page, route, ends, gear = undefined) {
  for (const step of route) {
    if (step[0] === "leave") {
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      continue;
    }
    await settled(page, () => button(page, step).click());
    let fought = false;
    while (await fighting(page)) {
      fought = true;
      await fightTurn(page, gear);
    }
    if (fought) {
      ends.push(await hp(page));
    }
  }
  return text(page.locator("#log"));
}

/** The ending card's text, once the adventure is over. */
async function ending(page) {
  await page.locator("#ending").waitFor({ state: "visible" });
  return text(page.locator("#ending"));
}

/** Writes the history to DUNGEON_ONE_HANDOFF_LOG's folder, when set. */
async function keep(name, log) {
  const folder = process.env.DUNGEON_ONE_HANDOFF_LOG;
  if (folder !== undefined) {
    await writeFile(join(folder, `${name}.txt`), log);
  }
}

/** Asserts `log` says each of `quoted`, in order. */
function says(log, quoted) {
  let from = 0;
  for (const pattern of quoted) {
    const found = pattern.exec(log.slice(from));
    assert.ok(found, `${pattern} after:\n${log.slice(from)}`);
    from += found.index + found[0].length;
  }
}

/** Opens the map on the floor of `room` and shows its record. */
async function mapRecord(page, room) {
  await page.locator("#open-map").click();
  const box = page.locator(`.map-room[data-room='${room}'] > button`);
  const floors = page.locator("#map-floors button");
  for (let index = 0; (await box.count()) === 0; index += 1) {
    await floors.nth(index).click();
  }
  await box.click();
  const record = await text(page.locator("#map-record"));
  await page.locator("#close-map").click();
  return record;
}

const STAIR_ROUTE = [
  ["move", "toll-hall"],
  ["react", "attack"],
  ["examine", "sergeant-larrow"],
  ["take", "grate-key"],
  ["examine", "toll-chest"],
  ["take", "toll-potion"],
  ["take", "toll-takings"],
  ["move", "stair-head"],
  ["break", "iron-grate"],
  ["unlock", "iron-grate"],
  ["move", "stair-foot"],
  ["examine", "dead-goblin"],
  ["move", "pump-room"],
];
// #641: with no crank, nothing in the Gear Hall drains the marsh, and she
// leaves by the outfall.
const FIGHTER_ROUTE = [
  ...STAIR_ROUTE,
  ["move", "gear-hall"],
  ["move", "pump-room"],
  ["move", "outfall"],
  ["leave", "outfall"],
];
const INTO_THE_GEAR_HALL = STAIR_ROUTE.length;
// The handoff's seed for scenario 1: the grate's break fails by 5 or more,
// and Ada wins both fights by the rule (129 until the tollman and the
// gear-goblin joined, #641).
const FIGHTER_SEED = 392;

test(
  `increment 17 handoff 1: a Fighter beats Larrow and her tollman as the weir bell rings, fails to break the grate, checks the map, drops the counterweight on Grisk and, with no crank, leaves with her finds (seed ${FIGHTER_SEED})`,
  { timeout: 180000 },
  async () => {
    const [{ sheet: ada }] = levelThreeLibrary().characters;
    const played = journey(weirgate, ada, FIGHTER_SEED, FIGHTER_ROUTE, {
      browser: true,
      cast: special(COUNTERWEIGHT),
    });
    assert.equal(played.state.endingId, "out-with-the-weir-goods");
    assert.deepEqual(
      JSON.parse(await readFile(ADA_LIBRARY, "utf8")),
      JSON.parse(JSON.stringify(levelThreeLibrary())),
    );
    const directory = await mkdtemp(join(tmpdir(), "issue-414-fighter-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(ADA_LIBRARY, libraryPath);
    const { page, close } = await open(libraryPath, FIGHTER_SEED);
    try {
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      assert.match(
        await text(page.locator("#adventure-choices")),
        /The Coldwater Weirgate\nStart\nLevels 3–4\nMedium\n/u,
      );
      await startAdventure(page, "coldwater-weirgate");
      const ends = [];
      await play(page, STAIR_ROUTE, ends);
      // The map, in the Pump Room: choosing the Toll Hall, a floor up,
      // shows its record without moving her.
      assert.equal(
        await mapRecord(page, "toll-hall"),
        [
          "Toll Hall",
          "Fight with Sergeant Larrow, Lockjaw Tollman: won.",
          "Toll Chest: The boot held the lid open above the day’s takings. A red vial left a ring in the dust. You have taken the Potion of Healing and Day's Takings.",
          "Sergeant Larrow's body: Grate Key and Sergeant Larrow's Coins",
        ].join("\n"),
      );
      assert.equal(
        await page.locator("#room-title").textContent(),
        "Pump Room",
      );
      // Once the bell has rung, every room says the alarm is raised; its
      // words were told once, in the break's result.
      assert.equal(
        await page.locator("#room-alarm").textContent(),
        "The alarm is raised.",
      );
      const log = await play(
        page,
        FIGHTER_ROUTE.slice(INTO_THE_GEAR_HALL),
        ends,
        COUNTERWEIGHT,
      );
      // The HP Ada ends each fight at: the Toll Hall, the Gear Hall.
      assert.deepEqual(ends, ["18/28", "5/28"]);
      await keep("fighter", log);
      says(log, [
        /Sergeant Larrow sees you\. Reaction roll: 2d6 \(6 \+ 1\) − 1 Charisma = 6: uncertain\./u,
        /Lockjaw Tollman is defeated\./u,
        /The alarm is raised by the fight in the Toll Hall going on past round 3\. The weir bell booms and boots pound overhead\./u,
        /Sergeant Larrow is defeated\./u,
        /The alarm carries through the dark: d100 32, over 15: nothing stirs\./u,
        /You find the Grate Key and Sergeant Larrow's Coins\./u,
        /Athletics check, at advantage \(Remarkable Athlete\): d20 5 and 5, keeping 5; 5 \+ 3 \+ 2 proficiency = 10 against DC 15\. Failure by 5 or more\./u,
        /The grate clangs against its frame, and the noise rings up through the keep\./u,
        /You unlock the Iron Grate with the Grate Key\./u,
        /The Bell-Wire Deadfall deals 2 \+ 4 = 6 bludgeoning, halved to 3; you have 15\/28 HP\./u,
        /Initiative: Ada [^\n]* = 18; Grisk 14 \+ 2 = 16 \(roll-off 14\); Greasy Gear-Goblin 14 \+ 2 = 16 \(roll-off 9\)\./u,
        /You use the Counterweight Chain against Grisk\./u,
        /Athletics check, at advantage \(Remarkable Athlete\): d20 13 and 7, keeping 13; 13 \+ 3 \+ 2 proficiency = 18 against DC 13\. Success by 5 or more\./u,
        /The Counterweight Chain hits Grisk\. Damage 8 \+ 1 \+ 0 = 9 bludgeoning; Grisk has 12\/21 HP\./u,
        /Grisk is knocked prone by Ada's Counterweight Chain/u,
        /Grisk is defeated\./u,
        /Greasy Gear-Goblin is defeated\./u,
      ]);
      assert.match(
        await ending(page),
        /^Out with your finds\nEscaped with loot\n/u,
      );
      const record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      // Larrow's and her tollman's 50, Grisk's and his gear-goblin's 225;
      // leaving with finds pays nothing since #641.
      assert.deepEqual(
        [record.sheet.level, record.sheet.xp],
        [3, ada.xp + 275],
      );
      // The Day's Takings (20 gp until #443).
      assert.equal(record.sheet.purse, ada.purse + 4500);
    } finally {
      await close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

const ROGUE_ROUTE = [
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
  ["move", "lock-chamber"],
  ["move", "gear-hall"],
  ["examine", "stamped-wedge"],
  ["take", "drive-pin"],
  ["use", "stamped-wedge", "windlass-crank"],
  ["use", "ordinary-socket", "drive-pin"],
  ["use", "master-lever", "windlass-crank"],
  ["move", "pump-room"],
  ["move", "outfall"],
  ["leave", "outfall"],
];
// The step into the Lock Chamber, where Vex flees Old Sullage.
const INTO_THE_LOCK = ROGUE_ROUTE.findIndex(
  ([action, target]) => action === "move" && target === "lock-chamber",
);
// The handoff's seed for scenario 2: the Lockjaw patrol wanders into the
// sluice-house, and Vex wins every fight she stays in by the rule.
const ROGUE_SEED = 152;

test(
  `increment 17 handoff 2: a Rogue drains the culvert, meets a wandering patrol, flees the ogre and throws every sluice open (seed ${ROGUE_SEED})`,
  { timeout: 180000 },
  async () => {
    const [{ sheet: vex }] = rogueLibrary().characters;
    const played = journey(weirgate, vex, ROGUE_SEED, ROGUE_ROUTE, {
      browser: true,
      cast: special(),
    });
    assert.equal(played.state.endingId, "sluices-open-fast");
    assert.deepEqual(
      JSON.parse(await readFile(VEX_LIBRARY, "utf8")),
      JSON.parse(JSON.stringify(rogueLibrary())),
    );
    const directory = await mkdtemp(join(tmpdir(), "issue-414-rogue-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(VEX_LIBRARY, libraryPath);
    const { page, close } = await open(libraryPath, ROGUE_SEED);
    try {
      await page
        .locator("#characters button")
        .filter({ hasText: "Vex" })
        .click();
      await startAdventure(page, "coldwater-weirgate");
      const ends = [];
      await play(page, ROGUE_ROUTE.slice(0, INTO_THE_LOCK), ends);
      // Old Sullage wakes in the Lock Chamber. Fleeing would draw its attack
      // until Vex disengages.
      await settled(page, () =>
        button(page, ROGUE_ROUTE[INTO_THE_LOCK]).click(),
      );
      const drawn = page.locator("#flee-attacks");
      assert.equal(
        await drawn.textContent(),
        "Draws an attack from Old Sullage",
      );
      await settled(page, () =>
        page.locator('button.act[data-action="disengage"]').click(),
      );
      assert.equal(await drawn.textContent(), "Draws no attacks");
      // From Flee's menu (#525).
      await clickAction(page, "flee", "pump-room");
      assert.equal(
        await page.locator("#room-title").textContent(),
        "Pump Room",
      );
      const log = await play(page, ROGUE_ROUTE.slice(INTO_THE_LOCK + 1), ends);
      // The Lockjaw patrol and Grisk.
      assert.deepEqual(ends, ["21/21", "6/21"]);
      await keep("rogue", log);
      says(log, [
        /Behind the charts hangs an iron crank with a square socket, worn bright with use\./u,
        /You listen as you go: d100 2, 15 or less: Patrolling Bandit and Patrol Bandit come upon you\./u,
        /Patrol Bandit is defeated\./u,
        /Patrolling Bandit is defeated\./u,
        /You use the Windlass Crank on the Drain Gear\. The crank fits the socket\./u,
        /The way to the Drain Mouth is open\./u,
        /Initiative: Old Sullage 11 − 1 = 10; Vex 4 \+ 4 = 8\./u,
        /Old Sullage attacks Vex with Greatclub: 7 \+ 6 = 13 against AC 15\. Miss\./u,
        /You disengage: fleeing this turn draws no attacks\./u,
        /You flee, disengaged: no foe gets an attack on you as you go\./u,
        /You get away from the Lock Chamber into the Pump Room, leaving Old Sullage behind\. The fight is unresolved:/u,
        /Grisk is defeated\./u,
        /You use the Windlass Crank on the Master Lever\. [^\n]*all the sluices open together/u,
      ]);
      assert.match(await ending(page), /^The Price of Winter\nVictory\n/u);
      const record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      // The patrol's 50, Grisk's and his gear-goblin's 225 and the ending's
      // 1,800; nothing for the ogre she fled.
      assert.deepEqual(
        [record.sheet.level, record.sheet.xp],
        [4, vex.xp + 2075],
      );
    } finally {
      await close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

const SAFE_ROUTE = [
  ["move", "barge-yard"],
  ["move", "keepers-office"],
  ["examine", "chart-cupboard"],
  ["take", "windlass-crank"],
  ["examine", "keepers-desk"],
  ["move", "barge-yard"],
  ["move", "sluice-house"],
  ["use", "drain-gear", "windlass-crank"],
  ["move", "drain-mouth"],
  ["move", "kobold-warren"],
  ["react", "let-pass"],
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
  ["examine", "stamped-wedge"],
  ["take", "drive-pin"],
  ["use", "stamped-wedge", "windlass-crank"],
  ["use", "ordinary-socket", "drive-pin"],
  ["use", "sluice-levers", "windlass-crank"],
  ["move", "pump-room"],
  ["move", "outfall"],
  ["leave", "outfall"],
];
// The seed for scenario 3: the kobolds are indifferent and let Ada pass,
// her Persuasion with Tikka fails and still readies the clan, and she wins
// the Gear Hall by the rule.
const SAFE_SEED = 40;

test(
  `#641 handoff: a Fighter gets the kobolds out by the lower gates and drains the marsh Down the river (seed ${SAFE_SEED})`,
  { timeout: 180000 },
  async () => {
    const [{ sheet: ada }] = levelThreeLibrary().characters;
    const played = journey(weirgate, ada, SAFE_SEED, SAFE_ROUTE, {
      browser: true,
      cast: special(GEAR_TRAIN),
    });
    assert.equal(played.state.endingId, "down-the-river");
    const directory = await mkdtemp(join(tmpdir(), "issue-641-safe-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(ADA_LIBRARY, libraryPath);
    const { page, close } = await open(libraryPath, SAFE_SEED);
    try {
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await startAdventure(page, "coldwater-weirgate");
      const ends = [];
      const log = await play(page, SAFE_ROUTE, ends, GEAR_TRAIN);
      // Grisk, the one fight.
      assert.equal(ends.length, 1);
      await keep("safe", log);
      says(log, [
        /Reeve says all at once\. I won't\./u,
        /You use the Windlass Crank on the Drain Gear\./u,
        /Kobold Gearwright, Kobold Netter and Kobold Stoker see you\. Reaction roll: [^\n]*: indifferent\./u,
        /Kobold Gearwright, Kobold Netter and Kobold Stoker let you pass: the encounter ends peacefully\./u,
        // Her Persuasion fails, and still the clan makes ready.
        /Persuasion check: [^\n]* against DC 10\. Failure\./u,
        /She hesitates, then nods\./u,
        /Behind her, slowly, the clan begins to pack its baskets\./u,
        /A string of fat eels hangs ready/u,
        /You use the String of Eels on the Feeding Hatch\./u,
        /You use the Windlass Crank on the Lock Paddles\. [^\n]*the kobolds come/u,
        /You use the Great Gear Train against Grisk\./u,
        /Grisk is defeated\./u,
        /You use the Windlass Crank on the Sluice Levers\. [^\n]*one by one the sluices open/u,
      ]);
      assert.doesNotMatch(log, /Old Sullage attacks/u);
      assert.match(await ending(page), /^Down the river\nVictory\n/u);
      const record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      // Grisk's 200 and half the gear-goblin's 25 (it fled), the kobolds'
      // peaceful 75, and the 1,800 both drains share.
      assert.deepEqual(
        [record.sheet.level, record.sheet.xp],
        [4, ada.xp + 2087],
      );
    } finally {
      await close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

// Through the real controls, including a reload after trying the blocked shaft.
test(
  "Coldwater: Hobb and both communities, a blocked drive, resume and one fee",
  { timeout: 240000 },
  async () => {
    const route = [
      ["examine", "gate-arch"],
      ["move", "barge-yard"],
      ["move", "keepers-office"],
      ["examine", "chart-cupboard"],
      ["take", "windlass-crank"],
      ["take", "shackle-pick"],
      ["examine", "keepers-desk"],
      ["examine", "water-gauge"],
      ["move", "barge-yard"],
      ["move", "kennel-larder"],
      ["talk", "hobbs-kobolds"],
      ["talk", "dry-hideout"],
      ["use", "hobbs-shackle", "shackle-pick"],
      ["move", "barge-yard"],
      ["move", "sluice-house"],
      ["use", "drain-gear", "windlass-crank"],
      ["move", "drain-mouth"],
      ["move", "outfall"],
      ["move", "pump-room"],
      ["talk", "grisk-terms", "persuasion"],
      ["move", "gear-hall"],
      ["talk", "bind-grisk"],
      ["examine", "stamped-wedge"],
      ["take", "drive-pin"],
      ["use", "stamped-wedge", "windlass-crank"],
      ["move", "pump-room"],
      ["move", "outfall"],
      ["move", "wheel-pit"],
      ["use", "test-drive", "drive-pin"],
      ["use", "screen-chain", "windlass-crank"],
      ["use", "bank-drive", "drive-pin"],
      ["move", "outfall"],
      ["move", "pump-room"],
      ["move", "gear-hall"],
      ["use", "third-release", "windlass-crank"],
      ["move", "pump-room"],
      ["move", "outfall"],
      ["leave", "outfall"],
    ];
    const directory = await mkdtemp(join(tmpdir(), "coldwater-third-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(ADA_LIBRARY, libraryPath);
    const before = await readAda(libraryPath);
    const { page, close } = await open(libraryPath, 2);
    try {
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await startAdventure(page, "coldwater-weirgate");
      const panel = page.locator("#objectives");
      assert.equal(await panel.innerText(), "Objectives in progress");
      const cut = route.findIndex((x) => x[1] === "screen-chain");
      const arrival = route.findIndex((x) => x[1] === "gear-hall") + 1;
      await play(page, route.slice(0, arrival), []);
      await page.locator("#open-journal").click();
      assert.match(
        await page.locator("#journal-entries").innerText(),
        /floods the kobold nests/u,
      );
      await page.getByText("Close journal").click();
      const log = await play(page, route.slice(arrival, cut), []);
      assert.match(log, /pin springs back/u);
      assert.equal(await panel.innerText(), "Objectives 1 of 3 (Free Hobb)");
      await page.reload();
      await page.locator("#adventure").waitFor({ state: "visible" });
      await page.locator("#log li").first().waitFor();
      await page.locator("#open-journal").click();
      assert.equal(
        await page.locator("#journal-entries").locator(":scope > *").count(),
        4,
      );
      await page.getByText("Close journal").click();
      await play(page, route.slice(cut, -1), []);
      assert.equal(
        await panel.innerText(),
        "Objectives 3 of 3 (Free Hobb, Save the kobold clan, Save the harvest)",
      );
      await play(page, route.slice(-1), []);
      const result = await ending(page);
      assert.match(result, /The Third Channel/u);
      assert.match(result, /Fennick honours the contract/u);
      assert.match(result, /Grisk faces the reeve/u);
      const after = await readAda(libraryPath);
      assert.equal(after.sheet.purse, before.sheet.purse + 10000);
      assert.ok(after.sheet.finds.includes("coldwater-weirgate/reeves-fee"));
      assert.equal(after.session, undefined);
    } finally {
      await close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

test(
  "a paid character who later evacuates the clan receives only new encounter XP",
  { timeout: 180000 },
  async () => {
    const library = JSON.parse(await readFile(ADA_LIBRARY, "utf8"));
    const sheet = library.characters[0].sheet;
    sheet.finds.push("coldwater-weirgate/reeves-fee");
    sheet.xpAwards.push("coldwater-weirgate/ending/third-channel");
    const directory = await mkdtemp(join(tmpdir(), "coldwater-repeat-"));
    const libraryPath = join(directory, "characters.json");
    await writeFile(libraryPath, JSON.stringify(library));
    const { page, close } = await open(libraryPath, SAFE_SEED);
    try {
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await startAdventure(page, "coldwater-weirgate");
      await play(page, SAFE_ROUTE, [], GEAR_TRAIN);
      assert.match(await ending(page), /fee has already been paid/u);
      const after = await readAda(libraryPath);
      assert.equal(after.sheet.purse, sheet.purse);
      assert.equal(after.sheet.xp, sheet.xp + 287);
      assert.deepEqual(after.sheet.finds, sheet.finds);
    } finally {
      await close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
