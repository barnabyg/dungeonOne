import { DEFAULT_SETTINGS } from "../dist/settings-5e.js";
import { journey } from "./fixtures/module-journey.mjs";
import { journalView } from "../dist/journal-5e.js";
import { endingText } from "../dist/adventure-ending-5e.js";
// The Well of the Hollow Moon's content, played through the runtime (#643):
// the wardens' gauge, as the owner approved it on #634. The moon is the
// float of a flood gauge whose chain pin was filed; the character sells it
// or leaves it and mends the chain with the brass pilot float, and the two
// endings rule each other out. The browser journeys are in
// hollow-moon-browser.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import {
  characterAtLevel,
  GATE_CLASSES,
  GATE_STYLE,
  percentileCharacters,
  PLAY_STYLES,
  playAdventure,
  REACTION_POLICIES,
  regionSweeps,
  WEAKEST_PERCENTILE,
} from "../dist/balance-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { firstJourney, routeAction, xpOf } from "./fixtures/module-journey.mjs";

const well = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "well-of-the-hollow-moon",
);
const level5 = testFighterAt(5);
const moves = (...rooms) => rooms.map((id) => ["move", id]);
const MENDED = "the-moon-at-the-rim";
const SOLD = "moon-in-daylight";

// The gauge walk with the lure wound, to the cup by the worn pivot, which
// reading the model upstairs decides with no roll: the float is kept.
const TO_THE_CUP = [
  ...moves("echo-lip", "split-basin"),
  ["examine", "cutaway-basin"],
  ...moves("tilted-gauge", "lip-stair", "drip-landing", "white-seam"),
  ["examine", "wind-the-lure"],
  ...moves(
    "silk-curtain",
    "chalk-shelf",
    "siphon-bell",
    "sluice-stair",
    "rib-bridge",
    "high-rib",
    "daylight-fissure",
    "chain-stair",
    "chain-foot",
    "stillwater-cell",
  ),
  ["examine", "float-cradle"],
  ["take", "brass-pilot-float"],
  ...moves("chain-foot", "moon-dial"),
  ["examine", "worn-pivot"],
  ...moves("balance-tube", "moon-cup"),
  ["examine", "stone-cup"],
];
const BACK_TO_THE_CHAIN = moves(
  "balance-tube",
  "moon-dial",
  "chain-foot",
  "chain-stair",
);
const MEND = ["use", "knocking-link", "brass-pilot-float"];

const mendOffered = (runtime, state) =>
  runtime
    .projectActions(state)
    .some(
      ({ action, available, target }) =>
        action === "use-on" &&
        available &&
        target?.id === "knocking-link" &&
        state.inventory.includes("brass-pilot-float"),
    );

/** Plays `steps` from `state`, returning each step's rejection, if any. */
function tryRoute(runtime, state, steps) {
  let now = state;
  for (const step of steps) {
    const result = runtime.handleAction(now, routeAction(step));
    if (result.rejection !== undefined) {
      return { state: now, refused: step };
    }
    now = result.state;
  }
  return { state: now };
}

test("the mender keeps the float, sees the cup, mends the chain and leaves by the fissure for The Warning's 700 XP", () => {
  const { state, runtime } = firstJourney(
    well,
    level5,
    [
      ...TO_THE_CUP,
      ...BACK_TO_THE_CHAIN,
      MEND,
      ...moves("daylight-fissure"),
      ["leave", "daylight-fissure"],
    ],
    ({ status }) => status !== "playing",
  );
  assert.equal(state.endingId, MENDED);
  assert.ok(state.flags.includes("gauge-mended"));
  assert.ok(!state.flags.includes("moon-claimed"));
  // The float went into the chain; the moon was left; the bearings stay fixed.
  assert.ok(!state.inventory.includes("brass-pilot-float"));
  assert.ok(!state.inventory.includes("hollow-moon"));
  assert.ok(!state.inventory.includes("socket-coral"));
  assert.deepEqual(xpOf(runtime, state), [["The Warning", 700]]);
});

test("the worn pivot opens the hatch with no roll once the model's pivot is read, keeping the float", () => {
  const pivot = well.rooms
    .find(({ id }) => id === "moon-dial")
    .features.find(({ id }) => id === "worn-pivot");
  assert.deepEqual(pivot.check.noRollWhen, {
    type: "discovered",
    feature: "cutaway-basin",
    name: "the model's pivot",
  });
  assert.deepEqual(
    pivot.check.approaches.map(({ skill, dc }) => [skill, dc]),
    [
      ["investigation", 14],
      ["arcana", 14],
      ["perception", 14],
      ["survival", 14],
    ],
  );
  const { state } = firstJourney(
    well,
    level5,
    TO_THE_CUP.slice(
      0,
      TO_THE_CUP.findIndex(([, id]) => id === "worn-pivot") + 1,
    ),
    ({ status, flags }) =>
      status === "playing" && flags.includes("hatch-released"),
  );
  assert.ok(state.inventory.includes("brass-pilot-float"));
});

