import assert from "node:assert/strict";
import test from "node:test";
import { validateModule } from "./fixtures/bestiary.mjs";
import {
  drawbridge,
  freightLift as adventure,
  royalDoors,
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
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { FifthSession } from "../dist/session-5e.js";
import { FifthTraceRun, replayFifthTrace } from "../dist/trace-5e.js";
import { createSeededRandom } from "../dist/random.js";

test("illustrated boards reject ambiguous controls, off-board pieces and unknown evidence", () => {
  const file = moduleFile("drawbridge");
  const mechanism = file.rooms[1].features[0].mechanism;
  const layer = (id) => ({
    id,
    frames: [{ x: 200, y: 300, width: 60, height: 80, paint: "iron" }],
  });
  mechanism.visual = {
    kind: "board",
    description: "Three levers.",
    warning: "A bell.",
    handouts: [],
    bindings: mechanism.controls.map(({ id }, index) => ({
      control: id,
      stops: [
        { x: 100 + index * 200, y: 100, label: id + " up" },
        { x: 100 + index * 200, y: 300, label: id + " down" },
      ],
    })),
    layers: [layer("bar")],
    effects: {
      success: [layer("open")],
      failure: [layer("shut")],
      disturbance: [layer("strike")],
      damage: [layer("scar")],
    },
  };
  assert.doesNotThrow(() => validateModule(file));
  for (const [field, change] of [
    ["bindings", (v) => v.bindings.pop()],
    ["bindings", (v) => (v.bindings[1].control = "left")],
    ["control", (v) => (v.bindings[0].control = "wrong")],
    ["stops", (v) => v.bindings[0].stops.pop()],
    ["target", (v) => (v.bindings[0].target = { x: 64, y: 300 })],
    ["overlap", (v) => (v.bindings[0].target = { x: 300, y: 300 })],
    ["overlap", (v) => (v.bindings[1].stops[0].x = 210)],
    ["label", (v) => (v.bindings[0].stops[1].label = "left up")],
    ["handouts", (v) => v.handouts.push("absent")],
    ["handouts", (v) => v.handouts.push("../bad")],
    ["frames", (v) => (v.layers[0].control = "left")],
    ["control", (v) => (v.layers[0].control = "bad")],
    ["width", (v) => (v.layers[0].frames[0].width = 402)],
    ["paint", (v) => (v.layers[0].frames[0].paint = "url(bad)")],
    ["shape", (v) => (v.layers[0].frames[0].shape = "script")],
    ["layers", (v) => (v.layers[0].id = "scar")],
    ["effects", (v) => (v.effects.extra = [])],
    ...["success", "failure", "disturbance", "damage"].map((key) => [
      key,
      (v) => {
        const layer = v.effects[key][0];
        layer.control = "left";
        layer.frames.push(null);
      },
    ]),
  ]) {
    const copy = structuredClone(file);
    change(copy.rooms[1].features[0].mechanism.visual);
    assert.throws(
      () => validateModule(copy),
      new RegExp("drawbridge.*feature winch.*visual.*" + field, "iu"),
    );
  }
});

test("socket artwork binds each axis once with complete, distinct targets and known effects", () => {
  const file = moduleFile("drawbridge");
  const feature = file.rooms[1].features[0];
  feature.handout = { file: "panel.png", label: "A panel" };
  feature.mechanism.controls.pop();
  feature.mechanism.visual = {
    kind: "sockets",
    warning:
      "Pressing either upper stud strikes the gong and calls a Bandit to Rolling Casks.",
    handout: "winch",
    columns: {
      control: "left",
      centres: [230, 770],
      labels: ["left", "right"],
    },
    rows: {
      control: "middle",
      centres: [264, 805],
      labels: ["Upper", "Lower"],
    },
    effects: {
      failure: "impression",
      disturbance: { type: "dent", x: 500, y: 90 },
      success: "release",
    },
  };
  assert.doesNotThrow(() => validateModule(file));
  for (const [field, change] of [
    ["handout", (v) => (v.handout = "../panel.png")],
    ["handout", (v) => (v.handout = "absent")],
    ["columns", (v) => (v.columns.control = "unknown")],
    ["axes", (v) => (v.columns.control = "middle")],
    ["centres", (v) => v.rows.centres.pop()],
    ["centres", (v) => (v.rows.centres[1] = 1004)],
    ["centres", (v) => (v.columns.centres[0] = 760)],
    ["labels", (v) => v.rows.labels.fill("down")],
    ["failure", (v) => (v.effects.failure = "release")],
    ["disturbance", (v) => (v.effects.disturbance.y = -1)],
  ]) {
    const copy = structuredClone(file);
    change(copy.rooms[1].features[0].mechanism.visual);
    assert.throws(
      () => validateModule(copy),
      new RegExp("drawbridge.*feature winch.*visual.*" + field, "iu"),
    );
  }
});

test("a working shutter requires one four-position disc and two distinct areas of a handout", () => {
  const file = moduleFile("royal-doors");
  const feature = file.rooms[1].features[0];
  feature.handout = { file: "study.png", label: "Sample and outline" };
  const mechanism = feature.mechanism;
  mechanism.controls.splice(1);
  mechanism.controls[0].positions.push("wheel");
  mechanism.visual = {
    kind: "shutter",
    handout: "seal",
    rotation: "left",
    sample: { x: 146, y: 220, width: 300, height: 450 },
    target: { x: 544, y: 215, width: 306, height: 460 },
  };
  assert.doesNotThrow(() => validateModule(file));
  for (const [field, change] of [
    ["rotation", (m) => (m.visual.rotation = "missing")],
    ["rotation", (m) => m.controls[0].positions.pop()],
    ["sample", (m) => (m.visual.sample.x = -1)],
    ["target", (m) => (m.visual.target.height = 830)],
    ["target", (m) => (m.visual.target = m.visual.sample)],
    ["handout", (m) => (m.visual.handout = "procession")],
  ]) {
    const copy = structuredClone(file);
    change(copy.rooms[1].features[0].mechanism);
    assert.throws(
      () => validateModule(copy),
      new RegExp("royal-doors.*feature seal.*visual.*" + field, "iu"),
    );
  }
});

const liftFile = moduleFile("freight-lift");

test("a relief binds all three discs once with artwork for every emblem", () => {
  const file = moduleFile("royal-doors");
  const seal = file.rooms[1].features[0];
  seal.handout = { file: "panel.png", label: "A relief" };
  seal.mechanism.visual = {
    kind: "discs",
    handout: "seal",
    rotations: ["left", "centre", "right"],
  };
  assert.doesNotThrow(() => validateModule(file));
  for (const change of [
    (m) => m.visual.rotations.pop(),
    (m) => (m.visual.rotations[1] = "left"),
    (m) => (m.visual.rotations[2] = "unknown"),
    (m) => (m.controls[0].positions[1] = "axe"),
    (m) => m.controls[1].positions.push("axe"),
  ]) {
    const copy = structuredClone(file);
    change(copy.rooms[1].features[0].mechanism);
    assert.throws(
      () => validateModule(copy),
      /royal-doors.*feature seal.*visual.*rotations/iu,
    );
  }
});

test("every disc and destination is distinguishable, even after turning", () => {
  for (const [why, change] of [
    ["same neighbour in both directions", (_, c) => c.positions.pop()],
    ["repeated symbol", (_, c) => (c.positions[2] = "Hammer")],
    ["missing name", (_, c) => (c.disc = "")],
    ["same disc name", (m, c) => (m.controls[1].disc = c.disc)],
    ["conflicting label", (m) => (m.attempt = "Turn left disc back to pick")],
    ["mixing bounds with a disc", (_, c) => (c.forward = "Push")],
  ]) {
    const file = moduleFile("royal-doors");
    const mechanism = file.rooms[1].features[0].mechanism;
    change(mechanism, mechanism.controls[0]);
    assert.throws(
      () => validateModule(file),
      /mechanism|control|position/iu,
      why,
    );
  }
});

test("a winch cannot depend on a key carried by the watch that it calls", () => {
  const file = moduleFile("drawbridge");
  const rope = file.rooms[3];
  rope.at = [0, 1];
  rope.items.push({
    id: "watch-key",
    name: "Watch key",
    description: "A brass key.",
    kind: "key",
    hiddenIn: "sentry",
  });
  file.passages[2].between = ["warrens", "rope"];
  file.passages[0].door = {
    id: "crown-door",
    name: "Crown door",
    description: "A brass lock.",
    state: "locked",
    keyItemIds: ["watch-key"],
  };
  assert.throws(() => validateModule(file), /mechanism winch.*guaranteed/iu);

  delete file.rooms[1].features[0].mechanism.disturbance;
  delete file.encounters[0].presentWhile;
  file.rooms[0].sets = "watch-called";
  assert.doesNotThrow(() => validateModule(file));

  file.encounters[0].movesTo = { when: "watch-called", roomId: "gate" };
  assert.throws(() => validateModule(file), /mechanism winch.*guaranteed/iu);
  file.encounters[0].movesTo.roomId = "warrens";
  assert.doesNotThrow(() => validateModule(file));
});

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
      "watch withdrawn before the winch can call it",
      (_, f) => {
        f.rooms[1].sets = "arrived";
        delete f.rooms[2].sets;
        f.encounters[0].presentUntil = "arrived";
      },
    ],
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

