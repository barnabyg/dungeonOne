# The Starless Menagerie · level 5, Medium

[Build #793](https://github.com/barnabyg/dungeonOne/issues/793) ·
[Design](../starless-menagerie.md) ·
[Campaign #741](https://github.com/barnabyg/dungeonOne/issues/741)

## Uncoached start

Use PowerShell 7 at the repository root on the integrated build with
Node 24 and npm 11. This launches a fresh copy of level-five Ada
with 6,500 XP and her starting equipment. Buttons work offline after
installation. Set `OPENAI_API_KEY` for live typed play.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('menagerie-823-' + [guid]::NewGuid())) -Force
$p = Join-Path $d.FullName characters.json
Copy-Item tests/fixtures/libraries/level-5-ada.json $p
.\run.bat --seed 1 --characters $p
```

At the printed URL choose Ada and start The Starless Menagerie.
At each fork say where you think the prize lies and what would draw
you away from it. What do you see at the crossing? What would you
try and why? Predict the cost before trying a control. Ask another
reader to use only descriptions and one to skip the earlier clues.
Record what they noticed before sharing a solution.

After a complete reply with input enabled, press Ctrl+C and rerun
only the last line with the same `$p`. Choose **Continue**. Check the
Journal, return to the crossing and compare the settings with those
you left. Before leaving, predict what you will keep.

## Walkthrough and departure

The [map](../images/starless-menagerie.svg) matches the
[checked sketch](../starless-menagerie.sketch.json), including both
floors, 17 rooms, 18 passages, shortcuts and exits. The finished
map passed without warnings. The connected trial used session seed 1,
a slipped brace, the gate plan, the straw route, both hunters, a
separate sapphire search and the lower exit. Replaying the trace
reproduced the final state. Browser seeds select a session separately.

### Direct route

```text
turnstile canopy rail cast tracks stair landing bed lodge
arc den nest den arc lodge drain
```

1. Follow the silver rail past the bench. The cage plate identifies
   the prints. The cast shows a continuous talon groove breaking the
   rim of a paw. The wolf ran towards Thorn. The Owlbear crossed
   afterwards towards Reed. The plan repeats both trails and shows a
   broken upper socket and intact lower channel.
2. **Slide to Reed**, then **Test the screen** with the brace at Head.
   The brace slips. The stair stays shut. Return to Sand Cast and
   restart. Recall **Gate plan** from the Journal. Returning to the
   crossing should still show Reed and Head. **Lower to Foot** and
   **Test the screen**. The controls retire and the stair opens both
   ways. Neither reading nor a successful check is required.
3. Follow the chain through straw and the sluice to the lodge.
   Rest here or go east to preview an early escape at the drain.
   Cancel, return to the lodge and head north over the two arcs.
4. Fight Comet and Spark. Breaking the pair removes their mutual
   support. A sneak into the den leaves the nest shut. Fleeing to the
   arc risks a parting attack. After rest at the lodge, wounds and a
   spent practice star persist. The nest opens only on a win.
5. Returning to the drain before entering the nest is still escape,
   even after the win. After entering the nest, leaving qualifies as
   **A second sky**, even with nothing taken. Search each feature
   separately. Take just the ticket receipts for 450 gp. Return by
   the den and arc. There is no further compulsory fight.
6. Depart for 250 encounter XP and no ending XP. Ada reaches 6,750 XP
   and stays level five. Repeat in the same library. The receipts
   have gone, the wolves pay no second award and the sapphire can
   still be recovered. A fresh character starts with every find.

### The last performance (#823)

For the detour and retreat, start fresh and visit the booth and antler
without crossing the bow. Solve the screen as above. Take the safe route
to the arc, then turn back, preview leaving and cancel.

```text
turnstile canopy rail boot rail cast antler cast tracks
stair landing bed lodge arc lodge bed landing stair tracks
cast rail canopy turnstile
```

The round trip takes 22 moves, down from 26. Across both regions the
number of rooms without a feature, creature or encounter falls from
10 of 19 to 6 of 17. Straw Tunnel and Thorn Door fold into Bedding Sluice.
Examining the paired tracks with Investigation or Perception DC 10
reveals how the smaller wolf cuts inside the sweep of the silk. Failure
leaves both paw sizes and the silk visible. The den approach warns of
both wolves even if the character skipped the tracks altogether.
The stair pay roll identifies the packets in Reed. Three ordinary
quiet stops remain for the spring bow, the Owlbear decision and the last
warning before the den. The other three are two exits and a rest site.

Visit the booth again. Free the keeper and take the crank. Leave the
ladder folded and win the den fight. At the nest, use the crank on
the light brake without taking the gem. After a restart the light
should stay still. Depart by the drain for **The last performance**.
Leaving the crank unused or spending it on the ladder gives **A second
sky** instead. The keeper’s pay is independent of both outcomes.
Taking the packets first replaces her advice on the act with a rebuke.
The stamp on the till records the missing pay even after she leaves.

### Thorough route

```text
turnstile canopy rail boot rail cast antler rack antler cast tracks
stair landing bed lodge reed lodge arc den nest den arc
lodge drain
```

- At the booth read the torn coat and lift the chain catch. The
  keeper goes free. Take the square crank and use it on the lodge
  drum below. The ladder now works both ways. A round trip adds
  `boot lodge` from the lodge. The crank cannot bypass the crossing.
- The armoury offers **+1 Studded leather armour** (`armour`, 13 lb).
  At the antler search with Perception or Investigation, then try
  Dexterity to disarm, both DC 13. A failed search leaves the warning.
  Turn back or risk one piercing dart, Dexterity DC 13 for half.
- Test Thorn with either brace and the screen catches the wire
  before seating. The feeding gong splits and calls one Bugbear
  Warrior to the armoury, even after the coat is taken. Repeats
  hum without calling another. The fight pays 200 XP. You may flee
  to the antler, skip the armoury entirely and still finish.
- **Both service doors warn about the deadliest fight.** A surviving
  sneak through the Reed Pen leaves the chest guarded. Fighting the
  Owlbear for 700 XP and 300 gp risks the entire haul. Flee to either
  entrance. The pen stays live. A win allows an early escape with
  the wages. A safer explorer can omit `reed lodge` completely.
- Return to the lodge before the den. The bench and turnstile
  provide rest and escape upstairs. Defeat or abandonment forfeits
  pending expedition gains.

### Value carried home

The nest holds the 250 gp mounted star sapphire (`sapphire`,
art-250gp), two 100 gp gems (`amber-eye`, `garnet-eye`) and 450 gp.
The optional pay brings the total to 1,200 of 1,200 gp. Allow 9 lb
for receipts, 6 lb for wages and 1 lb per valuable. Keep the sapphire
and sell both eyes for 650 gp spendable on the direct route.
The magic coat stays out of the sale. The figures below exclude
savings and the optional 300 gp.

| Class | Example replay or Furnace purchase | Left keeping / selling the sapphire |
| --- | --- | ---: |
| Fighter | Greater Healing, save towards plate | 450 / 700 gp |
| Rogue | Greater Healing and 20 arrows | 449 / 699 gp |
| Cleric | Greater Healing and a Spirit Guardians scroll | 250 / 500 gp |
| Wizard | Lightning Bolt scroll and copying if eligible | 300 / 550 gp |

Reading the Wizard scroll once instead leaves 450 / 700 gp. The
Furnace supplies no prerequisite. Testing both orders on the same
character and comparing actual career purchases belong to combined
campaign qualification.

## Qualification

The gate ran each class on seeds 0–199, all kits and check
policies, with Gold, the Maw, the Cathedral and the Banquet as earlier
modules. The casters carried **Wand of the War Mage +1** and **Pearl
of Power** for parity and the high-end checks. No earlier finale or
island trip was assumed. The required path, both declared routes and
both region sweeps gave the same weakest raw percentages. Cautious
also visits unguarded side rooms, including the trapped armoury.
The Owlbear is off both routes and explicitly avoidable.

| Class and weakest kit | Seeded / always fail | Parity gap, points | Best one hit on Spark |
| --- | ---: | ---: | ---: |
| Fighter, mace | 100 / 100 | — | 19.7% |
| Rogue, shortsword | 93.5 / 94.5 | — | 16.9% |
| Cleric, mace and shield | 98 / 97.5 | 2 / 2 | 21.3% |
| Wizard, quarterstaff and dagger | 96 / 98 | 4 / 2 | 51.6% |

The original 2d6 spring bow cost both casters too much on the
cautious detour. Cleric gaps reached 7 / 5 points and Wizard gaps
8.5 / 10.5. Delegated review approved a **1d4 barbed dart** with the
same warning, search, disarm and save. Rerunning the full gate put
every gap within five points without a potion.

The shortened route in #823 removes two room searches from the
cautious run. With fixed seeds, this changes the dice used in the den.
The first trial with a free discovery gave the Wizard 92.5% survival
when every check failed, 7.5 points behind the Fighter. Reducing the
dart to 1d2 still left a six-point gap. The approved version keeps the
dart and makes interpreting tracks an optional check. Compared with
the earlier route, seeded / always-fail survival changed from 95.5 / 93
for the Rogue, 97.5 / 95 for the Cleric and 95.5 / 96.5 for the Wizard
to the figures above. These seed differences do not confer a combat
bonus for reading the tracks. The lowest credited survival is 95.5%,
10.5 points above Medium's threshold and 2.5 short of Easy's authoring
target. Only Spark exceeds the 40% one-hit cap
for a Wizard. Sleep control peaks at 31.64% on the bugbear and 24.01%
on Spark and the Owlbear. The Dire Wolf is the sole boss. All three
encounters total 1,150 XP. Starting from 13,999 the ceiling check
ends at nominal level 6 of 7 allowed. The strongest automatic run
earned 950 XP because it never calls the hunter.

### What to spend on the wolves

After building, run `node tests/fixtures/measure-starless-menagerie.mjs`.
These are separate paired trials on seeds 0–199, fifth-percentile
first kits, no preceding finds or purchases. Both policies stay on
the direct route and spend spells early. Spent removes the remaining
slot pools on entry to the den. Each cell counts departure wins out
of 200. Star columns give Athletics / Investigation, DC 12, one
action for 4d6 bludgeoning or 1d6 on failure.

| Arrival | Ordinary | Star on Comet | Star on Spark | Ordinary mean HP after fight |
| --- | ---: | ---: | ---: | ---: |
| Fighter | 200 | 199 / 197 | 199 / 199 | 29.56 of 39 |
| Rogue | 195 | 184 / 178 | 195 / 192 | 23.73 of 33 |
| Cleric | 196 | 186 / 185 | 194 / 194 | 21.75 of 33 |
| Cleric spent | 55 | 47 / 39 | 78 / 68 | 3.56 of 33 |
| Wizard | 194 | 180 / 184 | 184 / 183 | 19.64 of 27 |
| Wizard spent | 88 | 50 / 79 | 78 / 117 | 5.35 of 27 |

Extra Attack and Steady Aim are good reasons to keep attacking.
The ordinary Fighter averaged 6.73 attacks, the Rogue 3.11 uses of
Steady Aim. Fresh Cleric and Wizard spent 1.40 and 1.73 third-level
casts. Most fresh characters win, often by spending most of their
strongest slots. Rest before the den if possible. The star is worth
keeping for a spent caster targeting Spark. Spent Cleric Athletics
raised wins from 14 to 18 of 42 acting first and 41 to 60 of 158
acting later. Wizard Investigation raised them from 39 to 50 of 68
and 49 to 67 of 132. The respective paired gains and reversals were
54 / 31 and 53 / 24. Initiative order matched within each pair.

On the same armoury detour the Rogue rose from AC 15 to 17. Stowing
the coat gave 196 wins and mean 23.295 HP. Wearing it gave 198 and
25.005 HP, two gains and no reversals. Reference Ada goes from AC 14
to 16. The Wizard receives an untrained-armour warning. The coat
is not a universal upgrade.

On a separate excursion Ada took the spring bow without searching
and fought with her mace without healing. The silent visit wounded
175 of 200. After one or two Thorn tests the hunter and dart wounded
193, with no deaths. **The Owlbear killed 188 of 200** in a straight
fight. Sneaking succeeded 81 times. The other 119 trials stopped
on detection. These numbers measure exposure, not full career odds.

## Evidence and artwork

Two independent delegated agent readers saw the crossing without
the earlier clues. The picture reader put the wolf first towards
Thorn, the Owlbear last towards Reed and identified the split socket.
They chose Reed then Foot. The text reader reasoned the same way
and chose Foot then Reed. The image alone left the purpose of the
gong uncertain. The text reader wondered what would trip it. The
control now explicitly warns that testing at Thorn catches the wire,
rings the gong and calls a hunter. Automated tests cover recovery.
No personal owner playthrough is claimed.

All five free discoveries open in the browser at 1,200 and 390 CSS
pixels. The journey decodes, fits, zooms by emulated tap, refits and
reads by keyboard. It recalls the plan after travel and a server
restart, checking that the history and positions survive. The same
first journey gave identical history and settled sheet when the
viewer was dismissed, requests blocked or image bytes invalid.
These checks use the local browser server and a direct module
fixture. They do not cover a physical phone, human screen reader,
live AI or extracted release.

OpenAI's built-in image generator supplied original painted assets.
The [handout directory](../../adventures/5e/starless-menagerie/)
contains 16,930,214 bytes of validated static PNGs.

- A square honey-sand casting bed with bronze, gold stars, lapis and
  compass roses forms the ground for `plate.png`, `cast.png` and
  `plan.png`. Browser-rendered vector impressions repeat the same
  paw, talon and overlap. Fixed gates, broken socket, channel, wire,
  gong and legends are drawn separately. No live screen is pictured.
- `coat.png` shows a torn midnight-blue hem with a gold thread chain,
  boot, square spindle, LODGE and folded ladder. `setting.png` shows
  the empty socket below a constellation, high and low bite marks
  and the engraved line “THEY BOTH CAUGHT IT.”
- One transparent painting of a six-rayed sapphire, fern in amber
  and faceted red garnet supplied the market art. FFmpeg cropped
  three 724-pixel squares, padded to 800 and scaled with Lanczos
  to 240-pixel WebP at quality 88. The filenames in
  [market](../../market/) match the three treasure IDs.
