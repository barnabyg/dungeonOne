// Compare the same hero's choices in the connected gaol, independently
// of qualification. Only the chain offered to the policy varies in a pair.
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

import { expedition } from "./gold-expedition.mjs";
import { testFighterAt } from "../../dist/test-fighter-5e.js";

const maw = await loadFifthAdventure("adventures/candidates/iron-maw.json");

function play(runtime, seed, depleted, target, approach) {
  let first, remaining, spent, fresh;
  const journey = {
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
      // Controlled stress case: spend the remaining slots immediately
      // before initiative. Keep HP, class uses, dice and both potions identical.
      const entering =
        action.type === "move" && action.destinationId === "gaol" && !first;
      if (entering) {
        assert.ok(
          ["medic-potion", "guard-potion"].every((id) =>
            state.inventory.includes(id),
          ),
        );
        fresh = state.character.hp === runtime.sheet.hp;
        if (depleted) {
          const featureUses = {
            ...state.character.featureUses,
            "spell-slots-1": 0,
          };
          state = { ...state, character: { ...state.character, featureUses } };
        }
      }
      const result = runtime.handleAction(state, action, random);
      const next = result.state;
      if (entering) {
        first = next.encounter.order[0].combatantId;
      }
      if (
        first &&
        remaining === undefined &&
        next.encounter?.outcome !== "ongoing"
      ) {
        remaining = next.character;
        spent = next.fightActions?.find((u) => u.featureId === "spare-chain");
      }
      return result;
    },
  };
  const run = playAdventure(journey, target ? "use-room" : "cautious", seed, {
    casting: "spend-early",
    route: maw.routes.find((route) => route.id === "trough"),
  });
  assert.ok(first && remaining);
  assert.ok(["victory", "defeat"].includes(run.outcome));
  return {
    first,
    fresh,
    band: spent?.band,
    won: run.outcome === "victory",
    hp: remaining.hp,
    uses: remaining.featureUses,
    potions: run.healing.potions,
  };
}
function report(label, rows, baseline) {
  const group = (predicate) => {
    const selected = rows.filter(predicate);
    return [selected.filter((r) => r.won).length, selected.length].join("/");
  };
  const result = {
    label,
    wins: group(() => true),
    fullHp: group((r) => r.fresh),
  };
  for (const id of ["pc", "keeper", "wolf"]) {
    result[id] = group((row) => row.first === id);
  }
  if (baseline) {
    rows.forEach((r, i) => {
      assert.equal(r.first, baseline[i].first);
      assert.equal(r.fresh, baseline[i].fresh);
    });
    result.gained = rows.filter((r, i) => r.won && !baseline[i].won).length;
    result.lost = rows.filter((r, i) => !r.won && baseline[i].won).length;
    for (const band of ["success", "failure", undefined]) {
      result[band ?? "unused"] = group((r) => r.band === band);
    }
  }
  const mean = (get) =>
    (rows.reduce((n, r) => n + get(r), 0) / rows.length).toFixed(2);
  result.hp = mean((r) => r.hp);
  result.potions = mean((r) => r.potions);
  for (const key of Object.keys(rows[0].uses)) {
    result[key] = mean((r) => r.uses[key]);
  }
  console.log(JSON.stringify(result));
}

for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const sheet = characterAtLevel(dice, 2, undefined, false, undefined, classId);
  const runtime = createFifthRuntime(maw, sheet);
  for (const depleted of ["cleric", "wizard"].includes(classId)
    ? [false, true]
    : [false]) {
    const trial = (target, approach) =>
      Array.from({ length: DEFAULT_SEED_COUNT }, (_, seed) =>
        play(runtime, seed, depleted, target, approach),
      );
    console.log(classId, depleted ? "spent" : "ordinary");
    const normal = trial();
    report("no chain", normal);
    for (const target of ["keeper", "wolf"]) {
      for (const approach of ["athletics", "investigation"]) {
        report(target + " " + approach, trial(target, approach), normal);
      }
    }
  }
}
// Disturbance the gate skips. Cross the boards without searching or
// disarming, then if challenged, attack until the fight ends.
for (const ring of [false, true]) {
  const result = { unhurt: 0, wounded: 0, defeated: 0 };
  const sheet = testFighterAt(2);
  for (let seed = 0; seed < DEFAULT_SEED_COUNT; seed++) {
    const { run, move, operate, fight } = expedition(maw, seed, {
      sheet,
      allowDefeat: true,
    });
    move("shelter", "band", "catches");
    if (ring) {
      operate("Test the winch");
    }
    operate("Lower right pin");
    operate("Raise left pin");
    operate("Test the winch");
    move("stair", "head", "gallery");
    fight("rope");
    const { status, character } = run.session.state;
    if (status === "defeat") {
      result.defeated++;
    } else if (character.hp < sheet.hp) {
      result.wounded++;
    } else {
      result.unhurt++;
    }
  }
  console.log(ring ? "bell" : "quiet", result);
}
