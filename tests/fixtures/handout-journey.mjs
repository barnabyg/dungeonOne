import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";
import { clickAction, settled } from "./browser-journey.mjs";
import { launch } from "./session-layout.mjs";

// Each mode starts a separate browser and library. Keep the two pairs
// sequential to run only two journeys at a time in the content suite.
export async function compareHandouts(t, journey) {
  const [visible, blocked] = await Promise.all(
    ["visible", "blocked"].map((mode) => journey(t, mode)),
  );
  assert.deepEqual(blocked, visible);
  const [ignored, invalid] = await Promise.all(
    ["ignored", "invalid"].map((mode) => journey(t, mode)),
  );
  assert.deepEqual(ignored, visible);
  assert.deepEqual(invalid, visible);
}

export async function handoutJourney(
  t,
  mode,
  { seed, evidence, width: desktopWidth = 1200 },
) {
  const dir = await mkdtemp(join(tmpdir(), "handouts-"));
  const libraryPath = join(dir, "characters.json");
  const browser = await launch();
  let server;
  t.after(async () => {
    try {
      await Promise.all([browser.close(), server?.close()]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  const blocked = mode === "blocked" || mode === "invalid";
  const page = await browser.newPage({
    viewport: { width: blocked ? 390 : desktopWidth, height: 900 },
    hasTouch: true,
  });
  page.setDefaultTimeout(30000);
  if (blocked) {
    await page.route("**/api/5e/handouts/**", (route) =>
      mode === "blocked"
        ? route.abort()
        : route.fulfill({ contentType: "image/png", body: "broken" }),
    );
  }
  const click = (action, id) => clickAction(page, action, id);
  const walk = async (...ids) => {
    for (const id of ids) {
      await click("move", id);
    }
  };
  const press = (name) =>
    settled(page, () =>
      page.getByRole("button", { name, exact: true }).press("Enter"),
    );
  const room = page.locator("#room");

  async function open() {
    await server?.close();
    server = await startFifthBrowserServer({ libraryPath, seed });
    await page.goto(server.url);
  }
  async function resume() {
    await open();
    await page.locator("#characters .continue-adventure").click();
    await room.waitFor();
  }
  async function read(id, recall = false) {
    if (!recall) {
      await click("examine", id);
    }
    const viewer = page.locator("#handout-dialog");
    const button = (name) => viewer.getByRole("button", { name, exact: true });
    if (mode === "ignored") {
      await viewer.waitFor();
      await page.keyboard.press("Escape");
      return;
    }
    if (!blocked) {
      const picture = viewer.getByRole("img");
      await picture.evaluate((img) => img.decode());
      for (const width of [desktopWidth, 390]) {
        await page.setViewportSize({ width, height: 850 });
        await page.waitForFunction(
          (width) => window.innerWidth === width,
          width,
        );
        const fit = await picture.boundingBox();
        assert.ok(fit.width <= width && fit.width > width / 2);
        await button("Zoom in").tap();
        assert.ok((await picture.boundingBox()).width > fit.width);
        await page.keyboard.press("ArrowRight");
        await button("Fit").press("Enter");
        assert.equal((await picture.boundingBox()).width, fit.width);
      }
      await page.setViewportSize({ width: desktopWidth, height: 900 });
      await button("Read description").press("Enter");
    }
    await viewer.getByText(evidence[id]).waitFor();
    await page.keyboard.press("Escape");
  }

  return { page, libraryPath, click, walk, press, room, open, resume, read };
}
