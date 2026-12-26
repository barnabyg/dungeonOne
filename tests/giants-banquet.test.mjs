import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  requiredPath,
  sureHeldItems,
} from "../dist/balance-5e.js";
import { readMapLayout } from "../dist/map-tool-5e.js";
import { createFifthRuntime, scarceItemIds } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { findableValue, loadFifthAdventure } from "../dist/adventure-5e.js";
import { applyLevelChoice } from "../dist/character-5e.js";
import {
  testFighterAt,
  TEST_FIGHTER_LEVEL_CHOICE,
} from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const banquet = await loadFifthAdventure("adventures/5e/giants-banquet.json");
const play = (seed = 1) =>
  expedition(banquet, seed, {
    sheet: applyLevelChoice(testFighterAt(4), TEST_FIGHTER_LEVEL_CHOICE),
  });

test("the serving balance admits a rider, Honeyjaw guards the salt, and the trophy is optional", async () => {
  const { move, click, operate, blocked, run, fight, recover } = play();
  move("pantry", "dresser", "board", "crack", "lift");
  click({ type: "examine", targetId: "weights" });
  assert.ok(run.session.runtime.discoveryMade(run.session.state, "weights"));
  operate("Next helping");
  operate("Weigh");
  assert.match(
    run.trace.turns.at(-1).card.text,
    /too light.*Two plums on the plate/su,
  );
  blocked("hatch");
  operate("Next helping");
  operate("Weigh");
  move("hatch", "fork", "millstone", "napkin", "spoon");
  fight("trencher");
  move("cellar");
  recover("drawer", "tribute");
  recover("foot", "seahorse");
  move("trencher", "spoon", "napkin", "awning");
  click({ type: "leave", roomId: "awning" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    banquet,
  ]);
  assert.deepEqual(replay.state, run.session.state);
  assert.equal(replay.state.status, "victory");
  const { xp, possessions, finds } = run.session.runtime.projectSettlement(
    replay.state,
  );
  assert.deepEqual(
    xp.map((award) => award.xp),
    [200, 3800],
  );
  assert.equal(possessions.purse, 40000);
  assert.deepEqual(
    finds.map((find) => find.value),
    [25000],
  );
});

const view = ({ run: { session } }) =>
  session.runtime.projectRoom(session.state);
function toLift({ move }) {
  move("pantry", "dresser", "board", "crack", "lift");
}
function ride({ move, operate }) {
  operate("Next helping");
  operate("Next helping");
  operate("Weigh");
  move("hatch", "fork", "millstone");
}

test("brass catches the gong even with four plums’ weight and calls just one scavenger", () => {
  const game = play();
  const { run, operate, blocked, move, fight } = game;
  toLift(game);
  const description = () =>
    view(game).features.find((f) => f.id === "balance").description;
  assert.match(description(), /one plum, two plums.*pie.*gong.*scavenger/u);
  operate("Use the brass plate");
  operate("Next helping");
  operate("Weigh");
  assert.match(
    run.trace.turns.at(-1).card.text,
    /gong.*Two plums.*scavenger/su,
  );
  blocked("hatch");
  assert.match(description(), /one plum, two plums.*pie/u);
  operate("Previous helping");
  move("crack", "lift");
  function checkSilentGong(food) {
    operate("Weigh");
    const reply = run.trace.turns.at(-1).card.text;
    assert.match(reply, food);
    assert.match(reply, /overhang/u);
    assert.doesNotMatch(reply, /scavenger/u);
    blocked("hatch");
  }
  checkSilentGong(/One plum/u);
  operate("Next helping");
  operate("Next helping");
  checkSilentGong(/A pie/u);
  operate("Use the tin plate");
  operate("Previous helping");
  operate("Previous helping");
  operate("Weigh");
  assert.match(run.trace.turns.at(-1).card.text, /too light.*One plum/su);
  blocked("hatch");
  ride(game);
  const roast = () =>
    view(game).exits.find((e) => e.id === "roast").description;
  assert.match(roast(), /hammer/u);
  fight("roast");
  move("millstone");
  assert.doesNotMatch(roast(), /hammer/u);
  move("roast", "millstone", "fork", "hatch", "lift");
  assert.ok(!game.actions().some((v) => v.action === "operate"));
});

