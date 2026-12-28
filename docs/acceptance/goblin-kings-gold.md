# The Goblin King's Gold

**Medium, level 1.** The mine has 25 rooms across three floors. A first
victory takes a fresh adventurer to level 2. You can trade and revisit
the mine or take the same character to [The Iron Maw](iron-maw-handoff.md).

## Play from the character sheet

Use PowerShell 7 in the repository root with Node 24 and dependencies
installed. The buttons work without an API key. Set `OPENAI_API_KEY`
only for an AI Dungeon Master. Start with a fresh library.

```powershell
$d = New-Item -ItemType Directory -Path (Join-Path .scratch ('gold-' + [guid]::NewGuid())) -Force
$library = Join-Path $d.FullName characters.json
npm.cmd run build && npm.cmd run browser -- --seed 8 --characters $library
```

Open the local URL and create a Fighter with the defaults. Start **The Goblin King's Gold**.
Expect the Mine Entrance and a dwarven haulage sign. Use a different unused directory for each independent
run. Keep the same path to continue. Changes to the adventure or its
pictures require a fresh start.

### Before showing anyone the answers

Give each reader only these instructions and the launch steps above.
Ask one to explore freely and another to skip the Carved procession.
Have a third use **Read description** with the pictures covered.
Keep their notes separate.

- On each discovery, what do you see? What would you try, and why?
  Record the words and any relationship between objects. Picture readers
  should do this before opening the description or reading the log.
- Before touching the winch, record which parts matter and what you
  expect to happen. At the doors, record the emblem you would choose
  for each figure **before turning or pressing anything**.
- When something goes wrong, what changed? What evidence remains?
  Record any guess, missing detail or point where you needed a hint.
  Stop here until everyone has finished.

### Spoilers ahead

The rest of this page includes solutions, expected combat outcomes and rewards.

### A direct win with buttons

1. In the [mine](goblin-kings-mine.md), follow the rails to the Sorting
   Shed. Examine the sorting table, then the inspection latch. Take the
   inspection walk straight to the Loading Bay. Open **Journal** to
   see how the plate explained the latch. Close it before continuing.
2. Examine the brake. Add one basket and try it. The needle is still
   too high. After the reply finishes and input is enabled, press Ctrl+C,
   repeat the npm line with the same $library and select **Continue** at the new URL. The pan
   still holds two baskets. Add a third and try the brake. Ride down to
   see the fires.
3. In the [Warrens](goblin-kings-warrens.md), examine the smoky draught
   cloth and flue catch. Follow the flue to the Warrens. Examine the soot tally and
   look for Borin’s mark. Follow the painted crown to the
   Great Chasm. Examine the winch. Lower the outer levers, leave the
   middle up and try the winch. Check the defaced seals before
   crossing directly to the Hall of Kings.
4. In the [Halls](goblin-kings-halls.md), skip the procession. Inspect
   the hollow plinth and stair pin. Take the masons' stair. Examine the
   seal and choose an emblem for each figure before turning any discs.
   Turn each disc back once for hammer, pick, crown from left to right.
   Press the seal. The doors should swing open.
5. Enter the Throne Room directly. Attack with the mace and end the turn
   between attacks. The treasury lock should still say **shut** after the
   fight. The objectives now read **1 of 2 (Grubnak defeated)**.
   Search Grubnak, take the key and unlock it. The way now reads
   **open**. Reload and check that the count stays at one.
6. Take the crown from the throne back. Enter the Treasury and check for
   **2 of 2 (Grubnak defeated, Treasury reached)**. Inspect the chest, gem case,
   drinking stand and wrapped prize separately. Take the gold, turquoise,
   horn and potion. Head out through the Service Passage. Leave should
   show **A disputed claim**. Expect 350 XP, level 2, 15 gp and valuables worth 60 gp.
   A potion found on the expedition lasts only for this visit.
