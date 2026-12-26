import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BELL_TWICE } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import { lintelBarrow, ratlessTunnels } from "./fixtures/modules.mjs";
import { startAdventure } from "./fixtures/browser-journey.mjs";

test(
  "a paid share and a penniless repair each give one permanent crossing per character",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "ferry-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-2-ada.json", "utf8"),
    );
    const poor = structuredClone(data.characters[0]);
    const paid = data.characters[0].sheet;
    paid.purse = 10000;
    poor.sheet.id = "b".repeat(32);
    poor.sheet.name = "Bea";
    poor.sheet.finds = [
      BELL_TWICE + "/silver-torc",
      BELL_TWICE + "/coin-pouch",
    ];
    poor.sheet.xpAwards = [BELL_TWICE + "/encounter/barrow-goblin"];
    data.characters.push(poor);
    await writeFile(libraryPath, JSON.stringify(data));
    const read = async () => JSON.parse(await readFile(libraryPath, "utf8"));
    const island = {
      ...lintelBarrow,
      id: BELL_TWICE,
      recommendedLevels: { min: 2, max: 2 },
    };
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [island, ratlessTunnels],
      qualifies: () => true,
    });
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 390, height: 840 },
    });
    await page.goto(server.url);
    const post = (path, body) =>
      page.evaluate(
        async ({ path, body }) =>
          (
            await fetch("/api/5e/" + path, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            })
          ).json(),
        { path, body },
      );
    const visit = page.locator("#visit-town");
    const charter = page.locator("#ferry-charter");
    const buy = page.locator("#ferry-buy");
    const dialog = page.locator("#guild-ferry");
    const cross = page.getByRole("button", {
      name: "Cross free · " + island.title,
      exact: true,
    });
    await page.locator(".open-character").first().click();
    const locked = await post("adventures/start", {
      characterId: paid.id,
      revision: data.revision,
      adventureId: BELL_TWICE,
    });
    assert.match(locked.error, /ferry charter/);
    const market = page.getByRole("region", { name: "Town market" });
    const ferry = market.getByRole("button", { name: "Guild ferry" });
    await visit.click();
    await ferry.click();
    await buy.click();
    assert.match(await dialog.innerText(), /25 gp/);
    await dialog.getByRole("button", { name: "Return to sheet" }).click();
    assert.deepEqual(await read(), data);
    await page.goForward();
    await ferry.click();
    await buy.click();
    const request = page.waitForRequest((req) =>
      req.url().endsWith("/characters/ferry"),
    );
    await page.locator("#ferry-confirm").click();
    await cross.waitFor();
    const payload = (await request).postDataJSON();
    assert.match((await post("characters/ferry", payload)).error, /stale/);
    const saved = await read();
    assert.match(
      (await post("characters/ferry", { ...payload, revision: saved.revision }))
        .error,
      /already/,
    );
    assert.equal(saved.characters[0].ferryCharter, "paid");
    assert.equal(saved.characters[0].sheet.purse, 2500);
    assert.deepEqual(saved.characters[1], poor);
    await page.goForward();
    await market.waitFor();
    assert.match(await market.innerText(), /Purse 25 gp/);
    assert.match(await market.innerText(), /Permanent charter held/);
    await page.goBack();
    await page.reload();
    await startAdventure(page, island.id);
    await page.goBack();
    await page.locator("#abandon-adventure").click();
    await page.locator("#confirm-abandon").click();
    await cross.waitFor();
    await startAdventure(page, island.id);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending-next").click();
    await cross.waitFor();
    const arrived = await read();
    assert.equal(arrived.characters[0].sheet.purse, 2500);
    assert.equal(arrived.characters[0].ferryCharter, "paid");
    await page.goto(server.url);
    await page.locator(".open-character").nth(1).click();
    await charter.click();
    await page.keyboard.press("Escape");
    await visit.click();
    await ferry.click();
    await dialog.waitFor();
    assert.ok(await buy.isDisabled());
    await page.locator("#ferry-repair").click();
    assert.match(await dialog.innerText(), /Landing diagram/);
    const splice = dialog.getByRole("button", { name: "Splice for free" });
    await splice.click();
    await dialog.getByText(/bands do not line up/).waitFor();
    assert.deepEqual(await read(), arrived);
    await page.locator("#ferry-match").selectOption("two-bands");
    await splice.click();
    await cross.waitFor();
    assert.equal(await cross.innerText(), "Cross free");
    await visit.click();
    await market.waitFor();
    assert.match(await market.innerText(), /Permanent charter held/);
    await page.goBack();
    const repaired = await read();
    assert.equal(repaired.characters[1].ferryCharter, "repaired");
    assert.deepEqual(repaired.characters[1].sheet, poor.sheet);
    assert.deepEqual(repaired.characters[0], arrived.characters[0]);
    await startAdventure(page, island.id);
  },
);
