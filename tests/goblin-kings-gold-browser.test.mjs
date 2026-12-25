import assert from "node:assert/strict";
import test from "node:test";
import {
  actionButton,
  clickAction,
  fight,
} from "./fixtures/browser-journey.mjs";
import { launch } from "./fixtures/session-layout.mjs";
import {
  inspect,
  startGold,
  operate,
  descendMine,
} from "./fixtures/goblin-kings-journey.mjs";

test(
  "the inspection walk bypasses the watch even after a failed search",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await inspect(page, "haulage-sign");
    assert.match(await latest.innerText(), /rails.*lift/iu);
    await clickAction(page, "move", "sorting-shed");
    assert.match(await room.innerText(), /dagger/iu);
    assert.equal(
      await page.locator("#objectives").innerText(),
      "Objectives in progress",
    );
    assert.equal(
      await page
        .locator(
          '#map-canvas [aria-label*="Spider"], #map-canvas [aria-label*="Landing"]',
        )
        .count(),
      0,
    );
    assert.equal(await actionButton(page, "sneak", "cart-tracks").count(), 1);
    const shortcut = page.locator(
      '#map-canvas .map-stub[aria-label*="Loading Bay"]',
    );
    assert.equal(await shortcut.count(), 0);
    await inspect(page, "inspection-latch", "investigation");
    assert.equal(await shortcut.count(), 0);
    await inspect(page, "sorting-table");
    assert.match(await latest.innerText(), /latch/iu);
    await inspect(page, "inspection-latch");
    assert.match(await latest.innerText(), /No roll needed/iu);
    assert.equal(await shortcut.count(), 1);
    await clickAction(page, "move", "loading-bay");
    assert.match(await room.innerText(), /dagger/iu);
  },
);

test(
  "the lift keeps its load and then its safe passage through travel and restart",
  { timeout: 120000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await clickAction(page, "move", "sorting-shed");
    await inspect(page, "sorting-table");
    await inspect(page, "inspection-latch");
    await clickAction(page, "move", "loading-bay");
    await inspect(page, "brake");
    assert.match(await latest.innerText(), /needle lies in the notch/iu);
    assert.match(await room.innerText(), /One basket.*too light/iu);
    await operate(page, "Remove a basket");
    assert.equal(
      await page.getByRole("button", { name: "Remove a basket" }).count(),
      0,
    );
    await operate(page, "Try the brake");
    assert.match(await latest.innerText(), /jams.*high.*too light/iu);
    await operate(page, "Add a basket");
    await operate(page, "Add a basket");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "loading-bay");
    await restart();
    assert.match(await room.innerText(), /Two baskets.*too light/iu);
    await operate(page, "Add a basket");
    await operate(page, "Add a basket");
    assert.equal(
      await page.getByRole("button", { name: "Add a basket" }).count(),
      0,
    );
    await operate(page, "Try the brake");
    assert.match(await latest.innerText(), /jams.*low.*too heavy/iu);
    await operate(page, "Remove a basket");
    assert.match(await room.innerText(), /Three baskets.*level/iu);
    assert.equal(
      await page
        .locator('button[data-action="move"][data-target="landing"]:enabled')
        .count(),
      0,
    );
    await operate(page, "Try the brake");
    await clickAction(page, "move", "landing");
    assert.match(await latest.innerText(), /fires/iu);
    assert.equal(
      await page.locator("#objectives").innerText(),
      "Objectives in progress",
    );
    assert.equal(
      await page.locator("#long-rest-controls button.act").count(),
      1,
    );
    await clickAction(page, "move", "loading-bay");
    await restart();
    assert.equal(await actionButton(page, "operate").count(), 0);
    await clickAction(page, "move", "landing");
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.equal(
      await page.locator("#ending-title").innerText(),
      "Back in daylight",
    );
  },
);

test(
  "the watch holds the office key and the desk gives away a missed compartment",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 1);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await clickAction(page, "move", "sorting-shed");
    assert.match(await room.innerText(), /wages/iu);
    assert.equal(
      await page
        .locator('button[data-action="move"][data-target="office"]:enabled')
        .count(),
      0,
    );
    await clickAction(page, "move", "cart-tracks");
    await fight(page);
    await inspect(page, "track-sentry");
    await clickAction(page, "take", "office-key");
    await clickAction(page, "move", "sorting-shed");
    assert.doesNotMatch(await room.innerText(), /dagger/iu);
    await clickAction(page, "unlock", "office-lock");
    await clickAction(page, "move", "office");
    await inspect(page, "false-bottom", "investigation");
    assert.equal(await actionButton(page, "take", "office-potion").count(), 0);
    await inspect(page, "desk");
    assert.match(await latest.innerText(), /false bottom/iu);
    await clickAction(page, "take", "savings");
    await inspect(page, "false-bottom");
    assert.match(await latest.innerText(), /No roll needed/iu);
    await clickAction(page, "take", "office-potion");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "mine-entrance");
    await clickAction(page, "long-rest");
    assert.match(await latest.innerText(), /regain/iu);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending-xp").innerText(), /\+25 XP/u);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    await page.reload();
    await page.locator("#sheet-name").waitFor();
    assert.match(await page.locator("#sheet").innerText(), /Purse\s+2 gp/iu);
  },
);

test(
  "the safe rim shows the prize and the spider before the player commits",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "cart-tracks");
    await fight(page);
    assert.match(await room.innerText(), /condemned/iu);
    assert.match(await room.innerText(), /lift/iu);
    await inspect(page, "condemnation-board");
    assert.match(await latest.innerText(), /drop/iu);
    await clickAction(page, "move", "shaft");
    assert.match(await room.innerText(), /tremble/iu);
    await inspect(page, "webbed-pack");
    assert.match(await latest.innerText(), /shortsword/iu);
    await clickAction(page, "move", "cart-tracks");
    await clickAction(page, "move", "shaft");
    await clickAction(page, "move", "nest");
    assert.match(await page.locator("#foe-cards").innerText(), /Spider/u);
    await fight(page);
    await inspect(page, "cocoon");
    await clickAction(page, "take", "nest-silver");
    await clickAction(page, "take", "webbed-shortsword");
    await clickAction(page, "move", "shaft");
    assert.doesNotMatch(await room.innerText(), /tremble/iu);
    await clickAction(page, "move", "cart-tracks");
    await clickAction(page, "move", "loading-bay");
    assert.match(await room.innerText(), /brake/iu);
    await clickAction(page, "move", "cart-tracks");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "mine-entrance");
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(
      await page.locator("#ending-xp").innerText(),
      /Spider: \+10 XP/u,
    );
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    assert.match(
      await page.locator("#sheet").innerText(),
      /35 XP[\s\S]*Purse\s+3 gp/iu,
    );
  },
);

test(
  "on the direct route the first-aid tin can be left until the return journey",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    await descendMine(page);
    assert.equal(await page.locator("#room-title").innerText(), "Lift Landing");
    await clickAction(page, "move", "loading-bay");
    assert.match(await page.locator("#room").innerText(), /first-aid/iu);
    await inspect(page, "lift-tin");
    await clickAction(page, "take", "lift-potion");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "mine-entrance");
    assert.equal(await page.locator("#leave-controls button").count(), 1);
  },
);
