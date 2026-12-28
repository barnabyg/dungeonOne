import assert from "node:assert/strict";
import test from "node:test";
import {
  GATE_CLASSES,
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  requiredPath,
} from "../dist/balance-5e.js";
import { createFifthRuntime, scarceItemIds } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { readMapLayout } from "../dist/map-tool-5e.js";
import { readFile } from "node:fs/promises";
import { findableValue, loadFifthAdventure } from "../dist/adventure-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const furnace = await loadFifthAdventure("adventures/5e/last-furnace.json");
const play = (seed = 1) =>
  expedition(furnace, seed, { sheet: testFighterAt(5) });
function divert({ operate }) {
  operate("Slide left");
  operate("Fit the fork");
  operate("Test a bead");
}
function cool({ move }) {
  move("stair", "bank", "pipes", "station", "fan", "shelter");
}
test("a bead tests the spout before the descent, a win earns the hilt and the lift takes it home", async () => {
  const game = play();
  const { click, move, run, operate, blocked, recover, fight } = game;
  move("ash", "runner", "pour");
  click({ type: "examine", targetId: "plaque" });
  assert.ok(run.session.runtime.discoveryMade(run.session.state, "plaque"));
  const reply = () => run.trace.turns.at(-1).card.text;
  operate("Fit the fork");
  operate("Test a bead");
  assert.match(reply(), /shut.*Fork fitted/su);
  assert.doesNotMatch(reply(), /wolf|thumb/iu);
  blocked("stair");
  operate("Fit the thumb");
  operate("Test a bead");
  assert.match(reply(), /shut.*Thumb fitted/su);
  assert.doesNotMatch(reply(), /wolf/u);
  blocked("stair");
  operate("Slide left");
  operate("Test a bead");
  assert.match(reply(), /on the left.*ridge/su);
  assert.doesNotMatch(reply(), /wolf|shut/u);
  blocked("stair");
  operate("Slide right");
  divert(game);
  cool(game);
  move("drum");
  fight("watch");
  move("mould");
  recover("grip", "gold-hilt");
  move("watch", "drum", "shelter", "freight");
  click({ type: "leave", roomId: "freight" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    furnace,
  ]);
  assert.deepEqual(replay.state, run.session.state);
  assert.equal(replay.state.status, "victory");
  const { xp, finds } = run.session.runtime.projectSettlement(replay.state);
  assert.equal(
    xp.reduce((sum, award) => sum + award.xp, 0),
    475,
  );
  assert.deepEqual(
    finds.map((f) => [f.name, f.value]),
    [["Gold hilt", 25000]],
  );
});

test("trying the right chute after a quiet visit summons just one wolf, even after another whistle test", () => {
  const game = play(2);
  const { click, operate, move, run, fight, recover, blocked } = game;
  move("ash", "runner");
  click({ type: "examine", targetId: "section" });
  move("pour", "cradle", "gold");
  recover("slag", "spill");
  const hp = () => run.session.state.character.hp;
  const vented = hp();
  assert.ok(vented < testFighterAt(5).hp);
  move("cradle", "pour");
  operate("Slide right");
  operate("Test a bead");
  assert.match(run.trace.turns.at(-1).card.text, /wolf/u);
  blocked("stair");
  operate("Fit the fork");
  operate("Test a bead");
  assert.doesNotMatch(run.trace.turns.at(-1).card.text, /wolf/u);
  move("cradle");
  assert.equal(hp(), vented);
  const exit = () =>
    run.session.runtime
      .projectRoom(run.session.state)
      .exits.find((e) => e.id === "gold");
  assert.match(exit().description, /wolf/u);
  fight("gold");
  move("cradle", "pour");
  operate("Test a bead");
  move("cradle");
  assert.doesNotMatch(exit().description, /wolf/u);
  move("pour");
  operate("Slide left");
  operate("Fit the thumb");
  divert(game);
  move("stair", "pour", "runner", "ash", "slide");
  click({ type: "leave", roomId: "slide" });
  assert.equal(run.session.state.status, "escaped");
  const { xp, possessions } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.deepEqual(
    xp.map((x) => x.xp),
    [200],
  );
  assert.equal(possessions.purse, 10000);
});

