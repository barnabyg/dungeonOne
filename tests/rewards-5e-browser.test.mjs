import assert from "node:assert/strict";
import test from "node:test";
import { copyFile, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { settleCharacter } from "../dist/character-5e.js";
import { createSeededRandom } from "../dist/random.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { sessionSeed } from "../dist/session-5e.js";
import {
  withLibrary,
  playSession,
  WIN_THE_BURIAL_HALL,
} from "./fixtures/library.mjs";
import {
  lintelBarrow as barrow,
  moduleFile,
  ratlessTunnels,
  room,
} from "./fixtures/modules.mjs";
import {
  createFighter,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { fightOn, firstFighter, launch } from "./fixtures/session-layout.mjs";
import { readAda } from "./fixtures/save-files.mjs";
import { endTurnOrFall } from "./fixtures/last-stand.mjs";

import { formatCoins } from "../dist/equipment-5e.js";
import { validateModule } from "./fixtures/bestiary.mjs";
import { rolledBarrow } from "./fixtures/rolled-barrow.mjs";

test(
  "a charter holder keeps protected property and the proceeds of a town sale through abandonment and restart (#750)",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "veteran-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    await copyFile(
      "tests/fixtures/libraries/retired-veteran.json",
      libraryPath,
    );
    const launchServer = () =>
      startFifthBrowserServer({
        libraryPath,
        seed: 7,
        adventures: [barrow],
        qualifies: () => true,
      });
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    const openSheet = async (url) => {
      await page.goto(url);
      await page.locator(".open-character").click();
      await page.locator("#visit-town").waitFor();
      assert.doesNotMatch(
        await page.locator("#sheet").innerText(),
        /ferry|cross free/i,
      );
    };
    const purse = page.locator("#sheet-purse");
    const initial = await readAda(libraryPath);
    const server = await launchServer();
    try {
      await openSheet(server.url);
      assert.equal(await purse.innerText(), "75 gp");
      assert.match(await page.locator("#sheet-body").innerText(), /Third Bell/);
      await page.locator("#visit-town").click();
      const offers = page.locator("#market-offers");
      await offers.waitFor();
      assert.doesNotMatch(
        await page.locator("#town-market").innerText(),
        /ferry/i,
      );
      assert.deepEqual(
        await offers.getByRole("option", { name: /^Sell/ }).allTextContents(),
        ["Sell · Blue gem · 25 gp"],
      );
      await offers.selectOption("trade:old-cache/gem");
      await page.locator("#market-confirm").click();
      await purse.filter({ hasText: "100 gp" }).waitFor();
      const starting = page.waitForResponse((res) =>
        res.url().endsWith("/adventures/start"),
      );
      await startAdventure(page, barrow.id);
      const { session } = await (await starting).json();
      const obsolete = await page.request.post(
        server.url + "/api/5e/session/sign-relief",
        {
          headers: { Origin: server.url },
          data: {
            sessionId: session.id,
            sequence: session.sequence,
            confirm: true,
          },
        },
      );
      assert.equal(obsolete.status(), 404);
      await page.goBack();
      await page.locator("#abandon-adventure").click();
      assert.doesNotMatch(
        await page.locator("#abandon-question").innerText(),
        /signed payments/i,
      );
      await page.locator("#confirm-abandon").click();
      await page.locator("#visit-town").waitFor();
    } finally {
      await server.close();
    }

    const restarted = await launchServer();
    t.after(() => restarted.close());
    await openSheet(restarted.url);
    assert.equal(await purse.innerText(), "100 gp");
    const held = await page.locator("#treasure").innerText();
    assert.match(held, /Pell Christening Cup/);
    assert.match(held, /Hollow moon/);
    assert.doesNotMatch(held, /Blue gem/);
    const after = await readAda(libraryPath);
    assert.equal(after.ferryCharter, "paid");
    assert.deepEqual(after.sheet, {
      ...initial.sheet,
      treasure: initial.sheet.treasure.slice(0, 2),
      purse: 10000,
    });
  },
);

