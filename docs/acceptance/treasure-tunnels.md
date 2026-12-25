# A long level-one hoard

The [treasure rules](../rules/treasure.md#treasure) allow five gems or art
objects in a long adventure with a maximum recommended level of 1. Count
each item's catalogue value, even if a player can miss it. The 100 gp ceiling
includes coin and all gems and art objects, even those on opponents.

## Worked allocation

This example uses the full five-object allowance and leaves 60 gp on the
direct route. The [approved design for The Goblin King's Gold](../goblin-kings-gold.md#finds-and-purchases)
uses four objects and puts 75 gp on the direct route. A player who keeps
the crown can still spend 50 gp after selling the horn and gem.

| Place | Finds | Value |
| --- | --- | ---: |
| Foreman's office | 50 sp | 5 gp |
| Spider's nest | 50 sp | 5 gp |
| Barracks | 100 sp | 10 gp |
| Shrine | One `gem-10gp` | 10 gp |
| Crypt | One `gem-10gp` | 10 gp |
| Treasury | One `gem-10gp` in the chest, a drinking horn and a crown worth `art-25gp` each | 60 gp |
| **Total** | **200 sp, three gems and two art objects** | **100 gp** |

Deduct any carried coin from the 200 sp. Give each find its own item ID
even when several share a catalogue value. Keep the key separate. Town
excludes treasure that sets a story flag on pickup, so leave `sets` off
a crown the player may sell.

## Seeded browser walkthrough

Use Node.js 24.13 and npm 11 with the repository dependencies installed. From the
repository root in PowerShell 7, run

```powershell
npm.cmd run build && node tests/fixtures/treasure-tunnels.mjs
```

Open the printed local URL. This runs a test adventure with seed 1 and a
fresh library under `.scratch`. Use the buttons throughout. No AI key is
needed. Press Ctrl+C when finished.

1. In **Settings**, choose **Scarce** for **Items found** and **75%** for
   **Treasure found**. Go back, save a default Fighter and start **The
   Treasure Tunnels**.
2. Go to the **Alcove**. Examine the **Iron-Bound Chest**. The potion is
   missing but the **Cellar Key**, **Copper Crown** and **Blue Agate** are
   there. Examine the **Wall Niche** to reveal the **Drinking Horn**.
   Inspect the three valuables individually and take them and the key.
3. Return to the **Foot of the Stair**, leave, confirm and open the sheet.
   The crown and horn are worth 18 gp 7 sp 5 cp each and the agate 7 gp 5 sp.
4. Change **Treasure found** to **150%**. Go back and **Visit town**. The
   horn is quest property and has no sale offer. Sell the crown. Reload the
   page and check that the purse holds exactly 18 gp 7 sp 5 cp.
5. Start the same adventure again. Examine the chest and niche. The key is
   available again and none of the three valuables can be taken again.
   Leave as before. Check that the purse is unchanged and the agate and
   horn are still on the sheet. Only the agate has a sale offer in town.
