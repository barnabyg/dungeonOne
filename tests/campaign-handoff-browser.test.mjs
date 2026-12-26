import { copyFile, mkdtemp } from "node:fs/promises";
import { dirname, join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  inspectOffer,
  picture,
  leaveTown,
  tradeInTown,
} from "./fixtures/town-market.mjs";
import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { mawActions } from "./fixtures/iron-maw.mjs";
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
  actionButton,
  settled,
  castAt,
  castArea,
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

describe("Four victories to level 5", { concurrency: 4 }, () => {
  test(
    "a Fighter recovers interrupted credit, keeps the crown and wins both finales in either order",
    { timeout: 600000 },
    fighterCareer,
  );
  test(
    "a Rogue buys a shortbow and studded leather, then saves the Cathedral earnings",
    { timeout: 300000 },
    rogueCareer,
  );
  test(
    "a Cleric spends two scrolls and hits Honeyjaw with the Cathedral wand",
    { timeout: 300000 },
    clericCareer,
  );
  test(
    "a Wizard uses the Pearl of Power and spends savings on a scroll for the Furnace",
    { timeout: 300000 },
    wizardCareer,
  );

  async function fighterCareer(t) {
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
    const town = page.getByRole("region", { name: "Town market" });
    await town.waitFor();
    const crown = town.getByRole("button", { name: /Grubnak's crown/ });
    await picture(crown.locator("img"), "crown");
    assert.equal(await town.locator('img[src="/market/cap.webp"]').count(), 0);
    for (const [find, price] of [
      ["horn", "25 gp"],
      ["turquoise", "10 gp"],
    ]) {
      await inspectOffer(page, "trade:goblin-kings-gold/" + find);
      await picture(
        town
          .getByRole("heading", { name: new RegExp(find, "i") })
          .locator("img"),
        find,
      );
      await tradeInTown(page, "Sell for " + price);
      assert.equal(
        await town.locator('img[src="/market/' + find + '.webp"]').count(),
        0,
      );
      await picture(crown.locator("img"), "crown");
    }
    await inspectOffer(page, "buy:shield");
    await tradeInTown(page, "Buy for 10 gp");
    const summary = page.locator("#market-character");
    assert.match(await summary.innerText(), /AC 13.*Mace.*40 gp/su);
    const details = town.getByRole("region", { name: "Item details" });
    assert.match(await details.innerText(), /AC 15.*Shield \+ Mace/su);
    const equip = details.getByRole("button", {
      name: "Equip Shield",
      exact: true,
    });
    assert.ok(await equip.isVisible());
    await equip.press("Enter");
    await town
      .getByRole("status")
      .filter({ hasText: /Equipped Shield/ })
      .waitFor();
    assert.match(await summary.innerText(), /AC 15.*Mace.*40 gp/su);
    await leaveTown(page);
    await restart();
    assert.match(
      await page.locator("#sheet").innerText(),
      /Level 2 Fighter.*350 XP/u,
    );
    assert.equal(await page.locator("#sheet-purse").innerText(), "40 gp");
    const treasure = await page.locator("#treasure strong").allInnerTexts();
    assert.deepEqual(treasure.map((name) => name.trim()).sort(), [
      "Grubnak's crown (25 gp).",
    ]);
    await startAdventure(page, "iron-maw");
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      /AC 15.*shield/iu,
    );
    await clickAction(page, "unequip", "shield");
    assert.match(await page.locator("#gear-numbers").innerText(), /AC 13/u);
    await abandonVisit(page);
    assert.equal(await page.locator("#sheet-purse").innerText(), "40 gp");
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /350 XP.*Shield Equipped/su,
    );
    await startAdventure(page, "iron-maw");
    await restart();
    assert.match(await page.locator("#gear-numbers").innerText(), /AC 15/u);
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
    // Inspect the price and leave without paying until the next trip.
    await page.locator("#visit-town").click();
    const cap = town.getByRole("button", { name: /Gold tooth cap/ });
    await picture(cap.locator("img"), "cap");
    await cap.click();
    await picture(
      town.getByRole("heading", { name: /Gold tooth cap/ }).locator("img"),
      "cap",
    );
    await inspectOffer(page, "buy:chain-mail");
    assert.equal(
      await page.locator("#market-confirm").innerText(),
      "Buy for 75 gp",
    );
    await page.keyboard.press("Escape");
    await page.locator("#visit-town:focus").waitFor();
    await page.reload();
    assert.equal(await page.locator("#sheet-purse").innerText(), "115 gp");
    await startAdventure(page, "goblin-kings-gold");
    assert.match(await page.locator("#gear-numbers").innerText(), /AC 15/u);
    await confrontSentry(page);
    await clickAction(page, "end-turn");
    assert.match(
      await page.locator("#log li").last().innerText(),
      /against AC 15/u,
    );
    await abandonVisit(page);
    await library.click();
    await page.locator(".open-character").filter({ hasText: "Bea" }).click();
    await page.locator("#sheet-name").filter({ hasText: "Bea" }).waitFor();
    assert.equal(await page.locator("#sheet-body").innerText(), bea);
    await library.click();
    await page.locator(".open-character").filter({ hasText: "Ada" }).click();
    await page.locator("#sheet-name").filter({ hasText: "Ada" }).waitFor();
    await throughCathedral(page, restart, "fighter");
    await throughBanquet(page, restart, "fighter");
    await bothFinales(page, libraryPath, restart);
  }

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
        /Recommended next.*The Drowned Cathedral.*Levels 3–4.*Hard/su,
      );
      assert.equal(
        await page.getByText("Objective credited", { exact: true }).count(),
        2,
      );
    }
    await page.locator("#visit-town").click();
    await inspectOffer(page, "buy:potion-of-greater-healing");
    const quote = await page.locator("#market-preview").innerText();
    assert.match(quote, /Greater Healing.*200 gp/u);
    assert.ok(quote.includes("need " + (200 - purse) + " gp more"), quote);
    assert.ok(await page.locator("#market-confirm").isDisabled());
    await page.keyboard.press("Escape");
  }
  async function rogueCareer(t) {
    const { page, restart } = await startGold(t, await launch(), 0, {
      classId: "rogue",
    });
    await bringHoardToExit(page);
    await settle(page);
    assert.match(
      await page.locator("#sheet").innerText(),
      /Level 2 Rogue.*350 XP/u,
    );
    await page.locator("#visit-town").click();
    await inspectOffer(page, "buy:shortbow+arrows");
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
    await throughCathedral(page, restart, "rogue");
    await throughBanquet(page, restart, "rogue");
  }

  async function clericCareer(t) {
    const { page, restart } = await startGold(t, await launch(), 1, {
      classId: "cleric",
    });
    await bringHoardToExit(page, "guiding-bolt");
    await settle(page);
    assert.match(
      await page.locator("#sheet-body").innerText(),
      /Level 2 Cleric.*350 XP/u,
    );
    await market(page, "trade:goblin-kings-gold/turquoise", "Sell for 10 gp");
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
    await throughCathedral(page, restart, "cleric");
    await throughBanquet(page, restart, "cleric");
  }

  async function buyScroll(page, spell) {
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

  async function wizardCareer(t) {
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
    await market(page, "trade:goblin-kings-gold/turquoise", "Sell for 10 gp");
    assert.equal(await page.locator(".start-adventure").count(), 0);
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
    await throughCathedral(page, restart, "wizard");
    await throughBanquet(page, restart, "wizard");
    await market(page, "buy:scroll-lightning-bolt", "Buy for 200 gp");
    await restart();
    assert.equal(await page.locator("#sheet-purse").innerText(), "775 gp");
    await furnace(page, async () => {
      // Shield cannot stop the opening hit of 24.
      await clickAction(page, "take-hit");
      const item = await page
        .locator("#inventory li[data-id]")
        .filter({ hasText: "Lightning Bolt" })
        .getAttribute("data-id");
      await castArea(page, "lightning-bolt", ["captain", "dog"], { item });
      assert.match(
        await page.locator("#log li").last().innerText(),
        /Lightning Bolt.*used up.*Hearth is defeated.*Captain Marr flees/su,
      );
    });
    await restart();
    assert.equal(await page.locator("#sheet-purse").innerText(), "1225 gp");
    assert.doesNotMatch(
      await page.locator("#magic-items").innerText(),
      /Spell Scroll/u,
    );
  }
});

