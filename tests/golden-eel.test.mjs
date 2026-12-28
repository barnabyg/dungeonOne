import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { readMapLayout } from "../dist/map-tool-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  earlierModules,
} from "../dist/balance-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import {
  loadFifthAdventure,
  findableValue,
  inDefaultCareer,
} from "../dist/adventure-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const wreck = await loadFifthAdventure("adventures/5e/golden-eel.json");
const play = (seed = 1) => expedition(wreck, seed, { sheet: testFighterAt(2) });
const view = (game) =>
  game.run.session.runtime.projectRoom(game.run.session.state);
function release({ operate }) {
  operate("Slide right");
  operate("Lower the probe");
  operate("Press the stud");
}
function descend(game) {
  game.move("keel", "rib", "lockers");
  release(game);
  game.move("hold", "run", "hammocks");
}

test("missing the first stamp still leaves enough to reach the chart chest and win empty-handed", async () => {
  const game = play();
  const { run, move, blocked, click, fight } = game;
  move("keel", "rib", "lockers");
  assert.match(
    view(game).description + " " + view(game).features[0].description,
    /CABIN.*upper left.*feet up.*beak left.*gong.*[Bb]andit/u,
  );
  blocked("hold");
  click({ type: "examine", targetId: "bank" });
  release(game);
  move("hold", "run", "hammocks");
  fight("cabin");
  move("chest", "cabin", "hammocks", "port");
  click({ type: "leave", roomId: "port" });
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    wreck,
  ]);
  assert.deepEqual(replay.state, run.session.state);
  assert.equal(replay.state.status, "victory");
  const { xp, finds, possessions } = run.session.runtime.projectSettlement(
    replay.state,
  );
  assert.deepEqual(
    xp.map((a) => a.xp),
    [50],
  );
  assert.deepEqual(finds, []);
  assert.equal(possessions.purse, 0);
});
test("freeing the deckhand opens the canvas crawl, and both detours pay even on an early return", () => {
  const game = play();
  const { run, move, click, recover, fight } = game;
  move("keel", "rib", "net");
  assert.match(
    view(game).exits.find((e) => e.id === "casks").description,
    /skid.*strap.*pearl/u,
  );
  assert.equal(view(game).creatures.length, 1);
  click({ type: "examine", targetId: "cleat" });
  assert.equal(view(game).creatures.length, 0);
  move("casks");
  recover("cap", "pearl-brooch");
  move("net", "rib", "lockers");
  release(game);
  move("hold", "hammocks");
  fight("stores");
  recover("quiver", "tin-arrows");
  move("hold", "run", "hammocks", "port");
  click({ type: "leave", roomId: "port" });
  const { xp, finds, possessions } = run.session.runtime.projectSettlement(
    run.session.state,
  );
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    xp.map((a) => a.xp),
    [50],
  );
  assert.deepEqual(
    finds.map((f) => f.value),
    [2500],
  );
  assert.equal(possessions.ammunition.arrows, 20);
});
test("the approved map carries the full island budget outside the career", async () => {
  const layout = async (file) =>
    readMapLayout(JSON.parse(await readFile(file, "utf8")));
  const approved = await layout("docs/golden-eel.sketch.json");
  const built = await layout("adventures/5e/golden-eel.json");
  const rooms = (map) => map.rooms.map((r) => ({ ...r, backdrop: undefined }));
  const passages = (map) =>
    map.passages.map((p) => ({ ...p, description: undefined }));
  assert.deepEqual(rooms(built), rooms(approved));
  assert.deepEqual(passages(built), passages(approved));
  assert.equal(inDefaultCareer(wreck), false);
  const later = {
    ...wreck,
    id: "later",
    recommendedLevels: { min: 3, max: 3 },
  };
  assert.deepEqual(earlierModules(later, [wreck, later]), []);
  assert.equal(findableValue(wreck), 10000);
});
test("even on Scarce with failed checks, each class can bring the compass and pay home", () => {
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
      wreck,
      sheet,
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      1,
    );
    const result = playAdventure(runtime, "avoid-optional", 1, {
      route: wreck.routes[0],
    });
    assert.equal(result.outcome, "victory", classId);
    assert.deepEqual(result.roomIds, [
      "mooring",
      "keel",
      "rib",
      "lockers",
      "hold",
      "run",
      "hammocks",
      "cabin",
      "chest",
      "port",
    ]);
    assert.equal(result.settlement.possessions.purse, 5000);
    assert.deepEqual(
      result.settlement.finds.map((f) => [f.name, f.value]),
      [["Gold compass", 2500]],
    );
    assert.deepEqual(
      result.settlement.xp.map((a) => a.xp),
      [50],
    );
  }
});

