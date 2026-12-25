# Level-one encounter trials

Keep the [approved](../goblin-kings-gold.md#encounters-and-xp) lone Spider
in the shaft and the named Goblin Warrior as Grubnak. Both fit the planned
XP. The Giant Spider's isolated Fighter survival was only 3%. The Goblin
Boss is too dangerous even with all three Potions of Healing.

## Reproduce the comparison

With Node 24 and the dependencies installed, run from the repository root
in PowerShell 7.

```powershell
npm.cmd run build && node tests/fixtures/measure-trials.mjs
```

The [trials](../../tests/fixtures/level-one-trials.mjs) give a rested
level-one character one safe room, one encounter and a guarded coin to
recover. The trial ends on departure. Only the fight pays XP. Both goblins
fight alone as King Grubnak the Magnificent with `boss: true` and the same
rug. The game uses the [supported attacks](../rules/bestiary.md), including
one Scimitar attack per turn even for the Boss.

The [gate](../rules/balance-gate.md) plays seeds 0–199 per kit. Each cell
shows raw survival with the weakest kit for that class and policy at the
fifth percentile. Ordinary play uses `cautious` and ignores the rug. Its
seeded and always-fail results agree. The rug rows use `use-room` with
seeded checks. A zero in the stock column means no extra potions.

| Opponent | Stock | Tactic | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Spider | 0 | Ordinary | 100% | 97.5% | 98% | 99% |
| Warrior | 0 | Ordinary | 76% | 66% | 74% | 75% |
| Warrior | 0 | Rug | 66% | 45.5% | 49.5% | 57% |
| Warrior | 3 | Ordinary | 86.5% | 87% | 88.5% | 87.5% |
| Warrior | 3 | Rug | 81.5% | 84.5% | 73% | 77.5% |
| Boss | 0 | Ordinary | 41.5% | 31% | 19.5% | 12% |
| Boss | 0 | Rug | 34% | 25% | 15% | 10.5% |
| Boss | 3 | Ordinary | 63.5% | 71% | 55% | 36% |
| Boss | 3 | Rug | 62% | 68% | 43% | 28.5% |

With three potions, the Warrior's ordinary survival including the gate's
two-point allowance is 88.5%, 89%, 90.5% and 89.5% respectively. Caster
survival at level one is advisory. These figures isolate the opponents.
They cannot establish a difficulty for an expedition that can consume
potions, hit points and spell slots before the fight.

**The rug is risky.** The fixture offers one pull per fight, Athletics or
Acrobatics DC 10. The harness attempts the first approach, Athletics,
whenever it can spare the action. With the gate's fifth-percentile
characters, an ordinary Athletics check fails on 1–4 for Fighter,
1–9 for Rogue and Cleric, and 1–11 for Wizard. Failure spends the action.
Even on success Grubnak can attack at disadvantage and [stands at the end
of his turn](../rules/combat.md). A solo character who spent their action
pulling may never attack while he is prone. The measured policy hurt every
class. Keep the rug optional and review how players use it, including
Acrobatics, in [full qualification](https://github.com/barnabyg/dungeonOne/issues/725).

## One-hit risks

The gate's strongest repeatable attack at the 95th percentile has these
chances to drop a full-health foe. The two kings are exempt. The script
measures unmarked copies for this calculation alone.

| Opponent | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Spider | 75% | 75% | 65% | 75% |
| Warrior | 12.8% | 12.8% | 2.1% | 8.7% |
| Boss | 0% | 0% | 0% | 0% |

The Spider exceeds Medium's 40% cap in all four classes. Count it among
ordinary opponents even on a detour. Recheck the complete roster with
placed gear and control spells.

In the other direction, a Spider hit deals 2–5 damage or 3–9 on a
critical. A Scimitar hit from either goblin deals 3–8 or 4–14 on a
critical. The gate's weak Fighter, Rogue, Cleric and Wizard start with
11, 9, 9 and 7 HP. A critical Bite can therefore drop three of them at
full health, and even a normal Scimitar hit can drop the Wizard.

## Browser walkthrough

Use the same prerequisites as above and a fresh library. No AI key is
needed. Run this command from the repository root in PowerShell 7.

```powershell
npm.cmd run build && node tests/fixtures/level-one-trials.mjs ./.scratch/trials-718-a/characters.json 10
```

1. Open the printed URL. Create a Fighter named Ada with the default
   choices. Start **Webbed Shaft Trial** and walk into the shaft without
   sneaking. The Spider bites first for 1 piercing and 4 poison. Ada has
   6 of 11 HP left. Reload and expand **Full text** to check the Bite.
2. Attack with the Mace. The Spider falls. Examine the Purse, take the
   Silver Piece, return to the Entrance and confirm Leave. The fight
   pays 10 XP. Go back to the sheet and reload to check the award.
3. With Ada, start **Throne Room Trial**. Walk in without sneaking.
   King Grubnak the Magnificent faces you. The Loose Rug offers Athletics
   and Acrobatics. Ignore both. Attack with the Mace and end the turn
   when needed. Grubnak hits back with his Scimitar. A second Mace
   attack defeats him.
4. Collect the silver and leave as before. Check the 50 XP award and
   reload Ada's sheet to see 60 XP total. Press Ctrl+C to stop the server.
