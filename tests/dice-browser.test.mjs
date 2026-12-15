import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { diceRenderer } from "../dist/dice-5e.js";
import { obstacleYard, ratTunnels } from "./fixtures/modules.mjs";
import {
  clickAction,
  createAndStart,
  fightTurn,
  settled,
} from "./fixtures/browser-journey.mjs";
import { launch } from "./fixtures/session-layout.mjs";

test("every rolled face, including a natural 20, lands upright at the centre", () => {
  const draw = diceRenderer();
  for (const sides of [4, 6, 8, 10, 12, 20]) {
    for (let value = 1; value <= sides; value++) {
      const centre = [];
      let upright;
      const ctx = {
        scale() {},
        save() {},
        restore() {},
        beginPath() {},
        lineTo() {},
        closePath() {},
        fill() {},
        stroke() {},
        fillRect() {},
        transform(a, b, c, d, x, y) {
          upright = Math.hypot(a - 1, b, c, d - 1, x, y) < 1e-8;
        },
        fillText(text) {
          if (upright) {
            centre.push(text);
          }
        },
      };
      draw(ctx, sides, value, 0);
      assert.deepEqual(centre, [String(value)], "d" + sides);
    }
  }
});

async function withAdventure(adventure, work) {
  const directory = await mkdtemp(join(tmpdir(), "dice-browser-"));
  const server = await startFifthBrowserServer({
    libraryPath: join(directory, "characters.json"),
    seed: 0,
    adventures: [adventure],
    qualifies: () => true,
  });
  let browser;
  try {
    browser = await launch();
    const page = await browser.newPage();
    await createAndStart(page, server.url, adventure.id);
    await work(page, page.locator("#dice-tray"));
  } finally {
    await browser?.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
}

test(
  "a new check shows the recorded face, can be skipped and stays dismissed on reload",
  { timeout: 120000 },
  () =>
    withAdventure(obstacleYard, async (page, tray) => {
      await settled(page, () =>
        page
          .locator(
            '#room button[data-target="crumbling-wall"][data-approach="athletics"]',
          )
          .click(),
      );
      const face = page.locator("#dice-result .roll-die");
      await face.waitFor();
      assert.equal(await face.textContent(), "d20 12");
      assert.equal(
        await face.textContent(),
        await page.locator("#log .roll.check .roll-die").last().textContent(),
      );
      await page.keyboard.press("Space");
      assert.equal(await tray.isVisible(), false);
      await page.reload();
      await page.locator("#log .roll.check").last().waitFor();
      assert.equal(await tray.isVisible(), false);
    }),
);

test(
  "combat animates new rolls and honours reduced motion",
  { timeout: 120000 },
  () =>
    withAdventure(ratTunnels, async (page, tray) => {
      await clickAction(page, "move", "rat-cellar");
      await tray.locator("canvas").first().waitFor();
      const history = await page.locator("#session-history").boundingBox();
      assert.ok((await tray.boundingBox()).x >= history.x);
      await tray.click();
      assert.equal(await tray.isVisible(), false);
      await fightTurn(page);
      await tray.locator(".roll.attack").waitFor();
      await tray.locator(".roll.damage").waitFor();
      await tray.waitFor({ state: "hidden" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await fightTurn(page);
      assert.equal(await tray.isVisible(), false);
    }),
);
