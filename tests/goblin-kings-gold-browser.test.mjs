import { inspectOffer, leaveTown } from "./fixtures/town-market.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { goblinBand } from "./fixtures/modules.mjs";
import {
  actionButton,
  clickAction,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { launch } from "./fixtures/session-layout.mjs";
import {
  inspect,
  abandonVisit,
  settle,
  enterTreasury,
  defeatKing,
  takeHoard,
  startGold,
  operate,
  crossChasm,
  reachGallery,
  takeStair,
  readHandout,
  openDoors,
  correctSeal,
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
    const { page, saved, replay } = await startGold(t, await launch(), 0, {
      hasTouch: true,
    });
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await clickAction(page, "move", "sorting-shed");
    await inspect(page, "sorting-table");
    await inspect(page, "inspection-latch");
    await clickAction(page, "move", "loading-bay");
    await inspect(page, "brake");
    assert.match(await latest.innerText(), /needle lies in the notch/iu);
    assert.match(await room.innerText(), /One basket.*too light/iu);
    const open = page.getByRole("button", {
      name: "Examine Freight lift brake",
    });
    const board = page.getByRole("dialog", { name: "Freight lift brake" });
    const button = (name) => board.getByRole("button", { name, exact: true });
    const status = board.getByRole("status");
    const setting = async (count, reading) => {
      assert.equal(
        await button(count + " on pan").getAttribute("aria-pressed"),
        "true",
      );
      assert.match(await status.innerText(), reading);
    };
    const attempt = button("Try the brake");
    await board.waitFor();
    await setting(1, /One basket.*high/iu);
    await settled(page, () => button("1 on pan").dragTo(button("0 on pan")));
    await setting(0, /pan is empty.*highest/iu);
    assert.equal(await button("2 on pan").isDisabled(), true);
    assert.doesNotMatch(await status.innerText(), /jams/iu);
    await page.keyboard.press("Escape");
    assert.equal(
      await page.getByRole("button", { name: "Remove a basket" }).count(),
      0,
    );
    await open.press("Enter");
    await settled(page, () => attempt.press("Enter"));
    await setting(0, /empty.*highest.*jams/iu);
    await page.keyboard.press("Escape");
    assert.match(await latest.innerText(), /jams.*high.*too light/iu);
    await operate(page, "Add a basket");
    await operate(page, "Add a basket");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "loading-bay");
    await replay();
    assert.match(await room.innerText(), /Two baskets.*too light/iu);
    await page.setViewportSize({ width: 360, height: 760 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open.tap();
    await setting(2, /Two baskets.*just above/iu);
    assert.doesNotMatch(await status.innerText(), /jams/iu);
    await settled(page, () => button("3 on pan").tap());
    await setting(3, /Three baskets.*level/iu);
    assert.ok(!(await saved()).state.flags.includes("lift-ready"));
    await settled(page, () => button("4 on pan").tap());
    await setting(4, /Four baskets.*below/iu);
    assert.equal(await button("2 on pan").isDisabled(), true);
    await page.keyboard.press("Escape");
    assert.equal(
      await page.getByRole("button", { name: "Add a basket" }).count(),
      0,
    );
    await operate(page, "Try the brake");
    assert.match(await latest.innerText(), /jams.*low.*too heavy/iu);
    await open.press("Enter");
    await setting(4, /Four baskets.*below.*jams/iu);
    await settled(page, () => button("3 on pan").press("Enter"));
    await page.keyboard.press("Escape");
    assert.match(await room.innerText(), /Three baskets.*level/iu);
    assert.equal(
      await page
        .locator('button[data-action="move"][data-target="landing"]:enabled')
        .count(),
      0,
    );
    await open.press("Enter");
    await settled(page, () => attempt.press("Enter"));
    await setting(3, /level.*slides free/iu);
    assert.ok((await saved()).state.flags.includes("lift-ready"));
    assert.equal(await attempt.count(), 0);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1100, height: 850 });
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
    await replay();
    await open.press("Enter");
    await setting(3, /level.*slides free/iu);
    assert.equal(await attempt.count(), 0);
    await page.keyboard.press("Escape");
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
    const bottom = actionButton(page, "examine", "false-bottom");
    assert.equal(await bottom.innerText(), "✓ Examined");
    await inspect(page, "desk");
    assert.match(await latest.innerText(), /false bottom/iu);
    assert.equal(await bottom.innerText(), "Examine");
    await clickAction(page, "take", "savings");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "office");
    const search = page.getByRole("button", {
      name: "Examine False bottom",
      exact: true,
    });
    await settled(page, () => search.click());
    assert.match(await latest.innerText(), /No roll needed/iu);
    assert.equal(await bottom.innerText(), "✓ Examined");
    await clickAction(page, "take", "office-potion");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "move", "mine-entrance");
    await clickAction(page, "long-rest");
    assert.match(await latest.innerText(), /regain/iu);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending-xp").innerText(), /\+25 XP/u);
    assert.match(
      await page.locator("#ending-rewards").innerText(),
      /Potions found.*only on this expedition.*town/iu,
    );
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    await page.reload();
    await page.locator("#sheet-name").waitFor();
    assert.match(await page.locator("#sheet").innerText(), /Purse\s+2 gp/iu);
    assert.doesNotMatch(
      await page.locator("#sheet").innerText(),
      /Potion of Healing/iu,
    );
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
  "the flue bypasses the post after a missed catch and the crowns lead straight to the Hall of Kings",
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
    await inspect(page, "succession-tally");
    assert.match(
      await latest.innerText(),
      /same crooked crown.*Borin Flintpick/isu,
    );
    await clickAction(page, "move", "chasm");
    assert.match(await room.innerText(), /bronze gate.*crown.*nick/iu);
    assert.match(await room.innerText(), /calls the footbridge watch/iu);
    const { open, board, button, status, press, close } = drawbridge(page);
    assert.equal(await open.count(), 1);
    await inspect(page, "winch");
    assert.equal(
      await board
        .locator("summary")
        .filter({ hasText: "Drawbridge winch" })
        .count(),
      1,
    );
    assert.match(
      await status(),
      /left leaf high.*binds the clapper.*right leaf high.*calls the footbridge watch/isu,
    );
    await settled(page, () => button("Left up").dragTo(button("Left down")));
    assert.match(await status(), /left leaf dips.*right leaf high/isu);
    await press("Try the winch");
    assert.match(await status(), /raised leaf strains/iu);
    await close();
    assert.match(await room.innerText(), /Left lever down/iu);
    await studyWinch(page);
    await operate(page, "Lower right lever");
    await open.press("Enter");
    assert.equal(
      await button("Right down").getAttribute("aria-pressed"),
      "true",
    );
    assert.doesNotMatch(await status(), /strains|locks level/iu);
    await press("Try the winch");
    assert.match(await status(), /drawbridge locks level/iu);
    assert.equal(await button("Try the winch").count(), 0);
    await close();
    assert.match(await latest.innerText(), /drawbridge locks level/iu);
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    assert.match(await room.innerText(), /defaced.*nick/isu);
    await clickAction(page, "move", "gallery");
    assert.match(await room.innerText(), /Hall of Kings/iu);
    await clickAction(page, "move", "chasm");
    await clickAction(page, "move", "rope-bridge");
    assert.match(await room.innerText(), /silver/iu);
    await clickAction(page, "move", "chasm");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "landing");
    assert.equal(await page.locator("#leave-controls button").count(), 1);
    await clickAction(page, "move", "loading-bay");
  },
);

