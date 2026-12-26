import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { readMapLayout } from "../dist/map-tool-5e.js";
import { findableValue, loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  GATE_CLASSES,
  percentileCharacters,
  playAdventure,
  requiredPath,
} from "../dist/balance-5e.js";
import { createFifthRuntime, scarceItemIds } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const menagerie = await loadFifthAdventure(
  "adventures/5e/starless-menagerie.json",
);
const play = (seed = 1) =>
  expedition(menagerie, seed, { sheet: testFighterAt(5) });
function cross({ move }) {
  move("canopy", "rail", "cast", "tracks");
}
function descend({ operate, move }) {
  operate("Test the screen");
  move("stair", "landing", "straw", "bed", "door", "lodge");
}
test("read the crossing, recover from a slipped brace and leave with the star after facing both wolves", async () => {
  const game = play();
  const { click, move, run, operate, blocked, recover, fight } = game;
  cross(game);
  click({ type: "examine", targetId: "plan" });
  assert.ok(run.session.runtime.discoveryMade(run.session.state, "plan"));
  operate("Slide to Reed");
  operate("Test the screen");
  assert.match(run.trace.turns.at(-1).card.text, /split socket/u);
  blocked("stair");
  operate("Lower to Foot");
  descend(game);
  move("arc");
  fight("den");
  move("nest");
  recover("setting", "sapphire");
  move("den", "arc", "lodge", "drain");
  click({ type: "leave", roomId: "drain" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    menagerie,
  ]);
  assert.deepEqual(replay.state, run.session.state);
  assert.equal(replay.state.status, "victory");
  const { xp, finds } = run.session.runtime.projectSettlement(replay.state);
  assert.deepEqual(
    xp.map((a) => a.xp),
    [250],
  );
  assert.deepEqual(
    finds.map((f) => [f.name, f.value]),
    [["Star sapphire", 25000]],
  );
});

function isolate({ operate }) {
  operate("Slide to Reed");
  operate("Lower to Foot");
}
test("the practice star wounds a hunter only once, even after flight and rest", () => {
  const game = play();
  const { move, blocked, click, run, actions } = game;
  cross(game);
  isolate(game);
  descend(game);
  move("arc", "den");
  const dire = () =>
    run.session.state.encounter.combatants.find((c) => c.id === "dire").hp;
  const healthy = dire();
  click({
    type: "use-feature",
    featureId: "star",
    targetId: "dire",
    approach: "athletics",
  });
  const hurt = dire();
  assert.ok(hurt < healthy);
  blocked("nest");
  click({ type: "end-turn", actorId: "pc" });
  click({ type: "flee", destinationId: "arc" });
  move("lodge");
  click({ type: "long-rest" });
  move("arc", "den");
  assert.equal(dire(), hurt);
  assert.ok(!actions().some((v) => v.action === "use-feature"));
  blocked("nest");
});

test("lifting the catch gives the keeper a way out and opens a ladder from below only", () => {
  const game = play();
  const { move, click, blocked, recover } = game;
  move("canopy", "rail", "boot");
  click({ type: "talk", topicId: "square" });
  click({ type: "examine", targetId: "coat" });
  blocked("lodge");
  recover("catch", "crank");
  assert.ok(
    game.run.click({ type: "talk", topicId: "square" }).result.rejection,
  );
  blocked("lodge");
  move("rail", "cast", "tracks");
  isolate(game);
  descend(game);
  blocked("boot");
  click({ type: "use-on", itemId: "crank", featureId: "drum" });
  move(
    "boot",
    "lodge",
    "door",
    "bed",
    "straw",
    "landing",
    "stair",
    "tracks",
    "stair",
  );
});

const viewExit = ({ run }, id) =>
  run.session.runtime
    .projectRoom(run.session.state)
    .exits.find((e) => e.id === id).description;

