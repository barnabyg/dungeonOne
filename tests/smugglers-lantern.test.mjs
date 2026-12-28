import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";
import { reports } from "../scripts/compare-preparation-5e.mjs";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";

const lantern = await loadFifthAdventure(
  "adventures/5e/smugglers-lantern.json",
);
const clockwise = "Turn shutter forward to chip top right, hole at top";
const cast = "Cast the shadow";

test("preparation counts the keeper when the Lantern opens a career before the Maw", async () => {
  const [report] = await reports([
    "--class",
    "fighter",
    "--seeds",
    "0",
    "adventures/5e/smugglers-lantern.json",
    "adventures/5e/iron-maw.json",
  ]);
  const [opening, maw] = report.stages;
  assert.equal(opening.career.B.victories, 1);
  assert.equal(maw.career.B.arrivals, 1);
  assert.equal(opening.guardian, "keeper-watch");
  assert.equal(opening.career.B.runs[0].guardianWin, true);
  assert.equal(opening.career.B.guardianWins, 1);
});

function climb(game) {
  game.move("beach", "boats", "flour", "gallery");
  game.operate(clockwise);
  game.operate(cast);
  game.move("wick", "bucket");
}

test("a corrected shadow releases the ladder, but only defeating the keeper opens the lamp", async () => {
  const { move, click, blocked, operate, fight, recover, run } = expedition(
    lantern,
    1,
  );
  move("beach", "boats", "flour", "gallery");
  click({ type: "examine", targetId: "study" });
  operate(cast);
  assert.match(run.trace.turns.at(-1).card.text, /outside the ring/u);
  blocked("wick");
  operate(clockwise);
  operate(cast);
  move("wick", "gallery", "wick", "bucket");
  fight("keeper");
  assert.deepEqual(run.session.state.flags, ["aligned", "keeper-beaten"]);
  move("lens");
  recover("clips", "lantern-lens");
  recover("drawer", "wages");
  move("keeper", "bucket", "wick", "bluff");
  click({ type: "leave", roomId: "bluff" });
  const { state, runtime } = run.session;
  assert.equal(state.status, "victory");
  const reward = runtime.projectSettlement(state);
  assert.deepEqual(
    reward.xp.map((a) => a.xp),
    [25, 300],
  );
  assert.deepEqual(
    reward.finds.map((a) => a.value),
    [2500],
  );
  assert.equal(reward.possessions.purse, 5000);
  const replay = await replayFifthTrace(JSON.parse(JSON.stringify(run.trace)), [
    lantern,
  ]);
  assert.deepEqual(replay.state, state);
});

test("a sailor’s sketch reveals the locker after a failed search, without needing another roll", () => {
  const { move, click, recover, run, actions } = expedition(lantern, 0);
  move("beach", "boats", "locker");
  click({ type: "examine", targetId: "seam", approach: "investigation" });
  const found = () =>
    run.session.runtime.discoveryMade(run.session.state, "seam");
  assert.equal(found(), false);
  move("line");
  assert.ok(actions().some((v) => v.action === "talk"));
  click({ type: "examine", targetId: "snag" });
  assert.ok(!actions().some((v) => v.action === "talk"));
  move("locker");
  recover("seam", "lantern-turquoise");
  assert.ok(found());
  move("line", "beach", "jetty");
  click({ type: "leave", roomId: "jetty" });
  const { state, runtime } = run.session;
  assert.equal(state.status, "escaped");
  assert.deepEqual(
    runtime.projectSettlement(state).finds.map((f) => f.value),
    [1000],
  );
});

