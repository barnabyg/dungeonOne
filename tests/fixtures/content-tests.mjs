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
    "tests/fixtures/handout-journey.mjs",
    "starts illustrated journeys against the built-in catalogue",
    "drowned-cathedral",
    "golden-eel",
    "smugglers-lantern",
    "last-furnace",
    "starless-menagerie",
  ],
  [
    "tests/starless-menagerie.test.mjs",
    "Menagerie routes, guardian, departure and replay",
    "starless-menagerie",
  ],
  [
    "tests/starless-menagerie-browser.test.mjs",
    "Menagerie handouts, restart, settlement and second visit",
    "starless-menagerie",
  ],
  [
    "tests/fixtures/measure-starless-menagerie.mjs",
    "compares practice star targets and counts armoury and Owlbear casualties",
    "starless-menagerie",
  ],
  [
    "tests/golden-eel.test.mjs",
    "Island routes, flight, rewards and replay",
    "golden-eel",
  ],
  [
    "tests/golden-eel-browser.test.mjs",
    "Island boarding, illustrations, restart and repeat visit",
    "golden-eel",
  ],
  [
    "tests/fixtures/measure-golden-eel.mjs",
    "Island detours, depleted slots and gong trials",
    "golden-eel",
  ],
  [
    "tests/last-furnace.test.mjs",
    "Furnace detours, preparation, departure and replay",
    "last-furnace",
  ],
  [
    "tests/last-furnace-browser.test.mjs",
    "Furnace handouts, restart and repeat rewards",
    "last-furnace",
  ],
  [
    "tests/fixtures/measure-last-furnace.mjs",
    "compares the moulding ram and hazards of the bridge and spill",
    "last-furnace",
  ],
  [
    "tests/smugglers-lantern.test.mjs",
    "Lantern routes, keeper, rewards, replay and preparation for the Maw",
    "smugglers-lantern",
    "iron-maw",
  ],
  [
    "tests/smugglers-lantern-browser.test.mjs",
    "Lantern handouts, restart, victory and a second voyage",
    "smugglers-lantern",
  ],
  [
    "tests/fixtures/measure-smugglers-lantern.mjs",
    "compares bucket swings, scarce supplies and cave detours",
    "smugglers-lantern",
  ],
  [
    "tests/drowned-cathedral.test.mjs",
    "Cathedral detours, sluice, rewards and replay",
    "drowned-cathedral",
  ],
  [
    "tests/drowned-cathedral-browser.test.mjs",
    "Cathedral handouts, restart and departure",
    "drowned-cathedral",
  ],
  [
    "tests/fixtures/measure-drowned-cathedral.mjs",
    "compares the chandelier and the cost of disturbing the drowned sentry",
    "drowned-cathedral",
  ],
  [
    "tests/fixtures/measure-giants-banquet.mjs",
    "paired Honeyjaw trials and optional kitchen hazards",
    "giants-banquet",
  ],
  [
    "tests/giants-banquet.test.mjs",
    "Banquet routes, recovery, rewards and replay",
    "giants-banquet",
  ],
  [
    "tests/giants-banquet-browser.test.mjs",
    "Banquet illustrations, restart, victory and repeat visit",
    "giants-banquet",
  ],
  [
    "tests/fixtures/campaign-handoff.mjs",
    "the Gold and Iron Maw campaign routes",
    "goblin-kings-gold",
    "iron-maw",
  ],
  [
    "tests/campaign-choices-browser.test.mjs",
    "alternate openers, optional ferry crossings and settings between visits",
    "goblin-kings-gold",
    "smugglers-lantern",
    "iron-maw",
    "golden-eel",
  ],
  [
    "tests/campaign-handoff-browser.test.mjs",
    "four classes reach level five and the Fighter wins both finale orders",
    "last-furnace",
    "starless-menagerie",
    "goblin-kings-gold",
    "iron-maw",
    "drowned-cathedral",
    "giants-banquet",
  ],
  [
    "tests/fixtures/gold-expedition.mjs",
    "plays traced adventures in both sets of journey tests and qualification",
    "goblin-kings-gold",
    "iron-maw",
  ],
  [
    "tests/fixtures/measure-gold.mjs",
    "paired qualification runs for the Gold handoff",
    "goblin-kings-gold",
  ],
  [
    "tests/fixtures/iron-maw.mjs",
    "starts The Iron Maw with a level-two character",
    "iron-maw",
  ],
  [
    "tests/fixtures/measure-iron-maw.mjs",
    "measures Iron Maw hazards and combat",
    "iron-maw",
  ],
  [
    "tests/iron-maw.test.mjs",
    "Iron Maw routes, recovery, fights and replay",
    "iron-maw",
  ],
  [
    "tests/iron-maw-browser.test.mjs",
    "Iron Maw discoveries, restart and victory",
    "iron-maw",
  ],
  [
    "tests/iron-maw-detours-browser.test.mjs",
    "Iron Maw detours and rescue",
    "iron-maw",
  ],
  [
    "tests/fixtures/measure-maw-purchases.mjs",
    "paired shopping diagnostics with real arrivals from Gold",
    "goblin-kings-gold",
    "iron-maw",
  ],
  [
    "tests/iron-maw-detours.test.mjs",
    "the explorer’s detours after returning from Gold",
    "goblin-kings-gold",
    "iron-maw",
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
    "iron-maw",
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
    "tests/shipped-career.test.mjs",
    "the four direct victories to level five with each class (#290)",
  ],
  [
    "tests/shipped-modules.test.mjs",
    "loads and validates every shipped module, its budget and tiers, the gate's verdict on each, the browser's adventure list, each one's map (#456) and its Leave warning (#475)",
  ],
  [
    "tests/default-launch-browser.test.mjs",
    "the real launcher checks the whole roster, Gold victory and the Iron Maw offer",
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