async function writeSpells(page, ...spells) {
  for (const spell of spells) {
    await page.locator("#spellbook-" + spell).check();
  }
  await page.locator("#save-spellbook").click();
  await page.locator("#spellbook-card").waitFor({ state: "detached" });
}

async function prepare(page, ...spells) {
  assert.equal(await page.locator(".start-adventure").count(), 0);
  for (const spell of spells) {
    await page.locator("#prepared-" + spell).check();
  }
  await page.locator("#save-prepared").click();
  await page.locator(".start-adventure").first().waitFor();
}

async function throughCathedral(page, restart, hero) {
  const { walk, press, take, click } = mawActions(page);
  const caster = hero === "wizard" || hero === "cleric";
  if (hero === "cleric") {
    await prepare(
      page,
      "inflict-wounds",
      "protection-from-poison",
      "spiritual-weapon",
    );
  } else if (hero === "wizard") {
    await writeSpells(page, "mirror-image", "scorching-ray");
    await prepare(page, "scorching-ray");
  } else if (hero === "fighter") {
    await market(page, "buy:chain-mail", "Buy for 75 gp");
  } else {
    await market(page, "buy:studded-leather", "Buy for 45 gp");
  }
  const recommended = page.locator("#sheet-adventures .recommended");
  assert.match(
    await recommended.innerText(),
    /The Drowned Cathedral.*Levels 3–4.*Hard/su,
  );
  const banquet = page.locator('[data-adventure="giants-banquet"]');
  assert.ok(await banquet.isEnabled());
  assert.match(
    await banquet.evaluate((button) =>
      button.ariaDescribedByElements.map((n) => n.innerText).join(" "),
    ),
    /below the recommended level 4/u,
  );
  await startAdventure(page, "drowned-cathedral");
  if (hero === "fighter" || hero === "rogue") {
    await click("equip", hero === "fighter" ? "chain-mail" : "studded-leather");
    assert.match(
      await page.locator("#gear-numbers").innerText(),
      hero === "fighter" ? /AC 19.*chain mail/u : /AC 16.*studded leather/u,
    );
  }
  await walk("shelter", "belfry", "sluice");
  await press("Move stop to nave");
  await press("Lower the port");
  await press("Test the sluice");
  await walk("stair", "choir", "stalls", "crossing", "vestry");
  if (caster) {
    await take("case", "war-wand");
  }
  await walk("lights", "altar");
  if (hero === "rogue") {
    await click("hide");
  } else if (caster) {
    await castAt(
      page,
      hero === "wizard" ? "magic-missile" : "guiding-bolt",
      "spider-foe",
    );
  }
  const takeHit = async () => {
    while (await actionButton(page, "take-hit").count()) {
      await click("take-hit");
    }
  };
  await takeHit();
  await fight(page, takeHit);
  assert.equal(await page.locator("#ending").isVisible(), false);
  await walk("bell");
  await take("pin", "clapper");
  await take("box", "offerings");
  await take("votive", "amber");
  await walk("altar", "lights", "vestry", "boathouse");
  await page.locator("#leave-controls button").click();
  await settle(page);
  await restart();
  await chooseLevelFour(page, hero);
  assert.match(
    await recommended.innerText(),
    /The Giant’s Banquet.*Levels 4–5.*Medium/su,
  );
  await page.locator("#visit-town").click();
  await inspectOffer(page, "trade:drowned-cathedral/amber");
  await picture(
    page.locator('button[data-offer="trade:drowned-cathedral/clapper"] img'),
    "clapper",
  );
  assert.equal(await page.locator('img[src="/market/bowl.webp"]').count(), 0);
  await tradeInTown(page, "Sell for 100 gp");
  await leaveTown(page);
}

