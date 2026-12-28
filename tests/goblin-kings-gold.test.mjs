import assert from "node:assert/strict";
import test from "node:test";
import { reports, render } from "../scripts/compare-preparation-5e.mjs";
import { comparePreparation } from "../dist/compare-preparation-5e.js";
import { validateModule } from "./fixtures/bestiary.mjs";
import { readFile, writeFile } from "node:fs/promises";
import { startFifthBrowserServer } from "../dist/browser-5e-server.js";
import { FifthSession, startFifthAdventure } from "../dist/session-5e.js";
import { withLibrary } from "./fixtures/library.mjs";
import {
  lintelBarrow,
  ratlessTunnels,
  ratlessTunnelsFile,
} from "./fixtures/modules.mjs";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import {
  playAdventure,
  percentileCharacters,
  characterAtLevel,
  regionSweeps,
  requiredPath,
} from "../dist/balance-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import {
  CHARACTER_FILE_KIND,
  FIFTH_LIBRARY_FORMAT,
} from "../dist/character-library-5e.js";
import { characterCarrying } from "../dist/character-5e.js";
import {
  prepareForAdventure,
  playProfileAdventure,
} from "../dist/preparation-5e.js";
import { expedition } from "./fixtures/gold-expedition.mjs";
import { TEST_FIGHTER, TEST_FIGHTER_CHOICES } from "../dist/test-fighter-5e.js";
import { miraAt3 } from "./fixtures/level-3-casters.mjs";
import {
  FifthTraceRun,
  replayFifthTrace,
  verifyFifthTraceFile,
  writeFifthTrace,
} from "../dist/trace-5e.js";

const gold = await loadFifthAdventure("adventures/5e/goblin-kings-gold.json");

test("the built-in browser refuses every retired start without changing the library", async () => {
  await withLibrary(async (library, ada, revision) => {
    const before = await readFile(library.path);
    const server = await startFifthBrowserServer({
      libraryPath: library.path,
      seed: 7,
    });
    try {
      for (const adventureId of [
        "abandoned-delve",
        "bell-twice",
        "bramblecote-cider-house",
        "coldwater-weirgate",
        "last-shift-at-cinder-mint",
        "thornwood-lodge",
        "well-of-the-hollow-moon",
      ]) {
        const response = await fetch(server.url + "/api/5e/adventures/start", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: server.url },
          body: JSON.stringify({ revision, characterId: ada.id, adventureId }),
        });
        assert.equal(response.status, 409, adventureId);
        assert.match(
          (await response.json()).error,
          /no such adventure/iu,
          adventureId,
        );
      }
      assert.deepEqual(await readFile(library.path), before);
    } finally {
      await server.close();
    }
  });
});

test("a missing or changed adventure cannot displace another character's unchanged Gold session (#746)", async () => {
  await withLibrary(async (library, ada, revision) => {
    const start = async (name, adventure) => {
      const draft = await library.startCreation();
      const created = await library.create(
        name,
        TEST_FIGHTER_CHOICES,
        draft.revision,
      );
      return startFifthAdventure(
        library,
        7,
        created.characters.at(-1).sheet.id,
        adventure,
        created.revision,
      );
    };
    const missing = await startFifthAdventure(
      library,
      7,
      ada.id,
      lintelBarrow,
      revision,
    );
    const changed = await start("Bea", ratlessTunnels);
    const active = await start("Cal", gold);
    active.act({ type: "move", destinationId: "sorting-shed" }, "click");
    await active.persist();
    const copies = () =>
      Promise.all(
        [library.path, missing.path, changed.path, active.path].map((path) =>
          readFile(path),
        ),
      );
    const before = await copies();
    const server = await startFifthBrowserServer({
      libraryPath: library.path,
      seed: 7,
      adventures: [gold, { ...ratlessTunnels, title: "Changed Tunnels" }],
      qualifies: () => true,
    });
    try {
      const resume = async (save) =>
        (
          await fetch(server.url + "/api/5e/session", {
            method: "POST",
            headers: { "Content-Type": "application/json", Origin: server.url },
            body: JSON.stringify({ sessionId: save.id }),
          })
        ).json();
      for (const [save, reason] of [
        [missing, /does not have/],
        [changed, /different version of Changed Tunnels/],
      ]) {
        const { error } = await resume(save);
        assert.match(error, reason);
        assert.ok(error.includes(save.path));
        assert.ok(error.includes(save.adventure.id));
        assert.match(error, /matching build.*Move it aside.*pending rewards/);
      }
      const { session } = await resume(active);
      assert.equal(session.id, active.id);
      assert.equal(session.room.id, "sorting-shed");
      assert.deepEqual(await copies(), before);
    } finally {
      await server.close();
    }
  });
});

