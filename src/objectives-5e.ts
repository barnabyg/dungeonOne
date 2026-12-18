import { objectiveEnding } from "./adventure-5e.js";
import type { FifthSession } from "./session-5e.js";

/**
 * Only name targets already promised in the briefing. Never enumerate a
 * hidden room's contents or send the prospective ending to the client.
 * The checklist explains the job. Only the runtime decides its outcome.
 */
export function objectiveView({ adventure, state, runtime }: FifthSession) {
  const status = runtime.projectObjective(state);
  const recovered = (id: string) =>
    state.inventory.includes(id) || state.usedItemIds.includes(id);
  const objective = objectiveEnding(adventure);
  if (
    adventure.id === "bramblecote-cider-house" &&
    objective?.onEscapeWhen === "family"
  ) {
    return {
      status,
      items: [
        { label: "Pell press seal", done: recovered("press-seal") },
        { label: "Family savings", done: recovered("pell-savings") },
        { label: "Christening cup", done: recovered("christening-cup") },
      ],
      instruction: "Recover any one and get out alive.",
    };
  }
  if (adventure.id === "last-shift-at-cinder-mint") {
    // Both rescues are public goals. Third Bell is a separate reward.
    const rescued = status === "met" || status === "alternative";
    return {
      status: rescued ? "met" : status,
      items: [
        {
          label: "Clear or rescue the six apprentices",
          done: rescued,
        },
        {
          label: "Claim Third Bell",
          done: state.flags.includes("bell-claimed"),
        },
      ],
      instruction:
        "Resolve the arrests by proof or by barge. Third Bell is in the Proof Vault.",
    };
  }
  return { status, items: [], instruction: adventure.objective };
}
