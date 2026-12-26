import { inspectOffer, leaveTown } from "./fixtures/town-market.mjs";
// #239, browser → API → storage: find a gem under the barrow's bier, sell it
// to the pedlar at its full value, buy a shortsword with the coin, both in
// the shop (#515), escape,
// and see the gear and the change on the sheet and in the saved library.
// That a defeat leaves the character's possessions and ledger as they started
// is the library's (rewards-5e.test.mjs).
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { createSeededRandom } from "../dist/random.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { sessionSeed } from "../dist/session-5e.js";
import { startTreasureTunnels } from "./fixtures/treasure-tunnels.mjs";
import { gemMarket } from "./fixtures/gem-market.mjs";
import { explore, firstFighter, launch } from "./fixtures/session-layout.mjs";
import {
  actionButton,
  clickAction,
  clickGameAction,
  createFighter,
  leaveShop,
  openShop,
  startAdventure,
  trade,
} from "./fixtures/browser-journey.mjs";
import { readAda } from "./fixtures/save-files.mjs";
import { endTurnOrFall } from "./fixtures/last-stand.mjs";

/** A browser seed on which the first Ada wins the burial hall's fight. */
function winningSeed() {
  for (let seed = 0; seed < 500; seed++) {
    const runtime = createFifthRuntime(gemMarket, firstFighter(seed));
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

/**
 * Fights until the fight is over or the adventure ends: Attack, or End turn
 * once it is spent. Each round waits for the next thing to do, as the
 * ending can appear just after the result that caused it.
 */
async function fight(page) {
  const attack = page.locator("#encounter button.attack:enabled");
  const endTurn = page.locator(
    '#encounter button[data-action="end-turn"]:enabled',
  );
  const over = page.locator(
    "#ending:visible, #turn:text-is('The fight is over.')",
  );
  for (;;) {
    await attack.first().or(endTurn).or(over.first()).first().waitFor();
    if ((await over.count()) > 0) {
      return;
    }
    const count = await page.locator("#log li").count();
    await clickGameAction(
      (await attack.count()) > 0 ? attack.first() : endTurn,
    );
    await page.waitForFunction(
      (seen) => document.querySelectorAll("#log li").length > seen,
      count,
    );
  }
}

const newest = (page) => page.locator("#log li").last().textContent();

test(
  "the crown sells once at its found value and the other finds survive a return visit on Scarce",
  { timeout: 180000 },
  async (t) => {
    const directory = await mkdtemp(join(tmpdir(), "treasure-tunnels-"));
    const libraryPath = join(directory, "characters.json");
    const server = await startTreasureTunnels(libraryPath);
    const browser = await launch();
    t.after(async () => {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    });
    const page = await browser.newPage();
    const setting = async (id, label) => {
      await page.locator("#setting-" + id).check();
      await page
        .locator("#feedback")
        .filter({ hasText: label })
        .filter({ hasText: "Saved." })
        .waitFor();
    };
    const leave = async () => {
      await clickAction(page, "move", "stair-foot");
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending-next").click();
      await page.locator("#sheet").waitFor();
    };
    await page.goto(server.url);
    await page.locator("#open-settings").click();
    await setting("itemsFound-scarce", "Items found");
    await setting("treasureFound-75", "Treasure found");
    await page.goBack();
    await createFighter(page);
    await startAdventure(page, "treasure-tunnels");
    await clickAction(page, "move", "alcove");
    await clickAction(page, "examine", "iron-chest");
    assert.equal(await actionButton(page, "take", "healing-potion").count(), 0);
    await clickAction(page, "take", "cellar-key");
    assert.equal(await actionButton(page, "take", "horn").count(), 0);
    await clickAction(page, "examine", "niche");
    for (const [id, detail] of [
      ["crown", "Etched birds"],
      ["agate", "Pale bands"],
      ["horn", "silver rim"],
    ]) {
      await clickAction(page, "examine", id);
      assert.ok((await newest(page)).includes(detail));
      await clickAction(page, "take", id);
    }
    await leave();
    const before = (await readAda(libraryPath)).sheet;
    assert.deepEqual(
      before.treasure.map(({ name, value }) => [name, value]).sort(),
      [
        ["Blue Agate", 750],
        ["Copper Crown", 1875],
        ["Drinking Horn", 1875],
      ],
    );

    // The sale uses the recorded 75% value even after settings change.
    await page.locator("#open-settings").click();
    await setting("treasureFound-150", "Treasure found");
    await page.goBack();
    await page.locator("#visit-town").click();
    const offers = page.locator("#pack-items");
    await inspectOffer(page, "trade:treasure-tunnels/crown");
    assert.match(await offers.textContent(), /Drinking Horn.*Story property/);
    assert.match(
      await page.locator("#market-preview").innerText(),
      /18 gp 7 sp 5 cp/,
    );
    await page.locator("#market-confirm").click();
    await page.getByRole("button", { name: /Confirm sale/ }).click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Copper Crown" })
      .waitFor();
    await leaveTown(page);
    await page.reload();
    assert.equal(
      await page.locator("#sheet-purse").innerText(),
      "18 gp 7 sp 5 cp",
    );

    await startAdventure(page, "treasure-tunnels");
    await clickAction(page, "move", "alcove");
    await clickAction(page, "examine", "iron-chest");
    await clickAction(page, "examine", "niche");
    for (const id of ["crown", "agate", "horn"]) {
      assert.equal(await actionButton(page, "take", id).count(), 0);
    }
    await clickAction(page, "take", "cellar-key");
    await leave();
    const after = (await readAda(libraryPath)).sheet;
    assert.deepEqual(
      after.treasure,
      before.treasure.filter(({ name }) => name !== "Copper Crown"),
    );
    assert.equal(after.purse, 1875);
    assert.deepEqual(after.finds, before.finds);
    await page.locator("#visit-town").click();
    await offers.waitFor();
    assert.match(await offers.textContent(), /Blue Agate/);
    assert.doesNotMatch(await offers.textContent(), /Copper Crown/);
    assert.match(await offers.textContent(), /Drinking Horn.*Story property/);
  },
);

/**
 * Creates Ada, finds the opal, sells it to the pedlar and buys a shortsword
 * with the coin, then hands the page to `finish`.
 */
async function journey(seed, finish) {
  const directory = await mkdtemp(join(tmpdir(), "treasure-browser-"));
  const libraryPath = join(directory, "characters.json");
  const server = await startFifthBrowserServer({
    libraryPath,
    seed,
    adventures: [gemMarket],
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
    const start = (await readAda(libraryPath)).sheet;
    await startAdventure(page, "lintel-barrow");
    await openShop(page);
    assert.match(
      await page.locator("#shop-terms").textContent(),
      /full value for gems and art objects\.$/,
    );
    await leaveShop(page);

    await explore(page, "move", "burial-hall");
    await fight(page);
    await explore(page, "examine", "stone-bier");
    await explore(page, "take", "blue-opal");
    const opal = page.locator('#inventory li[data-id="blue-opal"]');
    assert.match(await opal.innerText(), /Blue Opal \(50 gp\)/);
    await explore(page, "move", "barrow-mouth");

    // Sell is in the shop, never in the action bar or on "You carry".
    assert.equal(
      await page.locator('button[data-action="sell-treasure"]').count(),
      0,
    );
    await openShop(page);
    assert.equal(
      await page
        .locator('#shop-pack-groups li[data-id="blue-opal"]')
        .textContent(),
      "Blue Opal, 50 gp",
    );
    await trade(page, "sell-treasure", "blue-opal");
    assert.equal(
      await newest(page),
      "You sell the blue opal to Pedlar for 50 gp. The trade takes 10 minutes. Purse: 50 gp.",
    );
    assert.equal(await opal.count(), 0);
    await trade(page, "buy", "shortsword");
    assert.equal(
      await page.locator("#shop-purse").textContent(),
      "Purse: 40 gp",
    );
    await leaveShop(page);
    await finish(page, libraryPath, start);
  } finally {
    await browser.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
}

test(
  "sell a found gem, buy gear with the coin, escape, and keep the gear and the change",
  { timeout: 180000 },
  async () => {
    await journey(winningSeed(), async (page, libraryPath, start) => {
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.equal(
        await page.locator("#ending-kind").textContent(),
        "Escaped with loot",
      );

      const record = await readAda(libraryPath);
      assert.equal(record.session, undefined);
      assert.deepEqual(record.sheet.stowed, [...start.stowed, "shortsword"]);
      assert.equal(record.sheet.purse, 4000);
      assert.deepEqual(record.sheet.treasure, []);
      // Sold, but found: the ledger keeps the find.
      assert.ok(record.sheet.finds.includes("lintel-barrow/blue-opal"));

      await page.locator("#ending-next").click();
      await page.locator("#sheet").waitFor({ state: "visible" });
      const sheet = await page.locator("#sheet-body").innerText();
      assert.match(sheet, /Carried: Shortsword/);
      assert.match(sheet, /Purse\n+40 gp/);
    });
  },
);
