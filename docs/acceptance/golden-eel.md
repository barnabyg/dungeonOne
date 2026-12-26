# The Wreck of the Golden Eel · qualification for #792

[Design](../golden-eel.md) · [Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Fresh start

In PowerShell 7 from the repository root with Node 24, npm 11 and
dependencies installed, start the level-two Fighter from a fresh copy.
This command uses the isolated module launcher. Open the local URL it
prints. Buttons work offline. Live AI gameplay through the normal
launcher requires `OPENAI_API_KEY`.

```powershell
$p = Join-Path (New-Item -ItemType Directory -Path (Join-Path .scratch ('eel-792-' + [guid]::NewGuid())) -Force).FullName characters.json
Copy-Item tests/fixtures/libraries/level-2-ada.json $p
npm.cmd run build && node tests/fixtures/play-mechanism.mjs adventures/5e/golden-eel.json $p 1
```

Open Ada and visit the Guild ferry. She has no cash. Try repairing the
cable, then board separately. Describe which way goes deeper at each fork,
what you would risk and why. Before moving the probe explain what you see
and what you expect to happen. After a mistake, wait for enabled controls,
press Ctrl+C and repeat only the last line with the same `$p`.
Continue the adventure and open the Journal. Which marks do you remember?

**Stop here for uncoached play. Solutions follow.**

## Passage and descent

The paid and repaired shares use the existing per-character right.
A paid confirmation takes 75 gp once. One band goes to the handrail,
bare rope to the mooring and two bands to the towline. The first two
answers leave the purse and charter untouched and allow a retry.
Buying or earning a charter grants no XP. Boarding requires level 2 and
all outstanding character choices. The retired Bell remains unavailable.
Its ledger entries survive. The island never counts towards a career,
a recommended next step or guaranteed equipment for a later dungeon.

The [sketch](../golden-eel.sketch.json) and [map](../images/golden-eel.svg)
agree with the built rooms, gates, ladder, trap and exits. The mapping
tool reported 14 rooms, 15 passages and no errors or warnings. The
connected pilot passed the release, fight, empty-handed victory and
trace replay before adding the rescue, stores and final trophy.

Direct walk

```text
mooring keel rib lockers hatch hold run hammocks cabin chest
cabin hammocks port
```

Thorough walk

```text
mooring keel rib net casks net rib lockers hatch hold stores hammocks
cabin chest cabin hammocks port
```

1. **Cross free** brings you to the Mooring. **Leave** warns of an
   unfinished objective. Stay, pass the rest site under the keel and
   examine the Shipwright’s stamp at the Split Rib.
2. For the detour, pull the jammed cleat by examining it. Pip escapes
   and a canvas crawl stretches straight from Hold Ceiling to Hammocks.
   Search for the cask skid, then disarm it or risk one roll of barrels.
   The fraying strap and open skid remain visible on a miss. Inspect
   the cap for the pearl brooch. Return to the rib.
3. At Inverted Lockers, compare the stamp with the bank. CABIN points
   to the upper left stud. The beak, feet and nick together show a half
   turn. Slide right, lower the probe and press the stud. Either order
   works. Lower left marks the wax and stops. Either upper stud catches
   the wire, dents the gong and calls one Bandit to Rolling Casks even
   if you have been there before. Turn back to the rib and restart.
   Recall Inverted Lockers via Journal. The probe holds both settings,
   the dent remains and the log gains no turn. Correct the probe and
   press again. The ladder stays clear and the controls retire.
4. On the ceiling follow the painted eel to the hammocks or take the
   crawl after the rescue. The scimitar cut and sound of steel warn of
   the Goblin Warrior in Stores. Fight to get 20 arrows from the sailcloth
   quiver. You can flee to either end or leave the quiver alone.
5. Rest at Hammocks. The porthole offers an early escape. Follow wet paw
   prints to the dry cabin. Attack the Wolf with the mace, end turn and
   repeat. You can retreat to Hammocks, rest and return. Sneaking and
   flight leave the chart room locked. A win opens it but leaving at
   this point still means escape.
6. Enter Chart Chest. Search the pay tube for 50 gp and the painted
   case for the **Gold compass** (`golden-eel/compass`). Take either,
   both or neither. Retrace your steps to the porthole or go back up
   the ladder to the mooring. The Leave warning clears. **Home waters**
   wins even empty-handed. On a second crossing collect any missed find.
   The same pay and XP cannot be earned twice.

## Earnings

The Wolf earns 50 XP, the Goblin Warrior 50 and the Bandit 25. There
is no ending award. Even a 125 XP haul starting at 899 ends at level 3.
The offer shows Visited after departure. The Objective credited tag needs
an ending award, so the island gives no such tag. Both 25 gp art objects
and the pay use 100 of 100 gp. No magic or body loot. At default prices,
a repaired charter and no prior savings give these purchases and balances.
The thorough column sells `golden-eel/pearl-brooch` and keeps the compass.

| Hero | Purchase | Cost | Direct keep / sell | Thorough |
| --- | --- | ---: | ---: | ---: |
| Fighter | Shield and one-handed longsword | 25 gp | 25 / 50 gp | 50 gp |
| Rogue | Shortbow and 20 arrows | 26 gp | 24 / 49 gp | 49 gp |
| Cleric | Guiding Bolt scroll | 50 gp | 0 / 25 gp | 25 gp |
| Wizard | Magic Missile scroll for one use | 50 gp | 0 / 25 gp | 25 gp |

The Fighter can add a Potion of Healing after selling the brooch. The
Rogue can keep the arrows from Stores and save the price of a bundle.
A paid share costs the entire direct haul if the compass is sold.
Actual arrivals after both openers and before and after the Maw belong
to the integrated preparation comparisons.

## Independent gate and hazards

The unchanged `gateModule` ran on the directly loaded adventure with
its default seeds 0–199 and all level-two kits. All classes qualified.
Medium is the strictest difficulty with the house margin. The weakest
judged seeded survival of 91.5% credits to 93.5%, above Medium’s 88%
target and below Easy’s 98%. Level-two caster survival is advisory.
Required, paint and rescue all returned the same raw percentages.
Short adventures have no region sweeps. The sole boss is the Wolf.

| Class and weakest seeded kit | Seeded / always fail | One hit on Bandit / Goblin Warrior |
| --- | ---: | ---: |
| Fighter, mace | 99 / 98.5 | 2.9 / 12.8 |
| Rogue, shortsword | 91.5 / 87 | 2.9 / 12.8 |
| Cleric, mace and shield | 93 / 91.5 | 1.4 / 2.1 |
| Wizard, quarterstaff and dagger | 84.5 / 83.5 | 2.75 / 8.7 |

Maximum control was 24.01% for Sleep against the Goblin Warrior. Both
control and one-hit rates are under 40%. The gate can visit unguarded
side rooms and its short path uses the canvas. Test the marked descent
separately. After building, reproduce with
`node tests/fixtures/measure-golden-eel.mjs`. Each cell counts departure
victories per 200 fifth-percentile starters with default kit, cautious
play and early casting. All other outcomes were defeats. The alarm
column presses an upper stud before visiting the casks. Spent removes
all remaining spell slots on entering the dry cabin on the direct walk.

| Hero | Direct | Scarce direct | Casks | Stores | Both | Alarm and casks | Spent |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fighter | 197 | 197 | 195 | 188 | 177 | 183 | — |
| Rogue | 183 | 183 | 188 | 190 | 181 | 179 | — |
| Cleric | 185 | 185 | 185 | 126 | 126 | 143 | 131 |
| Wizard | 164 | 164 | 164 | 127 | 128 | 120 | 107 |

Both detours cost 7 Fighters, 5 Rogues, 21 Clerics and 9 Wizards
before reaching the Wolf. The alarm and casks cost 1, 1, 4 and 23
respectively before the Wolf. On the ordinary cask route the skid
hurt 127, 102, 125 and 103. Extra actions change the random sequence,
so a few more Rogue wins on a detour do not establish a benefit.

## Reading and artwork

Two independent delegated readers started at the bank without the
earlier stamp. The picture reader saw the dotted contact and inverted
gull. The description reader explained the beak, feet and wing nick.
Both identified the alarm wire and chose lower right before trying it.
These were agent readings, not a personal playthrough by the owner.

Browser tests exercise every plate fitted and enlarged at 1280 and
390 CSS pixels, keyboard controls and emulated taps, and repeat with
requests blocked. Both paths resume after an upper press and settle
with the original charter, the old Bell ledger, 350 XP, 50 gp and
no trophy taken. The illustrated second visit adds just the compass.
The tests use local buttons and the browser server. They do not measure
a human screen reader, physical phone, live DM or clean package launch.

Original OpenAI image generation supplied a single painted triptych of
a loose brass plate, a fixed verdigris bank and a pine on a sea cliff.
The same vector gull, four positions, label and dotted contact were
typeset over the panels in a browser. The right emblem is rotated
180 degrees. Static RGB exports retain only the PNG image chunks.
A separate original transparent illustration of the gold compass and
pearl brooch supplied the two market sprites. FFmpeg cropped each
887-pixel square, padded to 950 and exported 240-pixel WebP at quality 88.
