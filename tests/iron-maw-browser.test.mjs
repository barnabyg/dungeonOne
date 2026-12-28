import { inspectOffer, leaveTown } from "./fixtures/town-market.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { dirname } from "node:path";
import { sessionFile } from "./fixtures/save-files.mjs";
import { readFile } from "node:fs/promises";
import { launch } from "./fixtures/session-layout.mjs";
import { inspect } from "./fixtures/goblin-kings-journey.mjs";
import { atBand } from "./fixtures/iron-maw.mjs";
import {
  actionButton,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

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
    } = await atBand(t, await launch());
    const read = async (name, label, evidence) => {
      const viewer = page.getByRole("dialog", { name });
      const image = viewer.getByRole("img", { name: label });
      await image.waitFor();
      await image.evaluate((img) => img.decode());
      await viewer
        .getByRole("button", { name: "Read description" })
        .press("Enter");
      assert.match(await viewer.innerText(), evidence);
      await page.keyboard.press("Escape");
    };
    const readCasting = () =>
      read(
        /Jaw casting.*Iron Band/u,
        /wolf’s jaws/u,
        /left ear shines.*weight.*bell.*underside of the right ear shines.*RIGHT TAKES FIRST STRAIN\./isu,
      );
    await click("examine", "jaw-casting");
    await readCasting();
    await walk("catches");
    assert.match(
      await room.innerText(),
      /left ear.*underside of the right.*right takes the strain first.*gallery guard/isu,
    );
    const dialog = page.getByRole("dialog", { name: "Throat winch" });
    const open = page.getByRole("button", { name: "Examine Throat winch" });
    const result = dialog.getByRole("status");
    const saved = () => sessionFile(dirname(libraryPath));
    const before = await saved();
    assert.equal(await open.count(), 1);
    await open.press("Enter");
    await dialog.getByText("Read the mechanism").click();
    assert.match(await dialog.innerText(), /RIGHT TAKES FIRST STRAIN/u);
    await dialog.getByText("Read the mechanism").click();
    const pin = (name) => dialog.getByRole("button", { name });
    const right = pin("Right above");
    await right.dragTo(pin("Test the winch"));
    assert.deepEqual(await saved(), before);
    await settled(page, () => right.dragTo(pin("Right below")));
    assert.equal(
      (await saved()).transitions.length,
      before.transitions.length + 1,
    );
    assert.match(await result.innerText(), /Right pin below/u);
    assert.deepEqual((await saved()).state.flags, before.state.flags);
    await settled(page, () => pin("Test the winch").press("Enter"));
    assert.match(
      await result.innerText(),
      /right block holds.*left scrapes upwards/isu,
    );
    await page.keyboard.press("Escape");
    assert.match(
      await recent.innerText(),
      /right block holds.*left scrapes upwards/isu,
    );
    await walk("band", "catches");
    const failed = await saved();
    await restart();
    assert.deepEqual((await saved()).state, failed.state);
    const pins = /Left pin below.*Right pin below/su;
    assert.match(await room.innerText(), pins);
    const count = await page.locator("#log li").count();
    await page.getByRole("button", { name: /^Journal$/u }).press("Enter");
    await page.getByRole("button", { name: /Jaw casting/u }).press("Enter");
    await readCasting();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#log li").count(), count);
    assert.match(await room.innerText(), pins);
    await press("Raise left pin");
    await press("Lower left pin");
    await press("Raise right pin");
    await press("Lower right pin");
    await open.press("Enter");
    assert.match(await result.innerText(), pins);
    await press("Left above");
    await page.keyboard.press("Escape");
    assert.match(await room.innerText(), /Left pin above.*Right pin below/su);
    assert.equal(
      await actionButton(page, "move", "head")
        .and(page.locator(":enabled"))
        .count(),
      0,
    );
    await open.press("Enter");
    await settled(page, () => pin("Test the winch").press("Enter"));
    assert.match(await result.innerText(), /bars rise clear/u);
    assert.equal(await pin("Test the winch").count(), 0);
    await page.keyboard.press("Escape");
    await walk("head");
    assert.match(await room.innerText(), /longsword.*both hands/iu);
    await click("examine", "slit-sketch");
    await read(
      /Guard’s slit sketch.*Span Head/u,
      /span and bell rope/u,
      /deck.*trough.*right.*left.*bell.*ON THE LONG PEAL, REPORT TO FAR WATCH\./isu,
    );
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
    assert.match(await room.innerText(), /ransom money.*down.*no payment/isu);
    await click("examine", "mounting");
    await read(
      /Tooth mounting.*Hollow Fang/u,
      /upright fang/u,
      /slot.*slopes.*hollow.*chain.*three.*notches.*RANSOMS\./isu,
    );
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
    } = await atBand(t, await launch());
    await walk("catches");
    const recovery =
      /move either pin back and forth.*jam leaves both pins where you put them/isu;
    const clue =
      /left block up.*right one down.*top of the left ear.*underside of the right.*right takes the strain first/isu;
    assert.match(await room.innerText(), clue);
    assert.match(await room.innerText(), recovery);
    assert.match(
      await room.innerText(),
      /bell tongue.*call the gallery guard/u,
    );
    const open = page.getByRole("button", { name: "Examine Throat winch" });
    const dialog = page.getByRole("dialog", { name: "Throat winch" });
    const result = dialog.getByRole("status");
    const attempt = () =>
      settled(page, () =>
        dialog.getByRole("button", { name: "Test the winch" }).click(),
      );
    await open.click();
    assert.equal(await dialog.getByText("Jaw casting").count(), 0);
    await attempt();
    assert.match(
      await result.innerText(),
      /right block slips first.*bell rings once/isu,
    );
    await page.keyboard.press("Escape");
    assert.match(
      await recent.innerText(),
      /right block slips first.*downwards.*bell rings once/isu,
    );
    const saved = () => sessionFile(dirname(libraryPath));
    const strike = await saved();
    await restart();
    assert.deepEqual((await saved()).state, strike.state);
    await open.click();
    assert.match(await result.innerText(), /fresh score.*spent/isu);
    await press("Left above");
    await attempt();
    assert.doesNotMatch(await result.innerText(), /rings once/u);
    await page.keyboard.press("Escape");
    assert.match(
      await recent.innerText(),
      /right block slips first.*downwards/isu,
    );
    assert.doesNotMatch(await recent.innerText(), /bell rings once/iu);
    assert.match(await room.innerText(), clue);
    assert.match(await room.innerText(), recovery);
    await press("Lower right pin");
    await press("Test the winch");
    assert.equal(
      await page.getByRole("button", { name: "Test the winch" }).count(),
      0,
    );
    await walk("head", "catches");
    assert.match(await room.innerText(), /Both pins hold the gate/u);
    assert.doesNotMatch(await room.innerText(), /move either pin/u);
    await walk("head", "gallery");
    assert.match(await room.innerText(), /Rotten boards.*nails.*scimitar/isu);
    await walk("rope");
    assert.equal(
      await page.locator('#foe-cards [data-combatant="runner"]').count(),
      1,
    );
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

