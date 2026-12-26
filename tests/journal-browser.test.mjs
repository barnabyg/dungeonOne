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

test(
  "the journal links two earned discoveries once, through restart and departure",
  { timeout: 180000 },
  async () => {
    const file = moduleFile("graded-cellar");
    const [heap, cask] = file.rooms[0].features;
    cask.discovery = "A note under a rag marks the beam over the lantern.";
    heap.check.noRollWhen = {
      type: "discovered",
      feature: cask.id,
      name: "the note under the rag",
    };
    heap.check.bands.success = heap.check.bands["success-by-5"];
    delete heap.check.bands["success-by-5"];
    const adventure = validateModule(file);
    const directory = await mkdtemp(join(tmpdir(), "journal-"));
    const start = () =>
      startFifthBrowserServer({
        adventures: [adventure],
        qualifies: () => true,
        libraryPath: join(directory, "characters.json"),
        seed: 4,
      });
    let server = await start();
    const browser = await launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 900, height: 640 },
      });
      await createAndStart(page, server.url, adventure.id);
      const journal = page.locator("#open-journal");
      const notice = page.locator("#revelation");
      const entries = page.locator("#journal-entries");
      const examine = (feature) => clickAction(page, "examine", feature.id);
      await examine(heap);
      assert.doesNotMatch(
        await page.locator("#log").innerText(),
        /crushed lantern/u,
      );
      await examine(cask);
      assert.equal(await journal.isVisible(), false);
      assert.equal(await notice.innerText(), "");
      await examine(heap);
      assert.match(
        await notice.innerText(),
        /note under the rag.*Rubble Heap/u,
      );
      await examine(heap);
      assert.equal(await notice.innerText(), "");
      await assertNoSideScroll(page);
      const hash = new URL(page.url()).hash;
      await server.close();
      server = await start();
      await page.goto(server.url + "/" + hash);
      await journal.click();
      assert.equal(await entries.locator("section").count(), 1);
      assert.match(
        await entries.innerText(),
        /note under a rag[^]*crushed lantern/u,
      );
      await page.keyboard.press("Escape");
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor();
      await journal.click();
      assert.match(await entries.innerText(), /crushed lantern/u);
      await page.getByText("Close journal", { exact: true }).click();
      await page.locator("#ending-next").click();
      await startAdventure(page, adventure.id);
      assert.equal(await journal.isVisible(), false);
      assert.equal(await notice.innerText(), "");
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
