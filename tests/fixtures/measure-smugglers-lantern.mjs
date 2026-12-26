// Compare the bucket with the same adventurer, dice seed, route and opening
// initiative. Keep these diagnostics outside the independent balance gate.
import assert from "node:assert/strict";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  DEFAULT_SEED_COUNT,
  GATE_CLASSES,
  percentileCharacters,
  playAdventure,
} from "../../dist/balance-5e.js";
import { createFifthRuntime, scarceItemIds } from "../../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../../dist/settings-5e.js";
const lantern = await loadFifthAdventure(
  "adventures/5e/smugglers-lantern.json",
);
const seeds = Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i);
assert.deepEqual(scarceItemIds(lantern, 0), new Set(["rose", "pink"]));

// The comparison policy follows just the nominated route. No shopping,
// action priorities or extra restrictions on what the player may do.
const preparation = {
  priority: () => undefined,
  accepts: () => true,
  record: () => undefined,
};
function trial(runtime, seed, spent, approach) {
  let first,
    casts = 0;
  const journey = {
    ...runtime,
    projectActions(...args) {
      return runtime
        .projectActions(...args)
        .filter(
          (v) =>
            v.action !== "use-feature" ||
            runtime.actionOf(v).approach === approach,
        );
    },
    handleAction(state, action, random) {
      const entering =
        action.type === "move" && action.destinationId === "keeper" && !first;
      if (entering && spent) {
        const featureUses = {
          ...state.character.featureUses,
          "spell-slots-1": 0,
        };
        state = { ...state, character: { ...state.character, featureUses } };
      }
      if (first && action.type === "cast" && action.slotLevel === 1) {
        casts++;
      }
      const result = runtime.handleAction(state, action, random);
      if (entering) {
        first = result.state.encounter.order[0].combatantId;
      }
      return result;
    },
  };
  const run = playAdventure(journey, approach ? "use-room" : "cautious", seed, {
    casting: "spend-early",
    route: lantern.routes[0],
    preparation,
  });
  assert.ok(first && ["victory", "defeat"].includes(run.outcome));
  assert.ok(
    !run.roomIds.some((id) => ["line", "lookout", "stores"].includes(id)),
  );
  assert.ok(!spent || casts === 0);
  return {
    first,
    won: run.outcome === "victory",
    used: run.fightActions,
    casts,
    potions: run.healing.potions,
  };
}

for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const sheet = characterAtLevel(dice, 1, undefined, false, undefined, classId);
  const runtime = createFifthRuntime(lantern, sheet);
  for (const spent of ["cleric", "wizard"].includes(classId)
    ? [false, true]
    : [false]) {
    const play = (approach) =>
      seeds.map((seed) => trial(runtime, seed, spent, approach));
    const baseline = play();
    const wins = (rows) => rows.filter((r) => r.won).length + "/" + rows.length;
    for (const approach of [undefined, "athletics", "investigation"]) {
      const rows = approach ? play(approach) : baseline;
      assert.deepEqual(
        rows.map((r) => r.first),
        baseline.map((r) => r.first),
      );
      const sum = (key) => rows.reduce((n, row) => n + row[key], 0);
      console.log(
        classId,
        spent ? "spent" : "fresh",
        approach ?? "ordinary",
        wins(rows),
        wins(rows.filter((r) => r.first === "pc")),
        wins(rows.filter((r) => r.first === "keeper-foe")),
        rows.filter((r, i) => r.won && !baseline[i].won).length,
        rows.filter((r, i) => !r.won && baseline[i].won).length,
        sum("used"),
        sum("casts"),
        sum("potions"),
      );
    }
  }
  // Use the same seeds at an empty satchel and on a full detour.
  for (const detour of [false, true]) {
    const rt = detour
      ? runtime
      : createFifthRuntime(
          lantern,
          sheet,
          {},
          { ...DEFAULT_SETTINGS, itemsFound: "scarce" },
          0,
        );
    const route = detour
      ? {
          id: "explore",
          name: "All detours",
          rooms: [
            "line",
            "locker",
            "flour",
            "rung",
            "lookout",
            "stores",
            "gallery",
            "wick",
            "keeper",
          ],
        }
      : lantern.routes[0];
    const runs = seeds.map((seed) =>
      playAdventure(rt, "cautious", seed, {
        casting: "spend-early",
        route,
        preparation,
      }),
    );
    assert.ok(runs.every((r) => ["victory", "defeat"].includes(r.outcome)));
    if (!detour) {
      assert.ok(
        runs.every((r) => r.healing.potions === 0 && r.trapDamage === 0),
      );
    } else {
      assert.ok(
        runs.every(
          (r) => r.roomIds.includes("lookout") && r.roomIds.includes("stores"),
        ),
      );
    }
    console.log(
      classId,
      detour ? "explore" : "no bottles",
      runs.filter((r) => r.outcome === "victory").length,
      runs.filter((r) => !r.roomIds.includes("keeper")).length,
      runs.filter((r) => r.trapDamage > 0).length,
    );
  }
}
