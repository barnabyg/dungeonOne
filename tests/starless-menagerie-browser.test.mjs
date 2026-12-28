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

const menagerie = await loadFifthAdventure(
  "adventures/5e/starless-menagerie.json",
);
const evidence = {
  cage: /REED.*left.*THORN.*right.*three talons.*OWLBEAR.*four-toed.*WOLF/su,
  coat: /boot.*spindle.*square end.*LODGE.*ladder.*folded/su,
  trails:
    /bottom left.*upper right.*bottom right.*upper left.*paw.*talon.*groove.*pad/su,
  plan: /SCREEN THE LAST RETURN\..*REED.*THORN.*OWLBEAR.*WOLF.*paw.*groove.*HEAD.*split.*FOOT.*wire.*gong/su,
  setting:
    /constellation.*two rows.*high on the left.*low on the right.*THEY BOTH CAUGHT IT\./isu,
};

async function journey(t, mode) {
  const { page, libraryPath, click, walk, press, room, open, resume, read } =
    await handoutJourney(t, mode, { seed: 1, evidence });
  await copyFile("tests/fixtures/libraries/level-5-ada.json", libraryPath);
  async function depart() {
    await walk("den", "arc", "lodge", "drain");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), /A second sky/u);
    assert.match(
      await page.locator("#ending").innerText(),
      /The Last Furnace \(Medium\) or The Starless Menagerie \(Medium\).*either order/su,
    );
    await page.locator("#ending-next").click();
    await page.locator("#sheet-name").waitFor();
    return JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
  }
  await open();
  await page.locator("#characters .open-character").click();
  assert.deepEqual(
    await page
      .locator("#sheet-adventures .recommended .start-adventure")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.dataset.adventure),
      ),
    ["last-furnace", "starless-menagerie"],
  );
  await startAdventure(page, menagerie.id);
  await walk("canopy", "rail");
  await read("cage");
  await walk("boot");
  await read("coat");
  await walk("rail", "cast");
  await read("trails");
  await walk("tracks");
  await read("plan");
  const opener = page.getByRole("button", { name: "Examine Spare screen" });
  await opener.press("Enter");
  const panel = page.getByRole("dialog", { name: "Spare screen" });
  if (mode === "blocked" || mode === "invalid") {
    await panel.getByText(/Picture unavailable/u).waitFor();
  } else {
    await panel.getByText("Read the mechanism").press("Enter");
  }
  assert.match(await panel.innerText(), evidence.plan);
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    (button) => button === document.activeElement,
    await opener.elementHandle(),
  );
  assert.match(await room.innerText(), /gong.*hunter.*armoury/isu);
  await press("Slide to Reed");
  await press("Test the screen");
  assert.match(
    await page.locator("#log li").last().innerText(),
    /split socket/u,
  );
  await walk("cast");
  await resume();
  const count = await page.locator("#log li").count();
  await page
    .getByRole("button", { name: "Journal", exact: true })
    .press("Enter");
  await page.getByRole("button", { name: /Gate plan/u }).press("Enter");
  await read("plan", true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#log li").count(), count);
  await walk("tracks");
  assert.match(await room.innerText(), /Screen at Reed.*Brace at Head/su);
  await press("Lower to Foot");
  async function toLodge() {
    await press("Test the screen");
    await walk("stair", "landing", "bed", "lodge");
  }
  async function enterNest() {
    await walk("arc", "den");
    await fight(page);
    assert.equal(await actionButton(page, "move", "nest").count(), 1);
    await walk("nest");
  }
  await toLodge();
  await walk("drain");
  await page.locator("#leave-controls button").click();
  assert.ok(await page.locator("#leave-warning").isVisible());
  await page.locator("#cancel-leave").click();
  await walk("lodge");
  await enterNest();
  await read("setting");
  await click("examine", "till");
  await click("take", "receipts");
  const history = await page.locator("#log li").allInnerTexts();
  const first = await depart();
  assert.equal(first.purse, 45000);
  assert.equal(first.level, 5);
  assert.equal(first.xp, 6750);
  if (mode === "visible") {
    await startAdventure(page, menagerie.id);
    await walk("canopy", "rail", "cast", "tracks");
    await press("Lower to Foot");
    await press("Slide to Reed");
    await toLodge();
    await enterNest();
    await click("examine", "till");
    assert.equal(await actionButton(page, "take", "receipts").count(), 0);
    await read("setting");
    await click("take", "sapphire");
    const second = await depart();
    assert.equal(second.xp, first.xp);
    assert.deepEqual(second.xpAwards, first.xpAwards);
    assert.equal(second.purse, first.purse);
    assert.deepEqual(
      second.treasure.map((t) => t.name),
      ["Star sapphire"],
    );
  }
  return { history, first };
}
test(
  "the five illustrations survive restart and give the same journey when ignored, blocked or unreadable",
  { timeout: 720000 },
  (t) => compareHandouts(t, journey),
);

