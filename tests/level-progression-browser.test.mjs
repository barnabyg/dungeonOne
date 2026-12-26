import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { validateModule } from "./fixtures/bestiary.mjs";
import { startAdventure } from "./fixtures/browser-journey.mjs";
import { moduleFile } from "./fixtures/modules.mjs";
import { libraryOf } from "./fixtures/level-3-casters.mjs";
import { freshVela } from "./fixtures/level-5-wizard.mjs";
import { launch } from "./fixtures/session-layout.mjs";

test(
  "a Wizard who jumps from level 1 to 5 still owes every choice across restart (#753)",
  { timeout: 180000 },
  async (t) => {
    // One short trip with an oversized award to exercise all four levels at once.
    const barrow = moduleFile("lintel-barrow");
    barrow.recommendedLevels.max = 5;
    barrow.endings.find(({ kind }) => kind === "escape-without-loot").xp = 6500;
    const directory = await mkdtemp(join(tmpdir(), "wizard-jump-"));
    const libraryPath = join(directory, "characters.json");
    const vela = freshVela();
    await writeFile(libraryPath, JSON.stringify(libraryOf(vela)));
    let server;
    async function serve() {
      server = await startFifthBrowserServer({
        libraryPath,
        seed: 1,
        adventures: [validateModule(barrow)],
        qualifies: () => true,
      });
    }
    await serve();
    t.after(async () => {
      await server.close();
      await rm(directory, { recursive: true, force: true });
    });
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    const stale = await browser.newPage();
    const open = async (tab) => {
      await tab.goto(server.url + "#character-" + vela.id);
      await tab.locator("#sheet-name").waitFor();
    };
    await Promise.all([open(page), open(stale)]);
    await startAdventure(page, barrow.id);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    const ending = page.locator("#ending");
    await ending.waitFor();
    assert.match(await ending.innerText(), /Level 1 → 5/u);
    await stale.locator(".start-adventure").click();
    await stale
      .locator("#start-error")
      .filter({ hasText: /stale|refresh/iu })
      .waitFor();
    assert.match(await ending.innerText(), /Proficiency bonus \+2 → \+3/u);
    assert.equal(
      await ending.getByRole("button", { name: /Review/ }).count(),
      0,
    );
    await ending
      .getByRole("button", { name: "Finish level choices" })
      .press("Enter");
    await page.locator("#asi:focus").waitFor();
    const steps = page.getByRole("navigation", {
      name: "Outstanding level choices",
    });
    const starts = page.locator(".start-adventure");
    assert.equal(await starts.count(), 0);
    assert.match(
      await steps.innerText(),
      /Level 4.*Ability Score Improvement.*Expertise.*Write 8 spells.*Learn 1 cantrip.*Prepare 5 spells/su,
    );
    await page.locator("#asi-intelligence").check();
    await page.locator("#confirm-level-choice").click();
    await page.locator("#level-choice").waitFor({ state: "hidden" });
    await server.close();
    await serve();
    await open(page);
    assert.doesNotMatch(await steps.innerText(), /Ability Score Improvement/u);
    assert.equal(await starts.count(), 0);
    const jump = async (name, target) => {
      await steps.getByRole("button", { name }).press("Enter");
      await page.locator("#" + target + ":focus").waitFor();
    };
    await jump(/Expertise/, "expertise-choices");
    await page.locator("#expertise-arcana").check();
    await page.locator("#save-expertise").click();
    await page.locator("#expertise-card").waitFor({ state: "detached" });
    await jump(/Write 8 spells/, "spellbook-choices");
    assert.match(
      await page.locator("#spellbook-choices legend").innerText(),
      /2 of 1st level.*4 of 2nd level or lower.*2 of 3rd level or lower/su,
    );
    assert.match(
      await page.locator("#spellbook-choices").innerText(),
      /Fireball · 3rd level.*Shatter · 2nd level.*Ice Knife · 1st level/su,
    );
    for (const spell of [
      "ice-knife",
      "sleep",
      "shatter",
      "acid-arrow",
      "blur",
      "scorching-ray",
      "fireball",
      "lightning-bolt",
    ]) {
      await page.locator("#spellbook-" + spell).check();
    }
    await page.locator("#save-spellbook").click();
    await page.locator("#spellbook-card").waitFor({ state: "detached" });
    await jump(/Learn 1 cantrip/, "learn-cantrips");
    await page.locator("#learn-cantrips input").check();
    await page.locator("#save-cantrips").click();
    await page.locator("#learn-cantrips").waitFor({ state: "detached" });
    await page.reload();
    await jump(/Prepare 5 spells/, "prepare-spells");
    assert.equal(await starts.count(), 0);
    for (const spell of [
      "ice-knife",
      "sleep",
      "shatter",
      "acid-arrow",
      "fireball",
    ]) {
      await page.locator("#prepared-" + spell).check();
    }
    await page.locator("#save-prepared").click();
    await starts.waitFor();
    assert.equal(await steps.count(), 0);
    await startAdventure(page, barrow.id);
  },
);
