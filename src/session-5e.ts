/**
 * A 5e adventure session and its save file (format version 72).
 *
 * The save holds the character as it started, the adventure module's digest,
 * the settings it plays by (#506: copied when it started, whatever the
 * settings file says later), the session's seed, every committed action with the dice it drew, the
 * resulting state and the conversation history. Loading replays every action
 * from the seed and checks each die, the final state and the draw count
 * against the file, so a resumed session continues exactly: same state, same
 * position in the dice stream, same recorded rolls.
 *
 * A save in any other format version is refused with a message naming the
 * file, and left untouched.
 */
import { isGameIconId } from "./icons-5e.js";
import { isSoundId } from "./sounds-5e.js";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { adventureDigest, type FifthAdventure } from "./adventure-5e.js";
import { writeFileAtomically } from "./atomic-file.js";
import type {
  FifthCharacterLibrary,
  FifthLibraryData,
} from "./character-library-5e.js";
import { runDmTurn, type DmModel, type DmTurnResult } from "./dm-turn.js";
import { acquireFileLock } from "./file-lock.js";
import { validateCharacter, type CharacterSheet } from "./character-5e.js";
import { DAMAGE_ADJUSTMENTS } from "./encounter-5e.js";
import { isOneOf } from "./json-shape.js";
import { createSeededRandom, RANDOM_ALGORITHM } from "./random.js";
import { REACTION_BANDS } from "./reaction-5e.js";
import type { GameToolCall } from "./runtime-contract.js";
import {
  DEFAULT_SETTINGS,
  parseWithSettings,
  readSettings,
  type GameSettings,
} from "./settings-5e.js";
import {
  createFifthRuntime,
  describeFifthResult,
  type FifthAction,
  type FifthEvent,
  type FifthRejection,
  type FifthResult,
  type FifthRuntime,
  type FifthState,
  ROLL_GROUP_BANDS,
  ROLL_GROUP_KEYS,
  ROLL_OUTCOMES,
  ROLL_PURPOSES,
  type ResultLine,
  SHOWN_DIE_KEYS,
} from "./runtime-5e.js";

export const FIFTH_SESSION_FORMAT = 72;
const MAX_SESSION_BYTES = 8 * 1024 * 1024;
const MAX_TRANSITIONS = 5000;
const MAX_HISTORY = 5000;

export type RollRecord = Readonly<{ sides: number; value: number }>;

export type Transition = Readonly<{
  sequence: number;
  /** How the player asked: the opening, a click, or a message to the AI DM. */
  source: "start" | "click" | "message";
  action: FifthAction;
  rolls: readonly RollRecord[];
}>;

/**
 * An engine-authored result the browser shows as a card: `narration` for an
 * action that only entered a room, or a quiet start room's opening; `result`
 * for any other resolved action; `rejection` for a refusal. The browser
 * shows them in one card style (#524). `lines` split `text` line by line,
 * each with the rolls behind it grouped by purpose.
 */
export type HistoryCard = Readonly<{
  kind: "narration" | "result" | "rejection";
  text: string;
  lines: readonly ResultLine[];
}>;

/** One exchange: the player's message (if typed), the reply and its cards. */
export type HistoryEntry = Readonly<{
  player?: string;
  reply: string;
  cards: readonly HistoryCard[];
}>;

type SessionFile = Readonly<{
  kind: "dungeon-one-5e-session";
  formatVersion: typeof FIFTH_SESSION_FORMAT;
  id: string;
  character: CharacterSheet;
  adventure: Readonly<{ id: string; digest: string }>;
  settings: GameSettings;
  random: Readonly<{ algorithm: string; seed: number; position: number }>;
  transitions: readonly Transition[];
  state: FifthState;
  history: readonly HistoryEntry[];
}>;

/** The dice stream for the library's session `number` under `seed`. */
export function sessionSeed(seed: number, number: number): number {
  return createHash("sha256")
    .update(`5e-session:${seed}:${number}`)
    .digest()
    .readUInt32LE(0);
}

