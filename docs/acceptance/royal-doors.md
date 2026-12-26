# Royal doors walkthrough

Use PowerShell 7 in the repository root with Node 24 and dependencies
installed. This fixture works offline. Choose a fresh library path and
keep it for both restarts.

```powershell
npm.cmd run build && node tests/fixtures/play-mechanism.mjs tests/fixtures/royal-doors.json ./.scratch/doors-717-a/characters.json 0
```

Open the printed URL, create a Fighter with the default choices and start
**The Royal Doors**. Click the buttons or use Tab and Enter.

1. Examine the carved procession. Read the inscription and follow the
   work from the smith to the miner to the monarch. No roll is needed.
2. Go east and examine the seal. The forge and throne frame three discs
   showing pick, crown and hammer. Turn the right disc back once, then
   forward once. It goes to crown and back to hammer.
3. Turn the left disc back to hammer. Press the seal. The bolt scrapes,
   the way east stays closed and the other two symbols stay put.
4. Walk back to the gallery and return. Wait for the reply to finish.
   Press Ctrl+C in PowerShell, repeat the same command and open the new
   URL. Continue the adventure. The discs still show hammer, crown
   and hammer.
5. Turn the centre disc back to pick and the right disc back to crown.
   The way stays closed until you press the seal. Press it and watch
   the doors open. Cross to the throne room and return. Restart as in
   step 4. The doors stay open and the controls are gone.

The [browser tests](../../tests/royal-doors-browser.test.mjs) repeat the
walkthrough with a scripted DM. “Turn the left disc” needs clarification.
“Rotate the left disc to hammer” chooses the same legal turn as its button.
