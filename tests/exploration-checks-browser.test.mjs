// #132, browser → API → storage: force a door, fail and pass checks on
// different seeds, find and disarm a trap or spring it, and talk to a creature
// by clicking and by typing. Each check and saving throw is its own labelled
// roll group in the history, and every die matches an engine run on the seed.
import assert from "node:assert/strict";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { createSeededRandom } from "../dist/random.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { sessionSeed } from "../dist/session-5e.js";
import { sealedCrypt } from "./fixtures/modules.mjs";
import { validateModule } from "./fixtures/bestiary.mjs";
import {
  actionButton,
  clickAction,
  createAndStart,
  settled,
} from "./fixtures/browser-journey.mjs";
import { firstFighter, launch } from "./fixtures/session-layout.mjs";
import { sessionFile } from "./fixtures/save-files.mjs";
import { recordingRandom } from "./fixtures/seed-search.mjs";

const crypt = sealedCrypt;

const FORCE = { type: "force", doorId: "swollen-door" };
const TO_HALL = { type: "move", destinationId: "hall" };
const ASK_WARDEN = { type: "talk", topicId: "warden" };
const ASK_KEY = { type: "talk", topicId: "key-whereabouts" };
const SEARCH = { type: "search", roomId: "hall" };
const DISARM = { type: "disarm", trapId: "dart-trap" };
const TO_OFFERINGS = { type: "move", destinationId: "offering-room" };

/**
 * Plays the journey on `seed` as the browser test does: force the door, go
 * to the hall, ask about the warden and (typed) the key, search, disarm a
 * found trap, and go through to the offering room. Returns each action's dice,
 * each check's outcome and the final state.
 */
function simulate(seed) {
  const runtime = createFifthRuntime(crypt, firstFighter(seed));
  const source = createSeededRandom(sessionSeed(seed, 1));
  const drawn = [];
  const random = recordingRandom(source, drawn);
  const run = (state, action) => {
    drawn.push([]);
    const result = runtime.handleAction(state, action, random);
    assert.equal(result.rejection, undefined, result.rejection?.reason);
    return result.state;
  };
  let state = run(runtime.createSession(), { type: "begin" });
  for (const action of [FORCE, TO_HALL, ASK_WARDEN, ASK_KEY, SEARCH]) {
    state = run(state, action);
  }
  const found = state.foundTrapIds.includes("dart-trap");
  if (found) {
    state = run(state, DISARM);
  }
  const passed = (id) =>
    state.checks.find((entry) => entry.id === id)?.band.startsWith("success");
  const outcome = {
    forced: passed("force:swollen-door"),
    found,
    disarmed: passed("disarm:dart-trap") === true,
  };
  state = run(state, TO_OFFERINGS);
  return { drawn, state, ...outcome };
}

/** The first seed whose journey fits `wanted`. */
function findSeed(wanted) {
  for (let seed = 0; seed < 5000; seed++) {
    const run = simulate(seed);
    if (wanted(run)) {
      return seed;
    }
  }
  throw new Error("no seed for the journey");
}

/** A scripted AI DM that answers a question about the key with talk. */
function talkingDm() {
  return {
    async respond(request) {
      return request.toolResults.length === 0
        ? {
            toolCalls: [
              {
                id: "call-1",
                name: "talk",
                argumentsJson: JSON.stringify({ topic: "key-whereabouts" }),
              },
            ],
          }
        : { text: "Unreachable: the engine writes talk replies." };
    },
  };
}

const screen = (page) =>
  page.evaluate(() => ({
    status: document.getElementById("session-status").innerText,
    room: document.getElementById("room").innerText,
    actions: [
      ...document.querySelectorAll("#room button.act, #action-bar button"),
    ]
      .map((button) => {
        const reason = button.getAttribute("aria-describedby");
        return (
          (button.getAttribute("aria-label") || button.textContent) +
          (reason ? " " + document.getElementById(reason).textContent : "")
        );
      })
      .join("\n"),
    log: document.getElementById("log").textContent,
  }));

/** Clicks a room card's button (#520) and waits for its settled history entry. */
const click = (page, action, target) =>
  settled(page, () =>
    page
      .locator(`#room button[data-action="${action}"][data-target="${target}"]`)
      .click(),
  );

const lastEntry = (page) => page.locator("#log li").last();
/** The compact text of the newest entry's lines that have rolls. */
const compact = (page) =>
  lastEntry(page)
    .locator(".compact")
    .evaluateAll((nodes) => nodes.map((node) => node.textContent));

/**
 * Plays the crypt on `seed` and runs `check` in the offering room. With
 * `reload`, a reload must show the same screen (one variant is enough; the
 * restart on another seed is checked in encounter-5e-browser.test.mjs).
 */