test(
  "tap each pin quietly and return through the released gate after replay",
  { timeout: 180000 },
  async (t) => {
    const { page, walk, room, restart, libraryPath } = await atBand(
      t,
      await launch(),
      0,
      {
        hasTouch: true,
        viewport: { width: 360, height: 760 },
        reducedMotion: "reduce",
      },
    );
    const saved = () => sessionFile(dirname(libraryPath));
    await walk("catches");
    const open = page.getByRole("button", { name: "Examine Throat winch" });
    const dialog = page.getByRole("dialog", { name: "Throat winch" });
    const button = (name) => dialog.getByRole("button", { name });
    await open.tap();
    const start = await saved();
    for (const name of ["Right below", "Left above"]) {
      await settled(page, () => button(name).tap());
      assert.equal(await button(name).getAttribute("aria-pressed"), "true");
    }
    assert.deepEqual((await saved()).state.flags, start.state.flags);
    await settled(page, () => button("Test the winch").tap());
    await button("Close").tap();
    await walk("head");
    const solved = await saved();
    assert.ok(solved.state.flags.includes("gate-held"));
    assert.ok(!solved.state.flags.includes("bell-struck"));
    await restart();
    assert.deepEqual((await saved()).state, solved.state);
    await walk("catches");
    await open.tap();
    assert.match(
      await dialog.getByRole("status").innerText(),
      /bars rise clear/u,
    );
    assert.equal(await button("Test the winch").count(), 0);
    await button("Close").tap();
    await walk("head", "gallery");
    assert.doesNotMatch(await room.innerText(), /scimitar/u);
    await walk("rope");
    assert.equal(
      await page.locator('#foe-cards [data-combatant="runner"]').count(),
      0,
    );
    assert.ok(await actionButton(page, "take", "toggle").isEnabled());
  },
);

