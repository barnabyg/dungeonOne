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
    "call the watch once, recover and cross using " +
      (typed ? "typed requests" : "keyboard and buttons"),
    { timeout: 120000 },
    async () => {
      const directory = await mkdtemp(join(tmpdir(), "drawbridge-"));
      const requests = [];
      const dmModel = {
        async respond(request) {
          requests.push(request);
          const controls = request.tools.find(
            (t) => t.name === "operate",
          ).description;
          const operation = controls
            .split(" (" + request.playerInput + ")")[0]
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
      const start = () =>
        startMechanism(
          "tests/fixtures/drawbridge.json",
          join(directory, "characters.json"),
          0,
          typed ? dmModel : undefined,
        );
      let server = await start();
      const browser = await launch();
      const page = await browser.newPage();
      page.setDefaultTimeout(12000);
      const room = () => page.locator("#room").innerText();
      const log = () => page.locator("#log li").last().innerText();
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
      try {
        await createAndStart(page, server.url, "drawbridge");
        await clickAction(page, "move", "chasm");
        assert.match(
          await room(),
          /loose clapper.*calls the footbridge watch.*Left lever up.*Middle lever up.*Right lever up/s,
        );
        await clickAction(page, "examine", "winch");
        assert.match(await log(), /level leaves and a bound bell/);
        await settled(page, () => button("Try the winch").click());
        assert.match(await log(), /raised leaf strains/);
        await press("Lower middle lever");
        assert.match(await log(), /Middle lever down.*hangs loose/);
        if (typed) {
          assert.doesNotMatch(
            JSON.stringify(requests[0]),
            /"solution"|bridge-down|watch-called|Both leaves seat/iu,
          );
        }
        await clickAction(page, "move", "rope");
        await clickAction(page, "move", "chasm");
        server = await restart(server);
        assert.match(
          await room(),
          /calls the footbridge watch.*Middle lever down/s,
        );
        await press("Try the winch");
        assert.match(await log(), /strikes the drum.*Footsteps answer/s);
        server = await restart(server);
        assert.match(await room(), /watch has answered.*Middle lever down/s);
        await press("Try the winch");
        assert.match(await log(), /strikes the drum/);
        assert.doesNotMatch(await log(), /Footsteps answer/);
        await press("Lower left lever");
        assert.match(
          await log(),
          /Left lever down.*left leaf dips.*Middle lever down.*Right lever up/,
        );
        await press("Raise middle lever");
        assert.match(await log(), /Middle lever up.*binds the clapper/);
        await press("Lower right lever");
        assert.match(await log(), /Right lever down.*right leaf dips/);
        await press("Try the winch");
        await clickAction(page, "move", "gate");
        await clickAction(page, "move", "chasm");
        server = await restart(server);
        assert.match(await room(), /drawbridge locks level/);
        assert.equal(await button("Try the winch").count(), 0);
        await clickAction(page, "move", "gate");
      } finally {
        await browser.close();
        await server.close();
        await rm(directory, { recursive: true, force: true });
      }
    },
  );
}
