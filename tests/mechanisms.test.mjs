import assert from "node:assert/strict";
import test from "node:test";
import { validateModule } from "./fixtures/bestiary.mjs";
import {
  drawbridge,
  freightLift as adventure,
  moduleFile,
} from "./fixtures/modules.mjs";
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

test("a disturbance needs a wrong setting and a dedicated flag calling one remote encounter", () => {
  for (const [why, change] of [
    ["a correct setting", (d) => (d.position = 0)],
    ["out of bounds", (d) => (d.position = 2)],
    ["missing control", (d) => (d.control = "missing")],
    ["no warning on failure", (d) => delete d.failure],
    ["unknown flag", (d) => (d.sets = "absent")],
    ["same as success", (d) => (d.sets = "bridge-down")],
    ["another setter", (d, f) => (f.rooms[0].sets = d.sets)],
    ["reserved alarm", (d, f) => (f.alarm = { flag: d.sets, text: "Gong!" })],
    ["never calls the watch", (_, f) => delete f.encounters[0].presentWhile],
    [
      "fight at the controls",
      (_, f) => {
        f.rooms[1].encounterId = f.rooms[3].encounterId;
        delete f.rooms[3].encounterId;
      },
    ],
    [
      "moves another encounter to the controls",
      (d, f) => {
        f.rooms[2].encounterId = "second";
        f.encounters.push({
          id: "second",
          opponents: [{ id: "scout", monster: "goblin-warrior" }],
          defeatEndingId: "fallen",
          movesTo: { roomId: "chasm", when: d.sets },
        });
      },
    ],
    ["cuts off retreat", (d, f) => (f.passages[0].closeWhen = d.sets)],
  ]) {
    const file = moduleFile("drawbridge");
    change(file.rooms[1].features[0].mechanism.disturbance, file);
    assert.throws(() => validateModule(file), /disturbance|alarm/iu, why);
  }
});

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

function bridgeJourney() {
  const runtime = createFifthRuntime(drawbridge, TEST_FIGHTER);
  const run = new FifthTraceRun(
    FifthSession.begin(0, drawbridge, TEST_FIGHTER),
  );
  const play = (choice) => {
    const action =
      typeof choice === "string"
        ? operation(runtime, run.session.state, choice)
        : choice;
    const { result } = run.click(action);
    assert.equal(result.rejection, undefined, result.rejection?.reason);
    return result.state;
  };
  play(move("chasm"));
  return { play, run };
}

test("each lever arrangement can be tested and recovered before and after calling the watch", async () => {
  for (const spent of [false, true]) {
    for (let mask = 0; mask < 8; mask++) {
      const { play, run } = bridgeJourney();
      if (spent) {
        play("Lower middle lever");
        play("Try the winch");
        play("Raise middle lever");
      }
      const left = Boolean(mask & 1);
      const middle = Boolean(mask & 2);
      const right = Boolean(mask & 4);
      if (left) {
        play("Lower left lever");
      }
      if (middle) {
        play("Lower middle lever");
      }
      if (right) {
        play("Lower right lever");
      }
      const tested = play("Try the winch");
      assert.equal(tested.flags.includes("watch-called"), spent || middle);
      const solved = left && !middle && right;
      assert.equal(tested.flags.includes("bridge-down"), solved);
      if (!solved) {
        if (!left) {
          play("Lower left lever");
        }
        if (middle) {
          play("Raise middle lever");
        }
        if (!right) {
          play("Lower right lever");
        }
        play("Try the winch");
      }
      play(move("gate"));
      play(move("chasm"));
      const replay = await replayFifthTrace(
        JSON.parse(JSON.stringify(run.trace)),
        [drawbridge],
      );
      assert.deepEqual(replay.state, run.session.state);
    }
  }
});

test("repeated loose-clapper tests never replace a defeated sentry", () => {
  const { play } = bridgeJourney();
  play("Lower middle lever");
  play("Try the winch");
  play(move("rope"));
  for (let n = 0; n < 3; n++) {
    play({ type: "attack", actorId: "pc", targetId: "sentry" });
  }
  play(move("chasm"));
  play("Try the winch");
  play(move("rope"));
  play(move("chasm"));
});

test("the automated route crosses the bridge without needing the optional watch", () => {
  const run = playAdventure(
    createFifthRuntime(drawbridge, TEST_FIGHTER),
    "cautious",
    0,
    { route: drawbridge.routes[0] },
  );
  assert.ok(run.roomIds.includes("gate"));
  assert.equal(run.endingId, "home");
  assert.equal(run.xp, 300);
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
