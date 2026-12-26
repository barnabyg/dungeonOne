# The Iron Maw · connected pilot

[Design](../iron-maw.md) · [#759](https://github.com/barnabyg/dungeonOne/issues/759)

**Historical trial.** The paths and measurements below refer to
[38da8f4](https://github.com/barnabyg/dungeonOne/tree/38da8f478f16c90135b5790f9f33f6b2e724676f).
For the current build use the [two-adventure walkthrough](iron-maw-handoff.md).

This is the 16-room pilot before the four other rooms and three more
pictures. It uses the real browser server, a fresh copy of level-two
Fighter Ada and only this candidate. At the time, the normal catalogue offered Gold alone.

## Blind play first

Use PowerShell 7 at the repository root with Node 24 and dependencies
installed (`npm.cmd ci`). The fixture uses offline buttons only. Live
typed play requires `OPENAI_API_KEY` in the normal game and is outside
this trial.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('maw-759-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-2-ada.json $p
npm.cmd run build && node tests/fixtures/play-mechanism.mjs adventures/candidates/iron-maw.json $p 0
```

Open the printed URL. Open Ada, start The Iron Maw and follow the story.
At each fork or obstacle, say what you see and what you would try before
pressing anything. Can you work out the risk and find a way back?
Try a second fresh game with a different player using words alone.

For a restart, wait for a complete reply and enabled controls, press Ctrl+C,
rerun **only the last line** with the same `$p` and choose Continue.

**Stop here to avoid spoilers.**

## What the two readers saw

Two independent agents read the cues without a solution. Neither was a
human playtester. With the first PNG alone, one noticed the inscription,
right weight, bell, pulley and opposite wear. That reader initially
imagined lifting the right handle and pushing the left. On seeing the
actual controls they chose to lower the right pin to support the weight,
then raise the left to catch the upward pull, then test. They predicted
the bell on a right slip but were unsure how a left slip would show.

The other saw only the winch text and controls, with no earlier clue.
They chose the same settings, predicting a downward right slip and an
upward left scrape. They were unsure if the jam would reset the pins.
The winch now says both that the pins can be reversed and that a jam
leaves them in place. No change to the illustration. In Edge at 375 and
1,100 CSS pixels wide, Fit showed the whole line, four slots, opposite
silver wear, bell and weight. Zoom enlarged the detail and cropped the
lettering as expected. Human play and touch testing are still pending.

## Two browser routes on seed 0

Use a new folder for each. Both passed in headless Edge with a real
persistent library. These steps use the pilot’s exact encounters.

1. **Road → Upper Shelter → Iron Band.** Examine the jaw casting. Compare
   the picture to Read description. At Opposing Catches lower the right
   pin and test. Expect the right block to hold and the left to scrape
   upwards. Step back to the band and return. Restart. Both pins are
   still below. Journal → Jaw casting reopens the picture without a turn.
2. Raise the left pin. The way remains shut until Test the winch. Go down
   the stair, read the watch warning and take the covered trough. At
   Dry Cistern examine the tin, then take the potion. Do the same at
   the dressing case at Last Bend. Enter the gaol.
3. Use the spare chain against the Wolf with Athletics. End turn, confirm
   if asked, then flee to Last Bend. Ada gets away with 2 HP. Take a
   long rest at Dry Cistern and go back through Last Bend. The Wolf still
   has 9/11 HP and the chain is spent. Attack the first offered enemy
   each time, ending the turn when spent. Only victory opens the fang.
4. Examine the belt, take the silver and enter the hollow. Play continues.
   Examine the bags and drawrod separately. Take the cash and the cap.
   Return via the gaol, bend and cistern to Daylight Overflow. Leave
   for 600 ending XP, level 3, 75 gp and the cap.

**The gallery instead.** Skip the casting. Test immediately. The right
block slips first and rings once. Raise the left pin and test again.
Expect a downward score and no second bell. Lower the right pin and
test. Go via the stair, Span Head and Cracked Gallery. Read the warning
about rotten boards, nails and the waiting guard. Cross without a search.
Use the same attack policy. Examine the pull. The ladder stays shut.
Take the wooden toggle and use it on the pull. Return through the gallery
to Span Head. The boots have gone quiet. Take the span, open the pay chest
and take 35 gp in silver. Leave by Chain Landing, Dry Cistern and Daylight
Overflow. Expect a warning and **A lighter toll**, without the 600 XP.

The replay checks also sneak past the watch before pulling the rope.
The ladder still works but the guard stays. A sneak into the gaol and
even a successful chain strike with enemies still standing both leave
the hollow inaccessible. Two other replays use all three slots legally
before the gaol and win without taking the cap or the money.

- Wizard, session seed 6. Ring the bell, cast Mage Armor before crossing,
  then Magic Missile, Shield and three Fire Bolts against the runner.
  Enter the gaol at 5 HP, use a potion and the chain, finish at 9 HP.
- Cleric, session seed 9. Ring the bell and use two Guiding Bolts. Cast
  Cure Wounds at the cistern. Enter at 15 HP. Use both potions, the chain,
  Divine Spark twice and Sacred Flame twice. Finish at 5 HP.

## Gate and separate experiments

The [candidate](https://github.com/barnabyg/dungeonOne/blob/38da8f478f16c90135b5790f9f33f6b2e724676f/adventures/candidates/iron-maw.json) passed the loader
and map checks. The 17 passages and 16 rooms retain the sketch’s IDs.
The ladder from the shelter was the shortest theoretical route and was
locked from the other end. The planner now tries another route when it
cannot reach that flag’s setter. The ordinary descent goes through the
winch and trough. A declared route cannot repeat a waypoint. The gallery
route lists the head, gallery, rope and trough in that order. The return
to the head is implicit. No new mechanic or format was needed.

Gated with Gold as the earlier module, seeds 0–199, level 2. Raw cautious
survival of the weakest kit at the 5th percentile matched the two declared
routes and both sweeps. The gate’s cautious policy visits optional rooms
without a fight, including the gallery, even on the trough itinerary.
The judged classes passed Hard. With the 2-point allowance the Rogue’s
failed-check rate clears the threshold by only 1 point. Its seeded rate
clears the extra 3-point design margin. Both casters are advisory.

| Class | Seeded | All checks fail | Seeded kit |
| --- | ---: | ---: | --- |
| Fighter | 85% | 85% | Mace |
| Rogue | 79.5% | 74% | Shortsword only |
| Cleric | 70% | 74% | Mace and shield |
| Wizard | 76% | 76.5% | Quarterstaff and dagger |

**Disturbance.** With the level-two test Fighter and no Search, Disarm
or healing, crossing the rotten boards without ringing left 31 unhurt,
169 wounded and none dead. Calling the Bandit then crossing and attacking
left 10 unhurt, 186 wounded and four dead out of the same 200 seeds.

**Spare chain.** Six cohorts × five policies × 200 matched sessions.
Default kits, 5th percentile at level 2, two potions at the gaol. Compare
the harness’s ordinary cautious attacks to use-room with the named target
and approach. Both use spend-early casting. The Wizard may already have
cast Mage Armor. The zero-slot rows model spending every remaining slot
just before initiative, holding HP, active effects, other uses and the
random stream fixed. These are controlled stress cases. See above for
two real zero-slot journeys. Each cell counts victories out of 200.

| Hero | Ordinary | Gaoler Athletics | Gaoler Investigation | Wolf Athletics | Wolf Investigation |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fighter | 170 | 186 | 179 | 189 | 183 |
| Rogue | 174 | 161 | 161 | 169 | 169 |
| Cleric | 140 | 125 | 124 | 148 | 148 |
| Cleric, zero slots | 73 | 91 | 91 | 121 | 124 |
| Wizard | 152 | 155 | 170 | 158 | 161 |
| Wizard, zero slots | 69 | 66 | 78 | 87 | 109 |

Here each pair is **ordinary → Investigation against Wolf**, split
by first actor. HP is the mean after combat, including defeats.

| Hero | Hero first | Gaoler first | Wolf first | HP | Potions drunk |
| --- | --- | --- | --- | --- | --- |
| Fighter | 44→49/51 | 47→53/56 | 79→81/93 | 10.47→12.01 | 0.43→0.28 |
| Rogue | 83→79/90 | 39→36/46 | 52→54/64 | 9.71→8.86 | 0.77→1.00 |
| Cleric | 42→38/49 | 43→41/58 | 55→69/93 | 7.64→7.74 | 0.67→0.61 |
| Cleric, zero slots | 22→35/49 | 22→38/58 | 29→51/93 | 3.00→5.43 | 1.51→1.44 |
| Wizard | 66→64/76 | 37→40/51 | 49→57/73 | 7.33→7.29 | 0.69→0.63 |
| Wizard, zero slots | 32→49/76 | 13→27/51 | 24→33/73 | 2.48→4.39 | 1.31→1.25 |

With full HP on entry the Cleric went from 56 to 62 wins in 87, the
Wizard from 81 to 82 in 103. With zero slots but the same full HP they
went from 34 to 52 and 36 to 56. The zero-slot Wizard won 91/154 after
a successful check, 18/40 on a glancing blow and 0/6 without a use.
That policy gained 57 wins and lost 17. The zero-slot Cleric kept 1.09
Channel Divinity uses on average instead of 1.01. The Rogue gained
17 wins and lost 22. Keep the chain optional. It offers an alternative
for a depleted caster, while a Rogue often does better attacking.

## Reproduce

From the same checkout after building, run the checks below. The last
command includes Gold to account for earlier equipment. The fixture
launcher does not decide qualification.

```powershell
node scripts/map-5e.mjs adventures/candidates/iron-maw.json
node scripts/run-tests.mjs tests/iron-maw.test.mjs tests/iron-maw-browser.test.mjs
node tests/fixtures/measure-iron-maw.mjs
node scripts/balance-5e.mjs --classes fighter --styles cautious adventures/5e/goblin-kings-gold.json adventures/candidates/iron-maw.json
```

The last command narrows only the extra descriptive report.
The gate always plays all classes. The pilot contains 135 gp and
offers up to 800 XP. Repeat the full qualification on the complete
20-room adventure with all finds and handouts before release.
