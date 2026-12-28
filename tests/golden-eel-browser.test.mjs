import {
  compareHandouts,
  handoutJourney,
} from "./fixtures/handout-journey.mjs";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { sessionFile } from "./fixtures/save-files.mjs";
import { dirname, join } from "node:path";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { libraryAt } from "../dist/test-fighter-5e.js";
import { launch } from "./fixtures/session-layout.mjs";
import {
  actionButton,
  settled,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

const wreck = await loadFifthAdventure("adventures/5e/golden-eel.json");
const evidence = {
  stamp:
    /four brass studs.*CABIN.*upper left.*feet down.*beak right.*V nick.*left wing tip/isu,
  bank: /left.*four brass studs.*CABIN.*upper left.*feet down.*beak right.*V nick.*left wing tip.*right.*four identical sockets.*feet up.*beak left.*nick on the right.*upper pair.*gong/su,
  case: /gull flies to the right.*cliff.*V nick.*left wing tip.*pine.*mooring.*Beneath the tree.*HOME/su,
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
  const before = libraryAt(2);
  const owner = before.characters[0];
  owner.ferryCharter = "paid";
  owner.sheet.finds = ["bell-twice/coin-pouch"];
  owner.sheet.xpAwards = ["bell-twice/encounter/barrow-goblin"];
  await writeFile(libraryPath, JSON.stringify(before));
  async function depart(rescue = false) {
    if (rescue) {
      await click("take", "tracing");
      await walk(
        "cabin",
        "hammocks",
        "run",
        "hold",
        "lockers",
        "rib",
        "keel",
        "mooring",
      );
      await click("use-on", "board");
    } else {
      await walk("cabin", "hammocks", "port");
    }
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(
      await page.locator("#ending").innerText(),
      rescue ? /The way home/u : /Home waters/u,
    );
    await page.locator("#ending-next").click();
    await button("Cross free · " + wreck.title).waitFor();
    const data = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.equal(data.characters[0].ferryCharter, owner.ferryCharter);
    return data.characters[0].sheet;
  }
  async function reach() {
    await operate("Press the stud");
    await walk("hold", "run", "hammocks", "cabin");
    await fight(page);
    await walk("chest");
  }
  await open();
  await page.locator("#characters .open-character").click();
  await button("Cross free · " + wreck.title).waitFor();
  await startAdventure(page, wreck.id);
  assert.match(await room.innerText(), /pine.*anchor/su);
  await page.locator("#leave-controls button").click();
  await page.locator("#leave-warning").waitFor();
  await page.locator("#cancel-leave").click();
  await walk("keel", "rib");
  await read("stamp");
  await walk("lockers");
  assert.match(await room.innerText(), /CABIN.*upper left.*gong.*Bandit/su);
  const roomStud = room.getByRole("button", { name: "Press the stud" });
  assert.ok(await roomStud.isHidden());
  await room.getByText("Text controls", { exact: true }).click();
  assert.ok(await roomStud.isVisible());
  await room.getByText("Text controls", { exact: true }).click();
  await click("examine", "bank");
  const launchPanel = button("Examine Inverted lockers");
  const panel = page.getByRole("dialog", { name: "Inverted lockers" });
  const result = panel.getByRole("status");
  const beforeAim = await page.locator("#log li").count();
  await panel.waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await roomStud.isHidden());
  assert.equal(await launchPanel.count(), 1);
  await launchPanel.press("Enter");
  await button("Turn stamp right").press("Enter");
  assert.match(await panel.innerText(), /90° clockwise/u);
  assert.match(await panel.innerText(), /upper stud.*Bandit/su);
  assert.equal(await page.locator("#log li").count(), beforeAim);
  const upperLeft = button("Aim at Upper left");
  const upperRight = button("Aim at Upper right");
  if (mode === "visible") {
    const stamp = panel.getByRole("img", { name: "Shipwright’s stamp" });
    assert.ok(await stamp.isVisible());
    const { x, y, width } = await stamp.boundingBox();
    await page.mouse.move(x + width * 0.8, y + width * 0.5);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.5, y + width * 0.8, { steps: 8 });
    await page.mouse.up();
    assert.match(await panel.innerText(), /180° clockwise/u);
    await upperLeft.dragTo(stamp);
    assert.equal(await upperLeft.getAttribute("aria-pressed"), "true");
    await settled(page, () => upperLeft.dragTo(upperRight));
  } else if (mode === "blocked") {
    await panel.getByText(/Picture unavailable/u).waitFor();
    await settled(page, () => upperRight.tap());
  } else {
    await operate("Aim at Upper right");
  }
  assert.equal(await page.locator("#log li").count(), beforeAim + 1);
  assert.match(await result.innerText(), /Upper right/u);
  assert.doesNotMatch(await result.innerText(), /dent/u);
  const pressStud = () =>
    settled(page, () =>
      panel.getByRole("button", { name: "Press the stud" }).press("Enter"),
    );
  await pressStud();
  assert.match(await result.innerText(), /dent/u);
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    (el) => el === document.activeElement,
    await launchPanel.elementHandle(),
  );
  assert.match(
    await page.locator("#log li").last().innerText(),
    /dents the gong/u,
  );
  await walk("rib");
  await resume();
  const count = await page.locator("#log li").count();
  await button("Journal").press("Enter");
  await page.getByRole("button", { name: /Inverted lockers/u }).press("Enter");
  await read("bank", true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#log li").count(), count);
  await walk("lockers");
  assert.match(await room.innerText(), /dent.*Probe on the right.*Upper row/su);
  await operate("Lower the probe");
  await reach();
  await read("case");
  await click("examine", "tube");
  await click("take", "pay");
  const history = await page.locator("#log li").allInnerTexts();
  const first = await depart();
  assert.equal(first.purse, 5000);
  assert.equal(first.xp, 350);
  assert.doesNotMatch(
    await page.locator("#sheet-adventures").innerText(),
    /Objective credited/u,
  );
  assert.match(
    await page.locator("#sheet-adventures .recommended").innerText(),
    /The Iron Maw/u,
  );
  assert.deepEqual(first.xpAwards, [
    "bell-twice/encounter/barrow-goblin",
    "golden-eel/encounter/guardian",
  ]);
  assert.deepEqual(first.finds, ["bell-twice/coin-pouch", "golden-eel/pay"]);
  assert.deepEqual(first.treasure, []);
  if (mode === "visible") {
    await startAdventure(page, wreck.id);
    await walk("keel", "rib", "lockers");
    await operate("Lower the probe");
    await operate("Slide right");
    await reach();
    await click("examine", "tube");
    assert.equal(await actionButton(page, "take", "pay").count(), 0);
    await read("case");
    await click("take", "compass");
    const second = await depart(true);
    assert.equal(second.xp, first.xp);
    assert.deepEqual(second.xpAwards, first.xpAwards);
    assert.equal(second.purse, first.purse);
    assert.deepEqual(
      second.treasure.map((t) => t.name),
      ["Gold compass"],
    );
  }
  return { history, first };
}

