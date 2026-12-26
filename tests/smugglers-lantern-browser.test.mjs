import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { describe } from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import {
  actionButton,
  clickAction,
  createFighter,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

const lantern = await loadFifthAdventure(
  "adventures/5e/smugglers-lantern.json",
);
const evidence = {
  sample:
    /SAMPLE.*upper left corner.*round hole.*midpoint of the left edge.*diamond rivets/u,
  tracks:
    /two boot prints.*three four-toed paw prints.*sacks on the right.*pad blots out.*left.*shells.*arch/u,
  study:
    /behind the test lamp.*left.*SAMPLE.*upper left corner.*midpoint of the left edge.*right.*FROM THE LAMP.*upper right corner.*ring.*midpoint of its top edge/u,
  ruby: /faceted ruby lens.*boat sailing to the right.*jagged reefs.*wake.*tooth of rock on the left.*SAFE WATER\./u,
};

describe("the illustrated trail to the lantern", { concurrency: 2 }, () => {
  for (const blocked of [false, true]) {
    test(
      "read the trail, resume after a wrong cast and depart with pictures " +
        (blocked ? "blocked" : "visible"),
      { timeout: 480000 },
      async (t) => {
        const dir = await mkdtemp(join(tmpdir(), "lantern-"));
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
        const page = await browser.newPage({
          hasTouch: true,
          viewport: { width: blocked ? 390 : 1280, height: 880 },
        });
        page.setDefaultTimeout(30000);
        if (blocked) {
          await page.route("**/api/5e/handouts/**", (route) => route.abort());
        }
        const room = page.locator("#room");
        const click = (action, id) => clickAction(page, action, id);
        const walk = async (...rooms) => {
          for (const id of rooms) {
            await click("move", id);
          }
        };
        const button = (name) =>
          page.getByRole("button", { name, exact: true });
        const operate = (name) =>
          settled(page, () => button(name).press("Enter"));
        async function open() {
          server = await startFifthBrowserServer({
            libraryPath,
            seed: 1,
          });
          await page.goto(server.url);
        }
        async function read(id, recall = false) {
          if (!recall) {
            await click("examine", id);
          }
          const viewer = page.locator("#handout-dialog");
          await viewer.waitFor();
          if (!blocked) {
            const picture = viewer.getByRole("img");
            await picture.evaluate((img) => img.decode());
            for (const width of [1280, 390]) {
              await page.setViewportSize({ width, height: 880 });
              await page.waitForFunction((w) => window.innerWidth === w, width);
              const fit = await picture.boundingBox();
              assert.ok(fit.width <= width && fit.width > width / 2);
              await button("Zoom in").tap();
              assert.ok((await picture.boundingBox()).width > fit.width);
              await page.keyboard.press("ArrowRight");
              await button("Fit").press("Enter");
              assert.equal((await picture.boundingBox()).width, fit.width);
            }
            await page.setViewportSize({ width: 1280, height: 880 });
            await button("Read description").press("Enter");
          }
          await viewer.getByText(evidence[id]).waitFor();
          await page.keyboard.press("Escape");
        }
        async function leave() {
          await walk("keeper", "bucket", "wick", "bluff");
          await page.locator("#leave-controls button").click();
          assert.ok(await page.locator("#leave-warning").isHidden());
          await page.locator("#confirm-leave").click();
          await page.locator("#ending").waitFor();
          assert.match(
            await page.locator("#ending").innerText(),
            /A break in the dark/u,
          );
          await page.locator("#ending-next").click();
          await page.locator("#sheet-name").waitFor();
          return JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
            .sheet;
        }
        const forward = "Turn shutter forward to chip top right, hole at top";
        const cast = "Cast the shadow";
        await open();
        await createFighter(page);
        await startAdventure(page, lantern.id);
        await page.locator("#leave-controls button").click();
        await page.locator("#leave-warning").waitFor();
        await page.locator("#cancel-leave").click();
        await walk("beach", "boats");
        await read("sample");
        await walk("flour");
        await read("tracks");
        await walk("arch", "gallery");
        assert.match(
          await room.innerText(),
          /clipped top right.*ring.*middle of its top edge/su,
        );
        await read("study");
        await operate("Turn shutter back to chip bottom left, hole at bottom");
        await operate(cast);
        assert.match(
          await page.locator("#log li").last().innerText(),
          /outside the ring/u,
        );
        await walk("arch");
        await server.close();
        await open();
        await page.locator("#characters .continue-adventure").click();
        await room.waitFor();
        const count = await page.locator("#log li").count();
        await button("Journal").press("Enter");
        await page
          .getByRole("button", { name: /Shadow study/u })
          .press("Enter");
        await read("study", true);
        await page.keyboard.press("Escape");
        assert.equal(await page.locator("#log li").count(), count);
        await walk("gallery");
        assert.match(
          await room.innerText(),
          /Shutter: chip bottom left, hole at bottom/u,
        );
        await operate("Turn shutter forward to chip top left, hole at left");
        await operate(forward);
        await operate(cast);
        await walk("wick", "bucket", "keeper");
        await fight(page);
        await walk("lens");
        await read("ruby");
        await click("examine", "drawer");
        await click("take", "wages");
        const first = await leave();
        assert.equal(first.purse, 5000);
        assert.equal(first.level, 2);
        assert.equal(first.xp, 325);
        assert.match(
          await page.locator("#sheet-adventures .recommended").innerText(),
          /The Iron Maw.*Level 2.*Hard/su,
        );
        if (blocked) {
          return;
        }

        await startAdventure(page, lantern.id);
        await walk("beach", "boats", "flour", "arch", "gallery");
        await operate(forward);
        await operate(cast);
        await walk("wick", "bucket", "keeper");
        await fight(page);
        await walk("lens");
        await click("examine", "drawer");
        assert.equal(await actionButton(page, "take", "wages").count(), 0);
        await click("examine", "clips");
        await click("take", "lantern-lens");
        const second = await leave();
        assert.deepEqual(second.xpAwards, first.xpAwards);
        assert.equal(second.xp, first.xp);
        assert.equal(second.purse, first.purse);
        assert.deepEqual(
          second.treasure.map((t) => t.name),
          ["Ruby lens"],
        );
      },
    );
  }
});
