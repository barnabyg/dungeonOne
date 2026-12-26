# The Last Furnace · level 5, Medium

[Build #789](https://github.com/barnabyg/dungeonOne/issues/789) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Uncoached start

Use PowerShell 7 at the repository root with Node 24 and npm 11.
The command creates a fresh copy of
level-five Ada with 6,500 XP. Buttons work offline after installation.
Set `OPENAI_API_KEY` for live typed play.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('furnace-789-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-5-ada.json $p
.\run --seed 16 --characters $p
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

## Walkthrough

The [sketch](../last-furnace.sketch.json) and [map](../images/last-furnace.svg)
match the starting room, regions, exits, 20 rooms and 20 passages in
the [adventure](../../adventures/5e/last-furnace.json). The map had
no warnings or errors. The pilot connected the pouring plate, the
cooling route, both opponents, the hilt and the lift. On session seed
1, Ada tested a rocking thumb, found the stair closed, recovered,
beat the watch, took the hilt and left for 475 XP. Replay reproduced
the final state. Browser and session seeds differ.

### Direct profile

```text
slide ash runner pour stair bank pipes station fan shelter
drum watch mould watch drum shelter freight
```

1. Follow the glowing sword. Compare Runner section with Pouring plate.
   The left runner crosses **above** the stair. The right empties into
   it. The socket pair leaves no room for a central lug.
2. Leave the fork in place. Press **Slide left** twice, then
   **Test a bead** to divert the metal. To test recovery, try a bead after the
   first slide. The lip stays shut and the whistle stays silent.
   **Fit the thumb**, slide left again and test. The lug rocks on the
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
Ada reaches town at level 5 with 6,975 XP and 450 gp. Revisit, keep
the fork fitted and slide left twice to win again. The wage box cannot
pay twice. Take the missed hilt. The purse and XP ledger stay put.

### Thorough profile

```text
slide ash runner stamp pin stamp runner pour cradle gold cradle pour
stair bank pipes station fan shelter span shelter rack shelter
drum watch mould watch drum shelter freight
```

- At the press, take the jack and use it on the broken pin. The smith
  leaves the impression of her punch. It opens the die socket without
  a roll, even after a failed DC 13 search. Her name survives a missing
  bow. Defeat the Bugbear Warrior and examine the quiver separately.
  The +1 Shortbow (`sun-bow`) and 20 arrows (`sheaf`) add 3 lb.
  A traced Fighter equips the bow and fires one arrow at the Captain.
- Before entering the spill, search the cradle and disarm the joint
  (DC 12) or accept a single 1d6 fire vent, Dexterity DC 12 for half.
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

The unchanged level-five gate passed with the earlier sure-held
Cathedral Wand of the War Mage +1 and Banquet Pearl of Power and
again with neither. Each run used seeds 0–199, all nine kits and
the engine’s check and casting policies. Load each file with
`loadFifthAdventure`, call `gateAdventure` per class and combine with
`moduleGateResult`. The browser journey now starts the Furnace from the full catalogue.

These are raw weakest-kit percentages, seeded checks first, then
always failed. Both routes (`cool` and `rescue`) and the Forge sweep
matched core survival in every class. The optional Veteran lies off
all three paths and outside the Watch sweep. The sweep still includes
the bugbear.

| Class and weakest kit | Core, both routes and Forge | Watch | One-hit chance on Mastiff |
| --- | --- | --- | --- |
| Fighter, two daggers | 94 / 94.5 | 90.5 / 91 | 95 |
| Rogue, shortsword and dagger | 100 / 100 | 100 / 100 | 90 |
| Cleric, mace and shield | 89.5 / 89.5 | 83 / 81 | 85 |
| Wizard, quarterstaff and dagger | 92 / 91.5 | 83.5 / 77.5 | 91.30 |

Both Fighter light kits tied. The mace scored 98 / 98.5. Each other
class tied across its two kits on the core route. Cleric conserved
slots and Wizard spent early. Medium is the strictest passing label.
The lowest credited core figure is 91.5 against 85, the lowest sweep
79.5 against 75, both above the three-point margin. The Cleric
trailed the Fighter by 4.5 / 5 points either way. The Wizard led by
1 / 0 with the earlier items and trailed by 2 / 3 without.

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
The final vent deals **1d6**. This also changes the later random
stream, so the narrower gap cannot be attributed solely to lost HP.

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
| Fighter | ordinary | 196 | 56/57 | 140/143 | 0 / 0 | 24.00 | 0.24 |
| Fighter | athletics | 200 | 57/57 | 143/143 | 4 / 0 | 25.18 | 0.23 |
| Fighter | investigation | 194 | 55/57 | 139/143 | 4 / 6 | 24.17 | 0.35 |
| Rogue | ordinary | 200 | 84/84 | 116/116 | 0 / 0 | 24.39 | 0.40 |
| Rogue | athletics | 199 | 84/84 | 115/116 | 0 / 1 | 22.86 | 0.77 |
| Rogue | investigation | 198 | 84/84 | 114/116 | 0 / 2 | 22.59 | 0.78 |
| Cleric | ordinary | 162 | 29/36 | 133/164 | 0 / 0 | 17.37 | 0.51 |
| Cleric | athletics | 178 | 35/36 | 143/164 | 30 / 14 | 19.69 | 0.26 |
| Cleric | investigation | 180 | 35/36 | 145/164 | 30 / 12 | 19.77 | 0.26 |
| Cleric spent | ordinary | 41 | 5/36 | 36/164 | 0 / 0 | 4.60 | 1.69 |
| Cleric spent | athletics | 45 | 8/36 | 37/164 | 34 / 30 | 4.30 | 1.77 |
| Cleric spent | investigation | 40 | 7/36 | 33/164 | 29 / 30 | 3.77 | 1.78 |
| Wizard | ordinary | 184 | 55/59 | 129/141 | 0 / 0 | 18.41 | 1.00 |
| Wizard | athletics | 178 | 53/59 | 125/141 | 12 / 18 | 17.32 | 1.02 |
| Wizard | investigation | 189 | 58/59 | 131/141 | 14 / 9 | 18.54 | 0.94 |
| Wizard spent | ordinary | 89 | 31/59 | 58/141 | 0 / 0 | 7.47 | 1.59 |
| Wizard spent | athletics | 61 | 21/59 | 40/141 | 24 / 52 | 4.25 | 1.68 |
| Wizard spent | investigation | 82 | 26/59 | 56/141 | 38 / 45 | 5.61 | 1.71 |

Athletics helped the Fighter while displacing Extra Attack on the
first turn (8.27 attacks per fight against 10.64). The Rogue had
3.66 Steady Aim uses on average without the ram and spent fewer
bottles. Without the ram, early-spending Clerics and Wizards made
1.68 and 1.84 third-level casts per fight. Investigation improved
their results by 9 and 2.5 points respectively. A depleted caster
should consider resting before taking on the watch.

In 200 separate level-five Ada runs, crossing the joint without
disarming it wounded 183. Sounding the whistle before crossing
left 196 wounded after the wolf. With the fork fitted from the
start, testing the right chute once or twice gave the same result.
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
