# Playing Last Shift at Cinder Mint

## Browser playtest record before The Price of Bread

On 24 November 2026 the authored routes were played from fresh copies of the same level-5 Ada library, at seed 0 and default settings, with browser buttons and the AI DM off. Timing ran from the opening room to the ending card. The Lodge comparison followed its published bear-feeding route through to the King's Hanger. Actions include combat turns and departure. These timings measure automated input and rendering; a human two-sitting duration still needs player testing.

| Route | Distinct rooms visited | Game actions | Automated elapsed time |
| --- | ---: | ---: | ---: |
| Thornwood Lodge, feed the bear | 4 | 25 | 1.4 s |
| Cinder Mint, public hearing | 15 | 28 | 1.2 s |
| Cinder Mint, quiet barge rescue | 17 | 34 | 1.5 s |

The seed-24 acceptance scenarios also cover a server restart at the first descent, switching from evidence to the barge, leaving with loot before resolving the arrests, breaking a guarded bond seal, and firing Third Bell during an alarmed departure.

## Play it

Use a level-5 character or start with the supplied level-5 Fighter, Ada. From the repository root in PowerShell 7, the following command prepares the game and launches it with a fresh character library. Each run creates a separate playthrough. Node.js and npm requirements are in the README. Set `OPENAI_API_KEY` for the AI Dungeon Master.

```powershell
$mintLibrary = Join-Path ".scratch/cinder-mint-$([guid]::NewGuid())" 'characters.json'; New-Item -ItemType Directory -Path (Split-Path $mintLibrary) | Out-Null; Copy-Item tests/fixtures/libraries/level-5-ada.json $mintLibrary; npm.cmd ci && npm.cmd run build && npm.cmd run browser -- --seed 24 --characters $mintLibrary
```

For the second run, use the same Fighter with 225 gp of career savings. The command writes only a fresh test library. Run the two launches separately.

```powershell
$mintLibrary = Join-Path ".scratch/cinder-savings-$([guid]::NewGuid())" 'characters.json'; New-Item -ItemType Directory -Path (Split-Path $mintLibrary) | Out-Null; $fixture = Get-Content -Raw tests/fixtures/libraries/level-5-ada.json | ConvertFrom-Json; $fixture.characters[0].sheet.purse = 22500; $fixture | ConvertTo-Json -Depth 100 | Set-Content -Encoding utf8NoBOM $mintLibrary; npm.cmd ci && npm.cmd run build && npm.cmd run browser -- --seed 24 --characters $mintLibrary
```

**Blind run.** Select Ada and **Last Shift at Cinder Mint**. Get six apprentices out before dawn. Play as you normally would. Before committing, say what you think is happening and what you expect your choice to cost. At the end, tell the story in your own words before reading on.

<details><summary>Debrief and acceptance routes · spoilers</summary>

Who ordered the night work, who knew, who benefited and what would happen tomorrow? What did each group want? Which options did you think were open? Which clue, journal entry or warning changed your decision? What stayed with you and what felt implausible?

Talk to Mara about the job. At the fork, the Pay Window leads to the records and the Delivery Yard leads to the barge.

- **Clear the six.** Examine the stove fender in the Paymaster's Office and take the grain invoice. Use it on the Payroll Archive's counterfoil register and take the certified order. Descend the Witness Stair, pass the Sample Lock and use the order on the Wax Press. In the Die Room, ring for a public hearing. At the Assay Chamber, listen to the six and enter the evidence. Penn records the acquittal, even if Bale has to speak for you.
- **Fund relief.** After taking the certified order, retrace your steps through the Pay Window to the Delivery Yard. Use the order on the merchant ledger, take the account and return to make the wax strike. At the hearing, all six journal conclusions are available even if you skipped conversations. Check the price, cancel and check both the purse and free filing. With savings, sign for 150 gp, leaving 75 gp before any loot. Expect a receipt, rescue credit and **The seventh signature** on either exit. With no savings, newly collected cash cannot qualify you. File for free instead. Kit reads the names but the bakery closes.
- **Steal the barge.** Take the shift diagram at the Coal Scales and pass the Watch Mess. Take the winding crank and use it on the crank socket and descend the Bullion Lift. Speak to Kit in the Stokers' Refuge. Set the Ash Lock's return selector with the diagram and take the cart crew's service key. At the Assay Chamber choose the empty-return transfer and take the docket. Use the docket on the Proof Vault's wharf release to open the cells and cast off. All six escape and their warrants remain live. If the alarm rang, use the shift diagram on the same release to signal the ferryman and pass the cordon quietly.
- **Look for side prizes.** At the Weigh House, leave the dog run bolted to walk straight through, or unbolt it, fight the mastiff and collect the clerk's fines. The Acid Bench drain basket, Cart Shed hamper and Cooling Beds pen each warn you what guards the prize. For a peaceful find on each route, examine the sealing stand in the Paymaster's Office for stamp fees or the fire bucket at the Lift Foot for the ferryman's change.
- **Claim the reward.** Unlock the Proof Vault with the order or the service key. Examine the foreman's drawer, take Third Bell, and draw the wharf release. Leave at the Ash Wharf. The hearing ends with **Six names restored**. The breakout ends with **The empty return**. The character keeps Third Bell with seven charges. On a fresh run, leaving the front steps immediately leaves six names in the arrest book.
- **Continue next sitting.** Wait for a complete reply and enabled input, stop the launcher with Ctrl+C and rerun `npm.cmd run browser -- --seed 24 --characters $mintLibrary` in the same shell. Select Ada's current adventure. Her leads and any choice already made survive the restart.

</details>

## Reproduce the editorial review

From this repository root in PowerShell 7 with Node 24.13 and a sibling [adventure-quality-review](https://github.com/barnabyg/adventure-quality-review) checkout supporting evidence v1 (32b3658 or later), run

```powershell
npm.cmd --prefix ../adventure-quality-review ci && New-Item -ItemType Directory -Force .scratch | Out-Null
node scripts/cinder-mint-review.mjs | Set-Content -Encoding utf8NoBOM .scratch/mint.json
node ../adventure-quality-review/src/report.ts .scratch/mint.json docs/acceptance/cinder-mint-review.json
```

The exporter identifies the module by SHA-256 after LF normalization. No session or character library is loaded. The notes cover the current authored decisions. They do not establish human recall or enjoyment. See [the build ticket](https://github.com/barnabyg/dungeonOne/issues/672) for separate blind results.
