import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { launch } from "./fixtures/session-layout.mjs";
import { potionCellar } from "./fixtures/modules.mjs";
import { findsYard } from "./fixtures/finds-yard.mjs";
import { packedBarrow } from "./fixtures/packed-barrow.mjs";
import {
  attackChip,
  castAt,
  clickAction,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

test(
  "Mira takes Greater Healing and Aid into play and keeps only the unused town potion",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-aid-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
    );
    Object.assign(data.characters[0].sheet, { hp: 1, purse: 60000 });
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
    const potion = "buy:potion-of-greater-healing";
    for (const id of [potion, "buy:scroll-aid", potion]) {
      await visit.click();
      await offers.selectOption(id);
      assert.match(
        await page.locator("#market-preview").innerText(),
        id === potion
          ? /0\.5 lb.*4d4 \+ 4/
          : /\+5 maximum and current hit points/,
      );
      await page.getByRole("button", { name: "Buy for 200 gp" }).click();
      await offers.waitFor({ state: "hidden" });
    }
    assert.equal(
      await page.locator("#magic-items button[data-scroll]").count(),
      0,
    );
    await startAdventure(page, packedBarrow.id);
    await clickAction(page, "examine", "scratched-lintel");
    await clickAction(page, "take", "healing-potion-1");
    await clickAction(page, "read", "town:2");
    const hp = page.locator("#character-hp");
    assert.match(await hp.textContent(), /HP 6\/29/);
    await clickAction(page, "use", "town:1");
    await page.reload();
    await page.locator("#log li").first().waitFor();
    assert.match(await hp.textContent(), /HP (1[4-9]|2[0-6])\/29/);
    const pack = await page.locator("#inventory").innerText();
    assert.match(pack, /Potion of Healing/);
    assert.match(pack, /Potion of Greater Healing \(town\)/);
    assert.doesNotMatch(pack, /Spell Scroll/);
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending-next").click();
    await visit.waitFor();
    const { sheet } = JSON.parse(await readFile(libraryPath, "utf8"))
      .characters[0];
    assert.deepEqual(sheet.magicItems, [
      { id: "town:3", potion: "potion-of-greater-healing" },
    ]);
    assert.equal(sheet.purse, 0);
    assert.deepEqual(sheet.finds, []);
  },
);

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
  "Vela can buy two Mirror Image scrolls, copy one for 100 gp and prepare it after a restart",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-mirror-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-vela.json", "utf8"),
    );
    data.characters[0].sheet.purse = 50000;
    await writeFile(libraryPath, JSON.stringify(data));
    const start = () =>
      startFifthBrowserServer({
        libraryPath,
        seed: 0,
        adventures: [potionCellar],
        qualifies: () => true,
      });
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    const open = async (url) => {
      await page.goto(url);
      await page.locator(".open-character").click();
      await page.locator("#visit-town").waitFor();
    };
    const choose = async () => {
      await page.locator("#visit-town").click();
      await page
        .getByLabel("Market offers")
        .selectOption("buy:scroll-mirror-image");
      return page.locator("#market-preview").innerText();
    };
    const server = await start();
    try {
      await open(server.url);
      for (let i = 0; i < 2; i++) {
        const preview = await choose();
        assert.match(preview, /no slot/);
        assert.match(preview, /copy.*100 gp.*300 gp total/i);
        await page.getByRole("button", { name: "Buy for 200 gp" }).click();
        await page.locator("#market-offers").waitFor({ state: "hidden" });
      }
    } finally {
      await server.close();
    }
    const restarted = await start();
    t.after(() => restarted.close());
    await open(restarted.url);
    const copy = page.getByRole("button", {
      name: /Copy .*Mirror Image.*100 gp/,
    });
    assert.equal(await copy.count(), 2);
    assert.equal(await page.locator("#sheet-purse").innerText(), "100 gp");
    await copy.first().click();
    await page.locator("#prepared-mirror-image").waitFor();
    assert.ok(await copy.isDisabled());
    const current = JSON.parse(await readFile(libraryPath, "utf8"));
    for (const [scrollId, reason] of [
      ["town:1", /no such spell scroll/],
      ["town:2", /spellbook already/],
    ]) {
      const result = await page.request.post(
        restarted.url + "/api/5e/characters/copy-scroll",
        {
          headers: { Origin: restarted.url },
          data: {
            revision: current.revision,
            characterId: current.characters[0].sheet.id,
            scrollId,
          },
        },
      );
      assert.match((await result.json()).error, reason);
    }
    assert.deepEqual(JSON.parse(await readFile(libraryPath, "utf8")), current);
    assert.match(
      await page.locator("#magic-items").innerText(),
      /in the spellbook already/,
    );
    const known = await choose();
    assert.match(known, /already in your spellbook/i);
    assert.doesNotMatch(known, /300 gp total/);
    await page.keyboard.press("Escape");
    await page.locator("#prepared-shield").uncheck();
    await page.locator("#prepared-mirror-image").check();
    await page.locator("#save-prepared").click();
    await page
      .locator("#feedback")
      .filter({ hasText: "prepared spells are changed" })
      .waitFor();
    const { sheet } = JSON.parse(await readFile(libraryPath, "utf8"))
      .characters[0];
    assert.deepEqual(sheet.copiedSpells, ["mirror-image"]);
    assert.ok(sheet.spells.prepared.includes("mirror-image"));
    assert.deepEqual(sheet.magicItems, [
      { id: "town:2", scroll: "mirror-image" },
    ]);
    assert.equal(sheet.purse, 0);
    await startAdventure(page, potionCellar.id);
    await clickAction(page, "move", "cellar");
    await clickAction(page, "cast-item");
    assert.match(
      await page.locator("#log").innerText(),
      /Spell Scroll \(Mirror Image\).*used up/,
    );
    assert.equal(await page.locator("#item-cast-spell").count(), 0);
    await page.goBack();
    await page.locator("#abandon-adventure").click();
    await page.locator("#confirm-abandon").click();
    await page.locator("#visit-town").waitFor();
    assert.deepEqual(
      JSON.parse(await readFile(libraryPath, "utf8")).characters[0].sheet,
      sheet,
    );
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

