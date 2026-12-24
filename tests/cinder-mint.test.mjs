import { settleCharacter } from "../dist/character-5e.js";
// Last Shift at Cinder Mint's content, played through the runtime. Its
// endings through the browser are in cinder-mint-browser.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { testFighterAt } from "../dist/test-fighter-5e.js";
import { journalView } from "../dist/journal-5e.js";
import { reliefOffer, signature } from "../dist/cinder-mint-5e.js";
import { renderView, renderEnding } from "../dist/text-view-5e.js";
import { objectiveView } from "../dist/objectives-5e.js";
import { createFifthRuntime } from "../dist/runtime-5e.js";
import {
  playAdventure,
  GATE_STYLE,
  GATE_CLASSES,
  regionSweeps,
  characterAtLevel,
  percentileCharacters,
  WEAKEST_PERCENTILE,
  XP_STYLE,
} from "../dist/balance-5e.js";
import { firstJourney, journey } from "./fixtures/module-journey.mjs";

const mint = (await loadBuiltInFifthAdventures()).find(
  ({ id }) => id === "last-shift-at-cinder-mint",
);
const level5 = testFighterAt(5);
const moves = (...rooms) => rooms.map((id) => ["move", id]);
const TO_THE_INVOICE = [
  ...moves("pay-window", "weigh-house", "engravers-bench", "paymasters-office"),
  ["examine", "stove-fender"],
  ["take", "grain-invoice"],
  ...moves("payroll-archive"),
];
const topics = (runtime, state) =>
  runtime
    .projectActions(state)
    .filter(({ action }) => action === "talk")
    .map(({ target }) => target.id);
const bale = () =>
  mint.rooms
    .find(({ id }) => id === "payroll-archive")
    .creatures.find(({ id }) => id === "bale")
    .topics.find(({ id }) => id === "bales-testimony");

test("Bale's refusal holds while the grain invoice is carried (#628)", () => {
  const { state, runtime } = firstJourney(
    mint,
    level5,
    TO_THE_INVOICE,
    ({ status, roomId }) =>
      status === "playing" && roomId === "payroll-archive",
  );
  assert.ok(state.inventory.includes("grain-invoice"));
  assert.ok(topics(runtime, state).includes("bales-testimony"));
  // It doesn't ask for a paper the character already holds.
  assert.doesNotMatch(bale().failure, /invoice|stove fender/u);
});

test("Bale's topic is withdrawn once the certified order is taken (#628)", () => {
  for (const certify of [
    [
      ["use", "counterfoil-register", "grain-invoice"],
      ["take", "certified-order"],
    ],
    [
      ["examine", "counterfoil-register", "investigation"],
      ["take", "certified-order"],
    ],
  ]) {
    const { state, runtime } = firstJourney(
      mint,
      level5,
      [...TO_THE_INVOICE, ...certify],
      ({ status, inventory }) =>
        status === "playing" && inventory.includes("certified-order"),
    );
    assert.ok(state.flags.includes("order-certified"));
    assert.ok(!topics(runtime, state).includes("bales-testimony"));
  }
  assert.equal(bale().offeredUntil, "order-certified");
});

test("the Wharf release says what its slot and plate are for, not what was used (#628)", () => {
  const release = mint.rooms
    .flatMap(({ features }) => features)
    .find(({ id }) => id === "wharf-release");
  assert.doesNotMatch(release.discovery, /empty-return|shift diagram/u);
});

