import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { readMapLayout } from "../dist/map-tool-5e.js";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  requiredPath,
} from "../dist/balance-5e.js";

import { createFifthRuntime, scarceItemIds } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";
import { reachHead } from "./fixtures/iron-maw.mjs";
const maw = await loadFifthAdventure("adventures/5e/iron-maw.json");

test("the released map matches the approved Iron Maw sketch", async () => {
  const layout = async (file) =>
    readMapLayout(JSON.parse(await readFile(file, "utf8")));
  const approved = await layout("docs/iron-maw.sketch.json");
  const released = await layout("adventures/5e/iron-maw.json");
  // The sketch omits backdrop art and the passage descriptions.
  const rooms = (map) =>
    map.rooms.map((room) => ({ ...room, backdrop: undefined }));
  const passages = (map) =>
    map.passages.map((passage) => ({ ...passage, description: undefined }));
  assert.equal(released.startRoomId, approved.startRoomId);
  assert.deepEqual(rooms(released), rooms(approved));
  assert.deepEqual(passages(released), passages(approved));
});

test("the sure descent takes the free trough and only wins on departure", () => {
  const direct = requiredPath(maw);
  assert.deepEqual(direct.departure, { flag: "fang-reached", planned: true });
  assert.deepEqual(direct.roomIds, [
    "road",
    "shelter",
    "band",
    "catches",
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

test("the winch holds the stairs closed until solved and then allows return", () => {
  const game = play();
  const { move, blocked, operate } = game;
  move("shelter", "band", "catches");
  blocked("head");
  operate("Test the winch");
  blocked("head");
  operate("Lower right pin");
  operate("Raise left pin");
  operate("Test the winch");
  move("head", "catches", "head");
});

test("both approaches to the trough reveal the duplicate demand even if the name is lost", () => {
  for (const [seed, approach, readable] of [
    [0, "investigation", false],
    [1, "perception", true],
  ]) {
    const game = play(seed);
    const { run, move, click } = game;
    reachHead(game);
    move("trough");
    if (readable) {
      move("landing", "trough");
    }
    click({ type: "examine", targetId: "tally", approach });
    const text = run.trace.turns.at(-1).card.text;
    assert.match(text, /fresh demand.*Paid in full/u);
    assert.match(text, readable ? /Vale family/u : /blurred the family name/u);
    assert.equal(
      run.session.runtime.discoveryMade(run.session.state, "tally"),
      readable,
    );
    move("landing", "cistern");
  }
});

test("the landing warns of both an unmet patrol and one met before the signal", () => {
  for (const patrol of ["present", "withdrawn", "met"]) {
    const game = play();
    const { move, click, run } = game;
    reachHead(game);
    if (patrol === "met") {
      click({ type: "sneak", destinationId: "span" });
      move("head");
    }
    if (patrol !== "present") {
      move("gallery", "rope");
      click({ type: "take", itemId: "toggle" });
      click({ type: "use-on", itemId: "toggle", featureId: "pull" });
      move("gallery", "head");
    }
    move("trough", "landing");
    const exit = run.session.runtime
      .projectRoom(run.session.state)
      .exits.find((v) => v.id === "span");
    assert.equal(
      exit.description.includes("longsword"),
      patrol !== "withdrawn",
    );
    move("trough", "head");
  }
});

test("the names protect a claim only when the money stays, independent of the cap", async () => {
  for (const [ending, items] of [
    ["victory", []],
    ["names", ["bags"]],
    ["names", ["cap", "bags"]],
    ["claimed", ["cap", "bags", "ransom"]],
    ["claimed", ["bags", "ransom", "cap"]],
  ]) {
    const game = play(0);
    const { move, run, click, actions, fight, recover } = game;
    const room = () => run.session.runtime.projectRoom(run.session.state);
    reachHead(game);
    move("trough", "landing", "cistern", "bend");
    assert.match(room().description, /one target.*no way to raise/u);
    assert.match(
      room().exits.find((v) => v.id === "gaol").description,
      /gaoler.*wolf.*either/iu,
    );
    fight("gaol");
    move("fang");
    const bags = () => room().features.find((v) => v.id === "bags").description;
    assert.match(bags(), /If you take the ransom/u);
    for (const item of items) {
      if (item === "cap") {
        recover("drawrod", "cap");
      }
      if (item === "bags") {
        click({ type: "examine", targetId: "bags" });
      }
      if (item === "ransom") {
        assert.match(bags(), /Taking the ransom would cost/u);
        click({ type: "take", itemId: "ransom" });
        click({ type: "examine", targetId: "bags" });
        assert.match(bags(), /taken the families/u);
      }
    }
    move("gaol", "bend", "cistern", "overflow");
    assert.equal(run.session.state.status, "playing");
    const preview = actions().find((v) => v.action === "leave").leaving;
    assert.equal(preview.ending.id, ending);
    assert.equal(preview.warning, undefined);
    click({ type: "leave", roomId: "overflow" });
    const { state } = await replayFifthTrace(
      JSON.parse(JSON.stringify(run.trace)),
      [maw],
    );
    assert.deepEqual(state, run.session.state);
    assert.equal(state.endingId, ending);
    const { xp, possessions, finds } =
      run.session.runtime.projectSettlement(state);
    assert.equal(xp.at(-1).xp, 600);
    assert.equal(possessions.purse, ending === "claimed" ? 7400 : 0);
    assert.deepEqual(
      finds.map((f) => f.value),
      items.includes("cap") ? [2500] : [],
    );
  }
});

test("cautious collectors take the ransom on either route", () => {
  for (const route of maw.routes) {
    const trial = playAdventure(
      createFifthRuntime(maw, testFighterAt(2)),
      "cautious",
      0,
      { route },
    );
    assert.equal(trial.endingId, "claimed", route.id);
  }
});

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
  const room = () => run.session.runtime.projectRoom(run.session.state);
  assert.match(
    room().features.find((feature) => feature.id === "pull").description,
    /before you first step onto the span/iu,
  );
  click({ type: "examine", targetId: "pull" });
  assert.deepEqual(run.session.state.flags, ["gate-held"]);
  click({ type: "take", itemId: "toggle" });
  click({ type: "use-on", featureId: "pull", itemId: "toggle" });
  move("shelter");
  assert.doesNotMatch(room().description, /empty ladder socket/u);
  move("rope", "gallery", "head");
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
  const { runtime, state } = run.session;
  const chain = runtime
    .projectRoom(state)
    .features.find((feature) => feature.id === "spare-chain");
  assert.match(chain.description, /If the loop is still hanging/u);
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    maw,
  ]);
  assert.deepEqual(replay.state, run.session.state);
});