const RECOVERY =
  "The file has not been changed. Stop the game and copy the character library and its adventure directory together. On the matching build with the original adventure, continue the copy to finish and settle any pending rewards. Move it aside only after making the copy. Abandoning from the character sheet forfeits pending rewards.";

function invalid(path: string): Error {
  return new Error(`Invalid adventure session ${path}.`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

type Visit = Readonly<{ characterId: string; adventureId: string }>;

/** The two identities are fixed when the session is created. Reading them
 * does not require replaying its turns or having the module installed. */
async function readVisit(
  directory: string,
  name: string,
): Promise<Visit | undefined> {
  const path = join(directory, name);
  try {
    if ((await stat(path)).size > MAX_SESSION_BYTES) {
      return undefined;
    }
    const file = parseWithSettings(await readFile(path), MAX_SESSION_BYTES, 64);
    if (
      isRecord(file) &&
      file.kind === "dungeon-one-5e-session" &&
      file.formatVersion === FIFTH_SESSION_FORMAT &&
      file.id === name.slice(0, -5) &&
      isRecord(file.character) &&
      typeof file.character.id === "string" &&
      isRecord(file.adventure) &&
      typeof file.adventure.id === "string"
    ) {
      return { characterId: file.character.id, adventureId: file.adventure.id };
    }
  } catch {
    // An unreadable archive must not prevent opening the character library.
  }
  return undefined;
}

/** Scan once per new adventure, reading only session identities we lack. */
export function savedAdventureVisits(directory: string) {
  const known = new Map<string, Visit>();
  let cached:
    { started: number; visits: Promise<Map<string, Set<string>>> } | undefined;
  async function scan() {
    const byCharacter = new Map<string, Set<string>>();
    let files;
    try {
      files = await readdir(directory, { withFileTypes: true });
    } catch {
      // A missing or unreadable archive does not block the character sheet.
      return byCharacter;
    }
    for (const file of files) {
      if (!file.isFile() || !/^[a-f0-9]{32}\.json$/.test(file.name)) {
        continue;
      }
      const visit =
        known.get(file.name) ?? (await readVisit(directory, file.name));
      if (visit === undefined) {
        continue;
      }
      known.set(file.name, visit);
      const ids = byCharacter.get(visit.characterId) ?? new Set<string>();
      ids.add(visit.adventureId);
      byCharacter.set(visit.characterId, ids);
    }
    return byCharacter;
  }
  return (started: number) => {
    if (cached?.started !== started) {
      cached = { started, visits: scan() };
    }
    return cached.visits;
  };
}

function validRolls(value: unknown): value is RollRecord[] {
  return (
    Array.isArray(value) &&
    value.every(
      (roll) =>
        isRecord(roll) &&
        Object.keys(roll).sort().join(",") === "sides,value" &&
        Number.isSafeInteger(roll.sides) &&
        Number.isSafeInteger(roll.value),
    )
  );
}

function validHistory(value: unknown): value is HistoryEntry[] {
  const text = (entry: unknown) =>
    typeof entry === "string" && entry.length <= 20000;
  return (
    Array.isArray(value) &&
    value.length <= MAX_HISTORY &&
    value.every(
      (entry) =>
        isRecord(entry) &&
        Object.keys(entry).every((key) =>
          ["player", "reply", "cards"].includes(key),
        ) &&
        (entry.player === undefined || text(entry.player)) &&
        text(entry.reply) &&
        Array.isArray(entry.cards) &&
        entry.cards.every(
          (card) =>
            isRecord(card) &&
            Object.keys(card).sort().join(",") === "kind,lines,text" &&
            ["narration", "result", "rejection"].includes(String(card.kind)) &&
            text(card.text) &&
            Array.isArray(card.lines) &&
            card.lines.every(
              (line) =>
                isRecord(line) &&
                Object.keys(line).every((key) =>
                  ["text", "rolls", "icons", "sound"].includes(key),
                ) &&
                text(line.text) &&
                Array.isArray(line.rolls) &&
                line.rolls.every(validRollGroup) &&
                (line.icons === undefined ||
                  validIcons(line.icons, line.text as string)) &&
                (line.sound === undefined || isSoundId(line.sound)),
            ) &&
            card.lines.map((line) => (line as ResultLine).text).join("\n") ===
              card.text,
        ),
    )
  );
}

/** A line's icons (#377): known icons, in order, within its text. */
function validIcons(value: unknown, line: string): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (mark, index) =>
        isRecord(mark) &&
        Object.keys(mark).sort().join(",") === "at,icon" &&
        Number.isSafeInteger(mark.at) &&
        (mark.at as number) >= 0 &&
        (mark.at as number) < line.length &&
        (index === 0 ||
          (mark.at as number) > (value[index - 1] as { at: number }).at) &&
        isGameIconId(mark.icon),
    )
  );
}

