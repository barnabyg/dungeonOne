# What preparation buys · #794

[Career walkthrough](level-five-career.md) · [Method and policies](../rules/balance-harness.md#preparation-comparisons-757) · [Pilot](iron-maw-balance.md) · [Independent gate](../rules/balance-gate.md)

**Spoilers throughout.** These are offline runtime trials. For a blind start
use the walkthrough above and stop at its warning.

- A direct shopper can finish with every class, keep the trophies and skip
  the island. From 200 Gold starters, **130 Fighters, 103 Rogues, 55 Clerics
  and 101 Wizards** won the Furnace. With starting gear alone it was 46,
  78, 4 and 15. The Cleric's biggest direct loss comes early, 87 of 177
  shoppers at the Maw. Later armour and spells cannot recover those deaths.
- **Keep both blades in the Maw.** Spending the Rogue's 50 gp on a reserve
  potion instead of the bow bundle raised Furnace completions to **147**.
  Most of the difference comes from tactics. Counting purchased items
  alone would give the wrong advice.
- **Choose the risks.** Full exploration bought the Fighter plate and a
  magic weapon. Just eight arrived to use them. No full-route caster
  even entered the Furnace. Selective exploration brought additional
  supplies to both casters and a magic longsword to the Fighter.
  The extra supplies mostly stayed unused.

## What was held constant

One fresh fifth-percentile sheet per class, default kit and Protector
unless specified. Each itinerary starts anew. These are in-memory
careers, using real play, settlement, owed choices and market quotes.
See [browser handoffs](level-five-career.md) for disk and restart checks.
A keeps starting gear, leaves optional supplies unused and spends nothing.
B takes the marked route and shops. C takes the documented risks and
adds a basic potion if missing and affordable. B and C sell spare
valuables from the last trip, keeping its featured trophy.
[Purchase order, fallbacks and use](../rules/balance-harness.md#campaign-handoffs-785)
are unchanged in the baseline.

Use seeds 0–199 both for starters and for trials. In careers reuse the
starter seed on every trip. This correlates outcomes across expeditions
and differs from browser sessions. Seeded checks throughout, Gold
cautious with spend-early casting and shortcuts for A/B, then avoid-optional
with conserve including the Lantern opener. C's waypoints still require
its side fights. Ordinary healing starts below half HP in Gold and below
a quarter elsewhere, with class priorities, rests and Last Stand.
No discretionary flight, dialogue or room attacks. Missing a secret or a
failed check can change later rolls. A stronger load on arrival does
not make detours safe.

## Careers

Every cell gives **departure victories / arrivals**. Divide its numerator
by 200 for success per original starter. A dash means nobody arrived.
Every default victory coincided with winning the guardian fight. No escapes or
progression stalls on these itineraries. The comparison counts `keeper-watch`
as the Lantern guardian even when the Lantern opens the career. The
JSON records each win in `guardianWin` and totals them in `guardianWins`.
Direct deaths are the difference in each A and B cell, in throne, gaol,
altar, trencher, watch, keeper, cabin or den according to adventure.
C deaths are split by location. A death on the main path can still be a
consequence of an earlier detour.

### Gold through the Furnace

| Class | Trip | A | B | C | Deaths on C detours | C on direct path |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | Gold | 152/200 | 173/200 | 59/200 | barracks 37, tomb 25, pillars 25, shrine 29, cart-tracks 8 | throne 17 |
| Fighter | Maw | 98/152 | 146/173 | 36/59 | — | gaol 23 |
| Fighter | Cathedral | 56/98 | 134/146 | 19/36 | loft 11, font 1 | altar 5 |
| Fighter | Banquet | 49/56 | 133/134 | 8/19 | cleaver 11 | — |
| Fighter | Furnace | 46/49 | 130/133 | 6/8 | span 1 | watch 1 |
| Rogue | Gold | 162/200 | 193/200 | 103/200 | barracks 18, shrine 17, tomb 18, pillars 23, cart-tracks 10, nest 1 | throne 10 |
| Rogue | Maw | 113/162 | 114/193 | 49/103 | rack 3 | gaol 51 |
| Rogue | Cathedral | 83/113 | 103/114 | 32/49 | loft 10 | altar 7 |
| Rogue | Banquet | 81/83 | 103/103 | 19/32 | cleaver 10 | trencher 3 |
| Rogue | Furnace | 78/81 | 103/103 | 14/19 | span 2 | watch 3 |
| Cleric | Gold | 148/200 | 177/200 | 4/200 | tomb 27, barracks 77, pillars 37, shrine 28, cart-tracks 22, nest 2 | throne 3 |
| Cleric | Maw | 54/148 | 90/177 | 1/4 | rack 1 | gaol 2 |
| Cleric | Cathedral | 25/54 | 63/90 | 0/1 | — | altar 1 |
| Cleric | Banquet | 13/25 | 59/63 | — | — | — |
| Cleric | Furnace | 4/13 | 55/59 | — | — | — |
| Wizard | Gold | 150/200 | 175/200 | 10/200 | shrine 44, barracks 81, tomb 20, cart-tracks 12, pillars 22, nest 4 | throne 7 |
| Wizard | Maw | 47/150 | 139/175 | 5/10 | — | gaol 5 |
| Wizard | Cathedral | 35/47 | 115/139 | 3/5 | font 2 | — |
| Wizard | Banquet | 24/35 | 106/115 | 0/3 | cleaver 2, kennel 1 | — |
| Wizard | Furnace | 15/24 | 101/106 | — | — | — |

### Alternative opening

| Class | Trip | A | B | C | Deaths on C detours | C on direct path |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | Lantern | 157/200 | 174/200 | 141/200 | stores 22 | keeper 37 |
| Fighter | Maw | 107/157 | 147/174 | 76/141 | rack 3 | gaol 62 |
| Fighter | Cathedral | 63/107 | 135/147 | 39/76 | loft 19, font 3 | altar 15 |
| Fighter | Banquet | 52/63 | 133/135 | 14/39 | cleaver 24 | trencher 1 |
| Fighter | Furnace | 49/52 | 131/133 | 11/14 | span 1 | watch 2 |
| Rogue | Lantern | 185/200 | 187/200 | 170/200 | stores 23 | keeper 7 |
| Rogue | Maw | 128/185 | 114/187 | 78/170 | rack 6, scout 1 | gaol 85 |
| Rogue | Cathedral | 95/128 | 104/114 | 53/78 | loft 11, font 2 | altar 12 |
| Rogue | Banquet | 93/95 | 104/104 | 31/53 | cleaver 16, kennel 2 | trencher 4 |
| Rogue | Furnace | 90/93 | 104/104 | 29/31 | span 2 | — |
| Cleric | Lantern | 117/200 | 145/200 | 93/200 | stores 69 | keeper 38 |
| Cleric | Maw | 44/117 | 71/145 | 20/93 | rack 6 | gaol 67 |
| Cleric | Cathedral | 21/44 | 51/71 | 4/20 | loft 9, cache 1, font 1 | altar 5 |
| Cleric | Banquet | 10/21 | 47/51 | 0/4 | cleaver 4 | — |
| Cleric | Furnace | 4/10 | 46/47 | — | — | — |
| Wizard | Lantern | 151/200 | 170/200 | 122/200 | stores 33 | keeper 45 |
| Wizard | Maw | 50/151 | 137/170 | 38/122 | rack 8 | gaol 76 |
| Wizard | Cathedral | 39/50 | 115/137 | 12/38 | font 8, cache 1, loft 7 | altar 10 |
| Wizard | Banquet | 28/39 | 105/115 | 0/12 | cleaver 11, kennel 1 | — |
| Wizard | Furnace | 17/28 | 100/105 | — | — | — |

The Lantern gives the same direct 50 gp while keeping the lens. Its
thorough route is easier to survive than Gold's. Neither opener rescues
the full-route casters at the Banquet. All four remaining Lantern Clerics
died at the cleaver and eleven of twelve Wizards there, one in the kennel.

### Combining the openers or adding the island

Use the free repaired charter. The harness assumes access and applies no
fare. See the [actual boarding checks](golden-eel.md) for paying 75 gp
and retaining the right. The island carries no objective XP award.
After Maw the Eel arrivals are already three, so there are **no**
matched arrivals at its advertised level two. Use the before-Maw trials
for level-two equipment. After either opener a visit to the other opener
is at two. That extra trip cannot be treated as another fresh start.

The island columns show **A / B / C** wins out of arrivals, with
deaths at the cabin except those in Stores. The last column gives B
victories at the Cathedral per 200 original starters, including every
earlier loss.

| Order | Class | A | B | C | C deaths in Stores | B Cathedral wins |
| --- | --- | --- | --- | --- | --- | --- |
| Gold then Eel | Fighter | 149/152 | 172/173 | 50/59 | 2 | 134 |
| Gold then Eel | Rogue | 156/162 | 172/193 | 63/103 | 15 | 94 |
| Gold then Eel | Cleric | 111/148 | 146/177 | 3/4 | 0 | 50 |
| Gold then Eel | Wizard | 137/150 | 169/175 | 3/10 | 0 | 113 |
| Gold then Maw then Eel | Fighter | 98/98 | 146/146 | 36/36 | 0 | 134 |
| Gold then Maw then Eel | Rogue | 112/113 | 114/114 | 49/49 | 0 | 103 |
| Gold then Maw then Eel | Cleric | 52/54 | 85/90 | 1/1 | 0 | 60 |
| Gold then Maw then Eel | Wizard | 46/47 | 139/139 | 5/5 | 0 | 115 |
| Lantern then Eel | Fighter | 156/157 | 174/174 | 115/141 | 6 | 135 |
| Lantern then Eel | Rogue | 178/185 | 168/187 | 102/170 | 25 | 95 |
| Lantern then Eel | Cleric | 94/117 | 125/145 | 51/93 | 9 | 45 |
| Lantern then Eel | Wizard | 136/151 | 164/170 | 81/122 | 7 | 113 |
| Lantern then Maw then Eel | Fighter | 107/107 | 147/147 | 76/76 | 0 | 135 |
| Lantern then Maw then Eel | Rogue | 127/128 | 114/114 | 77/78 | 0 | 104 |
| Lantern then Maw then Eel | Cleric | 43/44 | 68/71 | 20/20 | 0 | 52 |
| Lantern then Maw then Eel | Wizard | 50/50 | 137/137 | 37/38 | 0 | 115 |

For B in Fighter, Rogue, Cleric, Wizard order, Gold then Lantern yielded
173/188/173/175 second wins and 134/103/64/115 Cathedral wins. Lantern
then Gold gave 172/180/141/168 second wins and 133/99/52/114 Cathedral
wins. Repeating the level-one step is unnecessary. The level-two Eel
costs the bow Rogue 15 net wins on matched gear. Saving it for later
eliminated B Rogue deaths there. It still cost five Gold Clerics out of
90 even at three. The direct 50 gp and optional 25 gp brooch are
rewards for choosing the island, never assumed in the other itineraries.

### Same level-five arrivals, both orders

Start with the same Gold → Maw → Cathedral → Banquet careers before
each choice. First play Menagerie then Furnace. The last four rows give
the Menagerie results for the reverse order, following the Furnace
wins above. No second-opener or island purchases enter these comparisons.

| Class | Trip | A | B | C | Deaths on C detours | C on direct path |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | Menagerie | 48/49 | 133/133 | 7/8 | reed 1 | — |
| Fighter | Furnace | 45/48 | 132/133 | 5/7 | span 1 | watch 1 |
| Rogue | Menagerie | 81/81 | 102/103 | 11/19 | reed 7 | den 1 |
| Rogue | Furnace | 78/81 | 102/102 | 9/11 | — | watch 2 |
| Cleric | Menagerie | 10/13 | 58/59 | — | — | — |
| Cleric | Furnace | 3/10 | 54/58 | — | — | — |
| Wizard | Menagerie | 21/24 | 105/106 | — | — | — |
| Wizard | Furnace | 14/21 | 100/105 | — | — | — |
| Fighter | Menagerie | 45/46 | 130/130 | 5/6 | reed 1 | — |
| Rogue | Menagerie | 78/78 | 102/103 | 11/14 | reed 3 | — |
| Cleric | Menagerie | 3/4 | 54/55 | — | — | — |
| Wizard | Menagerie | 14/15 | 100/101 | — | — | — |

Both direct returns bring 450 gp plus 200 for selling the two smaller
stones. Keep the hilt or sapphire. All 133 B Fighters returning from
Menagerie and all 130 from Furnace paid 1,500 for plate, equipped it
and had 90 left. B Rogues could bank 1,604 gp. Two replaced Greater
Healing after Menagerie. Clerics and Wizards replaced their 200 gp
scrolls and banked 1,150 and 1,175 gp. Neither finale requires the other.

The Menagerie has a ceiling for the Fighter. With direct tactics
the matched level-five starting kit wins 199/200 even before shopping.
A/B adds one victory, 5.97 HP and a potion on shared wins. The C pack
does not add another victory. The threat still matters to lower levels
and to the casters. On the full C route **17 of 19 Rogues** entered
over capacity after cashing in treasure. Even the lightest carried
89.48 of 90 lb. None equipped the 13 lb magic armour. The
[carrying rule](../rules/gear.md) permits an overweight sheet and
blocks further pickups. Leave spare weapons and armour behind if you
want the coat.

## Matched equipment

For each comparison use only original seeds where **both** careers reached
that level. Missing starters = 200 minus distinct matches. Reuse actual
loads in seed order across 200 trial seeds. Both sides get the same
legal rested sheet, level choices, cash, direct tactics and use of new
finds. Thus A in this table can drink local potions. It differs from A
in the careers. Only earlier gear and supplies vary. At one there is no
prior gear, so both comparisons gave 0 gains and 0 reversals in every
opening control.

Read **matches · gains/reversals · percentage points · shared wins**.
A gain wins only on the right. Each net win adds 0.5 points. The two
shared changes columns give mean **HP left / slots left / Second Winds used /
potions drunk / town potions left** on shared wins, right minus left,
before the return rest. Upper levels marked * use the lower level's
matched loads on higher-level sheets. Nobody arrived matched at the upper
level. No extra purchases. A dash means no pairs available even at the
minimum. The 200 trials can describe a single load, especially for casters.

| Class | Trip | Level | A→B | Shared changes | B→C | Shared changes |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | Maw | 2 | 151 · 14/6 · 4 · 154 | 0.38 / 0 / -0.12 / -0.02 / 0 | 54 · 0/0 · 0 · 168 | -0.05 / 0 / 0 / 0.01 / 0.99 |
| Fighter | Cathedral | 3 | 94 · 40/7 · 16.5 · 145 | 3.1 / 0 / -0.25 / -0.23 / 0 | 32 · 0/0 · 0 · 185 | 0 / 0 / 0 / 0 / 1 |
| Fighter | Cathedral | 4* | 94 · 21/6 · 7.5 · 169 | 4.62 / 0 / -0.3 / -0.12 / 0 | 32 · 0/0 · 0 · 190 | 0 / 0 / 0 / 0 / 1 |
| Fighter | Banquet | 4 | 52 · 19/1 · 9 · 178 | 6.3 / 0 / -0.34 / -0.07 / 0 | 15 · 3/1 · 1 · 196 | 1.86 / 0 / -0.04 / -0.02 / 1 |
| Fighter | Banquet | 5* | 52 · 0/0 · 0 · 200 | 3.37 / 0 / -0.01 / 0 / 0 | 15 · 0/0 · 0 · 200 | 0.54 / 0 / 0 / 0 / 1 |
| Fighter | Furnace | 5 | 46 · 16/3 · 6.5 · 180 | 6.83 / 0 / -0.83 / -0.12 / 1 | 5 · 4/0 · 2 · 196 | 2.96 / 0 / -0.1 / -0.01 / 0 |
| Rogue | Maw | 2 | 159 · 14/64 · -25 · 104 | -2.23 / 0 / 0 / 0.54 / 0 | 102 · 0/0 · 0 · 118 | 0 / 0 / 0 / 0 / 0 |
| Rogue | Cathedral | 3 | 80 · 8/1 · 3.5 · 169 | -0.1 / 0 / 0 / -0.05 / 0 | 32 · 0/0 · 0 · 177 | -0.06 / 0 / 0 / 0.01 / 0.99 |
| Rogue | Cathedral | 4* | 80 · 3/0 · 1.5 · 194 | 0.76 / 0 / 0 / -0.02 / 0 | 32 · 0/0 · 0 · 197 | -0.08 / 0 / 0 / 0.01 / 0.99 |
| Rogue | Banquet | 4 | 60 · 3/0 · 1.5 · 195 | 0.31 / 0 / 0 / -0.02 / 0.99 | 18 · 0/0 · 0 · 198 | 0.47 / 0 / 0 / -0.03 / 1.01 |
| Rogue | Banquet | 5* | 60 · 0/0 · 0 · 200 | 0.77 / 0 / 0 / 0 / 1 | 18 · 0/0 · 0 · 200 | 0.33 / 0 / 0 / 0 / 1 |
| Rogue | Furnace | 5 | 59 · 1/0 · 0.5 · 199 | 1.26 / 0 / 0 / -0.07 / 1 | 9 · 0/0 · 0 · 200 | 0.46 / 0 / 0 / -0.01 / 0.43 |
| Cleric | Maw | 2 | 147 · 30/31 · -0.5 · 69 | 0.68 / 0.35 / 0 / -0.04 / 0 | 3 · 0/0 · 0 · 99 | 0 / 0 / 0 / 0 / 0 |
| Cleric | Cathedral | 3 | 42 · 38/21 · 8.5 · 94 | 0.84 / 0.32 / 0 / 0.07 / 0 | 1 · 45/31 · 7 · 104 | 0.34 / 0.13 / 0 / -0.02 / 1 |
| Cleric | Cathedral | 4* | 42 · 29/19 · 5 · 130 | 1.3 / 0.29 / 0 / -0.12 / 0 | 1 · 26/24 · 1 · 138 | 0.22 / 0.17 / 0 / 0.06 / 1 |
| Cleric | Banquet | 4 | 20 · 92/7 · 42.5 · 84 | 4.71 / 0.96 / 0 / -0.25 / 0 | — | — |
| Cleric | Banquet | 5* | 20 · 22/6 · 8 · 172 | 7.68 / 0.2 / 0 / -0.11 / 0 | — | — |
| Cleric | Furnace | 5 | 9 · 91/14 · 38.5 · 83 | 0.19 / 3.01 / 0 / -0.24 / 0 | — | — |
| Wizard | Maw | 2 | 148 · 80/18 · 31 · 77 | 0.48 / 0.53 / 0 / -0.49 / 0 | 9 · 0/0 · 0 · 157 | 0 / 0 / 0 / 0 / 0 |
| Wizard | Cathedral | 3 | 39 · 28/27 · 0.5 · 137 | 0.71 / 0 / 0 / -0.09 / 0 | 4 · 1/1 · 0 · 164 | -0.04 / -0.01 / 0 / 0.01 / 0.99 |
| Wizard | Cathedral | 4* | 39 · 15/12 · 1.5 · 166 | 1.33 / -0.06 / 0 / -0.11 / 0 | 4 · 0/0 · 0 · 181 | 0 / 0 / 0 / 0 / 1 |
| Wizard | Banquet | 4 | 25 · 41/11 · 15 · 143 | 2.79 / 1.17 / 0 / -0.41 / 0 | 2 · 2/0 · 1 · 184 | -0.21 / 0 / 0 / 0.03 / 0.97 |
| Wizard | Banquet | 5* | 25 · 7/3 · 2 · 190 | 2.19 / 0.37 / 0 / -0.12 / 0 | 2 · 0/0 · 0 · 197 | 0 / 0 / 0 / 0 / 1 |
| Wizard | Furnace | 5 | 15 · 39/6 · 16.5 · 151 | 0.08 / 2.05 / 0 / -0.41 / 0 | — | — |
| Fighter | Eel | 2 | 151 · 4/0 · 2 · 195 | 0.26 / 0 / -0.04 / 0 / 0 | 54 · 0/0 · 0 · 199 | -0.03 / 0 / 0 / 0.01 / 0.99 |
| Rogue | Eel | 2 | 159 · 5/20 · -7.5 · 170 | -1.39 / 0 / 0 / 0 / 0 | 102 · 0/0 · 0 · 175 | 0 / 0 / 0 / 0 / 0 |
| Cleric | Eel | 2 | 147 · 27/9 · 9 · 140 | 0.94 / 0.29 / 0 / 0 / 0 | 3 · 0/0 · 0 · 167 | 0 / 0 / 0 / 0 / 0 |
| Wizard | Eel | 2 | 148 · 27/5 · 11 · 165 | 1.7 / 0.44 / 0 / 0 / 0 | 9 · 0/0 · 0 · 192 | 0 / 0 / 0 / 0 / 0 |
| Fighter | Menagerie | 5 | 46 · 1/0 · 0.5 · 199 | 5.97 / 0 / -0.11 / 0 / 1 | 5 · 0/0 · 0 · 200 | 1.68 / 0 / 0.02 / 0 / 0 |
| Rogue | Menagerie | 5 | 59 · 4/2 · 1 · 194 | -0.16 / 0 / 0 / 0.03 / 0.97 | 9 · 2/0 · 1 · 198 | 0.84 / 0 / 0 / -0.01 / 0.44 |
| Cleric | Menagerie | 5 | 9 · 65/5 · 30 · 126 | 6.33 / 1.45 / 0 / 0 / 0 | — | — |
| Wizard | Menagerie | 5 | 15 · 29/3 · 13 · 168 | 3.84 / 1.98 / 0 / 0 / 0 | — | — |

For the second finale only, after shopping with the first finale’s proceeds, the same measures give the following results.

| Class | Trip | Level | A→B | Shared changes | B→C | Shared changes |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | Furnace | 5 | 45 · 16/0 · 8 · 183 | 9.92 / 0 / -0.92 / -0.14 / 1 | 4 · 1/0 · 0.5 · 199 | -0.27 / 0 / -0.03 / 0.01 / 0 |
| Rogue | Furnace | 5 | 59 · 1/0 · 0.5 · 199 | 1.26 / 0 / 0 / -0.07 / 1 | 5 · 0/0 · 0 · 200 | 0.46 / 0 / 0 / -0.01 / 0.6 |
| Cleric | Furnace | 5 | 8 · 91/14 · 38.5 · 83 | 0.19 / 3.01 / 0 / -0.24 / 0 | — | — |
| Wizard | Furnace | 5 | 14 · 39/6 · 16.5 · 151 | 0.08 / 2.05 / 0 / -0.41 / 0 | — | — |
| Fighter | Menagerie | 5 | 43 · 1/0 · 0.5 · 199 | 8 / 0 / -0.11 / 0 / 1 | 4 · 0/0 · 0 · 200 | -0.34 / 0 / 0.02 / 0 / 0 |
| Rogue | Menagerie | 5 | 59 · 4/2 · 1 · 194 | -0.16 / 0 / 0 / 0.03 / 0.97 | 5 · 2/0 · 1 · 198 | 0.8 / 0 / 0 / -0.02 / 0.62 |
| Cleric | Menagerie | 5 | 3 · 65/5 · 30 · 126 | 6.33 / 1.45 / 0 / 0 / 0 | — | — |
| Wizard | Menagerie | 5 | 9 · 29/3 · 13 · 168 | 3.84 / 1.98 / 0 / 0 / 0 | — | — |

The Eel row uses Gold → Eel. Both finales here start directly after the
same four victories. C starts with nothing extra before the openers.
After Gold only the mace Fighter can afford a second purchase. The
Rogue is 1 gp short and the casters bank 25 gp. By the Cathedral
three classes have a spare healing potion. The one matched Cleric can
add a Guiding Bolt scroll. Reusing one arrival cannot establish a general
explorer effect.

### What changed with level

Compare the direct route one level below minimum → minimum, starting
kit with identical shared choices and the same new-find policy as B,
independent of arrivals. Each row is 200 pairs. Same resource order as
above. The level change bundles HP, abilities and legal new choices.

| Class | Trip | Victories | Gain/loss | pp | Both | Shared changes |
| --- | --- | --- | --- | --- | --- | --- |
| Fighter | Maw | 74 → 160 | 97/11 | 43 | 63 | 3.3 / 0 / -0.29 / -0.49 / 0 |
| Fighter | Cathedral | 123 → 152 | 54/25 | 14.5 | 98 | 3.34 / 0 / -0.1 / -0.1 / 0 |
| Fighter | Banquet | 138 → 179 | 49/8 | 20.5 | 130 | 5.08 / 0 / -0.46 / -0.18 / 0 |
| Fighter | Furnace | 59 → 183 | 126/2 | 62 | 57 | 2.74 / 0 / -1.14 / -0.84 / 0 |
| Rogue | Maw | 116 → 168 | 67/15 | 26 | 101 | 4.15 / 0 / 0 / -0.36 / 0 |
| Rogue | Cathedral | 160 → 170 | 27/17 | 5 | 143 | 3.8 / 0 / 0 / -0.24 / 0 |
| Rogue | Banquet | 178 → 195 | 19/2 | 8.5 | 176 | 5.35 / 0 / 0 / -0.16 / 0 |
| Rogue | Furnace | 153 → 199 | 46/0 | 23 | 153 | 6.71 / 0 / 0 / -0.75 / 0 |
| Cleric | Maw | 37 → 100 | 75/12 | 31.5 | 25 | 2.6 / 1.12 / 0 / -0.68 / 0 |
| Cleric | Cathedral | 87 → 115 | 46/18 | 14 | 69 | 4.25 / 2.99 / 0 / -0.16 / 0 |
| Cleric | Banquet | 58 → 91 | 65/32 | 16.5 | 26 | 1.23 / 1.54 / 0 / -0.31 / 0 |
| Cleric | Furnace | 29 → 97 | 72/4 | 34 | 25 | 4.8 / 1.76 / 0 / -0.12 / 0 |
| Wizard | Maw | 46 → 95 | 61/12 | 24.5 | 34 | 3.65 / 0.5 / 0 / -0.15 / 0 |
| Wizard | Cathedral | 107 → 164 | 65/8 | 28.5 | 99 | 3.56 / 2.94 / 0 / -0.29 / 0 |
| Wizard | Banquet | 137 → 154 | 36/19 | 8.5 | 118 | 2.25 / 0.97 / 0 / -0.18 / 0 |
| Wizard | Furnace | 56 → 157 | 108/7 | 50.5 | 49 | 1.59 / 2.18 / 0 / -0.29 / 0 |
| Fighter | Eel | 139 → 195 | 59/3 | 28 | 136 | 6.67 / 0 / -0.12 / 0 / 0 |
| Rogue | Eel | 167 → 190 | 24/1 | 11.5 | 166 | 5.34 / 0 / 0 / 0 / 0 |
| Cleric | Eel | 73 → 149 | 83/7 | 38 | 66 | 3.89 / 1.38 / 0 / 0 / 0 |
| Wizard | Eel | 107 → 170 | 66/3 | 31.5 | 104 | 4.94 / 0.8 / 0 / 0 / 0 |
| Fighter | Menagerie | 124 → 199 | 75/0 | 37.5 | 124 | 10.98 / 0 / -0.65 / 0 / 0 |
| Rogue | Menagerie | 149 → 196 | 47/0 | 23.5 | 149 | 7.69 / 0 / 0 / 0 / 0 |
| Cleric | Menagerie | 38 → 131 | 102/9 | 46.5 | 29 | 1.79 / 2.55 / 0 / 0 / 0 |
| Wizard | Menagerie | 79 → 171 | 101/9 | 46 | 70 | 3.24 / 2.9 / 0 / 0 / 0 |

- Max HP by level was 11/18/25/32/39 Fighter, 9/15/21/27/33 Rogue
  and Cleric, 7/12/17/22/27 Wizard. Both casters went from 2 slots to
  3, then 4+2, 4+3 and 4+3+2. More slots remaining may reflect the
  larger pool. These are counts across slot levels.
- The level-two Fighter used Action Surge once per Maw trial. At three
  the Champion adds Improved Critical. At five Extra Attack coincides
  with 124 net extra Furnace victories. The Rogue gains Cunning Action,
  then Steady Aim, then Cunning Strike and Uncanny Dodge at five.
  The level-three Rogue's 27 gains and 17 reversals at the Cathedral
  are a modest difference even with 6 more maximum HP.
- The level-two Cleric used Channel Divinity 0.99 times per Maw trial.
  At three Life Domain adds healing options. The Wizard gains Potent
  Cantrip. All four have the level-four ability improvement. No isolated
  win effect is attributed to passive abilities or to unused options
  such as Memorize Spell.

## What the money and equipment did

These are B receipts and events from the Gold career. Order within a
cell is **Fighter, Rogue, Cleric, Wizard**. The first column is the purse
before sales, in gp. The last purse includes everything paid for in town.
All sales voluntary. No sale of the crown, cap, clapper or bowl.

| Entering | Before | Sold | Bought | Remaining |
| --- | --- | --- | --- | --- |
| Maw | 15 each | Turquoise 10 + horn 25 | Shield 10, bow bundle 26, Cure Wounds 50, Magic Missile 50 | 40, 24, 0, 0 |
| Cathedral | 115, 99, 75, 75 | None | Chain mail 75, studded leather 45, chain mail 75, Magic Missile 50 | 40, 54, 0, 25 |
| Banquet | 390, 404, 350, 375 | Amber 100 | Save, Greater Healing 200, Spiritual Weapon 200, Scorching Ray 200 | 490, 304, 250, 275 |
| First finale | 890, 704, 650, 675 | Seahorse 250 | Greater Healing 200, save, Spirit Guardians 200, Lightning Bolt 200 | 940, 954, 700, 725 |

- **Fighter.** 173 shields equipped in the Maw and 146 chain mail
  upgrades in the Cathedral. AC 14 then 19. B continues with a mace,
  saving for plate (1,500 gp) but buying a fallback for the finale.
  The Greater Healing potion was still in reserve at the end of every
  B Furnace run. C seed 4 brought 1,370 gp home from the Banquet,
  sold garnet and seahorse for 350, bought plate and healing and
  entered with 170 gp, 189.9 of 270 lb carried. Equipping plate made
  AC 21. All eight C arrivals did this upgrade and together made 156
  attacks with the Cathedral's +1 Shortsword. With just five matching
  origins, four net wins are evidence for those loads only.
- **Rogue.** 693 bow shots across 193 Maw entrants, then 114 changes
  to studded leather (AC 15) and back to shortsword and dagger.
  B seed 0 entered the Furnace with 16 arrows, bow stowed. Further
  shopping buys a reserve at four and replaces it only if spent.
  The full-route +1 Shortsword made 218 strikes in the Banquet
  and 172 in the Furnace. On the matched direct Furnace route both
  sides of B/C already won all 200 trials. The small HP difference
  and reserve are the measured return, against ten deaths at the
  cleaver and three at the trencher in the preceding trip.
- **Cleric.** 154 of 177 read Cure Wounds in the Maw. Seven used a
  carried scroll at the Cathedral. All 90 equipped chain mail for AC 18
  with the Strength shortfall. All 63 read Spiritual Weapon and all
  59 read Spirit Guardians on the next two trips. The Pearl restored
  a slot eight times in the Banquet and twenty in the Furnace. The
  low early win rate is a warning, even with the extra 0.35 slots
  on shared Maw victories.
- **Wizard.** 173 of 175 read Magic Missile in the Maw and 138 of
  139 in the Cathedral. Seed 65 died before using it there. Despite
  near-universal use, 28 matched gains and 27 reversals give little
  reason to insist on a second copy. All 115 used Scorching Ray
  in the Banquet and all 106 used Lightning Bolt in the Furnace.
  Each restored a slot with the Pearl on both trips where available.
  Both casters carried the attuned wand and Pearl into the finale.
  Martials also picked these up but get no credit for casting with them.

### Keeping the blades

Change only the Rogue's level-two purchase to a 50 gp Potion of
Healing when affordable. Use `--rogue-reserve`. Resume normal armour,
dagger and supply priorities at three. Same initial rolls, tactics,
market and routes. Compare actual B wins for **bow → reserve**.

| Opener and kit | Maw arrivals | Maw | Cathedral | Banquet | Furnace |
| --- | --- | --- | --- | --- | --- |
| Gold, both blades | 193 | 114 → 164 | 103 → 148 | 103 → 147 | 103 → 147 |
| Lantern, both blades | 187 | 114 → 160 | 104 → 145 | 104 → 144 | 104 → 144 |
| Gold, shortsword only | 174 | 105 → 129 | 95 → 116 | 95 → 115 | 95 → 115 |

The 193 reserve Rogues made 445 shortsword and 377 dagger attacks
in the Maw. Only three drank town potions there. On the same 159
matched A/B loads, reserve gave 2 gains and 0 reversals against the
starting kit, versus 14 and 64 with the bow. The net change against
starting equipment is +1 point rather than −25. Keep the second
attack. Also see the [opening-shot experiment](iron-maw-balance.md).
The bow comparison remains available for a consistent pilot baseline.

### Alternate kits and orders

Gold itinerary. Each build repeated the full 200 starters and paired
trials per level. Final counts are **per 200**. The last column gives
A/B gains/reversals at minimum for Maw, Cathedral, Banquet, Furnace.

| Build | A | B | C | Pairs won only on B / only on A |
| --- | --- | --- | --- | --- |
| Fighter, two daggers | 48 | 128 | 7 | 0/0, 16/3, 24/1, 33/6 |
| Fighter, club and dagger | 48 | 128 | 10 | 0/0, 16/3, 24/1, 33/6 |
| Rogue, shortsword | 41 | 95 | 5 | 10/36, 30/19, 10/2, 6/0 |
| Cleric, club and shield, Protector | 4 | 55 | 0 | 30/31, 38/21, 92/7, 91/14 |
| Cleric, mace or club with shield, Thaumaturge (each) | 4 | 37 | 0 | 30/31, 57/47, 79/16, 83/17 |
| Wizard, daggers | 15 | 101 | 0 | 80/18, 28/27, 41/11, 39/6 |

With Menagerie first on those same builds in table order, B finished
134, 134, 95, 58, 41 and 105 careers. The matched A/B gains/reversals
were 3/0, 3/0, 10/2, 65/5, 62/8 and 29/3.

Two occupied hands preclude a shield upgrade. The alternate Rogue
bought the missing dagger as well as armour on all 105 Cathedral entries.
The 90 Thaumaturges with each weapon bought Guiding Bolt in place of
untrained chain mail. Fewer survived than Protectors (57 versus 63 at
the Cathedral, 46 versus 59 at the Banquet). Changing order changes
more than shopping, so this alone does not price the armour's effect.

### Selective risks

A separate C itinerary takes Gold's direct cuts, the Maw's full signal,
prisoner and rack detour, then the Cathedral's chain and guarded cache
but skips the font and loft. It visits the tankard and ribs without
the kennel or cleaver. In the Furnace take the press, spill and rack,
skipping the Veteran. In the Menagerie take the booth, rack and Reed Pen. This preserves real deaths and prices and leaves
A/B intact. Each entry below gives C wins/arrivals and all death rooms.

| Class | Trip | Wins / arrivals | Deaths |
| --- | --- | --- | --- |
| Fighter | Maw | 89/173 | gaol 79, rack 5 |
| Fighter | Cathedral | 76/89 | altar 13 |
| Fighter | Banquet | 76/76 | — |
| Fighter | Furnace | 76/76 | — |
| Rogue | Maw | 91/193 | gaol 93, scout 1, rack 8 |
| Rogue | Cathedral | 76/91 | altar 15 |
| Rogue | Banquet | 76/76 | — |
| Rogue | Furnace | 76/76 | — |
| Cleric | Maw | 36/177 | rack 23, gaol 115, bars 1, scout 2 |
| Cleric | Cathedral | 21/36 | altar 13, cache 2 |
| Cleric | Banquet | 17/21 | trencher 4 |
| Cleric | Furnace | 10/17 | watch 7 |
| Wizard | Maw | 54/175 | gaol 107, rack 13, scout 1 |
| Wizard | Cathedral | 35/54 | altar 18, cache 1 |
| Wizard | Banquet | 32/35 | trencher 3 |
| Wizard | Furnace | 23/32 | watch 9 |
| Fighter | Menagerie | 67/76 | reed 9 |
| Rogue | Menagerie | 53/76 | reed 21, den 2 |
| Cleric | Menagerie | 3/17 | reed 14 |
| Wizard | Menagerie | 7/32 | reed 22, den 3 |

The cache offers another 125 gp. Without the loft sword, all 76 Fighters
at the Banquet swapped to the +1 Longsword, making 240 attacks there
and 1,005 in the Furnace. The selective Cleric sold the Maw bracer,
bought chain mail **and** Guiding Bolt and read the scroll on all 36
arrivals. The Wizard mostly had a spare potion. A spare is worth 50 gp
to replace but shows no saving in a fight unless used.

| Class | Trip | Level | B→selective C | Shared changes |
| --- | --- | --- | --- | --- |
| Fighter | Cathedral | 3 | 72 · 0/0 · 0 · 185 | 0 / 0 / 0 / 0 / 1 |
| Fighter | Cathedral | 4* | 72 · 0/0 · 0 · 190 | 0 / 0 / 0 / 0 / 1 |
| Fighter | Banquet | 4 | 52 · 0/0 · 0 · 197 | 0 / 0 / 0 / 0 / 1 |
| Fighter | Banquet | 5* | 52 · 0/0 · 0 · 200 | 0 / 0 / 0 / 0 / 1 |
| Fighter | Furnace | 5 | 52 · 3/0 · 1.5 · 196 | 2.36 / 0 / -0.09 / -0.01 / 1 |
| Rogue | Cathedral | 3 | 60 · 0/0 · 0 · 177 | -0.06 / 0 / 0 / 0.01 / 0.99 |
| Rogue | Cathedral | 4* | 60 · 0/0 · 0 · 197 | -0.08 / 0 / 0 / 0.01 / 0.99 |
| Rogue | Banquet | 4 | 44 · 0/0 · 0 · 198 | -0.03 / 0 / 0 / 0.01 / 0.99 |
| Rogue | Banquet | 5* | 44 · 0/0 · 0 · 200 | 0 / 0 / 0 / 0 / 1 |
| Rogue | Furnace | 5 | 44 · 0/0 · 0 · 200 | 0 / 0 / 0 / 0 / 1 |
| Cleric | Cathedral | 3 | 20 · 43/31 · 6 · 106 | 0.34 / 0.12 / 0 / 0 / 0 |
| Cleric | Cathedral | 4* | 20 · 26/22 · 2 · 138 | 0.36 / 0.14 / 0 / 0.06 / 0 |
| Cleric | Banquet | 4 | 8 · 2/0 · 1 · 173 | 0 / 0 / 0 / 0 / 1 |
| Cleric | Banquet | 5* | 8 · 0/0 · 0 · 195 | 0 / 0 / 0 / 0 / 1 |
| Cleric | Furnace | 5 | 8 · 0/0 · 0 · 174 | 0 / 0 / 0 / 0 / 1 |
| Wizard | Cathedral | 3 | 48 · 1/1 · 0 · 164 | -0.04 / -0.01 / 0 / 0.01 / 0.99 |
| Wizard | Cathedral | 4* | 48 · 0/0 · 0 · 181 | 0 / 0 / 0 / 0 / 1 |
| Wizard | Banquet | 4 | 27 · 2/0 · 1 · 184 | -0.21 / 0 / 0 / 0.03 / 0.97 |
| Wizard | Banquet | 5* | 27 · 0/0 · 0 · 197 | 0 / 0 / 0 / 0 / 1 |
| Wizard | Furnace | 5 | 23 · 0/0 · 0 · 190 | -0.12 / 0 / 0 / 0.02 / 0.98 |
| Fighter | Menagerie | 5 | 52 · 0/0 · 0 · 200 | 1.39 / 0 / 0.01 / 0 / 1 |
| Rogue | Menagerie | 5 | 44 · 2/0 · 1 · 198 | -0.07 / 0 / 0 / 0.01 / 0.99 |
| Cleric | Menagerie | 5 | 8 · 7/0 · 3.5 · 191 | 0 / 0 / 0 / 0 / 1 |
| Wizard | Menagerie | 5 | 23 · 1/0 · 0.5 · 197 | -0.14 / -0.01 / 0 / 0.02 / 0.98 |

There is direct evidence of the extra reserve changing outcomes.
With selective Cleric origins 0 and 58 and Banquet trials 104 and 171,
C drank the local draught, then town potion `town:2` at Last Stand
for 4 and 6 HP and won both. B fell. Wizard origins 0 and 145 on
trials 0 and 155 used a town potion at Last Stand for 8 and 5 HP for
their two gains. The Wizard also had a Cathedral reversal on trial
102 after drinking a town potion. A real use is no guarantee of a win.
At the Furnace the selective B/C comparisons had 52, 44, 8 and 23
origin pairs. Only the Fighter gained wins there. The other three
classes took roughly one extra potion into reserve on shared wins.

On this selective Menagerie route all 76 Rogues equipped the +1
studded leather. The extra armour did not make the Owlbear an easy
fight. Try the same loot route without entering the Reed Pen.
Without the pen, the same 76 Fighters, 76 Rogues, 17 Clerics and
32 Wizards all won. The Rogues still equipped the coat. With the pen,
66 died there and five more in the den. Avoiding that fight forfeits
300 gp. The comparison includes changes in random draws and setting
aside the optional fight also preserves spells. These 201 heroes are
already selected survivors of the earlier detours.

### Stockpiling, sales and settings

Change one factor on the Gold → Furnace path. B victories per original
200, including earlier losses.

| Trial | Fighter | Rogue | Cleric | Wizard |
| --- | --- | --- | --- | --- |
| Default | 130 | 103 | 55 | 101 |
| Sell every featured trophy between trips | 130 | 103 | 51 | 101 |
| Stockpile | 130 | 103 | 55 | 103 |
| Scarce | 116 | 73 | 42 | 84 |
| Half treasure | 115 | 145 | 47 | 60 |
| Prices ×1.5 | 115 | 103 | 54 | 60 |
| Strength × 5 lb | 130 | 99 | 36 | 101 |
| Half XP | 0 | 0 | 0 | 0 |

Selling leaves B with 1,265, 1,279, 975 and 1,050 gp entering the
Furnace. Extra funds still do not reach plate. The Cleric buys 90 extra
Guiding Bolt scrolls at three and uses 89, yet finishes four fewer careers. Half treasure removes
the Rogue's bow purchase and helps. Half XP stalls every B survivor
before the Maw (173, 193, 177, 175). Lower capacity removes the
Rogue and Cleric armour upgrades at three. The Cleric buys Guiding Bolt instead.

At 50 gp each, 900 gp could buy 18 basic potions. Stockpiling after
priority buys, skipping Greater Healing and carrying earlier bottles
forward put up to 22, 23, 14 and 14 ordinary potions into the four
B packs at the Furnace. B potions drunk from town over **all** trips
totalled 0, 1, 0 and 5. C finished 8, 19, 0 and 0 careers versus
6, 14, 0 and 0 normally. The oversupply buys little on the direct
route. Healing thresholds, available turns and local finds matter.
Some loaded end fights are already at a ceiling. No recommendation
to raise payout or make a potion mandatory.

## Resource ledger

Each cell follows A / B / C. HP and total slots left are means over
all entrants including defeats, before settlement. Rests and bottles
drunk are totals, including local potions. Only survivors count for
mean closing purse, before voluntary sales at the next stop. Gold
itinerary, with each finale first. The only long rests on the
Gold → Furnace route were one each by C Rogue and Wizard in the
Cathedral.

| Class | Trip | HP | Slots | Short rests | Drinks | Purse on entry (gp) | Purse home (gp) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fighter | Gold | 6.78 / 7.67 / 2.52 | 0 / 0 / 0 | 14 / 5 / 56 | 0 / 45 / 521 | 0 / 0 / 0 | 15 / 15 / 30 |
| Fighter | Maw | 6.72 / 8.6 / 5.27 | 0 / 0 / 0 | 4 / 1 / 2 | 0 / 43 / 46 | 15 / 40 / 15 | 90 / 115 / 145 |
| Fighter | Cathedral | 8.64 / 16.05 / 7 | 0 / 0 / 0 | 1 / 0 / 0 | 0 / 13 / 25 | 90 / 40 / 95 | 440 / 390 / 445 |
| Fighter | Banquet | 16.59 / 22.91 / 7.47 | 0 / 0 / 0 | 0 / 0 / 4 | 0 / 3 / 8 | 440 / 490 / 756.84 | 840 / 890 / 1357.5 |
| Fighter | Furnace | 19.02 / 25.36 / 17.63 | 0 / 0 / 0 | 3 / 2 / 0 | 0 / 2 / 2 | 840 / 940 / 188.75 | 1290 / 1390 / 936.67 |
| Rogue | Gold | 6.44 / 7.84 / 4 | 0 / 0 / 0 | 51 / 3 / 50 | 0 / 118 / 428 | 0 / 0 / 0 | 15 / 15 / 30 |
| Rogue | Maw | 7.91 / 5.2 / 3.24 | 0 / 0 / 0 | 14 / 5 / 8 | 0 / 170 / 149 | 15 / 24 / 49 | 90 / 99 / 179 |
| Rogue | Cathedral | 12.12 / 14.18 / 8.71 | 0 / 0 / 0 | 10 / 1 / 4 | 0 / 32 / 40 | 90 / 54 / 109 | 440 / 404 / 459 |
| Rogue | Banquet | 20.2 / 20.15 / 8.19 | 0 / 0 / 0 | 2 / 0 / 4 | 0 / 4 / 35 | 440 / 304 / 562.13 | 840 / 704 / 760.32 |
| Rogue | Furnace | 24.01 / 24.09 / 13.05 | 0 / 0 / 0 | 6 / 0 / 5 | 0 / 12 / 8 | 840 / 954 / 1039.26 | 1290 / 1404 / 1019.71 |
| Cleric | Gold | 6.08 / 7.25 / 0.15 | 0.47 / 0.45 / 0.01 | 23 / 3 / 35 | 0 / 113 / 473 | 0 / 0 / 0 | 15 / 15 / 30 |
| Cleric | Maw | 3.01 / 4.38 / 1 | 2.31 / 2.36 / 2.5 | 1 / 0 / 0 | 0 / 77 / 1 | 15 / 0 / 25 | 90 / 75 / 155 |
| Cleric | Cathedral | 6.54 / 9.76 / 0 | 5.43 / 5.32 / 1 | 0 / 0 / 0 | 0 / 24 / 1 | 90 / 0 / 5 | 440 / 350 / 0 |
| Cleric | Banquet | 7.16 / 17.49 / – | 6.04 / 6.95 / – | 0 / 0 / – | 0 / 1 / – | 440 / 250 / – | 840 / 650 / – |
| Cleric | Furnace | 6.38 / 19.03 / – | 7.38 / 8.54 / – | 0 / 1 / – | 0 / 4 / – | 840 / 700 / – | 1290 / 1150 / – |
| Wizard | Gold | 5 / 5.9 / 0.32 | 0.22 / 0.05 / 0.01 | 31 / 0 / 43 | 0 / 85 / 344 | 0 / 0 / 0 | 15 / 15 / 30 |
| Wizard | Maw | 2.99 / 6.9 / 3.4 | 0.78 / 0.95 / 0.8 | 14 / 1 / 0 | 0 / 73 / 25 | 15 / 0 / 25 | 90 / 75 / 155 |
| Wizard | Cathedral | 9.79 / 10.6 / 7.4 | 4.11 / 3.8 / 2.6 | 9 / 2 / 3 | 0 / 50 / 5 | 90 / 25 / 80 | 440 / 375 / 430 |
| Wizard | Banquet | 10.46 / 15.19 / 0 | 4.2 / 6.04 / 4.33 | 10 / 0 / 0 | 0 / 12 / 1 | 440 / 275 / 505 | 840 / 675 / 0 |
| Wizard | Furnace | 12.58 / 15.12 / – | 5.21 / 6.9 / – | 6 / 2 / – | 0 / 54 / – | 840 / 725 / – | 1290 / 1175 / – |
| Fighter | Menagerie | 26.96 / 31.92 / 18.25 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 1 | 840 / 940 / 188.75 | 1290 / 1390 / 934.29 |
| Rogue | Menagerie | 28.2 / 27.62 / 9.89 | 0 / 0 / 0 | 0 / 0 / 1 | 0 / 3 / 9 | 840 / 954 / 1039.26 | 1290 / 1404 / 1034 |
| Cleric | Menagerie | 11.85 / 23.98 / – | 7.69 / 8.98 / – | 0 / 1 / – | 0 / 0 / – | 840 / 700 / – | 1290 / 1150 / – |
| Wizard | Menagerie | 14.88 / 22.68 / – | 6.46 / 8.55 / – | 0 / 3 / – | 0 / 0 / – | 840 / 725 / – | 1290 / 1175 / – |

## Reproduce offline

Use PowerShell 7 at the repository root, Node 24 and npm 11 with
dependencies installed. No player files or API key. Build once, then
reuse the same code for each independent itinerary. These lists are
ordered waypoints after the start room. Gold and Maw use the
[harness defaults](../rules/balance-harness.md#comparing-preparation-758).

```powershell
npm.cmd run build
function Get-CampaignPlan([string]$path, [switch]$Selective) {
  $modules = @{
    g = @('goblin-kings-gold')
    m = @('iron-maw')
    d = @('drowned-cathedral', 'clapper',
      'shelter belfry sluice stair choir stalls crossing vestry lights altar bell altar lights vestry boathouse',
      'shelter belfry diver chain cache chain diver belfry sluice stair choir font crossing pipes loft hatch loft pipes crossing vestry lights altar bell altar lights vestry boathouse')
    b = @('giants-banquet', 'bowl',
      'pantry dresser board crack lift hatch fork millstone napkin spoon trencher cellar trencher spoon napkin awning',
      'pantry dresser wicket kennel wicket dresser board cleaver board crack lift hatch fork ale fork millstone roast ribs roast millstone napkin spoon trencher cellar trencher spoon napkin awning')
    f = @('last-furnace', 'gold-hilt',
      'ash runner pour stair bank pipes station fan shelter drum watch mould watch drum shelter freight',
      'ash runner stamp pin stamp runner pour cradle gold cradle pour stair bank pipes station fan shelter span shelter rack shelter drum watch mould watch drum shelter freight')
    l = @('smugglers-lantern', 'lantern-lens',
      'beach boats flour arch gallery wick bucket keeper lens keeper bucket wick bluff',
      'beach line locker boats flour rung lookout rung flour stores gallery wick bucket keeper lens keeper bucket wick bluff')
    s = @('starless-menagerie', 'sapphire',
      'canopy rail cast tracks stair landing straw bed door lodge arc den nest den arc lodge drain',
      'canopy rail boot rail cast antler rack antler cast tracks stair landing straw bed door lodge reed lodge arc den nest den arc lodge drain')
    e = @('golden-eel', 'compass',
      'keel rib lockers hatch hold run hammocks cabin chest cabin hammocks port',
      'keel rib net casks net rib lockers hatch hold stores hammocks cabin chest cabin hammocks port')
  }
  $detours = @{
    g = 'sorting-shed loading-bay landing warrens-crossing chasm gate gallery royal-doors throne treasury service-exit'
    d = 'shelter belfry diver chain cache chain diver belfry sluice stair choir stalls crossing vestry lights altar bell altar lights vestry boathouse'
    b = 'pantry dresser board crack lift hatch fork ale fork millstone roast ribs roast millstone napkin spoon trencher cellar trencher spoon napkin awning'
    f = 'ash runner stamp pin stamp runner pour cradle gold cradle pour stair bank pipes station fan shelter rack shelter drum watch mould watch drum shelter freight'
  }
  foreach ($key in $path.ToCharArray()) {
    $step = $modules[[string]$key]
    $id = $step[0]
    "adventures/5e/$id.json"
    if ($step.Count -gt 1) {
      '--trophy'
      "$id/$($step[1])"
      '--direct-rooms'
      "$id/$($step[2].Replace(' ',','))"
    }
    $rooms = if ($Selective -and $detours[[string]$key]) { $detours[[string]$key] } elseif ($step.Count -gt 1) { $step[3] }
    if ($rooms) {
      '--detour-rooms'
      "$id/$($rooms.Replace(' ',','))"
    }
  }
}
$plan = Get-CampaignPlan gmdbf
node scripts/compare-preparation-5e.mjs --class rogue --rogue-reserve @plan
```

That runs the four-seed control. To generate a full report including
each ending, origin, event summary and receipt, keep the function above
in the same terminal. Restrict to one class at a time for smaller files.
This example is the direct comparison with a selective third profile.

```powershell
$plan = Get-CampaignPlan gmdbf -Selective
$report = node scripts/compare-preparation-5e.mjs --qualify --class cleric --json @plan | ConvertFrom-Json -Depth 100
$report.stages[3].equipment[0].BC.pairs[104].after.used.potions
```

Expect a local draught followed by a town potion at Last Stand.
For the readable tables omit `--json` and the pipe. Use each of
fighter, rogue, cleric and wizard, or omit `--class` to run all four.
The reports include the level control, each equipment
comparison and careers. Do not combine independent samples.

| Experiment | Plan | Additional arguments after `--qualify` |
| --- | --- | --- |
| Full exploration and build sensitivity | gmdbf, gmdbs | `--all-builds` |
| Other opener | lmdbf | None |
| Both starts | glmd, lgmd | None |
| Island before or after Maw | gemd, gmed, lemd, lmed | None |
| Both finales | gmdbfs, gmdbsf | None |
| Selective C | gmdbf, gmdbs | Pass `-Selective` to Get-CampaignPlan. For the pen control also remove `reed lodge` from the Menagerie detour. |
| Blades | gmdbf, lmdbf | `--class rogue --rogue-reserve` and for Gold also repeat with `--kit shortsword` |
| Economy | gmdbf | Separately `--sell-trophies`, `--stockpile`, `--set itemsFound=scarce`, `--set treasureFound=50`, `--set merchantPrices=1.5`, `--set carryingCapacity=5` |
| Half XP stall | gm | `--set xpRate=0.5` |

On Windows 11 with Node 24.13.0, after build, the four-seed Fighter
control through the Furnace took 1.7 s. Four class processes writing
JSON took 31–39 s each in parallel for the first Gold qualification.
All eleven builds finished in about two minutes with four workers,
including other concurrent work. The selective batch took 50–54 s
per worker and stockpiling took 43–56 s. The six-step orders took 42–75 s per class with up to six workers in that batch.
These are qualification costs, outside routine tests and the gate.
The compact [preparation checks](../../tests/preparation.test.mjs)
exercise the purchase choice without replaying the whole campaign.

These numbers inform advice and further testing. The [pilot review
prompts](iron-maw-balance.md#compare-the-same-gold-survivors) are two
net wins, 0.35 slots saved, 0.12 fewer Second Winds or a useful
reserve. A one-win swing with many reversals is weak evidence.
Branch costs, repeated arrivals and very high level-five win rates
limit the inference. No balance threshold changed. No owner session
or live model play is claimed here.