test(
  "level-three armour comparisons match play, reload and stowed resale for a Rogue and both Cleric orders",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-armour-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-vex.json", "utf8"),
    );
    data.characters[0].sheet.purse = 4500;
    data.characters[0].sheet.equipment = ["leather", "club", "dagger"];
    const [mira] = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
    ).characters;
    mira.sheet.purse = 7500;
    const ivy = structuredClone(mira);
    Object.assign(ivy.sheet, {
      id: "d".repeat(32),
      name: "Ivy",
      divineOrder: "thaumaturge",
    });
    ivy.sheet.spells.cantrips.push("thaumaturgy");
    data.characters.push(mira, ivy);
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
    const visit = page.locator("#visit-town");
    const offers = page.getByLabel("Market offers");
    const preview = page.locator("#market-preview");
    const confirm = page.locator("#market-confirm");
    const open = async (name) => {
      await page.goto(server.url);
      await page.locator(".open-character").filter({ hasText: name }).click();
      await visit.click();
      await offers.waitFor();
    };
    const compare = async (id) => {
      await offers.selectOption("buy:" + id);
      return preview.innerText();
    };
    const buy = async (price) => {
      assert.equal(await confirm.innerText(), "Buy for " + price);
      await confirm.click();
      await offers.waitFor({ state: "hidden" });
    };
    const wear = async (id, expected) => {
      await startAdventure(page, packedBarrow.id);
      await clickAction(page, "equip", id);
      await page.reload();
      await page.locator("#log li").first().waitFor();
      assert.match(await page.locator("#gear-numbers").innerText(), expected);
      await page.locator("#leave-controls button").click();
      await page.locator("#confirm-leave").click();
      await page.locator("#ending-next").click();
      await visit.click();
      await offers.waitFor();
      assert.equal(
        await offers.locator('option[value="sell:' + id + '"]').count(),
        0,
      );
    };
    await open("Ivy");
    const untrained = await compare("chain-mail");
    assert.match(untrained, /not trained with heavy armour/);
    assert.match(untrained, /If worn:[\s\S]*AC 18.*can't cast spells/);
    await buy("75 gp");
    await startAdventure(page, packedBarrow.id);
    await clickAction(page, "equip", "chain-mail");
    await page.reload();
    await page.locator("#log li").first().waitFor();
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /can't cast spells/,
    );
    const cast = page.locator("button.act[data-action=cast]");
    assert.ok(await cast.isDisabled());
    assert.match(
      await page.locator("#cast-spell").innerText(),
      /Untrained armour/,
    );
    await clickAction(page, "unequip", "chain-mail");
    assert.ok(await cast.isEnabled());
    await page.locator("#cast-spell").selectOption({ label: "Guidance" });
    await clickAction(page, "cast");
    assert.match(
      await page.locator("#log li.newest").innerText(),
      /You cast Guidance/,
    );
    await open("Vex");
    const heavy = await compare("chain-mail");
    assert.match(
      heavy,
      /speed −10 ft.*Strength below 13.*Stealth disadvantage/,
    );
    assert.match(heavy, /not trained with heavy armour/);
    assert.match(heavy, /need 30 gp more/);
    assert.match(
      heavy,
      /Now: Club [\s\S]*Sneak Attack possible with advantage.*Dagger only/,
    );
    assert.match(heavy, /If worn:[\s\S]*No Sneak Attack.*disadvantage/);
    assert.ok(await confirm.isDisabled());
    const light = await compare("studded-leather");
    assert.match(light, /trained with light armour/);
    assert.match(light, /AC 12 \+ Dexterity modifier/);
    assert.match(light, /AC 15[\s\S]*If worn:[\s\S]*AC 16/);
    assert.doesNotMatch(light, /Stealth disadvantage|speed −10/);
    assert.match(light, /0 cp · Carrying 27 lb/);
    await buy("45 gp");
    await wear("studded-leather", /AC 16.*studded leather armour/);
    assert.match(
      await compare("leather"),
      /Wearing this would lower your AC by 1/,
    );
    assert.match(await compare("chain-mail"), /Your AC would stay at 16/);
    await page.keyboard.press("Escape");
    await wear("leather", /AC 15.*leather armour/);
    await offers.selectOption("sell:studded-leather");
    assert.equal(await confirm.innerText(), "Sell for 22 gp 5 sp");
    await confirm.click();
    await offers.waitFor({ state: "hidden" });
    await page.reload();
    await visit.waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "22 gp 5 sp");
    assert.doesNotMatch(
      await page.locator("#sheet-body").innerText(),
      /Studded leather armour/i,
    );
    await open("Mira");
    const mail = await compare("chain-mail");
    assert.match(mail, /You are trained with heavy armour/);
    assert.match(
      mail,
      /AC 16[\s\S]*If worn:[\s\S]*AC 18, Stealth disadvantage/,
    );
    assert.doesNotMatch(mail, /speed −10/);
    assert.match(mail, /0 cp · Carrying 85 lb/);
    await buy("75 gp");
    await wear("chain-mail", /AC 18.*chain mail.*shield.*Stealth disadvantage/);
    assert.match(
      await compare("studded-leather"),
      /Wearing this would lower your AC by 3/,
    );
    assert.match(await compare("chain-mail"), /Already equipped/);
  },
);

