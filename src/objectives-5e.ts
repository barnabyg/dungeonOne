import { objectiveEnding } from "./adventure-5e.js";
import { journalView } from "./journal-5e.js";
import type { FifthSession } from "./session-5e.js";

/**
 * Only name targets promised in the briefing or justified by discoveries. Never enumerate a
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
    const known = journalView({ adventure, state }).map((entry) => entry.id);
    const flag = (id: string) => state.flags.includes(id);
    const optional: { label: string; done: boolean }[] = [];
    if (flag("signed")) {
      optional.push({ label: "Bond signed. The case is closed.", done: true });
    } else if (flag("witnessed") || flag("filed")) {
      optional.push({
        label: flag("witnessed")
          ? "Witnesses heard at Lane Gate"
          : "Orders filed at Lane Gate",
        done: true,
      });
    } else if (!flag("closed")) {
      if (known.includes("buyer") && !known.includes("commission")) {
        optional.push({
          label: "Optional: Investigate Vey's part in the raid",
          done: false,
        });
      }
      if (
        known.includes("shortfall") &&
        !flag("loft-shut") &&
        !flag("backed")
      ) {
        optional.push({
          label:
            "Optional: Challenge the short payment before entering the loft",
          done: false,
        });
      }
      if (flag("backed")) {
        optional.push({
          label: "Optional: Call the witnesses at Lane Gate",
          done: false,
        });
      }
      if (state.examinedFeatureIds.includes("farmhands-cot")) {
        optional.push({
          label: "Optional: File the original orders at Lane Gate",
          done: false,
        });
      }
    }
    return {
      status,
      items: [
        { label: "Pell press seal", done: recovered("press-seal") },
        { label: "Family savings", done: recovered("pell-savings") },
        { label: "Christening cup", done: recovered("christening-cup") },
        ...optional,
      ],
      instruction:
        "Recover any one of the three family treasures and get out alive.",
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
