# Tide Sluice

Run from the repository root in PowerShell 7 with Node 24 and dependencies
installed (`npm.cmd ci`). The buttons work offline. Set `OPENAI_API_KEY` for
typed gameplay and AI narration.

```powershell
& {
  $run = ".scratch/sluice-$([guid]::NewGuid())"
  New-Item -ItemType Directory $run | Out-Null
  Copy-Item tests/fixtures/libraries/level-3-ada.json "$run/characters.json"
  Write-Host "Continue with npm.cmd run browser -- --seed 6 --characters $run/characters.json"
  npm.cmd run build && npm.cmd run browser -- --seed 6 --characters "$run/characters.json"
}
```

Open the printed URL. Choose Ada and **The Drowned Cathedral**.

1. Walk through the shelter to the belfry. Examine the tide section, then
   follow the braid east. **Operate Sluice controls** should offer just the
   section as a reference. Close with Escape. Examine the sluice plate and
   reopen to see both. On a fresh run skip either or both drawings.
2. Drag **High** to **Low**. The brass port moves and the water stays still.
   Close, choose **Raise the port** in the room and reopen. High is selected.
3. On the quiet route, tap **Nave** and **Test the sluice**. Air whistles
   above the water. On a fresh run leave the stop at **Sea** and test twice.
   The stop blocks the flap both times. The first blow dents it and summons
   one sentry. Wait for enabled input, stop with Ctrl+C, run the printed
   continuation command and choose Continue. The dent should remain.
4. Choose **Nave** if necessary, then **Low**. Test. The sump drains and the
   grille lifts. Take the stair and come back. The controls stay locked.
   Return to the belfry, pass the diver and reach the Chain Anchor. Expect
   one Ghoul on the noisy route and none on the quiet route.

## Draw the confirmed outcome

See the [illustrated board guide](illustrated-boards.md) and the `controls`
feature in [drowned-cathedral.json](../adventures/5e/drowned-cathedral.json).
The section and hinge detail use only the two bounded controls and the
evidence in the room description. List the optional `section` and
`sluice-plate` references separately in `handouts`.

Keep the water in the base layers fixed. The engine picks one authored
response on test. Draw contact alone for `disturbance`, a pale air trail
above the double scar for `failure`, and a blue trail through the sump with
the nave emptied for `success`. The separate `damage` layer follows the stop
so the dent survives a change of sides. These are illustrated stills.
No flow calculation or second copy of the solution is needed.
