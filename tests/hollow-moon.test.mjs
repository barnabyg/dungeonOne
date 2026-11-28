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

test("the mender keeps the float, sees the cup, mends the chain and leaves by the fissure for The moon at the rim's 700 XP", () => {
  const { state, runtime } = firstJourney(
    well,
    level5,
    [
      ...TO_THE_CUP,
      ["take", "socket-coral"],
      ["take", "socket-tourmaline"],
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
  // The float went into the chain; the moon was left; the sockets are kept.
  assert.ok(!state.inventory.includes("brass-pilot-float"));
  assert.ok(!state.inventory.includes("hollow-moon"));
  assert.ok(state.inventory.includes("socket-coral"));
  assert.deepEqual(xpOf(runtime, state), [["The moon at the rim", 700]]);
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
test("the clicker never mends the gauge: no gate run of any style ends in The moon at the rim", () => {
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
              createFifthRuntime(well, sheet),
              style,
              seed,
              { ...option, reactions },
            );
            const label = `${classId} ${style} ${reactions} ${option.route?.id ?? option.sweep?.region ?? "fewest fights"} seed ${seed}`;
            assert.notEqual(run.endingId, MENDED, label);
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