test("Gold preserves saves and traces when an older untrained spell cast no longer replays", async () => {
  await withLibrary(async (library) => {
    const path = library.sessionPath("b".repeat(32));
    const trace = path + ".trace";
    const protector = {
      ...miraAt3(),
      equipment: ["mace", "chain-mail", "shield"],
    };
    const session = await FifthSession.create(
      path,
      "b".repeat(32),
      3,
      gold,
      protector,
    );
    const run = new FifthTraceRun(session);
    const { result } = run.click({
      type: "cast",
      actorId: "pc",
      targetIds: ["pc"],
      spellId: "guidance",
    });
    assert.equal(result.rejection, undefined);
    await session.persist();
    await writeFifthTrace(trace, run.trace);
    assert.deepEqual(
      (await FifthSession.load(path, [gold])).state,
      session.state,
    );
    assert.deepEqual(
      (await verifyFifthTraceFile(trace, [gold])).state,
      session.state,
    );

    // Before d8e6b30 a Thaumaturge in chain mail recorded the same Guidance
    // turn as a Protector. Only the starting character differed.
    const old = {
      ...protector,
      divineOrder: "thaumaturge",
      spells: {
        ...protector.spells,
        cantrips: [...protector.spells.cantrips, "thaumaturgy"],
      },
    };
    for (const [file, load, guidance] of [
      [
        path,
        () => FifthSession.load(path, [gold]),
        /copy.*library.*adventure directory.*matching build.*Move it aside.*Abandon.*pending rewards/i,
      ],
      [
        trace,
        () => verifyFifthTraceFile(trace, [gold]),
        /diverged at turn 1.*copy.*matching build.*Move it aside/i,
      ],
    ]) {
      const bytes = JSON.stringify({
        ...JSON.parse(await readFile(file, "utf8")),
        character: old,
      });
      await writeFile(file, bytes);
      await assert.rejects(load, ({ message }) => {
        assert.ok(message.includes(file), message);
        assert.ok(message.includes(gold.id), message);
        assert.match(message, guidance);
        return true;
      });
      assert.equal(await readFile(file, "utf8"), bytes);
    }
  });
});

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
      blocked("gallery");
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
    assert.ok(
      run.click({ type: "use-on", itemId: "crown", featureId: "chest" }).result
        .rejection,
    );
    move("service-exit");
    click({ type: "leave", roomId: "service-exit" });
    const replay = await replayFifthTrace(
      JSON.parse(JSON.stringify(run.trace)),
      [gold],
    );
    assert.equal(replay.state.status, "victory");
    assert.equal(replay.state.endingId, "divided");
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

function starter(classId) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  return characterAtLevel(dice, 1, undefined, false, undefined, classId);
}

test("Gold pays the direct shopper from actual finds and keeps the crown (#757)", () => {
  const { run, settled } = playProfileAdventure(
    gold,
    starter("fighter"),
    62,
    "B",
  );
  assert.equal(run.outcome, "victory");
  assert.equal(settled.level, 2);
  assert.equal(settled.purse, 1500);
  const { sheet, trades } = prepareForAdventure(settled, "B");
  assert.deepEqual(
    trades.map((t) => t.offer),
    [
      "trade:goblin-kings-gold/turquoise",
      "trade:goblin-kings-gold/horn",
      "buy:shield",
    ],
  );
  assert.deepEqual(
    sheet.treasure.map((t) => t.id),
    ["goblin-kings-gold/crown"],
  );
  assert.equal(sheet.purse, 4000);
  assert.deepEqual(sheet.stowed, ["shield"]);
});

