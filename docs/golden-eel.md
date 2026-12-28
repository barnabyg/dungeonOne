# The Wreck of the Golden Eel

[Design #791](https://github.com/barnabyg/dungeonOne/issues/791) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741) · Level 2, short island trip

> The Eel lies belly up on the cliff, her anchor higher than her mast.
> Enter through the keel and read the lockers upside down. Defeat the
> Wolf in the dry cabin, reach the chart chest and get out alive.
> The captain swore his gold compass pointed home. Bring it back to see.

The delegated reviewer chose the wreck over The Kelp Mint and The Stilt
Palace. Next came approval of the inverted descent and free eel run,
then of the asymmetric gull, then of the Wolf, separate searches and
return. Map review approved the trial below. This is a design for a
separate build. No personal playthrough is claimed.

## Cross the sound

Keep the trip out of the career and its guaranteed finds. Enable ferry
sales only with a playable island. Route offer, charter request, start
checks and career exclusion together to `golden-eel`. They currently
use `BELL_TWICE`. Preserve every old visit, award and find under its
own ID. Reject requests to board the retired adventure.

From town an idle, living character can confirm **75 gp** for a
permanent share or repair the towline free. Show the landing diagram
first. One band joins the handrail, two the towline and bare rope the
mooring. Wrong ends leave the purse and charter unchanged. Retry
freely. Grant the same right with no XP by either method. Boarding
is separate and requires level 2 and all pending choices settled.
A prior paid or repaired charter works immediately. Verify stale and
repeated requests, insufficient cash, cancellation, two characters,
import, restart, abandonment and free return crossings. Compare the
same briefing and arrival through both town and adventure selection.

## Walk on the ceilings

[Sketch](golden-eel.sketch.json) · [SVG](images/golden-eel.svg) ·
`npm.cmd run map -- docs/golden-eel.sketch.json` checked 13 rooms
and 14 passages with no layout errors or warnings.

[The way home](https://github.com/barnabyg/dungeonOne/issues/821) · [Revised routes and choices](acceptance/golden-eel.md)

```text
Floor 0
      0   1   2   3   4
  0          [E]
              |
  1          [D]
              |
  2  [A]-[B]-[C]-[F]

Floor -1
      0   1   2   3   4
  1              [H]
                /   \
  2  [M]-[L]-[J]-----[G]
              | \   /
  3          [K] [I]
```

**Overturned Keel** A–F uses weir outside and cellar within.
**Cabin Roofs** G–M uses hall, with culvert at K. The ladder joins
F–G. Put living threats in encounter presence, tapping in the hand’s
description. The ferryman waits at A. Read the scratches at I, the light at J and the sling at K.

| Walk | Landmarks, features and jobs |
| --- | --- |
| A–B–C | Leave by the mooring. Rest under the keel. The ribs curve down into the ship. Shipwright’s stamp · clue. A net stirs towards D. |
| C–D–E and back | A deckhand hangs by one ankle. Jammed cleat · lever. Pull it to release the hand and the crawl line below. See a pearl pin beyond the rolling casks and hear boots if present. At E, purser’s cap · reward. |
| C–F–G | Follow gulls cut into the ribs. Inverted lockers · clue, lever and risk. The hold floor lifts, exposing a ladder down to its ceiling. |
| G–I–J or G–J | A painted eel winds round the fixed lamps to the hammocks. A straight canvas crawl stretches across the hold when the hand’s line comes free. Rest at J or leave by K. |
| G–H–J | From either end see an arrow with a bright tin head under a scimitar cut. Hear steel on stone when occupied. Sailcloth quiver · reward. |
| J–L–M | A wet paw trail leads to a nest made of the captain’s jacket. A growl comes from behind the brass buttons. Beyond the Wolf, compass case · clue and reward. Pay tube · separate reward. |

**Marked route and fewest fights** A–B–C–F–G–I–J–L–M, then
M–L–J–K. Declare F–G–I–J–L plus a rescue route through D before F.
With no side branches, finds, training, dialogue or successful checks,
every class can set the release and reach the stated fight. To explore,
add D–E and back, then use H and walk back through I or the crawl.
At H choose might, Stealth (skill) or either open route around it.
Sneaking leaves the arrows behind and risks another encounter on return.

## Turn the stamp

Give all three handouts on free Examine. The exposed upright stamp
at C is loose, with the wreck’s bank fixed at F. Repeat all essential
comparisons and the gong warning in F’s arrival text before any test.
The text alternatives give the exact labels and marks below.

| Place | Composition and literal words | Leave to the player |
| --- | --- | --- |
| C · Shipwright’s stamp | Face-on. A square of four studs with a gull between them. Its feet point down, beak right and a V nick cuts the left wing tip. A dotted line from “CABIN” ends on the upper left stud. | Which stud worked the release before the capsize? Omit the wreck. |
| F · Inverted lockers | Repeat the upright plate on the left, including “CABIN”. Face-on at right, the fixed bank shows the gull’s feet up, beak left and the same V nick on the right. Four identical sockets. A gong wire spans the upper pair. | How does a half turn move a corner? Omit the feelers, current selection and any line to a socket. |
| M · Compass case | The outer lid shows the nicked gull flying to the right over a cliff with a leaning pine like the one by A. “HOME” beneath the tree. | Whose island is this? Omit the removable contents and keep the lid in view after a search. |

A horizontal slide and a vertical slide move a single probe. Start
**left, upper**. Shift right and lower in either order, then **Press
the stud**. Each step has an inverse.

- Either upper socket strikes the gong. The first such press dents
  the brass and calls a Bandit to E, even after an earlier visit there.
- Lower left stops at a blind stud. It leaves a round impression in
  the wax without moving the latch.
- Lower right lifts the floor and retires the controls. F–G stays safe
  both ways. Errors preserve both positions across travel and restart.

Before D–E show a parting strap and an open skid aimed across the path.
Search with Investigation or Perception DC 11. Disarm with Dexterity
DC 11, turn back or take one roll of casks for 1d6 bludgeoning,
Dexterity save DC 11 halves. Keep the warning after a miss.
Flee E to D, H to G or J and L to J. Expect possible parting blows
and persistent wounds, with no pursuit. Rest at B or J. Reverse the
ladder for A or leave at K.

| Flag | Source and consumers |
| --- | --- |
| `hand-free` | Examining the cleat releases the hand, withdraws the actor, changes the cleat and opens G–J |
| `released` | F success opens F–G |
| `gong` | First upper test dents F and sets E Bandit presentWhile |
| `wolf-beaten` | L won alone opens L–M, no parley, bypass or flight credit |
| `located` | Use the tracing from M on the pine board at A for rescue on departure |
| `chest-reached` | Enter M, then leave for objective victory, even empty-handed |

The victor may search at leisure and walk straight back to K. Earlier
exit earns escape only. Defeat and abandonment forfeit this trip’s
gains. Verify Leave preview, partial searches, restart and a second
visit for missed finds with no second award.

## The dry cabin

From the root run
`npm.cmd run estimate -- --levels 2 --styles cautious --percentiles 5,95 wolf`
for each ID. Seeds 0–199, weakest 5th-percentile Fighter kit’s raw
survival, mean HP lost and rounds. One hit uses the best 95th-percentile
Fighter. Break ties by the first listed kit.

| Room and attacks | XP | Survival / HP / rounds | One hit |
| --- | ---: | --- | ---: |
| E conditional `bandit`, scimitar | 25 | 100% / 4.0 / 2.0 | 2.9% |
| H `goblin-warrior`, scimitar and Nimble Escape | 50 | 95.5% / 7.3 / 2.6 | 12.8% |
| L `wolf`, bite with the game’s knockdown rider, sole boss | 50 | 98.5% / 5.8 / 1.9 | 2.9% |

**Isolated gate trial.** Use `trial("wolf")` in
`tests/fixtures/level-one-trials.mjs`, set both levels to 2 and remove
the rug. Run `gateModule` on the same seeds with no prior equipment
or potion. Seeded and always-fail agreed. Weakest kits survived
98.5% (Fighter, two daggers), 91.5% (Rogue, shortsword), 92.5%
(Cleric, mace and shield) and 88.5% (Wizard, quarterstaff and dagger).
Casters are advisory at 2. Try **Medium**. The credited Rogue reaches
93.5%, clearing the house target of 88%. Across the two ordinary
opponents one hit peaks at 12.8% and control at 24.01%, below 40%.
This trial cannot qualify the map. Repeat all kits and routes in
the connected build, including the gong before and after E, Scarce,
depleted spells and the price of both detours. No ending XP.
All fights earn at most 125 XP, taking 899 to 1,024 within level 3.

## The captain’s pay

Place **100 of 100 gp**, no body loot or magic. M holds 50 gp and
the gold compass (`compass`), E the pearl brooch (`pearl-brooch`).
Use art-25gp for each, filling both trade-good slots. H holds 20
ordinary arrows. Allow 1 lb for the pay, 1 lb per art object and
1 lb for arrows if present. Check all stowed gear against Strength
× 15 lb before adding purchases.

A keeps the original kit, takes normal levels and spends nothing.
B repairs for free and keeps the compass. C risks both side trips
and sells the brooch. Count paid passage separately, as the 75 gp
is already spent before boarding. Selling the direct haul only covers
that fee. These examples spend just the trip’s proceeds before any
earlier savings or optional sale.

| Hero | B purchase at defaults | Left keeping / selling compass |
| --- | --- | ---: |
| Fighter | Shield 10 and Longsword 15, one-handed | 25 / 50 |
| Rogue | Shortbow and 20 arrows 26 | 24 / 49 |
| Cleric | Guiding Bolt scroll 50 | 0 / 25 |
| Wizard | Magic Missile scroll 50 for one reading | 0 / 25 |

Keeping the compass and selling the brooch gives the Fighter enough
for a Potion of Healing as well. The Rogue still needs 1 gp more for
that combination. Either caster can choose healing instead. Both
sales fund two basic supplies or a Wizard’s scroll and copying if the
spell is unknown. Compare mastery, hands, training, charges used and
the next savings goal on actual arrivals after either opener, before
and after the Maw. Count every loss. Try a level-one comparison only
in isolation, retaining the boarding rule. Check the stamp with fresh
picture and text readers, including a missed C, before producing all
art and validating the module.
