import assert from "node:assert/strict";
import test from "node:test";
import { treasureBudget } from "../dist/treasure-5e.js";
import { findableValue, loadFifthAdventure } from "../dist/adventure-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const maw = await loadFifthAdventure("adventures/candidates/iron-maw.json");
const play = (seed) => expedition(maw, seed, { sheet: testFighterAt(2) });

test("the stone steps let a scout slip past the mastiff without earning the pack", async () => {
  const { run, move, click, actions } = play(1);
  move("shelter", "band", "catches");
  click({ type: "sneak", destinationId: "scout" });
  assert.ok(actions().some((choice) => choice.action === "ambush"));
  assert.ok(run.click({ type: "examine", targetId: "pack" }).result.rejection);
  move("catches");
  assert.equal(run.session.state.character.hp, 20);
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    maw,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

function reachHead(game) {
  const { move, operate } = game;
  move("shelter", "band", "catches");
  operate("Lower right pin");
  operate("Raise left pin");
  operate("Test the winch");
  move("stair", "head");
}

function reachCistern(game) {
  reachHead(game);
  game.move("trough", "landing", "cistern");
}

const view = ({ run: { session } }) =>
  session.runtime.projectRoom(session.state);

test("a spring pin miss still releases the prisoner once and leaves the old shackle to study", async () => {
  const game = play(0);
  const { run, click, move } = game;
  reachCistern(game);
  move("bars");
  const pin = view(game).features.find((feature) => feature.id === "pin");
  assert.match(pin.description, /Examining.*free.*cut.*upward/u);
  click({ type: "talk", topicId: "shield-mark" });
  assert.equal(view(game).creatures.length, 1);
  click({ type: "examine", targetId: "pin", approach: "dexterity" });
  const { hp } = view(game).character;
  assert.ok(hp < 20 && hp >= 16);
  assert.equal(view(game).creatures.length, 0);
  move("cistern", "bars");
  click({ type: "examine", targetId: "pin" });
  click({ type: "examine", targetId: "shackle" });
  assert.equal(view(game).character.hp, hp);
  assert.equal(view(game).creatures.length, 0);
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    maw,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

test("without a rescue, Perception can uncover the rack’s hiding place after the fight", () => {
  const game = play(2);
  const { move, fight, click, actions } = game;
  reachCistern(game);
  move("bend");
  fight("rack");
  assert.deepEqual(
    actions()
      .filter((v) => v.target?.id === "rim-scores")
      .map((v) => v.approach?.id),
    ["investigation", "perception"],
  );
  click({ type: "examine", targetId: "rim-scores", approach: "perception" });
  click({ type: "take", itemId: "rack-shield" });
  move("bend", "rack");
  assert.ok(
    actions().some((v) => v.action === "move" && v.target?.id === "bend"),
  );
  assert.ok(!view(game).items.some((item) => item.id === "rack-shield"));
});

test("a failed disarm leaves a way back and the scree slides only on the first crossing", () => {
  const game = play(1);
  const { move, click, fight, run } = game;
  move("shelter", "band", "scree");
  click({ type: "search", roomId: "scree", approach: "perception" });
  click({ type: "disarm", trapId: "rockfall", approach: "dexterity" });
  assert.match(run.trace.turns.at(-1).card.text, /Failure/u);
  move("band", "scree");
  assert.equal(view(game).character.hp, 20);
  fight("scout");
  const crossing = run.trace.turns.find(
    ({ action }) => action.destinationId === "scout",
  );
  assert.match(crossing.card.text, /bludgeoning.*halved to 2/u);
  move("scree", "scout", "catches");
  assert.equal(view(game).character.hp, 18);
});

test("the same Fighter can collect the pay with fewer wounds by signalling first", () => {
  const cross = (signal) => {
    const game = play(4);
    const { move, click, fight, recover, run } = game;
    reachHead(game);
    if (signal) {
      move("gallery", "rope");
      click({ type: "take", itemId: "toggle" });
      click({ type: "use-on", itemId: "toggle", featureId: "pull" });
      move("gallery", "head", "span");
    } else {
      fight("span");
    }
    recover("pay-chest", "watch-pay");
    move("landing", "cistern");
    assert.equal(run.session.state.possessions.purse, 3500);
    return view(game).character.hp;
  };
  assert.equal(cross(false), 8);
  assert.equal(cross(true), 19);
});

test("the optional 80 gp brings the Maw to 90% of its 200 gp budget", () => {
  const detours = maw.rooms.filter(({ id }) =>
    ["scout", "span", "rack"].includes(id),
  );
  assert.equal(findableValue({ rooms: detours }), 8000);
  assert.equal(findableValue(maw), 18000);
  assert.equal(treasureBudget(maw.recommendedLevels.max, maw.long), 20000);
});
