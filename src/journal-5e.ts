import { matchedLetters } from "./thornwood-5e.js";
import { BELL_TWICE } from "./adventure-5e.js";
import { WELL } from "./hollow-moon-5e.js";
import { knowsTom } from "./delve-5e.js";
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
        "At the spigot rack, Vey's receipt marked Snagtooth paid in full for seven barrels, but five stamps were missing.",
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

export function coldwaterJournal(state: FifthState) {
  const { entries, infer, examined, visited, flag, heard } =
    observations(state);
  infer(
    "flood-risk",
    state.flags.includes("sluices-open")
      ? flag("drained-fast")
        ? "The full release flooded the kobold nests."
        : "A full release through the ordinary drive would have flooded the nests."
      : "A full release through the ordinary drive floods the kobold nests.",
    [
      visited("gear-hall") &&
        "The brass overflow diagram runs straight to the inhabited burrow.",
      visited("lock-chamber") &&
        "The lock warning shows the nests under water. Moving the clan first will cost the lower barns.",
      examined("keepers-desk") &&
        "The keeper refused the all-at-once order beside a sketch of endangered nests.",
      examined("water-gauge") && "The keeper marked the lethal waterline.",
      examined("tally-board") && "Fennick’s letter acknowledges the danger.",
      examined("sluice-levers") && "The lever plate warns of drowning.",
      examined("lock-gates") &&
        examined("tide-marks") &&
        "The gate board traces the overflow to the culverts. The flood line covers the nursery tunnel.",
      heard("tikka-reeve") &&
        "Tikka warned the reeve the rush would drown the eggs.",
      examined("petition") && "Fennick knew the flood would take the eggs.",
      heard("the-levers") && "Tikka said the water reaches her people first.",
      heard("fennick-kobolds") &&
        "The reeve admitted he had seen the threatened eggs.",
    ],
  );
  infer("reeve-knew", "Fennick knew about the nests when he gave the order.", [
    examined("tally-board") &&
      "His signed reply accepts the loss of the nests.",
    examined("petition") && "Fennick turned down the clan’s petition.",
    heard("tikka-reeve") && "Tikka showed him the eggs and warned him.",
    heard("fennick-kobolds") && "Fennick admitted withholding the danger.",
  ]);
  infer("night-fish", "The kobolds secretly fed Hobb during his captivity.", [
    (heard("hobbs-kobolds") || heard("hobbs-kobolds-bunks")) &&
      "Hobb described supper arriving through the drain.",
    heard("tikka-fish") && "Tikka sent the boy the clan’s supper.",
    examined("hobbs-shackle") &&
      examined("eel-traps") &&
      "The fish bones and claw marks match the fishers’ drawing of a chained child.",
  ]);
  infer("jammed-drive", "Grisk deliberately disabled the auxiliary drive.", [
    flag("grisk-yielded") &&
      "Grisk admitted jamming the shaft to control the river.",
    examined("stamped-wedge") &&
      "The obstruction bears Grisk’s stamp and fresh hammer blows.",
    examined("keepers-desk") &&
      heard("larrows-cut") &&
      "The keeper recorded a working shaft, and Larrow saw Grisk stop it.",
  ]);
  infer(
    "forgotten-course",
    "The spare machinery connects to a third flood channel at the old bank arch.",
    [
      examined("gate-arch") &&
        "The relief shows a third stream ending at a toothed arch.",
      (heard("dry-hideout") || heard("dry-hideout-bunks")) &&
        "Hobb remembers the three waves carved into his hiding place.",
      examined("bank-mark") &&
        "The third-wave sign points to a flood-scoured arch.",
      examined("bank-drive") &&
        "Debris marks the old flood line inside the arch.",
    ],
    [
      examined("keepers-desk") &&
        "The ledger links the auxiliary shaft to that symbol.",
      examined("stamped-wedge") && "The third-wave shaft runs to the bank.",
      examined("prayer-wheel") &&
        "The ritual pictures connect the spare wheel to the arch.",
      heard("tikka-song") && "Tikka traced the arch and wheel together.",
    ],
  );
  return entries;
}

