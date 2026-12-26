import assert from "node:assert/strict";
import test from "node:test";
import { launch } from "./fixtures/session-layout.mjs";
import { acquireFileLock } from "../dist/file-lock.js";
import {
  bringHoardToExit,
  reachGaol,
  bringFangHome,
  market,
  trainWizard,
  prepareOwedSpell,
} from "./fixtures/campaign-handoff.mjs";
import {
  settled,
  castAt,
  clickAction,
  createFighter,
  fight,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import {
  startGold,
  settle,
  abandonVisit,
} from "./fixtures/goblin-kings-journey.mjs";

test(
  "a Fighter keeps the crown after an interrupted victory and uses a town shield in the Iron Maw",
  { timeout: 180000 },
  async (t) => {
    const { page, restart, libraryPath } = await startGold(
      t,
      await launch(),
      0,
    );
    const library = page.locator('#breadcrumb a[data-view="library"]');
    await library.click();
    await createFighter(page, "Bea");
    const bea = await page.locator("#sheet-body").innerText();
    await library.click();
    await page.locator(".continue-adventure").click();
    await page.locator("#log li").first().waitFor();
    await bringHoardToExit(page);
    // Leave saves the adventure first. Block just the library write.
    const release = await acquireFileLock(libraryPath);
    try {
      await page.locator("#confirm-leave").click();
      await page.getByText(/storage is busy/iu).waitFor();
    } finally {
      await release();
    }
    await restart();
    await page.locator("#ending").waitFor();
    assert.match(
      await page.locator("#ending-xp").innerText(),
      /\+50 XP.*\+300 XP/su,
    );
    await page.reload();
    const ending = page.locator("#ending");
    await ending.waitFor();
    const report = await ending.innerText();
    assert.match(report, /Level 1 → 2/u);
    assert.match(report, /Tactical Mind/u);
    assert.match(report, /Purse: 15 gp/u);
    assert.match(report, /Unsold treasure.*60 gp/u);
    assert.match(report, /Recommended next.*Iron Maw.*Level 2.*Hard/su);
    await ending.getByRole("button", { name: "Visit town" }).press("Enter");
    await page.getByRole("dialog", { name: "Town market" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#visit-town:focus").waitFor();
    assert.match(
      await page.locator("#sheet").innerText(),
      /Level 2 Fighter.*350 XP/u,
    );
    assert.equal(await page.locator("#sheet-purse").innerText(), "15 gp");
    await market(page, "buy:shield", "Buy for 10 gp");
    await page.reload();
    await page.locator("#visit-town").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "5 gp");
    const treasure = await page.locator("#treasure strong").allInnerTexts();
    assert.deepEqual(treasure.map((name) => name.trim()).sort(), [
      "Drinking horn (25 gp).",
      "Grubnak's crown (25 gp).",
      "Turquoise (10 gp).",
    ]);
    await startAdventure(page, "goblin-kings-gold");
    assert.match(await page.locator("#gear-numbers").innerText(), /AC 13/u);
    await clickAction(page, "equip", "shield");
    assert.match(await page.locator("#gear-numbers").innerText(), /AC 15/u);
    await confrontSentry(page);
    await clickAction(page, "end-turn");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /against AC 15/u,
    );
    await abandonVisit(page);
    assert.equal(await page.locator("#sheet-purse").innerText(), "5 gp");
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /350 XP.*Shield Carried/su,
    );
    await market(page, "trade:goblin-kings-gold/turquoise", "Sell for 10 gp");
    await market(page, "trade:goblin-kings-gold/horn", "Sell for 25 gp");
    await startAdventure(page, "iron-maw");
    await restart();
    assert.match(await page.locator("#gear-numbers").innerText(), /AC 13/u);
    await clickAction(page, "equip", "shield");
    await reachGaol(page);
    await clickAction(page, "second-wind");
    await clickAction(page, "attack", "wolf");
    await clickAction(page, "action-surge");
    await fight(page);
    assert.match(
      await page.locator("#log").innerText(),
      /Wolf attacks.*14 against AC 15\. Miss/u,
    );
    await verifyReturn(page, { purse: 115, load: "24.3 of 270" });
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Shield Equipped/u,
    );
    // Enough for chain mail now. Save the 115 gp toward greater healing.
    await page.locator("#visit-town").click();
    await page.locator("#market-offers").selectOption("buy:chain-mail");
    assert.equal(
      await page.locator("#market-confirm").innerText(),
      "Buy for 75 gp",
    );
    await page.keyboard.press("Escape");
    await page.reload();
    assert.equal(await page.locator("#sheet-purse").innerText(), "115 gp");
    await library.click();
    await page.locator(".open-character").filter({ hasText: "Bea" }).click();
    await page.locator("#sheet-name").filter({ hasText: "Bea" }).waitFor();
    assert.equal(await page.locator("#sheet-body").innerText(), bea);
  },
);

