// Designer diagnostics for #764. These policies never run in the gate.
import assert from "node:assert/strict";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";
import {
  characterAtLevel,
  percentileCharacters,
  playAdventure,
  DEFAULT_SEED_COUNT,
} from "../../dist/balance-5e.js";
import { simulateCareer } from "../../dist/career-5e.js";
import { withOwedChoices } from "../../dist/character-5e.js";
import { combatant } from "../../dist/encounter-5e.js";
import {
  playProfileAdventure,
  prepareForAdventure,
} from "../../dist/preparation-5e.js";
import { createFifthRuntime } from "../../dist/runtime-5e.js";
import { DEFAULT_SETTINGS } from "../../dist/settings-5e.js";
import { makeMarketTrade, marketOffers } from "../../dist/town-market-5e.js";

const maw = await loadFifthAdventure("adventures/5e/iron-maw.json");
const gold = await loadFifthAdventure("adventures/5e/goblin-kings-gold.json");

function report(pairs) {
  const won = (run) => run.outcome === "victory";
  console.log({
    trials: pairs.length,
    before: pairs.filter(({ a }) => won(a)).length,
    after: pairs.filter(({ b }) => won(b)).length,
    gains: pairs.filter(({ a, b }) => !won(a) && won(b)).length,
    reversals: pairs.filter(({ a, b }) => won(a) && !won(b)).length,
    used: pairs.filter((x) => x.used).length,
    shots: pairs.reduce((total, x) => total + (x.shots ?? 0), 0),
  });
}

// Keep every standard Gold survivor, its gear, choices and seed.
for (const classId of ["cleric", "wizard"]) {
  const arrivals = simulateCareer([gold], { classId })
    .runs.filter((r) => !r.fellIn)
    .map(({ sheet, seed }) => {
      const starter = withOwedChoices(sheet);
      const { sheet: shopper, trades } = prepareForAdventure(starter, "B");
      return {
        starter,
        shopper,
        seed,
        bought: trades.some((t) => t.offer.startsWith("buy:")),
      };
    });
  console.log(
    classId,
    "arrivals",
    arrivals.length,
    "bought",
    arrivals.filter((x) => x.bought).length,
  );
  for (const [style, route, casting] of [
    ["cautious", undefined, "conserve"],
    ["cautious", maw.routes.find((r) => r.id === "trough"), "conserve"],
    ["avoid-optional", undefined, "conserve"],
    ["avoid-optional", undefined, "spend-early"],
  ]) {
    console.log(
      style,
      route?.id,
      casting,
      classId === "cleric" ? "Cure Wounds" : "Magic Missile",
    );
    report(
      arrivals.map(({ starter, shopper, seed }) => {
        const trial = (s) =>
          playProfileAdventure(maw, s, seed, "B", { style, route, casting });
        const a = trial(starter),
          b = trial(shopper);
        return {
          seed,
          a: a.run,
          b: b.run,
          used: b.events.some(
            (e) => e.type === "cast" && e.item?.kind === "scroll",
          ),
        };
      }),
    );
    if (classId === "cleric") {
      console.log("Guiding Bolt");
      report(
        arrivals.map(({ starter, seed }) => {
          const [, bolt] = choices(starter, "buy:scroll-guiding-bolt");
          const { run: a } = alternative(
            starter,
            seed,
            casting,
            undefined,
            style,
            route,
          );
          const { run: b, used } = alternative(
            bolt,
            seed,
            casting,
            "bolt",
            style,
            route,
          );
          return { seed, a, b, used };
        }),
      );
    }
  }
}

// Keep the crown and use the actual market's sale and purchase prices.
function choices(sheet, purchase) {
  const market = { settings: DEFAULT_SETTINGS, questItems: new Set() };
  const trade = (s, id) => {
    const quote = marketOffers(s, market).find((o) => o.id === id);
    assert.ok(quote && !("reason" in quote), id);
    return makeMarketTrade(s, market, id, quote.price);
  };
  let sold = sheet;
  for (const id of [
    "trade:goblin-kings-gold/turquoise",
    "trade:goblin-kings-gold/horn",
  ]) {
    sold = trade(sold, id);
  }
  return [sold, trade(sold, purchase)];
}

