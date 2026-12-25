import { gateModule } from "../../dist/balance-5e.js";
import { trial } from "./level-one-trials.mjs";

// Bosses are exempt from the one-hit cap. To expose their chances for
// comparison only, ask the same gate about an unmarked copy on one seed.
// The one-hit calculation uses the character sample and no combat rolls.
function measure(adventure, seeds) {
  return gateModule(adventure, {
    seeds,
    reportStealth: false,
    reportRetreat: false,
    reportReactions: false,
  }).classes.map(({ classId, result }) => {
    if (!result.ok) {
      throw new Error(result.failure.message);
    }
    return { classId, ...result.verdict };
  });
}

console.log(
  "Opponent Potions Class Kit Seeds Cautious AlwaysFail UseRoom MeanUses OneHit",
);
for (const id of ["spider", "goblin-warrior", "goblin-boss"]) {
  const unmarked = measure(trial(id, 0, false), [0]);
  for (const count of id === "spider" ? [0] : [0, 3]) {
    for (const { classId, survival, alwaysFail, useRoom } of measure(
      trial(id, count),
    )) {
      const [enemy] = unmarked.find((entry) => entry.classId === classId)
        .oneHitKill.enemies;
      const percent = (rate) => (rate * 100).toFixed(1) + "%";
      console.log(
        id,
        count,
        classId,
        survival.kit,
        survival.runs,
        percent(survival.rate),
        percent(alwaysFail.rate),
        percent(useRoom.rate),
        useRoom.meanFightActions,
        percent(enemy.chance),
      );
    }
  }
}
