import {
  inspectOffer,
  leaveTown,
  tradeInTown,
} from "./fixtures/town-market.mjs";
import {
  compareHandouts,
  handoutJourney,
} from "./fixtures/handout-journey.mjs";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { sessionFile } from "./fixtures/save-files.mjs";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { libraryAt } from "../dist/test-fighter-5e.js";
import {
  actionButton,
  settled,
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
  const leave = async (title) => {
    await walk("altar", "lights", "vestry", "boathouse");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), title);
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
    if (revisit) {
      await click("examine", "hose");
      await click("take", "strip");
    }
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
    await walk("stair", "choir", "crossing", "vestry");
    await read("chandelier");
    await walk("lights", "altar");
    await fight(page);
    await walk("bell");
    await read("dedication");
    await click("examine", "pin");
    if (!revisit) {
      await click("take", "clapper");
      history = await page.locator("#log li").allInnerTexts();
      const sheet = await leave(/A claim in silver/u);
      first = sheet;
      assert.equal(sheet.level, 4);
      assert.equal(sheet.xp, 2770);
      assert.equal(sheet.purse, 0);
      assert.equal(sheet.treasure[0].name, "Silver clapper");
      await page.locator("#asi-strength").check();
      await page.locator("#new-mastery-longsword").check();
      await page.locator("#confirm-level-choice:enabled").click();
      await page.locator("#level-choice").waitFor({ state: "hidden" });

      if (mode === "visible") {
        await page.locator("#visit-town").click();
        await inspectOffer(page, "trade:drowned-cathedral/clapper");
        await tradeInTown(page, "Sell for 25 gp");
        await leaveTown(page);
      }
    } else {
      assert.equal(await actionButton(page, "take", "clapper").count(), 0);
      await click("use-on", "cleat");
      await resume();

      await click("examine", "box");
      await click("take", "offerings");
      const sheet = await leave(/Nell’s answer.*threads the gap/su);
      assert.equal(sheet.xp, 2770);
      assert.equal(sheet.purse, 37500);
      assert.equal(sheet.treasure.length, 0);
    }
  }
  return { history, first };
}
test(
  "all five drawings survive restart and the same boathouse settlement with pictures visible, ignored, blocked or invalid",
  { timeout: 720000 },
  (t) => compareHandouts(t, journey),
);