test(
  "return after the fight for the cap, then for the money, without earning any award twice",
  { timeout: 300000 },
  async (t) => {
    const { page, walk, click, press, restart, take, libraryPath } =
      await atBand(t, await launch());
    async function beatWatch(readTally = false) {
      await walk("catches");
      await press("Lower right pin");
      await press("Raise left pin");
      await press("Test the winch");
      await walk("head", "trough");
      if (readTally) {
        await inspect(page, "tally", "investigation");
        assert.match(
          await page.locator("#log li").last().innerText(),
          /Paid in full/u,
        );
      }
      await walk("landing", "cistern", "bend", "gaol");
      await fight(page);
    }
    async function depart(expected) {
      await walk("bend", "cistern", "overflow");
      await page.locator("#leave-controls button").click();
      assert.equal(
        await page.locator("#leave-warning").isHidden(),
        expected !== "A lighter toll",
      );
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor();
      assert.match(
        await page.locator("#ending").innerText(),
        new RegExp(expected, "u"),
      );
      await page.locator("#ending-next").click();
      await page.locator("#sheet-name").waitFor();
      return JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
        .sheet;
    }
    await beatWatch();
    await take("belt", "belt-silver");
    const early = await depart("A lighter toll");
    assert.equal(early.xp, 375);
    assert.equal(early.purse, 100);

    await startAdventure(page, "iron-maw");
    await walk("shelter", "band");
    await beatWatch();
    await click("examine", "belt");
    assert.equal(await actionButton(page, "take", "belt-silver").count(), 0);
    await walk("fang");
    await click("examine", "bags");
    assert.match(
      await page.locator("#room").innerText(),
      /Taking the ransom would cost the families/u,
    );
    await take("drawrod", "cap");
    await restart();
    assert.equal(await actionButton(page, "take", "ransom").count(), 1);
    await walk("gaol");
    const partial = await depart("Every bag had a name");
    assert.equal(partial.xp, 975);
    assert.equal(partial.level, 3);
    assert.equal(partial.purse, 100);
    assert.deepEqual(
      partial.treasure.map((item) => item.name),
      ["Gold tooth cap"],
    );

    await startAdventure(page, "iron-maw");
    await walk("shelter", "band");
    await beatWatch();
    await walk("fang");
    await click("examine", "drawrod");
    assert.equal(await actionButton(page, "take", "cap").count(), 0);
    await take("bags", "ransom");
    await walk("gaol");
    const complete = await depart("The price of the fang");
    assert.equal(complete.xp, 975);
    assert.deepEqual(complete.xpAwards, partial.xpAwards);
    assert.deepEqual(complete.treasure, partial.treasure);
    assert.equal(complete.purse, 7500);

    await page.locator("#visit-town").click();
    await inspectOffer(page, "trade:iron-maw/cap");
    assert.match(
      await page.locator("#market-preview").innerText(),
      /After trade: 100 gp/u,
    );
    await page.locator("#market-confirm").click();
    await page.getByRole("button", { name: /Confirm sale/ }).click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Gold tooth cap" })
      .waitFor();
    await leaveTown(page);
    await page.reload();
    await page.locator("#sheet-name").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "100 gp");

    await startAdventure(page, "iron-maw");
    await walk("shelter", "band");
    await beatWatch(true);
    await walk("fang");
    await click("examine", "bags");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /earlier visit/u,
    );
    assert.equal(await actionButton(page, "take", "ransom").count(), 0);
    await click("examine", "drawrod");
    assert.equal(await actionButton(page, "take", "cap").count(), 0);
    await walk("gaol");
    const revisited = await depart("Every bag had a name");
    assert.equal(revisited.purse, 10000);
    assert.deepEqual(revisited.xpAwards, partial.xpAwards);
  },
);
