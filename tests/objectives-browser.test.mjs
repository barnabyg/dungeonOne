import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  createAndStart,
  clickAction,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { assertNoSideScroll, launch } from "./fixtures/session-layout.mjs";
import { moduleFile } from "./fixtures/modules.mjs";
import { validateModule } from "./fixtures/bestiary.mjs";

// A public recovery job, a purse emptied into the character's money and
// an alternative that takes precedence. Use a small test-owned map.
function recoveryJob() {
  const file = moduleFile("lever-weir");
  file.id = "bramblecote-cider-house";
  file.objective = "Recover a family treasure for the Pells and get out alive.";
  file.flags.push("family", "case-filed");

  delete file.endings[0].objective;
  file.endings.unshift(
    {
      id: "case",
      kind: "victory",
      onEscapeWhen: "case-filed",
      title: "Secret ending",
      text: "The complaint stands.",
      xp: 50,
    },
    {
      id: "recovered",
      kind: "victory",
      onEscapeWhen: "family",
      objective: true,
      title: "Recovered",
      text: "The job is done.",
      xp: 50,
    },
  );
  const booth = file.rooms.find((r) => r.id === "toll-booth");
  booth.items.push(
    {
      id: "pell-savings",
      name: "Family Savings",
      description: "A sealed purse.",
      kind: "coin",
      coins: { gp: 1 },
      hiddenIn: "cash-box",
      sets: "family",
    },
    {
      id: "press-seal",
      name: "Pell Press Seal",
      description: "A brass seal.",
      kind: "tool",
      hiddenIn: "cash-box",
      sets: "family",
    },
    {
      id: "christening-cup",
      name: "Christening Cup",
      description: "A pewter cup.",
      kind: "tool",
      hiddenIn: "cash-box",
      sets: "family",
    },
  );
  booth.features.push({
    id: "statement",
    name: "Statement",
    description: "A signed complaint.",
    sets: "case-filed",
  });
  return validateModule(file);
}

test(
  "objective status follows acquisition, reload, departure and a fresh adventure without revealing alternatives",
  { timeout: 180000 },
  async () => {
    const adventure = recoveryJob();
    const directory = await mkdtemp(join(tmpdir(), "objective-progress-"));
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
      page.setDefaultTimeout(15000);
      await createAndStart(page, server.url, adventure.id);
      const panel = page.locator("#objectives");
      assert.equal(await panel.innerText(), "Objectives in progress");
      const height = () => panel.evaluate((el) => el.offsetHeight);
      const singleLine = await height();
      await assertNoSideScroll(page);
      await page.locator("#leave-controls button").click();
      assert.match(
        await page.locator("#leave-warning").innerText(),
        /Objective not met/u,
      );
      await page.locator("#cancel-leave").click();
      await clickAction(page, "move", "toll-booth");
      await clickAction(page, "examine", "cash-box");
      await clickAction(page, "take", "toll-silver");
      assert.equal(await panel.innerText(), "Objectives in progress");
      await clickAction(page, "take", "pell-savings");
      assert.equal(
        await panel.innerText(),
        "Objectives 1 of 3 (Family savings)",
      );
      await page.reload();
      await panel.waitFor();
      assert.equal(
        await panel.innerText(),
        "Objectives 1 of 3 (Family savings)",
      );
      await clickAction(page, "take", "press-seal");
      assert.equal(
        await panel.innerText(),
        "Objectives 2 of 3 (Pell press seal, Family savings)",
      );
      await clickAction(page, "take", "christening-cup");
      assert.equal(
        await panel.innerText(),
        "Objectives 3 of 3 (Pell press seal, Family savings, Christening cup)",
      );
      await clickAction(page, "move", "weir-gate");
      assert.equal(await height(), singleLine);
      assert.equal(
        await panel.innerText(),
        "Objectives 3 of 3 (Pell press seal, Family savings, Christening cup)",
      );
      await page.locator("#leave-controls button").click();
      assert.equal(await page.locator("#leave-warning").innerText(), "");
      await page.locator("#cancel-leave").click();
      await clickAction(page, "move", "toll-booth");
      await clickAction(page, "examine", "statement");
      assert.equal(await height(), singleLine);
      assert.doesNotMatch(await panel.innerText(), /Secret ending/u);
      await clickAction(page, "move", "weir-gate");
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor();
      assert.equal(await panel.isVisible(), false);
      await page.locator("#ending-next").click();
      await startAdventure(page, adventure.id);
      assert.equal(await panel.innerText(), "Objectives in progress");
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
