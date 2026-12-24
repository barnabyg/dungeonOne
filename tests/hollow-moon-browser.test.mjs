import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  findableValue,
  loadBuiltInFifthAdventures,
} from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  actionButton,
  clickAction,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { readAda } from "./fixtures/save-files.mjs";
import { launch } from "./fixtures/session-layout.mjs";

const well = "well-of-the-hollow-moon";

test("the four floors hold increasingly valuable caches and monster encounters", async () => {
  const adventure = (await loadBuiltInFifthAdventures()).find(
    ({ id }) => id === well,
  );
  const floors = [0, -1, -2, -3].map((floor) =>
    adventure.rooms.filter((room) => room.floor === floor),
  );
  assert.deepEqual(
    floors.map((rooms) => rooms.length),
    [6, 8, 6, 8],
  );
  // No loot on the Wellhead (#643): the first lies behind the spiders.
  assert.deepEqual(
    floors.map((rooms) => findableValue({ rooms })),
    [0, 6000, 24000, 60000],
  );
  for (const rooms of floors) {
    assert.ok(rooms.some((room) => room.restSite));
    assert.ok(rooms.some((room) => room.exit));
  }
  assert.deepEqual(
    floors.map((rooms) =>
      rooms.flatMap(({ encounterId }) => {
        const fight = adventure.encounters.find(({ id }) => id === encounterId);
        return fight
          ? [fight.opponents.map(({ statBlock }) => statBlock.name)]
          : [];
      }),
    ),
    [
      [],
      [["Giant Spider"], ["Giant Spider"]],
      [["Dire Wolf", "Wolf", "Wolf"]],
      [["Giant Spider", "Giant Spider"], ["Owlbear"]],
    ],
  );
});

async function expedition(t, seed, purse = 0) {
  const directory = await mkdtemp(join(tmpdir(), "hollow-moon-"));
  let server;
  let browser;
  t.after(async () => {
    await browser?.close();
    await server?.close();
    await rm(directory, { recursive: true, force: true });
  });
  const libraryPath = join(directory, "characters.json");
  const library = JSON.parse(
    await readFile(
      new URL("./fixtures/libraries/level-5-ada.json", import.meta.url),
      "utf8",
    ),
  );
  library.characters[0].sheet.purse = purse;
  await writeFile(libraryPath, JSON.stringify(library));
  server = await startFifthBrowserServer({
    libraryPath,
    seed,
    qualifies: () => true,
  });
  browser = await launch();
  const page = await browser.newPage();
  await page.goto(server.url);
  await page.locator("#characters .open-character").first().click();
  await startAdventure(page, well);
  const act = (action, target) => clickAction(page, action, target);
  async function move(...rooms) {
    for (const room of rooms) {
      await act("move", room);
    }
  }
  async function leave(title) {
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor({ state: "visible" });
    assert.equal(await page.locator("#ending-title").innerText(), title);
    return (await readAda(libraryPath)).sheet;
  }
  return { page, act, move, leave };
}

test(
  "an early retreat by the Blind Spout keeps the filter's finds and leaves the moon",
  { timeout: 180000 },
  async (t) => {
    const { page, act, move, leave } = await expedition(t, 24);
    await move(
      "echo-lip",
      "split-basin",
      "rope-rack",
      "lip-stair",
      "drip-landing",
      "white-seam",
      "blind-spout",
      "spider-loom",
    );
    await fight(page);
    await act("examine", "filter");
    await act("take", "banded-agate");
    await act("take", "silver-mesh-comb");
    await move("blind-spout");
    const sheet = await leave("Other treasures");
    assert.equal(sheet.purse, 0);
    assert.deepEqual(sheet.treasure.map(({ id }) => id).sort(), [
      `${well}/banded-agate`,
      `${well}/silver-mesh-comb`,
    ]);
  },
);

async function approachCup({ page, act, move }) {
  await move("echo-lip", "split-basin");
  await act("examine", "cutaway-basin");
  await move("tilted-gauge", "lip-stair", "drip-landing", "white-seam");
  await act("examine", "wind-the-lure");
  await move(
    "silk-curtain",
    "chalk-shelf",
    "siphon-bell",
    "sluice-stair",
    "rib-bridge",
    "high-rib",
    "daylight-fissure",
    "chain-stair",
  );
  // Not offered before the cup is seen.
  assert.equal(await actionButton(page, "use-on", "knocking-link").count(), 0);
  await move("chain-foot", "stillwater-cell");
  await act("examine", "float-cradle");
  await act("take", "brass-pilot-float");
  await move("chain-foot", "moon-dial");
  // Read the model upstairs: the pivot gives way with no roll.
  await act("examine", "worn-pivot");
  await move("balance-tube", "moon-cup");
}

