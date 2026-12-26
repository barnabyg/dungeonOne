# Optional town market

From the repository root in PowerShell 7 with Node 24 and dependencies installed,
run this block. It builds and launches seed 0 with a fresh copy of Ada, a
level-5 Fighter with 100 gp and a previously found gem, Vex, a level-3 Rogue
with 45 gp, and Mira, a level-3 Cleric with 150 gp.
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
  $mira.sheet.purse = 15000
  $mira.sheet.hp = 1
  $data.characters += $mira
  $data | ConvertTo-Json -Depth 40 | Set-Content -Encoding utf8NoBOM $path
  npm.cmd run build
  if ($LASTEXITCODE -eq 0) { npm.cmd run browser -- --seed 0 --characters $path }
}
```

## Level-three armour

1. Open Vex, the level-3 Rogue with 45 gp. In **Visit town**, compare chain
   mail with studded leather armour. Vex lacks heavy armour training and
   has Strength 9. Expect Stealth disadvantage and a 30 gp shortfall for
   the mail. Studded leather uses all of Vex's +4 Dexterity bonus.
2. Buy studded leather for 45 gp. Refresh and check that it is stowed.
   Start **The Goblin King's Gold**, equip it at the entrance and check
   AC 16. Refresh, check the armour again, then leave and confirm.
3. Revisit town. Ordinary leather would cost 1 AC. Only the stowed suit
   can be sold. To sell the studded leather, start Gold again, equip the
   ordinary leather, leave and confirm. Back in town, sell the studded
   leather. Refresh and expect 22 gp 5 sp.
4. Open Mira, a Protector. In town, buy chain mail for 75 gp. Start Gold
   and equip it. Expect AC 18 with her shield, Stealth disadvantage and
   no Strength penalty. Rerun the block to restore her starting purse.

## Equipment

1. At default settings, open Ada. Adventures are immediately available.
   Choose **Visit town**. In melee weapons, compare a shortsword with Ada's
   mace. In ranged weapons, the light crossbow alone warns that Ada has no
   bolts. Choose the crossbow with 20 bolts. Check proficiency, two hands,
   a price of 26 gp, a remaining 74 gp and a load of 23 lb. Cancel.
2. Reopen town and expect 100 gp. Buy the light crossbow bundle. Expect a
   receipt, a stowed crossbow and 20 bolts. Refresh and check the purchase
   appears once.
3. Revisit town, select **Sell · Turquoise** and confirm. Expect 84 gp. Buy
   a dagger for 2 gp and sell it for 1 gp. Check the purse holds 83 gp and
   the turquoise, dagger and equipped mace are absent from the sale list.
4. Cancel and start **The Goblin King's Gold**. In **You carry**, wield the light crossbow.
   Expect its attack in place of the mace. Use browser Back to return to
   Ada. Town is unavailable while the adventure is active. Abandon and
   confirm. Expect 83 gp, the mace back in hand, the light crossbow stowed
   and 20 bolts still held.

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
