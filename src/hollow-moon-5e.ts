import type { FifthEnding, FifthFeature } from "./adventure-5e.js";
import type { FifthState } from "./runtime-5e.js";
import { formatCoins } from "./equipment-5e.js";

export const WELL = "well-of-the-hollow-moon";
const feeId = WELL + "/harcourt";
const moonId = WELL + "/hollow-moon";
export function wellReturn(finds: readonly string[]) {
  return finds.includes(moonId)
    ? "You left with the moon on an earlier expedition. Harcourt will not pay again, and the warning can no longer be restored. You can still explore the well."
    : undefined;
}
const awards = ["river-view", "rightful-land", "the-moon-at-the-rim"];
export function wellAward(id: string) {
  return awards.includes(id) ? "the-moon-at-the-rim" : id;
}

export function wellFee(
  s: FifthState,
  ending: FifthEnding | undefined,
  finds: readonly string[],
) {
  if (finds.includes(feeId)) {
    return undefined;
  }
  const gp =
    ending?.id === "moon-in-daylight"
      ? 100
      : ending?.id === "the-moon-at-the-rim" && s.flags.includes("bribed")
        ? 200
        : 0;
  return gp ? { id: feeId, copper: gp * 100 } : undefined;
}

export function wellEnding(
  s: FifthState,
  ending: FifthEnding,
  finds: readonly string[],
) {
  if (finds.includes(moonId)) {
    if (ending.kind === "escape-with-loot") {
      return "You reach daylight with your finds. The cup below is still empty.";
    }
    if (ending.kind === "escape-without-loot") {
      return "You emerge with empty hands. The moon still hangs above Harcourt’s fireplace.";
    }
  }
  if (ending.kind !== "victory") {
    return ending.text;
  }
  const has = (id: string) => s.flags.includes(id);
  const fee = wellFee(s, ending, finds);
  const filed = has("filed");
  const pike = has("leniency")
    ? filed
      ? "Pike testifies in return for a plea for leniency."
      : "Pike’s promised testimony goes unheard."
    : has("accountable")
      ? "Your report on Pike goes to the magistrate without a plea for mercy."
      : has("protected")
        ? "You keep Pike’s name out of the record."
        : filed
          ? "Your survey proves the claim without Pike’s testimony."
          : "";
  return [
    ending.text,
    pike,
    has("bribed") ? "Harcourt pockets the charter and buys your silence." : "",
    fee
      ? "Harcourt pays you " + formatCoins(fee.copper) + "."
      : has("bribed") || has("moon-claimed")
        ? "Harcourt has already paid you once."
        : "",
  ]
    .filter(Boolean)
    .join(" ");
}

