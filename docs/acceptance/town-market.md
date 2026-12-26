# Optional town market

To spend money earned on the road, start with the [two-adventure walkthrough](iron-maw-handoff.md).
The separate exercises below supply experienced characters to try the stock immediately.

From the repository root in PowerShell 7 with Node 24 and dependencies installed,
run this block. It builds and launches seed 0 with a fresh copy of Ada, a
level-5 Fighter with 100 gp and a previously found gem, Vex, a level-3 Rogue
with 45 gp, and two level-3 Clerics, Mira with 150 gp and Ivy with 75 gp.
Mira starts at 1 HP so she can test both kinds of healing
at a safe entrance. Buttons work offline. Set `OPENAI_API_KEY` for narrated play.

```powershell
& {
  $dir = New-Item -ItemType Directory -Path (Join-Path .scratch ("market-" + [guid]::NewGuid())) -Force
  $path = Join-Path $dir.FullName 'characters.json'
  $data = Get-Content -Raw tests/fixtures/libraries/level-5-ada.json | ConvertFrom-Json
  $vex = (Get-Content -Raw tests/fixtures/libraries/level-3-vex.json | ConvertFrom-Json).characters[0]
  $vex.sheet.purse = 4500
  $data.characters += $vex
  $sheet = $data.characters[0].sheet
  $sheet.purse = 10000
  $sheet.finds = @('goblin-kings-gold/turquoise')
  $sheet.treasure = @(@{ id = $sheet.finds[0]; name = 'Turquoise'; description = 'A blue stone.'; value = 1000 })
  $mira = (Get-Content -Raw tests/fixtures/libraries/level-3-mira.json | ConvertFrom-Json).characters[0]
  $ivy = (Get-Content -Raw tests/fixtures/libraries/level-3-mira.json | ConvertFrom-Json).characters[0]
  $ivy.sheet.id = 'd' * 32
  $ivy.sheet.name = 'Ivy'
  $ivy.sheet.divineOrder = 'thaumaturge'
  $ivy.sheet.spells.cantrips += 'thaumaturgy'
  $ivy.sheet.purse = 7500
  $data.characters += $ivy
  $mira.sheet.purse = 15000
  $mira.sheet.hp = 1
  $data.characters += $mira
  $data | ConvertTo-Json -Depth 40 | Set-Content -Encoding utf8NoBOM $path
  npm.cmd run build
  if ($LASTEXITCODE -eq 0) { npm.cmd run browser -- --seed 0 --characters $path }
}
```

## Keyboard, touch and large print

Start with the first command above and a fresh copy of Ada for each run.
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
   and cast **Guidance**. Rerun the block to restore both purses.

## Equipment

1. At default settings, open Ada. Adventures are immediately available.
   Choose **Visit town**. In melee weapons, compare a shortsword with Ada's
   mace. In ranged weapons, the light crossbow alone warns that Ada has no
   bolts. Choose the crossbow with 20 bolts. Check proficiency, two hands,
   a price of 26 gp, a remaining 74 gp and a load of 23 lb. Choose **Leave town**.
2. Reopen town and expect 100 gp. Buy the light crossbow bundle. Expect a
   receipt, a stowed crossbow and 20 bolts. Stay in town for the next trades.
3. Select **Turquoise** under **Your possessions** and sell it for 10 gp.
   Expect 84 gp. Buy a dagger for 2 gp and sell it for 1 gp. Press browser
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

Rerun the first block for a fresh library.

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

For an independent check, rerun the block for a fresh library.

1. Open Ada and **Visit town**. Compare the longsword (15 gp, Sap) with
   the greatsword (50 gp, two hands). The crossbow shows one shot per
   action despite Extra Attack. The longbow with 20 arrows costs 51 gp
   and allows both shots. Select it, check for 49 gp remaining and cancel.
