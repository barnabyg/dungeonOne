/**
 * The generic runtime interface.
 *
 * The AI DM turn loop and the model adapters depend only on this module, and
 * take the runtime they drive as an argument. The 5e runtime (runtime-5e.ts)
 * implements `AdventureRuntime`; the tests also drive a minimal counter
 * runtime. A lint rule keeps shared modules from importing the 5e game.
 *
 * Runtime state is engine-owned JSON. Shared code reads only its `status`,
 * persists it, compares it and hands it back to the runtime that produced it.
 */
import type { RandomSource } from "./random.js";

/** `escaped`: the player chose to leave the adventure, alive. */
export type RuntimeStatus =
  "playing" | "victory" | "defeat" | "escaped" | "quit";

/** Opaque, serialisable session state owned by one runtime. */
export type RuntimeState = Readonly<{ status: RuntimeStatus }>;

/** A validated player action; its other fields belong to the runtime. */
export type RuntimeAction = Readonly<{ type: string }>;

export type RuntimeEvent = Readonly<{ type: string }>;

export type RuntimeRejection = Readonly<{ reason: string }>;

export type RuntimeResult =
  | Readonly<{
      state: RuntimeState;
      events: readonly RuntimeEvent[];
      rejection?: never;
    }>
  | Readonly<{
      state: RuntimeState;
      rejection: RuntimeRejection;
      events?: never;
    }>;

/** The player-safe scene: everything the AI DM and the browser may see. */
export type DmScene = Readonly<{
  title: string;
  objective: string;
  outcome: RuntimeStatus;
  /** For a runtime with alarms: that the alarm is raised, in the adventure's words. */
  alarm?: string;
  /**
   * For a runtime with wandering encounters: what last wandered into the
   * room, a fight that came or an omen heard, until the character moves on.
   */
  wandering?: string;
  /**
   * For a runtime that remembers the rooms the character knows: a line for
   * each other room, what the character learned there, within a size cap.
   */
  knownRooms?: readonly string[];
  room: Readonly<{
    id: string;
    name: string;
    description: string;
    /** The name of the part of the adventure the room is in, for a runtime with regions. */
    region?: string;
    features: readonly Readonly<{
      id: string;
      name: string;
      description: string;
    }>[];
    items: readonly Readonly<{
      id: string;
      name: string;
      description: string;
    }>[];
    opponents: readonly Readonly<{
      id: string;
      name: string;
      condition:
        | "living"
        | "defeated"
        | "fleeing"
        | "fled"
        | "surrendering"
        | "surrendered";
    }>[];
    npcs?: readonly Readonly<{
      id: string;
      name: string;
      condition: "living";
      description?: string;
      subjects: readonly Readonly<{
        id: string;
        name: string;
      }>[];
    }>[];
    exits: readonly Readonly<{
      destinationId: string;
      /** The way the exit leads, such as "north" or "up", if the runtime has a map. */
      direction?: string;
      name: string;
      doorway?: Readonly<{
        doorId: string;
        name: string;
        open: boolean;
      }>;
    }>[];
  }>;
  combatStatus?: string;
}>;

export type CharacterStatus = Readonly<{
  hp: number;
  maxHp: number;
  equipment: readonly Readonly<{ id: string; name: string }>[];
  /** Gear carried but not equipped, for a runtime with catalogue gear. */
  stowed?: readonly Readonly<{ id: string; name: string }>[];
  collectedItems: readonly Readonly<{
    id: string;
    name: string;
    description?: string;
  }>[];
  /** The coin the character holds, in mixed denominations ("0 cp" when empty), for a runtime with a purse. */
  purse?: string;
  /** The ammunition the character holds ("17 arrows", or "none"), for a runtime with ranged weapons. */
  ammunition?: string;
  /** Each attack the character makes with its weapons, with its bonus and damage. */
  attacks?: readonly string[];
  /** The weight carried against the most the character can carry, for a runtime that weighs it. */
  carrying?: string;
  outcome: RuntimeStatus;
  combatTurn?: string;
  resources?: readonly string[];
  /** The character's conditions in a fight, each with its source and how it ends. */
  conditions?: readonly string[];
  /** The character's class features, each with what it does, for a runtime with classes. */
  features?: readonly string[];
}>;

