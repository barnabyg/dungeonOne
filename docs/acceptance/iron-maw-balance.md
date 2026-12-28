# The Iron Maw · qualification and preparation

[Design](../iron-maw.md) · [Gate rules](../rules/balance-gate.md) · [Comparison method](../rules/balance-harness.md#comparing-preparation-758) · [#764](https://github.com/barnabyg/dungeonOne/issues/764)

**Hard passes.** The optional routes now repay their risks with healing.
Direct play still offers two potions. The early casters remain vulnerable.
A shield helps the Fighter, a bow hurts the dual-wielding Rogue, and
the Cleric’s choice of scroll matters. These are offline runtime trials
with seeds 0–199. They do not measure human play.

These historical measurements use the harness’s original equipment
timing. For the current browser preparation and restart check, use the
[town walkthrough](town-market.md#gold-to-the-maw).

## Checking the ransom

For [#826](https://github.com/barnabyg/dungeonOne/issues/826), the
first cut of Throat Stair left a failed-check Rogue sweep below Hard.
Changing the board damage alone also missed the threshold. The owner
approved an optional Investigation or Perception check on the wet tally.
A miss still shows the receipt and later demand. Success adds the name.
The four classes match the weakest figures below again on both routes
and both sweeps. Keep the original boards, opponents and healing.
Different routes draw dice in different orders. For the same assertions,
the Scarce journey with no direct healing now uses seed 2 in place of 41
and the thorough equipment comparison uses 4 in place of 0.

From the repository root in PowerShell 7 with Node 24 and npm 11,
run this block for a fresh level-two Ada. Buttons work offline.
Typed play requires `OPENAI_API_KEY`.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('maw-826-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-2-ada.json $p
.\run.bat --seed 1 --characters $p
```

1. Choose Ada and The Iron Maw with default settings. Read the toll
   notice. Go through Upper Shelter and Iron Band to Opposing Catches.
   Lower right, raise left and test. The stairs lead directly to Span Head.
2. Check the watch warning. Crawl through Chain Trough. The tally shows
   the paid receipt even without a roll. At Chain Landing the guard
   should still be visible. Head to Dry Cistern and Last Bend. Read the
   single-drop warning before entering the gaol.
3. Attack the gaoler, then the Wolf. End turns as needed. Enter Hollow
   Fang. Examine the bags and read the warning before taking anything.
   Take the cap from the drawrod. Return through the gaol, bend and
   cistern to Daylight Overflow. Leave and confirm **Every bag had a
   name** and the first victory award of 600 XP.
4. Repeat with a fresh copy. Take the ransom too for **The price of the
   fang** and 74 gp more, or skip the bags for **Out of the jaws**.
   For the interrupted expedition check, after copying the names wait
   for input, stop with Ctrl+C and rerun the last command only. Continue
   as Ada. The names should still be copied and the coins available.

### Automated journeys

The cautious collector took the ransom on both declared routes on seed 0,
missing the families’ ending. In the browser, Ada first withdrew with
the belt silver, then returned to copy the names and take just the cap.
The next expedition collected the ransom. After selling the cap, a fourth
trip via the tally found neither prize again. Copying the names still
supports any remaining claims. The purse stayed at 100 gp and the
credited XP stayed at 975.

### Retreat and uncoached play

On the same fresh browser setup, the [original retreat](https://github.com/barnabyg/dungeonOne/issues/818)
took 24 moves. The revised route takes 22 because the gate now leads
straight to Span Head in both directions. Count moves, including returns.
From Ransom Road follow the route below, solve the winch as above, turn
back at the boards and leave the prisoner’s pin alone. Try Leave at
the road and cancel the objective warning.

```text
shelter band scree band catches head gallery head trough landing cistern bars cistern bend cistern landing trough head catches band shelter road
```

In a separate uncoached seed-1 trial GPT-5.4 nano investigated the
blue-threaded receipt, expecting it to identify who was still trapped.
The provider refused the next request after 40 actions. That partial
run shows interest in the clue. It cannot establish how the final
choice plays or replace human sign-off.

## The gate and the amendment

The full 20-room module at `994199a` failed Hard. The weakest Rogue,
shortsword only, survived **71.5%** on seeded checks and **69%** on
always-fail. The isolated fight and the shorter pilot missed the combined
cost of the approaches. Even on the trough, cautious play visits quiet
side rooms, examines the live pin and crosses the boards. On failed-check
seed 0 the Rogue lost 2 HP at the bars and 1 on the boards, arriving with
12/15. Checks also consume random draws, so a different route changes
initiative and attacks.

We tried reversing the two opponents, which still gave 70% on failed
checks. One more common potion, whether at the cistern, pull or shackle,
gave 75% seeded and 78% failed. That passes the gate but misses the
seeded design margin by one point. Two more in the tin gave 79/80 but
would double the direct supply. **The owner approved one each at the
bell pull and filed shackle instead.** These two optional Examinations
have no roll and need neither a signal nor a rescue. Scarce may remove
any of the four. Neither new find earns sale proceeds or carries into town.

**Raw level-two survival, seeded / always-fail, percent.** One pair per
kit, 200 runs per branch. The required path, declared trough and declared
gallery gave the same weakest figures. Sweeps show the weakest kit.
The gate chooses spend-early on each caster kit after the standard trial.
Survival below level three is advisory for casters. Parity starts at
four. No earlier sure-held caster item applied.

| Class | Required and both declarations by kit | Jaws | Throat |
| --- | --- | --- | --- |
| Fighter | Mace 89.5/85, two daggers and club with dagger each 89.5/88.5 | 89/84.5 | 88.5/84.5 |
| Rogue | Shortsword with dagger 93/86, shortsword only 79/80 | 78/78 | 78/79 |
| Cleric | Mace or club with shield 81/74 | 77.5/71 | 75.5/67.5 |
| Wizard | Staff with dagger or daggers 83.5/75.5 | 81.5/71.5 | 78/69 |

Hard requires 75% including the established 2-point allowance. The
weakest judged seeded required result counts as 81%, six points clear
against the required three. The weakest sweep counts as 80%. Medium
would need 85%. The objective planner reaches the fang by the free
trough and leaves. All three victory outcomes share one award.

- Only the Mastiff exceeds the 30% ordinary one-hit cap, one of five.
  Its chances in table order were 85%, 75%, 59.2% and 53.8%.
  All other ordinary chances were at most 3.75%. The gaoler alone is
  boss. The strongest Wizard's control chance peaks at 17.85%, the
  Cleric’s at zero. Advantage with Sneak Attack or a levelled spell
  can exceed the cap on all five. Those stronger attacks are reported.
- Treasure is 180/200 gp including both permitted art objects. Common
  supplies sit outside that ceiling. A first victory pays 600 XP,
  enough to reach 900 from 300 even with no kills. At most 250 more
  XP come from fights. The always-succeed direct maximum was 725 for
  each class. Even the theoretical 899 + 850 ends at level three,
  inside the long-module limit of four.
- The gate solves the catches without ringing. With a level-two test
  Fighter, no Search, Disarm or healing, a quiet crossing of the boards
  left 31 unhurt, 169 wounded and none dead. After a premature test
  called the guard, 10 were unhurt, 186 wounded and four dead.
  [Crossing the span](iron-maw-detours.md) before signalling risks
  a 2d10 + 1 hit before either direct potion. Meeting the patrol even
  by sneaking keeps it there after a late signal.
- With default kits, cautious play and spend-early, compare ordinary
  victory counts to using Investigation on the Wolf with the chain.
  Fighter 179→184, Rogue 186→170, Cleric 162→152, Wizard 167→166.
  Spending remaining slots immediately before initiative as a stress
  test gave Cleric 103→132 and Wizard 90→125. Keep the action optional.

## Compare the same Gold survivors

The ordinary no-trade career plays cautious, seeded and conserve with
default kits and fifth-percentile rolls. Reusing the pre-retirement
[reference at c11c537](https://github.com/barnabyg/dungeonOne/issues/741),
each class has exactly the same number of level-two arrivals from 200.
Counts below are level-three arrivals. Each column uses its actual
Gold survivors.

| Class | Entered at two | Old Delve | Maw before amendment | Final Maw |
| --- | ---: | ---: | ---: | ---: |
| Fighter | 174 | 169 | 148 | 154 |
| Rogue | 193 | 178 | 169 | 179 |
| Cleric | 147 | 131 | 93 | 105 |
| Wizard | 153 | 107 | 86 | 101 |

**The unprepared Wizard misses the aim to improve on 107.** The Cleric
lost 26 completions relative to the old career. Isolate shopping by
replaying **the same 147 and 153 final-build arrivals** with the original
Gold sheet, choices and seed. Each could keep the crown, sell the
turquoise and horn and buy one 50 gp scroll. Results are victories,
then gains/reversals versus no purchase. Cautious normally visits
both new finds. Forcing the trough excludes both and keeps half-HP
healing. Direct uses avoid-optional and quarter-HP healing.

| Route and casting | Cleric none | Cure Wounds | Guiding Bolt | Wizard none | Magic Missile |
| --- | ---: | --- | --- | ---: | --- |
| Cautious, conserve | 105 | 94 (14/25) | 129 (35/11) | 101 | 134 (43/10) |
| Forced trough, conserve | 94 | 92 (18/20) | 119 (39/14) | 85 | 135 (54/4) |
| Direct, conserve | 78 | 76 (22/24) | 91 (41/28) | 73 | 125 (64/12) |
| Direct, spend-early | 92 | 102 (23/13) | 102 (12/2) | 122 | 131 (22/13) |

In the first row 126 read Cure Wounds at half HP or below, 145 read
Guiding Bolt on the first legal target and 150 read Magic Missile at
the first opportunity. A healing action can cost a turn against two
attackers. Try offence first. With spend-early the direct Cleric
options tied. The Wizard’s prepared result clears the old no-shop
number, which does **not** remove the unprepared shortfall.

## Real preparation careers

Each profile starts 200 heroes of each class from scratch. Follow
[the Gold policies](../rules/balance-harness.md#preparation-comparisons-757)
with cautious, seeded and spend-early. This explains the different
arrival counts from the preceding career. Keep the crown and resolve
normal level choices. In the Maw use seeded checks, avoid-optional,
conserve and normal rest and Last Stand rules.

- **A** spends nothing and uses no optional gear or consumables. Keep
  the 15 gp and unsold valuables from Gold.
- **B** buys the shield, shortbow with 20 arrows, Cure Wounds or Magic
  Missile as specified in #757. Use new finds. A and B follow the
  chain under the span via the trough.
- **C** takes Gold’s detours and sells the agate too. Buy a healing
  potion after the class item if affordable. In the Maw cross the scree,
  fight the Mastiff, signal before crossing the vacated span, release
  the prisoner and fight at the rack. Keep the cap and bracer. This
  route is specific to the comparison and never enters the gate.

**Victories on leaving / actual arrivals, then percent per starter
and per arrival.** All wins reached three. Guardian wins equalled
departure victories. No escapes or stalls at defaults. Every other
arrival fell at the gaol except three C Rogues and one C Cleric at
the rack.

| Class | A | B | C |
| --- | --- | --- | --- |
| Fighter | 98/152 · 49%, 64.5% | 146/173 · 73%, 84.4% | 36/59 · 18%, 61.0% |
| Rogue | 113/162 · 56.5%, 69.8% | 114/193 · 57%, 59.1% | 49/103 · 24.5%, 47.6% |
| Cleric | 54/148 · 27%, 36.5% | 90/177 · 45%, 50.8% | 1/4 · 0.5%, 25% |
| Wizard | 47/150 · 23.5%, 31.3% | 139/175 · 69.5%, 79.4% | 5/10 · 2.5%, 50% |

All Gold A/B deaths were in the throne room. Gold C deaths by room
show why recommending every detour would be poor advice.

| Class | Cart tracks | Nest | Barracks | Shrine | Pillars | Tomb | Throne |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fighter | 8 | 0 | 37 | 29 | 25 | 25 | 17 |
| Rogue | 10 | 1 | 18 | 17 | 23 | 18 | 10 |
| Cleric | 22 | 2 | 77 | 28 | 37 | 27 | 3 |
| Wizard | 12 | 4 | 81 | 44 | 22 | 20 | 7 |

**Resources per Maw arrival**, including defeats, in A / B / C order.
HP and slots are measured before settlement. No long or interrupted
rests. No potions or scrolls spent on A.

| Class | HP left | Slots left | Short rests | Potions drunk | Last Stands |
| --- | --- | --- | --- | --- | --- |
| Fighter | 6.72 / 8.60 / 5.27 | — | .03 / .01 / .03 | 0 / .25 / .78 | 0 / .18 / .58 |
| Rogue | 7.91 / 5.20 / 3.24 | — | .09 / .03 / .08 | 0 / .88 / 1.45 | 0 / .31 / .60 |
| Cleric | 3.01 / 4.38 / 1.00 | 2.31 / 2.36 / 2.50 | .01 / 0 / 0 | 0 / .44 / .25 | 0 / .43 / .25 |
| Wizard | 2.99 / 6.90 / 3.40 | .78 / .95 / .80 | .09 / .01 / 0 | 0 / .42 / 2.50 | 0 / .18 / 2.20 |

**Real trades and use.** B and C arrive in town after Gold with 15 and
30 gp in cash, then hold 50 and 75 gp after voluntary sales. All could
buy their class item. A enters the Maw with 15 and leaves a winner with
90 gp. The table gives B / C before and after the Maw, excluding any
later sales. Loads use the game’s lb and the first seed matching all
three profiles.

| Class, Gold seed | Paid gp B / C | Enter gp | Leave gp | Load B / C of capacity | Use B / C |
| --- | --- | --- | --- | --- | --- |
| Fighter 0 | 10 / 60 | 40 / 15 | 115 / 145 | 21.8 / 48.8 of 240 | 173 / 59 shields equipped |
| Rogue 3 | 26 / 26 | 24 / 49 | 99 / 179 | 18.48 / 45.98 of 90 | 693 / 678 arrows fired |
| Cleric 12 | 50 / 50 | 0 / 25 | 75 / 155 | 31 / 58.5 of 150 | 154 / 3 Cure Wounds scrolls |
| Wizard 9 | 50 / 50 | 0 / 25 | 75 / 155 | 6 / 33.5 of 90 | 173 / 10 Magic Missile scrolls |

Twelve winning B Clerics returned with their scroll. All 36 winning C
Fighters retained their town potion. Selling the bracer adds 25 gp to
the C purse. That makes 170, 204, 180 and 180 gp. Selling the cap adds
another 25 gp to either route. See [level-three choices](../iron-maw.md#four-class-budgets-for-the-next-expedition).
The C Rogue can now reach the 200 gp healing reserve while keeping both
trophies. A C caster can reach 200 by selling the cap. The extra gear in
C’s pack costs capacity and conferred no benefit by itself.

## Isolate the purchase and the level

For each class, **200 new Maw trials** at level two. Pair actual same-seed
Gold survivors, rotating matched loads over trial seeds. Fix rolled
abilities, kit, class choices, funds, prior XP, rest, direct route and
B’s use of both new potions on both sides. This A therefore differs from
the career A. Missing pairs are Gold defeats on at least one side. All
arrivals here were level two. A gain means the second side alone won.
A reversal means the first alone won. Points are percentage points.

| Build | A/B matches | A→B wins | Gains / reversals | Points | Shared wins | HP change | B/C matches | B→C wins |
| --- | ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| Mace Fighter | 151 | 160→168 | 14 / 6 | +4 | 154 | +0.38 | 54 | 168→168 |
| Dual Rogue | 159 | 168→118 | 14 / 64 | −25 | 104 | −2.23 | 102 | 118→118 |
| Cleric | 147 | 100→99 | 30 / 31 | −0.5 | 69 | +0.68 | 3 | 99→99 |
| Wizard | 148 | 95→157 | 80 / 18 | +31 | 77 | +0.48 | 9 | 157→157 |

- On shared wins the Fighter spent 0.12 fewer Second Winds. Gold seed
  18, trial 14, the first total of 12 dealt 5 HP at AC 12 and missed at
  AC 14. The Rogue spent 0.54 more potions. The Cleric retained 0.35
  more slots and the Wizard 0.53 more, also saving 0.49 potions.
- There were **zero B/C gains or reversals**. On Gold 116, trial 134,
  both Fighters won after 48 HP of cumulative damage. C drank the town
  reserve for 7 HP and finished at 8, B rested and finished at 17.
  This was the only town use in those 200 Fighter pairs. Other classes
  simply banked money. Three and nine distinct caster matches cannot
  establish a general exploration effect.
- All four Cleric combinations of mace or club and Protector or
  Thaumaturge reproduced the Cleric results. Both Wizard kits agreed.
  The two-dagger and club-and-dagger Fighters both bought a potion
  instead of a shield. A/B matches 161 each, B/C 63 and 81. All paired
  comparisons tied at 159 wins with no gains or reversals. Actual B won
  146/181 on each, C 36/67 and 47/91. Shortsword-only Rogue B won
  105/174, C 16/35. Across 126 A/B matches the bow gave 144→118,
  10 gains and 36 reversals (−13 points). Its 34 B/C matches tied at
  118 without a gain or reversal.

**Tactics and alternative purchases.** One legal Gold arrival per build,
then 200 encounter seeds, with the same direct play and new finds.
These are repeated trials on one load. Keep the crown. Use the real
market and first legal gear changes and scroll casts.

| Gold arrival | Alternative | Wins | Gains / reversals | Evidence of use |
| --- | --- | --- | --- | --- |
| Dual Rogue 3 | 50 gp reserve potion | 168→170 | 2 / 0 | 3 drinks, including a gain on trial 66 |
| Dual Rogue 3 | 26 gp bow, then draw both blades | 168→147 | 19 / 40 | 200 opening shots, 161 got the dagger back in hand |
| Shortsword Rogue 3 | 2 gp dagger | 144→168 | 43 / 19 | 200 equips |
| Cleric 12 | 50 gp Guiding Bolt | 100→131 | 64 / 33 | 199 reads |
| Cleric 12 | Same, spend-early | 130→143 | 16 / 3 | 199 reads |

The bow occupies both hands and loses the light extra attack. Even
switching back takes separate interactions. Keep the blades and save
for protection or carry the reserve. Buy the dagger if missing. The
50 gp Cure Wounds scroll can save slots, but Guiding Bolt is the better
first test here. The historical #757 defaults remain available for
comparison, including the sustained bow and immediate Magic Missile.

**Timing the approved purchases.** In the [design](../iron-maw.md#three-arrivals-from-gold),
Rogues switch back to melee and casters save their scrolls for a particular need.
Replay every default-kit Gold survivor from each profile’s 200 starts
(seeds 0–199) on its own seed. Run the direct Maw three times per
arrival with the same level choices, new finds, seeded checks and
conserve policy. First skip town. Then shop as in that profile and
compare #757 with the timing below on that same purchased load.
Even C takes the trough here, so its results differ from the full careers.
The Fighter already equips the shield under #757.

Wins and uses are counts. Each gain / reversal pair compares the new
timing with the named baseline on the same arrivals. Uses count arrows
fired or scrolls read. Unused items earn no credit.

| Class and profile | Arrivals | Wins skipping town / #757 / new timing | Gains / reversals vs skipping town | Gains / reversals vs #757 | Uses #757 → new timing | Wins with new purchase unused |
| --- | ---: | --- | --- | --- | --- | ---: |
| Rogue B | 193 | 162 / 114 / 141 | 18 / 39 | 33 / 6 | 693 → 193 | 0 |
| Rogue C | 103 | 86 / 62 / 75 | 11 / 22 | 17 / 4 | 384 → 103 | 0 |
| Cleric B | 177 | 92 / 90 / 90 | 35 / 37 | 16 / 16 | 154 → 172 | 4 |
| Cleric C | 4 | 3 / 1 / 2 | 1 / 2 | 1 / 0 | 3 → 4 | 0 |
| Wizard B | 175 | 82 / 139 / 117 | 46 / 11 | 13 / 35 | 173 → 135 | 7 |
| Wizard C | 10 | 1 / 7 / 5 | 4 / 0 | 1 / 3 | 9 → 6 | 0 |

- **Rogue.** Shoot once, swap the two-handed bow for the shortsword,
  then equip the dagger at the next legal interaction. In B / C order,
  168 / 90 made a melee attack, 155 / 85 equipped the dagger and
  93 / 54 attacked with it. Switching reduced the loss from sustained
  archery. Keeping both blades from the start still won more often.
- **Cleric.** Read Cure Wounds at the first legal opportunity below
  full HP instead of waiting for half HP or less. B spent more scrolls
  for the same number of wins, with 32 outcomes changing direction.
- **Wizard.** Reserve Magic Missile until at most one first-level slot
  remains, then read it at the first legal opportunity. The delay
  improved on skipping town but lost wins against immediate use.
  The C caster samples are too small to generalise.

**Level only.** Same starters, legal level-specific choices, starting
kit, direct B tactics and finds, no shopping. Play each level on every
trial seed. Class resources and HP change together. Changes in resources
below use shared wins, before the return to town.

| Class | Max HP | Wins L1→L2 | Gains / reversals | Points | Both | Change at level two |
| --- | --- | --- | --- | ---: | ---: | --- |
| Fighter | 11→18 | 74→160 | 97 / 11 | +43 | 63 | +3.30 HP, one Action Surge, −0.29 Second Winds |
| Rogue | 9→15 | 116→168 | 67 / 15 | +26 | 101 | +4.15 HP, −0.36 potions, Cunning Action available |
| Cleric | 9→15 | 37→100 | 75 / 12 | +31.5 | 25 | +2.60 HP, +1.12 slots, one Channel Divinity spent |
| Wizard | 7→12 | 46→95 | 61 / 12 | +24.5 | 34 | +3.65 HP, +0.50 slots, Scholar available |

Both casters gain a third first-level slot. Tactical Mind is available
but never taken. The single-blade Rogue rose from 78 to 144 (79/13),
both other Fighters from 89 to 159 (78/8). No build showed level parity.

## Sensitivity and decisions

**B victories per 200 fresh starts** in class order. Except on Scarce
the arrival counts match default B unless stated. Change one factor
from defaults except where the row explicitly combines two.

| Change | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Defaults | 146 | 114 | 90 | 139 |
| Scarce, arrivals 168 / 184 / 163 / 168 | 133 | 86 | 75 | 126 |
| Half treasure | 146 | 162 | 92 | 82 |
| Prices ×1.5 | 146 | 114 | 92 | 82 |
| Stockpile, sell crown, or both | 146 | 114 | 90 | 139 |
| Half prices and stockpile | 146 | 121 | 91 | 143 |
| Strength × 5 lb | 146 | 114 | 90 | 139 |
| Spend-early in Maw | 146 | 114 | 130 | 150 |
| Half XP | 0 | 0 | 0 | 0 |

At 25 gp the Rogue misses the bundle by 1 gp and does better. Neither
caster can buy a scroll on half treasure or at 75 gp. Scarce changed
Fighter B→C from flat to +4.5 points. Five of 30 C Fighters used a
town potion. Default B has less than 50 gp left after the priority buy.
At half prices B could buy one extra potion each, C two. Only 1, 26,
4 and 5 B heroes used any town potion. No class swept the guardian.
Selling the crown funded extra C supplies for Rogues and casters but
raised C career victories only from 49 to 50 for the Rogue. Reduced
capacity did not change the B results. Half XP stalled every survivor
before the Maw. Failed or successful checks alone left direct B
unchanged. C wins went from 36/49/1/5 to 34/50/1/3 on failure and
35/53/1/5 on success.

**Owner-approved review targets for later handoffs.** Compare each
class on matching loads at its intended level. Look for at least two
net wins per 200 paired trials, or a measurable reserve on shared wins,
such as 0.35 more spell slots or 0.12 fewer Second Winds spent on
average. The two wins come from the Rogue’s small reserve benefit and
are a prompt for review, not evidence of statistical significance.
Look for an additional exploration benefit by the next handoff, including
a retained 50 gp supply. Keep the deaths needed to earn it visible.
If the comparison is flat, check actual use, affordability, duplicate
finds and tactics. Keep the established gate independent.

## Reproduce offline

From the repository root in PowerShell 7 with Node 24 and dependencies
installed. Use the shipped modules in career order.
These commands read no player library.

```powershell
$gold = 'adventures/5e/goblin-kings-gold.json'
$maw = 'adventures/5e/iron-maw.json'
npm.cmd run balance -- --classes fighter --styles cautious --percentiles 5 $gold $maw
foreach ($class in 'fighter','rogue','cleric','wizard') {
  node scripts/career-5e.mjs --required-level 3 --class $class $gold $maw
}
npm.cmd run compare -- --all-builds --qualify $gold $maw
node tests/fixtures/measure-iron-maw.mjs
node tests/fixtures/measure-maw-purchases.mjs
```

For per-seed JSON add `--json` before the paths and use
`npm.cmd run --silent compare`. For sensitivity, replace `--all-builds`
with each option below and retain `--qualify`.

```text
--set itemsFound=scarce
--set treasureFound=50
--set merchantPrices=1.5
--stockpile
--sell-crown
--stockpile --sell-crown
--stockpile --set merchantPrices=0.5
--set carryingCapacity=5
--set xpRate=0.5
--casting spend-early
--checks always-fail
--checks always-succeed
```

On this Windows host under concurrent qualification the sequential
balance CLI after build took 279.9 s including Gold, the Maw and
one extra descriptive Fighter report each. Its display filters do
not narrow the gate. Eight parallel class workers using the same
gate calls took 51.7 s overall. Fighter, Rogue, Cleric and Wizard jobs
took 51.6, 37.3, 39.6 and 36.9 s for Gold and 39.8, 27.6, 32.5 and
31.0 s for the Maw. The four ordinary careers took 11.0 s in sequence.
The all-build comparison with build and JSON took 111.8 s. Individual
default-kit sensitivity runs after build took 26–49 s with up to three
in flight. Reserve full comparisons for qualification and changes to
the underlying fights or economy. During edits use the seed-4 detour
test or `npm.cmd run compare -- $gold $maw` for the small control.