function rescue({ click, move }) {
  move("stamp");
  click({ type: "examine", targetId: "sun" });
  move("pin");
  click({ type: "talk", topicId: "punch" });
  click({ type: "take", itemId: "jack" });
  click({ type: "use-on", itemId: "jack", featureId: "fulcrum" });
  move("stamp", "runner");
}
test("the smith’s impression opens the rack even after a failed search, leaving a bow the Fighter can shoot", () => {
  const game = play();
  const { click, move, fight, recover, run } = game;
  move("ash", "runner", "pour");
  divert(game);
  cool(game);
  fight("rack");
  click({ type: "examine", targetId: "socket", approach: "investigation" });
  assert.ok(run.click({ type: "take", itemId: "sun-bow" }).result.rejection);
  move("shelter", "fan", "station", "pipes", "bank", "stair", "pour", "runner");
  rescue(game);
  move("pour");
  cool(game);
  move("rack");
  recover("socket", "sun-bow");
  recover("quiver", "sheaf");
  click({ type: "swap", itemId: "shortbow-plus-1" });
  move("shelter");
  move("drum", "watch");
  click({ type: "attack", actorId: "pc", targetId: "captain" });
  assert.match(run.trace.turns.at(-1).card.text, /19 arrows left/u);
});

test("the map matches the approved sketch and both banks warn before the optional crossing", async () => {
  const layout = async (path) =>
    readMapLayout(JSON.parse(await readFile(path, "utf8")));
  const approved = await layout("docs/last-furnace.sketch.json");
  const built = await layout("adventures/5e/last-furnace.json");
  const rooms = (m) => m.rooms.map((r) => ({ ...r, backdrop: undefined }));
  const passages = (m) =>
    m.passages.map((p) => ({ ...p, description: undefined }));
  assert.deepEqual(rooms(built), rooms(approved));
  assert.deepEqual(passages(built), passages(approved));
  assert.equal(findableValue(furnace), 120000);
  const game = play();
  const { move, run } = game;
  const warning = () =>
    assert.match(
      run.session.runtime
        .projectRoom(run.session.state)
        .exits.find((e) => e.id === "span").description,
      /pay chest.*free.*first aid.*greatsword.*twice.*more dangerous.*likely to kill/isu,
    );
  move("ash", "runner", "pour");
  divert(game);
  move("stair", "bank");
  warning();
  move("pipes", "station", "fan", "shelter");
  warning();
});

test("the cautious route never needs a successful check, optional find or market purchase", () => {
  const seed = 12;
  const missing = scarceItemIds(furnace, seed);
  assert.ok(
    ["balm", "tonic", "sheaf", "sun-bow"].every((id) => missing.has(id)),
  );
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
    const runtime = createFifthRuntime(
      furnace,
      characterAtLevel(dice, 5, undefined, false, undefined, classId),
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      seed,
    );
    const run = playAdventure(runtime, "avoid-optional", seed);
    assert.equal(run.outcome, "victory", classId);
    assert.deepEqual(run.roomIds, requiredPath(furnace).roomIds);
    assert.deepEqual(
      run.settlement.xp.map((a) => a.id),
      ["last-furnace/encounter/guardian"],
    );
    assert.equal(run.settlement.possessions.purse, 45000);
    assert.deepEqual(
      run.settlement.finds.map((f) => [f.name, f.value]),
      [
        ["Gold hilt", 25000],
        ["Seal garnet", 10000],
        ["Seal pearl", 10000],
      ],
    );
  }
});

