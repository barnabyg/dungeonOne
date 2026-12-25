import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startMechanism } from "./fixtures/play-mechanism.mjs";
import {
  clickAction,
  createAndStart,
  settled,
} from "./fixtures/browser-journey.mjs";
import { launch } from "./fixtures/session-layout.mjs";

for (const typed of [false, true]) {
  test(
    "balance the lift with " +
      (typed ? "scripted DM requests" : "keyboard controls without AI"),
    { timeout: 120000 },
    async () => {
      const requests = [];
      const dmModel = {
        async respond(request) {
          requests.push(request);
          if (request.playerInput === "Move it") {
            return { text: "Which control?" };
          }
          const operation = request.tools
            .find((tool) => tool.name === "operate")
            ?.description.split(" (" + request.playerInput + ")")[0]
            .split(" ")
            .at(-1);
          return {
            toolCalls: [
              {
                id: "operate",
                name: "operate",
                argumentsJson: JSON.stringify({ operation }),
              },
            ],
          };
        },
      };
      const directory = await mkdtemp(join(tmpdir(), "freight-lift-"));
      const start = () =>
        startMechanism(
          "tests/fixtures/freight-lift.json",
          join(directory, "characters.json"),
          0,
          typed ? dmModel : undefined,
        );
      let server = await start();
      const browser = await launch();
      const page = await browser.newPage({
        viewport: { width: 900, height: 844 },
      });
      page.setDefaultTimeout(12000);
      const button = (name) => page.getByRole("button", { name, exact: true });
      const press = (name) =>
        settled(page, async () => {
          if (typed) {
            await page.locator("#message").fill(name);
            await page.locator("#send-message").click();
          } else {
            await button(name).press("Enter");
          }
        });
      const restart = async (current) => {
        const hash = new URL(page.url()).hash;
        await current.close();
        const next = await start();
        try {
          await page.goto(next.url + "/" + hash);
          await page.locator("#adventure").waitFor();
          return next;
        } catch (error) {
          await next.close();
          throw error;
        }
      };
      const panel = page.locator("#adventure");
      try {
        await createAndStart(page, server.url, "freight-lift");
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
            await page
              .locator('button[data-action="operate"]:focus')
              .innerText(),
            "Add ore",
          );
        }
        await clickAction(page, "move", "entrance");
        await clickAction(page, "move", "loading");
        server = await restart(server);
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
        server = await restart(server);
        assert.match(await page.locator("#room").innerText(), /runs freely/);
        assert.equal(await button("Try the lift").count(), 0);
      } finally {
        await browser.close();
        await server.close();
        await rm(directory, { recursive: true, force: true });
      }
    },
  );
}