test("all three misses leave the probe usable and summon only one Bandit even after visiting the casks", () => {
  const game = play();
  const { move, operate, blocked, run, click, fight, actions } = game;
  move("keel", "rib", "net", "casks", "net", "rib", "lockers");
  const press = () => operate("Press the stud");
  operate("Lower the probe");
  press();
  assert.match(run.trace.turns.at(-1).card.text, /blind stud/u);
  blocked("hold");
  operate("Raise the probe");
  press();
  assert.match(run.trace.turns.at(-1).card.text, /Bandit/u);
  assert.match(view(game).features[0].description, /release turns with them/u);
  move("rib", "net");
  const warning = () =>
    view(game).exits.find((e) => e.id === "casks").description;
  assert.match(warning(), /Boots/u);
  move("casks");
  click({ type: "flee", destinationId: "net" });
  fight("casks");
  move("net", "rib", "lockers");
  operate("Slide right");
  press();
  assert.doesNotMatch(run.trace.turns.at(-1).card.text, /Bandit/u);
  blocked("hold");
  operate("Slide left");
  release(game);
  move("hold", "lockers");
  assert.ok(!actions().some((a) => a.action === "operate"));
  move("rib", "net");
  assert.doesNotMatch(warning(), /Boots/u);
});
test("fleeing the Wolf gives no access, and returning to win still requires reaching the chest", () => {
  const game = play();
  const { move, click, blocked, fight, run } = game;
  descend(game);
  move("cabin");
  blocked("chest");
  click({ type: "flee", destinationId: "hammocks" });
  click({ type: "long-rest" });
  fight("cabin");
  move("hammocks", "port");
  click({ type: "leave", roomId: "port" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime
      .projectSettlement(run.session.state)
      .xp.map((a) => a.xp),
    [50],
  );
});
test("the canvas needs the deckhand, and both ends of the stores warn of steel and allow flight", () => {
  const game = play();
  const { move, blocked, click } = game;
  move("keel", "rib", "lockers");
  release(game);
  move("hold");
  blocked("hammocks");
  for (const back of ["hold", "hammocks"]) {
    assert.match(
      view(game).exits.find((e) => e.id === "stores").description,
      /tin head.*steel/u,
    );
    move("stores");
    click({ type: "flee", destinationId: back });
    if (back === "hold") {
      move("run", "hammocks");
    }
  }
});

test("a search can make the skid safe, and a sneak past the Wolf still leaves the chest shut", () => {
  const game = play(3);
  const { move, click, run, blocked, actions } = game;
  move("keel", "rib", "net");
  click({ type: "search", roomId: "net", approach: "perception" });
  click({ type: "disarm", trapId: "skid", approach: "dexterity" });
  const hp = run.session.state.character.hp;
  move("casks", "net", "rib", "lockers");
  assert.equal(run.session.state.character.hp, hp);
  release(game);
  move("hold", "run", "hammocks");
  click({ type: "sneak", destinationId: "cabin" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  blocked("chest");
  move("hammocks", "port");
  click({ type: "leave", roomId: "port" });
  assert.equal(run.session.state.status, "escaped");
  assert.deepEqual(
    run.session.runtime.projectSettlement(run.session.state).xp,
    [],
  );
});
test("a missed skid can only roll once, and the ship can be left from the upper floor", () => {
  const game = play();
  const { move, run, click } = game;
  move("keel", "rib", "net");
  click({ type: "search", roomId: "net", approach: "perception" });
  click({ type: "disarm", trapId: "skid", approach: "dexterity" });
  assert.match(
    view(game).exits.find((e) => e.id === "casks").description,
    /open skid/u,
  );
  move("casks");
  assert.equal(run.session.state.character.hp, 17);
  move("net", "casks", "net", "rib", "keel");
  assert.equal(run.session.state.character.hp, 17);
  click({ type: "long-rest" });
  assert.equal(run.session.state.character.hp, 20);
  move("mooring");
  click({ type: "leave", roomId: "mooring" });
  assert.equal(run.session.state.status, "escaped");
});

test("diagonal aim is one reversible adjustment, rejecting duplicates and stale presses atomically", async () => {
  const { run, move, actions, click, blocked } = play();
  const { session } = run;
  const choice = (name) => {
    const view = actions().find(
      (a) => a.action === "operate" && a.target.name === name,
    );
    assert.ok(view, name);
    return session.runtime.actionOf(view);
  };
  const reject = (action) => {
    const before = structuredClone(session.state);
    assert.ok(run.click(action).result.rejection);
    assert.deepEqual(session.state, before);
  };
  move("keel", "rib", "lockers");
  const diagonal = choice("Move probe to Lower right");
  const attempt = choice("Press the stud");
  move("rib");
  reject(diagonal);
  move("lockers");
  const adjust = (action, revision, positions) => {
    const count = run.trace.turns.length;
    click(action);
    assert.equal(run.trace.turns.length, count + 1);
    assert.deepEqual(session.state.mechanisms, [
      { id: "bank", revision, positions, failed: false },
    ]);
    assert.ok(!session.state.flags.includes("gong"));
    blocked("hold");
  };
  adjust(diagonal, 1, [1, 1]);
  reject(diagonal);
  reject(attempt);
  const back = choice("Move probe to Upper left");
  reject({ ...back, positions: [0, 0] });
  adjust(back, 2, [0, 0]);
  reject(diagonal);
  adjust(choice("Move probe to Lower right"), 3, [1, 1]);
  click(choice("Press the stud"));
  reject(back);
  move("hold");
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    wreck,
  ]);
  assert.deepEqual(replay.state, session.state);
});

test("the chart guides the ferry even without Pip or the compass", () => {
  const game = play();
  const { move, click, run, recover, fight, actions } = game;
  click({ type: "talk", topicId: "light" });
  assert.match(run.trace.turns.at(-1).card.text, /tracing.*pine/u);
  move("keel", "rib", "lockers");
  release(game);
  move("hold", "run");
  click({ type: "examine", targetId: "scrapes" });
  assert.match(run.trace.turns.at(-1).card.text, /poles.*sling/u);
  move("hammocks", "port");
  assert.match(view(game).features[0].description, /bypasses/u);
  move("hammocks");
  fight("cabin");
  move("chest");
  recover("case", "tracing");
  move("cabin", "hammocks", "run", "hold", "lockers", "rib", "keel", "mooring");
  const ending = () =>
    actions().find((a) => a.action === "leave").leaving.ending.id;
  assert.equal(ending(), "victory");
  click({ type: "use-on", itemId: "tracing", featureId: "board" });
  assert.match(run.trace.turns.at(-1).card.text, /voices cheer/u);
  assert.equal(ending(), "rescue");
  click({ type: "leave", roomId: "mooring" });
  assert.equal(run.session.state.endingId, "rescue");
  assert.deepEqual(
    run.session.runtime.projectSettlement(run.session.state).finds,
    [],
  );
});

test("taking everything still uses the quick exit without guiding the ferry", () => {
  const runtime = createFifthRuntime(wreck, testFighterAt(2));
  for (const route of [undefined, ...wreck.routes]) {
    const run = playAdventure(runtime, "cautious", 1, { route });
    assert.equal(run.endingId, "victory");
    assert.ok(run.roomIds.includes("port"));
    assert.ok(!run.uses.includes("board:tracing"));
  }
});
