import assert from "node:assert/strict";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";
import {
  loadBuiltInFifthAdventures,
  loadFifthAdventure,
} from "../../dist/adventure-5e.js";
import { clickAction } from "./browser-journey.mjs";
import {
  startGold,
  defeatKing,
  takeHoard,
  settle,
} from "./goblin-kings-journey.mjs";
import { mawActions } from "./iron-maw.mjs";

// #765 replaces the staged offer with the built-in catalogue.
const maw = await loadFifthAdventure("adventures/candidates/iron-maw.json");
if (import.meta.main) {
  const [libraryPath, seed] = process.argv.slice(2);
  assert.ok(
    libraryPath && seed,
    "Supply a disposable character path and seed.",
  );
  const server = await startFifthBrowserServer({
    libraryPath,
    seed: Number(seed),
    adventures: [...(await loadBuiltInFifthAdventures()), maw],
    qualifies: () => true,
  });
  console.log("Open " + server.url);
  process.once("SIGINT", () => server.close());
}

export async function startCampaign(t, browser, seed, classId, choices) {
  return startGold(t, browser, seed, classId, [maw], choices);
}

export async function bringHoardToExit(page, spell) {
  await defeatKing(page, spell);
  await takeHoard(page);
  await clickAction(page, "move", "service-exit");
  await page.locator("#leave-controls button").click();
  assert.equal(await page.locator("#leave-warning").isVisible(), false);
}

export async function market(page, offer, price) {
  await page.locator("#visit-town").click();
  const offers = page.getByLabel("Market offers");
  await offers.selectOption(offer);
  const confirm = page.locator("#market-confirm");
  assert.equal(await confirm.innerText(), price);
  await confirm.click();
  await offers.waitFor({ state: "hidden" });
}

export async function reachGaol(page, { potion = false } = {}) {
  const { walk, press, take } = mawActions(page);
  await walk("shelter", "band", "catches");
  await press("Lower right pin");
  await press("Raise left pin");
  await press("Test the winch");
  await walk("stair", "head", "trough", "landing", "cistern");
  if (potion) {
    await take("tin", "medic-potion");
  }
  await walk("bend", "gaol");
}

export async function bringFangHome(page) {
  const { walk, take } = mawActions(page);
  assert.equal(await page.locator("#ending").isVisible(), false);
  await take("belt", "belt-silver");
  await walk("fang");
  await take("bags", "ransom");
  await take("drawrod", "cap");
  await walk("gaol", "bend", "cistern", "overflow");
  await page.locator("#leave-controls button").click();
  await settle(page);
}

export async function prepareOwedSpell(page, spell) {
  const start = page.locator('.start-adventure[data-adventure="iron-maw"]');
  assert.match(
    await page.locator("#prepare-owed").innerText(),
    /prepare 1 more/u,
  );
  assert.equal(await start.count(), 0);
  await page.locator("#prepared-" + spell).check();
  await page.locator("#save-prepared").click();
  await start.waitFor();
}

export async function trainWizard(page) {
  await page.locator("#expertise-arcana").check();
  await page.locator("#save-expertise").click();
  await page.locator("#expertise-card").waitFor({ state: "detached" });
  await page.getByRole("checkbox", { name: /^Ray of Sickness/u }).check();
  await page.getByRole("checkbox", { name: /^Ice Knife/u }).check();
  await page.locator("#save-spellbook").click();
  await page.locator("#spellbook-card").waitFor({ state: "detached" });
  await prepareOwedSpell(page, "ice-knife");
}
