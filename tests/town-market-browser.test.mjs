import {
  inspectOffer,
  marketCaster,
  picture,
  leaveTown,
  tradeInTown,
} from "./fixtures/town-market.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { acquireFileLock } from "../dist/file-lock.js";
import { launch } from "./fixtures/session-layout.mjs";
import { potionCellar } from "./fixtures/modules.mjs";
import { findsYard } from "./fixtures/finds-yard.mjs";
import { packedBarrow } from "./fixtures/packed-barrow.mjs";
import {
  attackChip,
  castArea,
  castAt,
  clickAction,
  startAdventure,
} from "./fixtures/browser-journey.mjs";

async function townLibrary(t, fixture) {
  const dir = await mkdtemp(join(tmpdir(), "town-market-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const libraryPath = join(dir, "characters.json");
  const data = JSON.parse(
    await readFile("tests/fixtures/libraries/" + fixture + ".json", "utf8"),
  );
  return {
    data,
    async save() {
      await writeFile(libraryPath, JSON.stringify(data));
      return libraryPath;
    },
  };
}

/** Start with the first character and reopen the same library after a server restart. */
async function openTown(t, libraryPath, adventure = potionCellar, options) {
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage(options);
  const start = async () => {
    const server = await startFifthBrowserServer({
      libraryPath,
      seed: 0,
      adventures: [adventure],
      qualifies: () => true,
    });
    let closing;
    const close = () => (closing ??= server.close());
    t.after(close);
    await page.goto(server.url);
    await page.locator(".open-character").first().click();
    await page.locator("#visit-town").waitFor();
    return { url: server.url, close };
  };
  const first = await start();
  return {
    page,
    async restart() {
      await first.close();
      return start();
    },
  };
}

test(
  "narrow touch shopping keeps each list's selection and place through a sale and equipment change",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
    const hero = data.characters[0].sheet;
    hero.purse = 10000;
    hero.finds = ["yard/gem", "yard/horn", "yard/crown"];
    hero.treasure = hero.finds.map((id, index) => ({
      id,
      name: ["Turquoise", "Horn", "Crown" + "stone".repeat(11)][index],
      description: "A treasure.",
      value: index === 2 ? 9999999 : 1000,
    }));
    const libraryPath = await save();
    const { page } = await openTown(t, libraryPath, potionCellar, {
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Visit town").tap();
    const market = page.getByRole("region", { name: "Town market" });
    const shield = button(/^Shield .*10 gp/);
    const gem = button(/^Turquoise .*10 gp/);
    const stock = button("Stock");
    const pack = button("Your possessions");
    await shield.scrollIntoViewIfNeeded();
    const shieldPosition = await shield.boundingBox();
    await shield.tap();
    await pack.tap();
    const crown = button(/^Crownstone.*99/);
    await crown.tap();
    const overflow = () =>
      market.evaluate((el) =>
        [...el.querySelectorAll("*"), el, document.documentElement]
          .filter(
            (node) =>
              node.clientWidth && node.scrollWidth > node.clientWidth + 1,
          )
          .map((node) => node.innerText),
      );
    assert.deepEqual(await overflow(), []);
    await button(/^Sell for 99999/).tap();
    assert.deepEqual(await overflow(), []);
    await button("Cancel").tap();
    await button("Back to possessions").tap();
    await gem.scrollIntoViewIfNeeded();
    const gemPosition = await gem.boundingBox();
    await gem.tap();
    await stock.tap();
    assert.equal(await shield.getAttribute("aria-pressed"), "true");
    assert.deepEqual(await shield.boundingBox(), shieldPosition);
    await pack.tap();
    assert.equal(await gem.getAttribute("aria-pressed"), "true");
    assert.deepEqual(await gem.boundingBox(), gemPosition);
    await gem.tap();
    await button(/^Sell for 10 gp/).tap();
    await button(/^Confirm sale/).tap();
    const receipt = page.getByRole("status");
    await receipt.filter({ hasText: /Sold Turquoise.*110 gp/ }).waitFor();
    await stock.tap();
    assert.equal(await shield.getAttribute("aria-pressed"), "true");
    await shield.tap();
    const details = page.getByRole("region", { name: "Item details" });
    async function visibleInDetails(control) {
      const area = await details.boundingBox();
      const box = await control.boundingBox();
      assert.ok(
        box && box.y >= area.y && box.y + box.height <= area.y + area.height,
      );
    }
    const actions = button("Actions");
    assert.ok(
      await actions.isVisible(),
      "A shortcut to actions on a small screen",
    );
    await visibleInDetails(actions);
    await actions.tap();
    const buy = button(/^Buy for 10 gp/);
    await visibleInDetails(buy);
    await buy.tap();
    await receipt.filter({ hasText: /Bought Shield.*100 gp/ }).waitFor();
    await visibleInDetails(actions);
    await actions.tap();
    await visibleInDetails(button("Equip Shield"));
    await button("Equip Shield").tap();
    await receipt.filter({ hasText: /Equipped Shield.*AC 16/ }).waitFor();
    await button("Leave town").tap();
    await button("Visit town").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "100 gp");
  },
);

test(
  "keyboard shopping without artwork at 200% reflow announces changes and keeps the exit reachable",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
    const hero = data.characters[0].sheet;
    hero.purse = 10000;
    hero.finds = ["yard/gem"];
    hero.treasure = [
      {
        id: "yard/gem",
        name: "Turquoise",
        description: "A stone.",
        value: 1000,
      },
    ];
    const libraryPath = await save();
    // Same CSS viewport and pixel density as a 1280 × 720 display at 200% zoom.
    const { page } = await openTown(t, libraryPath, potionCellar, {
      viewport: { width: 640, height: 360 },
      deviceScaleFactor: 2,
    });
    await page.route("**/market/*.webp", (route) => route.abort());
    const market = page.getByRole("region", { name: "Town market" });
    const receipt = market.getByRole("status");
    const button = (name) => market.getByRole("button", { name, exact: true });
    const focused = (locator) =>
      locator.evaluate((el) => el === document.activeElement);
    const press = async (name) => {
      const action = button(name);
      await action.waitFor();
      for (let tries = 0; tries < 60 && !(await focused(action)); tries++) {
        await page.keyboard.press("Tab");
      }
      assert.ok(await focused(action), "Tab to " + name);
      assert.ok(
        await action.evaluate(
          (el) => getComputedStyle(el).outlineStyle !== "none",
        ),
      );
      await page.keyboard.press("Enter");
    };
    await page.getByRole("button", { name: "Visit town" }).press("Enter");
    await market.waitFor();
    assert.equal(
      await receipt.count(),
      1,
      "Receipts have a live region before the first trade",
    );
    await press("Your possessions");
    await press(/^Turquoise/);
    await press(/^Sell for 10 gp/);
    assert.ok(await focused(button("Cancel")));
    const confirmation = await button(/^Confirm sale/).boundingBox();
    assert.ok(
      confirmation.y + confirmation.height <= 360,
      "Both choices should be in view",
    );
    await page.keyboard.press("Escape");
    assert.ok(await focused(button(/^Sell for 10 gp/)));
    await page.keyboard.press("Enter");
    await press(/^Confirm sale/);
    await receipt.filter({ hasText: /Sold Turquoise.*110 gp/ }).waitFor();
    assert.ok(
      await focused(market.getByRole("heading", { name: "Your possessions" })),
    );
    await press("Stock");
    await press(/^Shield .*10 gp/);
    await press(/^Buy for 10 gp/);
    await receipt.filter({ hasText: /Bought Shield.*100 gp/ }).waitFor();
    await press("Equip Shield");
    await receipt.filter({ hasText: /Equipped Shield.*AC 16/ }).waitFor();
    assert.ok((await button("Leave town").boundingBox()).y >= 0);
    await page.keyboard.press("Escape");
    assert.ok(await focused(button(/^Shield .*10 gp/)));
    await page.keyboard.press("Escape");
    await page.locator("#visit-town:focus").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "100 gp");
  },
);

