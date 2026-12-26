import assert from "node:assert/strict";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  requiredPath,
} from "../dist/balance-5e.js";

import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";
const maw = await loadFifthAdventure("adventures/candidates/iron-maw.json");

test("the sure descent takes the free trough and only wins on departure", () => {
  const direct = requiredPath(maw);
  assert.deepEqual(direct.departure, { flag: "fang-reached", planned: true });
  assert.deepEqual(direct.roomIds, [
    "road",
    "shelter",
    "band",
    "catches",
    "stair",
    "head",
    "trough",
    "landing",
    "cistern",
    "bend",
    "gaol",
    "fang",
    "overflow",
  ]);
  const gallery = requiredPath(
    maw,
    maw.routes.find((route) => route.id === "gallery"),
  );
  assert.deepEqual(gallery.departure, direct.departure);
  assert.match(gallery.roomIds.join(" "), /head gallery rope trough/u);
});

// Session checks use the same sheet as the disposable browser library.
const play = (seed = 1) => expedition(maw, seed, { sheet: testFighterAt(2) });
function reachHead({ move, operate }, ring = false) {
  move("shelter", "band", "catches");
  if (ring) {
    operate("Test the winch");
  }
  operate("Lower right pin");
  operate("Raise left pin");
  operate("Test the winch");
  move("stair", "head");
}

test("a long peal leaves the watch in place once it has been met, even by sneaking", async () => {
  const game = play();
  const { run, click, move, blocked } = game;
  reachHead(game);
  click({ type: "sneak", destinationId: "span" });
  assert.ok(game.actions().some((view) => view.action === "ambush"));
  assert.ok(
    run.click({ type: "examine", targetId: "pay-chest" }).result.rejection,
  );
  move("head", "gallery", "rope");
  blocked("shelter");
  click({ type: "examine", targetId: "pull" });
  assert.deepEqual(run.session.state.flags, ["gate-held"]);
  click({ type: "take", itemId: "toggle" });
  click({ type: "use-on", featureId: "pull", itemId: "toggle" });
  move("shelter", "rope", "gallery", "head");
  const { runtime, state } = run.session;
  assert.match(
    runtime.projectRoom(state).exits.find((exit) => exit.id === "span")
      .description,
    /longsword/u,
  );
  move("span");
  assert.equal(run.session.state.encounter.outcome, "ongoing");
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    maw,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

test("neither a successful sneak nor a blow from the chain admits a player to the hollow", async () => {
  const game = play();
  const { click, move, run, blocked, actions } = game;
  reachHead(game);
  move("trough", "landing", "cistern", "bend");
  click({ type: "sneak", destinationId: "gaol" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  blocked("fang");
  click({ type: "ambush", roomId: "gaol" });
  click({
    type: "use-feature",
    featureId: "spare-chain",
    targetId: "keeper",
    approach: "athletics",
  });
  blocked("fang");
  assert.deepEqual(run.session.state.flags, ["gate-held"]);
  assert.equal(run.session.state.fightActions[0].band, "success");
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    maw,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

// Also spend the slots in actual play, without modifying any resources.
for (const [classId, seed, encounter, final] of [
  [
    "wizard",
    6,
    ["magic-missile", "shield", "fire-bolt", "fire-bolt", "fire-bolt"],
    ["end-turn"],
  ],
  [
    "cleric",
    9,
    ["guiding-bolt", "guiding-bolt"],
    [
      "guard-potion",
      "divine-spark",
      "divine-spark",
      "sacred-flame",
      "sacred-flame",
    ],
  ],
]) {
  test(`a depleted ${classId} can beat the gaoler and leave the hollow empty-handed`, async () => {
    const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
    const sheet = characterAtLevel(
      dice,
      2,
      undefined,
      false,
      undefined,
      classId,
    );
    const game = expedition(maw, seed, { sheet });
    const { run, move, click, recover, actions } = game;
    function choose(...choices) {
      for (const name of choices) {
        const action = actions()
          .map((view) => run.session.runtime.actionOf(view))
          .find((a) => (a.spellId ?? a.itemId ?? a.type) === name);
        assert.ok(action, name);
        click(action);
      }
    }
    reachHead(game, true);
    move("gallery");
    if (classId === "wizard") {
      choose("mage-armor");
    }
    move("rope");
    choose(...encounter);
    move("gallery", "head", "trough", "landing", "cistern");
    if (classId === "cleric") {
      choose("cure-wounds");
    }
    recover("tin", "medic-potion");
    move("bend");
    recover("dressing-case", "guard-potion");
    assert.equal(run.session.state.character.featureUses["spell-slots-1"], 0);
    move("gaol");
    choose("medic-potion");
    click({
      type: "use-feature",
      featureId: "spare-chain",
      targetId: "wolf",
      approach: "athletics",
    });
    choose(...final);
    assert.ok(run.session.state.flags.includes("gaoler-beaten"));
    move("fang", "gaol", "bend", "cistern", "overflow");
    click({ type: "leave", roomId: "overflow" });
    const replay = await replayFifthTrace(
      JSON.parse(JSON.stringify(run.trace)),
      [maw],
    );
    assert.equal(replay.state.status, "victory");
    assert.deepEqual(replay.state, run.session.state);
  });
}