test("help after a failed search reveals the hidden sword without another roll", () => {
  const game = play();
  const { click, move, run } = game;
  toLift(game);
  ride(game);
  move("roast", "ribs");
  click({ type: "examine", targetId: "loose-rib", approach: "investigation" });
  assert.ok(
    run.click({ type: "take", itemId: "carver-sword" }).result.rejection,
  );
  move("roast", "millstone", "fork", "ale");
  click({ type: "talk", topicId: "toast" });
  click({ type: "take", itemId: "ladle" });
  click({ type: "use-on", itemId: "ladle", featureId: "rest" });
  assert.equal(view(game).creatures.length, 0);
  assert.match(view(game).features[0].description, /wet handprint/u);
  move("fork", "millstone", "roast", "ribs");
  assert.match(view(game).features[0].description, /third rib/u);
  click({ type: "examine", targetId: "loose-rib" });
  click({ type: "take", itemId: "carver-sword" });
});

test("a raid on the kennel pays on an early escape, slipping past the Ogre leaves the tip box alone", async () => {
  const game = play();
  const { move, click, run, recover, fight } = game;
  move("pantry", "dresser", "board");
  assert.match(
    view(game).exits.find((e) => e.id === "cleaver").description,
    /tip box.*greatclub/u,
  );
  click({ type: "sneak", destinationId: "cleaver" });
  assert.ok(run.click({ type: "examine", targetId: "box" }).result.rejection);
  move("lift");
  assert.match(
    view(game).exits.find((e) => e.id === "cleaver").description,
    /tip box.*greatclub/u,
  );
  move("crack", "board", "dresser", "wicket");
  assert.match(
    view(game).exits.find((e) => e.id === "kennel").description,
    /growl/u,
  );
  fight("kennel");
  click({ type: "examine", targetId: "collar" });
  recover("buckle", "collar-garnet");
  move("wicket", "dresser", "pantry", "mill");
  click({ type: "leave", roomId: "mill" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    banquet,
  ]);
  assert.equal(replay.state.status, "escaped");
  const { finds, xp } = run.session.runtime.projectSettlement(replay.state);
  assert.deepEqual(
    finds.map((f) => f.value),
    [10000],
  );
  assert.deepEqual(
    xp.map((a) => a.xp),
    [200],
  );
});

test("Honeyjaw's wounds and the sprung spoon survive flight and a long rest", () => {
  const game = play();
  const { move, click, run, recover, blocked } = game;
  toLift(game);
  ride(game);
  recover("cap", "mill-pearl");
  move("napkin");
  click({ type: "examine", targetId: "setting" });
  recover("roll", "draught");
  move("spoon", "trencher");
  click({
    type: "use-feature",
    featureId: "lever",
    approach: "athletics",
    targetId: "honeyjaw",
  });
  blocked("cellar");
  const hp = () =>
    run.session.state.encounter.combatants.find((c) => c.id === "honeyjaw").hp;
  const wounds = hp();
  assert.ok(wounds < 22 && wounds > 0);
  click({ type: "end-turn", actorId: "pc" });
  click({ type: "flee", destinationId: "spoon" });
  move("napkin");
  click({ type: "long-rest" });
  move("spoon", "trencher");
  assert.equal(hp(), wounds);
  assert.ok(!game.actions().some((a) => a.action === "use-feature"));
  blocked("cellar");
});

