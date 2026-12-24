# The Well of the Hollow Moon — The Drowned Meadows

[Design and map](https://github.com/barnabyg/dungeonOne/issues/690) · [Build and playtest](https://github.com/barnabyg/dungeonOne/issues/692). Spoilers below.

## Play in the browser

From the repository root in PowerShell 7, with the project dependencies installed, run the following block. It builds the game and starts seed 24 with a fresh level-5 Fighter. Set `OPENAI_API_KEY` for narrated gameplay. Buttons also work without narration.

```powershell
& {
  $gold = 1040
  $dir = New-Item -ItemType Directory -Path (Join-Path .scratch ("meadows-" + [guid]::NewGuid())) -Force
  $path = Join-Path $dir.FullName 'characters.json'
  $library = Get-Content -Raw tests/fixtures/libraries/level-5-ada.json | ConvertFrom-Json
  $library.characters[0].sheet.purse = 100 * $gold
  $library | ConvertTo-Json -Depth 40 | Set-Content -Encoding utf8NoBOM $path
  Write-Host "To continue this run after Ctrl+C use npm.cmd run browser -- --seed 24 --characters `"$path`""
  npm.cmd run build
  if ($LASTEXITCODE -eq 0) { npm.cmd run browser -- --seed 24 --characters $path }
}
```

Choose **Ada** and **The Well of the Hollow Moon**. For a first play, stop reading here. The test purse represents a veteran's savings. Use a new run for each branch. For a penniless expedition set `$gold = 0`. To resume, wait for a complete answer and enabled input, press Ctrl+C, then use the continuation command printed above.

## Reproducible route

1. At Fenner Cottage expect **Objectives in progress**. Examine Tom’s plans and **take** them. Read the carriers’ notice. Go to Well Mouth, then Split Basin. Examine the cutaway. Walk via Tilted Gauge and Lip Stair to Warden’s Post. Read the register. Check the journal for the warning and the thaw.
2. Go to White Seam, wind the lure, then take Silk Curtain, Chalk Shelf, Siphon Bell and Survey Landing. Examine the field book and take the declaration. Use it to recommend leniency. For an independent claim, instead report Pike or skip a deal, take the rubbing, examine the empty socket at Rib Bridge and use the rubbing on the original survey at Charter Ledge. The surviving post at Daylight Fissure works too.
3. At Charter Ledge examine the case and take the original charter. Continue via Daylight Fissure to Chain Stair. Examine the maintenance plate. Take Chain Foot to Stillwater Cell, examine the cradle and **take** the brass pilot float. Return via Chain Foot to Moon Dial. Before committing, check the journal. Expect six conclusions plus a spare-part note. Read the cup warning. Examining the worn pivot opens the hatch without a roll after studying the cutaway.
4. Go through Balance Tube to Moon Cup. Examine the float. The objective stays in progress. Leave the moon in place. Return via Balance Tube, Moon Dial and Chain Foot to Chain Stair. Fit the brass float at the knocking link. Expect **Objectives 1 of 1 (Flood warning restored)**, barred lower approaches and open stairs via Warden’s Post to Well Mouth.
5. Pass Harcourt and return to the cottage. File the charter, then use the plans on the carriers’ contract. Check that the purse falls to 40 gp. Reload and check that the charge cannot repeat. Leave to see **A Fine View of the River**, the court case, Pike’s testimony and the children’s new view.

## Other outcomes

| Action | Expected on departure |
| --- | --- |
| At Moon Dial use the pilot cup instead. Return to the link after inspecting the moon. | The hatch has consumed the spare. No repair is offered. The moon can still be taken. |
| Take the silver moon and leave via Balance Tube, Moon Dial and Blind Overflow. | **A Moon in Daylight**. Silver moon objective, held treasure, first commission of 100 gp, no ending XP. |
| Mend, then leave by Daylight Fissure. | **The Warning**. Families evacuate but lose their homes. |
| After repair accept Harcourt’s offer with the charter and corrected boundaries, then leave. | Warning with 200 gp for silence. No filing or relocation. The commission and silence fee share one career payment. |
| File, then leave without hiring. | **What Was Always Theirs**. The families keep their plots but have to rebuild. |
| Start with less than 1,000 gp and file. | A shortfall leaves the claim intact. Sell eligible valuables or ordinary equipment at the cottage to make up the difference. No debt or partial charge. |

All repair outcomes share one 700 XP award. The first departure with the moon removes that find on later visits. The carrier cannot buy the quest moon. When custom buy-back rates exceed asking prices the factor buys goods only, preventing a resale loop. At default settings even all compatible caches together provide at most 650 gp. A no-combat player need not collect any of them. The exact affordability across player careers remains unknown.

## Does taking the moon last? (INF-001/H1)

Use the launch block above and follow steps 1–3. At Moon Cup, read the
cradle before and after examining it. Inspection alone keeps repair open
if you saved the spare. Try either branch with a fresh library.

- Leave the moon in place, fit the spare at Chain Stair and leave at
  Daylight Fissure. Expect **The Warning** and 700 XP.
- Take the moon and leave via Balance Tube, Moon Dial and Blind Overflow.
  Expect **A Moon in Daylight** and 100 gp once. Choose the same character
  again. Check the adventure card and opening for the earlier removal.
  The tracker should no longer promise an achievable objective. Revisit
  the cup with the spare. Expect an empty cup, no second moon, no repair
  at the link and no second commission on departure. Other finds remain
  available.

Four independent blind agents saw seed 24 browser text before and after
inspection, with the spare retained. Each pair had one reader predict
the effects of inspection, pickup and return, and one pursue both the
fee and eventual repair. Both original readers understood the immediate
cost but could only guess whether a later expedition reset it. Both
fresh readers correctly predicted that leaving with the moon permanently
blocks repair for that character. The reverse order was not tested.
These were checkpoint readings. The browser regression separately plays
the sale and return using the saved character. Human reactions are unknown.

## Blind observations

Three independent agents used the action-only player adapter with seed 24, no answer key, no source access and no live narrator. Each reported its understanding before the ending. These are agent observations, not human play data.

- A job-focused player with an empty purse suspected a warning device from the model, identified the fraud and preserved the float. They hoped raising the moon counted as delivery. They returned without the title, correctly predicted the loss of homes and reached **The Warning** in 57 actions.
- An ordinary player with 1,040 gp used Pike’s correction, avoided the nest and explained the urgency of hiring before the estate could pay. They reached **A Fine View of the River** with full health and 40 gp.
- An investigative player with the same purse proved the boundaries independently, then recommended leniency. They predicted the lowered bars and the families’ fate before leaving. They reached the same ending with 39/44 HP and 40 gp.

The first runs exposed a repeated opening scene, misleading stair text, a contradictory moon height, ambiguous commission and pilot-cup wording, a stale direction and duplicate contract prose. The revision changes the return scenes and instructions and hands over the filed charter and hired crews’ plans. The original agents did not replay the whole revised build.

A first pair of browser transcript readers still saw the latest journal notice. For the controlled repeat, two fresh agents read matching seed-24 browser text at Moon Dial and after filing, with history and the new-entry notice removed. One received the earned journal. Both recognised the hatch price, proposed examining the pivot, and later calculated the 40 gp remainder. Only the journal reader explained the sabotage, upper rights and urgency at the first decision. Neither could tell from the cottage screen alone whether leaving would close the offer. The contract now says to hire before leaving. The comparison establishes a possible comprehension benefit, not its prevalence. Owner playthrough remains outstanding.