function drawbridge(page) {
  const open = page.getByRole("button", { name: "Examine Drawbridge winch" });
  const board = page.getByRole("dialog", { name: "Drawbridge winch" });
  const button = (name) => board.getByRole("button", { name, exact: true });
  return {
    open,
    board,
    button,
    status: () => board.getByRole("status").innerText(),
    press: (name) => settled(page, () => button(name).press("Enter")),
    close: () => page.keyboard.press("Escape"),
  };
}

async function studyWinch(page) {
  const { open, board, close } = drawbridge(page);
  await open.click();
  await board.getByText("Read the mechanism").click();
  assert.match(
    await board.innerText(),
    /two.*leaves.*level.*slack.*bell.*rope.*tight.*clapper.*knot/isu,
  );
  await close();
}

test(
  "the loose clapper calls one warrior to the rope bridge and leaves the winch safe",
  { timeout: 120000 },
  async (t) => {
    const { page, saved, replay } = await startGold(t, await launch(), 0, {
      hasTouch: true,
    });
    const { open, board, button, status, press, close } = drawbridge(page);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    await descendMine(page);
    await followFlue(page);
    await clickAction(page, "move", "chasm");
    assert.match(await room.innerText(), /first-aid/iu);
    await inspect(page, "bridge-tin");
    await clickAction(page, "take", "bridge-potion");
    await page.setViewportSize({ width: 360, height: 760 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await settled(page, () => open.tap());
    await settled(page, () => button("Middle down").tap());
    assert.match(await status(), /Middle lever down.*hangs loose/isu);
    assert.doesNotMatch(await status(), /Footsteps answer|trips the catch/iu);
    assert.ok(!(await saved()).state.flags.includes("watch-called"));
    await close();
    await page.setViewportSize({ width: 1100, height: 850 });
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "chasm");
    await replay();
    await studyWinch(page);
    assert.match(
      await room.innerText(),
      /calls the footbridge watch.*Middle lever down.*clapper hangs loose/isu,
    );
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await open.click();
    await board
      .locator("summary")
      .filter({ hasText: "Drawbridge winch" })
      .click();
    await board.getByRole("img", { name: /stone carving/iu }).waitFor();
    assert.equal(
      await button("Middle down").getAttribute("aria-pressed"),
      "true",
    );
    await press("Try the winch");
    assert.match(await status(), /trips the catch.*Footsteps answer/isu);
    await close();
    assert.match(await latest.innerText(), /Footsteps answer/iu);
    assert.match(await room.innerText(), /footfalls/iu);
    await replay();
    await open.press("Enter");
    assert.match(await status(), /trips the catch.*Fresh boot marks/isu);
    await close();
    await operate(page, "Try the winch");
    assert.doesNotMatch(await latest.innerText(), /Footsteps answer/iu);
    await clickAction(page, "move", "rope-bridge");
    assert.match(
      await page.locator("#foe-cards").innerText(),
      /Goblin Warrior/u,
    );
    assert.equal(await page.locator("#foe-cards [data-combatant]").count(), 1);
    await fight(page);
    await clickAction(page, "move", "chasm");
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await operate(page, "Try the winch");
    assert.doesNotMatch(await room.innerText(), /footfalls/iu);
    await operate(page, "Raise middle lever");
    await open.press("Enter");
    assert.equal(
      await button("Middle up").getAttribute("aria-pressed"),
      "true",
    );
    await press("Left down");
    await press("Right down");
    assert.match(await status(), /Fresh boot marks/iu);
    assert.ok(!(await saved()).state.flags.includes("bridge-down"));
    await press("Try the winch");
    await close();
    await replay();
    assert.equal(await actionButton(page, "operate").count(), 0);
    await open.press("Enter");
    assert.match(await status(), /locks level.*Fresh boot marks/isu);
    assert.equal(await button("Try the winch").count(), 0);
    await close();
    await clickAction(page, "move", "gallery");
    await clickAction(page, "move", "chasm");
    await clickAction(page, "move", "rope-bridge");
    assert.match(await room.innerText(), /silver/iu);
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
    await clickAction(page, "talk", "succession");
    assert.match(await latest.innerText(), /Longnose.*wears it.*wax/isu);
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
    await clickAction(page, "move", "warrens-crossing");
    await crossChasm(page);
    await inspect(page, "panel");
    assert.match(await latest.innerText(), /No roll needed/iu);
    await clickAction(page, "move", "armoury");
    await clickAction(page, "move", "gallery");
    await clickAction(page, "move", "chasm");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "pens");
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.equal(
      await page.locator("#ending-title").innerText(),
      "Back in daylight",
    );
  },
);

