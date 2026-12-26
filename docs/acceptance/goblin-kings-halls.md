# The Goblin King's Gold — Halls of Stone walkthrough

The expedition is [available from the character sheet](goblin-kings-gold.md).
Start in the repository root with PowerShell 7, Node 24 and dependencies
installed. No AI key is needed. Use a fresh library path for each scenario.

```powershell
npm.cmd run build && npm.cmd run browser -- --characters ./.scratch/gold-seal-727/characters.json --seed 0
```

Open the printed URL, create a Fighter with the defaults and start **The
Goblin King's Gold**. Use the buttons or Tab and Enter. In a fight attack
with the mace and end the turn after each attack unless directed otherwise.

## Reach the gallery

1. In the [mine](goblin-kings-mine.md), go to the Sorting Shed. Examine the
   sorting table, then the inspection latch. Take the inspection walk to the
   Loading Bay. Add two baskets, try the brake and ride down.
2. At the Lift Landing examine the draught cloth, then the flue catch. Take
   the flue into the [Warrens](goblin-kings-warrens.md) and follow the
   painted crowns to the Great Chasm. Lower the left and right levers,
   leaving the middle up. Try the winch.
3. Cross to the Dwarven Gate and descend to the Hall of Kings. The gallery
   offers rest and an exit. Listen for a scimitar between the pillars.
   Leave the Carved procession unexamined for the first run.

## Beat Grubnak and leave empty-handed

1. Examine the hollow plinth, then the stair pin. Take the masons' stair
   straight to the Royal Doors. Before examining the seal or turning a
   disc, read the inscription beside the controls. Choose an emblem for
   each carving and explain why. Match the discs to the figures and press
   the seal. The bolt should draw back on the first try.
2. Enter the Throne Room and defeat Grubnak. The adventure continues
   with the treasury lock still shut. Examine his body, take the treasury key and unlock the door. The
   objective is still in progress.
3. Enter the Treasury. The objective is complete. Examine the chest to
   see the caravan gold and leave it where it is. Take the Service Passage
   to daylight. Leave without a warning. The sheet shows a level-two
   Fighter with 350 XP, including 50 for Grubnak and 300 for the victory.

## Try another approach

Return to the gallery on a fresh run for each of these. Change only the
library path and the final seed in the launch command. To restart, wait
for the reply to finish and the controls to become available. Press Ctrl+C,
rerun the same command and continue the adventure at the new URL.

- **Seed 0, read the procession.** Examine the Carved procession. The
  inscription names the royal seal. The smith holds a hammer, the miner
  wields a pick and the ruler wears a crown. Find them over the left,
  centre and right discs respectively. Turn each disc back once and
  press the seal. The doors open.
- **Seed 0, sneak and retreat.** Skip the procession again. Try Investigation
  on the stair pin before examining the plinth. After the miss, examine
  the plinth and pin in order to open the stair without another roll.
  Turn only the left disc back and click **Press the seal**. The bolt
  scrapes, the doors stay shut and gold lines link the discs to the
  carvings. Return to the gallery, revisit the doors and restart.
  The relief and gold lines are still visible and the left disc still
  shows the hammer. Use Tab and Enter to turn the centre and right discs
  back and press the seal. Sneak into the Throne Room.
  You can see the king but cannot take the crown or open the treasury.
  Return by the stair and leave at the gallery for 0 XP.
- **Seed 7, use the room.** Open the doors as on the direct route. Enter
  the Throne Room, use the loose rug with Athletics, end the turn and flee
  to the Royal Doors. Restart and return through the open doors. The king
  still bars the way and the rug action is spent. Win with the mace and
  recover the key.
- **Seed 8, risk the crypt.** Try Investigation on the wall panel. After
  the miss, examine the floor scratches, then the panel. The stepped seam
  lets you in without a roll. Take the chain shirt from the armour stand
  and return without equipping it. Fight in the Hall of Pillars, examine
  the barricade and enter the crypt. Hear the bones rattle and inspect
  the effigy before entering the tomb. Defeat the Skeleton and take the
  agate from the casket. Return to the gallery for a long rest. Go through
  the quiet pillars to the Royal Doors, take the potion from the tin,
  open the doors and defeat Grubnak. Examine the throne back for the
  crown. Take it, search the king, take the key and unlock the treasury.
  Inside, examine the chest, gem case, drinking stand and wrapped prize
  separately. Take the gold, turquoise, drinking horn and potion. Restart
  and leave by the Service Passage. Expect 450 XP, 15 gp, the four
  valuables and the shirt.
- **Seed 1, sell and return.** Follow the direct route. After winning the
  fight take the crown and the key. Return to the gallery before entering
  the Treasury. Leave despite the warning for 50 XP. Visit town, sell the
  crown for 25 gp and reload. Start this adventure again on the same
  character and beat the king again. He yields another key but the crown
  is gone.
  Enter the Treasury, take only the chest gold and restart. Retrace the
  stair and leave at the gallery. This time there is no warning. The sheet
  shows 350 XP and 40 gp. Repeat once more. The gold and crown stay gone,
  the horn is still available and leaving without it adds no XP or coin.

The [browser journeys](../../tests/goblin-kings-gold-browser.test.mjs)
also cover Borin's directions, abandonment and defeat. The
[replays](../../tests/goblin-kings-gold.test.mjs) verify 450 XP and 75 gp
through the three watches, or 660 XP and 100 gp with all nine fights,
including the sentry called by the bridge. These sums include the sale
value of each recovered gem and art object. The [approved map](../goblin-kings-gold.md)
matches all 26 rooms and 28 passages. The Halls hold 85 gp of the 100 gp
budget, including the optional 10 gp agate. Check the map and budget with

```powershell
npm.cmd run map -- goblin-kings-gold
```
