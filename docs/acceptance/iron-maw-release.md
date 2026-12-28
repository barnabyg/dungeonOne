# The Iron Maw release · #765

This records the original release. See the [revised layout](../iron-maw.md#walk-the-checked-map)
and [current walkthrough](iron-maw-balance.md#checking-the-ransom) for #826.

**Historical release.** Gold (Medium, level 1) and The Iron Maw (Hard, level 2)
were the two expeditions in #765. The career reached level 3 at defaults.
See the [current roster](../../README.md#the-goblin-kings-gold) and the
[level-five career](level-five-career.md) for the full campaign.

For an uncoached run use PowerShell 7 at the repository root with
Node 24, npm 11 and a desktop browser. Leave `OPENAI_API_KEY` unset
for offline play. Set it only for a live DM.

```powershell
.\run --seed 0 --characters .\.scratch\maw-release-765\characters.json
```

Use a previously unused folder for a new run. Create a default Fighter
and look at both offers. Start Gold first. Before each decision, say
where the path leads, what looks dangerous and what you hope to find.
Before leaving, predict what you will keep. In town choose what to buy,
if anything. Enter the Maw with the same character. Compare the gear on
your sheet with what you actually used. To continue, wait for the reply
and enabled controls, press Ctrl+C, rerun the same command and choose
**Continue**. Record what you remember before following any guide.

**Stop here for blind play. The results and links below contain spoilers.**

## Routes and release checks

- [Both adventures](iron-maw-handoff.md#answers-and-evidence) gives the
  precise seed, order, sales, tactics and outcomes for each class.
  [Gold](goblin-kings-gold.md#a-direct-win-with-buttons) covers the
  opener’s controls. Use [the detours](iron-maw-detours.md) and
  [the four discoveries](iron-maw-handouts.md) for separate level-two starts.
- The [approved sketch](../iron-maw.sketch.json) and final adventure agree
  on the start, all 20 rooms, coordinates, floors, exits, regions and 22
  passages including traps and locks. `npm.cmd run map -- iron-maw` reports
  no layout errors or warnings. The drawing in the [design](../iron-maw.md)
  is the approved sketch. The release test compares the layouts directly.
- Take 75 gp of direct coin and a 25 gp cap or leave any of them behind.
  Detours add 80 gp, bringing the findable total to 180 of 200 gp.
  Defeat the gaoler and Wolf, reach Hollow Fang and leave alive for
  75 encounter XP plus 600 victory XP on the first direct win. The
  [gate and shopping report](iron-maw-balance.md) covers the approved
  two extra optional potions and subsequent measurements.
- The independent roster, recorded verdicts, offer levels, package contents
  and career target must agree. In the no-shopping career on seeds 0–199,
  174 Fighters, 193 Rogues, 147 Clerics and 153 Wizards entered the Maw.
  Respectively 154, 179, 105 and 101 reached level 3. Early caster survival
  remains advisory. The unprepared Wizard missed the aim of improving on
  107 in the previous build. Magic Missile raised 101 to 134 on those same
  arrivals. A shortbow cost the dual-wielding Rogue 50 net wins in 200
  paired trials. Do not recommend the same purchase for every build.
- The owner waived a fresh personal playthrough for this release.
  [Independent readings](iron-maw-handouts.md) and automated play cover
  different questions. No new human play, physical touch device, screen
  reader or live provider was used for these package checks.

## Repeat the package check

From the root with development dependencies installed and the npm cache
populated, use PowerShell 7. Keep `OPENAI_API_KEY` unset.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('maw-pack-' + [guid]::NewGuid())) -Force
npm.cmd run check:package && npm.cmd pack --offline --pack-destination $d.FullName
& "$env:SystemRoot/System32/tar.exe" -xzf (Join-Path $d.FullName dungeon-one-0.1.0.tgz) -C $d.FullName
Push-Location (Join-Path $d.FullName package)
npm.cmd install --omit=dev --offline --no-audit --ignore-scripts && npm.cmd run browser -- --seed 0 --characters ../characters.json
```

After Ctrl+C rerun the last line for the same character. Use a new folder
for each class, changing the seed as in the handoff. To isolate the handouts,
put a fresh copy of `tests/fixtures/libraries/level-2-ada.json` beside the
extracted `package` as `ada.json` and launch with `--seed 3 --characters ../ada.json`.
Finish with `Pop-Location`.

**Observed on Windows 11, Node 24.13.0, npm 11.6.4, headless Edge
159.0.4402.78.** One pack contained 274 files, 34,240,075 bytes compressed,
38,758,897 unpacked. All extracted files matched their sources. The four
new PNGs account for 11,824,240 bytes. The package check also validated
the six Gold images, fetched the winch, and played and replayed Gold
through the command-line adapter.

Five new Node processes launched the extracted game with only automatic
desktop opening suppressed. From spawn to printed URL the median was
521 ms (511–708 ms). After the first library response the server’s median
working set was 118 MiB (104–127 MiB), highest sampled process peak
171 MiB. Measure with `Get-Process -Id <server-pid>` using `WorkingSet64`
and `PeakWorkingSet64`. These are startup samples with a warm filesystem,
excluding npm, installation and the browser.

All four scripted [handoffs](iron-maw-handoff.md) ran against the installed
launcher with ordinary eligibility. They reached 1,025 XP and level 3,
including recovery from the blocked library write, reloading unfinished
choices and spending the purchases. Together they took 33.4 s. On the
extracted server, a separate seed 3 journey earned and inspected all
four pictures at 1280 × 900, with emulated touch at 360 × 640 and with
requests blocked. The desktop exports showed opposing wear, the rope
over the deck, the spring scar and three notches as briefed. Each run
recalled clues across restarts and replayed the same 84 transitions
to position 49, 1,012 XP, 130 gp, the bracer and the cap.

## Production measurements and next work

The pilot took about two hours before the release work began. These are
elapsed windows including approval waits and overlapping agent work.
They do not measure human writing time or isolated image latency.

| Stage | Elapsed | What fit in the window |
| --- | ---: | --- |
| #752 | 57 min | Five reviewed writing and design stages, map, budgets, isolated fights and guardian revision |
| #759 | 23 min | Connected 16-room build, first illustration and playtest |
| #760–761 | 18 min in parallel | Finished text, direct descent and detours, three more pictures. The slit sketch needed two edits. |
| #762–764 | 22 min in parallel | Reading and replay, four-class browser play, balance investigation, approved revision and repeat qualification |

[Full balance measurements](iron-maw-balance.md#reproduce-offline) include
51.7 s for both gates on eight workers and 111.8 s for all preparation
builds. Recording verdicts sequentially took 163.0 s. The clean package
check took 17.2 s. After building, `node scripts/run-tests.mjs --modules iron-maw`
passed 68 tests across ten files in 117.5 s including a 42.7 s gate
under concurrent regression load. A preliminary nine-file sample
including build took 74.4 s with a 29.0 s gate. The two-adventure gate
took 53.1 s on the same host in the regression run.
In [PR #767](https://github.com/barnabyg/dungeonOne/pull/767), the Gold gate
job took 102 s, browser jobs 159 and 199 s, checks 168 s and overall CI
217 s. Keep a single gate job with class workers while browser time
dominates. Reassess the split on each release. Report final
`npm.cmd run verify` and CI times against the exact submitted revision
on the release PR linked from [#765](https://github.com/barnabyg/dungeonOne/issues/765).

### Proposal for the remaining six adventures

Keep [#741](https://github.com/barnabyg/dungeonOne/issues/741) open.
This is a sizing proposal. No legend, price or new ticket is approved here.

Budget six work packages per dungeon. Review three legends and the five
design stages, pilot the riskiest connected section, finish routes and
writing, finish artwork, qualify play and balance, then release separately.
Run the two production tasks in parallel after the pilot. At this pilot’s
pace six similar adventures imply about twelve hours before releases,
market work and final qualification. Allow more for two-level ranges,
magic, extra illustration revisions and human review.

| Order | Separate delivery and dependency |
| --- | --- |
| 1 | Level 3–4 expedition. Price and test the level-four market alongside it, including medium armour, second-level scrolls and saving for plate. Reach 4 directly. Test both Cleric orders and the first magical finds. |
| 2 | Level 4–5 expedition. Add the level-five market with plate and third-level scrolls. Test affordable fallbacks, copying, carrying and stockpiles. Require the four direct wins to reach 5 after resolving level-four choices. |
| 3 | First level-five finale. Start with real arrivals carrying their savings and magic. Check a satisfying reward at the cap and a path without rare gear. Save those arrival cases for the independent second finale. |
| 4 | Alternative opener. Test either opener first and both in sequence. Compare their budgets and keep the main path independent of the extra XP. |
| 5 | Optional level-two island. Qualify the ferry separately with paid, free and already-held charters. Test before and after the Maw. Require no island award or purchase later. |
| 6 | Second level-five finale. Require it to work first on identical arrivals. Run both finale orders on surviving characters and check both ledgers. |

That is 36 adventure packages, two market tiers and a ferry package.
Reserve two further checks for the complete eight-adventure career
matrix and final release rehearsal. Across classes compare direct shopping
to starting gear, then exploration to shopping, on the
[approved review targets](iron-maw-balance.md). Count branch losses,
escapes, stalls and unspent reserves per starter as well as benefits on
arrival. Repeat affected 200-seed comparisons after changes. Recheck
eligibility, old libraries, package growth, handouts, startup and CI.
Keep the independent balance gate and both finales in the release criteria.