function validRollGroup(value: unknown): boolean {
  const integer = (field: unknown) => Number.isSafeInteger(field);
  const optional = (field: unknown, check: (field: unknown) => boolean) =>
    field === undefined || check(field);
  const label = (field: unknown) =>
    typeof field === "string" && field.length <= 200;
  return (
    isRecord(value) &&
    Object.keys(value).every((key) => isOneOf(ROLL_GROUP_KEYS, key)) &&
    isOneOf(ROLL_PURPOSES, value.purpose) &&
    label(value.roller) &&
    optional(value.target, label) &&
    Array.isArray(value.dice) &&
    value.dice.every(
      (die) =>
        isRecord(die) &&
        integer(die.sides) &&
        integer(die.value) &&
        optional(die.dropped, (dropped) => dropped === true) &&
        optional(die.countsAs, (countsAs) => countsAs === 3) &&
        optional(die.sneakAttack, (sneakAttack) => sneakAttack === true) &&
        optional(die.effect, label) &&
        Object.keys(die).every((key) => isOneOf(SHOWN_DIE_KEYS, key)),
    ) &&
    integer(value.modifier) &&
    integer(value.total) &&
    optional(
      value.rollOff,
      (rollOff) => Array.isArray(rollOff) && rollOff.every(integer),
    ) &&
    optional(value.mode, label) &&
    optional(value.armorClass, integer) &&
    optional(value.outcome, (outcome) => isOneOf(ROLL_OUTCOMES, outcome)) &&
    optional(value.reaction, (reaction) => isOneOf(REACTION_BANDS, reaction)) &&
    optional(value.band, (band) => isOneOf(ROLL_GROUP_BANDS, band)) &&
    optional(value.label, label) &&
    optional(value.proficiency, integer) &&
    optional(value.dc, integer) &&
    optional(value.halved, (halved) => halved === true) &&
    optional(value.adjustment, (adjustment) =>
      isOneOf(DAMAGE_ADJUSTMENTS, adjustment),
    ) &&
    optional(value.damageType, label) &&
    optional(value.hpAfter, integer) &&
    optional(value.maxHp, integer)
  );
}

export class FifthSession {
  readonly runtime: FifthRuntime;
  // Rebuilt from accepted actions on resume. The most recent result clears
  // on adjustment, but a clue revealed by a failed attempt stays visible.
  private readonly failedMechanisms = new Set<string>();

  hasFailedAttempt(featureId: string) {
    return this.failedMechanisms.has(featureId);
  }

  /** The latest arrival can be rendered again with new prose and the original events and dice. */
  arrivalCard?: Readonly<{
    original: HistoryCard;
    describe: (prose: string) => HistoryCard;
  }>;
  private readonly random: ReturnType<typeof createSeededRandom>;
  private position = 0;
  private drawn: RollRecord[] = [];
  private constructor(
    /** The save file; undefined for a session kept only in memory. */
    readonly path: string | undefined,
    readonly id: string,
    readonly seed: number,
    adventure: FifthAdventure,
    readonly character: CharacterSheet,
    readonly settings: GameSettings,
    public state: FifthState,
    readonly transitions: Transition[],
    readonly history: HistoryEntry[],
  ) {
    // Scarce items found (#507) draws from the session's seed.
    this.runtime = createFifthRuntime(adventure, character, {}, settings, seed);
    this.random = createSeededRandom(seed);
  }

