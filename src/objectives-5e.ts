import { WELL } from "./hollow-moon-5e.js";
import { BELL_TWICE } from "./adventure-5e.js";
import type { FifthSession } from "./session-5e.js";

// Show completed objectives without revealing the steps still to come.
export function objectiveView({ adventure, state, runtime }: FifthSession) {
  const status = runtime.projectObjective(state);
  const progress = (targets: [string, boolean][]) => {
    const completed = targets
      .filter(([, done]) => done)
      .map(([label]) => label);
    return completed.length
      ? { completed, total: targets.length }
      : { completed };
  };
  if (adventure.id === "goblin-kings-gold") {
    return {
      status,
      ...progress([
        ["Grubnak defeated", state.flags.includes("king-defeated")],
        ["Treasury reached", state.flags.includes("hoard-reached")],
      ]),
    };
  }
  if (adventure.id === BELL_TWICE) {
    const done = state.flags.includes("done");
    return {
      status: done ? "met" : status,
      ...progress([["False signal stopped", done]]),
    };
  }
  if (adventure.id === WELL) {
    const repaired = state.flags.includes("gauge-mended");
    return {
      status: repaired ? "met" : status,
      ...progress([
        [
          repaired ? "Flood warning restored" : "Silver moon",
          repaired || state.flags.includes("moon-claimed"),
        ],
      ]),
    };
  }
  if (adventure.id === "last-shift-at-cinder-mint") {
    const rescued = status === "met" || status === "alternative";
    return {
      status: rescued ? "met" : status,
      ...progress([
        ["Six apprentices saved", rescued],
        ["Third Bell claimed", state.flags.includes("bell-claimed")],
      ]),
    };
  }
  return { status, completed: [] };
}
