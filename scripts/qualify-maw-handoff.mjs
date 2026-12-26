// Extra offline campaigns for release qualification. Keep the routine suite
// to the original four shopping trips.
import test from "node:test";
import assert from "node:assert/strict";
import { launch } from "../tests/fixtures/session-layout.mjs";
import {
  trainWizard,
  prepareOwedSpell,
  startCampaign,
  bringHoardToExit,
  market,
  reachGaol,
  bringFangHome,
} from "../tests/fixtures/campaign-handoff.mjs";
import {
  settle,
  reachGallery,
  inspect,
  takeHoard,
  openDoors,
} from "../tests/fixtures/goblin-kings-journey.mjs";
import {
  startAdventure,
  clickAction,
  castAt,
  fight,
} from "../tests/fixtures/browser-journey.mjs";
import { mawActions } from "../tests/fixtures/iron-maw.mjs";
const limit = { timeout: 300000 };
async function leave(page) {
  await page.locator("#leave-controls button").click();
  assert.match(
    await page.locator("#leave-warning").innerText(),
    /Objective not met/u,
  );
  await settle(page);
}
async function change(page, settings) {
  const url = page.url();
  await page.locator("#open-settings").click();
  for (const [key, value] of Object.entries(settings)) {
    await page.locator('[id="setting-' + key + "-" + value + '"]').check();
    await page.locator('#settings-list:not([aria-busy="true"])').waitFor();
    await page.locator("#feedback").filter({ hasText: "Saved." }).waitFor();
  }
  await page.goto(url);
  await page.locator("#sheet-name").waitFor();
}

test(
  "A Fighter with two daggers can ignore the warning, then escape without credit",
  limit,
  async (t) => {
    const { page, restart } = await startCampaign(
      t,
      await launch(),
      0,
      "fighter",
      { kit: "two-daggers" },
    );
    await leave(page);
    const button = page.getByRole("button", { name: "Start The Iron Maw" });
    assert.match(
      await button.evaluate((b) =>
        b.ariaDescribedByElements.map((n) => n.innerText).join(" "),
      ),
      /below.*level 2/iu,
    );
    await startAdventure(page, "iron-maw");
    await leave(page);
    await restart();
    const choices = await page.locator("#adventure-choices").innerText();
    assert.match(choices, /The Iron Maw.*Visited/su);
    assert.doesNotMatch(choices, /Objective credited/u);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 1 Fighter.*0 XP/u,
    );
  },
);

test(
  "A shortsword-only Rogue skips trade and still reaches level three",
  limit,
  async (t) => {
    const { page } = await startCampaign(t, await launch(), 0, "rogue", {
      kit: "shortsword",
    });
    await bringHoardToExit(page);
    await settle(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 2 Rogue.*350 XP.*Shortsword.*Thieves/u,
    );
    await startAdventure(page, "iron-maw");
    await reachGaol(page, { potion: true });
    await clickAction(page, "hide");
    await clickAction(page, "attack", "wolf");
    await clickAction(page, "use", "medic-potion");
    await clickAction(page, "attack", "wolf");
    await clickAction(page, "hide");
    await fight(page);
    await bringFangHome(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 3 Rogue.*1025 XP.*Grubnak.s crown.*Gold tooth cap/su,
    );
    assert.equal(await page.locator("#sheet-purse").innerText(), "90 gp");
    await change(page, { carryingCapacity: 5 });
    await page.locator("#visit-town").click();
    await page.locator("#market-offers").selectOption("buy:chain-mail");
    assert.match(
      await page.locator("#market-preview").innerText(),
      /weighs 55 lb.*carry 18\.8 lb of the 40 lb/u,
    );
    assert.ok(await page.locator("#market-confirm").isDisabled());
  },
);

test(
  "A Thaumaturge changes prices and travel settings between expeditions",
  limit,
  async (t) => {
    const { page, restart } = await startCampaign(
      t,
      await launch(),
      1,
      "cleric",
      { kit: "club-and-shield", order: "thaumaturge" },
    );
    await bringHoardToExit(page, "guiding-bolt");
    await settle(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Divine Order: Thaumaturge/u,
    );
    await prepareOwedSpell(page, "shield-of-faith");
    for (const [id, price] of [
      ["crown", 25],
      ["horn", 25],
      ["turquoise", 10],
    ]) {
      await market(
        page,
        "trade:goblin-kings-gold/" + id,
        "Sell for " + price + " gp",
      );
    }

    await change(page, {
      merchantPrices: 2,
      treasureFound: 50,
      itemsFound: "scarce",
      xpRate: 0.5,
    });
    await restart();
    // This second shield should stay stowed and earn no AC credit.
    await market(page, "buy:shield", "Buy for 20 gp");
    await startAdventure(page, "iron-maw");
    await reachGaol(page);
    await castAt(page, "guiding-bolt", "wolf");
    await castAt(page, "guiding-bolt", "keeper");
    await fight(page);
    await bringFangHome(page);
    const sheet = await page.locator("#sheet-body").innerText();
    assert.match(sheet, /Level 2 Cleric.*687 XP.*Carried: Dagger, Shield/u);
    assert.match(sheet, /Gold tooth cap \(12 gp 5 sp\)/u);
    assert.equal(await page.locator("#sheet-purse").innerText(), "92 gp 5 sp");
    assert.equal(
      await page.getByText("Objective credited", { exact: true }).count(),
      2,
    );
  },
);

