import assert from "node:assert/strict";
import {
  applyLevelChoice,
  LEVEL_XP,
  withOwedChoices,
} from "../../dist/character-5e.js";

/** Resolve level-three caster fixtures for the later market exercises. */
export function marketCaster(sheet, level, gp) {
  const raised = { ...sheet, level, xp: LEVEL_XP[level], purse: gp * 100 };
  if (sheet.class === "cleric" && level === 4) {
    raised.divineOrder = "thaumaturge";
    raised.spells = {
      ...sheet.spells,
      cantrips: [...sheet.spells.cantrips, "thaumaturgy"],
    };
  }
  const ready = withOwedChoices(
    applyLevelChoice(raised, { increase: { dexterity: 2 } }),
  );
  // Leave Lightning Bolt for the copying exercise.
  if (sheet.class === "wizard" && level === 5) {
    return {
      ...ready,
      spellbook: ready.spellbook.map((spell) =>
        spell === "lightning-bolt" ? "haste" : spell,
      ),
    };
  }
  return ready;
}

/** Wait for the local illustration even when it loads on demand. */
export async function picture(image, key) {
  // The quote may still be loading. Let scrolling wait for the image before counting.
  await image.scrollIntoViewIfNeeded();
  assert.equal(await image.count(), 1, key);
  await image.evaluate((img) => img.decode());
  assert.equal(await image.getAttribute("src"), "/market/" + key + ".webp");
}

/** One item can have several offers (a bundle, a standalone item and a sale). */
export async function inspectOffer(page, id) {
  await page.getByRole("heading", { name: "Town market" }).waitFor();
  const offer = page.locator(`button[data-offer="${id}"]`);
  if (!(await offer.isVisible())) {
    const name = id.startsWith("buy:") ? "Stock" : "Your possessions";
    await page.getByRole("button", { name, exact: true }).click();
  }
  await offer.click();
}

/** Wait for the saved quote, including the updated purse on repeated purchases. */
export async function tradeInTown(page, expected) {
  const action = page.locator("#market-confirm");
  assert.equal(await action.innerText(), expected);
  const receipt = page
    .locator("#town-market")
    .getByRole("status", { includeHidden: true });
  const previous = await receipt.textContent();
  await action.click();
  if (expected.startsWith("Sell")) {
    await page.getByRole("button", { name: /Confirm sale/ }).click();
  }
  await receipt
    .filter({
      hasText: /^(Bought|Sold) /,
      ...(previous && { hasNotText: previous }),
    })
    .waitFor();
}

export async function leaveTown(page) {
  await page.getByRole("button", { name: "Leave town" }).click();
  await page.locator("#visit-town:focus").waitFor();
}
