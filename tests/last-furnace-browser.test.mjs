import {
  inspectOffer,
  tradeInTown,
  leaveTown,
} from "./fixtures/town-market.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { dirname } from "node:path";
import { sessionFile } from "./fixtures/save-files.mjs";
import { copyFile, readFile } from "node:fs/promises";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  actionButton,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import {
  compareHandouts,
  handoutJourney,
} from "./fixtures/handout-journey.mjs";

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
  const { page, libraryPath, click, walk, press, room, open, resume, read } =
    await handoutJourney(t, mode, { seed: 16, evidence });
  await copyFile("tests/fixtures/libraries/level-5-ada.json", libraryPath);
  async function depart(expected, fromMould = true) {
    if (fromMould) {
      await walk("watch", "shelter");
    }
    await walk("freight");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), expected);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    return JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
  }
  await open();
  await page.locator("#characters .open-character").click();
  assert.match(
    await page.locator("#sheet-adventures").innerText(),
    /Level 5 finale.*The Last Furnace.*Medium/su,
  );
  await startAdventure(page, furnace.id);
  await walk("ash", "runner");
  await read("section");
  await walk("stamp");
  await read("sun");
  await walk("runner", "pour");
  await read("plaque");
  assert.match(await room.innerText(), /whistle.*wolf/isu);
  await press("Test a bead");
  assert.match(
    await page.locator("#log li").last().innerText(),
    /shut.*Thumb fitted/su,
  );
  await press("Slide left");
  await press("Test a bead");
  assert.match(await page.locator("#log li").last().innerText(), /ridge/u);
  await walk("cradle");
  await read("pot");
  await resume();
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
  await walk("bank");
  await read("rail");
  await walk("station", "fan", "shelter", "freight");
  await page.locator("#leave-controls button").click();
  assert.ok(await page.locator("#leave-warning").isVisible());
  await page.locator("#cancel-leave").click();
  await walk("shelter", "watch");
  await fight(page);
  assert.equal(await actionButton(page, "move", "mould").count(), 1);
  await walk("mould");
  await read("dedication");
  await click("examine", "wages");
  await click("take", "payroll");
  const history = await page.locator("#log li").allInnerTexts();
  const first = await depart(/The last sword/u);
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
    await press("Fit the fork");
    await press("Test a bead");
    await walk("bank", "station", "fan", "shelter", "watch");
    await fight(page);
    assert.equal(await actionButton(page, "move", "mould").count(), 1);
    await walk("mould");
    await click("examine", "wages");
    assert.equal(await actionButton(page, "take", "payroll").count(), 0);
    await click("examine", "grip");
    await click("take", "gold-hilt");
    const second = await depart(/The price of gold/u);
    assert.equal(second.xp, first.xp);
    assert.deepEqual(second.xpAwards, first.xpAwards);
    assert.equal(second.purse, first.purse);
    assert.deepEqual(
      second.treasure.map((t) => t.name),
      ["Gold hilt"],
    );
    // A previous sale removes the gold, but the repaired brass socket still works.
    await page.locator("#visit-town").click();
    await inspectOffer(page, "trade:last-furnace/gold-hilt");
    await tradeInTown(page, "Sell for 250 gp");
    await leaveTown(page);
    await startAdventure(page, furnace.id);
    await walk("ash", "runner", "stamp", "pin");
    await click("take", "jack");
    await click("use-on", "fulcrum");
    await walk("stamp", "runner", "pour");
    await press("Slide left");
    await press("Fit the fork");
    await press("Test a bead");
    await walk("bank", "station", "fan", "shelter", "watch");
    await fight(page);
    await walk("mould");
    await click("examine", "grip");
    assert.equal(await actionButton(page, "take", "gold-hilt").count(), 0);
    await click("take", "spindle");
    await walk("watch", "shelter", "fan");
    await click("use-on", "collar");
    await resume();
    assert.match(await room.innerText(), /spindle turns the blades/iu);
    await walk("shelter");
    const third = await depart(/Warm through winter/u, false);
    assert.deepEqual(third.xpAwards, first.xpAwards);
    assert.equal(third.xp, first.xp);
    assert.equal(third.purse, 70000);
    assert.deepEqual(third.treasure, []);
  }
  return { history, first };
}
test(
  "the six illustrations survive restart and give the same journey when ignored, blocked or unreadable",
  { timeout: 720000 },
  (t) => compareHandouts(t, journey),
);