test("the same Fighter can exhaust Gold's detours, with only the optional finds paying for the potion (#757)", () => {
  const hero = starter("fighter");
  const [a, b, c] = ["A", "B", "C"].map((profile) => {
    const { run, settled, events } = playProfileAdventure(
      gold,
      hero,
      0,
      profile,
    );
    assert.equal(run.outcome, "victory", profile);
    if (profile === "A") {
      assert.equal(
        events.some((e) => e.type === "potion"),
        false,
      );
    }
    return { ...prepareForAdventure(settled, profile), run };
  });
  assert.deepEqual(a.trades, []);
  assert.deepEqual(a.sheet.equipment, hero.equipment);
  assert.equal(a.sheet.level, c.sheet.level);
  assert.deepEqual(a.sheet.abilities, c.sheet.abilities);
  assert.deepEqual(a.run.roomIds, b.run.roomIds);
  assert.equal(b.run.roomIds.includes("nest"), false);
  assert.ok(c.run.roomIds.includes("nest"));
  assert.equal(c.sheet.purse, 1500);
  assert.equal(c.trades.at(-1).offer, "buy:potion-of-healing");
  assert.deepEqual(
    c.sheet.treasure.map((t) => t.id),
    ["goblin-kings-gold/crown"],
  );
});

test("a town shield stays stowed until the Fighter equips it before the fight (#757)", () => {
  const { settled } = playProfileAdventure(gold, starter("fighter"), 62, "B");
  const { sheet } = prepareForAdventure(settled, "B");
  const { events } = playProfileAdventure(ratlessTunnels, sheet, 0, "B");
  assert.ok(
    events.some(
      (e) => e.type === "gear" && e.change === "equip" && e.item === "shield",
    ),
  );
});

test("the Rogue switches to melee after firing the last arrow in a fight", () => {
  const { settled } = playProfileAdventure(gold, starter("rogue"), 1, "B");
  const { sheet } = prepareForAdventure(settled, "B");
  const { events } = playProfileAdventure(
    ratlessTunnels,
    { ...sheet, ammunition: { ...sheet.ammunition, arrows: 1 } },
    3,
    "B",
  );
  const shot = events.findIndex(
    (e) =>
      e.type === "attack" && e.weapon === "Shortbow" && e.ammunition.left === 0,
  );
  assert.ok(shot >= 0);
  const rest = events.slice(shot + 1);
  assert.ok(
    rest.some(
      (e) =>
        e.type === "gear" && e.change === "swap" && e.item === "shortsword",
    ),
  );
  assert.ok(
    rest.some((e) => e.type === "attack" && e.weapon === "Shortsword" && e.hit),
  );
});

test("the Rogue fires the bow and the casters read their town scrolls, spending no slot (#757)", () => {
  for (const [classId, seed, offer, price] of [
    ["rogue", 1, "buy:shortbow+arrows", "26 gp"],
    ["cleric", 13, "buy:scroll-cure-wounds", "50 gp"],
    ["wizard", 1, "buy:scroll-magic-missile", "50 gp"],
  ]) {
    const { settled } = playProfileAdventure(gold, starter(classId), seed, "B");
    const { sheet, trades } = prepareForAdventure(settled, "B");
    assert.equal(trades.at(-1).offer, offer);
    assert.equal(trades.at(-1).price, price);
    const { events } = playProfileAdventure(
      ratlessTunnels,
      sheet,
      classId === "cleric" ? 4 : 0,
      "B",
    );
    if (classId === "rogue") {
      assert.ok(
        events.some(
          (e) =>
            e.type === "gear" && e.change === "swap" && e.item === "shortbow",
        ),
      );
      assert.ok(
        events.some(
          (e) =>
            e.type === "attack" &&
            e.weapon === "Shortbow" &&
            e.ammunition.left === 19,
        ),
      );
    } else {
      const cast = events.find(
        (e) => e.type === "cast" && e.item?.kind === "scroll",
      );
      assert.equal(cast?.item.id, sheet.magicItems[0].id, classId);
      assert.equal(cast.spellId, sheet.magicItems[0].scroll);
      assert.equal(cast.slot, undefined);
    }
  }
});

