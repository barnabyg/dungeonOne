import type { FifthState } from "./runtime-5e.js";
import type { FifthSession } from "./session-5e.js";

type Entry = { id: string; conclusion: string; evidence: string[] };

// Each rule is a set of required facts. Any one of the listed observations
// can establish each fact. Only earned explanations cross the UI boundary.
function observations(state: FifthState) {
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

  return { entries, infer, visited, examined, heard, flag };
}
function bramblecote(state: FifthState) {
  const { entries, infer, visited, examined, heard, flag } =
    observations(state);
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

function cinderMint(state: FifthState) {
  const { entries, infer, examined, heard, flag } = observations(state);
  const papers = flag("order-certified");
  const compared =
    state.featureUses?.some((use) => use.featureId === "delivery-ledger") ===
    true;
  const accounts =
    compared &&
    "The merchant matched three kitchen deliveries to the certified night batches.";
  const admission =
    heard("orrels-price") &&
    "Orrel described buying rye with three false batches.";
  infer(
    "substitution",
    "The six signed for practice copper. Bale put silver over their names.",
    [
      papers && "The certified counterfoils carry six signatures for copper.",
      examined("cooling-ledger") &&
        "The cooling ledger records six trainees signing for practice copper.",
    ],
    [
      papers &&
        "The silver sheet was pinned over the originals under Orrel’s written orders.",
      heard("orrels-order") &&
        "Orrel admitted ordering Bale to change the sheet.",
      examined("claim-tickets") &&
        examined("balance-beam") &&
        "The re-pinned silver tickets contradict the trainees’ recorded copper weights.",
    ],
  );
  infer(
    "last-shift",
    "The mint struck the false pennies after the apprentices went home.",
    [
      flag("proof-ready") &&
        "The wax impression matches the nick in Hobb’s false penny.",
      heard("kits-wish") &&
        "Kit identified the master die used for the bad pennies.",
      examined("die-cradle") &&
        examined("bakers-knife") &&
        "The split penny and master die carry the same nick.",
    ],
    [
      flag("proof-ready") && "The press log dates the run after dismissal.",
      heard("kits-wish") && "Kit had returned her die before the run.",
      examined("witness-rail") &&
        "The night register records strikes after clocking out.",
      examined("casting-lip") && "The metal was plated after dismissal.",
    ],
  );
  infer("authority", "Orrel ordered both the false coins and the frame-up.", [
    papers &&
      "Orrel signed instructions for plated copper and the substituted issue sheet.",
    heard("orrels-order") && "Orrel admitted giving both orders.",
  ]);
  infer("bread", "The false pennies bought bread for the town.", [
    accounts,
    admission,
    heard("tomms-brothers") && "Tomm unloaded rye bought with false pennies.",
    examined("relief-ledger") &&
      papers &&
      "The certified runs match payments to the kitchens’ rye merchant.",
  ]);
  infer(
    "five-hands",
    "Five want the boat so their families can eat. Kit wants her name cleared.",
    [
      heard("tomms-brothers") &&
        "Tomm said his three brothers depended on the kitchens. Five wanted the boat. Kit wanted her name back but would board.",
      heard("six-voices") && "Kit agreed to board with the others if she must.",
      flag("hearing-opened") &&
        "At the hearing five hands went up. Tomm asked who would feed his brothers. Kit wanted her trade back. Penn warned that filing stops production and risks tomorrow’s bread. Flight leaves the warrants in force.",
    ],
  );
  infer(
    "fourth-batch",
    "Orrel plans another false batch tonight to cover tomorrow’s grain shortfall.",
    [
      examined("kiln-account") &&
        (heard("tomms-brothers") || flag("proof-ready") || papers) &&
        "The kiln account orders a fourth run for the kitchen deficit, to be exchanged through brokers.",
      compared &&
        "The fourth allocation covers the missing balance. The merchant requires verified payment before Crown aid arrives.",
      heard("orrels-price") &&
        "Orrel plans to exchange tonight’s coins through brokers before the convoy arrives.",
    ],
  );
  return entries;
}

export function journalView({
  adventure,
  state,
}: Pick<FifthSession, "adventure" | "state">): Entry[] {
  if (
    adventure.id === "last-shift-at-cinder-mint" &&
    adventure.flags?.includes("hearing-opened")
  ) {
    return cinderMint(state);
  }
  return adventure.id === "bramblecote-cider-house" &&
    adventure.flags?.includes("backed")
    ? bramblecote(state)
    : [];
}