test("each disc action identifies its feature and keeps focus as its destination changes", () => {
  const run = new FifthTraceRun(
    FifthSession.begin(3, royalDoors, TEST_FIGHTER),
  );
  const { runtime } = run.session;
  run.click(move("doors"));
  const controls = () =>
    runtime
      .projectActions(run.session.state)
      .filter((view) => view.action === "operate");
  const before = controls();
  assert.ok(before.every((view) => view.control?.featureId === "seal"));
  assert.equal(
    new Set(before.map((view) => view.control.focusKey)).size,
    before.length,
  );
  const turn = before.find(
    (view) => view.target.name === "Turn right disc back to crown",
  );
  run.click(runtime.actionOf(turn));
  const next = controls().find(
    (view) => view.target.name === "Turn right disc back to pick",
  );
  assert.notEqual(next.target.id, turn.target.id);
  assert.equal(next.control.focusKey, turn.control.focusKey);
});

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

test("the planned route reaches the throne with one turn per misaligned disc either way", () => {
  function cross(adventure) {
    const route = adventure.routes[0];
    assert.ok(requiredPath(adventure, route).roomIds.includes("throne"));
    const run = playAdventure(
      createFifthRuntime(adventure, TEST_FIGHTER),
      "cautious",
      0,
      { route },
    );
    assert.ok(run.roomIds.includes("throne"));
    assert.equal(run.endingId, "home");
    assert.equal(run.checks, 0);
    return run.actions;
  }
  // The gallery's arrangement is one back on each disc. Its mirror is
  // one forward on each, including crown to hammer across the join.
  const mirror = moduleFile("royal-doors");
  const [left, centre, right] = mirror.rooms[1].features[0].mechanism.controls;
  left.initial = 2;
  centre.initial = 0;
  right.initial = 1;
  assert.equal(cross(validateModule(mirror)), cross(royalDoors));
});

