// #136: The Abandoned Delve plays in the browser through the action bar,
// keeping the newest history entry and the actions on screen after each
// action (#154), with no horizontal scroll. The Leave question opening and
// closing keeps that too (#221).
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { createSeededRandom } from "../dist/random.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { sessionSeed } from "../dist/session-5e.js";
import {
  act,
  assertNoSideScroll,
  assertTogether,
  explore as exploreOnly,
  fightOn,
  firstFighter,
  launch,
  narratingDm,
  say,
} from "./fixtures/session-layout.mjs";
import { createAndStart } from "./fixtures/browser-journey.mjs";
import { endTurnOrFall } from "./fixtures/last-stand.mjs";

/** Waits for the page to lay out and react to resizing. */
const nextFrame = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );

/** Runs one action bar action with the #154 check, then the scroll check. */
const explore = async (page, action, target) => {
  if (action === "force") {
    await act(page, "force with Athletics", () =>
      page
        .locator('button[data-action="force"][data-approach="athletics"]')
        .click(),
    );
  } else {
    await exploreOnly(page, action, target);
  }
  await assertNoSideScroll(page, `${action} ${target}: no horizontal scroll`);
};

const delve = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "abandoned-delve",
);

// The journey up to the guard post's fight, as the browser's actions.
const TO_THE_FIGHT = [
  ["examine", "chalk-marks"],
  ["move", "gate-hall"],
  ["force", "swollen-door"],
  ["move", "storeroom"],
  ["examine", "old-barrel"],
  ["take", "barrel-potion"],
  ["move", "gate-hall"],
  ["move", "guard-post"],
];
// After it: find the guard's purse, ask the goblin about the key, and walk out.
const AFTER_THE_FIGHT = [
  ["examine", "overturned-table"],
  ["take", "guard-purse"],
  ["move", "dry-well"],
  ["talk", "the-vault"],
  ["move", "guard-post"],
  ["move", "gate-hall"],
  ["move", "broken-gate"],
];

const ENGINE = {
  examine: (id) => ({ type: "examine", targetId: id }),
  move: (id) => ({ type: "move", destinationId: id }),
  force: (id) => ({ type: "force", doorId: id, approach: "athletics" }),
  take: (id) => ({ type: "take", itemId: id }),
  talk: (id) => ({ type: "talk", topicId: id }),
};

/** A seed where Ada forces the swollen door and survives the zombie. */
function findSeed() {
  for (let seed = 0; seed < 5000; seed++) {
    const runtime = createFifthRuntime(delve, firstFighter(seed));
    const random = createSeededRandom(sessionSeed(seed, 1));
    const run = (state, action) =>
      runtime.handleAction(state, action, random).state;
    let state = run(runtime.createSession(), { type: "begin" });
    for (const [action, id] of TO_THE_FIGHT) {
      state = run(state, ENGINE[action](id));
    }
    while (
      state.status === "playing" &&
      state.encounter?.outcome === "ongoing"
    ) {
      state = run(
        state,
        runtime.attackTargets(state).length > 0
          ? { type: "attack", actorId: "pc", targetId: "zombie" }
          : endTurnOrFall(state),
      );
    }
    if (
      state.status === "playing" &&
      state.openedDoorIds.includes("swollen-door")
    ) {
      return seed;
    }
  }
  throw new Error("no seed where Ada opens the door and beats the zombie");
}

const seed = findSeed();

const viewport = { width: 1280, height: 850 };
test(
  `the Abandoned Delve plays through the action bar to an escape without the garrison's pay (${viewport.width}px)`,
  { timeout: 120000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "issue-136-"));
    const server = await startFifthBrowserServer({
      libraryPath: join(directory, "characters.json"),
      seed,
      dmModel: narratingDm(),
      // shipped-modules.test.mjs gates every shipped module; skip it here.
      qualifies: () => true,
    });
    const browser = await launch();
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(5000);
    try {
      await createAndStart(page, server.url, "abandoned-delve");
      await assertTogether(page, "start");

      for (const [action, target] of TO_THE_FIGHT) {
        await explore(page, action, target);
        if (target === "old-barrel") {
          const entry = page.locator("#log li").last();
          const history = await entry.innerText();
          assert.match(history, /Packed in straw/u);
          assert.doesNotMatch(history, /You find the Potion/u);
          await entry.getByText("Items found", { exact: true }).click();
          assert.match(
            await entry.innerText(),
            /You find the Potion of Healing, Oiled Shortsword, Storeroom Shield and Garrison Badge\./u,
          );
          const barrel = page.locator('#features li[data-id="old-barrel"]');
          assert.doesNotMatch(await barrel.innerText(), /Packed in straw/u);
          await barrel.getByText("What you found", { exact: true }).click();
          const recall = await barrel.innerText();
          assert.match(recall, /Packed in straw/u);
          assert.match(
            recall,
            /Potion of Healing, Oiled Shortsword, Storeroom Shield and Garrison Badge/u,
          );
        }
      }
      while (
        (await page.locator("#turn").textContent()) !== "The fight is over."
      ) {
        await fightOn(page);
      }
      await say(page, "I listen for anything else moving");
      for (const [action, target] of AFTER_THE_FIGHT) {
        await explore(page, action, target);
      }

      // #221: the Leave question opening or closing keeps the newest
      // entry in view while the reader follows the log.
      await page.locator("#leave-controls button").click();
      await nextFrame(page);
      await assertTogether(page, "leave question");
      await page.locator("#cancel-leave").click();
      await nextFrame(page);
      await assertTogether(page, "stay");

      // A reader who scrolled up keeps their place either way.
      const scrolledUpTop = await page.evaluate(() => {
        const log = document.getElementById("log");
        log.scrollTop = Math.floor((log.scrollHeight - log.clientHeight) / 2);
        return log.scrollTop;
      });
      assert.ok(
        scrolledUpTop > 24,
        `the log scrolls well clear of its bottom (${scrolledUpTop}px down)`,
      );
      await nextFrame(page);
      const scrollTop = () =>
        page.evaluate(() => document.getElementById("log").scrollTop);
      await page.locator("#leave-controls button").click();
      await nextFrame(page);
      assert.equal(
        await scrollTop(),
        scrolledUpTop,
        "place kept as Leave asks",
      );
      await page.locator("#cancel-leave").click();
      await nextFrame(page);
      assert.equal(await scrollTop(), scrolledUpTop, "place kept after Stay");

      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.equal(
        await page.locator("#ending-title").textContent(),
        // The barracks' silver alone is not the garrison's pay (#611).
        "Out without the pay",
      );

      // No horizontal scroll, even with a wide font as CI's Linux one is.
      await assertNoSideScroll(page, "no horizontal scroll", {
        wideFont: true,
      });
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
