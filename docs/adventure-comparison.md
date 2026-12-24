# What did the risk buy? · Six adventures after the reworks

**Spoilers throughout.** [#695](https://github.com/barnabyg/dungeonOne/issues/695) · Game revision `707340b`, including town. For a player taking a character from the first job through the valley, which risks are worth recognising or avoiding before committing?

## Decisions for the owner, in order

1. **Protect the first character's choice at the loft.** With the clock key already in hand, killing both goblins adds at most 15 cp over cooperation, plus combat XP. The key question is what players know *before* climbing. Check whether the player recognises the paperwork clip as a reason to return. Preserve the profitable shortcut and the option of taking a desperate fight without a key.
2. **Check the duration of the Well warning.** Losing repair for this character on subsequent visits is the most lasting surprise. Test comprehension of that one sentence before changing the puzzle.
3. **Keep the free ferry repair prominent.** At current town prices no simulated saver could pay after the first adventure. All survivors could after two. Retain the proposed price for a convenience purchase. Explain the alternatives together.
4. **Watch for lost leads before adding treasure.** Prioritise Hobb's whereabouts, the Mint diagram and Hesk's door over the Delve tally. The first three can change an ending. The tally mostly adds texture. Defer further reworks until priorities are agreed.

### How to read the evidence

This is an [Adventure Quality Review](https://github.com/barnabyg/adventure-quality-review) comparison. The room references below name entries in the linked modules. Read alongside the [journal conditions](../src/journal-5e.ts), [alarm rules](rules/flags.md), [ledger](rules/characters.md) and [market](rules/gear.md). High confidence applies to explicit rules and tested branches, medium to inferred motives and likely friction. These are editorial route comparisons at default settings, fresh ledger, no prior solution, no narration and zero funds except where stated. Seeds identify reproducible probes or historical runs, not rolls made by reading a file. Earlier agent records include intermediate drafts. Missing historical fields are unknown. Tomorrow describes likely events without help. Time does not advance during examination.

The **clicker** is the named module regression under [tests](../tests), using scripted interaction on selected paths. It cannot tell us what people notice. Count story decisions as consequential forks, excluding individual tactical checks. Compare opportunities to act on clues, not a target number of discoveries. Room counts are module totals. Short and thorough paths below are examples, not estimates of popularity. Defeat and withdrawal are excluded from resolution counts.

## Bramblecote Cider House · Is the second key worth a fight?

[Design #661](https://github.com/barnabyg/dungeonOne/issues/661) · [Module](../adventures/5e/bramblecote-cider-house.json) · [Blind readings](bramblecote-narrative.md) · [Regressions](../tests/bramblecote-cider-house.test.mjs) · [Paired measurements](bramble-study.md)

17 rooms, Ressa, Vey, Snagtooth and Wick, four revelations, three decisions (approach the loft, sign, file), four victories. Level 1 Fighter, seed 138 for the journal route. The paired study varies class and seed separately.

**CRE-003 · Supported.** Yesterday Vey arranged collection before the raid, sparing the press he wants to buy. Ressa tends her son behind the hedge. Scraps, trough and chain marks explain the dog's reach. The cart track skirts it. Dace watches transport, Nib guards the ramp and Wick holds the key above the protected press. Apple cores and hay nests fit one night. Padded well runners and the stair ramp both lead to sorted freight, away from the drowned smuggler behind sill, net and grating. Tomorrow the barrels go by river and Ressa faces a cheap sale. A crash or escaping opponent can redirect the still-unmet Vey from store to river exit. Nobody teleports a second Vey there. Backtracking to the lane remains possible.

**INF-001/B1 · Major concern, medium confidence.** The six-place press run (lane, kitchen, press, stair, gallery, river) teaches organised shipment and buyer before the player can sign. Taking the seal suffices. The well approach via the dog also names Vey, but skips the ladder. The bond names the lie, warns that even uncollected payment closes the case and points to the bottler. The clicker signs in some runs and files neither case in 1,200 attempts. A deliberate player can recover the orders under the cot, return to the lane and file even after losing both witnesses. The press mark separately solves the cask puzzle for 4 gp 4 sp. The pegs solve a different problem.

Count twelve pegs, bring the seven-barrel receipt upstairs and send it **from below**. The aggrieved merchant in the hat offers testimony and his sack. Wick's final “Unpaid” lands because the chief has just secured his first honest work. Entering the loft first, even if you flee, closes that approach. Ressa's two-blade warning and the clip are fair clues, but their significance may become clear too late. The owner reported losing the plot and struggling to track recovery before the journal and completed-only goals. In the later matched reading, only the reader shown the journal could explain the cheap sale and shortfall before signing. Neither test establishes that people spot the clip. Retest by stopping at the ladder before and after collecting the receipt, then compare the well approach. If a reader already predicts a safe negotiation without naming the solution, leave the wording alone.

**REW-004/B2 · High confidence.** The [paired study](bramble-study.md) isolates the detour and an additional Vey fight. With a spare, raiding for access is redundant. The raid is still a way to seek XP, hear a surrendered Wick's sump warning or secure a missing key. Compare like for like before valuing a win.

| Default first visit, checked against #661 | What survives a successful departure |
| --- | --- |
| Skip loft | No sack or loft XP. Orders still work. A successful Ressa topic (Insight or Persuasion 12) reveals the spare, or examine the clock (Investigation 13 or Perception 14). |
| Cooperate | 40 sp from the sack if collected, no combat XP, no Wick key. Can still file independently or call witnesses. |
| Fight | Same sack, up to 6 cp and 9 cp on bodies, 50 and 25 base XP. A fleeing chief takes his purse. Wick can surrender and hand over the key through conversation while retaining his coins. A fleeing or surrendered foe yields half XP rounded down only after exchanging blows. Sparing Wick adds 25 XP. |
| Pick or force | Tools and Dexterity 13 offer quiet access. Athletics 14 risks the river route even on failure. The same chest holds 25 gp savings plus a 25 gp art object. The cup sets a story flag so town will not buy it. The savings alone fall 1 gp short of a bow with arrows. |
| Sign or file | Signing releases a separate 20 gp once and buys no safe conduct. All four resolutions share one 300 XP award. A second key adds neither another chest nor another award. |

These local amounts agree with the proposal. Do not add the entire strongroom to the value of the fight when another route has opened it. Test the first visit with and without the spare, then repeat with the chest already claimed. Prior finds cannot pay twice.

## The Abandoned Delve · Who earned the money?

[Design #686](https://github.com/barnabyg/dungeonOne/issues/686) · [Module](../adventures/5e/abandoned-delve.json) · [Blind records](acceptance/abandoned-delve.md) · [Regressions](../tests/abandoned-delve.test.mjs) · [Muster](../src/delve-5e.ts)

16 rooms, Tom, Vale, Mags and Pip, six journal conclusions, three decisions (release Vale, keep the wages, muster), four victories. Level 2 Fighter Ada, seed 0.

**CRE-003 · Supported with one gap.** Yesterday Mags cut her guide's rope. The cut end, nest, gnawed rat, receipt and stolen pouch explain Pip's predicament within earshot of help. Mags can leave by the shaft. Hedda trades behind a door near the surface. The dead recognise a badge and need no food. Boiled leather explains the living garrison's last days. The chaplain locked flesh-eating Vale in with the pay. The lamp excludes sworn guards, but muddy tracks warn that a dead explorer can still interrupt rest. The spider wraps visitors in silk. The kitchen wolf has bones but the high roof gap leaves its long-term supply unclear. Noise at the swollen door, bell or prolonged crypt fight can bring Mags from ossuary to shaft. Tomorrow Pip is stranded, the watch still serves and the money stays sealed.

**NAR-001 · Supported.** The well and shrine route to the vault works without Tom. Compare the midsummer dismissal, first-frost duty record and tagged key against the inventory before the grille. Hand Vale the key and he takes the only roll, leaving the key. The clicker cannot relieve the watch. Escaping with wages after that bargain gives An Honourable Agreement. Defeat him and leave without wages for A Debt Outstanding, or keep them for The New Castellan. For The Last Payday take the written roll separately and backtrack to the bell with all 80 gp. The lord's 10 gp garnet can stay with you. All four victories share one 600 XP award. Tom's dice-table letter earns its “Two rooms” callback at muster even if he fell. Returning Pip's pouch or paying him 2 gp echoes the larger debt.

**REW-004/D1 · Minor concern, high confidence.** The warned pair of skeletons guards 25 sp and the precise 41-month tally. Defeating both offers 100 XP, but the debt is already legible. The noisy storeroom offers a badge, potion, shield and shortsword. A badge avoids two confrontations at undisturbed posts. A second badge adds no permission. The spider's advertised mask and purse total 30 gp at full sale, enough for the bow bundle, plus evidence about Pip and potentially 200 XP. Preserve the skips. Approach the barracks with and without the badge, then skip both detours and check the roll warning and muster. If the tally changes the decision after the shrine, its value is understated here.

The direct agent predicted the unpaid watch and kept the wages. The ordinary agent defeated Vale but died resting. The investigator died fighting him. A later checkpoint reader went back for the roll and recognised the cottage. The reader without journal conclusions grasped the procedure only at the bell. The adapter volunteered conclusions and some wording changed afterwards.

## The Coldwater Weirgate · Where does the danger go?

[Design #674](https://github.com/barnabyg/dungeonOne/issues/674) · [Module](../adventures/5e/coldwater-weirgate.json) · [Blind records](acceptance/coldwater-weirgate.md) · [Regressions](../tests/coldwater-weirgate.test.mjs)

20 rooms, Fennick, Larrow, Grisk, Tikka and Hobb, five revelations, three decisions (rescue, evacuate, couple), three victories. Level 3 Fighter Ada, seed 2.

**CRE-003 · Supported.** Larrow's tolls funded Grisk, whose wedge now stops trade so thoroughly that his partner wants movement again. The split tally, desk and wedge expose the split. Fennick stands outside the toll line under truce. Stores, pump water and eel traps supply the occupants. Fish bones, claw marks and the trap drawing explain how the kobolds feed the hostage beyond the chained wolf. One fisher fits the run, baskets need the lock. Goblins feed the ogre guarding the abandoned guild box through a chute. Torn gulls warn of the bank ghoul. The stair wire, forced grate or prolonged keep fight can sound the bell over the machinery. Guards move to the loft, an unrescued Hobb to the bunks and the clan starts packing. Patrols and drowned wanderers threaten the return. Without release the seed freezes and Grisk retains control.

**AGY-001 · Supported.** Yard → office → service drain → outfall → pump → gears bypasses Hobb, Tikka and the toll gang. The gauge and hall diagram warn of drowned nests before the ordinary pin locks. Fennick's knowledge is optional. All 1,600 regression combinations missed both alternatives. Surviving clickers drained fast. Match the carved waves to desk or wedge, clear the bank screen, exploit the whistle for surrender, free the drive and carry the pin back. A blocked test returns it. Coupling there excludes evacuation and enables saving both communities in the hall. The desk and wedge remain available without witnesses. Tikka, bait and lock paddles instead save the clan at the expense of lower barns. The lock warns before commitment. Victories share 1,800 XP and 100 gp once. Killing Grisk alone earns no fee. His apology is a small comic reward for leverage.

**REW-004/W1 · Protect, high confidence.** The hatch picture, crushed armour and journal teach the trick. Pork or eels move the ogre to the spillway, opening the box with a 250 gp seal, 40 gp and Wand of Magic Missiles. Fighting adds up to 450 XP and 9 gp on the body. Bait shifts danger onto the 100 gp pearl route. Similarly the bank's 25 gp ring and 25 gp purse understate the leverage and third ending. Retest from the pump with and without eels. Check spillway occupancy and that neither ogre combat nor evacuation is needed at the bank.

**EXP-001/W2 · Minor concern, medium confidence.** Both the job-first agent (seed 0, 41 actions, deliberate fast release) and investigator (seed 40, 66 actions, saved both) missed Hobb. A targeted agent followed the notice on seed 2. Guidance changed later. The scripted browser route achieves all three goals. No blind run did. Both matched seed 40 readers postponed fitting the ordinary pin, with uncertainty over the ogre or evacuation. Recheck the yard notice before and after alarm. Does the clue follow Hobb to the bunks while the short route still makes sense without him?

## The Thornwood Lodge · The cost of believing Voss

[Design #682](https://github.com/barnabyg/dungeonOne/issues/682) · [Module](../adventures/5e/thornwood-lodge.json) · [Blind records](acceptance/thornwood-lodge.md) · [Regressions](../tests/thornwood-lodge.test.mjs)

16 rooms, Voss, Hesk, Wenna and Rusk, five revelations, three decisions (protect the family, preserve the witness, dispatch the evidence), four victories. Level 5 Fighter Ada, seed 0, 0 or 50 gp.

**CRE-003 · Supported with a gap.** Voss's portrait and personal commission sell the friendship. Yesterday's bolts outside the palisade undermine his account. Brann keeps a fire at the post while Hesk shelters above the chained bear, behind the barred lodge defences. The kitchen's hanging game, hatch and hound whistle explain how keepers move safely. The hide bypasses the yard. Wenna camps by the fold under threat. She explains the ditch wolf and Rusk feeding his dead to the ghouls. The rope bridge bypasses their undercroft, but the gaoler's protection on that stair is less clear. General noise and the portcullis bell differ. Even a failed lift signals the unmet Reaver to the mews and cuts off Wenna's deal. Without intervention the dispatch rider leaves, Hesk remains accused and Voss has time to suppress the evidence. That last outcome is inference.

**INF-001/T1 · Major potential loss, medium confidence.** Take the whistle from the hide, recover the kennel spare, feed the bear through the hatch and return the horn for 100 gp. Voss's delicate mounting is a clue, but this short job needs no verdict on murder. The level 4 four-class clicker regression (seeds 0–19) opens the box in some runs and never sends Hesk to court. A cautious investigator instead pays 40 gp to get Wenna's family out, compares seals and presents the warrant through the door. The captain can open the box without a fight. Open the mounting, then confront Voss. Silence earns 275 gp. Testimony returns 50 gp plus a +1 shortsword. All four victories share 3,800 XP. The blade's value depends on the build. The dry irony of the fragile silver works even if the player only sees what Voss does to it.

A thorough penniless player can bargain for Rusk's confession or recover evidence at Wolfstone. Hesk's death still permits filing for fraud but costs the murder witness. The seed 0 investigator chose testimony. An early commission agent died upstairs. After adding leads a fresh agent completed the job suspicious but ignorant of the killer. Both matched readers initially expected the warrant alone to work. Two later readers understood authentication. A seed 10 reader distinguished fraud from murder after the loss warning changed. Retest the solar door on seed 0 without letters and seed 10 after combat. Can someone identify the nonviolent key route before climbing and the weaker verdict before filing? Preserve the short job if so.

## Last Shift at Cinder Mint · The price of a clean name

[Design #671](https://github.com/barnabyg/dungeonOne/issues/671) · [Blind record #672](https://github.com/barnabyg/dungeonOne/issues/672) · [Module](../adventures/5e/last-shift-at-cinder-mint.json) · [Acceptance](acceptance/cinder-mint.md) · [Regressions](../tests/cinder-mint.test.mjs)

28 rooms, six principal roles, six revelations, four decisions (hearing or flight, evidence detour, release, funding), three victories. Level 5 Fighter Ada, seed 24, 0 or 225 gp. Historical agent settings beyond the synthetic fixture and seed are uncertain.

**CRE-003 · Supported.** Eleven days after the bridge fell the kitchens depend on plated pennies. Hobb exposes one, Mara reports it and Bale's substitution puts six apprentices in a cart. Workers feed them via the screened tread. The watch eats in the mess, the press masks ordinary work and the speaking pipe carries testimony. Witnesses pass the wicket while guards defend the bond. The mastiff lies behind wire, a rat eats spilled grain, a spider waits below the drain and flood wardens penned the wolf by the tanks. Forcing the brake alerts three wharf guards even on success. The crew knock still works. Tomorrow the cart leaves, Orrel plans a fourth run through brokers and the merchant wants tested silver before Crown aid arrives.

**AGY-001 · Supported.** Hobb's bread joke becomes evidence when the certified order and wax strike connect his penny to Orrel. Even without Orrel and Kit the hearing conveys five votes for flight, one for a clean name and the threat to tomorrow's bread. Summoning witnesses stands Ward down. Free filing clears the six and closes the bakery. Detour back to the Delivery Yard with the order before filing. The account explains the brokers and two-day gap. Signing requires 150 gp on arrival and in hand. Hobb's breakfast repays the sacrifice in the story. Two Sample Lock guards protect 65 gp and a 250 gp chain, neither needed for proof nor able to qualify a poor entrant. The safe sealing stand offers 20 gp against 25 gp behind the mastiff. These finds can stack.

For flight take the diagram, use the quiet crank and selector, then bring Penn's docket to the cell pin. Kit leaves her apron, the kitchens gain a day and six warrants remain. Either approach can claim the wand. Lowering the gangway alone allows a selfish exit. Indiscriminate play risks releasing animals and raising the alarm. Even funded clickers across four classes and seeds 0–49 cannot sign accidentally.

**PAC-001/M1 · Minor concern, medium confidence.** Two agents read the diagram without taking it. One left with the wand at an imposed 60-action limit. Another reported 22 extra moves but sailed without combat in 88 actions. A thorough agent paid and recalled the loaf in 76 actions. Two fixed direct-route readers suspected the food motive but missed the duration. The owner's forgettable, disconnected Mint predates this story. Test the revised pickup prompt by skipping the copy, failing the selector where possible and following its direction back. Compare immediate pickup, repeated moves and wharf exposure. Confirm lowering the gangway still leaves the prisoners locked without a docket.

## The Well of the Hollow Moon · Can I put it back?

[Design #690](https://github.com/barnabyg/dungeonOne/issues/690) · [Module](../adventures/5e/well-of-the-hollow-moon.json) · [Blind records](acceptance/hollow-moon.md) · [Regressions](../tests/hollow-moon.test.mjs) · [Return logic](../src/hollow-moon-5e.ts)

28 rooms, four principal interests, six core revelations plus spare and settlement notes, four choices (spend the pin, remove the moon, file, relocate), four victories. Level 5 Fighter Ada, seed 24, 0 or 1,040 gp. Historical agent sheets and settings incompletely recorded.

**CRE-003 · Supported with gaps.** The Fenners finish their numbered home below an old flood stain. Harcourt needs another sale to escape creditors. Pike alters the survey and a hired man files through the pin. Hester's shuttered post has stairs above the signalling silk. Pike explains using Blind Spout and the spool. A screen and stile separate him from web and wolves. Fly husks and taut threads explain the curtain hunter. The filter catches prey and a purse. Rising water drives the pack above the ford's trapped chest and saddlebag. A cleft, deer and bones explain the owlbear by the buried cabinet. Long-term prey for deep spiders and Pike's provisions remain uncertain. No general alarm summons beasts. The lure moves one hunter. The repaired bell alerts Hester, bars lower approaches and opens two stairs. Without help tomorrow the crest is days away, the warning still broken and cottages exposed.

**REW-004 · Supported.** A job-first player sees the model, Hester's threshold and Harcourt's order even without questioning anyone. Take the moon and leave by Blind Overflow for 100 gp, the find and no ending XP. Clickers risk spending the only spare or taking the moon. Four classes across seeds 0–39 never mend. Instead wind the lure, take the dry shelf and high rib, rest in Stillwater Cell and save the float. The cutaway solves the pivot without a roll. The nest fight offers a 250 gp chart while the hatch avoids the owlbear without consuming the pin if opened at the pivot. Three ford wolves guard 190 gp, while the rib offers possible jasper and legal evidence.

Mend and leave at the fissure for evacuation alone. Or return with Pike's testimony or the rubbing checked against socket or post. File the charter for free to secure the hillside. Silence earns 200 gp instead, sharing the commission's one-time payment. Filing plus plans and 1,000 gp saves the street and earns the river-bedroom punchline. All repair outcomes share 700 XP once.

**INF-001/H1 · Major potential consequence, medium confidence.** The stone cup says taking the moon rules out repair. The ledger also blocks repair on later expeditions after settled removal. The empty cup explains that on return. No blind agent tested this. Compare today's text against one sentence specifying permanence for this character. Ask for a prediction before pickup, depart with it and revisit. Check the empty cup, unavailable repair and absent repeat payment. Separately inspect without taking, mend and leave by the fissure. Keep the legal and housing solutions undisclosed.

The penniless agent hoped raising the moon counted as delivery, missed the title and predicted lost homes in 57 actions. Two funded agents relocated, one at full health and one at 39/44 HP. Both matched readers recognised the hatch cost. Only the journal reader explained sabotage, rights and urgency at the dial. Neither knew whether leaving closed hiring. The contract now tells them to hire before leaving.

## Follow-up · Which leads survived the journey?

Seven independent blind agents read short extracts from the engine's
player view. They saw the job, room, features, exits, inventory and
selected actions. They predicted a route before seeing the next
checkpoint. These readings test interpretation when the text is in
front of the player. They cannot establish what people remember or enjoy.

### Coldwater · EXP-001/W2

The original reader kept following the kennel notice after hearing
that an alarm had sounded. The extract omitted the momentary order to
move prisoners and the standing alarm banner. It tests returning to
the yard after missing the order. A fresh reader saw the revised board
and alarm banner, followed Hobb through the kennel to the Bunk Room
and stopped searching after rescue. Both readers kept the office as
their first lead for the crank.

We varied the bell and rescue flags at the same seed 40 yard visit.
The regression also reaches the yard after a real Toll Hall alarm.
The rescue takes priority if the bell rings later. The sluice clue
and the short route through the office remain available.

Use the [Coldwater launch command](acceptance/coldwater-weirgate.md)
with seed 392. Attack in the Toll Hall and keep fighting until the bell
rings. Go to Barge Yard. Check the Lock Gates for the new destination.
On the seed 2 rescue route, return to the yard after freeing Hobb and
check that the notice confirms he is safe.

### Cinder Mint · PAC-001/M1

Keep the existing wording. The reader took the brass copy immediately
and identified the return to Coal Scales when shown Ash Lock without it.
The second view described a missed check in the prompt. The engine test
separately fails Investigation on seed 4 with the level 5 test Fighter.
Taking the copy immediately took 30 actions through departure. Missing
it took 54, including peaceful passage in Watch Mess, the check and 22
extra moves. Both runs used the crank, set the selector, brought Penn’s
docket to the cell pin and signalled the crew under alarm. Both rescued
all six without combat. Lowering the gangway alone still leaves them
locked in. See the [barge route](acceptance/cinder-mint.md).

### Thornwood · INF-001/T1

Two readers separately approached without letters on seed 0. Both
planned to speak through the door and look under Bramble’s straw if
necessary. Neither assumed the warrant would suffice. Keep that choice.
After the seed 10 fight the original reader noticed the dead captain
still threatened the stair. The revised reader understood the witness
was lost and looked for the papers. The threat now follows the encounter.

Two other readers saw the seed 10 filing choice with authenticated
papers and the opened horn. The original reader was unsure whether
filing would prove murder. The revised reader predicted a timber fraud
case with the killing still disputed. The [Lodge walkthrough](acceptance/thornwood-lodge.md)
covers both the escort and the seed 10 fight. Check the stair after
either outcome, then read the filing consequence before committing.

## ECO-001 · What the money buys in town

[Earlier prototype](town-economy.md) · [Reproduction script](../scripts/town-study.mjs). The original saver converted all held valuables. The live market excludes flag-setting property. Reproduce from the repository root with dependencies installed, Node 24 and PowerShell 7.

```powershell
npm.cmd run build && node scripts/town-study.mjs --town-saver
```

One JSON line per class. Count runs reaching each step, divide entry copper by 100. Four median default builds, seeds 0–19 each, level 1 with 0 gp, cautious, same seed reused per expedition, automatic level choices. Before departure sell eligible valuables and spare ordinary duplicates through actual town quotes, retain one copy and buy nothing. Each row conditions on reaching that departure. No discretionary shopping, ferry payments or story funding. Running without the switch retains the earlier experiment.

| Next departure | Arrive / 80 | Spendable gp range | Could pay |
| --- | ---: | ---: | --- |
| Delve | 79 | 32.59–61.99 | 79 could buy a bow bundle, 44 a chain shirt, 0 a charter |
| Weirgate | 75 | 145.39–177.29 | 75 could buy a charter |
| Lodge | 72 | 557.89–658.69 | 72 could pay Wenna |
| Mint | 72 | 892.89–1,090.69 | 72 could fund grain |
| Well | 72 | 1,352.89–1,550.69 | 72 could relocate the street |

Each count tests one threshold independently. The old 44 first-trip charter candidates disappear with the new sale rules. At 75 gp a charter would consume about half the lowest second-trip purse. A penniless character still needs an equally permanent free route even with exhausted finds. At the other end, subtracting 150 and 75 from the lowest Well entry leaves 1,127.89 gp. That is budget arithmetic, not a career replay with different endings. At half treasure the earlier upgrader scenario had zero of 72 able to fund relocation at entry. Keep free filing and evacuation valuable.

## Limits and next measurement

**ENG-001 / REP-001 · Unknown for people.** A recalled loaf, a cottage and a solved drive are evidence of agent comprehension. Repeated diagram travel is a possible source of boredom. A shifted ogre and a paid witness are reasons to try another route. None establish joy, tedium, fairness or willingness to replay. Keep the [balance gate](rules/balance-gate.md) independent. Neither study changes a verdict.

**Recommend a small read-only export if this comparison repeats.** Extend the [Mint review export](acceptance/cinder-mint.md) across modules. Key each run by revision, module, class, level, settings, ledger, policy and seed. Join map edges, alarm moves, encounter state, available interactions, clues actually projected before commitment, consumed resources and settlement deltas by action index. Separate hidden conditions from the player transcript. The [harness](rules/balance-harness.md) cannot substitute for testing a negotiation before a route closes, stealth on a return leg, understanding a visible button or choosing to reopen the journal. Pair those branches separately before treating a skipped battle as free. Start with the loft and alarmed river exit as reference cases. No new score or automatic balancing rule.
