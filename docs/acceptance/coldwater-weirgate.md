# The Coldwater Weirgate — Stage 6 playtest

[Design #674](https://github.com/barnabyg/dungeonOne/issues/674) · [Build #676](https://github.com/barnabyg/dungeonOne/issues/676)

## Owner playthrough

Use PowerShell 7 at the root of the PR checkout with Node, npm and `OPENAI_API_KEY` set for gameplay. This creates a fresh copy of level 3 Fighter Ada in a unique scratch directory. It leaves your usual library alone.

```powershell
$weir = Join-Path ".scratch/coldwater-$([guid]::NewGuid())" 'characters.json'; New-Item -ItemType Directory -Path (Split-Path $weir) | Out-Null; Copy-Item tests/fixtures/libraries/level-3-ada.json $weir; npm.cmd ci && npm.cmd run build && npm.cmd run browser -- --seed 2 --characters $weir
```

1. Select Ada and The Coldwater Weirgate. The opening should give you a job and a fee. The status line should say “Objectives in progress”.
2. Play normally. When you think a choice will close off an alternative, pause. What will happen, and what told you that? If you have to guess, note the room and the wording.
3. After making a discovery, wait for input to return, reload the page and reopen the journal. Check whether it still explains what you learned. Only completed targets should appear in the status line.
4. Leave when you think you're done. Before reading further, describe what happened and whose situation changed. Did the ending match what you thought you had done?

One playthrough is enough for this check. The useful feedback is the first moment you were confused, surprised or unsure whether to leave. The owner playthrough is outstanding.

<details>
<summary>Designer notes and browser checks • spoilers</summary>

## Repeatable browser paths

Use the action buttons for reproducibility. In fights use the first attack, then the light attack if available and end the turn. The browser scripts in [the regression suite](../../tests/coldwater-weirgate-browser.test.mjs) give the exact action order. Different actions can change later rolls.

- **Seed 2, Ada.** Examine the gate arch. Go through the yard to the office. Examine the chart cupboard, take the crank and pick, read the desk and gauge. Return through the yard to the kennel. Ask Hobb about the kobolds and his hiding place. Pick his shackle. Expect “Objectives 1 of 3 (Free Hobb)”.
- Return through the yard. Crank the service drain in the sluice house. Go via Drain Mouth and Outfall to the Pump Room. Persuade Grisk through the tube. In the Gear Hall, check the journal for the flood warning before touching the drive. Bind Grisk, examine the wedge, take the pin and pull the wedge with the crank. Leave the ordinary socket alone.
- Go back through the pump room and outfall to the bank arch. Test the blocked drive. The pin springs back. Reload and check for four conclusions. Clear the screen with the crank, couple the pin here and return to the gear hall. Release the gates on the third shaft. Expect three completed targets. Leave via the outfall. Expect The Third Channel, Hobb safe, Grisk in custody and 100 gp in the saved purse.
- **Other branches.** Vex on seed 152 flees the ogre, seats the ordinary pin and opens everything at once. The Price of Winter saves the harvest and floods the nests. Ada on seed 40 gets Tikka to prepare, baits the ogre with eels, evacuates through the lock and drains one gate at a time. Down the river saves the clan at the expense of the lower barns. Ada on seed 392 defeats Grisk without the crank and escapes with finds only. Killing him earns no commission.
- The first victory pays 100 gp and shares the 1,800 XP ending award across all three outcomes. Repeat payment and alternate ending XP are checked at settlement. Both exits work. The browser checks library persistence on a first victory and on evacuation with a previous third-channel award already recorded.

## Blind evidence

Fresh contexts saw player-facing material only. Self-directed trials used a temporary text adapter over the game runtime and the journey test helper, with the browser session seed, default settings and a fresh [Ada](../../tests/fixtures/libraries/level-3-ada.json) each time (28 HP, 900 XP, leather, mace, no coin or prior finds). Agents chose exploration actions. Combat was automated. The adapter showed room and feature text, available actions, replies and new journal conclusions. We asked for expectations before commitment and a retelling afterwards. These are observations across successive drafts. They do not measure human recall, enjoyment, browser usability or win rates.

| Draft and intent      | Seed and actions | Evidence in play order and result                                                                                                                                                                                                                                                |
| --------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Early, brisk          | 24 · 26          | Failed toll negotiation, recovered, reached Grisk. Read his challenge as another invitation to talk. Died in the hall.                                                                                                                                                           |
| Early, combat first   | 392 · 23         | Attacked the toll gang, rang the alarm, read the signed order and recognised Fennick's complicity. Wanted to rescue the captives. Reached the hall with 13 HP after the trap and died.                                                                                           |
| Early, curious        | 40 · 49          | Connected the carving, ledger and tide marks. Took the inspection walk and cleared the screen. After a refusal, returned openly following a sneak and died fighting Grisk.                                                                                                       |
| Revised, curious      | 2 · 45           | Inferred the third course, cleared the screen, then died after Grisk refused. Unclear how to use stealth or the combat controls.                                                                                                                                                 |
| Revised, job first    | 0 · 41           | Returned to the office. Before committing, predicted the ordinary pin would lock and the nests would drown. Chose the harvest deliberately. Left by the outfall with the fee. Had missed Hobb.                                                                                   |
| Revised, investigator | 40 · 66          | Found the carving, office plan, tide marks, bank sign and screen. Used the whistle to bargain, bound Grisk, coupled the bank drive and saved both communities. Met hostility in the saved warren, read the petition and left by the towpath with the fee. Had missed Hobb.       |
| Rescue follow-up      | 2 · 31           | From the yard notice and office, planned to use the pick. Found Hobb, learned who fed him, rescued him and correctly distinguished the service drain from the main release. Stopped at the drain because execution was blocked. Flagged confusing wolf and bedding descriptions. |

Early adapter limitations included missing replies and rejected healing commands. Later runs included automatic Second Wind and potion use. Deaths prompted examination of the choices available before combat. Use the balance gate for survival estimates.

**Matched reading check.** Two more fresh contexts received the same seed 40 observations, one with journal conclusions removed. Yard → office → cupboard → crank → desk → yard → sluice house → drain gear → drain mouth → outfall → bank mark → pump room → gear hall → wedge → take pin → pull wedge. Both independently intended to leave the ordinary socket empty and visit the toothed arch to save both communities. One was unsure whether the ogre blocked the route. The other wondered whether evacuation was still required. This pair cannot establish a journal benefit.

## Changes prompted by play

- A refused bargain now signals combat. Clearing the screen gives the player leverage through the pump tube even after a refusal. A failed check can cost the apology while still securing surrender.
- The service grating reflects drainage. The diagram identifies the threatened inhabitants. Changed drive feedback distinguishes testing from committing.
- The yard ransom notice and trap evidence lead to the kennel. The prisoner sleeps beyond the wolf's reach. A later alarm cannot recapture a rescued Hobb.
- The defenders stand down after a successful diversion. A developer replay of the investigator route reached the petition peacefully. This was a replay, not a second blind success.

No blind agent completed all three targets in one run. The automated browser route did. The evacuation ending has scripted coverage. The remaining question for the owner is whether the game makes the choices understandable at normal reading speed.

## Design adjustments and checks

- The map has 20 rooms and 25 passages. The alarm moves an unrescued Hobb to the bunks, sends the lookout for help and redirects the bunk patrol to the loft. Keeping both guards at the bunks made the Keep sweep too punishing. The weakest Cleric sweep rose from 40.5% in an early draft to 79% on the revised layout.
- The crank clears the screen from the safe side. There is no separate risky bare-handed pull. The bank encounter and carrying the single pin away from the ordinary controls supply the risk. Taking the loose pin and freeing the drive are separate actions. A seized shaft cannot be coupled.
- The shipped gate qualifies all four classes at Medium. The clicker regression covers 1,600 combinations of class, seed, approach, reaction and check policy. No indiscriminate run obtained the third ending or evacuated the clan.
- Browser tests use scripted inputs. Live model play and the owner's experience are separate checks. No new player recruitment is needed.

</details>
