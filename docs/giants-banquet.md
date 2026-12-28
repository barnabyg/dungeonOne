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
checked 17 rooms and 17 passages without errors or warnings after the
[Honeyjaw’s trick review](https://github.com/barnabyg/dungeonOne/issues/817).

```text
Floor 1
      0   1   2   3   4   5
  1          [N]     [I]
              |       |
  2  [P]-[O]-[M]-[J]-[H]
      |           |
  3  [Q]         [K]
                  |
  4              [L]

Floor 0
      0   1   2   3   4   5
  0          [D]
              |
  1           |      [F]
              |     /   \
  2  [A]-[B]-[C]-[E]-----[G]
```

The **Giant’s Kitchen** A–G uses cellar, with farmyard at A.
The **High Table** H–Q uses hall. A vertical shaft joins G to H.

| Walk | Landmarks and features |
| --- | --- |
| A–B–C | Exit at the mill. Village notice · clue to the green thread. Rest among flour sacks. Cook’s scales · clue. |
| C–D and back | The growl warns of the Dire Wolf from the dresser. Collar engraving · clue. Buckle socket · reward. |
| C–E–G | Practice grooves · clue to Honeyjaw’s response. Follow the split to the serving balance · lever and risk. Serving weights · clue. |
| E–F–G | The tip box and greatclub are visible from either side. A successful server bluff teaches the trick. Tip box · clue and reward. |
| G–H | Ride to the fork. The green hat beside the climbing hook marks a detour from the pepper trail. |
| H–I–H | Ladle rest · clue and lever. Save Nell for the serving cue, blade directions and the chance to mark the tribute with green thread. |
| H–J–M | Mill cap · reward, Pearl of Power. Rest in the napkin. Table setting · clue. Medicine roll · reward, Potion of Greater Healing. Leave via the awning N. |
| J–K–L and back | Greasy tracks · clue to the trap, even without the scavenger. Loose rib · clue and reward, +1 Longsword. |
| M–O–P–Q | At O the bear bows as the handle dips. Pepper spoon · lever at P. At Q, enamel frieze · clue. Gilt foot · clue and reward. Tribute drawer · clue, reward and lever. Bowl cradle · reward. |

The direct route is A–B–C–E–G–H–J–M–O–P–Q, then Q–P–O–M–N.
The tankard route visits I after H. Every class can take the split
even after every check fails. At F a hostile Ogre fights immediately.
Otherwise bluff as the relief server with Deception DC 12 or attack.
Failure starts a fight. Sneaking through earns no tips. Keep F avoidable
in the sweep. For selective exploration add D, I and L. For full
exploration add F too, counting deaths before the lift.

## The cook’s measure

The [serving balance](serving-balance.md) trips a catch on a separate lift. The rider’s weight
never enters the puzzle. A sealed four-plum weight hangs on the right.
Start with a tin plate and one plum on the left. Swap the plate for
brass and back, or use **Next helping** and **Previous helping** to move
along the rack from one plum to two plums to a pie and back.
At G repeat the three equivalences from C before any test. Show the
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
| C · Cook’s scales | Three level beams, goods left and plum weights right. Narrow tin plate against one plum, broad brass plate against two, lattice pie against three. Stamp “TIN” and “BRASS” on the plates. | What does a serving weigh? Repeat the measures at G. Omit the order. |
| G · Serving weights | Looking from the cook’s side, empty circular pan on left, four plum weights on right. Templates below share a centre line. “TIN” fits the pan, “BRASS” reaches the gong on its left. | Which two pieces can balance freely? Leave off the live load. Repeat the gong warning in the controls. |
| D · Collar engraving | Three bear claws over a hollow socket below the buckle. “HONEYJAW” on the inside. A wolf tooth hangs beside it for scale. | Whose collar did the dog get? Show the socket on the buckle too. |
| M · Table setting | From the fork, a bear stands between a pepper spoon and a salt dish. A finger presses the handle down over a rolled cloth. “ONLY HONEYJAW MAY LICK THE SPOON.” | How could the spoon be tipped? Show the fulcrum at O. |
| Q · Enamel frieze | Three coastal villages file from left to right with little sacks under a seahorse standard. “A PINCH FROM EVERY HEARTH.” | How did this meal get so costly? Omit drawer and detachable pieces. |

At I take a free local ladle and use it on the rest as a ramp.
Before release the rival can propose a toast. Afterwards leave a wet
handprint and directions to the loose rib. The rival climbs off.
L takes Investigation or Perception DC 13, or the directions without
a roll even after a miss. The sword may be absent on Scarce.
K–L warns of grease. Search by Investigation or Perception DC 12.
Disarm once by Dexterity DC 12, withdraw or skid into the next rib for
1d6 bludgeoning, Dexterity save DC 12 halves. The skid clears the patch.

At P use Athletics or Investigation DC 11 to lever the loaded spoon
once per adventure. Deal 2d6 bludgeoning and knock prone for one turn
on success, 1d6 bludgeoning on failure. No removal. Compare against
Action Surge, Steady Aim and second-level attacks. Flight from D to C,
F to E or G, K to J or P to O risks parting blows. Wounds and the spent
action persist. No pursuit. Return via the lift to B–A or M–N.
Only winning P opens the salt. Search freely and leave without a fight.
An early exit is escape. Defeat or abandonment loses this trip’s finds.

| Flag | Source and consumers |
| --- | --- |
| `balanced` | G success opens G–H permanently |
| `gong` | First brass test dents G and calls K via presentWhile |
| `rescued` | Ladle use withdraws the rival, changes I, L and Q, supplies L noRollWhen and enables marking the drawer |
| `bear-beaten` | P won opens P–Q |
| `salt-reached` | Q entry grants objective victory on leaving, even with no loot |
| `marked` | Use green thread at Q after rescue. Leave the tribute to give the villages a claim. |
| `pocketed` | Taking the tribute overrides the signal and prevents marking. |

Departure checks pocketed, marked and ordinary victory in that order.
All three share the same one-time XP credit.

## Why the Ogre moved

Run `npm.cmd run estimate -- --levels 4-5 --styles cautious --percentiles 5,95 ogre`
from the root with each ID. Over seeds 0–199, the weakest cautious
5th-percentile Fighter kit gives raw survival, mean HP lost and rounds.
The best 95th-percentile Fighter’s one-hit chance was zero for each foe.

| Enemy | XP | Level 4 | Level 5 |
| --- | ---: | --- | --- |
| D `dire-wolf`, knockdown | 200 | 97.5% / 18.5 / 4 | 100% / 5.3 / 1.6 |
| F `ogre`, greatclub +6 for 2d8+4 | 450 | 18.5% / 50.6 / 5.7 | 88% / 37.4 / 4.4 |
| K conditional `bugbear-warrior`, light hammer | 200 | 92% / 28.6 / 6 | 99.5% / 9.3 / 3 |
| P `brown-bear`, Multiattack and knockdown, sole boss | 200 | 90.5% / 22.4 / 3.2 | 100% / 6.5 / 1.3 |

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
caster parity with the Cathedral wand. Compare both approaches to F,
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
D holds a 100 gp garnet, F a 200 gp tip box. No body loot.
The unchecked Pearl of Power in M fills the caster slot on the
required route. Spend it outside combat to recover a spent slot.
The +1 Longsword in L takes the other slot. Keep it off the sale list.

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
loss including F in full careers. Repeat one level below, and check
both finales independently of any prior optional find.
