import { mkdtemp, rm, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";

import { clickAction, settled, startAdventure } from "./browser-journey.mjs";

export function reachHead({ move, operate }, ring = false) {
  move("shelter", "band", "catches");
  if (ring) {
    operate("Test the winch");
  }
  operate("Lower right pin");
  operate("Raise left pin");
  operate("Test the winch");
  move("stair", "head");
}

export async function atBand(t, browser, seed = 0, context = {}) {
  const directory = await mkdtemp(join(tmpdir(), "iron-maw-"));
  const libraryPath = join(directory, "characters.json");

  await copyFile("tests/fixtures/libraries/level-2-ada.json", libraryPath);
  let server;
  async function start() {
    server = await startFifthBrowserServer({ libraryPath, seed });
  }
  t.after(async () => {
    try {
      await Promise.all([browser.close(), server?.close()]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  await start();
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
    ...context,
  });
  page.setDefaultTimeout(20000);
  const actions = mawActions(page);
  await page.goto(server.url);
  await page.locator("#characters .open-character").click();
  await startAdventure(page, "iron-maw");
  await actions.walk("shelter", "band");
  return {
    page,
    ...actions,
    libraryPath,
    async restart() {
      await server.close();
      await start();
      await page.goto(server.url);
      await page.locator("#characters .continue-adventure").click();
      await actions.room.waitFor();
    },
  };
}

export function mawActions(page) {
  const room = page.locator("#room");
  const recent = page.locator("#log li").last();
  const press = (name) =>
    settled(page, () =>
      page.getByRole("button", { name, exact: true }).press("Enter"),
    );
  const click = (action, id) => clickAction(page, action, id);
  const walk = async (...rooms) => {
    for (const id of rooms) {
      await click("move", id);
    }
  };
  const take = async (feature, item) => {
    await click("examine", feature);
    await click("take", item);
  };
  return { room, recent, press, click, walk, take };
}
