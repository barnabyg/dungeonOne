# The Smugglers’ Lantern · qualification for #790

[Approved design](../smugglers-lantern.md) · [Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Fresh start

Use PowerShell 7 from the repository root with Node 24, npm 11 and the
dependencies installed. Follow the printed local URL.
Buttons work offline. Normal gameplay with a live DM needs `OPENAI_API_KEY`.

```powershell
$p = Join-Path (New-Item -ItemType Directory -Path (Join-Path .scratch ('lantern-790-' + [guid]::NewGuid())) -Force).FullName characters.json
.\run --seed 1 --characters $p
```

Create a Fighter named Ada with the defaults. Choose The Smugglers’ Lantern.
At each fork, describe what you see, what you would try and why. Before
operating the lamp, explain what you expect the light to do. After making
a mistake, wait for enabled controls, press Ctrl+C and repeat the last
command with the same `$p`. Continue and look at your journal.

**Stop here for uncoached play. The routes below contain the solution.**

## [One last flash](https://github.com/barnabyg/dungeonOne/issues/820) · #828

Of 16 rooms, six had no feature, actor, encounter or item. Of 15 now, four do. The beach remains a rest, the jetty and cliff path are exits and the split rung offers a chance to search or turn back. Rock Arch is part of the shell path. The scuffs and drain at Bucket Walk explain the single swing before the fight.

Free the skiff and take the pilot line. Read the sighting marks at the boathouse. At the bench, cut the line for the pulley and climb both ways without touching the split rung. Win at the rail and enter the lantern. The hood falls and the mail boat spends the night at sea. On another trip keep the line, pass the lookout, then use it on the warning shutter after the hood falls. Expect two short flashes and a long one, three answering whistles and **One last flash** on Leave. The separate glass works even after selling the ruby.

The seed 1 retreat took 16 moves, down from 18. From the jetty take the beach, line and locker to the boats. Visit the rung from the bench and turn back. Go straight to the gallery, align the shutter and climb to the wick. Turn at the bucket and retrace through the gallery, bench, boats and beach. Preview Leave and cancel.

In a separate uncoached run GPT-5.4 nano read the pilot marks and matched the shutter on its first cast. It bypassed the skiff and mistook the warning lamp for unfinished work after beating the keeper. It reached 80 actions without leaving. The lantern now names the route home. This last cue has automated coverage only.

Owner playthrough remains unrecorded.

## The marked route and the detours

The pilot connected the first beam to the test lamp, rest, keeper, lens,
pay and cliff exit. A wrong cast, recovery, victory with 325 XP, 50 gp
and lens, and a matching trace replay passed before the delegated reviewer
approved expansion. The completed [sketch](../smugglers-lantern.sketch.json)
and [map](../images/smugglers-lantern.svg) cover 15 rooms and 17 passages.
`npm.cmd run map -- adventures/5e/smugglers-lantern.json` reports no errors
or warnings. The tests compare floors, regions, gates, trap, exits and ladder.

Direct walk, including the way out

```text
jetty beach boats flour gallery wick bucket keeper lens
keeper bucket wick bluff
```

Thorough walk, with the sailor, lookout and Mastiff

```text
jetty beach line locker boats flour rung lookout rung flour stores
gallery wick bucket keeper lens keeper bucket wick bluff
```

1. Check **Leave** at the jetty. The warning means you would escape
   without the objective. Stay. Rest on the beach or follow the shells
   through the hull. Read the spare shutter and the tracks. The shells
   through the arch miss the store, where a growl guards a purse.
2. On the detours, a sailor’s knot leads from either end to the loft.
   Try the locker first or unhook the skiff. After the sailor goes the
   sketch opens the seam even after a failed search. Take the 10 gp
   turquoise. The lookout is a return trip. Search and secure the split
   rung or brave the fall for a 10 gp quartz. The safety rope catches
   you and the rung can break only once. A Mastiff can be bypassed
   for no silver or fought for the 50 sp under the meal sack. Both
   store exits allow flight. It remains on watch after a bypass or flight.
3. In the gallery, read the shadow study. Turn back once and cast.
   The spot misses the ring and light bites into the chalk outline.
   Return to the Flour Bench and restart. Recall the study in **Journal**.
   The log is unchanged and the shutter still has the chip at bottom
   left, hole at bottom. Turn forward twice and **Cast the shadow**.
   From the initial setting only one forward turn is needed. A direct
   shadow seen from behind the lamp puts the chip at top right and the
   hole at top centre. The catch releases both ways and stays open.
4. Rest in the Wick Room. Check the satchel for two Potions of Healing.
   Both can be absent on Scarce. Escape north from the cliff if needed.
   The wick leads west to the bucket and the keeper. On seed 1 with
   the default Fighter, use the ordinary attack, end turn and repeat.
   Sneaking and fleeing both leave the brass gate shut. Flight can draw
   a parting blow. Rest and return. Wounds persist on the Bandit and a
   bucket already swung stays empty, hit or miss.
5. Winning opens the gate. Leaving now means escape. Enter the Ruby
   Lantern and your step snuffs the light. Examine the copper plaque.
   The clips hide the lens and the drawer holds the wages. Take either,
   both or neither. Leave by the cliff, or retrace the shells to the jetty.
   The bar of light on the hull has gone. The warning clears and
   **A break in the dark** pays 300 XP once even empty-handed.
   Leave the lens behind and collect it on a return visit. The wages
   and XP already taken stay credited once.

## Rewards and the next expedition

The lens (`lantern-lens`, 25 gp), two gems and coins total 100 gp of
the 100 gp ceiling, using three of five trade good places. No body loot
or permanent magic equipment. The two local medicines do not travel.
With the keeper's 25 XP the usual first victory pays 325 and reaches
level 2. The dog can add another 25. Even from 299 XP a 350 XP haul
stays below level 3. The repeat browser visit collected the missed lens
with the same 325 XP and one payment of 50 gp.

At default prices with no starting cash, B takes both direct finds and
keeps the lens. C keeps it too and sells both gems. Load estimates,
training and choices follow the [design budget](../smugglers-lantern.md#first-fight-and-first-purse).
The last column is before a second purchase.

| Class | Possible purchase | Price | B left | B if lens sold | C left |
| --- | --- | ---: | ---: | ---: | ---: |
| Mace Fighter | Shield | 10 gp | 40 gp | 65 gp | 65 gp |
| Rogue | Shortbow and 20 arrows | 26 gp | 24 gp | 49 gp | 49 gp |
| Cleric | Cure Wounds scroll | 50 gp | 0 gp | 25 gp | 25 gp |
| Wizard | Magic Missile scroll | 50 gp | 0 gp | 25 gp | 25 gp |

The thorough Fighter can add a 50 gp healing potion and have 15 gp
left. The other three can bank their savings. A makes the same level
gain without shopping. Actual arrival, use and both-opener comparisons
belong to the integrated career run.

## Independent class gate

The unmodified class workers' gate functions ran against the loaded
file on seeds 0–199. All classes passed. Medium is the strictest label
that clears the 3-point margin with the standard 2-point allowance.
The 93.5% weakest judged rate counts as 95.5%, above the 88% target
and below Easy's 98%. Level-one caster survival is advisory. No boss
exception or room exclusion. In each pair the first number is seeded
survival and the second has every check fail, both raw percentages.

| Class and weakest seeded kit | Fewest fights, shells, shore and beacon sweep | Cave sweep, seeded | One hit on keeper / dog |
| --- | ---: | ---: | ---: |
| Fighter, mace | 94 / 93 | 90 | 2.9 / 75 |
| Rogue, shortsword | 93.5 / 92 | 88.5 | 2.9 / 75 |
| Cleric, mace and shield | 90 / 90.5 | 77 | 1.4 / 44.9 |
| Wizard, quarterstaff and dagger | 88 / 88 | 75 | 2.8 / 53.8 |

Only the dog
exceeds Medium’s 40% one-hit cap. Wizard control is 17.9% on the keeper
and 13% on the dog. Available XP is 350.

The cautious gate visits side rooms without fights, including the rung.
Against Gold’s seeded 87 / 88 / 91 / 88.5, the change in percentage
points is +7 / +5.5 / −1 / −0.5. Even this shorter start can be rough
for a Wizard. The measured shell walk below skips the rung altogether.

## The bucket and the cost of exploring

After building, run `node tests/fixtures/measure-smugglers-lantern.mjs`.
Fifth-percentile default kits, spend early, seeds 0–199, cautious
healing and the comparison policy following only the specified walk.
No town assistance. Match initiative on every pair. A spent caster
loses remaining slots at the rail, keeping effects already active.
Each cell gives victories out of 200, followed by those when the
hero moved first and those when the Bandit moved first. The first-turn
counts give the denominators. Include deaths before a hero can act.

| Hero | First turns, hero / Bandit | Ordinary | Athletics | Investigation |
| --- | --- | --- | --- | --- |
| Fighter | 89 / 111 | 195 (88 + 107) | 193 (87 + 106) | 191 (87 + 104) |
| Rogue | 124 / 76 | 200 (124 + 76) | 190 (121 + 69) | 190 (121 + 69) |
| Cleric | 89 / 111 | 183 (86 + 97) | 181 (83 + 98) | 178 (81 + 97) |
| Cleric spent | 89 / 111 | 158 (77 + 81) | 159 (71 + 88) | 154 (70 + 84) |
| Wizard | 109 / 91 | 183 (103 + 80) | 179 (102 + 77) | 187 (105 + 82) |
| Wizard spent | 109 / 91 | 147 (86 + 61) | 146 (83 + 63) | 157 (91 + 66) |

Ordinary fresh Clerics and Wizards cast 306 and 196 first-level spells
during these fights. Spending an action on the bucket seldom beats a
fresh attack or spell. A spent Cleric using Athletics gained 28 wins
and lost 27. A spent Wizard using Investigation gained 20 and lost 10.
This leaves a situational option with a real cost on a miss. The small
net differences do not establish a reliable advantage.

| Class | Direct wins | Both bottles absent | All detours | Deaths before keeper on detours | Hurt by rung |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fighter | 195 | 189 | 179 | 10 | 109 |
| Rogue | 200 | 188 | 175 | 17 | 70 |
| Cleric | 183 | 160 | 145 | 25 | 104 |
| Wizard | 183 | 167 | 140 | 21 | 78 |

Scarce session seed 0 removes both bottles. The dice seeds above still
run from 0 to 199. A separate failed-check walk at seed 8 reaches
victory without either bottle for all four classes.

## Illustration and journey checks

Original artwork generated with OpenAI’s built-in image_gen. The four
plates in [the module directory](../../adventures/5e/smugglers-lantern/)
total 8,415,345 bytes. Headless Edge rendered the painted backgrounds
with separately drawn SVG details and lettering. Static PNG exports
contain only IHDR, IDAT and IEND. The same sample geometry is used twice.

| File | Evidence in both picture and text |
| --- | --- |
| sample.png | SAMPLE, upper left chip, left hole and three diamond rivets |
| tracks.png | Two soles, three four-toed prints, a pad obscuring heel lines on the way to sacks, clear shell path on the left |
| study.png | SAMPLE on the left, FROM THE LAMP above the clipped upper right chalk outline and top-centre ring on the right |
| ruby.png | Faceted lens above a boat, its wake ending against a tooth to the left, SAFE WATER. |

The delegated visual and description-only readers independently inferred
one forward turn then cast from the study alone. Both used the top right
chip and top-centre hole viewed from the lamp. Neither required the
Boathouse. This was agent review. No personal owner play is claimed.

Four fresh browser libraries ran in headless Edge on seed 1 with pictures
visible, ignored, blocked or invalid. Histories and settled sheets matched
apart from each new character’s unique ID. The visible journey
decoded all four pictures, exercised fitted and enlarged views at 1280
and 390 pixels, emulated touch and keyboard reading. All four restarted
away from the failed cast, recalled the study and recovered the same
setting. Game traces also cover flight, rested return, independent
detour rewards, all three misses, departure and replay. These button
journeys use the local test server. Live DM play, physical touch devices,
the catalogue and the extracted release package are separate checks.

The transparent strip yielded three original 240 × 240 WebP exports
with Lanczos filtering and quality 88 under [market](../../market/),
`lantern-lens.webp`, `lantern-turquoise.webp` and `lantern-quartz.webp`.

<details>
<summary>Original image generation prompts</summary>

**study**

Use case: illustration-story. Asset type: polished fantasy tabletop storybook, original gouache and fine ink detail on dramatic weatherworn materials, sea teal shadows and warm brass lamplight. Landscape 3:2, seen straight on from behind a test lamp, looking along its beam. The lamp is a small beautiful brass oil lamp with bright flame at extreme bottom center, low down, leading the eye to a broad perfectly flat, entirely blank and uninterrupted dark blue slate stone wall lit evenly by the lamp, occupying at least the upper 80% of the frame. The wall must stay dark and a deep slate blue across its whole surface with subtle realism and small scratches. Only in the narrow margins, interesting seaside accoutrements, small barnacles and rope. This will host diagrams and lettering later. No writing, diagrams, shadows cast on wall, drawings, lines, squares, borders, logo or people. Intimate mysterious smuggler's cove.

**sample**

Use case: illustration-story. Asset type: polished fantasy tabletop storybook, original gouache and fine ink detail on dramatic weatherworn materials, sea teal shadows and warm brass lamplight. Landscape 3:2, seen straight on, a dark wooden boathouse, ancient oiled cedar planks with handpainted woodgrain, a warm sunset sea beam splits the shadows at the far left. Rope and a tiny pile of brass tools peeking from bottom right, and wisps of fine fishing net at the top left. Keep the central two thirds of the frame completely clear as it will be overlaid with a shutter diagram later. No lettering, no items at centre, no figures, no hands, no paper, no modern materials, no lines or symbols. Magical golden light on rope.

**tracks**

Use case: illustration-story. Asset type: polished fantasy tabletop storybook, original gouache and fine ink detail on dramatic weatherworn materials, sea teal shadows and warm brass lamplight. Landscape 3:2. Looking directly down at dark cobblestone floor of a smuggler's cave. The left half of frame is a dark path running upwards under a craggy open rock arch at top left, rows of beautiful white inlaid white scallop shells edging the path on either side. In the right half, burlap sacks of white flour grouped tightly up against top right corner. A small scattering of white flour dust on the floor, only around the sacks. Keep entire ground flat and dark and clearly visible, both paths free and unmarked, especially below the sacks, where a game diagram will be overlaid later. No tracks, no footprints, no animals, no people, no items except those listed, no text or symbols.

**ruby**

Use case: illustration-story. Landscape 3:2 fantasy tabletop storybook. A flat polished copper repoussé plaque seen straight on on a lighthouse wall in exquisite gouache and ink. Ornate age-darkened copper low relief in the style of an antique seafaring woodcut. Main image in upper two thirds: A round faceted glowing ruby glass lens high in the sky above a tiny sailing boat, seen in profile sailing to the RIGHT between jagged teeth of the reefs in a troubled sea. A single clear wake trails from the back of the boat to the LEFT where it ends abruptly against a jagged tooth of rock. The lens, boat, and sea must be depicted as one single copper engraving. No other images, no text or letters, no sun, no sky objects, no lanterns, no clips, no flames. At bottom, leave a horizontal dark copper band blank and unmarked below image for future engraving. Warm orange and ocean teal patina, dramatic raking light.

**icons**

Use case: illustration-story. Asset type: wide landscape sprite strip, ratio 3:1, for a fantasy adventure handbook. A precise 1x3 horizontal grid showing exactly three different hand-painted illustrations of individual treasures, EACH ISOLATED on TRANSPARENT BACKGROUND. No grid lines, text, letters, numerals, border, frames, shadows or scenery. Each object fully within its own square cell at the exact centre of the cell, evenly spaced in ONE ROW of THREE columns, entire object in view with 8% transparent margin to each cell edge. Strong, distinct silhouettes, sized to fill each cell as large as possible. Occupy the entire image with this even grid, without additional margins. Style: richly detailed hand-painted oil and gouache illustrations in a classic tabletop fantasy role-playing manual, finely inked dark outlines, lively brushwork, strong crisp colours and warm amber highlights. Realistic proportions and textures, clear shapes even at small scale. Left: a brilliant red round faceted ruby glass disc in a frame of elaborate openwork beaten gold. Middle: tumbled oval turquoise stone with black veins. Right: a crystal clear hexagonal quartz prism with two sharp points, tilted diagonally, ice-blue reflections. All individual, disconnected.

</details>