test(
  "changing category or switching to Stock dismisses a sale without stealing focus",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
    data.characters[0].sheet.stowed = ["dagger"];
    const { page } = await openTown(t, await save());
    await page.locator("#visit-town").click();
    const sell = async () => {
      await inspectOffer(page, "sell:dagger");
      await page.getByRole("button", { name: /Sell for 1 gp/ }).click();
      await page.getByRole("button", { name: "Cancel" }).waitFor();
    };
    const dismissed = async (control) => {
      assert.equal(
        await page.getByRole("button", { name: /Confirm sale/ }).count(),
        0,
      );
      assert.ok(await control.evaluate((el) => el === document.activeElement));
    };
    await sell();
    const category = page.getByRole("combobox", { name: "Category" });
    await category.focus();
    await category.selectOption({ label: "Tools" });
    await dismissed(category);
    await page.setViewportSize({ width: 320, height: 568 });
    await sell();
    const stock = page.getByRole("button", { name: "Stock", exact: true });
    await stock.press("Enter");
    await dismissed(stock);
  },
);

test(
  "Ada recognises the same goods in stock and possessions and can also trade with illustrations blocked",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
    const hero = data.characters[0].sheet;
    hero.purse = 10000;
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.getByRole("button", { name: "Visit town" }).click();
    const market = page.getByRole("region", {
      name: "Town market",
      exact: true,
    });
    await market.waitFor();
    await picture(market.getByRole("img", { name: /shopkeeper/i }), "stall");
    for (const [key, name, price] of [
      ["shield", /^Shield\b/, "10 gp"],
      ["potion-of-healing", /^Potion of Healing\b/, "50 gp"],
    ]) {
      const stock = market.getByRole("region", { name: "Stock" });
      const pack = market.getByRole("region", { name: "Your possessions" });
      const detail = market.getByRole("region", { name: "Item details" });
      const row = stock.getByRole("button", { name });
      await row.click();
      await picture(row.locator("img[alt='']"), key);
      await picture(
        detail.getByRole("heading", { name }).locator("img[alt='']"),
        key,
      );
      if (key === "shield") {
        const current = detail.getByText(/^Now: Mace/);
        const proposed = detail.getByText(/^With shield: Mace/);
        await picture(current.locator("img[src$='/mace.webp']"), "mace");
        await picture(proposed.locator("img[src$='/shield.webp']"), "shield");
      }
      await tradeInTown(page, "Buy for " + price);
      await picture(
        pack.getByRole("button", { name }).locator("img[alt='']"),
        key,
      );
    }
    await leaveTown(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.route("**/market/*.webp", (route) => route.abort());
    await restart();
    await page.getByRole("button", { name: "Visit town" }).click();
    await inspectOffer(page, "buy:dagger");
    await market.getByRole("heading", { name: /^Dagger.*2 gp/ }).waitFor();
    await tradeInTown(page, "Buy for 2 gp");
    await leaveTown(page);
    assert.equal(await page.locator("#sheet-purse").innerText(), "38 gp");
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Carried: Shield, Dagger/,
    );
  },
);

async function interruptedVisit(t) {
  const { data, save } = await townLibrary(t, "level-5-ada");
  const ada = data.characters[0].sheet;
  ada.purse = 10000;
  const bea = { ...ada, name: "Bea", id: "b".repeat(32) };
  data.characters.push({ sheet: bea, revision: 1 });
  const libraryPath = await save();
  const { page } = await openTown(t, libraryPath);
  await page.getByRole("button", { name: "Visit town" }).click();
  await inspectOffer(page, "buy:light-crossbow+bolts");
  return { page, libraryPath, ada, bea };
}

test(
  "interrupted trades require a new decision after price and character changes in another tab",
  { timeout: 180000 },
  async (t) => {
    const { page, libraryPath, ada, bea } = await interruptedVisit(t);
    const other = await page.context().browser().newPage();
    await other.goto(new URL("/#settings", page.url()).href);
    await other.locator("#setting-merchantPrices-2").check();
    await other.getByRole("status").filter({ hasText: "Saved." }).waitFor();
    await page.getByRole("button", { name: /Buy for 26 gp/ }).click();
    const notice = page.getByRole("alert");
    await notice.filter({ hasText: /terms changed/i }).waitFor();
    assert.doesNotMatch(await notice.innerText(), /reopen/i);
    const buy = page.getByRole("button", { name: /Buy for 52 gp/ });
    await buy.waitFor();
    const town = page.getByRole("region", { name: "Town market" });
    assert.match(await town.innerText(), /Purse 100 gp/);
    await other.goto(page.url());
    await inspectOffer(other, "buy:shield");
    await tradeInTown(other, "Buy for 20 gp");
    await buy.click();
    await notice.filter({ hasText: /stale/i }).waitFor();
    await town.filter({ hasText: "Purse 80 gp" }).waitFor();
    await tradeInTown(page, "Buy for 52 gp");
    await page.reload();
    await town.filter({ hasText: "Purse 28 gp" }).waitFor();
    const { characters } = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.deepEqual(characters[0].sheet, {
      ...ada,
      purse: 2800,
      stowed: ["shield", "light-crossbow"],
      ammunition: { arrows: 0, bolts: 20 },
    });
    assert.deepEqual(characters[1].sheet, bea);
  },
);

test(
  "interrupted bundle response, busy storage and failed gear refresh never replay a write",
  { timeout: 180000 },
  async (t) => {
    const { page, libraryPath, ada, bea } = await interruptedVisit(t);
    const town = page.getByRole("region", { name: "Town market" });
    const alert = town.getByRole("alert");
    const market = "**/characters/market";
    // Drop the response only after the real server committed the whole bundle.
    await page.route(
      market,
      async (route) => {
        const saved = await route.fetch();
        assert.ok(saved.ok());
        await route.abort();
      },
      { times: 1 },
    );
    await town.getByRole("button", { name: /Buy for 26 gp/ }).dblclick();
    await town.filter({ hasText: "Purse 74 gp" }).waitFor();
    assert.match(await alert.innerText(), /no confirmation|response lost/i);
    await inspectOffer(page, "sell:light-crossbow");
    const wield = town.getByRole("button", { name: "Wield Light crossbow" });
    const unlock = await acquireFileLock(libraryPath);
    try {
      await wield.click();
      await alert.filter({ hasText: /storage is busy.*refreshed/i }).waitFor();
      assert.match(await town.innerText(), /AC 14.*Mace/);
      assert.ok(await wield.isEnabled());
    } finally {
      await unlock();
    }
    // This time the gear change succeeds but the next quote never arrives.
    await page.route(market, (route) => route.abort(), { times: 1 });
    await wield.dblclick();
    await alert.filter({ hasText: /gear saved.*could not refresh/i }).waitFor();
    assert.match(
      await town.getByRole("status").innerText(),
      /Wielded Light crossbow/,
    );
    assert.ok(
      await town.getByRole("button", { name: "Leave town" }).isEnabled(),
    );
    await town.getByRole("button", { name: "Retry refresh" }).click();
    await town.filter({ hasText: /AC 14.*Light crossbow/ }).waitFor();
    await page.reload();
    await town.filter({ hasText: "Purse 74 gp" }).waitFor();
    assert.match(await town.innerText(), /20 bolts/);
    const { characters } = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.deepEqual(characters[0].sheet, {
      ...ada,
      purse: 7400,
      equipment: ["leather", "light-crossbow"],
      stowed: ["mace"],
      ammunition: { arrows: 0, bolts: 20 },
    });
    assert.deepEqual(characters[1].sheet, bea);
  },
);

