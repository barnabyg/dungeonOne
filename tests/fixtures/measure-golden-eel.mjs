// Separate diagnostics for choices the gate's cautious player never makes.
import assert from "node:assert/strict";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  DEFAULT_SEED_COUNT,
  GATE_CLASSES,
  percentileCharacters,
  playAdventure,
} from "../../dist/balance-5e.js";
import { createFifthRuntime } from "../../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../../dist/settings-5e.js";

const wreck = await loadFifthAdventure("adventures/5e/golden-eel.json");
const seeds = Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i);
const direct = ["lockers", "hold", "run", "hammocks", "cabin"];
const detours = {
  direct,
  scarce: direct,
  casks: ["net", "casks", ...direct],
  stores: ["lockers", "hold", "stores", "hammocks", "cabin"],
  both: ["net", "casks", "lockers", "hold", "stores", "hammocks", "cabin"],
  disturbance: ["lockers", "net", "casks", "hold", "run", "hammocks", "cabin"],
};
function trial(runtime, seed, route, spent) {
  let rang = false;
  const journey = {
    ...runtime,
    handleAction(state, action, random) {
      if (spent && action.type === "move" && action.destinationId === "cabin") {
        state = {
          ...state,
          character: {
            ...state.character,
            featureUses: { ...state.character.featureUses, "spell-slots-1": 0 },
          },
        };
      }
      return runtime.handleAction(state, action, random);
    },
  };
  const preparation = {
    priority(state) {
      if (route.id !== "disturbance" || rang || state.roomId !== "lockers") {
        return;
      }
      const press = runtime
        .projectActions(state)
        .find(
          (v) =>
            v.available &&
            v.action === "operate" &&
            v.target.name === "Press the stud",
        );
      assert.ok(press);
      rang = true;
      return press;
    },
    accepts: () => true,
    record: () => undefined,
  };
  const result = playAdventure(journey, "cautious", seed, {
    casting: "spend-early",
    route,
    preparation,
  });
  assert.ok(["victory", "defeat"].includes(result.outcome));
  if (route.rooms === direct) {
    assert.ok(
      !result.roomIds.some((id) => ["net", "casks", "stores"].includes(id)) &&
        result.roomIds.includes("run"),
    );
  }
  if (route.id === "disturbance") {
    assert.ok(
      rang &&
        result.roomIds.includes("casks") &&
        result.encounters.some((e) => e.id === "plunderer"),
    );
  }
  return result;
}
for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const sheet = characterAtLevel(dice, 2, undefined, false, undefined, classId);
  const runtime = createFifthRuntime(wreck, sheet);
  const routes = {
    ...detours,
    ...(["cleric", "wizard"].includes(classId) ? { spent: direct } : {}),
  };
  for (const [id, rooms] of Object.entries(routes)) {
    const route = { id, name: id, rooms };
    const runs = seeds.map((seed) =>
      trial(
        id === "scarce"
          ? createFifthRuntime(
              wreck,
              sheet,
              {},
              { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
              seed,
            )
          : runtime,
        seed,
        route,
        id === "spent",
      ),
    );
    const count = (test) => runs.filter(test).length;
    console.log(
      classId,
      id,
      count((r) => r.outcome === "victory"),
      count((r) => !r.roomIds.includes("cabin")),
      count((r) => r.trapDamage > 0),
    );
  }
}
