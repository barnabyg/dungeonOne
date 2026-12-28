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
  settled,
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
  async function leave(ending = /A break in the dark/u) {
    await walk("keeper", "bucket", "wick", "bluff");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), ending);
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
  await walk("gallery");
  assert.match(
    await room.innerText(),
    /clipped top right.*ring.*middle of its top edge/su,
  );
  const launch = button("Examine Shutter test");
  assert.ok(
    await page.getByRole("dialog", { name: "Shutter test" }).isHidden(),
  );
  await read("study");
  assert.ok(await launch.isVisible());
  await launch.press("Enter");
  const panel = page.getByRole("dialog", { name: "Shutter test" });
  const result = panel.getByRole("status");
  assert.match(await result.innerText(), /chip top left, hole at left/u);
  const back = button("Turn shutter left");
  if (mode === "visible") {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const working = panel.getByRole("img", { name: /Shutter: chip/u });
    const { x, y, width } = await working.boundingBox();
    await page.mouse.move(x + width * 0.8, y + width * 0.5);
    await page.mouse.down();
    assert.ok(await panel.getByRole("button", { name: cast }).isDisabled());
    await page.mouse.move(x + width * 0.5, y + width * 0.2, { steps: 8 });
    await page.mouse.up();
    await result.filter({ hasText: /chip bottom left/u }).waitFor();
  } else if (mode === "blocked") {
    await panel.getByText(/Picture unavailable/u).waitFor();
    await settled(page, () => back.tap());
  } else {
    await settled(page, () => back.press("Enter"));
  }
  assert.match(await result.innerText(), /chip bottom left, hole at bottom/u);
  const shadow = panel.getByRole("img", { name: /Projected shadow/u });
  const attempt = panel.getByRole("button", { name: cast });
  const project = () => settled(page, () => attempt.press("Enter"));
  assert.equal(await shadow.count(), 0);
  await project();
  assert.ok(await shadow.isVisible());
  assert.match(
    await shadow.getAttribute("aria-label"),
    /chip bottom left, hole at bottom/u,
  );
  assert.match(await result.innerText(), /outside the ring/u);
  await page.keyboard.press("Escape");
  assert.match(await room.innerText(), /Shutter: chip bottom left/u);
  assert.match(
    await page.locator("#log li").last().innerText(),
    /outside the ring/u,
  );
  await walk("flour");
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
  await launch.press("Enter");
  assert.match(await result.innerText(), /outside the ring/u);
  assert.ok(await shadow.isVisible());
  await page.keyboard.press("Escape");
  await operate("Turn shutter forward to chip top left, hole at left");
  await launch.press("Enter");
  assert.match(await result.innerText(), /chip top left, hole at left/u);
  assert.equal(await shadow.count(), 0);
  await settled(page, () => button("Turn shutter right").press("Enter"));
  assert.match(await result.innerText(), /chip top right, hole at top/u);
  assert.doesNotMatch(
    await result.innerText(),
    /outside the ring|ladder drops/u,
  );
  assert.equal(await shadow.count(), 0);
  await project();
  assert.match(
    await shadow.getAttribute("aria-label"),
    /chip top right, hole at top/u,
  );
  assert.match(await result.innerText(), /ladder drops/u);
  assert.ok(await attempt.isHidden());
  assert.ok(await back.isDisabled());
  await page.keyboard.press("Escape");
  await walk("wick", "gallery");
  await resume();
  await launch.press("Enter");
  assert.ok(await shadow.isVisible());
  assert.ok(await attempt.isHidden());
  assert.match(await result.innerText(), /ladder drops/u);
  await page.keyboard.press("Escape");
  await walk("wick", "bucket", "keeper");
  await fight(page);
  await walk("lens");
  assert.match(
    await page.locator("#log li").last().innerText(),
    /wick back to the cliff path/u,
  );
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
    await walk("beach", "line");
    await click("examine", "snag");
    await click("take", "pilot-line");
    await walk("locker", "boats", "flour", "gallery");
    await operate(forward);
    await operate(cast);
    await walk("wick", "bucket", "keeper");
    await fight(page);
    await walk("lens");
    await click("examine", "drawer");
    assert.equal(await actionButton(page, "take", "wages").count(), 0);
    await click("examine", "clips");
    await click("take", "lantern-lens");
    await click("use-on", "hood");
    const second = await leave(/One last flash/u);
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
