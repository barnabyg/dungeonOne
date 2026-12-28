# Spare screen

## Author two bounded sliders

In [The Starless Menagerie](../adventures/5e/starless-menagerie.json),
the `screen` feature at Track Crossing uses two board bindings. Its
text controls already define every legal step. Keep each binding's
`stops` in **control position order**, even on a reversed axis.

| Control | First stop (x, y) | Second stop (x, y) | Room actions |
| --- | --- | --- | --- |
| Screen (`slide`) | Thorn (435, 120) | Reed (155, 120) | Slide to Reed / Slide to Thorn |
| Brace (`brace`) | Head (900, 180) | Foot (900, 420) | Lower to Foot / Raise to Head |

Give each stop a unique short name. The selected button indicates
the current position. A player can drag between stops, tap a destination,
or Tab to it and press Enter or Space. Escape returns to the room
controls. Both routes change one setting by one step. There is no wrap
at either end. Only **Test the screen** tries the support.

The screen, crossbar and band follow `slide` together. The wire stays in
front of the Thorn run. The separate side view lets the brace move at
either run without obscuring the split and the channel. Describe the
fixed evidence in words too. Keep the Gate plan in `handouts` so its
tracks and legend appear only after examination.

Keep response layers out of the starting drawing. The slipped brace
belongs to `failure`, the open catch to `success`. Separate the brief
`disturbance` at the wire from the lasting `damage` to the gong. Use
`damageText` to describe the crack after the first strike. These layers
illustrate confirmed results. The mechanism owns the rules.

## Playtest

Use PowerShell 7 in the repository root with Node 24 and dependencies
installed (`npm.cmd ci`). Set `OPENAI_API_KEY` for AI gameplay. Button
actions also work offline.

```powershell
$screen = ".scratch/screen-$([guid]::NewGuid())"
New-Item -ItemType Directory $screen | Out-Null
Copy-Item tests/fixtures/libraries/level-5-ada.json "$screen/characters.json"
npm.cmd run build && npm.cmd run browser -- --seed 1 --characters "$screen/characters.json"
```

1. Open the printed URL. Choose Ada and **The Starless Menagerie**.
   Follow Pinprick Sky → Silver Rail → Sand Cast → Track Crossing.
   Open **Operate Spare screen** before examining Gate plan. Check for
   Thorn and Head, the wire and the hunter warning.
2. Drag Thorn to Reed. No gong or stair release should follow. Test at
   Head. The brace should slip. Close and use **Lower to Foot** in the
   room. Reopen and check Reed and Foot.
3. After the reply finishes and input is enabled, press Ctrl+C. Run
   `npm.cmd run browser -- --seed 1 --characters "$screen/characters.json"`
   in the same shell. Continue and check both settings. Test to release
   the stair. Walk to Keeper’s Stair and back. No further test is offered.
4. Visit Sand Cast → Shed Antler → Armoury. Expect no hunter. On a
   fresh launch, test twice at Thorn before step 2. Expect one clang,
   a lasting crack and one Bugbear Warrior in the Armoury.