test(
  "the mender reads the model, keeps the float, mends the chain and leaves for The Warning (#643)",
  { timeout: 240000 },
  async (t) => {
    const trip = await expedition(t, 24);
    const { page, act, move, leave } = trip;
    await approachCup(trip);
    await act("examine", "stone-cup");
    await move("balance-tube", "moon-dial", "chain-foot", "chain-stair");
    await act("use-on", "knocking-link");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /chain draws taut/u,
    );
    // The bars are down: no way back to the dial.
    await move("chain-foot");
    assert.ok(await actionButton(page, "move", "moon-dial").isDisabled());
    await move("chain-stair", "daylight-fissure");
    const sheet = await leave("The Warning");
    assert.equal(sheet.xp, 6500 + 700);
    assert.deepEqual(
      sheet.treasure.map(({ id }) => id),
      [],
    );
  },
);

for (const walk of ["gauge", "filter"]) {
  test(
    `the ${walk} walk reaches the moon and banks the deep hoard on departure`,
    { timeout: 240000 },
    async (t) => {
      const { page, act, move, leave } = await expedition(t, 24);
      await move("echo-lip", "split-basin");
      if (walk === "gauge") {
        await act("take", "horn-scoop");
        await act("use-on", "fill-the-model-basin");
        await move("tilted-gauge");
        await act("examine", "read-the-water-marks");
        await move("lip-stair", "drip-landing", "white-seam");
        await act("examine", "wind-the-lure");
        await move("silk-curtain", "chalk-shelf", "siphon-bell");
      } else {
        await move(
          "rope-rack",
          "lip-stair",
          "drip-landing",
          "white-seam",
          "blind-spout",
          "spider-loom",
        );
        await fight(page);
        await act("examine", "filter");
        await act("take", "silver-mesh-comb");
      }
      await move(
        "sluice-stair",
        "rib-bridge",
        "high-rib",
        walk === "gauge" ? "daylight-fissure" : "wind-pocket",
        "chain-stair",
        "chain-foot",
        "stillwater-cell",
      );
      await act("examine", "float-cradle");
      await act("take", "brass-pilot-float");
      await page.reload();
      await page
        .locator("#room-title")
        .filter({ hasText: "Stillwater Cell" })
        .waitFor();
      await move("chain-foot", "moon-dial");
      assert.equal(await actionButton(page, "move", "balance-tube").count(), 0);
      await act("use-on", "pilot-cup");
      await move("balance-tube", "moon-cup");
      await act("examine", "twin-sockets");
      assert.equal(await actionButton(page, "take", "socket-coral").count(), 0);
      assert.equal(
        await actionButton(page, "take", "socket-tourmaline").count(),
        0,
      );
      await act("examine", "stone-cup");
      await act("take", "hollow-moon");
      assert.equal(
        await page.locator("#objectives").innerText(),
        "Objectives 1 of 1 (Silver moon)",
      );
      await move("balance-tube");
      await act("examine", "sight-through-the-pivot");
      assert.match(
        await page.locator("#log li").last().innerText(),
        /bare black stone/u,
      );
      if (walk === "gauge") {
        await move(
          "moon-dial",
          "chain-foot",
          "chain-stair",
          "daylight-fissure",
          "high-rib",
          "rib-bridge",
          "sluice-stair",
          "siphon-bell",
          "chalk-shelf",
          "silk-curtain",
          "drip-landing",
          "lip-stair",
          "split-basin",
          "echo-lip",
        );
        await act("examine", "drop-a-pebble");
        assert.match(
          await page.locator("#log li").last().innerText(),
          /moon rests in your pack/u,
        );
        await move("well-mouth");
      } else {
        await move("moon-dial", "blind-overflow");
      }
      const sheet = await leave("A Moon in Daylight");
      assert.equal(sheet.purse, 10000);
      const prizes = ["hollow-moon"];
      if (walk === "filter") {
        prizes.push("silver-mesh-comb");
      }
      assert.deepEqual(
        sheet.treasure.map(({ id }) => id).sort(),
        prizes.map((id) => `${well}/${id}`).sort(),
      );
    },
  );
}