7. Choose **Visit town** from the ending. Inspect a shield and check the
   purse still holds 15 gp. **Buy for 10 gp** leaves 5 gp and a stowed
   shield. Choose **Equip Shield** beside the mace. Check AC rises from
   14 to 16. Leave town and reload. The shield stays equipped.

### Who gets the caravan gold?

On a fresh run follow the same route. Look at the haulage sign on arrival
and compare its advice with the chest warning before taking anything.
Use the crown on the chest. Restart with the same library. The wax should
still bear its imprint and the warning about breaking the proof should remain.

- Leave the caravan gold sealed and take the service passage. Expect
  **The last king**, the crown, 350 XP and no coins.
- On another run, take the gold after stamping. The pockets are slit,
  the proof is lost and **A disputed claim** pays the usual 15 gp.
- Leave the throne untouched and take nothing from the Treasury for
  **The fall of Grubnak**. All three qualify for the same victory award
  once per character. Leaving before reaching the Treasury is an escape.
  If you took the crown out on that escape, even selling it in town
  cannot put another one on the throne. The ordinary victory still works.

### Compare the retreat

Use the launch block above with seed 0, a fresh library and a default
Fighter. Follow the direct route to the Warrens. Visit the Mushroom
Farm and Prison Pens in that order, returning to the Warrens after each.
Check the seals before crossing to the Hall of Kings. Go back through
the chasm, Warrens, lift and shed to the entrance. Expect 16 moves in
place of 18. The bridge stays down. Choose Leave and cancel the warning
that the objective is incomplete.