export function lodgeJournal(state: FifthState) {
  const { entries, infer, visited, examined, flag, heard } =
    observations(state);
  const desk = examined("hesk-desk");
  const escaped = flag("hesk-escorted");
  const confessed = flag("rusk-released");
  const accounts = flag("records-found");
  const following =
    heard("the-verderers-ride") &&
    "Wenna saw Rusk follow Hesk and Harrow on the hunt ride.";
  const blows =
    state.checks.some(
      (c) =>
        c.id === "examine:verderers-remains" && c.band.startsWith("success"),
    ) && "Two blade cuts side by side mark Harrow's ribs.";
  const witness = [
    heard("the-verderer") && "Hesk described the two scimitars Rusk used.",
    desk && "Hesk's signed account names Rusk and his paired blades.",
    escaped && "Hesk agreed to swear that Rusk struck both blows.",
  ];
  const confession =
    confessed &&
    "Rusk admitted cutting Harrow down in exchange for safe conduct.";

  const evidence = confession
    ? [confession]
    : witness.some(Boolean) && (following || blows)
      ? [...witness, following, blows]
      : [];
  infer(
    "hesk-doubt",
    "The case against Hesk looks doubtful.",
    [
      ...evidence,
      visited("oak-cut") && "The defenders barred the doors from within.",
      heard("hesk") && "Brann said Harrow trusted Hesk with his life.",
      examined("falconers-bench") &&
        "Harrow invited Hesk to inspect the cut trees.",
    ],
    [
      ...evidence,
      visited("oak-cut") && "Rusk's bolts struck the outside of the lodge.",
      following,
    ],
  );
  const books =
    accounts &&
    "Harrow's accounts pair the false permits with payments to Voss.";
  const survey =
    desk && "Harrow counted forty protected oaks felled under four permits.";
  infer(
    "stolen-oak",
    "Someone is selling the King's protected oak under false cover.",
    [
      books,
      survey,
      examined("oak-stumps") &&
        "Charcoal hides the Crown's marks on the stumps.",
    ],
    [
      books,
      survey,
      heard("night-wagons") &&
        "Brann saw armed escorts carting oak at midnight.",
      examined("oak-loads") &&
        "The shipment ledger calls protected timber charcoal.",
      heard("merchants") && "Wenna carried payments for the night loads.",
    ],
  );
  infer("paired-blades", "Rusk killed Harrow with two blades.", [...evidence]);
  // The follow-up confirms payment. Unlike the original instruction it
  // depends on identifying the killer independently.
  const seals = matchedLetters(state);
  const order =
    flag("order-proved") &&
    seals.some((id) => id !== "reeves-second-letter") &&
    "The signed order to kill Harrow matches the damaged seal on Voss’s warrant.";
  const payment =
    flag("order-proved") &&
    seals.includes("reeves-second-letter") &&
    evidence.length > 0 &&
    "Voss’s sealed follow-up confirms payment to Rusk for Harrow’s death.";
  const documents = payment ? [order, payment, ...evidence] : [order];
  infer(
    "reeve-commission",
    "Voss hired Rusk to murder Harrow. He sent you to recover what Rusk left behind.",
    [...documents, confession],
    [
      ...documents,
      heard("the-reeve") && "Hesk heard Rusk boast that the Reeve paid him.",
      desk && "Hesk recorded the killer's boast.",
      escaped && "Hesk will testify about the payment.",
    ],
    [
      ...documents,
      examined("guard-locker") && "Voss paid the Wolfstone garrison.",
    ],
  );
  infer(
    "hollow-horn",
    "The horn concealed Harrow's evidence. Voss asked you to leave the silver mounting alone because the records implicate him.",
    [books],
  );
  return entries.map((entry) => ({
    ...entry,
    evidence: [...new Set(entry.evidence)],
  }));
}

