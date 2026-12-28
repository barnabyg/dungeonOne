import { handoutJourney } from "./fixtures/handout-journey.mjs";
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
  pressAction,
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
        const press = (name) => pressAction(page, name);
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
        async function depart(expected) {
          await walk("trencher", "spoon", "napkin", "awning");
          await page.locator("#leave-controls button").click();
          assert.ok(await page.locator("#leave-warning").isHidden());
          await page.locator("#confirm-leave").click();
          await page.locator("#ending").waitFor();
          assert.match(await page.locator("#ending").innerText(), expected);
          await page.locator("#ending-next").click();
          await page.locator("#sheet-name").waitFor();
          return JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
            .sheet;
        }
        await open();
        await walk("pantry", "dresser");
        await read("scales");
        await walk("kennel");
        await fight(page);
        await read("collar");
        await walk("dresser", "pantry");
        await click("long-rest");
        await walk("dresser", "board", "lift");
        const launchPanel = page.getByRole("button", {
          name: "Examine Serving balance",
        });
        const panel = page.getByRole("dialog", { name: "Serving balance" });
        const result = panel.getByRole("status");
        const piece = (name) =>
          panel.getByRole("button", { name, exact: true });
        assert.ok(await launchPanel.isVisible());
        await launchPanel.press("Enter");
        assert.doesNotMatch(await panel.textContent(), /plate templates/u);
        assert.match(await result.innerText(), /Tin plate.*One plum/su);
        const plate = panel.getByRole("img", { name: "Place plate here" });
        const helping = panel.getByRole("img", { name: "Place helping here" });
        const before = await page.locator("#log li").count();
        await piece("Brass").dragTo(helping);
        assert.equal(await page.locator("#log li").count(), before);
        await settled(page, () => piece("Brass").dragTo(plate));
        assert.match(await result.innerText(), /Brass plate.*One plum/su);
        assert.doesNotMatch(await result.innerText(), /dent/u);
        await page.keyboard.press("Escape");
        assert.match(await room.innerText(), /Brass plate on the pan/u);
        await press("Use the tin plate");
        await read("weights");
        assert.match(await room.innerText(), /gong.*scavenger/isu);
        await launchPanel.press("Enter");
        assert.match(await result.innerText(), /Tin plate.*One plum/su);
        assert.match(await panel.textContent(), evidence.weights);
        assert.ok(await piece("Pie").isEnabled());
        await settled(page, () => piece("Pie").dragTo(helping));
        assert.match(await result.innerText(), /A pie on the plate/u);
        await settled(page, () => piece("One plum").tap());
        assert.match(await result.innerText(), /One plum on the plate/u);
        await settled(page, () => piece("Pie").press("Enter"));
        assert.match(await result.innerText(), /A pie on the plate/u);
        await settled(page, () => piece("One plum").dragTo(helping));
        assert.match(await result.innerText(), /One plum on the plate/u);
        await settled(page, () => piece("Two plums").dragTo(helping));
        assert.match(await result.innerText(), /Tin plate.*Two plums/su);
        const weigh = () => settled(page, () => piece("Weigh").press("Enter"));
        await weigh();
        assert.match(await result.innerText(), /tray rises/u);
        await page.keyboard.press("Escape");
        assert.match(
          await page.locator("#log li").last().innerText(),
          /rises/u,
        );
        await walk("board");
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
          /Tin plate on the pan.*Two plums on the plate/su,
        );
        await launchPanel.press("Enter");
        assert.match(await result.innerText(), /tray rises/u);
        await settled(page, () => piece("Pie").press("Enter"));
        assert.doesNotMatch(await result.innerText(), /tray rises|dent/u);
        await weigh();
        assert.match(await result.innerText(), /beam hangs level/u);
        assert.ok(await piece("Weigh").isHidden());
        await page.keyboard.press("Escape");
        await walk("fork", "lift", "fork", "millstone", "roast");
        assert.match(await room.innerText(), /Dripping Pan/u);
        assert.equal(
          await page
            .locator("#foe-cards")
            .getByText(/Bugbear/u)
            .count(),
          0,
        );
        await walk("millstone", "napkin");
        await read("setting");
        await walk("spoon", "trencher");
        await fight(page);
        await walk("cellar");
        await read("frieze");
        await click("examine", "drawer");
        await click("take", "tribute");
        const first = await depart(/The thief’s haul/u);
        assert.equal(first.purse, 40000);
        assert.equal(first.level, 5);
        assert.equal(first.xp, 6900);
        if (blocked) {
          return;
        }
        await startAdventure(page, banquet.id);
        await walk("pantry", "dresser", "board", "lift");
        await press("Next helping");
        await press("Next helping");
        await press("Weigh");
        await walk("fork", "millstone", "napkin", "spoon", "trencher");
        await fight(page);
        await walk("cellar");
        await click("examine", "drawer");
        assert.equal(await actionButton(page, "take", "tribute").count(), 0);
        await click("examine", "cradle");
        await click("take", "bowl");
        const second = await depart(/A pinch of salt/u);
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

