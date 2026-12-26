// Paired qualification of the moulding ram, including depleted casters. Both policies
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
const furnace = await loadFifthAdventure("adventures/5e/last-furnace.json");

function play(runtime, seed, depleted, approach) {
  return measureGuardian(runtime, seed, {
    room: "watch",
    target: "captain",
    approach,
    depleted,
    route: furnace.routes[0],
  });
}

const seeds = Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i);
for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const runtime = createFifthRuntime(
    furnace,
    characterAtLevel(dice, 5, undefined, false, undefined, classId),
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
        mean("attacks"),
        mean("aims"),
        mean("third"),
      );
    }
  }
}

// Compare trap and whistle costs, then the optional bridge. Ada attacks with
// her original mace, forgoing all healing so exposure is directly visible.
for (const choice of ["silent", "once", "twice", "fight", "sneak"]) {
  const counts = { unhurt: 0, wounded: 0, defeated: 0, noticed: 0 };
  const sheet = testFighterAt(5);
  for (const seed of seeds) {
    const { run, move, operate, fight, click, actions } = expedition(
      furnace,
      seed,
      { sheet, allowDefeat: true },
    );
    move("ash", "runner", "pour");
    if (choice === "sneak" || choice === "fight") {
      operate("Slide left");
      operate("Fit the fork");
      operate("Test a bead");
      move("stair", "bank");
      if (choice === "fight") {
        fight("span");
      } else {
        click({ type: "sneak", destinationId: "span" });
        if (!actions().some((v) => v.action === "ambush")) {
          counts.noticed++;
          continue;
        }
        move("shelter");
      }
    } else {
      if (choice !== "silent") {
        operate("Slide right");
        operate("Test a bead");
      }
      if (choice === "twice") {
        operate("Test a bead");
      }
      move("cradle");
      fight("gold");
    }
    const { status, character } = run.session.state;
    if (status === "defeat") {
      counts.defeated++;
    } else if (character.hp < sheet.hp) {
      counts.wounded++;
    } else {
      counts.unhurt++;
    }
  }
  console.log(choice, counts);
}