async function confrontSentry(page) {
  await clickAction(page, "move", "sorting-shed");
  await clickAction(page, "move", "cart-tracks");
}

async function verifyReturn(page, { purse, load, owed }) {
  await bringFangHome(page);
  await page.reload();
  await page.locator("#visit-town").waitFor();
  const body = await page.locator("#sheet-body").innerText();
  assert.match(body, /Level 3 .*1025 XP/u);
  assert.match(body, /Gold tooth cap/u);
  assert.ok(body.includes("Carrying: " + load + " lb"), body);
  assert.equal(await page.locator("#sheet-purse").innerText(), purse + " gp");
  assert.equal(await page.locator("#magic-items li").count(), 0);
  if (owed) {
    assert.match(await page.locator("#adventure-choices").innerText(), owed);
    assert.equal(await page.locator(".start-adventure").count(), 0);
  } else {
    assert.match(
      await page.locator("#sheet-adventures").innerText(),
      /No adventure is recommended for level 3 or higher.*visit town.*revisit/isu,
    );
    assert.equal(
      await page.getByText("Objective credited", { exact: true }).count(),
      2,
    );
  }
  await page.locator("#visit-town").click();
  await page
    .locator("#market-offers")
    .selectOption("buy:potion-of-greater-healing");
  const quote = await page.locator("#market-preview").innerText();
  assert.match(quote, /Greater Healing.*200 gp/u);
  assert.ok(quote.includes("need " + (200 - purse) + " gp more"), quote);
  assert.ok(await page.locator("#market-confirm").isDisabled());
  await page.keyboard.press("Escape");
}
test(
  "a Rogue sells the crown and uses a town shortbow and ammunition in the Iron Maw",
  { timeout: 180000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 0, {
      classId: "rogue",
    });
    await bringHoardToExit(page);
    await settle(page);
    assert.match(
      await page.locator("#sheet").innerText(),
      /Level 2 Rogue.*350 XP/u,
    );
    await page.locator("#visit-town").click();
    await page.locator("#market-offers").selectOption("buy:shortbow+arrows");
    assert.match(
      await page.locator("#market-preview").innerText(),
      /need 11 gp more/u,
    );
    assert.ok(await page.locator("#market-confirm").isDisabled());
    await page.keyboard.press("Escape");
    await market(page, "trade:goblin-kings-gold/crown", "Sell for 25 gp");
    await market(page, "buy:shortbow+arrows", "Buy for 26 gp");
    await page.reload();
    await page.locator("#visit-town").waitFor();
    assert.equal(await page.locator("#sheet-purse").innerText(), "14 gp");
    assert.doesNotMatch(
      await page.locator("#sheet-body").innerText(),
      /Grubnak's crown/u,
    );
    await startAdventure(page, "iron-maw");
    await clickAction(page, "swap", "shortbow");
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /Shortbow.*20 arrows/u,
    );
    await reachGaol(page, { potion: true });
    await clickAction(page, "hide");
    await clickAction(page, "attack", "wolf");
    assert.match(
      await page.locator("#gear-numbers").textContent(),
      /Shortbow.*19 arrows/u,
    );
    assert.match(
      await page.locator("#log li").last().innerText(),
      /Shortbow.*Sneak Attack.*8 piercing/u,
    );
    await clickAction(page, "use", "medic-potion");
    await clickAction(page, "swap", "shortsword");
    await clickAction(page, "attack", "wolf");
    await clickAction(page, "hide");
    await fight(page);
    await verifyReturn(page, { purse: 89, load: "21.73 of 120" });
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Shortbow.*19 arrows/u,
    );
  },
);

