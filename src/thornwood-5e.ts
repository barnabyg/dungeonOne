import type { FifthEnding, FifthFeature } from "./adventure-5e.js";
import type { FifthState } from "./runtime-5e.js";

export const LODGE = "thornwood-lodge";
const paid = LODGE + "/commission";
export const hangerId = LODGE + "/kings-hanger";
const done = ["job-paid", "silence-bought", "case-filed", "witness-filed"];
export const lodgeSettled = (state: FifthState) =>
  done.some((f) => state.flags.includes(f));

export function lodgePayment(
  ending: FifthEnding | undefined,
  finds: readonly string[],
) {
  if (ending?.kind !== "victory" || finds.includes(paid)) {
    return undefined;
  }
  return {
    id: paid,
    copper:
      ending.id === "price-of-silence"
        ? 27500
        : ending.id === "out-with-the-horn"
          ? 10000
          : 5000,
  };
}

export function lodgeEnding(
  state: FifthState,
  ending: FifthEnding,
  finds: readonly string[],
) {
  const fee = lodgePayment(ending, finds);
  if (ending.kind !== "victory") {
    return ending.text;
  }
  return [
    ending.text,
    ending.id === "out-with-the-horn" && !state.flags.includes("records-found")
      ? "As you turn to leave, Voss slips a knife under the delicate silver mounting and twists it open with practised ease."
      : "",
    ending.id === "dead-mans-justice" && !state.flags.includes("hesk-dead")
      ? "Hesk lives, but the rider left without him."
      : "",
    fee
      ? `You receive ${fee.copper / 100} gp.`
      : "The commission has already been paid.",
    ending.id === "the-kings-witness" && !finds.includes(hangerId)
      ? "The King gives you Harrow's Hanger, a +1 shortsword."
      : "",
    state.flags.includes("rusk-released")
      ? "Rusk crossed the border under your safe conduct."
      : state.clearedEncounterIds.includes("keep-reaver")
        ? "Rusk died in the Thornwood."
        : "Rusk remains at large.",
    state.flags.includes("wenna-safe") ? "Wenna's family reached safety." : "",
  ]
    .filter(Boolean)
    .join(" ");
}

// A previously met fight stays where it was met. Only a fresh Rusk responds to the bell.
function siege(s: FifthState) {
  const met = s.metEncounters?.find((m) => m.encounterId === "keep-reaver");
  return met
    ? met.roomId === "falconers-mews"
    : s.flags.includes("reaver-roused");
}
function ruskAlive(s: FifthState) {
  return (
    !s.flags.includes("rusk-released") &&
    !s.clearedEncounterIds.includes("keep-reaver")
  );
}
export function stoodDown(s: FifthState, id: string) {
  return (
    !s.clearedEncounterIds.includes(id) &&
    ((id === "keep-reaver" && s.flags.includes("rusk-released")) ||
      (id === "solar-captain" && s.flags.includes("hesk-escorted")) ||
      (id === "yard-hound" && s.flags.includes("dogs-penned")) ||
      (id === "hall-bear" && s.flags.includes("bear-fed")))
  );
}
function lostHound(s: FifthState) {
  return (
    (s.clearedEncounterIds.includes("yard-hound") ||
      s.fallenOpponents?.some((o) => o.opponentId === "hesks-hound")) &&
    !s.fledOpponents.some((o) => o.opponentId === "hesks-hound")
  );
}
function wronged(s: FifthState) {
  return lostHound(s) || s.flags.includes("sword-taken");
}
function threatened(s: FifthState) {
  return siege(s) && ruskAlive(s) && !s.flags.includes("walk-barred");
}

export function matchedLetters(s: FifthState) {
  return (
    s.featureUses
      ?.filter(
        (u) => u.featureId === "seal-board" || u.featureId === "seal-desk",
      )
      .map((u) => u.itemId) ?? []
  );
}

export function lodgeUse(s: FifthState, id: string, item?: string) {
  if (lodgeSettled(s)) {
    return false;
  }
  const flag = (f: string) => s.flags.includes(f);
  const sworn = flag("order-proved");
  const witness = flag("hesk-escorted");
  const live = !flag("hesk-dead") && !witness;
  const bought = sworn || flag("voss-admitted") || flag("rusk-released");
  switch (id) {
    case "press-voss":
      return flag("records-found") && !bought;
    case "receiving-desk":
      return !bought;
    case "private-offer":
      return bought;
    case "dispatch":
    case "escort-dispatch":
      return (
        sworn && flag("records-found") && witness === (id === "escort-dispatch")
      );
    case "seal-board":
    case "seal-desk":
      return (
        s.inventory.includes("reeves-warrant") &&
        item !== undefined &&
        !matchedLetters(s).includes(item)
      );
    case "cradle":
      return sworn || flag("catch-known");
    case "pledge":
      return (
        live &&
        sworn &&
        wronged(s) &&
        !flag("trust-restored") &&
        !s.inventory.includes("oath-blade")
      );
    case "solar-door":
      return (
        live &&
        sworn &&
        !threatened(s) &&
        !s.inventory.includes("oath-blade") &&
        (!wronged(s) || flag("trust-restored"))
      );
    case "safe-conduct":
      return ruskAlive(s) && !siege(s);
    case "mews-terms":
      return threatened(s);
    case "service-shutter":
    case "mews-latch":
      return !flag("walk-barred");
    case "kennel-call":
      return !s.clearedEncounterIds.includes("yard-hound");
    case "serving-hatch":
      return !s.clearedEncounterIds.includes("hall-bear");
    case "hesk-strongbox":
      return (
        !flag("horn-held") &&
        !witness &&
        !s.featureUses?.some((u) => u.featureId === id)
      );
    default:
      return true;
  }
}

