import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { libraryAt } from "../dist/test-fighter-5e.js";
import { launch } from "./fixtures/session-layout.mjs";
import {
  actionButton,
  clickAction,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

const cathedral = await loadFifthAdventure(
  "adventures/5e/drowned-cathedral.json",
);
test(
  "read all five drawings, recall the tide after restart and settle two visits at the boathouse",
  { timeout: 480000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "cathedral-"));
    const libraryPath = join(dir, "characters.json");
    const browser = await launch();
    let server;
    t.after(async () => {
      try {
        await Promise.all([browser.close(), server?.close()]);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });
    await writeFile(libraryPath, JSON.stringify(libraryAt(3)));
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    page.setDefaultTimeout(30000);
    const room = page.locator("#room");
    const click = (action, id) => clickAction(page, action, id);
    const walk = async (...rooms) => {
      for (const id of rooms) {
        await click("move", id);
      }
    };
    const press = (name) =>
      settled(page, () =>
        page.getByRole("button", { name, exact: true }).press("Enter"),
      );
    const read = async (name, evidence, blocked) => {
      const viewer = page.getByRole("dialog", { name });
      await viewer.waitFor();
      if (!blocked) {
        const image = viewer.getByRole("img");
        await image.waitFor();
        await image.evaluate((img) => img.decode());
        for (const width of [390, 1280]) {
          await page.setViewportSize({ width, height: 900 });
          await viewer.getByRole("button", { name: "Zoom in" }).click();
          await viewer
            .getByRole("button", { name: "Fit", exact: true })
            .click();
          assert.ok((await image.boundingBox()).width <= width);
        }
        await viewer
          .getByRole("button", { name: "Read description" })
          .press("Enter");
      }
      await viewer.getByText(evidence).waitFor();
      await page.keyboard.press("Escape");
    };
    const launchGame = async () => {
      server = await startFifthBrowserServer({
        libraryPath,
        seed: 6,
        adventures: [cathedral],
        qualifies: () => true,
      });
      await page.goto(server.url);
    };
    const leave = async () => {
      await walk("altar", "lights", "vestry", "boathouse");
      await page.locator("#leave-controls button").click();
      assert.ok(await page.locator("#leave-warning").isHidden());
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor();
      assert.match(await page.locator("#ending").innerText(), /The last peal/u);
      await page.locator("#ending-next").click();
      await page.locator("#sheet-name").waitFor();
      return JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
        .sheet;
    };
    const tide =
      /NAVE.*left.*SEA.*right.*high port.*double tide scar.*low port.*sump.*single scar/iu;
    await launchGame();
    await page.locator("#characters .open-character").click();
    for (const blocked of [false, true]) {
      if (blocked) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.route("**/api/5e/handouts/**", (route) => route.abort());
      }
      await startAdventure(page, cathedral.id);
      await walk("shelter", "belfry");
      await click("examine", "section");
      await read(/Tide section/u, tide, blocked);
      await walk("diver");
      await click("examine", "slate");
      await read(
        /Diver’s slate/u,
        /three whole links.*cracked fourth.*MY LAST LEAD\./u,
        blocked,
      );
      await walk("belfry", "sluice");
      assert.match(
        await room.innerText(),
        /flap swings away.*knock will call a drowned sentry/isu,
      );
      await click("examine", "sluice-plate");
      await read(
        /Sluice plate/u,
        /STOP.*left.*curves to the right.*STOP.*right.*curves to the left/u,
        blocked,
      );
      await press("Move stop to nave");
      await press("Test the sluice");
      assert.match(
        await page.locator("#log li").last().innerText(),
        /only air whistles/u,
      );
      await walk("belfry", "sluice");
      await server.close();
      await launchGame();
      await page.locator("#characters .continue-adventure").click();
      await room.waitFor();
      const count = await page.locator("#log li").count();
      await page
        .getByRole("button", { name: "Journal", exact: true })
        .press("Enter");
      await page.getByRole("button", { name: /Tide section/u }).press("Enter");
      await read(/Tide section/u, tide, blocked);
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#log li").count(), count);
      assert.match(
        await room.innerText(),
        /High port.*Stop on the nave side/su,
      );
      await press("Lower the port");
      await press("Test the sluice");
      await walk("stair", "choir", "stalls", "crossing", "vestry");
      await click("examine", "chandelier");
      await read(
        /Webbed chandelier/u,
        /web.*hoop.*two pulleys.*one red pin.*right/u,
        blocked,
      );
      await walk("lights", "altar");
      await fight(page);
      await walk("bell");
      await click("examine", "dedication");
      await read(
        /Bell dedication/u,
        /two hands.*FOR NELL WHO RANG UNTIL THE BOATS CAME\./u,
        blocked,
      );
      await click("examine", "pin");
      if (!blocked) {
        await click("take", "clapper");
        const sheet = await leave();
        assert.equal(sheet.level, 4);
        assert.equal(sheet.xp, 2770);
        assert.equal(sheet.purse, 0);
        assert.equal(sheet.treasure[0].name, "Silver clapper");
        await page.locator("#asi-strength").check();
        await page.locator("#new-mastery-longsword").check();
        await page.locator("#confirm-level-choice:enabled").click();
        await page.locator("#level-choice").waitFor({ state: "hidden" });
      } else {
        assert.equal(await actionButton(page, "take", "clapper").count(), 0);
        await click("examine", "box");
        await click("take", "offerings");
        const sheet = await leave();
        assert.equal(sheet.xp, 2770);
        assert.equal(sheet.purse, 35000);
        assert.equal(sheet.treasure.length, 1);
      }
    }
  },
);
