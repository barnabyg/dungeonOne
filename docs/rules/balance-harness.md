# Balance harness

The verdict is in [Balance gate](balance-gate.md).

## Balance harness

`src/balance-5e.ts` plays any 5e module through the real runtime and measures
how dangerous it is. `npm.cmd run balance` reports on the built-in modules, or
the module files named after it, for each class, then gives the balance gate's
verdict on each and exits 1 if any fails or doesn't qualify (`--help` lists its
options). The gate always plays every check policy and every class, whatever the
options say.

- **Characters.** For each class, 10,000 creations are rolled with
  4d6-drop-lowest from a fixed seed, placed by the class's own priority, and
  ranked by the sum of the ability modifiers its creation gives; the weak and
  strong characters are the 5th and 95th percentiles. Each takes the class's
  creation defaults (`FIGHTER_DEFAULT_CHOICES` and the other classes' defaults),
  so other choices, such as other masteries, are not gated. The report plays the
  class's default kit; the gate plays every kit. Each plays at every recommended
  level, at full health with that level's XP. Level choices follow
  `gateLevelChoice`: the Ability Score Improvement goes to the attack ability
  (the class's first primary ability, or Dexterity for a Dexterity-first build)
  until 20, then by the class's ability priority; the Fighter's fourth mastery
  is a weapon the module places or sells that the gate is trying, else the first
  unmastered in catalogue order. A caster picks each level's cantrips and spells
  in its list's order (`withOwedChoices`).
- **Objective and required path.** A module's objective is its victory won in a
  fight if it has one, or else getting out with loot (treasure or coin, or only
  the item its escape with loot needs). The required path is the route to it
  through the fewest fights, then the fewest moves: to the victory fight, or to
  the nearest loot and out by the nearest exit. Every other
  room, and its fight, is optional. No style talks, so the gate judges the route
  a player who never talks must take: the nearest loot is the nearest such a
  player can reach, and a module whose objective only talking reaches fails as
  `unreachable-objective`. On a declared route the required path first passes
  the route's rooms in order, then goes on to the objective.
- **An objective victory on departure** (#645). When the ending marked
  `objective` is a victory with `onEscapeWhen`, the required path plans to set
  its flag by a sure way, then goes to the nearest exit. A sure way is a room
  where something not yet done sets the flag for sure (as the validator counts
  it), or a use of an item on a feature that sets it. The item must lie in
  plain sight or in a feature with no check, or a guaranteed reusable key
  must reveal it there for free without a flag prerequisite. In that last
  case the plan visits the key first. The final use must cost no coin.
  The plan counts on such a use only while the flags it has set offer it. A
  use offered once a flag is set sends the plan first to a room that sets that
  flag for sure. Every run aims the same way, using the item once it stands
  at the feature, and leaves once the flag is set. If no sure plan sets the
  flag, as when only talking does, the path and the runs aim for loot carried
  out, as for any other module, and the verdict says so.
- **Route planning.** A door with a check counts as passable until it blocks the
  way. A door only a key opens counts only with one of its keys carried;
  otherwise the plan fetches the nearest of its keys that isn't lost, and the
  door stays shut once every key is lost. A way a flag opens is shut until the
  flag is set; the plan then goes to the nearest room where something not yet
  done sets it for sure (as the validator counts it). It never plans through a
  way a flag has closed. A way only an item used on a feature opens: the plan
  fetches the item first, then goes to the feature and uses it. A way only a use
  that costs coin opens is never planned on until the use has been made; a run
  pays for a use it can afford when it stands at the feature. A hidden passage
  only talking opens is never passable.
- **Styles.** Each picks only actions `projectActions` offers as available.
  _direct_ enters every room and fights every fight, healing below a quarter of
  its hit points. _cautious_ skips optional fights but looks into optional rooms
  with no fight, searches each room for traps and disarms those it finds, and
  heals below half. _avoid-optional_ enters only the required rooms and heals
  below a quarter, but goes round by any room where a flag has closed the way.
  _stealth-first_ plays as _cautious_, but sneaks into every fight it would
  enter and, unseen, slips past it unless its goal is in that room or the way on
  is shut, when it ambushes; a fight it slipped past is met again if its route
  comes back. _retreat_ plays as _cautious_, but below its heal threshold with
  no heal left it flees each fight once toward the nearest exit, by a way out
  with no fight on it (after Disengage when it has it), and then leaves.
  _use-room_ plays as _cautious_, but with no heal left uses the room's fight
  action whenever offered, against the opponent with the most hit points, by its
  first approach. Only _retreat_ flees and only _use-room_ uses fight actions.
- **What every style does.** It examines every feature and fallen body, takes
  every item, attacks the opponent with the fewest hit points (with the
  light-weapon extra attack on it), uses Action Surge once the action is spent,
  and tries a shut door's key, then force, pick and break. It takes another try
  a module offers, but never one whose damage could leave it below its heal
  threshold. It never talks and never uses Tactical Mind (every Second Wind is
  kept for healing), so the gate stays a lower bound. It answers a reaction roll
  by the run's reaction policy: _attack_ by default, or _peaceful_.
- **Class play.** A Rogue takes Hide or Steady Aim before an attack and Hide
  after it, adds Cunning Strike to a Sneak Attack, halves every hit it can with
  Uncanny Dodge, and picks a lock before breaking the door (see
  [the Rogue](classes.md#rogue)). A Cleric heals itself below the heal threshold
  with a spell before a potion (a bonus-action spell in a fight, the most
  healing dice out of one); spends Turn Undead whenever an undead foe is left to
  turn, attacking turned foes only once every foe is turned, and never leaves a
  room with every foe turned; uses Divine Spark on the weakest untouched foe
  while a use remains for Turn Undead or Preserve Life; and uses Preserve Life
  after its healing spells. A Wizard casts Mage Armor once before its first
  fight, a ranged cantrip in round 1 and a melee one from round 2, and Shield
  only when its +5 turns a hit into a miss. Every class takes Last Stand
  whenever its death saving throw offers it, drinking the first potion offered
  (house rule, #499). A caster holding a Pearl of Power uses it as soon as a
  slot is spent outside a fight (#538).
- **Casting policies** (`CASTING_POLICIES`). A caster plays every style by
  _conserve_ (the default) or _spend-early_. Both heal as above and otherwise
  act with a damaging cantrip on the weakest foe, ahead of a weapon. _conserve_
  casts a levelled spell only below the heal threshold with no heal left.
  _spend-early_ casts one every turn it can: with two or more foes untouched, a
  control spell (Sleep, Hold Person) on the one with the most hit points, never
  one immune; otherwise the damage spell worth most (`castValue`). Neither casts
  a second concentration spell, nor any other buff, curse or restoration spell.
  A foe asleep or turned is left alone while others stand.
- **Check policies.** _seeded_, the default, rolls every check as a player meets
  it. _always-fail_ and _always-succeed_ make every check total the lowest or
  highest any character of the module's maximum level could make
  (`extremeTotals`), so each lands in its worst or best reachable band; a search
  finds no trap, or every trap. The d20 is still drawn, so other dice stay
  seeded; trap saving throws stay seeded. Loot a failed check left hidden is
  left behind, and so is loot an opponent carried that left no body (it fled,
  surrendered or ended peacefully). **A lost key with no way on strands the run,
  and the gate fails it:** a key lost either way counts as absent, the run plans
  around its door, and a run left with no way on or out is stranded. The module
  must give another way, such as another route or a door that can be picked,
  forced or broken.
- **Metrics,** per level, percentile and style: survival and completion, fights
  slipped past and fled, endings, each fight's HP lost, rounds and defeat rate,
  healing and rests used, trap damage, XP and treasure, and each opponent's
  chance of dying to one attack from full HP.
- **Failures.** A module the harness can't play fails with a named reason:
  `unsupported-action` (the runtime offers an action no style knows),
  `step-limit` (a run takes too many actions), `stranded` (a run is alive with
  no action that leads on or out; the reason names the check policy, every check
  made with its band and any passage it closed, and every lost key),
  `unreachable-objective` (when only talking would reach it, the reason names
  the route talking opens) or `unsimulated-trait` (an opponent lists a trait the
  engine doesn't apply; only an unvalidated module meets it).
- **New kinds.** The harness projects only the action kinds and spells a style
  may play. Spells and exploring's kinds are listed by hand in
  `src/balance-5e.ts` (`CAST_SPELLS`, `FIRST_ACTIONS`, `EXAMINING` and the
  `EXPLORE_` sets): a spell a new policy casts, or a kind a style takes while
  exploring, must be named there, or the harness never sees it offered.

## Career simulation

`npm.cmd run career` (`src/career-5e.ts`) asks whether a new character can reach
level 5 by completing [The Goblin King's Gold](../acceptance/goblin-kings-gold.md),
[The Iron Maw](../acceptance/iron-maw-handoff.md),
[The Drowned Cathedral](../acceptance/drowned-cathedral.md) and
[The Giant’s Banquet](../acceptance/giants-banquet.md). The release check
requires the four steps in order at levels 1 through 4. Every survivor
must reach the next step. Missing content cannot lower the target.
To check another target, pass `--required-level` and a number from 1 to 5.
To simulate a custom itinerary, pass module file paths to the career command.
The simulation assumes access to those modules.

Each seed starts the gate's weakest character of a class at level 1 with 0 XP,
the class's default choices and kit, and the _conserve_ policy for a caster. It plays the modules in
the browser's order, each once, as soon as its level reaches the module's
minimum, in the _cautious_ style on seeded checks; a module no career reaches is
reported as not played. Between modules a surviving character settles as the
library does (keeps what it holds, is credited its XP, rests to full) and makes
any pending level choice by the gate's policy; a defeat ends the career. The
check passes when some career reaches the required level, so a module set whose
XP can't carry a career that far fails. `npm.cmd run verify` runs it for every
class the gate judges. Each module is gated on its own; the career takes the
modules as given. The report gives each module's careers played, survival, mean
XP credited and falls, then how many careers ended at each level.

### Preparation comparisons (#757)

The designer tools in `src/preparation-5e.ts` leave the normal career, gate and
player settings alone. Start each profile with the same fresh
`characterAtLevel` sheet and pass it to
`playProfileAdventure(adventure, sheet, seed, profile, options?)`. The result
contains the harness `run`, the runtime `events`, `lastRoom` and, only for a
survivor, `settled`. The survivor rests and resolves the normal career choices.
Use `prepareForAdventure(settled, profile, settings?)` between expeditions.
Carry its `sheet` into the next run. Each entry in `trades` records the confirmed
offer, quoted price and remaining copper. The browser server test confirms
those same purchases in a fresh library and compares the exported sheet.

- **A, starting kit.** Follow the [direct descent](../acceptance/goblin-kings-gold.md#a-direct-win-with-buttons)
  by inspection walk, flue and masons' stair. Collect keys, tools, quest
  objects and money. Leave optional gear and consumables. Never trade.
- **B, direct shopper.** Take the same cuts and use available supplies.
  Keep the crown. Sell only the turquoise, drinking horn and agate actually
  held from Gold. The agate is normally found only by C.
- **C, explorer.** Fight the cart watch to keep access to the wages hatch.
  Visit the office, nest, barracks, pens, farm, shrine, armoury and tomb.
  Ring the dinner bell to draw the sentry away. Use the same priorities as
  B, then buy one Potion of Healing if missing and affordable.

For the mace Fighter, buy a shield and equip at the first legal opportunity.
A Fighter with both hands occupied saves for a potion instead. The Rogue
buys a shortbow with 20 arrows and wields it immediately. At zero arrows
switch to a stowed weapon and replenish in town. A Cleric reads Cure Wounds
at half HP or below. A Wizard reads Magic Missile at the first legal target.
Buy one class scroll unless already held. Skip refused or unaffordable offers,
keep the current kit and bank the balance toward the next 50 gp supply.
Never count a stowed purchase as use. Look for a gear change, an attack
spending ammunition, a cast naming the scroll or a potion event with its ID.

Gold uses seeded checks, _cautious_ healing below half HP and _spend-early_
casting. A comparison route names its own detours, so the harness adds no
extra side rooms. Keep the harness's normal rest, healing and Last Stand
priorities after the class choices above. Other modules default to
_avoid-optional_ (heal below a quarter) and _conserve_. Supply `route`,
`settings`, `style`, `checks` and `casting` explicitly to change the trial.
For the hard road through all three watches, set `allWatches: true`,
`style: "avoid-optional"` and `casting: "conserve"`.

**Gold arrivals out of 200 fresh starters**, seeds 0–199, fifth percentile,
default kits and settings. Each survivor won. The last column gives one
seed reaching level two on all three profiles.

| Class | A | B | C | Matched seed |
| --- | ---: | ---: | ---: | ---: |
| Fighter | 152 | 173 | 59 | 0 |
| Rogue | 162 | 193 | 103 | 3 |
| Cleric | 148 | 177 | 4 | 12 |
| Wizard | 150 | 175 | 10 | 9 |

No one shops before Gold. B can use the tins and Last Stand on the way
down. To isolate prior equipment, match route, tactics and new finds across
profiles. Setting `useFinds: false` on both A and B gave identical Gold run
records on all 800 class/seed pairs. The C caster samples are very small.
The hard road reduced C to zero Clerics and four Wizards. Count detour
deaths when evaluating the career and report missing pairs separately.

**Compact handoff.** The Quiet Tunnels test fixture has a safe entrance
and a single Goblin Warrior on the required path. No optional rooms or new
supplies enter this comparison. From Gold seed 0 the Fighter on A keeps
the mace and leather. B has the shield and 40 gp. C earned 15 gp in side
coin and sold the 10 gp agate, leaving 15 gp after shield and potion.
On encounter seed 15 the first attack totals 13. A loses 5 HP at AC 12,
B and C avoid it at AC 14, and C keeps the potion. On seed 23 B falls.
C drinks the town potion for 5 HP at Last Stand and wins. On B, the Rogue
(Gold 1, encounter 0) fires one arrow, leaving 19. The Cleric (13, 4) and
Wizard (1, 0) read their class scrolls without spending a slot on those casts.

From the repository root with Node 24 and dependencies installed, run
the compact cases offline in PowerShell 7.

```powershell
npm.cmd test -- tests/goblin-kings-gold.test.mjs --test-name-pattern 757
```

### Comparing preparation (#758)

From the repository root with Node 24 and dependencies installed, run this
offline control in PowerShell 7. The Goblin Band is a one-room test fixture.
The command reads no player library and changes no gate, offers or saves.

```powershell
npm.cmd run compare -- --class fighter --seeds '0,6' --trials '0,1,4' --guardian goblin-band adventures/5e/goblin-kings-gold.json tests/fixtures/goblin-band.json
```

Read the second stage of the report as three separate experiments.

1. **Career.** Each seed starts a fresh fifth-percentile character on each
   profile above. Keep the seed through the itinerary. Settle survivors,
   resolve level choices and shop between adventures. Stop on defeat or
   below the next minimum (a stall). Both direct Fighters arrive at level 2.
   C dies in Gold’s tomb on seed 6. C’s other Fighter wins the second fight,
   giving 1/2 victories per original starter and 1/1 per arrival. Off-path
   deaths are those outside the planned direct rooms. A later death on the
   direct path still counts in total deaths. Guardian wins count actual
   fights won, independently of departure victories and escapes.
2. **Equipment.** At each recommended level, pair A with B and B with C
   **separately** by career seed. Bring each survivor’s equipped and stowed
   gear, ammunition and magic items to the same validated, rested sheet at
   that level. This fixes XP, cash, treasure, past awards and class choices.
   Both sides use B’s direct route, checks, tactics and use of new finds.
   Rotate the actual pairs in seed-list order over the trial seeds. Two A/B
   pairs and one B/C pair remain here. Three B/C trials still represent
   **one** matching arrival. With no matches the comparison is unavailable.
   The Band attacks on entry, so neither shopper equips the shield. A and B
   each win twice. C’s potion turns seed 4 into a win. For the opposite
   control, the Quiet Tunnels test above has a safe entrance. On seed 15 both
   Fighters win and B has 5 more HP left.
3. **Level.** For a minimum above 1, play the starting kit at the minimum
   and one level below it on the same trial seeds, even if no career got
   there. Use identical placement and shared choices and resolve each
   level’s legal additions. The Fighter gains 7 max HP, Action Surge and
   Tactical Mind. Both levels win twice out of three. One gain (0) and one
   reversal (4) cancel. On the shared win (1), level 2 finishes with 3 more
   HP, spends one fewer Second Wind and uses Action Surge. The comparison
   measures the combined level change. The resource breakdown shows what
   actually changed in play.

A gain is a victory only on the second side. A reversal is a victory only on
the first. The percentage-point difference is 100 × (gains − reversals) /
paired trials. Resource changes are second minus first on **shared wins**.
HP and available slots are measured before the settlement rest. Rests,
healing and supplies are amounts used. Text omits zero use. Career means
include defeats except for closing purse, which covers only survivors.

**Reproduction and sensitivity.** Omit paths for the default career (Gold
through the Maw, the Cathedral and the Banquet). Supply paths in order to
test other itineraries or a candidate before release.
The default seeds 0, 3, 9 and 12 include the four matches noted above.
`--seeds` selects starters, `--trials` defaults to the same list.
`--qualify` fixes both lists to 0–199. Omit `--class` for all offered classes.
Use `--class cleric --kit club-and-shield --order thaumaturge` to isolate a
build or `--all-builds` for every starting kit and both Cleric orders.

- Override the final module’s declared `--route`, `--detour`, `--style`,
  `--checks`, `--casting` or `--guardian` encounter ID. The sole encounter
  with a boss is the default guardian. In the [Iron Maw comparison](../acceptance/iron-maw-balance.md) C
  takes the scree, signals before crossing the span, releases the prisoner
  and fights at the rack. An explicit `--route` without a `--detour` makes
  C use that route too. Outside Gold and the Maw, C follows the direct
  route unless given a detour. `--all-watches` changes Gold. For separate
  waypoints at each stage use `comparePreparation(steps, options)` in
  `src/compare-preparation-5e.ts`. See [campaign handoffs](#campaign-handoffs-785) below.
- Repeat `--set name=value` for game settings, e.g. `--set itemsFound=scarce`,
  `--set treasureFound=50`, `--set merchantPrices=1.5` or `--set xpRate=0.5`.
  Creation stays rolled. `--sell-crown` adds the crown to voluntary sales.
  `--stockpile` has B and C buy healing potions after the class purchase
  until the real market refuses another. With `--rogue-reserve`, a level-two
  Rogue skips the bow bundle and tries to buy one ordinary healing potion
  if missing. Keep the starting blades and resume the usual buying order
  from three. See the [campaign comparison](../acceptance/campaign-preparation.md)
  for the cost of each choice. Change one factor at a time.
- Use `npm.cmd run --silent compare -- --json` with the same arguments for
  the full report. Each stage records policies and `career` runs with the
  actual ending, fights, credited XP, levels, entering load, trades and
  purse (copper), remaining items, and runtime evidence of use.
  `equipment` lists missing career seeds with each side’s level or null.
  Each pair links its `origin` to the career and shows both trial records.
  `level` includes the character’s level-up breakdown.

Run `npm.cmd run compare -- --all-builds --qualify adventures/5e/goblin-kings-gold.json adventures/5e/iron-maw.json` for the [two-adventure
baseline](../acceptance/iron-maw-balance.md). It includes the costs of optional
routes. Compare uses and reserves as well as wins. The Rogue’s bow can
cost a second attack and unspent money helps only on a later trip.

### Campaign handoffs (#785)

Each itinerary is independent. Put module paths in the order to be played.
For a candidate before release, pass `--trophy module/item` to designate its
featured treasure, `--direct-rooms module/first,next` to steer A and B and
`--detour-rooms module/branch,next` to steer C. Repeat the flags for other
modules. Room IDs are ordered waypoints. The planner still has to reach
each one. For an itinerary that revisits a module, give each step's
`direct`, `thorough` and `trophy` to `comparePreparation` separately.

Gold and the Maw default to the crown and cap. Only B and C volunteer the
completed module's **other** unprotected treasure for sale. If the module
has no specified trophy, sell nothing there. Repeat with `--sell-trophies`
for the cost of keeping every memento. No offer creates missing treasure.
The final stage has no shopping trip after it. Inspect `career.*.runs`
for actual trades, retained treasure, carrying and `market.goal`. Prices
are quotes, and the bank and purse are in copper.

After the level-two pilot the following priorities apply at each stop.
Use only available offers the character can afford and carry. Skip armour
without training or without an AC improvement over the gear already
available. Equip improvements on the first legal turn outside combat.

- The Fighter tries plate, then chain mail, keeps the shield when using one
  weapon, and saves for plate. At five without plate try a Potion of Greater
  Healing, falling back to ordinary healing. A dual wielder keeps two weapons.
- The Rogue buys studded leather, fills in a missing dagger, returns to two
  blades after the bow experiment and tries the same healing reserve from
  four. Both martials prefer a suitable one-handed +1 melee find. Keep the
  Light property for two weapons and Finesse for the Rogue.
- The Cleric tries chain mail when trained, then a breastplate. A low
  Strength Protector accepts the speed penalty reported by the equipment
  event. Buy Guiding Bolt, preferring Spiritual Weapon from four and
  Spirit Guardians from five. The Wizard buys Magic Missile, preferring
  Scorching Ray from four and Lightning Bolt from five. Stop at the first
  held or affordable priority. Read these at the first legal combat
  opportunity. Keep the half-HP rule for a carried Cure Wounds scroll.
- C adds an ordinary healing potion when missing. With `--stockpile`, B and
  C skip the greater potion and buy ordinary healing until refused. Follow
  the normal rest, Last Stand and Pearl of Power rules. Distinguish
  attunement and items carried from actual attacks, casts, slot recovery,
  equipment changes and drinks. Reserves per starter count only what
  survivors bring home, including survivors who escaped.

**Reading sparse results.** Each actual A/B and B/C comparison keeps its
own matches and missing seeds. When an upper recommended level has no
matches for a comparison, `equipment[].projection` can try loads earned at
the minimum on otherwise identical legal upper-level sheets. It grants
no new purchases. A projection never counts as a career arrival. With
zero matched loads even at the minimum the result stays unavailable.
For a diagnostic on a single surviving pair specify its starter seed and
independent trial seeds. This does not establish a population effect.

For 200 equipment trials above level one, `review` flags the
[agreed pilot observations](../acceptance/iron-maw-balance.md). Look for
two net wins or reserves on shared victories. The examples use displayed
means of 0.35 slots saved or 0.12 fewer Second Winds. An increase in
unused town supplies is flagged separately. Check the item and value,
actual use, reversals and branch losses. These prompts never affect the
independent gate.

From the repository root in PowerShell 7 with Node 24 and dependencies
installed, this offline control takes the real Gold and Maw survivors
into the Quiet Tunnels through the fixture tests. The seed-0 Fighters
both keep the crown and cap and equip chain mail. B has 40 gp and C
95 gp after selling the bracer.

```powershell
npm.cmd test -- tests/preparation.test.mjs tests/iron-maw-detours.test.mjs
```

**Pilot regression after the level-five market (#784).** On Windows with
Node 24, seeds 0–199 and default kits reproduced all twelve Gold → Maw
career results in the [original report](../acceptance/iron-maw-balance.md).
A/B gains and reversals were 14/6 Fighter, 14/64 Rogue, 30/31 Cleric
and 80/18 Wizard. The four-class comparison after build took 86.5 s
alongside other tests, with 529 MiB peak resident memory and about
16 MB of JSON. This measures the pilot only. The later levels above were
tested on small validated fixtures, with both actual and projected pairs.

```powershell
npm.cmd run compare -- --qualify adventures/5e/goblin-kings-gold.json adventures/5e/iron-maw.json
```

For a full control sample run this separately from routine checks.

```powershell
npm.cmd run compare -- --all-builds --qualify --guardian goblin-band adventures/5e/goblin-kings-gold.json tests/fixtures/goblin-band.json
```

On this Windows host one run of all 11 builds took 41.5 s after building.
These are default-kit Band victories out of actual arrivals from 200
starters. The last columns count **distinct** matches and victory changes
over 200 controlled trials. A positive change favours the second side.

| Class | Career A | Career B | Career C | A/B matches | B − A (pp) | B/C matches | C − B (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fighter | 122/152 | 137/173 | 54/59 | 151 | 0 | 54 | +11 |
| Rogue | 151/162 | 123/193 | 60/103 | 159 | −28.5 | 102 | 0 |
| Cleric (Protector) | 73/148 | 105/177 | 3/4 | 147 | +8 | 3 | 0 |
| Wizard | 77/150 | 130/175 | 7/10 | 148 | +24.5 | 9 | 0 |

The default Rogue used the bow (2.77 shots per B career arrival), yet
A/B had 64 reversals against seven gains. Test the ranged policy against
the actual sequel before drawing conclusions. The three Cleric and nine
Wizard B/C pairs give little evidence about exploration. These numbers
describe the fixture only. No shopping or class target follows from it.

## Encounter estimate

`npm.cmd run estimate` (`src/estimate-5e.ts`) estimates a fight from bestiary
ids before it is written into a module. The fight becomes a one-room module
whose start room holds it, and the harness plays it with the gate's sampled
characters and seeds at the chosen levels, with every kit in every style. It
reports each monster's one-hit-kill chance and the caps it is over, the
survival, HP lost and rounds for each kit and style, and the gate's verdict at
each difficulty. A module with more rooms, potions or other fights will measure
differently. The estimate counts every monster as ordinary: mark a boss in the
module to exempt it from the cap. An unknown id fails as `unknown-monster`, and
an unsimulated trait as `unsimulated-trait`.

## Blind play

`npm.cmd run blind-play -- --module <id> --model <model-id> --live`
(`src/blind-play-5e.ts`) has a live model play one module as a player who has
never seen it, and keep a journal. It answers what the gate can't: whether the
story can be worked out from the screen, where the words confuse, and which
steps tell the player nothing.

- **Only when asked for.** It calls the provider, so it needs `--live` and
  `OPENAI_API_KEY`, and no test suite, gate or CI job runs it. Its tests drive
  the loop with a scripted player.
- **What the player sees.** The job as told, the room as the page shows it (its
  description, ways on, features with what examining revealed, creatures and
  items), the rooms it knows with how often it has entered each and the ways
  on it has not yet taken from it, what it carries as the page's "You carry"
  lists it, the action bar with an Examine already made marked, its last six
  steps and its own notes. The AI DM is off, so the module's own words are
  what is tested. It chooses one available action a turn.
- **Going round in circles.** After three round trips in a row between the
  same two rooms the player is told so, once; after six the run stops as
  `looping`, and the report names the rooms and the steps. Only moves count:
  examining, taking or fighting between them does not break the run.
- **The journal.** With each choice the player says what it thinks is going on,
  what it wants next and why, what puzzled it, and whether its last step told
  it anything new. At the end it is asked what was really going on, why it
  ended as it did, and what confused it most.
- **The report** is written to `.scratch/blind-play/`, or `--output`:
  `journal.md` to read, `report.json`, and `trace.json`, which
  `npm.cmd run cli -- --replay` reproduces. The journal leads with what the
  player made of it, each moment it was puzzled, and the rooms where steps
  taught it nothing.
- **A report, not a verdict.** Runs differ from one to the next. Read two or
  three before changing a module on what one says.
- **The character** is the test Fighter at `--level` (the module's lowest
  recommended level unless given), or the first character in `--library`. A
  run stops at an ending, on looping, or after `--max-actions` steps: unless
  given, 15 a room and at least 150.
