import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startMechanism } from "./play-mechanism.mjs";
import { createAndStart, settled } from "./browser-journey.mjs";

// Read button labels only from the operations the DM is offered.
function labelDm(requests) {
  return {
    async respond(request) {
      requests.push(request);
      const tool = request.tools.find(({ name }) => name === "operate");
      const [before, after] = tool.description.split(
        " (" + request.playerInput + ")",
      );
      if (after === undefined) {
        return { text: "Which control?" };
      }
      const operation = before.split(" ").at(-1);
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
}

export async function playMechanism(
  t,
  browser,
  id,
  { typed = false, makeDm = labelDm, seed = 0 } = {},
) {
  const directory = await mkdtemp(join(tmpdir(), id + "-"));
  const requests = [];
  const dm = typed ? makeDm(requests) : undefined;
  let server;
  async function start() {
    server = await startMechanism(
      "tests/fixtures/" + id + ".json",
      join(directory, "characters.json"),
      seed,
      dm,
    );
  }
  t.after(async () => {
    await browser.close();
    await server?.close();
    await rm(directory, { recursive: true, force: true });
  });
  await start();
  const page = await browser.newPage({ viewport: { width: 900, height: 844 } });
  page.setDefaultTimeout(12000);
  await createAndStart(page, server.url, id);
  const button = (name) => page.getByRole("button", { name, exact: true });
  return {
    page,
    directory,
    requests,
    button,
    room: () => page.locator("#room").innerText(),
    log: () => page.locator("#log li").last().innerText(),
    press: (name, message = name, click = false) =>
      settled(page, async () => {
        if (typed) {
          await page.locator("#message").fill(message);
          await page.locator("#send-message").click();
        } else if (click) {
          await button(name).click();
        } else {
          await button(name).press("Enter");
        }
      }),
    async restart() {
      const hash = new URL(page.url()).hash;
      await server.close();
      await start();
      await page.goto(server.url + "/" + hash);
      await page.locator("#adventure").waitFor();
    },
  };
}
