# A market between adventures

Decision proposal for [#694](https://github.com/barnabyg/dungeonOne/issues/694) · spoilers for all six adventures · measured against `8f2ab9d`.

**Start with an optional market for ordinary equipment and selling finds. Keep every existing adventure free.** A bow and arrows are within reach after one adventure. By the fifth, the important question is whether the character wants to spend savings on someone else. A shop makes that choice easier to see. Raising loot would miss the main obstacle.

## A short trip in the browser

```text
Character library    Nessa · Rogue    100 gp    [Choose adventure] [Visit town]
    Town             100 gp · 20 / 150 lb       [Back to library]
    Market           [Buy] [Sell]               [Choose adventure]
    Shortbow + 20 arrows       26 gp    Two hands · stowed on purchase
    After purchase             74 gp    22.5 / 150 lb
    [Buy both for 26 gp] [Cancel]
    Receipt          Shortbow and arrows stowed. 74 gp left.
    [Choose adventure] → select a module → start with the updated sheet
```

Illustrative load with Strength 10 and 18 lb of other possessions. Use the shop's normal tenth-pound display (22.5 lb), exact weight for refusal. Show current kit, training, occupied hands, price, resulting purse and load before confirmation. Explain a refusal and keep Back available. No stops, fees, maintenance or automatic sales on the ordinary library route.

Offer town only to a living idle character. Resume an active expedition instead. Recheck ownership, idle state, quote, capacity and balance on confirmation. Commit both sides of a trade in one library write with a replay-safe receipt. Cancel or stale quote changes nothing. Starting an adventure snapshots the new sheet. Abandoning it cannot undo a town purchase. Keep the existing level and spell choices available without a trip.

| Offer | Decision and reason |
| --- | --- |
| Resupply and upgrades | First. Unlimited common stock from the list below. Offer a single bundle purchase, no compulsory restocking. Equip in play as today. Leave other stock to travelling merchants. |
| Selling finds | First. Preview selected trade goods at their recorded value and spare stowed mundane gear at buy-back. Keep equipped items, quest property, magic, potions and scrolls out. No wizard scroll accidentally sold. |
| Temple | Defer. Survivors already rest for free. Charging for recovery creates a chore and resurrection would change defeat. |
| Tavern | Try one optional 5 gp scouting report per destination later. Name a hazard and a countermeasure, never a solution or a journal revelation. The same warning must be discoverable in play. |
| Guild | Pilot the passage below only with a new side expedition. Show the free alternative beside the price. |
| Base | Defer a one-off 500 gp workshop with a trophy display and saved kit plans. No yield, extra power or upkeep. First establish whether players want a home more than another expedition. |

### Decisions at the counter

Use [catalogue prices and weight](rules/gear.md) at default settings. A purse of 100 gp weighs 2 lb. Every 50 gold spent frees 1 lb, though change in smaller coins can alter that. The normal limit is Strength × 15 lb. A character at 44/45 lb cannot buy the bow bundle with 100 gp even though the purse covers it. Sell or lighten the pack first.

* **0 gp.** Leave with the starting kit. A Rogue already has tools and a Cleric already carries a shield. Selling a 25 gp art object funds tools or a bow, short of the arrows. With nothing saleable, follow the guild's free route or play any eligible module.
* **100 gp.** A mace Fighter can add a shield (10 gp, 6 lb) and chain shirt (50 gp, 20 lb), leaving 40 gp and retaining the old leather unless sold later. Compare AC first. A Rogue can take the shortbow (25 gp, 2 lb) and 20 arrows (1 gp, 1 lb), leaving 74 gp and gaining range at the cost of fighting with two weapons while wielding it. A shield user must take it off to use the bow. A Cleric might prefer thieves' tools (25 gp, 1 lb) for locks where permitted, saving 75 gp for passage, or keep the shield and save the full 100. A Wizard with an eligible second-level scroll can already spend all 100 copying it instead of buying equipment, consuming the scroll. No scroll, no purchase. See [copying](rules/treasure.md).
* **1,040 gp.** Save 1,000 for the families and spend up to 40, or fund 150 of grain and arrive 110 short without further earnings. A future 500 gp workshop would leave 540. Keep rare armour, magic equipment, scrolls and healing potions as discoveries. Consider a level-3 order for uncommon chain mail later (75 gp, 55 lb, AC 16, Strength 13, stealth disadvantage) for a trained Fighter or Protector Cleric. A character must carry the old armour too.

### Paper prototype · the ferry charter

The guild's ferryman needs a replacement cable to run a crossing to an optional island expedition. The board offers **Buy a share · 75 gp** or **Help splice the cable · free**. Both grant the same permanent crossing for this character. Neither waives level requirements or provides XP.

1. With 100 gp, preview **100 → 25**, confirm and receive the charter immediately. If the write fails, retain 100 and no charter. Reload after success shows **Cross free**. Repeated confirmation cannot charge again. Leaving before confirmation costs nothing.
2. With 0 gp, take the free towpath. Read the knot diagram at the landing, then match the rope ends at the winch. A wrong match returns the ends with feedback. Retry or walk back without a roll, combat, tools, weight or fare. Success records the charter atomically for 0 gp. Quitting before the splice leaves no grant and the task available. Paying skips the detour, never buys an exclusive ending.
3. The ferry returns for free. Abandonment after crossing retains the charter and the payment. Escape or victory retains access and settles normal finds once. Defeat leaves the payment and charter on the fallen sheet, which cannot embark again. A new character starts independently. No refunds, transferable tickets or duplicate grants.
4. Exhaustion check by hand: start alive with every find and XP award recorded, no valuables, no ammunition and 0 gp. The free task depends only on the charter, never an item in the ledger. Fail once, retry, cross, abandon, cross again. Result: 0 gp, one grant, unchanged ledger. All ordinary eligible adventures remain available. Recovery here means access, not an infinite source of coin.

### Prevent buying money

At ×0.5 prices and 100% buy-back a 25 gp shortbow costs 12.50 and sells for 25. Eight loops create 100 gp even without new finds. The Hollow Moon factor already suppresses stock when buy-back exceeds asking rates. That local check alone cannot protect town across shops or settings changes. Buying today at half price and selling tomorrow at full price has the same problem.

Before adding a two-way market, agree a common rule across **all** sellers. Recommend capping ordinary resale at the lowest permitted purchase price per item or bundle, including rounding, even for initial gear. That reduces high buy-back settings, so get explicit approval or launch with trade goods only on the sell side and defer equipment trading until resolved. No discounts on bundles below their resale total. Preserve gem and art values at discovery. Selling, spending or dropping a find never erases its ledger entry. Replaying a paid ending cannot replenish a one-time award. Preserve [settlement and defeat](rules/characters.md) and [ADR 0005](adr/0005-start-afresh-on-5e-and-suspend-compatibility.md) for any future format change.

## What a career can buy

The **72 of 80** surviving baseline characters could all cover [Cinder Mint's grain](acceptance/cinder-mint.md) from their own purses on arrival. None arrived at [The Drowned Meadows](acceptance/hollow-moon.md) with 1,000 gp in cash. **All 72 had enough after selling carried trade goods** at the cottage (1,352.89–1,570.69 gp including cash, before any local finds). A sell preview would help even without town.

Example: Fighter, seed 0, entered the Mint with 635.29 gp, left with 770.29 and carried 660 in valuables. That gives 1,430.29. Reserving 150 for grain still leaves 280.29 after relocation. Even the lowest baseline total covers both on this arithmetic. This is a budget check holding receipts fixed. The harness left with pay and took the moon. It never signed for grain or hired carriers. Different story choices can forfeit income, especially the Lodge payment. The Mint requires 150 at entry **and** at signing. The Well can use current proceeds before hiring. Neither can spend a later departure reward. The earlier 1,040 gp funded playtest demonstrated the 40 gp remainder, not career earnings.

### Entry purse in gp

Counts and rounded means among entrants, after any town transactions. Columns follow browser order. Attrition changes the population.

| Policy | Bramblecote | Delve | Weirgate | Lodge | Mint | Well |
|---|---:|---:|---:|---:|---:|---:|
| Current baseline | 80 × 0 | 79 × 49 | 75 × 154 | 72 × 335 | 72 × 645 | 72 × 780 |
| Saver | 80 × 0 | 79 × 66 | 75 × 183 | 72 × 632 | 72 × 1,002 | 72 × 1,462 |
| Explorer | 80 × 0 | 18 × 86 | 8 × 245 | 1 × 1,090 | 1 × 2,111 | 1 × 2,571 |
| Cautious buyer | 80 × 0 | 79 × 61 | 75 × 173 | 72 × 617 | 72 × 982 | 72 × 1,437 |
| Upgrader | 80 × 0 | 79 × 40 | 75 × 157 | 72 × 606 | 72 × 976 | 72 × 1,436 |

All 79 savers reaching the second adventure could afford the 26 gp bundle after one expedition. For the 50 gp shirt, 55 first had the money after one and 22 more after two. For passage at 75 gp those counts were 44 and 33. Only after two did anyone have 100 gp (75 characters). Half the 72 late savers had 1,000 after four and the rest after five. These are price thresholds before the next outing, independent of training or load. Exhaustive exploration lost 62 characters in Bramblecote, 10 in the Delve and 7 at the Weirgate. One rich Rogue is weak evidence for the returns from exploring.

### Reproduce the comparison

From the repository root with Node 24 and dependencies installed, in PowerShell 7:

```powershell
npm.cmd run build && node scripts/town-study.mjs > town-study.jsonl
```

Expect 44 JSON lines of 20 careers each. The [study](../scripts/town-study.mjs) uses the shipped runtime and settlement in memory, independent of the [balance gate](rules/balance-gate.md). It does not read personal settings or write a library. No new game behaviour or gate threshold. Each line identifies the class, scenario and policy. Each run lists its seed, modules, outcomes, endings and amounts in copper. Divide by 100 for gp. A defeat has no exit or receipts.

* 880 simulated careers, reusing adventure seeds 0–19 for each cell and the same seed at each step. One level-1 default-kit character per class, 50th percentile of 10,000 rolls with sample seed 134, 0 gp. Default settings except as marked. Visit once at minimum eligible level or higher, settle survivors, apply the career harness's level choices. Defeat ends the career. No retries, funded starts or human participants.
* Baseline uses [cautious](rules/balance-harness.md) with no town. The other four policies sell carried trade goods and spare stowed duplicates before departing, preserving one copy and all equipped items. This deliberately measures unrestricted ordinary buy-back before any proposed cap. No sale after the last outing. Saver buys nothing. Explorer uses direct (all fights), the other three stay cautious (search safe branches, skip optional fights). No dialogue or discretionary merchant trips.
* Buyer spends 5 gp when available on each destination's scouting report. Only the cost is modelled, with no presumed survival benefit. Upgrader buys a shortbow and 20 arrows together when affordable and carryable if lacking a shortbow. The bundle stays stowed for a common comparison across classes. No credit for switching tactics. These are purchasing experiments, not optimised builds or predictions of human behaviour.
* Below, means in gp per **start**, including failed careers. Cash includes settlement coin and fees. Goods are new valuables at held value, including unsold final loot. Resale is duplicate gear only. Used is net in-adventure expenditure (entry + cash − exit), Town is purchases. End is last purse, using entry on defeat (stranded money). Only goods actually liquidated add to this purse. Grain and Move count entrants with enough cash over entrants, before local sales. 0/0 means nobody reached it.

| Class and policy | Fell | Cash | Goods | Resale | Used | Town | End | Grain | Move |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fighter baseline | 0 | 922.5 | 933.8 | 0.0 | 42.0 | 0.0 | 880.5 | 20/20 | 0/20 |
| fighter saver | 0 | 922.5 | 933.8 | 0.0 | 42.0 | 0.0 | 1554.2 | 20/20 | 20/20 |
| fighter explorer | 20 | 13.8 | 5.0 | 0.0 | 0.0 | 0.0 | 18.8 | 0/0 | 0/0 |
| fighter buyer | 0 | 922.5 | 933.8 | 0.0 | 42.0 | 25.0 | 1529.2 | 20/20 | 20/20 |
| fighter upgrader | 0 | 922.5 | 933.8 | 0.0 | 42.0 | 26.0 | 1528.2 | 20/20 | 20/20 |
| rogue baseline | 1 | 880.5 | 920.0 | 0.0 | 40.0 | 0.0 | 840.5 | 19/19 | 0/19 |
| rogue saver | 1 | 880.5 | 920.0 | 2.5 | 40.0 | 0.0 | 1510.5 | 19/19 | 19/19 |
| rogue explorer | 19 | 138.7 | 143.8 | 1.0 | 2.8 | 0.0 | 238.9 | 1/1 | 1/1 |
| rogue buyer | 1 | 880.5 | 920.0 | 2.5 | 40.0 | 24.3 | 1486.3 | 19/19 | 19/19 |
| rogue upgrader | 1 | 880.5 | 920.0 | 2.5 | 40.0 | 26.0 | 1484.5 | 19/19 | 19/19 |
| cleric baseline | 2 | 846.0 | 855.8 | 0.0 | 37.9 | 0.0 | 808.1 | 18/18 | 0/18 |
| cleric saver | 2 | 846.0 | 855.8 | 2.5 | 37.9 | 0.0 | 1433.8 | 18/18 | 18/18 |
| cleric explorer | 20 | 3.3 | 1.3 | 0.0 | 0.0 | 0.0 | 4.5 | 0/0 | 0/0 |
| cleric buyer | 2 | 846.0 | 855.8 | 2.5 | 37.9 | 23.3 | 1410.6 | 18/18 | 18/18 |
| cleric upgrader | 2 | 846.0 | 855.8 | 2.5 | 37.9 | 26.0 | 1407.8 | 18/18 | 18/18 |
| wizard baseline | 5 | 720.5 | 710.5 | 0.0 | 31.6 | 0.0 | 688.9 | 15/15 | 0/15 |
| wizard saver | 5 | 720.5 | 710.5 | 0.0 | 31.6 | 0.0 | 1179.4 | 15/15 | 15/15 |
| wizard explorer | 20 | 2.3 | 0.0 | 0.0 | 0.0 | 0.0 | 2.3 | 0/0 | 0/0 |
| wizard buyer | 5 | 720.5 | 710.5 | 0.0 | 31.6 | 20.0 | 1159.4 | 15/15 | 15/15 |
| wizard upgrader | 5 | 720.5 | 710.5 | 0.0 | 31.6 | 24.7 | 1154.7 | 15/15 | 15/15 |

### Sensitivity

One setting changed per row, 80 upgrader starts each. Bundles counts completed purchases. Poor and rich scale finds to 50% and 150%. Cheap and dear multiply shop prices by 0.5 and 2. Low and high set buy-back to 25% and 100%.

| Case | Fell | Cash | Goods | Resale | Used | Town | End | Grain | Move | Bundles |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| default | 8 | 842.4 | 855.0 | 1.3 | 37.9 | 25.7 | 1393.8 | 72/72 | 72/72 | 79 |
| poor | 8 | 634.9 | 427.5 | 1.3 | 37.9 | 25.0 | 880.2 | 72/72 | 0/72 | 77 |
| rich | 8 | 1049.8 | 1282.5 | 1.3 | 37.9 | 25.7 | 1908.1 | 72/72 | 72/72 | 79 |
| cheap | 8 | 842.4 | 855.0 | 1.3 | 37.9 | 12.8 | 1406.7 | 72/72 | 72/72 | 79 |
| dear | 8 | 842.4 | 855.0 | 1.3 | 37.9 | 50.0 | 1369.4 | 72/72 | 72/72 | 77 |
| low | 8 | 842.4 | 855.0 | 0.6 | 37.9 | 25.7 | 1393.2 | 72/72 | 72/72 | 79 |
| high | 8 | 842.4 | 855.0 | 2.5 | 37.9 | 25.7 | 1395.1 | 72/72 | 72/72 | 79 |

At half treasure the 72 arrivals had 816.94–930.84 gp. They would need local sales, finds or another sacrifice. Doubling shop prices delayed purchases and left two more characters without a bundle before defeat. Altering buy-back alone moved mean end cash by under 2 gp across the extremes. These results assume fixed settings within each run and no deliberate arbitrage.

**Decisions for the owner.** Prioritise a visible sale quote and optional common stock, resolve the resale ceiling before enabling equipment trades, then prototype the guild crossing with a free favour. Keep the story prices, starting funds and free rest unchanged. Defer any implementation tickets until those choices are agreed.
