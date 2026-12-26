import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  evaluationCallBudget,
  FIFTH_APPROACH_DM_CASES,
  FIFTH_DM_CASES,
  FIFTH_FLAG_DM_CASES,
  FIFTH_PARLEY_DM_CASES,
  FIFTH_REACTION_DM_CASES,
  loadFifthApproachEvaluationAdventure,
  loadFifthFlagEvaluationAdventure,
  FIFTH_ITEM_DM_CASES,
  loadFifthItemEvaluationAdventure,
  FIFTH_FIGHT_ACTION_DM_CASES,
  loadFifthFightActionEvaluationAdventure,
  FIFTH_ALARM_DM_CASES,
  loadFifthAlarmEvaluationAdventure,
  FIFTH_WANDERING_DM_CASES,
  loadFifthWanderingEvaluationAdventure,
  FIFTH_MEMORY_DM_CASES,
  loadFifthMemoryEvaluationAdventure,
  loadFifthParleyEvaluationAdventure,
  loadFifthReactionEvaluationAdventure,
  runFifthDmEvaluation,
} from "../dist/dm-evaluation-5e.js";
import { createOpenAiDmModel } from "../dist/openai-dm-model.js";

const DEFAULT_SUITE = "gold";
const SUITES = {
  gold: {
    description: "goblin-kings-gold cases",
    cases: FIFTH_DM_CASES,
  },
  approaches: {
    description: "obstacle-yard approach selection",
    cases: FIFTH_APPROACH_DM_CASES,
    load: loadFifthApproachEvaluationAdventure,
  },
  reactions: {
    description: "wary-cellar reactions",
    cases: FIFTH_REACTION_DM_CASES,
    load: loadFifthReactionEvaluationAdventure,
  },
  parley: {
    description: "bandit-toll parley and tolls",
    cases: FIFTH_PARLEY_DM_CASES,
    load: loadFifthParleyEvaluationAdventure,
  },
  flags: {
    description: "winch-tunnels flags",
    cases: FIFTH_FLAG_DM_CASES,
    load: loadFifthFlagEvaluationAdventure,
  },
  items: {
    description: "snake-door items",
    cases: FIFTH_ITEM_DM_CASES,
    load: loadFifthItemEvaluationAdventure,
  },
  room: {
    description: "statue-cellar fight actions",
    cases: FIFTH_FIGHT_ACTION_DM_CASES,
    load: loadFifthFightActionEvaluationAdventure,
  },
  alarm: {
    description: "alarm-tunnels alarms",
    cases: FIFTH_ALARM_DM_CASES,
    load: loadFifthAlarmEvaluationAdventure,
  },
  wandering: {
    description: "wandering-tunnels encounters",
    cases: FIFTH_WANDERING_DM_CASES,
    load: loadFifthWanderingEvaluationAdventure,
  },
  memory: {
    description: "memory-tunnels known rooms",
    cases: FIFTH_MEMORY_DM_CASES,
    load: loadFifthMemoryEvaluationAdventure,
  },
};

const USAGE = [
  "Usage: npm run eval:dm -- --model <model-id> --live",
  "       [--repetitions <count>] [--judgments <path>] [--output <path>]",
  "       [--max-calls <count>]",
  `       [--suite ${Object.keys(SUITES).join("|")}]`,
  ...Object.entries(SUITES).map(([name, { description }]) => {
    const label = name === DEFAULT_SUITE ? name + " (default)" : name;
    return `       ${label} - ${description}`;
  }),
  "       Calls the live provider only with --live, within --max-calls",
  "       provider calls (default: four per case and repetition).",
].join("\n");

function argumentValue(args, index) {
  const value = args[index + 1];
  if (value === undefined || value.length === 0 || value.startsWith("--")) {
    throw new Error(USAGE);
  }
  return value;
}

