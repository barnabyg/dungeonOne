import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  actionButton,
  clickAction,
  createAndStart,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { playMechanism } from "./fixtures/mechanism-journey.mjs";
import { sessionFile } from "./fixtures/save-files.mjs";
import { launch } from "./fixtures/session-layout.mjs";

const focused = (locator) =>
  locator.evaluate((node) => node === document.activeElement);

const examine = (target, retry = false) => ({
  toolCalls: [
    {
      id: "look",
      name: "examine",
      argumentsJson: JSON.stringify({ target, ...(retry ? { retry } : {}) }),
    },
  ],
});

test(
  "asking the DM to examine shows the same find as the button, even on a repeat",
  { timeout: 120000 },
  async (t) => {
    const typed = await playMechanism(t, await launch(), "plaque-hall", {
      typed: true,
      makeDm: (requests) => ({
        async respond(request) {
          requests.push(request);
          return examine("plaque");
        },
      }),
    });
    const { page, directory, press, requests } = typed;
    const direct = await plaque(t);
    await clickAction(direct.page, "examine", "plaque");
    const expected = await direct.saved();
    const viewer = page.getByRole("dialog", {
      name: /Wall plaque.*Gallery of Deeds/,
    });
    const input = page.locator("#message");
    for (const intent of ["Read the plaque", "Read it again"]) {
      await press(intent);
      assert.equal(await viewer.isVisible(), true);
      await viewer
        .getByRole("img", { name: /Bronze watch plaque/ })
        .evaluate((img) => img.decode());
      await page.keyboard.press("Escape");
      await viewer.waitFor({ state: "hidden" });
      assert.ok(await focused(input));
      assert.ok(await input.isEditable());
      assert.equal(await input.inputValue(), "");
      assert.match(await typed.log(), /KEEP THE WATCH/u);
      const saved = await sessionFile(directory);
      assert.deepEqual(saved.state, expected.state);
      assert.deepEqual(saved.random, expected.random);
    }
    assert.ok(await actionButton(page, "examine", "flask").isVisible());
    assert.doesNotMatch(
      JSON.stringify(requests[0]),
      /KEEP THE WATCH|tiny crescent/u,
    );
    assert.doesNotMatch(
      JSON.stringify(requests),
      /watch\.png|Bronze watch plaque|iVBORw0KGgo|\/handouts\/|"solution"/u,
    );
    await page.reload();
    await input.waitFor();
    assert.equal(await viewer.isVisible(), false);
    assert.match(await typed.log(), /KEEP THE WATCH/u);
  },
);

test(
  "only a successful DM retry presents both plaques, first discovery first, with the cost and reply intact",
  { timeout: 120000 },
  async (t) => {
    const { page, requests, press, log, restart } = await playMechanism(
      t,
      await launch(),
      "plaque-hall",
      {
        typed: true,
        makeDm: (requests) => ({
          async respond(request) {
            requests.push(request);
            switch (request.playerInput) {
              case "Read a plaque":
                return { text: "Which plaque?" };
              case "Read the ceiling":
                return examine("ceiling");
              case "Is it illustrated?":
                return { text: "You see a picture." };
              case "Read the dusty plaque":
                return examine("twin");
              case "Try again":
                return examine("twin", true);
              default:
                return { text: "You remember the gallery." };
            }
          },
        }),
        seed: 4, // d20 of 3, 4 damage for another try, d20 of 20
      },
    );
    const journal = page.getByRole("button", { name: "Journal", exact: true });
    const dialogs = page.getByRole("dialog");
    for (const intent of [
      "Read a plaque",
      "Read the ceiling",
      "Is it illustrated?",
      "Read the dusty plaque",
    ]) {
      await press(intent);
      assert.equal(await dialogs.count(), 0);
      assert.equal(await journal.isVisible(), false);
    }
    assert.match(await log(), /Dust obscures the marks/u);
    await press("Try again");
    assert.doesNotMatch(
      JSON.stringify(requests),
      /KEEP THE WATCH|tiny crescent|watch\.png|matching watch plaque/u,
    );
    assert.equal(await dialogs.count(), 1);
    assert.match(await dialogs.innerText(), /Dusty plaque/u);
    await dialogs
      .getByRole("img", { name: "A matching watch plaque" })
      .evaluate((img) => img.decode());
    await page.keyboard.press("Escape");
    await dialogs.waitFor({ state: "hidden" });
    assert.ok(await focused(page.locator("#message")));
    const reply = await log();
    assert.match(reply, /4 bludgeoning/u);
    assert.equal(reply.match(/KEEP THE WATCH/gu)?.length, 2);
    await restart();
    assert.equal(await dialogs.count(), 0);
    assert.equal(await log(), reply);
    await journal.press("Enter");
    const entries = page.getByRole("dialog", { name: "Adventure journal" });
    for (const name of [
      /Dusty plaque.*Gallery of Deeds/u,
      /Wall plaque.*Gallery of Deeds/u,
    ]) {
      await entries.getByRole("button", { name }).press("Enter");
      await page
        .getByRole("dialog", { name })
        .getByRole("img")
        .evaluate((img) => img.decode());
      await page.keyboard.press("Escape");
      await entries.waitFor();
    }
    await page.keyboard.press("Escape");
    await clickAction(page, "move", "doors");
    await press("What did I see in the gallery?");
    assert.equal(await dialogs.count(), 0);
    assert.match(requests.at(-1).scene.knownRooms.join(" "), /KEEP THE WATCH/u);
    assert.doesNotMatch(
      JSON.stringify(requests),
      /watch\.png|matching watch plaque|iVBORw0KGgo|\/handouts\/|"solution"/u,
    );
  },
);