test("turning back from the winch with no loot is an escape without XP", () => {
  const { click, move, operate, run } = expedition(maw, 1, {
    sheet: { ...testFighterAt(2), purse: 4000 },
  });
  move("shelter", "band", "catches");
  operate("Test the winch");
  move("band", "shelter", "road");
  click({ type: "leave", roomId: "road" });
  assert.equal(run.session.state.status, "escaped");
  assert.equal(run.session.state.endingId, "retreat");
  assert.equal(run.session.state.possessions.purse, 4000);
  assert.match(run.trace.turns.at(-1).card.text, /no new loot/u);
  assert.deepEqual(
    run.session.runtime.projectSettlement(run.session.state).xp,
    [],
  );
});

test("no detour, successful check or healing find is necessary for any class", () => {
  const seed = 2;
  const missing = scarceItemIds(maw, seed);
  assert.ok(missing.has("medic-potion") && missing.has("guard-potion"));
  for (const classId of ["fighter", "rogue", "cleric", "wizard"]) {
    const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
    const sheet = characterAtLevel(
      dice,
      2,
      undefined,
      false,
      undefined,
      classId,
    );
    const runtime = createFifthRuntime(
      maw,
      sheet,
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      seed,
    );
    const run = playAdventure(runtime, "avoid-optional", seed);
    assert.equal(run.outcome, "victory", classId);
    assert.deepEqual(run.roomIds, requiredPath(maw).roomIds, classId);
    assert.deepEqual(
      run.encounters.map(({ id }) => id),
      ["gaoler"],
      classId,
    );
    assert.equal(run.healing.potions, 0);
    assert.equal(run.settlement.possessions.purse, 7500);
    assert.deepEqual(
      run.settlement.finds.map(({ name, value }) => [name, value]),
      [["Gold tooth cap", 2500]],
    );
  }
});

test("a failed drop still permits an empty-handed victory via Upper Shelter and Ransom Road", async () => {
  const game = play(10);
  reachHead(game);
  const { click, move, run } = game;
  click({ type: "examine", targetId: "slit-sketch" });
  move("trough", "landing", "cistern", "bend", "gaol");
  click({
    type: "use-feature",
    featureId: "spare-chain",
    approach: "investigation",
    targetId: "keeper",
  });
  assert.equal(run.session.state.fightActions[0].band, "failure");
  for (const targetId of [
    "keeper",
    "keeper",
    "wolf",
    "wolf",
    "wolf",
    "wolf",
    "wolf",
  ]) {
    click({ type: "end-turn", actorId: "pc" });
    click({ type: "attack", actorId: "pc", targetId });
  }
  move("fang");
  click({ type: "examine", targetId: "mounting" });
  move(
    "gaol",
    "bend",
    "cistern",
    "landing",
    "trough",
    "head",
    "catches",
    "band",
    "shelter",
  );
  click({ type: "long-rest" });
  move("road");
  click({ type: "leave", roomId: "road" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    maw,
  ]);
  assert.equal(replay.state.status, "victory");
  assert.deepEqual(replay.state, run.session.state);
  const runtime = run.session.runtime;
  for (const feature of ["slit-sketch", "mounting"]) {
    assert.ok(runtime.discoveryMade(replay.state, feature));
  }
  const { xp, coin, finds } = runtime.projectSettlement(replay.state);
  assert.deepEqual(
    xp.map((award) => award.xp),
    [75, 600],
  );
  assert.deepEqual(coin, []);
  assert.deepEqual(finds, []);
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