test(
  "the wreck and its charter survive a restart after the gong with pictures visible, ignored, blocked or invalid",
  { timeout: 720000 },
  (t) => compareHandouts(t, journey),
);

for (const disturbed of [true, false]) {
  test(
    "the locker passage survives replay with " +
      (disturbed
        ? "one Bandit after two gong strikes"
        : "quiet passage past the casks"),
    { timeout: 360000 },
    async (t) => {
      const { page, libraryPath, room, walk, press, open, resume, click } =
        await handoutJourney(t, "ignored", { seed: 1, evidence });
      const library = libraryAt(2);
      library.characters[0].ferryCharter = "paid";
      await writeFile(libraryPath, JSON.stringify(library));
      await open();
      await page.locator("#characters .open-character").click();
      await startAdventure(page, wreck.id);
      await walk("keel", "rib", "lockers");
      const launchPanel = page.getByRole("button", {
        name: "Examine Inverted lockers",
      });
      assert.equal(await launchPanel.count(), 1);
      await press("Lower the probe");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 390, height: 780 });
      await click("examine", "bank");
      const panel = page.getByRole("dialog", { name: "Inverted lockers" });
      assert.ok(await panel.isVisible());
      const result = panel.getByRole("status");
      const attempt = panel.getByRole("button", { name: "Press the stud" });
      const testStud = () => settled(page, () => attempt.press("Enter"));
      const chimes = () =>
        page.evaluate(
          () => window.requestedSounds.filter((id) => id === "success").length,
        );
      const beforeMiss = await chimes();
      assert.match(await result.innerText(), /Lower left/u);
      const stamp = panel.getByRole("img", { name: "Shipwright’s stamp" });
      const fit = await stamp.boundingBox();
      await panel.getByRole("button", { name: "Zoom in" }).tap();
      assert.ok((await stamp.boundingBox()).width > fit.width);
      await panel.getByRole("button", { name: "Fit" }).tap();
      await testStud();
      assert.match(await result.innerText(), /round impression/u);
      assert.equal(await chimes(), beforeMiss);
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 1280, height: 900 });
      await walk("rib");
      await resume();
      await walk("lockers");
      await launchPanel.press("Enter");
      assert.match(await result.innerText(), /round impression/u);
      if (disturbed) {
        await press("Aim at Upper left");
        await testStud();
        assert.match(await result.innerText(), /dents the gong.*Bandit/su);
        await testStud();
        assert.doesNotMatch(await result.innerText(), /strikes|Bandit/u);
        assert.equal(
          (await page.locator("#log").innerText()).match(/dents the gong/gu)
            ?.length,
          1,
        );
        await press("Aim at Lower left");
        assert.match(await result.innerText(), /dent/u);
        assert.doesNotMatch(await result.innerText(), /strikes|Bandit/u);
        await resume();
        await launchPanel.press("Enter");
        assert.doesNotMatch(await result.innerText(), /strikes|Bandit/u);
      }
      const beforeSolve = await chimes();
      await press("Aim at Lower right");
      const solved = panel.getByText("Puzzle solved", { exact: true });
      assert.ok(await solved.isHidden());
      assert.equal(await chimes(), beforeSolve);
      await testStud();
      assert.equal(await chimes(), beforeSolve + 1);
      assert.ok(await solved.isVisible());
      assert.match(await result.innerText(), /Puzzle solved/u);
      assert.match(await result.innerText(), /ladder/u);
      assert.doesNotMatch(await result.innerText(), /strikes|Bandit/u);
      assert.ok(await attempt.isHidden());
      await page.keyboard.press("Escape");
      await launchPanel.press("Enter");
      assert.ok(await solved.isVisible());
      assert.equal(await chimes(), beforeSolve + 1);
      await page.keyboard.press("Escape");
      await walk("hold");
      await resume();
      await walk("lockers");
      await launchPanel.press("Enter");
      assert.ok(await solved.isVisible());
      assert.equal(await chimes(), 0);
      await page.keyboard.press("Escape");
      assert.equal(
        await room.getByRole("button", { name: "Press the stud" }).count(),
        0,
      );
      await walk("hold", "lockers", "rib", "net", "casks");
      assert.match(await room.innerText(), /Rolling Casks/u);
      assert.equal(
        await page
          .locator("#foe-cards")
          .getByText(/Bandit/u)
          .count(),
        disturbed ? 1 : 0,
      );
    },
  );
}

