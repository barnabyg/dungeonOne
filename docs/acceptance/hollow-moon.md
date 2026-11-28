# Playing The Well of the Hollow Moon

The well is a 28-room expedition for one level-5 character, on four floors, each with its own rest site and way out. Its story is the wardens' gauge (#634, built in #643): the silver moon is the float of a flood gauge whose chain pin was filed. Carrying the moon out for the valley buyer meets the objective (**A moon in daylight**, no ending XP). Leaving it and mending the chain with the brass pilot float gives **The moon at the rim** and 700 XP. Each rules the other out.

From the repository root in PowerShell 7, this prepares a fresh library holding a level-5 Fighter (Ada) and launches the browser at seed 24. Set `$run` to a new name for each playthrough, since a character that has played the module holds its loot and awards. Set `OPENAI_API_KEY` for narrated gameplay; the buttons alone play it too.

```powershell
$run = 'sell'; $dir = ".\.scratch\hollow-moon-643-$run"; New-Item -ItemType Directory -Force $dir | Out-Null; Copy-Item tests\fixtures\libraries\level-5-ada.json "$dir\characters.json"; npm.cmd run build; npm.cmd run browser -- --seed 24 --characters "$dir\characters.json"
```

Select **Ada** and **The Well of the Hollow Moon**.

- **The clues.** At the Well Mouth, drop a pebble (the crescent doesn't ripple) and look at the valley below (new fences under the mill's flood mark). The tithe box, the chain groove, the parapet, the water marks and the stone bench say what the moon was for. The knocking link on Chain Stair says the pin was filed; the bones in the owlbear's nest hold the file and the buyer's note.
- **Sell the moon** (`$run = 'sell'`). Take the gauge walk: Echo Lip, Split Basin, Tilted Gauge, Lip Stair, Drip Landing, White Seam (wind the lure), Silk Curtain, Chalk Shelf, Siphon Bell, Sluice Stair, Rib Bridge, High Rib, Daylight Fissure, Chain Stair, Chain Foot, Stillwater Cell (examine the float cradle, take the float), Chain Foot, Moon Dial. Use the float on the pilot cup: the hatch opens and the float is gone. Go through Balance Tube to Moon Cup, examine the stone cup, take the hollow moon and the sockets, and leave by Moon Dial and Blind Overflow. Expected: **A moon in daylight**, the moon and gems on Ada's sheet, no ending XP.
- **Mend the chain** (`$run = 'mend'`). As above, but examine the cutaway basin in Split Basin first, and at Moon Dial examine the worn pivot instead of using the float: having read the model, it opens with no roll. In Moon Cup examine the stone cup and leave the moon (the sockets may be taken). Climb back to Chain Stair: the knocking link now takes the float. Use it; the chain draws taut. Expected: from Chain Foot the way to Moon Dial is barred. Leave by Daylight Fissure next door for **The moon at the rim** and 700 XP. Without the model, the pivot is a DC 14 check (Investigation, Arcana, Perception or Survival); the gallery's spiders or the owlbear's nest are the other ways to the cup.
- **Spend the float** (`$run = 'hatch'`). Use the float on the pilot cup, as in the sale, then examine the stone cup but leave the moon. Back at Chain Stair the knocking link offers no use: with the float gone, only the sale is left.
- **Take, then mend.** Taking the moon withdraws the mend: the knocking link offers no use, even holding the float.
- **The guarded ways.** Winter Den (a dire wolf and two wolves), Shed-Skin Gallery (two giant spiders and the sump treadle) and the owlbear's nest are avoidable and hold the deeper finds.
- **Resume later.** Wait for the reply to finish and input to become available. Press Ctrl+C and rerun the last command (`npm.cmd run browser -- --seed 24 --characters "$dir\characters.json"`) in the same shell. Choose Ada's current adventure to continue from the saved room.