for (const resolution of ["move", "land", "silence"]) {
  test(
    "the return stair and " +
      resolution +
      " settle through the browser after reload",
    { timeout: 300000 },
    async (t) => {
      const { page, act, move, leave } = await expedition(
        t,
        24,
        resolution === "land" ? 99999 : 104000,
      );
      const progress = () => page.locator("#objectives").innerText();
      assert.match(await progress(), /in progress/iu);
      await act("examine", "plans");
      await act("take", "plans-roll");
      await act("examine", "carriers");
      await move("echo-lip", "split-basin");
      await act("examine", "cutaway-basin");
      await move("tilted-gauge", "lip-stair", "drip-landing");
      await act("examine", "register");
      await move("white-seam");
      await act("examine", "wind-the-lure");
      await move("silk-curtain", "chalk-shelf", "siphon-bell", "sluice-stair");
      await act("examine", "notes");
      await act("take", "statement");
      await act("use-on", resolution === "silence" ? "protected" : "leniency");
      await move("rib-bridge", "high-rib");
      await act("examine", "charter-box");
      await act("take", "charter");
      await move("daylight-fissure", "chain-stair");
      await act("examine", "spares");
      await move("chain-foot", "stillwater-cell");
      await act("examine", "float-cradle");
      await act("take", "brass-pilot-float");
      await move("chain-foot", "moon-dial");
      await page.locator("#open-journal").click();
      const journal = await page.locator("#journal-entries").innerText();
      assert.match(journal, /numbered frames/u);
      assert.match(journal, /spare|stem/u);
      await page.getByText("Close journal").click();
      await act("examine", "worn-pivot");
      await move("balance-tube", "moon-cup");
      await act("examine", "stone-cup");
      assert.match(await progress(), /in progress/iu);
      await move("balance-tube", "moon-dial", "chain-foot", "chain-stair");
      await act("use-on", "knocking-link");
      assert.equal(
        await progress(),
        "Objectives 1 of 1 (Flood warning restored)",
      );
      await move("drip-landing", "echo-lip");
      if (resolution === "silence") {
        await act("use-on", "silence");
      }
      await move("well-mouth");
      if (resolution !== "silence") {
        await act("use-on", "record");
      }
      if (resolution === "move") {
        await act("use-on", "wagons");
      }
      if (resolution === "land") {
        assert.ok(await actionButton(page, "use-on", "wagons").isDisabled());
      }
      await page.reload();
      await page
        .locator("#room-title")
        .filter({ hasText: "Fenner Cottage" })
        .waitFor();
      assert.equal(
        await progress(),
        "Objectives 1 of 1 (Flood warning restored)",
      );
      assert.equal(await actionButton(page, "use-on", "record").count(), 0);
      if (resolution !== "land") {
        assert.equal(await actionButton(page, "use-on", "wagons").count(), 0);
      }
      const sheet = await leave(
        resolution === "move"
          ? "A Fine View of the River"
          : resolution === "land"
            ? "What Was Always Theirs"
            : "The Warning",
      );
      assert.equal(
        sheet.purse,
        resolution === "move" ? 4000 : resolution === "land" ? 99999 : 124000,
      );
      assert.equal(sheet.xp, 7200);
    },
  );
}

test(
  "the cup warns before pickup and the same character returns to an empty well without a second fee",
  { timeout: 300000 },
  async (t) => {
    const trip = await expedition(t, 24);
    const { page, act, move, leave } = trip;
    const cup = page.locator('#room-things [data-id="stone-cup"]');
    const warning =
      /examine the moon safely.*this character can never repair.*later expedition/u;
    await approachCup(trip);
    assert.match(await cup.innerText(), warning);
    await act("examine", "stone-cup");
    assert.match(await cup.innerText(), warning);
    assert.match(await page.locator("#objectives").innerText(), /in progress/u);
    await act("take", "hollow-moon");
    assert.match(await cup.innerText(), /Empty stone cup/u);
    await move("balance-tube", "moon-dial", "blind-overflow");
    const paid = await leave("A Moon in Daylight");
    assert.equal(paid.purse, 10000);
    await page.locator("#ending-next").click();
    const choice = page.locator(".adventure-choice").filter({
      has: page.locator(`[data-adventure="${well}"]`),
    });
    assert.match(await choice.innerText(), /will not pay again/u);
    await startAdventure(page, well);
    assert.ok(await page.locator("#objectives").isHidden());
    assert.match(
      await page.locator("#log li").last().innerText(),
      /will not pay again/u,
    );
    await approachCup(trip);
    assert.match(await cup.innerText(), /Empty stone cup.*earlier expedition/u);
    await act("examine", "stone-cup");
    assert.equal(await actionButton(page, "take", "hollow-moon").count(), 0);
    await move("balance-tube", "moon-dial", "chain-foot", "chain-stair");
    assert.match(
      await page.locator("#room-things").innerText(),
      /new pin alone/u,
    );
    assert.equal(
      await actionButton(page, "use-on", "knocking-link").count(),
      0,
    );
    await move("daylight-fissure");
    const back = await leave("Back at the rim");
    assert.equal(back.purse, paid.purse);
    assert.deepEqual(back.treasure, paid.treasure);
    assert.match(
      await page.locator("#ending").innerText(),
      /Harcourt’s fireplace/u,
    );
  },
);
