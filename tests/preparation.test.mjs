import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { comparePreparation } from "../dist/compare-preparation-5e.js";
import { validateModule } from "./fixtures/bestiary.mjs";
import { treasureTunnelsFile } from "./fixtures/treasure-tunnels.mjs";
import {
  ratlessTunnels,
  ratlessTunnelsFile,
  room,
} from "./fixtures/modules.mjs";

test("a named trophy stays in the pack and a story item cannot fund the next adventure (#785)", () => {
  const file = treasureTunnelsFile();
  file.endings.find((e) => e.kind === "victory").xp = 300;
  const steps = [
    { adventure: validateModule(file), trophy: "crown" },
    { adventure: ratlessTunnels },
  ];
  const handoff = (sellTrophies) =>
    comparePreparation(steps, { classId: "fighter", seeds: [0], sellTrophies })
      .stages[1].career.B.runs[0];
  const keep = handoff(false);
  assert.equal(keep.market.before, 2000);
  assert.equal(keep.market.proceeds, 3000);
  assert.deepEqual(keep.treasure.sort(), [
    "treasure-tunnels/crown",
    "treasure-tunnels/horn",
  ]);
  assert.equal(keep.purse, 4000);
  const sell = handoff(true);
  assert.deepEqual(sell.treasure, ["treasure-tunnels/horn"]);
  assert.equal(sell.purse, 6500);
});

test("a victory decided by taking treasure allows its sale back in town", () => {
  const file = treasureTunnelsFile();
  const victory = file.endings.find((e) => e.kind === "victory");
  victory.xp = 300;
  victory.objective = true;
  file.endings.push({
    id: "claim",
    kind: "victory",
    onEscapeWhen: "horn-taken",
    xp: 300,
    title: "Claimed",
    text: "You bring the horn home.",
  });
  const report = comparePreparation(
    [
      { adventure: validateModule(file), trophy: "horn" },
      { adventure: ratlessTunnels },
    ],
    { classId: "fighter", seeds: [0], sellTrophies: true },
  );
  const next = report.stages[1].career.B.runs[0];
  assert.deepEqual(next.treasure, []);
  assert.equal(next.purse, 9000);
});

test("the CLI accepts different direct and detour waypoints on earlier steps and rejects invalid plans", async () => {
  const { reports } = await import("../scripts/compare-preparation-5e.mjs");
  const options = [
    "--class",
    "fighter",
    "--seeds",
    "0",
    "tests/fixtures/rat-tunnels.json",
    "tests/fixtures/goblin-band.json",
  ];
  const [r] = await reports([
    ...options,
    "--direct-rooms",
    "rat-tunnels/rat-cellar,den",
    "--detour-rooms",
    "rat-tunnels/alcove,den",
    "--sell-trophies",
  ]);
  assert.deepEqual(r.stages[0].policies.B.route.rooms, ["rat-cellar", "den"]);
  assert.ok(r.stages[0].career.C.runs[0].rooms.includes("alcove"));
  assert.equal(r.sellTrophies, true);
  const [reserve] = await reports([
    "--class",
    "rogue",
    "--rogue-reserve",
    "--seeds",
    "0",
    "tests/fixtures/rat-tunnels.json",
  ]);
  assert.equal(reserve.rogueReserve, true);
  await assert.rejects(
    reports([...options, "--direct-rooms", "rat-tunnels/missing"]),
    /missing/,
  );
  await assert.rejects(
    reports([...options, "--trophy", "rat-tunnels/healing-potion"]),
    /trophy/,
  );
  await assert.rejects(
    reports([...options, "--trophy", "wrong-id/horn"]),
    /wrong-id/,
  );
});

function expedition(level, gold, xp, extra = []) {
  const file = structuredClone(ratlessTunnelsFile);
  file.id = "trip-" + level;
  file.recommendedLevels = { min: level, max: level };
  file.encounters[0].opponents[0].monster = "goblin-minion";
  const cellar = room(file, "rat-cellar");
  cellar.features[0].discovery = "Coins in a seam.";
  if (gold) {
    cellar.items.push({
      id: "purse",
      hiddenIn: "gnawed-sacks",
      kind: "coin",
      coins: { gp: gold },
      name: "Purse",
      description: "A purse of coins.",
    });
  }
  cellar.items.push(
    ...extra.map((item) => ({
      ...item,
      id: "prize-" + (item.gear ?? item.casterItem),
      name: "A prize",
      description: "An unusual find.",
      hiddenIn: "gnawed-sacks",
    })),
  );
  if (xp) {
    file.endings.find((e) => e.kind === "victory").xp = xp;
  }
  return { adventure: validateModule(file) };
}
const campaign = [
  expedition(1, 50, 300),
  expedition(2, 75, 600),
  expedition(3, 200, 1800),
  expedition(4, 350, 3800),
  expedition(5),
];

