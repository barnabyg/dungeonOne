// The player's real command from creation through mid-fight restart and settlement.
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FIFTH_DM_OFF_NOTICE } from "../dist/browser-5e-page.js";
import { launchDefault } from "./fixtures/default-launch.mjs";
import { assertTogether, launch } from "./fixtures/session-layout.mjs";
import {
  clickAction,
  fight,
  fightTurn,
  openCreation,
  saveFighter,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import {
  reachGallery,
  takeStair,
  openDoors,
} from "./fixtures/goblin-kings-journey.mjs";

/** What the adventure shows: room, HP, whose turn and the history. */
const shown = async (page) => ({
  hash: new URL(page.url()).hash,
  room: await page.locator("#room-title").textContent(),
  hp: await page.locator("#character-hp").textContent(),
  turn: await page.locator("#turn").textContent(),
  log: await page.locator("#log").innerText(),
});

const libraryFile = async (path) => JSON.parse(await readFile(path, "utf8"));

test(
  "the default launch plays Gold from creation to a level-up",
  { timeout: 360000 },
  async () => {
    const seed = "8";
    const directory = await mkdtemp(join(tmpdir(), "default-launch-browser-"));
    // The player's command: npm.cmd run browser -- --seed <seed> --characters <path>
    const libraryPath = join(directory, "characters.json");
    const args = ["--seed", seed, "--characters", libraryPath];
    let launcher = await launchDefault(directory, args);
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 850 },
    });
    page.setDefaultTimeout(30000);
    try {
      await page.goto(launcher.url);
      await page.locator("#no-characters").waitFor();
      assert.equal(await page.title(), "Characters · Dungeon One");
      assert.equal(await page.locator(".masthead .eyebrow").count(), 0);

      await openCreation(page);
      assert.equal(new URL(page.url()).hash, "#create");
      await saveFighter(page);
      const [{ sheet }] = (await libraryFile(libraryPath)).characters;
      assert.equal(new URL(page.url()).hash, `#character-${sheet.id}`);
      assert.equal(await page.title(), "Ada · Dungeon One");

      const recommended = page.locator("#sheet-adventures .recommended");
      assert.match(
        await recommended.innerText(),
        /Recommended next.*The Goblin King's Gold.*Level 1.*Medium/su,
      );
      assert.deepEqual(
        await page
          .locator("#adventure-choices [data-adventure]")
          .evaluateAll((buttons) =>
            buttons.map((button) => button.dataset.adventure),
          ),
        [
          "goblin-kings-gold",
          "smugglers-lantern",
          "golden-eel",
          "iron-maw",
          "drowned-cathedral",
          "giants-banquet",
          "last-furnace",
          "starless-menagerie",
        ],
      );
      assert.ok(
        await page.getByRole("button", { name: "Guild ferry" }).isEnabled(),
      );
      await startAdventure(page, "goblin-kings-gold");
      const { session } = (await libraryFile(libraryPath)).characters[0];
      assert.equal(new URL(page.url()).hash, `#adventure-${session.id}`);
      assert.equal(await page.title(), "The Goblin King's Gold · Dungeon One");
      const started = await shown(page);
      // Without a key the composer tells the player typing is off.
      assert.equal(
        await page.locator("#dm-notice").textContent(),
        FIFTH_DM_OFF_NOTICE,
      );
      assert.equal(await page.locator("#dm-notice").isVisible(), true);

      // Back to the sheet and the library, Forward to the sheet, then the
      // library row's Continue resumes the adventure where it was.
      await page.goBack();
      await page.locator("#continue-adventure").waitFor();
      assert.equal(new URL(page.url()).hash, `#character-${sheet.id}`);
      await page.goBack();
      await page.locator("#characters .continue-adventure").waitFor();
      assert.equal(new URL(page.url()).hash, "");
      await page.goForward();
      await page.locator("#continue-adventure").waitFor();
      await page.locator('#breadcrumb a[data-view="library"]').click();
      await page.locator("#characters .continue-adventure").click();
      await page.locator("#adventure").waitFor({ state: "visible" });
      await page.locator("#log li").first().waitFor();
      assert.deepEqual(await shown(page), started);
      await assertTogether(page, "continued");

      await reachGallery(page);
      await takeStair(page);
      await openDoors(page);
      await clickAction(page, "move", "throne");
      assert.equal(
        await page.locator("#room-title").textContent(),
        "Throne Room",
      );
      const progress = page.locator("#objectives");
      assert.equal(await progress.innerText(), "Objectives in progress");
      await fightTurn(page);
      assert.notEqual(
        await page.locator("#turn").textContent(),
        "The fight is over.",
      );

      // Reload mid-fight: the same fight, and nothing is repeated.
      const midFight = await shown(page);
      const savedBytes = await readFile(
        join(directory, "characters-adventures", `${session.id}.json`),
      );
      await page.reload();
      await page.locator("#log li").first().waitFor();
      assert.deepEqual(await shown(page), midFight);
      await assertTogether(page, "reloaded mid-fight");

      // Ctrl+C and the same command again: the same fight, unchanged on disk.
      await launcher.stop();
      launcher = await launchDefault(directory, args);
      await page.goto(`${launcher.url}/${midFight.hash}`);
      await page.locator("#log li").first().waitFor();
      assert.deepEqual(await shown(page), midFight);
      assert.deepEqual(
        await readFile(
          join(directory, "characters-adventures", `${session.id}.json`),
        ),
        savedBytes,
      );

      await fight(page);
      assert.equal(
        await progress.innerText(),
        "Objectives 1 of 2 (Grubnak defeated)",
      );
      await clickAction(page, "examine", "grubnak");
      await clickAction(page, "take", "royal-key");
      await clickAction(page, "unlock", "treasury-lock");
      await clickAction(page, "move", "treasury");
      await clickAction(page, "examine", "chest");
      await clickAction(page, "take", "caravan-gold");
      await clickAction(page, "move", "service-exit");
      assert.equal(
        await progress.innerText(),
        "Objectives 2 of 2 (Grubnak defeated, Treasury reached)",
      );
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.equal(await page.locator("#ending-kind").textContent(), "Victory");
      const ending = await page.locator("#ending").innerText();
      assert.match(ending, /Ada has 350 XP\./);
      assert.match(ending, /Level up: Ada is now level 2/);

      // Storage holds the settled character.
      const [record] = (await libraryFile(libraryPath)).characters;
      assert.equal(record.session, undefined);
      assert.equal(record.sheet.level, 2);
      assert.equal(record.sheet.xp, 350);
      // The chest holds 15 gp.
      assert.deepEqual(record.sheet.treasure, []);
      assert.equal(record.sheet.purse, 1500);
      await page.locator("#ending-next").click();
      await page.locator("#sheet").waitFor({ state: "visible" });
      assert.match(
        await page.locator("#sheet-body").innerText(),
        /^Level 2 Fighter · 350 XP/,
      );
      const offers = page.locator("#sheet-adventures");
      assert.ok(
        await offers
          .getByRole("button", { name: "Start The Iron Maw" })
          .isEnabled(),
      );
      assert.match(
        await offers.innerText(),
        /Recommended next.*The Iron Maw.*Level 2.*Hard/isu,
      );
      assert.equal(
        await offers
          .getByRole("button", { name: "Start The Goblin King's Gold" })
          .count(),
        1,
      );
    } finally {
      await browser.close();
      await launcher.stop();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