async function studyBowls(page) {
  await inspect(page, "bowls");
  await readHandout(
    page,
    /Stained bowls.*Mushroom Farm/u,
    /painted.*goblin/iu,
    /medicine.*dried.*same goblin.*raw.*belly.*underside.*skull.*dark gills.*brewer.*peel.*taste.*white centre/isu,
  );
}

test(
  "the bowls show which part to taste safely, even after returning to the farm",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const latest = page.locator("#log li").last();
    await descendMine(page);
    await followFlue(page);
    assert.match(await page.locator("#room").innerText(), /stained bowls/iu);
    await clickAction(page, "move", "farm");
    assert.match(await page.locator("#room").innerText(), /taste.*poison/iu);
    await studyBowls(page);
    assert.match(await latest.innerText(), /dried.*raw/iu);
    await inspect(page, "drying-rack");
    await clickAction(page, "take", "rack-potion");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "farm");
    assert.match(await page.locator("#room").innerText(), /peel.*safe/iu);
    await inspect(page, "bitter-cap");
    assert.match(await latest.innerText(), /No roll needed/iu);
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
    const potion = actionButton(page, "take", "cap-potion");
    assert.equal(await potion.count(), 0);
    const hp = page.locator("#character-hp");
    const hurt = await hp.textContent();
    await studyBowls(page);
    const cap = actionButton(page, "examine", "bitter-cap");
    assert.equal(await cap.innerText(), "Examine");
    await inspect(page, "bitter-cap");
    assert.match(await latest.innerText(), /No roll needed/iu);
    await clickAction(page, "take", "cap-potion");
    const turns = page.locator("#log li");
    const count = await turns.count();
    await page.getByRole("button", { name: /^Journal \(\d+\)$/u }).click();
    await page
      .getByRole("button", { name: /Stained bowls.*Mushroom Farm/u })
      .click();
    await page.getByRole("dialog", { name: /Stained bowls/u }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Close journal" }).click();
    assert.equal(await turns.count(), count);
    assert.equal(await potion.count(), 0);
    await inspect(page, "bitter-cap");
    assert.doesNotMatch(await latest.innerText(), /No roll needed/iu);
    assert.equal(await potion.count(), 0);
    assert.equal(await hp.textContent(), hurt);
    await inspect(page, "drying-rack");
    await clickAction(page, "take", "rack-potion");
    await clickAction(page, "move", "warrens-crossing");
    await clickAction(page, "move", "landing");
    await clickAction(page, "long-rest");
    assert.match(await latest.innerText(), /regain/iu);
  },
);