test(
  "the brass rim strikes before the beam tilts and calls one scavenger across replay",
  { timeout: 420000 },
  async (t) => {
    const { page, libraryPath, open, walk, resume, room, press } =
      await handoutJourney(t, "ignored", { seed: 1, evidence });
    await copyFile("tests/fixtures/libraries/level-4-ada.json", libraryPath);
    await open();
    await page.locator("#characters .open-character").click();
    await startAdventure(page, banquet.id);
    await walk("pantry", "dresser", "board", "lift");
    await press("Next helping");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 800 });
    const show = () =>
      page
        .getByRole("button", { name: "Examine Serving balance" })
        .press("Enter");
    const panel = page.getByRole("dialog", { name: "Serving balance" });
    const result = panel.getByRole("status");
    const choose = (name) =>
      settled(page, () =>
        panel.getByRole("button", { name, exact: true }).tap(),
      );
    await show();
    await choose("Brass");
    assert.match(await result.innerText(), /Brass plate.*Two plums/su);
    assert.doesNotMatch(
      await result.innerText(),
      /dents|tray rises|beam hangs level/u,
    );
    await choose("Weigh");
    assert.match(
      await result.innerText(),
      /hits the gong before the beam.*dent/su,
    );
    await page.keyboard.press("Escape");
    await walk("board");
    await resume();
    await walk("lift");
    await show();
    assert.match(
      await result.innerText(),
      /Brass plate.*Two plums.*dent.*snapped/su,
    );
    await choose("Weigh");
    assert.equal(
      (await page.locator("#log").innerText()).match(/dents the gong/gu)
        ?.length,
      1,
    );
    await choose("Tin");
    await choose("Pie");
    await choose("Weigh");
    assert.match(await result.innerText(), /beam hangs level.*dent/su);
    await page.keyboard.press("Escape");
    await walk("fork");
    await resume();
    await walk("lift");
    assert.ok(
      await room.getByRole("button", { name: "Weigh", exact: true }).isHidden(),
    );
    await walk("fork", "millstone", "roast");
    assert.match(await room.innerText(), /Dripping Pan/u);
    assert.equal(
      await page
        .locator("#foe-cards")
        .getByText(/Bugbear/u)
        .count(),
      1,
    );
  },
);

test(
  "the shortened banquet route still warns before danger and permits retreat after rescuing Nell",
  { timeout: 420000 },
  async (t) => {
    const { page, libraryPath, open, walk, press, room, click } =
      await handoutJourney(t, "ignored", { seed: 1, evidence });
    await copyFile("tests/fixtures/libraries/level-4-ada.json", libraryPath);
    await open();
    await page.locator("#characters .open-character").click();
    await startAdventure(page, banquet.id);
    await walk("pantry", "dresser");
    assert.match(await room.innerText(), /Dire Wolf/u);
    await walk("board");
    await click("examine", "grooves");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /bows.*chin/u,
    );
    await walk("lift");
    await press("Next helping");
    await press("Next helping");
    await press("Weigh");
    await walk("fork", "ale");
    await click("take", "thread");
    await click("take", "ladle");
    await click("use-on", "rest");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /green thread/u,
    );
    await walk("fork", "millstone", "napkin", "spoon");
    assert.match(await room.innerText(), /Honeyjaw.*chin over the bowl/su);
    await walk(
      "napkin",
      "millstone",
      "fork",
      "lift",
      "board",
      "dresser",
      "pantry",
      "mill",
    );
    await page.locator("#leave-controls button").click();
    await page.locator("#leave-warning").waitFor();
    await page.locator("#cancel-leave").click();
    await walk("pantry");
  },
);
