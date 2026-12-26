import assert from "node:assert/strict";
import test from "node:test";
import { validateCharacter } from "../dist/character-5e.js";
import { castOutsideFight } from "../dist/encounter-5e.js";
import { createFifthRuntime, playerCombatant } from "../dist/runtime-5e.js";
import { dice } from "./fixtures/engine-dice.mjs";
import { miraAt3, velaAt3 } from "./fixtures/level-3-casters.mjs";
import { loneGoblin } from "./fixtures/modules.mjs";

test("untrained armour blocks Shield and refuses direct casts without spending slots, scrolls or wand charges", () => {
  const vela = validateCharacter({
    ...velaAt3(),
    equipment: ["quarterstaff", "studded-leather"],
    magicItems: [
      { id: "a/scroll", scroll: "magic-missile" },
      { id: "a/wand", wand: "wand-of-magic-missiles", charges: 7 },
    ],
  });
  const runtime = createFifthRuntime(loneGoblin, vela);
  // Initiative at disadvantage. The goblin hits AC 14 and deals 1 + 2.
  const { state } = runtime.handleAction(
    runtime.createSession(),
    { type: "begin" },
    dice([20, 2], [20, 4], [20, 18], [20, 10], [6, 1]),
  );
  assert.equal(state.encounter.pendingReaction, undefined);
  assert.equal(state.character.hp, vela.hp - 3);
  const before = structuredClone(state);
  for (const choice of [
    { spellId: "fire-bolt" },
    { spellId: "magic-missile", slotLevel: 1 },
    { spellId: "magic-missile", itemId: "a/scroll" },
    { spellId: "magic-missile", itemId: "a/wand", slotLevel: 1 },
  ]) {
    const result = runtime.handleAction(
      state,
      { type: "cast", actorId: "pc", targetIds: ["goblin"], ...choice },
      dice(),
    );
    assert.equal(result.rejection?.code, "untrained-armour");
    assert.deepEqual(result.state, before);
  }
});

test("an untrained shield alone leaves Shield available", () => {
  const vela = validateCharacter({
    ...velaAt3(),
    equipment: ["quarterstaff", "shield"],
  });
  const runtime = createFifthRuntime(loneGoblin, vela);
  // 8 + 4 hits AC 12 because the shield adds nothing.
  const { state } = runtime.handleAction(
    runtime.createSession(),
    { type: "begin" },
    dice([20, 2], [20, 18], [20, 8]),
  );
  assert.ok(
    runtime
      .projectActions(state)
      .some(({ spell, available }) => spell?.id === "shield" && available),
  );
});

test("a trained Cleric can cast despite other Strength and Dexterity penalties", () => {
  const cleric = playerCombatant(miraAt3());
  const weakened = {
    ...cleric,
    abilityDisadvantages: { strength: ["Weakness"], dexterity: ["Weakness"] },
  };
  const result = castOutsideFight(
    weakened,
    { type: "cast", actorId: "pc", targetIds: ["pc"], spellId: "guidance" },
    dice(),
  );
  assert.equal(result.rejection, undefined);
  assert.equal(result.caster.effects[0].spell, "Guidance");
});

test("a Thaumaturge in chain mail can still use Divine Spark", () => {
  const mira = miraAt3();
  const thaumaturge = validateCharacter({
    ...mira,
    divineOrder: "thaumaturge",
    spells: {
      ...mira.spells,
      cantrips: [...mira.spells.cantrips, "thaumaturgy"],
    },
    equipment: ["mace", "chain-mail", "shield"],
  });
  const runtime = createFifthRuntime(loneGoblin, thaumaturge);
  const { state } = runtime.handleAction(
    runtime.createSession(),
    { type: "begin" },
    dice([20, 15], [20, 18], [20, 2]),
  );
  const actions = runtime
    .projectActions(state)
    .filter(({ available }) => available);
  assert.ok(actions.some(({ action }) => action === "divine-spark"));
  assert.ok(!actions.some(({ action }) => action === "cast"));
});