test("the approved layout still has two exits, the full budget and a check-free route to the Pearl", async () => {
  const layout = async (path) =>
    readMapLayout(JSON.parse(await readFile(path, "utf8")));
  const approved = await layout("docs/giants-banquet.sketch.json");
  const built = await layout("adventures/5e/giants-banquet.json");
  const rooms = (map) => map.rooms.map((r) => ({ ...r, backdrop: undefined }));
  const passages = (map) =>
    map.passages.map((p) => ({ ...p, description: undefined }));
  assert.deepEqual(rooms(built), rooms(approved));
  assert.deepEqual(passages(built), passages(approved));
  assert.equal(findableValue(banquet), 120000);
  for (const id of ["cleric", "wizard"]) {
    assert.deepEqual(
      sureHeldItems([banquet], id, 5).map((entry) => entry.item.casterItem),
      ["pearl-of-power"],
    );
  }
});
function weakest(classId) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  return characterAtLevel(dice, 4, undefined, false, undefined, classId);
}
test("each class reaches the full direct hoard without optional fights, successful checks, potion or sword", () => {
  const seed = 17;
  const missing = scarceItemIds(banquet, seed);
  assert.ok(missing.has("draught") && missing.has("carver-sword"));
  for (const classId of ["fighter", "rogue", "cleric", "wizard"]) {
    const runtime = createFifthRuntime(
      banquet,
      weakest(classId),
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      seed,
    );
    const run = playAdventure(runtime, "avoid-optional", seed);
    assert.equal(run.outcome, "victory", classId);
    assert.deepEqual(run.roomIds, requiredPath(banquet).roomIds);
    assert.deepEqual(
      run.settlement.xp.map((award) => award.xp),
      [200, 3800],
    );
    assert.equal(run.settlement.possessions.purse, 40000);
    assert.deepEqual(
      run.settlement.finds.map((f) => [f.name, f.value]),
      [
        ["Gilt seahorse", 25000],
        ["Jewelled salt bowl", 25000],
      ],
    );
  }
});
test("a Wizard can spend the Pearl on a slot used on the way to the table", async () => {
  const game = expedition(banquet, 1, { sheet: weakest("wizard") });
  const { click, recover, run } = game;
  click({
    type: "cast",
    actorId: "pc",
    spellId: "mage-armor",
    slotLevel: 1,
    targetIds: ["pc"],
  });
  toLift(game);
  ride(game);
  recover("cap", "mill-pearl");
  const slots = () => run.session.state.character.featureUses["spell-slots-1"];
  assert.equal(slots(), 3);
  const use = { type: "use-item", itemId: "giants-banquet/mill-pearl" };
  click(use);
  assert.equal(slots(), 4);
  assert.equal(run.click(use).result.rejection.code, "pearl-used");
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    banquet,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

test("choosing a different mastery still permits a fight for tips and escape via the mill", () => {
  const sheet = applyLevelChoice(testFighterAt(4), {
    increase: { constitution: 2 },
    mastery: "greatsword",
  });
  const { move, fight, click, recover, run } = expedition(banquet, 2, {
    sheet,
  });
  move("pantry", "dresser", "board");
  fight("cleaver");
  recover("box", "tips");
  move("board", "dresser", "pantry", "mill");
  click({ type: "leave", roomId: "mill" });
  const { xp, possessions } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.equal(possessions.purse, 20000);
  assert.deepEqual(
    xp.map((award) => award.xp),
    [450],
  );
});
test("uncovering the blade before a rescue lets the Fighter equip it for Honeyjaw", () => {
  const game = play(3);
  const { move, click, run } = game;
  toLift(game);
  ride(game);
  move("roast");
  click({ type: "search", roomId: "roast", approach: "perception" });
  click({ type: "disarm", trapId: "skid", approach: "dexterity" });
  const hp = () => run.session.state.character.hp;
  const start = hp();
  move("ribs");
  click({ type: "examine", targetId: "loose-rib", approach: "perception" });
  click({ type: "take", itemId: "carver-sword" });
  click({ type: "swap", itemId: "longsword-plus-1" });
  move("roast", "millstone", "napkin", "spoon");
  assert.equal(hp(), start);
});

test("sneaking past the bear cannot unlock the salt or turn a retreat into victory", () => {
  const game = play();
  const { move, click, actions, run, blocked } = game;
  toLift(game);
  ride(game);
  move("napkin", "spoon");
  click({ type: "sneak", destinationId: "trencher" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  blocked("cellar");
  move("spoon", "napkin", "awning");
  click({ type: "leave", roomId: "awning" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime.projectSettlement(run.session.state).xp,
    [],
  );
});
test("reaching the salt, even empty-handed, wins via the lower exit", () => {
  const game = play();
  const { move, fight, click, run } = game;
  toLift(game);
  ride(game);
  move("napkin", "spoon");
  fight("trencher");
  move(
    "cellar",
    "trencher",
    "spoon",
    "napkin",
    "millstone",
    "fork",
    "hatch",
    "lift",
    "crack",
    "board",
    "dresser",
    "pantry",
    "mill",
  );
  click({ type: "leave", roomId: "mill" });
  assert.equal(run.session.state.status, "victory");
  const { finds, xp } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.deepEqual(finds, []);
  assert.deepEqual(
    xp.map((a) => a.xp),
    [200, 3800],
  );
});

test("beating Honeyjaw then turning back earns the fight but no objective credit", () => {
  const game = play();
  const { move, fight, click, run } = game;
  toLift(game);
  ride(game);
  move("napkin", "spoon");
  fight("trencher");
  move("spoon", "napkin", "awning");
  click({ type: "leave", roomId: "awning" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime
      .projectSettlement(run.session.state)
      .xp.map((a) => a.xp),
    [200],
  );
});