// All four heroes owe an improvement, even when the next adventure is in range.
async function chooseLevelFour(page, hero) {
  const sheet = page.locator("#sheet-body");
  assert.match(
    await sheet.innerText(),
    hero === "fighter" ? /Level 4 Fighter · 2845 XP/u : /Level 4 .*2895 XP/u,
  );
  assert.equal(await page.locator(".start-adventure").count(), 0);
  assert.match(
    await page.locator("#level-choice-title").innerText(),
    /Ability Score Improvement/u,
  );
  const improve = {
    fighter: "strength",
    rogue: "dexterity",
    cleric: "constitution",
    wizard: "constitution",
  };
  await page.locator("#asi-" + improve[hero]).check();
  if (hero === "fighter") {
    await page.locator("#new-mastery-longsword").check();
  }
  await page.locator("#confirm-level-choice:enabled").click();
  await page.locator("#level-choice").waitFor({ state: "hidden" });
  if (hero === "cleric" || hero === "wizard") {
    if (hero === "wizard") {
      await writeSpells(page, "blur", "shatter");
    }
    await page
      .locator(hero === "wizard" ? "#learn-chill-touch" : "#learn-thaumaturgy")
      .check();
    await page.locator("#save-cantrips").click();
    await page.locator("#learn-cantrips").waitFor({ state: "detached" });
    await prepare(page, hero === "wizard" ? "shatter" : "prayer-of-healing");
  }
}