async function play(seed, check, { reload = false } = {}) {
  const expected = simulate(seed);
  const directory = await mkdtemp(join(tmpdir(), "issue-132-"));
  const libraryPath = join(directory, "characters.json");
  const server = await startFifthBrowserServer({
    adventures: [crypt],
    libraryPath,
    seed,
    dmModel: talkingDm(),
  });
  const browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
  });
  page.setDefaultTimeout(5000);
  try {
    await createAndStart(page, server.url, "sealed-crypt");

    let shown = await screen(page);
    assert.doesNotMatch(shown.actions, /Go west to Flooded Cell/);
    assert.match(shown.actions, /Force Swollen Door/);
    assert.match(shown.actions, /Search Crypt Stair/);
    assert.match(shown.room, /Swollen Door: shut\./);

    await click(page, "force", "swollen-door");
    const [forceLine] = await compact(page);
    assert.match(
      forceLine,
      new RegExp(
        `^Ada Athletics check ${expected.forced ? "Success" : "Failure"} d20 \\d+ [+−] \\d+ \\+ 2 prof = \\d+ vs DC 13$`,
      ),
    );
    shown = await screen(page);
    assert.doesNotMatch(shown.actions, /Force Swollen Door/);
    if (expected.forced) {
      assert.match(
        shown.actions,
        /Go west to Flooded Cell \(not yet explored\)/,
      );
    } else {
      assert.doesNotMatch(shown.actions, /Go west to Flooded Cell/);
      assert.match(shown.room, /Swollen Door: shut\./);
    }

    await click(page, "move", "hall");
    await click(page, "talk", "warden");
    assert.match(
      await lastEntry(page).textContent(),
      /Bound Smuggler: "I lifted the sarcophagus lid/,
    );
    // Typed: the AI DM's talk tool, whose check the engine rolls.
    await page
      .locator("#message")
      .fill("Ask the smuggler where the iron key is.");
    await page.locator("#send-message").click();
    await lastEntry(page).filter({ hasText: "Bound Smuggler:" }).waitFor();
    const [keyLine] = await compact(page);
    assert.match(keyLine, /^Ada Persuasion check (Success|Failure) d20 \d+/);
    shown = await screen(page);
    assert.match(
      shown.actions,
      /Talk to Bound Smuggler about the warden Already asked/,
    );
    assert.match(
      shown.actions,
      /Talk to Bound Smuggler about the iron key Already asked/,
    );
    assert.match(shown.room, /About the warden: "I lifted the sarcophagus lid/);

    await click(page, "search", "hall");
    const [searchLine] = await compact(page);
    assert.match(
      searchLine,
      new RegExp(
        `^Ada Perception check ${expected.found ? "Success" : "Failure"} `,
      ),
    );
    shown = await screen(page);
    assert.match(shown.actions, /Search Hall of Niches Already searched/);
    if (expected.found) {
      assert.match(shown.room, /Dart Trap: found, armed\./);
      await click(page, "disarm", "dart-trap");
      assert.match(
        (await compact(page))[0],
        new RegExp(
          `^Ada Dexterity check ${expected.disarmed ? "Success" : "Failure"} `,
        ),
      );
      shown = await screen(page);
      assert.match(
        shown.actions,
        expected.disarmed
          ? /Disarm Dart Trap Trap disarmed/
          : /Disarm Dart Trap Already tried/,
      );
    } else {
      assert.doesNotMatch(shown.room, /Dart Trap/);
      assert.doesNotMatch(shown.actions, /Disarm/);
    }

    await click(page, "move", "offering-room");
    await check(page, expected);

    if (reload) {
      // A reload shows the same screen, from the saved session.
      shown = await screen(page);
      await page.reload();
      await page.locator("#adventure").waitFor({ state: "visible" });
      assert.deepEqual(await screen(page), shown);
    }

    // Every die matches an uninterrupted engine run on the same seed.
    const file = await sessionFile(directory);
    assert.deepEqual(
      file.transitions.map(({ rolls }) => rolls),
      expected.drawn,
    );
    assert.deepEqual(file.state, expected.state);
    assert.deepEqual(
      file.transitions.find(({ source }) => source === "message").action,
      ASK_KEY,
    );
  } finally {
    await browser.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
}

test(
  "the door holds, the search finds nothing, and the trap springs: a saving throw against its damage",
  { timeout: 120000 },
  async () => {
    const seed = findSeed(
      (run) => !run.forced && !run.found && run.state.status === "playing",
    );
    await play(
      seed,
      async (page, expected) => {
        const lines = await compact(page);
        assert.match(
          lines[0],
          /^Ada Dexterity saving throw (Success|Failure) d20 \d+ [+−] \d+ = \d+ vs DC 12$/,
        );
        assert.match(
          lines[1],
          /^Dart Trap → Ada \d+ piercing \(d4 \d \+ d4 \d(, halved)?\) → \d+\/\d+ HP$/,
        );
        const shown = await screen(page);
        assert.match(
          shown.status,
          new RegExp(`HP ${expected.state.character.hp}/`),
        );
        assert.match(shown.room, /^Offering Room\n/);
        assert.match(shown.room, /Dart Trap: sprung\./);
      },
      { reload: true },
    );
  },
);

test(
  "the door is forced, the trap found and disarmed, and the way through is safe",
  { timeout: 120000 },
  async () => {
    const seed = findSeed((run) => run.forced && run.found && run.disarmed);
    await play(seed, async (page, expected) => {
      assert.deepEqual(await compact(page), []);
      const shown = await screen(page);
      assert.match(shown.room, /^Offering Room\n/);
      assert.match(shown.room, /Dart Trap: disarmed\./);
      assert.equal(expected.state.sprungTrapIds.length, 0);
    });
  },
);

// #732. Reuse the test-owned plaque and its image. The alarm flag is
// deliberately unrelated to learning what the plaque says.
async function checkedPlaque(t, { failureReveals = false } = {}) {
  const directory = await mkdtemp(join(tmpdir(), "checked-plaque-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const module = JSON.parse(
    await readFile("tests/fixtures/plaque-hall.json", "utf8"),
  );
  module.flags.push("alerted");
  module.alarm = { flag: "alerted", text: "Boots sound in the passage." };
  const plaque = module.rooms[0].features.find(({ id }) => id === "plaque");
  plaque.changed = [
    { when: "alerted", description: "The plaque rattles in its frame." },
  ];
  plaque.check = {
    skill: "perception",
    dc: 12,
    retry: {
      cost: {
        type: "damage",
        dice: 1,
        sides: 4,
        modifier: 0,
        damageType: "piercing",
        defeatEndingId: "fallen",
      },
    },
    noRollWhen: {
      type: "discovered",
      feature: "procession",
      name: "the procession",
    },
    bands: {
      failure: { text: "The cover clangs shut.", noisy: true },
      success: {
        text: "The cover slides aside.",
        effects: [
          { type: "discovery", feature: "plaque" },
          { type: "item", item: "flask" },
        ],
      },
    },
  };
  if (failureReveals) {
    const { failure, success } = plaque.check.bands;
    failure.effects = [success.effects.shift()];
  }
  const path = join(directory, "plaque-hall.json");
  await cp("tests/fixtures/plaque-hall", join(directory, "plaque-hall"), {
    recursive: true,
  });
  await writeFile(path, JSON.stringify(module));
  const adventure = await loadFifthAdventure(path);
  const options = {
    libraryPath: join(directory, "characters.json"),
    adventures: [adventure],
    qualifies: () => true,
  };
  // Perception 3 on the die, then 4 damage and a 20 on a paid retry.
  const server = await startFifthBrowserServer({ ...options, seed: 4 });
  let resumed;
  const currentServer = () => resumed ?? server;
  t.after(() => currentServer().close());
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const viewer = page.getByRole("dialog", {
    name: /Wall plaque.*Gallery of Deeds/,
  });
  const examine = actionButton(page, "examine", "plaque").filter({
    hasNotText: "Try again",
  });
  const retry = page.getByRole("button", {
    name: /Try again: Examine Wall plaque/i,
  });
  const saved = () => sessionFile(directory);
  const opened = page.waitForResponse((r) =>
    r.url().endsWith("/api/5e/adventures/start"),
  );
  await createAndStart(page, server.url, adventure.id);
  const initial = await (await opened).json();
  const status = async () =>
    (
      await page.request.get(
        `${currentServer().url}/api/5e/handouts/${initial.session.id}/plaque`,
      )
    ).status();
  const hidden = async (response) => {
    assert.equal(await viewer.count(), 0);
    assert.equal(await page.locator("#open-journal").isVisible(), false);
    assert.deepEqual(response.session.handouts, []);
    assert.doesNotMatch(
      JSON.stringify(response),
      /KEEP THE WATCH|watch\.png|Bronze watch plaque|\/handouts\//u,
    );
    assert.equal(await status(), 404);
  };
  await hidden(initial);

  const restart = async () => {
    await server.close();
    resumed = await startFifthBrowserServer({ ...options, seed: 9 });
    await page.goto(resumed.url + "/#adventure-" + initial.session.id);
    await examine.waitFor();
  };
  delete plaque.handout;
  const textOnly = validateModule(module);
  return {
    page,
    viewer,
    saved,
    status,
    examine,
    retry,
    hidden,
    restart,
    textOnly,
  };
}

// Replay the same actions without the illustration, on the starting seed.
function compareTextPlay(textOnly, resumed, actions) {
  const runtime = createFifthRuntime(textOnly, firstFighter(4));
  const drawn = [];
  const random = recordingRandom(createSeededRandom(sessionSeed(4, 1)), drawn);
  let state = runtime.createSession();
  for (const action of actions) {
    drawn.push([]);
    const result = runtime.handleAction(state, action, random);
    assert.equal(result.rejection, undefined);
    state = result.state;
  }
  assert.deepEqual(
    resumed.transitions.map(({ action }) => action),
    actions,
  );
  assert.deepEqual(
    resumed.transitions.map(({ rolls }) => rolls),
    drawn,
  );
  assert.deepEqual(resumed.state, state);
}

for (const paid of [true, false]) {
  const route = paid
    ? "paying for a retry"
    : "finding a clue that waives the roll";
  test(
    "the failed check hides the plaque until " + route,
    { timeout: 120000 },
    async (t) => {
      const {
        viewer,
        saved,
        status,
        retry,
        hidden,
        page,
        examine,
        restart,
        textOnly,
      } = await checkedPlaque(t);
      const failure = page.waitForResponse((r) =>
        r.url().endsWith("/api/5e/session/explore"),
      );
      await settled(page, () => examine.click());
      await hidden(await (await failure).json());
      assert.match(await examine.innerText(), /Examined/);
      assert.match(await lastEntry(page).innerText(), /The cover clangs shut./);
      assert.match(
        await lastEntry(page).innerText(),
        /Boots sound in the passage./,
      );
      assert.ok(await retry.isVisible());
      const failed = await saved();
      assert.ok(failed.state.flags.includes("alerted"));
      assert.doesNotMatch(
        JSON.stringify(failed),
        /KEEP THE WATCH|watch\.png|Bronze watch plaque/,
      );
      const look = { type: "examine", targetId: "plaque" };
      const actions = [{ type: "begin" }, look];

      if (paid) {
        await settled(page, () => retry.click());
        actions.push({ ...look, retry: true });
      } else {
        await clickAction(page, "examine", "procession");
        assert.equal(await status(), 404);
        assert.equal(await retry.count(), 0);
        await settled(page, () => examine.click());
        actions.push({ type: "examine", targetId: "procession" }, look);
      }
      const picture = viewer.getByRole("img", { name: /Bronze watch plaque/ });
      assert.ok(await viewer.isVisible());
      await picture.evaluate((img) => img.decode());
      assert.equal(await status(), 200);
      const earned = await saved();
      assert.equal(
        earned.state.character.hp,
        failed.state.character.hp - (paid ? 4 : 0),
      );
      await viewer.getByRole("button", { name: "Read description" }).click();
      await viewer.getByText(/KEEP THE WATCH/).waitFor();
      await viewer.getByRole("button", { name: "Close" }).click();
      assert.deepEqual(await saved(), earned);
      assert.equal(await retry.count(), 0);
      const entry = await lastEntry(page).innerText();
      assert.match(entry, /The cover slides aside.*Potion of Healing/s);
      assert.match(entry, paid ? /4 piercing/ : /No roll needed/);
      assert.ok(await actionButton(page, "take", "flask").isVisible());

      await restart();
      assert.equal(await viewer.count(), 0);
      assert.equal(await status(), 200);
      await settled(page, () => examine.click());
      await picture.evaluate((img) => img.decode());
      await page.keyboard.press("Escape");
      const resumed = await saved();
      assert.deepEqual(resumed.random, earned.random);
      assert.deepEqual(resumed.state, earned.state);
      compareTextPlay(textOnly, resumed, [...actions, look]);
    },
  );
}

test(
  "a failure that reveals the plaque earns it even if a later success reveals only an item",
  { timeout: 120000 },
  async (t) => {
    const { page, viewer, status, retry, examine } = await checkedPlaque(t, {
      failureReveals: true,
    });
    await settled(page, () => examine.click());
    const picture = viewer.getByRole("img", { name: /Bronze watch plaque/ });
    assert.ok(await viewer.isVisible());
    await picture.evaluate((img) => img.decode());
    await page.keyboard.press("Escape");
    assert.match(await lastEntry(page).innerText(), /Failure/);
    await settled(page, () => retry.click());
    assert.match(
      await lastEntry(page).innerText(),
      /Success.*Potion of Healing/s,
    );
    assert.equal(await viewer.count(), 0);
    assert.equal(await status(), 200);
    await settled(page, () => examine.click());
    await picture.evaluate((img) => img.decode());
  },
);