test(
  "A two-dagger Wizard carries a reserve through escape and restart",
  limit,
  async (t) => {
    const { page, restart } = await startCampaign(
      t,
      await launch(),
      1,
      "wizard",
      { kit: "daggers" },
    );
    await bringHoardToExit(page, "magic-missile");
    await settle(page);
    await trainWizard(page);
    await market(page, "trade:goblin-kings-gold/horn", "Sell for 25 gp");
    await market(page, "trade:goblin-kings-gold/turquoise", "Sell for 10 gp");
    await market(page, "buy:potion-of-healing", "Buy for 50 gp");
    await startAdventure(page, "iron-maw");
    await leave(page);
    await restart();
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 2 Wizard.*350 XP.*Dagger, Dagger/u,
    );
    assert.equal(
      await page.getByText("Objective credited", { exact: true }).count(),
      1,
    );
    assert.match(
      await page.locator("#magic-items").innerText(),
      /Potion of Healing/u,
    );
    assert.match(
      await page.locator("#adventure-choices").innerText(),
      /Recommended next.*The Iron Maw/su,
    );
  },
);

test(
  "An explorer brings both trophies home and sells the bracer",
  limit,
  async (t) => {
    const { page } = await startCampaign(t, await launch(), 8, "fighter");
    const { walk, take, click, press } = mawActions(page);
    await reachGallery(page);
    await inspect(page, "panel", "investigation");
    await inspect(page, "scratches");
    await inspect(page, "panel");
    await walk("armoury");
    await take("stand", "mail");
    await walk("gallery", "pillars");
    await fight(page);
    await walk("crypt", "tomb");
    await fight(page);
    await take("casket", "agate");
    await walk("crypt", "pillars", "gallery");
    await click("long-rest");
    await walk("pillars", "royal-doors");
    await openDoors(page);
    await walk("throne");
    await fight(page);
    await takeHoard(page);
    await walk("service-exit");
    await page.locator("#leave-controls button").click();
    await settle(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /450 XP.*Chain shirt/u,
    );
    for (const [id, price] of [
      ["agate", 10],
      ["horn", 25],
      ["turquoise", 10],
    ]) {
      await market(
        page,
        "trade:goblin-kings-gold/" + id,
        "Sell for " + price + " gp",
      );
    }
    await market(page, "buy:shield", "Buy for 10 gp");
    await market(page, "buy:potion-of-healing", "Buy for 50 gp");
    await startAdventure(page, "iron-maw");
    await click("equip", "shield");
    await click("equip", "chain-shirt");
    await walk("shelter", "band", "scree", "scout");
    await fight(page);
    await take("pack", "scout-purse");
    await walk("catches");
    await press("Lower right pin");
    await press("Raise left pin");
    await press("Test the winch");
    await walk("stair", "head", "gallery", "rope");
    await click("take", "toggle");
    await click("use-on", "pull");
    await walk("gallery", "head", "span");
    await take("pay-chest", "watch-pay");
    await walk("landing", "cistern", "bars");
    await inspect(page, "pin", "investigation");
    await walk("cistern", "bend", "rack");
    await fight(page);
    await take("box", "bracer");
    await click("take", "seizure-silver");
    await walk("bend", "cistern");
    await click("long-rest");
    await walk("bend", "gaol");
    await fight(page);
    await bringFangHome(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /1175 XP.*Grubnak.s crown.*Gold tooth cap/su,
    );
    assert.match(
      await page.locator("#magic-items").innerText(),
      /Potion of Healing/u,
    );
    assert.equal(await page.locator("#sheet-purse").innerText(), "130 gp");
    await market(page, "trade:iron-maw/bracer", "Sell for 25 gp");
    assert.equal(await page.locator("#sheet-purse").innerText(), "155 gp");
  },
);
