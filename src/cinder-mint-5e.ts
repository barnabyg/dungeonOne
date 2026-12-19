import type { FifthEnding } from "./adventure-5e.js";
import { formatCoins } from "./equipment-5e.js";
import type { FifthState } from "./runtime-5e.js";
import type { FifthSession } from "./session-5e.js";

export const MINT = "last-shift-at-cinder-mint";
export const RELIEF_COST = 15000;
export const signature = {
  type: "use-on",
  featureId: "relief-register",
  itemId: "relief-account",
} as const;

export function reliefOffer({
  adventure,
  state,
  character,
}: Pick<FifthSession, "adventure" | "state" | "character">) {
  if (
    adventure.id !== MINT ||
    state.status !== "playing" ||
    state.roomId !== "assay-chamber" ||
    state.encounter?.outcome === "ongoing" ||
    !state.flags.includes("hearing-opened") ||
    !state.flags.includes("proof-ready") ||
    state.flags.includes("case-settled") ||
    !state.inventory.includes(signature.itemId)
  ) {
    return undefined;
  }
  const held = state.possessions.purse;
  const personal = Math.min(character.purse, held);
  const eligible = personal >= RELIEF_COST;
  return {
    eligible,
    text:
      "Penn accepts the account. He can witness a private payment of " +
      formatCoins(RELIEF_COST) +
      ". Purse " +
      formatCoins(held) +
      ", eligible personal funds " +
      formatCoins(personal) +
      ". Coin found here cannot qualify." +
      (eligible
        ? " You’ll have " +
          formatCoins(held - RELIEF_COST) +
          " left. Signing clears all six, prosecutes Orrel and secures the grain. Payment is final even if you abandon the adventure."
        : " You can still file the proof for free."),
  };
}
export function endingText(id: string, state: FifthState, ending: FifthEnding) {
  if (
    id !== MINT ||
    ending.id !== "left-with-pay" ||
    !state.flags.includes("bell-claimed")
  ) {
    return ending.text;
  }
  return "Mara recognises the blue holster. ‘I promised you Third Bell for bringing my daughter home.’ You keep the stolen wand. The six remain locked in the cart.";
}

// These features perform the named action immediately. An inspection
// request must never open a cage or trigger an alarm.
export const riskyControls = new Set([
  "dog-run",
  "sample-cases",
  "silk-drain",
  "gnawed-hamper",
  "brake-pawl",
]);