test(
  "the armourer shows future stock, the shield trade-off and the attack actually wielded",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "armourer-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
    );
    const ada = data.characters[0].sheet;
    ada.purse = 5000;
    ada.equipment.push("shield");
    ada.fightingStyle = "great-weapon-fighting";
    const [bea] = JSON.parse(
      await readFile("tests/fixtures/libraries/level-2-ada.json", "utf8"),
    ).characters;
    Object.assign(bea.sheet, {
      id: "b".repeat(32),
      name: "Bea",
      level: 1,
      xp: 0,
      hp: 12,
      purse: 5000,
    });
    data.characters.push(bea);
    await writeFile(libraryPath, JSON.stringify(data));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [potionCellar],
      qualifies: () => true,
    });
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 320, height: 720 },
    });
    const offers = page.getByLabel("Market offers");
    const preview = page.locator("#market-preview");
    const confirm = page.locator("#market-confirm");
    const visit = page.locator("#visit-town");
    const open = async (name) => {
      await page.goto(server.url);
      await page.locator(".open-character").filter({ hasText: name }).click();
      await visit.click();
      await offers.waitFor();
    };
    await open("Bea");
    assert.match(
      await offers.locator('[value="buy:longbow+arrows"]').innerText(),
      /Level 2.*Longbow.*51 gp/,
    );
    for (const [item, price] of [
      ["studded-leather", "45 gp"],
      ["chain-mail", "75 gp"],
    ]) {
      await offers.selectOption("buy:" + item);
      assert.match(await preview.innerText(), /Available from level 3/);
      assert.ok((await preview.innerText()).includes(price));
      assert.ok(await confirm.isDisabled());
    }
    await offers.selectOption("buy:greatsword");
    assert.match(await preview.innerText(), /Available from level 2/);
    assert.ok(await confirm.isDisabled());
    await offers.selectOption("buy:shield");
    assert.ok(await confirm.isEnabled());
    await page.keyboard.press("Escape");
    await open("Ada");
    await offers.selectOption("buy:longbow+arrows");
    assert.match(await preview.innerText(), /need 1 gp more/);
    await offers.selectOption("buy:light-crossbow+bolts");
    assert.match(await preview.innerText(), /Loading.*one shot.*Extra Attack/);
    assert.match(await preview.innerText(), /0 bolts.*20 bolts/);
    await offers.selectOption("buy:longsword");
    assert.match(
      await preview.innerText(),
      /Longsword \+7 to hit, 1d8 \+ 4 slashing, Sap/,
    );
    await offers.selectOption("buy:greatsword");
    const quote = await preview.innerText();
    assert.match(quote, /[Uu]nequip.*shield.*lose 2 AC/);
    assert.match(quote, /Now: Mace \+7 to hit/);
    assert.match(quote, /AC 15/);
    assert.match(
      quote,
      /If wielded: Greatsword \+7 to hit, 2d6 \+ 4 slashing, two-handed/,
    );
    assert.match(quote, /AC 13/);
    assert.match(quote, /Great Weapon Fighting.*active/);
    assert.match(quote, /0 cp · Carrying 26 lb/);
    assert.ok(
      await page
        .locator("#town-market")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    assert.equal(await page.locator("#sheet-purse").innerText(), "50 gp");
    await visit.click();
    await offers.selectOption("buy:greatsword");
    await confirm.click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Bought Greatsword" })
      .waitFor();
    await page.reload();
    await visit.waitFor();
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Carried: Greatsword/,
    );
    await startAdventure(page, potionCellar.id);
    await clickAction(page, "unequip", "shield");
    await clickAction(page, "swap", "greatsword");
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /AC 13.*Greatsword.*2d6/,
    );
    assert.deepEqual(
      JSON.parse(await readFile(libraryPath, "utf8")).characters[1],
      bea,
    );
  },
);

