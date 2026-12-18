import type { FifthState } from "./runtime-5e.js";
import type { FifthSession } from "./session-5e.js";

type Entry = { id: string; conclusion: string; evidence: string[] };

// Each rule is a set of required facts. Any one of the listed observations
// can establish each fact. Only earned explanations cross the UI boundary.
function bramblecote(state: FifthState) {
  const visited = (id: string) => state.visitedRoomIds.includes(id);
  const examined = (id: string) => state.examinedFeatureIds.includes(id);
  const heard = (id: string) => state.talkedTopicIds.includes(id);
  const flag = (id: string) => state.flags.includes(id);
  const entries: Entry[] = [];
  const infer = (
    id: string,
    conclusion: string,
    ...facts: (string | false)[][]
  ) => {
    const evidence = facts.map((sources) =>
      sources.filter((s): s is string => s !== false),
    );
    if (evidence.every((sources) => sources.length > 0)) {
      entries.push({ id, conclusion, evidence: evidence.flat() });
    }
  };

  // These descriptions are public on arrival. The payee and the letters
  // under the cot, in contrast, are discoveries only revealed by Examine.
  const orders =
    examined("farmhands-cot") &&
    "Under the bottler's cot, Ressa's refusal of half price was sewn to Vey's orders to drive the Pells out so she would take his price.";
  const testimony =
    flag("backed") &&
    "From the loft, Snagtooth admitted that Vey hired the goblins to drive Ressa out so he could buy cheap.";
  infer("shipment", "The raid was organised to take the cider.", [
    visited("press-house") &&
      "The tag on the padded press specified collection before dawn and said to leave the screw intact.",
    visited("cellar-stair") &&
      "Barrel prints led down the ramp beside a timetable for two boatloads.",
    visited("well-bottom") &&
      visited("well-yard") &&
      "Barrel tracks led to the padded well runners. Below lay a sling and a bucket marked for the Red Apple shipment.",
    examined("tally-slate") &&
      "The store slate showed the shipment was booked before pressing.",
    testimony && "Snagtooth described a paid raid.",
    orders && "Vey ordered the cider taken and the works spared.",
  ]);
  infer("buyer", "Corran Vey bought the stolen cider.", [
    visited("cask-gallery") &&
      "The receipt beside the press seal named Corran Vey as the buyer of Red Apple barrels.",
    visited("well-bottom") &&
      "The bucket at the foot of the well named Corran Vey as buyer of the Red Apple lot.",
    heard("the-river-man") && "Wick named Corran Vey as the buyer.",
  ]);
  infer(
    "commission",
    "Vey hired the goblins to force the Pells to sell cheaply.",
    [orders, testimony],
  );
  infer(
    "shortfall",
    "Vey cheated Snagtooth's crew out of payment for five barrels.",
    [
      examined("loading-pegs") &&
        "Wick's loading tally listed twelve numbered Red Apple barrels.",
      examined("chalk-tally") &&
        "The stair tally recorded twelve barrels sent to the gallery.",
      examined("tally-slate") &&
        "The store slate recorded twelve barrels dispatched and twelve aboard.",
      heard("the-river-man") && "Wick saw twelve barrels go.",
      heard("about-snagtooth") && "Wick told you he counted twelve.",
    ],
    [
      examined("spigot-rack") &&
        "At the spigot rack, Vey's receipt marked Snagtooth paid in full for seven barrels. Five stamps were missing.",
    ],
  );
  return entries;
}

export function journalView({
  adventure,
  state,
}: Pick<FifthSession, "adventure" | "state">): Entry[] {
  return adventure.id === "bramblecote-cider-house" &&
    adventure.flags?.includes("backed")
    ? bramblecote(state)
    : [];
}
