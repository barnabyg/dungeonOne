# The Last Furnace

[Design #788](https://github.com/barnabyg/dungeonOne/issues/788) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741) · Level 5, long

> The war ended before the last sword cooled, yet a gauntlet still beats
> the muster under the mountain. Follow the glowing runners of the buried
> forge. Divert the metal, defeat the Bandit Captain and hound, and break
> the blade mould. Get home alive. The gold hilt alone would buy a farm.

[The village below, design #819](https://github.com/barnabyg/dungeonOne/issues/819)
builds on the original forge. Marr says stopping production will freeze the
village. The metal diverted into the sand can heat the beds instead, if the
player learns Linn’s setting and gives up the chance to take the hilt. Sella
can lead an evacuation if the player missed Linn or chose the gold.

## Cross the foundry

[Sketch](last-furnace.sketch.json) · [SVG](images/last-furnace.svg) ·
`npm.cmd run map -- docs/last-furnace.sketch.json` checked 17 rooms
and 17 passages with no layout errors or warnings.

```text
Floor 0
      0   1   2   3   4
  0          [E]
              |
  1          [D]
              |
  2  [A]-[B]-[C]-[F]
                  |
  3              [G]
                  |
  4              [H]

Floor -1
      0   1   2   3   4
  1  [Q]     [O]
      |       |
  2  [P]-----[M]-[J]-[I]
            / |     /
  3      [N] [L]-[K]
```

**Buried Forge** A–H uses ruin and **Last Watch** I–Q uses hall
with culvert at K and L. The stair connects F to I after diversion.

| Walk | Landmarks, features and jobs |
| --- | --- |
| A–B–C | Exit by the slag slide. Rest at B. Marr’s notice and runner section · clues. |
| C–D–E and back | Armourer’s stamp · clue. At E use the jack on the broken pin · lever and clue. Linn shows the curled ray on the rack and the setting for the fan. |
| C–F–I | Pouring plate and heat gauge · clues. Test lip · lever and risk. Follow the cooled trench down to the broken parapet · clue. |
| F–G–H and back | Cracked crucible · clue to a scalding joint. The whistle can call the wolf to H. Gold spill · reward. |
| I–K–L–M | Pipes shelter the way to the red cross. Orderly’s case · clue and reward. Evacuation winch and fan collar · clues and levers. Rest at M or exit at N. |
| I–J–M | Both banks warn that the Veteran swings twice. Pay chest · reward. |
| M–O–M | A hammer rings beneath a carving of a bow. Die socket · clue and reward. Quiver · reward. |
| M–P–Q | The drum and ram warn before the yard. Moulding ram · lever and risk. Blade dedication · clue. Wage box and seals · rewards. Grip · clue, lever and reward. |

**Direct and fewest fights** A–B–C–F–I–K–L–M–P–Q then Q–P–M–N.
The second route visits E before F. Winning P and breaking the mould
by entering Q require no successful check, item, conversation or detour.
The optional Veteran at J guards the chest even after a successful sneak.
The pipe way is open from both banks. Withdraw from H to G, J to I or
M, O to M and P to M. Allow for parting blows and the spent ram.
Rest at B or M. Both A and N offer escape before the mould and victory
afterwards.

## Read the saddle

At F give the full fixed evidence from C and F on arrival. A feeder
runs continuously into the stair trench until its latch trips. Test
the bypass with a single hot bead. The left lip crosses on the saddle,
the right drops to the trench. Beyond the saddle a broken channel has
two narrow sockets separated by a ridge. The thumb spout has a single
central lug, the fork a lug on each side of the ridge. Only a seated
spout bridges the break to the empty sand bed.

Start at **centre, thumb**. The spouts are interchangeable. The test
lip slides one notch at a time between the chutes, shutting in the
centre. Press **Slide left** and **Fit the fork** in either order,
then **Test a bead**.

- Right with either spout hisses in the trench before the bead reaches
  the break. Warn beforehand that the steam whistle summons a wolf
  to the spill. Only the first such test calls it and pits the plate.
- In the centre the lip stays shut with either spout. The bead
  cannot escape. Slide one notch left to open the test lip.
- On the left the thumb’s central lug rocks on the ridge, leaving
  a gap above the tray. Fit the fork and try again.
- Left and fork fills the sand bed and locks the feeder over the
  bypass. The trench empties. Retire the controls and open F–I
  permanently. No live flow model is needed.

Every error keeps both positions across travel and reload. Reverse
either setting freely. Success remains possible after the whistle.

### Draw the lip and fit the spout

The [working diagram](../adventures/5e/last-furnace.json) combines two
[board bindings](illustrated-boards.md#bind-a-part-to-a-control). Give
only the spout a placement target. Centre its dashed ring on the channel
break. Bind the two spouts, their lugs and the enlarged casting to
`spout`. Use null frames to hide absent lugs. Leave the ridge and sockets
fixed so that the gap can be judged before testing.

Keep `slide` in control order, from right to left. Its middle stop shuts
the lip. The engine offers only adjacent steps. Draw no bead in the base
layers. In `effects.failure` bind frames to `slide`. Use a shut gate at
the centre and a trail to the tray on the left. The engine selects
`disturbance` for the right chute with either spout, so stop that trail
in the trench. Keep the broken whistle in `damage` after the trail clears.
Only `success` carries the pour to the sand.

### Test in the browser

From the repository root with PowerShell 7, Node 24 and dependencies
installed, launch Ada at level 5. Buttons work offline. Set
`OPENAI_API_KEY` for typed gameplay and AI narration.

```powershell
$furnace = ".scratch/furnace-$([guid]::NewGuid())"
New-Item -ItemType Directory $furnace | Out-Null
Copy-Item tests/fixtures/libraries/level-5-ada.json "$furnace/characters.json"
npm.cmd run build && npm.cmd run browser -- --seed 16 --characters "$furnace/characters.json"
```

1. Choose Ada and The Last Furnace. Walk through Ash Shelter and Sword
   Runner to Pouring Floor. **Examine Test lip** without examining
   either drawing. **Test a bead** should release nothing.
2. Drag **Shut** to **Left**. Test again and look for the bead in the tray.
   Close the board and choose **Slide right**. Reopen it at **Shut**.
3. Tap **Right** and fit **Fork**. Only testing should sound the whistle.
   Test twice, wait for enabled input, press Ctrl+C and rerun the last
   command in the same shell. Continue. Expect Right, Fork and a broken
   whistle.
4. Choose **Shut**, then **Left** and test. Follow the pour to the sand.
   Walk down to Bridgehead and back. The stair stays open. Walk through
   Crucible Cradle to Gold Spill and expect one Dire Wolf.

### Six free Examine handouts

Give the same words and geometry in
the equivalent description. Keep live settings, contents and opponents
out of every plate. No examination gates the controls.

| Place | Composition and exact lettering | Player’s inference and fallback |
| --- | --- | --- |
| C · Runner section | Look down with “FURNACE” at top and “SAND” at bottom. A transverse “STAIR” channel is dashed under the left stone arch. Both raised edges continue across the arch. At right a chute ends in the channel below. | Which paths actually meet? Repeat the cutaway at F. |
| F · Pouring plate | Same view, labels and dashed crossing. Show the right chute above a whistle. Enlarge the break beyond the left arch, with a ridge between two sockets and a tray below. Beside it draw separate “THUMB” and “FORK” templates at the same scale, with one central and two outer lugs respectively. | Which pieces can seat flush? Give all observations and the whistle warning before testing. Omit arrows marking a route. |
| D · Armourer’s stamp | A bow limb with a sunburst whose lowest ray curls round the end of a pin. “RETURN TO THE SUN.” | What does the smith’s punch fit? Repeat the mark at O. Omit the catch location. |
| G · Cracked crucible | Side view of the suspended pot. A white split continues through the iron support to a wet seam over the tread. No text. | Where might steam escape? Repeat the spitting and heat before crossing. |
| I · Broken parapet | View across the span. Paired diagonal cuts through the rail frame an exposed tread. A pipe walk passes under the bridge to a cross on the far bend. No text. | Who has cover? Show the pipe route and the danger from M too. |
| Q · Blade dedication | A worn negative of a sword. Within the blade a line of marching boots fades to a single paw print under a hand. “UNTIL THE LAST OF US COMES HOME.” | Who kept the watch together? Leave out the removable hilt. |

Jack the press at E to free the smith. Leave an impression identifying
the lowest sun ray beside the pin at O. At O use Investigation or
Perception DC 13, or the impression without a roll even after failure.
A permanent discovery of the smith’s name survives a missing bow.
Give the smith a topic about the stamp before release.

At G–H offer Investigation or Perception DC 12 to locate the joint.
Disarm with Dexterity DC 12, withdraw or vent it once for 1d4 fire,
Dexterity save DC 12 halves. Preserve the warning on a failed search.
At P bring down the ram on one foe once per adventure, Athletics or
Investigation DC 12, 4d6 bludgeoning on success and 1d6 on failure.
Compare spending that turn against Extra Attack, Steady Aim and
third-level spells, including both initiative orders and spent slots.

| Flag | Set by and used for |
| --- | --- |
| `diverted` | F success opens F–I and changes the heat gauge |
| `whistle` | First right test pits F and calls H via presentWhile |
| `smith-free` | Jack used at E frees Linn, opens the fan setting and guarantees the rack discovery at O |
| `watch-beaten` | P won opens P–Q, with no reaction or bypass flag |
| `mould-broken` | Entering Q breaks the mould and grants objective victory on departure |
| `warm` | Use the spindle on the collar at L after freeing Linn and before taking the hilt |
| `evacuated` | Commit the spindle to Sella’s litter winch at K |
| `hilt-taken` | Prying out the gold breaks the fan coupling even after heating the beds |

The victor can search freely and leave safely even empty-handed.
Flight before Q earns escape only. Test partial searches, Leave preview,
reload, missed finds on return and once-only credit. Defeat and
abandonment forfeit this trip’s gains.

## The cost of taking the bridge

Run `npm.cmd run estimate -- --levels 5 --styles cautious --percentiles 5,95 bandit-captain mastiff`
from the root. Substitute each single ID for the pair. Seeds 0–199,
weakest 5th-percentile Fighter kit’s raw survival, mean HP lost and
rounds, then best 95th-percentile Fighter one-hit chance.

| Room and attacks | XP | Survival / HP / rounds | One hit |
| --- | ---: | --- | ---: |
| H conditional `dire-wolf`, knockdown | 200 | 100% / 5.3 / 1.6 | 0% |
| J `warrior-veteran`, two greatsword attacks | 700 | 21% / 57.6 / 4.5 | 0% |
| O `bugbear-warrior`, Light Hammer | 200 | 99.5% / 9.3 / 2.5 | 0% |
| P `bandit-captain`, two scimitar attacks and `mastiff`, knockdown | 475 | 89% / 40.1 / 4.6 | 0% / 85% |
| P fallback Captain alone | 450 | 93.5% / 38.3 / 4.5 | 0% |

**Isolated gate trials.** Use the two-room level-one trial at level 5.
Remove the rug. Put the listed Potions of Greater Healing in the
entrance and append the Mastiff second where indicated. Run
`gateModule` at defaults for judged runs, no earlier gear or room
actions. Raw weakest-kit survival on both seeded and always-fail
branches over 200 seeds per class follows.

| Opponent and bottles | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Veteran, two | 44.5% | 89.5% | 67% | 52% |
| Veteran, six | 53% | 92.5% | 69.5% | 72% |
| Captain and Mastiff, two | 96% | 99.5% | 92.5% | 90.5% |
| Captain, one | 98% | 99.5% | 96% | 94% |

Try **Medium**. The weakest credited figure is 92.5%, above the
88% house target. With the Cathedral wand and Banquet pearl modelled
by the two barrow fixtures, Cleric and Wizard parity gaps are 3.5 and
4 points. Without them Wizard trails by 5.5, half a point outside
the gate. Test both situations on the connected route. If needed use
the approved solo fallback, which clears parity unaided. With the
placed +1 Shortbow and earlier caster items, only the Mastiff among
four ordinary opponents exceeds the 40% one-hit cap. Only the
Veteran exceeds the control cap (42.2%). Only the Captain is a boss.
Recheck all kits, declared routes, region sweeps, Scarce, the
whistle before and after visiting H, and the unassisted caster gap
before release. The isolated estimates cannot qualify the dungeon.

## The last payroll

No ending XP at the cap. All fights total at most 1,575 XP, within
the long ceiling even from 13,999. Place **1,200 of 1,200 gp**.
Q holds 450 gp wages, a 100 gp garnet, a 100 gp pearl and an
art-250gp gold hilt. H holds 100 gp, J 200 gp. No body loot.
Put two Greater Healing bottles at K and a +1 Shortbow with a separate
bundle of 20 arrows at O. Spend only the unrestricted magic slot.
Do not promise a find on Scarce.

A keeps the original kit, levels normally and spends nothing.
B takes the [Banquet plan](giants-banquet.md#the-return-to-town)
into the cooling works. C explores too, gaining 300 gp before costs
if both detours succeed. Compare complete careers with paired
level-five arrivals and weaker level-four challengers. Count each
bridge death and compare the bow with simpler two-handed attacks
and a shield. Check both Divine Orders, prepared spells, rests and
remaining charges. Test stacked supplies, plate and optional magic.
No charter, prior finale, shopping choice or magic find is essential.

With the seal stones sold, this trip alone funds the following
examples for replay or another finale. Keeping the hilt leaves
650 gp, selling it 900 gp.

| Hero | Example at defaults | Left keeping / selling |
| --- | --- | ---: |
| Fighter | Greater Healing 200, retain the rest for plate | 450 / 700 |
| Rogue | 20 arrows 1 and Greater Healing 200 | 449 / 699 |
| Cleric | Spirit Guardians scroll 200 and Greater Healing 200 | 250 / 500 |
| Wizard | Lightning Bolt 200 and copy if unknown for 150 | 300 / 550 |

Read the scroll once instead and retain 450 / 700. Plate costs
1,500 gp and weighs 65 lb. Check heavy training, Strength 15,
Stealth, hands and Strength × 15 lb including stowed gear. The bow
and bundle add 3 lb, two bottles 1 lb, every stone or art object
1 lb and the wages 9 lb. Measure actual purchases, use and savings
on real arrivals. Observe fresh independent readers tracing both
saddles in art and text, including one who skipped C. Verify keyboard
and touch recall after a wrong test and restart before finishing the
illustrations and validating the full module.