test("the sagging rung remains visible after a missed search and breaks only once", () => {
  const { move, click, run, recover } = expedition(lantern, 0);
  move("beach", "boats", "flour", "rung");
  click({ type: "search", roomId: "rung", approach: "perception" });
  assert.match(run.trace.turns.at(-1).card.text, /no traps/u);
  assert.match(
    run.session.runtime
      .projectRoom(run.session.state)
      .exits.find((e) => e.id === "lookout").description,
    /splinters/u,
  );
  move("lookout");
  recover("glass", "lantern-quartz");
  move("rung", "lookout");
  assert.equal(
    run.trace.turns.filter((t) => /rung breaks/u.test(t.card.text)).length,
    1,
  );
});

test("either end of the store warns of the dog and the purse until the dog is beaten", () => {
  const { move, fight, recover, run, click } = expedition(lantern, 1);
  const description = () =>
    run.session.runtime
      .projectRoom(run.session.state)
      .exits.find((e) => e.id === "stores").description;
  move("beach", "boats", "flour");
  assert.match(description(), /purse.*growl/su);
  move("gallery");
  assert.match(description(), /purse.*growl/su);
  fight("stores");
  recover("sack", "silver");
  move("flour");
  assert.doesNotMatch(description(), /growl/u);
  move("boats", "beach", "jetty");
  click({ type: "leave", roomId: "jetty" });
  const { state, runtime } = run.session;
  assert.equal(state.status, "escaped");
  assert.equal(runtime.projectSettlement(state).possessions.purse, 500);
});

test("inspect all four drawings on foot, from the spare shutter to the copper plaque", () => {
  const { move, click, run, fight, operate } = expedition(lantern, 1);
  const study = (targetId) => {
    click({ type: "examine", targetId });
    assert.ok(run.session.runtime.discoveryMade(run.session.state, targetId));
  };
  move("beach", "boats");
  study("sample");
  move("flour");
  study("tracks");
  move("gallery");
  study("study");
  operate(clockwise);
  operate(cast);
  move("wick", "bucket");
  fight("keeper");
  move("lens");
  study("ruby");
});

test("the checked map keeps an open arch and a certain route even without supplies or successful checks", async () => {
  const layout = async (path) =>
    readMapLayout(JSON.parse(await readFile(path, "utf8")));
  const approved = await layout("docs/smugglers-lantern.sketch.json");
  const actual = await layout("adventures/5e/smugglers-lantern.json");
  const rooms = (m) => m.rooms.map((r) => ({ ...r, backdrop: undefined }));
  const passages = (m) =>
    m.passages.map((p) => ({ ...p, description: undefined }));
  assert.deepEqual(rooms(actual), rooms(approved));
  assert.deepEqual(passages(actual), passages(approved));
  const path = requiredPath(lantern);
  assert.deepEqual(path.departure, { flag: "dark", planned: true });
  assert.equal(
    path.roomIds.join(" "),
    "jetty beach boats flour gallery wick bucket keeper lens bluff",
  );
  const seed = 8;
  assert.deepEqual(scarceItemIds(lantern, seed), new Set(["rose", "pink"]));
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
    const runtime = createFifthRuntime(
      lantern,
      characterAtLevel(dice, 1, undefined, false, undefined, classId),
      { checks: "always-fail" },
      { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
      seed,
    );
    const run = playAdventure(runtime, "avoid-optional", seed);
    assert.equal(run.outcome, "victory", classId);
    assert.deepEqual(run.roomIds, path.roomIds);
    assert.equal(run.healing.potions, 0);
    assert.deepEqual(
      run.settlement.xp.map((a) => a.id),
      [
        "smugglers-lantern/encounter/keeper-watch",
        "smugglers-lantern/ending/victory",
      ],
    );
  }
});

