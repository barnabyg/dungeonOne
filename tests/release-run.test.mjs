// Gold through the real CLI, browser server, saved library and DM tools.
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import {
  FIFTH_DM_CASES,
  scriptedCaseModel,
  startAdventureOverHttp,
  startSavedAdventureOverHttp,
} from "../dist/dm-evaluation-5e.js";
import {
  chooseFightStep,
  generateReleaseRun,
  playReleaseRun,
} from "../dist/release-run-5e.js";
import { libraryAt } from "../dist/test-fighter-5e.js";
import { narratingDm } from "./fixtures/session-layout.mjs";

const RELEASE_SEED = 0;
const gold = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "goblin-kings-gold",
);
const script = fileURLToPath(
  new URL("../scripts/qualify-release-live.mjs", import.meta.url),
);

/** With `saved`, the library starts holding level-1 Ada, already saved. */
const withServer = async (dmModel, work, { saved = false } = {}) => {
  const directory = await mkdtemp(join(tmpdir(), "gold-release-"));
  const libraryPath = join(directory, "characters.json");
  if (saved) {
    await writeFile(libraryPath, JSON.stringify(libraryAt(1)));
  }
  const server = await startFifthBrowserServer({
    libraryPath,
    seed: RELEASE_SEED,
    dmModel,
    // shipped-modules.test.mjs gates every shipped module; skip it here.
    qualifies: () => true,
  });
  try {
    await work(server.url, libraryPath);
  } finally {
    await server.close();
    await rm(directory, { recursive: true, force: true });
  }
};

test("the release run plays Gold’s generated route to victory, by button when the DM only narrates", () =>
  withServer(
    narratingDm(),
    async (url, libraryPath) => {
      const [{ sheet }] = libraryAt(1).characters;
      const { session, turns } = await playReleaseRun({
        url,
        session: await startSavedAdventureOverHttp(url, "goblin-kings-gold"),
        ...generateReleaseRun(gold, sheet, { seed: RELEASE_SEED }),
      });
      assert.equal(session.status, "victory");
      assert.equal(session.ending.kind, "victory");
      assert.deepEqual(
        turns.filter(({ skipped }) => skipped !== undefined),
        [],
      );
      // Every typed step went unanswered, so every step took its button.
      assert.ok(
        turns.every(({ committed, fallback }) => !committed && fallback),
      );
      const leave = turns.at(-1);
      assert.equal(leave.message, undefined);
      assert.match(leave.intent, /^leave /u);
      assert.ok(turns.some(({ phase }) => phase === "fight"));
      assert.equal(session.ending.rewards.totalXp, 350);
      assert.equal(session.ending.rewards.level, 2);
      // The library on disk credits them and frees Ada.
      const library = JSON.parse(await readFile(libraryPath, "utf8"));
      const [ada] = library.characters;
      assert.equal(ada.sheet.level, 2);
      assert.equal(ada.sheet.xp, session.ending.rewards.totalXp);
      assert.equal(ada.session, undefined);
    },
    { saved: true },
  ));

test("a step the DM's turn did is not pressed again; one it left undone is", () =>
  withServer(
    {
      // Always reads the sign: right for the first step, and a
      // wasted re-read for the second, which leaves Ada at the entrance.
      async respond(request) {
        return request.toolResults.length > 0
          ? { text: "So it is." }
          : {
              toolCalls: [
                {
                  id: "call",
                  name: "examine",
                  argumentsJson: JSON.stringify({ target: "haulage-sign" }),
                },
              ],
            };
      },
    },
    async (url) => {
      const { session, turns } = await playReleaseRun({
        url,
        session: await startAdventureOverHttp(url, gold.id),
        route: [
          {
            action: "examine",
            target: "haulage-sign",
            say: "Read the dwarven sign.",
          },
          {
            action: "move",
            target: "sorting-shed",
            say: "Follow the rails to the shed.",
          },
        ],
      });
      assert.deepEqual(
        turns.map(({ committed, matched, fallback }) => ({
          committed,
          matched,
          fallback,
        })),
        [
          { committed: true, matched: true, fallback: false },
          { committed: true, matched: false, fallback: true },
        ],
      );
      assert.equal(session.room.id, "sorting-shed");
      assert.match(turns[0].reply, /haulage sign/iu);
    },
  ));