test(
  "a level-two Cleric can buy and read Guiding Bolt after a restart without preparing it",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-bolt-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-3-mira.json", "utf8"),
    );
    const mira = data.characters[0].sheet;
    Object.assign(mira, { purse: 5000, level: 2, xp: 300, hp: 17 });
    mira.spells.prepared = [
      "bless",
      "cure-wounds",
      "healing-word",
      "inflict-wounds",
      "shield-of-faith",
    ];
    await writeFile(libraryPath, JSON.stringify(data));
    const start = () =>
      startFifthBrowserServer({
        libraryPath,
        seed: 0,
        adventures: [potionCellar],
        qualifies: () => true,
      });
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    const open = async (url) => {
      await page.goto(url);
      await page.locator(".open-character").click();
      await page.locator("#visit-town").waitFor();
    };
    const server = await start();
    try {
      await open(server.url);
      await page.locator("#visit-town").click();
      await page
        .getByLabel("Market offers")
        .selectOption("buy:scroll-guiding-bolt");
      const preview = await page.locator("#market-preview").innerText();
      assert.match(preview, /4d6 radiant/);
      assert.match(preview, /no slot/);
      await page.getByRole("button", { name: "Buy for 50 gp" }).click();
      await page
        .locator("#feedback")
        .filter({ hasText: "Bought Spell Scroll (Guiding Bolt)" })
        .waitFor();
    } finally {
      await server.close();
    }
    const restarted = await start();
    t.after(() => restarted.close());
    await open(restarted.url);
    assert.match(
      await page.locator("#magic-items").innerText(),
      /Guiding Bolt/,
    );
    await startAdventure(page, potionCellar.id);
    await clickAction(page, "move", "cellar");
    const chip = attackChip(page, "cast:guiding-bolt:town:1");
    assert.ok(await chip.isVisible());
    await castAt(page, "guiding-bolt", "goblin", { item: "town:1" });
    assert.equal(await chip.count(), 0);
    assert.match(await page.locator("#log").innerText(), /Guiding Bolt/);
    await page.reload();
    await page.locator("#log li").first().waitFor();
    assert.equal(await chip.count(), 0);
    assert.equal(
      await page.locator('#inventory [data-id="town:1"]').count(),
      0,
    );
  },
);

