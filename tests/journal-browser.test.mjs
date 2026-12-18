import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  createAndStart,
  clickAction,
  fightTurn,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { assertNoSideScroll, launch } from "./fixtures/session-layout.mjs";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";

test(
  "earned conclusions appear once before the bond, survive reload and stay in the finished adventure",
  { timeout: 180000 },
  async () => {
    const adventure = (await loadBuiltInFifthAdventures()).find(
      (a) => a.id === "bramblecote-cider-house",
    );
    const directory = await mkdtemp(join(tmpdir(), "journal-"));
    const server = await startFifthBrowserServer({
      adventures: [adventure],
      qualifies: () => true,
      libraryPath: join(directory, "characters.json"),
      seed: 138,
    });
    const browser = await launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 900, height: 640 },
      });
      page.setDefaultTimeout(30000);
      await createAndStart(page, server.url, adventure.id);
      const notice = page.locator("#revelation"),
        journal = page.locator("#open-journal"),
        panel = page.locator("#objectives");
      const act = (a, t) => clickAction(page, a, t);
      assert.equal(await journal.isVisible(), false);
      assert.equal(await panel.innerText(), "Objectives in progress");
      assert.doesNotMatch(
        await page.locator("#log").innerText(),
        /Pell press seal|christening cup|family savings/iu,
      );
      await act("move", "kitchen");
      await act("move", "press-house");
      assert.match(await notice.innerText(), /organised/u);
      while (await page.locator("#encounter").isVisible()) {
        await fightTurn(page);
      }
      await act("move", "cellar-stair");
      await act("examine", "chalk-tally");
      await act("move", "cask-gallery");
      assert.match(await notice.innerText(), /bought/u);
      assert.doesNotMatch(await panel.innerText(), /File|payment/u);
      await act("examine", "spigot-rack");
      assert.match(await notice.innerText(), /five barrels/u);
      assert.equal(await panel.innerText(), "Objectives in progress");
      await act("take", "press-seal");
      assert.equal(await notice.innerText(), "");
      await act("move", "bottling-room");
      await act("examine", "farmhands-cot");
      assert.match(await notice.innerText(), /hired/u);
      assert.equal(
        await panel.locator("strong").innerText(),
        "Objectives 1 of 3 (Pell press seal)",
      );
      assert.doesNotMatch(await panel.innerText(), /File|Challenge|Optional/u);
      await page.reload();
      await journal.waitFor();
      assert.equal(await notice.innerText(), "");
      await journal.click();
      const entries = page.locator("#journal-entries");
      assert.equal(await entries.locator("section").count(), 4);
      assert.match(await entries.innerText(), /twelve[^]*seven/u);
      await page.keyboard.press("Escape");
      await act("move", "cask-gallery");
      const beforeSigning = await panel.evaluate((el) => el.offsetHeight);
      await act("use-on", "bond");
      assert.equal(
        await panel.evaluate((el) => el.offsetHeight),
        beforeSigning,
      );
      assert.match(await panel.innerText(), /case is closed/u);
      assert.equal(
        await panel.locator("strong").innerText(),
        "Objectives 1 of 3 (Pell press seal)",
      );
      assert.doesNotMatch(await panel.innerText(), /Optional/u);
      await assertNoSideScroll(page);
      await act("move", "river-door");
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor();
      await journal.click();
      assert.match(await entries.innerText(), /hired/u);
      await page.getByText("Close journal", { exact: true }).click();
      await page.locator("#ending-next").click();
      await startAdventure(page, adventure.id);
      assert.equal(await journal.isVisible(), false);
      assert.equal(await notice.innerText(), "");
      assert.doesNotMatch(await panel.innerText(), /Vey/u);
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
