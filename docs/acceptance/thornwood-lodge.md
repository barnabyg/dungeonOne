# The Thornwood Lodge · The King's Witness

Stage 6 of [design #682](https://github.com/barnabyg/dungeonOne/issues/682), [build #684](https://github.com/barnabyg/dungeonOne/issues/684). Personal playthrough pending.

## Play once before reading the routes

From the repository root with dependencies installed, use PowerShell 7.
Set `OPENAI_API_KEY` for narrated gameplay. The button routes work without it.
This creates a fresh copy of level-5 Ada with 50 gp and leaves your library alone.

```powershell
$dir = ".scratch/king-684-$([guid]::NewGuid().ToString('N'))"; New-Item -ItemType Directory -Path $dir | Out-Null; $lodgeLibrary = Join-Path $dir 'characters.json'; $data = Get-Content -Raw tests/fixtures/libraries/level-5-ada.json | ConvertFrom-Json -Depth 100; $data.characters[0].sheet.purse = 5000; $data | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $lodgeLibrary -Encoding utf8; npm.cmd run build && npm.cmd run browser -- --seed 0 --characters $lodgeLibrary
```

Choose Ada and start **The Thornwood Lodge**. Play normally. Before leaving,
ask yourself who you trust and why. Three observations matter for acceptance.

- When did you first doubt your instructions? Was there still time to act?
- Did the journal connect evidence you would otherwise have forgotten?
- Before making your choice, could you tell what it would cost and whether you could undo it?

For continuation wait for enabled input, press Ctrl+C and run
`npm.cmd run browser -- --seed 0 --characters $lodgeLibrary` in the same shell.
The setup command starts a new game each time.

## Spoilers · reproducible checks

Use fresh Ada for each branch. Follow the buttons, using normal weapon attacks
in fights. The opening status should read **Objectives in progress**.

1. Examine the Reeve's Warrant at the Forest Gate and take it. At the Oak Cut
   turn towards Drovers' Camp. Ask Wenna about the verderer. Use the warrant on the Drover's Satchel, pay
   40 gp to get Wenna's family out and take the Reeve's Second Letter.
2. Back at the Oak Cut use the warrant on the wagon. Go through Poachers'
   Hide to the kitchen. Examine Larder Hooks, take the venison and use it on
   the Serving Hatch. Go into Lodge Hall. Use the letter to compare seals.
3. Show the warrant at the Solar Door. Hesk leaves safely. Take the horn.
   **Objectives 1 of 1 (Verderer's horn)** records recovery. The choice of
   what to do with it is still open. Use the horn to open the silver mounting.
4. Return through the kitchen, hide and Oak Cut to the Forest Gate. Reload.
   Check the journal and both offers. Use the horn for one choice, then leave.
   After committing there should be no way to sell the evidence twice.

| Choice | What to check after leaving |
| --- | --- |
| Send Hesk to testify | The King clears Hesk and condemns Voss. Ada has 60 gp and Harrow's Hanger, a stowed +1 shortsword. |
| Accept 275 gp for silence | Voss gets the evidence. Ada has 285 gp and no royal blade. |
| File without a witness | Repeat with seed 10. At step 3 go upstairs and defeat Hesk instead. Examine his desk and body, take his key and open the strongbox downstairs. Take and open the horn, then return and file. The fraud is exposed, Hesk stays dead and Ada has 60 gp. |
| Return the horn | Follow [release scenario 4](four-module-release.md#4-level-5-feeding-the-bear-and-taking-the-horn-in-the-thornwood-lodge) with the original penniless fixture. The job pays 100 gp. Watch what Voss does with the mounting. |

All four victories award 3,800 ending XP once. A second settlement cannot pay
another commission. Leaving without settling may preserve ordinary finds but
does not complete Voss's commission. The Easy label reflects the cautious
route with the whistle, venison and spare key. Fighting the captains can still
end a run.

## Blind checks and changes

Fresh agents received player-visible material without the design or solution.
Free play used the engine with automatic combat. For comprehension checks,
different readers saw fixed extracts before commitment. These are observations
of agent behaviour, with no claim about human recall or enjoyment.

- **Investigator, seed 0, 50 gp.** Paid Wenna, reconstructed the five discoveries
  and preferred Hesk's testimony to the bribe. Inactive handover descriptions
  gave away later choices. Hid them until the relevant evidence is held.
- **Commission first, seed 0, penniless.** Suspected Voss but died upstairs
  pursuing the horn. Added a spare-key lead and a direct request through
  the door. A fresh player recovered the horn and took 100 gp, suspicious
  of Voss without learning the killer or the contents of the collar.
- **Matched extracts, seed 0.** After hearing Hesk and Wenna, the journal
  reader identified Rusk as the killer. The other treated that as Hesk's
  allegation. Both expected Hesk to accept the warrant alone. Clarified
  the order of authentication in dialogue. Two new readers correctly described
  finding either letter, comparing seals and then showing Hesk the papers.
  The difference in confidence about Rusk persisted. Neither presumed Voss's
  guilt at this point.
- **Loss, seed 10.** A reader identified the documentary route but doubted
  Hesk's death. After an explicit dispatch warning, a fresh reader correctly
  distinguished proving fraud from securing a murder conviction.
- **Alternative evidence.** A reader of the seed 1 Wolfstone-first route
  without dialogue or journal recognised the fraud and both final offers.
  A reader of the penniless seed 2 safe-conduct route identified Rusk's
  confession and the cost of letting him go.

- **Oak Cut follow-up, matched before the yard (#684).** Two independent
  readers saw Voss’s commission and the Oak Cut warning. One also saw the
  journal’s doubt and the two observations behind it. Both spontaneously
  questioned the accusation, chose the wagon and wanted to hear Hesk and
  inspect the mounting. Asked afterwards, both identified the employer
  and suspect, left the victim’s work, killer, paymaster and contents
  unknown, and recalled both ways around the dogs. This comparison showed
  no difference in their decisions.

### Accounts without a letter

With seed 2, take the warrant and follow the wagon to the hide. Fetch the
whistle, pen the dogs back at the Cut and take the spare key from the kennel.
Feed the bear, unlock the box and take the horn. Examine the collar with
Insight and open the mounting. Return to Voss. Showing him the accounts
elicits a confession about the timber and leaves you free to investigate.
After a reload his offer of 275 gp replaces the 100 gp job. The rider still
needs authenticated papers. The follow-up letter supports filing but the
journal needs independent evidence of the killer before attributing the
commission from that letter alone.

The main remaining risk is whether a hurried player notices enough to question
the job before climbing the stairs. The short commission deliberately allows
the player to miss the full conspiracy.