test(
  "an interrupted sale allows Back and ignores a late receipt while shopping as Bea",
  { timeout: 180000 },
  async (t) => {
    const { page, libraryPath, ada, bea } = await interruptedVisit(t);
    await inspectOffer(page, "buy:dagger");
    await tradeInTown(page, "Buy for 2 gp");
    await tradeInTown(page, "Buy another for 2 gp");
    await inspectOffer(page, "sell:dagger");
    await page.getByRole("button", { name: /Sell for 1 gp/ }).click();
    const committed = Promise.withResolvers();
    const release = Promise.withResolvers();
    await page.route(
      "**/characters/market",
      async (route) => {
        const response = await route.fetch();
        committed.resolve(response.ok());
        await release.promise;
        await route.fulfill({ response });
      },
      { times: 1 },
    );
    const town = page.getByRole("region", { name: "Town market" });
    try {
      await town.getByRole("button", { name: /Confirm sale/ }).dblclick();
      assert.ok(await committed.promise);
      assert.ok(
        await town.getByRole("button", { name: "Leave town" }).isVisible(),
      );
      await page.goBack();
      await page.locator("#visit-town:focus").waitFor();
      assert.equal(await page.locator("#sheet-purse").innerText(), "97 gp");
      await page.getByRole("link", { name: "Characters" }).click();
      await page.locator(".open-character").filter({ hasText: "Bea" }).click();
      await page.getByRole("button", { name: "Visit town" }).click();
      await inspectOffer(page, "buy:shield");
    } finally {
      release.resolve();
    }
    await tradeInTown(page, "Buy for 10 gp");
    await page.reload();
    await town.filter({ hasText: "Purse 90 gp" }).waitFor();
    const { characters } = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.deepEqual(characters[0].sheet, {
      ...ada,
      purse: 9700,
      stowed: ["dagger"],
    });
    assert.deepEqual(characters[1].sheet, {
      ...bea,
      purse: 9000,
      stowed: ["shield"],
    });
  },
);

test(
  "an interrupted double click cannot buy a second bundle even if the receipt arrives between clicks",
  { timeout: 180000 },
  async (t) => {
    const { page } = await interruptedVisit(t);
    await tradeInTown(page, "Buy for 26 gp");
    // Deliver the second click of the same gesture to the refreshed Buy button.
    await page
      .getByRole("button", { name: /Buy another for 26 gp/ })
      .dispatchEvent("click", { detail: 2 });
    const town = page.getByRole("region", { name: "Town market" });
    assert.match(await town.getByRole("status").innerText(), /Bought.*74 gp/);
    await leaveTown(page);
    assert.equal(await page.locator("#sheet-purse").innerText(), "74 gp");
  },
);

test(
  "an old town visit redirects to the character who is now adventuring or defeated",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-2-ada");
    const ada = data.characters[0].sheet;
    const bea = { ...ada, name: "Bea", id: "b".repeat(32), hp: 0 };
    data.characters.push({ sheet: bea, revision: 1, defeated: true });
    const libraryPath = await save();
    const { page } = await openTown(t, libraryPath);
    const sheetUrl = page.url();
    const visit = page.getByRole("button", { name: "Visit town" });
    await visit.click();
    await page.getByRole("heading", { name: "Town market" }).waitFor();
    const townUrl = page.url();
    const shoppers = await Promise.all(
      ["Leave town", "Back"].map(async (exit) => {
        const tab = await page.context().browser().newPage();
        await tab.goto(sheetUrl);
        await tab.locator("#visit-town").click();
        await tab.getByRole("heading", { name: "Town market" }).waitFor();
        return { tab, exit };
      }),
    );
    await page.goBack();
    const other = await page.context().browser().newPage();
    await other.goto(sheetUrl);
    await startAdventure(other, potionCellar.id);
    for (const { tab, exit } of shoppers) {
      if (exit === "Back") {
        await tab.goBack();
      } else {
        await tab.getByRole("button", { name: exit }).click();
      }
      await tab.locator("#sheet").waitFor();
      assert.ok(await tab.locator("#visit-town").isHidden(), exit);
      assert.ok(await tab.locator("#abandon-adventure").isVisible(), exit);
      assert.match(
        await tab.locator("#feedback").innerText(),
        /town unavailable.*adventure/i,
      );
    }
    await page.goForward();
    const notice = page.locator("#feedback");
    await notice.waitFor();
    assert.match(await notice.innerText(), /town unavailable.*adventure/i);
    assert.ok(await visit.isHidden());
    assert.ok(await page.locator("#abandon-adventure").isVisible());
    await page.goto(townUrl.replace(ada.id, bea.id));
    await notice.filter({ hasText: /town unavailable.*defeated/i }).waitFor();
    assert.equal(await page.locator("#sheet-name").innerText(), "Bea");
    assert.ok(await visit.isHidden());
    const origin = new URL(sheetUrl).origin;
    const { revision } = JSON.parse(await readFile(libraryPath, "utf8"));
    for (const characterId of [ada.id, bea.id]) {
      const response = await page.request.post(
        origin + "/api/5e/characters/market",
        {
          headers: { Origin: origin },
          data: { characterId, revision },
        },
      );
      assert.match((await response.json()).error, /Town unavailable/);
    }
    await page.goto(townUrl.replace(ada.id, "c".repeat(32)));
    await notice.filter({ hasText: /no longer exists/ }).waitFor();
    assert.ok(await page.locator("#library").isVisible());
  },
);

test(
  "Ada buys a bundle, sells a find and trades a dagger in one visit",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
    const hero = data.characters[0].sheet;
    const gem = "yard/turquoise";
    hero.purse = 10000;
    hero.finds = [gem];
    hero.treasure = [
      {
        id: gem,
        name: "Turquoise",
        description: "A polished gem.",
        value: 1000,
      },
    ];
    const other = structuredClone(data.characters[0]);
    other.sheet.id = "b".repeat(32);
    other.sheet.name = "Bea";
    data.characters.push(other);
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.getByRole("button", { name: "Visit town" }).press("Enter");
    const market = page.getByRole("region", {
      name: "Town market",
      exact: true,
    });
    await page.getByRole("heading", { name: "Town market" }).waitFor();
    assert.ok(await market.isVisible());
    assert.match(await market.innerText(), /Ada.*Level 5 Fighter.*AC 14.*Mace/);
    assert.match(await market.innerText(), /100 gp/);
    const stock = market.getByRole("region", { name: "Stock", exact: true });
    const category = stock.getByLabel("Category");
    await category.selectOption({ label: "Ranged weapons" });
    assert.ok(
      await stock.getByRole("button", { name: /Shortbow.*25 gp/ }).isVisible(),
    );
    assert.equal(
      await stock.getByRole("button", { name: /Dagger/ }).count(),
      0,
    );
    await stock
      .getByRole("button", { name: /Light crossbow \+ Bolts \(20\).*26 gp/ })
      .press("Enter");
    assert.deepEqual(JSON.parse(await readFile(libraryPath, "utf8")), data);
    await market.getByRole("button", { name: /Buy for 26 gp/ }).press("Enter");
    await market
      .getByRole("status")
      .filter({ hasText: /Bought Light crossbow.*74 gp/ })
      .waitFor();
    assert.equal(await category.inputValue(), "Ranged weapons");
    assert.match(
      await market
        .getByRole("region", { name: "Your possessions" })
        .innerText(),
      /20 bolts/,
    );
    assert.match(
      await page.locator("#market-preview").innerText(),
      /If you buy another: 48 gp .*Carrying/,
    );
    assert.ok(
      await market
        .getByRole("button", { name: /Buy another for 26 gp.*Light crossbow/ })
        .isEnabled(),
    );
    await category.selectOption({ label: "All stock" });
    const mail = stock.getByRole("button", { name: /Chain mail.*75 gp/ });
    assert.match(await mail.innerText(), /need 1 gp more/);
    const find = market.getByRole("button", { name: /Turquoise.*Sell.*10 gp/ });
    await find.press("Enter");
    const sell = market.getByRole("button", {
      name: /Sell for 10 gp.*Turquoise/,
    });
    const cancel = market.getByRole("button", { name: "Cancel" });
    await sell.press("Enter");
    const details = market.getByRole("region", { name: "Item details" });
    assert.match(await details.innerText(), /Sell 1 × Turquoise.*10 gp.*84 gp/);
    assert.ok(await cancel.isVisible());
    await cancel.press("Enter");
    assert.ok(
      await sell.evaluate((button) => button === document.activeElement),
    );
    await sell.press("Enter");
    await page.keyboard.press("Escape");
    assert.ok(await sell.isVisible());
    await sell.press("Enter");
    await stock.getByRole("button", { name: /Shortbow.*25 gp/ }).press("Enter");
    assert.equal(await cancel.count(), 0);
    await find.press("Enter");
    await sell.press("Enter");
    await market
      .getByRole("button", { name: /Confirm sale.*Turquoise/ })
      .press("Enter");
    await market
      .getByRole("status")
      .filter({ hasText: /Sold Turquoise.*84 gp/ })
      .waitFor();
    assert.ok(
      await market
        .getByRole("heading", { name: "Your possessions" })
        .evaluate((heading) => heading === document.activeElement),
    );
    assert.equal(await find.count(), 0);
    assert.doesNotMatch(await mail.innerText(), /need/);
    assert.ok(
      await stock
        .getByRole("button", { name: /Light crossbow.*26 gp/ })
        .isVisible(),
    );
    await category.selectOption({ label: "All stock" });
    await stock.getByRole("button", { name: /Dagger.*2 gp/ }).click();
    await market.getByRole("button", { name: /Buy for 2 gp/ }).click();
    await market
      .getByRole("status")
      .filter({ hasText: /Bought Dagger.*82 gp/ })
      .waitFor();
    await inspectOffer(page, "sell:dagger");
    await tradeInTown(page, "Sell for 1 gp");
    await market.getByRole("button", { name: "Leave town" }).click();
    await page.locator("#visit-town:focus").waitFor();
    await restart();
    assert.equal(await page.locator("#sheet-purse").innerText(), "83 gp");
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Carried: Light crossbow.*20 bolts/,
    );
    const { characters } = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.deepEqual(characters[0].sheet, {
      ...hero,
      purse: 8300,
      treasure: [],
      stowed: ["light-crossbow"],
      ammunition: { arrows: 0, bolts: 20 },
    });
    assert.deepEqual(characters[1], other);
  },
);