test("the Fighter saves for plate with the shield and chain mail worn through both late levels", () => {
  const { stages } = comparePreparation(campaign, {
    classId: "fighter",
    seeds: [0],
  });
  const [, , , four, five] = stages;
  const chain = stages[2].career.B.runs[0];
  assert.equal(chain.market.before, 11500);
  assert.equal(chain.market.spent, 7500);
  assert.deepEqual(chain.used.gear, ["equip:chain-mail"]);
  assert.equal(chain.market.goal.offer, "buy:plate");
  assert.equal(chain.market.goal.bank, 4000);
  assert.deepEqual(four.career.B.runs[0].loadout.equipment, [
    "chain-mail",
    "shield",
    "mace",
  ]);
  assert.equal(four.career.B.runs[0].market.spent, 0);
  assert.equal(five.career.B.runs[0].level, 5);
  assert.equal(five.career.B.runs[0].startingXp, 6600);
  assert.deepEqual(five.career.A.runs[0].loadout.equipment, [
    "leather",
    "mace",
  ]);
  assert.equal(five.equipment[0].AB.matches, 1);
  assert.equal(five.level.changes.from, 4);
  assert.equal(five.level.changes.to, 5);
});

test("a Rogue can buy a reserve instead of the bow and still upgrade armour at three", () => {
  const { stages } = comparePreparation(campaign, {
    classId: "rogue",
    seeds: [0],
    rogueReserve: true,
  });
  const second = stages[1].career;
  assert.deepEqual(second.A.runs[0].trades, []);
  for (const profile of [second.B, second.C]) {
    const [arrival] = profile.runs;
    assert.deepEqual(
      arrival.trades.map((t) => t.offer),
      ["buy:potion-of-healing"],
    );
    assert.equal(arrival.purse, 0);
    assert.equal(arrival.resources.shots, 0);
    assert.ok(arrival.used.weapons.includes("Shortsword"));
  }
  assert.deepEqual(stages[2].career.B.runs[0].used.gear, [
    "equip:studded-leather",
  ]);
});

test("a Rogue moves from archery to two blades, using a real magical find on this trip and the next", () => {
  const steps = campaign.slice();
  steps[2] = expedition(3, 200, 1800, [
    { kind: "gear", gear: "shortsword-plus-1" },
  ]);
  const { stages } = comparePreparation(steps, {
    classId: "rogue",
    seeds: [0],
  });
  const first = stages[2].career.B.runs[0];
  assert.equal(first.market.spent, 4500);
  assert.ok(first.used.gear.includes("equip:studded-leather"));
  assert.ok(first.used.weapons.includes("+1 Shortsword"));
  const next = stages[3];
  assert.deepEqual(next.career.B.runs[0].loadout.equipment, [
    "studded-leather",
    "shortsword-plus-1",
    "dagger",
  ]);
  assert.ok(
    next.equipment[0].AB.pairs[0].after.used.weapons.includes("+1 Shortsword"),
  );
  assert.ok(
    !next.equipment[0].AB.pairs[0].before.used.weapons.includes(
      "+1 Shortsword",
    ),
  );
});

test("training and the purse determine the Cleric upgrade, and a retained scroll is consumed only once", () => {
  for (const divineOrder of ["protector", "thaumaturge"]) {
    const { stages } = comparePreparation(campaign, {
      classId: "cleric",
      divineOrder,
      seeds: [0],
    });
    const handoff = stages[2].career.B.runs[0];
    assert.ok(
      stages
        .at(-1)
        .career.B.runs[0].used.scrollSpells.includes("spirit-guardians"),
    );
    if (divineOrder === "protector") {
      assert.equal(handoff.market.spent, 7500);
      assert.ok(handoff.used.gear.includes("equip:chain-mail"));
      assert.equal(handoff.used.armour[0].strengthShortfall.strength, 13);
    } else {
      assert.equal(handoff.market.spent, 5000);
      assert.equal(handoff.used.gear.length, 0);
      assert.deepEqual(handoff.used.scrollSpells, ["guiding-bolt"]);
      assert.ok(
        !handoff.remainingItems.some((i) => i.scroll === "guiding-bolt"),
      );
    }
  }
});

