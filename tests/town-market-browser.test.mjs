import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import { findsYard } from "./fixtures/finds-yard.mjs";
import { startAdventure } from "./fixtures/browser-journey.mjs";

test(
  "town sales and purchases settle once, survive reload and stay after abandoning an adventure",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-market-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
    );
    const sheet = data.characters[0].sheet;
    const gem = "finds-yard/cart-gem";
    sheet.finds = [gem];
    sheet.treasure = [
      { id: gem, name: "Azurite", description: "A blue gem.", value: 3750 },
    ];
    await writeFile(libraryPath, JSON.stringify(data));
    const read = async () =>
      JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [findsYard],
      qualifies: () => true,
    });
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 390, height: 840 },
    });
    await page.goto(server.url);
    await page.locator(".open-character").click();
    const visit = page.locator("#visit-town");
    const offers = page.locator("#market-offers");
    const confirm = page.locator("#market-confirm");
    const preview = page.locator("#market-preview");
    await visit.click();
    await preview.waitFor();
    assert.ok(await confirm.isDisabled());
    await offers.selectOption("trade:" + gem);
    assert.match(await preview.innerText(), /37 gp 5 sp/);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    assert.deepEqual(await read(), sheet);
    await visit.click();
    await offers.selectOption("trade:" + gem);
    await confirm.click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Azurite" })
      .waitFor();
    assert.deepEqual((await read()).finds, [gem]);
    assert.deepEqual((await read()).treasure, []);
    await visit.click();
    await offers.selectOption("buy:shortbow+arrows");
    assert.match(await preview.innerText(), /11 gp 5 sp/);
    assert.match(await preview.innerText(), /proficient/);
    assert.match(await preview.innerText(), /Total purchase weight: 3 lb/);
    assert.ok(
      await page
        .locator("#town-market")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    const submitted = page.waitForRequest((req) =>
      req.url().endsWith("/characters/market"),
    );
    await confirm.click();
    const body = (await submitted).postDataJSON();
    await page
      .locator("#feedback")
      .filter({ hasText: "Bought Shortbow" })
      .waitFor();
    const replay = await page.evaluate(
      async (payload) =>
        (
          await fetch("/api/5e/characters/market", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        ).json(),
      body,
    );
    assert.match(replay.error, /stale/);
    const bought = await read();
    assert.equal(bought.purse, 1150);
    assert.equal(bought.ammunition.arrows, 20);
    assert.deepEqual(bought.stowed, ["shortbow"]);
    await page.reload();
    await visit.waitFor();
    await startAdventure(page, findsYard.id);
    await page.goBack();
    await page.locator("#abandon-adventure").waitFor();
    assert.ok(await visit.isHidden());
    await page.locator("#abandon-adventure").click();
    await page.locator("#confirm-abandon").click();
    await visit.waitFor();
    assert.deepEqual(await read(), bought);
  },
);