test(
  "town lists spare copies, protected gear and distinct finds with inspection and empty groups",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
    const hero = data.characters[0].sheet;
    hero.stowed = ["mace", "mace"];
    hero.finds = ["yard/gem", "cave/gem"];
    hero.treasure = hero.finds.map((id) => ({
      id,
      name: "Ruby",
      description: "A red gem.",
      value: 100,
    }));
    const libraryPath = await save();
    const { page } = await openTown(t, libraryPath);
    await page.getByRole("button", { name: "Visit town" }).click();
    const pack = page.getByRole("region", { name: "Your possessions" });
    await pack.waitFor();
    assert.match(await pack.innerText(), /No ammunition/);
    assert.match(await pack.innerText(), /No town supplies/);
    const maces = pack.getByRole("button", { name: /Mace/ });
    assert.equal(await maces.count(), 2);
    await maces.first().click();
    const details = page.getByRole("region", { name: "Item details" });
    assert.match(await details.innerText(), /Equipped/);
    assert.match(await details.innerText(), /bludgeoning/);
    assert.equal(
      await details.getByRole("button", { name: /Sell/ }).count(),
      0,
    );
    assert.match(await maces.last().innerText(), /Mace.*× 2.*Sell.*2 gp 5 sp/s);
    assert.equal(await pack.getByRole("button", { name: /Ruby/ }).count(), 2);
    await pack.getByRole("button", { name: /Ruby.*cave/i }).click();
    assert.match(await details.innerText(), /A red gem/);
  },
);

test(
  "Mira takes Greater Healing and Aid into play and keeps only the unused town potion",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-mira");
    Object.assign(data.characters[0].sheet, { hp: 1, purse: 60000 });
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath, packedBarrow);
    const visit = page.locator("#visit-town");
    await visit.click();
    const potion = "buy:potion-of-greater-healing";
    for (const id of [potion, "buy:scroll-aid", potion]) {
      await inspectOffer(page, id);
      assert.match(
        await page.locator("#market-preview").innerText(),
        id === potion
          ? /0\.5 lb.*4d4 \+ 4/
          : /\+5 maximum and current hit points/,
      );
      assert.match(
        await page.getByRole("region", { name: "Item details" }).innerText(),
        id === potion
          ? /Any class.*adventure.*bonus action/s
          : /Cleric.*exploring.*in a fight/s,
      );
      await tradeInTown(page, "Buy for 200 gp");
    }
    const supplies = page.getByRole("list", { name: "Town supplies" });
    assert.match(await supplies.innerText(), /Greater Healing × 2/);
    assert.match(await supplies.innerText(), /Aid\) × 1/);
    await leaveTown(page);
    await restart();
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
    const { data, save } = await townLibrary(t, "level-3-mira");
    const sheet = data.characters[0].sheet;
    sheet.purse = 20000;
    // Leave enough damage for both heals, even after the best potion roll.
    sheet.hp = 1;
    const libraryPath = await save();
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
    const offers = page.locator("#town-market");
    const preview = page.locator("#market-preview");
    const confirm = page.locator("#market-confirm");
    await visit.click();
    await inspectOffer(page, "buy:scroll-magic-missile");
    assert.match(await preview.innerText(), /not on the Cleric spell list/);
    assert.ok(await confirm.isDisabled());
    const potion = "buy:potion-of-healing";
    const scroll = "buy:scroll-cure-wounds";
    for (const id of [potion, scroll, potion, scroll]) {
      await offers.waitFor();
      await inspectOffer(page, id);
      assert.match(
        await preview.innerText(),
        id === potion ? /0\.5 lb.*2d4/ : /0 lb.*no slot/,
      );
      await tradeInTown(page, "Buy for 50 gp");
    }
    assert.doesNotMatch(
      (await offers.locator('[data-offer^="sell:"]').allTextContents()).join(
        "\n",
      ),
      /Potion|Spell Scroll/,
    );
    await inspectOffer(page, potion);
    assert.ok(await confirm.isDisabled());
    assert.match(await preview.innerText(), /need 50 gp more/);
    await leaveTown(page);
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
  "Vela sees copying costs and known spells on found and purchased scrolls",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-vela");
    const vela = data.characters[0].sheet;
    vela.equipment.push("leather");
    vela.finds = ["yard/spell", "yard/missile"];
    vela.magicItems = [
      { id: "town:1", scroll: "mirror-image" },
      { id: "yard/spell", scroll: "mirror-image" },
      { id: "town:2", scroll: "magic-missile" },
      { id: "yard/missile", scroll: "magic-missile" },
    ];
    const { page } = await openTown(t, await save());
    await page.locator("#visit-town").click();
    const details = page.getByRole("region", { name: "Item details" });
    for (const id of ["town:scroll-mirror-image", "yard/spell"]) {
      await inspectOffer(page, "magic:" + id);
      const text = await details.innerText();
      assert.match(text, /copy.*100 gp.*need 100 gp more to copy/i);
      assert.doesNotMatch(text, /300 gp total/);
      assert.match(text, /can't cast spells.*leather/i);
    }
    for (const id of ["town:scroll-magic-missile", "yard/missile"]) {
      await inspectOffer(page, "magic:" + id);
      assert.match(await details.innerText(), /already in your spellbook/);
    }
  },
);

