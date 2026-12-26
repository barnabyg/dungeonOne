import { inspectOffer, leaveTown } from "./fixtures/town-market.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { launch } from "./fixtures/session-layout.mjs";
import { atBand } from "./fixtures/iron-maw.mjs";
import { actionButton, fight } from "./fixtures/browser-journey.mjs";
import { inspect, readHandout } from "./fixtures/goblin-kings-journey.mjs";

test(
  "take all four detours, recover a missed shield after restart and sell only the bracer",
  { timeout: 300000 },
  async (t) => {
    const {
      page,
      walk,
      press,
      click,
      take,
      room,
      recent,
      restart,
      libraryPath,
    } = await atBand(t, await launch(), 3);
    const health = async (hp) =>
      assert.match(
        await page.locator("#character-hp").innerText(),
        new RegExp("\\b" + hp + "\\s*/\\s*20\\b", "u"),
      );
    assert.match(
      await recent.innerText(),
      /chain.*east.*gnawed boot.*arrow flights/isu,
    );
    await walk("scree");
    assert.match(await room.innerText(), /loose.*mastiff.*pack/isu);
    await walk("scout");
    await health(19);
    await fight(page);
    await health(14);
    await take("pack", "scout-purse");
    await click("take", "scout-arrows");
    await walk("catches");
    await press("Lower right pin");
    await press("Raise left pin");
    await press("Test the winch");
    await walk("stair", "head");
    assert.match(await room.innerText(), /longsword/iu);
    await walk("gallery");
    assert.match(await room.innerText(), /rotten.*nails.*signal rope/isu);
    await walk("rope");
    await health(12);
    await click("take", "toggle");
    await click("use-on", "pull");
    await walk("shelter", "rope", "gallery", "head");
    assert.doesNotMatch(await room.innerText(), /longsword/iu);
    await walk("span");
    await take("pay-chest", "watch-pay");
    await walk("landing", "cistern");
    await health(12);
    assert.match(await room.innerText(), /tapping/iu);
    assert.match(await room.innerText(), /shield/iu);
    await walk("bend");
    assert.match(await room.innerText(), /strongbox.*scimitar/isu);
    await walk("rack");
    await fight(page);
    await health(7);
    await inspect(page, "rim-scores", "investigation");
    assert.match(await recent.innerText(), /Failure/iu);
    assert.equal(await actionButton(page, "take", "rack-shield").count(), 0);
    await walk("bend", "cistern", "bars");
    assert.match(await room.innerText(), /Examining.*free.*cut/isu);
    const read = () =>
      readHandout(
        page,
        /Filed shackle.*Prison Bars/u,
        /empty iron shackle/u,
        /hinge.*left.*pin.*right.*flat.*underside.*crescent.*above.*spring/isu,
      );
    await click("examine", "shackle");
    await read();
    await inspect(page, "pin", "investigation");
    assert.match(
      await recent.innerText(),
      /advantage.*Failure.*third peg from the left/isu,
    );
    await health(6);
    assert.equal(await actionButton(page, "talk", "shield-mark").count(), 0);
    await walk("cistern", "bend", "rack");
    await restart();
    await page.getByRole("button", { name: /^Journal$/u }).press("Enter");
    await page.getByRole("button", { name: /Filed shackle/u }).press("Enter");
    await read();
    await page.keyboard.press("Escape");
    assert.match(await room.innerText(), /third peg from the left/iu);
    await click("examine", "rim-scores");
    assert.match(await recent.innerText(), /No roll needed/iu);
    await click("take", "rack-shield");
    await take("box", "bracer");
    await click("take", "seizure-silver");
    await take("weapons", "rack-dagger");
    await click("take", "rack-shortbow");
    await walk("bend", "cistern");
    await health(6);
    await click("long-rest");
    await walk("bend", "gaol");
    await fight(page);
    await take("belt", "belt-silver");
    await walk("fang");
    await take("bags", "ransom");
    await take("drawrod", "cap");
    await walk("gaol", "bend", "cistern", "overflow");
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();

    const sheet = async () =>
      JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
    const home = await sheet();
    assert.equal(home.level, 3);
    assert.deepEqual(home.stowed.toSorted(), ["dagger", "shield", "shortbow"]);
    assert.equal(home.ammunition.arrows, 20);
    assert.equal(home.purse, 13000);
    const bracer = home.treasure.find(
      (item) => item.name === "Engraved silver bracer",
    );
    assert.equal(bracer.value, 2500);
    await page.locator("#visit-town").click();
    await inspectOffer(page, "trade:" + bracer.id);
    await page.locator("#market-confirm").click();
    await page.getByRole("button", { name: /Confirm sale/ }).click();
    await page
      .locator("#feedback")
      .filter({ hasText: /Sold.*bracer/u })
      .waitFor();
    await leaveTown(page);
    const sold = await sheet();
    assert.deepEqual(
      sold.treasure.map((item) => item.name),
      ["Gold tooth cap"],
    );
    assert.equal(sold.purse, 15500);
  },
);
