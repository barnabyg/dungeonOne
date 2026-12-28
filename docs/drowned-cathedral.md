# The Drowned Cathedral

[Original design #783](https://github.com/barnabyg/dungeonOne/issues/783) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741) · Level 3–4, long

> A cut bell rope trails over the sill of the empty belfry. Far below,
> something tugs it in pairs of little jerks. Follow the rope, drain the
> nave and defeat the Giant Wolf Spider and her brood. Reach the fallen bell
> and get out alive. Its silver clapper is yours to take or leave.

**Build amendment for [#786](https://github.com/barnabyg/dungeonOne/issues/786).**
The delegated reviewer approved a **Giant Wolf Spider** guarding the bell
with a Striped Spider and a Russet Spider. The original Giant Spider
proposal below failed the full Fighter gate. Its house bite gave 70%
seeded survival on the full map and the SRD bite gave 61.5%. The new
guardian uses the [SRD 5.2.1 Giant Wolf Spider, p. 355](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=355).
The same altar, release and bell gate now require the brood to be beaten.
The fight offers up to 70 XP and all fights together offer 620 XP.
The hospital chest and waxed pouch hold one Greater Healing potion each.
See the [qualification](acceptance/drowned-cathedral.md) for trials,
reader observations and a seed for the revised adventure.

## Walk the rope

[Sketch](drowned-cathedral.sketch.json) · [SVG](images/drowned-cathedral.svg)
· `npm.cmd run map -- docs/drowned-cathedral.sketch.json` from the root
checked 18 rooms and 19 passages with no errors or warnings.

```text
Floor 0
      0   1   2   3   4   5   6
  0          [D]-[E]-[F]
              |
  1  [A]-[B]-[C]-[G]-[H]

Floor -1
      0   1   2   3   4   5   6
  1                  [I]
                      | \
  2          [M]      |  [J]
                \     | /
  3              [L]-[K]
                    /
  4          [O]-[N]-[P]-[Q]-[R]
```

[Nell’s warning, approved design #816](https://github.com/barnabyg/dungeonOne/issues/816)
replaces two stops with the dry aisle and the direct loft ladder. The
Belfry (A–H) uses ruin. The Nave (I–R) uses crypt with culvert at I and O.

| Route | Landmarks, features and tags |
| --- | --- |
| A–B–C | Leave at the causeway, rest in the shelter. Mara recognises the tug and demonstrates Nell’s answer. Tide section · clue. |
| C–D–E–F and back | Kit’s slate · clue. Pinched hose · clue and lever, bearings and cache directions. Fourth link · risk. Cage and seam · rewards. |
| C–G–H–I | Sluice plate · clue. Controls · lever and risk. Salt-crusted splice · clue to a living crew after drainage. |
| I–K or I–J–K | Take the dry braid to bypass the guarded font. Font bowl · reward. Brass sight · clue to the twin channels. |
| K–L–M–B | Gap between the pipes · clue to the crew. Turn back before the armoured footsteps or win the ladder home. Loft scabbard · reward. |
| K–N–P | Rest at N or visit Jory and leave at O. Choirmaster’s case and hospital chest · rewards. Chandelier study · clue. Waxed pouch · reward. |
| P–Q–R | Fangs and broken candle cups warn before the altar. Release · lever and risk. Dedication · clue. Reply cleat · clue and lever. Pin · clue and reward. Offering box and votive · rewards. |

**Fewest fights** A–B–C–G–H–I–K–N–P–Q–R, then R–Q–P–N–O.
The marked and diver routes share the descent. Anyone can drain the nave.
Only the brood must be beaten. Neither a conversation nor a successful
check is required. The crew can be rescued by using Kit’s strip on the
reply cleat and forgoing the silver. Taking it overrides a rigged reply.
The line can carry the signal on a return after an earlier salvage.

## Water and silk

One permanent drain replaces moving tides. At G show the same evidence
as both drawings in the initial description. Name the risk before Test.
A reversible flap swings to the side **away from** its stop. Label
the selector High and Low and the stop Nave and Sea. Start High, Sea.
Lower the port selector and move the stop to the nave side in either
order, then **Test the sluice**. Both adjustments have inverse buttons.

- With either port, a sea-side stop bars the outward swing. The test
  knocks the flap against the stop before the selector opens. The
  first knock calls a drowned sentry to E. Move the stop.
- High with the stop on the nave side draws air above the tide scar.
  Lower the selector. Every error holds both positions across restart.
- Low with the stop on the nave side drains the floor sump to sea.
  The controls retire. Both directions of G–H stay safe.

**Five handouts.** Each is a free Examine discovery. Use these exact
labels and spatial descriptions for the art and text. A reader can
work out the direction of pressure or the consequence of pulling a pin
without a prior discovery.

| Place | Fixed composition and lettering | Leave to the player |
| --- | --- | --- |
| C · Tide section | “NAVE” left, “SEA” right. The high port sits above a double tide scar inside. A low port runs from a sump below the nave paving to daylight above the single outside scar. | Which port can empty the floor? Omit the selector. |
| G · Sluice plate | Repeat C with both scars. Two small hinge studies below show a top-hung flap swinging away from a square stop, one each way. Curved arrows show swing. “STOP” at each square. | Which side permits outward flow? Omit live positions. |
| D · Diver’s slate | Chalk from the anchor, three intact links then a weight below a cracked fourth over open water. “MY LAST LEAD.” | What gave way? Leave out the compartment. |
| N · Webbed chandelier | Study from the aisle. A web spans the hoop above the altar. A single pin at right takes the strain of the lifting cord. No text. | What could fall? Omit creature and current release state. Repeat the evidence at P. |
| R · Bell dedication | A bell in profile over two hands paying out the same three-strand rope. “FOR NELL WHO RANG UNTIL THE BOATS CAME.” | Why is the rope cut? Keep the mouth and contents hidden. |

At D let the diver describe the lost lead. Examining the hose frees
it and earns scratched directions to the seam beneath the cage.
At F use Investigation or Perception DC 12. The directions work even
after a miss. Warn at E of the fourth link despite a failed Search
(Investigation or Perception DC 11). Disarm with Dexterity DC 11 or
cross, springing it once for 1d6 bludgeoning, Dexterity save DC 11
halves. The safety line holds. No repeat on return.

At Q offer Athletics or Investigation DC 11 to drop the hoop for 3d6
bludgeoning or 1d6 on a miss, one action once per adventure. Compare
with Action Surge, Steady Aim, Guiding Bolt and Scorching Ray. Flee
towards P, L, I or K, E or D as appropriate. Expect possible
parting blows. Wounds and the spent release persist. No pursuit or
wandering fight. Rest at B or N. Reverse the braid up H or leave at O.
Victory allows an unchecked search and a safe walk out. Earlier exit
is escape. Abandonment and defeat forfeit expedition finds.

| Flag | Source and consumers |
| --- | --- |
| `drained` | G success opens G–H |
| `knock` | First sea-stop error sets a lasting dent at G and E Ghoul presentWhile |
| `hose-free` | D hose withdraws diver, changes hose and F seam descriptions, F noRollWhen |
| `loft-won` | M won opens M–B |
| `spider-beaten` | Only Q won opens Q–R |
| `bell-reached` | Entry to R earns objective victory on escape, even empty-handed |
| `reply-rigged` | Use Kit’s strip at R for rescue unless the silver is taken |
| `silver-taken` | Taking the clapper at R prevents or overrides rescue and gives Jory a salvage claim |

## Original risk trial (#783)

Room letters below follow the current map. The original trial used a
different guardian. See the [current encounters](acceptance/drowned-cathedral.md#why-the-brood-guards-the-bell).

Run `npm.cmd run estimate -- --levels 3-4 --styles cautious --percentiles 5,95 giant-spider`
from the root, substituting each ID. Each column gives the weakest
5th-percentile Fighter kit’s raw survival, mean HP lost and rounds over
seeds 0–199. One hit uses the best 95th-percentile Fighter at level 4.

| Room and opponent | XP | Level 3 | Level 4 | One hit |
| --- | ---: | --- | --- | ---: |
| E conditional `ghoul`, paralysing claw | 200 | 99% / 12.2 / 4.3 | 99.5% / 8.2 / 3.7 | 0% |
| F `skeleton`, shortsword | 50 | 99.5% / 6.6 / 1.9 | 100% / 4.8 / 1.5 | 60% |
| J `goblin-boss`, scimitar | 200 | 91.5% / 19.2 / 6.4 | 99% / 15.4 / 5.2 | 0% |
| M `hobgoblin-warrior`, two-handed longsword | 100 | 68.5% / 19.2 / 3.3 | 91.5% / 14.7 / 2.4 | 13.9% |
| Q `giant-spider`, poison bite, sole boss | 200 | 43.5% / 30.6 / 4.1 | 82% / 29.8 / 4.9 | 0% |

**Hard trial.** Use the two-room level-one trial fixture with the Spider,
levels 3–4, no rug, the wand in an unchecked cache and four Potions of
Greater Healing. In the run also offering a chain shirt and shield (the
gate never equips either), raw weakest Fighter, Rogue, Cleric and Wizard
survival was 74%, 91%, 80.5%, 89.5%. The Fighter misses the 76% raw
house target. Even six, eight or ten potions without that gear stopped
at 74.5%. Try the connected route before revisiting the guardian.
Check parity, especially Cleric, and control against the two Undead.
Repeat with all kits, sweeps, failed checks, Scarce, spent slots,
the disturbance before and after F, flight and ordinary attacks against
the hoop. The trial cannot qualify the dungeon.

## Current rewards

Award 1,800 XP on first victory, reaching 2,700 from 900. At most 620
extra from fights, below the long ceiling even starting at 6,499.
Verify departure preview, once-only ledger and missed finds on return.

Place **700 of 900 gp**. R holds 350 gp, a 100 gp amber votive stone
and a 25 gp silver clapper (art). F holds a 100 gp pearl and a hidden
25 gp silver badge (art), J a 100 gp garnet in the bowl. No body loot.
At N put the Wand of the War Mage +1 in the unchecked case on the
required path for spellcaster attunement. At M use a +1 Shortsword.
These fill both slots. Gear may be absent on Scarce, the wand persists.

Use the [Maw arrivals](iron-maw.md#four-class-budgets-for-the-next-expedition).
A keeps the starting kit. B spends as below. C also explores, equips
the sword when useful and adds 225 gp before further spending. At town
sell the amber, keep the clapper for 450 gp spendable or sell for 475.
The table ignores earlier savings when funding purchases.

| Hero | B arrives with | Proposed next purchase | Left keeping / selling |
| --- | --- | --- | --- |
| Fighter | Longsword and shield | Breastplate 400, compare current AC or save for plate | 50 / 75 |
| Rogue | Bow and studded leather | Greater Healing 200 and 20 arrows 1 | 249 / 274 |
| Cleric | Guiding Bolt scroll | Spiritual Weapon and Aid scrolls 200 each | 50 / 75 |
| Wizard | Magic Missile scroll | Scorching Ray 200, copy if unknown for 100 more | 150 / 175 |

Check training, hands and Strength × 15 lb before buying. Two bottles
add 1 lb, each unsold treasure 1 lb, 350 gp weighs 7 lb and the wand
weighs nothing. Compare both Divine Orders and both scroll choices
on real sheets. Repeat matched and full careers, record losses on
detours and compare level 2 against 3. Test the two tide drawings with
independent uncoached readers and text only before producing all five.