test("a Wizard carries the actual wand and Pearl into the finale and regains a slot before combat", () => {
  const steps = campaign.slice();
  steps[2] = expedition(3, 200, 1800, [
    { kind: "caster-item", casterItem: "wand-of-the-war-mage-plus-1" },
  ]);
  steps[3] = expedition(4, 350, 3800, [
    { kind: "caster-item", casterItem: "pearl-of-power" },
  ]);
  const { stages } = comparePreparation(steps, {
    classId: "wizard",
    seeds: [0],
  });
  const final = stages.at(-1);
  assert.deepEqual(final.career.A.runs[0].attuned, []);
  const wizard = final.career.B.runs[0];
  assert.deepEqual(wizard.attuned, [
    "wand-of-the-war-mage-plus-1",
    "pearl-of-power",
  ]);
  assert.deepEqual(wizard.used.regainedSlots, [1]);
  assert.deepEqual(wizard.used.scrollSpells, ["lightning-bolt"]);
  const pair = final.equipment[0].AB.pairs[0];
  assert.equal(pair.before.resources.slotsRegained, 0);
  assert.equal(pair.after.resources.slotsRegained, 1);
  assert.deepEqual(final.level.pairs[0].before.attuned, []);
  assert.deepEqual(final.level.pairs[0].after.attuned, []);
});

test("a reserve appears separately from spending and use, with no review verdict on tiny samples", () => {
  const { stages } = comparePreparation(campaign, {
    classId: "fighter",
    seeds: [0],
  });
  const final = stages.at(-1);
  assert.equal(final.career.C.meanResources.townPotionsLeft, 2);
  assert.equal(final.career.C.meanResources.townPotionsUsed, 0);
  assert.equal(final.career.C.meanTownReservesPerStarter, 2);
  assert.equal(final.equipment[0].BC.bothWon.delta.townPotionsLeft, 1);
  assert.equal(final.equipment[0].BC.review, null);
  const stacked = comparePreparation(campaign, {
    classId: "fighter",
    seeds: [0],
    stockpile: true,
  }).stages.at(-1);
  assert.equal(stacked.career.B.meanResources.townPotionsLeft, 11);
  assert.equal(stacked.career.B.meanResources.townPotionsUsed, 0);
  assert.equal(stacked.career.B.meanPurse, 4000);
});

test("the pilot review distinguishes extra reserves from wins and notes repeated arrivals", () => {
  const { stages } = comparePreparation(campaign.slice(0, 2), {
    classId: "fighter",
    seeds: [0],
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5 },
    trialSeeds: Array.from({ length: 200 }, (_, i) => i),
  });
  const { BC } = stages[1].equipment[0];
  assert.equal(BC.matches, 1);
  assert.equal(BC.trials, 200);
  assert.equal(BC.review.retainedSupply, true);
  assert.equal(BC.review.netWins, false);
});

test("at the cap the Fighter uses a real affordable fallback and preserves plate as the savings goal", () => {
  const { stages } = comparePreparation(campaign, {
    classId: "fighter",
    seeds: [0],
  });
  const last = stages.at(-1).career.B;
  assert.equal(last.purchases["buy:potion-of-greater-healing"], 1);
  assert.equal(last.meanSpend, 20000);
  assert.equal(last.meanPurse, 39000);
  assert.equal(last.runs[0].market.goal.offer, "buy:plate");
  assert.equal(last.runs[0].market.goal.bank, 39000);
  assert.equal(last.runs[0].resources.townPotionsUsed, 0);
});

test("the upper recommendation can project earned gear without claiming an extra arrival", () => {
  const candidate = structuredClone(ratlessTunnelsFile);
  candidate.recommendedLevels = { min: 3, max: 4 };
  const { stages } = comparePreparation(
    [...campaign.slice(0, 2), { adventure: validateModule(candidate) }],
    { classId: "fighter", seeds: [0] },
  );
  const reached = stages.at(-1);
  const [three, four] = reached.equipment;
  assert.equal(three.AB.matches, 1);
  assert.equal(three.projection, null);
  assert.equal(four.AB.matches, 0);
  assert.equal(four.AB.trials, 0);
  assert.deepEqual(four.AB.missing, [{ seed: 0, A: 3, B: 3 }]);
  assert.equal(four.projection.from, 3);
  const pair = four.projection.AB.pairs[0];
  assert.equal(pair.before.level, 4);
  assert.equal(pair.after.level, 4);
  assert.equal(pair.origin, 0);
  assert.deepEqual(pair.after.loadout, three.AB.pairs[0].after.loadout);
  assert.deepEqual(reached.career.B.levels, { 3: 1 });
});

test("a Fighter banking enough for the live price wears plate before the last fight", () => {
  const steps = campaign.slice();
  steps[2] = expedition(3, 250, 1800);
  steps[3] = expedition(4, 450, 3800);
  const { stages } = comparePreparation(steps, {
    classId: "fighter",
    seeds: [0],
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5 },
  });
  const final = stages.at(-1).career.B.runs[0];
  assert.equal(final.market.before, 78250);
  assert.equal(final.market.spent, 75000);
  assert.equal(final.purse, 3250);
  assert.deepEqual(final.used.gear, ["equip:plate"]);
  assert.equal(final.used.armour[0].armorClass, 21);
});
