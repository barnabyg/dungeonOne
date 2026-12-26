// The tests about shipped content (#251). tests/fixture-separation.test.mjs
// lets only these read a shipped module, and scripts/run-tests.mjs runs them
// as the content tier.

/**
 * The tests about shipped content, and why each may read a shipped module.
 * Append the adventure ids a journey covers after its reason. Shared
 * checks without ids run for any adventure.
 */
const entries = [
  [
    "tests/fixtures/measure-gold.mjs",
    "paired qualification runs for the Gold handoff",
    "goblin-kings-gold",
  ],
  [
    "tests/goblin-kings-gold.test.mjs",
    "Gold routes, replay and alternative career",
    "goblin-kings-gold",
  ],
  [
    "tests/goblin-kings-gold-browser.test.mjs",
    "Gold offline browser journeys and settlement",
    "goblin-kings-gold",
  ],
  [
    "tests/fixtures/goblin-kings-journey.mjs",
    "starts Gold from the built-in adventure list",
    "goblin-kings-gold",
  ],
  [
    "tests/bell-twice.test.mjs",
    "plays both island approaches, three outcomes and the clicker policy",
    "bell-twice",
  ],
  [
    "tests/bell-twice-browser.test.mjs",
    "checks the island expedition through the browser and saved library",
    "bell-twice",
  ],
  [
    "tests/journal-browser.test.mjs",
    "Bramblecote revelations, progress and reload",
    "bramblecote-cider-house",
  ],
  [
    "tests/objectives-browser.test.mjs",
    "Bramblecote family recovery checklist on a compact test map",
    "bramblecote-cider-house",
  ],
  [
    "tests/hollow-moon-browser.test.mjs",
    "plays the Hollow Moon expedition through the browser, both victories, and checks the carried-out treasure",
    "well-of-the-hollow-moon",
  ],
  [
    "tests/hollow-moon.test.mjs",
    "the Hollow Moon's gauge: the mended and sold endings rule each other out, and the clicker never mends (#643)",
    "well-of-the-hollow-moon",
  ],
  [
    "tests/cinder-mint-review.test.mjs",
    "exports the Cinder Mint witness route and rescue choices for editorial review",
    "last-shift-at-cinder-mint",
  ],
  [
    "tests/cinder-mint.test.mjs",
    "Last Shift at Cinder Mint's content: Bale's testimony and the Wharf release (#628)",
    "last-shift-at-cinder-mint",
  ],
  [
    "tests/cinder-mint-browser.test.mjs",
    "both Cinder Mint endings and the wand retained in the library",
    "last-shift-at-cinder-mint",
  ],
  [
    "tests/fixtures/content-tests.mjs",
    "this list: it names the content tests and what each reads",
  ],
  [
    "tests/test-tiers.test.mjs",
    "names shipped module paths and the launcher to check which tests a change to them runs; checks the built-in gate split",
  ],
  [
    "tests/fixture-separation.test.mjs",
    "this check: it names the shipped modules to look for them",
  ],
  [
    "tests/fixtures/gate-workers.mjs",
    "gates shipped modules on worker threads for shipped-modules.test.mjs (#469); each worker loads its module by id",
  ],
  [
    "tests/shipped-modules.test.mjs",
    "loads and validates every shipped module, its budget and tiers, the gate's verdict on each, the browser's adventure list, the career through them (#290), each one's map (#456) and its Leave warning (#475)",
  ],
  [
    "tests/abandoned-delve.test.mjs",
    "the Abandoned Delve's content, gate verdict, scripted runs, DM evaluation cases and live qualification",
    "abandoned-delve",
  ],
  [
    "tests/abandoned-delve-browser.test.mjs",
    "the Abandoned Delve's handoff run through the browser",
    "abandoned-delve",
  ],
  [
    "tests/default-launch-browser.test.mjs",
    "the default launch's handoff run of the Abandoned Delve, which only the shipped modules reach",
    "abandoned-delve",
  ],
  [
    "tests/issue-140.test.mjs",
    "the #140 release run of the Abandoned Delve",
    "abandoned-delve",
  ],
  [
    "tests/scarce-items-content.test.mjs",
    "plays every shipped module with every item Scarce items found may take missing (#507)",
  ],
  [
    "tests/issue-557.test.mjs",
    "the skills, saves and undead #557 added to the four shipped modules",
    "bramblecote-cider-house",
    "abandoned-delve",
    "thornwood-lodge",
    "coldwater-weirgate",
  ],
  [
    "tests/thornwood-lodge.test.mjs",
    "the Thornwood Lodge's content, flags, checks, journeys and clicker test",
    "thornwood-lodge",
  ],
  [
    "tests/thornwood-lodge-browser.test.mjs",
    "Thornwood outcomes, reload, caster caches and browser handoffs",
    "thornwood-lodge",
  ],
  [
    "tests/coldwater-weirgate.test.mjs",
    "the Coldwater Weirgate's content, routes, flags, alarm, bargain, lure, both drains, clicker test, journeys, generated release run (#409) and AI DM evaluation cases (#413)",
    "coldwater-weirgate",
  ],
  [
    "tests/coldwater-weirgate-browser.test.mjs",
    "the increment 17 handoff runs of the Coldwater Weirgate through the browser",
    "coldwater-weirgate",
  ],
  [
    "tests/four-module-handoff-browser.test.mjs",
    "the four-module handoff runs, one per shipped module, through the browser",
    "bramblecote-cider-house",
    "abandoned-delve",
    "thornwood-lodge",
    "coldwater-weirgate",
  ],
  [
    "tests/bramblecote-cider-house.test.mjs",
    "the Bramblecote Cider House's content, routes, surrender, journeys and generated release run",
    "bramblecote-cider-house",
  ],
];

export const CONTENT_TESTS = new Map(
  entries.map(([path, reason, ...modules]) => [path, { reason, modules }]),
);

/** Limit independent simulations only. Catalogue and career tests need the entire roster. */
export function selectedAdventures(
  shipped,
  names = process.env.DUNGEON_ONE_TEST_MODULES ?? "",
) {
  const ids = names.split(",").filter(Boolean);
  if (ids.length === 0) {
    return shipped;
  }
  return ids.map((id) => {
    const adventure = shipped.find((candidate) => candidate.id === id);
    if (!adventure) {
      throw new Error(id + " is not a shipped module");
    }
    return adventure;
  });
}
