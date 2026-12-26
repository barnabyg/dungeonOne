import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  actionButton,
  clickAction,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { launch } from "./fixtures/session-layout.mjs";

const banquet = await loadFifthAdventure("adventures/5e/giants-banquet.json");
const evidence = {
  scales: /narrow plate.*TIN.*one plum.*BRASS.*two plums.*pie.*three plums/su,
  collar: /HONEYJAW.*Three silver bear claw marks.*hollow.*wolf’s tooth/su,
  weights:
    /four plum weights.*left of the pan.*TIN.*one plum.*BRASS.*gong.*two plums.*pie.*three plums/su,
  setting:
    /finger presses down.*roll of cloth.*ONLY HONEYJAW MAY LICK THE SPOON\./su,
  frieze:
    /Three coastal villages.*left to right.*seahorse.*A PINCH FROM EVERY HEARTH\./su,
};

describe("the illustrated banquet", { concurrency: 2 }, () => {
  for (const mode of ["visible", "blocked"]) {
    test(
      `read all five discoveries with pictures ${mode} and restart mid-weighing`,
      { timeout: 420000 },
      async (t) => {
        const dir = await mkdtemp(join(tmpdir(), "banquet-"));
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
        await copyFile(
          "tests/fixtures/libraries/level-4-ada.json",
          libraryPath,
        );
        const page = await browser.newPage({
          viewport: { width: 1200, height: 900 },
          hasTouch: true,
        });
        page.setDefaultTimeout(30000);
        const blocked = mode === "blocked";
        if (blocked) {
          await page.route("**/api/5e/handouts/**", (route) => route.abort());
        }
        const click = (action, id) => clickAction(page, action, id);
        const walk = async (...ids) => {
          for (const id of ids) {
            await click("move", id);
          }
        };
        const press = (name) =>
          settled(page, () =>
            page.getByRole("button", { name, exact: true }).press("Enter"),
          );
        const room = page.locator("#room");
        async function open(resume = false) {
          server = await startFifthBrowserServer({
            libraryPath,
            seed: 1,
            adventures: [banquet],
            qualifies: () => true,
          });
          await page.goto(server.url);
          if (resume) {
            await page.locator("#characters .continue-adventure").click();
            await room.waitFor();
          } else {
            await page.locator("#characters .open-character").click();
            await startAdventure(page, banquet.id);
          }
        }
        async function read(id, recall = false) {
          if (!recall) {
            await click("examine", id);
          }
          const viewer = page.locator("#handout-dialog");
          const button = (name) =>
            viewer.getByRole("button", { name, exact: true });
          if (!blocked) {
            const picture = viewer.getByRole("img");
            await picture.evaluate((img) => img.decode());
            for (const width of [1200, 390]) {
              await page.setViewportSize({ width, height: 850 });
              await page.waitForFunction(
                (width) => window.innerWidth === width,
                width,
              );
              const fit = await picture.boundingBox();
              assert.ok(fit.width <= width && fit.width > width / 2);
              await button("Zoom in").tap();
              assert.ok((await picture.boundingBox()).width > fit.width);
              await button("Fit").press("Enter");
              assert.equal((await picture.boundingBox()).width, fit.width);
            }
            await page.setViewportSize({ width: 1200, height: 900 });
            await button("Read description").press("Enter");
          }
          await viewer.getByText(evidence[id]).waitFor();
          await page.keyboard.press("Escape");
        }
        async function depart() {
          await walk("trencher", "spoon", "napkin", "awning");
          await page.locator("#leave-controls button").click();
          assert.ok(await page.locator("#leave-warning").isHidden());
          await page.locator("#confirm-leave").click();
          await page.locator("#ending").waitFor();
          assert.match(
            await page.locator("#ending").innerText(),
            /A pinch of salt/u,
          );
          await page.locator("#ending-next").click();
          await page.locator("#sheet-name").waitFor();
          return JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
            .sheet;
        }
        await open();
        await walk("pantry", "dresser");
        await read("scales");
        await walk("wicket", "kennel");
        await fight(page);
        await read("collar");
        await walk("wicket", "dresser", "pantry");
        await click("long-rest");
        await walk("dresser", "board", "crack", "lift");
        await read("weights");
        assert.match(await room.innerText(), /gong.*scavenger/isu);
        await press("Use the tin plate");
        await press("Weigh");
        assert.match(
          await page.locator("#log li").last().innerText(),
          /rises/u,
        );
        await walk("crack");
        await server.close();
        await open(true);
        const count = await page.locator("#log li").count();
        await page
          .getByRole("button", { name: "Journal", exact: true })
          .press("Enter");
        await page
          .getByRole("button", { name: /Serving weights/u })
          .press("Enter");
        await read("weights", true);
        await page.keyboard.press("Escape");
        assert.equal(await page.locator("#log li").count(), count);
        await walk("lift");
        assert.match(
          await room.innerText(),
          /Tin plate on the pan.*plum on the plate/su,
        );
        await press("Use the pie");
        await press("Weigh");
        await walk("hatch", "fork", "millstone", "napkin");
        await read("setting");
        await walk("spoon", "trencher");
        await fight(page);
        await walk("cellar");
        await read("frieze");
        await click("examine", "drawer");
        await click("take", "tribute");
        const first = await depart();
        assert.equal(first.purse, 40000);
        assert.equal(first.level, 5);
        assert.equal(first.xp, 6900);
        if (blocked) {
          return;
        }
        await startAdventure(page, banquet.id);
        await walk("pantry", "dresser", "board", "crack", "lift");
        await press("Use the pie");
        await press("Use the tin plate");
        await press("Weigh");
        await walk("hatch", "fork", "millstone", "napkin", "spoon", "trencher");
        await fight(page);
        await walk("cellar");
        await click("examine", "drawer");
        assert.equal(await actionButton(page, "take", "tribute").count(), 0);
        await click("examine", "cradle");
        await click("take", "bowl");
        const second = await depart();
        assert.equal(second.xp, first.xp);
        assert.deepEqual(second.xpAwards, first.xpAwards);
        assert.equal(second.purse, first.purse);
        assert.deepEqual(
          second.treasure.map((t) => t.name),
          ["Jewelled salt bowl"],
        );
      },
    );
  }
});