test("the Gold DM's typed examination earns only the winch handout after arrival", async () => {
  const sample = FIFTH_DM_CASES.find(({ id }) => id === "examine-winch");
  assert.ok(sample);
  const script = scriptedCaseModel(sample);
  const narrator = narratingDm();
  await withServer(
    {
      respond(request) {
        return request.playerInput === sample.playerInput
          ? script.respond(request)
          : narrator.respond(request);
      },
    },
    async (url) => {
      const [{ sheet }] = libraryAt(1).characters;
      const { route } = generateReleaseRun(gold, sheet, { seed: RELEASE_SEED });
      const index = route.findIndex(
        (step) => step.action === "examine" && step.target === "winch",
      );
      assert.ok(index > 0);
      const before = await playReleaseRun({
        url,
        session: await startSavedAdventureOverHttp(url, gold.id),
        route: route.slice(0, index),
      });
      assert.equal(before.session.room.id, "chasm");
      assert.ok(!before.session.handouts.some(({ id }) => id === "winch"));
      const after = await playReleaseRun({
        url,
        session: before.session,
        route: [{ ...route[index], say: sample.playerInput }],
      });
      assert.equal(after.turns[0].matched, true);
      assert.equal(after.turns[0].fallback, false);
      assert.deepEqual(
        after.session.handouts.map(({ id }) => id).sort(),
        [...before.session.handouts.map(({ id }) => id), "winch"].sort(),
      );
    },
    { saved: true },
  );
});

test("a fight heals at half HP or less, otherwise attacks, and ends the turn when nothing else is left", () => {
  const action = (kind, available = true, target) => ({
    action: kind,
    available,
    ...(target === undefined ? {} : { target }),
  });
  const zombie = { id: "zombie", name: "Zombie" };
  const potion = { id: "rack-potion", name: "Potion of Healing" };
  const view = (hp, actions) => ({
    room: { character: { hp, maxHp: 12 } },
    actions,
  });
  const all = [
    action("attack", true, zombie),
    action("use", true, potion),
    action("second-wind"),
    action("end-turn"),
  ];
  assert.deepEqual(chooseFightStep(view(7, all)), {
    action: "attack",
    target: "zombie",
    say: "Attack the Zombie.",
  });
  assert.equal(chooseFightStep(view(6, all)).action, "second-wind");
  assert.deepEqual(
    chooseFightStep(
      view(6, [all[0], all[1], action("second-wind", false), all[3]]),
    ),
    {
      action: "use",
      target: "rack-potion",
      say: "Drink the Potion of Healing.",
    },
  );
  assert.equal(
    chooseFightStep(
      view(12, [action("attack", false, zombie), all[1], action("end-turn")]),
    ).action,
    "end-turn",
  );
  // With the action spent, the Light extra attack comes before Action Surge
  // (#311).
  assert.deepEqual(
    chooseFightStep(
      view(12, [
        action("attack", false, zombie),
        action("light-attack", true, zombie),
        action("action-surge"),
        action("end-turn"),
      ]),
    ),
    {
      action: "light-attack",
      target: "zombie",
      say: "Strike the Zombie with my other blade.",
    },
  );
});

test("the live release script needs --live or --dry-run, and a dry run records every turn within its call budget", async () => {
  const bare = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(bare.status, 2);
  assert.match(bare.stderr, /Usage: node scripts\/qualify-release-live\.mjs/);
  const noKey = spawnSync(process.execPath, [script, "--live"], {
    encoding: "utf8",
    env: { ...process.env, OPENAI_API_KEY: "" },
  });
  assert.equal(noKey.status, 2);
  assert.match(noKey.stderr, /OPENAI_API_KEY is required for --live/);

  const directory = await mkdtemp(join(tmpdir(), "gold-release-script-"));
  try {
    const output = join(directory, "report.json");
    // Run from the empty directory: a live run keeps its saves under
    // .verify-artifacts there, but a dry run leaves only its report.
    const result = spawnSync(
      process.execPath,
      [script, "--dry-run", "--output", output, "--max-calls", "20"],
      {
        cwd: directory,
        encoding: "utf8",
        env: { ...process.env, OPENAI_API_KEY: "" },
        timeout: 60000,
      },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(await readdir(directory), ["report.json"]);
    const report = JSON.parse(await readFile(output, "utf8"));
    assert.equal(report.runDirectory, undefined);
    assert.equal(report.adventureId, gold.id);
    assert.equal(report.generated, true);
    assert.equal(report.mode, "dry-run");
    assert.equal(report.seed, RELEASE_SEED);
    assert.equal(report.maxProviderCalls, 20);
    // The budget ran out part-way; the run still reached its ending.
    assert.equal(report.providerCalls, 20);
    assert.equal(report.ending.kind, "victory");
    assert.ok(report.turns.length > 40);
    assert.ok(report.turns[0].calls.length > 0);
    assert.deepEqual(report.turns.at(-1).calls, []);
    assert.equal(typeof report.summary.fallbacks, "number");
    assert.equal(typeof report.summary.reviewClaims, "number");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("the live release script refuses an unknown module", () => {
  const env = { ...process.env, OPENAI_API_KEY: "" };
  const unknown = spawnSync(
    process.execPath,
    [script, "--dry-run", "--adventure", "nowhere"],
    { encoding: "utf8", env },
  );
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /\[--adventure <id>\]/);
});

test("the CLI starts Gold with no adventure argument", () => {
  const result = spawnSync(
    process.execPath,
    ["dist/cli-5e.js", "--seed", "8"],
    {
      encoding: "utf8",
      input: "quit\n",
      timeout: 30000,
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /The Goblin King's Gold\. Seed 8\./u);
  assert.match(result.stdout, /Mine Entrance/u);
});
