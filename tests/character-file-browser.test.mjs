// A character between adventures is saved to a file from its sheet and
// loaded back as a copy from the library, such as after it falls; saving is
// refused while it is on an adventure. Browser → API → storage.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import { ratlessTunnels } from "./fixtures/modules.mjs";
import { createFighter, startAdventure } from "./fixtures/browser-journey.mjs";

test(
  "a character saved to a file loads back after it is gone",
  { timeout: 60000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "character-file-"));
    const libraryPath = join(directory, "characters.json");
    const server = await startFifthBrowserServer({
      adventures: [ratlessTunnels],
      qualifies: () => true,
      libraryPath,
      seed: 0,
    });
    const browser = await launch();
    const page = await browser.newPage();
    try {
      await page.goto(server.url);
      await createFighter(page, "Ada O'Neil");
      const save = page.locator("#export-character");
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        save.click(),
      ]);
      assert.equal(download.suggestedFilename(), "Ada ONeil.dungeon-one.json");
      const saved = join(directory, download.suggestedFilename());
      await download.saveAs(saved);
      const stored = JSON.parse(await readFile(libraryPath, "utf8"));
      const file = JSON.parse(await readFile(saved, "utf8"));
      assert.equal(file.kind, "dungeon-one-character");
      assert.deepEqual(file.sheet, stored.characters[0].sheet);
      await page
        .locator("#export-status")
        .filter({ hasText: "was saved to Ada ONeil.dungeon-one.json" })
        .waitFor();

      // On an adventure, Save to file is disabled and says why.
      await startAdventure(page, ratlessTunnels.id);
      await page.locator('#breadcrumb a[data-view="sheet"]').click();
      await page
        .locator("#export-status")
        .filter({ hasText: "is on an adventure" })
        .waitFor();
      assert.equal(await save.isDisabled(), true);
      assert.match(
        await page.locator("#export-status").innerText(),
        /Ada O'Neil is on an adventure\. Finish or abandon it/,
      );
      // The server refuses it too.
      const refusal = await page.evaluate(async (characterId) => {
        const response = await fetch("/api/5e/characters/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ characterId }),
        });
        return { status: response.status, ...(await response.json()) };
      }, file.sheet.id);
      assert.equal(refusal.status, 409);
      assert.match(refusal.error, /is on an adventure/);

      // Gone (abandoned, then deleted), and loaded back from the file.
      await page.locator("#abandon-adventure").click();
      await page.locator("#confirm-abandon").click();
      // Deleting waits until the abandonment is saved.
      await page.locator(".start-adventure").first().waitFor();
      await page.locator("#delete-character").click();
      await page.locator("#delete-confirm-name").fill("Ada O'Neil");
      await page.locator("#confirm-delete").click();
      await page
        .locator("#feedback")
        .filter({ hasText: "permanently deleted" })
        .waitFor();
      assert.equal(await page.locator("#characters > li").count(), 0);
      await page.locator("#import-file").setInputFiles(saved);
      await page
        .locator("#feedback")
        .filter({
          hasText: "Ada O'Neil was loaded from Ada ONeil.dungeon-one.json.",
        })
        .waitFor();
      assert.equal(await page.locator("#characters > li").count(), 1);
      const reloaded = JSON.parse(await readFile(libraryPath, "utf8"));
      assert.deepEqual(reloaded.characters, [
        { sheet: file.sheet, revision: 1 },
      ]);

      // Its sheet opens and it can set out again.
      await page.locator("#characters .open-character").click();
      await page.locator("#sheet-name").filter({ hasText: "Ada" }).waitFor();
      assert.equal(await save.isDisabled(), false);

      // A file that is not a character file is refused by name, and a
      // character file bigger than other requests reaches the check.
      await page.locator('#breadcrumb a[data-view="library"]').click();
      await page.locator("#import-file").setInputFiles({
        name: "notes.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ padding: "x".repeat(20000) })),
      });
      await page
        .locator("#feedback")
        .filter({
          hasText: "notes.json is not a Dungeon One character file",
        })
        .waitFor();
      assert.equal(await page.locator("#characters > li").count(), 1);
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
