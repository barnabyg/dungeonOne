# The Abandoned Delve · The Last Payday

[Design #686](https://github.com/barnabyg/dungeonOne/issues/686) and [build #688](https://github.com/barnabyg/dungeonOne/issues/688). Owner playthrough pending.

## Play before reading the spoilers

Use PowerShell 7 in the repository root with Node, dependencies installed and
`OPENAI_API_KEY` set for narrated gameplay. Button play works offline.
Each launch below makes a fresh level-2 Ada without touching the usual library.

```powershell
$dir = ".scratch/payday-$([guid]::NewGuid().ToString('N'))"; New-Item -ItemType Directory -Path $dir | Out-Null; $paydayLibrary = Join-Path $dir 'characters.json'; Copy-Item tests/fixtures/libraries/level-2-ada.json $paydayLibrary; npm.cmd run build && npm.cmd run browser -- --seed 0 --characters $paydayLibrary
```

Select Ada, start **The Abandoned Delve** and play normally. Check that the
objective line initially says “Objectives in progress”. Before choosing what to
do at the vault, check the journal. Can you tell what you stand to gain and lose?
Before leaving, check whether the objective line and journal agree with what
you want to do. These two decisions are the useful human acceptance checks.

For continuation wait for a complete reply and enabled controls, press Ctrl+C,
then run `npm.cmd run browser -- --seed 0 --characters $paydayLibrary` in the
same shell. Keep the fresh library command for a new run.

## Spoilers and branch checks

The [seeded browser routes](four-module-release.md) cover both the Fighter
relief and Rogue bargain. In the Fighter route, read the rack and table after
the guard fight. Pick up the rope from the porter's lodge before going down
the well. The chaplain's letter and Vale’s own account should change how you
read the ledger. The key has two distinct actions at Shaft Bottom.

- Let Vale go. He takes the only roll and leaves the key. Reopen the door, take
  the wages and escape for **An Honourable Agreement**. Without wages, this is
  an early escape. A second deal or a muster should be impossible.
- Unlock the vault yourself. After winning, taking only the garnet and leaving
  gives **A Debt Outstanding**. The complete status recognises an alternative
  resolution and never claims the money was recovered.
- Take the wages as well. The line shows **Objectives 1 of 1 (Garrison’s pay)**.
  Leave now for **The New Castellan**. Check that the journal distinguishes the
  written roll on Vale’s body from the packets in the chest.
- Take the roll and return to the Gate Hall. Use the roll on the bell. The
  full 80 gp at normal treasure settings goes to the men. Listen for “Two
  rooms” if the table was examined. The one-line recovery survives payment.
  Leave for **The Last Payday**. Each resolution shares the same 600 XP step.

Pip accepts either his knotted pouch from the ossuary satchel or compensation
through his receipt at the well after rescue. Only one payment is possible.
The silver mask now belongs to the web-crypt detour. Neither optional dangerous
fight is required to understand the story.

## Blind observations

These are agent observations, not human enjoyment ratings. Three agents
independently played fresh Ada, seed 0, through a temporary text adapter using
the real 5e runtime, projected actions, room text and journal conclusions.
The adapter displayed conclusions automatically. In the browser a player must
open the journal. The adapter also allowed batches of numbered actions. A
renumbered control caused an accidental armour sale in the investigative run.
Do not use these runs to estimate human survival or journal usage.

| Route | Recorded before the decision | Result |
| --- | --- | --- |
| Direct | Sneaked past Tom. Identified the wages, Vale’s lie and the irreversible loss of the roll, then chose to fight. | Took wages and gem, skipped the roll and escaped. Predicted the unpaid watch in The New Castellan. The adapter initially misrepresented the alternative completion after Vale’s death. Its display was corrected. |
| Ordinary | Wanted the watch paid, spared Tom, distinguished the lord’s gem from the wages and understood the risk of releasing Vale. | Defeated Vale but died to a wandering delver during a rest. |
| Investigative | Recognised the letters after killing the guard and wanted to repair the injustice. Tried to restore Pip's fee. | Died fighting Vale. Flagged the shrine’s contradictory promise of safety and uncertainty about the receipt. |

Two further blind readers compared the same pre-handover, pre-exit and
pre-muster checkpoints with and without journal conclusions. Both understood
the danger of handing over the key. The reader without the journal recognised
the procedure only at the bell. With it, the reader identified the false
accusation at the vault and connected Tom to the final payment. Both noticed
the stale key warning after combat and uncertainty about the written roll.

Changes after testing included identifying the dangerous wandering delver,
clarifying the receipt and pouch location, delaying the unexamined fraud
deduction until corroboration at the vault, withdrawing the key warning and
naming the bell location and held garnet. A fresh blind reader then rejected
the bargain, went back for the missing roll and chose the 80 gp muster at a
separate return checkpoint. They expected Tom to answer despite his death
and recognised the cottage reference. Their feedback led to explicit
post-muster journal wording, a clearer missing-roll message and steadying the
bell strap. The automated tests cover the final state. No human session or
live model evaluation was performed.

## Balance

Default seeded gate, weakest level-2 kits on the two judged routes, before
the allowance. Fighter 97.5%, Rogue 92.5%, Cleric 85.5%, Wizard 73.5%.
Only the martials set the level-2 difficulty. The module remains Medium.
These are simulated routes, not estimates for fighting Vale or the spider.