test(
  "a runaway cart draws the wages key to the shaft, leaving the tracks clear",
  { timeout: 120000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 1);
    const room = page.locator("#room");
    await clickAction(page, "move", "sorting-shed");
    assert.match(
      await room.innerText(),
      /examining.*cart.*watch.*shaft.*key/iu,
    );
    await inspect(page, "cart-release");
    assert.doesNotMatch(await room.innerText(), /dagger/iu);
    await restart();
    await clickAction(page, "move", "cart-tracks");
    assert.match(await room.innerText(), /dagger/iu);
    assert.equal(await actionButton(page, "sneak", "shaft").count(), 1);
    await clickAction(page, "move", "shaft");
    await fight(page);
    await inspect(page, "track-sentry");
    await clickAction(page, "take", "office-key");
    await clickAction(page, "move", "cart-tracks");
    assert.doesNotMatch(await room.innerText(), /dagger/iu);
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "unlock", "office-lock");
    await clickAction(page, "move", "office");
    await inspect(page, "desk");
    await clickAction(page, "take", "savings");
  },
);

test(
  "the cook's bell calls the sentry off the post but leaves the barracks guarded",
  { timeout: 120000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    await descendMine(page);
    assert.match(
      await room.innerText(),
      /examining.*bell.*sentry.*chance to fight/iu,
    );
    await inspect(page, "dinner-bell");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /wears the crown.*pass it down/isu,
    );
    await restart();
    assert.doesNotMatch(await room.innerText(), /voices/iu);
    await clickAction(page, "move", "guard-post");
    assert.match(await room.innerText(), /strongbox/iu);
    assert.equal(await actionButton(page, "sneak", "barracks").count(), 1);
    await clickAction(page, "move", "warrens-crossing");
    assert.doesNotMatch(await room.innerText(), /voices/iu);
  },
);

test(
  "the cart cannot move a watchman already encountered by sneaking",
  { timeout: 120000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    const room = page.locator("#room");
    await clickAction(page, "move", "sorting-shed");
    await clickAction(page, "sneak", "cart-tracks");
    assert.match(await room.innerText(), /Hasn't seen you/iu);
    await clickAction(page, "move", "sorting-shed");
    assert.match(await room.innerText(), /cart.*before.*Cart Tracks/iu);
    await inspect(page, "cart-release");
    assert.match(await room.innerText(), /dagger/iu);
    await clickAction(page, "move", "cart-tracks");
    await fight(page);
    await inspect(page, "track-sentry");
    await clickAction(page, "take", "office-key");
  },
);

const procession = /Carved procession.*Hall of Kings/u;
const wrongSeal =
  /bolt scrapes.*doors stay shut.*line of gold.*each disc.*figure above.*Left disc: hammer\. Centre disc: crown\. Right disc: hammer\./su;

async function readProcession(page) {
  await readHandout(
    page,
    procession,
    /stone relief/iu,
    /At the royal seal, give each figure its emblem\..*left.*smith.*hammer.*centre.*miner.*pick.*right.*ruler.*crown/isu,
  );
}

test(
  "a Fighter can recall the procession at the doors, correct a wrong seal after restart and win without taking treasure",
  { timeout: 180000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 0);
    const progress = () => page.locator("#objectives").innerText();
    await reachGallery(page);
    await inspect(page, "procession");
    await readProcession(page);
    assert.match(
      await page.locator("#log li").last().innerText(),
      /royal seal.*smith.*hammer.*miner.*pick.*ruler.*crown/isu,
    );
    await takeStair(page);
    const room = page.locator("#room");
    assert.match(await room.innerText(), /Give each figure its emblem/u);
    assert.equal(
      await actionButton(page, "move", "throne")
        .and(page.locator(":enabled"))
        .count(),
      0,
    );
    await operate(page, "Turn left disc back to hammer");
    const partialSeal =
      /Left disc: hammer\. Centre disc: crown\. Right disc: hammer\./u;
    assert.match(await room.innerText(), partialSeal);
    const turns = page.locator("#log li");
    const count = await turns.count();
    await page
      .getByRole("button", { name: /^Journal \(\d+\)$/u })
      .press("Enter");
    const entry = page.getByRole("button", { name: procession });
    await entry.press("Enter");
    await readProcession(page);
    assert.ok(
      await entry.evaluate((button) => document.activeElement === button),
    );
    await page.keyboard.press("Escape");
    assert.equal(await turns.count(), count);
    assert.match(await room.innerText(), partialSeal);
    await operate(page, "Press the seal");
    assert.match(await turns.last().innerText(), wrongSeal);
    await restart();
    assert.match(await room.innerText(), wrongSeal);
    await correctSeal(page);
    assert.match(
      await room.innerText(),
      /oversized crown.*fine blade.*loose rug.*Grubnak/su,
    );
    await clickAction(page, "move", "throne");
    assert.match(
      await page.locator("#foe-cards").innerText(),
      /King Grubnak the Magnificent/u,
    );
    assert.equal(await progress(), "Objectives in progress");
    await fight(page);
    const partial = "Objectives 1 of 2 (Grubnak defeated)";
    assert.equal(await progress(), partial);
    assert.doesNotMatch(
      await page.locator("#log li").last().innerText(),
      /The way to the Treasury is open/iu,
    );
    const treasury = room.locator("li").filter({ hasText: "Treasury lock" });
    assert.match(await treasury.innerText(), /Treasury lock: shut/iu);
    assert.doesNotMatch(await treasury.innerText(), /The way is open now/iu);
    assert.equal(
      await actionButton(page, "unlock").and(page.locator(":enabled")).count(),
      0,
    );
    await inspect(page, "grubnak");
    await clickAction(page, "take", "royal-key");
    await clickAction(page, "unlock", "treasury-lock");
    assert.match(await treasury.innerText(), /Treasury lock: open/iu);
    assert.match(await treasury.innerText(), /The way is open now/iu);
    await restart();
    assert.equal(await progress(), partial);
    await clickAction(page, "move", "treasury");
    const complete = "Objectives 2 of 2 (Grubnak defeated, Treasury reached)";
    assert.equal(await progress(), complete);
    await restart();
    assert.equal(await progress(), complete);
    await inspect(page, "chest");
    assert.equal(await actionButton(page, "take", "caravan-gold").count(), 1);
    await clickAction(page, "move", "service-exit");
    await page.locator("#leave-controls button").click();
    assert.equal(await page.locator("#leave-warning").isVisible(), false);
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending-xp").innerText(), /\+300 XP/u);
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    assert.match(
      await page.locator("#sheet").innerText(),
      /Level 2 Fighter.*350 XP/u,
    );
  },
);