test(
  "the test lip takes single steps and releases a bead only on test",
  { timeout: 360000 },
  async (t) => {
    const { page, libraryPath, walk, open, resume, press, room } =
      await handoutJourney(t, "ignored", { seed: 16, evidence });
    await copyFile("tests/fixtures/libraries/level-5-ada.json", libraryPath);
    await open();
    await page.locator("#characters .open-character").click();
    await startAdventure(page, furnace.id);
    await walk("ash", "runner", "pour");
    const show = page.getByRole("button", { name: "Examine Test lip" });
    assert.ok(await show.isVisible());
    await show.press("Enter");
    const panel = page.getByRole("dialog", { name: "Test lip" });
    const status = panel.getByRole("status");
    const button = (name) => panel.getByRole("button", { name, exact: true });
    const saved = () => sessionFile(dirname(libraryPath));
    assert.ok(
      await panel
        .getByRole("img", { name: /arch.*trench.*sockets.*ridge.*lug/su })
        .isVisible(),
    );
    assert.doesNotMatch(
      await panel.textContent(),
      /Pouring plate|Both lugs slip home|A shriek of steam/u,
    );
    assert.match(
      await status.innerText(),
      /shut.*Thumb fitted.*whistle.*wolf/su,
    );
    assert.match(await panel.innerText(), /one stop.*dashed ring/u);
    const testBead = () =>
      settled(page, () => button("Test a bead").press("Enter"));
    await testBead();
    assert.match(await status.innerText(), /No bead can escape.*latch holds/su);
    assert.doesNotMatch(await status.innerText(), /crosses the arch/u);
    await settled(page, () => button("Shut").dragTo(button("Left")));
    assert.ok(await button("Right").isDisabled());
    assert.doesNotMatch(await status.innerText(), /latch holds/u);
    await testBead();
    assert.match(
      await status.innerText(),
      /on the left.*ridge.*tray.*bead crosses the arch.*falls into the tray.*latch holds/su,
    );
    const before = await saved();
    await button("Left").dragTo(button("Right"));
    assert.deepEqual(await saved(), before);
    await page.keyboard.press("Escape");
    assert.match(await room.innerText(), /on the left.*Thumb fitted/su);
    await press("Slide right");
    await show.press("Enter");
    assert.equal(await button("Shut").getAttribute("aria-pressed"), "true");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 780 });
    await settled(page, () => button("Right").tap());
    await settled(page, () =>
      button("Fork").dragTo(
        panel.getByRole("img", { name: "Place spout here" }),
      ),
    );
    assert.match(await status.innerText(), /on the right.*Fork fitted/su);
    assert.deepEqual((await saved()).state.flags, before.state.flags);
    await testBead();
    assert.match(
      await status.innerText(),
      /stair trench before.*whistle apart.*wolf/su,
    );
    await testBead();
    assert.match(
      await status.innerText(),
      /stair trench before.*broken whistle/su,
    );
    assert.equal(
      (await page.locator("#log").innerText()).match(/A wolf answers/gu)
        ?.length,
      1,
    );
    const replay = await saved();
    await resume();
    const resumed = await saved();
    assert.deepEqual(resumed.state, replay.state);
    assert.deepEqual(resumed.random, replay.random);
    await show.press("Enter");
    assert.match(
      await status.innerText(),
      /on the right.*Fork fitted.*broken whistle/su,
    );
    assert.ok(await button("Left").isDisabled());
    await settled(page, () => button("Shut").tap());
    await testBead();
    assert.match(
      await status.innerText(),
      /No bead can escape.*Fork fitted.*latch holds/su,
    );
    await press("Left");
    await testBead();
    assert.match(
      await status.innerText(),
      /crosses the arch.*dimples the sand.*stair clear/su,
    );
    assert.ok(await button("Test a bead").isHidden());
    await page.keyboard.press("Escape");
    await walk("bank");
    await resume();
    await walk("pour");
    assert.equal(
      await room.getByRole("button", { name: "Test a bead" }).count(),
      0,
    );
    await walk("bank", "pour", "cradle", "gold");
    assert.match(await room.innerText(), /Gold Spill/u);
    assert.equal(
      await page
        .locator("#foe-cards")
        .getByText(/Dire Wolf/u)
        .count(),
      1,
    );
  },
);