test("mend, then take: once the chain is mended no way leads back to the moon", () => {
  const destinations = (runtime, state) =>
    runtime
      .projectActions(state)
      .filter(({ action, available }) => action === "move" && available)
      .map(({ target }) => target.id);
  // Down from the mended chain, past the gallery's spiders: the bars are
  // down across the way to the dial and the sump to the balance tube, the
  // only ways into the rooms around the cup (the hatch, the nest and the
  // tube all lie beyond them).
  const { state, runtime } = firstJourney(
    well,
    level5,
    [
      ...TO_THE_CUP,
      ...BACK_TO_THE_CHAIN,
      MEND,
      ...moves("chain-foot", "stillwater-cell", "shed-skin-gallery"),
    ],
    ({ status, roomId }) =>
      status === "playing" && roomId === "shed-skin-gallery",
  );
  assert.ok(state.flags.includes("gauge-mended"));
  assert.deepEqual(destinations(runtime, state), ["stillwater-cell"]);
  const atFoot = tryRoute(
    runtime,
    state,
    moves("stillwater-cell", "chain-foot"),
  );
  assert.equal(atFoot.refused, undefined);
  assert.deepEqual(destinations(runtime, atFoot.state).sort(), [
    "chain-stair",
    "stillwater-cell",
  ]);
  assert.notEqual(
    tryRoute(runtime, atFoot.state, moves("moon-dial")).refused,
    undefined,
  );
  // Nothing else leads in: the dial, the nest, the tube and the cup are
  // reached only through those two passages.
  const sealed = new Set([
    "moon-dial",
    "blind-overflow",
    "nest-of-white-feathers",
    "balance-tube",
    "moon-cup",
  ]);
  const into = well.passages.filter(
    ({ between: [from, to] }) => sealed.has(from) !== sealed.has(to),
  );
  assert.deepEqual(
    into.map(({ id, closeWhen }) => [id, closeWhen]),
    [
      ["chain-foot-to-moon-dial", "gauge-mended"],
      ["shed-skin-gallery-to-balance-tube", "gauge-mended"],
    ],
  );
});

test("take, then mend: once the moon is taken the knocking link no longer takes the float", () => {
  const { state: before, runtime } = firstJourney(
    well,
    level5,
    [...TO_THE_CUP, ...BACK_TO_THE_CHAIN],
    ({ status, roomId }) => status === "playing" && roomId === "chain-stair",
  );
  // Seen and kept: the mend is offered.
  assert.ok(before.flags.includes("cup-seen"));
  assert.ok(mendOffered(runtime, before));
  const { state: taken } = firstJourney(
    well,
    level5,
    [...TO_THE_CUP, ["take", "hollow-moon"], ...BACK_TO_THE_CHAIN],
    ({ status, roomId }) => status === "playing" && roomId === "chain-stair",
  );
  assert.ok(taken.flags.includes("moon-claimed"));
  assert.ok(taken.inventory.includes("brass-pilot-float"));
  assert.ok(!mendOffered(runtime, taken));
  const refused = runtime.handleAction(taken, routeAction(MEND));
  assert.notEqual(refused.rejection, undefined);
  // Leaving with the moon is the sale, never the mended ending.
  const left = runtime.handleAction(
    tryRoute(runtime, taken, moves("daylight-fissure")).state,
    routeAction(["leave", "daylight-fissure"]),
  ).state;
  assert.equal(left.endingId, SOLD);
});

test("the mend is not offered before the cup is seen, and the pilot cup swallows the float that would mend it", () => {
  const { state, runtime } = firstJourney(
    well,
    level5,
    TO_THE_CUP.slice(
      0,
      TO_THE_CUP.findIndex(([, id]) => id === "chain-foot"),
    ),
    ({ status, roomId }) => status === "playing" && roomId === "chain-stair",
  );
  assert.ok(!mendOffered(runtime, state));
  const { state: spent } = firstJourney(
    well,
    level5,
    [
      ...TO_THE_CUP.slice(
        0,
        TO_THE_CUP.findIndex(([, id]) => id === "worn-pivot"),
      ),
      ["use", "pilot-cup", "brass-pilot-float"],
    ],
    ({ status, flags }) =>
      status === "playing" && flags.includes("hatch-released"),
  );
  assert.ok(!spent.inventory.includes("brass-pilot-float"));
});