test("Gold never funds unaffordable upgrades or pays for them after a defeat (#757)", () => {
  const { settled } = playProfileAdventure(gold, starter("rogue"), 1, "B", {
    settings: { ...DEFAULT_SETTINGS, treasureFound: 50 },
  });
  const { sheet, trades } = prepareForAdventure(settled, "B");
  assert.equal(sheet.purse, 2500);
  assert.equal(sheet.ammunition.arrows, 0);
  assert.equal(
    trades.some((t) => t.offer.startsWith("buy:")),
    false,
  );
  const fallen = playProfileAdventure(gold, starter("fighter"), 0, "A", {
    allWatches: true,
    style: "avoid-optional",
    casting: "conserve",
  });
  assert.equal(fallen.settled, undefined);
  assert.equal(fallen.lastRoom, "guard-post");
});

test("the browser market confirms each receipt and saves the same arrival on disk (#757)", async () => {
  await withLibrary(async (library) => {
    const server = await startFifthBrowserServer({
      libraryPath: library.path,
      seed: 7,
      adventures: [gold],
    });
    try {
      for (const [cls, seed, profile] of [
        ["fighter", 62, "C"],
        ["rogue", 1, "B"],
        ["cleric", 13, "B"],
        ["wizard", 1, "B"],
      ]) {
        const { settled, run } = playProfileAdventure(
          gold,
          starter(cls),
          seed,
          profile,
        );
        assert.equal(run.encounters.filter((e) => e.id === "king").length, 1);
        assert.ok(
          run.encounters.every((e) => e.id),
          cls,
        );
        const data = await library.importCharacter(
          JSON.stringify({
            kind: CHARACTER_FILE_KIND,
            formatVersion: FIFTH_LIBRARY_FORMAT,
            sheet: settled,
          }),
          cls + ".json",
          (await library.read()).revision,
        );
        const arrival = data.characters.at(-1).sheet;
        const { sheet, trades } = prepareForAdventure(arrival, profile);
        const { weight, capacity } = characterCarrying(sheet);
        assert.ok(weight <= capacity);
        for (const { offer, price, purse } of trades) {
          const revision = (await library.read()).revision;
          const post = async (order = {}) => {
            const response = await fetch(
              server.url + "/api/5e/characters/market",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Origin: server.url,
                },
                body: JSON.stringify({
                  characterId: sheet.id,
                  revision,
                  ...order,
                }),
              },
            );
            const result = await response.json();
            assert.equal(result.error, undefined);
            return result;
          };
          const { terms } = await post();
          await post({ terms, offer, price });
          assert.equal(
            (await library.read()).characters.at(-1).sheet.purse,
            purse,
          );
        }
        assert.deepEqual(
          (await library.exportCharacter(sheet.id)).sheet,
          sheet,
        );
      }
    } finally {
      await server.close();
    }
  });
});

test("a shield changes a hit and a potion changes a defeat in the Quiet Tunnels (#757)", () => {
  const fighter = starter("fighter");
  const play = ["A", "B", "C"].map((profile) => {
    const { settled } = playProfileAdventure(gold, fighter, 0, profile);
    const { sheet } = prepareForAdventure(settled, profile);
    return (seed) => playProfileAdventure(ratlessTunnels, sheet, seed, profile);
  });
  const [a, b, c] = play.map((f) => f(15));
  const firstHit = ({ events }) => {
    const { total, armorClass, hit, damage } = events.find(
      (e) => e.type === "attack" && e.targetId === "pc",
    );
    return [total, armorClass, hit, damage];
  };
  assert.deepEqual(firstHit(a), [13, 12, true, 5]);
  assert.deepEqual(firstHit(b), [13, 14, false, 0]);
  assert.deepEqual(firstHit(c), firstHit(b));
  assert.equal(
    c.events.some((e) => e.type === "potion"),
    false,
  );
  assert.equal(c.settled.magicItems.length, 1);
  const direct = play[1](23);
  const explorer = play[2](23);
  assert.equal(direct.run.outcome, "defeat");
  assert.equal(explorer.run.outcome, "victory");
  const drank = explorer.events.find((e) => e.type === "potion");
  assert.equal(drank.itemId, c.settled.magicItems[0].id);
  assert.equal(drank.lastStand, true);
  assert.equal(drank.healing, 5);
  assert.deepEqual(explorer.settled.magicItems, []);
});

