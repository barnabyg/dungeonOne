# Four victories to level 5 · #794

## Fresh start

Use PowerShell 7 in the repository root with Node 24, npm 11 and a desktop
browser. Leave `OPENAI_API_KEY` unset to use offline buttons. Live typed
play needs the key. This starts a new library without changing your usual one.

```powershell
$p = Join-Path .scratch ("career-794-" + [guid]::NewGuid() + "/characters.json")
.\run --seed 0 --characters $p
```

1. Create a default Fighter. Look for **Recommended next** on The Goblin
   King's Gold. Check what happens when you read a higher-level offer.
2. Win and leave alive. Before opening town, predict which finds you can keep,
   what you would buy and what it might change on the next trip.
3. Follow the next recommendation after each victory. At each fork explain
   where you think the route goes and which risks would tempt you away.
   After a fight identify a purchase or new ability that mattered.
4. On reaching level 4, stop before choosing your improvement. Wait for
   enabled controls, press Ctrl+C and run just the last command with the
   same `$p`. Reopen the character. Finish outstanding choices and check the
   next recommendation. Mid-adventure use **Continue** after restarting.
5. At level 5 look for two highlighted finales. Read their objectives,
   choose either and explain what you would take along. Both stay open
   after a visit. For another start try The Smugglers’ Lantern, or take
   the optional ferry trip from level 2.

**Stop here for uncoached play. The rest gives away solutions.**

## Reproduce the four journeys

