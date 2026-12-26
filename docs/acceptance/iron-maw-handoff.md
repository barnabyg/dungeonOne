# From the mine to the Maw

[Campaign handoff #763](https://github.com/barnabyg/dungeonOne/issues/763)

## Try it without a guide

Use PowerShell 7 at the repository root, Node 24 and dependencies installed
with `npm.cmd ci`. Both expeditions use the same character library. Leave
`OPENAI_API_KEY` unset for offline buttons. Only live typed play and AI
descriptions need the key. Start with a fresh library.

```powershell
$p = Join-Path .scratch ("maw-765-" + [guid]::NewGuid() + "/characters.json")
npm.cmd run build && npm.cmd run browser -- --seed 0 --characters $p
```

1. Create a Fighter with the defaults. Check for Gold (level 1,
   Medium) and The Iron Maw (level 2, Hard). Start
   The Goblin King's Gold. Pick your own route and try to bring something
   back. Before leaving, say what you expect to keep.
2. Before opening town, write down what you want to buy, what you would
   sell to pay for it and what danger you think it will answer.
3. Take the same character into The Iron Maw. At each fork say what
   leads deeper, what you might lose and what would make you take a detour.
   Before trying a control, explain what you see and what you expect it to do.
4. When you come home, find the moment your purchase helped, or explain why
   it stayed in the pack. What can you afford now? What would you save for?

To continue, wait for the reply to finish and input to be enabled, press
Ctrl+C, rerun only the last line with the same `$p` and select Continue
at the new URL. For another independent run repeat the whole block.

**Stop here until you have recorded your answers.**

For a separate first look at level two use the [handout exercise](iron-maw-handouts.md)
or the [detour exercise](iron-maw-detours.md). The [release report](iron-maw-release.md)
includes outcomes and spoilers.

## Answers and evidence

### An independent shopping choice before the market redesign

A fresh agent read only the player-facing account of Ada’s direct Gold
run and ending, before seeing the market. It remembered slipping past
the guards by the flue and two mace hits on Grubnak. Sap discarded a
9 that would have met AC 13 with the +4 bonus. It expected to keep the
found potion and sell valuables for armour and a shield.

The sheet corrected the potion assumption. Given the offers, the agent
chose to sell the crown, turquoise and horn for a total purse of 75 gp.
It preferred protection against every attack from the gaoler and Wolf
to a single heal. It planned to wear a chain shirt and shield with the
mace, spend Action Surge on the Wolf and hold Second Wind in reserve.

A separate offline Edge run at `441de97` applied that choice. Use the
default Fighter and seed 0, follow step 1 below and go straight from
town into the Maw. The shirt cost 50 gp and the shield 10 gp, leaving
15 gp and a load of 40.3 lb. Equipping them in that order raised AC
from 13 to 15 to 17 and stowed the leather. Follow step 4 without a
potion. Ada won initiative 18 to 15 and 10. Both mace attacks totalled
22 and dealt 8 and 6 damage. The Wolf fell and the gaoler fled on a
morale roll of 6 against 8. **No enemy attacked**, so there was no
observed benefit from the higher AC and no need for Second Wind.

Collect the belt silver, ransom and cap and leave as in step 5.
The Wolf earned 50 XP and victory 600. After reload Ada had level 3,
1,000 XP, 31/31 HP, AC 17, 90 gp and the 25 gp cap. She carried
42.8 lb including the stowed leather. This was an agent decision
and a separate replay. The owner waived a personal playthrough.

### Scripted browser comparisons

These journeys used headless Edge with offline buttons. No human
or live DM session supplied the observations.
Each class started from a separate empty library. The four shop visits
extend the existing [Gold journeys](../../tests/campaign-handoff-browser.test.mjs).
The gate and statistical comparisons run separately.

#### Direct route

Use seed 0 for Fighter and Rogue, seed 1 for Cleric and Wizard.
Use default choices. Each additional visit changes later dice.

1. Follow the [Gold walkthrough](goblin-kings-gold.md#a-direct-win-with-buttons)
   through step 6. At the lift go straight to three baskets. Skip optional
   rolls. Open against Grubnak with Guiding Bolt as a Cleric or Magic Missile
   as a Wizard. Use ordinary weapon attacks thereafter. Take the crown,
   horn, turquoise and 15 gp. Expect 350 XP, level 2 and the Maw as the
   next recommendation. The found potion expires.
2. Prepare Shield of Faith for the Cleric. For the Wizard choose Arcana
   Expertise, write Ray of Sickness and Ice Knife, then prepare Ice Knife.
   Starting another expedition must wait for the choices. Trade as below.
3. **Fighter only**, choose **Visit town** from the ending. Keep the crown.
   Confirm the horn sale for 25 gp and the turquoise sale for 10 gp.
   Buy the 10 gp shield, then **Equip Shield**. Check 40 gp and AC 15.
   Leave town, restart and enter the Maw. Unequip the shield for AC 13.
   Use Back and abandon this visit. The sheet restores the equipped
   shield, AC 15 and 40 gp. The next start is session three for this seed.
4. Start the Maw. Check the Fighter already wears the shield. For the
   Rogue, wield the shortbow.
   Go through Upper Shelter and Iron Band to Opposing Catches. Lower the
   right pin, raise the left pin and test the winch. Take Throat Stair to
   Span Head and follow Chain Trough and Chain Landing to Dry Cistern.
   For the Rogue, take the potion from the medic’s tin. Go via Last Bend
   to Gaoler’s Post.
5. Use the tactics below. For ordinary attacks pick the first enemy offered
   and end turns when needed. Search the belt, take the silver and enter
   Hollow Fang. Search the ransom bags and drawrod and take both finds.
   Walk back via Gaoler’s Post and Last Bend to Dry Cistern and leave
   through Daylight Overflow. Expect 75 gp in coin, a separate 25 gp cap,
   75 encounter XP and 600 victory XP. Reload the sheet.

| Hero and intent | Gold sales and spending | On entering the Maw | What helped | Return |
| --- | --- | --- | --- | --- |
| Fighter, survive two attackers | Keep crown, sell horn and turquoise for 35 gp. Shield 10 gp. | 40 gp, 21.8 lb | Second Wind, mace against Wolf, Action Surge, attack the gaoler. Wearing the shield raised AC 13 to 15. The Wolf rolled 14 against AC 15 and missed. | 115 gp, 24.3 lb, shield equipped |
| Rogue, land an opening Sneak Attack | The bundle was 11 gp out of reach. Sell only the crown for 25 gp. Shortbow and 20 arrows cost 26 gp. | 14 gp, 19.3 lb | Hide, shoot Wolf for 8 piercing, drink the found potion, wield the shortsword, hit Wolf, hide again. | 89 gp, 21.73 lb, bow stowed, 19 arrows |
| Protector Cleric, save a spell slot for offence | Keep crown, sell horn and turquoise. Cure Wounds scroll 50 gp. | 0 gp, 31 lb | Guiding Bolt felled Wolf. Use the scroll on yourself at 8/19 HP to reach 19/19. End turn, use Guiding Bolt against the gaoler. | 75 gp, 33.5 lb, scroll gone |
| Wizard, pay for one more cast | Keep crown, sell horn and turquoise. Magic Missile scroll 50 gp. | 0 gp, 6 lb | Take the bite. The scroll dealt 14 force to Wolf. Spend all three slots on Shield, Magic Missile at the gaoler, Shield. Use Investigation to drop the spare chain on the gaoler. | 75 gp, 8.5 lb, scroll gone |

All four reached **level 3 with 1,025 XP**. The Cleric owed three
preparations. The Wizard owed two spellbook entries and one preparation.
Their start buttons remained unavailable. The Fighter and Rogue had
two objective credits. All four could see a Potion of Greater Healing for
200 gp. The Fighter inspected affordable 75 gp chain mail and kept
115 gp toward that potion. The Rogue could spend 45 gp on studded
leather or keep saving. Each caster could replace the 50 gp scroll or
save for the stronger healing reserve.

#### Recovery and alternatives

The Fighter test held the library lock just long enough for Gold’s ending
to save and the library write to fail. After releasing it and restarting the
server, the ending and a reload showed one award and one of each valuable.
Restarting in the Maw preserved the purchase. A second character, Bea,
kept the same sheet throughout. The Wizard restarted with level choices
outstanding and reloaded mid-fight after spending the scroll.

The [extra browser runs](../../scripts/qualify-maw-handoff.mjs) use
disposable libraries outside the routine suite.

| Run | Outcome |
| --- | --- |
| Fighter 0, two daggers | Leave Gold immediately. Starting the Maw warns about level 2 and allows entry. Escape at Ransom Road and restart. Both visits leave 0 XP and no objective credit. |
| Rogue 0, shortsword alone | Keep all three Gold valuables and skip town. Hide and use the shortsword, drinking the medic’s potion. Win with 1,025 XP and 90 gp. At Strength × 5 the 18.8 lb load and 40 lb limit rule out 55 lb chain mail despite enough coin. |
| Cleric 1, Thaumaturge with club and shield | Sell all three valuables for 60 gp. Change to double prices, half treasure, Scarce items and half XP, then restart. A second shield costs 20 gp and stays stowed. Two Guiding Bolts and ordinary attacks win. The earlier 350 XP stays intact. Two objective credits, 687 XP, level 2, 92 gp 5 sp and a cap worth 12 gp 5 sp. |
| Wizard 1, two daggers | Keep the crown, sell the rest and spend 50 gp on a potion. Escape immediately. After restart, the unused potion remains, Gold alone has credit and the Maw is recommended again. |
| Fighter 8, explorer | Visit Gold’s armoury and tomb for the shirt and agate. Return with 450 XP, sell agate, horn and turquoise to reach 60 gp, then buy shield and potion. Wear the shirt and shield. Visit the scout, use the rope for the watch pay, try the prison pin, fight at the rack and rest at the cistern. Win with 1,175 XP and 130 gp. Selling only the bracer leaves 155 gp and both trophies. The unused town potion survives and earns no combat credit. |

To reproduce with the development dependencies and Edge on Windows
or Playwright Chromium elsewhere, run from the repository root.

```powershell
npm.cmd test -- tests/campaign-handoff-browser.test.mjs && node --test scripts/qualify-maw-handoff.mjs
```
