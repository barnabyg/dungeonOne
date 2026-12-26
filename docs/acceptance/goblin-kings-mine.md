# The Goblin King's Gold — Abandoned Mine walkthrough

[The adventure](goblin-kings-gold.md) continues through the
[Goblin Warrens](goblin-kings-warrens.md) to the [Halls of Stone](goblin-kings-halls.md).
Defeat Grubnak, enter his treasury
and leave alive for victory. Earlier departures keep eligible finds and
encounter XP without paying the victory award.

Use PowerShell 7 in the repository root with Node 24 and the dependencies
installed. No AI key is needed. Start with a fresh path for each run.
Reuse the same path and seed for a restart.

```powershell
npm.cmd run build && npm.cmd run browser -- --characters ./.scratch/gold-mine-725/characters.json --seed 0
```

Open the printed URL, create a Fighter with the defaults and start
**The Goblin King's Gold**. Click buttons or use Tab and Enter.

## Follow the rails without fighting

1. Examine the haulage sign, then follow the rails into the Sorting Shed.
   Listen for a dagger tapping at the Cart Tracks. You can sneak or go
   straight in. Stay in the shed. The map has no shortcut to the lift yet.
2. Try Investigation on the inspection latch. On seed 0 the grating stays
   shut. Examine the sorting table and then the latch. The walk appears
   without another roll. Take it to the Loading Bay. You can also go
   straight from the table to the latch and skip the roll entirely.
3. Examine the freight lift brake. Read the beam and try the brake with
   one basket. The needle is high. Add a basket, go back to the shed
   and return. Wait for the reply to finish, press Ctrl+C in PowerShell,
   repeat the command and open the new URL. Continue the same adventure.
   The pan still holds two baskets.
4. Add twice. Try the brake while too heavy, remove one basket and try
   again at level. The brake slides free. Descend to see the fires, come
   back up and restart as above. The lift stays open both ways. Examine
   the first-aid tin for a Potion of Healing or leave it untouched.
5. Leave by the landing's escape shaft or retrace the walk to the entrance.
   Both offer rest and departure. With no silver you get **Back in
   daylight** and no XP.

## Explore the detours

Use a fresh path for each run. In a fight attack with the mace and end
each turn after attacking. Both detours start by going from the shed to
the Cart Tracks and defeating the Goblin Minion. As an alternative,
test the cart release in the shed first. The watchman and his wages key
move to the rim of the shaft, leaving the tracks clear. Listen for the
dagger at the spur before you step out onto the rim. If you've already
met him, he stays put.

- **Foreman's Office** — change the final seed to 1. Examine the goblin's
  body and take the wages key. Return to the shed, where the tapping
  has stopped. Unlock the hatch and enter the office. Try Investigation
  on the false bottom before examining the desk. After the miss, read the
  desk's note, take the savings and try the false bottom again. The clue
  reveals a Potion of Healing without a roll. Return to the entrance,
  take a long rest and leave. The character sheet shows 2 gp and 25 XP.
- **Abandoned Shaft** — use seed 0. Examine the condemnation board, then
  approach the safe rim. Inspect the webbed pack for signs of equipment.
  You can still turn back while the strands tremble. Enter the nest,
  defeat the Spider and search the cocoon. Take the shortsword and silver.
  Rejoin the rails via the rim. The lift remains accessible. Leave by
  the entrance to see 3 gp and 35 XP on the sheet.

## Author checks

The [browser journeys](../../tests/goblin-kings-gold-browser.test.mjs)
exercise these routes through the real server with isolated libraries.
The [approved design](../goblin-kings-gold.md) assigns the mine 20 sp
in the desk and 30 sp in the cocoon. Together they use 5 gp of the
100 gp budget. The wages key, shortsword and two potions have no share
of that budget. The entrance and landing hold no loot.

```powershell
npm.cmd run map -- goblin-kings-gold
```

The tool validates the module and its budget. The mine and landing
match rooms A–H and the first eight passages of the approved sketch.
