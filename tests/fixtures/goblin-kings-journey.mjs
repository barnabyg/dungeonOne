// Offline journeys through the growing Goblin King's Gold fixture.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clickAction, createAndStart, settled } from "./browser-journey.mjs";
import { startMechanism } from "./play-mechanism.mjs";

/** Start a new default Fighter. A restart reopens the adventure on disk. */
export async function startGold(t, browser, seed) {
  const directory = await mkdtemp(join(tmpdir(), "goblin-kings-gold-"));
  let server;
  async function start() {
    server = await startMechanism(
      "tests/fixtures/goblin-kings-gold.json",
      join(directory, "characters.json"),
      seed,
    );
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
  await createAndStart(page, server.url, "goblin-kings-gold");
  return {
    page,
    async restart() {
      const hash = new URL(page.url()).hash;
      await server.close();
      await start();
      await page.goto(server.url + "/" + hash);
      await page.locator("#adventure").waitFor();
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
