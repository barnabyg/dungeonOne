import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { diceRenderer, diceSequence } from "../dist/dice-5e.js";
import { obstacleYard, ratRun, ratTunnels } from "./fixtures/modules.mjs";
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

test("key rolls keeps both advantage dice, ignores enemy saves and stops at one player roll", () => {
  const save = {
    purpose: "save",
    roller: "Ada",
    dice: [
      { sides: 20, value: 20 },
      { sides: 20, value: 2, dropped: true },
    ],
  };
  const cards = [
    {
      lines: [
        {
          rolls: [
            { ...save, roller: "Rat" },
            save,
            { ...save, purpose: "check" },
          ],
        },
      ],
    },
  ];
  assert.deepEqual(diceSequence(cards, "Ada", "key"), [
    { group: save, damage: undefined },
  ]);
  assert.deepEqual(diceSequence(cards, "Ada", "off"), []);
});

async function withAdventure(adventure, work, seed = 0) {
  const directory = await mkdtemp(join(tmpdir(), "dice-browser-"));
  const server = await startFifthBrowserServer({
    libraryPath: join(directory, "characters.json"),
    seed,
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
  "failed Stealth animates once even when initiative and an enemy attack follow",
  { timeout: 120000 },
  () =>
    withAdventure(
      ratRun,
      async (page, tray) => {
        await clickAction(page, "sneak", "rat-cellar");
        await tray.locator(".roll.check").waitFor();
        assert.match(
          await page.locator("#dice-title").textContent(),
          /Stealth/i,
        );
        assert.ok(await page.locator("#log .roll.attack").count());
        await page.waitForFunction(
          () =>
            document.getElementById("dice-tray").hidden ||
            !document.querySelector("#dice-result .roll.check"),
        );
        assert.equal(await tray.isVisible(), false);
      },
      4,
    ),
);

test(
  "key rolls skips initiative and enemies and shows damage with the player attack",
  { timeout: 120000 },
  () =>
    withAdventure(ratTunnels, async (page, tray) => {
      await clickAction(page, "move", "rat-cellar");
      assert.equal(await tray.isVisible(), false);
      await fightTurn(page);
      await tray.locator(".roll.attack").waitFor();
      const total = await page
        .locator("#log .roll.damage strong")
        .first()
        .textContent();
      assert.ok((await tray.innerText()).includes(total + " damage"));
      await tray.locator(".roll.attack").waitFor({ state: "detached" });
      assert.equal(await tray.isVisible(), false);
    }),
);

test(
  "all rolls and speed persist separately and honour reduced motion",
  { timeout: 120000 },
  () =>
    withAdventure(ratTunnels, async (page, tray) => {
      await page.locator("#open-settings").click();
      const mode = page.locator("#dice-mode");
      const speed = page.locator("#dice-speed");
      assert.equal(await mode.inputValue(), "key");
      await mode.selectOption("all");
      await speed.selectOption("fast");
      await page.reload();
      assert.equal(await mode.inputValue(), "all");
      assert.equal(await speed.inputValue(), "fast");
      await page.goBack();
      await page.locator("#room button.act").first().waitFor();
      await clickAction(page, "move", "rat-cellar");
      await tray.locator("canvas").first().waitFor();
      const history = await page.locator("#session-history").boundingBox();
      assert.ok((await tray.boundingBox()).x >= history.x);
      await tray.click();
      assert.equal(await tray.isVisible(), false);
      await fightTurn(page);
      // Fast results can disappear between the locator's polling intervals.
      for (const purpose of ["attack", "damage"]) {
        await page.waitForFunction(
          (kind) =>
            document
              .querySelector("#dice-result .roll." + kind)
              ?.checkVisibility({ visibilityProperty: true }),
          purpose,
        );
      }
      await tray.waitFor({ state: "hidden" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await fightTurn(page);
      assert.equal(await tray.isVisible(), false);
    }),
);
