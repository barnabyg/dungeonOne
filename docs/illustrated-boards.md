# Illustrated boards

A board is a working diagram attached to a [text mechanism](rules/modules.md#mechanisms).
It opens from the feature whenever the engine offers operations. A solved board
can still be inspected. Text controls and the board share the same settings.
The adventure alone decides which moves it offers, which settings succeed and
when an encounter appears.

## Try the throat winch

From the repository root with PowerShell 7, Node 24 and dependencies installed
(`npm.cmd ci`), launch a fresh level 2 Fighter. Buttons work offline.
Set `OPENAI_API_KEY` for typed gameplay and AI narration.

```powershell
& {
  $run = ".scratch/maw-$([guid]::NewGuid())"
  New-Item -ItemType Directory $run | Out-Null
  Copy-Item tests/fixtures/libraries/level-2-ada.json "$run/characters.json"
  Write-Host "To continue later, run npm.cmd run browser -- --seed 0 --characters $run/characters.json"
  npm.cmd run build && npm.cmd run browser -- --seed 0 --characters "$run/characters.json"
}
```

Open the printed URL. Choose Ada and **The Iron Maw**. Walk through the shelter
to the Iron Band. Examining the jaw casting adds a reference to the board.
Skip it on a second run to check that the winch remains usable.

1. Follow the chain to the throat winch and choose **Examine Throat winch**.
   A bright strip marks wear on each ear. Drag **Right above** to **Right below**.
   Only the pin should move. Press Escape and check the room text.
2. Reopen and **Test the winch**. The right takes the load first and the left
   jams. Both pins remain below. Wait for the reply, stop with Ctrl+C, run
   the printed continuation command and choose Continue. The jam should remain.
3. Choose **Left above** and test. The bars clear and you can travel through
   the gate in either direction. Follow the stair to the span head, gallery
   and signal rope. The rotten boards are still dangerous. No guard should
   block the rope.
4. On a fresh run, test at the initial settings. The right slips and the
   bell rings. A score and spent bell remain even after the settings change.
   Test again. Only one guard should be at the rope after you release the gate.

## Bind a part to a control

In [iron-maw.json](../adventures/5e/iron-maw.json), find the `winch` feature.
Its `mechanism.visual` has `kind` set to `board`, an accessible `description`,
a short `warning`, optional evidence listed in `handouts` (use `[]` for none),
`bindings`, `layers` and `effects`. Only discovered handouts appear. Supply
feature IDs, never paths or URLs. Package each handout using the normal
[artwork checks](illustrated-mechanisms.md#before-accepting-artwork).

The binding below follows the left control’s two positions in order.

```json
{
  "control": "left",
  "stops": [
    { "x": 100, "y": 367, "label": "Left below" },
    { "x": 100, "y": 225, "label": "Left above" }
  ]
}
```

Coordinates are integer centres on a 1000 × 600 surface, measured from the
upper left. Each stop reserves a 130 × 130 square. Keep these squares on the
surface and separate. Use short, distinct labels. A binding may have a
descriptive group `name`. Bind each bounded control once. For interchangeable
pieces supply a separate `target` point with `x` and `y` for the receiving
ring. It reserves the same space as a stop. The player can tap or press
Enter on an available choice instead of dragging. Long tracks still move
one offered step at a time. See the [serving balance](serving-balance.md)
for two independent placement targets and a foreground mask. The
[test lip](last-furnace.md#draw-the-lip-and-fit-the-spout) combines a
placement target with a bounded slider and draws the confirmed bead route.

A layer paints one part. The left ear is centred at y = 296. The brass shaft
sits on the selected side of it. A second layer moves the pin head with the
shaft. Keep the ear and its wear fixed while adjusting.

```json
{
  "id": "left-pin",
  "control": "left",
  "frames": [
    { "x": 218, "y": 367, "width": 126, "height": 26, "paint": "brass" },
    { "x": 218, "y": 225, "width": 126, "height": 26, "paint": "brass" }
  ]
}
```

- Paint layers back to front, including foreground covers. Use a unique
  layer ID across the board and all effects. Fixed layers omit `control` and
  have one frame. Bound layers have one frame per position, with `null`
  wherever the part disappears. At least one frame must be visible.
- Keep the complete frame inside the surface. Set `shape` to `box` (default),
  `oval`, `line` (descending from left to right), `rise` (ascending) or
  `text`. A label is required for text and optional elsewhere. Use `brass`,
  `iron`, `wood`, `stone`, `ink`, `paper`, `red`, `blue` or `green` for
  `paint`. The browser draws these shapes locally.
- Supply layer lists for `effects.failure` and `effects.success`. Include
  `effects.disturbance` when the mechanism has a disturbance. It depicts the
  repeatable physical result, such as a slipped block. After confirmation the
  first shape appears before the rest, unless reduced motion is requested.
  At every applicable setting, at least one layer in each effect must be
  visible. Individual layers may be hidden.
  Make the final still readable on its own. The next adjustment clears
  failure feedback. When a failed test can follow different routes, add
  a short `description` to a frame in `effects.failure` for each route.
  The status announces only descriptions on the confirmed frames.
- Put lasting marks in `effects.damage` and describe them in
  `effects.damageText`. The first strike uses the engine's disturbance text.
  Subsequent visits show the damage. Never put future outcomes or undiscovered
  evidence in the base art, labels or descriptions. Compare the still with
  the room text and the announced result at every setting.

## Drive indicators from a control

The [freight lift brake](../adventures/5e/goblin-kings-gold.json) uses one
binding, `baskets`. Its five stops show how many baskets sit on the pan.
Each stop changes the setting by at most one. Bind the needle and its collar
to that same control and give them matching vertical coordinates in each
frame. Keep the brass the same colour throughout. The notch stays fixed
at y = 318. No separate needle setting needs saving.

| Baskets on pan | Baskets on floor | Needle y |
| --- | --- | --- |
| 0 | 4 | 108 |
| 1 | 3 | 178 |
| 2 | 2 | 248 |
| 3 | 1 | 318 |
| 4 | 0 | 388 |

Give each basket one location in every frame. Its ore and hoop travel with
it. Compare all five stills with the control’s position text, counting four
baskets each time. Reserve the jam and release labels for confirmed attempts.

### Try the freight lift

From the repository root with PowerShell 7, Node 24 and dependencies installed
(`npm.cmd ci`), start a fresh library. Buttons work offline. Set
`OPENAI_API_KEY` for typed gameplay and AI narration.

```powershell
& {
  $run = ".scratch/lift-$([guid]::NewGuid())"
  New-Item -ItemType Directory $run | Out-Null
  Write-Host "To continue later, run npm.cmd run browser -- --seed 0 --characters $run/characters.json"
  npm.cmd run build && npm.cmd run browser -- --seed 0 --characters "$run/characters.json"
}
```

1. Open the printed URL, create a Fighter and start **The Goblin King’s Gold**.
   Go to the Sorting Shed. Examine the sorting table, then the inspection
   latch. Follow the inspection walk to the Loading Bay. Examine the brake.
2. In the board that opens, drag **1 on pan** to **0 on pan**.
   The needle rises. **Try the brake** should jam it, leaving the pan empty.
3. Press Escape, expand **Text controls** and **Add a basket** twice. Wait for the reply, stop with
   Ctrl+C, run the printed continuation command and continue. Reopen the
   board. Two baskets should be on each surface.
4. Tap **3 on pan**, then **4 on pan**. The needle passes the notch and
   the cage stays locked. Try again. All four baskets remain on the pan
   after the jam.
5. Use Enter on **3 on pan** and then **Try the brake**. The cage releases.
   Ride to the Landing and back. The brake stays open after restarting.

## Link a lever to several parts

The [drawbridge winch](../adventures/5e/goblin-kings-gold.json) has one binding
for each lever. Each binding lists its up and down stops in the order of the
control’s positions. A single adjustment moves every layer with that control
ID. For example, follow `left` through these layers.

| Layer | Up | Down |
| --- | --- | --- |
| `left-grip` and `left-handle` | Above the pivot | Below the pivot |
| `left-rope` | Straight to the raised leaf | Hangs from the wheel |
| `left-slack` | Hidden | Completes the bend to the ring |
| `left-ring` and `left-leaf` | High | Low |
| `left-load` in `effects.failure` | Strain | Hidden |

The right lever mirrors the left. The middle lever binds or frees the
clapper. Keep the stone carving in `handouts` so the working parts move
independently and the carving stays hidden until examined. Only a confirmed
winch attempt shows strain, a tripped catch or a lock. Put the lasting
evidence of the watch in `effects.damage` and `effects.damageText`.

### Try the drawbridge

Use the [freight lift launch command](#try-the-freight-lift) and follow its
route to the Lift Landing. Examine the draught cloth, then the flue catch.
Go to the Warrens and the Great Chasm.

1. Examine **Drawbridge winch**. Drag **Left up** to
   **Left down**. The rope sags and the leaf dips. **Try the winch**.
   Only the raised right leaf should strain.
2. Close the board, expand **Text controls** and choose **Lower right lever**.
   Reopen the board and expand **Drawbridge winch** below the controls to
   compare the carving with the working bridge. Both leaves should be low.
   **Try the winch** with the clapper bound. Cross to the Hall of Kings and
   back. The bridge stays locked level and the rope bridge stays quiet.
3. On a fresh run, tap **Middle down**. The clapper hangs loose and the
   watch stays away. **Try the winch**. The catch trips and footsteps answer.
   Once input returns, stop with Ctrl+C and run the printed continuation
   command. Check the boot marks. Try again. Only one Goblin Warrior should
   be waiting on the rope bridge. After defeating it, return, raise the
   middle lever, lower both outer levers and try again. The crossing opens
   and the marks remain.