test("a Fighter without a free hand saves for a potion instead of a useless shield (#757)", () => {
  const [{ dice }] = percentileCharacters({
    classId: "fighter",
    percentiles: [5],
  });
  const hero = characterAtLevel(dice, 1, "two-daggers");
  const { settled } = playProfileAdventure(gold, hero, 62, "B");
  const { trades } = prepareForAdventure(settled, "B");
  assert.equal(trades.at(-1).offer, "buy:potion-of-healing");
});

test("the ordinary Gold journey takes the free cuts, with identical opening results on matched finds (#757)", () => {
  const hero = starter("fighter");
  const { run } = playProfileAdventure(gold, hero, 0, "A");
  assert.deepEqual(
    run.encounters.map((f) => f.id),
    ["king"],
  );
  assert.deepEqual(
    playProfileAdventure(gold, hero, 0, "B", { useFinds: false }).run,
    run,
  );
  assert.deepEqual(
    playProfileAdventure(gold, hero, 62, "B").run,
    playProfileAdventure(gold, hero, 62, "A", { useFinds: true }).run,
  );
  const road = playProfileAdventure(gold, hero, 62, "B", {
    allWatches: true,
    style: "avoid-optional",
  });
  assert.deepEqual(
    road.run.encounters.map((f) => f.id),
    ["track-watch", "post-watch", "royal-watch", "king"],
  );
});

const pilot = [
  { adventure: gold, guardian: "king" },
  {
    adventure: validateModule({
      ...ratlessTunnelsFile,
      recommendedLevels: { min: 2, max: 2 },
    }),
    guardian: "den-goblin",
  },
];

test("careers keep detour losses and only spend the survivors' earnings (#758)", () => {
  const {
    stages: [opener, next],
  } = comparePreparation(pilot, {
    classId: "fighter",
    seeds: [0, 6],
  });
  assert.equal(opener.career.C.guardianWins, 1);
  assert.deepEqual(opener.career.C.deaths, { tomb: 1 });
  assert.deepEqual(opener.career.C.branchDeaths, { tomb: 1 });
  assert.equal(next.career.C.arrivals, 1);
  assert.equal(next.career.C.victoriesPerStarter, 0.5);
  assert.equal(next.career.C.victoriesPerArrival, 1);
  assert.deepEqual(next.career.C.runs[0].trades.map((t) => t.offer).slice(-2), [
    "buy:shield",
    "buy:potion-of-healing",
  ]);
  assert.equal(next.career.C.runs[0].purse, 1500);
  assert.equal(next.career.C.runs[0].startingXp, 585);
  assert.equal(next.career.B.runs[0].startingXp, 350);
  assert.equal(next.career.B.arrivals, 2);
  assert.equal(next.career.B.runs[0].purse, 4000);
});

test("paired encounters separate real matches from reuse and expose equal wins with unequal cost (#758)", () => {
  const {
    stages: [, next],
  } = comparePreparation(pilot, {
    classId: "fighter",
    seeds: [0, 6],
    trialSeeds: [15, 23],
  });
  const { AB, BC } = next.equipment[0];
  assert.equal(AB.matches, 2);
  assert.equal(BC.matches, 1);
  assert.deepEqual(BC.missing, [{ seed: 6, B: 2, C: null }]);
  assert.deepEqual(
    BC.pairs.map((p) => [p.origin, p.before.seed]),
    [
      [0, 15],
      [0, 23],
    ],
  );
  assert.equal(BC.gains, 1);
  assert.equal(BC.reversals, 0);
  assert.equal(BC.points, 50);
  assert.equal(BC.pairs[1].after.resources.potions, 1);
  assert.equal(BC.pairs[1].after.used.potions[0].healing, 5);
  const [same] = AB.pairs;
  assert.equal(same.before.outcome, "victory");
  assert.equal(same.after.outcome, "victory");
  assert.ok(same.after.resources.hp > same.before.resources.hp);
  assert.equal(AB.bothWon.delta.hp, 5);
  assert.deepEqual(same.before.firstAttack, {
    total: 13,
    armorClass: 12,
    damage: 5,
  });
  assert.deepEqual(same.after.firstAttack, {
    total: 13,
    armorClass: 14,
    damage: 0,
  });
  assert.deepEqual(same.after.used.gear, ["equip:shield"]);
});