const plaque = async (t, context = {}) => {
  const directory = await mkdtemp(join(tmpdir(), "plaque-viewer-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const adventure = await loadFifthAdventure("tests/fixtures/plaque-hall.json");
  const server = await startFifthBrowserServer({
    libraryPath: join(directory, "characters.json"),
    adventures: [adventure],
    qualifies: () => true,
    seed: 0,
  });
  t.after(() => server.close());
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage(context);
  await createAndStart(page, server.url, adventure.id);
  const viewer = page.getByRole("dialog", {
    name: /Wall plaque.*Gallery of Deeds/,
  });
  return {
    page,
    saved: () => sessionFile(directory),
    opener: actionButton(page, "examine", "plaque"),
    viewer,
    button: (name) => viewer.getByRole("button", { name, exact: true }),
    picture: viewer.getByRole("img", {
      name: "Bronze watch plaque with a star and an inscription",
    }),
  };
};

test(
  "a phone can swipe across the enlargement, refit and close without moving the page",
  { timeout: 120000 },
  async (t) => {
    const viewport = { width: 360, height: 640 };
    const { page, picture, opener, viewer, button } = await plaque(t, {
      hasTouch: true,
      isMobile: true,
      viewport,
    });
    await opener.tap();
    await picture.evaluate((img) => img.decode());
    const fit = await picture.boundingBox();
    const visualWidth = await page.evaluate(() => window.visualViewport.width);
    const close = await button("Close").boundingBox();
    assert.ok((close.height * viewport.width) / visualWidth >= 43);
    assert.ok(close.x + close.width <= visualWidth + 1);
    assert.ok(
      fit.width > visualWidth * 0.9 &&
        fit.x >= -1 &&
        fit.x + fit.width <= visualWidth + 1,
    );
    const origin = await page.evaluate(() => window.scrollX);
    await button("Zoom in").tap();
    await button("Zoom in").tap();
    const enlarged = await picture.boundingBox();
    assert.ok(enlarged.width > 2 * fit.width);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x
          ? [{ x: (x * visualWidth) / viewport.width, y: visualWidth * 0.8 }]
          : [],
      });
    await touch("touchStart", 320);
    for (let x = 300; x > 0; x -= 20) {
      await touch("touchMove", x);
    }
    await touch("touchEnd");
    await page.waitForFunction(
      (img) =>
        img.getBoundingClientRect().right <= window.visualViewport.width + 1,
      await picture.elementHandle(),
    );
    assert.equal(await page.evaluate(() => window.scrollX), origin);
    await button("Fit").tap();
    assert.deepEqual(await picture.boundingBox(), fit);
    await button("Zoom in").tap();
    await button("Zoom out").tap();
    assert.deepEqual(await picture.boundingBox(), fit);
    await button("Zoom in").tap();
    await button("Close").tap();
    await viewer.waitFor({ state: "hidden" });
    assert.ok(await focused(opener));
  },
);