// The same guard filters the action bar and rejects stale or typed actions.
export function wellVisible(
  s: FifthState,
  id: string,
  finds: readonly string[],
) {
  const has = (key: string) => s.flags.includes(key);
  if (id === "wagons") {
    return has("filed") && !has("moved");
  }
  if (id === "record" || id === "silence") {
    return (
      (id !== "silence" || !finds.includes(feeId)) &&
      has("gauge-mended") &&
      !has("settled") &&
      has("survey-proven") &&
      s.inventory.includes("charter")
    );
  }
  if (["leniency", "protected", "accountable"].includes(id)) {
    return (
      !has("settled") &&
      !has("pike-decided") &&
      s.inventory.includes("statement")
    );
  }
  return true;
}
export function wellUse(s: FifthState, id: string, finds: readonly string[]) {
  if (!wellVisible(s, id, finds)) {
    return false;
  }
  if (id === "line") {
    return ["post", "socket"].some((mark) =>
      s.examinedFeatureIds.includes(mark),
    );
  }
  if (id === "knocking-link") {
    return !finds.includes(moonId);
  }

  return true;
}
export function wellFeature(
  s: FifthState,
  f: FifthFeature,
  finds: readonly string[],
) {
  const describe = (text: string, name = f.name) => ({
    id: f.id,
    name,
    description: text,
  });
  if (finds.includes(moonId)) {
    switch (f.id) {
      case "drop-a-pebble":
        return describe(
          "Ripples cross the water. You took the moon on an earlier expedition.",
        );
      case "sight-through-the-pivot":
        return describe("The bore points straight at the empty stone cup.");
      case "knocking-link":
        return describe(
          "You took the moon on an earlier expedition. A new pin alone cannot restore the warning.",
        );
      case "stone-cup":
        return describe(
          "You took the moon on an earlier expedition. The empty cup cannot lift a warning.",
          "Empty stone cup",
        );
    }
  }
  if (
    f.id === "drop-a-pebble" &&
    (s.flags.includes("moon-claimed") || s.flags.includes("gauge-mended"))
  ) {
    return describe(f.description);
  }
  if (f.id === "knocking-link" && s.flags.includes("gauge-mended")) {
    return describe(f.description);
  }
  if (f.id === "stone-cup" && s.flags.includes("moon-claimed")) {
    return describe(f.description, "Empty stone cup");
  }
  if (f.id === "wagons") {
    const held = s.possessions.purse;
    const balance =
      held < 100000
        ? " Short by " +
          formatCoins(100000 - held) +
          ". The factor buys goods here."
        : " You can pay in full.";
    return describe(
      "Pay 1,000 gp once to move every cottage. No refund. Purse " +
        formatCoins(held) +
        "." +
        balance +
        " Use Tom’s numbered house plans before leaving.",
    );
  }
  if (
    f.id === "knocking-link" &&
    s.flags.includes("cup-seen") &&
    s.usedItemIds.includes("brass-pilot-float") &&
    !s.flags.includes("gauge-mended")
  ) {
    return describe(
      "The hatch swallowed the only spare. You cannot mend the link.",
    );
  }
  if (f.id === "line" && s.flags.includes("survey-proven")) {
    return describe(f.description);
  }
  if (f.id === "frame" && s.flags.includes("gauge-mended")) {
    return describe(
      f.description + " The numbered pegs hold every cottage together.",
    );
  }
  return f;
}

// The opening conversation is a one-time event. A return home is a new
// scene even when the player did not inspect a single feature there.
export function wellRoom(
  s: FifthState,
  id: string,
  original: string,
  finds: readonly string[],
) {
  const has = (key: string) => s.flags.includes(key);
  if (id === "well-mouth" && s.visitedRoomIds.includes("echo-lip")) {
    if (has("moved")) {
      return "The first wagons climb towards the marked plots. Nell has saved the handle of her bedroom door. Toby counts the pegs twice.";
    }
    if (has("filed")) {
      return "The Fenners have the uphill plots. “I can save the houses too,” Tom says. “Bring my numbered plans to the carriers here. They need 1,000 gp now, long before the court can seize Harcourt’s estate.”";
    }
    if (has("bribed")) {
      return "Families carry what they can uphill. Ellyn searches for the charter that Harcourt now holds.";
    }
    if (has("gauge-mended")) {
      return (
        "The warning bell rings. Tom and Ellyn bundle up their tools. “We can evacuate, but where will we live?” " +
        (!s.inventory.includes("charter")
          ? "Ellyn asks about the records at Charter Ledge."
          : !has("survey-proven")
            ? "The clerk needs the corrected survey. Pike or the original table on Charter Ledge may help."
            : "The clerk is ready to register the charter and corrected boundaries here.")
      );
    }
    return "Tom checks the joints of the Fenner cottage. Above the row of roofs the flood stain crosses the mill wall.";
  }
  if (has("gauge-mended")) {
    if (id === "echo-lip") {
      return has("settled")
        ? "The moon rides above the rim. The road down to the Fenners is full of people carrying bundles."
        : "The silver moon shines above the rim. Harcourt blocks your view of the road. “The hundred gold was for putting that silver in my hands. Now the whole valley can hear that bell.” The path beside him leads to the Fenners.";
    }
    if (id === "chain-stair") {
      return "The repaired chain hums. The stair to Warden’s Post stands open for the journey home. Beyond the fissure you can leave the valley.";
    }
    if (id === "drip-landing") {
      return "Hester pulls the bell rope hand over hand. “Up the bell stair to the well! The Fenners are just beyond it.”";
    }
    if (id === "daylight-fissure") {
      return "Daylight shines through the fissure. Leaving now ends your visit. Return via Chain Stair and Warden’s Post to see the families.";
    }
  }
  if (id === "moon-cup" && (has("moon-claimed") || finds.includes(moonId))) {
    return "Water drips into the empty cup. A shattered thighbone marks the arch towards the nest.";
  }
  return original;
}
