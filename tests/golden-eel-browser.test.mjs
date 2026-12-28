import {
  compareHandouts,
  handoutJourney,
} from "./fixtures/handout-journey.mjs";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { libraryAt } from "../dist/test-fighter-5e.js";
import { launch } from "./fixtures/session-layout.mjs";
import {
  actionButton,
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
  async function depart() {
    await walk("cabin", "hammocks", "port");
    await page.locator("#leave-controls button").click();
    assert.ok(await page.locator("#leave-warning").isHidden());
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    assert.match(await page.locator("#ending").innerText(), /Home waters/u);
    await page.locator("#ending-next").click();
    await button("Cross free · " + wreck.title).waitFor();
    const data = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.equal(data.characters[0].ferryCharter, owner.ferryCharter);
    return data.characters[0].sheet;
  }
  async function reach() {
    await operate("Press the stud");
    await walk("hatch", "hold", "run", "hammocks", "cabin");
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
  await read("bank");
  await operate("Slide right");
  await operate("Press the stud");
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
    const second = await depart();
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
