import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import {
  clickAction,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { readAda } from "./fixtures/save-files.mjs";

test(
  "a charter holder restores the bell through the browser and keeps passage after settlement",
  { timeout: 180000 },
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "bell-browser-"));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile(
        new URL("./fixtures/libraries/level-2-ada.json", import.meta.url),
        "utf8",
      ),
    );

    await writeFile(libraryPath, JSON.stringify(data));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      qualifies: () => true,
    });
    const browser = await launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
      });
      await page.goto(server.url);
      await page
        .locator("#characters button")
        .filter({ hasText: "Ada" })
        .click();
      await page.locator("#ferry-charter").click();
      await page.locator("#ferry-repair").click();
      await page.locator("#ferry-match").selectOption("two-bands");
      await page.getByRole("button", { name: "Splice for free" }).click();
      await startAdventure(page, "bell-twice");
      const move = (id) => clickAction(page, "move", id);
      const use = (id) =>
        settled(page, () =>
          page
            .locator(`button.act[data-action="use-on"][data-target="${id}"]`)
            .click(),
        );
      await move("tide-steps");
      await move("bell-winch");
      await clickAction(page, "examine", "locker");
      await clickAction(page, "take", "mallet");
      await move("signal-pier");
      await use("reply");
      await clickAction(page, "examine", "line");
      await clickAction(page, "take", "cable");
      await page.reload();
      await page.locator("#adventure").waitFor({ state: "visible" });
      await page.locator("#log li").first().waitFor();
      const panel = page.locator("#objectives");
      assert.equal(await panel.innerText(), "Objectives in progress");
      await page.locator("#open-journal").click();
      const journal = await page.locator("#journal-entries").innerText();
      assert.match(journal, /off station/u);
      assert.match(journal, /warning to keep clear/u);
      await page.getByText("Close journal").click();
      await move("broken-causeway");
      await settled(page, () =>
        page
          .locator(
            'button.act[data-target="crossing"][data-approach="athletics"]',
          )
          .click(),
      );
      await move("old-anchorage");
      await use("socket");
      assert.equal(
        await panel.innerText(),
        "Objectives 1 of 1 (False signal stopped)",
      );
      for (const id of [
        "broken-causeway",
        "signal-pier",
        "bell-winch",
        "keepers-lookout",
        "ferry-landing",
      ]) {
        await move(id);
        assert.equal(
          await page.locator('button.act[data-action="use-on"]').count(),
          0,
        );
      }
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.match(
        await page.locator("#ending").innerText(),
        /That one meant thank you/u,
      );
      const after = await readAda(libraryPath);
      assert.equal(after.session, undefined);
      assert.equal(after.ferryCharter, "repaired");
      assert.equal(after.sheet.xp, 300);
      assert.equal(after.sheet.purse, 0);
    } finally {
      await browser.close();
      await server.close();
      await rm(dir, { recursive: true, force: true });
    }
  },
);
