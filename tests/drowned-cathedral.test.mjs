import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readMapLayout } from "../dist/map-tool-5e.js";
import {
  requiredPath,
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  GATE_CLASSES,
} from "../dist/balance-5e.js";
import { createFifthRuntime, scarceItemIds } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const cathedral = await loadFifthAdventure(
  "adventures/5e/drowned-cathedral.json",
);
const start = (seed = 1) =>
  expedition(cathedral, seed, { sheet: testFighterAt(3) });
function drain({ operate }) {
  operate("Lower the port");
  operate("Move stop to nave");
  operate("Test the sluice");
}
test("read both tide drawings, drain the nave and take the clapper out by boat", async () => {
  const game = start();
  const { run, move, click, blocked, fight, recover } = game;
  move("shelter", "belfry");
  click({ type: "examine", targetId: "section" });
  move("sluice");
  blocked("stair");
  click({ type: "examine", targetId: "sluice-plate" });
  drain(game);
  move("stair", "choir", "stalls", "crossing", "vestry");
  recover("case", "war-wand");
  move("lights");
  fight("altar");
  assert.deepEqual(run.session.state.flags, ["drained", "spider-beaten"]);
  move("bell");
  recover("pin", "clapper");
  recover("box", "offerings");
  recover("votive", "amber");
  move("altar", "lights", "vestry", "boathouse");
  click({ type: "leave", roomId: "boathouse" });
  const { state, runtime } = run.session;
  assert.equal(state.status, "victory");
  const reward = runtime.projectSettlement(state);
  // The mother flees wounded on this seed, awarding half her 50 XP.
  assert.deepEqual(
    state.fledOpponents.map((o) => o.opponentId),
    ["spider-foe"],
  );
  assert.deepEqual(
    reward.xp.map((a) => a.xp),
    [45, 1800],
  );
  assert.deepEqual(
    reward.finds.map((a) => a.value).sort((a, b) => a - b),
    [2500, 10000],
  );
  assert.equal(reward.possessions.purse, 35000);
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    cathedral,
  ]);
  assert.deepEqual(replay.state, state);
});

test("the direct descent bypasses the cage, font and loft on the approved map", async () => {
  const map = async (path) =>
    readMapLayout(JSON.parse(await readFile(path, "utf8")));
  const approved = await map("docs/drowned-cathedral.sketch.json");
  const actual = await map("adventures/5e/drowned-cathedral.json");
  const rooms = (m) => m.rooms.map((r) => ({ ...r, backdrop: undefined }));
  const passages = (m) =>
    m.passages.map((p) => ({ ...p, description: undefined }));
  assert.deepEqual(rooms(actual), rooms(approved));
  assert.deepEqual(passages(actual), passages(approved));
  const direct = requiredPath(cathedral);
  assert.deepEqual(direct.departure, { flag: "bell-reached", planned: true });
  assert.equal(
    direct.roomIds.join(" "),
    "causeway shelter belfry sluice stair choir stalls crossing vestry lights altar bell boathouse",
  );
});
test("a missed seam still yields to the diver’s directions after a second crossing", () => {
  const { move, click, run, fight, recover } = start(1);
  move("shelter", "belfry", "diver", "chain");
  fight("cache");
  click({ type: "examine", targetId: "seam", approach: "investigation" });
  assert.equal(
    run.session.runtime.discoveryMade(run.session.state, "seam"),
    false,
  );
  move("chain", "diver");
  click({ type: "examine", targetId: "hose" });
  move("chain", "cache");
  recover("seam", "badge");
  assert.equal(
    run.session.runtime.discoveryMade(run.session.state, "seam"),
    true,
  );
});
test("the diver, the candle hoop and Nell’s story are free illustrated discoveries", () => {
  const game = start();
  const { move, click, run, fight } = game;
  const open = (targetId) => {
    click({ type: "examine", targetId });
    assert.ok(run.session.runtime.discoveryMade(run.session.state, targetId));
  };
  move("shelter", "belfry", "diver");
  open("slate");
  move("belfry", "sluice");
  drain(game);
  move("stair", "choir", "stalls", "crossing", "vestry");
  open("chandelier");
  move("lights");
  fight("altar");
  move("bell");
  open("dedication");
});

