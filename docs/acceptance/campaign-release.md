# Eight illustrated adventures · #794

## Fresh start

From the repository root in PowerShell 7 use Node 24, npm 11 and a
desktop browser. The Windows launcher installs missing dependencies and
builds the game. Leave `OPENAI_API_KEY` unset for offline buttons. Set it
only for live AI play.

```powershell
$p = Join-Path .scratch ("eight-794-" + [guid]::NewGuid() + "/characters.json")
.\run.bat --seed 0 --characters $p
```

Follow the printed address. Create a default Fighter. Read the offers,
choose an opener and explain what attracts you. At a fork, predict the
way down, a hazard and a risk worth taking. Before changing a control,
describe the marks that led you to try it. On returning to town say what
you would keep and what you would buy. Record your answers before reading
the results.

To test continuation, wait for a complete reply and enabled input, stop
with Ctrl+C and repeat **only the last line** in the same shell. Choose
**Continue**. Check the room, health, journal and any controls you moved.

**Stop here for blind play. The reports below reveal routes and solutions.**

## What to expect

Gold is recommended first. The Lantern is another level-one start.
The optional Golden Eel trip needs a ferry crossing. Four main victories
at defaults reach level five without the island, a second opener or
repeating a dungeon. Resolve level choices before setting off again.
Both finales are available first.

- [Four direct careers](level-five-career.md) gives the route, gear and expected results for each class.
- [Browser journeys](campaign-journeys.md) covers the alternate opener, paid and free crossings, changed settings and both finale orders.
- [Independent play](campaign-playtest.md) records uncoached observations separately from automated checks.
- [Preparation comparisons](campaign-preparation.md) reports equipment, level and career trials independently of the [balance gate](../rules/balance-gate.md).

## Clean package rehearsal

The following measurements cover **6578684** on Windows 11, Node 24.13.0,
npm 11.6.4 and headless Edge 159.0.4402.78. They predate the later
Banquet and Furnace control revisions. See the release PR linked from
[#794](https://github.com/barnabyg/dungeonOne/issues/794) for final
verification and CI on the submitted revision.

- The archive contained **379 files**, 105,653,521 bytes compressed and
  110,705,910 unpacked. SHA-256 over the tarball was
  `45098e01a2980b7eeb28d6f2740c2f3a2cb5652fbc7ad092fb1060d15c5e5db4`.
  All extracted file digests matched their sources. The eight loaded
  module hashes matched their qualified verdicts.
- Installed production dependencies offline. The launcher resolved OpenAI
  from the extraction. A Node import hook rejected file resolution outside
  it. The test driver supplied Playwright separately and suppressed opening
  a desktop window. The launcher served the ordinary built-in list.
- A new Fighter saw all eight offers and Gold recommended. The four
  [career journeys](../../tests/campaign-handoff-browser.test.mjs) ran
  together in 42 s against the packaged launcher, including interrupted
  settlement, town purchases, restarts and the Fighter’s two finale orders.
  Separate illustrated routes earned **38 PNGs** (102,229,512 bytes).
  SHA-256 of every browser response matched its feature’s source picture.
  All **61 town WebPs** (1,499,516 bytes) returned HTTP 200, the expected
  image type and matching digests. This was offline automation. It did
  not exercise a live DM, physical touchscreen or screen reader.

### Startup

A second fresh extraction and production install gave these samples.
Time spans Node process creation through the printed URL. Read
`WorkingSet64` and `PeakWorkingSet64` with `Get-Process` after the first
`/api/5e/library` response. Use a new process and empty library each time.

| Sample | Launch | Working set | Highest process peak |
| --- | ---: | ---: | ---: |
| First launch after install | 1,798 ms | 180.7 MiB | 248.1 MiB |
| Five subsequent launches | Median 1,347 ms (1,299–1,413) | Median 180.7 MiB | 256.9 MiB |

These include module and picture validation. They exclude npm, dependency
installation and browser memory. The first launch was cold for this
installation only. The OS file cache was not cleared. Concurrent work
and disk caching limit comparisons with the [two-adventure release](iron-maw-release.md#repeat-the-package-check)
(34,240,075 bytes compressed, 521 ms median, 118 MiB median).

### Six-adventure checkpoint

The same startup measurement at `61bef97` used a clean Git archive and
an offline production install. The tarball held **366 files**, 85,050,164
bytes packed and 89,944,636 unpacked. Its SHA-256 was
`bc20fb275f3823668cffecb8842586481b95a9e157f7efe93313b2ad69cc3dff`.
All six launches returned six adventures in the first library response.
The OS cache was left intact. Desktop opening was suppressed and no
browser or live API was used.

| Sample | Launch | Working set | Highest process peak |
| --- | ---: | ---: | ---: |
| First launch after install | 1,250 ms | 166.7 MiB | 233.8 MiB |
| Five subsequent launches | Median 904 ms (831–928) | Median 159.2 MiB | 227.5 MiB |

### Repeat the package smoke check

Run from the repository root with development dependencies installed,
a populated npm cache and the API key unset. The check rebuilds `dist`,
so let other local builds finish first. Use a fresh extraction for
each rehearsal.

```powershell
$d = New-Item -ItemType Directory -Force -Path (Join-Path .scratch ("pack-794-" + [guid]::NewGuid()))
npm.cmd run check:package && npm.cmd pack --offline --pack-destination $d.FullName
& "$env:SystemRoot/System32/tar.exe" -xzf (Join-Path $d.FullName dungeon-one-0.1.0.tgz) -C $d.FullName
Push-Location (Join-Path $d.FullName package)
npm.cmd install --omit=dev --offline --no-audit --ignore-scripts && npm.cmd run browser -- --seed 0 --characters ../characters.json
```

Create the Fighter, check the recommendations, visit town and inspect
a pictured offer. Leave town, start Gold and [earn the drawbridge
handout](goblin-kings-gold.md#a-direct-win-with-buttons). After Ctrl+C,
run `npm.cmd run browser -- --seed 0 --characters ../characters.json`
in the extracted package and check the journal. Stop and use
`Pop-Location` to return. This short check samples the longer journeys above.

## Verification cost

The [retirement audit](retirement-audit.md#measured-change) records the
original campaign and Gold alone. For the two-adventure build at
[fbf8f47](https://github.com/barnabyg/dungeonOne/actions/runs/52006059764)
GitHub Actions took 232 s overall. The gate took 196 s, browser jobs
217 and 201 s, and checks 126 s.

On eight local workers the [two-adventure gate](iron-maw-balance.md)
took 52 s. Recording verdicts during this expansion took about 122 s
for four dungeons, 215 s for seven and 236 s for eight. A focused
three-module run took about 46 s in the gate, 17 s on careers and
24 s on other tests. A separate quick and browser run took 322 s for
2,096 tests under load. These are individual samples of different
workloads. They cannot be added to estimate a full verification.

CI now distributes the gate across **three runners**. The existing
encounter-count times recommended-level weights total 16, 15 and 13.
The browser jobs still run in parallel. The four-class career runs once
with checks and remains part of every local module selection. No gate
seeds or classes were dropped. Preparation comparisons remain separate
qualification runs.

A local `npm.cmd test -- --ci-part gate-3` passed all 17 tests for the
Banquet and Maw share in 73.5 s after build, including 72.0 s gating.
The standalone career took 11.0 s. Of 200 starters per class, 131
Fighters, 164 Rogues, 70 Clerics and 84 Wizards reached level five
without shopping in this independent simulation.
