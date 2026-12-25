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

// Interpret only the controls offered to the DM, without consulting the module.
function discDm(requests) {
  return {
    async respond(request) {
      requests.push(request);
      const tool = request.tools.find(({ name }) => name === "operate");
      const input = request.playerInput.toLowerCase();
      const options = [
        ...tool.description.matchAll(/([a-z0-9:-]+) \(([^)]+)\)/gu),
      ];
      const matches = options.filter(([, , label]) => {
        if (input === label.toLowerCase()) {
          return true;
        }
        const turn = /^Turn (.+ disc) (back|forward) to (.+)$/u.exec(label);
        return (
          turn &&
          input.includes(turn[1]) &&
          (input.includes(turn[2]) || input.includes(turn[3]))
        );
      });
      if (matches.length !== 1) {
        return { text: "Which disc and which direction or symbol?" };
      }
      return {
        toolCalls: [
          {
            id: "rotate",
            name: "operate",
            argumentsJson: JSON.stringify({ operation: matches[0][1] }),
          },
        ],
      };
    },
  };
}
for (const typed of [false, true]) {
  test(
    "use the gallery relief to open the royal doors with " +
      (typed ? "scripted DM requests" : "keys and buttons"),
    { timeout: 120000 },
    async () => {
      const directory = await mkdtemp(join(tmpdir(), "royal-doors-"));
      const requests = [];
      const start = () =>
        startMechanism(
          "tests/fixtures/royal-doors.json",
          join(directory, "characters.json"),
          0,
          typed ? discDm(requests) : undefined,
        );
      let server = await start();
      const browser = await launch();
      const page = await browser.newPage({
        viewport: { width: 900, height: 844 },
      });
      page.setDefaultTimeout(12000);
      const button = (name) => page.getByRole("button", { name, exact: true });
      const press = (name, message = name, click = false) =>
        settled(page, async () => {
          if (typed) {
            await page.locator("#message").fill(message);
            await page.locator("#send-message").click();
          } else if (click) {
            await button(name).click();
          } else {
            await button(name).press("Enter");
          }
        });
      const room = () => page.locator("#room").innerText();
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
      try {
        await createAndStart(page, server.url, "royal-doors");
        await clickAction(page, "examine", "procession");
        assert.match(
          await page.locator("#log li").last().innerText(),
          /From forge to throne.*hammer.*miner drives the pick.*crowned monarch/su,
        );
        await clickAction(page, "move", "doors");
        await clickAction(page, "examine", "seal");
        assert.match(await room(), /forge on the left.*throne on the right/u);
        const initial =
          /Left disc: pick. Centre disc: crown. Right disc: hammer./u;
        assert.match(await room(), initial);
        if (typed) {
          for (const ambiguous of [
            "Turn the disc to hammer",
            "Turn the left disc",
          ]) {
            await press(ambiguous);
            assert.match(
              await page.locator("#log li").last().innerText(),
              /Which disc/u,
            );
            assert.match(await room(), initial);
          }
          assert.doesNotMatch(
            JSON.stringify(requests[0]),
            /"solution"|bolt draws back|doors-open|correct combination/iu,
          );
        }
        await press(
          "Turn right disc back to crown",
          "Set the right disc to crown",
          true,
        );
        if (!typed) {
          await page
            .locator("button[data-action=operate]:focus")
            .filter({ hasText: "Turn right disc back to pick" })
            .waitFor();
        }
        await press(
          "Turn right disc forward to hammer",
          "Turn the right disc forward",
        );
        await press(
          "Turn left disc back to hammer",
          "Rotate the left disc to hammer",
        );
        await press("Press the seal");
        const partial =
          /bolt scrapes.*Left disc: hammer. Centre disc: crown. Right disc: hammer./su;
        assert.match(await room(), partial);
        await clickAction(page, "move", "gallery");
        await clickAction(page, "move", "doors");
        server = await restart(server);
        assert.match(await room(), partial);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        );
        await press(
          "Turn centre disc back to pick",
          "Set the centre disc to pick",
        );
        await press(
          "Turn right disc back to crown",
          "Turn the right disc back",
        );
        assert.match(
          await room(),
          /Left disc: hammer. Centre disc: pick. Right disc: crown./u,
        );
        await press("Press the seal");
        assert.match(await room(), /bolt draws back/u);
        await clickAction(page, "move", "throne");
        await clickAction(page, "move", "doors");
        server = await restart(server);
        assert.match(await room(), /bolt draws back/u);
        assert.equal(await button("Press the seal").count(), 0);
        await clickAction(page, "move", "throne");
      } finally {
        await browser.close();
        await server.close();
        await rm(directory, { recursive: true, force: true });
      }
    },
  );
}
