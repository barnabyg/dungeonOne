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
  followFlue,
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

test(
  "the flue bypasses the post after a missed catch and the crowns lead straight to the gate",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await descendMine(page);
    assert.match(await room.innerText(), /voices/iu);
    assert.match(await room.innerText(), /painted crown/iu);
    assert.equal(await actionButton(page, "sneak", "guard-post").count(), 1);
    const flue = page.locator('#map-canvas .map-stub[aria-label*="Warrens"]');
    await inspect(page, "flue-catch", "investigation");
    assert.equal(await flue.count(), 0);
    await inspect(page, "draught-cloth");
    assert.match(await latest.innerText(), /catch/iu);
    await inspect(page, "flue-catch");
    assert.match(await latest.innerText(), /No roll needed/iu);
    assert.equal(await flue.count(), 1);
    await clickAction(page, "move", "warrens-crossing");
    assert.match(await room.innerText(), /voices/iu);
    assert.match(await room.innerText(), /crown.*chasm/iu);
    await clickAction(page, "move", "chasm");
    assert.match(await room.innerText(), /crown.*bronze/iu);
    assert.match(await room.innerText(), /calls the footbridge watch/iu);
    await inspect(page, "winch");
    assert.match(await latest.innerText(), /level leaves and a bound bell/iu);
    await operate(page, "Lower left lever");
    await operate(page, "Lower right lever");
    await operate(page, "Try the winch");
    await clickAction(page, "move", "gate");
    assert.match(await latest.innerText(), /defaced/iu);
    await clickAction(page, "move", "chasm");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "landing");
    assert.equal(await page.locator("#leave-controls button").count(), 1);
    await clickAction(page, "move", "loading-bay");
  },
);

test(
  "the loose clapper calls one warrior to the rope bridge and leaves the winch safe",
  { timeout: 120000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await descendMine(page);
    await followFlue(page);
    await clickAction(page, "move", "chasm");
    assert.match(await room.innerText(), /first-aid/iu);
    await inspect(page, "bridge-tin");
    await clickAction(page, "take", "bridge-potion");
    await operate(page, "Lower middle lever");
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "chasm");
    await restart();
    assert.match(await room.innerText(), /Middle lever down/iu);
    await operate(page, "Try the winch");
    assert.match(await latest.innerText(), /Footsteps answer/iu);
    assert.match(await room.innerText(), /footfalls/iu);
    await restart();
    await operate(page, "Try the winch");
    assert.doesNotMatch(await latest.innerText(), /Footsteps answer/iu);
    await clickAction(page, "move", "rope-bridge");
    assert.match(
      await page.locator("#foe-cards").innerText(),
      /Goblin Warrior/u,
    );
    await fight(page);
    await clickAction(page, "move", "chasm");
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await operate(page, "Try the winch");
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await operate(page, "Raise middle lever");
    await operate(page, "Lower left lever");
    await operate(page, "Lower right lever");
    await operate(page, "Try the winch");
    await restart();
    assert.equal(await actionButton(page, "operate").count(), 0);
    await clickAction(page, "move", "gate");
  },
);

test(
  "the quiet rope bridge gives a clear view of the shrine guard and silver before entry",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    await descendMine(page);
    await followFlue(page);
    await clickAction(page, "move", "chasm");
    assert.match(await room.innerText(), /frayed/iu);
    await clickAction(page, "move", "rope-bridge");
    assert.match(await room.innerText(), /silver/iu);
    assert.match(await room.innerText(), /guard/iu);
    assert.equal(await actionButton(page, "sneak", "shrine").count(), 1);
    await clickAction(page, "move", "chasm");
    await clickAction(page, "move", "rope-bridge");
    await clickAction(page, "move", "shrine");
    await fight(page);
    await inspect(page, "offering-bowl");
    await clickAction(page, "take", "shrine-silver");
    await clickAction(page, "move", "rope-bridge");
    assert.doesNotMatch(await room.innerText(), /guard/iu);
    await clickAction(page, "move", "chasm");
    assert.equal(await actionButton(page, "operate").count(), 4);
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "landing");
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending-xp").innerText(), /\+50 XP/u);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    assert.match(await page.locator("#sheet").innerText(), /Purse\s+5 gp/iu);
  },
);

