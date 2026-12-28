# Campaign browser journeys · #794

These are offline Playwright runs in headless Edge on Windows, through the shipped page, browser server, real market and temporary character libraries. They use the normal adventure list, default Fighter creation and button actions. Each main-route class also starts with its defaults. No typed DM, live model, physical device or owner play is claimed. The individual adventure reports cover clues, detours and repeat visits. The preparation comparisons use larger seed sets separately.

## Repeat the checks

From the repository root in PowerShell 7, with Node 24, dependencies installed and Edge on Windows or the pinned Playwright Chromium elsewhere, run

```powershell
npm.cmd test -- tests/campaign-choices-browser.test.mjs tests/campaign-handoff-browser.test.mjs
```

For a fresh manual run, the Windows launcher installs dependencies if necessary, builds and starts the game. Keep the same path for restarts.

```powershell
.\run.bat --seed 1 --characters .\.scratch\campaign-794-lantern\characters.json
```

Use a new empty directory for each independent run. Follow the printed URL, create a Fighter using the defaults, and choose either level-one offer. Try an island trip on either side of the Maw. At each return decide what to sell, record the purse, XP and next recommendation and compare the available town stock. To check persistence, wait for the complete reply and enabled controls, stop with Ctrl+C, repeat the same command and reopen the character. Only typed AI play requires `OPENAI_API_KEY`.

## Results and route details · spoilers

### First two dungeons and island

In **The Smugglers’ Lantern**, follow the shells through the flour and arch. Turn forward once and cast. Follow the wick, defeat the Keeper, take wages from the drawer and the lens from its clips. Walk out by the cliff. The seed 1 Fighter has **325 XP, 50 gp and a 25 gp lens**.

In **The Wreck of the Golden Eel**, go by the keel and rib, lower the probe, slide right and press. Follow the painted eel through the hammocks. Beat the Wolf, open the tube, take the pay and leave via the porthole. This adds 50 XP and 50 gp. In **The Iron Maw**, lower the right pin, raise the left and test. Beat the guards in the gaol, search the belt and take the ransom and tooth cap before leaving via the overflow. This adds 675 XP and 75 gp. Use ordinary weapon attacks throughout.

| From the Lantern | Charter and order | After both expeditions |
| --- | --- | --- |
| Sell lens for 25 gp | Pay 75 gp down to zero, Eel then Maw | 1,050 XP, 125 gp |
| Keep lens, skip town | Maw, match two bands for a free splice, then Eel | 1,050 XP, 175 gp and lens |
| Keep lens, skip town | Free splice, Eel then Maw | 1,050 XP, 175 gp and lens |
| Keep lens | Maw, pay 75 gp, then Eel | 1,050 XP, 100 gp and lens |

The first two rows run in the routine suite. The other two were separate qualification runs using the same actions with reversed trip order. Both methods still offered **Cross free** after restarting. Crossing again and leaving immediately kept the totals unchanged. The [island checks](golden-eel.md) also start with previously held charters and revisit the chart chest for an uncollected compass.

The second row continued through **The Goblin King’s Gold** without shopping, keeping the lens and adding the crown, for 1,400 XP and 190 gp. A separate seed 1 run did Lantern immediately followed by Gold, ending on 675 XP and 65 gp with both trophies after restart.

### Changing settings

Start a separate seed 0 Fighter. [Win Gold](goblin-kings-gold.md) at defaults and keep the haul for 350 XP and 15 gp. Before the Lantern, set items to Scarce, treasure to 50%, XP to ×0.5, merchant prices to ×2 and carrying capacity to Strength ×5 lb. Restart. The medicine satchel has neither potion. The Keeper gives 12 XP after rounding down and the victory adds 150. The sheet shows **512 XP, 40 gp, a 90 lb limit** and both the original 25 gp crown and the new 12 gp 5 sp lens. A shield costs 20 gp. The separate character settings browser check changes XP from ×2 to ×1 during play and still settles that session at ×2.

### Both finales on identical arrivals

Follow the [four direct careers](level-five-career.md) through Gold, Maw, Cathedral and Banquet. No second opener or island is needed. The Fighter arrives with **6,845 XP and 1,125 gp**, the Rogue with **6,895 XP and 1,144 gp**, the Cleric and Wizard each with **6,895 XP and 975 gp**. Each has finished the choices owed for level five.

The seed 0 Fighter test copies the idle library after selling the seahorse, before starting a finale. The two pages therefore have the same character, session count, purchases and dice seed. Neither has earned any finale prize. Use the equipped longsword, shield and chain mail and attack the first available opponent. Take the following trips in opposite orders, restarting the original server and reloading the other page between them.

- [The Last Furnace](last-furnace.md) — Follow the runner, slide left, fit the fork and test. Descend to the bridgehead and take the cooling route through the station and fan to the shelter. Win beyond the drum and reach the mould. For the salvage journey take the payroll and gold hilt, breaking the fan coupling. Walk back to the freight lift.
- [The Starless Menagerie](starless-menagerie.md) — Follow the rail and cast to the tracks. Lower to Foot, slide to Reed and test. Reach the lodge by the stair, landing and Bedding Sluice. Cross the arc and win the den fight. In the nest inspect the setting and till, take the star sapphire and receipts and return by the drain.

Both orders leave **7,570 XP at level five, 2,025 gp**, the original crown, gold hilt and star sapphire. Selling the hilt on the Menagerie-first branch removes it and raises the purse to 2,275 gp.

The seed 1 Wizard uses the same Furnace route. After the Banquet buy a Lightning Bolt scroll for 200 gp and restart. Check for 775 gp, both attuned finds and the new scroll. Take the opening hit of 24 against AC 12. Read the scroll at the Captain and Hearth together. The 23 lightning damage defeats Hearth, the Captain saves, then fails morale and flees. Take the hilt and payroll. Restart again. The purse shows 1,225 gp and the scroll is gone.
