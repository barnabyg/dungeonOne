# Optional town market

From the repository root in PowerShell 7 with Node 24 and dependencies installed,
run this block. It builds and launches seed 0 with a fresh copy of Ada, a
level-5 Fighter with 100 gp and a previously found gem. No narration is
needed for the buttons. Set OPENAI_API_KEY for narrated play.

```powershell
& {
  $dir = New-Item -ItemType Directory -Path (Join-Path .scratch ("market-" + [guid]::NewGuid())) -Force
  $path = Join-Path $dir.FullName 'characters.json'
  $data = Get-Content -Raw tests/fixtures/libraries/level-5-ada.json | ConvertFrom-Json
  $sheet = $data.characters[0].sheet
  $sheet.purse = 10000
  $sheet.finds = @('abandoned-delve/vault-garnet')
  $sheet.treasure = @(@{ id = $sheet.finds[0]; name = 'Garnet'; description = 'A red garnet.'; value = 1000 })
  $data | ConvertTo-Json -Depth 40 | Set-Content -Encoding utf8NoBOM $path
  npm.cmd run build
  if ($LASTEXITCODE -eq 0) { npm.cmd run browser -- --seed 0 --characters $path }
}
```

1. At default settings, open Ada. Adventures are immediately available.
   Choose **Visit town**. In melee weapons, compare a shortsword with Ada's
   mace. In ranged weapons, the light crossbow alone warns that Ada has no
   bolts. Choose the crossbow with 20 bolts. Check proficiency, two hands,
   a price of 26 gp, a remaining 74 gp and a load of 23 lb. Cancel.
2. Reopen town and expect 100 gp. Buy the light crossbow bundle. Expect a
   receipt, a stowed crossbow and 20 bolts. Refresh and check the purchase
   appears once.
3. Revisit town, select **Sell · Garnet** and confirm. Expect 84 gp. Buy
   a dagger for 2 gp and sell it for 1 gp. Check the purse holds 83 gp and
   the garnet, dagger and equipped mace are absent from the sale list.
4. Cancel and start Bramblecote. In **You carry**, wield the light crossbow.
   Expect its attack in place of the mace. Use browser Back to return to
   Ada. Town is unavailable while the adventure is active. Abandon and
   confirm. Expect 83 gp, the mace back in hand, the light crossbow stowed
   and 20 bolts still held.
