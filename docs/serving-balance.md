# Serving balance

[The Giant’s Banquet](../adventures/5e/giants-banquet.json) uses two
placement targets on the same [illustrated mechanism](illustrated-mechanisms.md).
The rack holds the choices and the pan shows the current pair.

## Bind pieces to a destination

Give a binding a `target` to make its stops interchangeable pieces.
For the plate, keep the stops in the same order as the text control.

```json
{
  "control": "plate",
  "stops": [
    { "x": 120, "y": 522, "label": "Brass" },
    { "x": 300, "y": 522, "label": "Tin" }
  ],
  "target": { "x": 320, "y": 318 }
}
```

Centre the target over the fitted piece. Leave at least 130 units between
centres on one axis, including the other binding’s stops and target.
A drop outside the matching ring cancels. Tapping or pressing Enter on
a piece places it directly. From one plum, choose the pie in a single
move. The text controls still offer **Next helping** to step through
the rack and **Place Pie** to skip straight to the pie.

## Draw the fit

On the 1000 × 600 board, centre both plates at x = 320. The pan spans
165–475. The tin ellipse spans 199–441. The brass ellipse spans 124–516,
reaching the gong at its left edge. Check both extremes with every helping.
Paint the pan first, then the plate, then the food. Add the front lip last
as a foreground mask to cover the lower edge of the plate without hiding
the ends. Give a piece a null frame where it disappears, as with the second
plum. Keep the written description equivalent to the drawn clearances.

Use separate stacks for confirmed outcomes. `disturbance` marks contact
at the gong and leaves the beam still. `damage` marks the lasting dent.
Use `damageText` to describe the dent and snapped cord after the first strike.
For an ordinary `failure`, mask the weighing area and draw the raised tray
and lowered weights. Bind the raised pieces to the same controls so their
appearance survives the change of height. Keep the gong outside that mask.
`success` marks the level beam and released lift. The engine decides which
stack applies. Keep optional discoveries like **Serving weights** separate.

## Playtest

From the repository root in PowerShell 7 with Node 24 and dependencies
installed, launch a fresh level 4 Fighter. Buttons work offline.
Set `OPENAI_API_KEY` for AI narration and typed play.

```powershell
$banquet = ".scratch/banquet-$([guid]::NewGuid())"
New-Item -ItemType Directory $banquet | Out-Null
Copy-Item tests/fixtures/libraries/level-4-ada.json "$banquet/characters.json"
npm.cmd run build && npm.cmd run browser -- --seed 1 --characters "$banquet/characters.json"
```

Choose Ada and The Giant’s Banquet. Follow Flour Pantry → Under the
Dresser → Chopping Block → Split Board → Dumbwaiter. Open **Operate
Serving balance** before examining the plan.

1. Drag Brass onto the plate ring and tap Two plums. No sound or tilt
   should occur. Choose **Weigh** twice. The lip hits first and only one
   scavenger answers.
2. Close the panel and return to Split Board. Wait for the input to
   re-enable. Press Ctrl+C and rerun the browser command in the same shell
   with the same library. Continue and return to verify the dent, brass
   plate and two plums.
3. Choose Tin, then **Weigh**. The tray rises. Choose Pie and **Weigh**.
   The level beam releases the lift. Ride to Serving Hatch and back.
   Return through Serving Hatch → Fork Bridge → Pepper Mill → Dripping Pan.
   Expect one Bugbear Warrior there.
4. On a fresh run, keep Tin and drag Pie directly to the helping ring. Weigh once.
   The lift opens and the Dripping Pan is empty.
