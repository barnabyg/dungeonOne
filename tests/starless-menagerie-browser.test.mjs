import assert from "node:assert/strict";
import test from "node:test";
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

const menagerie = await loadFifthAdventure(
  "adventures/5e/starless-menagerie.json",
);
const evidence = {
  cage: /REED.*left.*THORN.*right.*three talons.*OWLBEAR.*four-toed.*WOLF/su,
  coat: /boot.*spindle.*square end.*LODGE.*ladder.*folded/su,
  trails:
    /bottom left.*upper right.*bottom right.*upper left.*paw.*talon.*groove.*pad/su,
  plan: /SCREEN THE LAST RETURN\..*REED.*THORN.*OWLBEAR.*WOLF.*paw.*groove.*HEAD.*split.*FOOT.*wire.*gong/su,
  setting:
    /constellation.*two rows.*high on the left.*low on the right.*THEY BOTH CAUGHT IT\./isu,
};

async function journey(t, mode) {
  const dir = await mkdtemp(join(tmpdir(), "menagerie-"));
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
  await copyFile("tests/fixtures/libraries/level-5-ada.json", libraryPath);
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
    hasTouch: true,
  });
  page.setDefaultTimeout(30000);
  const blocked = mode === "blocked" || mode === "invalid";
  if (blocked) {
    await page.route("**/api/5e/handouts/**", (route) =>
      mode === "blocked"
        ? route.abort()
        : route.fulfill({ contentType: "image/png", body: "broken" }),
    );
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
    });
    await page.goto(server.url);
    if (resume) {
      await page.locator("#characters .continue-adventure").click();
      await room.waitFor();
    } else {
      await page.locator("#characters .open-character").click();
      assert.deepEqual(
        await page
          .locator("#sheet-adventures .recommended .start-adventure")
          .evaluateAll((buttons) =>
            buttons.map((button) => button.dataset.adventure),
          ),
        ["last-furnace", "starless-menagerie"],
      );
      await startAdventure(page, menagerie.id);
    }
  }
  async function read(id, recall = false) {
    if (!recall) {
      await click("examine", id);
    }
    const viewer = page.locator("#handout-dialog");
    const button = (name) => viewer.getByRole("button", { name, exact: true });
    if (mode === "ignored") {
      await viewer.waitFor();
      await page.keyboard.press("Escape");
      return;
    }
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
    await walk("den", "arc", "lodge", "drain");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), /A second sky/u);
    assert.match(
      await page.locator("#ending").innerText(),
      /The Last Furnace \(Medium\) or The Starless Menagerie \(Medium\).*either order/su,
    );
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    return JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
  }
  await open();
  await walk("canopy", "rail");
  await read("cage");
  await walk("boot");
  await read("coat");
  await walk("rail", "cast");
  await read("trails");
  await walk("tracks");
  await read("plan");
  assert.match(await room.innerText(), /gong.*hunter.*armoury/isu);
  await press("Slide to Reed");
  await press("Test the screen");
  assert.match(
    await page.locator("#log li").last().innerText(),
    /split socket/u,
  );
  await walk("cast");
  await server.close();
  await open(true);
  const count = await page.locator("#log li").count();
  await page
    .getByRole("button", { name: "Journal", exact: true })
    .press("Enter");
  await page.getByRole("button", { name: /Gate plan/u }).press("Enter");
  await read("plan", true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#log li").count(), count);
  await walk("tracks");
  assert.match(await room.innerText(), /Screen at Reed.*Brace at Head/su);
  await press("Lower to Foot");
  async function toLodge() {
    await press("Test the screen");
    await walk("stair", "landing", "straw", "bed", "door", "lodge");
  }
  async function enterNest() {
    await walk("arc", "den");
    await fight(page);
    assert.equal(await actionButton(page, "move", "nest").count(), 1);
    await walk("nest");
  }
  await toLodge();
  await walk("drain");
  await page.locator("#leave-controls button").click();
  assert.ok(await page.locator("#leave-warning").isVisible());
  await page.locator("#cancel-leave").click();
  await walk("lodge");
  await enterNest();
  await read("setting");
  await click("examine", "till");
  await click("take", "receipts");
  const history = await page.locator("#log li").allInnerTexts();
  const first = await depart();
  assert.equal(first.purse, 45000);
  assert.equal(first.level, 5);
  assert.equal(first.xp, 6750);
  if (mode === "visible") {
    await startAdventure(page, menagerie.id);
    await walk("canopy", "rail", "cast", "tracks");
    await press("Lower to Foot");
    await press("Slide to Reed");
    await toLodge();
    await enterNest();
    await click("examine", "till");
    assert.equal(await actionButton(page, "take", "receipts").count(), 0);
    await read("setting");
    await click("take", "sapphire");
    const second = await depart();
    assert.equal(second.xp, first.xp);
    assert.deepEqual(second.xpAwards, first.xpAwards);
    assert.equal(second.purse, first.purse);
    assert.deepEqual(
      second.treasure.map((t) => t.name),
      ["Star sapphire"],
    );
  }
  return { history, first };
}
test(
  "the five illustrations survive restart and give the same journey when ignored, blocked or unreadable",
  { timeout: 720000 },
  async (t) => {
    const [visible, blocked] = await Promise.all(
      ["visible", "blocked"].map((mode) => journey(t, mode)),
    );
    assert.deepEqual(blocked, visible);
    const [ignored, invalid] = await Promise.all(
      ["ignored", "invalid"].map((mode) => journey(t, mode)),
    );
    assert.deepEqual(ignored, visible);
    assert.deepEqual(invalid, visible);
  },
);