test("all 27 disc arrangements allow an attempt, recovery and replay through the doors", async () => {
  const runtime = createFifthRuntime(royalDoors, TEST_FIGHTER);
  for (const left of ["pick", "hammer", "crown"]) {
    for (const centre of ["crown", "hammer", "pick"]) {
      for (const right of ["hammer", "pick", "crown"]) {
        const run = new FifthTraceRun(
          FifthSession.begin(0, royalDoors, TEST_FIGHTER),
        );
        const click = (choice) => {
          const { result } = run.click(choice);
          assert.equal(result.rejection, undefined, result.rejection?.reason);
        };
        const press = (name) =>
          click(operation(runtime, run.session.state, name));
        const set = (disc, symbol) => {
          const choice = runtime
            .projectActions(run.session.state)
            .find(
              (v) =>
                v.available &&
                v.action === "operate" &&
                v.target.name.startsWith("Turn " + disc + " disc ") &&
                v.target.name.endsWith(" to " + symbol),
            );
          assert.ok(choice, disc + " to " + symbol);
          click(runtime.actionOf(choice));
        };
        click(move("doors"));
        if (left !== "pick") {
          set("left", left);
        }
        if (centre !== "crown") {
          set("centre", centre);
        }
        if (right !== "hammer") {
          set("right", right);
        }
        press("Press the seal");
        if (left !== "hammer" || centre !== "pick" || right !== "crown") {
          assert.ok(run.click(move("throne")).result.rejection);
          if (left !== "hammer") {
            set("left", "hammer");
          }
          if (centre !== "pick") {
            set("centre", "pick");
          }
          if (right !== "crown") {
            set("right", "crown");
          }
          press("Press the seal");
        }
        click(move("throne"));
        click(move("doors"));
        const replay = await replayFifthTrace(
          JSON.parse(JSON.stringify(run.trace)),
          [royalDoors],
        );
        assert.deepEqual(replay.state, run.session.state);
      }
    }
  }
});

function bridgeJourney(settings) {
  const run = new FifthTraceRun(
    FifthSession.begin(0, drawbridge, TEST_FIGHTER, settings),
  );
  const { runtime } = run.session;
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

test("trace replay uses the session settings when taking the silver beyond the drawbridge", async () => {
  const { play, run } = bridgeJourney({
    ...DEFAULT_SETTINGS,
    itemsFound: "scarce",
    treasureFound: 150,
    xpRate: 0.5,
  });
  play("Lower left lever");
  play("Lower right lever");
  play("Try the winch");
  play(move("gate"));
  play({ type: "examine", targetId: "purse" });
  const state = play({ type: "take", itemId: "silver" });
  assert.equal(state.possessions.purse, TEST_FIGHTER.purse + 225);
  play(move("chasm"));
  play(move("warrens"));
  play({ type: "leave", roomId: "warrens" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    drawbridge,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

test("replay refuses incomplete or invalid session settings before the first turn", async () => {
  const run = new FifthTraceRun(
    FifthSession.begin(0, drawbridge, TEST_FIGHTER),
  );
  const trace = JSON.parse(JSON.stringify(run.trace));
  for (const settings of [
    {},
    { ...DEFAULT_SETTINGS, treasureFound: 999 },
    { ...DEFAULT_SETTINGS, unknown: true },
  ]) {
    await assert.rejects(
      replayFifthTrace({ ...trace, settings }, [drawbridge], "bridge.json"),
      { message: "bridge.json is not a valid 5e trace." },
    );
  }
});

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
