import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  actionButton,
  clickAction,
  createAndStart,
} from "./fixtures/browser-journey.mjs";
import { sessionFile } from "./fixtures/save-files.mjs";
import { launch } from "./fixtures/session-layout.mjs";

test(
  "examining the plaque shows the picture first and preserves the find and the text record",
  { timeout: 120000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "handout-browser-"));
    const adventure = await loadFifthAdventure(
      "tests/fixtures/plaque-hall.json",
    );
    const options = {
      libraryPath: join(directory, "characters.json"),
      adventures: [adventure],
      qualifies: () => true,
    };
    let server = await startFifthBrowserServer({ ...options, seed: 0 });
    const browser = await launch();
    try {
      const page = await browser.newPage();
      const opened = page.waitForResponse((response) =>
        response.url().endsWith("/api/5e/adventures/start"),
      );
      await createAndStart(page, server.url, adventure.id);
      const initial = await (await opened).json();
      assert.doesNotMatch(
        JSON.stringify(initial),
        /KEEP THE WATCH|watch\.png|Bronze watch plaque|\/handouts\//u,
      );
      const asset =
        server.url + "/api/5e/handouts/" + initial.session.id + "/plaque";
      const status = async (url) => (await page.request.get(url)).status();
      assert.equal(await status(asset), 404);
      const viewer = page.getByRole("dialog", {
        name: /Wall plaque.*Gallery of Deeds/,
      });
      const picture = viewer.getByRole("img", {
        name: "Bronze watch plaque with a star and an inscription",
      });
      const button = (name) =>
        viewer.getByRole("button", { name, exact: true });
      await clickAction(page, "examine", "procession");
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "examine", "plaque");
      await viewer.waitFor();
      const saved = await sessionFile(directory);
      await picture.evaluate((image) => image.decode());
      assert.equal(await status(asset), 200);
      for (const target of [
        "procession",
        "flask",
        "watch.png",
        "..%2fwatch.png",
        "plaque?file=watch.png",
      ]) {
        assert.equal(await status(asset.replace(/plaque$/u, target)), 404);
      }
      assert.equal(await viewer.getByText(/KEEP THE WATCH/).isVisible(), false);
      await button("Read description").click();
      await viewer.getByText(/KEEP THE WATCH.*crescent.*lower right/).waitFor();
      await button("Show picture").click();
      await picture.waitFor();
      await button("Close").click();
      await page
        .locator("#log li")
        .last()
        .filter({ hasText: /KEEP THE WATCH.*Potion of Healing/s })
        .waitFor();
      assert.deepEqual(await sessionFile(directory), saved);
      await clickAction(page, "examine", "flask");
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "examine", "plaque");
      await viewer.waitFor();
      await page.reload();
      await actionButton(page, "examine", "plaque").waitFor();
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "move", "doors");
      await clickAction(page, "move", "gallery");
      assert.equal(await viewer.count(), 0);
      const replay = await sessionFile(directory);
      await server.close();
      server = await startFifthBrowserServer({ ...options, seed: 9 });
      await page.goto(server.url + "/#adventure-" + replay.id);
      await actionButton(page, "examine", "plaque").waitFor();
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "examine", "plaque");
      await picture.evaluate((image) => image.decode());
      const resumed = await sessionFile(directory);
      assert.deepEqual(resumed.state, replay.state);
      assert.deepEqual(resumed.random, replay.random);
      const original = await picture.evaluate((image) => image.src);
      await createAndStart(page, server.url, adventure.id);
      assert.equal(await status(original), 404);
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
