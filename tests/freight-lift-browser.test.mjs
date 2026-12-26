import assert from "node:assert/strict";
import test from "node:test";
import { launch } from "./fixtures/session-layout.mjs";
import { playMechanism } from "./fixtures/mechanism-journey.mjs";
import { clickAction } from "./fixtures/browser-journey.mjs";

for (const typed of [false, true]) {
  test(
    "balance the lift with " +
      (typed ? "scripted DM requests" : "keyboard controls without AI"),
    { timeout: 120000 },
    async (t) => {
      const { page, requests, button, press, restart } = await playMechanism(
        t,
        await launch(),
        "freight-lift",
        { typed },
      );
      const panel = page.locator("#adventure");
      await clickAction(page, "move", "loading");
      await clickAction(page, "examine", "lift");
      assert.match(await panel.innerText(), /Empty basket. Too light/);
      assert.equal(await button("Remove ore").count(), 0);
      if (typed) {
        await press("Move it");
        assert.match(
          await page.locator("#log li").last().innerText(),
          /Which control/,
        );
        assert.doesNotMatch(
          JSON.stringify(requests[0]),
          /Two lumps|Too heavy|runs freely|"solution"/iu,
        );
        assert.ok(requests[0].tools.some((tool) => tool.name === "operate"));
      }
      await press("Try the lift");
      assert.match(
        await page.locator("#log li").last().innerText(),
        /brake holds.*Too light/,
      );
      await press("Add ore");
      if (!typed) {
        await page.locator('button[data-action="operate"]:focus').waitFor();
        assert.equal(
          await page.locator('button[data-action="operate"]:focus').innerText(),
          "Add ore",
        );
      }
      await clickAction(page, "move", "entrance");
      await clickAction(page, "move", "loading");
      await restart();
      assert.match(
        await page.locator("#room").innerText(),
        /One lump. Too light/,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      await press("Add ore");
      await press("Add ore");
      assert.match(
        await page.locator("#log li").last().innerText(),
        /Too heavy/,
      );
      assert.equal(await button("Add ore").count(), 0);
      await press("Try the lift");
      assert.match(
        await page.locator("#log li").last().innerText(),
        /brake holds.*Too heavy/,
      );
      await press("Remove ore");
      assert.match(
        await page.locator("#log li").last().innerText(),
        /Balanced/,
      );
      await press("Try the lift");
      assert.equal(await button("Try the lift").count(), 0);
      await clickAction(page, "move", "landing");
      await clickAction(page, "move", "loading");
      await restart();
      assert.match(await page.locator("#room").innerText(), /runs freely/);
      assert.equal(await button("Try the lift").count(), 0);
    },
  );
}
