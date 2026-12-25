# Freight lift walkthrough

Use PowerShell 7 in the repository root with Node 24 and the dependencies
installed. This test adventure works offline. Use a fresh library for each
playthrough. Keep the same path for both restarts.

```powershell
npm.cmd run build && node tests/fixtures/play-mechanism.mjs tests/fixtures/freight-lift.json ./.scratch/lift-715-a/characters.json 0
```

Open the printed URL. Create a Fighter with the default choices and start
**The Freight Lift**. Use Tab and Enter on the buttons or click them.

1. Go east into the Loading Bay and examine the freight lift. Read the
   plate and the pointer. An empty basket is too light. Try the lift. The
   brake holds and the way down stays closed.
2. Add ore once. Return to the entrance and walk back. The basket still
   contains one lump. Wait for the reply to finish, press Ctrl+C in
   PowerShell, run the command again and open the new URL. Continue the
   same adventure. The pointer still reads too light.
3. Add ore twice more. The pointer passes through balanced to too heavy
   and there is no more ore to add. Try the lift again. The brake holds.
   Remove ore once. The pointer reads balanced and the way down stays
   closed until you try the lift.
4. Try the lift. The cage now runs freely and the controls disappear.
   Descend to the landing and come back up. Restart as in step 2. The
   cage still works. Return to the entrance and leave for victory.

The [browser tests](../../tests/freight-lift-browser.test.mjs) also play the
same journey with a scripted DM. The [module rules](../rules/modules.md#mechanisms)
explain how to author the controls.