The [offline browser test](../../tests/campaign-handoff-browser.test.mjs)
uses a separate empty library for each class. Use seed 0 for Fighter and
Rogue, seed 1 for Protector Cleric and Wizard. Name the character Ada.
Keep the defaults. Use the [Gold and Maw steps](iron-maw-handoff.md#direct-route)
including the Fighter’s abandoned first Maw visit. All four return with
350 XP after Gold, 1,025 XP after the Maw and the gold cap. The Fighter
also revisits Gold, goes via Sorting Shed to Cart Tracks, ends a turn and
abandons the visit. This earns nothing but advances the session number,
which changes later rolls. The automated run also exercises interrupted
settlement and checks another character’s sheet stays intact.

### The Drowned Cathedral · levels 3–4, Hard

The Banquet is selectable with a warning once choices are complete.
Start the recommended Cathedral instead. Follow the [bell rope](drowned-cathedral.md#the-bell-rope)
without detours. At the sluice move the stop to the nave, lower the port
and test. Cross by the stalls. Both casters search the vestry case for the
Wand of the War Mage +1. At the altar use the opening below, then attack
the first available enemy with your weapon and end spent turns.

| Class | Before entering | At the altar |
| --- | --- | --- |
| Fighter | Spend 75 of 115 gp on chain mail. Equip on arrival for AC 19 with the shield. | Mace attacks. The mother flees after the first kill. A 16 misses the new armour. |
| Rogue | Spend 45 of 89 gp on studded leather. Equip for AC 16. | Hide once before the first shortsword attack. In a separate trial attacking immediately cost Ada the fight. |
| Cleric | Keep 75 gp. Prepare Inflict Wounds, Protection from Poison and Spiritual Weapon. | Guiding Bolt at the mother, then mace. |
| Wizard | Keep 75 gp. Write Mirror Image and Scorching Ray. Prepare Scorching Ray. | Magic Missile at the mother. Take hits when offered Shield, then use the staff. |

Search the pin, offering box and votive at the bell. Take the clapper,
350 gp and amber. Leave via the vestry and boathouse. Restart on the
sheet. At 2,845 XP for Fighter and 2,895 for the others, every character
owes the level-four choice and no start button appears. The 50 XP
difference comes from the unwounded mother fleeing. Each victory paid
1,800 XP. Sell the amber for 100 gp and keep the clapper. Its picture
appears in town. The bowl is still absent.

### The Giant’s Banquet · levels 4–5, Medium

| Class | Level 4 and purchases | Against Honeyjaw |
| --- | --- | --- |
| Fighter | +2 Strength, longsword mastery. Buy a longsword for 15 gp and wield on arrival. | Three ordinary attacks. The last does 10 slashing damage. |
| Rogue | +2 Dexterity. Save the money. AC is now 17. | Hide once, then attack with the shortsword. The last hit includes Sneak Attack. |
| Cleric | +2 Constitution, learn Thaumaturgy and prepare Prayer of Healing. Buy Aid for 200 gp. Read the scroll on arrival for 44/44 HP. | Two Guiding Bolts. The wand makes the first roll of 3 a total of 11, exactly the AC required. |
| Wizard | +2 Constitution, write Blur and Shatter, learn Chill Touch and prepare Shatter. Buy Greater Healing for 200 gp. | Three Magic Missiles. Take the hit after the first, drink the potion for 7 HP and take the next hit when offered Shield. |

Use the [split board and lift](giants-banquet.md#walkthrough-and-earnings).
Keep the tin plate, press **Next helping** twice and weigh the pie.
Both casters take the Pearl of Power from the mill cap. Go by the
napkin and spoon. Use first-level slots in both dungeons. After the fight
use the Pearl to regain a slot. Search the drawer,
foot and cradle in the Salt Cellar, take all three finds and leave via the
window awning. The bear and first victory pay 4,000 XP. Restart again.

The Cleric prepares Spirit Guardians and Bestow Curse. The Wizard writes
and prepares Fireball and Lightning Bolt. Both keep the attuned wand and
Pearl. All four have four objective credits. Sell the gilt seahorse for
250 gp, keeping the pictured bowl and 400 gp tribute. The totals include
all earlier savings and exclude unsold valuables.

| Class | XP | Purse | Gear or supplies carried forward |
| --- | ---: | ---: | --- |
| Fighter | 6,845 | 1,125 gp | Chain mail, shield and longsword equipped, Extra Attack |
| Rogue | 6,895 | 1,144 gp | Studded leather and shortsword, shortbow and 19 arrows |
| Cleric | 6,895 | 975 gp | Both scrolls spent |
| Wizard | 6,895 | 975 gp | Scroll and potion spent |

The [finale journeys](campaign-journeys.md) continue at level 5. In
The Last Furnace the lip starts shut in the centre with the thumb fitted.
Slide left, fit the fork and test a bead to clear the stair.

## Independent release checks

The four first objective awards alone give 300 + 600 + 1,800 + 3,800 =
6,500 XP. The [career check](../rules/balance-harness.md#career-simulation)
uses the weakest fifth-percentile characters, default kits and no market.
It requires every surviving starter to enter each next step at the right
level and at least one survivor per class to reach 5. These counts are
per 200 starters, seeds 0–199. They do not measure shopping.

| Class | Level 2 | Level 3 | Level 4 | Level 5 |
| --- | ---: | ---: | ---: | ---: |
| Fighter | 174 | 154 | 134 | 131 |
| Rogue | 193 | 179 | 168 | 164 |
| Cleric | 147 | 105 | 83 | 70 |
| Wizard | 153 | 101 | 93 | 84 |

At the four-adventure checkpoint `bf0a596` on Windows 11 with Node 24.13.0
and npm 11.6.4 the eight class workers took 104.8 s to generate verdicts.
The focused release run passed 97 tests, 43.4 s for the first batch and
140.0 s for shipped content including 122.2 s for the gate and 16.6 s for
careers. The extended browser journeys ran in parallel in 28.2 s alongside
the launcher and selection checks. This was scripted headless Edge play.
There was no owner playthrough, live DM or physical touch device.

The [offline pack procedure](iron-maw-release.md#repeat-the-package-check)
gave 346 files, 58,393,988 bytes packed and 63,077,567 unpacked. The package
check compared all 20 handouts and served the market art. Five fresh
extracted server processes with only automatic desktop opening suppressed
printed their loopback URLs in 706, 737, 757, 844 and 814 ms. Median working
set after the first library response was 131 MiB, highest peak 197 MiB.
These warm samples exclude installation and the browser. A preliminary
probe got one connection refusal. The five measured launches waited for the
complete URL line and bypassed the proxy for loopback.