for (const fault of ["request", "decode"]) {
  test(
    "a failed picture " +
      fault +
      " presents the complete description without losing the find",
    { timeout: 120000 },
    async (t) => {
      const { page, viewer, opener, button, saved } = await plaque(t);
      await page.route("**/api/5e/handouts/**", (route) =>
        fault === "request"
          ? route.abort()
          : route.fulfill({ contentType: "image/png", body: "broken PNG" }),
      );
      await opener.click();
      await viewer.waitFor();
      const text = viewer.getByText(
        /A star hangs above the inscription “KEEP THE WATCH”\. A tiny crescent is stamped at the lower right edge\./u,
      );
      await text.waitFor();
      assert.ok(await focused(text));
      assert.equal(await button("Show picture").count(), 0);
      const after = await saved();
      await button("Close").click();
      assert.ok(await focused(opener));
      assert.deepEqual(await saved(), after);
      await page
        .locator("#log li")
        .last()
        .filter({ hasText: /Potion of Healing/ })
        .waitFor();
      await clickAction(page, "examine", "flask");
      await page.unroute("**/api/5e/handouts/**");
      await opener.click();
      await button("Read description").waitFor();
      await viewer.getByRole("img").evaluate((img) => img.decode());
    },
  );
}

test(
  "keyboard navigation exposes the short label first and the inscription on request",
  { timeout: 120000 },
  async (t) => {
    const { viewer, page, opener, picture, button } = await plaque(t);
    await opener.press("Enter");
    await picture.evaluate((img) => img.decode());
    const labels = await viewer.ariaSnapshot();
    assert.match(
      labels,
      /img "Bronze watch plaque with a star and an inscription"/u,
    );
    assert.doesNotMatch(labels, /KEEP THE WATCH/u);
    for (const name of [
      "Zoom in",
      "Zoom out",
      "Fit",
      "Read description",
      "Close",
    ]) {
      assert.ok(await button(name).isVisible());
    }
    const press = (key) => page.keyboard.press(key);
    await press("Shift+Tab");
    assert.ok(await focused(button("Read description")));
    await press("Space");
    const text = viewer.getByText(/KEEP THE WATCH.*lower right edge/u);
    assert.ok(await focused(text));
    assert.match(
      await viewer.ariaSnapshot(),
      /KEEP THE WATCH.*lower right edge/u,
    );
    await press("Tab");
    assert.ok(await focused(button("Show picture")));
    await press("Enter");
    assert.ok(await focused(viewer.getByRole("region", { name: "Picture" })));
    assert.doesNotMatch(await viewer.ariaSnapshot(), /KEEP THE WATCH/u);
    await press("Escape");
    assert.ok(await focused(opener));
  },
);

test(
  "dragging the enlarged picture keeps Close in reach and leaves the game still",
  { timeout: 120000 },
  async (t) => {
    const { page, opener, picture, button } = await plaque(t);
    await opener.click();
    await picture.evaluate((img) => img.decode());
    const origin = await page.evaluate(() => [window.scrollX, window.scrollY]);
    const close = await button("Close").boundingBox();
    await button("Zoom in").click();
    await button("Zoom in").click();
    const atCentre = await picture.boundingBox();
    await page.mouse.move(480, 300);
    await page.mouse.down();
    await page.mouse.move(680, 480, { steps: 8 });
    await page.mouse.up();
    const panned = await picture.boundingBox();
    assert.ok(panned.x > atCentre.x + 150 && panned.y > atCentre.y + 150);
    assert.deepEqual(await button("Close").boundingBox(), close);
    assert.deepEqual(
      await page.evaluate(() => [window.scrollX, window.scrollY]),
      origin,
    );
    await button("Close").click();
    assert.ok(await focused(opener));
  },
);

