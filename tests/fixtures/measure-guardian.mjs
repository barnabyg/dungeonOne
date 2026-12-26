import assert from "node:assert/strict";
import { playAdventure } from "../../dist/balance-5e.js";

// Compare a fixed guardian and route with ordinary play. Deplete slots only
// at the threshold, after rests and any use of the Pearl on the way in.
export function measureGuardian(
  runtime,
  seed,
  { room, target, approach, depleted, route, preparation },
) {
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
        return (
          action.approach === approach &&
          (target === undefined || action.targetId === target)
        );
      });
    },
    handleAction(state, action, random) {
      const entering =
        action.type === "move" && action.destinationId === room && !first;
      if (entering && depleted) {
        const featureUses = { ...state.character.featureUses };
        for (const id of Object.keys(featureUses)) {
          if (id.startsWith("spell-slots-")) {
            featureUses[id] = 0;
          }
        }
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
    route,
    preparation,
  });
  assert.ok(first && remaining);
  assert.ok(["victory", "defeat"].includes(run.outcome));
  return {
    run,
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
