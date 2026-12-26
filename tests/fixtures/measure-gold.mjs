// Paired diagnostics for the qualification report. These never decide
// availability: shipped-modules.test.mjs gates the unmodified adventure.
import { loadBuiltInFifthAdventures } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  DEFAULT_SEED_COUNT,
  GATE_CLASSES,
  percentileCharacters,
  playAdventure,
  regionSweeps,
  WEAKEST_PERCENTILE,
} from "../../dist/balance-5e.js";
import { createFifthRuntime } from "../../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../../dist/settings-5e.js";

const all = await loadBuiltInFifthAdventures();
const gold = all.find((a) => a.id === "goblin-kings-gold");
const [road] = gold.routes;
const mine = regionSweeps(gold).find((s) => s.region === "mine");
const scarce = { ...DEFAULT_SETTINGS, itemsFound: "scarce" };

// The clicker always examines every feature. To measure a player who
// leaves both diversions alone, omit just these two optional actions.
const noDiversions = {
  ...gold,
  rooms: gold.rooms.map((r) => ({
    ...r,
    features: r.features.filter(
      (f) => !["cart-release", "dinner-bell"].includes(f.id),
    ),
  })),
};
const allWatches = {
  ...road,
  rooms: road.rooms.flatMap((id) =>
    id === "gallery" ? [id, "pillars"] : [id],
  ),
};
const kits = {
  fighter: "mace",
  rogue: "shortsword",
  cleric: "mace-and-shield",
  wizard: "quarterstaff-and-dagger",
};
for (const classId of GATE_CLASSES) {
  const [{ dice }] = percentileCharacters({
    classId,
    percentiles: [WEAKEST_PERCENTILE],
  });
  const sheet = characterAtLevel(
    dice,
    1,
    kits[classId],
    false,
    undefined,
    classId,
  );
  const casting = ["cleric", "wizard"].includes(classId)
    ? "spend-early"
    : "conserve";
  for (const [
    label,
    { adventure = gold, style = "cautious", stock = DEFAULT_SETTINGS, ...way },
  ] of Object.entries({
    ordinary: {},
    rug: { style: "use-room" },
    scarce: { stock: scarce },
    shortest: { style: "avoid-optional" },
    mine: { sweep: mine },
    sentries: { adventure: noDiversions, route: road },
    marked: { adventure: noDiversions, route: allWatches },
  })) {
    const deaths = {};
    let wins = 0,
      attempts = 0;
    for (let seed = 0; seed < DEFAULT_SEED_COUNT; seed++) {
      const runtime = createFifthRuntime(adventure, sheet, {}, stock, seed);
      const run = playAdventure(runtime, style, seed, { casting, ...way });
      if (run.outcome === "victory") {
        wins++;
      } else if (run.outcome === "defeat") {
        const cause =
          run.encounters.find((e) => e.outcome === "defeat")?.id ??
          run.roomIds.at(-1);
        deaths[cause] = (deaths[cause] ?? 0) + 1;
      } else {
        throw Error("Survivor missed the objective at seed " + seed);
      }
      attempts += run.fightActions;
    }
    console.log(classId, label, { wins, attempts, deaths });
  }
}