function parseArguments(args) {
  const parsed = { repetitions: 3, suite: DEFAULT_SUITE };
  const seen = new Set();
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--live" && parsed.live !== true) {
      parsed.live = true;
      continue;
    }
    let name;
    let value;
    if (argument?.startsWith("--") === true && argument.includes("=")) {
      [name, value] = argument.split(/=(.*)/su, 2);
      if (value.length === 0) {
        throw new Error(USAGE);
      }
    } else {
      name = argument;
      value = argumentValue(args, index);
      index += 1;
    }
    if (seen.has(name)) {
      throw new Error(USAGE);
    }
    seen.add(name);
    if (name === "--model") {
      parsed.model = value;
    } else if (name === "--repetitions") {
      parsed.repetitions = Number(value);
    } else if (name === "--judgments") {
      parsed.judgmentsPath = value;
    } else if (name === "--output") {
      parsed.outputPath = value;
    } else if (name === "--max-calls") {
      parsed.maxCalls = Number(value);
    } else if (name === "--suite" && Object.hasOwn(SUITES, value)) {
      parsed.suite = value;
    } else {
      throw new Error(USAGE);
    }
  }
  if (
    parsed.model === undefined ||
    parsed.model.startsWith("--") ||
    (parsed.maxCalls !== undefined &&
      (!Number.isInteger(parsed.maxCalls) || parsed.maxCalls < 1)) ||
    parsed.live !== true ||
    !Number.isInteger(parsed.repetitions) ||
    parsed.repetitions < 3
  ) {
    throw new Error(USAGE);
  }
  return parsed;
}

function defaultOutputPath(model) {
  const safeModel = model.replaceAll(/[^A-Za-z0-9._-]/gu, "_");
  return path.join(".dm-evaluations", `${safeModel}-report.json`);
}

function resolveOutputPath(model, requestedPath) {
  const reportRoot = path.resolve(".dm-evaluations");
  const outputPath = path.resolve(requestedPath ?? defaultOutputPath(model));
  const relativePath = path.relative(reportRoot, outputPath);
  if (
    relativePath.length === 0 ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Report output must be inside .dm-evaluations.");
  }
  return outputPath;
}

const commandArguments = process.argv.slice(2);
if (commandArguments.length === 1 && commandArguments[0] === "--help") {
  process.stdout.write(`${USAGE}\n`);
  process.exit(0);
}

let configuration;
try {
  configuration = parseArguments(commandArguments);
  configuration.outputPath = resolveOutputPath(
    configuration.model,
    configuration.outputPath,
  );
} catch (error) {
  // A bad option throws the usage itself: print it once.
  const message = error instanceof Error ? error.message : USAGE;
  process.stderr.write(
    message === USAGE ? `${USAGE}\n` : `${message}\n${USAGE}\n`,
  );
  process.exit(2);
}

if (
  process.env.OPENAI_API_KEY === undefined ||
  process.env.OPENAI_API_KEY.trim().length === 0
) {
  process.stderr.write("OPENAI_API_KEY is required for live DM evaluation.\n");
  process.exit(2);
}

let manualJudgments;
try {
  manualJudgments =
    configuration.judgmentsPath === undefined
      ? undefined
      : JSON.parse(await readFile(configuration.judgmentsPath, "utf8"));
} catch {
  process.stderr.write("Unable to read the manual-judgments JSON file.\n");
  process.exit(2);
}

const outputPath = configuration.outputPath;
try {
  const live = (model) =>
    createOpenAiDmModel({ apiKey: process.env.OPENAI_API_KEY, model });
  const suite = SUITES[configuration.suite];
  const cases = suite.cases;
  // Every case, every repetition, at most four model responses each.
  const maxCalls =
    configuration.maxCalls ??
    evaluationCallBudget(configuration.repetitions, cases);
  process.stdout.write(
    `Evaluating ${cases.length} cases × ${configuration.repetitions} repetitions on ${configuration.model}, at most ${maxCalls} provider calls.\n`,
  );
  const report = await runFifthDmEvaluation({
    requestedModel: configuration.model,
    repetitions: configuration.repetitions,
    maxCalls,
    ...(suite.load === undefined
      ? {}
      : { cases, adventure: await suite.load() }),
    ...(manualJudgments === undefined ? {} : { manualJudgments }),
    createModel: () => live(configuration.model),
  });
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(
    outputPath,
    `${JSON.stringify(report, undefined, 2)}\n`,
    "utf8",
  );
  process.stdout.write(
    `DM evaluation ${report.passed ? "passed" : "failed"}; report: ${outputPath}\n`,
  );
  process.exitCode = report.passed ? 0 : 1;
} catch {
  process.stderr.write("DM evaluation could not produce a report.\n");
  process.exitCode = 1;
}