test(
  "Vela can buy two Mirror Image scrolls, copy one for 100 gp and prepare it after a restart",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-vela");
    const wizard = data.characters[0].sheet;
    wizard.purse = 50000;
    wizard.spellbook.splice(-2); // Still owes two spells from reaching level 3.
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    const choose = async () => {
      await inspectOffer(page, "buy:scroll-mirror-image");
      return page.locator("#market-preview").innerText();
    };
    await page.locator("#visit-town").click();
    for (let i = 0; i < 2; i++) {
      const preview = await choose();
      assert.match(preview, /in a fight only.*no slot/);
      assert.match(preview, /copy.*100 gp.*300 gp total/i);
      await tradeInTown(page, i ? "Buy another for 200 gp" : "Buy for 200 gp");
    }
    const stock = await choose();
    assert.match(stock, /need 200 gp more to do both/);
    await page
      .getByRole("list", { name: "Town supplies" })
      .getByRole("button", { name: /Mirror Image.*× 2/ })
      .click();
    const held = await page
      .getByRole("region", { name: "Item details" })
      .innerText();
    assert.match(held, /copy.*100 gp.*sheet/i);
    assert.doesNotMatch(held, /300 gp total/);
    const restarted = await restart();
    const copy = page.getByRole("button", {
      name: /Copy .*Mirror Image.*100 gp/,
    });
    assert.equal(await copy.count(), 2);
    const choices = page.locator("#adventure-choices");
    assert.match(await choices.innerText(), /Write 2 more spells/);
    const saved = JSON.parse(await readFile(libraryPath, "utf8")).characters[0]
      .sheet;
    assert.deepEqual(saved.spells, wizard.spells);
    assert.deepEqual(saved.spellbook, wizard.spellbook);
    assert.equal(saved.copiedSpells, undefined);
    assert.equal(await page.locator("#sheet-purse").innerText(), "100 gp");
    await copy.first().click();
    await page.locator("#prepared-mirror-image").waitFor();
    assert.ok(await copy.isDisabled());
    assert.match(await choices.innerText(), /Write 2 more spells/);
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
    await page.locator("#visit-town").click();
    const known = await choose();
    assert.match(known, /already in your spellbook/i);
    assert.doesNotMatch(known, /300 gp total/);
    await page.keyboard.press("Escape");
    await page.locator("#spellbook-scorching-ray").check();
    await page.locator("#spellbook-shatter").check();
    await page.locator("#save-spellbook").click();
    await page.locator("#spellbook-card").waitFor({ state: "detached" });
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
    const { data, save } = await townLibrary(t, "level-3-vela");
    data.characters[0].sheet.purse = 2600;
    data.characters.push(
      JSON.parse(
        await readFile("tests/fixtures/libraries/level-5-ada.json", "utf8"),
      ).characters[0],
    );
    const libraryPath = await save();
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
    const offers = page.locator("#town-market");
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
        .getByRole("list", { name: group, exact: true })
        .getByRole("button")
        .allTextContents();
      for (const name of names) {
        assert.ok(
          choices.some((label) => label.includes(name)),
          [name, ...choices].join(", "),
        );
      }
    }
    await inspectOffer(page, "buy:shortsword");
    assert.match(await preview.innerText(), /not proficient/);
    assert.match(await preview.innerText(), /If wielded: Shortsword/);
    assert.match(await preview.innerText(), /Now: Quarterstaff/);
    assert.match(await preview.innerText(), /16 gp · Carrying 7.3 lb/);
    assert.equal(await confirm.innerText(), "Buy for 10 gp");
    await inspectOffer(page, "buy:shield");
    assert.match(await preview.innerText(), /not trained with shields/);
    await inspectOffer(page, "buy:thieves-tools");
    assert.match(await preview.innerText(), /not proficient.*tool checks/i);
    assert.doesNotMatch(await preview.innerText(), /until equipped/);
    await inspectOffer(page, "buy:chain-shirt");
    assert.ok(await confirm.isDisabled());
    assert.match(await preview.innerText(), /need 24 gp more/);
    await inspectOffer(page, "sell:dagger");
    await tradeInTown(page, "Sell for 1 gp");
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Dagger" })
      .waitFor();
    assert.equal(
      await offers.locator('[data-offer="sell:quarterstaff"]').count(),
      0,
    );
    await inspectOffer(page, "buy:light-crossbow");
    assert.match(await preview.innerText(), /no bolts/i);
    await inspectOffer(page, "buy:light-crossbow+bolts");
    assert.doesNotMatch(await preview.innerText(), /no bolts/i);
    assert.match(await preview.innerText(), /1 gp · Carrying 10.5 lb/);
    await confirm.click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Bought Light crossbow" })
      .waitFor();
    await leaveTown(page);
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
    const { data, save } = await townLibrary(t, "level-5-ada");
    const sheet = data.characters[0].sheet;
    const gem = "finds-yard/cart-gem";
    sheet.finds = [gem];
    sheet.treasure = [
      { id: gem, name: "Azurite", description: "A blue gem.", value: 3750 },
    ];
    const libraryPath = await save();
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
      isMobile: true,
      hasTouch: true,
    });
    await page.goto(server.url);
    await page.locator(".open-character").click();
    const visit = page.locator("#visit-town");
    const confirm = page.locator("#market-confirm");
    const preview = page.locator("#market-preview");
    await visit.click();
    await page.getByRole("button", { name: /Shortbow \+ Arrows \(20\)/ }).tap();
    assert.ok(await confirm.isDisabled());
    await page.getByRole("button", { name: "Back to stock" }).tap();
    assert.ok(
      await page
        .getByRole("button", {
          name: /Shortbow \+ Arrows \(20\)/,
          pressed: true,
        })
        .isVisible(),
    );
    assert.match(
      await page.locator("#town-market").innerText(),
      /Unsold treasure 37 gp 5 sp/,
    );
    await inspectOffer(page, "trade:" + gem);
    assert.match(await preview.innerText(), /37 gp 5 sp/);
    await leaveTown(page);
    assert.deepEqual(await read(), sheet);
    await visit.click();
    await inspectOffer(page, "trade:" + gem);
    await confirm.tap();
    await page.getByRole("button", { name: /Confirm sale.*Azurite/ }).tap();
    await page
      .locator("#feedback")
      .filter({ hasText: "Sold Azurite" })
      .waitFor();
    assert.deepEqual((await read()).finds, [gem]);
    assert.deepEqual((await read()).treasure, []);
    await inspectOffer(page, "buy:shortbow+arrows");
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
    await page.goBack();
    await page.locator("#visit-town:focus").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "11 gp 5 sp");
    await page.goForward();
    const market = page.getByRole("region", { name: "Town market" });
    await market.waitFor();
    assert.match(await market.innerText(), /Purse 11 gp 5 sp/);
    await page.reload();
    await market.waitFor();
    assert.match(await market.innerText(), /Purse 11 gp 5 sp/);
    await inspectOffer(page, "sell:shortbow");
    await page.keyboard.press("Escape");
    assert.ok(await market.isVisible());
    assert.ok(await preview.isHidden());
    await page.keyboard.press("Escape");
    await page.locator("#visit-town:focus").waitFor();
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
  "Vex buys, changes and sells armour in one visit and keeps the result after restart",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-vex");
    data.characters[0].sheet.purse = 4500;
    data.characters[0].sheet.equipment = ["leather", "club", "dagger"];
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.locator("#visit-town").click();
    const preview = page.getByRole("region", { name: "Item details" });
    const confirm = page.locator("#market-confirm");
    const compare = async (id) => {
      await inspectOffer(page, "buy:" + id);
      return preview.innerText();
    };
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
    await tradeInTown(page, "Buy for 45 gp");
    const header = page.locator("#market-character");
    assert.match(await header.innerText(), /AC 15.*Purse 0 cp/s);
    assert.match(await preview.innerText(), /Stows Leather armour/);
    const change = async (name, ac) => {
      await preview
        .getByRole("button", { name: "Equip " + name, exact: true })
        .click();
      await page
        .getByRole("status")
        .filter({ hasText: "Equipped " + name + ". AC " + ac })
        .waitFor();
      assert.match(await header.innerText(), new RegExp("AC " + ac));
    };
    await change("Studded leather armour", 16);
    assert.match(
      await compare("leather"),
      /Wearing this would lower your AC by 1/,
    );
    assert.match(await compare("chain-mail"), /Your AC would stay at 16/);
    await inspectOffer(page, "equipped:studded-leather");
    assert.equal(await confirm.count(), 0);
    await inspectOffer(page, "sell:leather");
    assert.match(
      await preview.innerText(),
      /AC 16.*If equipped:.*AC 15.*Stows Studded leather armour/s,
    );
    assert.equal(await confirm.innerText(), "Sell for 5 gp");
    await change("Leather armour", 15);
    await inspectOffer(page, "sell:studded-leather");
    await tradeInTown(page, "Sell for 22 gp 5 sp");
    await restart();
    assert.equal(await page.locator("#sheet-purse").innerText(), "22 gp 5 sp");
    const body = await page.locator("#sheet-body").innerText();
    assert.match(body, /Leather armour Equipped/);
    assert.doesNotMatch(body, /Studded leather armour/i);
    const saved = JSON.parse(await readFile(libraryPath, "utf8"));
    assert.equal(saved.sessionsStarted, 0);
    assert.deepEqual(saved.characters[0].sheet, {
      ...data.characters[0].sheet,
      purse: 2250,
    });
  },
);

