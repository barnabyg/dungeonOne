# The Iron Maw

**Approved design for [#752](https://github.com/barnabyg/dungeonOne/issues/752)** ·
[Campaign](https://github.com/barnabyg/dungeonOne/issues/741) ·
[Connected playtest](https://github.com/barnabyg/dungeonOne/issues/759)

This is a design for one level-two adventurer. The owner approved stages
1–4 in sequence and then amended the guardian after the isolated trials
below. At stage 5 the owner approved the checked map and numbers for
implementation. The [qualification report](acceptance/iron-maw-balance.md)
records the later owner-approved amendment for #764. Keep two Potions of
Healing on the marked descent and add one each beside the optional bell
pull and old cuff. The gate now passes Hard. The initial estimates below
are preserved for comparison.

## What the owner approved

1. **Legend.** Of The Iron Maw, The Queen’s Orchard and The Unfinished
   Race the owner chose The Iron Maw. Keep the approved words here as the
   record of the original choice.

   > From the road you can see the wolf fortress’s single gold fang. It’s
   > hollow, and every ransom ever paid at the jaws went straight into it.
   > Follow the chain down the wolf’s throat, beat the Bugbear Warrior who
   > keeps the gaol, and come home with the gold cap small enough to fit in
   > your fist.

2. **Descent.** Follow the chain from the band, through the catches and down
   beneath the span. Four detours offer the scout’s purse and arrows, the
   signal rope and return ladder, a prisoner’s help, and the guarded rack.
   Rest and leave on either depth.
3. **Obstacles.** Keep the independent catches, right-first slip, warned
   bell, free trough, traps, rescue that always works at a risk and four
   illustrated discoveries. Flight leaves a way back.
4. **Guardian and rewards.** A lone gaoler, hammer blows and a spare chain
   to drop. Search the belt and hollow separately. Reaching the hollow
   earns victory on departure. Keep the trophy and still afford a useful
   purchase.

**Approved amendment.** Replace the lone Bugbear Warrior with a Bandit
gaoler and a Wolf. Put two Potions of Healing on the direct descent. Hang
the gaoler’s belt on a peg so a fleeing foe cannot take its silver. Use
this revised last sentence in the legend.

> Follow the chain down the wolf’s throat, beat the Bandit gaoler and his
> Wolf, and come home with the gold cap small enough to fit in your fist.

The job is to defeat the gaoler’s watch, reach the hollow fang and get
out alive. The cap is a prize the player can leave behind. No conversation,
side trip, purchase or earlier trophy unlocks this expedition.

## Every bag had a name

The [room review](https://github.com/barnabyg/dungeonOne/issues/818)
led to [#826](https://github.com/barnabyg/dungeonOne/issues/826).
Follow the chain to steal a gold tooth and find a gaoler charging
families twice. The toll notice explains how to support their claim.
The jaw casting, covered trough and tooth mounting trace the money.
The wet tally, prisoner and gaoler’s belt independently expose the fraud.
The tally always shows a second demand pinned to a paid receipt.
An optional DC 10 Investigation or Perception check identifies the Vales.
The prisoner stitched their name on a bag. Both rescue outcomes give
her directions and let her reach daylight through the overflow.

At the fang, ignore the bags for **Out of the jaws**. Examine them to
copy the list and depart with **Every bag had a name**. Taking the ransom
overrides that outcome with **The price of the fang**. The warning appears
before taking the coins. Leaving them costs 74 gp on a fresh visit.
The cap stays independent and the first victory pays 600 XP across
all three outcomes. A later list only supports claims on remaining funds.

The old stair repeated the opened gate. The descent now connects the
catches and Span Head directly. The raw count of rooms without features,
creatures or encounters fell from eight of twenty to five of nineteen.
Upper Shelter and Daylight Overflow serve rest and departure. Keep the
three quiet lookouts so players can turn back before the slide, inspect
the gallery boards or check for the patrol from the far landing.

## Walk the checked map

[Layout sketch](iron-maw.sketch.json) · [Rendered map](images/iron-maw.svg)

Run this from the repository root with Node 24 and dependencies installed.

```powershell
npm.cmd run map -- docs/iron-maw.sketch.json
```

The sketch passed with 19 rooms, 21 passages, no layout errors and no
warnings. The two floors are also the two regions of a long module.

```text
Floor 0
      0   1   2   3   4   5
  0          [D]-[E]
              |   |
  1  [A]-[B]-[C]-[F]

Floor -1
      0   1   2   3   4   5
  0          [L]
                \
  1          [S] [K]-[G]
            /         | \
  2      [R]         [H] [I]
            \         | /
  3          [P]-[M]-[J]
              |   | \
  4          [Q] [N] [O]
```

The gated stairs descend from F to G. The signal at L releases a sloping ladder
back up to B. S sits directly under C. The same band has
three notches in the road view, under the jaw and inside the fang.

**The Jaws**, A–F, uses the ruin backdrop. **The Throat**, G–S, uses
the culvert backdrop with the gaol and fang in stone halls. These are
all the features. Other sights belong in room and passage descriptions.
Use encounter presence for sounds and sights of live opponents.

| Room | Landmark and way forward | Features, tags and contents |
| --- | --- | --- |
| A Ransom Road | Start and exit. A gold tip over a three-notched band marks the lower jaw. Follow the chain into B. | Toll notice · clue |
| B Upper Shelter | Long rest. The chain leads to C. A ladder socket marks the return from L. | None |
| C Iron Band | The chain runs towards F. White flights beside a gnawed boot point uphill to D. | Jaw casting · clue, handout |
| D Scree Lip | Turn back to C before the stones shift underfoot. A growl comes from E. | None |
| E Scout’s Ledge | Mastiff at the pack. Stone steps lead to F. | Scout’s pack · reward, purse and arrows |
| F Opposing Catches | The chain goes through a barred throat towards G. Steps lead back to E. | Throat winch · lever and risk, paired catches |
| G Span Head | Boots on the span H. The returning chain ducks under a loose cover towards I. Sound boards lead to K. | Guard’s slit sketch · clue, handout |
| H Guard Span | Cross the deck to J, or turn back to G. A brass pay chest is visible from the ends. | Watch pay chest · reward, silver |
| I Chain Trough | Lift the loose cover as part of moving from either end. Crawl to J or G without a roll. | Snagged tally · clue, optional name check |
| J Chain Landing | Both routes meet. The chain turns along the drain to M. | None |
| K Cracked Gallery | From sound boards see a signal rope and the ladder latch beyond rotten boards. Turn back to G. | None |
| L Signal Rope | The pull releases the return ladder to B. The boards lead back to K. | Bell pull · lever, clue and reward, diversion, ladder and healing |
| M Dry Cistern | Long rest. Daylight spills through N. The taut chain leads to P. A drain carries tapping from O. | Medic’s tin · reward, healing |
| N Daylight Overflow | Exit or return to M. | None |
| O Prison Bars | A prisoner taps beside a shield mark. Return to M. | Filed shackle · clue and reward, handout and healing. Spring pin · risk and lever, releases prisoner |
| P Last Bend | Hammer blows and a low growl ahead in R. Steel glints and a scimitar scrapes behind the grille at Q. | Guard’s dressing case · reward, healing |
| Q Weapons Rack | A Bandit guards the seized gear. Retreat to P. | Rack · reward, weapons. Seizure box · reward, valuables. Rim scores · clue and reward, hidden shield |
| R Gaoler’s Post | The last link disappears into S. Pull back to P. | Spare chain · lever and risk, combat action. Belt on peg · clue and reward, silver |
| S Hollow Fang | Return through R. A narrow channel widens above the last link. | Tooth mounting · clue, handout. Ransom bags · clue and reward, cash. Drawrod · clue and reward, gold cap |

### Route checks

- **Direct.** A–B–C–F–G–I–J–M–P–R–S, then S–R–P–M–N.
  The catches are an open-to-everyone puzzle. The trough is an open
  passage. The spare chain in R is optional. Any class can use the
  approach with every check failed, every detour removed and no
  training or supplies. Winning R is the stated combat objective.
  There is no promise of survival without preparation.
- **Scree.** C–D–E–F. The slide is optional. From F, climb the steps
  to E and return the same way to avoid the slide entirely. The dog
  must be dealt with to search. Sneaking through earns no pack.
- **Gallery.** G–K–L–K–G. The first right slip at F may put a Bandit
  at L. Sound the far watch before encountering the patrol and take
  G–H–J to collect pay. L–B also opens a retreat loop via C–F–G.
  Instead, cross H by fighting (might) or sneaking (skill), or take
  I (open). Sneaking exposes the patrol to you and fixes it in place.
  Return through I to avoid meeting it again. An unseen character
  cannot search the chest while a fight is unresolved.
- **Prisoner and rack.** M–O–M for the rescue, P–Q–P for the gear.
  Either stands alone. After an unsuccessful search, backtrack
  Q–P–M–O–M–P–Q to act on the directions. No repeated damage or
  second fight after winning Q.
- **Harness.** Require a sure plan to visit S and leave. Confirm the
  fewest-fights plan uses I. Declare the trough route through F, G,
  I, M, P and R, and a gallery route through G, K, L, G, I, M and P.
  The harness examines the pull and uses the toggle automatically. Mark H avoidable in
  the sweep because a fresh patrol is a serious optional fight.
  Measure H separately before and after the signal, including a
  late signal. Judge the other rooms in their regional sweeps.
  Run a separate thorough itinerary via E, L, the vacated H, O and Q.
  Test a premature winch attempt separately because the harness
  solves it on the first test.

## Controls, mistakes and recovery

**F.** Facing the throat, a chain pulls the left iron block upwards. A
weight hangs beneath the right. Each projecting ear has a pin slot above
and below it. The top of the left ear and underside of the right shine
from wear. The right takes the strain first. A bell tongue sits below it.
Before any attempt, say that a falling right block will ring for the
gallery guard. Keep these marks and that warning at the winch even if
C was skipped. Moving a pin costs nothing.

Use two bounded controls with positions **below the ear** (0) and
**above the ear** (1). Give each its own Raise and Lower labels naming
the side. The shortest solution from (0,1) is **Lower right pin**,
**Raise left pin**, **Test the winch**. The first two can be reversed.

| Left, right | Feedback on Test | Recovery |
| --- | --- | --- |
| Below, above (start) | The right block slips first and scores downwards. | Lower right, raise left. |
| Above, above | The same right slip. | Lower right. |
| Below, below | The right holds. The left scrapes upwards. | Raise left. |
| Above, below | Both pins bear the load. The gate rises. | F–G stays safe both ways. Controls retire. |

On either right slip the first test alone rings the bell and calls the
guard. Subsequent slips show the scrape feedback without summoning
anyone else. Failures keep both settings through travel and restart.
The engine offers one distinguished wrong position, so use **right
above** as the disturbance. All remaining wrong attempts have exactly
one possible explanation. This avoids a new mechanism or a timer.

**D–E and K–L.** Warn at both ends before the move. The scree slide
costs 1d4 bludgeoning, the collapsing boards 1d4 piercing from nails.
For each, Search uses Perception or Investigation DC 10. Disarm once
with Dexterity, bare handed or using thieves’ tools, DC 10. A failed
disarm leaves the hazard armed and the choice to withdraw. Crossing
springs it once, Dexterity save DC 10 for half damage rounded down.
Show loose stone at D and rotten boards at K even if Search fails.
Return over a sprung hazard is safe. Neither trap guards the main route.

**L.** Put the knot and the far-watch warning together. Use a free local
tool, a wooden toggle at L, on the bell pull. Name the effect before
the player commits. This gives a deliberate action separate from
Examine. It works once and also releases the ladder. An unmet H guard
withdraws. Use current encounter presence to report boots at G and J.
Do not claim a guard moved after a fight, sneak or flight.

**O and Q.** Warn that examining the live spring pin attempts the rescue.
Offer Investigation or Dexterity DC 11, with advantage for discovering
the filed shackle. Both bands release the prisoner. Failure also deals
1d4 slashing damage. The prisoner leaves the same directions either way.
At the rim scores in Q show the directions after rescue and use
`noRollWhen` on the release flag, including after an earlier miss.
Otherwise Investigation or Perception DC 12 reveals the shield.
A Scarce game may have no shield, so the directions identify the
hiding place without promising its contents. The old shackle remains
available after the rescue.

**Flags and uses.** No jam, puzzle attempt, trap or encounter closes a
passage. None of these flags carries over to another expedition.

| Flag | Set by | Consumers |
| --- | --- | --- |
| `gate-held` | Success at F | F–G `openWhen` |
| `bell-struck` | First failed test with right above at F | L Bandit `presentWhile` and F winch `changed` showing the lasting score |
| `ladder-down` | Use the L toggle on the pull | L–B `openWhen`, H patrol `presentUntil`, pull `changed` |
| `freed` | O spring pin, every band | Prisoner `presentUntil`, empty cuff and Q directions via `changed`, Q search `noRollWhen` |
| `gaoler-beaten` | Encounter R `won` only | R–S `openWhen` |
| `fang-reached` | First entry to S | Default victory `onEscapeWhen` |
| `names-copied` | Examine the bags at S | Families’ claim on departure |
| `ransom-taken` | Take the ransom at S | Takes priority over the names on departure |

Keep the toggle in plain sight, local, weightless and free. It is the
sole item use. The prisoner can speak before release but grants nothing
by conversation. Show tapping and the shield gesture through the
prisoner or changing feature, never permanent room prose. The
directions scratched by the rack can be shown by its changed description
even if the shield has already been taken. No alarm, wandering fight,
hidden ending or new engine rule is needed.

### Illustrated Examine discoveries

Each named feature gives one discovery on free Examine. Use original
static art. These descriptions specify the picture and its text
equivalent, with all lettering quoted verbatim. Leave each inference
for the player. Journal recall, restart and text alone must preserve it.

| Room and feature | Composition and equivalent words | Inference and fallback | Keep out |
| --- | --- | --- | --- |
| C · Jaw casting | Face into the throat. Two projecting ears each have a slot above and below. A chain rises over the left pulley. The left ear’s upper face shines. A weight hangs below the right ear, whose lower face shines. A bell tongue sits below the right block. “RIGHT TAKES FIRST STRAIN.” | Which way would each block slip? F repeats orientation, wear, order and warning. | Pins, solution, recent damage |
| G · Guard’s slit sketch | From the approach, a slit looks along the deck towards the far door. A covered trough runs beneath. A rope crosses overhead from the right-hand gallery and runs down the left side to a distant watch bell. “ON THE LONG PEAL, REPORT TO FAR WATCH.” | What can the watch see and what draws it away? Show the cover at G and J and trace the rope from K. | Actual guards, signal state, opened ladder |
| O · Filed shackle | Viewed from the corridor, an old shackle hangs outside the bars, hinge left, pin right. A flat is filed underneath the pin. A crescent scar crosses the iron above the spring. No lettering. | Which way does the pin kick? The live pin carries its own warning. | Prisoner, live cuff, shield location |
| S · Tooth mounting | An upright maker’s section repeats the three-notched band from A and C. A narrow slot below the cap slopes into a broad cavity at the end of the chain. “RANSOMS.” | Why cast it hollow? Repeat slot and notches on the real mounting. | Actual finds, bell stamp inside the cap, drawrod state |

### Flight and departure

Flee on your turn through an open passage. Each capable enemy normally
gets an attack first, unless Disengage or settings prevent it. Death
before reaching the exit is defeat. No pursuit. Living opponents keep
their wounds on return. Fallen or fled opponents stay gone and a spent
chain stays spent. Flee from E towards F or D, L towards K, H towards G
or J, Q or R towards P. Warn of any unsprung trap on the way. Rest at B
or M within regional limits. Leave at A or N by choice, even after
flight. A ladder user can get back to B and the road. Rest never calls
a new foe here.

Winning at R reveals the passage to S. No reaction, key, room action
alone, player flight or sneak can substitute for winning. Driving off a
survivor through morale counts as part of that win. Search the belt on
its peg. In S, open the bags beneath the slot and lower the gold cap
on its drawrod, independently, without checks. Show the bell inside the
cap as a hint of the Cathedral. It grants no access. Walk back
S–R–P–M–N without another fight. Departing after S wins even if you
took nothing. Leaving earlier previews escape with or without loot.
Defeat and abandonment retain no expedition finds. On a repeat trip
recover missed finds but never repeat a credited award or find.

## Fights and estimates

From the repository root after installation run

```powershell
npm.cmd run estimate -- --levels 2 bandit wolf
```

Substitute the IDs below, one row at a time. Estimates use the compiled
`scripts/estimate-5e.mjs` behind that command. Each is a fresh level-two
fight over seeds 0–199. Survival is the weakest kit of the cautious
5th-percentile Fighter. HP lost and rounds are means for that kit.
One hit is the best 95th-percentile Fighter’s chance to kill that foe
from full HP with one attack. No supplies, approach or room actions.

| Site and bestiary IDs | AC / HP | Attack | XP | Survival | HP lost / rounds | One hit |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| E `mastiff` | 12 / 5 | Bite +3, 1d6+1 piercing, knockdown | 25 | 100% | 2.6 / 1.3 (mace) | 75% |
| H `hobgoblin-warrior` | 18 / 11 | Longsword +3, 2d10+1 slashing | 100 | 48.5% | 16.1 / 2.5 | 2.9% |
| L conditional, Q always, each `bandit` | 12 / 11 | Scimitar +3, 1d6+1 slashing | 25 each | 100% | 4.0 / 2.0 (mace) | 2.9% |
| R `bandit` then `wolf` together | Both 12 / 11 | Scimitar as above, Bite +4, 1d6+2 piercing, Pack Tactics and knockdown | 75 | 70% | 17.0 / 3.8 | 2.9% each |
| Superseded R `bugbear-warrior` | 14 / 33 | Light Hammer +4, 3d4+2 bludgeoning | 200 | 21% | 24.0 / 4.1 | 0% |

Use the existing bestiary's Mastiff and Wolf knockdowns (Strength
save DC 11). The H patrol has no ally to trigger Pack Tactics. On the
approach to H, show the armoured guard’s two-handed grip and the
unwatched cover before the player commits. The patrol alone is much
more dangerous than the other side fights. No bypass XP or peaceful
awards. The gaoler alone is marked `boss`. The Mastiff exceeds Hard’s
30% one-hit cap, one of five ordinary enemies in the Fighter estimates.
Check all classes, gear and control before qualification.

### Why the gaoler changed

An isolated test used `encounterModule` at level 2, marking the first
opponent as boss. Add one safe starting room connected directly to
the arena, put the listed Potions of Healing in a free Examine cache
and validate this test arena. Run `gateModule` at defaults, seeds 0–199.
These are raw percentages for the weakest kit per class, in cautious
play without the chain. The arena contains no Maw module content.
A healing find weighs ½ lb. No purchases enter the baseline.

| Fight | Potions offered | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bugbear Warrior | 0 | 21 | 30.5 | 25.5 | 12.5 |
| Bugbear Warrior | 2 | 40 | 63.5 | 38.5 | 21 |
| Bugbear Warrior with chain shirt, shield and shortsword also offered | 6 | 53 | 70.5 | 49.5 | 30 |
| Goblin Boss | 2 | 89 | 94.5 | 87 | 63 |
| Bandit and Mastiff | 0 | 95.5 | 85.5 | 90 | 80 |
| Bandit and Wolf | 0 | 70 | 47.5 | 50.5 | 68.5 |
| Bandit and Wolf | 1 | 84 | 63 | 58.5 | 73.5 |
| **Bandit and Wolf** | **2** | **86** | **76.5** | **74** | **78** |

The owner chose the harder canine pair. The Wolf rewards breaking up
Pack Tactics, and the Bandit can still be the gaoler making the hammer
blows. The lone Goblin Boss was an alternative that preserved the size
of the fight but repeated a goblin guardian after Gold. Even giving the
Bugbear Warrior’s opponent the spare chain failed to rescue the match.
With two potions and the Investigation-first 2d6/1d4 trial, raw use-room
rates were 54%, 58.5%, 28% and 28.5% respectively.

**Target Hard, provisional.** The [gate](rules/balance-gate.md) credits
2 points. The house design margin needs at least 78% credited on Hard
for Fighter and Rogue. With two potions the isolated figures are 88%
and 78.5%. The weakest Rogue clears that margin by **one seed**. Its
default kit survived 89.5%, the shortsword-only kit 76.5%. The Cleric
and Wizard are advisory at level 2. Two is the minimum tested supply
that meets the margin for both judged classes. Keep both finds
unchecked on the direct route after the span. A missed tin, Scarce
removal, previous damage, an earlier drink, a different random draw
or a sweep can erase that margin. The arena cannot certify the module.
Do not assume a third potion, purchased equipment or an optional fight
to make it pass.

### Drop the spare chain

From P, show hammer blows on the final link, a wolf under the bench,
a bent pin and a fan of dents beneath a spare loop. At R the gaoler
sets down the riveting hammer and draws a scimitar. No lurking or
reinforcements. The player can use normal weapons, spells, Action
Surge, Hide or Divine Spark as available. If the chain is used it
costs an action against one opponent, once per adventure even after
flight. Offer Athletics or Investigation DC 10. On success deal 2d6
bludgeoning and knock the target prone for one turn. A glancing
failure deals 1d6 bludgeoning only. No automatic removal. The target
attacks at disadvantage when getting up. Do not promise advantage
on a later attack after it stands.

The same arena with both potions gave the following weakest-kit rates.
`use-room` takes the first listed approach when able and targets the
enemy with most HP, first listed on a tie. The two runs swap approach
order. These are aggregate results across initiative rolls.

| Policy | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Cautious, no chain | 86% | 76.5% | 74% | 78% |
| Athletics first | 95% | 74% | 80% | 77.5% |
| Investigation first | 91.5% | 73.5% | 78.5% | 80.5% |

Keep the chain as an option. The Rogue often does better attacking.
In the connected test compare targets, first actor, depleted casters,
successful and failed checks, remaining HP and uses, and return after
flight. If the action routinely wastes a turn or dominates ordinary
attacks, bring a revision to review. No judged run relies on it.

### XP

Award **600 XP** once on successful departure at defaults. Gold’s
300 XP floor plus that award reaches 900 XP, level 3, without any
encounter credit. The direct win adds up to 75 encounter XP. All
fights together offer at most 25 + 100 + 25 + 25 + 75 = 250 XP.
The maximum total award is 850 XP. Starting at 899 gives at most
1,749, below level 4 and safely inside the long-module ceiling. A
fleeing monster can lower the award. Escape grants eligible encounter
XP and no ending XP. Use stable new item, encounter and award IDs
under `iron-maw` and verify ledger credit on repeat visits.

## What comes home

At maximum level 2 a long module has a 200 gp budget. Place **180 gp**
(90%), including exactly two catalogue art objects, the limit. Hide
all valuables in the features below, never on an opponent. The first
cash is behind the dog, watch or gaoler or earned by distracting the
watch. The four healing finds are supplies, outside the monetary budget.
No first-room or exit loot, additional rolled loot or permanent magic.

| Route and feature | Default contents | Value | Outside budget |
| --- | --- | ---: | --- |
| Direct M medic’s tin | Unchecked | — | Potion of Healing |
| Direct P dressing case | Unchecked | — | Potion of Healing |
| Direct R belt on peg | 10 sp | 1 gp | — |
| Direct S ransom bags | 340 sp and 40 gp | 74 gp | — |
| Direct S drawrod | Gold tooth cap, `art-25gp` | 25 gp | — |
| Optional E pack | 150 sp | 15 gp | 20 arrows |
| Optional L bell pull | Unchecked, behind the signal notice | — | Potion of Healing |
| Optional O filed shackle | Unchecked, beside the old cuff | — | Potion of Healing |
| Optional H pay chest | 350 sp | 35 gp | — |
| Optional Q seizure box | 50 sp and engraved silver bracer, `art-25gp` | 30 gp | — |
| Optional Q rack and rim scores | Unchecked weapons, checked shield | — | Dagger, shortbow, shield |

All finds are common. Give each find its own stable ID. Keep both art
objects free of story flags. The direct cash total is 75 gp with the
cap kept, 100 gp sold. The extra 80 gp includes the bracer’s voluntary
sale. No hero has to sell it or the cap. At defaults taking all the
money, selling the bracer and keeping the cap gives 155 gp. Carry the
actual arrows, gear, gold and art out to receive them. A found potion
lasts this expedition only. Reserves bought in town survive a live return.

### Three arrivals from Gold

Use the [Gold handoff](goblin-kings-gold.md#finds-and-purchases) at
defaults with the crown kept. Start with the default kit and settle
the same level choices in all profiles. Sell the horn and turquoise
for 50 gp total including cash, then realise 25 gp more from Gold’s
side finds for C. These are planned transactions, not observed arrivals.

| Profile | Fighter | Rogue | Cleric | Wizard |
| --- | --- | --- | --- | --- |
| A · Starting kit | Mace | Shortsword and dagger | Mace and shield | Quarterstaff and stowed dagger |
| B · Direct shopper | Buy shield for 10, keep 40 | Buy shortbow and 20 arrows for 26, keep 24 | Buy Cure Wounds scroll for 50, keep 0 | Buy Magic Missile scroll for 50, keep 0 |
| C · Thorough | B plus town healing potion for 50, keep 15 | B and reserve 49 | B and reserve 25 | B and reserve 25 |

A spends nothing. Track actual money but do not use optional equipment
or consumables. In B and C equip the shield beside the mace and open
with the bow before switching to finesse melee. Cast Cure Wounds when
wounded or Magic Missile when slots run low. Credit a use only on
evidence. For C record whether the reserve potion mattered. For other
classes B and C may differ only in savings on entry. Do not claim
a combat advantage from idle savings. Track the first extra purchase
they enable. Treat any optional equipment kept from Gold as additional load.

Compare equal-level, matched arrivals on one route and policy, including
the same rules for new finds. Report this separately from the gate
and the full careers. Also compare level 1 and level 2 on the same
fight with shared legal equipment. In full careers count deaths per
original starter and per arrival. C risks the side routes and their
costs. Report actual trades, gear use, resources, deaths on detours,
victories, early escapes, missing pairs, gains and reversals. Follow
[#758](https://github.com/barnabyg/dungeonOne/issues/758).

### Four class budgets for the next expedition

Use the campaign’s proposed level-three market at default prices.
The table starts with B’s purse plus direct cash and keeps Gold’s
crown. Loads use the game’s lb units, default kits, no other finds,
20 arrows before expenditure, and previously bought scrolls used.
Coins weigh 1 lb per 50, either trophy 1 lb. Gear stays in the load
even when stowed. Subtract 0.05 lb per arrow fired and add 0.5 lb
per unused town potion. Each illustrated purchase fits even 45 lb.
The heavier alternatives need a separate capacity check.

| Hero and next purchase | Starting cash with cap | Cost | Keep cap, balance / load | Sell cap, balance / load |
| --- | ---: | ---: | ---: | ---: |
| Fighter, longsword alongside shield | 115 gp | 15 gp | 100 gp / 27 lb | 125 gp / 26.5 lb |
| Rogue, studded leather with old leather stowed | 99 gp | 45 gp | 54 gp / 33.08 lb | 79 gp / 32.58 lb |
| Cleric, Guiding Bolt scroll | 75 gp | 50 gp | 25 gp / 32.5 lb | 50 gp / 32 lb |
| Wizard, Magic Missile scroll | 75 gp | 50 gp | 25 gp / 7.5 lb | 50 gp / 7 lb |

- **Fighter.** Check mastery and style. A greatsword costs 50 gp, needs
  both hands and attacks at disadvantage below Strength 13. A shield
  must come off. Chain mail costs 75 gp, weighs 55 lb and hinders
  Stealth. Check the sheet before buying.
- **Rogue.** Studded leather gives +1 AC over leather without a Stealth
  penalty. Alternatively reserve 50 gp for healing and 1 gp for
  arrows. A spare dagger costs 2 gp for a shortsword-only kit.
- **Cleric.** Both orders can buy Cure Wounds or Guiding Bolt at 50 gp.
  Only a Protector trains in heavy armour. Compare chain mail with
  the current chain shirt and shield, Strength 13, load and Stealth.
- **Wizard.** Choose a one-use Magic Missile or a 50 gp healing potion.
  Check the book before copying an eligible unknown spell. Copying a
  first-level spell adds 50 gp and consumes its scroll. The 75 gp
  direct purse cannot buy and copy one without more savings.

A Potion of Greater Healing, a Cleric’s Aid scroll and a Wizard’s
Mirror Image scroll cost **200 gp each**. Copying Mirror Image from
a purchased scroll costs **300 gp total** when eligible. Keeping the
cap, C finishes thorough play before further spending with 170, 204,
180 and 180 gp respectively. Selling it adds 25 gp. Keeping both
trophies, the Rogue can afford the stronger healing reserve instead of
armour, and either caster can take a second 50 gp supply and save the
rest. Recalculate at changed treasure, availability, load and price
settings.

## Stage 5 approval and planned checks

The list below records the scope agreed before the pilot, with its original map letters. See the
[release report](acceptance/iron-maw-release.md) for results and exceptions.

1. The owner approved the 20-room map, four detours, four handout briefs,
   free trough and reversible winch. Keep the deliberate toggle at M
   so looking at the rope cannot accidentally summon the far watch.
2. The owner approved the Bandit gaoler and Wolf, two healing finds
   at N and Q, the listed checks, trap damage and chain effect, and Hard
   as the initial target. Review any balance-driven change before production.
3. The owner approved 600 XP on victory, 100 gp on the direct route
   and 80 gp on detours, with the purchase examples above.
   Verify the actual market and arrivals, including both Divine
   Orders, other kits, Scarce availability and stockpiled supplies.
4. Build only the connected candidate for #759 outside
   the released catalogue. Include A, B, C, F, G, H–M, N, O, Q, S and T.
   Test both route choices, an early bell, the rope before and after
   meeting the guard, return after flight, both handout and text-only
   reasoning, reload after adjusting a pin, and entry to T only after
   victory. Include the real jaw casting and observe an uncoached
   player before explaining the controls.
5. Check the finished module against the validator, replay, browser
   with a disposable library, budget, 200-seed gate, all routes and
   sweeps, both early caster policies and the three preparation
   comparisons. Include incomplete loot, repeat visits, typed and
   button Examine, keyboard and touch recall, inaccessible images,
   extracted packaging and owner play. This review establishes the
   layout and isolated risk only.