const certify = [
  ...TO_THE_INVOICE,
  ["use", "counterfoil-register", "grain-invoice"],
  ["take", "certified-order"],
];
const outward = [
  "paymasters-office",
  "engravers-bench",
  "weigh-house",
  "pay-window",
  "petitioners-steps",
  "delivery-yard",
];
const match = [
  ...moves(...outward),
  ["use", "delivery-ledger", "certified-order"],
  ["take", "relief-account"],
  ...moves(...outward.slice(0, -1).reverse(), "payroll-archive"),
];
const prove = [
  ...moves(
    "witness-stair",
    "records-landing",
    "sample-lock",
    "acid-bench",
    "proofing-press",
  ),
  ["use", "wax-press", "certified-order"],
  ["move", "die-room"],
  ["examine", "witness-summons"],
  ["move", "assay-chamber"],
];
const toPenn = [...certify, ...match, ...prove];
const sign = ["use", "relief-register", "relief-account"];
const vault = [
  ["unlock", "proof-door"],
  ["move", "proof-vault"],
];
const quay = [
  ["examine", "wharf-release"],
  ["move", "ash-wharf"],
  ["leave", "ash-wharf"],
];
const steps = [
  ...moves(
    "die-room",
    "proofing-press",
    "acid-bench",
    "sample-lock",
    "records-landing",
    "witness-stair",
    "payroll-archive",
    ...outward.slice(0, -1),
  ),
  ["leave", "petitioners-steps"],
];
function run(route, purse = 0) {
  const character = { ...level5, purse };
  return { ...journey(mint, character, 24, route), adventure: mint, character };
}
const ids = (route) => journalView(run(route)).map((e) => e.id);
test("The hearing gives the dissent before filing with no optional conversations", () => {
  assert.deepEqual(
    ids([
      ["move", "delivery-yard"],
      ["examine", "delivery-ledger"],
    ]),
    [],
  );
  assert.deepEqual(
    ids([...TO_THE_INVOICE.slice(0, 4), ["examine", "personal-papers"]]),
    [],
  );
  assert.deepEqual(ids([...certify, ...prove]), [
    "substitution",
    "last-shift",
    "authority",
    "five-hands",
  ]);
  assert.deepEqual(ids(toPenn), [
    "substitution",
    "last-shift",
    "authority",
    "bread",
    "five-hands",
    "fourth-batch",
  ]);
  assert.deepEqual(
    ids([...toPenn, ["talk", "six-voices"], ["talk", "enter-proof"]]),
    ids(toPenn),
  );
  const toLock = [
    ...moves("delivery-yard", "coal-scales"),
    ["examine", "shift-diagram"],
    ["take", "shift-card"],
    ...moves(
      "cart-shed",
      "watch-mess",
      "chain-walk",
      "winding-house",
      "bullion-lift",
      "lift-foot",
    ),
    ["examine", "ladder-catch"],
    ["move", "stokers-refuge"],
    ["talk", "tomms-brothers"],
    ...moves("furnace-walk", "casting-pit"),
    ["use", "scorched-hatch", "shift-card"],
    ...moves("proofing-press", "acid-bench", "sample-lock"),
  ];
  const escorted = run([
    ...toLock,
    ["examine", "reverse-slate"],
    ...moves("records-landing", "witness-stair", "payroll-archive"),
  ]);
  assert.deepEqual(
    journalView(escorted).map((e) => e.id),
    ["bread", "five-hands"],
  );
  assert.ok(!escorted.state.flags.includes("order-certified"));
  const lock = run(toLock);
  assert.equal(
    lock.runtime.dispatchGameTool(lock.state, {
      name: "examine",
      argumentsJson: JSON.stringify({
        target: "sample-cases",
        approach: null,
        retry: false,
      }),
    }).state,
    lock.state,
  );
});
test("Only personal funds count. No ordinary button, numbered CLI choice or DM tool can sign", () => {
  for (const purse of [0, 14999, 15000, 22500]) {
    const s = run(toPenn, purse);
    assert.equal(reliefOffer(s).eligible, purse >= 15000);
    assert.equal(
      s.runtime
        .projectActions(s.state)
        .some(
          (v) => v.action === "use-on" && v.target.id === signature.featureId,
        ),
      false,
    );
    assert.match(renderView(s), /Sign only in the browser/u);
    assert.doesNotMatch(
      JSON.stringify(s.runtime.getGameToolDefinitions(s.state)),
      /relief-register:relief-account/u,
    );
    assert.equal(
      s.runtime.dispatchGameTool(s.state, {
        name: "use_on",
        argumentsJson: JSON.stringify({
          use: "relief-register:relief-account",
        }),
      }).state,
      s.state,
    );
    assert.equal(
      s.runtime.handleAction(s.state, signature).rejection === undefined,
      purse >= 15000,
    );
    assert.equal(
      run([...toPenn, ["talk", "enter-proof"], ...steps], purse).state.endingId,
      "names-restored",
    );
  }
  const fees = [
    ...toPenn.slice(0, 4),
    ["examine", "sealing-stand"],
    ["take", "stamp-fees"],
    ...toPenn.slice(4),
  ];
  assert.equal(run(fees, 13000).state.possessions.purse, 15000);
  assert.throws(() => run([...fees, sign], 13000), /own/u);
  const paid = run([...fees, sign], 15000);
  assert.equal(paid.state.possessions.purse, 2000);
  assert.equal(reliefOffer(paid), undefined);
  assert.ok(paid.runtime.handleAction(paid.state, signature).rejection);
  assert.deepEqual(objectiveView(paid).completed, ["Six apprentices saved"]);
  const rich = run(toPenn, 22500);
  assert.ok(
    rich.runtime.handleAction(
      {
        ...rich.state,
        possessions: { ...rich.state.possessions, purse: 14999 },
      },
      signature,
    ).rejection,
  );
  for (const exit of [steps, [...vault, ...quay]]) {
    const s = run([...toPenn, sign, ...exit], 22500);
    assert.equal(s.state.endingId, "seventh-signature");
    assert.equal(s.runtime.projectSettlement(s.state).possessions.purse, 7500);
  }
});
test("Third Bell alone counts as theft and loose fees alone do not", () => {
  const theft = run([
    ...certify,
    ...prove,
    ...vault,
    ["examine", "foremans-drawer"],
    ["take", "foremans-wand"],
    ...quay,
  ]);
  assert.equal(theft.state.endingId, "left-with-pay");
  assert.match(renderEnding(theft), /stolen wand/u);
  const fees = run([
    ...TO_THE_INVOICE.slice(0, 4),
    ["examine", "sealing-stand"],
    ["take", "stamp-fees"],
    ...moves(...outward.slice(1, -1)),
    ["leave", "petitioners-steps"],
  ]);
  assert.equal(fees.state.endingId, "left-with-pay");
  assert.doesNotMatch(renderEnding(fees), /wand/u);
});
test("Even a rich indiscriminate player cannot sign on any judged path", () => {
  const paths = [
    {},
    ...mint.routes.map((route) => ({ route })),
    ...regionSweeps(mint).map((sweep) => ({ sweep })),
  ].map((options) => [GATE_STYLE, options]);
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
    for (const [style, options] of [...paths, [XP_STYLE, {}]]) {
      for (let seed = 0; seed < 50; seed++) {
        const result = playAdventure(
          createFifthRuntime(mint, { ...sheet, purse: 22500 }),
          style,
          seed,
          options,
        );
        assert.notEqual(result.endingId, "seventh-signature");
        assert.ok(!result.uses.includes("relief-register:relief-account"));
      }
    }
  }
});

