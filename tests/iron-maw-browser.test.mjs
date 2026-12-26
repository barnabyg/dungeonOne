import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm, copyFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startMechanism } from "./fixtures/play-mechanism.mjs";
import { launch } from "./fixtures/session-layout.mjs";
import {
  actionButton,
  clickAction,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

async function atBand(t) {
  const directory = await mkdtemp(join(tmpdir(), "iron-maw-"));
  const libraryPath = join(directory, "characters.json");

  await copyFile("tests/fixtures/libraries/level-2-ada.json", libraryPath);
  let server, browser;
  async function start() {
    server = await startMechanism(
      "adventures/candidates/iron-maw.json",
      libraryPath,
      0,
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

test(
  "read the jaw casting, restart with one pin moved, flee, return and choose what to carry",
  { timeout: 240000 },
  async (t) => {
    const {
      page,
      room,
      recent,
      press,
      click,
      walk,
      take,
      libraryPath,
      restart,
    } = await atBand(t);
    const read = async () => {
      const viewer = page.getByRole("dialog", {
        name: /Jaw casting.*Iron Band/u,
      });
      const image = viewer.getByRole("img", { name: /wolf’s jaws/u });
      await image.waitFor();
      await image.evaluate((img) => img.decode());
      await viewer
        .getByRole("button", { name: "Read description" })
        .press("Enter");
      assert.match(
        await viewer.innerText(),
        /left ear shines.*weight.*bell.*underside of the right ear shines.*RIGHT TAKES FIRST STRAIN\./isu,
      );
      await page.keyboard.press("Escape");
    };
    await click("examine", "jaw-casting");
    await read();
    await walk("catches");
    assert.match(
      await room.innerText(),
      /left ear.*underside of the right.*right takes the strain first.*gallery guard/isu,
    );
    await press("Lower right pin");
    await press("Test the winch");
    assert.match(
      await recent.innerText(),
      /right block holds.*left scrapes upwards/isu,
    );
    await walk("band", "catches");
    await restart();
    const pins = /Left pin below.*Right pin below/su;
    assert.match(await room.innerText(), pins);
    const count = await page.locator("#log li").count();
    await page.getByRole("button", { name: /^Journal$/u }).press("Enter");
    await page.getByRole("button", { name: /Jaw casting/u }).press("Enter");
    await read();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#log li").count(), count);
    assert.match(await room.innerText(), pins);
    await press("Raise left pin");
    await press("Lower left pin");
    await press("Raise right pin");
    await press("Lower right pin");
    await press("Raise left pin");
    assert.equal(
      await actionButton(page, "move", "stair")
        .and(page.locator(":enabled"))
        .count(),
      0,
    );
    await press("Test the winch");
    await walk("stair", "head");
    assert.match(await room.innerText(), /longsword.*both hands/iu);
    await walk("trough", "landing", "cistern");
    await take("tin", "medic-potion");
    await walk("bend");
    await take("dressing-case", "guard-potion");
    assert.match(await room.innerText(), /wolf/iu);
    await walk("gaol");
    const drop = page.locator(
      'button[data-action="use-feature"][data-feature="spare-chain"][data-target="wolf"][data-approach="athletics"]',
    );
    await settled(page, () => drop.click());
    await click("end-turn");
    assert.equal(await actionButton(page, "flee", "fang").count(), 0);
    await click("flee", "bend");
    await walk("cistern");
    await click("long-rest");
    await walk("bend", "gaol");
    assert.match(
      await page.locator('#foe-cards [data-combatant="wolf"]').innerText(),
      /9\s*\/\s*11/u,
    );
    assert.equal(await drop.isDisabled(), true);
    await fight(page);
    await take("belt", "belt-silver");
    await walk("fang");
    assert.ok(await page.locator("#ending").isHidden());
    await take("bags", "ransom");
    await take("drawrod", "cap");
    await walk("gaol", "bend", "cistern", "overflow");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending-xp").innerText(), /\+600 XP/u);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    const {
      characters: [{ sheet }],
    } = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.equal(sheet.purse, 7500);
    assert.equal(sheet.level, 3);
    assert.equal(sheet.treasure[0].name, "Gold tooth cap");
  },
);

test(
  "missing the casting still leaves fair warning, one bell and a way past the patrol",
  { timeout: 180000 },
  async (t) => {
    const { page, room, recent, press, click, walk, take } = await atBand(t);
    await walk("catches");
    const clue =
      /left block up.*right one down.*top of the left ear.*underside of the right.*right takes the strain first/isu;
    assert.match(await room.innerText(), clue);
    assert.match(
      await room.innerText(),
      /bell tongue.*call the gallery guard/u,
    );
    await press("Test the winch");
    assert.match(
      await recent.innerText(),
      /right block slips first.*downwards.*bell rings once/isu,
    );
    await press("Raise left pin");
    await press("Test the winch");
    assert.match(
      await recent.innerText(),
      /right block slips first.*downwards/isu,
    );
    assert.doesNotMatch(await recent.innerText(), /bell rings once/iu);
    assert.match(await room.innerText(), clue);
    await press("Lower right pin");
    await press("Test the winch");
    assert.equal(
      await page.getByRole("button", { name: "Test the winch" }).count(),
      0,
    );
    await walk("stair", "head", "gallery");
    assert.match(await room.innerText(), /Rotten boards.*nails.*scimitar/isu);
    await walk("rope");
    await fight(page);
    await click("examine", "pull");
    await click("take", "toggle");
    assert.equal(
      await actionButton(page, "move", "shelter")
        .and(page.locator(":enabled"))
        .count(),
      0,
    );
    await click("use-on", "pull");
    await walk("gallery", "head");
    assert.doesNotMatch(await room.innerText(), /Boots ring|longsword/u);
    await walk("span");
    await take("pay-chest", "watch-pay");
    await walk("landing", "cistern", "overflow");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isVisible());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), /A lighter toll/u);
    assert.doesNotMatch(
      await page.locator("#ending-xp").innerText(),
      /600 XP/u,
    );
  },
);
