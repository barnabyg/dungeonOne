import { LODGE, lodgeEnding } from "./thornwood-5e.js";
import { MINT } from "./cinder-mint-5e.js";
import { WEIR, weirEnding } from "./coldwater-5e.js";
import type { FifthEnding } from "./adventure-5e.js";
import type { FifthState } from "./runtime-5e.js";
export function endingText(
  id: string,
  state: FifthState,
  ending: FifthEnding,
  finds: readonly string[],
) {
  if (id === LODGE) {
    return lodgeEnding(state, ending, finds);
  }
  if (id === WEIR) {
    return weirEnding(state, ending, finds);
  }
  if (
    id !== MINT ||
    ending.id !== "left-with-pay" ||
    !state.flags.includes("bell-claimed")
  ) {
    return ending.text;
  }
  return "Mara recognises the blue holster. ‘I promised you Third Bell for bringing my daughter home.’ You keep the stolen wand, but the six remain locked in the cart.";
}
