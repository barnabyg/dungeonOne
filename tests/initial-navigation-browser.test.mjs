import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { navigate } from "./fixtures/initial-navigation.mjs";
import { launch } from "./fixtures/session-layout.mjs";

test("initial navigation retains safe evidence of a stalled load after browser cleanup", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "navigation-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const browser = await launch();
  let file;
  try {
    const page = await browser.newPage();
    await page.route("http://localhost/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/slow.png") {
        return;
      }
      if (path === "/broken.png") {
        return route.abort();
      }
      return route.fulfill({
        contentType: "text/html",
        body: `<button id="open-creation">private</button>
          <script>console.error("Bearer private"); throw TypeError("sk-private")</script>
          <img src="/broken.png?key=private"><img src="/slow.png?key=private">`,
      });
    });
    const options = {
      root,
      report: (path) => {
        file = path;
      },
    };
    await navigate(page, "about:blank", options);
    assert.deepEqual(await readdir(root), []);
    page.setDefaultNavigationTimeout(5000);
    await assert.rejects(
      navigate(page, "http://localhost/?token=private#private", options),
      { name: "TimeoutError", message: /page.goto/u },
    );
  } finally {
    await browser.close();
  }
  const evidence = await readFile(file, "utf8");
  assert.doesNotMatch(evidence, /private/u);
  const report = JSON.parse(evidence);
  assert.equal(report.target, "http://localhost/");
  assert.equal(report.url, report.target);
  assert.equal(report.state.readyState, "interactive");
  assert.equal(report.state.creationVisible, true);
  assert.ok(report.consoleErrors.length > 0);
  assert.ok(report.pageErrors.includes("TypeError"));
  assert.deepEqual(report.outstanding, ["http://localhost/slow.png"]);
  assert.ok(
    report.failed.some((entry) => entry.url === "http://localhost/broken.png"),
  );
});