test(
  "the detour and safe retreat take 22 moves, then the saved crank stops the show",
  { timeout: 480000 },
  async (t) => {
    const { page, libraryPath, walk, click, open, press, room, resume } =
      await handoutJourney(t, "ignored", { seed: 1, evidence });
    await copyFile("tests/fixtures/libraries/level-5-ada.json", libraryPath);
    await open();
    await page.locator("#characters .open-character").click();
    await startAdventure(page, menagerie.id);
    const approach = [
      "canopy",
      "rail",
      "boot",
      "rail",
      "cast",
      "antler",
      "cast",
      "tracks",
    ];
    const descent = ["stair", "landing", "bed", "lodge", "arc"];
    const retreat = [
      "lodge",
      "bed",
      "landing",
      "stair",
      "tracks",
      "cast",
      "rail",
      "canopy",
      "turnstile",
    ];
    await walk(...approach);
    await press("Slide to Reed");
    await press("Lower to Foot");
    await press("Test the screen");
    await walk(...descent);
    assert.match(await page.locator("#log").innerText(), /no winch/u);
    assert.match(await room.innerText(), /silk.*smaller Wolf/su);
    await walk(...retreat);
    const { transitions } = await sessionFile(dirname(libraryPath));
    assert.equal(
      transitions.filter(({ action }) => action.type === "move").length,
      22,
    );
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isVisible());
    await page.locator("#cancel-leave").click();
    await walk("canopy", "rail", "boot");
    await click("examine", "catch");
    await click("take", "crank");
    await walk("rail", "cast", "tracks", "stair", "landing", "bed");
    assert.match(await room.innerText(), /Two sizes.*silk/su);
    await walk("lodge", "arc", "den");
    await fight(page);
    await walk("nest");
    await click("use-on", "brake");
    await resume();
    assert.match(await room.innerText(), /motionless/u);
    await walk("den", "arc", "lodge", "drain");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(
      await page.locator("#ending").innerText(),
      /The last performance/u,
    );
  },
);

for (const disturbed of [false, true]) {
  test(
    "the spare screen restores both bounded sliders and opens the stair " +
      (disturbed
        ? "with a single hunter after two tests at Thorn"
        : "without summoning a hunter"),
    { timeout: 360000 },
    async (t) => {
      const { page, libraryPath, walk, open, press, room, resume } =
        await handoutJourney(t, "ignored", { seed: 1, evidence });
      await copyFile("tests/fixtures/libraries/level-5-ada.json", libraryPath);
      await open();
      await page.locator("#characters .open-character").click();
      await startAdventure(page, menagerie.id);
      await walk("canopy", "rail", "cast", "tracks");
      const show = page.getByRole("button", { name: "Examine Spare screen" });
      assert.ok(await show.isVisible());
      await show.press("Enter");
      const panel = page.getByRole("dialog", { name: "Spare screen" });
      const status = panel.getByRole("status");
      assert.match(
        await status.innerText(),
        /Screen at Thorn.*Brace at Head.*gong.*hunter/su,
      );
      assert.doesNotMatch(
        await panel.textContent(),
        /OWLBEAR|WOLF|great clang|latch drops/u,
      );
      const button = (name) => panel.getByRole("button", { name, exact: true });
      const saved = () => sessionFile(dirname(libraryPath));
      const before = await saved();
      const thorn = button("Thorn");
      const reed = button("Reed");
      const head = button("Head");
      const foot = button("Foot");
      assert.ok(
        await panel
          .getByRole("img", {
            name: /wire.*split Head socket.*unbroken Foot channel/isu,
          })
          .isVisible(),
      );
      // The ends neither wrap nor accept a drop on the other axis.
      await thorn.tap();
      await head.dragTo(reed);
      assert.deepEqual(await saved(), before);
      await settled(page, () => thorn.dragTo(reed));
      assert.equal(await reed.getAttribute("aria-pressed"), "true");
      assert.equal(await head.getAttribute("aria-pressed"), "true");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 390, height: 780 });
      await settled(page, () => foot.tap());
      const after = await saved();
      assert.equal(after.transitions.length, before.transitions.length + 2);
      assert.deepEqual(after.state.flags, before.state.flags);
      assert.match(await status.innerText(), /Screen at Reed.*Brace at Foot/su);
      await foot.tap();
      await reed.dragTo(button("Test the screen"));
      assert.deepEqual(await saved(), after);
      await page.keyboard.press("Escape");
      await walk("cast");
      const replay = await saved();
      await resume();
      const resumed = await saved();
      assert.deepEqual(resumed.state, replay.state);
      assert.deepEqual(resumed.random, replay.random);
      await walk("tracks");
      assert.match(await room.innerText(), /Screen at Reed.*Brace at Foot/su);
      await press("Raise to Head");
      await show.press("Enter");
      assert.equal(await head.getAttribute("aria-pressed"), "true");
      assert.equal(await reed.getAttribute("aria-pressed"), "true");
      const attempt = button("Test the screen");
      const testScreen = () => settled(page, () => attempt.press("Enter"));
      await testScreen();
      assert.match(
        await status.innerText(),
        /Reed.*Head.*slips through the split socket/su,
      );
      if (disturbed) {
        await press("Thorn");
        await testScreen();
        assert.match(
          await status.innerText(),
          /wire hums.*great clang.*hunter/su,
        );
        await testScreen();
        assert.doesNotMatch(await status.innerText(), /great clang/u);
        assert.equal(
          (await page.locator("#log").innerText()).match(/great clang/gu)
            ?.length,
          1,
        );
        await resume();
        await show.press("Enter");
        assert.match(await status.innerText(), /Thorn.*Head.*cracked/isu);
        await press("Reed");
      }
      await press("Foot");
      await testScreen();
      assert.match(
        await status.innerText(),
        /latch drops.*releasing the stair/su,
      );
      assert.ok(await attempt.isHidden());
      await page.keyboard.press("Escape");
      await walk("stair");
      await resume();
      await walk("tracks");
      assert.equal(
        await room.getByRole("button", { name: "Test the screen" }).count(),
        0,
      );
      await walk("stair", "tracks", "cast", "antler", "rack");
      assert.match(await room.innerText(), /Armoury/u);
      assert.equal(
        await page
          .locator("#foe-cards")
          .getByText(/Bugbear Warrior/u)
          .count(),
        disturbed ? 1 : 0,
      );
    },
  );
}
