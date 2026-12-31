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

async function regenerate() {
  const adventures = await loadBuiltInFifthAdventures();
  // Use the same bounded class workers and earlier-module rules as verify.
  const gates = await gateInWorkers(adventures);
  const text = await renderGateVerdicts(
    adventures,
    ({ id }) => gates.get(id).qualified,
  );
  await writeFile(GATE_VERDICTS_PATH, text);
  process.stdout.write(
    `Recorded the gate's verdicts on ${adventures.length} modules.\n`,
  );
  return 0;
}

export function main(args, run = regenerate, output = process) {
  if (args.length === 0) {
    return run();
  }
  const help = args.length === 1 && args[0] === "--help";
  const stream = help ? output.stdout : output.stderr;
  stream.write(
    "Usage: npm run gate:verdicts\nRecalculate and write adventures/5e/gate-verdicts.json for all shipped modules.\n",
  );
  return help ? 0 : 2;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
