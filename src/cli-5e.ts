/**
 * The 5e command-line adapter: a testing and regression route, not the
 * player's game (players use the browser).
 *
 * It plays a built-in 5e adventure module (The Goblin King's Gold by default),
 * or the module file `--adventure-file` names, with a fixed level-1 Fighter
 * from a seed. Each turn it lists the action
 * bar the browser shows, from the runtime's `projectActions`: every action,
 * numbered, with a disabled one's engine reason. Typing a number takes that
 * action; any other text goes to the AI DM, when there is one:
 *
 * - offline command mode (the default): no AI DM, so typed messages are
 *   refused with a notice;
 * - scripted DM: DUNGEON_ONE_TEST_DM_SCRIPT names a JSON array of model
 *   responses, for offline regression runs;
 * - live AI: `--ai` with OPENAI_API_KEY, within `--max-calls` provider calls.
 *
 * `--trace` records the run (see trace-5e.ts) after every turn, and
 * `--replay` replays a recorded trace and checks it reproduces exactly;
 * a trace recorded with `--adventure-file` replays with the same file.
 */
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import {
  loadBuiltInFifthAdventures,
  loadFifthAdventure,
  type FifthAdventure,
} from "./adventure-5e.js";
import { createDmCallBudget, type DmModel } from "./dm-turn.js";
import {
  createOpenAiDmModel,
  OPENAI_DM_DEFAULT_MODEL,
} from "./openai-dm-model.js";
import { loadScriptedDmModel } from "./scripted-dm-model.js";
import { FifthSession } from "./session-5e.js";
import { TEST_FIGHTER } from "./test-fighter-5e.js";
import { renderCard, renderEnding, renderView } from "./text-view-5e.js";
import {
  FifthTraceRun,
  verifyFifthTraceFile,
  writeFifthTrace,
} from "./trace-5e.js";

const DEFAULT_ADVENTURE = "goblin-kings-gold";
const DEFAULT_MAX_CALLS = 30;

const USAGE = [
  "Usage: dungeon-one-5e [--adventure <id> | --adventure-file <module.json>] [--seed <0-4294967295>] [--trace <path>]",
  "       dungeon-one-5e --ai [--model <model-id>] [--max-calls <count>] [--adventure <id> | --adventure-file <module.json>] [--seed <0-4294967295>] [--trace <path>]",
  "       dungeon-one-5e --replay <trace.json> [--adventure-file <module.json>]",
  "       dungeon-one-5e --help",
  `Default adventure: ${DEFAULT_ADVENTURE}. The character is Ada, a fixed level-1 Fighter.`,
  "--adventure-file plays that module file instead of a built-in adventure; replay a trace recorded with it with the same file.",
  `Live AI needs --ai and OPENAI_API_KEY; it makes at most --max-calls provider calls (default ${DEFAULT_MAX_CALLS}). Default AI model: ${OPENAI_DM_DEFAULT_MODEL}.`,
  "For a scripted AI DM, set DUNGEON_ONE_TEST_DM_SCRIPT to a JSON array of model responses.",
].join("\n");

const COMMANDS =
  "Type an action's number to take it, or type to the Dungeon Master. Commands: look, help, quit.";
const DM_OFF_NOTICE =
  "Typing to the Dungeon Master is off. Choose an action by its number.";

type Options = Readonly<
  | { mode: "help" }
  | { mode: "replay"; path: string; adventureFile?: string }
  | {
      mode: "play";
      /** The built-in adventure, played when there is no adventure file. */
      adventureId: string;
      adventureFile?: string;
      seed: number;
      tracePath?: string;
      ai?: Readonly<{ model: string; maxCalls: number }>;
    }
>;