test(
  "a Cleric prepares another spell and uses a Cure Wounds scroll in the Iron Maw",
  { timeout: 180000 },
  async (t) => {
    const { page } = await startGold(t, await launch(), 1, {
      classId: "cleric",
    });
    await bringHoardToExit(page, "guiding-bolt");
    await settle(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 2 Cleric.*350 XP/u,
    );
    await prepareOwedSpell(page, "shield-of-faith");
    await buyScroll(page, "cure-wounds");
    assert.ok(await page.locator("#prepared-shield-of-faith").isChecked());
    await startAdventure(page, "iron-maw");
    await reachGaol(page);
    await castAt(page, "guiding-bolt", "wolf");
    await clickAction(page, "cast-item");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /Cure Wounds.*Spell Scroll.*used up.*regain 11.*19\/19 HP/su,
    );
    await clickAction(page, "end-turn");
    await castAt(page, "guiding-bolt", "keeper");
    await fight(page);
    await verifyReturn(page, {
      purse: 75,
      load: "33.5 of 210",
      owed: /Prepare 3 more spells/u,
    });
  },
);

async function buyScroll(page, spell) {
  await market(page, "trade:goblin-kings-gold/turquoise", "Sell for 10 gp");
  await market(page, "trade:goblin-kings-gold/horn", "Sell for 25 gp");
  assert.equal(await page.locator("#sheet-purse").innerText(), "50 gp");
  await market(page, "buy:scroll-" + spell, "Buy for 50 gp");
  await page.reload();
  await page.locator("#visit-town").waitFor();
  assert.match(await page.locator("#sheet-purse").innerText(), /No coin/u);
  assert.match(
    await page.locator("#sheet-body").innerText(),
    /Grubnak's crown/u,
  );
  assert.equal(await page.locator("#magic-items li").count(), 1);
}

test(
  "a Wizard writes two spells, gains Expertise and uses a Magic Missile scroll in the Iron Maw",
  { timeout: 180000 },
  async (t) => {
    const { page, restart } = await startGold(t, await launch(), 1, {
      classId: "wizard",
    });
    await bringHoardToExit(page, "magic-missile");
    await settle(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 2 Wizard.*350 XP/u,
    );
    await restart();
    assert.match(
      await page.locator("#spellbook-card").innerText(),
      /write 2 spells/iu,
    );
    await trainWizard(page);
    await buyScroll(page, "magic-missile");
    assert.ok(await page.locator("#prepared-ice-knife").isChecked());
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Arcana \+\d+ \(Expertise\)/u,
    );
    await startAdventure(page, "iron-maw");
    const scroll = page
      .locator("#inventory li[data-id]")
      .filter({ hasText: "Magic Missile" });
    const item = await scroll.getAttribute("data-id");
    await reachGaol(page);
    // Shield cannot stop a total of 21. Save the slot for the gaoler.
    await clickAction(page, "take-hit");
    await castAt(page, "magic-missile", "wolf", { item });
    assert.match(
      await page.locator("#log li").last().innerText(),
      /Magic Missile.*Spell Scroll.*used up.*14 force.*Wolf is defeated/su,
    );
    await page.reload();
    await page.locator("#log li").first().waitFor();
    assert.equal(await scroll.count(), 0);
    // The two scimitar hits total 15 each. Shield can stop both.
    await clickAction(page, "cast");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /Shield.*2 of 3 left/u,
    );
    await castAt(page, "magic-missile", "keeper");
    await clickAction(page, "cast");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /Shield.*0 of 3 left/u,
    );
    await settled(page, () =>
      page
        .locator(
          'button[data-action="use-feature"][data-target="keeper"][data-approach="investigation"]',
        )
        .click(),
    );
    await fight(page);
    await verifyReturn(page, {
      purse: 75,
      load: "8.5 of 135",
      owed: /Write 2 more spells.*prepare 1 more spell/u,
    });
  },
);
