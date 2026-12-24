import { defaultPlacement } from "../dist/character-5e.js";
import { FifthCharacterLibrary } from "../dist/character-library-5e.js";
import { WIZARD } from "../dist/wizard-5e.js";
// Browser → API → saved library. Exercise both levels, the checks and all four commitments.
import assert from "node:assert/strict";
import test from "node:test";
import { writeFile, copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { levelFourCareerLibrary } from "../dist/test-fighter-5e.js";
import { explore, launch } from "./fixtures/session-layout.mjs";
import {
  clickAction,
  fight,
  fightTurn,
  settled,
  startAdventure,
  text,
} from "./fixtures/browser-journey.mjs";
import { firstJourney, journey, xpOf } from "./fixtures/module-journey.mjs";
import { loneGoblin } from "./fixtures/modules.mjs";
import { readAda } from "./fixtures/save-files.mjs";

const LIBRARY = fileURLToPath(
  new URL("./fixtures/libraries/level-4-ada-4100-xp.json", import.meta.url),
);

const lodge = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "thornwood-lodge",
);
const [{ sheet }] = levelFourCareerLibrary().characters;

const ROUTE = [
  ["examine", "woodpile"],
  ["take", "hooded-lantern"],
  ["talk", "the-poachers-path", "persuasion"],
  ["move", "oak-cut"],
  ["move", "poachers-hide"],
  ["examine", "poachers-cache"],
  ["take", "hide-potion"],
  ["take", "trap-tongs"],
  ["move", "lodge-kitchen"],
  ["move", "kennel-yard"],
  ["examine", "hounds-kennel"],
  ["take", "hunting-cup"],
  ["take", "kennel-gold"],
  ["take", "spare-key"],
  ["move", "lodge-kitchen"],
  ["examine", "larder-hooks"],
  ["take", "venison-haunch"],
  ["use", "serving-hatch", "venison-haunch"],
  ["move", "lodge-hall"],
  ["examine", "bear-chain"],
  ["take", "cooks-purse"],
  ["use", "hesk-strongbox", "spare-key"],
  ["take", "hunting-horn"],
  ["take", "hesk-gold"],
  ["move", "lodge-kitchen"],
  ["move", "poachers-hide"],
  ["move", "oak-cut"],
  ["move", "forest-gate"],
  ["use", "receiving-desk", "hunting-horn"],
];

// The handoff's seed for scenario 2: Ada's clicks win Brann over, kill both
// beasts (neither flees, so each gives its full XP) and walk out with the
// horn. The engine journey checks that before the browser plays it. Seed 3
// since the kennel yard's beasts lay in wait (#556); 1 since the Champion's
// initiative advantage (#315) moved the dice, 2 before.
const seed = 3;