test("the gong summons a single hunter even if the magical coat has gone", () => {
  const game = play(2);
  const { move, recover, run, click, operate, fight, blocked } = game;
  move("canopy", "rail", "cast", "antler");
  assert.match(viewExit(game, "rack"), /spring bow/u);
  assert.doesNotMatch(viewExit(game, "rack"), /hammer/u);
  move("rack");
  recover("stand", "armour");
  const hp = run.session.state.character.hp;
  assert.ok(hp < testFighterAt(5).hp);
  move("antler", "cast", "tracks");
  operate("Test the screen");
  assert.match(run.trace.turns.at(-1).card.text, /hunter/u);
  operate("Lower to Foot");
  operate("Test the screen");
  assert.match(run.trace.turns.at(-1).card.text, /wire/u);
  assert.doesNotMatch(run.trace.turns.at(-1).card.text, /hunter/u);
  blocked("stair");
  move("cast", "antler");
  assert.match(viewExit(game, "rack"), /hammer/u);
  assert.equal(run.session.state.character.hp, hp);
  fight("rack");
  move("antler", "cast", "tracks");
  operate("Test the screen");
  move("cast", "antler");
  assert.doesNotMatch(viewExit(game, "rack"), /hammer/u);
  move("cast", "rail", "canopy");
  click({ type: "long-rest" });
  move("turnstile");
  click({ type: "leave", roomId: "turnstile" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime
      .projectSettlement(run.session.state)
      .xp.map((a) => a.xp),
    [200],
  );
});

test("both doors warn about the Owlbear before committing, and flight leaves it guarding the chest", () => {
  for (const entry of ["landing", "lodge"]) {
    const game = play(2);
    const { move, click, operate } = game;
    cross(game);
    isolate(game);
    operate("Test the screen");
    move("stair", "landing");
    if (entry === "lodge") {
      move("straw", "bed", "door", "lodge");
    }
    const warning = () =>
      assert.match(
        viewExit(game, "reed"),
        /pay chest.*straw tunnel.*Owlbear.*two blows.*deadliest.*kill/u,
      );
    warning();
    move("reed");
    click({ type: "flee", destinationId: entry });
    warning();
  }
});

test("the approved map carries 1,200 gp, with 900 gp spread across four independent searches in the nest", async () => {
  const layout = async (path) =>
    readMapLayout(JSON.parse(await readFile(path, "utf8")));
  const approved = await layout("docs/starless-menagerie.sketch.json");
  const built = await layout("adventures/5e/starless-menagerie.json");
  const rooms = (m) => m.rooms.map((r) => ({ ...r, backdrop: undefined }));
  const passages = (m) =>
    m.passages.map((p) => ({ ...p, description: undefined }));
  assert.deepEqual(rooms(built), rooms(approved));
  assert.deepEqual(passages(built), passages(approved));
  assert.equal(findableValue(menagerie), 120000);
  const game = play();
  const { move, fight, recover, click, run } = game;
  cross(game);
  isolate(game);
  descend(game);
  move("arc");
  fight("den");
  move("nest");
  recover("till", "receipts");
  recover("setting", "sapphire");
  recover("left-eye", "amber-eye");
  recover("right-eye", "garnet-eye");
  move("den", "arc", "lodge", "drain");
  click({ type: "leave", roomId: "drain" });
  const { possessions, finds } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.equal(possessions.purse, 45000);
  assert.deepEqual(
    finds.map((f) => [f.name, f.value]),
    [
      ["Star sapphire", 25000],
      ["Amber eye", 10000],
      ["Garnet eye", 10000],
    ],
  );
});

test("the screen warns about the gong before it summons a hunter and a missed search leaves the danger in view", () => {
  const game = play(0);
  const { move, click, operate, run } = game;
  cross(game);
  const screen = () =>
    run.session.runtime
      .projectRoom(run.session.state)
      .features.find((f) => f.id === "screen").description;
  assert.match(screen(), /test.*wire.*gong.*hunter/iu);
  operate("Test the screen");
  assert.match(screen(), /cracked/iu);
  move("cast", "antler");
  click({ type: "search", roomId: "antler", approach: "perception" });
  assert.match(run.trace.turns.at(-1).card.text, /Failure/u);
  assert.match(viewExit(game, "rack"), /barbed dart.*hammer/u);
  move("rack");
  click({ type: "flee", destinationId: "antler" });
  assert.match(viewExit(game, "rack"), /hammer/u);
  move("cast", "tracks");
  isolate(game);
  descend(game);
});

test("a successful disarm buys safe passage to the unguarded coat and back", () => {
  const game = play(5);
  const { move, click, recover, run } = game;
  move("canopy", "rail", "cast", "antler");
  click({ type: "search", roomId: "antler", approach: "perception" });
  click({ type: "disarm", trapId: "bow", approach: "dexterity" });
  assert.match(run.trace.turns.at(-1).card.text, /You disarm the Spring bow/u);
  move("rack");
  recover("stand", "armour");
  click({ type: "equip", itemId: "studded-leather-plus-1" });
  assert.match(run.trace.turns.at(-1).card.text, /AC 16/u);
  move("antler", "cast", "rail", "canopy");
  assert.equal(run.session.state.character.hp, testFighterAt(5).hp);
  move("turnstile");
  click({ type: "leave", roomId: "turnstile" });
  const { possessions } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.ok(possessions.equipment.includes("studded-leather-plus-1"));
});
test("the chest stays shut on a successful sneak and pays on a win even if the player leaves early", () => {
  for (const sneak of [true, false]) {
    const game = play(sneak ? 1 : 13);
    const { move, operate, click, actions, run, fight, recover } = game;
    cross(game);
    isolate(game);
    operate("Test the screen");
    move("stair", "landing");
    if (sneak) {
      click({ type: "sneak", destinationId: "reed" });
      assert.ok(actions().some((v) => v.action === "ambush"));
      assert.ok(
        run.click({ type: "examine", targetId: "chest" }).result.rejection,
      );
    } else {
      fight("reed");
      recover("chest", "wages");
    }
    move("lodge", "drain");
    click({ type: "leave", roomId: "drain" });
    assert.equal(run.session.state.status, "escaped");
    const { xp, possessions } = run.session.runtime.projectSettlement(
      run.session.state,
    );
    assert.equal(possessions.purse, sneak ? 0 : 30000);
    assert.deepEqual(
      xp.map((a) => a.xp),
      sneak ? [] : [700],
    );
  }
});

test("no sneak or kill alone earns victory, but reaching the nest counts even empty-handed", () => {
  for (const visit of ["sneak", "win", "reach"]) {
    const game = play();
    const { move, click, run, fight, blocked, actions } = game;
    cross(game);
    isolate(game);
    descend(game);
    move("arc");
    if (visit === "sneak") {
      click({ type: "sneak", destinationId: "den" });
      assert.ok(actions().some((v) => v.action === "ambush"));
      blocked("nest");
    } else {
      fight("den");
      if (visit === "reach") {
        move("nest", "den");
      }
    }
    move("arc", "lodge", "drain");
    click({ type: "leave", roomId: "drain" });
    assert.equal(
      run.session.state.status,
      visit === "reach" ? "victory" : "escaped",
    );
    const { xp, finds } = run.session.runtime.projectSettlement(
      run.session.state,
    );
    assert.deepEqual(
      xp.map((a) => a.xp),
      visit === "sneak" ? [] : [250],
    );
    assert.deepEqual(finds, []);
  }
});

test("all classes can leave with the star when Scarce removes the coat and every check fails", () => {
  const seed = 1;
  assert.ok(scarceItemIds(menagerie, seed).has("armour"));
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
    const sheet = characterAtLevel(
      dice,
      5,
      undefined,
      false,
      undefined,
      classId,
    );
    const runtime = createFifthRuntime(
      menagerie,
      sheet,
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      seed,
    );
    const run = playAdventure(runtime, "avoid-optional", seed);
    assert.equal(run.outcome, "victory", classId);
    assert.deepEqual(run.roomIds, requiredPath(menagerie).roomIds);
    assert.deepEqual(
      run.settlement.xp.map((a) => a.id),
      ["starless-menagerie/encounter/pack"],
    );
    assert.equal(run.settlement.possessions.purse, 45000);
    assert.ok(run.settlement.finds.some((f) => f.name === "Star sapphire"));
  }
});
