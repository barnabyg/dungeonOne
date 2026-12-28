# The Giant’s Banquet · level 4–5, Medium

[Rework #825](https://github.com/barnabyg/dungeonOne/issues/825) ·
[Build #787](https://github.com/barnabyg/dungeonOne/issues/787) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Fresh start

Use PowerShell 7 at the repository root of a build that offers the
Banquet. Install Node 24 and npm 11. Buttons work offline. Live typed
play requires `OPENAI_API_KEY`. This command builds and opens a fresh
library holding Ada, a level-four Fighter at 2,700 XP with her level
choices made. It leaves your usual library alone.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('banquet-825-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-4-ada.json $p
.\run --seed 1 --characters $p
```

Open the printed URL, choose Ada and start The Giant’s Banquet. Before
each fork say what you see, where you think the trail leads and what
looks worth the risk. Before trying a mechanism, explain what you
expect to happen. Predict what you’ll keep before leaving. What would
you buy next? Record answers before looking below.

For a restart, wait for enabled controls, press Ctrl+C, rerun only the
last line with the same `$p` and choose **Continue**. Give another
reader a fresh library. To play by text, block `*/api/5e/handouts/*`
before starting.

**Stop here for uncoached play.**

## Room review

The original scan at 38817c5 flagged nine of twenty rooms. Four of
seventeen remain after #825. Flour Pantry and Window Awning provide rest
and escape. Fork Bridge offers the green hat detour, and Pepper Spoon
gives a last warning and a place to flee. The mill now carries a village
notice and Chopping Block has a practice spoon. The dresser approach
warns of the Dire Wolf in place of Kennel Wicket. Split Board is now a
passage, and the lift goes straight to the fork without Serving Hatch.

On seed 1, check the wolf warning from the dresser and stay out of the
kennel. At the block try the practice spoon, then follow the split.
Solve the balance as below. Detour from the fork to the tankard, rescue
Nell, return to the fork and follow the pepper trail to the spoon.
Honeyjaw lowers his chin. Retrace this route without the tankard detour.
The mill offers a Leave warning. Cancel it to continue. This takes 18
moves instead of 24. The earlier walk included a trip to the wicket and back.

## Walkthrough and earnings

The [checked design](../giants-banquet.md) and [map](../images/giants-banquet.svg)
agree with the module on the starting point, 17 cells, both floors,
regions, both exits and all 17 passages. The map command reported no
warnings or errors. The connected pilot used the marked path, with the
scales and serving illustration, before adding the branches. A traced
level-four Fighter on session seed 1 tried the light load, recovered,
defeated Honeyjaw, took the tribute and foot, then left the bowl. Replay
reproduced the ending and 4,000 XP gain. Session seeds and browser
seeds differ.

The direct walk, including the walk home, is

```text
mill pantry dresser board lift fork millstone napkin
spoon trencher cellar trencher spoon napkin awning
```

1. Follow the floury thumbprints. Under the dresser, examine the cook’s
   scales. Examine the practice grooves and take the split to the lift.
   The other way risks an Ogre. The split stays open after every mistake.
2. Examine Serving weights. The tin plate already on the pan weighs
   one plum and the pie weighs three. Press **Next helping** twice,
   then **Weigh**. The lift works both ways and the controls retire.
   To test recovery, weigh after the first step. The tray rises.
   Walk back to Chopping Block and restart. **Journal** recalls the plan.
   On return the tin plate still holds two plums. Press **Next helping**
   once to reach the pie and weigh again.
   Alternatively, before unlocking the lift, try brass with two plums.
   It matches the weight but its lip catches on the gong before the
   beam can tilt. Only the first strike calls a Bugbear Warrior to the
   roast. Use the tin plate, advance to the pie and weigh again.
3. Cross the fork. At Pepper Mill examine the cap for the Pearl of
   Power. A spellcaster can use it outside combat to recover a spent
   slot. Rest in the Folded Napkin, examine the table setting and
   check the medicine roll for a Potion of Greater Healing.
4. Follow the spoon. Use ordinary weapon attacks against Honeyjaw and
   end each spent turn. A sneak, a spoon strike or fleeing to the
   spoon leaves the way to the salt shut. Wounds to the bear and a
   sprung spoon persist through flight, a rest at the napkin and a
   return. A win leaves you in play. Enter the Salt Cellar even if
   you cannot carry anything.
5. Examine the frieze. Search the tribute drawer, gilt foot and bowl
   cradle separately. Take what you want. Return to the window awning,
   or ride down and go back through the split to the mill. Leaving
   before reaching the salt gives an escape warning. After reaching
   it, Leave gives victory even empty-handed.

The browser test on seed 1 inserts **Collar Rack** at
the dresser. Attack the Dire Wolf, read the collar and return to Flour
Pantry for a long rest. Resume at the dresser. Leave with only the
400 gp tribute. The sheet reaches 6,900 XP and level five. On the next
visit, go direct and take the bowl. The tribute is gone and the XP
and purse stay put. The offline test offers the module directly to the
browser server. Eligibility is checked separately by the gate.

A full walk with the optional Ogre is

```text
mill pantry dresser kennel dresser board cleaver board
lift fork ale fork millstone roast ribs roast millstone
napkin spoon trencher cellar trencher spoon napkin awning
```

For selective exploration omit `cleaver board`. The Ogre and tip box are
visible from either approach. A successful sneak earns no tips. In the
tankard, take the ladle and prop it on the rest. Nell leaves a handprint
and directions. Take the green thread at the rim. At the roast search
for grease, then disarm or risk a slide. The patch clears on a skid. At the ribs, try Perception or
Investigation. A failed search can be revisited after freeing Nell, who
makes the find certain if present. The +1 Longsword can replace Ada’s
mace with **Swap**. It is protected from sale. On Scarce seed 17, with
both sword and potion missing and every check failing, all four default
kits won the direct route in the harness at the fifth percentile.

### Who gets the tribute?

Before leaving the mill, read the village notice. At Cleaver Run, a
hostile Ogre attacks. Otherwise try Deception as the relief server.
Success teaches the serving cue and gets you past. Failure starts a fight.
Taking the split instead leaves the spoon usable, even without a clue.

With Nell rescued, use the thread on the drawer. Leave the tribute behind
for **A green knot**, or take the coins before departure for **The thief’s
haul**. Taking them first prevents marking. Without either action the
result is **A pinch of salt**. Leave previews the winning result at
either exit. The three victories share one XP award. On a later visit
the thread can still identify the records but cannot replenish the coins.

### Paying for the next expedition

The direct XP award is 200 for the bear and 3,800 on first victory.
Even zero encounter credit takes 2,700 to 6,500. The tribute plus a
250 gp gilt seahorse and 250 gp jewelled salt bowl make 900 gp.
The kennel’s 100 gp collar garnet and the Ogre’s 200 gp tips complete
the 1,200 gp budget. Selling the foot leaves 650 gp with the trophy
`giants-banquet/bowl` kept. The other treasure keys are
`giants-banquet/seahorse` and `giants-banquet/collar-garnet`.

These are examples from this trip alone at default prices. Selective
exploration adds 100 gp if the garnet is sold, full exploration 300 gp.

| Class | Level-five choice | Left with bowl | Left after selling it |
| --- | --- | ---: | ---: |
| Fighter | Greater Healing for 200 gp, keep saving for plate | 450 | 700 |
| Rogue | Shortbow and arrows for 26 gp plus Greater Healing for 200 gp | 424 | 674 |
| Cleric | Spirit Guardians and Greater Healing at 200 gp each | 250 | 500 |
| Wizard | Lightning Bolt for 200 gp plus 150 gp to copy if unknown | 300 | 550 |

Reading the Wizard’s scroll once leaves 450 or 700 gp. Plate at 1,500 gp
takes another 275 gp beyond the first four direct purses, before any
earlier spending. Check training, Strength and load. The tribute alone
weighs 8 lb. Compare actual purchases and uses on the matched arrivals
in the campaign review. These illustrative budgets assume no savings.

## Independent gate

The ordinary gate workers loaded the candidate directly alongside Gold,
the Maw and the Cathedral. Each class used seeds 0–199, every kit and
both levels, with the standard check and casting policies. The direct,
split and tankard routes and the High Table sweep shared these lowest
survival rates. Each pair gives raw seeded / always-fail percentages.
The Giant’s Kitchen sweep includes the kennel. The Ogre is avoidable.

| Class | Level 4 | Level 5 | Kitchen 4 | Kitchen 5 |
| --- | ---: | ---: | ---: | ---: |
| Fighter | 97 / 95 | 100 / 100 | 89 / 86 | 100 / 100 |
| Rogue | 97 / 96 | 99.5 / 100 | 89 / 89.5 | 99.5 / 100 |
| Cleric | 91 / 94 | 99.5 / 100 | 81.5 / 83 | 99.5 / 100 |
| Wizard | 96 / 97 | 100 / 99.5 | 80.5 / 78.5 | 98.5 / 98.5 |

The Cleric’s weakest seeded result plus the two-point allowance reaches
93%, below Easy’s 98% house margin. Medium clears the 85% threshold
plus three. The Wizard’s weakest sweep counts as 82.5% against 75%.
Survival assumes no earlier caster item. With the Cathedral’s sure-held
Wand of the War Mage +1, the largest caster deficits against the Fighter
at levels four and five were 2.5 and 0.5 points, within five. The unchecked
Pearl at the mill qualifies for both casters on subsequent trips.

The cautious player searches each room. Shortening the walk changes
which rolls go to the fight. In a comparison over seeds 0–199 the
level-four Fighter with a mace won 193 times on the old map and 194
on the new one. Changing only the layout and routes produced exactly
the same winning seeds as the completed rework. On seed 1 the number
of searches fell from 18 to 15.

The Goblin Boss proposed for the gong put two of three ordinary enemies
above the Wizard’s 40% control cap with Sleep (41.0% and the Ogre’s
52.2%). Replacing it with a hungry Bugbear Warrior kept the encounter at
200 XP. The weakest cautious Fighter’s isolated survival was 92% at four
and 99.5% at five. Sleep now controls the Bugbear Warrior 31.6% of the
time and the Dire Wolf 24.0%. Only the Ogre exceeds the cap. Cleric
control was zero. The highest judged single-hit kill chance was 2.67%
for Fire Bolt against the wolf. Scorching Ray at third level reached
61.0% as a reported alternative. All encounters plus victory pay at most
4,850 XP, taking 13,999 to level six within the long limit of seven.


## What the ordinary gate misses

After building, run the [comparison](../../tests/fixtures/measure-giants-banquet.mjs)
from the root with `node tests/fixtures/measure-giants-banquet.mjs`.
Each row uses the same 200 seeds, level-four fifth percentile default
kits and spend-early casting. Compare cautious attacks with use-room
restricted to one approach. The depleted stress cases set both available
slot pools to zero immediately before initiative. They measure a last
resort, independent of the gate and of real campaign arrivals.

| Hero | Ordinary wins | Athletics wins | Investigation wins | Gains / reversals for the named approach |
| --- | ---: | ---: | ---: | --- |
| Fighter | 194 | 195 | 196 | 5 / 4 Athletics |
| Rogue | 197 | 192 | 192 | 2 / 7 Athletics |
| Cleric | 182 | 192 | 191 | 14 / 4 Athletics |
| Wizard | 192 | 191 | 196 | 8 / 4 Investigation |
| Cleric without slots | 55 | 63 | 65 | 29 / 21 Athletics |
| Wizard without slots | 74 | 77 | 101 | 52 / 25 Investigation |

In the #825 rerun, Athletics raised mean Fighter HP after the fight
from 20.53 to 20.77 and cut potion use from 16 to 9 bottles. With
the player first, the depleted Wizard won 56 of 121 normally and 73
using Investigation. With Honeyjaw first the figures were 18 and 28
of 79. The Rogue’s ordinary attacks beat Athletics in both orders
(141 vs 139 of 142 and 56 vs 53 of 58). The lever remains optional.

Separate mace-only trials with Ada isolate the risk of a mistake.
With the gong silent all 200 reached the pan unhurt. Weighing brass
with two plums once or twice reproduced the earlier
gong totals of 15 unhurt, 129 wounded and 56 defeated at the pan.
The direct route avoids that fight even after a clang. For the cleaver
Ada took +2 Constitution and greatsword mastery, keeping the mace.
Only 18 of 200 survived a head-on attack without healing or Action
Surge. A Stealth attempt let 143 through without a fight or the tips.
The other 57 were noticed. Never budget the tips on a direct return.

## Reading the evidence

The owner delegated design review and first readings. An independent
agent reading the original weights image alone chose tin plus three
plums. The earlier chart and buttons allowed them to identify the pie.
We added the pie equivalence to the local picture and description.
A fresh reader of that picture alone picked tin and pie, explaining
one plus three. They anticipated an alarm and needed the visible
warning for its precise trigger. A separate text reader picked the
same serving on the first try and explained why the narrow rim clears
the gong. We changed the warning to make clear the collision comes
first even on a test that could balance.

Five free examinations show fixed evidence. On the collar the socket
sits immediately beside the buckle, beneath the three silver marks.
The table setting places the finger on the handle above the cloth.
The frieze runs left to right under the seahorse. Neither the drawings
nor their descriptions reveal current settings or finds.

Headless Edge ran the offline server with a disposable library. Fitted
and enlarged pictures were inspected at 1,200 and 390 CSS pixels wide
with emulated taps and keyboard controls. Separate runs read pictures,
dismissed them immediately, blocked requests or supplied invalid PNG
bytes. The history before departure and settled sheet matched exactly
in all four runs. The committed pair checks normal and blocked delivery.
Recall after restarting added no history entry. This was agent and
browser testing. No physical touch device, live provider, human screen
reader or personal owner playthrough was used for these results.

The five PNGs total 10,026,787 bytes in
[the module folder](../../adventures/5e/giants-banquet). They are
stripped 8-bit RGBA exports. The two balance diagrams use painted
objects, precisely placed beams, guides and typeset marks. The other
three paintings were separated and lettered at export. The town icons
[bowl](../../market/bowl.webp), [seahorse](../../market/seahorse.webp)
and [collar garnet](../../market/collar-garnet.webp) are 240 × 240
transparent WebP crops, together 64,624 bytes.

<details>
<summary>Original art prompts for OpenAI’s built-in image generation tool</summary>

**Painted objects for scales.png and weights.png**

Use case: illustration-story. Asset type: board game puzzle art, 3 x 2 sprite sheet. Exactly six handpainted, separate medieval kitchen objects spaced evenly on a single transparent landscape canvas. Keep each sprite centred within one of 3 equal columns and 2 equal rows, 10 percent breathing room around each isolated object. Beautiful pen outlines with classic storybook watercolour and gouache, scarred metal, warm polished highlights, indigo shadows. No cast shadows, words, letters, borders or labels. Top row, left: a shallow pewter tin plate viewed slightly from above, with very wide plain front lip for an engraving to be added later. Top center: similar wide brass plate viewed slightly from above, same plain broad front lip. Top right: a whole glistening deep red fruit pie with a golden crisscross lattice crust viewed slightly from above. Bottom row left: a single deep purple plum with short stem and green leaf. Bottom center: a single  round ornate bronze gong with raised central boss viewed face on, no stand. Bottom right: a round copper empty weighing pan, seen from directly overhead. Make silhouettes crisp and isolated. Each object is separate and fully in frame. Transparent background with alpha.

**Paintings for collar.png, setting.png and frieze.png**

Use case: illustration-story. A set of three wide fantasy adventure illustrations stacked in a square triptych, each perfectly horizontal strip occupies one full third of the square. Sensuous storybook gouache painting with fine dark ink outlines, lush shadows on textured surfaces, warm honey colours and cool sea-green accents, strong silhouettes. Straight-on view of three distinct objects shown in close-up. NO LETTERS OR TEXT, border, watermark or typography anywhere.
Upper third: on an oak rack, closeup of the INSIDE of a giant's broad dark oxblood leather collar curved in an arc, with a massive brass rectangular buckle on its right. Underneath the buckle is a dark hollow socket of hammered gold with exactly three bright, parallel silver bear claw slash marks immediately above it. A single ivory wolf fang hangs beside it on a string, tiny for scale. No jewel in the setting, no lettering. Leave unbroken dark leather on left for inscription to be added later.
Middle third: coloured woodcut on linen showing a huge silver spoon lying across a tightly rolled white cloth as a lever, in side elevation. From the left an index finger presses DOWN on the raised end of the handle over the rolled cloth. The bowl of the spoon is full of black peppercorns. Behind the spoon, to the right, a brown bear stands growling between that spoon and an ivory dish heaped with white salt crystals. This is a small illustration of how to spring a lever under a bear's nose.
Lower third: cloisonne blue enamel frieze with gold outlines. THREE distinct little seaside hamlets with red roofs on the waves. Villagers carrying little white sacks process from LEFT to RIGHT beneath a tall sea green banner bearing a single large bright gold seahorse in profile. No jewellery or drawers in scene.
Make exactly three separate bands, each 3:1, horizontal division at 33% and 66%. Every detail fully visible in its own strip. No text.

**Town treasures**

Use case: illustration-story. Asset type: wide horizontal sprite sheet in 3:1 ratio for a fantasy adventure handbook. A precise single row showing exactly THREE different hand-painted illustrations of individual pieces of treasure, EACH ISOLATED on TRANSPARENT BACKGROUND. No grid lines, text, letters, numerals, border, frames, shadows or scenery. Each object fully within its own square cell at the exact centre of the cell, evenly spaced in three equal cells across the canvas. Entire object in view with 8% transparent margin to each cell edge. Strong, distinct silhouettes, sized to fill each cell. Occupy the entire image with this even grid, without additional margins.
Style: richly detailed hand-painted oil and gouache illustrations in a classic tabletop fantasy role-playing manual, finely inked dark outlines, lively brushwork, strong crisp colours and warm amber highlights on polished precious metal. Realistic proportions and textures, clear shapes even at small scale.
Left: a jewelled little gold bowl with a scalloped lip and a row of deep cobalt sapphires inset all around the side. Centre: a carved gilt seahorse ornament in profile, filigree mane and curled tail. Right: a sparkling wine red faceted garnet cut in the shape of a bear paw with 5 rounded toes.
All three individual, disconnected, in a single row, transparent background, true alpha.

</details>
