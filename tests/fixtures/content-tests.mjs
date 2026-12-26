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
    "tests/fixtures/campaign-handoff.mjs",
    "the Gold and Iron Maw campaign routes",
    "goblin-kings-gold",
  ],
  [
    "tests/campaign-handoff-browser.test.mjs",
    "four classes go from Gold through town into the Iron Maw",
    "goblin-kings-gold",
  ],
  [
    "tests/fixtures/gold-expedition.mjs",
    "plays the Gold route for journey tests and qualification",
    "goblin-kings-gold",
  ],
  [
    "tests/fixtures/measure-gold.mjs",
    "paired qualification runs for the Gold handoff",
    "goblin-kings-gold",
  ],
  [
    "tests/fixtures/measure-maw-purchases.mjs",
    "paired shopping diagnostics with real arrivals from Gold",
    "goblin-kings-gold",
  ],
  [
    "tests/iron-maw-detours.test.mjs",
    "the explorer’s detours after returning from Gold",
    "goblin-kings-gold",
  ],
  [
    "tests/goblin-kings-gold.test.mjs",
    "Gold routes, replay and session recovery",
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
    "tests/default-launch-browser.test.mjs",
    "Gold in the real launcher from creation through restart and victory",
    "goblin-kings-gold",
  ],
  [
    "tests/gold-dm.test.mjs",
    "Gold DM evaluation and qualification",
    "goblin-kings-gold",
  ],
  [
    "tests/release-run.test.mjs",
    "Gold CLI and release route",
    "goblin-kings-gold",
  ],
  [
    "tests/scarce-items-content.test.mjs",
    "plays every shipped module with every item Scarce items found may take missing (#507)",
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