  get adventure(): FifthAdventure {
    return this.runtime.adventure;
  }

  get randomPosition(): number {
    return this.position;
  }

  /** Draws from the session's stream, recording each die. */
  private readonly roller = {
    roll: (sides: number): number => {
      const value = this.random.roll(sides);
      this.position += 1;
      this.drawn.push({ sides, value });
      return value;
    },
  };

  private resolve(
    run: () => FifthResult | ReturnType<FifthRuntime["dispatchGameTool"]>,
  ) {
    this.drawn = [];
    const result = run();
    const rolls = this.drawn;
    this.drawn = [];
    return { result, rolls };
  }

  /** Records a committed action and its dice, and moves to its state. */
  private commit(
    action: FifthAction,
    source: Transition["source"],
    state: FifthState,
    rolls: readonly RollRecord[],
  ): void {
    if (action.type === "operate") {
      for (const progress of state.mechanisms) {
        if (progress.failed) {
          this.failedMechanisms.add(progress.id);
        }
      }
    }
    this.transitions.push({
      sequence: this.transitions.length + 1,
      source,
      action,
      rolls,
    });
    this.state = state;
  }

  /**
   * Resolves one action. A rejection draws no dice and changes nothing; an
   * accepted action is recorded but not yet saved (see `persist`).
   */
  act(
    action: FifthAction,
    source: Transition["source"],
  ): Readonly<{ result: FifthResult; rolls: readonly RollRecord[] }> {
    const { result, rolls } = this.resolve(() =>
      this.runtime.handleAction(this.state, action, this.roller),
    );
    const resolved = result as FifthResult;
    if (resolved.rejection !== undefined) {
      if (rolls.length > 0) {
        throw new Error("A rejected action drew dice.");
      }
    } else {
      this.commit(action, source, resolved.state, rolls);
    }
    return { result: resolved, rolls };
  }

  /**
   * Resolves one AI DM tool call, recording any action it commits. `card` is
   * the engine's result or refusal when the call reached the engine.
   */
  dispatch(call: GameToolCall) {
    const before = this.state;
    const { result, rolls } = this.resolve(() =>
      this.runtime.dispatchGameTool(before, call, this.roller),
    );
    const dispatched = result as ReturnType<FifthRuntime["dispatchGameTool"]>;
    const engine = dispatched.engineResult;
    if (engine === undefined || !("events" in engine)) {
      if (rolls.length > 0) {
        throw new Error("A rejected tool call drew dice.");
      }
      return {
        result: dispatched,
        rolls,
        ...(engine === undefined
          ? {}
          : {
              card: this.card(
                {
                  state: before,
                  rejection: engine.rejection as FifthRejection,
                },
                rolls,
              ),
            }),
      };
    }
    const state = dispatched.state as FifthState;
    this.commit(dispatched.action as FifthAction, "message", state, rolls);
    return {
      result: dispatched,
      rolls,
      card: this.card(
        { state, events: engine.events as readonly FifthEvent[] },
        rolls,
      ),
    };
  }

