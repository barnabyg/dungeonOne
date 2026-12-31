# Dungeon One

Dungeon One is a TypeScript dungeon game played in a local desktop browser
with an AI Dungeon Master, using the 2024 fifth-edition rules in SRD 5.2
([ADR 0005](docs/adr/0005-start-afresh-on-5e-and-suspend-compatibility.md)).
Players keep Fighters, Rogues, Clerics and Wizards in a character library and
can take one character from level 1 to 5 through The Goblin King's Gold,
The Iron Maw, The Drowned Cathedral and The Giant’s Banquet. The eight
illustrated adventures include a second opener, a short island trip and
two independent finales. The engine rolls every die and decides every
result. The AI Dungeon Master interprets what the player
types, chooses only among the actions the engine offers, and never invents an
outcome. The [rules document](docs/rules/README.md) records the rules in use,
the house rules and the rules left out.

![A Fighter at the Sorting Shed in The Goblin King's Gold. The inspection latch offers Investigation or Perception. The map shows the way back and two unexplored rooms.](docs/images/play-screen.png)

## Requirements

- Node.js 24.21.0 LTS (pinned in `.nvmrc`; supported: Node.js 24.x)
- npm 11.6.4 (pinned by `packageManager`)
- A desktop browser. The browser tests use Microsoft Edge on Windows and the
  pinned Playwright Chromium elsewhere.
- `OPENAI_API_KEY` enables typed messages to the AI Dungeon Master and AI descriptions on the first visit to each room. The game is fully playable with its buttons.

## Playing

**Objectives in progress** appears under the room name. For adventures
with multiple tracked targets, the first completion reveals the count
and the names of completed objectives. Hover over a shortened line to see the full text.
Check the Leave preview before committing.

Choose **Examine** on a feature or ask the DM to examine it. Some discoveries open an illustrated handout. If a check reveals nothing, the picture stays hidden even if the feature says **Examined**.

- Use **+** or **−** to zoom. Drag, swipe or use the arrow keys to move around. **Fit** or **0** restores the whole picture.
- **Read description** gives the full account, including any inscription. Choose **Show picture** to go back. If the picture fails to load, the description opens automatically.
- Choose **Close** or press Escape to return. Check **What happened** for the result, including any cost or **Items found**.

Open **Journal** beside **What happened** and choose a feature and room under **Handouts**. You can look again from another room without taking a turn or changing any controls. Each discovery appears once, even if you examine it again. Continuing the adventure keeps your handouts. A new adventure starts empty.

When two discoveries fit together, the journal can explain why one lets you make the other without a roll. The number beside **Journal** counts conclusions only.

By default, **Key rolls** animates only your first check, attack or saving throw per action. Advantage and disadvantage dice appear together, and an attack shows its damage alongside the result. Click the dice or press Space to skip. The full record stays in **What happened**.

In **Settings → Dice animation**, choose **All rolls** to include initiative, damage dice and enemy rolls, or **Off** to skip animations. Set the speed separately to **Full** or **Fast**. The browser remembers both choices and skips animations when reduced motion is enabled.

The map below **What happened** shows explored rooms and the ways out of your current room. A **⇥** marks a room where you can leave the adventure. Select an adjacent room to travel, select **Key** for the symbols, or press **M** for a larger map.

On first entering any room, you can act as soon as its authored description appears. The AI receives the room’s name and description plus one visible detail, when available. Its first impression appears in **What happened** if you are still on that turn. Return visits give a brief reminder and can recall a discovery you made there. The original arrival stays in your history.

### Back from an adventure

The ending shows XP, level changes and new abilities. **Purse** is spendable coin. **Unsold treasure** is the value of the treasures you still hold. If you survived, choose **Visit town** here or on your sheet to trade and change gear. You can shop with level choices or spells still owed, or skip town and start an adventure as soon as you’re ready.

In town, pick a row to inspect it for free. Compare **Stock** with **Your possessions**. To sell, check the proceeds and confirm. **Buy** leaves new gear stowed. Use **Equip** or **Wield** from the receipt or find the gear later under **Your possessions** → **Stowed**. **Buy another** shows the cost of an additional copy. The purse at the top shows what you have now.

Each trade and gear change saves immediately. **Leave town** or browser Back returns you to the same character’s sheet. Escape dismisses a sale question or phone detail view first. Reload and Forward reopen town with your saved possessions and purse. Town is closed to defeated characters and anyone still on an adventure.

**Finish level choices** takes you to the first decision you owe. The buttons under **Before setting out** jump to each remaining choice. The game saves each confirmed choice. If you restart, reopen the sheet and finish the rest before starting an adventure. A jump past level 4 still requires that level’s Ability Score Improvement and, for a Fighter, a fourth weapon mastery.

**Visited** includes escapes and abandoned trips. **Objective credited** means the character earned the objective’s XP award. **Recommended next** suggests a suitable expedition by level and credit. Check the level range, difficulty and objective before choosing **Start**. You can take a risk below the recommended level or revisit a dungeon. At default settings, winning either opener prepares you for **The Iron Maw**.

At level 5 the sheet highlights both finales. You can play them in either order. The island and finales award XP for encounters only, so even a victory there carries no **Objective credited** tag.

### Launching the game

From the repository root in PowerShell, or by double-clicking `run.bat`:

```powershell
.\run
```

`run.bat` installs dependencies when `node_modules` is missing, builds, and
runs `npm.cmd run browser`, which prints the game's local address and opens it.
After pulling a dependency change, run `npm.cmd install` once yourself. Press
Ctrl+C to stop; rerunning the same command continues where you left off.
Options, which `run.bat` passes through:

- `--characters <library.json>` chooses the character library (default
  `characters.json` in the current directory).
- `--seed <0-4294967295>` fixes the startup seed for repeatable dice.
- `--no-sound` turns sound off completely. Otherwise sound is on at a
  moderate volume, with a mute button and volume slider in the header, and
  the same on the Settings page, that the browser remembers.

```powershell
.\run --seed 0 --characters .\.scratch\career-review-794\characters.json
```

To play, create a character (choose a class, place its rolled abilities and
make its class's choices), then start **The Goblin King's Gold** on the sheet. In
an adventure, click the actions the engine offers or type what you want to do
to the Dungeon Master. The AI Dungeon Master uses the OpenAI model and thinking
level the Settings page chooses (default `gpt-6-luna` at the model's own
level); each adventure keeps the model and level it started with. Treasure, gear, coin and XP are kept only by getting out alive. A
character at 0 HP is defeated for good, apart from
[Last Stand](docs/rules/house-rules.md)'s single death saving throw. To keep a
way back, select **Save to file** on the character sheet between adventures,
and later **Load from file** under **Your characters** to add that copy back.

The character sheet marks adventures that character has started as **Visited**. Expand **Visited adventures** to see the titles, including adventures the character abandoned. Repeat visits appear once. The list comes from the current adventure in the library and the readable, current-format session files beside it.

On a character sheet, expand a feature to read its full rules or **Ability rolls** to see the original dice. A caster’s **Spellcasting** section lists its spells. Between adventures, change the ticked spells there and select **Prepare spells** to save the new selection.

## The Goblin King's Gold

**Level 1 · Medium** · [Adventure file](adventures/5e/goblin-kings-gold.json)

Descend three floors of a dwarven mine, defeat Grubnak and reach his treasury. Leave alive to earn level 2. You can [visit town](docs/acceptance/town-market.md) to buy equipment, potions and scrolls, or revisit the mine to look for treasure you missed.

[Start a fresh expedition](docs/acceptance/goblin-kings-gold.md) for a blind playtest or a spoiler-marked walkthrough.

## The Iron Maw

**Level 2 · Hard** · [Adventure file](adventures/5e/iron-maw.json)

Follow the chain down the throat of a wolf fortress. A gaoler and his Wolf stand between you and a hollow gold fang full of ransom money. Four illustrated discoveries reward a closer look. Check your gear when you arrive. A shield in the pack won’t stop a bite.

A first victory here after Gold takes you to level 3 at default settings. The town market then offers new armour and stronger healing. Check your subclass abilities and prepare any new spells.

[Try Gold and the Maw](docs/acceptance/iron-maw-handoff.md) with a fresh character. The solutions are marked separately.

## The Drowned Cathedral

**Levels 3–4 · Hard** · [Adventure file](adventures/5e/drowned-cathedral.json)

Follow a twitching bell rope into a flooded nave. A Giant Wolf Spider and her brood guard the fallen bell and its silver clapper. A first victory adds 1,800 XP. Choose an Ability Score Improvement at level 4, plus a fourth weapon mastery for a Fighter. Recheck your attacks and carrying capacity before buying anything.

## The Giant’s Banquet

**Levels 4–5 · Medium** · [Adventure file](adventures/5e/giants-banquet.json)

Climb from the pantry to the High Table. Honeyjaw guards a jewelled salt bowl big enough to feed a village. A first victory adds 3,800 XP. At default settings the four first victories alone pay the 6,500 XP needed for level 5. There is no need to repeat an adventure for XP. You can return for missed finds.

[Follow one character to level 5](docs/acceptance/level-five-career.md) with a fresh library. The walkthrough keeps solutions separate from the opening instructions.

## The Last Furnace

**Level 5 · Medium** · [Adventure file](adventures/5e/last-furnace.json) · [Playtest](docs/acceptance/last-furnace.md)

Follow the glow of a buried forge. Divert the metal and face the Bandit Captain and his hound to break the last blade mould. Can you carry the gold hilt home?

## The Smugglers’ Lantern

**Level 1 · Medium** · [Adventure file](adventures/5e/smugglers-lantern.json) · [Playtest](docs/acceptance/smugglers-lantern.md)

For a different start, follow a false lighthouse beam through sea caves. Find the keeper and put out the lamp before the next boat strikes the reef. A first victory pays 300 XP.

## The Wreck of the Golden Eel

**Level 2 · Medium** · [Adventure file](adventures/5e/golden-eel.json) · [Playtest](docs/acceptance/golden-eel.md)

Take the optional island trip to explore an upturned ship. A Wolf guards the captain’s chart chest. Choose **Guild ferry** on the character sheet or in town and buy a permanent charter for 75 gp or repair the cable for free. From level 2, choose **Cross free** to board. Earlier charters still work.

## The Starless Menagerie

**Level 5 · Medium** · [Adventure file](adventures/5e/starless-menagerie.json) · [Playtest](docs/acceptance/starless-menagerie.md)

Under a dark dome, beasts hunt a moving star. Read their tracks, screen off the last animal to return and fight your way to the star sapphire. You can start here without visiting the Furnace.

## Returning from the pre-retirement build

**Before updating**, stop the game and back up `characters.json` and the
whole `characters-adventures/` folder together. For a custom library, copy
the JSON and its matching `-adventures/` folder. Keep an untouched backup.
A single exported character cannot restore a session.

Gold’s rooms and rewards are unchanged. A spell cast or a Shield reaction
prompt while wearing untrained body armour on an older build can prevent
replay. If **Continue** reports that replay diverged, use the
matching build and backup procedure below. Verify affected traces on
the build that recorded them.

If **Continue** reports a missing file, retired
adventure or different version, keep the named file intact. Restore a
complete matching backup in a separate folder. Open that copy on the
build that wrote it (the last revision with the retired adventures was
[c11c537](https://github.com/barnabyg/dungeonOne/tree/c11c537fbec551acaa004d3461458aca93c2310b)).
Continue there, even if the adventure already ended. Check the rewards
on the character sheet, then stop the game before opening the settled
copy on this build.

Other characters stay available. **Abandon** frees the affected character
and keeps earlier earnings, but forfeits all pending XP and finds.
Moving a file aside does not free the character. Make the backup first.

## Saved files

- The character library is `characters.json` by default.
- Each adventure is saved after every action in the `characters-adventures`
  directory beside the library.
- The Settings page's choices are saved in `settings.json` beside the
  library ([settings](docs/rules/settings.md)).
- **Save to file** writes one character to a `.dungeon-one.json` file wherever
  the browser saves downloads. It carries the library's format version.

Formats are throwaway until a stable release: a loader refuses a file in an
older format with a message naming it and asking you to move it aside.

## Testing and evaluation tools

These are for development, not play. For tools that support help, pass `-- --help` after the npm script name.

- `npm.cmd run cli` plays a module on the command line with Ada, a fixed
  level-1 Fighter. It defaults to Gold and can record and replay traces.
- `npm.cmd run balance` runs the balance harness and gate over every module
  (see [balance](docs/rules/balance-gate.md)).
- `npm.cmd run gate:verdicts` takes no arguments and overwrites
  `adventures/5e/gate-verdicts.json`; run it after changing a shipped module.
- `npm.cmd run career` checks whether a new character reaches level 5 through the four main dungeons.
- `npm.cmd run estimate` estimates a fight from bestiary ids before you write
  it.
- `npm.cmd run loot` rolls monster loot into a module file (see
  [gear](docs/rules/gear.md)).
- `npm.cmd run map -- goblin-kings-gold` draws a module's or a layout sketch's map and lists layout
  errors (see [module authoring](docs/module-authoring.md)).
- `npm.cmd run eval:dm` evaluates the live AI DM on fixed scenarios. The default suite is `gold`.
- `npm.cmd run smoke:ai` asks the live AI DM one question.
- `npm.cmd run blind-play` has a live model play a module as a first-time
  player and keep a journal (see
  [blind play](docs/rules/balance-harness.md#blind-play)). It runs only when
  asked for.
- `node scripts/qualify-gold-live.mjs` and
  `node scripts/qualify-release-live.mjs` exercise short typed turns and a generated Gold route through the browser server. Use `--dry-run` offline to check reporting and button fallback. Reports go under `.verify-artifacts/`. Only `--live` with `OPENAI_API_KEY` tests a provider and can incur charges.

## Architecture

- `src/runtime-5e.ts` is the 5e runtime. It implements
  `src/runtime-contract.ts` (create a session, project the player-safe scene,
  offer tools, resolve an action) over the encounter engine
  (`src/encounter-5e.ts`), characters (`src/character-5e.ts`, with each class
  in `src/<class>-5e.ts` over `src/class-5e.ts`), spells, equipment and checks.
- `src/session-5e.ts` saves adventures, `src/character-library-5e.ts` keeps the
  library, `src/browser-5e-server.ts` and `src/browser-5e-page.ts` serve the
  game, and `src/browser-cli.ts` is the launcher.
- `src/dm-turn.ts` runs one bounded AI DM turn against any runtime;
  `src/openai-dm-model.ts` adapts it to the OpenAI Responses API and
  `src/scripted-dm-model.ts` replays scripted responses for tests. These shared
  modules must not import the 5e game (see `AGENTS.md`).

## Verification

For development, install the locked dependencies from the repository root
with `npm.cmd ci` on Windows or `npm ci` elsewhere. Browser tests need one
additional setup step. Playing the game does not require Playwright.

- **Windows** — Open Microsoft Edge from the Start menu to check that it
  is installed. The tests launch Edge directly.
- **Linux and macOS** — Run `npx playwright install --with-deps chromium`
  to install the Chromium version matched to the project and its system
  dependencies. Installing system packages may require administrator access.

Check the browser setup with one headless test from the repository root.
It needs no API key. Outside Windows, use `npm` in place of `npm.cmd`.

```powershell
npm.cmd test -- tests/initial-navigation-browser.test.mjs
```

Run all verification gates with

```powershell
npm.cmd run verify
```

It runs the zero-warning gates in order: formatting, lint, type checking,
static bug analysis, tests, dependency, security and package checks, and a
clean build. In an interactive terminal it opens a local progress dashboard;
set `VERIFY_DASHBOARD=0` to turn it off or `VERIFY_DASHBOARD=1` to force it.
`AGENTS.md` ("Choosing tests") says which tests to run while you work.

Use the [campaign release guide](docs/acceptance/campaign-release.md) for a fresh playtest, the four-class walkthrough, package checks and timing results. Each optional expedition above links to its own seeded playtest.

## SRD 5.2 attribution

This work includes material from the System Reference Document 5.2 ("SRD 5.2")
by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The
SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International
License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

## Icon attribution

The icons are from [game-icons.net](https://game-icons.net) by Carl Olsen,
Caro Asercion, Delapouite, Lorc, Skoll and Willdabeast, licensed under the
Creative Commons Attribution 3.0 Unported License, available at
https://creativecommons.org/licenses/by/3.0/. `src/icons-5e.ts` names each
icon's source; the game's Settings screen credits them too.

## Shared project hygiene

Codex and Claude Code share the [review policy](.hygiene/config.json). Only the registered clone runs automatic reviews. Keep one publishing clone per repository. After five qualifying closures, the next startup or resume can launch an audit. Use the shared project-hygiene runner with `status` to inspect pending work.
