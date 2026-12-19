import assert from "node:assert/strict";
import {
  copyFile,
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
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  actionButton,
  castAt,
  fight,
  settled,
  startAdventure,
} from "./fixtures/browser-journey.mjs";
import { readAda } from "./fixtures/save-files.mjs";
import { launch } from "./fixtures/session-layout.mjs";
import { withRestartDiagnostics } from "./fixtures/cinder-restart.mjs";

test("Cinder Mint retains a failed restart after cleanup without credentials", async (t) => {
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

const mint = "last-shift-at-cinder-mint";
const moves = (...rooms) => rooms.map((id) => ["move", id]);
const toThePress = [
  ...moves("pay-window", "weigh-house", "engravers-bench", "paymasters-office"),
  ["examine", "stove-fender"],
  ["take", "grain-invoice"],
  ...moves("payroll-archive"),
  ["use-on", "counterfoil-register"],
  ["take", "certified-order"],
  ...moves("witness-stair", "records-landing", "sample-lock"),
  ...moves("acid-bench", "proofing-press"),
  ["use-on", "wax-press"],
];
const evidence = [
  ...toThePress,
  ...moves("die-room"),
  ["examine", "witness-summons"],
  ...moves("assay-chamber"),
];
const switchToBarge = [
  ...moves("delivery-yard", "coal-scales"),
  ["examine", "shift-diagram"],
  ["take", "shift-card"],
  ...moves("delivery-yard", "petitioners-steps"),
  ...toThePress,
  ["use-on", "maintenance-shutter"],
  ...moves("casting-pit", "furnace-walk", "stokers-refuge"),
  ["talk", "kits-wish"],
  ...moves("furnace-walk", "casting-pit", "cooling-beds", "ash-lock"),
  ["examine", "service-hooks"],
  ["take", "service-key"],
  ["use-on", "return-selector"],
  ...moves("assay-chamber"),
];
const barge = [
  ...moves("delivery-yard", "coal-scales"),
  ["examine", "shift-diagram"],
  ["take", "shift-card"],
  ...moves("cart-shed", "watch-mess", "chain-walk", "winding-house"),
  ["take", "winding-crank"],
  ["examine", "brake-pawl"],
  ["use-on", "crank-socket"],
  ...moves("bullion-lift", "lift-foot", "stokers-refuge"),
  ["talk", "kits-wish"],
  ...moves("furnace-walk", "casting-pit", "cooling-beds", "ash-lock"),
  ["use-on", "return-selector"],
  ["examine", "service-hooks"],
  ["take", "service-key"],
  ...moves("assay-chamber"),
];

for (const [scenario, title, route, choice, alternative, caches] of [
  ["hearing", "Six names restored", evidence, "enter-proof", "transfer-six"],
  ["barge", "The empty return", barge, "transfer-six", "enter-proof"],
  [
    "change course",
    "The empty return",
    switchToBarge,
    "transfer-six",
    "enter-proof",
  ],
  ["take the wand early", "A pocketful of mint money", evidence],
  [
    "guarded payroll caches",
    "Six names restored",
    evidence,
    "enter-proof",
    "transfer-six",
    {
      "weigh-house": ["dog-run", "clipped-weights"],
      "acid-bench": ["silk-drain", "drain-stone"],
    },
  ],
  [
    "guarded barge caches",
    "The empty return",
    barge,
    "transfer-six",
    "enter-proof",
    {
      "cart-shed": ["gnawed-hamper", "grain-cup"],
      "cooling-beds": ["quench-pen", "catchers-pay", "use-on"],
    },
  ],
]) {
  test(
    `Cinder Mint: ${scenario}, resume and keep Third Bell on Scarce`,
    { timeout: 240000 },
    async (t) => {
      const directory = await mkdtemp(join(tmpdir(), "cinder-mint-"));
      const libraryPath = join(directory, "characters.json");
      let server;
      let browser;
      t.after(async () => {
        await browser?.close();
        await server?.close();
        await rm(directory, { recursive: true, force: true });
      });
      await copyFile(
        new URL("./fixtures/libraries/level-5-ada.json", import.meta.url),
        libraryPath,
      );
      const startServer = async () => {
        server = await startFifthBrowserServer({
          libraryPath,
          seed: 24,
          qualifies: () => true,
        });
      };
      await startServer();
      browser = await launch();
      const page = await browser.newPage();
      page.setDefaultTimeout(12000);
      await page.goto(server.url);
      await page.locator("#open-settings").click();
      await page.locator("#setting-itemsFound-scarce").check();
      await page.locator("#feedback").filter({ hasText: "Saved." }).waitFor();
      await page.goto(server.url);
      await page.locator("#characters .open-character").first().click();
      await startAdventure(page, mint);
      const act = (action, target) =>
        settled(page, () => actionButton(page, action, target).first().click());
      for (const [action, target] of route) {
        await act(action, target);
        if (target === "shift-diagram") {
          assert.match(
            await page.locator("#log").textContent(),
            /still on the peg.*Take/u,
          );
        }
        if (caches?.[target]) {
          const [feature, reward, action = "examine"] = caches[target];
          assert.equal(await actionButton(page, "take", reward).count(), 0);
          if (action === "use-on") {
            await act("examine", feature);
            assert.equal(await actionButton(page, "take", reward).count(), 0);
          }
          await act(action, feature);
          assert.match(await page.locator("#turn").innerText(), /Round/u);
          await fight(page);
          await act("take", reward);
        }
        if (scenario === "hearing" && target === "paymasters-office") {
          await act("examine", "sealing-stand");
          await act("take", "stamp-fees");
        }
        if (scenario === "barge" && target === "lift-foot") {
          await act("examine", "fire-bucket");
          await act("take", "boat-fund");
        }
        if (target === "records-landing" || target === "lift-foot") {
          const roomName = await page.locator("#room-title").innerText();
          await withRestartDiagnostics(
            {
              page,
              directory,
              report: (path) =>
                t.diagnostic(`Restart evidence for ${scenario}: ${path}`),
            },
            async () => {
              await server.close();
              await startServer();
              await page.goto(server.url);
              await page.locator("#characters .continue-adventure").click();
              await page
                .locator("#room-title")
                .filter({ hasText: roomName })
                .waitFor();
            },
          );
        }
        if (target === "watch-mess") {
          await act("examine", "mess-strongbox");
          assert.equal(
            await actionButton(page, "take", "watch-gold").count(),
            0,
          );
        }
        if (target === "die-room") {
          await act("examine", "retirement-cabinet");
          assert.equal(
            await actionButton(page, "take", "founders-die").count(),
            0,
          );
        }
        if (target === "sample-lock" && choice === undefined) {
          await act("examine", "sample-cases");
          assert.match(await page.locator("#turn").innerText(), /Round/u);
          await fight(page);
          await act("take", "guild-chain");
        }
      }
      await page.reload();
      // The page fetches the session after it loads. Until its history is
      // shown, `settled` would count from an empty log and return on the old
      // entries, before its own action has been answered.
      await page.locator("#adventure").waitFor({ state: "visible" });
      await page.locator("#log li").first().waitFor();
      if (choice !== undefined) {
        await act("talk", "six-voices");
        if (scenario === "change course") {
          assert.equal(
            await actionButton(page, "talk", alternative).isEnabled(),
            true,
          );
        }
        await act("talk", choice);
        assert.equal(await actionButton(page, "talk", alternative).count(), 0);
        if (choice === "transfer-six") {
          await act("take", "transfer-docket");
        }
      }
      if (choice === undefined) {
        await act("break", "proof-door");
      }
      if (await actionButton(page, "unlock", "proof-door").count()) {
        await act("unlock", "proof-door");
      }
      await act("move", "proof-vault");
      await act("examine", "foremans-drawer");
      const panel = page.locator("#objectives");
      assert.doesNotMatch(await panel.innerText(), /Third Bell/u);
      await act("take", "foremans-wand");
      assert.match(
        await panel.innerText(),
        choice === "enter-proof"
          ? /^Objectives 2 of 2 \(Six apprentices saved, Third Bell claimed\)$/u
          : /^Objectives 1 of 2 \(Third Bell claimed\)$/u,
      );
      if (choice === undefined) {
        await act("examine", "bond-tin");
        assert.equal(
          await actionButton(page, "take", "foremans-garnet").count(),
          0,
        );
      }
      assert.match(await page.locator("#inventory").innerText(), /Third Bell/u);
      await act("examine", "wharf-release");
      if (scenario === "change course") {
        await act("move", "ash-wharf");
        await page.locator("#leave-controls button").click();
        assert.match(
          await page.locator("#leave-warning").innerText(),
          /Objective not met/u,
        );
        await page.locator("#cancel-leave").click();
        await act("move", "proof-vault");
      }
      if (choice === "transfer-six") {
        for (const item of ["transfer-docket", "shift-card"]) {
          await settled(page, () =>
            page
              .locator(
                `button.act[data-action="use-on"][data-target="wharf-release"][data-item="${item}"]`,
              )
              .click(),
          );
        }
      }
      assert.match(
        await panel.innerText(),
        choice === undefined ? /1 of 2/u : /2 of 2/u,
      );
      await act("move", "ash-wharf");
      if (choice === undefined) {
        assert.match(await page.locator("#turn").innerText(), /Round/u);
        await castAt(page, "magic-missile", "wharf-bow", {
          item: `${mint}/foremans-wand`,
          slot: 3,
        });
        await fight(page);
      }
      await page.locator("#leave-controls button").click();
      const [response] = await Promise.all([
        page.waitForResponse("**/api/5e/session/explore"),
        page.locator("#confirm-leave").click(),
      ]);
      await page.locator("#ending").waitFor({ state: "visible" });
      assert.equal(await page.locator("#ending-title").innerText(), title);
      assert.equal(response.status(), 200);
      assert.equal(
        (await response.json()).session.ending.objective,
        choice !== undefined,
      );
      const { sheet, session } = await readAda(libraryPath);
      assert.equal(session, undefined);
      assert.deepEqual(
        sheet.magicItems.find(({ wand }) => wand === "third-bell"),
        {
          id: `${mint}/foremans-wand`,
          wand: "third-bell",
          charges: 7,
        },
      );
    },
  );
}

for (const outcome of ["leave", "abandon", "direct", "short"]) {
  test(
    "Personal relief payment, restart and " + outcome,
    { timeout: 240000 },
    async (t) => {
      const directory = await mkdtemp(join(tmpdir(), "relief-"));
      const libraryPath = join(directory, "characters.json");
      const library = JSON.parse(
        await readFile(
          new URL("./fixtures/libraries/level-5-ada.json", import.meta.url),
          "utf8",
        ),
      );
      library.characters[0].sheet.purse = outcome === "short" ? 14999 : 22500;
      await writeFile(libraryPath, JSON.stringify(library));
      const start = () =>
        startFifthBrowserServer({
          libraryPath,
          seed: 24,
          qualifies: () => true,
        });
      const initial = await start();
      let server = initial;
      const browser = await launch();
      t.after(async () => {
        await browser.close();
        await server?.close();
        await rm(directory, { recursive: true, force: true });
      });
      const page = await browser.newPage({
        viewport: { width: 1200, height: 900 },
      });
      page.setDefaultTimeout(30000);
      await page.goto(initial.url);
      await page.locator("#characters .open-character").first().click();
      await startAdventure(page, mint);
      const act = (action, target) =>
        settled(page, () => actionButton(page, action, target).first().click());
      const back = [
        "paymasters-office",
        "engravers-bench",
        "weigh-house",
        "pay-window",
        "petitioners-steps",
        "delivery-yard",
      ];
      const split =
        evidence.findIndex(([, id]) => id === "certified-order") + 1;
      for (const [action, target] of [
        ...evidence.slice(0, split),
        ...moves(...back),
        ["use-on", "delivery-ledger"],
        ["take", "relief-account"],
        ...moves(...back.slice(0, -1).reverse(), "payroll-archive"),
        ...evidence.slice(split),
      ]) {
        await act(action, target);
      }
      assert.match(
        await page.locator("#revelation").textContent(),
        /Five want the boat/u,
      );
      await page.locator("#open-journal").click();
      assert.equal(
        await page.locator("#journal-entries").locator(":scope > *").count(),
        6,
      );
      await page.getByText("Close journal").click();
      const terms = page.locator("#relief-terms");
      await terms.waitFor();
      const old = await readFile(libraryPath, "utf8");
      const id = (await readAda(libraryPath)).session.id;
      const post = (path, body) =>
        page.evaluate(
          async ([url, data]) => {
            const response = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            });
            return { ok: response.ok, body: await response.json() };
          },
          [path, body],
        );
      const snapshot = async () =>
        (await post("/api/5e/session", { sessionId: id })).body.session;
      const request = { sessionId: id, sequence: (await snapshot()).sequence };
      const endpoint = "/api/5e/session/sign-relief";
      assert.equal(
        (
          await post("/api/5e/session/explore", {
            ...request,
            action: "use-on",
            target: "relief-register:relief-account",
          })
        ).ok,
        false,
      );
      assert.equal(
        (await post(endpoint, { ...request, confirm: false })).ok,
        false,
      );
      assert.equal(
        (await post(endpoint, { ...request, confirm: true, purse: 90000 })).ok,
        false,
      );
      if (outcome === "short") {
        assert.equal(await page.locator("#review-relief").isVisible(), false);
        assert.equal(
          (await post(endpoint, { ...request, confirm: true })).ok,
          false,
        );
        await act("talk", "enter-proof");
        assert.equal((await readAda(libraryPath)).sheet.purse, 14999);
        return;
      }
      await page.locator("#review-relief").click();
      assert.match(
        await page.locator("#relief-summary").innerText(),
        /225 gp.*75 gp/u,
      );
      await page.locator("#cancel-relief").click();
      assert.equal((await snapshot()).sequence, request.sequence);
      assert.equal(await readFile(libraryPath, "utf8"), old);
      await page.locator("#review-relief").click();
      await settled(page, () => page.locator("#sign-relief").click());
      assert.match(
        await page.locator("#log").textContent(),
        /Receipt.*150 gp/u,
      );
      assert.match(
        await page.locator("#objectives").innerText(),
        /Six apprentices saved/u,
      );
      assert.equal(
        (await post(endpoint, { ...request, confirm: true })).ok,
        false,
      );
      assert.equal((await readAda(libraryPath)).sheet.purse, 7500);
      await initial.close();
      // Simulate interruption after the session was saved but before the library mirror.
      if (outcome === "abandon" || outcome === "direct") {
        await writeFile(libraryPath, old);
      }
      const resumed = await start();
      server = resumed;
      await page.goto(server.url);
      if (outcome !== "direct") {
        await page.locator("#characters .continue-adventure").click();
        await page.locator("#log li").first().waitFor();
        assert.equal((await snapshot()).journal.length, 6);
        assert.equal(await page.locator("#relief").isVisible(), false);
        assert.equal(
          await actionButton(page, "talk", "enter-proof").count(),
          0,
        );
      }
      if (outcome === "leave") {
        await act("unlock", "proof-door");
        await act("move", "proof-vault");
        await act("examine", "wharf-release");
        await act("move", "ash-wharf");
        await page.locator("#leave-controls button").click();
        assert.match(
          await page.locator("#leave-question").innerText(),
          /seventh signature/u,
        );
        await page.locator("#confirm-leave").click();
        await page.locator("#ending").waitFor();
        assert.equal(
          await page.locator("#ending-title").innerText(),
          "The seventh signature",
        );
      } else {
        await page.goto(server.url);
        await page.locator("#characters .open-character").first().click();
        await page.locator("#abandon-adventure").click();
        await page.locator("#confirm-abandon").click();
        await page
          .locator("#feedback")
          .filter({ hasText: "abandoned" })
          .waitFor({ state: "attached" });
      }
      const result = await readAda(libraryPath);
      assert.equal(result.sheet.purse, 7500);
      assert.equal(result.session, undefined);
    },
  );
}
