# The Goblin King's Gold

Gold opens the career before [The Iron Maw](iron-maw.md).
The [original brief](https://github.com/barnabyg/dungeonOne/issues/712)
introduced it as a level-one opener. The
[design ticket](https://github.com/barnabyg/dungeonOne/issues/714) records
owner review. The [qualification report and browser walkthrough](acceptance/goblin-kings-gold.md)
covers the journey through the treasury and back to daylight. It records
the changes after this design, including two optional diversions, a safe
way to taste the bitter cap after reading the bowls and the new relief
at the Royal Doors following the owner's playtest.

## 1. Legend

Approved in the brief. Grubnak and his goblins have been robbing caravans
and hiding the proceeds in a dwarven mine. Defeat Grubnak, reach his
treasury and get out alive. The player can set out without speaking to anyone.

The [approved rework](https://github.com/barnabyg/dungeonOne/issues/822)
asks what happens when another goblin puts on the crown. The player can
prove the raids to the caravan houses, take the money or walk away.

## 2. Descent and branches

Approved by the owner. The marked route visits 14 rooms. Another 11 reward
leaving the trail. Put the signs where the player chooses a passage and
make them readable without the AI. Use encounter presence for sounds or
sights of guards so the warning goes away when the danger does.

| Depth | Follow these signs | Short way around the watch |
| --- | --- | --- |
| Abandoned Mine | Daylight catches the iron rails at the Mine Entrance. Follow the clatter through the Sorting Shed and Cart Tracks to the freight lift in the Loading Bay. | From the shed, look under the sorting table for the inspection walk to the bay. It runs below the lone goblin on the tracks. |
| Goblin Warrens | On the way down, see fires far below the cage. From the Lift Landing, follow painted crowns through smoke and cooking smells past the Guard Post into the Warrens. The last crown points across the Great Chasm drawbridge at the bronze Dwarven Gate. | At the landing, look behind the smoky draught cloth for the flue to the Warrens. |
| Halls of Stone | Voices carry in the vaults. The Hall of Kings houses the Gallery of Deeds. The kings' carved procession continues through the Hall of Pillars to the Royal Doors. Beyond lie the Throne Room, Treasury and a separate service passage to daylight. | In the gallery, inspect the hollow plinth for the masons' stair around the royal guard to the Royal Doors. |

Each short way is a two-way loop with the marked path. Examining the tell
reveals the latch. Inspecting that latch then opens the way without a roll. The player
can still approach the watch from either side. Keep the signs in the world and hidden ways off the map
until discovered.

| Fork | Reason to turn aside and last chance to reconsider | Return |
| --- | --- | --- |
| Sorting Shed | A wages hatch opens into the Foreman's Office. Search the desk for savings and look for a concealed supply of healing. | Back through the hatch. |
| Cart Tracks | A warning board marks the Abandoned Shaft. From the safe rim, judge the equipment hanging in webs before entering the Spider's Nest. | Climb back to the rim and follow the board to the rails. |
| Guard Post | From outside the Barracks, see weapons and a strongbox between the bunks and listen for defenders. | Back to the painted crown. |
| Warrens | A draught stirs chains in the Prison Pens. Borin Flintpick can warn a rescuer and point out a cache. Decide whether to release him there. | Return to the Warrens or take the escape tunnel from the pens. |
| Warrens | Stained bowls lead to the Mushroom Farm. Examine the warning before experimenting for a useful find. | Follow the bowls back. |
| Great Chasm | A frayed rope bridge leads away from the drawbridge. From it, see the offerings and their defenders before stepping into the Shrine. | Retrace the rope bridge to the controls. |
| Gallery of Deeds | Scrapes on the floor betray a concealed Armoury with useful gear. Borin's hint helps, but the marks alone suffice. | Step back into the gallery. |
| Hall of Pillars | Through the barricade see the Crypt. From its threshold, judge the guard and burial valuables at the Knight's Tomb before going farther. | Retreat through the crypt to the pillars. |

**Remove every side room.** Each starting class can follow the rails, crowns
and carvings. All three mechanisms and their evidence remain on that route.
The inspection walk, flue and masons' stair are direct links between route
rooms. They need no successful check, training or supplies. Each depth
retains a place to rest and a way out. Grubnak is the only compulsory win.
The current engine supports the loops with unchecked discoveries,
`noRollWhen` searches and passage opening effects. A failed search still
works once the player reads the clue. The repeatable mechanisms still need
the support specified in the brief.

## 3. Obstacles and recovery

Approved by the owner. Inspect for free. A control shows its name, position
and what moved. Testing gives a separate result. Keep positions, last result
and spent consequences through travel and reload. Lock a successful device
and leave its passage open both ways. No control works in a fight.

- **Freight lift.** A beam above the brake reads “When the needle lies in
  the notch, the brake runs free.” One of four local ore baskets sits on the
  pan. The needle rides high, too light. Move a basket onto the pan or back
  to the floor. The needle sinks towards level as weight goes on. It reads
  too light below three baskets, level at three, too heavy at four. Add twice
  and try the brake to release the cage. Trying off level jams the brake
  against the high or low edge without changing the load. Move one basket
  towards level at a time from any load. Nothing enters the pack.
- **Great Chasm.** Left, middle and right levers start up. The outer lines
  each raise a bridge leaf. The middle line holds a clapper clear of the
  drum. A carving shows both leaves level and a bound bell. Beside it a
  sentry has scratched “A loose clapper on the turning drum calls the
  footbridge watch.” Toggle either outer lever to slacken or tighten its
  line and see that leaf dip or rise. Toggle the middle to free or bind
  the clapper. Lower left and right, then try the winch with middle up.
  Both leaves seat and the stairs through the bronze gate open. A raised leaf
  strains against its line. A loose clapper strikes the drum and trips
  the catch. Either fault stops the winch without moving a lever. The first
  loose-clapper test calls a sentry to the optional rope bridge
  via a dedicated disturbance flag. Stage 5 replaces the initial Minion with a Warrior. No alarm flag, repeat spawn or fight
  at the controls. From any arrangement, toggle each mismatched lever once.
- **Royal Doors.** The gallery inscription reads “At the royal seal,
  give each figure its emblem.” A smith wields a hammer, a miner works
  with a pick and a ruler wears a crown. Even if the player skips the
  inscription, the seal bears the same instruction beside the controls.
  Above the left disc a smith strikes an anvil. Above the centre disc a
  miner cuts stone. A ruler sits on a throne above the right disc.
  Each cycles hammer, pick, crown and back, in either direction. Left,
  centre and right start on pick, crown and hammer. Turn each back once
  to show hammer, pick and crown. Press the seal. On a wrong attempt the
  bolt scrapes and gold lines link each disc to its figure. Every misaligned
  disc is one turn from its intended symbol. A match opens the throne room.

**Encounters.** Listen for a dagger tapping the rails, voices at the post
and a scimitar scraping stone before the pillars. Start with a Goblin Minion
at each of the first two watches and a Goblin Warrior at the last. Inspect
the shortcuts above, sneak, or fight. The cuts work even after a failed
search or flight. The nest holds a lone SRD Spider. Warn with trembling
webs, a guard between the bunks, the shrine watch above its offerings, and
a Skeleton stirring beyond the crypt. Goblins
guard the barracks and shrine. A bell response adds footsteps on the rope
bridge. Each optional fight can be declined before entry. Sneaking lets
the player observe or pass. Securing guarded prizes requires clearing the
room. No wandering fights.

**Retreat.** Fleeing costs an action and risks attacks. Foes never pursue.
Return to face survivors with their remaining hit points. Fallen opponents
stay down. A guard slipped past can still block the way back. Inspect the
shortcuts before passing a watch. The Mine Entrance, Lift Landing and gallery
each offer rest and departure, the latter two by their own escape shafts.
Retain regional rest limits. The pens have a separate escape tunnel. Retreat
from the king to the Royal Doors. Returning through a solved mechanism never
requires another attempt.

**Optional help.** Use the local hinge pin to release Borin. His warning
about the royal guard and his hint about the armoury are topics available
before opening the escape tunnel for him. Let him leave by a separate use.
Talking alone changes no flag. The gallery supplies its own clue. At the
farm, examine the bowls and identify the safe harvest before deciding
whether to risk tasting the other crop. Neither branch supplies anything
needed for a mechanism.

## 4. Guardian, treasure and next expedition

Approved by the owner. Through the doors the player sees a cloak caught under
a rug, an oversized crown and a fine blade. Grubnak the Magnificent boasts
from the throne. Use a lone Goblin Warrior marked as a boss. Pulling the rug
is an optional action to knock him prone, attempted once per fight including
returns. A Fighter can strike with a mace and use Second Wind. A Rogue can
ambush and attack with two light weapons. A Cleric can use Guiding Bolt and
a Wizard can cast Magic Missile. Check these approaches in play at full
strength after resting in the gallery.

Only winning opens access to the treasury lock. No reaction, surrender,
removal or immediate ending. A lone opponent has no ally whose fall can
trigger morale. Slipping by or fleeing leaves the lock out of reach. After
winning, search the king for his key and the throne for his fallen crown.
A bestiary Warrior can carry a key but cannot carry the crown as loot.
The key belongs to this expedition and is available again on a later visit.
The crown passes from one king to the next. The soot tally, the supper
chant, the defaced gate seals and Borin’s testimony each show how.
The haulage sign, the foreman’s rejected ledger and the chest explain
what the caravan houses accept as proof. The crown can stamp the wax
only on the visit that recovers it. It remains yours to keep or sell.
A prior sale never puts another crown on the throne.

Enter the treasury to qualify for victory. Open the chest for caravan gold,
inspect the gem and drinking horn and unwrap a separate prize. Leave by a
quiet service passage, accessible only from the treasury. The Leave preview
shows victory even if the player takes nothing. Earlier retreat, including
after the fight but before entry, keeps eligible finds and encounter awards
without spending the victory award. At defaults, a first victory takes a new
character to level two. The character can trade in town and revisit Gold.
[The Iron Maw](acceptance/iron-maw-handoff.md) is the level-two destination.

Concentrate the money in the hoard. Selling the horn and gem with the chest
money should buy a Fighter a shield, a Rogue a shortbow with arrows, a Cleric
a Cure Wounds scroll or a Wizard a Magic Missile scroll while keeping the crown.
The last two purchases need the town consumables in #721. Show spell and
training restrictions, purse and load before confirming. The watch on the
tracks carries the key to the foreman's savings so even the early monetary
prize comes after a fight. Further detours pay in equipment and valuables.

## 5. Map, encounters and prices

The owner approved this map and these numbers for implementation. The complete long level-one adventure measures
Medium. See the [shipped module](../adventures/5e/goblin-kings-gold.json)
and [balance results](acceptance/goblin-kings-gold.md#final-gate).

### Walk the map

[Layout sketch](goblin-kings-gold.sketch.json) · [Rendered map](images/goblin-kings-gold.svg)

From the repository root with Node 24 and dependencies installed, run

```powershell
npm.cmd run map -- docs/goblin-kings-gold.sketch.json
```

The mapping tool accepted all 25 rooms and 27 passages without warnings.
Letters below follow its room list. The regional artwork uses `ruin` for
the mine, `cellar` for the warrens and `hall` for the halls. Use `crypt` in X–Y.

```text
Floor 0
      0   1   2   3   4   5
  0          [F]-[G]
              |
  1          [C]
            / |
  2  [A]-[B]-[D]
          |
  3      [E]

Floor -1
      0   1   2   3   4   5
  0              [L]
                  |
  1              [I]
                / |
  2          [H]-[J]-[K]
                / |   |
  3          [M] [N] [O]
                      |
  4                  [P]

Floor -2
      0   1   2   3   4   5
  1          [Y]-[X]-[R]
                      | \
  2      [V]-[U]-[T]-[S]-[Q]
                          |
  3                      [W]
```

- **Marked descent.** A → B → C → D, down the lift to H → I → J → K,
  across the bridge and down the gate stairs to Q → R → S → T → U → V. The lift connects
  matching cells. The bridge stairs descend one cell east. The shaft fires appear on arrival at H.
- **Shortest win.** A → B → D → H → J → K → Q → S → T → U → V.
  Read each shortcut clue before its latch. Apply the three solutions in
  stage 3, beat the king, search the body, unlock the door and enter U.
  Even with all 11 side rooms removed and every actual check failed,
  no class needs to roll for a passage. A failed rug attempt leaves
  ordinary attacks available on later turns. Losing the fight still means defeat.
- **Detours.** After clearing C, take the key back through B → E → B.
  From C visit F → G → F → C. From I try L → I. From J try M → J or
  leave at M, and N → J. K → O → P → O → K is separate from the drawbridge.
  Take Q → W → Q for gear, or R → X → Y → X → R for the tomb. Each fork's
  warning and payoff are in stage 2. Check the sign before entering O
  after disturbing the watch.
- **Recovery.** A, H and Q each have a rest site and an exit. Each region
  allows two short rests and one long rest by default. M and V also exit.
  No exit holds saleable loot. From D, J and S retrace the cuts to B, H
  and Q respectively. A player who missed a cut can return through the
  cleared watch or risk a guard they sneaked past. Flee the king to S,
  rest if able, then approach again. A failed winch test leaves K → J
  open. A failed seal still allows S → Q via an opened stair. V connects
  only to U and cannot be approached from daylight.
- **Gate plans.** Judge the fewest-fights path and declare a second
  route via C and I, then Q and S. The latter tests the two early watches.
  Play the whole marked route as well. R is a dangerous, signposted
  alternative to the stair. Initially mark `avoidable` for R and its
  spur X–Y, L and the shrine spur O–P. Keep the other rooms in regional
  sweeps. Recheck every designation against the measured results.

### Controls, clues and flags

Use the exact clues, labels and order in stage 3. The tables list the features and their effects. The warnings for foes
belong to passage or room `presence`. The other signs stay in descriptions.
Inspecting a device makes no check. Give the browser and typed requests the
same legal moves, keyboard labels and text feedback. Keep answers out of
action labels, journal hints and model context.

| Room | Features and roles | Effect |
| --- | --- | --- |
| A | Dwarven haulage sign (clue) | Safely introduces examining and the rails to the lift. |
| B, H, Q | Sorting table, draught cloth, hollow plinth (one clue each). Inspection latch, flue catch, stair pin (one lever each). | Each clue identifies its own lever. Investigation or Perception DC 12 on the corresponding lever opens B–D, H–J or Q–S on success. Failure finds nothing. Each has `noRollWhen` for its own clue, including after a failed search. |
| C, F | Condemnation board and webbed pack (clues) | The board warns of the drop. The pack is visible from F. Retrieve the contents in G. |
| D, K, S | Brake and winch (levers), seal (clue and lever). Each room has a separate first-aid tin (reward). | Repeatable mechanisms below. A tin hides one optional Potion of Healing. |
| E, G | Desk (clue and reward), false bottom (reward), cocoon (reward) | Desk holds savings and points to the bottom. Search with Investigation or Perception DC 12 or waive after reading the desk. Success reveals a potion. Failure misses it until the desk clue. Cocoon holds the webbed finds. |
| H | Cook’s bell (clue and lever) | Ring before contact to call the post sentry away for supper. The chant tells how the crown passes on. |
| J | Soot tally (clue) | Shows successive kings and points towards Borin in the pens. |
| L | Rack and strongbox (rewards) | Examine separately after beating the guard. |
| M | Hinge (lever), shackles (lever), tunnel catch (lever) | Hinge yields a reusable local pin. Use on shackles to free Borin. The warning, armoury and succession topics then open. Use the pin on the catch to send him away. The player's tunnel exit always works. |
| N | Bowls (clue), drying rack (reward), bitter cap (risk and reward) | Bowls distinguish dried medicine from the bitter raw crop. Rack reveals a healing potion. Tasting the cap tests Nature or Medicine DC 10. Success identifies a second usable dose, failure costs 1d4 poison damage with the normal defeat ending. Make the risk explicit before examining. |
| P | Offering bowl (clue and reward) | Reveals the shrine silver and the names of previous kings. |
| Q | Procession (clue), floor scratches (clue), wall panel (lever) | Procession shows the emblems of the three figures at the seal. Scratches identify the panel. Either the scratches or Borin's release can point to the same seam. |
| R, X | Broken barricade and knight's effigy (clues) | Warn of the undead guard and show where to look for its prize. |
| T | Loose rug (risk and lever), throne back (clue and reward) | Tug once per fight with Athletics or Acrobatics DC 10. Success knocks the king prone for one turn. Failure spends the action. No removal or reset on return. The throne holds the crown. |
| U | Chest (clue, lever and reward), gem case, drinking stand, wrapped prize (rewards) | Examine and take each independently. No lock, trap or forced exit here. |
| W, Y | Armour stand and burial casket (rewards) | Inspect for the armoury and tomb finds respectively. |

At Q, give the scratch feature a discovery and `sets: seam-known`. Use
the tunnel catch in M to repeat Borin's tip in the farewell and set
`seam-known` too. The panel offers Investigation or Perception DC 13.
Success opens Q–W, failure leaves it closed. The shared flag waives the roll
even after failure. If Borin stays behind, reading the scratches still works.

| Flag | Sole trigger unless noted | Consumed by |
| --- | --- | --- |
| `lift-ready` | D brake at load 3 of 4 | D–H opens permanently. |
| `bridge-down` | K winch with down, up, down | K–Q opens permanently. |
| `watch-called` | First K winch test with middle down | O encounter `presentWhile` and changed warning on winch. |
| `borin-free` | M shackles use | Offers all three topics and catch use, retires shackles use, changes shackles. |
| `borin-gone` | M catch use after freeing | Withdraws Borin and catch use, changes catch. |
| `seam-known` | Q scratches or M catch | Q panel waiver. |
| `doors-open` | S seal at hammer, pick, crown | S–T opens permanently. |
| `king-defeated` | T encounter `won` only | T–U lock becomes accessible. |
| `hoard-reached` | U first entry | U–V opens. Leaving now qualifies for The fall of Grubnak. |
| `stamped` | Crown used on the chest | The last king if the pockets stay sealed. Retain the crown. |
| `gold-taken` | Take the caravan gold | A disputed claim takes precedence over both other victories. No further stamping. |

The three devices need the reusable mechanism support in the brief. D has
5 positions (0–4), K has 8 arrangements and S has 27. The shortest
solutions take 2, 2 and 3 manipulations respectively plus one test each.
Every unsolved position can return to its target by moving each control
independently. The watch flag doubles the bridge cases to check. Verify
both spent and unspent variants across reload and replay. Refuse illegal
moves without changing anything. Lock success once per expedition.

**Ways past.** B–D, H–J and Q–S each offer mind, or the clue and latch open
to everyone. Each watched path permits stealth (skill) or combat (might).
D, K and S offer puzzles open to everyone. Grubnak is the stated guardian
and requires a win. His key opens T–U without a roll, with no picking or
breaking alternative. Likewise the C sentry's key opens only B–E. Neither
lone key holder surrenders or checks morale before it falls. Neither key
counts as a saleable find. Verify the keys again after an earlier escape.

### Encounters and XP

Single foes only. Use each monster's supported SRD 5.2 stat block, including
its normal attack. Give Grubnak's blade, crown, boast and cloak to his
encounter description. The crown is recovered at the throne. Key carriers
have no other loot. No alarm, reaction, lurking, wandering, surrender, bypass
award or victory on the fight itself. For every fight, show the warning
before entry and retain stage 3 flight behaviour.

| Room | Opponent and XP | Warning and route back after flight |
| --- | --- | --- |
| C | `goblin-minion`, 25 | Dagger on rail. Back to B. |
| G | `spider`, 10 | Moving strands. Back to F. |
| I | `goblin-minion`, 25 | Voices at the post. Back to H. |
| L | `goblin-warrior`, 50 | Boots among the bunks. Back to I. |
| O | `goblin-warrior`, 50 only if called | Footfalls on the planks. Back to K. |
| P | `goblin-warrior`, 50 | Guard beside the bowl. Back to O. |
| R | `goblin-warrior`, 50 | Scraping scimitar. Back to Q. |
| T | `goblin-warrior` named King Grubnak the Magnificent, `boss: true`, 50 | Boast through the doors. Back to S. |
| Y | `skeleton`, 50 | Bones rattling at the tomb. Back to X. |

Award 300 XP once on objective departure at default settings. The shortest
win earns 350 XP, or 450 through all three watches. With every detour and
the bell response the ceiling is 360 encounter XP plus 300, or 660 XP.
Even starting at 299 this reaches at most level 3, the long level-one cap.
Preview escape with or without loot until U, then victory. Early escape
has zero ending XP. A repeat visit cannot duplicate finds or awards.

#### Measured risk

Use `npm.cmd run estimate -- --levels 1 goblin-warrior` and substitute
the other bestiary IDs below. Each row is an isolated encounter at level 1
over seeds 0–199. Survival uses the weakest kit of the fifth-percentile
cautious Fighter. Credit adds the gate's two points. One hit is the
95th-percentile Fighter's best chance to drop that monster in one attack.

| Candidate | Survival | Credited | One hit |
| --- | ---: | ---: | ---: |
| `spider` | 100% | 102% | 75% |
| `goblin-minion` | 96% | 98% | 51.5% |
| `goblin-warrior` | 76% | 78% | 12.8% |
| `skeleton` | 69.5% | 71.5% | 44.9% |
| `goblin-boss` | 41.5% | 43.5% | 0% |
| `giant-spider` | 3% | 5% | 0% |

Use the [SRD 5.2 Spider](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.pdf#page=357)
for 10 XP. The [isolated trials](acceptance/level-one-trials.md) support
the Spider and the named Warrior. They compare both kings with and
without the rug for every class. The credited 102% includes the gate's
two-point allowance. Do not substitute the Giant Spider.

**Approved change from stage 3.** A Minion at O could put five of eight
ordinary foes over Medium's 40% one-hit cap. Make that response a Warrior.
The two Minions, Skeleton and Spider account for four of eight in the
isolated Fighter figures. The
[gate](rules/balance-gate.md) allows exactly half. It counts conditional
and avoidable opponents and excludes Grubnak. Recheck placed gear, cantrips
and control for every class. If two consecutive Warriors make the shrine
too dangerous, keep the warning and test a safe way to send the extra
sentry back before approaching. Review changes to the encounter plan.

**Guardian preparation.** The trial used the estimator's Warrior arena in memory,
marked its only foe as a boss, and put an unchecked cache in a safe room
one move before it. The table shows raw survival for the weakest kit of
each class with the default `gateModule` seeds and cautious policies.
Seeded and always-fail agreed. No rug or optional visits were used.

| Potions in cache | Fighter | Rogue | Cleric | Wizard |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 76% | 66% | 74% | 75% |
| 1 | 85% | 81% | 81.5% | 82.5% |
| 2 | 85% | 87% | 84.5% | 86.5% |
| 3 | 86.5% | 87% | 88.5% | 87.5% |

Offer one Potion of Healing beside each device so a player using every
shortcut can approach T with three. Each can be missed, spent or absent
under Scarce. The no-potion row shows the danger. Scarce keeps the route
solvable but could make victory much less likely. Check actual stock and
survival there separately. The rested fight with three clears the nominal
85% target and gives 88.5% and 89% credited for Fighter and Rogue. This
does not establish the adventure's difficulty. A route via both sentries
may fare worse, as may a sweep. Tune supplies, warning placement and
encounters before considering a different difficulty.

### Finds and purchases

The [earlier 60 gp example](acceptance/treasure-tunnels.md) tests the
allowance. This plan moves another 15 gp to the direct route to fund scrolls
even with the crown kept. Use distinct item IDs even for identical values.
All coins and valuables are hidden in the listed features.

| Find | Coins or catalogue | Default value | Other finds outside the budget |
| --- | --- | ---: | --- |
| D, K, S first-aid tins | — | — | One Potion of Healing apiece |
| E desk | 20 sp | 2 gp | Potion of Healing in false bottom |
| G cocoon | 30 sp | 3 gp | Shortsword |
| L strongbox | 50 sp | 5 gp | Mace and dagger on rack |
| N drying rack and cap | — | — | Up to two Potions of Healing |
| P bowl | 50 sp | 5 gp | — |
| W stand | — | — | Chain shirt |
| Y casket | Agate, `gem-10gp` | 10 gp | — |
| T throne | Crown, `art-25gp` | 25 gp | King carries the key |
| U chest | 15 gp | 15 gp | — |
| U gem case | Turquoise, `gem-10gp` | 10 gp | — |
| U stand | Drinking horn, `art-25gp` | 25 gp | Wrapped Potion of Healing separately |

The 150 sp, 15 gp, two gems and two art objects total 100 gp. Four of five
allowed catalogue valuables are used. The direct route pays 75 gp including
the crown, with 50 gp inside U. The tier is common throughout. Keep the
crown, horn and gems free of story flags. No additional rolled monster loot.
Scarce may remove potions or gear. Scaled coin and art use the usual found
value, so the purchase examples apply only at defaults.

**Town stock at default prices.** Keep [the common equipment offers](rules/gear.md#town-market).
In melee, offer club 1 sp, quarterstaff 2 sp, dagger 2 gp, mace 5 gp and
martial finesse shortsword 10 gp. Either simple two-handed shortbow or
light crossbow costs 25 gp, arrows or bolts cost 1 gp per 20, and each
matching bundle costs 26 gp. Offer leather and shield at 10 gp each, chain
shirt 50 gp and thieves' tools 25 gp. Add Potion of Healing, Cure Wounds
scroll and Magic Missile scroll at 50 gp apiece through
[#721](https://github.com/barnabyg/dungeonOne/issues/721). Scrolls require
the spell on the reader's class list. Both spells are level 1, usable
without an above-slot check. Keep potions and scrolls off the sale list.

**First expedition at defaults.** Start with no money and the first kit.
Take every direct monetary find, sell the horn and gem and keep the crown
for 50 gp cash, or sell all for 75 gp. Loads in lb use the game's units,
assume no spare potions and count the crown at 1 lb and coins at 50 per lb.
Add 0.5 lb per unused potion. Even three spares fit under the minimum 45 lb
capacity for these examples.

| Class and useful purchase for a return trip | Cost | Keep crown, purse and load after | Sell crown, purse and load after |
| --- | ---: | ---: | ---: |
| Fighter, shield for +2 AC beside the mace | 10 gp | 40 gp, 21.8 lb | 65 gp, 21.3 lb |
| Rogue, shortbow and 20 arrows for ranged attacks with both hands | 26 gp | 24 gp, 18.48 lb | 49 gp, 17.98 lb |
| Cleric, Cure Wounds scroll for healing without a slot | 50 gp | 0 gp, 31 lb | 25 gp, 30.5 lb |
| Wizard, Magic Missile scroll for damage without a slot | 50 gp | 0 gp, 6 lb | 25 gp, 5.5 lb |

As alternatives to scrolls, a Cleric can buy thieves' tools to attempt a lock
without proficiency, and a Wizard can buy the light crossbow bundle for a
Dexterity attack. Preview equipment, load and training before buying.
Reload after confirming. Finish owed level choices, return to Gold with
that character, then equip the purchase or cast from the scroll. Confirm
spent stock stays spent on surviving settlement.

### Owner decisions and remaining checks

1. The owner approved the loops, exits and three mechanisms including the
   change to a Warrior at O and the three healing tins.
2. Try the named Warrior at T and the small Spider at G, subject to the
   supported bestiary and all-class measurements in #718. Reject the two
   higher-threat alternatives in the estimator table.
3. The owner approved the 75/25 allocation, the 300 XP departure
   award, the market stock and the Medium target.
4. During the separate build, validate the complete module, then run
   the 200-seed gate with all kits, routes, sweeps, one-hit, control and
   career checks. Record raw and credited results, particularly the
   reported level-one caster rates. Compare default and Scarce runs,
   ordinary combat, rug use and return after flight. Bring revisions
   required by validation or measurements back for owner review.
5. Test the browser through the real server and isolated library, including
   travel and reload mid-puzzle, solving after mistakes, premature departure,
   leaving without taking treasure, repeated awards, market cancellation and
   carry-over. Verify replay separately. Watch an uncoached player choose
   routes and explain the devices. The owner plays through with a fresh
   character before acceptance.