// The clicker test (docs/module-authoring.md): the gate's runs examine
// everything, take everything and use every item a feature accepts, so they
// examine the stone cup and take the moon in one visit, and spend the float
// at the pilot cup first. No run of any style, by either reaction policy,
// ends in the mended ending.
test("the clicker never mends the gauge: no gate run of any style ends in The Warning", () => {
  const SEEDS = 40;
  const options = [
    {},
    ...well.routes.map((route) => ({ route })),
    ...regionSweeps(well).map((sweep) => ({ sweep })),
  ];
  let sold = 0;
  for (const classId of GATE_CLASSES) {
    const [{ dice }] = percentileCharacters({
      percentiles: [WEAKEST_PERCENTILE],
      classId,
    });
    const sheet = characterAtLevel(
      dice,
      5,
      undefined,
      false,
      undefined,
      classId,
    );
    for (const style of PLAY_STYLES) {
      for (const reactions of REACTION_POLICIES) {
        for (const option of style === GATE_STYLE ? options : [{}]) {
          for (let seed = 0; seed < SEEDS; seed++) {
            const run = playAdventure(
              createFifthRuntime(well, { ...sheet, purse: 110000 }),
              style,
              seed,
              { ...option, reactions },
            );
            const label = `${classId} ${style} ${reactions} ${option.route?.id ?? option.sweep?.region ?? "fewest fights"} seed ${seed}`;
            assert.ok(
              ![MENDED, "rightful-land", "river-view"].includes(run.endingId),
              label,
            );
            assert.ok(
              !run.uses.includes("knocking-link:brass-pilot-float"),
              label,
            );
            if (run.endingId === SOLD) {
              sold += 1;
            }
          }
        }
      }
    }
  }
  // The runs do reach the cup: they carry the moon out instead.
  assert.ok(sold > 0);
});

const startWith = (purse, decision, independent = false, overrides = {}) => {
  const steps = [];
  for (const step of TO_THE_CUP) {
    steps.push(step);
    if (step[1] === "drip-landing") {
      steps.push(["examine", "register"]);
    }
    if (step[1] === "chain-stair") {
      steps.push(["examine", "spares"]);
    }
    if (step[1] === "sluice-stair") {
      steps.push(
        ["examine", "notes"],
        ["take", "statement"],
        ["take", "rubbing"],
      );
      if (decision) {
        steps.push(["use", decision, "statement"]);
      }
    }
    if (step[1] === "rib-bridge" && independent) {
      steps.push(["examine", "socket"]);
    }
    if (step[1] === "high-rib") {
      steps.push(["examine", "charter-box"], ["take", "charter"]);
      if (independent) {
        steps.push(["use", "line", "rubbing"]);
      }
    }
  }
  return journey(well, { ...level5, purse, ...overrides }, 24, [
    ["examine", "plans"],
    ["take", "plans-roll"],
    ["examine", "carriers"],
    ...steps,
    ...BACK_TO_THE_CHAIN,
    MEND,
    ...moves("drip-landing", "echo-lip"),
  ]);
};
const sign = ["use", "record", "charter"];
const hire = ["use", "wagons", "plans-roll"];
const payOff = ["use", "silence", "charter"];
const home = ["move", "well-mouth"];
const exit = ["leave", "well-mouth"];
function play({ state, runtime }, ...steps) {
  const result = tryRoute(runtime, state, steps);
  assert.equal(result.refused, undefined);
  return { state: result.state, runtime };
}
function refuse({ state, runtime }, step) {
  const result = runtime.handleAction(state, routeAction(step));
  assert.ok(result.rejection, JSON.stringify(step));
  assert.deepEqual(result.state, state);
}
function settle(run, id) {
  const { runtime, state } = play(run, exit);
  assert.equal(state.endingId, id);
  const ending = well.endings.find((e) => e.id === id);
  return {
    ...runtime.projectSettlement(state),
    text: endingText(well.id, state, ending, runtime.sheet.finds),
  };
}
test("The charter needs real measurements. Refuse Pike or skip him and prove the line independently", () => {
  for (const decision of ["accountable", undefined]) {
    const incomplete = startWith(100000, decision);
    refuse(incomplete, payOff);
    refuse(play(incomplete, home), sign);
    const run = play(startWith(100000, decision, true), home);
    refuse(run, hire);
    const filed = play(run, sign);
    refuse(play(filed, ["move", "echo-lip"]), payOff);
    const moved = play(filed, hire);
    refuse(moved, hire);
    const end = settle(moved, "river-view");
    assert.equal(end.possessions.purse, 0);
    assert.deepEqual(
      end.xp.map((x) => x.id),
      [well.id + "/ending/" + MENDED],
    );
    assert.match(end.text, decision ? /magistrate/u : /survey/u);
  }
});
test("one copper short preserves the claim, a funded character can hire, and prior credit blocks a second award", () => {
  const short = play(startWith(99999, "leniency"), home, sign);
  refuse(short, hire);
  const end = settle(short, "rightful-land");
  assert.equal(end.possessions.purse, 99999);
  assert.match(end.text, /testifies/u);
  const funded = play(
    startWith(103000, "protected", false, {
      xpAwards: end.xp.map((x) => x.id),
    }),
    home,
    sign,
    hire,
  );
  const again = settle(funded, "river-view");
  assert.deepEqual(again.xp, []);
  assert.equal(again.possessions.purse, 3000);
  assert.match(again.text, /out of the record/u);
});
test("a single settlement fee for silence, never paid in advance or alongside filing", () => {
  const wellhead = play(startWith(0, "protected"), payOff);
  assert.equal(wellhead.state.possessions.purse, 0);
  const back = play(wellhead, home);
  refuse(back, sign);
  refuse(back, hire);
  const end = settle(back, MENDED);
  assert.equal(end.possessions.purse, 20000);
  assert.match(end.text, /silence/u);
  refuse(
    startWith(0, "protected", false, { finds: end.coin.map((c) => c.id) }),
    payOff,
  );
});
test("the ordinary route earns six conclusions and the spare note before leaving, with no testimony", () => {
  const run = startWith(100000, "leniency");
  const entries = journalView({ adventure: well, state: run.state });
  assert.deepEqual(
    entries.map((e) => e.id),
    ["warning", "sabotage", "thaw", "title", "survey", "houses", "spare"],
  );
  const bare = {
    ...run.state,
    flags: [],
    visitedRoomIds: [],
    examinedFeatureIds: [],
    talkedTopicIds: [],
  };
  const ids = (patch) =>
    journalView({ adventure: well, state: { ...bare, ...patch } }).map(
      (e) => e.id,
    );
  assert.deepEqual(ids({}), []);
  assert.deepEqual(
    ids({ visitedRoomIds: ["sluice-stair", "split-basin"] }),
    [],
  );
  assert.deepEqual(
    ids({
      examinedFeatureIds: [
        "frame",
        "carriers",
        "turn-the-spindle",
        "knocking-link",
      ],
    }),
    [],
  );
  assert.deepEqual(
    ids({
      talkedTopicIds: [
        "purchase",
        "upper",
        "framing",
        "old-move",
        "availability",
      ],
    }),
    ["title", "houses"],
  );
  assert.deepEqual(ids({ visitedRoomIds: ["chain-stair", "sluice-stair"] }), [
    "sabotage",
  ]);
  assert.deepEqual(ids({ visitedRoomIds: ["sluice-stair", "chain-stair"] }), [
    "sabotage",
  ]);
});

