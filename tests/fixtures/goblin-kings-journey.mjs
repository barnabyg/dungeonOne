// Offline journeys through the built-in modules and real character library.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  actionButton,
  castAt,
  fight,
  clickAction,
  openCreation,
  saveFighter as saveCharacter,
  startAdventure,
  settled,
} from "./browser-journey.mjs";
import { sessionFile } from "./save-files.mjs";
import { withRestartDiagnostics } from "./restart-diagnostics.mjs";
import { loadBuiltInFifthAdventures } from "../../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";

/** Start a new character, using class defaults unless specified. A restart reopens the adventure on disk. */
export async function startGold(
  t,
  browser,
  seed,
  { classId = "fighter", extra = [], kit, order, hasTouch = false } = {},
) {
  const directory = await mkdtemp(join(tmpdir(), "goblin-kings-gold-"));
  const libraryPath = join(directory, "characters.json");
  let server;
  async function start() {
    server = await startFifthBrowserServer({
      libraryPath,
      seed,
      ...(extra.length && {
        adventures: [
          ...(await loadBuiltInFifthAdventures()).filter(
            ({ id }) => id === "goblin-kings-gold",
          ),
          ...extra,
        ],
        qualifies: () => true,
      }),
    });
  }
  t.after(async () => {
    await browser.close();
    await server?.close();
    await rm(directory, { recursive: true, force: true });
  });
  await start();
  const page = await browser.newPage({
    hasTouch,
    viewport: { width: 1100, height: 850 },
  });
  page.setDefaultTimeout(15000);
  await page.goto(server.url);
  await openCreation(page);
  if (classId !== "fighter") {
    await page.locator("#class-" + classId).check();
    await page
      .locator("#preview-body")
      .filter({
        hasText: classId === "rogue" ? "Sneak Attack" : "Spell save DC",
      })
      .waitFor();
  }
  if (kit) {
    await page.locator("#kit-" + kit).check();
  }
  if (order) {
    await page.locator("#order-" + order).check();
    if (order === "thaumaturge") {
      await page.locator("#cantrip-fields input:not(:checked)").first().check();
    }
  }
  await saveCharacter(page);
  assert.deepEqual(
    await page
      .locator(".start-adventure:enabled")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.dataset.adventure),
      ),
    extra.length
      ? ["goblin-kings-gold", ...extra.map(({ id }) => id)]
      : [
          "goblin-kings-gold",
          "smugglers-lantern",
          "iron-maw",
          "drowned-cathedral",
          "giants-banquet",
          "last-furnace",
          "starless-menagerie",
        ],
  );
  await startAdventure(page, "goblin-kings-gold");
  const saved = () => sessionFile(directory);
  async function restart() {
    await withRestartDiagnostics(
      {
        page,
        directory,
        report: (path) => t.diagnostic("Restart diagnostics: " + path),
      },
      async () => {
        const hash = new URL(page.url()).hash;
        await server.close();
        await start();
        await page.goto(server.url + "/" + hash);
        await page
          .locator(
            hash.startsWith("#character-") ? "#sheet-name" : "#adventure",
          )
          .waitFor();
      },
    );
  }
  return {
    page,
    libraryPath,
    saved,
    restart,
    async replay() {
      const before = await saved();
      await restart();
      assert.deepEqual((await saved()).state, before.state);
    },
  };
}

/** Search using a particular skill, or just examine once a clue decides the check. */
export const inspect = (page, feature, approach) =>
  approach === undefined
    ? clickAction(page, "examine", feature)
    : settled(page, () =>
        page
          .locator(
            `button[data-action="examine"][data-target="${feature}"][data-approach="${approach}"]`,
          )
          .click(),
      );

/** Use a mechanism with the keyboard. */
export const operate = (page, label) =>
  settled(page, () =>
    page.getByRole("button", { name: label, exact: true }).press("Enter"),
  );