test(
  "keyboard inspection starts fitted, reaches the lower right mark and restores Examine",
  { timeout: 120000 },
  async (t) => {
    const { page, saved, opener, viewer, picture, button } = await plaque(t);
    const press = (key) => page.keyboard.press(key);
    await opener.press("Enter");
    await picture.evaluate((img) => img.decode());
    const before = await saved();
    assert.ok(await focused(button("Close")));
    assert.ok(await button("Zoom in").isVisible());
    const fit = await picture.boundingBox();
    assert.ok(fit.x >= 0 && fit.x + fit.width <= page.viewportSize().width);
    assert.ok(fit.y >= 0 && fit.y + fit.height <= page.viewportSize().height);
    assert.ok(Math.abs(fit.width / fit.height - 1800 / 1050) < 0.01);
    await press("m");
    assert.equal(await page.getByRole("dialog").count(), 1);
    await press("Tab");
    await press("+");
    await press("+");
    assert.ok((await picture.boundingBox()).width > fit.width * 2);
    for (let i = 0; i < 5; i++) {
      await press("ArrowRight");
      await press("ArrowDown");
    }
    const corner = await picture.boundingBox();
    assert.ok(corner.x + corner.width <= page.viewportSize().width);
    assert.ok(corner.y + corner.height <= page.viewportSize().height);
    await press("-");
    assert.ok((await picture.boundingBox()).width < corner.width);
    await press("0");
    assert.deepEqual(await picture.boundingBox(), fit);
    await press("Escape");
    await viewer.waitFor({ state: "hidden" });
    assert.ok(await focused(opener));
    assert.deepEqual(await saved(), before);
    await clickAction(page, "move", "doors");
  },
);

test(
  "examining the plaque shows the picture first and preserves the find and the text record",
  { timeout: 120000 },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), "handout-browser-"));
    const adventure = await loadFifthAdventure(
      "tests/fixtures/plaque-hall.json",
    );
    const options = {
      libraryPath: join(directory, "characters.json"),
      adventures: [adventure],
      qualifies: () => true,
    };
    let server = await startFifthBrowserServer({ ...options, seed: 0 });
    const browser = await launch();
    try {
      const page = await browser.newPage();
      const opened = page.waitForResponse((response) =>
        response.url().endsWith("/api/5e/adventures/start"),
      );
      await createAndStart(page, server.url, adventure.id);
      const initial = await (await opened).json();
      assert.doesNotMatch(
        JSON.stringify(initial),
        /KEEP THE WATCH|watch\.png|Bronze watch plaque|\/handouts\//u,
      );
      const asset =
        server.url + "/api/5e/handouts/" + initial.session.id + "/plaque";
      const status = async (url) => (await page.request.get(url)).status();
      assert.equal(await status(asset), 404);
      const viewer = page.getByRole("dialog", {
        name: /Wall plaque.*Gallery of Deeds/,
      });
      const picture = viewer.getByRole("img", {
        name: "Bronze watch plaque with a star and an inscription",
      });
      const button = (name) =>
        viewer.getByRole("button", { name, exact: true });
      await clickAction(page, "examine", "procession");
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "examine", "plaque");
      await viewer.waitFor();
      const saved = await sessionFile(directory);
      await picture.evaluate((image) => image.decode());
      assert.equal(await status(asset), 200);
      for (const target of [
        "procession",
        "flask",
        "watch.png",
        "..%2fwatch.png",
        "plaque?file=watch.png",
      ]) {
        assert.equal(await status(asset.replace(/plaque$/u, target)), 404);
      }
      assert.equal(await viewer.getByText(/KEEP THE WATCH/).isVisible(), false);
      await button("Read description").click();
      await viewer.getByText(/KEEP THE WATCH.*crescent.*lower right/).waitFor();
      await button("Show picture").click();
      await picture.waitFor();
      await button("Close").click();
      await page
        .locator("#log li")
        .last()
        .filter({ hasText: /KEEP THE WATCH.*Potion of Healing/s })
        .waitFor();
      assert.deepEqual(await sessionFile(directory), saved);
      await clickAction(page, "examine", "flask");
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "examine", "plaque");
      await viewer.waitFor();
      await page.reload();
      await actionButton(page, "examine", "plaque").waitFor();
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "move", "doors");
      await clickAction(page, "move", "gallery");
      assert.equal(await viewer.count(), 0);
      const replay = await sessionFile(directory);
      await server.close();
      server = await startFifthBrowserServer({ ...options, seed: 9 });
      await page.goto(server.url + "/#adventure-" + replay.id);
      await actionButton(page, "examine", "plaque").waitFor();
      assert.equal(await viewer.count(), 0);
      await clickAction(page, "examine", "plaque");
      await picture.evaluate((image) => image.decode());
      const resumed = await sessionFile(directory);
      assert.deepEqual(resumed.state, replay.state);
      assert.deepEqual(resumed.random, replay.random);
      const original = await picture.evaluate((image) => image.src);
      await createAndStart(page, server.url, adventure.id);
      assert.equal(await status(original), 404);
      assert.equal(await page.locator("#open-journal").isVisible(), false);
    } finally {
      await browser.close();
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
);