test(
  "chain mail affects casting according to the Cleric's order",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-mira");
    const [mira] = data.characters;
    mira.sheet.purse = 7500;
    const ivy = structuredClone(mira);
    Object.assign(ivy.sheet, {
      id: "d".repeat(32),
      name: "Ivy",
      purse: 12500,
      divineOrder: "thaumaturge",
    });
    ivy.sheet.spells.cantrips.push("thaumaturgy");
    data.characters.push(ivy);
    const libraryPath = await save();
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
    const offers = page.locator("#town-market");
    const preview = page.locator("#market-preview");
    const open = async (name) => {
      await page.goto(server.url);
      await page.locator(".open-character").filter({ hasText: name }).click();
      await visit.click();
      await offers.waitFor();
    };
    const compare = async (id) => {
      await inspectOffer(page, "buy:" + id);
      return preview.innerText();
    };
    const wearMail = async () => {
      await tradeInTown(page, "Buy for 75 gp");
      assert.match(await preview.innerText(), /Stows Chain shirt/);
      await preview.getByRole("button", { name: "Equip Chain mail" }).click();
      await page
        .getByRole("status")
        .filter({ hasText: "Equipped Chain mail. AC 18" })
        .waitFor();
      assert.match(await compare("chain-mail"), /Already equipped/);
    };
    const enterInMail = async () => {
      await leaveTown(page);
      await startAdventure(page, packedBarrow.id);
      const gear = await page.locator("#gear-numbers").innerText();
      assert.match(gear, /AC 18.*chain mail.*shield.*Stealth disadvantage/);
      return gear;
    };
    const cast = page.locator("button.act[data-action=cast]");
    const guidance = async () => {
      assert.ok(await cast.isEnabled());
      await page.locator("#cast-spell").selectOption({ label: "Guidance" });
      await clickAction(page, "cast");
      assert.match(
        await page.locator("#log li.newest").innerText(),
        /You cast Guidance/,
      );
    };
    await open("Ivy");
    const untrained = await compare("chain-mail");
    assert.match(untrained, /not trained with heavy armour/);
    assert.match(
      untrained,
      /If worn:[\s\S]*AC 18.*can't cast spells.*Shield \+ Mace/,
    );
    await wearMail();
    const blocked = /can't cast spells.*chain mail/i;
    assert.match(await compare("scroll-cure-wounds"), blocked);
    await tradeInTown(page, "Buy for 50 gp");
    await inspectOffer(page, "magic:town:scroll-cure-wounds");
    assert.match(await preview.innerText(), blocked);
    assert.match(await enterInMail(), /can't cast spells/);
    assert.ok(await cast.isDisabled());
    assert.match(
      await page.locator("#cast-spell").innerText(),
      /Untrained armour/,
    );
    await page.goBack();
    await page.locator("#abandon-adventure").click();
    await page.locator("#confirm-abandon").click();
    await visit.click();
    await inspectOffer(page, "equipped:chain-mail");
    assert.match(
      await preview.innerText(),
      /If unequipped:.*AC 13.*Shield \+ Mace.*Can cast spells/s,
    );
    await preview.getByRole("button", { name: "Unequip Chain mail" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Unequipped Chain mail. AC 13" })
      .waitFor();
    assert.doesNotMatch(await compare("scroll-cure-wounds"), blocked);
    await inspectOffer(page, "magic:town:scroll-cure-wounds");
    assert.doesNotMatch(await preview.innerText(), blocked);
    await leaveTown(page);
    await startAdventure(page, packedBarrow.id);
    const recovered = await page.locator("#gear-numbers").innerText();
    assert.match(recovered, /AC 13.*shield/);
    assert.doesNotMatch(recovered, /can't cast spells|Stealth disadvantage/);
    await guidance();

    await open("Mira");
    const mail = await compare("chain-mail");
    assert.match(mail, /You are trained with heavy armour/);
    assert.match(
      mail,
      /AC 16[\s\S]*If worn:[\s\S]*AC 18, Stealth disadvantage.*Can cast spells/,
    );
    assert.doesNotMatch(mail, /speed −10|can't cast spells/);
    assert.match(mail, /0 cp · Carrying 85 lb/);
    await wearMail();
    assert.match(
      await compare("studded-leather"),
      /Wearing this would lower your AC by 3/,
    );
    assert.doesNotMatch(await enterInMail(), /can't cast spells/);
    await guidance();
  },
);

test(
  "the armourer shows future stock, the shield trade-off and the attack actually wielded",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-5-ada");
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
    const libraryPath = await save();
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
    const offers = page.locator("#town-market");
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
    const stock = page.getByRole("region", { name: "Stock", exact: true });
    assert.match(
      await stock.innerText(),
      /Cure Wounds.*Longbow.*level 2.*Greater Healing.*level 3/s,
    );
    await inspectOffer(page, "buy:scroll-mirror-image");
    assert.match(
      await preview.innerText(),
      /level 3.*Fighter spell list.*need 150 gp more/s,
    );
    assert.ok(await confirm.isDisabled());
    assert.match(
      await offers.locator('[data-offer="buy:longbow+arrows"]').textContent(),
      /Longbow.*level 2.*51 gp/,
    );
    for (const [item, price] of [
      ["studded-leather", "45 gp"],
      ["chain-mail", "75 gp"],
    ]) {
      await inspectOffer(page, "buy:" + item);
      assert.match(await preview.innerText(), /Available from level 3/);
      assert.ok((await preview.innerText()).includes(price));
      assert.ok(await confirm.isDisabled());
    }
    await inspectOffer(page, "buy:greatsword");
    assert.match(await preview.innerText(), /Available from level 2/);
    assert.ok(await confirm.isDisabled());
    await inspectOffer(page, "buy:shield");
    assert.ok(await confirm.isEnabled());
    await page.keyboard.press("Escape");
    await open("Ada");
    await inspectOffer(page, "buy:longbow+arrows");
    assert.match(await preview.innerText(), /need 1 gp more/);
    await inspectOffer(page, "buy:light-crossbow+bolts");
    assert.match(await preview.innerText(), /Loading.*one shot.*Extra Attack/);
    assert.match(await preview.innerText(), /0 bolts.*20 bolts/);
    await inspectOffer(page, "buy:longsword");
    assert.match(
      await preview.innerText(),
      /Longsword \+7 to hit, 1d8 \+ 4 slashing, Sap/,
    );
    await inspectOffer(page, "buy:greatsword");
    const quote = await preview.innerText();
    assert.match(quote, /[Uu]nequip.*shield.*lose 2 AC/);
    assert.match(quote, /Now: Mace \+7 to hit/);
    assert.match(quote, /AC 15/);
    assert.match(
      quote,
      /If wielded without shield: Greatsword \+7 to hit, 2d6 \+ 4 slashing, two-handed/,
    );
    assert.match(quote, /AC 13/);
    assert.match(quote, /Great Weapon Fighting.*active/);
    assert.match(quote, /0 cp · Carrying 26 lb/);
    assert.ok(
      await page
        .locator("#town-market")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await leaveTown(page);
    assert.equal(await page.locator("#sheet-purse").innerText(), "50 gp");
    await visit.click();
    await inspectOffer(page, "buy:greatsword");
    await confirm.click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Bought Greatsword" })
      .waitFor();
    const wield = preview.getByRole("button", { name: "Wield Greatsword" });
    assert.ok(await wield.isDisabled());
    await inspectOffer(page, "sell:greatsword");
    assert.match(
      await preview.innerText(),
      /If wielded without shield: Greatsword.*AC 13.*Unequip your shield/s,
    );
    assert.ok(await wield.isDisabled());
    await inspectOffer(page, "equipped:shield");
    await preview.getByRole("button", { name: "Unequip Shield" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Unequipped Shield. AC 13" })
      .waitFor();
    await inspectOffer(page, "sell:greatsword");
    assert.match(
      await preview.innerText(),
      /If wielded: Greatsword.*Stows Mace\./s,
    );
    await wield.click();
    await page
      .getByRole("status")
      .filter({ hasText: "Wielded Greatsword. AC 13" })
      .waitFor();
    assert.ok(
      await preview
        .getByRole("button", { name: "Unequip Greatsword" })
        .isDisabled(),
    );
    assert.match(await preview.innerText(), /no weapon in hand/);
    await leaveTown(page);
    await page.reload();
    await visit.waitFor();
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Greatsword Equipped/,
    );
    await startAdventure(page, potionCellar.id);
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /AC 13.*Greatsword \+7 to hit, 2d6 \+ 4 slashing, critical on 19–20, two-handed/,
    );
    assert.deepEqual(
      JSON.parse(await readFile(libraryPath, "utf8")).characters[1],
      bea,
    );
  },
);

test(
  "a level-four Thaumaturge can wear a breastplate and use Spiritual Weapon after a restart",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-mira");
    const [entry] = data.characters;
    entry.sheet = marketCaster(entry.sheet, 4, 600);
    const { page, restart } = await openTown(t, await save());
    await page.locator("#visit-town").click();
    const preview = page.locator("#market-preview");
    await inspectOffer(page, "buy:plate");
    const goal = await preview.innerText();
    assert.match(goal, /Available from level 5.*need 900 gp more/s);
    assert.match(goal, /not trained with heavy armour/);
    assert.ok(await page.locator("#market-confirm").isDisabled());
    await inspectOffer(page, "buy:breastplate");
    await picture(
      page.locator('[data-offer="buy:breastplate"] img'),
      "breastplate",
    );
    const suit = await preview.innerText();
    assert.match(suit, /trained with medium armour/);
    assert.match(suit, /If worn:.*AC 18.*Can cast spells/s);
    assert.doesNotMatch(suit, /Stealth disadvantage/);
    assert.match(suit, /200 gp · Carrying 54 lb/);
    await tradeInTown(page, "Buy for 400 gp");
    await preview.getByRole("button", { name: "Equip Breastplate" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Equipped Breastplate. AC 18" })
      .waitFor();
    await inspectOffer(page, "buy:scroll-spiritual-weapon");
    await picture(
      page.locator('[data-offer="buy:scroll-spiritual-weapon"] img'),
      "scroll-spiritual-weapon",
    );
    assert.match(
      await preview.innerText(),
      /bonus action.*Spell attack \+5.*concentration/is,
    );
    await tradeInTown(page, "Buy for 200 gp");
    await restart();
    assert.match(await page.locator("#sheet-purse").innerText(), /No coin/);
    await startAdventure(page, potionCellar.id);
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /AC 18.*breastplate.*shield/,
    );
    await clickAction(page, "move", "cellar");
    await castAt(page, "spiritual-weapon", "goblin", { item: "town:1" });
    assert.match(
      await page.locator("#log").innerText(),
      /bonus action from the Spell Scroll \(Spiritual Weapon\), which is used up/,
    );
  },
);

test(
  "a level-four Wizard can cast a known but unprepared Scorching Ray from the market",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-vela");
    const [entry] = data.characters;
    entry.sheet = marketCaster(entry.sheet, 4, 450);
    assert.ok(!entry.sheet.spells.prepared.includes("scorching-ray"));
    const { page, restart } = await openTown(t, await save());
    await page.locator("#visit-town").click();
    await inspectOffer(page, "buy:scroll-scorching-ray");
    await picture(
      page.locator('[data-offer="buy:scroll-scorching-ray"] img'),
      "scroll-scorching-ray",
    );
    const offer = await page.locator("#market-preview").innerText();
    assert.match(offer, /already in your spellbook/);
    assert.doesNotMatch(offer, /copy it/i);
    await tradeInTown(page, "Buy for 200 gp");
    await restart();
    assert.equal(await page.locator("#sheet-purse").innerText(), "250 gp");
    await startAdventure(page, potionCellar.id);
    await clickAction(page, "move", "cellar");
    await castArea(page, "scorching-ray", ["goblin"], { item: "town:1" });
    assert.match(
      await page.locator("#log").innerText(),
      /Spell Scroll \(Scorching Ray\), which is used up/,
    );
  },
);

test(
  "a level-five Protector can wear plate and read Spirit Guardians after restarting",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-mira");
    const [entry] = data.characters;
    entry.sheet = marketCaster(entry.sheet, 5, 1700);
    const { page, restart } = await openTown(t, await save());
    await page.locator("#visit-town").click();
    const preview = page.locator("#market-preview");
    await inspectOffer(page, "buy:plate");
    await picture(page.locator('[data-offer="buy:plate"] img'), "plate");
    const suit = await preview.innerText();
    assert.match(suit, /trained with heavy armour/);
    assert.match(
      suit,
      /If worn:.*AC 20.*speed −10 ft.*Strength below 15.*Stealth disadvantage.*Can cast spells/s,
    );
    assert.match(suit, /200 gp · Carrying 99 lb/);
    await tradeInTown(page, "Buy for 1500 gp");
    await preview.getByRole("button", { name: "Equip Plate armour" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Equipped Plate armour. AC 20" })
      .waitFor();
    await inspectOffer(page, "buy:scroll-spirit-guardians");
    await picture(
      page.locator('[data-offer="buy:scroll-spirit-guardians"] img'),
      "scroll-spirit-guardians",
    );
    assert.match(await preview.innerText(), /Spell save DC 15/);
    await tradeInTown(page, "Buy for 200 gp");
    await restart();
    await startAdventure(page, potionCellar.id);
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /AC 20.*plate armour.*shield.*Stealth disadvantage/,
    );
    await clickAction(page, "move", "cellar");
    await castArea(page, "spirit-guardians", ["goblin"], { item: "town:1" });
    assert.match(
      await page.locator("#log").innerText(),
      /Spell Scroll \(Spirit Guardians\), which is used up.*against DC 15/s,
    );
  },
);

test(
  "a level-five Wizard can copy Lightning Bolt, prepare it and read a second scroll",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-vela");
    const [entry] = data.characters;
    entry.sheet = marketCaster(entry.sheet, 5, 550);
    const { page, restart } = await openTown(t, await save());
    await page.locator("#visit-town").click();
    await inspectOffer(page, "buy:scroll-lightning-bolt");
    await picture(
      page.locator('[data-offer="buy:scroll-lightning-bolt"] img'),
      "scroll-lightning-bolt",
    );
    const offer = await page.locator("#market-preview").innerText();
    assert.match(offer, /150 gp more \(350 gp total\)/);
    await tradeInTown(page, "Buy for 200 gp");
    await tradeInTown(page, "Buy another for 200 gp");
    await restart();
    const copy = page.getByRole("button", {
      name: /Copy .*Lightning Bolt.*150 gp/,
    });
    assert.equal(await copy.count(), 2);
    await copy.first().click();
    await page.locator("#prepared-lightning-bolt").waitFor();
    assert.ok(await copy.isDisabled());
    assert.match(await page.locator("#sheet-purse").innerText(), /No coin/);
    await page.locator("#prepared-shield").uncheck();
    await page.locator("#prepared-lightning-bolt").check();
    await page.locator("#save-prepared").click();
    await page
      .locator("#feedback")
      .filter({ hasText: "prepared spells are changed" })
      .waitFor();
    await startAdventure(page, potionCellar.id);
    await clickAction(page, "move", "cellar");
    assert.ok(await attackChip(page, "cast:lightning-bolt").isVisible());
    assert.equal(
      await attackChip(page, "cast:lightning-bolt:town:1").count(),
      0,
    );
    await castArea(page, "lightning-bolt", ["goblin"], { item: "town:2" });
    assert.match(
      await page.locator("#log").innerText(),
      /Spell Scroll \(Lightning Bolt\), which is used up.*against DC 15/s,
    );
  },
);

test(
  "a level-two Cleric can buy and read Guiding Bolt after a restart without preparing it",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-3-mira");
    const mira = data.characters[0].sheet;
    Object.assign(mira, { purse: 5000, level: 2, xp: 300, hp: 17 });
    mira.spells.prepared = [
      "bless",
      "cure-wounds",
      "healing-word",
      "inflict-wounds",
      "shield-of-faith",
    ];
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.locator("#visit-town").click();
    await inspectOffer(page, "buy:scroll-guiding-bolt");
    const preview = await page.locator("#market-preview").innerText();
    assert.match(preview, /4d6 radiant/);
    assert.match(preview, /no slot/);
    await page.getByRole("button", { name: "Buy for 50 gp" }).click();
    await page
      .locator("#feedback")
      .filter({ hasText: "Bought Spell Scroll (Guiding Bolt)" })
      .waitFor();
    await restart();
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
  "an empty purse still lets Ada put on a found shield, replace it and free her hand",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-2-ada");
    const ada = data.characters[0].sheet;
    ada.stowed = ["shield-plus-1", "shield"];
    ada.finds = ["finds-yard/shield"];
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.locator("#visit-town").click();
    const details = page.getByRole("region", { name: "Item details" });
    const change = async (name, receipt) => {
      await details.getByRole("button", { name, exact: true }).click();
      await page.getByRole("status").filter({ hasText: receipt }).waitFor();
    };
    await inspectOffer(page, "sell:shield-plus-1");
    assert.match(
      await details.innerText(),
      /AC 14.*free hand.*AC 17.*\+1 Shield \+ Mace/su,
    );
    await change("Equip +1 Shield", "Equipped +1 Shield. AC 17");
    await inspectOffer(page, "sell:shield");
    assert.match(await details.innerText(), /AC 17.*AC 16.*Stows \+1 Shield/su);
    await change("Equip Shield", "Equipped Shield. AC 16");
    await inspectOffer(page, "equipped:shield");
    assert.match(await details.innerText(), /AC 16.*AC 14.*free hand/su);
    await change("Unequip Shield", "Unequipped Shield. AC 14");
    await restart();
    const body = await page.locator("#sheet-body").innerText();
    assert.match(body, /Carried: \+1 Shield, Shield/);
    assert.doesNotMatch(body, /Shield Equipped/);
  },
);

test(
  "a shield purchase survives a refused equip with both hands occupied",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-2-ada");
    const ada = data.characters[0].sheet;
    Object.assign(ada, { equipment: ["leather", "greatsword"], purse: 1000 });
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.locator("#visit-town").click();
    await inspectOffer(page, "buy:shield");
    await tradeInTown(page, "Buy for 10 gp");
    const equip = page.getByRole("button", {
      name: "Equip Shield",
      exact: true,
    });
    assert.ok(await equip.isDisabled());
    const explanation = await equip.getAttribute("aria-describedby");
    assert.match(
      await page.locator("#" + explanation).innerText(),
      /one-handed weapon/,
    );
    const bought = JSON.parse(await readFile(libraryPath, "utf8"));
    const refused = await page.request.post(
      new URL("/api/5e/characters/gear", page.url()).href,
      {
        headers: { Origin: new URL(page.url()).origin },
        data: {
          characterId: ada.id,
          revision: bought.revision,
          action: "equip",
          item: "shield",
        },
      },
    );
    assert.match((await refused.json()).error, /greatsword needs both hands/);
    await restart();
    assert.match(await page.locator("#sheet-purse").innerText(), /No coin/);
    const body = await page.locator("#sheet-body").innerText();
    assert.match(body, /Greatsword Equipped/);
    assert.match(body, /Shield Carried/);
  },
);

test(
  "Vex replaces both blades with a bow and keeps exactly the arrows she paid for",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-2-vex");
    const vex = data.characters[0].sheet;
    vex.purse = 2600;
    vex.ammunition.arrows = 1;
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.locator("#visit-town").click();
    const details = page.getByRole("region", { name: "Item details" });
    await inspectOffer(page, "buy:shortbow");
    assert.match(
      await details.innerText(),
      /No arrows included.*1 arrow on hand/,
    );
    await inspectOffer(page, "buy:shortbow+arrows");
    assert.match(
      await details.innerText(),
      /1 arrow now, 21 arrows after purchase/,
    );
    assert.match(
      await details.innerText(),
      /1 arrow per shot.*disadvantage from round 2/,
    );
    await tradeInTown(page, "Buy for 26 gp");
    assert.match(await details.innerText(), /Stows Shortsword, Dagger\./);
    await details.getByRole("button", { name: "Wield Shortbow" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Wielded Shortbow" })
      .waitFor();
    await inspectOffer(page, "equipped:shortbow");
    assert.match(await details.innerText(), /21 arrows on hand/);
    const attack = /Shortbow \+6 to hit, 1d6 \+ 4 piercing/;
    assert.match(await details.innerText(), attack);
    const stowed = page.getByRole("list", { name: "Stowed" });
    for (const blade of ["Shortsword", "Dagger"]) {
      assert.ok(
        await stowed
          .getByRole("button", { name: new RegExp(blade) })
          .isVisible(),
      );
    }
    await restart();
    await startAdventure(page, potionCellar.id);
    const gear = await page.locator("#gear-numbers").innerText();
    assert.match(gear, attack);
    assert.match(gear, /disadvantage from round 2.*21 arrows/);
    assert.doesNotMatch(gear, /extra attack/);
  },
);

test(
  "the armourer compares wielding a weapon and equipping a second Light weapon",
  { timeout: 180000 },
  async (t) => {
    const { data, save } = await townLibrary(t, "level-2-vex");
    const vex = data.characters[0].sheet;
    Object.assign(vex, { equipment: ["leather", "dagger"], purse: 3500 });
    vex.abilityRolls.dexterity = [4, 3, 3, 1];
    vex.abilities.dexterity = 12;
    const libraryPath = await save();
    const { page, restart } = await openTown(t, libraryPath);
    await page.locator("#visit-town").click();
    const preview = page.locator("#market-preview");
    await inspectOffer(page, "buy:thieves-tools");
    assert.match(
      await preview.innerText(),
      /pick locks.*disarm traps.*proficient.*\+2/s,
    );
    await tradeInTown(page, "Buy for 25 gp");
    await inspectOffer(page, "sell:thieves-tools");
    assert.match(
      await preview.innerText(),
      /tools × 2.*Stowed.*proficient.*\+2/s,
    );
    assert.equal(
      await preview.getByRole("button", { name: /Equip|Wield/ }).count(),
      0,
    );
    await inspectOffer(page, "buy:longbow");
    assert.match(
      await preview.innerText(),
      /If wielded: Longbow[\s\S]*No Sneak Attack.*disadvantage/,
    );
    await inspectOffer(page, "buy:club");
    assert.match(
      await preview.innerText(),
      /If equipped: Dagger [\s\S]*Sneak Attack possible with advantage.*Dagger/,
    );
    await inspectOffer(page, "buy:shortsword");
    assert.match(await preview.innerText(), /If wielded: Shortsword/);
    assert.match(
      await preview.innerText(),
      /If equipped: Dagger .*; Shortsword .*as an extra attack/,
    );
    await inspectOffer(page, "buy:dagger");
    assert.match(
      await preview.innerText(),
      /If equipped: Dagger .*; Dagger .*Nick as an extra attack/,
    );
    await tradeInTown(page, "Buy for 2 gp");
    assert.match(await preview.innerText(), /Stows Dagger\./);
    assert.ok(
      await preview.getByRole("button", { name: "Wield Dagger" }).isEnabled(),
    );
    await preview.getByRole("button", { name: "Equip Dagger" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: "Equipped Dagger" })
      .waitFor();
    await inspectOffer(page, "equipped:dagger");
    const pair =
      "Dagger +3 to hit, 1d4 + 1 piercing; Dagger +3 to hit, 1d4 piercing, Nick as an extra attack";
    assert.ok((await preview.innerText()).includes("Now: " + pair));
    assert.ok(
      await preview.getByRole("button", { name: "Unequip Dagger" }).isEnabled(),
    );
    await restart();
    await startAdventure(page, potionCellar.id);
    assert.ok((await page.locator("#gear-numbers").innerText()).includes(pair));
  },
);