The [review](https://github.com/barnabyg/dungeonOne/issues/822) found
three rooms without an interaction in the original 26. The Warrens now
offer the tally. The gate is part of the crossing. The only remaining
one in 25 rooms is the Service Passage, a deliberate exit for deciding
whether to leave or go back for treasure.

### Evidence for #830

The original offline browser run used seed 0 and a fresh level 1 Fighter.
It took 18 moves with both side trips. Removing the gate saves one move
in each direction. The same itinerary now takes 16 moves.

An uncoached GPT-5.4 nano player on seed 0 rang the supper bell and
followed the chant to check whether the Guard Post was empty. It reached
the 80-action limit fighting in the shrine. This provides evidence for
the diversion only. It does not establish that a player will understand
the chest choice or complete the adventure. Human sign-off is pending.

### Optional route through all six handouts

Use the same fresh setup on seed 8. Follow the direct route with these
changes. At the lift go straight to three baskets. In each fight use
the mace and end turns between attacks.

1. From the Warrens visit the Mushroom Farm. Examine **Stained bowls**,
   then read the changed **Bitter cap** prompt. Examine the cap and take
   the dose without a roll. Return to the Warrens. At the Great Chasm
   examine **Drawbridge winch**. After closing, check the warning before
   lowering the outer levers. The middle lever already binds the clapper.
2. In the Hall of Kings examine **Carved procession**. Try Investigation
   on the wall panel. After the miss, examine the floor scratches and
   then the panel. Take the chain shirt from the armour stand and leave
   it unequipped. Return and fight the guard in the Hall of Pillars.
3. In the Barricaded Crypt examine **Knight's effigy**. Expect no agate.
   Defeat the Skeleton in the Knight's Tomb. Examine the matching burial
   casket and take the agate. Return to the gallery for a long rest.
   Examine **Hollow plinth** and the stair pin. No roll is needed.
4. Take the stair and examine **Royal seal**. Turn the left disc back
   to hammer. Open **Journal → Handouts → Carved procession** and compare
   the figures. Close should return focus to the entry. Escape should
   reveal the same hammer, crown, hammer and no extra turn.
5. Deliberately press early. The doors stay shut and a gold line links
   each disc to its figure. Wait for input, press Ctrl+C and run the
   original command again. Select **Continue** at the new URL. Check
   the feedback and settings before touching anything. Turn the centre
   back to pick and the right back to crown. Press once. Finish as in
   steps 5–6 above. With the two extra fights and the agate expect
   **450 XP, 15 gp, valuables worth 70 gp and the chain shirt**.

For the noisy branch, follow the [watch check](goblin-kings-warrens.md).
Lowering the middle lever alone is safe. Trying the winch then calls one
warrior to the rope bridge. A second attempt calls no more.

### What reaches town

The [Iron Maw handoff](iron-maw-handoff.md) continues these four characters into the sequel.
The following Gold-only results record the retirement release.
At default rates the [browser journeys](https://github.com/barnabyg/dungeonOne/blob/cccec0c/tests/goblin-kings-gold-browser.test.mjs)
use a fresh library for each class. They take all three shortcuts and
skip the side rooms. Defeating Grubnak earns 50 XP. Entering the treasury then
leaving alive pays another 300 XP once, even if you take nothing.

| Class and seed | Sales to supplement the chest’s 15 gp | Confirmed purchase | On a return to Gold |
| --- | --- | --- | --- |
| Fighter 0 | Keep all three valuables | Shield, 10 gp | 5 gp left. Equip it for AC 15. |
| Rogue 0 | Sell the crown for 25 gp | Shortbow and 20 arrows, 26 gp | 14 gp left. Wield the bow. The first shot at the Cart Tracks leaves 19 arrows. |
| Cleric 1 | Sell the turquoise and horn for 35 gp | Cure Wounds scroll, 50 gp | No coin left. Heal from 10 to 19 HP after fighting the Goblin Minion at the Cart Tracks. |
| Wizard 1 | Sell the turquoise and horn for 35 gp | Magic Missile scroll, 50 gp | No coin left. Hit the Goblin Minion at the Cart Tracks for 12 force damage with all three spell slots left. |

The Cleric prepares Shield of Faith. The Wizard chooses Arcana Expertise,
writes Ray of Sickness and Ice Knife into the spellbook and prepares Ice
Knife. Both keep the crown. At the Cart Tracks, the Cleric ends the first
turn to take a hit, attacks with the mace, ends the turn and attacks
again. Read the scroll after the fight. The Wizard uses the scroll
in combat, reloads and uses a spell slot against the Spider in the
nest beyond the Abandoned Shaft. Walk back to the Mine Entrance to
leave. Both scrolls stay spent after returning and reloading.

**Other routes.** On seed 1 the Fighter who escapes with the foreman's
savings banks 2 gp and 25 XP. On seed 8 the Fighter who raids the
armoury and tomb before winning brings back a chain shirt, 85 gp in
coin and valuables, and 450 XP. The [nine-fight replay](../../tests/goblin-kings-gold.test.mjs)
on seed 460 reaches 100 gp and 660 XP, including the same 300 XP award.

**Recovery.** In the Fighter journey a file lock blocks the library write
after Leave saves the victory. Restarting the server and reloading the
ending gives exactly 350 XP, 15 gp and one of each valuable. A second
character's sheet stays unchanged. A separate Fighter on seed 1 leaves
with the crown before entering the treasury, sells it and comes back
twice. The first return earns the outstanding 300 XP and the 15 gp
chest. The second still leaves the Fighter at 350 XP and 40 gp.

Run the journeys and the market checks without an AI service.

```powershell
npm.cmd test -- tests/goblin-kings-gold-browser.test.mjs tests/goblin-kings-gold.test.mjs tests/town-market-browser.test.mjs tests/town-market.test.mjs
```

## Reproduce the release checks

From the root after installation, run these offline in PowerShell 7.
The first command builds and checks all three floors. Expect no map
errors or warnings. The second opens the command-line test adapter
at the Mine Entrance as Ada. Type **quit** to continue.

```powershell
npm.cmd run map -- goblin-kings-gold
npm.cmd run cli -- --seed 8
npm.cmd test -- tests/default-launch-browser.test.mjs tests/gold-dm.test.mjs tests/release-run.test.mjs tests/journal-browser.test.mjs tests/objectives-browser.test.mjs tests/handouts-browser.test.mjs
```

The launcher journey restarts during the fight and checks the settled
sheet. The release run uses a scripted DM to read the haulage sign,
then checks the button fallback when the DM repeats that examination
instead of moving. A separate typed request to inspect the drawbridge
winch adds its handout only after the examination. A generated route reaches victory even if every
typed request needs a fallback. The scripted evaluation checks enabled
actions, refusal, interpretation and narration against the engine.
The handout tests cover failed searches, typed retries and recall.

For a report with deliberately incorrect narration, run
`node scripts/qualify-gold-live.mjs --dry-run` or
`node scripts/qualify-release-live.mjs --dry-run` after building.
These reports under `.verify-artifacts/` exercise the review flags and
call limits. They supply no evidence of live model accuracy.
Live play and live evaluation require `OPENAI_API_KEY` and can incur charges.
For a live check, try “Read the dwarven haulage sign” at the entrance,
then “Go to the Sorting Shed”. The sign should reveal the cart route.
Only the second request should move you. No live run was made for #747.

## Why the encounters changed

The first complete [design](../goblin-kings-gold.md) missed Medium on
the 200-seed gate. These are the fifth-percentile weakest kit's raw
percentages with seeded checks and with every rolled check failing.

| Initial route | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Fewest fights | 82 / 82.5 | 81.5 / 75 | 81 / 75.5 | 85 / 83.5 |
| Past both sentries | 77.5 / 78 | 71.5 / 65.5 | 61.5 / 55.5 | 53.5 / 54.5 |

The cautious player inspects everything in accessible unguarded rooms,
including the raw crop. In the first row every death came at Grubnak.
Moving the lift potion up to the shed made no difference. Removing
uncertainty about the poisonous part of the crop helped more. On the
revised farm the pictures on the bowls show how to peel it safely.
Tasting first still risks 1d4 poison damage.

That alone left the Rogue at 75.5% against both sentries and the king.
Trying a Minion as king with the clue raised that figure to 85.5% but
made the shortest fight too easy. The **Goblin Warrior stays**. Instead
the player can change where the two early guards are before meeting them.

- Testing the cart release in the shed before visiting the Cart Tracks
  sends the watch to the shaft rim with the key. The tapping follows him.
  The tracks are clear, but the wages and the shaft now lie beyond him.
  Winning against the watch exposes the lock. Its key still needs taking.
- Testing the cook's bell at the landing calls the sentry away, giving
  up his 25 XP. The barracks guard stays. A guard already met stays put.
  Taking the inspection walk and flue remains possible without either trick.

### Final gate

Each class played seeds 0–199 with every kit. Seeded and always-fail
figures matched. Values are percentages, **raw / credited** where judged.
Medium requires 85% on required routes and 75% on regional sweeps.
The gate credits two points for play outside its model. The weakest
judged class also clears the three-point margin for the difficulty label.
Cleric and Wizard survival is advisory at this level and shown raw.

| Route | Fighter, mace | Rogue, shortsword | Cleric, mace and shield | Wizard, quarterstaff and dagger |
| --- | ---: | ---: | ---: | ---: |
| Fewest fights | 87 / 89 | 88 / 90 | 91 | 88.5 |
| Watched road with both diversions | 87 / 89 | 88 / 90 | 91 | 88.5 |
| Mine sweep | 83.5 / 85.5 | 78 / 80 | 73.5 | 60 |
| Warrens sweep | 87 / 89 | 88 / 90 | 91 | 88.5 |
| Halls sweep | 87 / 89 | 88 / 90 | 91 | 88.5 |

The other Fighter kits give 90.5% raw on the fewest-fights path and
the Rogue with both weapons gives 96.5%. The other caster kits tie.
Every path plans a victory through the Throne Room, Treasury and Service
Passage. The original sweep exclusions remain the barracks, shrine
spur, Hall of Pillars and crypt spur. The mine sweep includes the key
holder and Spider.

**One-hit and control limits.** The Fighter exceeds 40% against both
Minions (51.53% each), the Spider (75%) and the Skeleton (44.86%).
That is exactly the permitted four of eight ordinary opponents. The
Rogue has the same exceptions and rates apart from the Skeleton. The
Cleric (65%) and Wizard (75%) exceed it only against the Spider. Sleep
peaks at 24.01%. Neither caster has Hold Person yet and the Cleric has
no Turn Undead. The king is the only boss.

**XP.** The strongest direct always-succeed run earned 585 XP. It rings
the cook's bell and solves the winch quietly. The two missed fights are
worth 25 and 50 XP. A separate replay collects the full 660 XP, which
takes a character starting at 299 no higher than level 3. Replaying the
three-watch and nine-fight journeys on Scarce with half XP and 150%
treasure also reproduced both final states. Individual awards round down,
giving 224 XP and 112.5 gp on seed 1, 329 XP and 150 gp on seed 460.

### The rope bridge

The gate solves the winch before trying it. Even the three watches in
the comparison below are the track watch, post sentry and royal guard.
The rope bridge sentry only comes after a mistake.

In a separate [paired run](../../tests/fixtures/measure-gold.mjs), Ada,
the fixed level-one Fighter with a mace and 12 HP, took the inspection
walk and flue on seeds 0–199. She solved the winch and went to the rope
bridge. On the second run she first tried the winch with the middle lever
down, then raised it and solved the mechanism. She attacked the sentry
with the mace and used no healing. These counts stop at the rope bridge.

| Attempt | Unhurt | Wounded | Defeated |
| --- | ---: | ---: | ---: |
| Quiet | 200 | 0 | 0 |
| Called the sentry | 33 | 106 | 61 |

The sentry guards a detour. The drawbridge remains safe. In the nine-fight
replay on seed 460, two noisy attempts brought only one sentry worth
50 XP. Ada had 12 HP on both sides of that fight and left with 3 HP.

### Decisions outside the gate

[Paired runs](../../tests/fixtures/measure-gold.mjs) use the kits above
and the same seeds, with both casters spending slots early. Scarce uses
the dice seed as the stock seed too. All survivors won. The numbers
below are **wins out of 200**. The fewest-fights policy still explores
quiet rooms. The branch-free policy skips those and waits until below a
quarter of maximum HP to heal instead of half. To test ignoring both
diversions, the diagnostic alone omits those two interactions.

| Choice | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Cautious, ordinary attacks or spells | 174 | 176 | 182 | 177 |
| Pull the rug when offered | 163 | 172 | 151 | 159 |
| Scarce items, cautious | 173 | 169 | 167 | 174 |
| Skip every detour | 145 | 163 | 170 | 168 |
| Fight the two early sentries | 164 | 151 | 129 | 101 |
| Fight all three watches | 145 | 125 | 98 | 86 |

The gate also reports survival for stealth first (87%, 91%, 86.5%, 88.5%)
and retreat (86%, 88%, 91%, 88.5%) in the same class order. Survival can
include an early escape.

The rug was attempted 199, 198, 197 and 190 times respectively. It costs
an action and Grubnak can stand before a follow-up attack. Treat it as a
gamble. On the cautious route all losses came at Grubnak. On the mine
sweep the deaths at **track watch / Spider / king** were 4 / 0 / 29,
5 / 2 / 37, 3 / 3 / 47 and 4 / 1 / 75. Fighting all three watches gives
these losses, including the cost of arriving at the king depleted.

| Defeating opponent | Fighter | Rogue | Cleric | Wizard |
| --- | ---: | ---: | ---: | ---: |
| Track watch | 1 | 14 | 18 | 18 |
| Post sentry | 5 | 2 | 11 | 9 |
| Royal guard | 26 | 24 | 18 | 23 |
| Grubnak | 23 | 35 | 55 | 64 |

The Wizard is especially vulnerable after spending spells on optional
fights. Rest at the gallery before entering the throne room. The [career simulation](../../tests/shipped-modules.test.mjs)
checks progression on default kits separately from these optional detours.

To reproduce the shipped checks and the optional comparisons, run

```powershell
npm.cmd test -- --modules goblin-kings-gold
node tests/fixtures/measure-gold.mjs
```

## Uncoached play and remaining review

### Illustrated discoveries

Three independent agents recorded first choices without a solution.
One saw fitted browser pictures before prose, one saw only the doors
picture, and one read just the room, feature and discovery text. These
were first readings. The owner’s illustrated playthrough, a human blind
test and a check with a desktop screen reader remain pending.

| Feature and room | What the picture reader proposed | Text reader and in-game check |
| --- | --- | --- |
| Drawbridge winch, Great Chasm | Lower both leaves. Keep the clapper tied for silence. The knot was clear, its anchor unseen. | Bind the clapper before lowering both leaves. The live middle lever already held it and the warning remained visible. |
| Stained bowls, Mushroom Farm | Dried medicine, illness from raw flesh, remove dark gills to taste the pale centre. | Same sequence. Both wondered about brewing. The changed cap prompt explicitly permits tasting after peeling. There is no brewing action. |
| Carved procession, Hall of Kings | Recalled hammer, pick, crown and the three peaks. | Matched the tools and crown in order, with the same inscription beneath. |
| Hollow plinth, Hall of Kings | Press the middle of five pins to find stairs. Destination uncertain. | Third pin to bypass the Hall of Pillars. The sketch curves outside the columns and the pin reveals the destination. |
| Royal seal, Royal Doors | Hammer under the smith, pick under the miner, crown under the ruler. The independent doors-only reader chose all three on sight too. | Same first choice. Only the upper rims appear in the picture. The controls alone give the live positions. |
| Knight’s effigy, Barricaded Crypt | Follow the pointing hand left for a tomb or cache. A closed royal casket and a burial agate. | West to the tomb. The matching three peaks identify the casket. Its contents stayed hidden. |

From a clean checkout the [launcher](../../tests/fixtures/default-launch.mjs)
ran with just desktop auto-opening suppressed. All six pictures fit
Edge at 1280 × 900 and in touch emulation at 360 × 640. At phone width
the gallery line was the smallest lettering but still readable. All
three inscriptions matched the descriptions, including punctuation.
The knot, pin count and tools remained distinct. Zoom made the gills
easier to follow. The bowls’ painted figures stood apart from the
stepped frames and gold reliefs. We checked keyboard and touch zoom,
Fit, the accessible dialog names and descriptions, Close or Escape and
focus back on Examine.

On the test plaque, the Guidepup virtual screen reader in Edge first
announced only “paragraph” on opening the description. Giving the text
a named region let the reader announce the full inscription and the
position of the crescent on focus. The browser tests check that history
stays quiet during inspection and that the find is accessible after
dismissal. They also check the full description on request and when a
picture fails to load or decode.

Seed 8 gave the direct victory without the procession on the first
press. The optional run worked on both layouts and with every image
request blocked. In the last run the descriptions opened immediately.
Without zoom or journal use it still matched the illustrated runs
through 74 saved transitions to the exit, including the failed panel
check, safe taste, stair, mechanism settings, fights, finds, history
and dice position 25. Replaying the actions without a browser and
adding Leave reproduced victory and the same awards. The
[nine-fight trace](../../tests/goblin-kings-gold.test.mjs) also checks
all six discoveries after replay.

The [browser tests](../../tests/handouts-browser.test.mjs) compare
typed examination through a scripted DM with the button and exercise
a failed download and decode. The original package preview omitted the
bowls and effigy. After allowing both files individually, all six
1536 × 1024 PNGs were present, 20,260,270 bytes together and at most
3,668,678 each, within the [module limits](../rules/modules.md).

### Owner playtest of the royal seal

The owner reported that the game generally worked well and that the
seal was the only problem. The controls made sense, but the intended
sequence did not. They tried combinations until one worked. We don't
know whether they examined the procession.

The [Halls walkthrough](goblin-kings-halls.md) now checks the clue at
the doors even when the player skips the procession. Two independent
agents each read one browser screenshot from this route. The first
chose all three emblems on arrival and noticed that the room text
mentioned two figures while the relief showed three. The second saw
a failed attempt, kept the correct disc and identified both corrections,
but was unsure whether the doors had opened.

The room now refers to all three figures and a failed attempt explicitly
says the doors stay shut. The owner has yet to confirm the revised clue
on a fresh run.

### After the diversions and the bowl revision

An independent agent played Nessa, a fresh default Fighter on seed 0.
When the cart rolled away, the warning and Sneak option disappeared
from the tracks. Nessa followed the watchman north for the wages key.
Flee warned of an attack that cost her 3 HP. She returned, lost another
6 HP and used Second Wind before winning with the mace. Back at the
desk, the clue to a failed false-bottom search looked useless because
the control still said **Examined**. It was possible to try again.

Nessa followed the needle to three baskets and used the cook's bell.
She noticed the voices and Sneak option disappear, ambushed the
barracks guard and used the pin to free Borin. She asked both questions.
Reading the bowls made tasting the cap safe. She worked out the
bridge and found both the plinth route and the chain shirt. The
procession told her to turn each disc back once to put the hammer
before the pick and the crown last.

The snagged cloak tempted her to pull the rug. A 26 on Athletics
put Grubnak on the floor, but he still hit at disadvantage and got
back up. The seven rounds included an 8-damage critical hit. Nessa
spent both Second Winds and two potions. The treasury lock stayed shut
until she searched Grubnak, took the key and unlocked it. Her favourite
find was the oversized crown lined with scraps of cloak.

She took everything in the treasury and left by the service passage
with 10/13 HP, 22 gp and 60 gp of valuables. The fights earned 125 XP
and the victory added 300, enough for level 2. She was 4 gp short of
the bow bundle. Seeing a shield would raise AC from 15 to 17, she
bought one for 10 gp and kept the crown. Her sheet showed 12 gp and
the shield stowed. This earlier run predated equipping gear in town.

### Earlier observations

Two independent agents played the earlier browser build with no solution
guide. These observations precede the diversions and bowl revision.

- **Seed 0, default Fighter.** Fought for the wages key and risked the
  Spider for its visible shortsword. Took the flue, freed Borin, used his
  tip to find the chain shirt and followed the masons' stair. Skipped the
  raw crop. Understood all three mechanisms, including the procession's
  forge-to-throne order. Grubnak was the highlight, with both down to
  3 HP. The rug was funny but he stood before the next attack. Finished
  at 9/13 HP with 385 XP, 20 gp and 60 gp of valuables. Sold the turquoise,
  bought a shield after seeing AC 17 and wanted a dagger for the shortsword.
  Five unused potions disappearing after settlement was a surprise.
  The ending did not mention Borin.
- **Seed 1, default Wizard.** Juniper found all three shortcuts and
  noticed how often examining in order waived checks. Freed Borin and
  followed his hint, though the nearby scratches made it less valuable.
  The lift taught itself through the needle. The rope logic made the
  bridge the favourite. Recalled hammer, pick, crown. Skipped the raw
  cap and Skeleton. A mistaken Sneak towards the pillars led to a guard
  fight on return. Mage Armor and Shield helped. After resting, an
  11-damage Magic Missile killed Grubnak in one cast. The guard stood
  out more. Finished at 8/8 HP and 400 XP. Selling the shirt and
  turquoise would turn 15 gp into the price of a Magic Missile scroll.

Both enjoyed the padded crown and both saw the treasury called open
while the lock still said shut. The [browser checks](../../tests/goblin-kings-gold-browser.test.mjs)
now verify the lock and message on each side of unlocking, the potion
notice at settlement and the new choices after travel or restart.
Keep the existing king for now. A rested Wizard spending a slot for a
quick win and a Fighter narrowly surviving both fit the expedition.
Neither run justifies adding boss behaviour.