test(
  "a free charter at level one waits for level two, even on a direct request",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "eel-level-"));
    const libraryPath = join(dir, "characters.json");
    const initial = libraryAt(1);
    await writeFile(libraryPath, JSON.stringify(initial));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 1,
    });
    const browser = await launch();
    t.after(async () => {
      try {
        await Promise.all([browser.close(), server.close()]);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });
    const page = await browser.newPage();
    await page.goto(server.url);
    await page.locator("#characters .open-character").click();
    await page.locator("#ferry-charter").click();
    await page.locator("#ferry-repair").click();
    await page.locator("#ferry-match").selectOption("two-bands");
    await page.getByRole("button", { name: "Splice for free" }).click();
    const locked = page.getByRole("button", {
      name: "Level 2 needed · " + wreck.title,
    });
    await locked.waitFor();
    assert.ok(await locked.isDisabled());
    const saved = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.equal(saved.characters[0].ferryCharter, "repaired");
    assert.deepEqual(saved.characters[0].sheet, initial.characters[0].sheet);
    for (const [adventureId, error] of [
      [wreck.id, /requires level 2/u],
      ["bell-twice", /no such adventure/u],
    ]) {
      const response = await page.request.post(
        server.url + "/api/5e/adventures/start",
        {
          headers: { Origin: server.url },
          data: {
            adventureId,
            characterId: initial.characters[0].sheet.id,
            revision: saved.revision,
          },
        },
      );
      assert.match((await response.json()).error, error);
    }
    assert.deepEqual(JSON.parse(await readFile(libraryPath, "utf8")), saved);
  },
);

