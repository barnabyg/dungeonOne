import { mkdtemp, rm, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startMechanism } from "./play-mechanism.mjs";

import { clickAction, settled, startAdventure } from "./browser-journey.mjs";

export async function atBand(t, browser, seed = 0) {
  const directory = await mkdtemp(join(tmpdir(), "iron-maw-"));
  const libraryPath = join(directory, "characters.json");

  await copyFile("tests/fixtures/libraries/level-2-ada.json", libraryPath);
  let server;
  async function start() {
    server = await startMechanism(
      "adventures/candidates/iron-maw.json",
      libraryPath,
      seed,
    );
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
