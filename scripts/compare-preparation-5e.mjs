import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import {
  inDefaultCareer,
  loadBuiltInFifthAdventures,
  loadFifthAdventure,
  orderFifthAdventures,
} from "../dist/adventure-5e.js";
import {
  DEFAULT_SEED_COUNT,
  GATE_CLASSES,
  CHECK_POLICIES,
  CASTING_POLICIES,
  PLAY_STYLES,
} from "../dist/balance-5e.js";
import { CLASSES } from "../dist/character-5e.js";
import { comparePreparation } from "../dist/compare-preparation-5e.js";
import { DEFAULT_SETTINGS, readSettings } from "../dist/settings-5e.js";

function seedList(text) {
  if (!/^\d+(,\d+)*$/u.test(text)) {
    throw new Error("Supply comma-separated decimal seeds.");
  }
  return text.split(",").map(Number);
}

function selected(value, choices) {
  if (!choices.includes(value)) {
    throw new Error("Expected one of " + choices.join(", ") + ", got " + value);
  }
  return value;
}

function route(adventure, id) {
  if (!id) {
    return undefined;
  }
  const way = adventure.routes?.find((r) => r.id === id);
  if (!way) {
    throw new Error("Unknown route " + id + " in " + adventure.id);
  }
  return way;
}

/** Module paths are an explicit itinerary. Route and tactical overrides apply to its destination. */
export async function reports(args) {
  const flag = { type: "boolean" },
    word = { type: "string" };
  const { values: v, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      class: word,
      kit: word,
      order: word,
      "all-builds": flag,
      qualify: flag,
      seeds: word,
      trials: word,
      route: word,
      "direct-rooms": { ...word, multiple: true },
      "detour-rooms": { ...word, multiple: true },
      trophy: { ...word, multiple: true },
      "sell-trophies": flag,
      detour: word,
      guardian: word,
      style: word,
      checks: word,
      casting: word,
      "all-watches": flag,
      stockpile: flag,
      "rogue-reserve": flag,
      "sell-crown": flag,
      set: { ...word, multiple: true },
      json: flag,
    },
  });
  if (v.qualify && (v.seeds !== undefined || v.trials !== undefined)) {
    throw new Error("--qualify fixes both seed sets to 0–199.");
  }
  if ((v.kit || v.order) && (!v.class || v["all-builds"])) {
    throw new Error("Select one class for --kit or --order.");
  }
  const settings = readSettings(
    Object.fromEntries(
      (v.set ?? []).map((setting) => {
        const [id, value, ...extra] = setting.split("=");
        if (!value || extra.length) {
          throw new Error("Expected --set name=value.");
        }
        return [id, /^\d+(\.\d+)?$/u.test(value) ? Number(value) : value];
      }),
    ),
    (message) => new Error(message),
  );
  const seeds = v.qualify
    ? Array.from({ length: DEFAULT_SEED_COUNT }, (_, i) => i)
    : seedList(v.seeds ?? "0,3,9,12");
  const adventures = positionals.length
    ? await Promise.all(positionals.map((p) => loadFifthAdventure(p)))
    : orderFifthAdventures(await loadBuiltInFifthAdventures(), inDefaultCareer);
  const steps = adventures.map((adventure) => ({
    adventure,
    allWatches: v["all-watches"],
  }));
  const last = steps.at(-1);
  Object.assign(last, {
    guardian: v.guardian,
    direct: route(last.adventure, v.route),
    thorough: route(last.adventure, v.detour),
    style: v.style && selected(v.style, PLAY_STYLES),
    checks: v.checks && selected(v.checks, CHECK_POLICIES),
    casting: v.casting && selected(v.casting, CASTING_POLICIES),
  });
  for (const [option, field] of [
    ["direct-rooms", "direct"],
    ["detour-rooms", "thorough"],
    ["trophy", "trophy"],
  ]) {
    for (const entry of v[option] ?? []) {
      const [id, value, ...extra] = entry.split("/");
      const matches = steps.filter((s) => s.adventure.id === id);
      const step = matches[0];
      if (matches.length !== 1 || !value || extra.length || step[field]) {
        throw new Error(
          "Expected one --" +
            option +
            " module/value for a unique step, got " +
            entry,
        );
      }
      if (field === "trophy") {
        step.trophy = value;
        continue;
      }
      const rooms = value.split(",");
      for (const room of rooms) {
        if (!step.adventure.rooms.some((r) => r.id === room)) {
          throw new Error("Unknown room " + id + "/" + room);
        }
      }
      step[field] = { id: option, name: value, rooms };
    }
  }
  const results = [];
  for (const classId of v.class
    ? [selected(v.class, GATE_CLASSES)]
    : GATE_CLASSES) {
    const c = CLASSES[classId];
    const kits = v["all-builds"]
      ? c.kits
      : [selected(v.kit ?? c.defaults.kit, c.kits)];
    const orders = Object.keys(c.divineOrders ?? {});
    const builds =
      v["all-builds"] && orders.length
        ? orders
        : [v.order ? selected(v.order, orders) : c.defaults.divineOrder];
    for (const kit of kits) {
      for (const divineOrder of builds) {
        results.push(
          comparePreparation(steps, {
            classId,
            kit,
            divineOrder,
            settings,
            seeds,
            trialSeeds: v.trials === undefined ? seeds : seedList(v.trials),
            stockpile: v.stockpile,
            rogueReserve: v["rogue-reserve"],
            sellCrown: v["sell-crown"],
            sellTrophies: v["sell-trophies"],
          }),
        );
      }
    }
  }
  return results;
}

