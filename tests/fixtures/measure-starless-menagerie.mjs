// Paired qualification of the practice star, including depleted casters. Both policies
// arrive with the same resources. This script does not change the gate.
import assert from "node:assert/strict";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  GATE_CLASSES,
  DEFAULT_SEED_COUNT,
} from "../../dist/balance-5e.js";
import { createFifthRuntime } from "../../dist/runtime-5e.js";
import { testFighterAt } from "../../dist/test-fighter-5e.js";
import { expedition } from "./gold-expedition.mjs";
const menagerie = await loadFifthAdventure(
  "adventures/5e/starless-menagerie.json",
);

function play(runtime, seed, depleted, approach, target, wearCoat) {
  let first, remaining;
  let attacks = 0,
    aims = 0,
    third = 0;
  const trial = {
    ...runtime,
    projectActions(...args) {
      return runtime.projectActions(...args).filter((view) => {
        if (view.action !== "use-feature") {
          return true;
        }
        const action = runtime.actionOf(view);
        return action.targetId === target && action.approach === approach;
      });
    },
    handleAction(state, action, random) {
      const entering =
        action.type === "move" && action.destinationId === "den" && !first;
      if (entering && depleted) {
        const featureUses = {
          ...state.character.featureUses,
          "spell-slots-1": 0,
          "spell-slots-2": 0,
          "spell-slots-3": 0,
        };
        state = { ...state, character: { ...state.character, featureUses } };
      }
      if (first && !remaining) {
        if (action.type === "attack") {
          attacks++;
        }
        if (action.type === "steady-aim") {
          aims++;
        }
        if (action.type === "cast" && action.slotLevel === 3) {
          third++;
        }
      }
      const result = runtime.handleAction(state, action, random);
      const next = result.state;
      if (entering) {
        first = next.encounter.order[0].combatantId;
      }
      if (first && !remaining && next.encounter?.outcome !== "ongoing") {
        remaining = next.character;
      }
      return result;
    },
  };
  const run = playAdventure(trial, approach ? "use-room" : "cautious", seed, {
    casting: "spend-early",
    route:
      wearCoat === undefined
        ? menagerie.routes[0]
        : {
            ...menagerie.routes[0],
            rooms: ["rack", ...menagerie.routes[0].rooms],
          },
    // Stay on the marked descent in both policies. Cautious otherwise
    // seeks out the optional spring bow before taking the stair.
    preparation: {
      priority(state) {
        if (
          !wearCoat ||
          !state.possessions.stowed.includes("studded-leather-plus-1")
        ) {
          return undefined;
        }
        return runtime
          .projectActions(state, new Set(["equip"]))
          .find(
            (v) => v.available && v.target?.id === "studded-leather-plus-1",
          );
      },
      accepts: () => true,
      record: () => undefined,
    },
  });
  assert.ok(first && remaining);
  assert.equal(run.roomIds.includes("rack"), wearCoat !== undefined);
  if (wearCoat !== undefined && run.outcome === "victory") {
    assert.equal(
      run.settlement.possessions.equipment.includes("studded-leather-plus-1"),
      wearCoat,
    );
  }
  return {
    first,
    won: run.outcome === "victory",
    hp: remaining.hp,
    potions: run.healing.potions,
    used: run.fightActions,
    attacks,
    aims,
    third,
  };
}

const seeds = Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i);
for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const runtime = createFifthRuntime(
    menagerie,
    characterAtLevel(dice, 5, undefined, false, undefined, classId),
  );
  for (const depleted of ["cleric", "wizard"].includes(classId)
    ? [false, true]
    : [false]) {
    let baseline;
    for (const [approach, target] of [
      [undefined, undefined],
      ["athletics", "dire"],
      ["athletics", "cub"],
      ["investigation", "dire"],
      ["investigation", "cub"],
    ]) {
      const rows = seeds.map((seed) =>
        play(runtime, seed, depleted, approach, target),
      );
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
        target ?? "-",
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

// Hold the detour fixed. Measure survival and HP at the den with the coat
// stowed vs worn by the same first-kit Rogue.
const [{ dice }] = percentileCharacters({ classId: "rogue", percentiles: [5] });
const rogue = createFifthRuntime(
  menagerie,
  characterAtLevel(dice, 5, undefined, false, undefined, "rogue"),
);
const pairs = seeds.map((seed) =>
  [false, true].map((wear) =>
    play(rogue, seed, false, undefined, undefined, wear),
  ),
);
assert.ok(pairs.every(([a, b]) => a.first === b.first));
for (const index of [0, 1]) {
  const rows = pairs.map((pair) => pair[index]);
  console.log(
    index ? "worn" : "stowed",
    rows.filter((r) => r.won).length,
    "wins",
    rows.reduce((n, r) => n + r.hp, 0) / rows.length,
    "HP",
  );
}
console.log(
  "gains",
  pairs.filter(([a, b]) => !a.won && b.won).length,
  "reversals",
  pairs.filter(([a, b]) => a.won && !b.won).length,
);

// Compare trap and gong costs, then the optional pen. Ada uses ordinary
// attacks and no healing so the direct cost of each excursion remains visible.
for (const choice of ["silent", "once", "twice", "fight", "sneak"]) {
  const sheet = testFighterAt(5);
  const counts = { unhurt: 0, wounded: 0, defeated: 0, noticed: 0 };
  for (const seed of seeds) {
    const { run, click, move, operate, fight, actions } = expedition(
      menagerie,
      seed,
      { sheet, allowDefeat: true },
    );
    move("canopy", "rail", "cast", "tracks");
    if (choice === "fight" || choice === "sneak") {
      operate("Slide to Reed");
      operate("Lower to Foot");
      operate("Test the screen");
      move("stair", "landing");
      if (choice === "fight") {
        fight("reed");
      } else {
        click({ type: "sneak", destinationId: "reed" });
        if (!actions().some((v) => v.action === "ambush")) {
          counts.noticed++;
          continue;
        }
        move("lodge");
      }
    } else {
      if (choice !== "silent") {
        operate("Test the screen");
      }
      if (choice === "twice") {
        operate("Test the screen");
      }
      move("cast", "antler");
      fight("rack");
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
