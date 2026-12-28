# Illustrated mechanisms

## Try the three pilots

Use PowerShell 7 at the repository root with Node 24 and dependencies
installed (`npm.cmd ci`). Set `OPENAI_API_KEY` for AI narration and typed
play. The button routes also work offline. This command builds the game
and starts a fresh level 2 Fighter with the ferry charter paid. It leaves
existing libraries alone.

```powershell
$pilot = ".scratch/pilot-$([guid]::NewGuid())"
$ada = Get-Content -Raw tests/fixtures/libraries/level-2-ada.json | ConvertFrom-Json -AsHashtable
$ada.characters[0].ferryCharter = 'paid'
New-Item -ItemType Directory $pilot | Out-Null
$ada | ConvertTo-Json -Depth 20 | Out-File -NoClobber "$pilot/characters.json"
npm.cmd run build && npm.cmd run browser -- --seed 1 --characters "$pilot/characters.json"
```

Open the printed URL and choose Ada. Use a fresh launch for each route.
To check continuation, wait for a complete reply and enabled input,
press Ctrl+C and run just `npm.cmd run browser -- --seed 1 --characters "$pilot/characters.json"`
in the same shell. Choose Continue. Keep the same library until you finish
checking that run.

1. **The Wreck of the Golden Eel**. Choose **Cross free**, then Keel
   Shelter → Split Rib → Inverted Lockers. Examine **Inverted lockers**.
2. **The Smugglers’ Lantern**. Follow Sheltered Beach → Boathouse →
   Flour Bench → Rock Arch → Shutter Gallery. Examine **Shadow study**.
3. **The Goblin King's Gold**. Go to Sorting Shed, examine Sorting table
   then Inspection latch. At Loading Bay and Mine Lift, examine and use
   the freight lift brake to reach Lift Landing. Examine Smoky draught
   cloth then Flue catch. Take the flue to Warrens. At Great Chasm use
   the drawbridge winch to cross to Dwarven Gate. In Hall of Kings,
   examine Hollow plinth then Stair pin. At Royal Doors examine **Royal
   seal**. The lift and bridge are puzzles on this route. Their room
   descriptions supply the evidence.

Examine the mechanism to open the interactive view directly. For the
shutter, close the separate study and examine **Shutter test**.
Confirm which part moves, where it is now and which button will test
it. Make one adjustment. Escape should return focus to **Examine**.
Expand **Text controls** in the room, change a setting and examine again.
Reopening the view should add no history entry. Only the named
test button should resolve an attempt. After a failure, compare the
setting and consequence before and after continuing.

Solve the puzzle with sound enabled. A two-note chime plays once, a gold
**Puzzle solved** banner appears and the result explains what opened.
With reduced motion, the banner appears without the animation. Close and
examine again, then restart and continue. The banner should remain and
the chime should stay silent.

## Browser review

Reviewed the three shipped adventures with Playwright in Chromium using
the routes above. Compared the rendered panels at 320 × 680, 390 × 850
and 1200 × 850 CSS pixels. Used touch emulation, Zoom in and Fit,
reduced motion, keyboard navigation and blocked picture requests.
Inspected names, descriptions and status text in the accessibility tree.
This checks what the browser exposes. Spoken delivery on a specific
screen reader, physical devices and player puzzle difficulty remain
unmeasured.

| Panel | Before testing | What a failed test showed |
| --- | --- | --- |
| Lockers | Turn arrows belong to the stamp. A marked socket and row/column readout locate the probe. The warning names the gong and Bandit beside **Press the stud**. | A blind press left an impression. A wired press reported the dent and destination of the Bandit. Repeated strikes called only one. |
| Shutter | The fixed sample and chalk outline flank the working plate on desktop. The sample sits above on mobile. The readout names the chip and hole. **Cast the shadow** is separate. | The projection and words identified light outside the ring and a mismatch at the corner. Turning cleared the projection. |
| Seal | Each wheel has its own arrows and emblem name. All three settings appear beside **Press the seal**. | The bolt scraped and gold lines joined wheels to figures. The links remained after another turn and restart. |

**Control defects fixed.** A queued handout close event could dismiss a
new panel. Closing and operating in the same task now leaves the panel
open after event delivery. On a wide touch viewport the stamp arrows
were below the scroll area at Fit. The fitted board now reserves space
for them. Both checks failed before the fixes and passed afterwards in
the [locker journey](../tests/golden-eel-browser.test.mjs).