2. Reopen town. Ada still has 100 gp. Buy the longbow bundle. Refresh and
   expect one stowed longbow, 20 arrows and 49 gp. Start Gold and wield
   the longbow. Expect a two-handed attack for 1d8 + 2 piercing damage.
3. Open Mira. The greatsword would cost her shield and 2 AC. Buy
   **Spell Scroll (Guiding Bolt)** instead and refresh. Expect a scroll
   and 100 gp. Ada can't buy that scroll because of her class.
4. Create a fresh level-one hero. The same weapons and scroll appear
   with their prices and **Level 2**. Select one. Buying is disabled.

Rerun the block to restore the original test balances.

## Potions and scrolls

1. Open Mira. In **Visit town**, select **Spell Scroll (Magic Missile)**.
   The class warning should explain why the purchase is unavailable.
   Choose **Potion of Healing** instead. Expect 50 gp, ½ lb and a purse
   of 100 gp after purchase. Cancel and check Mira still has 150 gp.
2. Buy two potions and one **Spell Scroll (Cure Wounds)**. Refresh the page.
   Expect those three items, no coin and no option to sell them. Reopening
   town should show another potion is unaffordable.
3. Start **The Goblin King's Gold**. Stay at the Mine Entrance. In **You carry**,
   drink one town potion and refresh. Expect increased HP and just one
   potion left. Read the Cure Wounds scroll. Expect more healing, no slot
   spent and no scroll left.
4. Leave from the entrance and confirm. Return to Mira and refresh. One potion
   remains. Start another expedition to check the spent scroll stays gone.
   Abandon and confirm. Mira keeps the potion. Open Ada and verify she
   received none of Mira's purchases.

## Level 3 supplies

Use this independent check from the repository root in PowerShell 7 with
Node 24 and dependencies installed. The command creates a fresh library
with two level-3 characters and test funds. Buttons work offline.
Set `OPENAI_API_KEY` for live narration.

```powershell
. {
  $dir = New-Item -ItemType Directory -Path (Join-Path .scratch ("supplies-" + [guid]::NewGuid())) -Force
  $path = Join-Path $dir.FullName 'characters.json'
  $data = Get-Content -Raw tests/fixtures/libraries/level-3-vela.json | ConvertFrom-Json
  $data.characters[0].sheet.purse = 50000
  $mira = (Get-Content -Raw tests/fixtures/libraries/level-3-mira.json | ConvertFrom-Json).characters[0]
  $mira.sheet.purse = 60000
  $mira.sheet.hp = 1
  $data.characters += $mira
  $data | ConvertTo-Json -Depth 40 | Set-Content -Encoding utf8NoBOM $path
  npm.cmd run build
  if ($LASTEXITCODE -eq 0) { npm.cmd run browser -- --seed 0 --characters $path }
}
```

1. Open Vela and **Visit town** at default prices. Aid is unavailable to
   Wizards. Mirror Image costs 200 gp. Copying adds 100 gp, for 300 gp
   total. Buy two Mirror Image scrolls. Expect 100 gp left.
2. Wait for both purchases to appear. Press Ctrl+C and run
   `npm.cmd run browser -- --seed 0 --characters $path` in the same shell.
   Copy one scroll on Vela's sheet. Expect no coin and one scroll remaining,
   with copying disabled because she already knows the spell. Replace
   Shield with Mirror Image and save the preparation.
3. Start **The Goblin King's Gold**. Move to the Sorting Shed and then Cart
   Tracks. In the fight use the scroll from **Items**. Expect three duplicates
   and no scroll left. Use browser Back, abandon and confirm. The purse is
   still empty. The scroll returns and Mirror Image stays prepared.
4. Open Mira. Expect 600 gp and no purchases. Buy two Potions of Greater
   Healing and one Aid scroll. Start Gold. At the entrance, read Aid to
   raise HP from 1/24 to 6/29, then drink one **Potion of Greater Healing
   (town)**. Expect 23/29 HP on seed 0. Refresh, leave and confirm. Expect just one
   unused town potion on Mira's sheet and no coin.
