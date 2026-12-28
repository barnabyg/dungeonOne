import assert from "node:assert/strict";
import test from "node:test";
import { comparePreparation } from "../dist/compare-preparation-5e.js";
import { treasureBudget } from "../dist/treasure-5e.js";
import { findableValue, loadFifthAdventure } from "../dist/adventure-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";
import { ratlessTunnelsFile } from "./fixtures/modules.mjs";
import { validateModule } from "./fixtures/bestiary.mjs";
import { reachHead } from "./fixtures/iron-maw.mjs";

const maw = await loadFifthAdventure("adventures/5e/iron-maw.json");
const play = (seed) => expedition(maw, seed, { sheet: testFighterAt(2) });

test("the explorer clears all four detours with the patrol withdrawn, paired trials keep the trough (#764)", async () => {
  const gold = await loadFifthAdventure("adventures/5e/goblin-kings-gold.json");
  const next = validateModule({
    ...ratlessTunnelsFile,
    recommendedLevels: { min: 3, max: 4 },
  });
  const { stages } = comparePreparation(
    [{ adventure: gold }, { adventure: maw }, { adventure: next }],
    {
      classId: "fighter",
      seeds: [4],
    },
  );
  const { career, equipment } = stages[1];
  const [explorer] = career.C.runs;
  assert.deepEqual(
    explorer.fights.map((f) => f.id),
    ["mastiff", "armourer", "gaoler"],
  );
  for (const room of ["scree", "rope", "span", "bars", "rack"]) {
    assert.ok(explorer.rooms.includes(room), room);
  }
  assert.equal(explorer.endingPurse, 14500); // 15 saved plus all 130 gp of cash.
  const onward = stages[2];
  assert.equal(onward.career.B.meanPurse, 4000);
  assert.equal(onward.career.C.meanPurse, 9500);
  assert.deepEqual(onward.career.C.sales, { "trade:iron-maw/bracer": 1 });
  assert.deepEqual(onward.career.C.goals, { "buy:plate": 1 });
  for (const profile of ["B", "C"]) {
    const run = onward.career[profile].runs[0];
    assert.deepEqual(run.treasure, ["goblin-kings-gold/crown", "iron-maw/cap"]);
    assert.deepEqual(run.used.gear, ["equip:chain-mail"]);
  }
  assert.deepEqual(
    onward.equipment.map(({ BC }) => BC.matches),
    [1, 0],
  );
  assert.equal(
    onward.equipment[0].BC.pairs[0].after.resources.townPotionsLeft,
    1,
  );
  const [trial] = equipment[0].BC.pairs;
  for (const run of [
    career.A.runs[0],
    career.B.runs[0],
    trial.before,
    trial.after,
  ]) {
    assert.deepEqual(
      run.fights.map((f) => f.id),
      ["gaoler"],
    );
    assert.ok(run.rooms.includes("trough"));
    assert.ok(!run.rooms.includes("bars"));
  }
});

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

function reachCistern(game) {
  reachHead(game);
  game.move("trough", "landing", "cistern");
}

const view = ({ run: { session } }) =>
  session.runtime.projectRoom(session.state);

test("both dangerous detours hide a single healing draught each, even before helping or signalling (#764)", () => {
  const game = play(4);
  const { move, recover, actions, click } = game;
  const offered = (id) =>
    actions().some((v) => v.action === "take" && v.target?.id === id);
  reachHead(game);
  move("gallery", "rope");
  assert.ok(!offered("rope-potion"));
  recover("pull", "rope-potion");
  assert.ok(offered("toggle"));
  move("gallery", "head", "trough", "landing", "cistern", "bars");
  assert.ok(!offered("bars-potion"));
  recover("shackle", "bars-potion");
  assert.equal(view(game).creatures.length, 1);
  click({ type: "examine", targetId: "shackle" });
  assert.ok(!offered("bars-potion"));
});

test("a spring pin miss still releases the prisoner once and leaves the old shackle to study", async () => {
  const game = play(0);
  const { run, click, move } = game;
  reachCistern(game);
  move("bars");
  const pin = view(game).features.find((feature) => feature.id === "pin");
  assert.match(pin.description, /Examining.*free.*cut.*upward/u);
  click({ type: "talk", topicId: "stitches" });
  assert.match(run.trace.turns.at(-1).card.text, /Vales.*claim their money/u);
  click({ type: "talk", topicId: "shield-mark" });
  assert.equal(view(game).creatures.length, 1);
  click({ type: "examine", targetId: "pin", approach: "dexterity" });
  assert.match(run.trace.turns.at(-1).card.text, /Vale.*third peg/u);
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
