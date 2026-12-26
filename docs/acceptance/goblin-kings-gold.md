# The Goblin King's Gold

**Medium, level 1.** This 26-room alternative to Bramblecote leads from
the abandoned mine to Grubnak's treasury. Defeat him, enter the treasury
and leave alive. You choose what to take. The game keeps the original
automatic career through Bramblecote.

## Play from the character sheet

Use PowerShell 7 in the repository root with Node 24 and dependencies
installed. The buttons work without an API key. Set `OPENAI_API_KEY`
only for an AI Dungeon Master. Start with a fresh library.

```powershell
npm.cmd run build && npm.cmd run browser -- --seed 0 --characters ./.scratch/gold-726-town/characters.json
```

Open the local URL and create a Fighter with the defaults. The first two
choices should be **The Bramblecote Cider House** and **The Goblin King's
Gold**. Pick Gold. To try it blind, stop reading here. Before looking up
solutions, record which risks you took, what the controls did, how you
beat the king and what you would buy for the next expedition.

### A direct win with buttons

1. In the [mine](goblin-kings-mine.md), follow the rails to the Sorting
   Shed. Examine the sorting table, then the inspection latch. Take the
   inspection walk straight to the Loading Bay.
2. Examine the brake. Add one basket and try it. The needle is still
   too high. After the reply finishes and input is enabled, press Ctrl+C,
   repeat the same command and select **Continue** at the new URL. The pan
   still holds two baskets. Add a third and try the brake. Ride down to
   see the fires.
3. In the [Warrens](goblin-kings-warrens.md), examine the smoky draught
   cloth and flue catch. Follow the flue and the painted crowns to the
   Great Chasm. Lower both outer levers, leave the middle up and try the
   winch. Cross the drawbridge to the Dwarven Gate and go down.
4. In the [Halls](goblin-kings-halls.md), inspect the hollow plinth and
   stair pin. Take the masons' stair. Read the seal and choose an emblem
   for each figure above the discs before turning any of them. Press the
   seal once they match. The doors should swing open.
5. Enter the Throne Room directly. Attack with the mace and end the turn
   between attacks. The treasury lock should still say **shut** after the
   fight. The objectives now read **1 of 2 (Grubnak defeated)**.
   Search Grubnak, take the key and unlock it. The way now reads
   **open**. Reload and check that the count stays at one.
6. Take the crown from the throne back. Enter the Treasury and check for
   **2 of 2 (Grubnak defeated, Treasury reached)**. Inspect the chest, gem case,
   drinking stand and wrapped prize separately. Take the gold, turquoise,
   horn and potion. Head out through the Service Passage. Leave should
   show victory. Expect 350 XP, level 2, 15 gp and valuables worth 60 gp.
   A potion found on the expedition lasts only for this visit.
7. Return to the same sheet and **Visit town**. Preview a shield for 10 gp,
   cancel and check that the purse still holds 15 gp. Confirm the purchase
   and reload. Expect 5 gp and the shield. Start **The Abandoned Delve**,
   equip the shield alongside the mace and check that AC rises from 13 to 15.

### What reaches town

At default rates the [browser journeys](../../tests/goblin-kings-gold-browser.test.mjs)
use a fresh library for each class. They take all three shortcuts and
skip the side rooms. Defeating Grubnak earns 50 XP. Entering the treasury then
leaving alive pays another 300 XP once, even if you take nothing.

| Class and seed | Sales to supplement the chest’s 15 gp | Confirmed purchase | In the Delve after reloading |
| --- | --- | --- | --- |
| Fighter 0 | Keep all three valuables | Shield, 10 gp | 5 gp left. Equip it for AC 15. |
| Rogue 0 | Sell the crown for 25 gp | Shortbow and 20 arrows, 26 gp | 14 gp left. Wield the bow with 20 arrows ready. |
| Cleric 1 | Sell the turquoise and horn for 35 gp | Cure Wounds scroll, 50 gp | No coin left. Heal after fighting the Zombie at the Guard Post. |
| Wizard 1 | Sell the turquoise and horn for 35 gp | Magic Missile scroll, 50 gp | No coin left. Hit the Zombie for 12 force damage with all three spell slots left. |

The Cleric prepares Shield of Faith. The Wizard chooses Arcana Expertise,
writes Ray of Sickness and Ice Knife into the spellbook and prepares Ice
Knife. Both keep the crown and both scrolls stay spent after returning
to the Broken Gate, escaping and reloading.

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
fights. Rest at the gallery before entering the throne room. The
[career simulation](../../tests/shipped-modules.test.mjs) uses default
kits and conserves spells. Replacing only Bramblecote gave 174, 193,
147 and 153 level-two arrivals at the Delve and 163, 171, 119 and 90
careers reaching level five. The normal career still starts in Bramblecote.

To reproduce the shipped checks and the optional comparisons, run

```powershell
npm.cmd test -- --modules goblin-kings-gold
node tests/fixtures/measure-gold.mjs
```

## Uncoached play and remaining review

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
the shield stowed, ready to equip on the next adventure.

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
