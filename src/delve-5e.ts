import type { FifthState } from "./runtime-5e.js";

export const DELVE = "abandoned-delve";

// Silence can mean flight, release or a kill. Only a won fight settles the debt route.
export function delveVictory(state: FifthState, id: string) {
  switch (id) {
    case "debt-outstanding":
      return (
        state.clearedEncounterIds.includes("vault-ghoul") &&
        !state.flags.includes("wages-taken")
      );
    case "new-castellan":
      return state.clearedEncounterIds.includes("vault-ghoul");
    default:
      return true;
  }
}

export function knowsTom(state: FifthState) {
  return (
    state.examinedFeatureIds.includes("weapon-rack") ||
    state.talkedTopicIds.includes("inner-guard")
  );
}

export function contraryEvidence(state: FifthState) {
  return (
    state.examinedFeatureIds.includes("offering-box") ||
    state.checks.some(
      (c) => c.id === "examine:sarcophagus-lid" && c.band.startsWith("success"),
    ) ||
    (state.examinedFeatureIds.includes("standing-orders") &&
      state.visitedRoomIds.includes("guard-post"))
  );
}

// Resolve the scene at the bell. Later reading a letter cannot rewrite the event.
export function muster(state: FifthState, opening: string) {
  const fallen = state.clearedEncounterIds.includes("guard-zombie");
  const identified = knowsTom(state);
  const cottage = state.examinedFeatureIds.includes("overturned-table");
  return [
    "You steady the frayed strap with one hand and pull the clapper with the other.",
    opening,
    "“Alden, Thomas. Private.”",
    identified
      ? fallen
        ? "The spirit of the guard you destroyed at the inner door steps forward. It’s Tom."
        : "You recognise Tom, the guard from the inner door."
      : "A young soldier steps forward.",
    "You place his wages in his hand. “Your watch is relieved, Private Alden.”",
    identified && cottage
      ? "For a moment you see the boy who wrote to Nell."
      : "",
    cottage
      ? "He looks down at the money. “Two rooms,” he says, almost to himself."
      : "",
    "He salutes and is gone. When the last name is called, forty places stand empty.",
    state.flags.includes("pip-paid")
      ? "Pip wipes his nose on his sleeve. “Good,” he says. “A deal’s a deal.”"
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