function delveJournal(state: FifthState) {
  const { entries, infer, visited, heard, examined, flag } =
    observations(state);
  const orders =
    visited("gate-hall") &&
    "The standing orders require the watch to hold until the roll is called and the wages paid.";
  const ledger =
    visited("guard-post") &&
    "At first frost the inner guard was still asking for oil for his door.";
  const pip =
    heard("inner-guard") &&
    "Pip identified Tom and explained the badge inspection.";
  const note =
    examined("drowned-delver") &&
    "A delver walked past the watch carrying a tower badge.";
  const passed =
    flag("posts-stand-aside") &&
    !state.metEncounters?.some((m) => m.encounterId === "guard-zombie") &&
    visited("guard-post") &&
    !state.clearedEncounterIds.includes("guard-zombie") &&
    "You passed the inner door unchallenged.";
  infer(
    "watch",
    flag("watch-relieved")
      ? "The watch has stood down. The sentries have left their posts."
      : "The dead still hold their posts. A tower badge lets you pass an undisturbed guard.",
    [
      examined("chalk-marks") && "Fleeing hunters saw the sentries stay put.",
      pip,
      note,
      passed,
      state.metEncounters?.some((m) => m.encounterId === "guard-zombie") ===
        true && "The sentry held the inner door.",
    ],
    [
      pip,
      note,
      passed,
      examined("standing-orders") &&
        "The orders admit bearers of the garrison badge.",
      heard("the-badge") && "Mags saw a badge work.",
    ],
  );
  const tally =
    examined("footlocker") && "The stick records forty-one months owed.";
  const cottage =
    examined("overturned-table") &&
    "Tom joked that his arrears would buy a cottage with two rooms for Nell.";
  const board =
    examined("key-board") &&
    "The garrison roster assigns the treasury to the castellan. All forty payment columns are blank.";
  const priest =
    examined("offering-box") &&
    "The chaplain saw the men serving after Vale called them deserters for requesting their pay.";
  const inventory =
    visited("shaft-bottom") &&
    "The vault inventory lists forty undelivered wage packets, the only payroll and a separate garnet.";
  const chest =
    examined("iron-chest") &&
    "The packets bear the soldiers’ names, including Alden’s.";
  const wages =
    heard("the-voice") && "Mags read the inventory and identified the wages.";
  const pay = board || priest || inventory || chest || wages || tally;
  infer(
    "arrears",
    (tally
      ? "The soldiers went unpaid for forty-one months."
      : "The garrison served without receiving its pay.") +
      (examined("hearth") ? " They were boiling leather for food." : ""),
    [pay, cottage, examined("hearth") && "Boot leather lay beside the pot."],
    [pay, cottage && "The soldiers played on credit until payday."],
  );
  infer(
    "ownership",
    "The treasure is the soldiers’ unpaid wages." +
      (state.inventory.includes("vault-garnet")
        ? " You carry the lord’s garnet."
        : inventory || chest
          ? " The lord’s garnet is separate."
          : ""),
    [
      inventory,
      chest,
      wages,
      board,
      priest,
      examined("altar") && "The key is tagged for garrison wages.",
    ],
    [inventory, chest, wages, board, priest, tally, cottage],
  );
  const order =
    state.checks.some(
      (c) => c.id === "examine:sarcophagus-lid" && c.band.startsWith("success"),
    ) && "The lord ordered Vale to strike the accusation and pay his men.";
  infer(
    "desertion",
    "Vale falsely accused the watch of desertion." +
      (priest ? " He did it when the soldiers asked for their pay." : ""),
    [
      order,
      priest,
      examined("standing-orders") &&
        "Vale struck off all forty men at midsummer.",
      heard("the-dead") && "Vale called the men deserters.",
      inventory && "Vale struck off all forty men at midsummer.",
    ],
    [order, priest, ledger],
  );
  const reply =
    heard("the-relief") &&
    "Vale recited the relief order and admitted holding the roll.";
  const whereabouts = flag("watch-relieved")
    ? "The watch has been paid and dismissed."
    : flag("castellan-freed")
      ? "Vale escaped with the only roll. The muster is now impossible."
      : state.inventory.includes("pay-roll")
        ? "You recovered the roll."
        : state.clearedEncounterIds.includes("vault-ghoul")
          ? "The written roll is still with Vale’s body in the vault."
          : "Vale was entrusted with the only roll.";
  infer(
    "relief",
    flag("watch-relieved")
      ? whereabouts
      : "To relieve the watch, read the written roll at the Gate Hall bell and pay the men. " +
          whereabouts,
    [
      orders,
      priest,
      order,
      reply,
      heard("the-bell") && "Pip described payday at the bell.",
    ],
    [
      inventory,
      board,
      reply,
      heard("his-offer") && "Vale asked to keep the roll.",
      (state.inventory.includes("pay-roll") || flag("watch-relieved")) &&
        "You took the roll from Vale.",
    ],
  );
  const tom = knowsTom(state);
  const letter =
    examined("weapon-rack") &&
    "Alden’s nameplate hangs beside his letter about the door nobody opened.";
  const last =
    examined("offering-box") &&
    "In his last letter Tom asked Nell to tell people he stayed.";
  infer(
    "tom",
    [
      tom ? "Private Thomas Alden guarded the inner door." : "",
      tom && state.clearedEncounterIds.includes("guard-zombie")
        ? "The soldier I destroyed at the inner door was Tom."
        : "",
      letter || cottage ? "Tom was saving for a cottage with Nell." : "",
      cottage ? "He hoped they could afford two rooms." : "",
      last ? "He wanted Nell to know he stayed." : "",
    ]
      .filter(Boolean)
      .join(" "),
    [letter, cottage, last, pip, tom && chest],
  );
  return entries.map((e) => ({ ...e, evidence: [...new Set(e.evidence)] }));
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
    adventure.id === "abandoned-delve" &&
    adventure.flags?.includes("wages-taken")
  ) {
    return delveJournal(state);
  }
  if (adventure.id === "thornwood-lodge") {
    return lodgeJournal(state);
  }
  if (
    adventure.id === "coldwater-weirgate" &&
    adventure.flags?.includes("third-drive")
  ) {
    return coldwaterJournal(state);
  }
  if (
    adventure.id === "last-shift-at-cinder-mint" &&
    adventure.flags?.includes("hearing-opened")
  ) {
    return cinderMint(state);
  }
  if (
    adventure.id === "bramblecote-cider-house" &&
    adventure.flags?.includes("backed")
  ) {
    return bramblecote(state);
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