test(
  "Continue names the missing save and the recorded adventure without replacing either (#746)",
  { timeout: 180000 },
  async () => {
    await withLibrary(async (library) => {
      const active = await playSession(library, barrow, []);
      const before = await readFile(library.path);
      const saved = await readFile(active.path);
      const backup = active.path + ".bak";
      await rename(active.path, backup);
      const server = await startFifthBrowserServer({
        libraryPath: library.path,
        seed: 7,
        adventures: [ratlessTunnels],
        qualifies: () => true,
      });
      try {
        const browser = await launch();
        try {
          const page = await browser.newPage();
          await page.goto(server.url);
          await page.locator(".continue-adventure").click();
          const feedback = page.locator("#feedback");
          await feedback.waitFor();
          const message = await feedback.innerText();
          assert.match(message, /missing/i);
          assert.ok(message.includes(active.path));
          assert.match(message, /lintel-barrow/);
          assert.match(message, /restore.*backup.*matching build/i);
          assert.match(message, /abandon.*pending rewards/i);
          assert.deepEqual(await readFile(library.path), before);
          await assert.rejects(readFile(active.path), { code: "ENOENT" });
          assert.deepEqual(await readFile(backup), saved);
        } finally {
          await browser.close();
        }
      } finally {
        await server.close();
      }
    });
  },
);

test(
  "an ended expedition missing from this build can be kept for recovery or explicitly abandoned (#746)",
  { timeout: 180000 },
  async () => {
    await withLibrary(async (library, ada) => {
      const ended = await playSession(library, barrow, [
        WIN_THE_BURIAL_HALL,
        { type: "examine", targetId: "stone-bier" },
        { type: "take", itemId: "silver-torc" },
        { type: "move", destinationId: "barrow-mouth" },
        { type: "leave", roomId: "barrow-mouth" },
      ]);
      await ended.persist(); // Interrupted before the library write.
      const before = await readFile(library.path);
      const saved = await readFile(ended.path);
      const server = await startFifthBrowserServer({
        libraryPath: library.path,
        seed: 7,
        adventures: [ratlessTunnels],
        qualifies: () => true,
      });
      try {
        const browser = await launch();
        try {
          const page = await browser.newPage();
          await page.goto(server.url);
          await page.locator(".continue-adventure").click();
          const feedback = page.locator("#feedback");
          await feedback.filter({ hasText: "lintel-barrow" }).waitFor();
          const message = await feedback.innerText();
          assert.ok(message.includes(ended.path));
          assert.match(message, /Move it aside/);
          assert.match(
            message,
            /copy.*library.*adventure directory.*matching build.*settle/i,
          );
          await page.locator(".open-character").click();
          await page.locator("#abandon-adventure").click();
          assert.match(
            await page.locator("#abandon-question").innerText(),
            /lintel-barrow.*pending rewards/i,
          );
          await page.locator("#cancel-abandon").click();
          assert.deepEqual(await readFile(library.path), before);
          assert.deepEqual(await readFile(ended.path), saved);
          await page.locator("#abandon-adventure").click();
          await page.locator("#confirm-abandon").click();
          await page.locator(".start-adventure").waitFor();
          assert.match(
            await page.locator("#visited-adventures").textContent(),
            /lintel-barrow/,
          );
          const [record] = (await library.read()).characters;
          assert.equal(record.session, undefined);
          assert.deepEqual(record.sheet, ada);
          assert.deepEqual(await readFile(ended.path), saved);
        } finally {
          await browser.close();
        }
      } finally {
        await server.close();
      }
    });
  },
);

const fightStep = (runtime, state) =>
  runtime.attackTargets(state).length > 0
    ? { type: "attack", actorId: "pc", targetId: "barrow-goblin" }
    : endTurnOrFall(state);

/**
 * Plays the barrow as the test does: into the hall, attacks until the fight
 * ends, the bier, the torc if it is there, and out. Returns the runtime and
 * the ended state, or undefined if Ada falls.
 */