test(
  "an explorer can find the armoury alone, brave the crypt and bring home the tomb and royal treasures",
  { timeout: 180000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 8);
    await reachGallery(page);
    const room = page.locator("#room");
    const latest = page.locator("#log li").last();
    assert.match(await room.innerText(), /scimitar/iu);
    const armoury = page.locator('#map-canvas [aria-label*="Armoury"]');
    assert.equal(await armoury.count(), 0);
    await inspect(page, "panel", "investigation");
    assert.equal(await armoury.count(), 0);
    await inspect(page, "scratches");
    assert.match(await latest.innerText(), /stepped seam/iu);
    await inspect(page, "panel");
    assert.match(await latest.innerText(), /No roll needed/u);
    await clickAction(page, "move", "armoury");
    await inspect(page, "stand");
    await clickAction(page, "take", "mail");
    await clickAction(page, "move", "gallery");
    await clickAction(page, "move", "pillars");
    await fight(page);
    await inspect(page, "broken-barricade");
    assert.match(await latest.innerText(), /dead/iu);
    await clickAction(page, "move", "crypt");
    assert.match(await room.innerText(), /rattle/iu);
    await inspect(page, "effigy");
    await readHandout(
      page,
      /Knight.s effigy.*Barricaded Crypt/u,
      /stone knight.*casket/iu,
      /points.*west.*closed casket.*three mountain peaks.*“For a lifetime in the service of the throne, an agate to carry into the dark\.”/isu,
    );
    const inventory = page.locator("#inventory");
    assert.doesNotMatch(await inventory.innerText(), /agate/iu);
    assert.match(await room.innerText(), /rattle/iu);
    await clickAction(page, "move", "tomb");
    assert.match(await page.locator("#foe-cards").innerText(), /Skeleton/iu);
    await fight(page);
    assert.match(await room.innerText(), /three mountain peaks/iu);
    assert.equal(await actionButton(page, "take", "agate").count(), 0);
    await inspect(page, "casket");
    assert.match(await latest.innerText(), /lid slides aside/iu);
    await clickAction(page, "take", "agate");
    assert.match(await inventory.innerText(), /agate/iu);
    await clickAction(page, "move", "crypt");
    assert.doesNotMatch(await room.innerText(), /rattle/iu);
    await clickAction(page, "move", "pillars");
    await clickAction(page, "move", "gallery");
    assert.doesNotMatch(await room.innerText(), /scimitar/iu);
    await clickAction(page, "long-rest");
    await clickAction(page, "move", "pillars");
    await clickAction(page, "move", "royal-doors");
    await inspect(page, "seal-tin");
    await clickAction(page, "take", "seal-potion");
    await openDoors(page);
    await clickAction(page, "move", "throne");
    await fight(page);
    await takeHoard(page);
    await restart();
    await clickAction(page, "move", "service-exit");
    await page.locator("#leave-controls button").click();
    await settle(page);
    const sheet = await page.locator("#sheet").innerText();
    assert.match(sheet, /450 XP[\s\S]*Purse\s+15 gp/iu);
    for (const find of [
      /agate/iu,
      /crown/iu,
      /turquoise/iu,
      /drinking horn/iu,
      /chain shirt/iu,
    ]) {
      assert.match(sheet, find);
    }
  },
);

