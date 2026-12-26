import assert from "node:assert/strict";
import test from "node:test";
import { launch } from "./fixtures/session-layout.mjs";
import { playMechanism } from "./fixtures/mechanism-journey.mjs";
import { clickAction } from "./fixtures/browser-journey.mjs";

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
    async (t) => {
      const { page, requests, button, press, restart, room } =
        await playMechanism(t, await launch(), "royal-doors", {
          typed,
          makeDm: discDm,
        });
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
      await restart();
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
      await press("Turn right disc back to crown", "Turn the right disc back");
      assert.match(
        await room(),
        /Left disc: hammer. Centre disc: pick. Right disc: crown./u,
      );
      await press("Press the seal");
      assert.match(await room(), /bolt draws back/u);
      await clickAction(page, "move", "throne");
      await clickAction(page, "move", "doors");
      await restart();
      assert.match(await room(), /bolt draws back/u);
      assert.equal(await button("Press the seal").count(), 0);
      await clickAction(page, "move", "throne");
    },
  );
}
