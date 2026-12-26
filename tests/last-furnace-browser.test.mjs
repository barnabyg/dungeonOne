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

const furnace = await loadFifthAdventure("adventures/5e/last-furnace.json");
const evidence = {
  section:
    /FURNACE.*SAND.*STAIR.*under a stone arch on the left.*right.*chute/su,
  sun: /lowest ray.*silver head.*RETURN TO THE SUN\./su,
  plaque:
    /STAIR.*whistle.*two sockets.*ridge.*THUMB.*central lug.*FORK.*two outer lugs/su,
  pot: /crack.*iron band.*wet pipe seam.*tread/su,
  rail: /diagonal cuts.*exposed span.*left.*pipes.*red cross/su,
  dedication:
    /boot prints.*single paw print.*handprint.*UNTIL THE LAST OF US COMES HOME\./su,
};

async function journey(t, mode) {
  const dir = await mkdtemp(join(tmpdir(), "furnace-"));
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
      seed: 16,
    });
    await page.goto(server.url);
    if (resume) {
      await page.locator("#characters .continue-adventure").click();
      await room.waitFor();
    } else {
      await page.locator("#characters .open-character").click();
      assert.match(
        await page.locator("#sheet-adventures").innerText(),
        /Level 5 finale.*The Last Furnace.*Medium/su,
      );
      await startAdventure(page, furnace.id);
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
    await walk("watch", "drum", "shelter", "freight");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), /The last sword/u);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    return JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
  }
  await open();
  await walk("ash", "runner");
  await read("section");
  await walk("stamp");
  await read("sun");
  await walk("runner", "pour");
  await read("plaque");
  assert.match(await room.innerText(), /whistle.*wolf/isu);
  await press("Slide left");
  await press("Test a bead");
  assert.match(
    await page.locator("#log li").last().innerText(),
    /shut.*Fork fitted/su,
  );
  await press("Fit the thumb");
  await press("Slide left");
  await press("Test a bead");
  assert.match(await page.locator("#log li").last().innerText(), /ridge/u);
  await walk("cradle");
  await read("pot");
  await server.close();
  await open(true);
  const count = await page.locator("#log li").count();
  await page
    .getByRole("button", { name: "Journal", exact: true })
    .press("Enter");
  await page.getByRole("button", { name: /Pouring plate/u }).press("Enter");
  await read("plaque", true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#log li").count(), count);
  await walk("pour");
  assert.match(await room.innerText(), /Test lip on the left.*Thumb fitted/su);
  await press("Fit the fork");
  await press("Test a bead");
  await walk("stair", "bank");
  await read("rail");
  await walk("pipes", "station", "fan", "shelter", "freight");
  await page.locator("#leave-controls button").click();
  assert.ok(await page.locator("#leave-warning").isVisible());
  await page.locator("#cancel-leave").click();
  await walk("shelter", "drum", "watch");
  await fight(page);
  assert.equal(await actionButton(page, "move", "mould").count(), 1);
  await walk("mould");
  await read("dedication");
  await click("examine", "wages");
  await click("take", "payroll");
  const history = await page.locator("#log li").allInnerTexts();
  const first = await depart();
  assert.equal(first.purse, 45000);
  assert.equal(first.level, 5);
  assert.doesNotMatch(
    await page.locator("#sheet-adventures").innerText(),
    /Objective credited|Recommended next/u,
  );
  assert.equal(first.xp, 6975);
  assert.match(
    await page.locator("#sheet-adventures").innerText(),
    /Level 5 finale.*The Starless Menagerie/su,
  );
  if (mode === "visible") {
    await startAdventure(page, furnace.id);
    await walk("ash", "runner", "pour");
    await press("Slide left");
    await press("Slide left");
    await press("Test a bead");
    await walk(
      "stair",
      "bank",
      "pipes",
      "station",
      "fan",
      "shelter",
      "drum",
      "watch",
    );
    await fight(page);
    assert.equal(await actionButton(page, "move", "mould").count(), 1);
    await walk("mould");
    await click("examine", "wages");
    assert.equal(await actionButton(page, "take", "payroll").count(), 0);
    await click("examine", "grip");
    await click("take", "gold-hilt");
    const second = await depart();
    assert.equal(second.xp, first.xp);
    assert.deepEqual(second.xpAwards, first.xpAwards);
    assert.equal(second.purse, first.purse);
    assert.deepEqual(
      second.treasure.map((t) => t.name),
      ["Gold hilt"],
    );
  }
  return { history, first };
}
test(
  "the six illustrations survive restart and give the same journey when ignored, blocked or unreadable",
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