function simulate(sheet, seed, number) {
  const runtime = createFifthRuntime(barrow, sheet);
  const random = createSeededRandom(sessionSeed(seed, number));
  const run = (state, action) =>
    runtime.handleAction(state, action, random).state;
  let state = run(runtime.createSession(), { type: "begin" });
  state = run(state, { type: "move", destinationId: "burial-hall" });
  while (state.encounter?.outcome === "ongoing") {
    state = run(state, fightStep(runtime, state));
  }
  if (state.status !== "playing") {
    return undefined;
  }
  state = run(state, { type: "examine", targetId: "stone-bier" });
  if (runtime.projectRoom(state).items.length > 0) {
    state = run(state, { type: "take", itemId: "silver-torc" });
  }
  state = run(state, { type: "move", destinationId: "barrow-mouth" });
  return {
    runtime,
    state: run(state, { type: "leave", roomId: "barrow-mouth" }),
  };
}

/** A seed on which Ada wins the barrow's fight on her first two visits. */
function findSeed() {
  for (let seed = 0; seed < 2000; seed++) {
    const first = simulate(firstFighter(seed), seed, 1);
    if (first === undefined) {
      continue;
    }
    const veteran = settleCharacter(
      firstFighter(seed),
      first.runtime.projectSettlement(first.state),
    );
    if (simulate(veteran, seed, 2) !== undefined) {
      return seed;
    }
  }
  throw new Error("no seed wins the barrow twice");
}

/** Clicks a room card's button (#520) and waits for its result card. */
async function explore(page, action, target) {
  const count = await page.locator("#log li").count();
  await page
    .locator(`#room button[data-action="${action}"][data-target="${target}"]`)
    .click();
  await page.waitForFunction(
    (seen) => document.querySelectorAll("#log li").length > seen,
    count,
  );
}

const NO_LOOT_WARNING =
  "You have found no treasure or coin here to carry out. Leaving now gives up the 250 XP for “Out with the silver”. You keep the XP for any " +
  "fights you have won.";

const focusedId = (page) => page.evaluate(() => document.activeElement?.id);

/**
 * Leaves from the barrow mouth through the confirmation in the panel, which
 * names `ending`, with no warning (#475).
 */
async function leave(page, ending) {
  await page.locator("#leave-controls button").click();
  assert.equal(await page.locator("#leave-confirm").isVisible(), true);
  assert.equal(await focusedId(page), "confirm-leave");
  assert.ok(
    (await page.locator("#leave-question").textContent()).startsWith(
      `Leave The Lintel Barrow? This ends the adventure here as ${ending}. `,
    ),
  );
  assert.equal(await page.locator("#leave-warning").isVisible(), false);
  await page.locator("#confirm-leave").click();
  await page.locator("#ending").waitFor({ state: "visible" });
}