test(
  "the king keeps the lock through flight and the loose rug stays spent on return",
  { timeout: 180000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 7);
    await reachGallery(page);
    await takeStair(page);
    await inspect(page, "seal");
    await page
      .getByRole("dialog", { name: "Royal seal" })
      .getByRole("button", { name: "Close", exact: true })
      .click();
    await openDoors(page);
    await page.getByRole("button", { name: "Examine Royal seal" }).click();
    const solved = page
      .getByRole("dialog", { name: "Royal seal" })
      .getByRole("status");
    assert.match(await solved.innerText(), /bolt draws back/iu);
    assert.doesNotMatch(await solved.innerText(), /gold links/iu);
    await page.keyboard.press("Escape");
    await clickAction(page, "move", "throne");
    const rug = actionButton(page, "use-feature", "grubnak");
    assert.equal(await rug.count(), 2);
    await settled(page, () =>
      rug.and(page.locator('[data-approach="athletics"]')).click(),
    );
    await clickAction(page, "end-turn");
    await clickAction(page, "flee", "royal-doors");
    await restart();
    assert.equal(await actionButton(page, "operate").count(), 0);
    await clickAction(page, "move", "throne");
    assert.match(await page.locator("#foe-cards").innerText(), /Grubnak/u);
    assert.equal(await rug.and(page.locator(":enabled")).count(), 0);
    await fight(page);
    await inspect(page, "grubnak");
    await clickAction(page, "take", "royal-key");
    await clickAction(page, "unlock", "treasury-lock");
  },
);

async function returnToGallery(page) {
  await clickAction(page, "move", "royal-doors");
  await clickAction(page, "move", "gallery");
  await page.locator("#leave-controls button").click();
}

for (const takeGold of [false, true]) {
  test(
    takeGold
      ? "taking caravan gold breaks the proof even after stamping"
      : "a crown impression and intact pockets stop the next king",
    { timeout: 180000 },
    async (t) => {
      const { page, restart } = await startGold(t, await launch(), 1, {
        extra: [goblinBand],
      });
      const room = page.locator("#room");
      await defeatKing(page);
      await inspect(page, "throne-back");
      await clickAction(page, "take", "crown");
      await enterTreasury(page);
      assert.match(
        await room.innerText(),
        /Taking the caravan gold breaks the seals/iu,
      );
      await inspect(page, "chest");
      await clickAction(page, "use-on", "chest");
      await restart();
      assert.match(await room.innerText(), /imprint.*break the proof/isu);
      assert.ok(await actionButton(page, "use-on", "chest").isDisabled());
      if (takeGold) {
        await clickAction(page, "take", "caravan-gold");
        assert.match(await room.innerText(), /pockets have been slit/iu);
        assert.equal(await actionButton(page, "use-on", "chest").count(), 0);
      }
      await clickAction(page, "move", "service-exit");
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor();
      assert.equal(
        await page.locator("#ending-title").innerText(),
        takeGold ? "A disputed claim" : "The last king",
      );
      assert.match(await page.locator("#ending-xp").innerText(), /\+300 XP/u);
      await page.locator("#ending-next").click();
      await page.locator("#sheet-name").waitFor();
      assert.match(
        await page.locator("#sheet-purse").innerText(),
        takeGold ? /^15 gp$/u : /^No coin yet/u,
      );
      assert.match(
        await page.locator("#sheet").innerText(),
        /350 XP.*crown/isu,
      );
    },
  );
}