test("The factor buys equipment but cannot finance the move through immediate resale at favourable settings", () => {
  const runtime = createFifthRuntime(
    well,
    { ...level5, purse: 5000 },
    {},
    { ...DEFAULT_SETTINGS, merchantBuyBack: 100, merchantPrices: 0.5 },
  );
  const state = runtime.createSession();
  assert.equal(
    runtime.projectActions(state).some((x) => x.action === "buy"),
    false,
  );
  refuse({ state, runtime }, ["buy", "shield"]);
  assert.ok(
    runtime.projectActions(state).some((x) => x.action === "sell-equipped"),
  );
});
test("The cottage changes after the warning, filing and payment. Documents leave the pack.", () => {
  const run = startWith(100000, "leniency");
  assert.match(
    run.runtime.projectRoom(run.state).description,
    /above the rim/u,
  );
  const back = play(run, home);
  assert.match(back.runtime.projectRoom(back.state).description, /clerk/u);
  const filed = play(back, sign);
  assert.ok(!filed.state.inventory.includes("charter"));
  assert.match(filed.runtime.projectRoom(filed.state).description, /1,000 gp/u);
  const moved = play(filed, hire);
  assert.ok(!moved.state.inventory.includes("plans-roll"));
  assert.match(moved.runtime.projectRoom(moved.state).description, /wagons/u);
});
test("An absent moon cannot be sold or used to repair a second time", () => {
  const run = journey(
    well,
    { ...level5, finds: [well.id + "/hollow-moon"] },
    24,
    TO_THE_CUP,
  );
  refuse(run, ["take", "hollow-moon"]);
  refuse(play(run, ...BACK_TO_THE_CHAIN), MEND);
});
test("A spent pilot is remembered after inspecting the moon and returning to the link", () => {
  const steps = TO_THE_CUP.map((step) =>
    step[1] === "worn-pivot" ? ["use", "pilot-cup", "brass-pilot-float"] : step,
  );
  const run = journey(well, level5, 24, [...steps, ...BACK_TO_THE_CHAIN]);
  refuse(run, MEND);
  assert.match(
    run.runtime
      .projectRoom(run.state)
      .features.find((f) => f.id === "knocking-link").description,
    /swallowed/u,
  );
});
