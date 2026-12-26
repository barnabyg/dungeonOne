import assert from "node:assert/strict";
import test from "node:test";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  playAdventure,
  regionSweeps,
  requiredPath,
} from "../dist/balance-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";
import { TEST_FIGHTER } from "../dist/test-fighter-5e.js";
import { replayFifthTrace } from "../dist/trace-5e.js";

const gold = await loadFifthAdventure("adventures/5e/goblin-kings-gold.json");

test("the shortest descent, watched road and every sweep plan a treasury victory", () => {
  const [road] = gold.routes;
  const sweeps = regionSweeps(gold);
  assert.equal(road.id, "watched-road");
  assert.deepEqual(
    sweeps.map(({ region }) => region),
    ["mine", "warrens", "halls"],
  );
  for (const path of [undefined, road, ...sweeps]) {
    const { objective, departure, roomIds } = requiredPath(gold, path);
    assert.equal(objective, "victory");
    assert.equal(departure?.planned, true);
    assert.deepEqual(roomIds.slice(-3), ["throne", "treasury", "service-exit"]);
  }
  assert.deepEqual(requiredPath(gold).roomIds, [
    "mine-entrance",
    "sorting-shed",
    "loading-bay",
    "landing",
    "warrens-crossing",
    "chasm",
    "gate",
    "gallery",
    "royal-doors",
    "throne",
    "treasury",
    "service-exit",
  ]);
  const watched = requiredPath(gold, road).roomIds;
  assert.ok(watched.includes("cart-tracks") && watched.includes("guard-post"));
});

test("the branch-free victory still pays scaled XP, coin and valuables on Scarce", () => {
  const seed = 1;
  const settings = {
    ...DEFAULT_SETTINGS,
    itemsFound: "scarce",
    xpRate: 0.5,
    treasureFound: 150,
  };
  const runtime = createFifthRuntime(gold, TEST_FIGHTER, {}, settings, seed);
  const { outcome, roomIds, settlement } = playAdventure(
    runtime,
    "avoid-optional",
    seed,
  );
  assert.equal(outcome, "victory");
  assert.deepEqual(roomIds, requiredPath(gold).roomIds);
  assert.deepEqual(
    settlement.xp.map((award) => award.xp),
    [25, 150],
  );
  assert.equal(settlement.possessions.purse, 2250);
  assert.deepEqual(
    settlement.finds.map((find) => [find.name, find.value]),
    [
      ["Grubnak's crown", 3750],
      ["Turquoise", 1500],
      ["Drinking horn", 3750],
    ],
  );
});

// The browser takes the shortcuts. These traces follow the marked descent
// through all three watches, with and without the other guarded prizes.
for (const { route, seed, detours, xp, gp } of [
  { route: "all three watches", seed: 1, detours: false, xp: 450, gp: 75 },
  {
    route: "all nine fights including the called sentry",
    seed: 460,
    detours: true,
    xp: 660,
    gp: 100,
  },
]) {
  test(`replay a win through ${route} for ${xp} XP and ${gp} gp in coin and valuables`, async () => {
    const { run, click, move, fight, operate, recover, blocked } = expedition(
      gold,
      seed,
    );
    move("sorting-shed");
    fight("cart-tracks");
    if (detours) {
      recover("track-sentry", "office-key");
      move("sorting-shed");
      click({ type: "unlock", doorId: "office-lock" });
      move("office");
      recover("desk", "savings");
      move("sorting-shed");
      move("cart-tracks");
      move("shaft");
      fight("nest");
      recover("cocoon", "nest-silver");
      move("shaft");
      move("cart-tracks");
    }
    move("loading-bay");
    operate("Add a basket");
    operate("Add a basket");
    operate("Try the brake");
    move("landing");
    fight("guard-post");
    if (detours) {
      fight("barracks");
      recover("strongbox", "barracks-pay");
      move("guard-post");
    }
    move("warrens-crossing");
    const examine = (targetId) => click({ type: "examine", targetId });
    if (detours) {
      move("farm");
      examine("bowls");
      move("warrens-crossing");
    }
    move("chasm");
    if (detours) {
      examine("winch");
      operate("Lower middle lever");
      operate("Try the winch");
      operate("Try the winch");
      blocked("gate");
      fight("rope-bridge");
      fight("shrine");
      recover("offering-bowl", "shrine-silver");
      move("rope-bridge");
      move("chasm");
      operate("Raise middle lever");
    }
    operate("Lower left lever");
    operate("Lower right lever");
    operate("Try the winch");
    move("gate");
    move("gallery");
    if (detours) {
      examine("procession");
      examine("hollow-plinth");
    }
    fight("pillars");
    if (detours) {
      move("crypt");
      examine("effigy");
      fight("tomb");
      recover("casket", "agate");
      move("crypt");
      move("pillars");
    }
    move("royal-doors");
    if (detours) {
      examine("seal");
    }
    blocked("throne");
    operate("Turn left disc back to hammer");
    operate("Turn centre disc back to pick");
    operate("Turn right disc back to crown");
    operate("Press the seal");
    fight("throne");
    blocked("treasury");
    recover("grubnak", "royal-key");
    recover("throne-back", "crown");
    click({ type: "unlock", doorId: "treasury-lock" });
    move("treasury");
    recover("gem-case", "turquoise");
    recover("drinking-stand", "horn");
    recover("chest", "caravan-gold");
    move("service-exit");
    click({ type: "leave", roomId: "service-exit" });
    const replay = await replayFifthTrace(
      JSON.parse(JSON.stringify(run.trace)),
      [gold],
    );
    assert.equal(replay.state.status, "victory");
    assert.deepEqual(replay.state, run.session.state);
    if (detours) {
      for (const id of [
        "bowls",
        "winch",
        "procession",
        "hollow-plinth",
        "effigy",
        "seal",
      ]) {
        assert.ok(run.session.runtime.discoveryMade(replay.state, id), id);
      }
    }
    const settlement = run.session.runtime.projectSettlement(replay.state);
    assert.equal(
      settlement.xp.reduce((sum, award) => sum + award.xp, 0),
      xp,
    );
    const coins = settlement.coin.reduce((sum, entry) => sum + entry.copper, 0);
    const valuables = settlement.finds.reduce(
      (sum, find) => sum + find.value,
      0,
    );
    assert.equal(coins + valuables, gp * 100);
  });
}