async function throughBanquet(page, restart, hero) {
  const { walk, press, take, click, recent } = mawActions(page);
  if (hero === "fighter") {
    await market(page, "buy:longsword", "Buy for 15 gp");
  } else if (hero === "cleric") {
    await market(page, "buy:scroll-aid", "Buy for 200 gp");
  } else if (hero === "wizard") {
    await market(page, "buy:potion-of-greater-healing", "Buy for 200 gp");
  }
  await startAdventure(page, "giants-banquet");
  if (hero === "fighter") {
    await click("swap", "longsword");
  } else if (hero === "cleric") {
    await click("read", "town:1");
    assert.match(await recent.innerText(), /Aid.*used up.*44\/44 HP/su);
  }
  await walk("pantry", "dresser", "board", "crack", "lift");
  await press("Use the tin plate");
  await press("Use the pie");
  await press("Weigh");
  await walk("hatch", "fork", "millstone");
  const caster = hero === "wizard" || hero === "cleric";
  if (caster) {
    await take("cap", "mill-pearl");
  }
  await walk("napkin", "spoon", "trencher");
  if (hero === "cleric") {
    await castAt(page, "guiding-bolt", "honeyjaw");
    assert.match(await recent.innerText(), /3 \+ 8 = 11 against AC 11\. Hit/u);
    await castAt(page, "guiding-bolt", "honeyjaw");
  } else if (hero === "wizard") {
    await castAt(page, "magic-missile", "honeyjaw");
    await click("take-hit");
    await click("use", "town:1");
    assert.match(await recent.innerText(), /Greater Healing.*regain 7/su);
    await castAt(page, "magic-missile", "honeyjaw");
    await click("take-hit");
    await castAt(page, "magic-missile", "honeyjaw");
  } else {
    if (hero === "rogue") {
      await click("hide");
    }
    await fight(page);
    assert.match(
      await recent.innerText(),
      hero === "fighter"
        ? /Longsword.*Honeyjaw is defeated/su
        : /Sneak Attack.*Honeyjaw is defeated/su,
    );
  }
  if (caster) {
    await click("regain-slot");
    assert.match(
      await recent.innerText(),
      /Pearl of Power.*regain a 1st-level spell slot/u,
    );
  }
  await walk("cellar");
  await take("drawer", "tribute");
  await take("foot", "seahorse");
  await take("cradle", "bowl");
  await walk("trencher", "spoon", "napkin", "awning");
  await page.locator("#leave-controls button").click();
  await settle(page);
  await restart();
  assert.match(
    await page.locator("#sheet-body").innerText(),
    hero === "fighter"
      ? /Level 5 Fighter · 6845 XP.*Extra Attack/su
      : /Level 5 .*6895 XP/u,
  );
  if (hero === "cleric") {
    await prepare(page, "spirit-guardians", "bestow-curse");
  } else if (hero === "wizard") {
    await writeSpells(page, "fireball", "lightning-bolt");
    await prepare(page, "fireball", "lightning-bolt");
  }
  if (caster) {
    const magic = await page.locator("#magic-items").innerText();
    assert.match(
      magic,
      /Wand of the War Mage.*Attuned.*Pearl of Power.*Attuned/su,
    );
    assert.doesNotMatch(magic, /Potion|Scroll/u);
  }
  assert.equal(
    await page.getByText("Objective credited", { exact: true }).count(),
    4,
  );
  await page.locator("#visit-town").click();
  await inspectOffer(page, "trade:giants-banquet/seahorse");
  await picture(
    page.locator('button[data-offer="trade:giants-banquet/bowl"] img'),
    "bowl",
  );
  await tradeInTown(page, "Sell for 250 gp");
  await leaveTown(page);
  const expected = { fighter: 1125, rogue: 1144, cleric: 975, wizard: 975 };
  assert.equal(
    await page.locator("#sheet-purse").innerText(),
    expected[hero] + " gp",
  );
}

