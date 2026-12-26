# The Drowned Cathedral · qualification for #786

[Design and map](../drowned-cathedral.md) · [Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Uncoached start

From the repository root in PowerShell 7 with Node 24, npm 11 and
dependencies installed, start level-three Fighter Ada in a fresh library.
Buttons
work offline. Live DM play through the normal launcher needs `OPENAI_API_KEY`.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('cathedral-786-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-3-ada.json $p
.\run --seed 6 --characters $p
```

Open the printed URL, choose Ada and start The Drowned Cathedral.
At each fork, say where you would go and why. Before trying a control,
say what you expect to happen and how you would recover. Wait until
the controls are enabled, press Ctrl+C and run the last line again with
the same `$p` to continue. Try recalling your drawings in the Journal.
For a separate text-only run block `*/api/5e/handouts/*` in browser
developer tools before starting.

**Stop here for uncoached play. The route and measurements below give away the answers.**

## The bell rope

The [sketch](../drowned-cathedral.sketch.json) matches all 20 rooms,
21 passages, floors, regions, exits, trap, ladder and stair. The map
reports no errors or warnings. The literal marked walk is

```text
causeway shelter belfry sluice stair choir stalls crossing vestry
lights altar bell altar lights vestry boathouse
```

For the whole descent including the cage, guarded font and organ loft use

```text
causeway shelter belfry diver chain cache chain diver belfry sluice
stair choir font crossing pipes loft hatch loft pipes crossing
vestry lights altar bell altar lights vestry boathouse
```

Rest in the shelter before the descent if necessary. A win in the loft
unfolds the hatch ladder to the shelter in both directions. In the
nave, the vestry is a rest site beside the boathouse exit. You can also
retrace the braid to the causeway.

1. At the belfry examine the tide section. Optionally visit the diving
   stage, read the slate and return. At the sluice examine the plate.
   Move the stop to the nave side and test. Air whistles above the
   water. Visit the belfry again, return to the controls and restart.
   The port is still High and the stop is on the nave side. Recall
   the section from the Journal. The log and settings stay put.
2. Lower the port and test. The low port reaches the sump. The nave
   stop lets the flap swing out to sea. The grille opens both ways
   and the controls retire. No examination, item or roll is mandatory.
   Testing against the sea stop first calls a Ghoul to the anchor,
   exactly once, even if the cage was visited earlier.
3. Follow the dry stalls past the font. At the vestry read the chandelier
   study. The unchecked case hides the Wand of the War Mage +1, which
   attunes on pickup for a spellcaster with space. The chest here and
   the pouch in the aisle each hide a Potion of Greater Healing.
   Both can be missing on Scarce. The wand remains.
4. On the seeded browser walk, take the first available mace attack,
   end the turn and repeat. The release is optional. On other seeds
   consider Second Wind, Action Surge or the release against the mother.
   Flee to the aisle if needed. The altar stays closed until the
   encounter is won. Neither sneaking nor escaping after the fight
   without reaching the bell earns the objective.
5. At the bell read the dedication. Examine the pin, take the clapper
   and go back through the altar and aisle to the vestry. Turn west.
   Leave at the boathouse. Seed 6 with the actions in the browser
   test gives Ada 70 encounter XP and 1,800 objective XP, reaching
   2,770 and level four. Taking nothing also qualifies. A wounded
   enemy that flees pays half its XP, so the encounter total varies.
6. Choose +2 Strength and longsword mastery. On a repeat, the pin
   holds no second clapper. The previously untouched offering box
   yields 350 gp and the votive still holds the amber. Take just the
   gold and leave. The test checks 2,770 XP, 350 gp and one trophy.

The two declared routes follow the braid or visit the diver first.
The planner lists rooms only once. Cautious play also searches safe
side rooms such as the chain anchor. The route test with failed checks
and both bottles and the sword missing (runtime seed 32) finishes
with every class by taking the fewest-fights path. Only the altar pays
encounter XP. The player flight test (runtime seed 2) drops the hoop
for 5 damage on a miss, flees, rests and returns. The mother still has
6/11 HP and the release is spent. Winning then reaching the bell earns
an empty-handed victory via the causeway. Trace replay agrees.

At the optional stage, free the diver’s hose for directions to the
seam beneath the pearl cage. The directions still work after a failed
search. The fourth link from the anchor can break only once, for
1d6 damage with a Dexterity save for half. The safety line holds.
The Skeleton protects the pearl and silver badge. The Goblin Boss
guards the garnet at the font and the Hobgoblin Warrior guards the
+1 Shortsword and ladder at the loft. The sword may be missing on Scarce.
Runtime seed 8 takes all three detours, uses the ladder both ways,
rests once in each region, wins and leaves with the extra 225 gp in
valuables and 2,220 XP earned. No disturbance is needed.

## Why the brood guards the bell

The delegated reviewer approved the original [legend](../drowned-cathedral.md)
for a connected trial and then the amended guardian. The isolated
Giant Spider and the connected pilot both gave 74% weakest Fighter
survival with four Greater Healing potions. The unmodified full map
fell to 70% seeded and 71.5% always-fail. The Belfry sweep reached only
68.5% seeded. Cautious play searches and attempts to disarm the optional
chain before proceeding, which changes the rolls. Using the chandelier
gave 85% but the judged policy never uses it. A trial glass chime
hazard before resting gave 69% and was removed.

The [SRD 5.2.1 Giant Spider](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=353)
bite gave 61.5% with the full map. Two Giant Wolf Spiders gave 71.5%.
A Giant Wolf Spider and one Spider gave 94.5%. The final altar puts a
[Giant Wolf Spider](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=355)
above **two** ordinary Spiders and cuts the direct supply to two bottles.
Choosing which one to strike first now matters. The mother alone is
the boss. She uses the ordinary spider icon and the same morale DC 6
as the existing Giant Spider. Her bite deals 1d4 + 3 piercing and
2d4 poison. The existing Giant Spider and its house rider are unchanged.

## Gate

Raw survival percentages, **seeded / always-fail**, 200 seeds per kit
at each level. The required route and both declared routes give the
same minima. The sweeps give their weakest kit over both levels.
Casters chose spend-early after the normal comparison. No previous
sure-held item applies. The optional font, loft and hatch beyond the
loft are avoidable. The cage is in the Belfry sweep.

| Hero and kit | Level 3 | Level 4 | Belfry | Nave |
| --- | --- | --- | --- | --- |
| Fighter, mace | 86.5/83.5 | 96.5/96 | 85.5/83 | 86.5/83.5 |
| Fighter, two daggers or club and dagger | 92.5/90 | 98.5/97 | | |
| Rogue, shortsword and dagger | 93.5/94.5 | 99/99.5 | 82/83.5 | 83.5/85 |
| Rogue, shortsword | 83.5/85 | 95.5/96.5 | | |
| Cleric, either shield kit | 92.5/91 | 95.5/95.5 | 74/77 | 92.5/91 |
| Wizard, either kit | 96.5/95.5 | 98.5/98 | 91.5/90 | 96.5/95.5 |

**Hard.** The weakest required seeded rate of 83.5% counts as 85.5%
after the 2-point allowance. It clears Hard with the required 3 points
of slack. Medium would require 88% with slack. The closest sweep is
the Cleric at 74% raw, 76% credited. At level four the Cleric trails
the Fighter by 1/0.5 points and the Wizard leads by 2/2, within parity.

- Above the 30% ordinary one-hit cap, the Fighter has 3 of 6 targets
  (both young at 85% and Skeleton at 60%). Rogue, Cleric and Wizard
  each have 2 of 6, the young at 85%, 70% and 98% respectively.
  Control exceeds the cap on Ghoul and Skeleton for the Cleric
  (34.3%, 42.2%) and on Goblin Boss for the Wizard (31.6%).
- The theoretical maximum is 620 encounter plus 1,800 ending XP.
  From 6,499 this reaches level five. The strongest direct run on
  always-succeed earns at most 2,220 for each class. The disturbance
  needs a wrong attempt.
- Reproduce the separate trials after building with
  `node tests/fixtures/measure-drowned-cathedral.mjs`. Following
  the diving branch with Ada and no searching, 7 of 200 died before
  clearing the cage. With a knock first, 50 of 200 died.

## Should I drop the chandelier?

Level-three fifth-percentile heroes using the default kit, seeds
0–199, spend-early. Compare ordinary cautious play with the same
initiative using the hoop on the mother when available. The two
stress cases spend both levels of remaining slots immediately before
initiative. Each cell gives **wins out of 200**. Parentheses give
paired gains/losses. The last column splits the ordinary wins by
who led initiative.

| Hero | Ordinary | Athletics | Investigation | Hero first / foe first |
| --- | ---: | ---: | ---: | --- |
| Fighter | 173 | 180 (23/16) | 163 (22/32) | 40 of 44 / 133 of 156 |
| Rogue | 187 | 177 (8/18) | 177 (9/19) | 58 of 60 / 129 of 140 |
| Cleric | 185 | 171 (10/24) | 169 (10/26) | 21 of 22 / 164 of 178 |
| Cleric, spent | 85 | 104 (59/40) | 98 (50/37) | 8 of 22 / 77 of 178 |
| Wizard | 193 | 193 (3/3) | 193 (3/3) | 39 of 39 / 154 of 161 |
| Wizard, spent | 137 | 134 (34/37) | 153 (42/26) | 31 of 39 / 106 of 161 |

Keep the release as a gamble. Athletics helped the Fighter particularly
when beaten on initiative (141 of 156). The Rogue and rested Cleric
did better with normal actions. A spent Wizard using Investigation
improved from 106 to 118 wins among 161 starts with an enemy first.

## Spendable wealth

The box pays 350 gp and the amber sells for 100. Keep
`drowned-cathedral/clapper` for 450 gp spendable or sell it for 475.
The optional pearl, badge and garnet add 225 gp, for 700/900 gp placed.
These budgets use only direct receipts and assume no earlier savings.
The wand weighs nothing. Gold weighs 7 lb, two found potions add 1 lb
during play and each unsold treasure adds 1 lb.

| Class | Possible next purchase | Left keeping / selling clapper |
| --- | --- | ---: |
| Fighter | Breastplate 400 gp if it raises AC, otherwise save for plate | 50 / 75 after breastplate |
| Rogue | Potion of Greater Healing and 20 arrows for 201 gp | 249 / 274 |
| Cleric | Spiritual Weapon and Aid scrolls at 200 gp each | 50 / 75 |
| Wizard | Scorching Ray scroll 200 gp and copy for 100 gp if unknown | 150 / 175 |

Check training, hands and carrying capacity on the sheet. The Wizard
can instead keep the scroll to read, leaving 250 or 275 gp. These
are proposed purchases. Matched shopping and career measurements
belong to the campaign integration.

## Pictures and review

The five static PNGs in `adventures/5e/drowned-cathedral/` total
12,815,852 bytes. Original built-in image generation supplied the
vellum, slate, bell memorial, chandelier painting and market atlas.
The two tide illustrations use a common typeset section. The hinge
studies, four links, weight and inscriptions were drawn or set
separately before PNG export. The five 240 × 240 WebP exports in
`market/` are `amber`, `badge`, `clapper`, `garnet` and `pearl`.

An independent visual reader with only the sluice plate chose Low
and Nave because only the low port was underwater and the flap needed
to swing seaward. A separate text-only reader chose the same pair,
citing the sump and direction of swing and interpreting the scars as
water levels. These were delegated readings. The browser test decodes,
zooms and fits all five pictures at 390 and 1,280 pixels wide, recalls
the section after travel and restart and compares four fresh level-three
Ada journeys on seed 6. With pictures visible, ignored, blocked or
invalid, the browser histories and settled sheets matched at 2,770 XP
with the silver clapper. A separate level-four return collected the
350 gp offerings without a second clapper or XP award. These were
offline browser checks. Owner play, live DM interpretation and package
verification were outside this check.