test(
  "retreat with the crown, sell it and return for the key, a single find and the outstanding victory award",
  { timeout: 240000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 1, {
      extra: [goblinBand],
    });
    const sheet = page.locator("#sheet");
    await defeatKing(page);
    await inspect(page, "throne-back");
    await clickAction(page, "take", "crown");
    await inspect(page, "grubnak");
    await clickAction(page, "take", "royal-key");
    await returnToGallery(page);
    assert.match(
      await page.locator("#leave-warning").innerText(),
      /Objective not met/u,
    );
    await settle(page);
    assert.match(await sheet.innerText(), /\b50 XP\b/u);
    const offers = page.locator("#adventure-choices");
    assert.match(
      await offers.innerText(),
      /Recommended next.*Goblin King's Gold/su,
    );
    assert.doesNotMatch(await offers.innerText(), /Objective credited/u);
    const next = page.getByRole("button", { name: "Start The Goblin Band" });
    assert.match(
      await next.evaluate((button) =>
        button.ariaDescribedByElements.map((node) => node.innerText).join(" "),
      ),
      /below.*level 2/iu,
    );
    assert.ok(await next.isEnabled());
    await page.locator("#visit-town").click();
    await inspectOffer(page, "trade:goblin-kings-gold/crown");
    assert.match(await page.locator("#market-preview").innerText(), /25 gp/u);
    await page.locator("#market-confirm").click();
    await page.getByRole("button", { name: /Confirm sale/ }).click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Grubnak" })
      .waitFor();
    await leaveTown(page);
    await page.reload();
    await page.locator("#sheet-name").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "25 gp");
    for (const visit of [2, 3]) {
      await startAdventure(page, "goblin-kings-gold");
      await defeatKing(page);
      await inspect(page, "throne-back");
      assert.equal(await actionButton(page, "take", "crown").count(), 0);
      await enterTreasury(page);
      await inspect(page, "chest");
      assert.equal(await actionButton(page, "use-on", "chest").count(), 0);
      if (visit === 2) {
        await clickAction(page, "take", "caravan-gold");
        await restart();
      } else {
        assert.equal(
          await actionButton(page, "take", "caravan-gold").count(),
          0,
        );
        await inspect(page, "drinking-stand");
        assert.equal(await actionButton(page, "take", "horn").count(), 1);
      }
      await clickAction(page, "move", "throne");
      await returnToGallery(page);
      assert.equal(await page.locator("#leave-warning").isVisible(), false);
      await page.locator("#confirm-leave").click();
      const ending = page.locator("#ending");
      await ending.waitFor();
      assert.match(
        await ending.innerText(),
        visit === 2 ? /A disputed claim/u : /The fall of Grubnak/u,
      );
      assert.match(
        await ending.innerText(),
        /Recommended next.*The Goblin Band.*Level 2.*Medium.*goblin band.*mill/su,
      );
      if (visit === 3) {
        assert.doesNotMatch(
          await ending.innerText(),
          /already has everything/u,
        );
      }
      await ending
        .getByRole("button", { name: "Review The Goblin Band" })
        .press("Enter");
      await page.locator(".start-adventure:focus").waitFor();
      assert.ok(
        await next.evaluate((button) => button === document.activeElement),
      );
      await page.reload();
      await page.locator("#sheet-name").waitFor();
      assert.match(await sheet.innerText(), /350 XP[\s\S]*Purse\s+40 gp/iu);
      assert.match(await offers.innerText(), /Objective credited/u);
      assert.doesNotMatch(await offers.innerText(), /below.*level 2/iu);
    }
    await startAdventure(page, goblinBand.id);
    assert.match(await page.locator("#room").innerText(), /Mill Storeroom/u);
  },
);