test("the exposed span can be crossed unseen, but its chest still needs a win", () => {
  const game = play(2);
  const { move, click, actions, run } = game;
  move("ash", "runner", "pour");
  divert(game);
  move("stair", "bank");
  click({ type: "sneak", destinationId: "span" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  assert.ok(run.click({ type: "examine", targetId: "chest" }).result.rejection);
  move("shelter", "freight");
  click({ type: "leave", roomId: "freight" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime.projectSettlement(run.session.state).xp,
    [],
  );
});

test("take the pay after fighting across the span and return home via the lower exit", () => {
  const game = play(13);
  const { move, click, run, recover, fight } = game;
  move("ash", "runner", "pour");
  divert(game);
  move("stair", "bank");
  fight("span");
  recover("chest", "pay");
  move("shelter", "freight");
  click({ type: "leave", roomId: "freight" });
  const { possessions } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.equal(run.session.state.status, "escaped");
  assert.equal(possessions.purse, 20000);
});

test("the ram drops once, a flight leaves a wounded guard on duty and the mould sealed", () => {
  const game = play();
  const { move, click, run, actions, blocked } = game;
  move("ash", "runner", "pour");
  divert(game);
  cool(game);
  move("drum", "watch");
  const hp = () =>
    run.session.state.encounter.combatants.find((c) => c.id === "captain").hp;
  const before = hp();
  click({
    type: "use-feature",
    featureId: "ram",
    approach: "athletics",
    targetId: "captain",
  });
  const wounded = hp();
  assert.ok(wounded < before);
  blocked("mould");
  click({ type: "end-turn", actorId: "pc" });
  click({ type: "flee", destinationId: "drum" });
  move("shelter");
  click({ type: "long-rest" });
  move("drum", "watch");
  assert.equal(hp(), wounded);
  assert.ok(!actions().some((v) => v.action === "use-feature"));
  blocked("mould");
});

test("winning the last watch gives time to choose the prize or escape before breaking the mould", () => {
  for (const breakMould of [false, true]) {
    const game = play();
    const { move, click, run, fight } = game;
    move("ash", "runner", "pour");
    divert(game);
    cool(game);
    move("drum");
    fight("watch");
    if (breakMould) {
      move("mould", "watch");
    }
    move("drum", "shelter", "freight");
    click({ type: "leave", roomId: "freight" });
    assert.equal(run.session.state.status, breakMould ? "victory" : "escaped");
    const { xp, finds } = run.session.runtime.projectSettlement(
      run.session.state,
    );
    assert.deepEqual(
      xp.map((x) => x.xp),
      [475],
    );
    assert.deepEqual(finds, []);
  }
});
test("an early whistle brings the wolf before the spill and a successful disarm keeps the joint quiet", () => {
  const game = play(3);
  const { move, click, run, operate, fight } = game;
  move("ash", "runner", "pour");
  operate("Slide right");
  operate("Test a bead");
  move("cradle");
  click({ type: "search", roomId: "cradle", approach: "perception" });
  click({ type: "disarm", trapId: "joint", approach: "dexterity" });
  fight("gold");
  move("cradle", "pour", "runner", "ash");
  click({ type: "long-rest" });
  move("slide");
  click({ type: "leave", roomId: "slide" });
  const { xp } = run.session.runtime.projectSettlement(run.session.state);
  assert.deepEqual(
    xp.map((x) => x.xp),
    [200],
  );
});

test("a successful sneak past the watch grants neither the mould nor victory", () => {
  const game = play();
  const { move, click, blocked, actions, run } = game;
  move("ash", "runner", "pour");
  divert(game);
  cool(game);
  move("drum");
  click({ type: "sneak", destinationId: "watch" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  blocked("mould");
  move("drum", "shelter", "freight");
  click({ type: "leave", roomId: "freight" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime.projectSettlement(run.session.state).xp,
    [],
  );
});

test("the Veteran still guards the pay chest after flight to either bank", () => {
  for (const bank of ["bank", "shelter"]) {
    const game = play(2);
    const { move, click, run } = game;
    move("ash", "runner", "pour");
    divert(game);
    if (bank === "shelter") {
      cool(game);
    } else {
      move("stair", "bank");
    }
    move("span");
    click({ type: "flee", destinationId: bank });
    const room = run.session.runtime.projectRoom(run.session.state);
    assert.match(
      room.exits.find((e) => e.id === "span").description,
      /Veteran/u,
    );
  }
});
