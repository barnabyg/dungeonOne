// Paired qualification of the altar, including depleted casters. Both policies
// arrive with the same resources. This script does not change the gate.
import assert from "node:assert/strict";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  GATE_CLASSES,
  DEFAULT_SEED_COUNT,
} from "../../dist/balance-5e.js";
import { createFifthRuntime } from "../../dist/runtime-5e.js";
import { testFighterAt } from "../../dist/test-fighter-5e.js";
import { measureGuardian } from "./measure-guardian.mjs";
import { expedition } from "./gold-expedition.mjs";
const cathedral = await loadFifthAdventure(
  "adventures/5e/drowned-cathedral.json",
);

function play(runtime, seed, depleted, approach) {
  return measureGuardian(runtime, seed, {
    room: "altar",
    target: "spider-foe",
    approach,
    depleted,
    route: cathedral.routes[0],
  });
}

const seeds = Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i);
for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const runtime = createFifthRuntime(
    cathedral,
    characterAtLevel(dice, 3, undefined, false, undefined, classId),
  );
  for (const depleted of ["cleric", "wizard"].includes(classId)
    ? [false, true]
    : [false]) {
    let baseline;
    for (const approach of [undefined, "athletics", "investigation"]) {
      const rows = seeds.map((seed) => play(runtime, seed, depleted, approach));
      baseline ??= rows;
      assert.deepEqual(
        rows.map((r) => r.first),
        baseline.map((r) => r.first),
      );
      const mean = (key) =>
        (rows.reduce((n, r) => n + r[key], 0) / rows.length).toFixed(2);
      const count = (group) =>
        group.filter((r) => r.won).length + "/" + group.length;
      console.log(
        classId,
        depleted ? "spent" : "fresh",
        approach ?? "ordinary",
        count(rows),
        count(rows.filter((r) => r.first === "pc")),
        count(rows.filter((r) => r.first !== "pc")),
        rows.filter((r, i) => r.won && !baseline[i].won).length,
        rows.filter((r, i) => !r.won && baseline[i].won).length,
        mean("hp"),
        mean("potions"),
        mean("used"),
      );
    }
  }
}
for (const knock of [false, true]) {
  let defeats = 0;
  for (const seed of seeds) {
    const { move, operate, fight, run } = expedition(cathedral, seed, {
      sheet: testFighterAt(3),
      allowDefeat: true,
    });
    move("shelter", "belfry");
    if (knock) {
      move("sluice");
      operate("Test the sluice");
      move("belfry");
    }
    move("diver");
    fight("chain");
    if (run.session.state.status !== "defeat") {
      fight("cache");
    }
    if (run.session.state.status === "defeat") {
      defeats++;
    }
  }
  console.log(knock ? "knock" : "quiet", defeats);
}