**Outcomes.** No accidental attempts, lost settings or unexplained
failures observed. Drag cancellation and a stale second tab left the
confirmed probe alone. The stamp angle is local inspection. Real
settings agreed across room controls, pictures and restart. No answer
marker, unearned picture or premature result was visible. The panel
appeared only after its own evidence was examined. The seal worked
without studying the procession. Tab reached the attempt, Enter tested,
and Escape returned to the opener. Picture failure exposed the written
alternative. See also the [shutter journey](../tests/smugglers-lantern-browser.test.mjs)
and [royal doors journey](../tests/goblin-kings-gold-browser.test.mjs).

**Ready for expansion.** All three reuse the same feature opener,
dialog, zoom, text alternative, operation submission and status area.
The shutter and seal share bound rotation. The probe demonstrates a
single destination affecting two controls. Reuse these contracts for
the next mechanisms. A new kind of movement still needs a supported
renderer and validator before authors can bind it.

## Author a panel

Start with the [text mechanism](rules/modules.md#mechanisms). Define
positions, solution, disturbance and passage flags there once. Write
a discovery that conveys the fixed evidence without prescribing moves.
Use the source feature ID for the picture, even if another feature
hosts the controls. Keep ordinary text actions available without an
optional discovery. Journal recall is for reading only.

### Worked bindings and layers

- **[Sockets](rules/modules.md#illustrated-sockets)**. In
  [Golden Eel](../adventures/5e/golden-eel.json), `bank` supplies a
  2:1 handout. The left square rotates about its centre. The right
  square stays still. For a socket at (230, 264) in thousandths, place
  the centre 23% across the **right square** and 26.4% down. Bind
  `columns.control` to `rail` and `rows.control` to `height`. Check the
  row and column labels in the same order as their stops. Keep the
  probe, impression, dent and release out of the paint.
- **[Shutter](rules/modules.md#a-working-shutter)**. In
  [Smugglers’ Lantern](../adventures/5e/smugglers-lantern.json),
  `study` supplies two stationary crops. The working copy rotates about
  the sample centre with `plate`. The sample starts 14.6% across and
  22% down the full picture. A crop 30% wide and 45% high is square
  on that 3:2 picture. Check the cut corner against the mask at each
  quarter turn. Project the shadow and spot only on a confirmed cast.
- **[Discs](rules/modules.md#three-emblem-discs)**. In
  [Goblin King's Gold](../adventures/5e/goblin-kings-gold.json),
  `seal` supplies the relief. Align the three housing centres with the
  figures in artwork order. Bind `rotations` to `left`, `centre`, `right`.
  Leave emblems, moving bolt and revealed links to the overlay. Check
  that each arrow names the next emblem including across the wrap.

For bounded movement, use the [illustrated board](illustrated-boards.md).
The Iron Maw shows a pair of pins, independent indicators, a jam and
lasting damage, all authored in module JSON.
The Starless Menagerie uses [bounded sliders](illustrated-screen.md)
to move the spare screen across two runs and place its brace independently.

### Before accepting artwork

- [ ] Keep a source layer for each fixed surface, moving piece, mask
      and revealed effect. Export the static PNG the chosen panel
      expects. Follow [export and package](rules/modules.md#export-and-package).
      Never include a solved overlay in a background or handout.
- [ ] Check unique control IDs, complete position coverage, crop bounds,
      separated targets and supported effects. Load the module and
      resolve errors at the named feature and field. The loader cannot
      tell whether a painted socket is underneath its target.
- [ ] Compare the accessible label, discovery, current settings, risk and
      status with the picture. Try the route without optional clues,
      then block the picture. Check keyboard-only completion and focus
      after Escape. At narrow width try tapping, dragging, cancelling,
      zooming and fitting with reduced motion.
- [ ] Adjust both ways and alternate text and illustration. Check that
      no movement tests anything. Fail, leave and continue. Check the
      evidence, repeat any disturbance and verify its encounter only
      once. On a fresh run solve quietly and traverse both ways.
- [ ] Run `npm.cmd test -- --modules golden-eel` with your module ID and
      `npm.cmd run check:package`. Check clues separately from control
      problems. A balance run can demonstrate reachability alone.