const rate = (x) => (x === null ? "n/a" : (100 * x).toFixed(1) + "%");
function resources(values) {
  if (!values) {
    return "n/a";
  }
  return Object.entries(values)
    .filter(([k, v]) => v || k === "hp" || k === "slots")
    .map(
      ([k, v]) =>
        k.replace(/([A-Z])/gu, " $1").toLowerCase() + " " + v.toFixed(2),
    )
    .join(", ");
}
function tally(values) {
  return (
    Object.entries(values)
      .map(([k, v]) => k + " × " + v)
      .join(", ") || "none"
  );
}
const gp = (copper) =>
  copper === null ? "n/a" : (copper / 100).toFixed(2) + " gp";
const changes = (name, p) => {
  const origin = p.missing
    ? ` matched arrivals ${p.matches}, missing ${p.missing.length}, reuses ${Math.max(0, p.trials - p.matches)}. `
    : " ";
  const review = p.review
    ? "\n  Pilot review. " +
      ([
        p.review.netWins && "at least two net wins",
        p.review.savedSlots && "slots saved",
        p.review.savedSecondWinds && "Second Winds saved",
        p.review.retainedSupply && "more town supplies left",
      ]
        .filter(Boolean)
        .join(", ") || "Check use, costs, load and tactics.")
    : "";
  return `${name}.${origin}${p.trials} trials, ${p.before.victories} → ${p.after.victories} victories, gains ${p.gains}, reversals ${p.reversals}, ${p.points?.toFixed(1) ?? "n/a"} pp.\n  Both won ${p.bothWon.count}, mean resource change ${resources(p.bothWon.delta)}${review}`;
};

export function render(r) {
  const options = Object.entries(r.settings).filter(
    ([k, v]) => v !== DEFAULT_SETTINGS[k],
  );
  const seeds = (list) =>
    list.length === DEFAULT_SEED_COUNT && list.every((s, i) => s === i)
      ? "0–199"
      : list.join(",");
  const lines = [
    `${r.classId} ${r.kit}${r.divineOrder ? " " + r.divineOrder : ""} p${r.percentile}. Starters ${seeds(r.seeds)}. Trials ${seeds(r.trialSeeds)}.`,
    `${options.length ? "Settings " + options.map(([k, v]) => k + "=" + v).join(", ") : "Default settings"}. Sell crown ${r.sellCrown || r.sellTrophies}. Sell all featured trophies ${r.sellTrophies}. Stockpile ${r.stockpile}. Rogue reserve ${r.rogueReserve}.`,
  ];
  for (const step of r.stages) {
    const { B, C } = step.policies;
    lines.push(
      `\n${step.adventure}, trophy ${step.trophy ?? "unspecified"}, guardian ${step.guardian ?? "unspecified"}, ${B.style}, ${B.checks}, ${B.casting}. Direct ${B.route?.id ?? "required path"}, C ${C.route?.id ?? "required path"}. Matched trials follow B.`,
    );
    for (const [profile, c] of Object.entries(step.career)) {
      lines.push(
        `${profile} arrived ${c.arrivals}/${c.starters}, stalled ${c.stalls.length}, guardian wins ${step.guardian ? c.guardianWins : "n/a"}, victories ${c.victories} (${rate(c.victoriesPerStarter)} per starter, ${rate(c.victoriesPerArrival)} per arrival), escapes ${c.escapes}, deaths ${tally(c.deaths)}, off path ${tally(c.branchDeaths)}.`,
        `  Sales ${tally(c.sales)}, mean proceeds ${gp(c.meanProceeds)}. Mean spend ${gp(c.meanSpend)}, entering purse ${gp(c.meanPurse)}, survivors leave with ${gp(c.meanClosingPurse)} on average.\n  Purchases ${tally(c.purchases)}. Savings goals ${tally(c.goals)}. Gear changes ${tally(c.gearChanges)}.\n  Weapon attacks ${tally(c.weapons)}. Scrolls read ${tally(c.scrollSpells)}. Survivors retain ${c.meanTownReservesPerStarter.toFixed(2)} town supplies per starter.\n  Means ${resources(c.meanResources)}.`,
      );
    }
    for (const { level, AB, BC, projection } of step.equipment) {
      lines.push(
        changes("L" + level + " A → B", AB),
        changes("L" + level + " B → C", BC),
      );
      if (projection) {
        const label =
          "L" + level + " projected from L" + projection.from + " gear";
        if (projection.AB) {
          lines.push(changes(label + " A → B", projection.AB));
        }
        if (projection.BC) {
          lines.push(changes(label + " B → C", projection.BC));
        }
      }
    }
    if (step.level) {
      const { from, to, maxHp, spells, features } = step.level.changes;
      lines.push(
        changes("L" + from + " → L" + to, step.level),
        `  Max HP ${maxHp.before} → ${maxHp.after}, slots ${spells ? spells.slots.before.join("/") + " → " + spells.slots.after.join("/") : "n/a"}, new features ${features.map((f) => f.name).join(", ") || "none"}.`,
      );
    }
  }
  return lines.join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const runs = await reports(process.argv.slice(2));
    process.stdout.write(
      (process.argv.includes("--json")
        ? JSON.stringify(runs)
        : runs.map(render).join("\n\n")) + "\n",
    );
  } catch (error) {
    process.stderr.write(error.message + "\n");
    process.exitCode = 2;
  }
}
