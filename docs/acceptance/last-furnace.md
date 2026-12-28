# The Last Furnace · level 5, Medium

[Build #789](https://github.com/barnabyg/dungeonOne/issues/789) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Uncoached start

Use PowerShell 7 at the repository root with Node 24 and npm 11.
The command creates a fresh copy of
level-five Ada with 6,500 XP. Buttons work offline after installation.
Set `OPENAI_API_KEY` for live typed play.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('furnace-827-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-5-ada.json $p
.\run.bat --seed 16 --characters $p
```

Follow the printed URL, choose Ada and start The Last Furnace. At each
fork, describe the way deeper and what would tempt you away. At the
controls, say what you see and predict what will happen. Ask a second
reader to skip the earlier clue and another to use descriptions only.
Record what each tries after an error. Before leaving, predict what
you will keep. What would you buy with it?

To restart, wait for a complete reply with controls enabled, press
Ctrl+C and run only the last line with the same `$p`. Choose
**Continue**. Stop here to play without a solution.

## Room review and replay (#827)

[Review #819](https://github.com/barnabyg/dungeonOne/issues/819) at 7a6520e
flagged eight of twenty rooms, including four ordinary stops. The new
scan flags three of seventeen, all functional (the two exits and Lower
Shelter). Casting Stair is now the gated descent. Cooling Pipes is the
guard-free approach to Sella. The drum and the one-shot ram warning
come before the decision to enter the yard. Fan House gives the player
a reason to return. Ash Shelter now carries Marr’s threat.

Repeat the seed 16 route below. Visit Linn without freeing her. At the
pour inspect the gauge before and after **Slide left**, **Fit the fork**,
**Test a bead**. The hot needle moves from stair to sand. Take the
pipe way to avoid the Veteran. At Lower Shelter look for the warning
about the ram, Captain and Mastiff. Return to the slide, try leaving
and cancel the objective warning. The route uses 18 moves instead of 24.

```text
ash runner stamp pin stamp runner pour bank station fan shelter
fan station bank pour runner ash slide
```

### What the tests showed

The seed 16 browser journey started fresh, tested a wrong setting and
recovered after a restart. Three visits paid the wages once, brought
the gold home once and heated the refuge after selling the hilt. A
restart at the working fan kept the blades turning. Session journeys
checked the evacuation without Linn, taking gold before and after
evacuation, and tearing out a working coupling. Only the watch fight
paid XP on these direct victories.

One uncoached automated player (gpt-5.4-nano, blind-player-v2, Ada,
seed 16) reached 11 of 17 rooms in 80 actions. It read Marr’s order
on step 2, freed Linn on 10 and checked the gauge on 21. It struggled
to position the spout and repeatedly walked between the press and
stamp on steps 51–58. It recovered on step 69, chose the safe pipes
and inspected both the winch and collar. It understood that the one
spindle could heat the refuge or evacuate it, but backtracked to
Bridgehead looking for the press again. The action limit ended play
before the yard. That run leaves the approach to the fight and the
hilt warning untested by an uncoached player. Human assessment of
pacing remains open.

## Walkthrough

The [sketch](../last-furnace.sketch.json) and [map](../images/last-furnace.svg)
match the starting room, regions, exits, 17 rooms and 17 passages in
the [adventure](../../adventures/5e/last-furnace.json). The map had
no warnings or errors. The pilot connected the pouring plate, the
cooling route, both opponents, the hilt and the lift. On session seed
1, Ada tested a rocking thumb, found the stair closed, recovered,
beat the watch, took the hilt and left for 475 XP. Replay reproduced
the final state. Browser and session seeds differ.

### Direct profile

```text
slide ash runner pour bank station fan shelter
watch mould watch shelter freight
```

1. Follow the glowing sword. Compare Runner section with Pouring plate.
   The left runner crosses **above** the stair. The right empties into
   it. The socket pair leaves no room for a central lug.
2. Press **Slide left**, **Fit the fork** and **Test a bead** to divert
   the metal. To test recovery, try a bead before changing anything.
   The lip stays shut and the whistle stays silent. Slide left with the
   thumb fitted and test. The lug rocks on the
   ridge above the tray. Walk to the cradle, restart and recall Pouring
   plate from the Journal. The lip must still be left with the thumb
   fitted. **Fit the fork** and test again. Testing either spout on the
   right calls a Dire Wolf to the spill once. Both controls still work.
3. Descend the casting stair. Choose the pipes by the cross to avoid
   the Veteran. At the station the orderly’s case offers two Potions
   of Greater Healing (`balm`, `tonic`) at defaults. Rest in the lower
   shelter. Visit the freight lift before the fight to see the Leave
   warning. Cancel and follow the sword past the drum.
4. Defeat the Bandit Captain and Mastiff. The ram can strike one target
   once, even if you flee and return. A successful sneak cannot open
   the mould. Winning opens the room, but returning to the lift before
   entering it still counts as escape.
5. Enter Blade Mould and examine its dedication. The mould breaks on
   entry. Search as much or as little as you like. Go back through the
   yard and shelter to the lift. Leave now offers victory even empty-handed.
   The ending gives no extra XP. Morale can reduce combat XP when
   opponents flee or yield.

For the tested seed 16 walk, include visits to the stamping shed and
cradle for the two extra pictures. Skip the case and use the first
available weapon attack on every turn. Take only the wages and leave.
Ada reaches town at level 5 with 6,975 XP and 450 gp. Revisit, slide
left and fit the fork to win again. The wage box cannot
pay twice. Take the missed hilt. The purse and XP ledger stay put.
Sell it in town for 250 gp. On the next trip the socket has been
repaired and the spindle is still available. No second hilt appears.

### Decide the fate of the refuge

- For **Warm through winter**, free Linn with the jack, win the yard
  and examine the hilt recess. Take the spindle alone. Return through
  the shelter to the fan and use the spindle on the reversing collar.
  Restart here. The fan should still blow towards the refuge.
- Taking the hilt even after fitting the spindle tears out the coupling.
  Expect **The price of gold**. The warning appears on the recess and
  the item before taking it. Inspecting the recess alone is safe.
- For **The night march**, take the spindle to Sella’s litter winch.
  This works without Linn, before or after taking the gold. Each use
  commits the spindle, so switching to the other rescue is impossible.
- Simply leaving after breaking the mould gives **The last sword**.
  Every outcome allows a safe return to the lift. The mould must break
  before victory and no ending pays XP.

### Thorough profile

```text
slide ash runner stamp pin stamp runner pour cradle gold cradle pour
bank station fan shelter span shelter rack shelter
watch mould watch shelter freight
```

- At the press, take the jack and use it on the broken pin. The smith
  leaves the impression of her punch. It opens the die socket without
  a roll, even after a failed DC 13 search. Her name survives a missing
  bow. Defeat the Bugbear Warrior and examine the quiver separately.
  The +1 Shortbow (`sun-bow`) and 20 arrows (`sheaf`) add 3 lb.
  A traced Fighter equips the bow and fires one arrow at the Captain.
- Before entering the spill, search the cradle and disarm the joint
  (DC 12) or accept a single 1d4 fire vent, Dexterity DC 12 for half.
  A failed search still leaves the scald marks visible. Return to the
  ash shelter to rest or leave by the slide. The spill pays 100 gp.
- Both banks warn about the Veteran. A successful sneak crosses the
  span but leaves the pay chest guarded. A win opens the chest for
  200 gp. To skip this risk, omit `span shelter` after the first
  shelter visit. Both banks still lead back to the cooling route.
- The direct payroll is 450 gp. Each seal stone sells for 100 gp.
  The trophy is `gold-hilt`, worth 250 gp. Keeping it yields 650 gp
  after selling both stones. Selling it yields 900 gp. Both detours
  raise those sums to 950 and 1,200 gp. This places the whole 1,200 gp
  budget. The two stones and hilt weigh 3 lb together, wages 9 lb,
  and both bottles 1 lb.

| Class | Purchase from this direct return | Left keeping / selling hilt |
| --- | --- | --- |
| Fighter | Greater Healing and save towards plate | 450 / 700 gp |
| Rogue | 20 arrows and Greater Healing | 449 / 699 gp |
| Cleric | Spirit Guardians scroll and Greater Healing | 250 / 500 gp |
| Wizard | Lightning Bolt scroll and copy if unknown | 300 / 550 gp |

The winning route requires no sale, item, spell, skill, other finale
or successful check. All four classes won on direct session seed 12
with checks forced to fail and Scarce removing both bottles, bow and
arrows. These prices illustrate available purchases. Measured career
arrivals and spending belong to the campaign comparison.

## Qualification

The unchanged level-five gate passed on seeds 0–199, all nine kits and
the engine’s check and casting policies. The catalogue includes the
Cathedral Wand of the War Mage +1 and Banquet Pearl of Power for
class parity. Run `npm.cmd test -- --modules last-furnace` to reproduce.

These are raw weakest-kit percentages, seeded checks first, then
always failed. Both routes (`cool` and `rescue`) and the Forge sweep
matched core survival in every class. The optional Veteran lies off
all three paths and outside the Watch sweep. The sweep still includes
the bugbear.

| Class and weakest kit | Core, both routes and Forge | Watch | One-hit chance on Mastiff |
| --- | --- | --- | --- |
| Fighter, mace | 95.5 / 96.5 | 94 / 94.5 | 95 |
| Rogue, shortsword and dagger | 99.5 / 99.5 | 99.5 / 99.5 | 90 |
| Cleric, mace and shield | 93.5 / 92 | 87.5 / 85.5 | 85 |
| Wizard, quarterstaff and dagger | 89 / 94 | 75.5 / 76.5 | 91.30 |

Both Fighter light kits scored 97.5 / 97.5. Cleric conserved slots
and Wizard spent early. Medium is the strictest passing label.
The lowest credited core figure is 91 against 85, clearing the
three-point margin. The optional Watch sweep is tighter at 77.5
against 75. The Cleric trailed the Fighter by 2 / 4.5 points.
For parity with the earlier items the Wizard scored 93 / 97.5,
trailing by 2.5 on seeded checks and leading by 1 on failed checks.

Only the Mastiff exceeded 40% for a single hit. Only the Veteran
exceeded 40% for control (42.19% for either caster). The Captain
alone is a boss. Available XP is 1,575, giving a projected level 6
from 13,999 against the long ceiling of 7. The highest automatic run
earned 1,375 because the perfect solution skips the wolf.

### Adjustment after the pilot

The [design](../last-furnace.md) proposed 2d6 fire. With two bottles
at the station, the failed-check Cleric trailed the Fighter 89 to
96. A third bottle widened the gap to eight points. The approved
solo Captain passed but lost the second target, and the Wizard’s
failed-check Watch sweep fell to 74%. Giving the solo fight three
bottles passed too. The delegated reviewer approved a smaller cost
for exploring the spill, keeping two bottles and the original pair.
The pilot settled on **1d6**.

On the shorter route the failed-check Cleric scored 91 against
96.5 for the Fighter, missing parity by half a point. Reducing
the optional steam hit to **1d4** restored parity while keeping
both opponents and both bottles. Changing the roll also changes
later random draws, so damage alone cannot explain the difference.

### The ram and the optional fights

After building, run `node tests/fixtures/measure-last-furnace.mjs`.
At level five each default 5th-percentile kit plays 200 seeds with
the cautious policy, including its incidental side trips, or the
same policy using the room. Casters spend early. “Spent” sets all
three slot pools to zero just before the yard as a stress test.
These are independent of the gate and of the market comparisons.

The ram targets the Captain once, DC 12 for 4d6 bludgeoning, 1d6 on
failure. Victory counts split by which side won initiative. Gains
and reversals compare to ordinary attacks on the same seeds. HP
after the fight and potions used during the trip are means including
defeats.

| Hero | Action | Won | Hero first | Watch first | Gains / reversals | HP | Bottles |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fighter | ordinary | 191 | 50/52 | 141/148 | 0 / 0 | 23.68 | 0.30 |
| Fighter | athletics | 198 | 52/52 | 146/148 | 9 / 2 | 24.63 | 0.29 |
| Fighter | investigation | 198 | 52/52 | 146/148 | 8 / 1 | 24.91 | 0.31 |
| Rogue | ordinary | 199 | 90/90 | 109/110 | 0 / 0 | 24.52 | 0.47 |
| Rogue | athletics | 200 | 90/90 | 110/110 | 1 / 0 | 22.81 | 0.79 |
| Rogue | investigation | 200 | 90/90 | 110/110 | 1 / 0 | 22.66 | 0.81 |
| Cleric | ordinary | 168 | 27/36 | 141/164 | 0 / 0 | 17.33 | 0.58 |
| Cleric | athletics | 175 | 34/36 | 141/164 | 29 / 22 | 18.79 | 0.30 |
| Cleric | investigation | 174 | 34/36 | 140/164 | 29 / 23 | 18.83 | 0.32 |
| Cleric spent | ordinary | 39 | 9/36 | 30/164 | 0 / 0 | 4.06 | 1.77 |
| Cleric spent | athletics | 46 | 11/36 | 35/164 | 33 / 26 | 4.17 | 1.76 |
| Cleric spent | investigation | 45 | 10/36 | 35/164 | 32 / 26 | 4.06 | 1.76 |
| Wizard | ordinary | 178 | 55/62 | 123/138 | 0 / 0 | 17.80 | 1.02 |
| Wizard | athletics | 180 | 54/62 | 126/138 | 20 / 18 | 17.21 | 1.05 |
| Wizard | investigation | 187 | 58/62 | 129/138 | 20 / 11 | 18.07 | 0.86 |
| Wizard spent | ordinary | 88 | 35/62 | 53/138 | 0 / 0 | 7.32 | 1.64 |
| Wizard spent | athletics | 75 | 34/62 | 41/138 | 40 / 53 | 5.50 | 1.65 |
| Wizard spent | investigation | 76 | 28/62 | 48/138 | 43 / 55 | 5.45 | 1.72 |

Athletics helped the Fighter while displacing Extra Attack on the
first turn (8.60 attacks per fight against 10.96). The Rogue averaged
3.77 Steady Aim uses without the ram and spent fewer bottles.
Without the ram, early-spending Clerics and Wizards made 1.75 and
1.84 third-level casts per fight. Investigation improved their results
by 3 and 4.5 points respectively. A depleted caster should consider
resting before taking on the watch.

In 200 separate level-five Ada runs, crossing the joint without
disarming it wounded 174. Sounding the whistle before crossing
left 190 wounded after the wolf. Sliding right and testing the
chute once or twice gave the same result.
All survived. When crossing the span before
the station, using only mace attacks and no healing, 171 died and
the other 29 took wounds. Sneaking crossed unseen in 107 runs.
The remaining 93 were noticed, counted separately from defeats.

## Illustration and reading evidence

Two delegated agent readers tried the pouring plate without the
runner section. The picture reader traced the left channel **over**
the stair, identified the right drop and matched the fork to the two
sockets. The description reader independently chose the left runner
to avoid the whistle and the fork to clear the centre ridge. The
first reader wondered about the radiating object and whether the
fork plugged the openings. The final wording identifies the whistle
and explains that the lugs secure the spout over the gap.

The six [PNG handouts](../../adventures/5e/last-furnace) total
18,233,305 bytes. The section and plate share a painted field,
overhead drawing and typeset marks. The plate adds the whistle,
the enlarged break, tray and same-scale templates. The bridge
was redrawn with the pipe walk below and to the left. Grayscale
inspection confirmed the crossing, sockets, curled ray, split,
diagonal cuts and fading boot prints remain distinct. The three
240 × 240 transparent WebP exports are
[gold hilt](../../market/gold-hilt.webp),
[seal garnet](../../market/seal-garnet.webp) and
[seal pearl](../../market/seal-pearl.webp).

Headless Edge checked all six images at 1,200 and 390 CSS pixels,
using emulated tap to zoom, keyboard Fit and Read description,
and Journal recall after travel and server restart. Visible, ignored,
blocked and invalid image runs gave identical history and settled
sheets. The common handout fixtures cover typed discovery and
checked retries. No claim of owner play, human screen-reader use,
physical touch testing or live provider play is made here.

<details>
<summary>Original prompts for OpenAI’s built-in image generation tool</summary>

**Painted field for section.png and plate.png**

Use case: illustration-story. A historic medieval foundry safety plaque, horizontal 3:2 format, presented as beautiful fantasy book art. Directly overhead perfectly aligned orthographic view of one heavy brass rectangle with a very large completely BLANK dark slate-blue blackened iron inner field, subtly worn and hammered. Thin hand-chased brass frame around the very edge of the image, decorated with coils and arches of glowing copper wire, rivets and tiny flames. Glints of fiery light at the lower left edge. Richly detailed painted gouache, ink and drybrush. The inner blank area occupies 90% of the image, clean and mostly dark, reserved for a line drawing to be added later. No symbols, figures, text, lettering or graphics in the field. No perspective.

**stamp.png**

Use case: illustration-story. Richly detailed hand-painted ink, gouache and drybrush illustration in a classic tabletop fantasy adventure manual. Horizontal landscape 3:2. Contrasting glowing golden light and cold blue-black shadows, iron, brass and copper, inside a colossal medieval foundry beneath a mountain. Full bleed, no frame or border, no people, weapons, monsters or modern machinery. Macro closeup of the upper curved reddish wooden limb of an elegant shortbow resting on black slate, inlaid with a golden sunburst. Most important, on the bow itself, the LOWEST ray of the sunburst extends down and curls around the circular head of a silver pin embedded in the wood. A bright engraved legend across the foot of the artwork reads exactly “RETURN TO THE SUN.” in large gold Roman capitals with the final period and no quotation marks. No other words, no diagrams. No weapon other than this bow.

**crucible.png**

Use case: illustration-story. Richly detailed hand-painted ink, gouache and drybrush illustration in a classic tabletop fantasy adventure manual. Horizontal landscape 3:2. Contrasting glowing golden light and cold blue-black shadows, iron, brass and copper, inside a colossal medieval foundry beneath a mountain. Full bleed, no frame or border, no people, weapons, monsters or modern machinery. A large suspended clay crucible with iron supporting bands on chains, shown exactly in side view. A single dramatic white-hot zigzag crack splits the pot vertically, continues straight through the broken iron band supporting the bottom of the pot and down to a gleaming wet seam in an iron pipe just below. Water droplets at the seam catch the light. Below that seam, an empty walkway of metal steps. No text.

**First bridge painting**

Use case: illustration-story. Richly detailed hand-painted ink, gouache and drybrush illustration in a classic tabletop fantasy adventure manual. Horizontal landscape 3:2. Contrasting glowing golden light and cold blue-black shadows, iron, brass and copper, inside a colossal medieval foundry beneath a mountain. Full bleed, no frame or border, no people, weapons, monsters or modern machinery. The viewer stands on a rock ledge looking along a narrow straight high iron footbridge over a huge vertical chasm. Two deep fresh diagonal sword cuts slash through the iron handrail in the foreground, framing the exposed walkway of the bridge. Show a second safer walk of parallel thick metal pipes curving down under the bridge on one side and around to a landing at a bend on the far wall with a big red plus sign painted on a white square at the bend. No text, no swords. Both paths clearly distinct.

**parapet.png using the first painting as input**

Use case: precise-object-edit. Mirror this painting horizontally so the pipes are on the LEFT side of the cut rail bridge. Make the paired pipe walk descend BELOW the level of the bridge and the pipes go UNDER the bridge on their way to the sheltered red cross first aid station, which is also lower than the exposed bridge deck. Keep the two diagonal cuts in the foreground iron rails, the original classic ink and gouache painting style, the colours and lights, aspect ratio, and no text.

**dedication.png**

Use case: illustration-story. Richly detailed hand-painted ink, gouache and drybrush illustration in a classic tabletop fantasy adventure manual. Horizontal landscape 3:2. Contrasting glowing golden light and cold blue-black shadows, iron, brass and copper, inside a colossal medieval foundry beneath a mountain. Full bleed, no frame or border, no people, weapons, monsters or modern machinery. An intimate overhead archaeological view of a long thin sword BLADE shaped hollow recessed in a cracked terracotta mould. Only the pointed blade impression, no actual weapon, absolutely no hilt or guard. Inside the blade hollow a row of small boot sole prints marching along the blade grows fainter until there is just one single distinct dog's paw print below a single human handprint. A dedication carved across the terracotta reads exactly “UNTIL THE LAST OF US COMES HOME.” in large pale Roman capitals with final period, no quotation marks. No other text.

**Town icons, transparent background**

Use case: illustration-story. Asset type: square sprite atlas for a fantasy adventure handbook. A precise 2x2 grid showing four distinct hand-painted illustrations of medieval equipment, EACH ISOLATED on TRANSPARENT BACKGROUND. No lines dividing the grid, text, letters, numerals, border, frames, shadows or scenery. Each object fully within its own square cell at the exact centre of the cell, evenly spaced in rows and columns, entire object in view with 10% transparent margin to each cell edge. Strong, distinct silhouettes, sized to fill each cell as large as possible. Occupy the entire image with this even grid, without additional margins.
Style: richly detailed hand-painted oil and gouache illustrations in a classic tabletop fantasy role-playing manual, finely inked dark outlines, lively brushwork, strong crisp colours and warm amber highlights. Realistic proportions and textures, clear shapes even at small scale.
Upper left: a gleaming golden HILT ONLY from a lost sword, tilted diagonally. Two gold wings sweep back from the guard to shelter a grip of twisted gold wire. NO blade at all. Upper right: a large, richly saturated crimson-red faceted garnet, an oval, featuring an engraving of a small anvil, no setting. Lower left: large round opalescent white pearl with an engraved paw print, no setting. Lower right: handsome short wooden bow with glowing gold tips. All individual, disconnected, in a perfect square grid.

</details>
