import { BELL_TWICE } from "./adventure-5e.js";
import { WELL } from "./hollow-moon-5e.js";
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
    "The six signed for practice copper, and Bale put silver over their names.",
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
    "Five want the boat so their families can eat, but Kit wants her name cleared.",
    [
      heard("tomms-brothers") &&
        "Tomm said his three brothers depended on the kitchens. Five wanted the boat, and Kit wanted her name back but would board.",
      heard("six-voices") && "Kit agreed to board with the others if she must.",
      flag("hearing-opened") &&
        "At the hearing five hands went up. Tomm asked who would feed his brothers, and Kit wanted her trade back. Penn warned that filing stops production and risks tomorrow’s bread, while flight leaves the warrants in force.",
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

function wellJournal(state: FifthState) {
  const {
    entries,
    infer,
    visited: v,
    examined: e,
    heard: h,
    flag: f,
  } = observations(state);
  const post = v("drip-landing");
  infer(
    "warning",
    "The silver moon is a flood gauge. Rising water lifts it above the rim to warn the valley.",
    [
      v("split-basin") && "The model moon floated up its chain.",
      e("sight-through-the-pivot") &&
        "The pivot connects the cup to the lifting gear.",
      e("stone-cup") && "The hollow sphere fits the lifting chain.",
    ],
    [
      post &&
        "The wardens’ orders say to clear the meadows when the moon rises.",
      e("tithe-box") && "The keeper rang for flood when the moon rose.",
      h("flood") && "Hester saw the moon warn the valley.",
    ],
  );
  infer(
    "sabotage",
    "Harcourt hired someone to disable the warning. He sent you to finish removing the moon.",
    [
      v("chain-stair") && "Both halves of the pin have bright file cuts.",
      h("file-marks") && "Hester felt the cut ends.",
      e("cracked-bones") && "A pin fragment lay beside the climber’s file.",
    ],
    [
      v("sluice-stair") &&
        "Harcourt signed the order to file through the warning chain.",
      e("docket") && "Harcourt commissioned a climber to file the pin.",
      h("orders") && "Pike saw Harcourt pay the climber.",
      e("cracked-bones") && "The climber carried Harcourt’s signed order.",
    ],
  );
  infer(
    "thaw",
    "The thaw has reached the warning mark. The new cottages stand in the path of the flood.",
    [
      v("well-mouth") && "The mill stain is above the new roofs.",
      v("echo-lip") && "The new settlement lies below the old flood line.",
    ],
    [
      e("thaw-record") && "The last flood followed the red notch by two days.",
      post && "The register marks the start of the mill flood.",
      h("flood") &&
        "Hester remembers the river taking the mill at this stage of the thaw.",
    ],
    [
      post && "Today’s water reaches that red notch.",
      e("read-the-water-marks") && "The melt has reached the first red notch.",
    ],
  );
  infer(
    "title",
    "The Fenners already own the upper plot. Every meadow sale conveyed a building site on the hill as well.",
    [
      e("deed") && "The Fenner deed names holding seven.",
      e("modern") && "Pike’s plan assigns seven to the Fenners.",
      h("purchase") && "Ellyn bought meadow seven.",
      e("charter-box") && "The index names the Fenners under seven.",
    ],
    [
      e("register") &&
        "The register pairs each meadow with an inseparable plot.",
      e("charter-box") && "The charter forbids selling the plots separately.",
      h("upper") && "Hester explained the paired arches.",
    ],
  );
  infer(
    "survey",
    "Edwin Pike changed the boundaries for Harcourt. The original line can still be proved.",
    [
      h("lines") && "Pike admitted moving the line.",
      e("notes") && "Pike crossed out the upper plots for Harcourt.",
      e("modern") &&
        e("stone") &&
        "Pike’s map contradicts the displaced seventh marker.",
    ],
    [
      e("line") && "The old survey fixes every plot from marked points.",
      e("notes") &&
        (e("socket") || e("post")) &&
        "A fixed marker matches Pike’s original offsets.",
      f("survey-proven") && "The true measurements have been recovered.",
    ],
  );
  infer(
    "houses",
    "The cottages can move with their owners. With Tom’s plans and enough paid hands the numbered frames can be raised uphill before the flood.",
    [
      e("plans") && "Every cottage follows Tom’s pegged plan.",
      e("frame") && "The same numbered joints recur down the lane.",
      h("framing") && "Tom showed how all twenty frames come apart.",
    ],
    [
      e("accounts") && "One crew per house moved a whole settlement in time.",
      e("register") && "The wardens recorded a whole lane moved in two days.",
      h("old-move") && "Hester helped dismantle and move the lane.",
    ],
    [
      e("carriers") && "The notice offers enough teams for 1,000 gp.",
      h("availability") && "The factor can supply the whole train.",
      h("timber") && "Pike confirmed the crews are still here.",
    ],
  );
  infer(
    "spare",
    f("gauge-mended")
      ? "The brass stem now pins the chain to the moon."
      : state.usedItemIds.includes("brass-pilot-float")
        ? "The hatch has trapped the spare pin. The warning cannot be restored."
        : "The pilot float’s stem fits the missing chain pin. The pilot cup keeps it forever.",
    [
      e("knocking-link") && "The link takes a thumb-thick pin.",
      e("diagram") && "The diagram shows the missing pin.",
      e("spares") && "The plate identifies the pilot stem.",
    ],
    [
      e("float-cradle") && "The pilot float has a matching stem.",
      e("spares") && "The maintenance instructions name the spare.",
    ],
    [
      v("moon-dial") &&
        "The warning on the dial says the catch traps the float.",
    ],
  );
  infer(
    "settlement",
    f("moved")
      ? "You hired the teams for 1,000 gp. The move is under way."
      : f("filed")
        ? "The families have their land. The cottages still stand in the floodplain."
        : "You agreed to suppress the charter for Harcourt.",
    [
      f("filed") && "The clerk registered the true boundaries.",
      f("bribed") && "Harcourt has the charter.",
    ],
  );
  return entries;
}
function bellJournal(state: FifthState) {
  const { entries, infer, visited, heard, examined } = observations(state);
  const winch = visited("bell-winch");
  infer(
    "drift",
    "The storm dragged the bell buoy off station. Its toll led boats onto the shoals.",
    [
      heard("bearing") && "Bram saw the buoy out of line after the gale.",
      heard("station") && "Nell saw the gale pull the buoy off the ring.",
      examined("tide-marks") &&
        "Nell’s bearings put the bell over the shoal after the storm.",
      examined("sight-line") &&
        "Fresh scrapes lead away from the ring towards the shoal.",
      winch &&
        "The displaced buoy and torn mooring were outside the white posts.",
    ],
  );
  infer(
    "warning",
    "Kit’s handbell was a warning to keep clear. The two sounds came from different places.",
    [
      heard("warning") && "Nell explained Kit’s reply.",
      winch && "At the winch a higher note answered each toll.",
      visited("signal-pier") &&
        !state.flags.includes("cut") &&
        "Kit rang from the boat and waved approaching traffic off.",
      visited("keepers-lookout") &&
        !state.flags.includes("done") &&
        "Nell recognised her son’s handbell answering the buoy.",
    ],
    [
      heard("warning") && "A single answer warns other boats off.",
      examined("signal-board") && "The board explains the warning code.",
      winch && "The plate says an answering bell means keep clear.",
      visited("signal-pier") &&
        !state.flags.includes("cut") &&
        "The pilot waved boats away from the shoal.",
    ],
  );
  return entries;
}

export function journalView({
  adventure,
  state,
  runtime,
}: Pick<FifthSession, "adventure" | "state" | "runtime">): Entry[] {
  if (adventure.id === BELL_TWICE) {
    return bellJournal(state);
  }
  if (adventure.id === WELL) {
    return wellJournal(state);
  }
  if (
    adventure.id === "last-shift-at-cinder-mint" &&
    adventure.flags?.includes("hearing-opened")
  ) {
    return cinderMint(state);
  }

  // A failed search also marks a feature examined. Use the same earned
  // discoveries as handouts, in either order, before linking two clues.
  const features = adventure.rooms.flatMap((room) => room.features);
  const entries: Entry[] = [];
  for (const target of features) {
    const clue = target.check?.noRollWhen;
    if (
      clue?.type !== "discovered" ||
      !target.discovery ||
      !runtime.discoveryMade(state, target.id) ||
      !runtime.discoveryMade(state, clue.feature)
    ) {
      continue;
    }
    const source = features.find((feature) => feature.id === clue.feature);
    if (source?.discovery && source.id !== target.id) {
      entries.push({
        id: target.id,
        conclusion: `You can use ${clue.name} to examine ${target.name} without a roll.`,
        evidence: [source.discovery, target.discovery],
      });
    }
  }
  return entries;
}
