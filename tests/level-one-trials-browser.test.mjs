import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  clickAction,
  createAndStart,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { startTrials } from "./fixtures/level-one-trials.mjs";
import { launch } from "./fixtures/session-layout.mjs";

async function collect(page, award, total) {
  await clickAction(page, "examine", "purse");
  await clickAction(page, "take", "silver");
  await clickAction(page, "move", "entrance");
  await page.locator("#leave-controls button").click();
  await page.locator("#confirm-leave").click();
  await page.locator("#ending").waitFor();
  assert.match(
    await page.locator("#ending-xp").innerText(),
    new RegExp(`[+]${award} XP`, "u"),
  );
  await page.locator("#ending-next").click();
  await page.locator("#sheet-name").waitFor();
  await page.reload();
  await page.locator("#sheet-name").waitFor();
  assert.ok(
    (await page.locator("#sheet").innerText()).includes(` ${total} XP`),
  );
}

test(
  "the Webbed Shaft and Throne Room trials pay encounter XP on returning alive",
  { timeout: 180000 },
  async (t) => {
    const directory = await mkdtemp(join(tmpdir(), "level-one-trials-"));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const server = await startTrials(join(directory, "characters.json"), 10);
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    const log = page.locator("#log");
    await createAndStart(page, server.url, "trial-spider");
    await clickAction(page, "move", "arena");
    const damage = log.locator(".roll.damage");
    assert.equal(await damage.first().innerText(), "1 piercing");
    assert.match(await damage.nth(1).innerText(), /4 poison .*d4 4.*6\/11 HP/u);
    await page.reload();
    await page.locator("#foe-cards").waitFor();
    await log.locator(".card-more").last().click();
    assert.match(await log.innerText(), /Spider attacks Ada with Bite/u);
    await fight(page);
    assert.match(await log.innerText(), /Spider is defeated/u);
    await collect(page, 10, 10);

    await startAdventure(page, "trial-goblin-warrior");
    await clickAction(page, "move", "arena");
    assert.match(
      await page.locator("#foe-cards").innerText(),
      /King Grubnak the Magnificent/u,
    );
    const rug = page.locator('button.act[data-feature="loose-rug"]');
    assert.deepEqual(
      await rug.evaluateAll((buttons) =>
        buttons.map((button) => button.dataset.approach),
      ),
      ["athletics", "acrobatics"],
    );
    await fight(page);
    for (const button of await log.locator(".card-more").all()) {
      await button.click();
    }
    assert.match(
      await log.innerText(),
      /King Grubnak the Magnificent attacks Ada with Scimitar/u,
    );
    assert.match(
      await log.innerText(),
      /King Grubnak the Magnificent is defeated/u,
    );
    await collect(page, 50, 60);
  },
);
