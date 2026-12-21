import type { FifthState } from "./runtime-5e.js";
import type { FifthEnding } from "./adventure-5e.js";

export const WEIR = "coldwater-weirgate";
const feeId = WEIR + "/reeves-fee";
export function commission(
  ending: FifthEnding | undefined,
  finds: readonly string[],
) {
  return ending?.kind === "victory" && !finds.includes(feeId)
    ? { id: feeId, copper: 10000 }
    : undefined;
}

// Both the action list and direct use requests must honour the same interlocks.
export function canOperate(state: FifthState, id: string) {
  const has = (flag: string) => state.flags.includes(flag);
  switch (id) {
    case "hobbs-shackle":
      return !has("bell-rung") && !has("hobb-free");
    case "guard-chain":
      return has("bell-rung") && !has("hobb-free");
    case "master-lever":
    case "sluice-levers":
      return has("ordinary-drive") && !has("sluices-open");
    case "test-drive":
    case "bank-drive":
      return has("drive-free") && !has("clan-out");
    case "lock-paddles":
      return !has("third-drive") && !has("sluices-open");
    case "feeding-hatch":
      return !state.clearedEncounterIds.includes("lock-chamber-fight");
    default:
      return true;
  }
}
export function weirWitness(state: FifthState, id: string) {
  switch (id) {
    case "grisk-tube":
      return (
        !state.metEncounters?.some(
          (m) => m.encounterId === "gear-hall-fight",
        ) && !state.clearedEncounterIds.includes("gear-hall-fight")
      );
    case "grisk-captive":
      return (
        state.flags.includes("grisk-yielded") &&
        !state.flags.some((x) => x === "grisk-bound" || x === "grisk-released")
      );
    case "hobb":
      return !state.flags.includes("hobb-free");
    case "hobb-bunks":
      return state.flags.includes("bell-rung");
    case "larrow-terms":
      return state.flags.includes("release-order");
    case "packers":
      return (
        state.flags.includes("signal-known") &&
        !state.flags.includes("clan-ready") &&
        !state.flags.includes("third-drive")
      );
    default:
      return true;
  }
}

// A living ogre can follow food even after the player fled their first meeting.
// Keep its injuries and identity. Never displace a corpse or a defeated guard.
export function weirUseResult(state: FifthState, id: string): FifthState {
  // Once the water settles, even previously encountered defenders stand down.
  // Keep cleared encounters where they were for the bodies and their loot.
  if (
    state.flags.includes("warren-stood-down") &&
    !state.clearedEncounterIds.includes("warren-fight") &&
    state.metEncounters?.some((m) => m.encounterId === "warren-fight")
  ) {
    return {
      ...state,
      metEncounters: state.metEncounters.filter(
        (m) => m.encounterId !== "warren-fight",
      ),
    };
  }
  if (id !== "feeding-hatch") {
    return state;
  }
  if (
    !state.metEncounters?.some((m) => m.encounterId === "lock-chamber-fight")
  ) {
    return state;
  }
  return {
    ...state,
    metEncounters: state.metEncounters.map((m) =>
      m.encounterId === "lock-chamber-fight" ? { ...m, roomId: "spillway" } : m,
    ),
  };
}

export function weirEnding(
  state: FifthState,
  ending: FifthEnding,
  finds: readonly string[],
) {
  if (ending.kind === "defeat") {
    return ending.text;
  }
  const has = (flag: string) => state.flags.includes(flag);
  const won = (id: string) => state.clearedEncounterIds.includes(id);
  const fled = (id: string) =>
    state.fledOpponents.some((o) => o.opponentId === id);
  return [
    ending.text,
    ending.kind === "victory"
      ? commission(ending, finds)
        ? "Fennick honours the contract and pays you 100 gp."
        : "The reeve’s fee has already been paid."
      : has("clan-out")
        ? "The baskets made it downriver."
        : "",
    has("hobb-free")
      ? "Hobb waves from his family’s barge."
      : "On the towpath a bargeman still calls for Hobb, the boy the gang held for ransom.",
    won("warren-fight") ? "The clan remembers the fighting by the nests." : "",
    has("grisk-bound")
      ? "Grisk faces the reeve in irons."
      : has("grisk-released") || fled("grisk")
        ? "Grisk escaped downriver."
        : won("gear-hall-fight")
          ? "Grisk fell at the gears."
          : has("grisk-yielded")
            ? "Grisk was left disarmed."
            : "Grisk remains at large.",
    won("toll-hall-fight")
      ? fled("sergeant-larrow")
        ? "Larrow abandoned the toll post."
        : "Larrow’s toll gang is broken."
      : "Larrow still controls the toll post.",
  ]
    .filter(Boolean)
    .join(" ");
}