/** The AI DM's tools for reading the scene and acting in it. */
export type GameToolName =
  | "look"
  | "get_character_status"
  | "move"
  | "examine"
  | "search"
  | "take"
  | "use_item"
  | "talk"
  | "attack";

/** The AI DM's tools for 5e class features, doors, traps and gear. */
export type FifthToolName =
  | "second_wind"
  | "action_surge"
  | "hide"
  | "steady_aim"
  | "disengage"
  | "flee"
  | "uncanny_dodge"
  | "take_hit"
  | "tactical_mind"
  | "rest"
  | "long_rest"
  | "cast"
  | "light_attack"
  | "sneak"
  | "ambush"
  | "react"
  | "end_turn"
  | "force_door"
  | "pick_lock"
  | "break_door"
  | "unlock"
  | "operate"
  | "use_on"
  | "use_feature"
  | "disarm"
  | "equip"
  | "unequip"
  | "swap_weapon"
  | "drop"
  | "trade"
  | "divine_spark"
  | "turn_undead"
  | "preserve_life"
  | "spiritual_weapon"
  | "vampiric_touch";

/** A bounded tool the AI DM may call; the runtime offers only legal ones. */
export type GameToolDefinition = Readonly<{
  type: "function";
  name: GameToolName | FifthToolName;
  description: string;
  strict: true;
  parameters: Readonly<Record<string, unknown>>;
}>;

export type GameToolCall = Readonly<{
  name: string;
  argumentsJson: string;
}>;

export type DmInspection = Readonly<
  | {
      type: "feature" | "item";
      id: string;
      name: string;
      description: string;
    }
  | {
      type: "opponent";
      id: string;
      name: string;
      description: string;
      condition: "living" | "defeated";
    }
  | {
      type: "door";
      id: string;
      name: string;
      description: string;
      open: boolean;
    }
  | {
      type: "named_exit";
      destinationId: string;
      name: string;
      doorway?: Readonly<{
        doorId: string;
        name: string;
        open: boolean;
      }>;
    }
>;

export type ToolValidationErrorCode =
  | "unknown-tool"
  | "malformed-json"
  | "invalid-arguments"
  | "unavailable-reference";

export type RuntimeToolResult = Readonly<{
  state: RuntimeState;
  action?: RuntimeAction;
  engineResult?:
    | Readonly<{ events: readonly RuntimeEvent[] }>
    | Readonly<{ rejection: RuntimeRejection }>;
  modelOutput:
    | Readonly<{
        ok: true;
        scene?: DmScene;
        status?: CharacterStatus;
        events?: readonly RuntimeEvent[];
        inspection?: DmInspection;
      }>
    | Readonly<{
        ok: false;
        error:
          | Readonly<{ code: ToolValidationErrorCode }>
          | Readonly<{ code: "action-rejected"; rejection: RuntimeRejection }>;
        scene?: DmScene;
      }>;
}>;

export type AdventureRuntime = Readonly<{
  id: string;
  version: string;
  rulesVersion: string;
  promptVersion: string;
  systemPrompt: string;
  toolSchemaVersion: string;
  readToolNames: readonly string[];
  mutationToolNames: readonly string[];
  /** Create a fresh session. */
  createSession(): RuntimeState;
  /** Resolve one action. Dice come only from `random`. */
  handleAction(
    state: RuntimeState,
    action: RuntimeAction,
    random?: Pick<RandomSource, "roll">,
  ): RuntimeResult;
  renderResult(result: RuntimeResult): string;
  renderDmNarration?(
    call: GameToolCall,
    result: RuntimeToolResult,
  ): string | undefined;
  /** Validate and resolve one AI DM tool call against the legal actions. */
  dispatchGameTool(
    state: RuntimeState,
    call: GameToolCall,
    random?: Pick<RandomSource, "roll">,
    playerInput?: string,
  ): RuntimeToolResult;
  /** The tools legal in this state. */
  getGameToolDefinitions(state: RuntimeState): readonly GameToolDefinition[];
  projectCharacterStatus(state: RuntimeState): CharacterStatus;
  projectDmScene(state: RuntimeState): DmScene;
}>;