test("all four classes can reach the bell when checks fail and both bottles and the sword are missing", () => {
  const seed = 32;
  assert.deepEqual(
    scarceItemIds(cathedral, seed),
    new Set(["loft-sword", "chest-red", "pouch-red"]),
  );
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
    const runtime = createFifthRuntime(
      cathedral,
      characterAtLevel(dice, 3, undefined, false, undefined, classId),
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      seed,
    );
    const run = playAdventure(runtime, "avoid-optional", seed);
    assert.equal(run.outcome, "victory", classId);
    assert.deepEqual(run.roomIds, requiredPath(cathedral).roomIds);
    assert.deepEqual(
      run.settlement.xp.map((a) => a.id),
      [
        "drowned-cathedral/encounter/spider",
        "drowned-cathedral/ending/victory",
      ],
    );
    assert.equal(run.healing.potions, 0);
  }
});

for (const early of [true, false]) {
  test(
    "the knock summons one sentry " +
      (early ? "before" : "after") +
      " the first cage crossing",
    () => {
      const game = start(early ? 1 : 0);
      const { move, click, fight, operate, run } = game;
      move("shelter", "belfry");
      if (!early) {
        move("diver", "chain");
        fight("cache");
        move("chain", "diver", "belfry");
      }
      move("sluice");
      operate("Test the sluice");
      assert.match(run.trace.turns.at(-1).card.text, /calls a drowned sentry/u);
      operate("Lower the port");
      operate("Test the sluice");
      assert.doesNotMatch(
        run.trace.turns.at(-1).card.text,
        /calls a drowned sentry/u,
      );
      operate("Raise the port");
      move("belfry", "diver");
      const here = () => run.session.runtime.projectRoom(run.session.state);
      assert.match(
        here().exits.find((e) => e.id === "chain").description,
        /Wet claws/u,
      );
      fight("chain");
      fight("cache");
      move("chain", "diver");
      assert.doesNotMatch(
        here().exits.find((e) => e.id === "chain").description,
        /Wet claws/u,
      );
      move("belfry", "sluice");
      operate("Move stop to nave");
      operate("Test the sluice");
      assert.match(run.trace.turns.at(-1).card.text, /only air whistles/u);
      operate("Move stop to sea");
      drain(game);
      move("stair", "sluice", "belfry", "shelter", "causeway");
      click({ type: "leave", roomId: "causeway" });
      assert.equal(run.session.state.status, "escaped");
      const awards = run.session.runtime.projectSettlement(
        run.session.state,
      ).xp;
      assert.deepEqual(
        awards.map((a) => a.xp).sort((a, b) => a - b),
        [50, 200],
      );
    },
  );
}

