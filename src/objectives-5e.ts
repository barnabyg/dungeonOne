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
  return { status, completed: [] };
}
