// Authoring aid. No session, character library or model involved.
import { readFileSync } from "node:fs";
const path = "adventures/5e/last-shift-at-cinder-mint.json";
import { createHash } from "node:crypto";
const read = (file) =>
  readFileSync(new URL("../" + file, import.meta.url), "utf8").replaceAll(
    "\r\n",
    "\n",
  );
const source = read(path);
const mint = JSON.parse(source);
const digest = createHash("sha256").update(source).digest("hex");
const evidence = [];
function record(kind, object, detail, amount) {
  evidence.push({
    source: path + "#" + object.id,
    kind,
    detail,
    ...(amount === undefined ? {} : { amount, unit: "gp" }),
  });
}
const byId = (items, id) => items.find((item) => item.id === id);
const room = (id) => byId(mint.rooms, id);
function use(place, id, item) {
  const feature = byId(room(place).features, id);
  const action = feature.uses.find((entry) => entry.item === item);
  record(
    "decision",
    feature,
    item +
      " → " +
      action.text +
      " Sets " +
      action.effects.map((effect) => effect.flag ?? effect.item).join(", "),
  );
}
use("payroll-archive", "counterfoil-register", "grain-invoice");
for (const passage of [
  "witness-stair-to-records-landing",
  "sample-lock-to-records-landing",
  "acid-bench-to-sample-lock",
  "proofing-press-to-acid-bench",
]) {
  const edge = byId(mint.passages, passage);
  record(
    "place",
    edge,
    edge.between.join(" ↔ ") +
      (edge.openWhen ? " requires " + edge.openWhen : ""),
  );
}
const lock = room("sample-lock");
record("place", lock, lock.description);
const docket = byId(lock.features, "guard-docket");
record("knowledge", docket, docket.discovery);
const seal = byId(lock.features, "sample-cases");
record(
  "decision",
  seal,
  seal.name +
    ". " +
    seal.description +
    " On examine sets " +
    seal.sets +
    ". " +
    seal.discovery,
);
for (const place of [lock, room("acid-bench")]) {
  const encounter = byId(mint.encounters, place.encounterId);
  record(
    "actor",
    encounter,
    place.name +
      " when " +
      encounter.presentWhile +
      " → " +
      encounter.opponents.map((o) => o.name).join(", ") +
      ". Defeat → " +
      encounter.defeatEndingId,
  );
}
const basket = byId(room("acid-bench").features, "silk-drain");
record("decision", basket, basket.name + " sets " + basket.sets);
const chain = byId(lock.items, "guild-chain");
const gold = byId(lock.items, "bonded-gold");
record(
  "reward",
  chain,
  chain.name + " in " + chain.hiddenIn + " (appraisal only)",
  Number(/^art-(\d+)gp$/u.exec(chain.treasure)[1]),
);
record(
  "reward",
  gold,
  gold.description + " In " + gold.hiddenIn,
  gold.coins.gp,
);
use("proofing-press", "wax-press", "certified-order");
const defeat = byId(mint.endings, "held-at-the-mint");
record("state", defeat, defeat.kind + ". " + defeat.text);
const steps = room("petitioners-steps");
record("place", steps, steps.description);
use("ash-lock", "return-selector", "shift-card");
for (const place of ["stokers-refuge", "assay-chamber"]) {
  for (const topic of room(place).creatures[0].topics) {
    const outcomes = Object.entries(topic.check?.bands ?? {}).map(
      ([band, result]) =>
        band +
        " → " +
        result.text +
        " Sets " +
        result.effects.map((e) => e.flag ?? e.item).join(", "),
    );
    record(
      topic.check ? "decision" : "knowledge",
      topic,
      [
        topic.name,
        topic.reply,
        "Available " +
          (topic.offeredWhile ?? "by default") +
          " until " +
          topic.offeredUntil,
        ...outcomes,
      ].join(" · "),
    );
  }
}
use("proof-vault", "wharf-release", "transfer-docket");
for (const ending of mint.endings.filter((e) => e.kind === "victory")) {
  record(
    "state",
    ending,
    "Escape with " + ending.onEscapeWhen + ". " + ending.text,
  );
}
// Only attach hand-checked supporting evidence while the cited text matches.
function excerpt(file, first, last, pattern, detail) {
  const lines = read(file)
    .split("\n")
    .slice(first - 1, last)
    .join("\n");
  if (pattern.test(lines)) {
    evidence.push({
      kind: "state",
      source: file + "#L" + first + "-L" + last,
      detail,
    });
  }
}
excerpt(
  "src/runtime-5e.ts",
  1850,
  1850,
  /inspect or open something in the room.*call examine/u,
  "Model instruction routes inspection to examine.",
);
excerpt(
  "src/runtime-5e.ts",
  6301,
  6320,
  /Coin, gems and art, keys and tools are always there/u,
  "Scarce keeps coins and art.",
);
excerpt(
  "tests/cinder-mint-browser.test.mjs",
  277,
  282,
  /act\("examine", "sample-cases"\).*Round.*fight.*guild-chain/su,
  "Button test expects combat on examining cases, then takes the chain after combat.",
);
console.log(
  JSON.stringify(
    {
      version: 1,
      title: mint.title,
      revision: "module sha256 " + digest,
      promise:
        "A first-time investigator can use credentials to rescue six apprentices.",
      start:
        "Level 5 Ada, medium, seed 24, Scarce. Payroll invoice presented, certified order carried. At Sample Lock match HP and kit, docket read, seal intact, contents unknown.",
      route:
        "Walk past or break the seal and collect both prizes after victory. Leave the basket down and make the test strike if alive. At Penn compare submitting immediately with hearing the six first. Contrast proof with a rigged barge, transfer and pin release.",
      capabilities: ["module"],
      gaps: [
        "Authored evidence and test expectations only. Record typed actions, warning timing, prior Kit contact and next-day recall in fresh sessions.",
        "No combat sample or later transactions. Measure HP, supplies and survival, then check retention, resale and reachable stock.",
      ],
      evidence,
    },
    null,
    2,
  ),
);