test("Repeat visits cannot reuse a receipt or steal a previously collected wand", () => {
  const paid = run(
    [
      ...toPenn,
      sign,
      ...vault,
      ["examine", "foremans-drawer"],
      ["take", "foremans-wand"],
      ...quay,
    ],
    22500,
  );
  const veteran = settleCharacter(
    paid.character,
    paid.runtime.projectSettlement(paid.state),
  );
  const again = journey(mint, veteran, 24, toPenn);
  assert.equal(veteran.purse, 7500);
  assert.equal(
    reliefOffer({ ...again, character: veteran, adventure: mint }).eligible,
    false,
  );
  assert.deepEqual(objectiveView({ ...again, adventure: mint }).completed, []);
  assert.equal(
    journey(mint, veteran, 24, [["leave", "petitioners-steps"]]).state.endingId,
    "left-the-six",
  );
});
test("a missed selector check points back to the brass copy and the crew signal still works under alarm", () => {
  const path = [
    "cart-shed",
    "watch-mess",
    "chain-walk",
    "winding-house",
    "bullion-lift",
    "lift-foot",
    "stokers-refuge",
    "furnace-walk",
    "casting-pit",
    "cooling-beds",
    "ash-lock",
  ];
  const missed = [
    ...moves("delivery-yard", "coal-scales"),
    ["examine", "shift-diagram"],
    ...moves(...path.slice(0, 2)),
    ["react", "let-pass"],
    ...moves(...path.slice(2, 4)),
    ["take", "winding-crank"],
    ["examine", "brake-pawl"],
    ["use", "crank-socket", "winding-crank"],
    ...moves(...path.slice(4)),
    ["examine", "return-selector", "investigation"],
  ];
  const { runtime, state } = journey(mint, level5, 4, missed);
  assert.equal(state.checks.at(-1).band, "failure");
  assert.ok(!state.flags.includes("barge-ready"));
  assert.match(
    runtime.projectRoom(state).features.find((f) => f.id === "return-selector")
      .description,
    /take the brass shift diagram from the Coal Scales/u,
  );
  const recovered = journey(mint, level5, 4, [
    ...missed,
    ...moves(...path.slice(0, -1).reverse(), "coal-scales"),
    ["take", "shift-card"],
    ...moves(...path),
    ["use", "return-selector", "shift-card"],
    ["examine", "service-hooks"],
    ["take", "service-key"],
    ["move", "assay-chamber"],
    ["talk", "transfer-six"],
    ["take", "transfer-docket"],
    ...vault,
    ["use", "wharf-release", "transfer-docket"],
    ["use", "wharf-release", "shift-card"],
    ...moves("ash-wharf"),
    ["leave", "ash-wharf"],
  ]).state;
  assert.equal(recovered.endingId, "empty-return");
  assert.ok(recovered.flags.includes("alarm-raised"));
  assert.ok(recovered.flags.includes("crew-escorted"));
  assert.deepEqual(recovered.clearedEncounterIds, []);
});

