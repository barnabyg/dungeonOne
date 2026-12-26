import { WELL } from "./hollow-moon-5e.js";
import { BELL_TWICE, objectiveEnding } from "./adventure-5e.js";
import type { FifthSession } from "./session-5e.js";

// Only completed objectives cross the browser boundary. Counting recovered
// treasures is independent of whether leaving now wins the adventure.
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
  if (
    adventure.id === "abandoned-delve" &&
    adventure.flags?.includes("wages-taken")
  ) {
    const recovered = state.flags.includes("wages-taken");
    return {
      status: recovered ? "met" : status,
      ...progress([["Garrison’s pay", recovered]]),
    };
  }
  if (
    adventure.id === "coldwater-weirgate" &&
    adventure.flags?.includes("third-drive")
  ) {
    const flag = (id: string) => state.flags.includes(id);
    return {
      status: flag("sluices-open") ? "met" : status,
      ...progress([
        ["Free Hobb", flag("hobb-free")],
        ["Save the kobold clan", flag("clan-out") || flag("drained-third")],
        ["Save the harvest", flag("drained-fast") || flag("drained-third")],
      ]),
    };
  }
  if (
    adventure.id === "bramblecote-cider-house" &&
    objectiveEnding(adventure)?.onEscapeWhen === "family"
  ) {
    const recovered = (id: string) =>
      state.inventory.includes(id) || state.usedItemIds.includes(id);
    const flag = (id: string) => state.flags.includes(id);
    // Irreversible decisions are separate from the three family treasures.
    const decision = flag("signed")
      ? "Bond signed; the case is closed."
      : flag("witnessed")
        ? "Witnesses heard at Lane Gate"
        : flag("filed")
          ? "Orders filed at Lane Gate"
          : undefined;
    return {
      status,
      decision,
      ...progress([
        ["Pell press seal", recovered("press-seal")],
        ["Family savings", recovered("pell-savings")],
        ["Christening cup", recovered("christening-cup")],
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
  if (adventure.id === "thornwood-lodge") {
    const decision = state.flags.includes("job-paid")
      ? "Horn returned"
      : state.flags.includes("silence-bought")
        ? "Silence bought"
        : state.flags.includes("case-filed")
          ? "Case filed"
          : state.flags.includes("witness-filed")
            ? "Hesk will testify"
            : undefined;
    return {
      status,
      decision,
      ...progress([["Verderer's horn", state.flags.includes("horn-held")]]),
    };
  }
  return { status, completed: [] };
}