function parseOptions(args: readonly string[]): Options {
  if (args.length === 1 && args[0] === "--help") {
    return { mode: "help" };
  }
  const values = new Map<string, string>();
  let ai = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]!;
    if (argument === "--ai" && !ai) {
      ai = true;
      continue;
    }
    const equals = argument.indexOf("=");
    const name = equals < 0 ? argument : argument.slice(0, equals);
    const value = equals < 0 ? args[++index] : argument.slice(equals + 1);
    if (
      ![
        "--replay",
        "--adventure",
        "--adventure-file",
        "--seed",
        "--trace",
        "--model",
        "--max-calls",
      ].includes(name) ||
      values.has(name) ||
      value === undefined ||
      value.length === 0 ||
      value.startsWith("--")
    ) {
      throw new Error(USAGE);
    }
    values.set(name, value);
  }
  const replay = values.get("--replay");
  const adventureFile = values.get("--adventure-file");
  const fileOption = adventureFile === undefined ? {} : { adventureFile };
  if (replay !== undefined) {
    if (
      ai ||
      [...values.keys()].some(
        (name) => name !== "--replay" && name !== "--adventure-file",
      )
    ) {
      throw new Error(
        `--replay can be combined only with --adventure-file.\n${USAGE}`,
      );
    }
    return { mode: "replay", path: replay, ...fileOption };
  }
  if (adventureFile !== undefined && values.has("--adventure")) {
    throw new Error(
      `Choose --adventure or --adventure-file, not both.\n${USAGE}`,
    );
  }
  if (!ai && (values.has("--model") || values.has("--max-calls"))) {
    throw new Error(`--model and --max-calls require --ai.\n${USAGE}`);
  }
  const integer = (text: string | undefined, max: number) =>
    text !== undefined && /^\d+$/u.test(text) && Number(text) <= max
      ? Number(text)
      : undefined;
  const seedText = values.get("--seed");
  const seed =
    seedText === undefined
      ? randomBytes(4).readUInt32LE(0)
      : integer(seedText, 0xffffffff);
  if (seed === undefined) {
    throw new Error(`Seed must be an integer from 0 to 4294967295.\n${USAGE}`);
  }
  const maxCalls = integer(
    values.get("--max-calls") ?? String(DEFAULT_MAX_CALLS),
    1000,
  );
  if (maxCalls === undefined || maxCalls === 0) {
    throw new Error(`--max-calls must be from 1 to 1000.\n${USAGE}`);
  }
  const tracePath = values.get("--trace");
  return {
    mode: "play",
    adventureId: values.get("--adventure") ?? DEFAULT_ADVENTURE,
    ...fileOption,
    seed,
    ...(tracePath === undefined ? {} : { tracePath }),
    ...(ai
      ? {
          ai: {
            model: values.get("--model") ?? OPENAI_DM_DEFAULT_MODEL,
            maxCalls,
          },
        }
      : {}),
  };
}

/** Input lines, queued so EOF is never missed while a turn is awaited. */
function inputLines() {
  const terminal = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const lines = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal,
    prompt: "> ",
  });
  const pending: string[] = [];
  let closed = false;
  let wake: (() => void) | undefined;
  lines.on("line", (line) => {
    pending.push(line);
    wake?.();
  });
  lines.on("close", () => {
    closed = true;
    wake?.();
  });
  return {
    prompt: () => {
      if (terminal) {
        lines.prompt();
      }
    },
    close: () => lines.close(),
    async next(): Promise<string | undefined> {
      while (pending.length === 0 && !closed) {
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
        wake = undefined;
      }
      return pending.shift();
    },
  };
}