test(
  "aim diagonally by drag and tap, resynchronise a stale press and resume through text and keyboard",
  { timeout: 360000 },
  async (t) => {
    const { page, libraryPath, walk, press, open, resume, click, room } =
      await handoutJourney(t, "ignored", { seed: 1, evidence });
    const library = libraryAt(2);
    library.characters[0].ferryCharter = "paid";
    await writeFile(libraryPath, JSON.stringify(library));
    const saved = () => sessionFile(dirname(libraryPath));
    await open();
    await page.locator("#characters .open-character").click();
    await startAdventure(page, wreck.id);
    await walk("keel", "rib", "lockers");
    await click("examine", "bank");
    await page.keyboard.press("Escape");
    const stale = await page.context().browser().newPage();
    await stale.goto(page.url());
    const show = (tab) =>
      tab
        .getByRole("button", { name: "Examine Inverted lockers" })
        .press("Enter");
    await show(stale);
    await show(page);
    const panel = page.getByRole("dialog", { name: "Inverted lockers" });
    // At fit, players should see how to turn the stamp without scrolling.
    const turn = panel.getByRole("button", { name: "Turn stamp right" });
    assert.ok(
      await turn.evaluate(
        (button) =>
          new Promise((resolve) => {
            const observer = new window.IntersectionObserver(([entry]) => {
              observer.disconnect();
              resolve(entry.intersectionRatio === 1);
            });
            observer.observe(button);
          }),
      ),
    );
    const button = (name) => panel.getByRole("button", { name, exact: true });
    const upper = button("Aim at Upper left");
    const lower = button("Aim at Lower right");
    const before = await saved();
    await upper.tap();
    const attempt = button("Press the stud");
    await upper.dragTo(attempt);
    const cdp = await page.context().newCDPSession(page);
    const touch = async (type, target) => {
      const box = await target?.boundingBox();
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: box
          ? [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]
          : [],
      });
    };
    await touch("touchStart", upper);
    await touch("touchMove", lower);
    assert.ok(await attempt.isDisabled());
    await touch("touchCancel");
    await cdp.detach();
    assert.ok(await attempt.isEnabled());
    assert.equal(await upper.getAttribute("aria-pressed"), "true");
    assert.deepEqual(await saved(), before);
    await settled(page, () => upper.dragTo(lower));
    const after = await saved();
    assert.equal(after.transitions.length, before.transitions.length + 1);
    assert.deepEqual(after.state.mechanisms, [
      { id: "bank", revision: 1, positions: [1, 1], failed: false },
    ]);
    assert.deepEqual(after.state.flags, before.state.flags);
    const other = stale.getByRole("dialog", { name: "Inverted lockers" });
    await other.getByRole("button", { name: "Press the stud" }).click();
    await other
      .getByRole("status")
      .filter({ hasText: /moved on/ })
      .waitFor();
    assert.match(await other.getByRole("status").innerText(), /Lower right/u);
    assert.deepEqual(await saved(), after);
    await stale.close();
    await resume();
    assert.match(await room.innerText(), /Probe on the right.*Lower row/su);
    await page.setViewportSize({ width: 390, height: 780 });
    await show(page);
    await settled(page, () => upper.tap());
    assert.match(await panel.getByRole("status").innerText(), /Upper left/u);
    // A player can focus the next action before the browser delivers
    // the queued close event. Exercise that ordering in one browser task.
    const nextAction = page.getByText("Text controls", { exact: true });
    await panel.evaluate(
      async (dialog, next) => {
        const closed = new Promise((resolve) => {
          dialog.addEventListener("close", resolve, { once: true });
        });
        dialog.close();
        next.focus();
        await closed;
      },
      await nextAction.elementHandle(),
    );
    assert.ok(
      await nextAction.evaluate((button) => document.activeElement === button),
    );
    await show(page);
    await page.keyboard.press("Escape");
    await press("Slide right");
    await show(page);
    assert.match(await panel.getByRole("status").innerText(), /Upper right/u);
    await press("Aim at Lower left");
    await page.keyboard.press("Escape");
    assert.match(await room.innerText(), /Probe on the left.*Lower row/su);
    assert.deepEqual((await saved()).state.flags, before.state.flags);
  },
);