test("A transfer alone cannot rescue the prisoners. Sailing retires the docket and the voices", () => {
  const prep = [
    ...moves("delivery-yard", "coal-scales"),
    ["examine", "shift-diagram"],
    ["take", "shift-card"],
    ...moves(
      "cart-shed",
      "watch-mess",
      "chain-walk",
      "winding-house",
      "bullion-lift",
      "lift-foot",
    ),
    ["examine", "ladder-catch"],
    ...moves(
      "stokers-refuge",
      "furnace-walk",
      "casting-pit",
      "cooling-beds",
      "ash-lock",
    ),
    ["use", "return-selector", "shift-card"],
    ["examine", "service-hooks"],
    ["take", "service-key"],
    ["move", "assay-chamber"],
    ["talk", "transfer-six"],
    ["take", "transfer-docket"],
    ...vault,
  ];
  const cart = run([...prep, ...quay]);
  assert.equal(cart.state.endingId, "left-the-six");
  const sailed = [...prep, ["use", "wharf-release", "transfer-docket"]];
  const back = run([...sailed, ["move", "assay-chamber"]]);
  assert.deepEqual(objectiveView(back).completed, ["Six apprentices saved"]);
  assert.match(
    back.runtime
      .projectRoom(back.state)
      .features.find((f) => f.id === "transfer-board").description,
    /sailed/u,
  );
  const grille = run([
    ...sailed,
    ...moves(
      "assay-chamber",
      "ash-lock",
      "cooling-beds",
      "casting-pit",
      "furnace-walk",
      "stokers-refuge",
    ),
    ["examine", "cart-grille"],
  ]);
  assert.deepEqual(topics(grille.runtime, grille.state), []);
  assert.equal(
    run([
      ...sailed,
      ["move", "assay-chamber"],
      ...steps.slice(0, 4),
      ["examine", "reverse-slate"],
      ...steps.slice(4),
    ]).state.endingId,
    "empty-return",
  );
});

test("Defeat after signing overrides acquittal and a fresh signature needs new funds", () => {
  const { state } = firstJourney(
    mint,
    { ...level5, purse: 22500, hp: 1 },
    [...toPenn, sign, ...steps.slice(0, 4), ["examine", "sample-cases"]],
    (state) => state.status === "defeat",
  );
  assert.equal(state.endingId, "held-at-the-mint");
  assert.equal(state.possessions.purse, 7500);
});
test("No inferred motive from a letter, a failed check or an isolated payment reference", () => {
  const failed = firstJourney(
    mint,
    level5,
    [...TO_THE_INVOICE, ["talk", "bales-testimony"]],
    (s) => !s.flags.includes("order-certified"),
  );
  assert.deepEqual(journalView({ ...failed, adventure: mint }), []);
  const route = [...TO_THE_INVOICE, ["examine", "relief-ledger"]];
  assert.deepEqual(ids(route), []);
  const before = ids([...route, ...certify.slice(TO_THE_INVOICE.length)]);
  const after = ids([
    ...certify,
    ["examine", "relief-ledger"],
    ["examine", "relief-ledger"],
  ]);
  assert.deepEqual(before, after);
  assert.ok(before.includes("bread"));
  const atLock = run([...certify, ...prove.slice(0, 3)]);
  assert.match(renderView(atLock), /Break the bonded seal/u);
  assert.doesNotMatch(renderView(atLock), /Examine Break/u);
});