test(
  "escape with the torc, see it and level 2 on the sheet, earn nothing twice, and abandon without loss",
  { timeout: 180000 },
  async () => {
    const seed = findSeed();
    // Both before and after are in range. Only the objective credit changes
    // whether the barrow should be suggested next.
    const levels = moduleFile("lintel-barrow");
    levels.recommendedLevels.max = 2;
    const directory = await mkdtemp(join(tmpdir(), "rewards-5e-browser-"));
    const libraryPath = join(directory, "characters.json");
    const server = await startFifthBrowserServer({
      libraryPath,
      seed,
      adventures: [validateModule(levels)],
      // Fixtures are engine material, not gated content: the gate is
      // tested in balance-5e.test.mjs (#310).
      qualifies: () => true,
    });
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 850 },
    });
    page.setDefaultTimeout(5000);
    try {
      await page.goto(server.url);
      await createFighter(page);
      assert.match(
        await page.locator("#sheet-body").innerText(),
        /Treasure\n+No treasure yet\./,
      );
      assert.match(
        await page.locator("#sheet-body").innerText(),
        /Purse\n+No coin yet\./,
      );
      const suggestions = page.locator("#adventure-choices");
      assert.match(
        await suggestions.innerText(),
        /Recommended next.*Lintel Barrow/su,
      );
      await startAdventure(page, "lintel-barrow");

      // Leave is an explicit choice that asks first, inside the panel: on
      // the way-out room's heading (#520).
      const leaveButton = page.locator("#room-heading #leave-controls button");
      assert.equal(await leaveButton.textContent(), "Way out · Leave");
      assert.equal(
        await leaveButton.getAttribute("aria-label"),
        "Way out · Leave the adventure",
      );
      await leaveButton.click();
      // Leaving now falls short of the objective: the warning says so, and
      // the button reads it out with the question (#475).
      assert.match(
        await page.locator("#leave-question").textContent(),
        /^Leave The Lintel Barrow\? This ends the adventure here as Out empty-handed\. /,
      );
      assert.equal(
        await page.locator("#leave-warning").textContent(),
        NO_LOOT_WARNING,
      );
      assert.equal(
        await page.locator("#confirm-leave").getAttribute("aria-describedby"),
        "leave-question leave-warning",
      );
      assert.equal(await leaveButton.isVisible(), false);
      await page.locator("#cancel-leave").click();
      assert.equal(await page.locator("#leave-confirm").isVisible(), false);
      assert.equal(
        await page.evaluate(
          () =>
            document.activeElement ===
            document.querySelector("#leave-controls button"),
        ),
        true,
      );

      await explore(page, "move", "burial-hall");
      // There is no way out of the hall.
      assert.equal(await page.locator("#leave-controls button").count(), 0);
      await fight(page);
      await explore(page, "examine", "stone-bier");
      await explore(page, "take", "silver-torc");
      // The goblin's pouch is on its body: searched, then taken.
      assert.equal(
        await page.locator('#room button[data-target="coin-pouch"]').count(),
        0,
      );
      await explore(page, "examine", "barrow-goblin");
      assert.match(
        await page.locator("#room").innerText(),
        /Goblin Warrior's body — It lies where it fell\.\s+✓ Examined\s+What you found/,
      );
      assert.equal(await page.locator("#purse").isVisible(), false);
      await explore(page, "take", "coin-pouch");
      // The coin is in the purse at once, beside what Ada carries (#208).
      assert.equal(
        await page.locator("#log li").last().innerText(),
        "You take the Pouch of Old Coins and put 2 gp 5 sp in your purse.",
      );
      assert.equal(
        await page.locator("#purse").textContent(),
        "Purse: 2 gp 5 sp",
      );
      assert.equal(await page.locator("#purse").isVisible(), true);
      await explore(page, "move", "barrow-mouth");
      await leave(page, "Out with the silver (250 XP)");

      // The escape in place of the action bar, by kind in words and colour.
      assert.equal(await focusedId(page), "ending-title");
      assert.equal(await page.locator("#action-bar").isHidden(), true);
      assert.equal(
        await page.locator("#ending").getAttribute("data-kind"),
        "escape-with-loot",
      );
      assert.equal(
        await page.locator("#ending-kind").textContent(),
        "Escaped with loot",
      );
      // Its border takes the escape-with-loot colour token, whatever the
      // token's value.
      const [border, token] = await page.locator("#ending").evaluate((node) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--color-gold-text)";
        node.append(probe);
        const colours = [
          getComputedStyle(node).borderLeftColor,
          getComputedStyle(probe).color,
        ];
        probe.remove();
        return colours;
      });
      assert.equal(border, token);
      const ending = await page.locator("#ending").innerText();
      assert.match(ending, /Defeated Goblin Warrior: \+50 XP/);
      assert.match(ending, /Out with the silver: \+250 XP/);
      assert.match(
        ending,
        /Treasure kept\n+Silver Torc \(25 gp\)\. A neck ring/,
      );
      assert.doesNotMatch(ending, /Pouch of Old Coins/);
      assert.match(ending, /Coin found: 2 gp 5 sp\. Purse: 2 gp 5 sp\./);
      assert.match(ending, /Ada has 300 XP\./);
      assert.match(ending, /Level up: Ada is now level 2/);
      assert.match(
        ending,
        /Hit points \d+ → \d+\. New features:\n+Action Surge\n+Take one additional action[^\n]*\n+Tactical Mind\n+When you fail an ability check[^\n]*$/m,
      );
      // The level-up and the way back sit below the history heading.
      assert.ok(
        await page.evaluate(() => {
          const title = document
            .getElementById("history-title")
            .getBoundingClientRect();
          const ending = document
            .getElementById("ending")
            .getBoundingClientRect();
          return title.bottom <= ending.top;
        }),
        "the ending sits below the history heading",
      );
      assert.equal(
        await page.locator("#ending button.primary").count(),
        1,
        "one primary step back to the sheet",
      );

      // Storage holds it, once.
      let record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      assert.equal(record.sheet.xp, 300);
      assert.equal(record.sheet.level, 2);
      assert.deepEqual(
        record.sheet.treasure.map(({ name }) => name),
        ["Silver Torc"],
      );
      assert.equal(record.sheet.purse, 250);
      assert.deepEqual(record.sheet.finds, [
        "lintel-barrow/silver-torc",
        "lintel-barrow/coin-pouch",
      ]);

      await page.locator("#ending-next").click();
      await page.locator("#sheet").waitFor({ state: "visible" });
      const sheet = await page.locator("#sheet-body").innerText();
      assert.match(sheet, /^Level 2 Fighter · 300 XP \(level 3 at 900\)/);
      assert.match(sheet, /Treasure\n+Silver Torc \(25 gp\)\. A neck ring/);
      assert.match(sheet, /Purse\n+2 gp 5 sp/);

      assert.match(await suggestions.innerText(), /Objective credited/u);
      assert.doesNotMatch(await suggestions.innerText(), /Recommended next/u);

      // The same adventure again: no torc or coin to find, and nothing earned.
      await startAdventure(page, "lintel-barrow");
      await explore(page, "move", "burial-hall");
      await fight(page);
      await explore(page, "examine", "stone-bier");
      await explore(page, "examine", "barrow-goblin");
      assert.equal(
        await page.locator('#room button[data-action="take"]').count(),
        0,
      );
      // The purse Ada brought is still hers.
      assert.equal(
        await page.locator("#purse").textContent(),
        "Purse: 2 gp 5 sp",
      );
      await explore(page, "move", "barrow-mouth");
      // The loot ending's award was credited last time: nothing to warn of.
      await leave(page, "Out empty-handed");
      assert.equal(
        await page.locator("#ending-kind").textContent(),
        "Escaped empty-handed",
      );
      assert.match(
        await page.locator("#ending").innerText(),
        /No new XP, coin or treasure this time\./,
      );
      record = await readAda(libraryPath);
      assert.equal(record.sheet.xp, 300);
      assert.equal(record.sheet.treasure.length, 1);
      assert.equal(record.sheet.purse, 250);

      // Abandoning, from the sheet, keeps everything as it was.
      const before = record.sheet;
      await page.locator("#ending-next").click();
      await startAdventure(page, "lintel-barrow");
      await explore(page, "examine", "scratched-lintel");
      await page.locator('#breadcrumb a[data-view="sheet"]').click();
      await page.locator("#abandon-adventure").waitFor();
      assert.equal(await page.locator("#visit-town").isVisible(), false);
      assert.equal(await page.locator(".start-adventure").count(), 0);
      await page.locator("#abandon-adventure").click();
      assert.equal(await focusedId(page), "confirm-abandon");
      assert.match(
        await page.locator("#abandon-question").textContent(),
        /^Abandon The Lintel Barrow\? Ada keeps nothing found on it/,
      );
      await page.locator("#confirm-abandon").click();
      await page
        .locator("#feedback")
        .filter({ hasText: "Ada abandoned The Lintel Barrow." })
        .waitFor();
      assert.equal(
        await page.locator(".start-adventure").count(),
        1,
        "Ada can start the barrow again",
      );
      record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      assert.deepEqual(record.sheet, before);
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