test(
  "the journal recalls a single plaque at the partly set seal, even after restart",
  { timeout: 120000 },
  async (t) => {
    const { page, directory, press, restart, room } = await playMechanism(
      t,
      await launch(),
      "plaque-hall",
    );
    const journal = page.getByRole("button", { name: "Journal", exact: true });
    const entries = page.getByRole("dialog", { name: "Adventure journal" });
    const plaque = /Wall plaque.*Gallery of Deeds/;
    const recall = entries.getByRole("button", { name: plaque });
    const viewer = page.getByRole("dialog", { name: plaque });
    const picture = viewer.getByRole("img", { name: /Bronze watch plaque/ });
    assert.equal(await journal.isVisible(), false);
    for (let i = 0; i < 2; i++) {
      await clickAction(page, "examine", "plaque");
      await viewer.waitFor();
      await page.keyboard.press("Escape");
      await viewer.waitFor({ state: "hidden" });
      assert.equal(await journal.isVisible(), true);
      assert.equal(await page.locator("#revelation").innerText(), "");
    }
    await clickAction(page, "move", "doors");
    await clickAction(page, "examine", "seal");
    await press("Turn left disc back to hammer");
    const saved = await sessionFile(directory);
    const partial =
      /Left disc: hammer. Centre disc: crown. Right disc: hammer./;
    assert.match(await room(), partial);
    for (const stage of ["play", "reload", "restart"]) {
      if (stage === "reload") {
        await page.reload();
        await journal.waitFor();
      } else if (stage === "restart") {
        await restart();
      }
      assert.equal(await viewer.isVisible(), false);
      await journal.press("Enter");
      await entries
        .getByRole("heading", { name: "Handouts", exact: true })
        .waitFor();
      assert.equal(await recall.count(), 1);
      assert.doesNotMatch(
        await entries.innerText(),
        /KEEP THE WATCH|Royal seal|Carved procession/,
      );
      await recall.press("Enter");
      await picture.evaluate((image) => image.decode());
      await page.keyboard.press("Escape");
      await entries.waitFor();
      assert.ok(await recall.evaluate((button) => button.matches(":focus")));
      await page.keyboard.press("Escape");
      await journal.waitFor();
      assert.match(await room(), partial);
      assert.deepEqual(await sessionFile(directory), saved);
    }
  },
);

test(
  "a finished adventure keeps its handout, but the same character's fresh adventure has no access",
  { timeout: 120000 },
  async (t) => {
    const { page, restart } = await playMechanism(
      t,
      await launch(),
      "plaque-hall",
    );
    const viewer = page.getByRole("dialog", {
      name: /Wall plaque.*Gallery of Deeds/,
    });
    await clickAction(page, "examine", "plaque");
    await viewer.getByRole("button", { name: "Close", exact: true }).click();
    await page.locator("#leave-controls button").click();
    await page.locator("#confirm-leave").click();
    await page.locator("#ending").waitFor();
    await restart();
    await page.locator("#ending").waitFor();
    assert.equal(await viewer.isVisible(), false);
    await page.getByRole("button", { name: "Journal", exact: true }).click();
    const entries = page.getByRole("dialog", { name: "Adventure journal" });
    await entries
      .getByRole("button", { name: /Wall plaque.*Gallery of Deeds/ })
      .click();
    const image = viewer.getByRole("img", { name: /Bronze watch plaque/ });
    const url = await image.evaluate(async (element) => {
      await element.decode();
      return element.src;
    });
    await viewer.getByRole("button", { name: "Close", exact: true }).click();
    await entries.getByRole("button", { name: "Close journal" }).click();
    await page.locator("#ending-next").click();
    await startAdventure(page, "plaque-hall");
    assert.equal(await page.locator("#open-journal").isVisible(), false);
    assert.equal((await page.request.get(url)).status(), 404);
  },
);
