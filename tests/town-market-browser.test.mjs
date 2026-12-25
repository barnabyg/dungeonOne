import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import { findsYard } from "./fixtures/finds-yard.mjs";
import { packedBarrow } from "./fixtures/packed-barrow.mjs";
import { clickAction, startAdventure } from "./fixtures/browser-journey.mjs";

test(
  "Mira spends a potion and a Cure Wounds scroll, keeping only unused town supplies on escape",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-supplies-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
    );
    const sheet = data.characters[0].sheet;
    sheet.purse = 20000;
    // Leave enough damage for both heals, even after the best potion roll.
    sheet.hp = 1;
    await writeFile(libraryPath, JSON.stringify(data));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [packedBarrow],
      qualifies: () => true,
    });
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.goto(server.url);
    await page.locator(".open-character").click();
    const visit = page.locator("#visit-town");
    const offers = page.getByLabel("Market offers");
    const preview = page.locator("#market-preview");
    const confirm = page.locator("#market-confirm");
    await visit.click();
    await offers.selectOption("buy:scroll-magic-missile");
    assert.match(await preview.innerText(), /not on the Cleric spell list/);
    assert.ok(await confirm.isDisabled());
    const potion = "buy:potion-of-healing";
    const scroll = "buy:scroll-cure-wounds";
    for (const id of [potion, scroll, potion, scroll]) {
      await offers.waitFor();
      await offers.selectOption(id);
      assert.match(
        await preview.innerText(),
        id === potion ? /0\.5 lb.*2d4/ : /0 lb.*no slot/,
      );
      assert.equal(await confirm.innerText(), "Buy for 50 gp");
      await confirm.click();
      await offers.waitFor({ state: "hidden" });
      await visit.click();
    }
    assert.doesNotMatch(
      (await offers.locator("option").allTextContents()).join("\n"),
      /Sell .*?(Potion|Spell Scroll)/,
    );
    await offers.selectOption(potion);
    assert.ok(await confirm.isDisabled());
    assert.match(await preview.innerText(), /need 50 gp more/);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.reload();
    await visit.waitFor();
    const held = page.locator("#magic-items li");
    assert.equal(await held.count(), 4);
    const read = async () =>
      JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet;
    const bought = await read();
    assert.equal(bought.purse, 0);
    const [drink, cast, spare, spareScroll] = bought.magicItems;
    await startAdventure(page, packedBarrow.id);
    await clickAction(page, "examine", "scratched-lintel");
    await clickAction(page, "take", "healing-potion-1");
    const carried = (id) => page.locator(`#inventory li[data-id="${id}"]`);
    assert.match(
      await carried(drink.id).innerText(),
      /Potion of Healing \(town\)/,
    );
    assert.doesNotMatch(await carried("healing-potion-1").innerText(), /town/);
    await clickAction(page, "use", drink.id);
    await page.reload();
    await page.locator("#log li").first().waitFor();
    assert.equal(await carried("healing-potion-1").count(), 1);
    assert.equal(await carried(drink.id).count(), 0);
    await clickAction(page, "read", cast.id);
    assert.equal(await carried(cast.id).count(), 0);
    assert.equal(await carried(spare.id).count(), 1);
    assert.equal(await carried(spareScroll.id).count(), 1);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending-next").click();
    await visit.waitFor();
    await page.reload();
    await visit.waitFor();
    assert.equal(await held.count(), 2);
    const settled = await read();
    assert.deepEqual(settled.magicItems, [spare, spareScroll]);
    assert.deepEqual(settled.finds, []);
    assert.equal(settled.purse, 0);
  },
);

test(
  "a Wizard compares equipment, sells a dagger and takes a crossbow into play without changing another character",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-gear-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-vela.json", "utf8"),
    );
    data.characters[0].sheet.purse = 2600;
    data.characters.push(
      JSON.parse(
        await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
      ).characters[0],
    );
    await writeFile(libraryPath, JSON.stringify(data));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [findsYard],
      qualifies: () => true,
    });
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.goto(server.url);
    await page.locator(".open-character").filter({ hasText: "Vela" }).click();
    await page.locator("#visit-town").click();
    const offers = page.getByLabel("Market offers");
    const preview = page.locator("#market-preview");
    const confirm = page.locator("#market-confirm");
    await offers.waitFor();
    for (const [group, names] of [
      [
        "Melee weapons",
        ["Club", "Dagger", "Mace", "Quarterstaff", "Shortsword"],
      ],
      [
        "Ranged weapons",
        ["Shortbow", "Light crossbow", "Light crossbow + Bolts (20)"],
      ],
      ["Ammunition", ["Arrows (20)", "Bolts (20)"]],
      ["Armour and shields", ["Leather armour", "Chain shirt", "Shield"]],
      ["Tools", ["Thieves' tools"]],
    ]) {
      const choices = await offers
        .locator(`optgroup[label="${group}"] option`)
        .allTextContents();
      for (const name of names) {
        assert.ok(
          choices.some((label) => label.includes(" · " + name + " · ")),
          [name, ...choices].join(", "),
        );
      }
    }
    await offers.selectOption("buy:shortsword");
    assert.match(await preview.innerText(), /not proficient/);
    assert.match(await preview.innerText(), /If wielded: Shortsword/);
    assert.match(await preview.innerText(), /Now: Quarterstaff/);
    assert.match(await preview.innerText(), /16 gp · Carrying 7.3 lb/);
    assert.equal(await confirm.innerText(), "Buy for 10 gp");
    await offers.selectOption("buy:shield");
    assert.match(await preview.innerText(), /not trained with shields/);
    await offers.selectOption("buy:thieves-tools");
    assert.match(await preview.innerText(), /not proficient.*tool checks/i);
    assert.doesNotMatch(await preview.innerText(), /until equipped/);
    await offers.selectOption("buy:chain-shirt");
    assert.ok(await confirm.isDisabled());
    assert.match(await preview.innerText(), /need 24 gp more/);
    await offers.selectOption("sell:dagger");
    assert.equal(await confirm.innerText(), "Sell for 1 gp");
    await confirm.click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Dagger" })
      .waitFor();
    await page.locator("#visit-town").click();
    await offers.waitFor();
    assert.equal(
      await offers.locator('option[value="sell:quarterstaff"]').count(),
      0,
    );
    await offers.selectOption("buy:light-crossbow");
    assert.match(await preview.innerText(), /no bolts/i);
    await offers.selectOption("buy:light-crossbow+bolts");
    assert.doesNotMatch(await preview.innerText(), /no bolts/i);
    assert.match(await preview.innerText(), /1 gp · Carrying 10.5 lb/);
    await confirm.click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Bought Light crossbow" })
      .waitFor();
    await page.reload();
    await page.locator("#visit-town").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "1 gp");
    await startAdventure(page, findsYard.id);
    await clickAction(page, "swap", "light-crossbow");
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /Light crossbow/,
    );
    await page.goBack();
    await page.locator("#abandon-adventure").click();
    await page.locator("#confirm-abandon").click();
    await page.locator("#visit-town").waitFor();
    const sheet = await page.locator("#sheet-body").innerText();
    assert.match(sheet, /Carried: Light crossbow/);
    assert.match(sheet, /20 bolts/);
    assert.doesNotMatch(sheet, /Dagger/);
    await page.goto(server.url);
    await page.locator(".open-character").filter({ hasText: "Ada" }).click();
    await page.locator("#visit-town").waitFor();
    assert.match(await page.locator("#sheet-purse").innerText(), /No coin/);
    assert.doesNotMatch(
      await page.locator("#sheet-body").innerText(),
      /Light crossbow|bolts/,
    );
  },
);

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
