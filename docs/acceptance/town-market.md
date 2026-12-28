# Town market

From the repository root in PowerShell 7, with Node 24 and dependencies
installed (`npm.cmd ci`), run this command. It creates a fresh disposable
library under `.scratch` each time. Shopping and adventure buttons work
offline. Set `OPENAI_API_KEY` before launch only for live narration.

```powershell
npm.cmd run build && ($market = node scripts/town-library.mjs) && npm.cmd run browser -- --seed 0 --characters $market
```

To restart, wait for the receipt or complete reply and enabled controls.
Press Ctrl+C. In the same shell run
`npm.cmd run browser -- --seed 0 --characters $market` and reopen the
character. Use **Continue** for an adventure already in progress.

For a first look, open Finn and ask only “Can you keep a trophy and enter
the next dungeon better equipped?” Record what the player thought changed,
any confusion and where they needed help before showing the steps below.

## Gold to the Maw

1. Finn is the default seed-0 mace Fighter after Gold, level 2 with 350 XP.
   Choose **Visit town**. Check AC 13, purse 15 gp and unsold treasure
   worth 60 gp. For the full route from a surviving ending, see the
   [campaign walkthrough](iron-maw-handoff.md#direct-route).
2. Under **Your possessions**, keep Grubnak’s crown. Sell the drinking
   horn for 25 gp and the turquoise for 10 gp. Confirm each sale. Expect
   receipts showing 40 gp, then 50 gp.
3. Under **Armour and shields**, inspect the shield. **Buy for 10 gp**
   leaves 40 gp and AC 13. Choose **Equip Shield** for AC 15. Check the
   mace remains in hand, the load is 21.8 lb and the crown is worth 25 gp.
4. **Leave town** and restart. Start **The Iron Maw**. At Ransom Road
   check AC 15 and unequip the shield for AC 13. Press browser Back and
   confirm **Abandon adventure**. The sheet restores AC 15, equipped
   shield, 40 gp and crown. Ada still has 100 gp and her own turquoise.

Start each exercise below with a fresh library. After shopping, use
**Leave town** to start an adventure or return to the character library.

## Keyboard, touch and large print

Open Ada, the level-5 Fighter, with a fresh library for each run.
Use a desktop window, a phone at 320 × 568 CSS pixels and a 1280 × 720
window at 200% zoom. Try the keyboard run with images blocked. Use Tab
or Shift+Tab to move, then Enter or Space to choose a button.

1. Open **Visit town**. Inspect **Light crossbow + Bolts (20)** without
   buying. Check the attack, ammunition and Loading warning. **Actions**
   jumps to the outcome and price without spending coin. **Back to stock**
   returns to the same row. On a phone, switch between **Stock** and
   **Your possessions** and check each list keeps its selection and place.
2. Select **Turquoise**, then **Sell for 10 gp**. Expect focus on **Cancel**.
   Press Escape to cancel. Repeat and confirm. Expect 110 gp, a receipt
   and focus on **Your possessions** after the last copy disappears.
3. Buy a shield for 10 gp. Check the 100 gp receipt and AC 14. Use
   **Actions** to reach **Equip Shield**. Expect AC 16. **Leave town**
   returns focus to **Visit town** on the updated sheet. On a narrow
   screen Escape closes details before another Escape leaves town.
4. With a screen reader, check the shopkeeper has a description, decorative
   pictures do not repeat item names, and each price names its item.
   Expect a polite receipt for each change and an immediate alert for
   errors in the recovery exercise.

### Visual review

Desktop captures showed both lists beside the long crossbow comparison.
At 320 × 568 the shopkeeper's face remained in frame, comparisons stacked,
and **Actions** brought the price and button into view. At 200% Chromium
zoom the purse, exit and both sale choices stayed visible together.
The browser tests also exercise a 60-character treasure name and a
99,999 gp 9 sp 9 cp price. The selected row's muted text has a 5.0:1
contrast ratio, price tags 7.2:1 and warnings 5.7:1. The browser accessibility
tree exposed polite status updates and assertive alerts. Spoken output
still needs a listening check with a screen reader.

## Level-three armour

1. Open Vex, the level-3 Rogue with 45 gp. In **Visit town**, compare chain
   mail with studded leather armour. Vex lacks heavy armour training and
   has Strength 9. Expect Stealth disadvantage and a 30 gp shortfall for
   the mail. Studded leather uses all of Vex's +4 Dexterity bonus.
2. Buy studded leather for 45 gp. Expect an empty purse, AC 15 and a
   stowed suit. Choose **Equip Studded leather armour** from the same
   preview. Expect AC 16. The worn suit has no sale action.
3. Under **Your possessions**, select the stowed leather armour. Check
   that equipping it would stow the studded leather and lower AC to 15.
   Equip it, then select the stowed studded leather and confirm its sale
   for 22 gp 5 sp. Refresh and check the purse, AC 15 and the remaining
   ordinary leather. Vex has stayed in town throughout.
4. Open Mira, a Protector. Buy chain mail for 75 gp and equip it in town.
   Expect AC 18 with her shield, Stealth disadvantage and no Strength
   penalty. Start **The Goblin King's Gold** and check the same figures.
   Cast **Guidance** and check **What happened** for the successful cast.
5. Open Ivy, a Thaumaturge. Preview chain mail and check that it warns
   she can't cast spells. Buy it and equip it in town. Start Gold and
   check for AC 18, Stealth disadvantage and a disabled **Cast** with
   **Untrained armour**. Use browser Back, abandon the adventure and
   confirm. Revisit town, select the equipped chain mail and choose
   **Unequip Chain mail**. Expect AC 13 with the shield. Start Gold again
   and cast **Guidance**.

## Equipment

1. At default settings, open Ada. Adventures are immediately available.
   Choose **Visit town**. In melee weapons, compare a shortsword with Ada's
   mace. In ranged weapons, the light crossbow alone warns that Ada has no
   bolts. Choose the crossbow with 20 bolts. Check proficiency, two hands,
   a price of 26 gp, a projected 74 gp and a load of 23 lb. The purse
   still shows 100 gp.
2. Buy the bundle. Expect a 74 gp receipt, a stowed crossbow and 20 bolts.
   **If you buy another** previews 48 gp. Keep just the one.
3. Select **Turquoise** under **Your possessions** and sell it for 10 gp.
   Expect 84 gp. Buy a dagger for 2 gp (82 gp) and sell it for 1 gp. Press browser
   Back once. Check focus returns to **Visit town** on Ada's sheet. Expect
   83 gp, one stowed crossbow, 20 bolts and an equipped mace, with no turquoise
   or dagger. Press Forward, then refresh. Town still shows 83 gp and the same
   possessions. Choose **Leave town**.
4. Start **The Goblin King's Gold**. In **You carry**, wield the light crossbow.
   Expect its attack in place of the mace. Use browser Back to return to
   Ada. Town is unavailable while the adventure is active. Abandon and
   confirm. Expect 83 gp, the mace back in hand, the light crossbow stowed
   and 20 bolts still held. You can start again without shopping. Leave
   alive, choose **Visit town** from the ending, then **Leave town**.
   Expect Ada's sheet with focus on **Visit town**.

## Changed prices and interrupted trades

1. Open Ada, visit town and inspect the light crossbow with 20 bolts at 26 gp.
   Open the same address in a second tab. In **Settings**, change **Merchant
   prices** to **× 2** and wait for **Saved**.
2. In the first tab press **Buy for 26 gp**. Expect a notice that terms changed.
   Ada still has 100 gp. Check the new price of 52 gp before deciding.
3. In the second tab return to town and buy a shield for 20 gp. Back in the
   first tab, press **Buy for 52 gp**. Expect a stale request notice, a stowed
   shield and 80 gp. No crossbow or bolts should have arrived yet.
4. Double-click **Buy for 52 gp**. Reload. Expect one light crossbow, 20 bolts,
   the shield and 28 gp. Close the second tab.

If a response is lost, check the refreshed purse and possessions before
deciding whether to try again. **Retry refresh** only reads the saved state.
A receipt followed by a refresh error means the change was saved.

## Armourer

1. Open Ada and **Visit town**. Compare the longsword (15 gp, Sap) with
   the greatsword (50 gp, two hands). The crossbow shows one shot per
   action despite Extra Attack. The longbow with 20 arrows costs 51 gp
   and allows both shots. Selecting it projects 49 gp. Ada still has 100 gp.
2. Buy the longbow bundle. Refresh and expect one stowed longbow, 20 arrows
   and 49 gp. Wield the longbow in town and start Gold. Expect a two-handed
   attack for 1d8 + 2 piercing damage.
3. Open Mira. The greatsword would cost her shield and 2 AC. Buy
   **Spell Scroll (Guiding Bolt)** instead and refresh. Expect a scroll
   and 100 gp. Ada can't buy that scroll because of her class.
4. Create a fresh level-one hero. The same weapons and scroll appear
   with their prices and **Level 2**. Select one. Buying is disabled.

## Potions and scrolls

1. Open Mira, who starts with 1 HP and 150 gp. In **Visit town**, select **Spell Scroll (Magic Missile)**.
   The class warning should explain why the purchase is unavailable.
   Choose **Potion of Healing** instead. Expect 50 gp, ½ lb and a purse
   of 100 gp after purchase. Until you buy, Mira still has 150 gp.
2. Buy two potions and one **Spell Scroll (Cure Wounds)**. Refresh the page.
   Expect those three items, no coin and no option to sell them. Another
   potion should be unaffordable.
3. Start **The Goblin King's Gold**. Stay at the Mine Entrance. In **You carry**,
   drink one town potion and refresh. Expect increased HP and just one
   potion left. Read the Cure Wounds scroll. Expect more healing, no slot
   spent and no scroll left.
4. Leave from the entrance and confirm. Return to Mira and refresh. One potion
   remains. Start another expedition to check the spent scroll stays gone.
   Abandon and confirm. Mira keeps the potion. Open Ada and verify she
   received none of Mira's purchases.

## Level 3 supplies

1. Open Vela with 500 gp and **Visit town**. Aid is unavailable to
   Wizards. Mirror Image costs 200 gp. Copying adds 100 gp, for 300 gp
   total. Buy two Mirror Image scrolls. Expect 100 gp left.
2. Restart as above.
   Copy one scroll on Vela's sheet. Expect no coin and one scroll remaining,
   with copying disabled because she already knows the spell. Replace
   Shield with Mirror Image and save the preparation.
3. Start **The Goblin King's Gold**. Move to the Sorting Shed and then Cart
   Tracks. In the fight use the scroll from **Items**. Expect three duplicates
   and no scroll left. Use browser Back, abandon and confirm. The purse is
   still empty. The scroll returns and Mirror Image stays prepared.
4. Open Rhea. Expect 600 gp and no purchases. Buy two Potions of Greater
   Healing and one Aid scroll. Start Gold. At the entrance, read Aid to
   raise HP from 1/24 to 6/29, then drink one **Potion of Greater Healing
   (town)**. Check that her HP increases. Refresh, leave and confirm.
   Expect just one unused town potion on Rhea's sheet and no coin.

## Level 4 armour and scrolls

The later exercises use disposable characters with a Dexterity increase
and all level choices resolved. Use the command at the top for a new
library each time.

1. Open Tess, a Thaumaturge with a shield, chain shirt and 600 gp.
   Compare chain mail with a breastplate. Only the breastplate lets her
   keep casting and avoid Stealth disadvantage. Spend 400 gp and equip
   it. Expect AC 18, 54 lb carried and the chain shirt in her pack.
2. Spend the remaining 200 gp on **Spell Scroll (Spiritual Weapon)**.
   Restart, start Gold and check AC 18. Move to the Sorting Shed and
   then Cart Tracks. In the attack chooser, use the scroll on a foe.
   Check the log for the bonus action and spent scroll. Her regular
   action is still available if the fight continues.
3. Open Ori, a Wizard with 450 gp. Inspect Scorching Ray. The spell is in
   the book already, so there is no copying fee or offer. Buy it once
   and restart. Expect 250 gp. In the same fight use the scroll, select
   the targets and cast. Check that the scroll disappears without
   spending a spell slot.

## Level 5 savings, heavy armour and copying

1. On Tess’s level 4 sheet, inspect plate before spending anything. At
   600 gp she still needs 900 gp. The offer is locked until level 5 and
   she lacks heavy armour training. On Ada’s level 5 sheet, 100 gp
   buys chain mail instead and leaves 25 gp.
2. Start a fresh exercise with Oren, a level 5 Protector with 1,700 gp.
   Buy plate and equip it. Expect AC 20 with the shield, 99 lb carried
   including the old shirt, Stealth disadvantage and a speed penalty
   for Strength 13. Spend the remaining 200 gp on Spirit Guardians.
   Restart, start Gold and check AC 20. In the Cart Tracks fight cast
   from the scroll, choosing the targets. Check the log for the spent
   scroll and a Wisdom save against DC 15.
3. Open Wren, a level 5 Wizard with 550 gp. Lightning Bolt costs 200 gp
   to read once or 350 gp to buy and copy. Buy two scrolls and restart.
   On the sheet copy one for the last 150 gp. One scroll remains with
   copying disabled. Replace Shield with Lightning Bolt and save.
   In the same Gold fight look for both the prepared spell and the
   scroll. Read the scroll. Expect a Dexterity save against DC 15,
   the scroll used up and the prepared spell still in the book.

## Qualification results

- **Levels 4–5 (#784).** Automated browser exercises bought and equipped
  both suits, restarted the local server and used all four scrolls in a
  fixture fight. They checked the five new illustrations, both Cleric orders
  and the Wizard’s 150 gp copying fee. Rules tests also checked the 275 gp
  shortfall, a refused overweight purchase and buying eighteen potions
  with 900 gp. These fixtures isolate the market. They do not establish
  actual campaign earnings or record personal play.
- **Uncoached visit.** An independent agent used the browser with the
  seed-0 Gold survivor named Ada. It kept the crown and turquoise, sold
  the horn, equipped a shield and wielded a longsword for more damage at
  the cost of Sap. It reached Ransom Road without help at AC 15, 22/22 HP
  and 15 gp, mace stowed. After the sword purchase, “After trade: 0 cp”
  looked like the saved purse. The repeat offer now says **If you buy
  another** and **Buy another for…**. The revised wording has browser
  coverage. No human or live DM took part.
- **Packaged launch.** After `npm.cmd run check:package`, an offline
  install of the extracted npm archive ran the ordinary browser launcher
  with automatic window opening suppressed. Headless Edge decoded all 37
  local WebPs. Finn kept his 40 gp, equipped shield and crown across
  restart, entry and abandonment. Ada finished with 83 gp, Vex with
  22 gp 5 sp. See the [visual review](#visual-review) for desktop,
  emulated touch and zoom. No physical phone or spoken screen reader
  output was tested.
- **Persistence.** The [campaign journeys](../../tests/campaign-handoff-browser.test.mjs)
  also checked the surviving ending, all four classes and Bea’s unchanged
  sheet. The [market journeys](../../tests/town-market-browser.test.mjs)
  checked both Cleric orders, paired attacks, ammunition, copying,
  supplies, navigation and recovery. A lost reply after double activation
  left exactly one crossbow and 20 bolts. Busy storage left the mace in
  hand. Retrying a failed refresh showed the saved crossbow equipped
  without another charge. Stale terms required a new decision.