test("sneaking past either guard leaves it on watch and cannot win the lens", () => {
  const game = expedition(lantern, 5);
  const { move, click, actions, blocked, operate, run } = game;
  move("beach", "boats", "flour");
  click({ type: "sneak", destinationId: "stores" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  move("gallery");
  assert.match(
    run.session.runtime
      .projectRoom(run.session.state)
      .exits.find((e) => e.id === "stores").description,
    /growl/u,
  );
  operate(clockwise);
  operate(cast);
  move("wick", "bucket");
  click({ type: "sneak", destinationId: "keeper" });
  assert.ok(actions().some((v) => v.action === "ambush"));
  blocked("lens");
});

test("a disarmed rung, sailor’s gift and guarded pay add 25 gp to a thorough voyage", () => {
  const game = expedition(lantern, 5);
  const { move, click, recover, fight, operate, run } = game;
  move("beach", "line");
  click({ type: "examine", targetId: "snag" });
  move("locker");
  recover("seam", "lantern-turquoise");
  move("boats", "flour", "rung");
  click({ type: "search", roomId: "rung", approach: "investigation" });
  click({ type: "disarm", trapId: "split", approach: "dexterity" });
  move("lookout");
  recover("glass", "lantern-quartz");
  move("rung", "flour");
  assert.equal(run.session.state.character.hp, 12);
  fight("stores");
  recover("sack", "silver");
  move("gallery");
  operate(clockwise);
  operate(cast);
  move("wick", "bucket");
  fight("keeper");
  move("lens");
  recover("clips", "lantern-lens");
  recover("drawer", "wages");
  move("keeper", "bucket", "wick", "bluff");
  click({ type: "leave", roomId: "bluff" });
  const { state, runtime } = run.session;
  const reward = runtime.projectSettlement(state);
  assert.equal(state.status, "victory");
  assert.equal(reward.possessions.purse, 5500);
  assert.deepEqual(
    reward.finds.map((f) => f.value).sort((a, b) => a - b),
    [1000, 1000, 2500],
  );
  assert.equal(
    reward.xp.reduce((n, a) => n + a.xp, 0),
    350,
  );
});

for (const [seed, band, hp] of [
  [0, "failure", 11],
  [1, "success", 5],
]) {
  test(
    "flight preserves wounds and leaves the bucket spent after " + band,
    () => {
      const game = expedition(lantern, seed);
      const { move, click, run, actions, blocked } = game;
      climb(game);
      move("keeper");
      click({
        type: "use-feature",
        featureId: "swing",
        approach: "investigation",
        targetId: "keeper-foe",
      });
      click({ type: "end-turn", actorId: "pc" });
      assert.equal(run.session.state.fightActions[0].band, band);
      assert.ok(
        !actions().some((v) => v.action === "flee" && v.target.id === "lens"),
      );
      click({ type: "flee", destinationId: "bucket" });
      assert.match(run.trace.turns.at(-1).card.text, /attack on you/u);
      assert.deepEqual(run.session.state.flags, ["aligned"]);
      move("wick");
      click({ type: "long-rest" });
      move("bucket", "keeper");
      blocked("lens");
      assert.equal(
        run.session.state.encounter.combatants.find(
          (c) => c.id === "keeper-foe",
        ).hp,
        hp,
      );
      assert.ok(!actions().some((v) => v.action === "use-feature"));
      for (
        let turn = 0;
        turn < 40 && !run.session.state.flags.includes("keeper-beaten");
        turn++
      ) {
        const choices = actions();
        const next =
          choices.find((v) => v.action === "attack") ??
          choices.find((v) => v.action === "end-turn");
        click(run.session.runtime.actionOf(next));
      }
      move("lens");
      assert.ok(run.session.state.flags.includes("dark"));
    },
  );
}

test("a keeper victory alone means escape and entering the lantern earns victory even empty-handed", () => {
  for (const snuff of [false, true]) {
    const game = expedition(lantern, 1);
    const { move, click, run, fight } = game;
    climb(game);
    fight("keeper");
    if (snuff) {
      move("lens", "keeper");
    }
    move("bucket", "wick", "gallery", "flour", "boats");
    const hull = run.session.runtime
      .projectRoom(run.session.state)
      .features.find((f) => f.id === "beam-mark");
    assert.equal(hull.description.includes("light is gone"), snuff);
    move("beach", "jetty");
    click({ type: "leave", roomId: "jetty" });
    const { state, runtime } = run.session;
    assert.equal(state.status, snuff ? "victory" : "escaped");
    const reward = runtime.projectSettlement(state);
    assert.deepEqual(reward.finds, []);
    assert.deepEqual(
      reward.xp.map((a) => a.xp),
      snuff ? [25, 300] : [25],
    );
  }
});
test("each wrong rotation explains the mismatch, remains reversible and never calls a guard", () => {
  const game = expedition(lantern, 1);
  const { operate, move, run, blocked, actions } = game;
  move("beach", "boats", "flour", "gallery");
  for (const choice of [
    "Turn shutter back to chip bottom left, hole at bottom",
    "Turn shutter back to chip bottom right, hole at right",
  ]) {
    operate(choice);
    operate(cast);
    assert.match(
      run.trace.turns.at(-1).card.text,
      /outside the ring.*triangle of light/u,
    );
    blocked("wick");
    move("flour", "gallery");
  }
  operate("Turn shutter back to chip top right, hole at top");
  operate(cast);
  assert.ok(!actions().some((v) => v.action === "operate"));
  move("wick", "gallery", "wick", "bluff");
  assert.deepEqual(run.session.state.flags, ["aligned"]);
});

test("the mastiff can be left on watch by fleeing towards either entrance", () => {
  for (const destinationId of ["flour", "gallery"]) {
    const { move, click, run } = expedition(lantern, 1);
    move("beach", "boats", "flour", "stores");
    click({ type: "flee", destinationId });
    assert.match(
      run.session.runtime
        .projectRoom(run.session.state)
        .exits.find((e) => e.id === "stores").description,
      /growl/u,
    );
    move("stores");
    assert.equal(run.session.state.encounter.outcome, "ongoing");
  }
});

for (const cut of [true, false]) {
  test(
    cut
      ? "the pulley avoids the rung but costs the warning"
      : "a saved line warns the mail boat without the ruby",
    () => {
      const { move, click, run, recover, blocked, operate, fight, actions } =
        expedition(lantern, 1);
      move("beach", "line");
      recover("snag", "pilot-line");
      move("locker", "boats");
      click({ type: "examine", targetId: "sights" });
      assert.match(
        run.trace.turns.at(-1).card.text,
        /Two short flashes.*long/u,
      );
      move("flour");
      blocked("lookout");
      const use = (featureId) =>
        click({ type: "use-on", itemId: "pilot-line", featureId });
      if (cut) {
        use("pulley");
        move("lookout", "flour");
      }
      move("gallery");
      operate(clockwise);
      operate(cast);
      move("wick", "bucket");
      click({ type: "examine", targetId: "scuffs" });
      assert.match(run.trace.turns.at(-1).card.text, /knees.*drain/u);
      fight("keeper");
      move("lens");
      assert.equal(
        actions().some((a) => a.action === "use-on"),
        !cut,
      );
      if (!cut) {
        use("hood");
        assert.match(run.trace.turns.at(-1).card.text, /skipper answers/u);
      }
      move(
        "keeper",
        "bucket",
        "wick",
        "gallery",
        "flour",
        "gallery",
        "wick",
        "bluff",
      );
      click({ type: "leave", roomId: "bluff" });
      assert.equal(run.session.state.endingId, cut ? "victory" : "warning");
      assert.deepEqual(
        run.session.runtime
          .projectSettlement(run.session.state)
          .xp.map((a) => a.xp),
        [25, 300],
      );
    },
  );
}

test("using everything spends the pilot line on the pulley before reaching the hood", () => {
  const runtime = createFifthRuntime(lantern, testFighterAt(1));
  for (const route of [undefined, ...lantern.routes]) {
    const run = playAdventure(runtime, "cautious", 1, { route });
    assert.equal(run.endingId, "victory");
    assert.ok(run.uses.includes("pulley:pilot-line"));
  }
});
