// Paired engine journeys for #695. No model, balance verdict or file writes.
import assert from "node:assert/strict";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { characterAtLevel, percentileCharacters } from "../dist/balance-5e.js";
import { journey } from "../tests/fixtures/module-journey.mjs";

const cider = (await loadBuiltInFifthAdventures()).find(
  (a) => a.id === "bramblecote-cider-house",
);
const move = (room) => ["move", room];
const take = (id) => ["take", id];
const examine = (id) => ["examine", id];
const down = [move("cellar-stair"), move("cask-gallery")];
const up = [move("cellar-stair"), move("press-house")];
const sack = [examine("snagtooths-sack"), take("sack-coins")];
const cast = (views) =>
  views.find(
    (v) =>
      v.available && ["magic-missile", "guiding-bolt"].includes(v.spell?.id),
  ) ??
  views.find(
    (v) =>
      v.available &&
      v.action === "cast" &&
      v.spell.level === 0 &&
      v.target.id !== "pc",
  );

function pair(sheet, seed) {
  // Replay from the same seed whenever the next step depends on a check or combat.
  const play = (steps) => journey(cider, sheet, seed, steps, { cast });
  const clock = [
    move("kitchen"),
    examine("pantry"),
    take("pantry-potion"),
    move("parlour"),
    ["examine", "long-case-clock", "investigation"],
  ];
  const spare = play(clock).state.checks.some(
    (c) => c.id === "examine:long-case-clock" && c.band.startsWith("success"),
  );
  const common = [
    ...clock,
    ...(spare ? [take("pells-spare-key")] : []),
    move("kitchen"),
    move("press-house"),
    examine("loading-pegs"),
    ...down,
    examine("spigot-rack"),
    take("press-seal"),
    take("receipt"),
    move("bottling-room"),
    examine("farmhands-cot"),
    take("orders"),
    move("cask-gallery"),
  ];
  if (play(common).state.status === "defeat") {
    return { spare, failedAt: "Nib" };
  }
  const approach = [...common, ...up, move("hayloft")];
  const loft = play(approach).state;
  const fled = loft.fledOpponents
    .filter((x) => ["snagtooth", "wick"].includes(x.opponentId))
    .map((x) => x.opponentId);
  const surrender = loft.surrenderedOpponents.some(
    (x) => x.opponentId === "wick",
  );
  const fight = [...approach, ...sack];
  for (const id of ["snagtooth", "wick"]) {
    if (fled.includes(id)) {
      continue;
    }
    if (id === "wick" && surrender) {
      fight.push(["talk", "the-key"]);
    } else {
      fight.push(examine(id), take(id + "-coins"));
    }
    if (id === "wick") {
      fight.push(take("strongroom-key"));
    }
  }
  fight.push(move("press-house"), ...down);
  const allies = [
    ...common,
    ...up,
    ["use", "loading-pegs", "receipt"],
    move("hayloft"),
    ...sack,
    move("press-house"),
    ...down,
  ];

  function finish(route, method, proof = "orders") {
    const steps = [...route];
    if (method) {
      steps.push([method, "strongroom-door"]);
    }
    const door = play(steps).state;
    if (door.status === "defeat") {
      assert.equal(door.roomId, "hayloft");
      return { failedAt: "loft" };
    }
    const open = door.openedDoorIds.includes("strongroom-door");
    if (open) {
      steps.push(
        move("pell-strongroom"),
        examine("iron-chest"),
        take("christening-cup"),
        take("pell-savings"),
        move("cask-gallery"),
      );
    }
    const alarm = door.flags.includes("vaults-roused");
    const home = [
      ...steps,
      ...up,
      move("kitchen"),
      move("lane-gate"),
      ["use", "deposition", proof],
      ["leave", "lane-gate"],
    ];
    const { state, runtime } = play(home);
    assert.equal(
      state.endingId,
      proof === "orders" ? "real-thief" : "honest-businessman",
    );
    const { coin, finds, xp } = runtime.projectSettlement(state);
    // A separate continuation probes exposure to a further fight before leaving.
    const stress = play([
      ...steps,
      move(alarm ? "river-door" : "cider-store"),
    ]).state;
    assert.ok(
      stress.status === "defeat" ||
        stress.clearedEncounterIds.includes("cider-store-fight"),
    );
    return {
      open,
      alarm,
      hp: state.character.hp,
      potion: state.usedItemIds.includes("pantry-potion"),
      wind: state.character.featureUses["second-wind"],
      slots: state.character.featureUses["spell-slots-1"],
      ending: state.endingId,
      cp:
        coin.reduce((n, x) => n + x.copper, 0) +
        finds.reduce((n, x) => n + x.value, 0),
      xp: xp.reduce((n, x) => n + x.xp, 0),
      fellToVey: stress.status === "defeat",
    };
  }
  const key = spare ? "unlock" : undefined;
  const skip = finish(common, key);
  const cooperate = finish(allies, key, "receipt");
  assert.equal(cooperate.cp, skip.cp + 400);
  assert.equal(cooperate.hp, skip.hp);
  const raid = finish(
    fight,
    spare || !fled.includes("wick") ? "unlock" : undefined,
  );
  const force = spare ? undefined : finish(common, "break");
  if (force) {
    assert.ok(force.alarm);
  }
  const pick =
    !spare && sheet.stowed.includes("thieves-tools")
      ? finish(common, "pick")
      : undefined;
  return { spare, fled, surrender, skip, cooperate, raid, force, pick };
}

for (const classId of ["fighter", "rogue", "wizard", "cleric"]) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [50] });
  const sheet = characterAtLevel(dice, 1, undefined, false, undefined, classId);
  for (let seed = 0; seed < 100; seed++) {
    console.log(JSON.stringify({ classId, seed, ...pair(sheet, seed) }));
  }
}
