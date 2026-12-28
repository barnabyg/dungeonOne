import {
  compareHandouts,
  handoutJourney,
} from "./fixtures/handout-journey.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  actionButton,
  createFighter,
  fight,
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

async function journey(t, mode) {
  const {
    page,
    libraryPath,
    click,
    walk,
    press: operate,
    room,
    open,
    resume,
    read,
  } = await handoutJourney(t, mode, { seed: 1, evidence, width: 1280 });
  const button = (name) => page.getByRole("button", { name, exact: true });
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
    return JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
  }
  const forward = "Turn shutter forward to chip top right, hole at top";
  const cast = "Cast the shadow";
  await open();
  await createFighter(page);
  const created = JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
    .sheet;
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
  await resume();
  const count = await page.locator("#log li").count();
  await button("Journal").press("Enter");
  await page.getByRole("button", { name: /Shadow study/u }).press("Enter");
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
  const history = await page.locator("#log li").allInnerTexts();
  const first = await leave();
  assert.equal(first.purse, 5000);
  assert.equal(first.level, 2);
  assert.equal(first.xp, 325);
  assert.match(
    await page.locator("#sheet-adventures .recommended").innerText(),
    /The Iron Maw.*Level 2.*Hard/su,
  );
  if (mode === "visible") {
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
  }
  // Character creation assigns an independent library ID in each run.
  const { id, ...sheet } = first;
  assert.equal(id, created.id);
  return { history, first: sheet };
}

test(
  "the lantern trail survives a restart after a wrong cast with pictures visible, ignored, blocked or invalid",
  { timeout: 720000 },
  (t) => compareHandouts(t, journey),
);
