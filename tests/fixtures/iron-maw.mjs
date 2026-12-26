import { mkdtemp, rm, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startMechanism } from "./play-mechanism.mjs";
import { launch } from "./session-layout.mjs";
import { clickAction, settled, startAdventure } from "./browser-journey.mjs";

export async function atBand(t, seed = 0) {
  const directory = await mkdtemp(join(tmpdir(), "iron-maw-"));
  const libraryPath = join(directory, "characters.json");

  await copyFile("tests/fixtures/libraries/level-2-ada.json", libraryPath);
  let server, browser;
  async function start() {
    server = await startMechanism(
      "adventures/candidates/iron-maw.json",
      libraryPath,
      seed,
    );
  }
  t.after(async () => {
    try {
      await Promise.all([browser?.close(), server?.close()]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  await start();
  browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
  });
  page.setDefaultTimeout(20000);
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
  await page.goto(server.url);
  await page.locator("#characters .open-character").click();
  await startAdventure(page, "iron-maw");
  await walk("shelter", "band");
  return {
    page,
    room,
    recent,
    press,
    click,
    walk,
    take,
    libraryPath,
    async restart() {
      await server.close();
      await start();
      await page.goto(server.url);
      await page.locator("#characters .continue-adventure").click();
      await room.waitFor();
    },
  };
}
