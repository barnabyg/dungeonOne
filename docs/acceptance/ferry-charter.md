# Guild ferry charter

Use PowerShell 7 at the repository root with Node 24 and dependencies
installed. This block builds and opens the browser with seed 0 and a fresh
library containing two level 2 Fighters. Buttons work offline. Set
`OPENAI_API_KEY` for narration.

```powershell
& {
  $dir = New-Item -ItemType Directory -Path (Join-Path .scratch ("ferry-" + [guid]::NewGuid())) -Force
  $path = Join-Path $dir.FullName 'characters.json'
  $fixture = Get-Content -Raw tests/fixtures/libraries/level-2-ada.json
  $data = $fixture | ConvertFrom-Json
  $data.characters[0].sheet.purse = 10000
  $bea = ($fixture | ConvertFrom-Json).characters[0]
  $bea.sheet.id = 'b' * 32
  $bea.sheet.name = 'Bea'
  $data.characters += $bea
  $data | ConvertTo-Json -Depth 40 | Set-Content -Encoding utf8NoBOM $path
  npm.cmd run build && npm.cmd run browser -- --seed 0 --characters $path
}
```

1. Open Ada's sheet. The existing adventures remain free. Choose **Visit
   town**, **Guild ferry**, **Buy a share**. Expect 75 gp and a preview of
   25 gp remaining. Return to the sheet without paying. Ada still has 100 gp.
2. On **The Bell That Rang Twice** choose **Guild ferry**. Buy the share,
   confirm payment and refresh. Ada now has 25 gp and **Cross free**.
   Cross, go back to the character sheet and abandon. Cross again and leave
   from the landing. Both times the charter stays with Ada and no further
   payment is taken.
3. Open Bea. With 0 gp the paid choice is disabled. Try **Help splice
   the cable**, then **Splice for free** with one band selected. Expect
   a mismatch and no charge. Leave and come back, or retry with two bands.
   After a match, refresh. Bea has **Cross free**, the same 0 gp and no
   bonus XP. Expect the same starting job as Ada.
4. A fresh level 1 character may earn a charter but cannot board until
   level 2. A defeated character keeps their charter and cannot start
   another adventure. The [automated checks](../../tests/character-library-5e.test.mjs)
   cover both restrictions.

## Price check

The [shipped-market comparison](../adventure-comparison.md) simulated 80
savers across four classes. At default settings 0 of 79 survivors could
afford 75 gp after Bramblecote. All 75 reaching the Weirgate could pay
after the Delve. Ada's purse above is deliberate test funding. A character
at the island's recommended level can use the free repair immediately,
including after spending every find.