async function play(
  options: Extract<Options, { mode: "play" }>,
  adventures: readonly FifthAdventure[],
): Promise<void> {
  const adventure =
    options.adventureFile === undefined
      ? adventures.find(({ id }) => id === options.adventureId)
      : adventures[0];
  if (adventure === undefined) {
    throw new Error(
      `There is no adventure ${options.adventureId}. Adventures: ${adventures.map(({ id }) => id).join(", ")}.`,
    );
  }
  let dm:
    | Readonly<{
        model: DmModel;
        budget: ReturnType<typeof createDmCallBudget>;
      }>
    | undefined;
  const scriptPath = process.env.DUNGEON_ONE_TEST_DM_SCRIPT;
  if (scriptPath !== undefined && scriptPath.length > 0) {
    if (options.ai !== undefined) {
      throw new UsageError(
        "--ai plays the live AI DM; unset DUNGEON_ONE_TEST_DM_SCRIPT to use it.",
      );
    }
    const budget = createDmCallBudget(Infinity);
    dm = { budget, model: budget.limit(await loadScriptedDmModel(scriptPath)) };
  } else if (options.ai !== undefined) {
    const apiKey = process.env.OPENAI_API_KEY?.trim() ?? "";
    if (apiKey.length === 0) {
      throw new UsageError("OPENAI_API_KEY is required for --ai.");
    }
    const budget = createDmCallBudget(options.ai.maxCalls);
    dm = {
      budget,
      model: budget.limit(
        createOpenAiDmModel({ apiKey, model: options.ai.model }),
      ),
    };
  }

  const write = (text: string) => process.stdout.write(`${text}\n`);
  const run = new FifthTraceRun(
    FifthSession.begin(options.seed, adventure, TEST_FIGHTER),
  );
  const { session } = run;
  const saveTrace = async () => {
    if (options.tracePath !== undefined) {
      await writeFifthTrace(options.tracePath, run.trace);
    }
  };
  write(`${adventure.title}. Seed ${options.seed}.`);
  if (
    options.ai !== undefined &&
    dm !== undefined &&
    scriptPath === undefined
  ) {
    write(
      `AI DM: ${options.ai.model}, at most ${options.ai.maxCalls} provider calls.`,
    );
  }
  write(COMMANDS);
  const opening = session.history[0]!;
  opening.cards.forEach((card) => write(renderCard(card)));
  await saveTrace();

  const lines = inputLines();
  try {
    while (session.state.status === "playing") {
      write(renderView(session));
      lines.prompt();
      const line = await lines.next();
      if (line === undefined) {
        break;
      }
      const input = line.trim();
      const command = input.toLowerCase();
      if (command === "quit") {
        break;
      }
      if (command === "help") {
        write(COMMANDS);
        continue;
      }
      if (command === "look" || command.length === 0) {
        continue;
      }
      if (/^\d+$/u.test(input)) {
        const view = session.runtime.projectActions(session.state)[
          Number(input) - 1
        ];
        if (view === undefined) {
          write(`There is no action ${input}.`);
        } else if (!view.available) {
          write(`That action is not available: ${String(view.reason)}.`);
        } else {
          const { card } = run.click(session.runtime.actionOf(view)!);
          write(renderCard(card));
          await saveTrace();
        }
        continue;
      }
      if (dm === undefined || dm.budget.spent()) {
        write(
          dm === undefined
            ? DM_OFF_NOTICE
            : `The AI call budget is spent. ${DM_OFF_NOTICE}`,
        );
        continue;
      }
      const { entry } = await run.message(input, dm.model);
      entry.cards.forEach((card) => write(renderCard(card)));
      write(`DM: ${entry.reply}`);
      await saveTrace();
    }
  } finally {
    lines.close();
  }
  if (session.state.status !== "playing") {
    write(renderEnding(session));
  }
  if (options.tracePath !== undefined) {
    write(`Trace written: ${options.tracePath}`);
  }
}

class UsageError extends Error {}

async function main(): Promise<void> {
  let options: Options;
  try {
    options = parseOptions(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 2;
    return;
  }
  if (options.mode === "help") {
    process.stdout.write(`${USAGE}\n`);
    return;
  }
  try {
    // An adventure file is the only module: the built-ins are not loaded.
    const adventures =
      options.adventureFile === undefined
        ? await loadBuiltInFifthAdventures()
        : [await loadFifthAdventure(options.adventureFile)];
    if (options.mode === "replay") {
      const { turns, state } = await verifyFifthTraceFile(
        options.path,
        adventures,
      );
      process.stdout.write(
        `Trace verified: ${options.path} (${turns} turns, ${state.status}).\n`,
      );
      return;
    }
    await play(options, adventures);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}

await main();