  /**
   * Hands the player's typed `message` to the AI DM for one turn, as the
   * browser does: the DM sees the last four exchanges, acts only through
   * offered tools and draws dice only through them. The exchange is recorded
   * in the history as it goes, each engine card as it resolves, and
   * `onCommit` runs after each committed action, before the reply is
   * written, so a caller can save it.
   */
  async converse(
    message: string,
    model: DmModel,
    onCommit: () => Promise<void> = async () => undefined,
  ): Promise<Readonly<{ entry: HistoryEntry; turn: DmTurnResult }>> {
    const cards: HistoryCard[] = [];
    const index = this.history.length;
    const record = (reply: string): HistoryEntry => {
      const entry: HistoryEntry = { player: message, reply, cards: [...cards] };
      this.history[index] = entry;
      return entry;
    };
    const turn = await runDmTurn({
      state: this.state,
      playerInput: message,
      transcript: this.history.slice(-4).flatMap((entry) => [
        ...(entry.player === undefined
          ? []
          : [{ role: "player" as const, text: entry.player }]),
        {
          role: "dungeon-master" as const,
          text: entry.reply || entry.cards.map(({ text }) => text).join("\n"),
        },
      ]),
      random: {
        roll() {
          throw new Error("An AI DM turn draws dice only through tools.");
        },
      },
      model,
      runtime: this.runtime,
      resultSurface: "browser-cards",
      executeTool: async (_state, call) => {
        const dispatched = this.dispatch(call);
        if (dispatched.card !== undefined) {
          cards.push(dispatched.card);
          if (dispatched.card.kind !== "rejection") {
            record("The reply was interrupted; the result is shown below.");
            await onCommit();
          }
        }
        return { result: dispatched.result, rolls: dispatched.rolls };
      },
    });
    return { entry: record(turn.narration), turn };
  }

  /** The engine-authored card for a resolved action and the dice it drew. */
  card(result: FifthResult, rolls: readonly RollRecord[]): HistoryCard {
    const original = this.renderCard(result, rolls);
    const arrival = result.events?.find(({ type }) => type === "entered");
    if (arrival && result.events) {
      const { events, state } = result;
      this.arrivalCard = {
        original,
        describe: (description) =>
          this.renderCard(
            {
              state,
              events: events.map((event) =>
                event === arrival ? { ...arrival, description } : event,
              ),
            },
            rolls,
          ),
      };
    } else {
      delete this.arrivalCard;
    }
    return original;
  }

  private renderCard(
    result: FifthResult,
    rolls: readonly RollRecord[],
  ): HistoryCard {
    const lines = describeFifthResult(
      result,
      rolls,
      this.character.name,
      this.runtime.lineLookup,
    );
    return {
      kind:
        result.rejection !== undefined
          ? "rejection"
          : result.events.every(({ type }) => type === "entered")
            ? "narration"
            : "result",
      text: lines.map(({ text }) => text).join("\n"),
      lines,
    };
  }

  /** Saves the session atomically under its file lock. */
  async persist(): Promise<void> {
    if (this.path === undefined) {
      throw new Error("This adventure session is kept only in memory.");
    }
    const file: SessionFile = {
      kind: "dungeon-one-5e-session",
      formatVersion: FIFTH_SESSION_FORMAT,
      id: this.id,
      character: this.character,
      adventure: {
        id: this.adventure.id,
        digest: adventureDigest(this.adventure),
      },
      settings: this.settings,
      random: {
        algorithm: RANDOM_ALGORITHM,
        seed: this.seed,
        position: this.position,
      },
      transitions: this.transitions,
      state: this.state,
      history: this.history,
    };
    const bytes = `${JSON.stringify(file)}\n`;
    if (Buffer.byteLength(bytes) > MAX_SESSION_BYTES) {
      throw new Error(
        "Adventure session byte limit reached; the last change was not saved.",
      );
    }
    await mkdir(dirname(this.path), { recursive: true });
    const release = await acquireFileLock(this.path);
    try {
      await writeFileAtomically(this.path, bytes);
    } finally {
      await release();
    }
  }

  /**
   * Creates a session at `path` and begins it (starting the start room's
   * fight, if it has one), saving it before it is returned. The opening card
   * enters the start room.
   */
  static async create(
    path: string,
    id: string,
    seed: number,
    adventure: FifthAdventure,
    character: CharacterSheet,
    settings: GameSettings = DEFAULT_SETTINGS,
  ): Promise<FifthSession> {
    const session = FifthSession.start(
      path,
      id,
      seed,
      adventure,
      character,
      settings,
    );
    await session.persist();
    return session;
  }

