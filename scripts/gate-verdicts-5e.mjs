// Gates every shipped module for every class and records the verdicts in
// adventures/5e/gate-verdicts.json, which the browser reads at startup in
// place of gating them (src/gate-verdicts-5e.ts). Run it when
// tests/shipped-modules.test.mjs reports the file out of date.
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import * as prettier from "prettier";

import { loadBuiltInFifthAdventures } from "../dist/adventure-5e.js";
import { gateInWorkers } from "../tests/fixtures/gate-workers.mjs";
import {
  GATE_VERDICTS_PATH,
  recordGateVerdicts,
} from "../dist/gate-verdicts-5e.js";

/**
 * The verdicts file's text for `adventures`, as Prettier formats it: each
 * gated with the modules played before it (#539).
 */
export async function renderGateVerdicts(adventures, qualifies) {
  return prettier.format(
    JSON.stringify(recordGateVerdicts(adventures, qualifies)),
    { parser: "json" },
  );
}

export async function main(write = (text) => process.stdout.write(text)) {
  const adventures = await loadBuiltInFifthAdventures();
  // Use the same bounded class workers and earlier-module rules as verify.
  const gates = await gateInWorkers(adventures);
  const text = await renderGateVerdicts(
    adventures,
    ({ id }) => gates.get(id).qualified,
  );
  await writeFile(GATE_VERDICTS_PATH, text);
  write(`Recorded the gate's verdicts on ${adventures.length} modules.\n`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
