import assert from "node:assert/strict";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";
import {
  actionButton,
  createAndStart,
  startAdventure,
} from "./browser-journey.mjs";
import { sessionFile } from "./save-files.mjs";
import { launch } from "./session-layout.mjs";

// A variant uses a private copy, including the real picture beside the module.
async function loadPlaque(directory, module) {
  if (!module) {
    return loadFifthAdventure("tests/fixtures/plaque-hall.json");
  }
  const path = join(directory, "plaque-hall.json");
  await cp("tests/fixtures/plaque-hall", join(directory, "plaque-hall"), {
    recursive: true,
  });
  await writeFile(path, JSON.stringify(module));
  return loadFifthAdventure(path);
}

export async function playPlaque(
  t,
  { context, module, seed = 0, library, dmModel } = {},
) {
  const directory = await mkdtemp(join(tmpdir(), "plaque-viewer-"));
  let server;
  let browser;
  t.after(async () => {
    try {
      await Promise.all([browser?.close(), server?.close()]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  const adventure = await loadPlaque(directory, module);
  const libraryPath = join(directory, "characters.json");
  if (library) {
    await writeFile(libraryPath, JSON.stringify(library));
  }
  async function start(seed) {
    server = await startFifthBrowserServer({
      libraryPath,
      dmModel,
      adventures: [adventure],
      qualifies: () => true,
      seed,
    });
  }
  await start(seed);
  browser = await launch();
  const page = await browser.newPage(context);
  const fresh = () => createAndStart(page, server.url, adventure.id);
  async function chooseFighter() {
    await page.goto(server.url);
    await page.locator("#characters button").filter({ hasText: "Ada" }).click();
    await startAdventure(page, adventure.id);
  }
  const [opened] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/5e/adventures/start")),
    library ? chooseFighter() : fresh(),
  ]);
  const initial = await opened.json();
  const viewer = page.getByRole("dialog", {
    name: /Wall plaque.*Gallery of Deeds/,
  });
  const opener = actionButton(page, "examine", "plaque").filter({
    hasNotText: "Try again",
  });
  const status = async (target = "plaque") =>
    (
      await page.request.get(
        server.url + "/api/5e/handouts/" + initial.session.id + "/" + target,
      )
    ).status();
  const hidden = async (response) => {
    assert.equal(await viewer.count(), 0);
    assert.equal(await page.locator("#open-journal").isVisible(), false);
    assert.deepEqual(response.session.handouts, []);
    assert.doesNotMatch(
      JSON.stringify(response),
      /KEEP THE WATCH|watch\.png|Bronze watch plaque|\/handouts\//u,
    );
    assert.equal(await status(), 404);
  };
  await hidden(initial);
  return {
    page,
    fresh,
    hidden,
    status,
    opener,
    viewer,
    saved: () => sessionFile(directory),
    button: (name) => viewer.getByRole("button", { name, exact: true }),
    picture: viewer.getByRole("img", {
      name: "Bronze watch plaque with a star and an inscription",
    }),
    async restart() {
      await server.close();
      await start(9);
      await page.goto(server.url + "/#adventure-" + initial.session.id);
      await opener.waitFor();
    },
  };
}
