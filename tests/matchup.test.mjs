// How well matched a fight is (matchup-5e.ts): the word on the waiting
// opponents' card and the fight panel's bar. Expected damage each way, the
// character's HP now and the healing it carries.
import assert from "node:assert/strict";
import test from "node:test";

import { loadBuiltInFifthBestiary } from "../dist/bestiary-5e.js";
import { damagePerRound, matchupOf } from "../dist/matchup-5e.js";
import {
  createFifthRuntime,
  playerCombatant,
  statBlockCombatant,
} from "../dist/runtime-5e.js";
import { TEST_FIGHTER } from "../dist/test-fighter-5e.js";
import { BEA } from "./fixtures/charismatic-fighter.mjs";
import { dice } from "./fixtures/engine-dice.mjs";
import { velaAt3 } from "./fixtures/level-3-casters.mjs";
import { ratTunnels } from "./fixtures/modules.mjs";

const bestiary = await loadBuiltInFifthBestiary();
const monster = (id, index = 0) => {
  const { statBlock } = bestiary.monsters.find(
    (candidate) => candidate.id === id,
  );
  return statBlockCombatant(`${id}-${index}`, statBlock.name, statBlock);
};
const several = (id, count) =>
  Array.from({ length: count }, (_, index) => monster(id, index));
const bea = playerCombatant(BEA);

test("a level-1 Fighter rates a rat easy, a goblin even and a bugbear deadly", () => {
  assert.equal(matchupOf([bea], [monster("giant-rat")]).matchup, "easy");
  assert.equal(matchupOf([bea], [monster("goblin-warrior")]).matchup, "even");
  assert.equal(matchupOf([bea], [monster("goblin-boss")]).matchup, "tough");
  assert.equal(
    matchupOf([bea], [monster("bugbear-warrior")]).matchup,
    "deadly",
  );
});

test("more foes never rate easier, and the bar's share falls", () => {
  const ranks = ["easy", "even", "tough", "deadly"];
  let last = { matchup: "easy", share: 1 };
  for (let count = 1; count <= 4; count += 1) {
    const now = matchupOf([bea], several("goblin-warrior", count));
    assert.ok(ranks.indexOf(now.matchup) >= ranks.indexOf(last.matchup));
    assert.ok(now.share < last.share, `${count}: ${now.share}`);
    assert.ok(now.share > 0 && now.share <= 1);
    last = now;
  }
});

test("the character's HP now and the healing it carries count", () => {
  const rat = [monster("giant-rat")];
  const wounded = matchupOf([{ ...bea, hp: 2 }], rat);
  assert.ok(wounded.share < matchupOf([bea], rat).share);
  // Second Wind's healing is in reach: without it, the same fight is worse.
  const { secondWind, ...spent } = bea;
  assert.ok(secondWind);
  assert.ok(matchupOf([spent], rat).share < matchupOf([bea], rat).share);
  // A potion makes it better.
  const potion = {
    id: "p",
    name: "Potion of Healing",
    healing: { dice: 2, sides: 4, modifier: 2 },
  };
  assert.ok(
    matchupOf([{ ...bea, potions: [potion] }], rat).share >
      matchupOf([bea], rat).share,
  );
});

test("with no one standing on either side there is no matchup", () => {
  assert.equal(
    matchupOf([{ ...bea, hp: 0 }], [monster("giant-rat")]),
    undefined,
  );
  assert.equal(
    matchupOf([bea], [{ ...monster("giant-rat"), hp: 0 }]),
    undefined,
  );
  assert.equal(matchupOf([bea], []), undefined);
});

test("a foe immune to every blow the side has is deadly, the bar all red", () => {
  const immune = {
    ...monster("skeleton"),
    immunities: [bea.attack.damage.type],
  };
  assert.equal(damagePerRound(bea, immune), 0);
  assert.deepEqual(matchupOf([bea], [immune]), { matchup: "deadly", share: 0 });
});

test("a Wizard's best damaging cantrip beats its dagger", () => {
  const vela = playerCombatant(velaAt3());
  const goblin = monster("goblin-warrior");
  const { spellcasting, ...armed } = vela;
  assert.ok(spellcasting);
  assert.ok(damagePerRound(vela, goblin) > damagePerRound(armed, goblin));
});

test("the fight view rates the foes as the waiting card did", () => {
  const runtime = createFifthRuntime(ratTunnels, TEST_FIGHTER);
  const begun = runtime.handleAction(
    runtime.createSession(),
    { type: "begin" },
    dice(),
  ).state;
  assert.equal(runtime.projectFight(begun).encounter, undefined);
  const unseen = runtime.handleAction(
    begun,
    { type: "sneak", destinationId: "rat-cellar" },
    dice([20, 12]),
  ).state;
  const ambushed = runtime.handleAction(
    unseen,
    { type: "ambush", roomId: "rat-cellar" },
    dice([20, 15], [20, 18], [20, 4]),
  ).state;
  const { matchup } = runtime.projectFight(ambushed).encounter;
  assert.equal(matchup.matchup, runtime.projectRoom(unseen).waiting.matchup);
  assert.ok(matchup.share > 0.5 && matchup.share <= 1);
});