test(
  "the hinge pin frees Borin and a separate choice sends him away after his warning and tip",
  { timeout: 120000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await descendMine(page);
    await followFlue(page);
    assert.match(await room.innerText(), /chains/iu);
    await clickAction(page, "move", "pens");
    assert.match(await room.innerText(), /Borin Flintpick/iu);
    assert.equal(await page.locator("#leave-controls button").count(), 1);
    assert.equal(await actionButton(page, "talk").count(), 0);
    await inspect(page, "hinge");
    await clickAction(page, "take", "hinge-pin");
    assert.equal(await actionButton(page, "use-on", "tunnel-catch").count(), 0);
    await clickAction(page, "use-on", "shackles");
    assert.equal(await actionButton(page, "use-on", "shackles").count(), 0);
    await clickAction(page, "talk", "royal-guard");
    assert.match(await latest.innerText(), /pillars/iu);
    await clickAction(page, "talk", "armoury-tip");
    assert.match(await latest.innerText(), /gallery.*seam/iu);
    await restart();
    await clickAction(page, "use-on", "tunnel-catch");
    assert.match(await latest.innerText(), /seam/iu);
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "pens");
    assert.equal(await actionButton(page, "talk").count(), 0);
    assert.equal(await actionButton(page, "use-on").count(), 0);
    assert.match(await room.innerText(), /Borin.*gone/iu);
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
  "the bowls distinguish a safe dose from a risky taste before the player chooses",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const latest = page.locator("#log li").last();
    await descendMine(page);
    await followFlue(page);
    assert.match(await page.locator("#room").innerText(), /stained bowls/iu);
    await clickAction(page, "move", "farm");
    assert.match(await page.locator("#room").innerText(), /taste.*poison/iu);
    await inspect(page, "bowls");
    assert.match(await latest.innerText(), /dried.*raw/iu);
    await inspect(page, "drying-rack");
    await clickAction(page, "take", "rack-potion");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "farm");
    await inspect(page, "bitter-cap", "medicine");
    assert.match(await latest.innerText(), /Success/iu);
    await clickAction(page, "take", "cap-potion");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "chasm");
  },
);

test(
  "the post can be slipped past or cleared to raid the guarded barracks",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 1);
    const room = page.locator("#room");
    await descendMine(page);
    await clickAction(page, "sneak", "guard-post");
    assert.match(await room.innerText(), /Hasn't seen you/iu);
    assert.match(await room.innerText(), /strongbox/iu);
    assert.match(await room.innerText(), /boots/iu);
    await clickAction(page, "move", "warrens-crossing");
    assert.match(await room.innerText(), /voices/iu);
    await clickAction(page, "move", "guard-post");
    await fight(page);
    assert.equal(await actionButton(page, "sneak", "barracks").count(), 1);
    await clickAction(page, "move", "barracks");
    await fight(page);
    await inspect(page, "rack");
    await clickAction(page, "take", "barracks-mace");
    await clickAction(page, "take", "barracks-dagger");
    await inspect(page, "strongbox");
    await clickAction(page, "take", "barracks-pay");
    await clickAction(page, "move", "guard-post");
    assert.doesNotMatch(await room.innerText(), /boots/iu);
    await clickAction(page, "move", "landing");
    assert.doesNotMatch(await room.innerText(), /voices/iu);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    assert.match(
      await page.locator("#sheet").innerText(),
      /75 XP[\s\S]*Purse\s+5 gp/iu,
    );
  },
);

test(
  "a poisoned explorer can leave the farm, take the flue and recover at the landing",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 4);
    const latest = page.locator("#log li").last();
    await descendMine(page);
    await followFlue(page);
    await clickAction(page, "move", "farm");
    await inspect(page, "bitter-cap", "nature");
    assert.match(await latest.innerText(), /The bitter cap deals .*4 poison/iu);
    assert.equal(await actionButton(page, "take", "cap-potion").count(), 0);
    await inspect(page, "drying-rack");
    await clickAction(page, "take", "rack-potion");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "landing");
    await clickAction(page, "long-rest");
    assert.match(await latest.innerText(), /regain/iu);
  },
);
