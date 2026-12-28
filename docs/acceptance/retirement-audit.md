# Gold-only release and retirement audit (#742, #751)

**Historical release.** See the [current roster](../../README.md#the-goblin-kings-gold) and [level-five career](level-five-career.md).
The Goblin King's Gold was the only adventure at retirement. A fresh character can win, reach level 2, trade and revisit Gold. There is no sequel, ferry or new market tier in this cut. Characters still support levels 1–5. [#741](https://github.com/barnabyg/dungeonOne/issues/741) stays open.

- [Back up and recover old games](../../README.md#returning-from-the-pre-retirement-build) before updating. [c11c537](https://github.com/barnabyg/dungeonOne/tree/c11c537fbec551acaa004d3461458aca93c2310b) was the last revision with the retired adventures.
- [Start a fresh seed 8 game](goblin-kings-gold.md#play-from-the-character-sheet) for the blind check. Stop before the spoilers. The [walkthrough](goblin-kings-gold.md#a-direct-win-with-buttons) covers the direct win, all six discoveries, restart and class purchases.
- **Hold the release** if unchanged Gold cannot continue, another character becomes inaccessible or any award is lost or repeated. Keep the original files and resolve or revert through review.

## Measured change

On the same Windows machine described below, time `npm.cmd run verify` from start to exit after `npm.cmd ci --prefer-offline --no-audit`. Both runs passed without warnings. These are single samples under uncontrolled host load.

| Work | Eight adventures · c11c537 | Gold · cccec0c |
| --- | ---: | ---: |
| Full verification | 605.660 s | 306.438 s |
| Tests including build | 562.151 s | 262.151 s |
| Parallel group | 2,276 in 268.663 s | 2,041 in 211.731 s |
| Shipped modules group | 20 in 287.809 s | 18 in 44.512 s |
| Both groups excluding build | 556.472 s | 256.243 s |
| ↳ Balance qualification | 237.6 s | 39.8 s |
| ↳ Careers | 24.976 s default + 24.397 s Gold-first | 4.106 s Gold |

Verification took **299.222 s less (49.4%)**. Qualification and careers are part of the shipped modules group. The earlier 238.3 s and 39.4 s observations below compare the gate alone. The current career still starts 200 of each class and reaches level 2 with 174 Fighters, 193 Rogues, 147 Clerics and 153 Wizards. No shopping profiles were added.

**Focused edits.** On `cccec0c`, the [planner](#focused-runs-before-changing-the-roster-743) selects nine files for Gold JSON, its seal PNG or its engine test. The real launcher, DM and release checks joined the six selected at #743. The runtime or bestiary selects all 323. The short sample took a median 1.91 s (1.82–1.92, three runs) against 4.17 s originally. The sample including the seal and gate took 46.98 s once (40.4 s gate), against 48.63 s originally. Neither sample measures the full module suite.

**CI.** One nonempty balance job keeps class workers and seeds 0–199. Both browser jobs and the checks job run in parallel with it. All four must pass.

| GitHub Actions run | Start to aggregate pass | Longest job |
| --- | ---: | --- |
| [Eight adventures on main · c11c537](https://github.com/barnabyg/dungeonOne/actions/runs/51944679143) | 445 s | gate-1 · 427 s |
| [Same code on the audit PR · b2a759a](https://github.com/barnabyg/dungeonOne/actions/runs/51952818006) | 368 s | gate-1 · 344 s |
| [Gold on the retirement PR · cccec0c](https://github.com/barnabyg/dungeonOne/actions/runs/51958378975) | 239 s | browser-1 · 223 s |

The longest job took 121 s less in the PR comparison. Gold’s other jobs took 178 s (browser-2), 103 s (gate-1) and 124 s (checks). The two eight-adventure runs differed by 77 s overall with only a Markdown change. Expect variability. See [PR #766](https://github.com/barnabyg/dungeonOne/pull/766) for verification of later revisions.

## Clean package check

With Node 24 and dependencies installed, use PowerShell 7 from the repository root. The package check clears `dist` before compiling so an in-place upgrade leaves no retired code in the archive. The install uses the populated npm cache. Leave `OPENAI_API_KEY` unset for offline play.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('package-' + [guid]::NewGuid())) -Force
npm.cmd run check:package && npm.cmd pack --pack-destination $d.FullName
& "$env:SystemRoot/System32/tar.exe" -xzf (Join-Path $d.FullName dungeon-one-0.1.0.tgz) -C $d.FullName
Push-Location (Join-Path $d.FullName package)
npm.cmd install --omit=dev --offline --no-audit --ignore-scripts && npm.cmd run browser -- --seed 8 --characters ../characters.json
```

After Ctrl+C, rerun the last line in the same folder and choose **Continue**. Use a new folder for an independent run. Return with `Pop-Location`. To test text alone, block `*/api/5e/handouts/*` in browser developer tools before examining anything.

**Observed with headless Edge 159.0.4402.78.** The archive had 263 files (22,540,355 bytes). Only README differed from the `cccec0c` package. Disposable Playwright journeys used the extracted launcher with desktop auto-opening suppressed. No live DM or new human usability run.

- The default launch offered only Gold. The direct Fighter won without the procession, resumed mid-fight and settled at level 2, 350 XP and 15 gp. Wrong settings with and without the procession survived restart, then accepted correction.
- Seed 8 on the optional route decoded all six PNGs. Blocking handout requests opened the descriptions automatically. Both runs recovered from the missed panel check, recalled the procession without spending a turn, failed at the seal, restarted and won. The two saves matched apart from character and session IDs through all 76 transitions including Leave, dice position 25, 450 XP, 15 gp, four valuables and the chain shirt.
- All [four class journeys](goblin-kings-gold.md#what-reaches-town) passed. The extracted trace replayer reproduced the three-watch and nine-fight victories (450 and 660 XP), including all six discoveries in the latter.

## Old libraries on the extracted server

Ten checks passed on independent copies of a six-character seed 24 library from `c11c537`. The [historical rehearsal](#historical-rehearsal-on-the-eight-adventure-build) below gives a smaller manual setup. Stop both builds before copying. Use a separate copy for each failure and compare file hashes before and after.

- **Unavailable sessions.** Continue refused Bea’s active Delve, Fern’s ended but unsettled Well, Cal’s Gold with one changed digest digit and a separately missing Delve file. Each identified the adventure and file and explained recovery. No files changed. Confirming abandonment on another copy freed only Bea and preserved all session bytes and her visit.
- **Settlement.** The old build settled Fern’s ending on a separate copy. Reopening it on the candidate left one Hollow moon and one 100 gp fee.
- **Continuity.** Cal continued unchanged Gold at Great Chasm, reopened the winch in Journal, moved to the Warrens, restarted and reopened it again. Only his save changed. Idle Dee started Gold and resumed it after restart without affecting the other five records or any prior save.
- **Property and access.** Ada kept 6,700 XP, 25 gp, paid charter, award and find records, and one visit entry for two Well trips. The agate and comb could be sold. The moon stayed protected, including by direct request. Egil remained defeated with his repaired charter. Direct requests for all seven retired starts and both ferry paths failed without writes.

## Removed tests

The suite moved from 2,296 tests in 337 files to 2,059 in 323. Sixteen files went away and two were added (`gold-dm` and `restart-diagnostics-browser`). The removals were the seven adventure suites, six companion browser suites, `four-module-handoff-browser`, `cinder-mint-review` and `issue-557`. The [shared checks](#shared-rules) below cover the remaining rules. The old adventures, exports and tours remain in Git history.

## Cost before retirement

Windows 11 Pro x64, i7-12700K, 20 logical processors, 128 GiB RAM, Node 24.13.0, npm 11.6.4. Local `npm.cmd run verify` evidence comes from `06f586c`, which differs only in two Markdown files. All seven gates passed with zero warnings.

| Elapsed locally | Work |
| ---: | --- |
| 249.3 s | 2,276 tests across 336 files, up to 10 files concurrently |
| 285.5 s | Then 20 tests in `shipped-modules.test.mjs` alone, including 238.3 s qualifying eight modules (up to eight class workers), 24.5 s default careers and 22.0 s Gold-first careers |
| 534.9 s | Both test phases together, excluding builds and other verification steps |

[CI run 51944679143](https://github.com/barnabyg/dungeonOne/actions/runs/51944679143) at `c11c537` passed in 7 min 25 s from start to aggregate completion (7 min 26 s to final update). Longest Ubuntu job was `gate-1` at 427 s. In parallel, `gate-2` took 321 s, browser jobs 233 and 251 s, checks 159 s.

At the reference revision, with dependencies and Chromium installed, use PowerShell 7 at the root. The first command runs the full content tier and limits qualification to Gold. The second isolates the gate using the same build.

```powershell
npm.cmd test -- --modules goblin-kings-gold
node scripts/run-tests.mjs --modules goblin-kings-gold tests/shipped-modules.test.mjs --test-name-pattern 'every shipped module qualifies'
```

The [earlier focused measurement](https://github.com/barnabyg/dungeonOne/issues/741#further-notes) was 39.4 s for Gold qualification alone. The difference of 198.9 s applies only to that test. Compare the whole edit loop separately.

| Single change passed to `plan` in `scripts/run-tests.mjs` with `--changed` | Files selected | Balance work |
| --- | ---: | --- |
| `adventures/5e/goblin-kings-gold.json` or `--modules goblin-kings-gold` | 26 | Gold, both careers and unrelated content tours |
| `adventures/5e/abandoned-delve.json` | 26 | Delve, default career and unrelated tours |
| `adventures/5e/goblin-kings-gold/royal-seal.png` alone | 337 | All eight and both careers |
| `tests/goblin-kings-gold.test.mjs` | 1 | No shipped gate |

These are measured selections with one path supplied at a time. Reproduce without editing a picture by injecting the changed path into the planner.

```powershell
node --input-type=module -e "import {plan,testFiles,parseArguments} from './scripts/run-tests.mjs'; const files=testFiles(); for (const path of ['adventures/5e/goblin-kings-gold.json','adventures/5e/abandoned-delve.json','adventures/5e/goblin-kings-gold/royal-seal.png','tests/goblin-kings-gold.test.mjs']) console.log(plan(parseArguments(['--changed']),files,()=>[path]).lines)" audit
```

### Focused runs before changing the roster (#743)

These measurements compare the selector at `b2a759a` with the new one on the same eight-adventure checkout. They precede replacement journeys and the roster cut. Use the planner command above to reproduce the selections.

| Single change | Files before | Files after | After |
| --- | ---: | ---: | --- |
| Gold JSON | 26 | 6 | Gold journeys and gate |
| Delve JSON | 26 | 10 | Delve journeys, including multi-module handoffs, and its gate |
| Gold royal seal PNG | 337 | 6 | Same as Gold JSON |
| Gold engine test | 1 | 6 | Same as Gold JSON |

The selected files include fixture separation, selector checks, Scarce items, catalogue and career coverage. The gate retains its class workers and seeds 0–199. The timeout test now names Gold and the Fighter.

After a build, use PowerShell 7 from the root for the two timing samples. Name filters isolate the measured tests. Omit the filter for the normal edit loop in [AGENTS.md](../../AGENTS.md).

```powershell
node scripts/run-tests.mjs --modules goblin-kings-gold --test-name-pattern 'shortest descent|only the content tests|a gate job still'
node scripts/run-tests.mjs --modules goblin-kings-gold --test-name-pattern 'recall the procession|shortest descent|only the content tests|a gate job still|every shipped module qualifies'
```

- Three paired runs of the first command alternated order with both runners on the same compiled code and tests. Median elapsed time fell from 4.17 s (4.12–4.43) to 1.55 s (1.49–1.62). This measures file startup plus three short checks.
- One run each of the second command included the browser seal journey and Gold qualification. It took 48.63 s before and 53.93 s after. The unchanged balance calculation took 40.1 s and 46.1 s respectively. Concurrent host load was uncontrolled. This sample cannot establish a speedup for a complete module run.

## Shared rules

The first column identifies the outgoing tests and plots at the reference revision. The second names the current tests in `tests/` after removing those plots (#749).

| Retired adventure and evidence | Shared checks retained |
| --- | --- |
| `bramblecote-cider-house` · Wick's key in `four-module-handoff-browser` | `issue-238-browser` wins surrender, asks for the ring and escapes with it. `surrender` checks handover and unlocking. `objectives-browser` and `journal-browser` check hidden alternatives and earned conclusions. The timeout check in `shipped-modules` names Gold and the Fighter. |
| `abandoned-delve` · porter, dead delver, oath and muster | `rest-browser` interrupts a rest without healing, `issue-335` counts wandering XP once, `issue-210-browser` trades and abandons, `copy-scroll-browser` reads one scroll and copies the other, `issue-402` applies poison or paralysis for two turns. `gold-dm` checks enabled actions and refusal. `release-run` checks typed discovery and button fallback. |
| `coldwater-weirgate` · sleepers, toll and alarm | `issue-303-browser` shows lurking surprise, `issue-302-browser` banks bypass XP, `sneaking` covers re-entry and one award. `issue-304-browser`, `shop-browser` and `issue-305-browser` cover peaceful reactions, reaction trade and toll settlement versus abandonment. `issue-401-browser` reloads the alarm, `issue-403` rolls the regional table. `graded-checks` checks a follow-up on every grade. `issue-537-browser` keeps the attuned wand's bonus. |
| `thornwood-lodge` · trophy wall, portcullis, caches and merchant | `issue-284-browser` retries the cliff after finding rope. `retries` checks Champion advantage with a helpful item and cancellation by disadvantage. `encounter-placement` follows moving encounters, `merchants` prices gear, `issue-345-browser` keeps a +1 weapon, `issue-538-browser` offers slot recovery and `issue-539` excludes optional, failable and opponent-carried finds from sure-held assumptions. |

### Passing encounter and exploration checks (#744)

Before the roster cut, all 1,758 tests passed across the quick tier, fixture separation and 15 browser fixture files. Browser coverage includes `issue-337-browser`, which checks Bless and concentration after a reload. Three gaps needed new checks. They use the public actions and results of validated test modules.

- `surrender` (formerly `issue-238`) adds a vault to the surrendering goblins. Asking the captive makes the key available. Unlock fails until pickup, then opens the way once. A second request reports the open door.
- `graded-checks` (formerly `issue-281`) plays all four grades of the cat's reply. Each enables the same follow-up. Asking the first question again is refused without rolling, and the follow-up still works.
- `retries` (formerly `issue-284`) forces the shed door as a Champion. Without the iron spike, disadvantage cancels Remarkable Athlete and one d20 opens the way. With the spike, the higher of two rolls opens it.

Run just these fixture files from the repository root in PowerShell 7 after installing dependencies.

```powershell
npm.cmd test -- tests/surrender.test.mjs tests/graded-checks.test.mjs tests/retries.test.mjs
```

### Four career plots removed (#749)

The `item-uses-browser` test reuses the Delve deal's two local IDs. The visible and accessible labels must name the current module's item and target. The priced variant still checks refusal and payment. Gold keeps replay in `goblin-kings-gold`, seal and objective progress in `goblin-kings-gold-browser` and accessible discovery and recall in `handouts-browser`.

Use Git history for the 4,100 XP test character, map exports, plot studies and career comparisons. The [current market walkthrough](town-market.md) uses Gold. Retired IDs still identify refused starts and veteran property, including the protected Christening Cup. The Hesk in `issue-428` is a renamed test hermit for checking articles before proper names.

## Continuity and property (#750)

The outgoing tours and exports are in the reference revision. These checks run against the shorter roster or small fixtures.

| Retired adventure | Current evidence |
| --- | --- |
| Last Shift at Cinder Mint | The signature, 150 gp debit, payment warning and editorial export are gone. In `rewards-5e-browser` even a current session receives HTTP 404 for the former signing request. The Third Bell wand still appears on the veteran's sheet. The Fighter in `goblin-kings-gold-browser` restarts after a blocked library write and settles one victory. |
| The Bell That Rang Twice | `ferry-charter-browser` uses a small substitute island for paid and free passage. `character-library-5e` checks export, defeat and level limits. With no island, `rewards-5e` keeps both types of charter and rejects payment, repair and boarding by direct request. |
| The Well of the Hollow Moon | The repair prompt, return notice, fee and ending aliases are gone. `rewards-5e` preserves the moon and Harcourt find IDs and the earlier award. A second visit retrieves the other find in a cache without duplicating the award. `earlier-finds` and `leave-warning` check the messages on return. |

**Sales and abandonment.** The protected IDs in `character-5e.ts` keep the Christening Cup and Hollow moon off both markets. `rewards-5e` checks direct sale attempts. In `rewards-5e-browser` Ada sells only Blue gem, abandons an expedition and restarts with 100 gp, both keepsakes, the wand and her paid charter. The sheet matches the one saved after the sale. The recovery checks below cover unreadable and unsettled saves.

**Restart diagnostics.** Gold uses `tests/fixtures/restart-diagnostics.mjs`. The `restart-diagnostics-browser` test checks that a failed restart retains the original error and redacted evidence. CI collects `.verify-artifacts/restart-*/**`.

## Gold

The tests cover the direct and exploratory routes, seal with and without the procession, wrong setting, correction after restart, flight, voluntary departure, replay and repeat visits in `goblin-kings-gold` and `goblin-kings-gold-browser`. The `handouts-browser` checks cover successful typed retry, failed discovery and journal recall. The package includes all six PNGs under `adventures/5e/goblin-kings-gold/`.

- `carved-procession.png`, `drawbridge-winch.png`, `hollow-plinth.png`
- `knights-effigy.png`, `royal-seal.png`, `stained-bowls.png`

These four `goblin-kings-gold-browser` journeys now return to Gold. Each arrives at level 2 with 350 XP.

| Hero | Result on returning to Gold |
| --- | --- |
| Fighter | Block the library write on Leave, restart and settle once. Keep the crown, buy a 10 gp shield, equip for AC 15, keep 5 gp and leave Bea unchanged. |
| Rogue | Sell the crown for 25 gp, pay 26 gp for shortbow and 20 arrows, wield it and keep 14 gp. |
| Cleric | Prepare Shield of Faith. Sell turquoise and horn, keep crown, spend 50 gp and heal with Cure Wounds. |
| Wizard | Complete Arcana Expertise, two spellbook choices and preparation. Fund Magic Missile as above. Cast from the scroll, reload and verify consumption separately from slots. |

The Fighter also abandons the revisit after facing the sentry. The shield and 5 gp remain. A separate return recovers a missed find.

## Recovery checks (#746)

For an expedition still in progress or finished without settlement, stop the launcher first. Back up the library JSON and its sibling `<library>-adventures/` directory together before moving anything aside. Open a separate complete copy with the matching adventure data on the build that wrote it (for the outgoing release, [c11c537](https://github.com/barnabyg/dungeonOne/tree/c11c537fbec551acaa004d3461458aca93c2310b)). Continue there, finish if needed and check the settled character sheet before reopening that copy on a newer build. Keep copies separate. Abandoning on the new build frees the character but forfeits pending rewards, even for an ending the new build cannot read.

- `goblin-kings-gold.test.mjs` starts with a fresh library. A removed fixture and a changed fixture fail to resume by name and path while a third character continues unchanged Gold in the Sorting Shed. The library and all three saves remain byte-identical.
- `rewards-5e-browser.test.mjs` interrupts after the ending save. On a reduced roster, Continue explains recovery, cancelling abandonment preserves both files and confirming frees the character without paying out. The visit and save remain.
- `rewards-5e.test.mjs` checks both protected items, an ordinary sale, the veteran’s purse and award and find ledgers, both charter types and a defeated character. Without an island, the server rejects payment, repair and boarding. A two-visit cache checks separate finds and one ending award across interrupted and repeated settlement.

### Town after retirement

From the repository root with Node 24 and `npm.cmd ci` complete, run in PowerShell 7. This copies a synthetic veteran. Buttons work offline. Set `OPENAI_API_KEY` for live typed play.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('veteran-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/retired-veteran.json $p
npm.cmd run build && npm.cmd run browser -- --seed 7 --characters $p
```

1. Open Ada. Expect level 5, 6,500 XP, 75 gp, Third Bell and three valuables. With Gold alone, there is no ferry.
2. Visit town. Of the three valuables, only Blue gem can be sold. Confirm for 25 gp. Expect 100 gp, Pell Christening Cup and Hollow moon.
3. Start Gold and go back to the sheet. Choose Abandon. Check that the warning explains the loss of pending rewards. Confirm on this disposable copy.
4. Once the sheet responds, stop with Ctrl+C. Run only the final line again with the same `$p` and check that the purse, wand and both keepsakes remain.

## Launch replacements (#747)

The offline launcher journey in `default-launch-browser` resumes the
same fight on disk and settles Gold at 350 XP and 15 gp. The Gold
browser journey checks concealed, partial and full objective progress
through restart. The small `objectives-browser` fixture also checks
that a higher-priority alternate ending stays hidden. In
`journal-browser` a failed search followed by the first clue still
leaves the conclusion hidden. Both discoveries together unlock the
evidence once, including on restart. `handouts-browser` retains failed
checks, scripted retry and journal recall.

`release-run` and `gold-dm` cover the CLI, browser API, refusal,
interpretation, narration and button fallback. The [release walkthrough](goblin-kings-gold.md#reproduce-the-release-checks)
separates scripted checks from live play. The map check reported no
errors or warnings. The README picture shows seed 8 in the Sorting Shed.

## Historical rehearsal on the eight-adventure build

At the reference revision with Node 24 and `npm.cmd ci` complete, run this once from the root in PowerShell 7. Buttons work offline. Live DM play requires `OPENAI_API_KEY`. Use only the fixture, never a player's files.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('cutover-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-5-ada.json $p
npm.cmd run build && npm.cmd run browser -- --seed 24 --characters $p
```

1. Start Ada in the Well. Go via Well Mouth to Split Basin. Examine Cutaway basin. Take Tilted Gauge → Lip Stair → Warden’s Post → White Seam. Examine Wind the lure.
2. Follow Silk Curtain → Chalk Shelf → Siphon Bell → Survey Landing → Rib Bridge → Charter Ledge → Daylight Fissure → Chain Stair → Chain Foot → Stillwater Cell. Examine Float cradle and take the brass pilot float.
3. Return via Chain Foot to Moon Dial. Examine Worn pivot. Go through Balance Tube to Moon Cup. Examine Silver float in its cradle, take the moon and leave via Balance Tube → Moon Dial → Blind Overflow. Expect **A Moon in Daylight**, the moon and 100 gp. Buy a 75 gp ferry share in town. Expect level 5, 6,500 XP, 25 gp and a paid charter.
4. Create default Fighters Bea, Cal and Dee. Have Bea start the Delve and examine Chalk Marks. Return to the library without abandoning. Have Cal start Gold and follow the [direct route](goblin-kings-gold.md#a-direct-win-with-buttons) as far as examining the winch at Great Chasm. Return to the library the same way. Leave Dee idle.
5. Wait for enabled input, stop with Ctrl+C and preserve the entire `$d`, including `characters.json` and `characters-adventures/`. Test only separate copies. On the candidate, use the same browser command with `$p` pointing to the copy. Check that Ada can visit town, Bea sees recovery instructions, Cal can continue with his winch handout and Dee can start Gold. Keep all test saves local.