test(
  "a failed stair search and a wrong seal are recoverable, but stealth alone cannot open the treasury",
  { timeout: 180000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 0, {
      hasTouch: true,
    });
    await reachGallery(page);
    const latest = page.locator("#log li").last();
    await inspect(page, "stair-pin", "investigation");
    assert.equal(await actionButton(page, "move", "royal-doors").count(), 0);
    assert.match(await latest.innerText(), /none of them gives/iu);
    await takeStair(page);
    // The procession was never examined. The doors must stand on their own.
    const seal = page.locator("#room li").filter({ hasText: "Press the seal" });
    async function readSeal() {
      const text = await seal.innerText();
      assert.match(text, /left disc.*smith.*anvil/iu);
      assert.match(text, /centre disc.*miner.*stone/iu);
      assert.match(text, /right disc.*ruler.*throne/iu);
      assert.match(text, /Give each figure its emblem/u);
      return text;
    }
    assert.match(
      await readSeal(),
      /Left disc: pick. Centre disc: crown. Right disc: hammer./u,
    );
    await operate(page, "Turn left disc back to hammer");
    async function studySeal() {
      await openSeal.click();
      await panel.getByText("Read the mechanism").click();
      assert.match(
        await panel.innerText(),
        /Give each figure its emblem\..*left.*smith.*hammer.*centre.*miner.*pick.*right.*ruler.*crown/isu,
      );
      await page.keyboard.press("Escape");
    }
    const openSeal = page.getByRole("button", { name: "Examine Royal seal" });
    assert.equal(await openSeal.count(), 1);
    await inspect(page, "seal");
    const panel = page.getByRole("dialog", { name: "Royal seal" });
    const status = panel.getByRole("status");
    const press = (name) =>
      settled(page, () =>
        panel.getByRole("button", { name, exact: true }).press("Enter"),
      );
    const wrongArrangement =
      /Left disc: hammer\. Centre disc: crown\. Right disc: hammer\./u;
    assert.match(await status.innerText(), wrongArrangement);
    await press("Turn right disc back to crown");
    assert.match(
      await status.innerText(),
      /Left disc: hammer\. Centre disc: crown\. Right disc: crown\./u,
    );
    await press("Turn right disc forward to hammer");
    await press("Turn centre disc forward to hammer");
    assert.match(
      await status.innerText(),
      /Left disc: hammer\. Centre disc: hammer\. Right disc: hammer\./u,
    );
    await press("Turn centre disc back to crown");
    assert.match(await status.innerText(), wrongArrangement);
    assert.doesNotMatch(
      await panel.innerText(),
      /gold links|bolt scrapes|bolt draws/iu,
    );
    await page.keyboard.press("Escape");
    assert.match(await readSeal(), wrongArrangement);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openSeal.click();
    assert.ok(
      await panel.evaluate((node) => node.scrollWidth <= node.clientWidth),
    );
    for (const name of [
      "Turn left disc back to crown",
      "Turn left disc forward to hammer",
    ]) {
      await settled(page, () => panel.getByRole("button", { name }).tap());
    }
    await settled(page, () =>
      panel.getByRole("button", { name: "Press the seal" }).tap(),
    );
    assert.match(await status.innerText(), /bolt scrapes.*line of gold/iu);
    assert.match(await status.innerText(), wrongArrangement);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1100, height: 850 });
    assert.match(await latest.innerText(), wrongSeal);
    assert.match(await readSeal(), wrongSeal);
    await clickAction(page, "move", "gallery");
    await clickAction(page, "move", "royal-doors");
    assert.match(await readSeal(), wrongSeal);
    await restart();
    assert.match(await readSeal(), wrongSeal);
    await operate(page, "Turn centre disc back to pick");
    await studySeal();
    assert.match(
      await readSeal(),
      /Left disc: hammer\. Centre disc: pick\. Right disc: hammer\./u,
    );
    await restart();
    await openSeal.press("Enter");
    assert.match(await status.innerText(), /gold links/iu);
    await press("Turn right disc back to crown");
    assert.match(
      await status.innerText(),
      /Left disc: hammer\. Centre disc: pick\. Right disc: crown\./u,
    );
    assert.match(await status.innerText(), /gold links/iu);
    assert.ok(
      await panel.getByRole("img", { name: "Bolt engaged" }).isVisible(),
    );
    await press("Press the seal");
    assert.match(await status.innerText(), /bolt draws back/iu);
    assert.ok(
      await panel.getByRole("img", { name: "Bolt withdrawn" }).isVisible(),
    );
    assert.ok(
      await panel.getByRole("button", { name: "Press the seal" }).isHidden(),
    );
    await page.keyboard.press("Escape");
    await restart();
    await openSeal.click();
    assert.match(await status.innerText(), /bolt draws back/iu);
    assert.match(await status.innerText(), /gold links/iu);
    await page.keyboard.press("Escape");
    await clickAction(page, "sneak", "throne");
    assert.match(await page.locator("#room").innerText(), /Hasn't seen you/u);
    for (const [act, id] of [
      ["move", "treasury"],
      ["examine", "grubnak"],
      ["examine", "throne-back"],
      ["unlock", "treasury-lock"],
    ]) {
      assert.equal(
        await actionButton(page, act, id).and(page.locator(":enabled")).count(),
        0,
      );
    }
    await clickAction(page, "move", "royal-doors");
    await clickAction(page, "move", "gallery");
    await page.locator("#leave-controls button").click();
    assert.match(
      await page.locator("#leave-warning").innerText(),
      /Objective not met/u,
    );
    await settle(page);
    assert.match(await page.locator("#sheet").innerText(), /\b0 XP\b/u);
  },
);

test(
  "abandoning a visit after reaching the gold forfeits the finds and awards",
  { timeout: 180000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    await defeatKing(page);
    await enterTreasury(page);
    await inspect(page, "chest");
    await clickAction(page, "take", "caravan-gold");
    await abandonVisit(page);
    assert.match(
      await page.locator("#sheet").innerText(),
      /\b0 XP\b[\s\S]*Purse\s+No coin yet/iu,
    );
  },
);

test(
  "defeat at the tomb forfeits the earlier guard award",
  { timeout: 180000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0);
    await reachGallery(page);
    await inspect(page, "panel", "investigation");
    await clickAction(page, "move", "pillars");
    await fight(page);
    await clickAction(page, "move", "crypt");
    await clickAction(page, "move", "tomb");
    await fight(page);
    await page.locator("#ending").waitFor();
    assert.equal(
      await page.locator("#ending-title").innerText(),
      "Lost in the mine",
    );
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    assert.match(await page.locator("#sheet").innerText(), /\b0 XP\b/u);
  },
);
