import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import {
  createFighter,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { inspectOffer, leaveTown } from "./fixtures/town-market.mjs";
import { settle } from "./fixtures/goblin-kings-journey.mjs";
import {
  bringHoardToExit,
  market,
  reachGaol,
  bringFangHome,
} from "./fixtures/campaign-handoff.mjs";
import { mawActions } from "./fixtures/iron-maw.mjs";

async function freshFighter(t, seed) {
  const dir = await mkdtemp(join(tmpdir(), "campaign-"));
  const libraryPath = join(dir, "characters.json");
  const browser = await launch();
  let server;
  t.after(async () => {
    try {
      await Promise.all([browser.close(), server?.close()]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  const page = await browser.newPage();
  async function launchLibrary() {
    server = await startFifthBrowserServer({ libraryPath, seed });
    await page.goto(server.url);
  }
  await launchLibrary();
  await createFighter(page);
  async function restart() {
    await server.close();
    await launchLibrary();
    await page.locator(".open-character").click();
    await page.locator("#sheet-name").waitFor();
  }
  return { page, restart };
}

async function depart(page) {
  await page.locator("#leave-controls button").click();
  assert.ok(await page.locator("#leave-warning").isHidden());
  await settle(page);
}

async function lantern(page, { scarce = false } = {}) {
  const { walk, press, take, click } = mawActions(page);
  await startAdventure(page, "smugglers-lantern");
  await walk("beach", "boats", "flour", "arch", "gallery");
  await press("Turn shutter forward to chip top right, hole at top");
  await press("Cast the shadow");
  await walk("wick");
  if (scarce) {
    await click("examine", "satchel");
    assert.equal(await page.locator('button[data-action="take"]').count(), 0);
  }
  await walk("bucket", "keeper");
  await fight(page);
  await walk("lens");
  await take("drawer", "wages");
  await take("clips", "lantern-lens");
  await walk("keeper", "bucket", "wick", "bluff");
  await depart(page);
}

async function island(page) {
  const { walk, press, take } = mawActions(page);
  await startAdventure(page, "golden-eel");
  await walk("keel", "rib", "lockers");
  await press("Lower the probe");
  await press("Slide right");
  await press("Press the stud");
  await walk("hatch", "hold", "run", "hammocks", "cabin");
  await fight(page);
  await walk("chest");
  await take("tube", "pay");
  await walk("cabin", "hammocks", "port");
  await depart(page);
}

async function maw(page) {
  await startAdventure(page, "iron-maw");
  await reachGaol(page);
  await fight(page);
  await bringFangHome(page);
}

async function verifySheet(page, xp, purse) {
  assert.match(
    await page.locator("#sheet-body").innerText(),
    new RegExp("· " + xp + " XP", "u"),
  );
  const actual = await page.locator("#sheet-purse").innerText();
  if (purse === 0) {
    assert.match(actual, /^No coin/u);
  } else {
    assert.equal(actual, purse + " gp");
  }
}
async function crossFree(page) {
  await page
    .getByRole("button", { name: /Cross free · .*Golden Eel/u })
    .waitFor();
}

describe("Optional campaign journeys", { concurrency: 3 }, () => {
  test(
    "selling the lens funds a permanent charter before the Maw",
    { timeout: 360000 },
    async (t) => {
      const { page, restart } = await freshFighter(t, 1);
      await lantern(page);
      await verifySheet(page, 325, 50);
      await market(
        page,
        "trade:smugglers-lantern/lantern-lens",
        "Sell for 25 gp",
      );
      await page.locator("#ferry-charter").click();
      await page.locator("#ferry-buy").click();
      await page.locator("#ferry-confirm").click();
      await crossFree(page);
      await verifySheet(page, 325, 0);
      await island(page);
      await verifySheet(page, 375, 50);
      await maw(page);
      await restart();
      await crossFree(page);
      await verifySheet(page, 1050, 125);
      await startAdventure(page, "golden-eel");
      await page.locator("#leave-controls button").click();
      await settle(page);
      await verifySheet(page, 1050, 125);
    },
  );

  test(
    "a Fighter keeps the lens, skips town and repairs the cable after the Maw",
    { timeout: 360000 },
    async (t) => {
      const { page, restart } = await freshFighter(t, 1);
      await lantern(page);
      await maw(page);
      await verifySheet(page, 1000, 125);
      await page.locator("#ferry-charter").click();
      await page.locator("#ferry-repair").click();
      await page.locator("#ferry-match").selectOption("two-bands");
      await page.getByRole("button", { name: "Splice for free" }).click();
      await crossFree(page);
      await verifySheet(page, 1000, 125);
      await island(page);
      await restart();
      await crossFree(page);
      await verifySheet(page, 1050, 175);
      assert.match(
        await page.locator("#treasure").innerText(),
        /Ruby lens.*25 gp/u,
      );
      await startAdventure(page, "goblin-kings-gold");
      await bringHoardToExit(page);
      await settle(page);
      await verifySheet(page, 1400, 190);
      assert.match(
        await page.locator("#treasure").innerText(),
        /Grubnak's crown/u,
      );
    },
  );

  test(
    "Gold keeps its original awards when the Lantern runs on Scarce and half rewards",
    { timeout: 360000 },
    async (t) => {
      const { page, restart } = await freshFighter(t, 0);
      await startAdventure(page, "goblin-kings-gold");
      await bringHoardToExit(page);
      await settle(page);
      await verifySheet(page, 350, 15);
      await page.locator("#open-settings").click();
      for (const [id, value, label] of [
        ["itemsFound", "scarce", "Items found"],
        ["treasureFound", 50, "Treasure found"],
        ["xpRate", 0.5, "XP rate"],
        ["merchantPrices", 2, "Merchant prices"],
        ["carryingCapacity", 5, "Carrying capacity"],
      ]) {
        await page.locator('[id="setting-' + id + "-" + value + '"]').check();
        await page
          .locator("#feedback")
          .filter({ hasText: label })
          .filter({ hasText: "Saved." })
          .waitFor();
      }
      await restart();
      await lantern(page, { scarce: true });
      await verifySheet(page, 512, 40);
      assert.match(await page.locator("#sheet-body").innerText(), /of 90 lb/u);
      assert.match(
        await page.locator("#treasure").innerText(),
        /Grubnak's crown \(25 gp\)/u,
      );
      assert.match(
        await page.locator("#treasure").innerText(),
        /Ruby lens \(12 gp 5 sp\)/u,
      );
      await page.locator("#visit-town").click();
      await inspectOffer(page, "buy:shield");
      assert.equal(
        await page.locator("#market-confirm").innerText(),
        "Buy for 20 gp",
      );
      await leaveTown(page);
    },
  );
});
