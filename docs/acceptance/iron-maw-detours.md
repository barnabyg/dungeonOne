# The Iron Maw · detour checks

[Approved design](../iron-maw.md) · [#761](https://github.com/barnabyg/dungeonOne/issues/761)

## First visit

Use a fresh copy of level-two Fighter Ada. From the repository root in
PowerShell 7, with Node 24 and dependencies installed, run

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('maw-761-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-2-ada.json $p
npm.cmd run build && node tests/fixtures/play-mechanism.mjs adventures/candidates/iron-maw.json $p 3
```

Open the printed URL, open Ada and start The Iron Maw. This candidate
launcher uses offline buttons only. Live typed play in the normal game
requires `OPENAI_API_KEY`. At each fork ask what leads deeper and what
might be worth a detour. At a discovery, ask what the player sees and
expects before acting. For a restart wait for enabled controls, stop
with Ctrl+C and rerun only the last line with the same `$p`.

**Stop here before uncoached play.**

## All four detours on browser seed 3

An automated Edge journey with a persistent library. Attack the first
offered enemy and end the turn when spent. Skip Search and Disarm. This walk leaves the two
[optional healing finds added in #764](iron-maw-balance.md) in place.
Examine the bell pull and filed shackle to reveal them at defaults.
Neither Examine alone signals nor releases the prisoner.

1. From Iron Band go north, read the warning and cross the scree.
   Ada loses 1 HP on the slide and 5 HP to the Mastiff. Open the
   pack, take 15 gp and 20 arrows and go down the stone steps.
2. Lower the right pin, raise the left and test. Go down to Span Head.
   Take the gallery. The rotten boards cost 2 HP. Take the wooden
   toggle, use it on the pull, climb to Upper Shelter and return
   down the ladder. Walk back through the gallery. The span is quiet.
   Take 35 gp from the chest and follow the chain to Dry Cistern.
3. Ignore the tapping for now. From Last Bend go through the grille.
   The Bandit costs 5 HP. Investigate the rim scores. No shield.
4. Return via the cistern to Prison Bars. Examine the filed shackle.
   From the corridor the hinge is left, the pin right, the filed flat
   underneath and the crescent scar above the spring. In Edge at 1,100
   and 375 CSS pixels these details remained distinct at Fit and on
   enlargement, including simulated monochrome at 375. The live pin
   warns of an upward kick. Investigate it. Even with advantage Ada
   takes 1 damage. The prisoner goes free and names the third peg.
5. Return to the rack, restart, Continue and open Journal → Filed
   shackle. Check the same marks and description. Examine the rim
   scores again. No roll, no second fight. Take the shield. Open the
   seizure box and uncover the rack. Take the silver, bracer, dagger
   and shortbow. Ada still has 6/20 HP.
6. Take a long rest at Dry Cistern. Win at the gaol, search the belt,
   ransom bags and drawrod and take all three finds. Return to Daylight
   Overflow and leave. Expect level 3, 130 gp and both valuables.
   Sell only the bracer for 25 gp to keep the cap and hold 155 gp.

The branch tests also compare two runs of the same Fighter on **session**
seed 4. Fighting the span guard left 8/20 HP at the cistern. Taking the
gallery and signalling first left 19/20 HP with the same 35 gp. This
single pair illustrates a possible saving. Other crossings cost more.

## What the extra money bought

The cap stays in the pack in both columns. Direct cash is 75 gp.
The detours add 15 + 35 + 5 gp in silver and 25 gp from selling the
bracer. Together with the cap this accounts for 180 of the 200 gp
budget. No sale of equipment or starting savings is assumed.

| Class | First purchase | Direct balance | Detours, after first purchase and a 50 gp Potion of Healing |
| --- | --- | ---: | ---: |
| Fighter | Longsword, 15 gp | 60 gp | 90 gp |
| Rogue | Studded leather, 45 gp | 30 gp | 60 gp |
| Cleric | Guiding Bolt scroll, 50 gp | 25 gp | 55 gp |
| Wizard | Magic Missile scroll, 50 gp | 25 gp | 55 gp |

Both columns use engine sessions, settlement and actual market trades.
These examples isolate this expedition’s cash with level-two
50th-percentile default kits and no earlier purchases. In table order
use session seeds 0, 1, 0 and 1 for the direct descent through the trough.
For the detour column use 1, 1, 5 and 0. Take the scree, signal before
crossing the span and fight at the rack. Collect money and valuables
only. Skip the prisoner and ladder, rest at the cistern after the rack,
then take the direct ending. Attack the first target, ending turns when
spent. The Wizard prioritises Magic Missile, Shield and Fire Bolt in
that order when offered. These eight successful examples show what
fits on a winning return. They give no estimate of survival. See
[the class budgets](../iron-maw.md#four-class-budgets-for-the-next-expedition)
for choices with earlier savings.

To run the direct, detour and restart checks after building, use

```powershell
node scripts/run-tests.mjs tests/iron-maw.test.mjs tests/iron-maw-detours.test.mjs tests/iron-maw-browser.test.mjs tests/iron-maw-detours-browser.test.mjs
```
