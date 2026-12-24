import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  BELL_TWICE,
  loadBuiltInFifthAdventures,
  findableValue,
} from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  GATE_CLASSES,
  GATE_STYLE,
  percentileCharacters,
  playAdventure,
  WEAKEST_PERCENTILE,
  XP_STYLE,
} from "../dist/balance-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { journalView } from "../dist/journal-5e.js";
import { objectiveView } from "../dist/objectives-5e.js";
import { journey, firstJourney } from "./fixtures/module-journey.mjs";
const adventure = (await loadBuiltInFifthAdventures()).find(
  (a) => a.id === BELL_TWICE,
);
const [{ sheet }] = JSON.parse(
  await readFile(
    new URL("./fixtures/libraries/level-2-ada.json", import.meta.url),
    "utf8",
  ),
).characters;
const [home, lookout, steps, winch, pier, gap, anchor, wreck] =
  adventure.rooms.map((r) => ["move", r.id]);
const leave = ["leave", "ferry-landing"];
const cut = ["use", "cleat", "knife"];
const tools = [
  winch,
  ["examine", "locker"],
  ["take", "knife"],
  ["take", "mallet"],
];
const answer = ["use", "reply", "mallet"];
const cable = [
  ["examine", "line"],
  ["take", "cable"],
];
const tow = ["use", "tow", "cable"];
const cross = [gap, ["examine", "crossing", "athletics"], anchor];
const restore = ["use", "socket", "cable"];
const play = (route) => ({ adventure, ...journey(adventure, sheet, 0, route) });
const ids = (route) => journalView(play(route)).map((entry) => entry.id);
test("island clues distinguish the two signals and survive either approach without a conversation", () => {
  assert.deepEqual(ids([]), []);
  assert.deepEqual(ids([steps]), []);
  assert.deepEqual(ids([lookout]), []);
  assert.deepEqual(ids([lookout, ["examine", "signal-board"]]), ["warning"]);
  assert.deepEqual(ids([lookout, ["talk", "warning"]]), ["warning"]);
  assert.deepEqual(ids([["talk", "bearing"]]), ["drift"]);
  assert.deepEqual(ids([steps, ["examine", "tide-marks"]]), ["drift"]);
  for (const route of [
    [lookout, winch],
    [steps, winch],
    [steps, winch, lookout, winch],
    [lookout, ["examine", "signal-board"], home, ["talk", "bearing"]],
  ]) {
    assert.deepEqual(ids(route), ["drift", "warning"]);
  }
});
test("only a commitment stops the false signal, locks both other choices and earns the matching departure", () => {
  for (const via of [steps, lookout]) {
    const start = [via, ...tools];
    const ready = [...start, pier, ...cable];
    assert.throws(() => play([...ready, tow]), /use tow/u);
    assert.throws(() => play([...ready, ...cross, restore]), /use socket/u);
    ready.push(answer);
    assert.deepEqual(objectiveView(play(ready)).completed, []);
    for (const [choice, back, id] of [
      [[cut], [], "cut-end"],
      [[pier, ...cable, answer, tow], [winch], "towed-end"],
      [
        [pier, answer, ...cable, ...cross, restore],
        [gap, pier, winch],
        "restored-end",
      ],
    ]) {
      const route = [...start, ...choice, ...back];
      const atWinch = play(route);
      assert.deepEqual(objectiveView(atWinch), {
        status: "met",
        completed: ["False signal stopped"],
        total: 1,
      });
      assert.deepEqual(ids(route), ["drift", "warning"]);
      assert.throws(() => play([...route, cut]), /use cleat/u);
      assert.throws(() => play([...route, pier, answer]), /use reply/u);
      if (id !== "cut-end") {
        assert.throws(() => play([...route, pier, tow]), /use tow/u);
        assert.throws(
          () =>
            play([
              ...route,
              pier,
              ...(id === "towed-end" ? cross : [gap, anchor]),
              restore,
            ]),
          /use socket/u,
        );
      }
      const { runtime, state } = play([
        ...route,
        via,
        home,
        ["talk", "report-" + id.split("-")[0]],
        leave,
      ]);
      assert.equal(state.endingId, id);
      assert.deepEqual(runtime.projectSettlement(state).xp, []);
    }
  }
  assert.equal(play([leave]).state.endingId, "out-of-fog");
});
test("a fall opens the causeway for the return, the optional hold can kill and its pay is finite", () => {
  const route = [steps, ...tools, pier, answer, ...cable];
  const slipped = firstJourney(
    adventure,
    sheet,
    [...route, ...cross, restore, gap, pier, winch, steps, home, leave],
    (s) => s.checks.some((c) => c.band === "failure-by-5"),
  );
  assert.equal(slipped.state.endingId, "restored-end");
  assert.ok(slipped.state.character.hp < play(route).state.character.hp);
  assert.equal(findableValue(adventure), 8000);
  const risk = [...route, wreck];
  assert.ok(
    firstJourney(adventure, sheet, risk, (s) => s.endingId === "drowned"),
  );
  const collect = [
    ...risk,
    ["examine", "salvage"],
    ["take", "wreck-pay"],
    ["take", "brooch"],
    pier,
    winch,
    steps,
    home,
    leave,
  ];
  const { state, runtime, seed } = firstJourney(
    adventure,
    sheet,
    collect,
    (s) => s.endingId === "other-loot",
  );
  const settlement = runtime.projectSettlement(state);
  assert.equal(settlement.coin[0].copper, 5500);
  assert.equal(settlement.finds[0].value, 2500);
  const repeat = journey(
    adventure,
    {
      ...sheet,
      finds: ["wreck-pay", "brooch"].map((id) => BELL_TWICE + "/" + id),
    },
    seed,
    [...risk, ["examine", "salvage"]],
  );
  assert.deepEqual(repeat.runtime.projectRoom(repeat.state).items, []);
});
test("the island clicker cuts the bell or falls, never rescues by accident", () => {
  let cuts = 0;
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({
      classId,
      percentiles: [WEAKEST_PERCENTILE],
    });
    const build = characterAtLevel(
      dice,
      2,
      undefined,
      false,
      undefined,
      classId,
    );
    for (const style of [GATE_STYLE, XP_STYLE]) {
      for (let seed = 0; seed < 50; seed++) {
        const run = playAdventure(
          createFifthRuntime(adventure, build),
          style,
          seed,
        );
        assert.ok(
          ["cut-end", "drowned"].includes(run.endingId),
          JSON.stringify({ classId, style, seed, ending: run.endingId }),
        );
        if (run.endingId === "cut-end") {
          cuts++;
        }
      }
    }
  }
  assert.ok(cuts > 0);
});
