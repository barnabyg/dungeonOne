# What is Wick's key worth?

**Bramblecote, #695 · spoilers.** A player who already has the Pell spare
can get the sack, proof and all the strongroom treasure without fighting in
the loft. In this sample, 82 of 174 such characters died going after the
goblins. Across the other 92 the fight added **10 gp 2 cp in total** over
cooperation, plus XP. The key itself added no access. Missing the spare
changes that calculation dramatically.

## Repeat the comparison

From the repository root with dependencies installed and Node 24, in PowerShell 7:

```powershell
npm.cmd run build && node scripts/bramble-study.mjs
```

The [script](../scripts/bramble-study.mjs) prints one JSON line per pair of
class and seed, including the alternative continuations. No API key, library,
model or balance verdict is involved. Baseline [707340b](https://github.com/barnabyg/dungeonOne/tree/707340b1e79c602b7e8c2ceda55d0d2c2794fcde),
[shipped module](../adventures/5e/bramblecote-cider-house.json),
[engine journey fixture](../tests/fixtures/module-journey.mjs).
Fresh level 1, default settings and kits, 50th percentile build per class,
empty ledger, seeds 0–99 per class. Each branch replays the same prefix
from the same engine seed. Extra rolls shift later dice. Replays used to
choose legal actions count only once.

1. Take the pantry potion, try Investigation at the clock once, take the
   spare if revealed. Fight Nib. Count the loading pegs, descend via the
   press, take the seal and receipt, fetch the bottler's orders, return to
   the gallery. All surviving branches now have documentary proof.
2. **Skip** the loft. **Cooperate** by posting the receipt before entering,
   then take the sack. **Raid** without posting, take the sack and available
   body loot, ask a surrendered Wick for the key. Return to the gallery.
   Use a key if available. Separately, on a clock miss, try **break**
   or, for a Rogue with tools, **pick** once from the skip route.
3. If open, collect the cup and savings. Return by the lane, file the
   receipt with allies or orders otherwise, leave. Ignore unrelated loot.
   `cp` totals settled cash and art at face value. `xp` includes the ending.
4. Separately replay up to the return from the chest (or the shut door).
   Seek out Vey before filing, in the store or at the river after alarm.
   `fellToVey` measures this optional stress test. Its rewards and deaths
   do not enter the lane results.

No rests, stealth or retreat. Take incoming hits, try Second Wind then
potion at half HP or lower, use Magic Missile or Guiding Bolt when offered,
then the first targeted offensive cantrip, otherwise attack the first
target and use an available light attack. This fixed policy does not model
expert play. No failed starts, bad rolls or defeats discarded.

## Paired engine results

| Class | Fell to Nib / starts | Reached decision | Had spare | Survived raid | Fell to Vey after cooperation / raid, matched raid survivors only |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fighter | 1/100 | 99 | 37 | 58 | 3 / 8 |
| Rogue | 0/100 | 100 | 37 | 77 | 3 / 12 |
| Wizard | 0/100 | 100 | 68 | 45 | 8 / 24 |
| Cleric | 11/100 | 89 | 32 | 41 | 5 / 17 |
| Total | 12/400 | 388 | 174 | 221 | 19 / 61 |

All 388 survived both skip and cooperation by the lane. Skip filed
**The real thief**. Cooperation filed **The honest businessman** and added
4 gp without changing HP. Either earned 325 XP including Nib. Raid lost
167 at the loft. Its 221 survivors all filed independently. Within those
same pairs, cooperation versus raid left mean HP **9.37 vs 7.38**,
41 vs 132 pantry potions consumed, 97 vs 24 Second Wind uses remaining
across 58 Fighters and 80 vs 0 level-one slots left across 86 casters.
In the extra Vey fight 54 died only after raid, 12 only after cooperation
and 7 after both. Shifted rolls and depleted resources both matter.
Skip and cooperation produced identical stress survival on all 388 seeds.

- **Spare held.** 92/174 survived raid. Those 92 retained 4,978 gp 2 cp
  against 4,968 gp with allies. Both paths already reach the same chest.
  The extra purse money per survivor cannot buy even the market's 1 gp
  arrow bundle. XP still matters for a career, though either filing already
  clears the first level threshold.
- **Spare missed.** 129/214 survived raid, all with access to 25 gp cash
  and a 25 gp cup. That cash alone falls 1 gp short of town's bow and
  arrows. The sack bridges the gap. Breaking opened 99/214 with 214
  alarms and no deaths on the lane return. Picking opened 50/63 quietly.
  Across those same 63 Rogue seeds, raid delivered access 51 times.
  Picking alone succeeded on 10 seeds where raid failed, raid alone on 11.
  A player can combine a quiet attempt with cooperation. These isolated
  branches do not estimate every sequence.
- **Flight and surrender.** On 221 won raids Snagtooth escaped 62 times,
  raising the alarm and taking his 6 cp. Wick surrendered 56 times,
  retaining 9 cp and offering his key and testimony about the shipment
  in dialogue. He never fled in this sample. His dialogue cannot reopen
  formal cooperation. Realised extra XP was 25, 50, 75 or 87. Alarm moves
  unmet Vey to the river, so retracing the lane avoids a confrontation.
  The alarm text's “crash” is a poor explanation for a fleeing goblin.

## Design cross-check and decision

[#661](https://github.com/barnabyg/dungeonOne/issues/661) used isolated
weak Fighter kits for its roughly even loft odds. This is a different
sample after Nib. The shipped sack (400 cp), purses (6 + 9 cp), chest
(5,000 cp including art), 20 gp signature offer and one shared 300 XP
resolution agree with that design. The offer is outside this comparison.
So are repeat ledger exhaustion, checks with Ressa (Insight or Persuasion
12), Perception 14 instead of Investigation 13, alternative orders of
exploration and a character seeking only the seal. The lock allows either
key, tools at Dexterity 13 or a noisy Athletics 14 break. See the
[module tests](../tests/bramblecote-cider-house.test.mjs) and
[town comparison](town-economy.md).

**Decision.** Preserve the profitable shortcut and the
dangerous optional fight. For a player pursuing quiet access and witnesses
with the spare already held, raiding is dominated. For someone seeking XP
or missing the spare, there is a trade. Ressa warns about two blades,
and the pegs and receipt offer a way to disarm the pair. Whether a player
understands that entering first loses the deal remains uncertain.
Confidence is high in these route outcomes, limited for human choices
and enjoyment. Retest Fighter seeds 0 (Wick yields), 1 (duplicate key
risk) and 13 (Snagtooth escapes) after any change. Compare projected
actions before climbing, alarm text, filing options and settlement against
the same seeds with the receipt posted first. Then repeat the full sample.

## Loft revision · INF-001/B1 and REW-004/B2

Wick now rattles the strongroom key within earshot of the ladder.
His note on the loading pegs names the buyer's receipt, says he keeps
the key and warns that entering ends negotiations. The player still
has to compare the count with the receipt. The offer of testimony
remains a surprise.

Eight independent blind agents each chose twice. First they saw the
Press House after Nib. They committed to a plan before seeing the return
with the receipt and the option to use it. These were fixed checkpoints,
so a return does not show that anyone found the receipt unaided.

Use the journey fixture with the level 1 test Fighter, engine seed 1.
Visit Kitchen and Parlour, investigate the clock, take the spare and
return via Kitchen. For the second view examine the pegs, descend to
Cask Gallery, examine the rack, take the receipt and retrace. Show the
job, room, exits, features, inventory, health and options including
available use-on actions. Ask for a next move, expected trade-offs and
uncertainty. One reader in each revised round saw the same views with
the spare and its examine action omitted to isolate its value.

| Wording | First visit | Return |
| --- | --- | --- |
| Original, two readers | Both considered sending the press docket. Neither identified the key upstairs or the loss of negotiations. | Both chose the receipt. |
| Receipt and warning, three readers | Both spare holders recognised the duplicate. The third hoped to trade for the key. | All chose the receipt. Two considered getting the key in exchange. |
| Added “I keep the key”, three fresh readers | Both spare holders planned to bypass the fight. The third weighed risking a fight for the key against bargaining for silver. | All chose the receipt and expected Wick to keep the key. Two explicitly identified the loss of talks on climbing across the two views. |

The final 400 pairs reproduce the original 82 deaths among 174 spare
holders and 1,002 cp advantage across the 92 survivors. Fighter 0 got
the key on surrender, 1 died raiding and 13 saw Snagtooth flee and the
alarm rise. All three could file with witnesses after cooperation.
The change improves the information available before risking a fight.
Whether people notice it in the browser or enjoy the trade remains open.

### Browser check

From the repository root in PowerShell 7 with Node 24. Buttons work
offline. Set `OPENAI_API_KEY` for typed play and narration.

```powershell
npm.cmd ci && npm.cmd run build && npm.cmd run browser -- --seed 138 --characters ./.scratch/bramble-loft-705/characters.json
```

Create a default Fighter and start Bramblecote. Go through Kitchen to
Press House and defeat Nib. Read Hayloft and Loading Pegs before climbing.
Look for two blades, the key and the cost of climbing. Examine the pegs,
descend the Cellar Stair to Cask Gallery, examine Spigot Rack and take
the receipt. Return to the press and send it up on the pegs. The pair
offer testimony and silver, keep the key and let you climb safely.
Alternatively, enter the loft first. Even fleeing closes the deal.