for (const disturbed of [false, true]) {
  test(
    "the sluice board drains the nave " +
      (disturbed ? "after two knocks call one sentry" : "without a sentry"),
    { timeout: 360000 },
    async (t) => {
      const { page, libraryPath, walk, open, press, room, resume, read } =
        await handoutJourney(t, "ignored", { seed: 6, evidence });
      await writeFile(libraryPath, JSON.stringify(libraryAt(3)));
      await open();
      await page.locator("#characters .open-character").click();
      await startAdventure(page, cathedral.id);
      await walk("shelter", "belfry");
      if (!disturbed) {
        await read("section");
      }
      await walk("sluice");
      if (disturbed) {
        await read("sluice-plate");
      }
      const show = () =>
        page
          .getByRole("button", { name: "Examine Sluice controls" })
          .press("Enter");
      const panel = page.getByRole("dialog", { name: "Sluice controls" });
      const status = panel.getByRole("status");
      const button = (name) => panel.getByRole("button", { name, exact: true });
      const saved = () => sessionFile(dirname(libraryPath));
      const before = await saved();
      await show();
      assert.equal(
        await panel.getByText("Tide section", { exact: true }).count(),
        disturbed ? 0 : 1,
      );
      assert.equal(
        await panel.getByText("Sluice plate", { exact: true }).count(),
        disturbed ? 1 : 0,
      );
      assert.match(await status.innerText(), /High port.*sea side.*sentry/su);
      assert.doesNotMatch(
        await panel.textContent(),
        /whistles|whirlpool|dents/u,
      );
      assert.ok(
        await panel
          .getByRole("img", {
            name: /nave.*double scar.*sea.*single scar.*flap/iu,
          })
          .isVisible(),
      );
      await settled(page, () => button("High").dragTo(button("Low")));
      assert.equal(await button("Low").getAttribute("aria-pressed"), "true");
      await page.keyboard.press("Escape");
      assert.match(await room.innerText(), /Low port.*sea side/su);
      await press("Raise the port");
      await show();
      assert.equal(await button("High").getAttribute("aria-pressed"), "true");
      const after = await saved();
      assert.equal(after.transitions.length, before.transitions.length + 2);
      assert.deepEqual(after.state.flags, before.state.flags);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 390, height: 780 });
      const attempt = button("Test the sluice");
      const testSluice = () => settled(page, () => attempt.press("Enter"));
      if (disturbed) {
        await testSluice();
        assert.match(
          await status.innerText(),
          /flap hits the stop.*dents.*calls a drowned sentry/su,
        );
        await press("Low");
        await testSluice();
        assert.match(
          await status.innerText(),
          /Low port.*flap hits the stop.*dent/su,
        );
        assert.doesNotMatch(
          await status.innerText(),
          /calls|whistles|whirlpool/u,
        );
        assert.equal(
          (await page.locator("#log").innerText()).match(/knock dents/gu)
            ?.length,
          1,
        );
        const replay = await saved();
        await resume();
        assert.deepEqual((await saved()).state, replay.state);
        await show();
        assert.match(await status.innerText(), /Low port.*sea side.*dent/su);
        await press("High");
      }
      await settled(page, () => button("Nave").tap());
      assert.doesNotMatch(
        await status.innerText(),
        /The flap hits|whistles|whirlpool/u,
      );
      await testSluice();
      assert.match(
        await status.innerText(),
        /High port.*nave side.*only air whistles/su,
      );
      await press("Low");
      assert.doesNotMatch(await status.innerText(), /whistles|whirlpool/u);
      await testSluice();
      assert.match(
        await status.innerText(),
        /whirlpool.*sump.*stair grille lifts/su,
      );
      assert.ok(await attempt.isHidden());
      await page.keyboard.press("Escape");
      await walk("stair");
      const solved = await saved();
      await resume();
      assert.deepEqual((await saved()).state, solved.state);
      await walk("sluice");
      assert.match(await room.innerText(), /grille has latched open/u);
      await show();
      assert.ok(await button("High").isDisabled());
      assert.ok(await attempt.isHidden());
      assert.match(await status.innerText(), /stair grille lifts/u);
      await page.keyboard.press("Escape");
      await walk("stair", "sluice", "belfry", "diver", "chain");
      assert.match(await room.innerText(), /Chain Anchor/u);
      assert.equal(
        await page.locator("#foe-cards").getByText(/Ghoul/u).count(),
        disturbed ? 1 : 0,
      );
    },
  );
}

test(
  "the dry aisle and lookout lead back to a warned retreat in 18 moves",
  { timeout: 360000 },
  async (t) => {
    const { page, libraryPath, open, walk, press, click, room } =
      await handoutJourney(t, "ignored", { seed: 6, evidence });
    await writeFile(libraryPath, JSON.stringify(libraryAt(3)));
    await open();
    await page.locator("#characters .open-character").click();
    await startAdventure(page, cathedral.id);
    await walk("shelter", "belfry", "diver", "belfry", "sluice");
    await press("Move stop to nave");
    await press("Lower the port");
    await press("Test the sluice");
    await walk("stair");
    await click("examine", "splice");
    await walk("choir");
    assert.match(await room.innerText(), /Goblin Boss/u);
    await walk("crossing");
    await click("examine", "sight");
    await walk("pipes");
    await click("examine", "lookout");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /stranded boat/u,
    );
    await walk(
      "crossing",
      "vestry",
      "crossing",
      "choir",
      "stair",
      "sluice",
      "belfry",
      "shelter",
      "causeway",
    );
    await page.locator("#leave-controls button").click();
    assert.match(
      await page.locator("#leave-warning").innerText(),
      /Objective not met/u,
    );
    await page.locator("#cancel-leave").click();
    await room.waitFor();
  },
);