test(
  `Thornwood Lodge handoff: a level-4 Fighter talks her way to the poachers' hide, wins the kennel yard, returns the horn to Voss and reaches level 5 (seed ${seed})`,
  { timeout: 120000 },
  async () => {
    const played = journey(
      lodge,
      sheet,
      seed,
      [...ROUTE, ["leave", "forest-gate"]],
      { browser: true },
    );
    assert.equal(played.state.endingId, "out-with-the-horn");
    assert.deepEqual(xpOf(played.runtime, played.state)[0], [
      "Defeated Bramble and Kennel Mastiff",
      225,
    ]);
    // The library fixture matches its generator; regenerate it when the format changes.
    assert.deepEqual(
      JSON.parse(await readFile(LIBRARY, "utf8")),
      JSON.parse(JSON.stringify(levelFourCareerLibrary())),
    );
    const directory = await mkdtemp(join(tmpdir(), "issue-291-browser-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(LIBRARY, libraryPath);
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
    try {
      await page.goto(server.url);
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      assert.match(
        await text(page.locator("#adventure-choices")),
        /The Thornwood Lodge\nStart\nLevels 4–5\nEasy\n/u,
      );
      await startAdventure(page, "thornwood-lodge");
      for (const [action, target, approach] of ROUTE) {
        if (action === "talk") {
          // One Talk button per approach: Persuasion or Intimidation.
          await settled(page, () =>
            page
              .locator(
                `button.act[data-action="talk"][data-target="${target}"][data-approach="${approach}"]`,
              )
              .click(),
          );
          assert.match(
            await text(page.locator("#log li").last()),
            /Persuasion check/u,
          );
          continue;
        }
        if (action === "use") {
          await settled(page, () =>
            page
              .locator(
                `button.act[data-action="use-on"][data-target="${target}"][data-item="${approach}"]`,
              )
              .click(),
          );
          continue;
        }
        await clickAction(page, action, target);
        // Entering the yard starts the kennel fight: fight it out.
        if (action === "move" && target === "kennel-yard") {
          await fight(page);
        }
      }
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor({ state: "visible" });
      const ending = await text(page.locator("#ending"));
      assert.match(ending, /slips a knife/u);
      assert.match(ending, /^An honest day's work\nVictory\n/u);
      assert.ok(
        ending.includes(
          "Defeated Bramble and Kennel Mastiff: +225 XP\nAn honest day's work: +3800 XP",
        ),
        ending,
      );
      assert.equal(
        await page.locator("#level-up-title").textContent(),
        "Level up: Ada is now level 5",
      );
      assert.match(
        await page.locator("#level-up").innerText(),
        /Extra Attack/u,
      );

      // Storage holds what the ending says.
      const record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      assert.deepEqual(
        [record.sheet.level, record.sheet.xp],
        [5, 4100 + 225 + 3800],
      );
      assert.equal(record.sheet.purse, 3000 + 1500 + 3000 + 10000);
      assert.deepEqual(
        record.sheet.treasure.map(({ name }) => name),
        ["Gilt Hunting Cup"],
      );
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

const LEVEL_FIVE = fileURLToPath(
  new URL("./fixtures/libraries/level-5-ada.json", import.meta.url),
);
// Includes the additional Oak Cut crossing on the lantern errand.
const CHECKS_SEED = 1052;

/** A check's button: by approach, and the retry's own button. */
const checkButton = (page, action, target, { approach, retry } = {}) =>
  page.locator(
    `button.act[data-action="${action}"][data-target="${target}"]` +
      (approach === undefined ? "" : `[data-approach="${approach}"]`) +
      (retry ? "[data-retry]" : ":not([data-retry])"),
  );
const lastEntry = (page) => text(page.locator("#log li").last());

test(
  `Thornwood Lodge handoff: a level-5 Fighter fails the trophy wall, retries it with the lantern, reads Hesk's strongbox and finds the man-trap (seed ${CHECKS_SEED})`,
  { timeout: 120000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "issue-291-checks-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(LEVEL_FIVE, libraryPath);
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: CHECKS_SEED,
      qualifies: () => true,
    });
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    page.setDefaultTimeout(8000);
    const click = (action, target, options) =>
      settled(page, () => checkButton(page, action, target, options).click());
    try {
      await page.goto(server.url);
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await startAdventure(page, "thornwood-lodge");
      await clickAction(page, "examine", "woodpile");
      await clickAction(page, "move", "oak-cut");
      await clickAction(page, "move", "kennel-yard");
      await fight(page);
      await clickAction(page, "examine", "hounds-kennel");
      await clickAction(page, "take", "spare-key");
      // The kennels' hall door is nailed shut: the way in is the kitchen.
      await clickAction(page, "move", "lodge-kitchen");
      await clickAction(page, "move", "lodge-hall");
      await fight(page);

      const wall = page.locator('#features li[data-id="trophy-wall"]');
      assert.doesNotMatch(await wall.textContent(), /Topaz|Potion of Healing/u);
      // The trophy wall offers one Examine per approach.
      assert.equal(
        await checkButton(page, "examine", "trophy-wall", {
          approach: "history",
        }).count(),
        1,
      );
      await click("examine", "trophy-wall", { approach: "perception" });
      assert.match(
        await lastEntry(page),
        /^Perception check: d20 \d+ \+ 0 \+ 3 proficiency = \d+ against DC 15\. Failure\./u,
      );
      assert.doesNotMatch(await wall.textContent(), /Topaz|Potion of Healing/u);
      // No lantern yet: no other try.
      assert.equal(
        await checkButton(page, "examine", "trophy-wall", {
          approach: "perception",
          retry: true,
        }).count(),
        0,
      );
      await clickAction(page, "move", "lodge-kitchen");
      await clickAction(page, "move", "kennel-yard");
      await clickAction(page, "move", "oak-cut");
      await clickAction(page, "move", "forest-gate");
      await clickAction(page, "take", "hooded-lantern");
      await clickAction(page, "move", "oak-cut");
      await clickAction(page, "move", "kennel-yard");
      await clickAction(page, "move", "lodge-kitchen");
      await clickAction(page, "move", "lodge-hall");
      await click("examine", "trophy-wall", {
        approach: "perception",
        retry: true,
      });
      const retried = await lastEntry(page);
      assert.match(
        retried,
        /Another try at the Trophy Wall \(Hooded Lantern\)\.\nPerception check: d20 \d+ \+ 0 \+ 3 proficiency = \d+ against DC 15\. Success by 5 or more\./u,
      );
      assert.match(
        retried,
        /You find the Topaz\.\nYou find the Potion of Healing\./u,
      );

      // Hesk's strongbox (#642) is read with Investigation or Insight.
      await click("examine", "hesk-strongbox", { approach: "insight" });
      assert.match(
        await lastEntry(page),
        /^Insight check: d20 \d+ \+ \d+ = \d+ against DC 12\. Success\.[\s\S]*The horn of the King's Verderer, held for the King\./u,
      );
      await clickAction(page, "search", "lodge-hall");
      assert.match(await lastEntry(page), /You find a Man-trap/u);
      await clickAction(page, "disarm", "gallery-man-trap");
      assert.match(await lastEntry(page), /You disarm the Man-trap\./u);
      await clickAction(page, "take", "trophy-topaz");
      await clickAction(page, "take", "trophy-potion");
      await settled(page, () =>
        page
          .locator(
            'button.act[data-action="use-on"][data-target="hesk-strongbox"][data-item="spare-key"]',
          )
          .click(),
      );
      await clickAction(page, "take", "hunting-horn");
      await clickAction(page, "move", "lodge-kitchen");
      await clickAction(page, "move", "lodge-hall");
      await page.reload();
      await wall.waitFor();
      assert.doesNotMatch(await wall.innerText(), /Topaz|Potion of Healing/u);
      await wall.getByText("What you found", { exact: true }).click();
      const recalled = await wall.innerText();
      assert.match(recalled, /One shield bears no king's arms/u);
      assert.match(recalled, /Topaz and Potion of Healing/u);
      await clickAction(page, "move", "lodge-kitchen");
      await clickAction(page, "move", "kennel-yard");
      await clickAction(page, "move", "falconers-mews");
      await clickAction(page, "examine", "falconers-bench");
      const bench = page.locator("#log > li").last();
      assert.match(await bench.innerText(), /hall bear quiets for meat/u);
      assert.doesNotMatch(await bench.innerText(), /Potion of Healing/u);
      await bench.getByText("Items found", { exact: true }).click();
      assert.match(await bench.innerText(), /You find the Potion of Healing/u);
      await clickAction(page, "move", "kennel-yard");
      await clickAction(page, "move", "oak-cut");
      await clickAction(page, "move", "forest-gate");
      await clickAction(page, "use-on", "receiving-desk");
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.ok(
        (await text(page.locator("#ending"))).includes(
          "Defeated Bramble and Kennel Mastiff: +225 XP\nDefeated Baiting Bear: +200 XP\nAn honest day's work: +3800 XP",
        ),
      );
      const record = await readAda(libraryPath);
      assert.equal(record.sheet.xp, 6500 + 225 + 200 + 3800);
      assert.deepEqual(
        record.sheet.treasure.map(({ name }) => name),
        ["Topaz"],
      );
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

const LEVEL_THREE = fileURLToPath(
  new URL("./fixtures/libraries/level-3-ada-2690-xp.json", import.meta.url),
);

test(
  "increment 14 handoff: a won fight takes the 2,690 XP Ada to level 4, owing her choices (seed 0)",
  { timeout: 120000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "issue-291-level-4-"));
    const libraryPath = join(directory, "characters.json");
    await copyFile(LEVEL_THREE, libraryPath);
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [loneGoblin],
      qualifies: () => true,
    });
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    page.setDefaultTimeout(8000);
    try {
      await page.goto(server.url);
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await startAdventure(page, "lone-goblin");
      assert.match(
        await lastEntry(page),
        /Initiative: Ada \(advantage: Remarkable Athlete, d20s 12 and 11, kept\) 12 \+ 2 = 14; Goblin Warrior 5 \+ 2 = 7\./u,
      );
      await fight(page);
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.equal(
        await page.locator("#level-up-title").textContent(),
        "Level up: Ada is now level 4",
      );
      const record = await readAda(libraryPath);
      assert.deepEqual(
        [record.sheet.level, record.sheet.xp, record.sheet.hp],
        [4, 2740, 36],
      );
      // Her level-4 Ability Score Improvement is still owed.
      assert.deepEqual(record.sheet.abilityScoreImprovements, []);
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

const writ = [
  ["examine", "reeves-notice"],
  ["take", "reeves-warrant"],
  ["move", "oak-cut"],
];
const boughtLetter = [
  ...writ,
  ["move", "drovers-camp"],
  ["talk", "the-verderers-ride"],
  ["use", "wennas-satchel", "reeves-warrant"],
  ["take", "reeves-second-letter"],
  ["move", "oak-cut"],
];
const kitchenToHall = [
  ["move", "lodge-kitchen"],
  ["examine", "larder-hooks"],
  ["take", "venison-haunch"],
  ["use", "serving-hatch", "venison-haunch"],
  ["move", "lodge-hall"],
];
const signed = [
  ...boughtLetter,
  ["use", "wagon", "reeves-warrant"],
  ["move", "poachers-hide"],
  ...kitchenToHall,
  ["use", "seal-board", "reeves-second-letter"],
];
const home = [
  ["move", "lodge-kitchen"],
  ["move", "poachers-hide"],
  ["move", "oak-cut"],
  ["move", "forest-gate"],
];
const booksOnly = [
  ...writ,
  ["use", "wagon", "reeves-warrant"],
  ["move", "poachers-hide"],
  ["examine", "poachers-cache"],
  ["take", "whistle"],
  ["move", "oak-cut"],
  ["use", "kennel-call", "whistle"],
  ["move", "kennel-yard"],
  ["examine", "hounds-kennel"],
  ["take", "spare-key"],
  ...kitchenToHall,
  ["use", "hesk-strongbox", "spare-key"],
  ["take", "hunting-horn"],
];
const death = [
  ["move", "captains-solar"],
  ["examine", "hesk-desk"],
  ["examine", "captain-hesk"],
  ["take", "hesks-key"],
  ["move", "lodge-hall"],
  ["use", "hesk-strongbox", "hesks-key"],
];
const raid = [...signed, ["move", "captains-solar"]];
const lossSeed = firstJourney(
  lodge,
  {
    ...JSON.parse(await readFile(LEVEL_FIVE, "utf8")).characters[0].sheet,
    purse: 5000,
  },
  raid,
  (s) => s.status === "defeat",
  { browser: true },
).seed;
for (const [choice, title, fee, seed] of [
  ["leave", "Unfinished business", 0, 0],
  ["press-voss", "Accounts without an order", 275, 2],
  ["receiving-desk", "An honest day's work", 100, 2],
  ["fall", "Fallen in the Thornwood", 0, lossSeed],
  ["escort-dispatch", "The King's Witness", 50, 0],
  ["private-offer", "The price of silence", 275, 0],
  ["dispatch", "A dead man's justice", 50, 10],
]) {
  test("Thornwood: " + title, { timeout: 180000 }, async () => {
    const folder = await mkdtemp(join(tmpdir(), "thornwood-case-"));
    const libraryPath = join(folder, "characters.json");
    const data = JSON.parse(await readFile(LEVEL_FIVE, "utf8"));
    data.characters[0].sheet.purse = 5000;
    await writeFile(libraryPath, JSON.stringify(data));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed,
      qualifies: () => true,
    });
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    page.setDefaultTimeout(15000);
    const act = async ([action, target, item]) => {
      if (action === "use") {
        await settled(page, () =>
          page
            .locator(
              `button.act[data-action="use-on"][data-target="${target}"][data-item="${item}"]`,
            )
            .click(),
        );
      } else {
        await clickAction(page, action, target);
        if (
          action === "move" &&
          target === "captains-solar" &&
          choice !== "fall"
        ) {
          await fight(page);
        }
      }
    };
    try {
      await page.goto(server.url);
      if (choice === "private-offer") {
        await page.locator("#open-settings").click();
        await page.locator("#setting-itemsFound-scarce").check();
        await page.locator("#feedback").filter({ hasText: "Saved." }).waitFor();
        await page.goto(server.url);
      }
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await startAdventure(page, lodge.id);
      const progress = page.locator("#objectives");
      assert.equal(await progress.innerText(), "Objectives in progress");
      assert.doesNotMatch(
        await page.locator("#features").innerText(),
        /275 gp|witness|murder order/iu,
      );
      if (choice === "leave" || choice === "fall") {
        if (choice === "leave") {
          await page.locator("#leave-controls button").click();
          await page.locator("#confirm-leave").click();
        } else {
          for (const step of raid) {
            await act(step);
          }
          while (await page.locator("#ending").isHidden()) {
            await fightTurn(page);
          }
        }
        await page.locator("#ending").waitFor();
        assert.ok((await text(page.locator("#ending"))).startsWith(title));
        const saved = await readAda(libraryPath);
        assert.equal(saved.session, undefined);
        assert.equal(saved.sheet.purse, 5000);
        assert.ok(!saved.sheet.finds.includes("thornwood-lodge/commission"));
        return;
      }
      const finish = async (target, endingTitle, balance) => {
        await act(["use", target, "hunting-horn"]);
        await page.reload();
        await page.locator("#leave-controls button").waitFor();
        assert.equal(
          await page.locator('button.act[data-action="use-on"]').count(),
          0,
        );
        await page.locator("#leave-controls button").click();
        await page.locator("#confirm-leave").click();
        await page.locator("#ending").waitFor({ state: "visible" });
        const ended = await text(page.locator("#ending"));
        assert.ok(ended.startsWith(endingTitle + "\nVictory"), ended);
        assert.doesNotMatch(ended, /slips a knife/u);
        const { sheet: final, session } = await readAda(libraryPath);
        assert.equal(session, undefined);
        assert.equal(final.purse, (balance + fee) * 100);
        assert.equal(
          final.stowed.includes("shortsword-plus-1"),
          choice === "escort-dispatch",
        );
        assert.equal(
          final.finds.includes("thornwood-lodge/kings-hanger"),
          choice === "escort-dispatch",
        );
        assert.ok(final.finds.includes("thornwood-lodge/commission"));
        assert.ok(
          final.xpAwards.some((id) => id.startsWith("thornwood-lodge/ending/")),
        );
      };
      if (choice === "press-voss" || choice === "receiving-desk") {
        for (const step of booksOnly) {
          await act(step);
        }
        await settled(page, () =>
          checkButton(page, "examine", "collar", {
            approach: "insight",
          }).click(),
        );
        await act(["use", "cradle", "hunting-horn"]);
        for (const step of home) {
          await act(step);
        }
        const desk = page.locator("#features");
        assert.match(await desk.innerText(), /Press Voss/u);
        assert.doesNotMatch(await desk.innerText(), /275 gp/u);
        assert.match(await desk.innerText(), /100 gp/u);
        if (choice === "receiving-desk") {
          await finish(choice, title, 50);
          return;
        }
        await act(["use", "press-voss", "hunting-horn"]);
        assert.match(await lastEntry(page), /I signed the false permits/u);
        await page.reload();
        await page.locator("#adventure").waitFor({ state: "visible" });
        assert.match(await desk.innerText(), /275 gp/u);
        assert.doesNotMatch(
          await desk.innerText(),
          /100 gp|File without|Send Hesk/u,
        );
        await finish("private-offer", "The price of silence", 50);
        return;
      }
      if (choice === "escort-dispatch") {
        await act(["talk", "challenge-voss"]);
        assert.match(
          await page.locator("#log").innerText(),
          /Show me what you have/u,
        );
      }
      for (const step of signed) {
        await act(step);
      }
      const solar = page.locator('#room-things [data-id="captains-solar"]');
      assert.match(await solar.innerText(), /greatsword.*from the hall/u);
      assert.equal(await progress.innerText(), "Objectives in progress");
      if (choice === "escort-dispatch") {
        await act(["examine", "hall-hearth"]);
        await act(["take", "oath-blade"]);
        assert.match(
          await page.locator("#features").innerText(),
          /Hesk refuses/u,
        );
        const escort = page.locator(
          'button.act[data-action="use-on"][data-target="solar-door"]',
        );
        assert.equal(await escort.count(), 0);
        await act(["use", "hall-hearth", "oath-blade"]);
        assert.equal(await escort.count(), 0);
        await act(["use", "pledge", "reeves-warrant"]);
      }
      for (const step of choice === "dispatch"
        ? death
        : [["use", "solar-door", "reeves-warrant"]]) {
        await act(step);
      }
      assert.doesNotMatch(await solar.innerText(), /greatsword/u);
      await act(["take", "hunting-horn"]);
      assert.equal(
        await progress.innerText(),
        "Objectives 1 of 1 (Verderer's horn)",
      );
      await act(["use", "cradle", "hunting-horn"]);
      for (const step of home) {
        await act(step);
      }
      await page.reload();
      await page.locator("#adventure").waitFor({ state: "visible" });
      await page.locator("#open-journal").click();
      const journal = page.locator("#journal-entries");
      assert.equal(await journal.locator(":scope > *").count(), 5);
      assert.match(await journal.innerText(), /Voss hired Rusk/u);
      await page.getByText("Close journal").click();
      const features = await page.locator("#features").innerText();
      assert.match(features, /275 gp/u);
      assert.doesNotMatch(features, /100 gp/u);
      assert.equal(
        features.includes("File without a witness"),
        choice === "dispatch",
      );
      if (choice === "dispatch") {
        assert.match(features, /timber fraud.*murder will remain disputed/u);
      }
      await finish(choice, title, 10);
    } finally {
      await browser.close();
      await server.close();
      await rm(folder, { recursive: true, force: true });
    }
  });
}

const shipped = await loadBuiltInFifthAdventures();
const shippedModule = (id) => shipped.find((adventure) => adventure.id === id);

test("the shipped modules hide the caster items in the specified caches", () => {
  const items = (id) =>
    shippedModule(id)
      .rooms.flatMap(({ id: roomId, items: placed }) =>
        placed.map((item) => ({ roomId, ...item })),
      )
      .filter(({ kind }) => kind === "caster-item")
      .map(({ roomId, id: itemId, casterItem, hiddenIn }) => [
        roomId,
        itemId,
        casterItem,
        hiddenIn,
      ]);
  assert.deepEqual(items("coldwater-weirgate"), [
    ["pump-room", "keepers-wand", "wand-of-the-war-mage-plus-1", "dry-shelf"],
  ]);
  assert.deepEqual(items("thornwood-lodge"), [
    ["keep-hall", "oilskin-pearl", "pearl-of-power", "reaver-strongbox"],
  ]);
});

test(
  "a Wizard finds Thornwood Lodge's Pearl of Power under the false bottom and is attuned to it",
  { timeout: 120000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "issue-540-browser-"));
    const libraryPath = join(directory, "characters.json");
    const library = new FifthCharacterLibrary(libraryPath, 0);
    const started = await library.startCreation();
    await library.create(
      "Vela",
      {
        ...WIZARD.defaults,
        placement: defaultPlacement(started.pendingCreation.dice, WIZARD),
      },
      started.revision,
      "wizard",
    );
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      // Isolate attunement for a novice Wizard by starting at the cache after the alarm.
      adventures: [
        {
          ...lodge,
          startRoomId: "keep-hall",
          rooms: lodge.rooms.map((r) =>
            r.id === "keep-hall" ? { ...r, sets: "reaver-roused" } : r,
          ),
        },
      ],
      qualifies: () => true,
    });
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    page.setDefaultTimeout(5000);
    try {
      await page.goto(server.url);
      await page.locator("#characters .open-character").first().click();
      await page.locator("#sheet-name").filter({ hasText: "Vela" }).waitFor();
      await startAdventure(page, "thornwood-lodge");

      await settled(page, () =>
        checkButton(page, "examine", "reaver-strongbox", {
          approach: "arcana",
        }).click(),
      );
      await explore(page, "take", "oilskin-pearl");
      const carried = page.locator(
        '#inventory li[data-id="thornwood-lodge/oilskin-pearl"]',
      );
      assert.equal(
        await carried.locator("strong").innerText(),
        "Pearl of Power",
      );
      assert.match(
        await carried.locator(".carry-text").textContent(),
        /regain one spent spell slot of 3rd level or lower.* Attuned\.$/u,
      );
      assert.equal(
        await carried
          .locator("button.act[data-action=regain-slot]")
          .isDisabled(),
        true,
      );
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