// Fork the settled level-five library before either finale. The original
// journey owns the temporary directory, including this idle character copy.
async function bothFinales(page, libraryPath, restart) {
  const directory = await mkdtemp(join(dirname(libraryPath), "reverse-"));
  const copy = join(directory, "characters.json");
  await copyFile(libraryPath, copy);
  const reverse = await page.context().browser().newPage();
  const other = await startFifthBrowserServer({ libraryPath: copy, seed: 0 });
  try {
    await reverse.goto(other.url);
    await reverse.locator(".open-character").filter({ hasText: "Ada" }).click();
    await reverse.locator("#sheet-name").waitFor();
    for (const sheet of [page, reverse]) {
      assert.match(
        await sheet.locator("#sheet-body").innerText(),
        /Level 5 Fighter · 6845 XP/u,
      );
      assert.equal(await sheet.locator("#sheet-purse").innerText(), "1125 gp");
      for (const id of ["last-furnace", "starless-menagerie"]) {
        assert.ok(
          await sheet
            .locator('.start-adventure[data-adventure="' + id + '"]')
            .isEnabled(),
        );
      }
    }
    await Promise.all([furnace(page), menagerie(reverse)]);
    await restart();
    await reverse.reload();
    await reverse.locator("#sheet-name").waitFor();
    assert.match(await page.locator("#treasure").innerText(), /Gold hilt/u);
    assert.match(
      await reverse.locator("#treasure").innerText(),
      /Star sapphire/u,
    );
    await Promise.all([menagerie(page), furnace(reverse)]);
    for (const sheet of [page, reverse]) {
      assert.match(
        await sheet.locator("#sheet-body").innerText(),
        /Level 5 Fighter · 7570 XP/u,
      );
      assert.equal(await sheet.locator("#sheet-purse").innerText(), "2025 gp");
      const treasure = await sheet.locator("#treasure").innerText();
      assert.match(treasure, /Grubnak's crown/u);
      assert.match(treasure, /Star sapphire/u);
      assert.match(treasure, /Gold hilt/u);
    }
    await market(reverse, "trade:last-furnace/gold-hilt", "Sell for 250 gp");
    assert.equal(await reverse.locator("#sheet-purse").innerText(), "2275 gp");
    assert.doesNotMatch(
      await reverse.locator("#treasure").innerText(),
      /Gold hilt/u,
    );
  } finally {
    await Promise.all([reverse.close(), other.close()]);
  }
}

async function furnace(page, engage = () => fight(page)) {
  const { walk, press, take } = mawActions(page);
  await startAdventure(page, "last-furnace");
  await walk("ash", "runner", "pour");
  await press("Fit the fork");
  await press("Slide left");
  await press("Test a bead");
  await walk(
    "stair",
    "bank",
    "pipes",
    "station",
    "fan",
    "shelter",
    "drum",
    "watch",
  );
  await engage();
  await walk("mould");
  await take("grip", "gold-hilt");
  await take("wages", "payroll");
  await walk("watch", "drum", "shelter", "freight");
  await page.locator("#leave-controls button").click();
  await settle(page);
}

async function menagerie(page) {
  const { walk, press, take, click } = mawActions(page);
  await startAdventure(page, "starless-menagerie");
  await walk("canopy", "rail", "cast", "tracks");
  await press("Lower to Foot");
  await press("Slide to Reed");
  await press("Test the screen");
  await walk("stair", "landing", "straw", "bed", "door", "lodge", "arc", "den");
  await fight(page);
  await walk("nest");
  await click("examine", "setting");
  await page.locator("#handout-dialog").waitFor();
  await page.keyboard.press("Escape");
  await click("take", "sapphire");
  await take("till", "receipts");
  await walk("den", "arc", "lodge", "drain");
  await page.locator("#leave-controls button").click();
  await settle(page);
}