export function lodgeVisible(s: FifthState, id: string) {
  const flag = (f: string) => s.flags.includes(f);
  if (lodgeSettled(s)) {
    return false;
  }
  switch (id) {
    case "receiving-desk":
      return lodgeUse(s, id);
    case "press-voss":
    case "escort-dispatch":
    case "dispatch":
    case "private-offer":
      return s.inventory.includes("hunting-horn") && lodgeUse(s, id);
    case "mews-terms":
    case "safe-conduct":
      return lodgeUse(s, id);
    case "seal-board":
    case "seal-desk":
      return s.inventory.some((x) =>
        [
          "reeves-letter",
          "reeves-second-letter",
          "safe-order",
          "assault-order",
        ].includes(x),
      );
    case "pledge":
      return wronged(s) && !flag("hesk-dead") && !flag("hesk-escorted");
    case "service-shutter":
      return !flag("walk-barred");
    case "cradle":
      return flag("horn-held");
    default:
      return true;
  }
}
export function lodgeUseText(
  id: string,
  text: string,
  finds: readonly string[],
) {
  return id === "private-offer" && finds.includes(paid)
    ? "You give Voss the horn. He burns the papers. You have already been paid for this commission."
    : text;
}

export function lodgeFeature(
  s: FifthState,
  f: FifthFeature,
  finds: readonly string[],
): FifthFeature {
  const update = (name: string, description: string) => ({
    ...f,
    name,
    description,
  });
  if (finds.includes(paid)) {
    if (f.id === "private-offer") {
      return update(
        "Give Voss the evidence",
        "You have already been paid for this commission. Surrendering the horn and papers leaves the witnesses exposed and ends the case.",
      );
    }
    if (f.id === "receiving-desk") {
      return update(
        f.name,
        "You have already been paid for this commission. Returning the horn closes the case." +
          (s.flags.includes("horn-held") && !s.flags.includes("records-found")
            ? " The cradle in Lodge Hall fits the silver collar."
            : ""),
      );
    }
  }
  if (f.id === "receiving-desk" && s.inventory.includes("hunting-horn")) {
    return update(
      f.name,
      s.flags.includes("records-found")
        ? "Voss holds out his hand. Returning the opened horn for 100 gp closes the commission and gives him the accounts."
        : "Voss holds out his hand. “My friend's horn, just as I asked. May I?” The seam catches the light. The cradle in Lodge Hall fits that collar. Handing it over settles the job for 100 gp.",
    );
  }
  if (
    f.id === "private-offer" &&
    s.inventory.includes("hunting-horn") &&
    lodgeUse(s, f.id)
  ) {
    return update(
      "Accept 275 gp for silence",
      "Voss opens his purse. “Give me the horn and all your evidence. For 275 gp you forget the whole affair.” Accepting leaves the witnesses exposed and ends the case.",
    );
  }
  if (
    (f.id === "dispatch" || f.id === "escort-dispatch") &&
    lodgeUse(s, f.id)
  ) {
    const witness = f.id === "escort-dispatch";
    const consequence = witness
      ? "Hesk waits with the King's rider."
      : s.flags.includes("hesk-dead")
        ? "Hesk is dead. His papers can prove the timber fraud, but without his testimony the murder will remain disputed."
        : "Hesk has not joined the rider. Filing now leaves him behind. The papers can prove the timber fraud, but the murder will remain disputed.";
    return update(
      witness ? "Send Hesk to testify" : "File without a witness",
      consequence +
        " Seal the horn and papers for the King. You give up Voss's purse and close the case for good.",
    );
  }
  if (
    f.id === "seal-desk" &&
    s.flags.includes("order-proved") &&
    !s.flags.includes("records-found")
  ) {
    return update(
      "Matched seals",
      "Voss's order is genuine. The sketch in its margin fits the mounting cradle in the Lodge Hall.",
    );
  }

  if (
    f.id === "solar-door" &&
    !s.flags.includes("hesk-dead") &&
    !s.flags.includes("hesk-escorted")
  ) {
    if (threatened(s)) {
      return update(
        f.name,
        "Rusk is waiting in the mews. Take the iron bar from the service shutter and bar the walk, defeat him or grant him safe passage before Hesk can leave.",
      );
    }
    if (
      s.inventory.includes("oath-blade") ||
      (wronged(s) && !s.flags.includes("trust-restored"))
    ) {
      return update(
        f.name,
        "Hesk refuses to come out. Return any stolen blade, match the murder order to the warrant and lay down your authority to earn another hearing.",
      );
    }
    if (s.flags.includes("order-proved")) {
      return update(
        "Escort Hesk",
        "Show Hesk the matched warrant at the door to send him safely to the King's rider.",
      );
    }
  }
  if (f.id === "solar-door" && s.flags.includes("hesk-dead")) {
    return { ...f, discovery: "Only the echo of your knock answers." };
  }
  if (f.id === "solar-door" && s.flags.includes("hesk-escorted")) {
    return { ...f, discovery: "Hesk left by the covered route." };
  }
  return f;
}
