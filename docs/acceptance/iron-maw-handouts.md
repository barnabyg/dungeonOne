# The Iron Maw · reading the four handouts

[Qualification #762](https://github.com/barnabyg/dungeonOne/issues/762) ·
[Approved handout briefs](../iron-maw.md#illustrated-examine-discoveries)

## Fresh start

The original readings used the 20-room adventure with both optional potion
finds from [#764](https://github.com/barnabyg/dungeonOne/issues/764).
The walkthrough now follows the [19-room layout](../iron-maw.md#walk-the-checked-map)
and includes the outcome for taking the ransom.

From the repository root in PowerShell 7 with Node 24 and dependencies
installed (`npm.cmd ci`), use a fresh copy of level-two Fighter Ada.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('maw-762-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-2-ada.json $p
npm.cmd run build && npm.cmd run browser -- --seed 3 --characters $p
```

Open the printed URL, open Ada and start The Iron Maw. Buttons
work offline. Live typed play needs `OPENAI_API_KEY`.

Before each choice, say what you see, where you would go and why. At
an obstacle predict a mistake and how you would recover. Give a second
reader a fresh start, skipping the first picture. For words alone,
block `*/api/5e/handouts/*` in browser developer tools before play.
To restart, wait for enabled controls, press Ctrl+C, rerun just the
last line with the same `$p` and choose Continue at the new URL.

**Stop here before uncoached play.**

## What readers predicted before acting

Independent agents saw the four PNGs or the discovery text with the
starting pin positions and buttons. A [third reader](iron-maw-pilot.md#what-the-two-readers-saw)
saw the winch without the casting. A fresh agent then read the final
room, feature and discovery text with no pictures or solution. These
were first readings. The browser trials below tested the predictions.
The owner waived the human playthrough.

**Jaw casting.** The picture reader read “RIGHT TAKES FIRST STRAIN.”
They traced the left chain up, right weight down and bright wear above
the left ear and beneath the right. They would lower right, raise left,
then test. An unsupported right would drop onto the bell first, while
the chain could lift an unsupported left and stall the winch. They
would release tension, correct that pin and retry. The text reader
chose the same sequence from the wear and expected the falling weight
to ring. Neither was sure about resetting. The reader who missed the
casting inferred both slip directions at the winch and also worried
about losing the settings.

The winch now explains reversibility and retained settings before and
after a slip. The fresh reader followed the chain east, wary of the
gnawed boot, arrows and loose stones. They explained “The pins need to
brace the worn faces against the weight pulling down and pulley pulling
up.” They predicted a bell and guard with right high and a jam if
they corrected only the right. Leave it low, raise left and retest.
They wondered whether order mattered. A separate seed 3 trial skipped
the casting, raised left first, lowered right and opened the stair on
the first test. No reset or tension control was needed. Testing with
right high twice called the gallery guard only once in the missed-clue
browser test.

**Guard’s slit sketch.** Both readers linked the right gallery to the
bell beside the far door via the left pulley. Both distinguished the
overhead rope from the chain beneath the deck. They read “ON THE LONG
PEAL, REPORT TO FAR WATCH.” They disagreed about who might move. The
fresh reader would crawl under the span unseen or try the gallery for
the pay chest, expecting the guard at the far door. Boots and the
longsword warn of the deck patrol. The pull names the diversion before
use. A long peal draws away an unsuspecting guard. The sketch promises
no particular guard position, ladder state or safe crossing.

**Filed shackle.** Both found the left hinge, filed underside of the
right pin, crescent above the spring and no lettering. One would lift
the lever, the other would probe from below. The marks alone left
the direction uncertain. The live pin now warns of an upward kick
and a cut. The fresh reader anticipated that kick and chose Dexterity,
unsure about the shield and upper cuff. On the separate trough route,
asking about the mark elicited the prisoner's offer of a hiding place.
Examining the old cuff gave advantage on the live one. A 17 and 12
gave 19 against DC 11 and a safe release. The picture shows neither
the prisoner nor the answer at the rack.

**Tooth mounting.** Both saw the upright fang, descending slot from
the left, hollow, three V notches below and chain on the right. They
read “RANSOMS.” One looked for a matching insert. The other thought
they should pay coins. The final feature says this is the receiving
end and no payment is due. The fresh reader recognised the band from
the road, understood the bags caught the money and chose the drawrod
to release the cap. They wondered how to reach the slot and where
the fight was. Last Bend warns of the gaoler and Wolf at the bench
before the hollow. The reachable rod lowers the cap. No climbing,
payment or combination is required. The section conceals the finds,
rod state and stamp inside the cap.

## Repeat the paired journey

Use the fresh start above. In each fight attack the first offered enemy
with the mace and end the turn when spent. Skip Search and Disarm.
Take both optional healing finds without drinking them.

1. Go through Upper Shelter to Iron Band. Examine the jaw casting.
   Take the scree to Scout’s Ledge, defeat the Mastiff and take the
   pack’s silver and arrows. Go down the steps to Opposing Catches.
2. Lower right and test too soon. The right holds and the left scrapes
   upwards. Restart. Recall the casting in Journal. Both pins remain
   below. Raise left and test. Go down the stair to Span Head.
3. Examine the sketch. Cross the gallery to Signal Rope. Examine the
   bell pull for the notice and a potion. Take the potion and toggle,
   then use the toggle on the pull. The ladder drops. Climb to the
   shelter and back. Return through the gallery and cross the quiet
   span. Take the pay, then go via Chain Landing and Dry Cistern to
   Last Bend and the Weapons Rack.
4. Beat the Bandit. Investigate the rim scores. A 2 misses the shield.
   Backtrack to the cistern and Prison Bars. Examine the filed shackle.
   Expand **Items found** for the potion and take it. Investigate the
   spring pin. Two 4s with advantage miss. Ada loses 1 HP, reaching
   6/20, but the prisoner goes free and names the third peg.
5. Return to the rack. Restart and recall all three pictures. Examine
   the rim scores again. No roll or second fight. Take the shield,
   silver, bracer, dagger and shortbow. Rest overnight at the cistern.
6. Go through Last Bend to the gaol. The Wolf falls and the gaoler
   flees. Take the belt silver. Enter Hollow Fang, examine the mounting,
   then search the bags and drawrod separately. Take the money and cap.
   Return via the gaol, bend and cistern to Daylight Overflow. Restart,
   recall all four and leave. Expect **The price of the fang**, level 3,
   1,012 XP, 130 gp, both valuables, the three stowed items and 20 arrows.

## What was measured

Headless Edge 159 used the real browser server and independent persistent
libraries. Five button runs used desktop inspection, touch emulation,
immediate dismissal without recall, aborted image requests and HTTP
success with invalid PNG bytes. The last two opened the complete
description automatically. A sixth run typed Examine plus each feature
name through a scripted DM. There was no live model, human reader,
physical phone or screen reader. Reading order and focus were checked
through the browser accessibility tree.

- The initial list was empty. Each picture URL returned 404 even in
  its room before Examine, then returned the exact exported bytes.
  No art appeared for the bell pull, failed rack search or ordinary
  containers. The four pictures require no roll. The [plaque tests](../../tests/handouts-browser.test.mjs)
  cover a failed illustrated search, then a successful scripted retry
  costing 4 HP, and check the earned journal entries after restart.
- At 1280 × 900 the landscape pictures fitted at about 1129 × 752 and
  the fang at 752 square. At 360 × 640 in mobile emulation they filled
  the width. Even in simulated monochrome the four empty pin slots,
  opposite bright edges, rope path, file marks and three notches were
  distinct. The long peal line was the smallest. All three inscriptions
  matched the descriptions through the final full stop.
- Each picture opened with its short label and Close focused. Two zoom
  steps more than doubled the width. Arrow keys panned, minus reduced
  the zoom and 0 restored Fit. Touch swipes reached the right edge and
  Fit restored the original bounds. Read description focused the full
  text. History stayed outside the active dialog. Tab and Enter on
  Show picture returned focus to Picture. Escape or touch Close returned
  to Examine, the message input or the journal entry. Each earned
  picture had one entry. Recall and viewing left the save unchanged.
- All five button saves matched apart from session ID, including history,
  settings, checks, costs, fights, findings and rewards. All six matched
  on 84 transitions including opening and Leave, actions, rolls, final
  state, dice position 49 and settled sheet. Typed input changes history
  and action source. Rebuilding a click trace from each saved action
  sequence on session seed 3457613089 and replaying it reproduced the
  same victory with all four discoveries. This compares game actions,
  excluding the scripted conversation.

## Files and package preview

The loader accepted four distinct local, stripped, non-interlaced 8-bit
RGB PNGs. All sides are within 256–4096 pixels and all areas below
8,388,608 pixels. The largest is below 12 MiB. The total is 11,824,240
bytes of the 72 MiB allowance.

| File | Pixels | Bytes |
| --- | --- | ---: |
| jaw-casting.png | 1536 × 1024 | 3,053,419 |
| slit-sketch.png | 1536 × 1024 | 3,376,348 |
| filed-shackle.png | 1536 × 1024 | 2,233,219 |
| tooth-mounting.png | 1254 × 1254 | 3,161,254 |

A disposable package copy placed the candidate JSON and image directory
under `adventures/5e` and allowed the module and each PNG explicitly in
`.npmignore`. The offline npm archive measured 34,239,773 bytes
(38,757,116 unpacked). All five files matched their sources on extraction.
The extracted server and loader with the candidate selected reproduced
the same 84-transition button run, save and replay. This preview excludes
release catalogue and offer qualification. The [release report](iron-maw-release.md)
covers the final archive and public launcher.

The focused tests cover the two warnings, slips, restarts, browser
routes, image faults, typed retry, replay and loader limits. The full
six-way comparison above was a separate qualification run.

```powershell
npm.cmd test -- tests/iron-maw-browser.test.mjs tests/iron-maw-detours-browser.test.mjs tests/iron-maw.test.mjs tests/iron-maw-detours.test.mjs tests/handouts-browser.test.mjs tests/handouts.test.mjs
```