  /**
   * Begins a session kept only in memory, exactly as `create` begins a saved
   * one. The command-line adapter starts at the defaults. Trace replay
   * supplies the recorded settings.
   */
  static begin(
    seed: number,
    adventure: FifthAdventure,
    character: CharacterSheet,
    settings: GameSettings = DEFAULT_SETTINGS,
  ): FifthSession {
    return FifthSession.start(
      undefined,
      randomBytes(16).toString("hex"),
      seed,
      adventure,
      character,
      settings,
    );
  }

  private static start(
    path: string | undefined,
    id: string,
    seed: number,
    adventure: FifthAdventure,
    character: CharacterSheet,
    settings: GameSettings,
  ): FifthSession {
    const session = new FifthSession(
      path,
      id,
      seed,
      adventure,
      validateCharacter(character),
      settings,
      createFifthRuntime(
        adventure,
        character,
        {},
        settings,
        seed,
      ).createSession(),
      [],
      [],
    );
    const { result, rolls } = session.act({ type: "begin" }, "start");
    if (result.rejection !== undefined) {
      throw new Error(result.rejection.reason);
    }
    const room = adventure.rooms.find(
      ({ id: roomId }) => roomId === adventure.startRoomId,
    )!;
    const opponents =
      adventure.encounters.find(
        ({ id: encounterId }) => encounterId === room.encounterId,
      )?.opponents ?? [];
    // The opening is an arrival like any other (#524): the start room
    // entered, then whatever its fight began with.
    const arrival: FifthEvent = {
      type: "entered",
      roomId: room.id,
      name: room.name,
      description: room.description,
      opponents: opponents.map(({ description }) => description),
      opponentIds: opponents.map(({ id: opponentId }) => opponentId),
    };
    session.history.push({
      reply: "",
      cards: [
        session.card({ ...result, events: [arrival, ...result.events] }, rolls),
      ],
    });
    return session;
  }

