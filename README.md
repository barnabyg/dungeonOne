# Dungeon One

Dungeon One is a TypeScript dungeon game played in a local desktop browser
with an AI Dungeon Master, using the 2024 fifth-edition rules in SRD 5.2
([ADR 0005](docs/adr/0005-start-afresh-on-5e-and-suspend-compatibility.md)).
Players keep Fighters, Rogues, Clerics and Wizards in a character library and
take them through adventure modules from level 1 to 5. The engine rolls every
die and decides every result; the AI Dungeon Master interprets what the player
types, chooses only among the actions the engine offers, and never invents an
outcome. The [rules document](docs/rules/README.md) records the rules in use,
the house rules and the rules left out.

![A level-1 Fighter at the Lane Gate of The Bramblecote Cider House: the character's HP and features, the people and things in the room, the ways on, the box for typing to the Dungeon Master, and the history of what happened](docs/images/play-screen.png)

## Requirements

- Node.js 24.21.0 LTS (pinned in `.nvmrc`; supported: Node.js 24.x)
- npm 11.6.4 (pinned by `packageManager`)
- A desktop browser. The browser tests use Microsoft Edge on Windows and the
  pinned Playwright Chromium elsewhere.
- `OPENAI_API_KEY` enables typed messages to the AI Dungeon Master and AI descriptions on the first visit to each room. The game is fully playable with its buttons.

## Playing

**Objectives in progress** appears under the room name. For adventures
with multiple tracked targets, the first completion reveals the count
and the names of completed objectives. In Bramblecote, one family treasure
is enough to meet the goal. Hover over a shortened line to see the full text.
Check the Leave preview before committing.

In **The Goblin King's Gold**, choose **Examine** on a feature or ask the DM to examine it. Some discoveries open an illustrated handout. If a check reveals nothing, the picture stays hidden even if the feature says **Examined**.

- Use **+** or **−** to zoom. Drag, swipe or use the arrow keys to move around. **Fit** or **0** restores the whole picture.
- **Read description** gives the full account, including any inscription. Choose **Show picture** to go back. If the picture fails to load, the description opens automatically.
- Choose **Close** or press Escape to return. Check **What happened** for the result, including any cost or **Items found**.

Open **Journal** beside **What happened** and choose a feature and room under **Handouts**. You can look again from another room without taking a turn or changing any controls. Each discovery appears once, even if you examine it again. Continuing the adventure keeps your handouts. A new adventure starts empty.

In Bramblecote and Cinder Mint, the journal also records conclusions and their evidence as clues fit together. The number beside **Journal** counts conclusions only.

By default, **Key rolls** animates only your first check, attack or saving throw per action. Advantage and disadvantage dice appear together, and an attack shows its damage alongside the result. Click the dice or press Space to skip. The full record stays in **What happened**.

In **Settings → Dice animation**, choose **All rolls** to include initiative, damage dice and enemy rolls, or **Off** to skip animations. Set the speed separately to **Full** or **Fast**. The browser remembers both choices and skips animations when reduced motion is enabled.

The map below **What happened** shows explored rooms and the ways out of your current room. Select an adjacent room to travel, select **Key** for the symbols, or press **M** for a larger map.

On first entering any room, you can act as soon as its authored description appears. The AI receives the room’s name and description plus one visible detail, when available. Its first impression appears in **What happened** if you are still on that turn. Return visits give a brief reminder and can recall a discovery you made there. The original arrival stays in your history.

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
$env:OPENAI_API_KEY = "<your key>"
.\run --seed 0 --characters .\.scratch\play\characters.json
```

To play, create a character (choose a class, place its rolled abilities and
make its class's choices), then start one of the modules its sheet offers. In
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

## Adventure modules

| Module                      | File                                           | Levels | Difficulty |
| --------------------------- | ---------------------------------------------- | ------ | ---------- |
| The Bramblecote Cider House | `adventures/5e/bramblecote-cider-house.json`   | 1      | Medium     |
| The Goblin King's Gold      | `adventures/5e/goblin-kings-gold.json`         | 1      | Medium     |
| The Bell That Rang Twice    | `adventures/5e/bell-twice.json`                | 2      | Easy       |
| The Abandoned Delve         | `adventures/5e/abandoned-delve.json`           | 2      | Medium     |
| The Coldwater Weirgate      | `adventures/5e/coldwater-weirgate.json`        | 3–4    | Medium     |
| The Thornwood Lodge         | `adventures/5e/thornwood-lodge.json`           | 4–5    | Easy       |
| Last Shift at Cinder Mint   | `adventures/5e/last-shift-at-cinder-mint.json` | 5      | Medium     |
| The Well of the Hollow Moon | `adventures/5e/well-of-the-hollow-moon.json`   | 5      | Medium     |

A sheet offers only the modules that pass the balance gate.

**The Goblin King's Gold** is a level-one alternative to Bramblecote. Descend through three floors of a dwarven mine, defeat Grubnak and reach his treasury. Get out alive to earn level two and spend your winnings in town. [Play with buttons and a fresh character](docs/acceptance/goblin-kings-gold.md).

**The Bell That Rang Twice** is an optional island expedition. From **Guild ferry**, buy a permanent charter for 75 gp or help repair the towline for free. Cross from level 2. [Try both routes with a fresh library](docs/acceptance/ferry-charter.md).

[Visit town](docs/acceptance/town-market.md) to buy equipment, healing potions and scrolls for your class. Library and exported character files now use format 31. Keep older files separate.

In the optional 28-room Cinder Mint capstone, follow the false payroll to a public hearing or steal the prison barge. Both routes lead to Third Bell, the night foreman's seven-charge Wand of Magic Missiles. Some choices require a separate confirmation in the browser. Signed payments remain spent even on defeat or abandonment. [Play the level-5 capstone](docs/acceptance/cinder-mint.md).

In The Well of the Hollow Moon, meet a family building their first home, then descend four floors to recover a landowner’s silver heirloom. [Play the 28-room expedition](docs/acceptance/hollow-moon.md).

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

These are for development, not play. Run each with `--help` for its options.

- `npm.cmd run cli` plays a module on the command line with Ada, a fixed
  level-1 Fighter; it records and replays traces.
- `npm.cmd run balance` runs the balance harness and gate over every module
  (see [balance](docs/rules/balance-gate.md)).
- `npm.cmd run gate:verdicts` (no options) records the gate's verdicts in
  `adventures/5e/gate-verdicts.json`; run it after changing a shipped module.
- `npm.cmd run career` plays a new level-1 character through the six adventures available without a charter.
- `npm.cmd run estimate` estimates a fight from bestiary ids before you write
  it.
- `npm.cmd run loot` rolls monster loot into a module file (see
  [gear](docs/rules/gear.md)).
- `npm.cmd run map` draws a module's or a layout sketch's map and lists layout
  errors (see [module authoring](docs/module-authoring.md)).
- `npm.cmd run eval:dm` evaluates the live AI DM on scripted cases.
- `npm.cmd run smoke:ai` asks the live AI DM one question.
- `npm.cmd run blind-play` has a live model play a module as a first-time
  player and keep a journal (see
  [blind play](docs/rules/balance-harness.md#blind-play)). It runs only when
  asked for.
- `node scripts/qualify-delve-live.mjs` and
  `node scripts/qualify-release-live.mjs` play a module through the browser
  server with the live AI DM, or offline with `--dry-run`, and write a report
  under `.verify-artifacts/`.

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

```powershell
npm.cmd run verify
```

It runs the zero-warning gates in order: formatting, lint, type checking,
static bug analysis, tests, dependency, security and package checks, and a
clean build. In an interactive terminal it opens a local progress dashboard;
set `VERIFY_DASHBOARD=0` to turn it off or `VERIFY_DASHBOARD=1` to force it.
`AGENTS.md` ("Choosing tests") says which tests to run while you work.

The manual test recipe is the
[four-module release handoff](docs/acceptance/four-module-release.md).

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
