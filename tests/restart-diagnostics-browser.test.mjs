import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { launch } from "./fixtures/session-layout.mjs";
import { withRestartDiagnostics } from "./fixtures/restart-diagnostics.mjs";

test("Diagnostics retain a failed browser restart after cleanup without credentials", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "restart-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = join(root, "live");
  await mkdir(join(directory, "characters-adventures"), { recursive: true });
  await writeFile(join(directory, "characters.json"), "broken library");
  await writeFile(
    join(directory, "characters-adventures", "ada.json"),
    "partial session",
  );
  await writeFile(join(directory, "settings.json"), "private");
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("http://localhost/**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "text/html",
      body: `<section id="library"><h2>Your characters</h2><p id="feedback">Load failed</p>
        <ul id="characters"></ul><p id="no-characters">No characters yet.</p></section>
        <script>console.error("Rejected Bearer private"); throw Error("startup failed")</script>`,
    }),
  );
  let artifact;
  const route = "#adventure-0123456789abcdef0123456789abcdef";
  const failure = new Error("Continue missing");
  await assert.rejects(
    withRestartDiagnostics(
      {
        page,
        directory,
        root,
        report: (path) => {
          artifact = path;
        },
      },
      async () => {
        await page.goto(`http://localhost/library?key=private${route}`);
        throw failure;
      },
    ),
    (error) => error === failure,
  );
  await rm(directory, { recursive: true });
  assert.deepEqual((await readdir(artifact)).sort(), [
    "characters-adventures",
    "characters.json",
    "restart.json",
  ]);
  const report = await readFile(join(artifact, "restart.json"), "utf8");
  assert.equal(JSON.parse(report).url, `http://localhost/library${route}`);
  assert.doesNotMatch(report, /private/u);
  for (const text of [
    "Your characters",
    "No characters yet.",
    "Load failed",
    "startup failed",
    "Rejected",
    "503",
  ]) {
    assert.ok(report.includes(text), report);
  }
  assert.equal(
    await readFile(join(artifact, "characters.json"), "utf8"),
    "broken library",
  );
  assert.equal(
    await readFile(join(artifact, "characters-adventures", "ada.json"), "utf8"),
    "partial session",
  );
});
