# The Giant’s Banquet

[Design #783](https://github.com/barnabyg/dungeonOne/issues/783) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741) · Level 4–5, long

> An Ogre has nailed tonight’s menu to a windmill. The last line reads
> “ONLY HONEYJAW MAY LICK THE SPOON.” Follow the floury thumbprints
> up to the banquet, defeat the Ogre’s trained Brown Bear and reach
> the salt cellar. Get home alive. The jewelled bowl is yours if you
> can carry it.

The delegated reviewer chose the banquet over a frozen figurehead
and a glass orchard, then approved the climb, serving balance, guardian
and this checked plan in sequence. At map review the Ogre moved from
the salt to an optional fight by the cleaver. The estimates below show
why. The spoon now belongs to Honeyjaw.

## Climb to supper

[Sketch](giants-banquet.sketch.json) · [SVG](images/giants-banquet.svg)
· `npm.cmd run map -- docs/giants-banquet.sketch.json` from the root
checked 20 rooms and 20 passages without errors or warnings.

```text
Floor 1
      0   1   2   3   4   5
  1          [Q]     [L]
              |       |
  2  [S]-[R]-[P]-[M]-[K]-[J]
      |           |
  3  [T]         [N]
                  |
  4              [O]

Floor 0
      0   1   2   3   4   5
  0          [E]
              |
  1          [D]     [G]
              |     /   \
  2  [A]-[B]-[C]-[F]     [I]
                    \   /
  3                  [H]
```

The **Giant’s Kitchen** A–I uses cellar, with farmyard at A.
The **High Table** J–T uses hall. A vertical shaft joins I to J.
Give signs of living foes to encounter presence. These are all
the features and their jobs.

| Walk | Landmarks and features |
| --- | --- |
| A–B–C | Exit at the mill. Rest among flour sacks. Follow a thumbprint the size of a bed under the dresser. Cook’s scales · clue. |
| C–D–E and back | Paw prints turn towards a glittering collar. At the wicket hear a low growl behind the bars. Collar engraving · clue. Buckle socket · reward. |
| C–F–H–I | Flour smudges go under the split chopping block. Light shines through the crack all the way to the serving balance · clue, lever and risk. |
| F–G–I | From **both** ends see the tip box under the cleaver and the Ogre pounding an iron pot flat with its greatclub. Turn back here. The split is open. Tip box · reward. |
| I–J–K | Ride up to the hatch. A thumbprint spans the fork tines leading onto the tabletop. A muffled toast rises from a tankard beside the handle. |
| K–L–K | A rival is stuck in the tankard. Ladle rest · lever. The rival can explain the cuts along the roast. |
| K–M–P | Follow peppery prints to folded linen. Mill cap · reward, Pearl of Power. Rest at P. Table setting · clue. Medicine roll · reward, Potion of Greater Healing. Exit or return via the awning Q. |
| M–N–O and back | Follow grooves cut by a sword towards the roast. Warn of a scavenger when present. Turn back before slick ribs at N. Loose rib · clue and reward, +1 Longsword. |
| P–R–S–T | The print curls round a spoon handle. Claw marks scar the trencher. Pepper spoon · lever and risk at S. At T, enamel frieze · clue. Gilt foot, tribute drawer and jewelled bowl · three independent rewards. |

The marked climb and fewest fights run A–B–C–F–H–I–J–K–M–P–R–S–T,
then T–S–R–P–Q. H and the lift are open to all classes even after
every check fails. Declare a route through H, I, K, M, P and S and a
second visiting L after K. Compare G by might or Stealth (skill) with
H (open). Sneaking through earns no tips. Keep G avoidable in the sweep.
Test E and O on the sweeps. For selective exploration add E, L and O.
For full exploration add G too, counting deaths before the lift.

## The cook’s measure

The [serving balance](serving-balance.md) trips a catch on a separate lift. The rider’s weight
never enters the puzzle. A sealed four-plum weight hangs on the right.
Start with a tin plate and one plum on the left. Swap the plate for
brass and back, or use **Next helping** and **Previous helping** to move
along the rack from one plum to two plums to a pie and back.
At I repeat the three equivalences from C before any test. Show the
plate outlines against the pan, the gong just outside its rim and
the three helpings in order beside the controls. Warn that a wide lip
can call the scavenger. Weighing is deliberate.

| Press Weigh at | What happens and how to recover |
| --- | --- |
| Brass with any helping | Brass and two plums weigh four, but the lip strikes the gong before the beam can tilt. Only the first strike calls the scavenger. Switch to tin and serve the pie. |
| Tin with one or two plums | The tray rises and the four-plum weight sinks. Advance to the pie. |
| Tin with pie | The beam levels. The lift is usable both ways. |

The shortest solution is **Next helping** twice, then **Weigh**.
Failure preserves both settings through travel and restart. The engine
supports a single disturbing position, so the wide rim fouls regardless
of weight. Success withdraws the controls.

**Five free Examine discoveries.** These specify the equivalent text
and all literal lettering. Keep mutable selections and rewards out.

| Place | Fixed scene and lettering | Inference and fallback |
| --- | --- | --- |
| C · Cook’s scales | Three level beams, goods left and plum weights right. Narrow tin plate against one plum, broad brass plate against two, lattice pie against three. Stamp “TIN” and “BRASS” on the plates. | What does a serving weigh? Repeat the measures at I. Omit the order. |
| I · Serving weights | Looking from the cook’s side, empty circular pan on left, four plum weights on right. Templates below share a centre line. “TIN” fits the pan, “BRASS” reaches the gong on its left. | Which two pieces can balance freely? Leave off the live load. Repeat the gong warning in the controls. |
| E · Collar engraving | Three bear claws over a hollow socket below the buckle. “HONEYJAW” on the inside. A wolf tooth hangs beside it for scale. | Whose collar did the dog get? Show the socket on the buckle too. |
| P · Table setting | From the fork, a bear stands between a pepper spoon and a salt dish. A finger presses the handle down over a rolled cloth. “ONLY HONEYJAW MAY LICK THE SPOON.” | How could the spoon be tipped? Show the fulcrum at R. |
| T · Enamel frieze | Three coastal villages file from left to right with little sacks under a seahorse standard. “A PINCH FROM EVERY HEARTH.” | How did this meal get so costly? Omit drawer and detachable pieces. |

At L take a free local ladle and use it on the rest as a ramp.
Before release the rival can propose a toast. Afterwards leave a wet
handprint and directions to the loose rib. The rival climbs off.
O takes Investigation or Perception DC 13, or the directions without
a roll even after a miss. The sword may be absent on Scarce.
N–O warns of grease. Search by Investigation or Perception DC 12.
Disarm once by Dexterity DC 12, withdraw or skid into the next rib for
1d6 bludgeoning, Dexterity save DC 12 halves. The skid clears the patch.

At S use Athletics or Investigation DC 11 to lever the loaded spoon
once per adventure. Deal 2d6 bludgeoning and knock prone for one turn
on success, 1d6 bludgeoning on failure. No removal. Compare against
Action Surge, Steady Aim and second-level attacks. Flight from E to D,
G to F or I, N to M or S to R risks parting blows. Wounds and the spent
action persist. No pursuit. Return via the lift to B–A or P–Q.
Only winning S opens the salt. Search freely and leave without a fight.
An early exit is escape. Defeat or abandonment loses this trip’s finds.

| Flag | Source and consumers |
| --- | --- |
| `balanced` | I success opens I–J permanently |
| `gong` | First brass test dents I and calls N via presentWhile |
| `rescued` | Ladle use withdraws the rival, changes L and O descriptions and supplies O noRollWhen |
| `bear-beaten` | S won opens S–T |
| `salt-reached` | T entry grants objective victory on leaving, even with no loot |

## Why the Ogre moved

Run `npm.cmd run estimate -- --levels 4-5 --styles cautious --percentiles 5,95 ogre`
from the root with each ID. Over seeds 0–199, the weakest cautious
5th-percentile Fighter kit gives raw survival, mean HP lost and rounds.
The best 95th-percentile Fighter’s one-hit chance was zero for each foe.

| Enemy | XP | Level 4 | Level 5 |
| --- | ---: | --- | --- |
| E `dire-wolf`, knockdown | 200 | 97.5% / 18.5 / 4 | 100% / 5.3 / 1.6 |
| G `ogre`, greatclub +6 for 2d8+4 | 450 | 18.5% / 50.6 / 5.7 | 88% / 37.4 / 4.4 |
| N conditional `goblin-boss`, scimitar | 200 | 99% / 15.4 / 5.2 | 100% / 4.4 / 2 |
| S `brown-bear`, Multiattack and knockdown, sole boss | 200 | 90.5% / 22.4 / 3.2 | 100% / 6.5 / 1.3 |

**Isolated trials.** Use the two-room level-one trial fixture at 4–5
with the rug removed, a Pearl of Power in an unchecked cache and
Potions of Greater Healing. Raw weakest-kit survival by class from
the same 200 gate seeds, before any earlier wand or room action.

| Opponent and bottles | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Ogre, two | 53% | 76% | 54% | 56% |
| Ogre, four | 65.5% | 84% | 59.5% | 65.5% |
| Ogre, six | 67% | 84.5% | 63.5% | 71.5% |
| Brown Bear, one | 95.5% | 98.5% | 97.5% | 97.5% |
| Brown Bear, two | 95.5% | 98% | 97.5% | 98% |

Try **Medium** with one bottle. The Fighter’s credited 97.5% misses
Easy’s house margin of 98%. Choose the final label from the connected
gate, including sweeps, always-fail, all kits, levels, control and
caster parity with the Cathedral wand. Compare both approaches to G,
the gong and a repeat strike, early flight, Scarce, the spoon and the
rival before and after a missed search. Observe independent first
readings of the scales and test the plate change across restart.

## The return to town

First victory pays 3,800 XP. Even with no fight credit, 2,700 becomes
6,500. All fights together add at most 1,050, within the long ceiling.
Check departure preview and a return for the items left behind. No
second credit for the same award, encounter or find.

Place **1,200 of 1,200 gp**. The drawer holds 400 gp, the gilt seahorse
foot and the bowl each use art-250gp. Detach each independently.
E holds a 100 gp garnet, G a 200 gp tip box. No body loot.
The unchecked Pearl of Power in M fills the caster slot on the
required route. Spend it outside combat to recover a spent slot.
The +1 Longsword in O takes the other slot. Keep it off the sale list.

A retains the default kit and normal level gains. B makes the
[Cathedral purchases](drowned-cathedral.md#risk-and-return) and keeps
the bowl. C explores with the same trophy and voluntary sales.
The table starts from this trip’s 650 gp after selling the foot.
Full exploration adds 300 gp, selective 100 gp.

| Class | Example purchase at 5 | Remaining keeping / selling bowl |
| --- | --- | --- |
| Fighter | Greater Healing 200, save towards plate | 450 / 700 |
| Rogue | Shortbow with arrows 26 and Greater Healing 200, or top up ammunition alone | 424 / 674 |
| Cleric | Spirit Guardians 200 and Greater Healing 200 | 250 / 500 |
| Wizard | Lightning Bolt 200 and copy if eligible for 150 | 300 / 550 |

A bought scroll can be read once instead. The Wizard then retains
450 / 700. At 1,500 gp plate needs 275 beyond the four direct purses
before earlier spending. Check training, both Divine Orders, hands,
new ability scores, mastery, Strength and total load. The sword adds
3 lb, each art object or gem 1 lb and 400 gp weighs 8 lb. Compare
actual uses and unspent resources on matched arrivals and count every
loss including G in full careers. Repeat one level below, and check
both finales independently of any prior optional find.
