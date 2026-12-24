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

1. Open Ada. Adventures are immediately available. Choose **Visit town**.
   The shortbow with 20 arrows costs 26 gp and leaves 74 gp. Review the
   two-handed weapon and the change in load. Cancel. Reopen and expect 100 gp.
2. Buy the bundle. Expect a receipt and the stowed bow and 20 arrows on the
   sheet. Refresh and check the purchase appears once.
3. Revisit town, select **Sell · Garnet** and confirm. Expect 84 gp. Reopen
   and check that the garnet and equipped mace are absent from the sale list.
4. Start Bramblecote. Use browser Back to return to Ada. Town is unavailable
   while the adventure is active. Abandon and confirm. Expect town to return
   with 84 gp, the shortbow and 20 arrows still held.
