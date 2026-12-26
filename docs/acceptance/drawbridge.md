# Drawbridge walkthrough

From the repository root in PowerShell 7 with Node 24 and dependencies
installed, start the offline fixture. Use a fresh library path, then
keep that path for each restart.

```powershell
npm.cmd run build && node tests/fixtures/play-mechanism.mjs tests/fixtures/drawbridge.json ./.scratch/drawbridge-716-a/characters.json 0
```

Open the printed URL, create a Fighter with the defaults and start
**The Drawbridge**. Use Tab and Enter or click the buttons.

1. Go east to the Great Chasm. All three levers are up. Read the scratch
   marks and examine the winch for the carving. Try the winch. A raised
   leaf strains against its line. There is no crossing yet.
2. Lower the middle lever. The clapper hangs loose. Walk south onto the
   empty rope bridge, then come back. Wait for input to be enabled,
   press Ctrl+C in PowerShell, rerun the command, open the new URL and
   continue the same adventure. The middle lever is still down.
3. Try the winch. The clapper trips the catch and footsteps answer on the
   optional rope bridge. The controls remain safe. Restart as in step 2.
   The boot marks and lever positions remain. Try again. The drum sounds
   but no more footsteps answer.
4. Lower the left lever. Its rope slackens and its leaf dips. Raise the
   middle lever to bind the clapper, then lower the right lever. The other
   leaf dips. Try the winch. The bridge locks level and the controls vanish.
5. Cross east to the Dwarven Gate and return. Restart as before. Cross
   again without operating the winch, then return to the Warrens and leave
   for victory.

On another run, go straight from step 1 to lowering both outer levers
and trying the winch. The optional rope bridge remains empty. With the
watch called, going south instead meets a Goblin Warrior.
The [browser tests](../../tests/drawbridge-browser.test.mjs)
also exercise the controls through a scripted DM.