/** From the entrance to the landing without a fight, roll or detour. */
export async function descendMine(page) {
  await clickAction(page, "move", "sorting-shed");
  await inspect(page, "sorting-table");
  await inspect(page, "inspection-latch");
  await clickAction(page, "move", "loading-bay");
  await inspect(page, "brake");
  await operate(page, "Add a basket");
  await operate(page, "Add a basket");
  await operate(page, "Try the brake");
  await clickAction(page, "move", "landing");
}

/** From the landing, take the flue straight into the Warrens. */
export async function followFlue(page) {
  await inspect(page, "draught-cloth");
  await inspect(page, "flue-catch");
  await clickAction(page, "move", "warrens-crossing");
}

export async function crossChasm(page) {
  await clickAction(page, "move", "chasm");
  await operate(page, "Lower left lever");
  await operate(page, "Lower right lever");
  await operate(page, "Try the winch");
  await clickAction(page, "move", "gate");
  await clickAction(page, "move", "gallery");
}

export async function reachGallery(page) {
  await descendMine(page);
  await followFlue(page);
  await crossChasm(page);
}

export async function takeStair(page) {
  await inspect(page, "hollow-plinth");
  await readHandout(
    page,
    /Hollow plinth.*Hall of Kings/u,
    /handprint/iu,
    /five.*handprint.*points.*brass.*third.*stair.*outside.*Hall of Pillars/isu,
  );
  await inspect(page, "stair-pin");
  assert.match(
    await page.locator("#log li").last().innerText(),
    /No roll needed/iu,
  );
  await clickAction(page, "move", "royal-doors");
}

export async function readHandout(page, title, label, evidence) {
  const viewer = page.getByRole("dialog", { name: title });
  const image = viewer.getByRole("img", { name: label });
  await image.waitFor();
  await image.evaluate((picture) => picture.decode());
  await viewer.getByRole("button", { name: "Read description" }).click();
  assert.match(await viewer.innerText(), evidence);
  await viewer.getByRole("button", { name: "Close", exact: true }).click();
}

export async function openDoors(page) {
  await operate(page, "Turn left disc back to hammer");
  await correctSeal(page);
}

export async function correctSeal(page) {
  await operate(page, "Turn centre disc back to pick");
  await operate(page, "Turn right disc back to crown");
  await operate(page, "Press the seal");
}

export async function takeHoard(page) {
  await inspect(page, "throne-back");
  await clickAction(page, "take", "crown");
  await enterTreasury(page);
  for (const [feature, item] of [
    ["chest", "caravan-gold"],
    ["gem-case", "turquoise"],
    ["drinking-stand", "horn"],
    ["wrapped-prize", "wrapped-potion"],
  ]) {
    assert.equal(await actionButton(page, "take", item).count(), 0);
    await inspect(page, feature);
    await clickAction(page, "take", item);
  }
}

export async function defeatKing(page, spell) {
  await reachGallery(page);
  await takeStair(page);
  await openDoors(page);
  await clickAction(page, "move", "throne");
  if (spell) {
    await castAt(page, spell, "grubnak");
  }
  await fight(page);
  assert.equal(await page.locator("#ending").isVisible(), false);
}

export async function enterTreasury(page) {
  await inspect(page, "grubnak");
  await clickAction(page, "take", "royal-key");
  await clickAction(page, "unlock", "treasury-lock");
  await clickAction(page, "move", "treasury");
}

export async function settle(page) {
  await page.locator("#confirm-leave").click();
  await page.locator("#ending").waitFor();
  await page.locator("#ending-next").click();
  await page.locator("#sheet-name").waitFor();
}

export async function abandonVisit(page) {
  await page.goBack();
  await page.locator("#abandon-adventure").click();
  await page.locator("#confirm-abandon").click();
  await page.locator("#visit-town").waitFor();
  await page.reload();
  await page.locator("#sheet-name").waitFor();
}
