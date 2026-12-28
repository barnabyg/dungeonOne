# The Goblin King's Gold — Goblin Warrens walkthrough

[The adventure](goblin-kings-gold.md) continues across the drawbridge into the
[Halls of Stone](goblin-kings-halls.md). Use PowerShell 7 in the
repository root with Node 24 and dependencies installed. No AI key is needed.
Use a fresh library path for each run, keeping it and the seed for a restart.

```powershell
npm.cmd run build && npm.cmd run browser -- --characters ./.scratch/gold-warrens-736/characters.json --seed 0
```

Open the printed URL, create a default Fighter and start **The Goblin King's
Gold**. In the [mine](goblin-kings-mine.md), enter the Sorting Shed and
examine the sorting table, then the inspection latch. Take the inspection
walk to the Loading Bay. Add two baskets, try the brake and descend.

## Follow the crowns

1. From the Lift Landing, listen for voices at the Guard Post. You can
   go in or sneak. Testing the cook's bell first calls the sentry off
   the post, leaving the barracks guard in place. To bypass the post
   entirely, examine the smoky draught cloth,
   then the flue catch. Even if you first miss the catch with Investigation
   on seed 0, the clue opens the way without another roll.
2. Follow the flue into the Warrens and the yellow crowns east to the
   Great Chasm. You can skip the pens and farm. Look for the last crown
   pointing at the bronze gate. Find a Potion of Healing in the first-aid
   tin or leave it for later.
3. Read the sentry's warning and examine the Drawbridge winch. Before
   testing it, record what each part of the carving shows and which
   settings you would try. Zoom in, then choose **Read description**.
   Compare the two accounts and close the picture.
4. Lower the left and right levers, leaving the middle up. Try the winch.
   The bridge locks level without a sound from the watch. Look for the nicked crowns on the
   defaced seals before crossing directly to the [Hall of Kings](goblin-kings-halls.md#beat-grubnak-and-leave-empty-handed)
   to study the Hollow plinth. Alternatively, return without resetting
   the bridge and take the flue back to the landing.

## Call the watch

On a fresh run, follow steps 1–2. Lower only the middle lever. You can still
reach the rope bridge quietly. Return to the Warrens and come back. Wait for
the reply to finish and input to be enabled, press Ctrl+C in PowerShell, rerun
the same command and reopen the adventure at the printed URL. The middle
lever is still down. Examine the Drawbridge winch and check the rope on
the bell. Close the picture. The live clapper still hangs loose, the
warning is visible and the watch has yet to stir.

Try the winch. Footsteps answer on the rope bridge. Restart as above and
try again. The clapper still strikes, but no second sentry comes. Either
avoid the bridge or go there to fight a Goblin Warrior. After a win the
footfalls stop and another wrong test cannot bring the warrior back.
Raise the middle lever and follow step 4. Restart after success to check
that the crossing stays open.

## Choose a detour

Use a fresh path for each run. In fights attack with the mace and end
each turn after attacking.

- **Barracks** — change the final seed to 1. At the landing sneak into
  the Guard Post. Listen for boots and look between the bunks for weapons
  and a strongbox. Slip south into the Warrens. Go back through the post,
  defeat the Goblin Minion and enter the Barracks. Beat the Warrior, search
  the rack for a mace and dagger and open the strongbox for 50 sp. Return
  via the now quiet post and leave at the landing for 75 XP and 5 gp.
- **Prison Pens** — take the flue and follow the rattling chains.
  You can leave through the tunnel immediately. To help Borin, examine
  the loose hinge, take the pin and use it on the shackles. Ask about the
  next king, guard and armoury. Borin explains the nick in the crown. Use the pin on the tunnel catch to let him go.
  He repeats the tip about the stepped seam and leaves. Go back to the
  Warrens or take the exit. The rescue alone pays no XP. After sending
  Borin away, cross the drawbridge and inspect the gallery
  wall panel. His directions open the armoury without a roll.
- **Mushroom Farm** — take the flue and follow the stained bowls.
  Examine them before touching the crop. Study both surfaces. What has
  happened to the goblin? What would you do with the cap? Record your
  reasons, then choose **Read description**, compare and close. Take
  the potion from the drying rack. Return to the Warrens and re-enter
  the farm. Examine the bitter cap. Expect **No roll needed** and a
  second potion to take.
  On a fresh seed 4 run, skip the bowls and try Nature on the cap first.
  Expect 4 poison damage and no potion. Study the bowls, close and try
  the cap again. Take the potion. Reopen the bowls from **Journal**
  and close both views. Your health should be unchanged and there
  should be no extra potion. Return by the flue to rest at the landing.
- **Shrine** — take the flue and the path east. Cross the rope bridge
  without disturbing the watch. You can see a guard and the promise of
  silver before entering the Shrine. Beat the Warrior, examine the bowl
  and take 50 sp. Return by the rope bridge, Warrens and flue. Leaving
  at the landing earns 50 XP and 5 gp.

## Author checks

On seed 0 both bowls fit the 1100 × 850 browser window. The topknot
identified the same goblin on both sides of the rack. The cup's cross,
the bite out of the cap and the hand clutching the belly distinguished
the scenes without relying on red paint. Below, two arrows led from
the skull on the dark gills to the brewer peeling them off and tasting
a white piece. Zooming in showed the ribs lifting away from the pale
centre. **Read description** gave the same order and preparation.
The seed 4 check confirmed that reopening the bowls after taking the
dose neither healed the poison damage nor supplied a second dose.

In a 1100 × 850 browser on seed 0 the carving showed two leaves meeting
level, with the lifting ropes slack. Zooming and panning down and right
showed a separate rope knotted round the clapper below the bell's rim.
**Read description** distinguished all three ropes. The carving showed
no lever settings. The sentry's warning was still visible after closing,
even with the middle lever down. This was a design check. The owner's
first playthrough of the picture is pending.

The [browser journeys](../../tests/goblin-kings-gold-browser.test.mjs)
use the real server and an isolated library. The [design](../goblin-kings-gold.md)
assigns 10 gp to the Warrens and 5 gp to the mine. The hinge pin, weapons
and healing supplies sit outside the treasure budget. The full 26-room
map validates without layout warnings.

```powershell
npm.cmd run map -- goblin-kings-gold
```