  /**
   * Loads and verifies a session. `adventures` are the modules this build
   * offers; a session whose module changed since it started is refused.
   */
  static async load(
    path: string,
    adventures: readonly FifthAdventure[],
  ): Promise<FifthSession> {
    let decoded: unknown;
    try {
      decoded = parseWithSettings(await readFile(path), MAX_SESSION_BYTES, 64);
    } catch (error) {
      if (error instanceof Error && "code" in error) {
        throw error;
      }
      throw invalid(path);
    }
    if (!isRecord(decoded) || decoded.kind !== "dungeon-one-5e-session") {
      throw invalid(path);
    }
    if (decoded.formatVersion !== FIFTH_SESSION_FORMAT) {
      throw new Error(
        `${path} is an adventure session in format version ${String(decoded.formatVersion)}, not ${FIFTH_SESSION_FORMAT}. This build cannot continue it. Move it aside; the file has not been changed.`,
      );
    }
    const file = decoded as SessionFile;
    if (
      Object.keys(file).sort().join(",") !==
        "adventure,character,formatVersion,history,id,kind,random,settings,state,transitions" ||
      typeof file.id !== "string" ||
      !/^[a-f0-9]{32}$/.test(file.id) ||
      !isRecord(file.adventure) ||
      !isRecord(file.random) ||
      file.random.algorithm !== RANDOM_ALGORITHM ||
      !Number.isInteger(file.random.seed) ||
      file.random.seed < 0 ||
      file.random.seed > 0xffffffff ||
      !Array.isArray(file.transitions) ||
      file.transitions.length > MAX_TRANSITIONS ||
      !validHistory(file.history)
    ) {
      throw invalid(path);
    }
    const adventure = adventures.find(({ id }) => id === file.adventure.id);
    if (adventure === undefined) {
      throw new Error(
        `${path} is an adventure in ${String(file.adventure.id)}, which this build does not have. ${RECOVERY}`,
      );
    }
    if (adventureDigest(adventure) !== file.adventure.digest) {
      throw new Error(
        `${path} was started in a different version of ${adventure.title} (${adventure.id}), so this build cannot continue it. ${RECOVERY}`,
      );
    }
    let character: CharacterSheet;
    try {
      character = validateCharacter(file.character);
    } catch {
      throw invalid(path);
    }
    const settings = readSettings(file.settings, () => invalid(path), true);
    const session = new FifthSession(
      path,
      file.id,
      file.random.seed,
      adventure,
      character,
      settings,
      createFifthRuntime(
        adventure,
        character,
        {},
        settings,
        file.random.seed,
      ).createSession(),
      [],
      [...file.history],
    );
    const diverged = (where: string) =>
      new Error(
        `Invalid adventure session ${path}. Replay of ${adventure.title} (${adventure.id}) diverged ${where}. ${RECOVERY}`,
      );
    // Replay: every action must be accepted and draw exactly its dice.
    for (const [index, transition] of file.transitions.entries()) {
      if (
        !isRecord(transition) ||
        Object.keys(transition).sort().join(",") !==
          "action,rolls,sequence,source" ||
        transition.sequence !== index + 1 ||
        !["start", "click", "message"].includes(String(transition.source)) ||
        !validRolls(transition.rolls)
      ) {
        throw invalid(path);
      }
      const { result, rolls } = session.act(
        transition.action as FifthAction,
        transition.source as Transition["source"],
      );
      if (
        result.rejection !== undefined ||
        !isDeepStrictEqual(rolls, transition.rolls)
      ) {
        throw diverged(`at action ${index + 1}`);
      }
    }
    if (
      !isDeepStrictEqual(session.state, file.state) ||
      session.position !== file.random.position ||
      !isDeepStrictEqual(session.transitions, file.transitions)
    ) {
      throw diverged("at the saved state");
    }
    return session;
  }
}

/**
 * Starts `characterId` on `adventure` under `settings`, which the session
 * keeps to its end: saves a new session with its fight begun, then records
 * it in the library. A stale `revision`, or a character that is defeated or
 * already adventuring, starts nothing.
 */
export async function startFifthAdventure(
  library: FifthCharacterLibrary,
  browserSeed: number,
  characterId: string,
  adventure: FifthAdventure,
  revision: string,
  settings: GameSettings = DEFAULT_SETTINGS,
): Promise<FifthSession> {
  const data = await library.read();
  if (data.revision !== revision) {
    throw new Error(
      "Character library request is stale; refresh before retrying.",
    );
  }
  const record =
    data.characters[library.startable(data, characterId, adventure.id)]!;
  const number = data.sessionsStarted + 1;
  const id = randomBytes(16).toString("hex");
  const session = await FifthSession.create(
    library.sessionPath(id),
    id,
    sessionSeed(browserSeed, number),
    adventure,
    record.sheet,
    settings,
  );
  // A crash before this line leaves an unreferenced session file and no
  // change to the library, so the player can simply start again.
  await library.attachSession(
    characterId,
    { id, adventureId: adventure.id },
    number,
    revision,
  );
  await settleFifthSession(library, session);
  return session;
}

/**
 * Settles an ended session's character in the library: after a victory or an
 * escape the character holds what the session held at the end and is
 * credited what it earned; after a defeat it is recorded defeated. Call it
 * after the session is saved. Once the library no longer names the session
 * (settled or abandoned), a retry after an interruption never settles twice.
 */
export async function settleFifthSession(
  library: FifthCharacterLibrary,
  session: FifthSession,
): Promise<FifthLibraryData> {
  const { status } = session.state;
  if (status === "playing") {
    return library.read();
  }
  if (status === "quit") {
    throw new Error("A 5e adventure cannot be quit.");
  }
  return library.settleSession(
    session.character.id,
    session.id,
    status,
    session.runtime.projectSettlement(session.state),
  );
}
