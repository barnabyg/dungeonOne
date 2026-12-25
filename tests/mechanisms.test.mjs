import assert from "node:assert/strict";
import test from "node:test";
import { validateModule } from "./fixtures/bestiary.mjs";
import { freightLift as adventure, moduleFile } from "./fixtures/modules.mjs";
import {
  playAdventure,
  requiredPath,
  regionSweeps,
} from "../dist/balance-5e.js";
import { simulateCareer } from "../dist/career-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { TEST_FIGHTER } from "../dist/test-fighter-5e.js";
import { FifthSession } from "../dist/session-5e.js";
import { FifthTraceRun, replayFifthTrace } from "../dist/trace-5e.js";
import { createSeededRandom } from "../dist/random.js";

const liftFile = moduleFile("freight-lift");

test("mechanisms require reversible bounded steps, distinct choices and a permanent passage they can reach", () => {
  for (const [why, change] of [
    ["duplicate control", (m, c) => m.controls.push({ ...c })],
    ["bad identity", (_, c) => (c.id = "!")],
    ["bad solution", (_, c) => (c.solution = 99)],
    ["bad start", (_, c) => (c.initial = -1)],
    [
      "unbounded",
      (_, c) => (c.positions = Array.from({ length: 13 }, (_, i) => String(i))),
    ],
    ["missing transition", (_, c) => delete c.backward],
    [
      "indistinguishable positions",
      (_, c) => (c.positions[1] = c.positions[0]),
    ],
    ["indistinguishable moves", (_, c) => (c.backward = c.forward)],
    ["already solved", (_, c) => (c.initial = c.solution)],
    ["unknown flag", (m) => (m.sets = "absent")],
    ["second setter", (_, __, file) => (file.rooms[0].sets = "running")],
    [
      "temporary passage",
      (_, __, file) => (file.passages[1].closeWhen = "arrived"),
    ],
    [
      "circular gate",
      (_, __, file) =>
        file.rooms[2].features.push(file.rooms[1].features.pop()),
    ],
    [
      "guarded inspection",
      (_, __, file) =>
        (file.rooms[1].features[0].check = { skill: "athletics", dc: 12 }),
    ],
  ]) {
    const file = structuredClone(liftFile);
    const mechanism = file.rooms[1].features[0].mechanism;
    change(mechanism, mechanism.controls[0], file);
    assert.throws(
      () => validateModule(file),
      /mechanism|control|position|running/iu,
      why,
    );
  }
});

test("the route planner, region sweep and career must operate the lift to reach the lower workings", () => {
  const runtime = createFifthRuntime(adventure, TEST_FIGHTER);
  const route = adventure.routes[0];
  const sweep = regionSweeps(adventure).find((s) => s.region === "lower");
  for (const options of [{}, { route }, { sweep }]) {
    assert.ok(
      requiredPath(adventure, options.route ?? options.sweep).roomIds.includes(
        "landing",
      ),
    );
    const run = playAdventure(runtime, "cautious", 0, options);
    assert.ok(run.roomIds.includes("landing"));
    assert.equal(run.endingId, "home");
    assert.ok(run.xp >= 300);
    if (options.sweep) {
      assert.ok(run.roomIds.includes("tunnel"));
    }
  }
  assert.equal(
    simulateCareer([adventure], { seeds: [0], requiredLevel: 2 }).reached,
    1,
  );
});

const move = (destinationId) => ({ type: "move", destinationId });
const operation = (runtime, state, name) =>
  runtime.actionOf(
    runtime
      .projectActions(state)
      .find(
        (view) =>
          view.available &&
          view.action === "operate" &&
          view.target.name === name,
      ),
  );

test("the engine refuses remote, stale, out of range and repeated actions and replays the whole trip", async () => {
  const runtime = createFifthRuntime(adventure, TEST_FIGHTER);
  const run = new FifthTraceRun(FifthSession.begin(3, adventure, TEST_FIGHTER));
  const action = (name) => operation(runtime, run.session.state, name);
  const click = (choice) => {
    const { result } = run.click(choice);
    assert.equal(result.rejection, undefined, result.rejection?.reason);
  };
  const refuse = (choice) => {
    const before = structuredClone(run.session.state);
    const { result } = run.click(choice);
    assert.ok(result.rejection);
    assert.deepEqual(result.state, before);
  };
  click(move("loading"));
  const add = action("Add ore");
  click(move("entrance"));
  refuse(add);
  click(move("loading"));
  refuse({ ...add, operation: "lift:0:basket:backward" });
  refuse({ ...add, operation: "lift:0:basket:forward:extra" });
  refuse({ ...add, amount: 2 });
  click(add);
  refuse(add);
  click(action("Remove ore"));
  refuse(add);
  click(action("Add ore"));
  click(action("Try the lift"));
  refuse(move("landing"));
  click(action("Add ore"));
  refuse(move("landing"));
  const attempt = action("Try the lift");
  click(attempt);
  refuse(attempt);
  click(move("landing"));
  click(move("loading"));
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    adventure,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

test("a fight at the controls prevents operation", () => {
  const file = structuredClone(liftFile);
  file.rooms[1].encounterId = file.rooms[3].encounterId;
  delete file.rooms[3].encounterId;
  const runtime = createFifthRuntime(validateModule(file), TEST_FIGHTER);
  const dice = createSeededRandom(0);
  const start = runtime.handleAction(
    runtime.createSession(),
    { type: "begin" },
    dice,
  ).state;
  const fight = runtime.handleAction(start, move("loading"), dice).state;
  assert.ok(runtime.projectFight(fight));
  assert.equal(
    runtime.projectActions(fight).some((v) => v.action === "operate"),
    false,
  );
  const result = runtime.handleAction(
    fight,
    { type: "operate", operation: "lift:0:basket:forward" },
    dice,
  );
  assert.equal(result.rejection?.code, "fighting");
  assert.deepEqual(result.state, fight);
});
