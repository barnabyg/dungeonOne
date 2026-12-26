import {
  compareHandouts,
  handoutJourney,
} from "./fixtures/handout-journey.mjs";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { libraryAt } from "../dist/test-fighter-5e.js";
import {
  actionButton,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

const cathedral = await loadFifthAdventure(
  "adventures/5e/drowned-cathedral.json",
);
const evidence = {
  section:
    /NAVE.*left.*SEA.*right.*high port.*double tide scar.*low port.*sump.*single scar/iu,
  slate: /three whole links.*cracked fourth.*MY LAST LEAD\./u,
  "sluice-plate":
    /STOP.*left.*curves to the right.*STOP.*right.*curves to the left/u,
  chandelier: /web.*hoop.*two pulleys.*one red pin.*right/u,
  dedication: /two hands.*FOR NELL WHO RANG UNTIL THE BOATS CAME\./u,
};
async function journey(t, mode) {
  const { page, libraryPath, click, walk, press, room, open, resume, read } =
    await handoutJourney(t, mode, { seed: 6, evidence, width: 1280 });
  await writeFile(libraryPath, JSON.stringify(libraryAt(3)));
  const leave = async () => {
    await walk("altar", "lights", "vestry", "boathouse");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), /The last peal/u);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    return JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
  };
  await open();
  await page.locator("#characters .open-character").click();
  let first, history;
  for (const revisit of mode === "visible" ? [false, true] : [false]) {
    await startAdventure(page, cathedral.id);
    await walk("shelter", "belfry");
    await read("section");
    await walk("diver");
    await read("slate");
    await walk("belfry", "sluice");
    assert.match(
      await room.innerText(),
      /flap swings away.*knock will call a drowned sentry/isu,
    );
    await read("sluice-plate");
    await press("Move stop to nave");
    await press("Test the sluice");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /only air whistles/u,
    );
    await walk("belfry", "sluice");
    await resume();
    const count = await page.locator("#log li").count();
    await page
      .getByRole("button", { name: "Journal", exact: true })
      .press("Enter");
    await page.getByRole("button", { name: /Tide section/u }).press("Enter");
    await read("section", true);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#log li").count(), count);
    assert.match(await room.innerText(), /High port.*Stop on the nave side/su);
    await press("Lower the port");
    await press("Test the sluice");
    await walk("stair", "choir", "stalls", "crossing", "vestry");
    await read("chandelier");
    await walk("lights", "altar");
    await fight(page);
    await walk("bell");
    await read("dedication");
    await click("examine", "pin");
    if (!revisit) {
      await click("take", "clapper");
      history = await page.locator("#log li").allInnerTexts();
      const sheet = await leave();
      first = sheet;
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
  return { history, first };
}
test(
  "all five drawings survive restart and the same boathouse settlement with pictures visible, ignored, blocked or invalid",
  { timeout: 720000 },
  (t) => compareHandouts(t, journey),
);