function alternative(
  sheet,
  seed,
  casting,
  policy,
  style = "avoid-optional",
  route,
) {
  const runtime = createFifthRuntime(maw, sheet);
  const events = [];
  const shot = (e) => e.type === "attack" && e.actorId === "pc" && e.ammunition;
  const run = playAdventure(runtime, style, seed, {
    route,
    casting,
    preparation: {
      // Reserve these scrolls for the policy, including on hurt turns.
      accepts: (view) =>
        !["wounded", "low-slots"].includes(policy) ||
        view.spell?.item?.kind !== "scroll",
      record(_, outcomes) {
        events.push(...outcomes);
      },
      priority(state) {
        const { equipment, stowed, magicItems } = state.possessions;
        if (magicItems.length && state.encounter?.outcome === "ongoing") {
          const hero = combatant(state.encounter, "pc");
          const ready =
            (policy === "wounded" && hero.hp < sheet.hp) ||
            (policy === "low-slots" && hero.spellcasting.slots[0].uses <= 1);
          if (ready) {
            return runtime
              .projectActions(state, new Set(["cast"]))
              .find((v) => v.available && v.spell?.item?.kind === "scroll");
          }
        }
        if (policy === "bolt" && magicItems.length) {
          return runtime
            .projectActions(state, new Set(["cast"]), new Set(["guiding-bolt"]))
            .find((v) => v.available && v.spell?.item?.kind === "scroll");
        }
        const gear = (action, id) =>
          runtime
            .projectActions(state, new Set([action]))
            .find((v) => v.available && v.target?.id === id);
        if (policy === "opening") {
          if (!events.some(shot)) {
            return equipment.includes("shortbow")
              ? undefined
              : gear("swap", "shortbow");
          }
          if (equipment.includes("shortbow")) {
            return gear("swap", "shortsword");
          }
        }
        if (
          (policy === "opening" || policy === "dagger") &&
          stowed.includes("dagger")
        ) {
          return gear("equip", "dagger");
        }
        return undefined;
      },
    },
  });
  const used = events.some(
    (e) =>
      (e.type === "cast" && e.item?.kind === "scroll") ||
      (e.type === "gear" && e.item === "dagger" && e.change === "equip") ||
      (e.type === "potion" && e.itemId.startsWith("town:")),
  );
  return { run, used, shots: events.filter(shot).length, events };
}

for (const [classId, kit, origin, purchase, policy] of [
  ["rogue", "shortsword-and-dagger", 3, "buy:potion-of-healing", "reserve"],
  ["rogue", "shortsword-and-dagger", 3, "buy:shortbow+arrows", "opening"],
  ["rogue", "shortsword", 3, "buy:dagger", "dagger"],
  ["cleric", "mace-and-shield", 12, "buy:scroll-guiding-bolt", "bolt"],
]) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const fresh = characterAtLevel(dice, 1, kit, false, undefined, classId);
  const { settled } = playProfileAdventure(gold, fresh, origin, "B");
  const [base, prepared] = choices(settled, purchase);
  for (const casting of classId === "cleric"
    ? ["conserve", "spend-early"]
    : ["conserve"]) {
    console.log(kit, origin, policy, casting);
    report(
      Array.from({ length: DEFAULT_SEED_COUNT }, (_, seed) => {
        const { run: a } = alternative(base, seed, casting);
        const {
          run: b,
          used,
          shots,
        } = alternative(prepared, seed, casting, policy);
        return { seed, a, b, used, shots };
      }),
    );
  }
}

// Replay the same direct Maw for each Gold survivor. Count use from events.
for (const [classId, policy, purchase] of [
  ["wizard", "low-slots", "buy:scroll-magic-missile"],
  ["rogue", "opening", "buy:shortbow+arrows"],
  ["cleric", "wounded", "buy:scroll-cure-wounds"],
]) {
  const [{ dice }] = percentileCharacters({ classId, percentiles: [5] });
  const fresh = characterAtLevel(dice, 1, undefined, false, undefined, classId);
  for (const profile of ["B", "C"]) {
    const pairs = [];
    for (let seed = 0; seed < DEFAULT_SEED_COUNT; seed++) {
      const { settled } = playProfileAdventure(gold, fresh, seed, profile);
      if (!settled) {
        continue;
      }
      const { sheet, trades } = prepareForAdventure(settled, profile);
      assert.ok(trades.some((t) => t.offer === purchase));
      const { run: base } = playProfileAdventure(maw, settled, seed, "B");
      const { run: a, events: prior } = playProfileAdventure(
        maw,
        sheet,
        seed,
        "B",
      );
      const {
        run: b,
        events,
        shots,
      } = alternative(sheet, seed, "conserve", policy);
      const attacks = events.filter(
        (e) => e.type === "attack" && e.actorId === "pc",
      );
      const used = (e) =>
        policy === "opening"
          ? e.type === "attack" && e.actorId === "pc" && e.ammunition
          : e.type === "cast" && e.item?.kind === "scroll";
      if (policy === "opening") {
        assert.ok(!attacks.length || used(attacks[0]));
        assert.ok(
          attacks
            .slice(1)
            .every((e) => ["Shortsword", "Dagger"].includes(e.weapon)),
        );
      }
      if (policy === "low-slots" && events.some(used)) {
        const last = events
          .slice(0, events.findIndex(used))
          .findLast((e) => e.slot);
        assert.ok(last?.slot.left <= 1, `early scroll on ${profile} ${seed}`);
      }
      pairs.push({
        base,
        a,
        b,
        shots,
        prior: prior.filter(used).length,
        used: events.some(used),
        melee: policy === "opening" && attacks.length > 1,
        dagger: attacks.some((e) => e.weapon === "Dagger"),
        equipped: events.some(
          (e) =>
            e.type === "gear" && e.item === "dagger" && e.change === "equip",
        ),
      });
    }
    assert.ok(
      pairs.some((p) => p.used),
      policy,
    );
    console.log(profile, policy, {
      priorUses: pairs.reduce((n, p) => n + p.prior, 0),
      melee: pairs.filter((p) => p.melee).length,
      dagger: pairs.filter((p) => p.dagger).length,
      equipped: pairs.filter((p) => p.equipped).length,
      unusedWins: pairs.filter((p) => !p.used && p.b.outcome === "victory")
        .length,
    });
    report(pairs);
    console.log("Against no purchase");
    report(pairs.map((p) => ({ ...p, a: p.base })));
  }
}
