// Qualification only. Count expedition outcomes, including deaths before a turn.
// Run from the root after building. See docs/acceptance/giants-banquet.md.
import assert from "node:assert/strict";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  DEFAULT_SEED_COUNT,
  GATE_CLASSES,
  percentileCharacters,
  playAdventure,
} from "../../dist/balance-5e.js";
import { applyLevelChoice } from "../../dist/character-5e.js";
import { createFifthRuntime } from "../../dist/runtime-5e.js";
import {
  testFighterAt,
  TEST_FIGHTER_LEVEL_CHOICE,
} from "../../dist/test-fighter-5e.js";
import { expedition } from "./gold-expedition.mjs";

const banquet = await loadFifthAdventure("adventures/5e/giants-banquet.json");
const seeds = Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i);

// Keep initiative, equipment and choice of target fixed. Compare each way of
// using the spoon against ordinary attacks. For the depleted stress case,
// spend the remaining slots at the threshold after the Pearl and any rests.
function trial(runtime, seed, depleted, approach) {
  let first, hp;
  const journey = {
    ...runtime,
    projectActions(...args) {
      return runtime
        .projectActions(...args)
        .filter(
          (view) =>
            view.action !== "use-feature" ||
            runtime.actionOf(view).approach === approach,
        );
    },
    handleAction(state, action, random) {
      const entering =
        action.type === "move" && action.destinationId === "trencher" && !first;
      if (entering && depleted) {
        const featureUses = {
          ...state.character.featureUses,
          "spell-slots-1": 0,
          "spell-slots-2": 0,
        };
        state = { ...state, character: { ...state.character, featureUses } };
      }
      const result = runtime.handleAction(state, action, random);
      const next = result.state;
      if (entering) {
        first = next.encounter.order[0].combatantId;
      }
      if (first && hp === undefined && next.encounter?.outcome !== "ongoing") {
        hp = next.character.hp;
      }
      return result;
    },
  };
  const run = playAdventure(journey, approach ? "use-room" : "cautious", seed, {
    casting: "spend-early",
    route: banquet.routes.find((r) => r.id === "split"),
  });
  assert.ok(
    first && hp !== undefined && ["victory", "defeat"].includes(run.outcome),
  );
  return {
    first,
    hp,
    won: run.outcome === "victory",
    potions: run.healing.potions,
  };
}
for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const runtime = createFifthRuntime(
    banquet,
    characterAtLevel(dice, 4, undefined, false, undefined, classId),
  );
  for (const spent of ["wizard", "cleric"].includes(classId)
    ? [false, true]
    : [false]) {
    const play = (approach) =>
      seeds.map((seed) => trial(runtime, seed, spent, approach));
    const baseline = play();
    for (const approach of [undefined, "athletics", "investigation"]) {
      const rows = approach ? play(approach) : baseline;
      assert.deepEqual(
        rows.map((r) => r.first),
        baseline.map((r) => r.first),
      );
      const wins = (group) =>
        group.filter((r) => r.won).length + "/" + group.length;
      const average = (key) =>
        rows.reduce((sum, row) => sum + row[key], 0) / rows.length;
      console.log({
        classId,
        spent,
        approach,
        wins: wins(rows),
        playerFirst: wins(rows.filter((r) => r.first === "pc")),
        bearFirst: wins(rows.filter((r) => r.first === "honeyjaw")),
        gains: rows.filter((r, i) => r.won && !baseline[i].won).length,
        reversals: rows.filter((r, i) => !r.won && baseline[i].won).length,
        hp: average("hp"),
        potions: average("potions"),
      });
    }
  }
}

// Separate hazards. Mace attacks only. Don't count a failed sneak as a death.
for (const route of ["cleaver", "sneak", "quiet", "once", "twice"]) {
  const byOgre = ["cleaver", "sneak"].includes(route);
  const sheet = applyLevelChoice(
    testFighterAt(4),
    byOgre
      ? { increase: { constitution: 2 }, mastery: "greatsword" }
      : TEST_FIGHTER_LEVEL_CHOICE,
  );
  const counts = { unhurt: 0, wounded: 0, defeated: 0, noticed: 0 };
  for (const seed of seeds) {
    const { move, run, operate, click, fight, actions } = expedition(
      banquet,
      seed,
      { sheet, allowDefeat: true },
    );
    move("pantry", "dresser", "board");
    if (route === "cleaver") {
      fight("cleaver");
    } else if (route === "sneak") {
      click({ type: "sneak", destinationId: "cleaver" });
      if (!actions().some((v) => v.action === "ambush")) {
        counts.noticed++;
        continue;
      }
      move("lift");
    } else {
      move("crack", "lift");
      operate("Next helping");
      if (route !== "quiet") {
        operate("Use the brass plate");
        operate("Weigh");
        if (route === "twice") {
          operate("Weigh");
        }
        operate("Use the tin plate");
      }
      operate("Next helping");
      operate("Weigh");
      move("hatch", "fork", "millstone");
      fight("roast");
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
  console.log(route, counts);
}