test(
  "the armourer compares wielding a weapon and equipping a second Light weapon",
  { timeout: 180000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "town-light-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const libraryPath = join(dir, "characters.json");
    const data = JSON.parse(
      await readFile("tests/fixtures/libraries/level-2-vex.json", "utf8"),
    );
    const vex = data.characters[0].sheet;
    Object.assign(vex, { equipment: ["leather", "dagger"], purse: 1000 });
    vex.abilityRolls.dexterity = [4, 3, 3, 1];
    vex.abilities.dexterity = 12;
    await writeFile(libraryPath, JSON.stringify(data));
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [potionCellar],
      qualifies: () => true,
    });
    t.after(() => server.close());
    const browser = await launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.goto(server.url);
    await page.locator(".open-character").click();
    await page.locator("#visit-town").click();
    const preview = page.locator("#market-preview");
    const offers = page.getByLabel("Market offers");
    await offers.selectOption("buy:longbow");
    assert.match(
      await preview.innerText(),
      /If wielded: Longbow[\s\S]*No Sneak Attack.*disadvantage/,
    );
    await offers.selectOption("buy:club");
    assert.match(
      await preview.innerText(),
      /If equipped: Dagger [\s\S]*Sneak Attack possible with advantage.*Dagger/,
    );
    await offers.selectOption("buy:shortsword");
    assert.match(await preview.innerText(), /If wielded: Shortsword/);
    assert.match(
      await preview.innerText(),
      /If equipped: Dagger .*; Shortsword .*as an extra attack/,
    );
    await offers.selectOption("buy:dagger");
    assert.match(
      await preview.innerText(),
      /If equipped: Dagger .*; Dagger .*Nick as an extra attack/,
    );
    await page.locator("#market-confirm").click();
    await offers.waitFor({ state: "hidden" });
    await startAdventure(page, potionCellar.id);
    await clickAction(page, "equip", "dagger");
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /Dagger.*Dagger/,
    );
  },
);