test("the fourth link can be secured or break once when the search misses", () => {
  for (const clear of [true, false]) {
    const { move, fight, click, run } = start(clear ? 5 : 0);
    move("shelter", "belfry", "diver", "chain");
    click({ type: "search", roomId: "chain", approach: "perception" });
    if (clear) {
      click({ type: "disarm", trapId: "crack", approach: "dexterity" });
    } else {
      assert.match(run.trace.turns.at(-1).card.text, /no traps/u);
      const { state, runtime } = run.session;
      assert.match(
        runtime.projectRoom(state).exits.find((e) => e.id === "cache")
          .description,
        /fourth link/u,
      );
    }
    fight("cache");
    move("chain", "cache");
    assert.equal(
      run.trace.turns.filter((t) => /fourth link breaks/u.test(t.card.text))
        .length,
      clear ? 0 : 1,
    );
  }
});
function aisle(game) {
  game.move("shelter", "belfry", "sluice");
  drain(game);
  game.move("stair", "choir", "stalls", "crossing", "vestry", "lights");
}
test("neither slipping in nor defeating the brood alone earns victory", () => {
  const game = start();
  const { move, blocked, click, actions } = game;
  aisle(game);
  click({ type: "sneak", destinationId: "altar" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  blocked("bell");
  move("lights");
  const direct = start();
  aisle(direct);
  direct.fight("altar");
  direct.move("lights", "vestry", "boathouse");
  direct.click({ type: "leave", roomId: "boathouse" });
  const { state, runtime } = direct.run.session;
  assert.equal(state.status, "escaped");
  assert.deepEqual(
    runtime.projectSettlement(state).xp.map((a) => a.xp),
    [45],
  );
});

test("after a glancing blow and flight the release stays spent and the gate stays shut until victory", async () => {
  const game = start(2);
  const { move, click, blocked, actions, run } = game;
  aisle(game);
  move("altar");
  click({
    type: "use-feature",
    featureId: "release",
    approach: "investigation",
    targetId: "spider-foe",
  });
  click({ type: "end-turn", actorId: "pc" });
  assert.equal(run.session.state.fightActions[0].band, "failure");
  assert.ok(
    !actions().some((v) => v.action === "flee" && v.target.id === "bell"),
  );
  click({ type: "flee", destinationId: "lights" });
  assert.ok(!run.session.state.flags.includes("spider-beaten"));
  move("vestry");
  click({ type: "long-rest" });
  move("lights", "altar");
  assert.equal(
    run.session.state.encounter.combatants.find((c) => c.id === "spider-foe")
      .hp,
    6,
  );
  blocked("bell");
  assert.ok(!actions().some((v) => v.action === "use-feature"));
  for (let i = 0; i < 40; i++) {
    const next =
      actions().find((v) => v.action === "attack") ??
      actions().find((v) => v.action === "end-turn");
    if (!next) {
      break;
    }
    click(run.session.runtime.actionOf(next));
  }
  move(
    "bell",
    "altar",
    "lights",
    "vestry",
    "crossing",
    "stalls",
    "choir",
    "stair",
    "sluice",
    "belfry",
    "shelter",
    "causeway",
  );
  click({ type: "leave", roomId: "causeway" });
  const { state, runtime } = run.session;
  assert.equal(state.status, "victory");
  assert.deepEqual(runtime.projectSettlement(state).finds, []);
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    cathedral,
  ]);
  assert.deepEqual(replay.state, state);
});

test("the diver’s help, the guarded font and the loft ladder buy a second route and 225 gp", () => {
  const game = start(8);
  const { move, click, fight, blocked, recover, run } = game;
  move("shelter");
  blocked("hatch");
  move("belfry", "diver");
  click({ type: "examine", targetId: "hose" });
  assert.ok(!game.actions().some((a) => a.action === "talk"));
  move("chain");
  fight("cache");
  recover("cage", "pearl");
  recover("seam", "badge");
  move("chain", "diver", "belfry", "shelter");
  click({ type: "long-rest" });
  move("belfry", "sluice");
  drain(game);
  move("stair", "choir");
  fight("font");
  recover("bowl", "garnet");
  move("crossing", "pipes");
  fight("loft");
  recover("scabbard", "loft-sword");
  move("hatch", "shelter", "hatch", "loft", "pipes", "crossing", "vestry");
  click({ type: "long-rest" });
  move("lights");
  fight("altar");
  move("bell", "altar", "lights", "vestry", "boathouse");
  click({ type: "leave", roomId: "boathouse" });
  const { state, runtime } = run.session;
  assert.equal(state.status, "victory");
  const settlement = runtime.projectSettlement(state);
  assert.equal(
    settlement.finds.reduce((n, f) => n + f.value, 0),
    22500,
  );
  assert.equal(
    settlement.xp.reduce((n, a) => n + a.xp, 0),
    2220,
  );
});
