// Offline journeys through the built-in modules and real character library.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  clickAction,
  openCreation,
  saveFighter as saveCharacter,
  startAdventure,
  settled,
} from "./browser-journey.mjs";
import { withRestartDiagnostics } from "./restart-diagnostics.mjs";
import { loadBuiltInFifthAdventures } from "../../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";

/** Start a new character with the class defaults. A restart reopens the adventure on disk. */
export async function startGold(
  t,
  browser,
  seed,
  classId = "fighter",
  extra = [],
) {
  const directory = await mkdtemp(join(tmpdir(), "goblin-kings-gold-"));
  const libraryPath = join(directory, "characters.json");
  let server;
  async function start() {
    server = await startFifthBrowserServer({
      libraryPath,
      seed,
      ...(extra.length && {
        adventures: [...(await loadBuiltInFifthAdventures()), ...extra],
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
  await saveCharacter(page);
  assert.deepEqual(
    await page
      .locator(".start-adventure:enabled")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.dataset.adventure),
      ),
    ["goblin-kings-gold", ...extra.map(({ id }) => id)],
  );
  await startAdventure(page, "goblin-kings-gold");
  return {
    page,
    libraryPath,
    async restart() {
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
          await page.locator("#adventure").waitFor();
        },
      );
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