/** What the module records the goblin carrying. */
const carried = room(rolledBarrow, "burial-hall").items.filter(
  ({ hiddenIn }) => hiddenIn === "barrow-goblin",
);

/** A browser seed on which the first Ada wins the burial hall's fight. */
function winningSeed() {
  for (let seed = 0; seed < 500; seed++) {
    const runtime = createFifthRuntime(rolledBarrow, firstFighter(seed));
    const random = createSeededRandom(sessionSeed(seed, 1));
    const run = (state, action) =>
      runtime.handleAction(state, action, random).state;
    let state = run(runtime.createSession(), { type: "begin" });
    state = run(state, { type: "move", destinationId: "burial-hall" });
    while (state.encounter?.outcome === "ongoing") {
      state = run(
        state,
        runtime.attackTargets(state).length > 0
          ? { type: "attack", actorId: "pc", targetId: "barrow-goblin" }
          : endTurnOrFall(state),
      );
    }
    if (state.status === "playing") {
      return seed;
    }
  }
  throw new Error("no seed wins the burial hall");
}

test("defeat a bestiary goblin, search its body and find exactly the loot the module rolled for it", async () => {
  // The roll gave the goblin one pouch of copper, within its type's 3d6.
  assert.equal(carried.length, 1);
  const [pouch] = carried;
  assert.equal(pouch.kind, "coin");
  assert.ok(pouch.coins.cp >= 3 && pouch.coins.cp <= 18);
  const coin = formatCoins(pouch.coins.cp);

  const directory = await mkdtemp(join(tmpdir(), "issue-240-browser-"));
  const libraryPath = join(directory, "characters.json");
  const server = await startFifthBrowserServer({
    libraryPath,
    seed: winningSeed(),
    adventures: [rolledBarrow],
    qualifies: () => true,
  });
  const browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
  });
  page.setDefaultTimeout(5000);
  const takePouch = page.locator(
    `button.act[data-action="take"][data-target="${pouch.id}"]`,
  );
  try {
    await page.goto(server.url);
    await page.locator("#open-creation").click();
    await page.locator("#preview-body").filter({ hasText: "AC:" }).waitFor();
    await page.locator("#character-name").fill("Ada");
    await page.locator("#save-character").click();
    await page.locator("#sheet-name").filter({ hasText: "Ada" }).waitFor();
    await page
      .locator('.start-adventure[data-adventure="lintel-barrow"]')
      .click();
    await page.locator("#adventure").waitFor({ state: "visible" });

    await explore(page, "move", "burial-hall");
    // During the fight there is no body to search and nothing to take.
    assert.equal(
      await page
        .locator(
          'button.act[data-action="examine"][data-target="barrow-goblin"]',
        )
        .count(),
      0,
    );
    const over = page.locator("#turn:text-is('The fight is over.')");
    while ((await over.count()) === 0) {
      await fightOn(page);
    }
    // Won, but the loot shows only once the body is searched.
    assert.equal(await takePouch.count(), 0);
    assert.doesNotMatch(await page.locator("#room").innerText(), /Coins/);
    await explore(page, "examine", "barrow-goblin");
    assert.match(
      await page.locator("#room").innerText(),
      new RegExp(
        `Goblin Warrior's body — [^\\n]*\\s+✓ Examined\\s+What you found`,
      ),
    );
    await explore(page, "take", pouch.id);
    assert.equal(
      await page.locator("#log li").last().innerText(),
      `You take the ${pouch.name} and put ${coin} in your purse.`,
    );
    assert.equal(await page.locator("#purse").textContent(), `Purse: ${coin}`);
    // Searched once, the body holds nothing more.
    assert.equal(await takePouch.count(), 0);

    await explore(page, "move", "barrow-mouth");
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor({ state: "visible" });
    const [ada] = JSON.parse(await readFile(libraryPath, "utf8")).characters;
    assert.equal(ada.session, undefined);
    assert.equal(ada.sheet.purse, pouch.coins.cp);
    assert.ok(ada.sheet.finds.includes(`lintel-barrow/${pouch.id}`));
  } finally {
    await browser.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
});