test("an under-level trial uses legal shared gear even when no career can reach the recommended level (#758)", () => {
  const {
    stages: [, next],
    kit,
    divineOrder,
  } = comparePreparation(pilot, {
    classId: "cleric",
    divineOrder: "thaumaturge",
    kit: "club-and-shield",
    seeds: [12],
    settings: { ...DEFAULT_SETTINGS, xpRate: 0.5 },
  });
  assert.equal(kit, "club-and-shield");
  assert.equal(divineOrder, "thaumaturge");
  assert.equal(next.equipment[0].BC.trials, 0);
  assert.equal(next.equipment[0].BC.points, null);
  assert.equal(next.career.B.victoriesPerArrival, null);
  assert.deepEqual(next.career.B.stalls, [12]);
  const {
    changes,
    pairs: [{ before, after }],
  } = next.level;
  assert.deepEqual([before.level, after.level], [1, 2]);
  assert.deepEqual(before.loadout, after.loadout);
  assert.deepEqual(changes.spells.slots, { before: [2], after: [3] });
  assert.ok(changes.features.some((f) => f.id === "channel-divinity"));
  assert.ok(changes.maxHp.after > changes.maxHp.before);
});

test("market sensitivities charge the real quotes and distinguish spare supplies from use (#758)", () => {
  const {
    stages: [, next],
  } = comparePreparation(pilot, {
    classId: "fighter",
    seeds: [0],
    trialSeeds: [15],
    settings: { ...DEFAULT_SETTINGS, merchantPrices: 0.5 },
    stockpile: true,
  });
  const run = next.career.B.runs[0];
  assert.equal(run.market.before, 1500);
  assert.equal(run.market.spent, 3000);
  assert.equal(run.purse, 2000);
  assert.equal(run.loadout.magicItems.length, 1);
  assert.equal(next.career.C.runs[0].loadout.magicItems.length, 2);
  assert.equal(next.equipment[0].BC.pairs[0].after.resources.potions, 0);
  assert.equal(next.equipment[0].BC.pairs[0].after.remainingItems.length, 2);
});

test("designer report identifies the selected policies, controlled runs and actual caster use (#758)", async () => {
  const path = "adventures/5e/goblin-kings-gold.json";
  const args = [
    "--class",
    "wizard",
    "--seeds",
    "9",
    "--trials",
    "0",
    "--set",
    "merchantPrices=0.5",
    path,
    "tests/fixtures/goblin-band.json",
  ];
  const [report] = await reports(args);
  const [goldRun, band] = report.stages;
  assert.equal(report.settings.merchantPrices, 0.5);
  assert.equal(goldRun.policies.C.route.id, "thorough");
  assert.equal(goldRun.career.B.guardianWins, 1);
  assert.equal(band.policies.B.style, "avoid-optional");
  const run = band.equipment[0].AB.pairs[0].after;
  assert.equal(run.fights.length, 1);
  assert.equal(run.fights[0].id, "goblin-band");
  assert.equal(run.used.scrolls.length, 1);
  const text = render(report);
  assert.match(text, /goblin-band/);
  assert.match(text, /A.*B.*match/);
  assert.match(text, /reversals/);
  await assert.rejects(reports(["--seeds", "9,9", path]), /seed/i);
  await assert.rejects(
    reports(["--qualify", "--trials", "1", path]),
    /qualify/i,
  );
});

test("the report keeps paired reversals and a shield that stays stowed (#758)", async () => {
  const [result] = await reports([
    "--class",
    "fighter",
    "--seeds",
    "0,6",
    "--trials",
    "0,1,4",
    "--guardian",
    "goblin-band",
    "--set",
    "lastStand=automatic",
    "adventures/5e/goblin-kings-gold.json",
    "tests/fixtures/goblin-band.json",
  ]);
  const { level, career } = result.stages[1];
  assert.deepEqual([level.gains, level.reversals, level.points], [1, 1, 0]);
  assert.equal(level.bothWon.delta.hp, 3);
  assert.equal(career.B.purchases["buy:shield"], 2);
  assert.deepEqual(career.B.gearChanges, {});
  assert.equal(career.B.meanSpend, 1000);
  assert.equal(career.B.meanPurse, 4000);
});
