# Adventure modules

The bestiary is in [Bestiary](bestiary.md).

## Module format

A module is a JSON file in `adventures/5e/`, loaded and validated by
`src/adventure-5e.ts`, whose header comment and validator messages give the
detail. A module in another format version is refused with a message naming the
file. The shape, in short:

- **Module:** `id`, `title`, `objective` (text), `recommendedLevels` (1–5),
  `difficulty` (easy, medium or hard), `startRoomId`, `rooms`, `passages`,
  `encounters` (at most 30, wandering ones included) and `endings` (victory,
  escape with loot, escape without loot, defeat; a victory or escape may award
  `xp`; one victory or escape with loot may be marked `objective: true`, the
  ending the module's objective names; an escape with loot may name a
  `needsItem`, the treasure or coin that must be found for it). Optional: `long: true`; `regions` (1–10, each `id`, `name`, an optional
  `backdrop` and an optional `wandering` table: `chance` on a d100 every `every`
  moves, 1–6 `entries` of `encounterId` and `omen`); `flags` (1–30 ids); an
  `alarm` (`flag`, `text`, optional `fights`: `{ region, round }` pairs);
  `routes` (1–6, each `id`, `name` and 1–20 `rooms` passed in order); and one
  `wanderingEncounter` (`{ encounterId, chance }`, rolled on each rest), not
  beside region tables.
- **Victory on departure.** In adventure format 47, a victory ending can name
  an `onEscapeWhen` flag. At an exit the first such victory whose flag is set
  takes precedence over the ordinary loot and empty-handed endings. Make rival
  resolutions mutually exclusive when a choice is final. The leave preview,
  ending screen and settled adventure use the same ending.
- **Room:** `id`, `name`, `description`, its map cell `at` (`[x, y]`, −50 to 50)
  and optional `floor` (−9 to 9); optional `region`, `backdrop` (in place of its
  region's), `exit`, `restSite: true` (where a long rest may be taken),
  `avoidable: true` (left out of its region's sweep), `presence` (below),
  `encounterId`, up to 12
  `features` and 12 `items`, and up to 6 `creatures`. The map's layout rules are
  in [exploring.md](exploring.md) and
  [the authoring guide](../module-authoring.md).
- **Feature:** optional [mechanism](#mechanisms), [handout](#handouts), `discovery`, `check`, `sets` (a flag), `changed`
  (1–4 `{ when, description }`, the first whose flag is set winning; format 52), `uses` (up to four `{ item, text, effects }`,
  optionally `consumes: true`, `coins` (a price paid from the purse) and
  `offeredWhile` or `offeredUntil` (a flag)) and `fightAction` (`{ once, check, bands }`,
  `once` being `fight` or `adventure`).
- **Item:** `kind` is a potion (Healing or Greater Healing), `key`, `tool`,
  `treasure` (a catalogue gem or art object), `coin` (`coins` in gp, sp and cp),
  `gear` (a catalogue weapon, armour or shield), `scroll` (its `spell`), `wand`
  (a catalogue wand) or `caster-item` (its `casterItem`, a catalogue caster
  item). `hiddenIn` names a feature of its room, or an opponent of its room's
  fight, which then carries it. Optional `sets`.
- **Creature:** `topics`, each `id`, `name` and `reply`, with an optional check
  and `failure` words, `offeredWhile` or `offeredUntil` (a flag) and, on a
  surrender's topic, `gives`. A room's creature may have `presentUntil` (a
  flag), after which it has left play (format 52). A merchant has `merchant: { stock, minutes }`:
  catalogue gear, and the minutes a trade takes (1–60).
- **Passage:** `id`, `between` two rooms, `description`; optional `door`
  (`state` stuck, opened by a `force` check; or locked, opened by any of
  `keyItemIds` (one or two keys), a `pick` check and a `break` check), `trap`
  (`find: { dc }`, as the search rolls Perception or Investigation; a `disarm`
  check, `trigger` text, a saving throw, damage of an SRD 5.2 type and a defeat
  ending), `hidden: true`, `vertical` (`stairs`, `ladder` or `shaft`),
  `openWhen` and `closeWhen` (flags), and `presence` (below).
- **Presence (format 50).** A room or a passage may have `presence:
{ encounter, text }`: words added after its description only while that
  encounter is unsettled (not won, nor ended peacefully) and there, in the room
  or a room next to it, or, for a passage, in the room it leads to from the
  character's side. A sound beyond a
  door ("Something growls beyond it.") or guards at their post go once the fight
  is won, has withdrawn or has moved away. The validator refuses one whose
  encounter is never in reach.
- **Check:** a `skill` (any in `SKILLS` in `src/class-5e.ts`: SRD 5.2's skills
  but Performance) or `ability`, with a `dc` from 5 to 30; or `approaches`, 2–4
  such, each a different skill, ability or tool. An approach may have
  `advantage` and `disadvantage` (1–4 circumstances each: `holds` an item,
  `discovered` a feature, `won` an encounter or a `flag`, each with a `name` and
  optional `not: true`). A Dexterity approach may name
  `"tool": "thieves-tools"`, only on a pick or a disarm. A Strength approach
  (Athletics or Strength) may be marked `"movement": "climb"` or `"jump"`, which
  a Thief makes with Dexterity (Second-Story Work). A check may have a `retry`:
  a damage cost, an item cost (a tool) or `after` a circumstance. A feature's
  check may have `noRollWhen`, a circumstance that decides it (format 51). Any
  check but a trap's find may have `bands`: any of `failure-by-5`, `failure`, `success`
  and `success-by-5`, each with optional `text`, `noisy: true` (raises the
  alarm) and up to six `effects`: `discovery`, `item` (reveals a hidden item),
  `damage`, `open` or `close` (a passage) and `set` (a flag).
- **Encounter:** `id`, `opponents`, `defeatEndingId` and optional
  `victoryEndingId`. An opponent names a bestiary `monster` (with an optional
  `name` and `description`) or gives its own name, description and SRD 5.2
  `statBlock`; it may have an `icon` (from `src/icons-5e.ts`), `boss: true`
  (exempt from the gate's one-hit-kill cap and never removed by a fight action),
  a `surrender` (description, topics and optional `xp`) and `reacts: true`. The
  encounter may have `bypassXp` (1–10,000, for slipping past it),
  `sneakAgain: true`, `lurking: true`, a `reaction` (each attitude's `options`
  and `text`, optional `peacefulXp`, `parley`, `toll` and `trade`; see
  [talk-and-stealth.md](talk-and-stealth.md#reaction-rolls)), `sets` (flags for
  `won`, `bypassed`, `peaceful` and `fled`). A stationary encounter can
  appear on `presentWhile` and withdraw on a different `presentUntil` flag.
  A moving encounter uses `movesTo` (`{ roomId, when }`).

## Handouts

In adventure format 55 a room feature with a `discovery` may have one
[handout](../module-authoring.md#designing-handouts). The feature supplies its
module-wide id, name and room. Use `description` for what is visible on arrival.
Give the picture a short accessible `label` (1–160 characters). **Read
description**, the record of the discovery and the DM all use the same
`discovery` (1–2,000 characters). Include exact inscriptions, positions,
counts and other evidence so a player can work from the words alone.
Both fields need single-line text without leading or trailing whitespace.

```json
{
  "id": "plaque",
  "name": "Wall plaque",
  "description": "A bronze plaque hangs beside the arch.",
  "discovery": "A star hangs above the inscription “KEEP THE WATCH”. A tiny crescent is stamped at the lower right edge.",
  "handout": {
    "file": "watch.png",
    "label": "Bronze watch plaque with a star and an inscription"
  }
}
```

Examine reveals an unchecked discovery. For a checked feature follow the
outcome's `discovery` effect, including retries and checks settled without
a roll. An Examined mark, visit, unrelated flag or DM narration cannot grant
access. The browser requests the validated picture from the local server
only for a discovery in the active session. When an examination reveals
several, the first opens and all are in the journal. Examining again can
reopen a picture. Viewing or recalling it never rolls, retries, operates
a mechanism or earns a conclusion.

### Export and package

Place the PNG in a directory named for the module id beside the JSON. For
example, `tests/fixtures/plaque-hall.json` uses
`tests/fixtures/plaque-hall/watch.png`. Use a lowercase ASCII filename starting
with a letter, with digits and single hyphens between words allowed, at most
48 characters before `.png`. Use a regular file and directory. Windows device
names, links, paths and URLs are refused.

Export original art as a stripped, static, non-interlaced 8-bit RGB or RGBA
PNG with only IHDR, IDAT and IEND chunks. Allow 256–4096 pixels per side,
at most 8,388,608 pixels and 12 MiB per picture, 72 MiB of distinct files
per module. The loader checks every reference and decodes every PNG before
launch. A request for a complete IDAT or IEND chunk can mean extra metadata.
Re-export without profiles, timestamps or other ancillary chunks.

For a shipped adventure commit the JSON and final PNGs together. In
`.npmignore` allow the folder and each referenced file individually.
For example, `adventures/5e/goblin-kings-gold.json` gives feature
`procession` the file `carved-procession.png`, so its entries include

```text
!adventures/5e/goblin-kings-gold/
!adventures/5e/goblin-kings-gold/carved-procession.png
```

Run `npm.cmd run check:package` to check that the package contains exactly
the referenced pictures and that the extracted server starts. Run
`npm.cmd test -- --modules goblin-kings-gold` with your own module id and
[refresh recorded verdicts](balance-gate.md) if stale.

Start a fresh adventure after editing content. Changing the loaded module or
even replacing a PNG at the same path changes the continuation digest.
Restart the launcher to load the new bytes. Saves and traces recover access
from discoveries without storing copies of the pictures or zoom settings.
The module version applies even to adventures without art. Move older files
aside when named by the loader. Handouts leave save, library and trace
formats unchanged.

### Try the fixture

From the repository root in PowerShell 7 with Node 24 and dependencies
installed, run the ready-made example. No API key is needed.

```powershell
npm.cmd run build && node tests/fixtures/play-mechanism.mjs tests/fixtures/plaque-hall.json .scratch/plaque-ready/characters.json 0
```

[Try the browser steps](#inspect-the-plaque) or reproduce the same handout
in a fresh scratch folder. To see how the loader identifies a broken
reference, start with just the JSON and an empty picture directory.

```powershell
New-Item -ItemType Directory .scratch/plaque-guide/plaque-hall
Copy-Item tests/fixtures/plaque-hall.json .scratch/plaque-guide/
npm.cmd run build && node tests/fixtures/play-mechanism.mjs .scratch/plaque-guide/plaque-hall.json .scratch/plaque-guide/characters.json 0
```

The launcher stops before printing a URL. Check the module id, feature id
and filename in the error.

```text
Error: .scratch/plaque-guide/plaque-hall.json: plaque-hall feature plaque handout watch.png is missing or is not a regular file.
```

Supply the picture. To use the ready-made export, run
`Copy-Item tests/fixtures/plaque-hall/watch.png .scratch/plaque-guide/plaque-hall/`.

Alternatively, export a stripped RGBA PNG with this optional converter
installed only in the scratch folder. Replace the input with your own PNG
when preparing new art. Check the final lettering and colours in play.

```powershell
npm.cmd install --prefix .scratch/plaque-guide --ignore-scripts --no-save pngjs@7.0.0
node -e "
  const fs = require('node:fs')
  const { PNG } = require('./.scratch/plaque-guide/node_modules/pngjs')
  const image = PNG.sync.read(fs.readFileSync(process.argv[1]))
  fs.writeFileSync(process.argv[2], PNG.sync.write(image))
" tests/fixtures/plaque-hall/watch.png .scratch/plaque-guide/plaque-hall/watch.png
```

Launch the repaired copy with this command.

```powershell
npm.cmd run build && node tests/fixtures/play-mechanism.mjs .scratch/plaque-guide/plaque-hall.json .scratch/plaque-guide/characters.json 0
```

### Inspect the plaque

Both successful launches print `Open http://127.0.0.1:…` with a local port
and the library path. Use the URL printed for this run.

1. Open the URL, create a Fighter with the defaults and
   start **The Plaque Hall**. Examine the Carved procession for text alone.
2. Examine the Wall plaque. Enlarge it with **+**, find the crescent and
   choose **Read description**. Check “KEEP THE WATCH” and the crescent at
   the lower right. Choose **Show picture**, then **Close**. Expand
   **Items found** in **What happened** to see the Potion of Healing.
3. Examine the potion for text and the plaque again for the picture.
   Close it, go to Royal Doors and reload. The viewer stays closed.
   Under **Journal → Handouts**, open **Wall plaque — Gallery of Deeds**.
   It should appear once. Escape returns to its entry.
4. Close the journal, wait for the controls to be enabled, press Ctrl+C,
   rerun the launch command and continue the adventure. The same handout
   remains available. Use a new library path for a fresh run.

## Mechanisms

A feature may have a `mechanism`. Give the feature a stable module-wide
ID and use its description and optional discovery for observable clues.
Examining it costs nothing. Leave off the feature's own `check` and
`sets`. See the [freight lift fixture](../../tests/fixtures/freight-lift.json)
and its [walkthrough](../acceptance/freight-lift.md).

- Give the mechanism one to three independent `controls`. Each has a
  distinct `id`, two to twelve distinct `positions` (short descriptions
  of what the player can see), and zero-based `initial` and `solution`
  indexes. At least one starts away from its solution.
- For a bounded control give `forward` and `backward` button labels. Each press
  moves one position. The end positions omit the action that would go
  beyond the limit. Every step can be reversed, so every arrangement
  can reach the solution. On an [illustrated board](../illustrated-boards.md)
  with a placement target, a player can also choose any piece directly.
  Reserve the label `Place <stop label>` for each nonadjacent choice.
  Keep materials local to the mechanism.
- For a disc, supply a distinct `disc` label such as `left disc` in
  place of both button labels. Give it three to twelve different symbols
  as its `positions`, in forward order. A turn moves to the next or
  previous symbol, wrapping around at either end. Each direction
  therefore leads to a different symbol. The player sees the current
  symbol and both neighbouring choices. They can name the disc and
  either the direction or the destination shown on a button. The seal
  still takes a separate attempt. See the [royal doors fixture](../../tests/fixtures/royal-doors.json)
  and its [walkthrough](../acceptance/royal-doors.md).
- Give the mechanism an `attempt` label and `failure` and `success`
  text. Labels must be distinct within a room. Show evidence in the
  positions and leave the answer out of the labels. Failure holds the
  current positions and allows another try.
- Give the mechanism a `sets` flag reserved for success. Declare it in
  `flags` and use it as a local passage's `openWhen`. That passage must
  stay safe in both directions. It may have no door, trap, or closing
  effect. The controls must be reachable without opening their own gate.
- For a one-time consequence, add `disturbance` with a `control` ID and
  a zero-based `position` different from that control's solution. Warn
  the player in the feature description. Moving the control costs nothing.
  Testing in that position shows the disturbance's `failure` instead of
  the ordinary failure. Only the first such test adds its `text` and
  sets its dedicated `sets` flag. Use the flag for one other room's
  encounter via `presentWhile` and for a lasting `changed` description.
  The called encounter cannot withdraw on another flag (`presentUntil`).
  It cannot be the alarm, move or withdraw another encounter, or open or
  close a passage. See the [drawbridge fixture](../../tests/fixtures/drawbridge.json)
  and its [walkthrough](../acceptance/drawbridge.md).

The engine offers `operate` with one current operation ID through the
action list and DM tools. A new adjustment or attempt expires all earlier
IDs on that mechanism. Treat IDs as opaque. The browser places each
action on the feature named by `control.featureId` and restores focus
with `control.focusKey`, which stays stable across adjustments.
Successful activation sets the flag once and
withdraws all operations. Saves and traces preserve progress. The balance
harness chooses legal operations using the authored solution. Its victory
shows that the route works. Check the clarity of the clues with players.

### Illustrated sockets

Adventure format 55 adds an optional `mechanism.visual`. The
[Inverted lockers](../../adventures/5e/golden-eel.json) bind the probe to
`rail` and `height`. **Examine** opens the interactive view directly.
The first examination earns the handout. Reopening the view adds no
adventure action. **Text controls** expands the alternative actions
even before examination. Journal recall remains read-only.

- Set `kind` to `sockets` and `handout` to the feature ID of the
  [packaged handout](#handouts). Use a 2:1 PNG with square halves.
  Centre the rotating stamp on the left half and paint the sockets on
  the fixed right half. Leave out the probe, dent and impression.
  Describe the original orientation, identifying details and wires in
  the discovery. Put the consequence of pressing a wired stud in
  `warning`, which appears before a disturbance.
- Bind `columns.control` and `rows.control` to distinct control IDs.
  List one short distinct `labels` entry and one `centres` coordinate
  for every position in control order. Measure from the left or top
  of the right panel in thousandths. Centres must be 170 to 830 and
  at least 340 apart so the touch targets stay separate.
- These bounds fit two stops per axis. Every row and column pair is
  a legal destination. A neighbour uses the existing slide action.
  The opposite corner offers one `Move probe to <row> <column>` action
  that sets both controls together. Keep these names distinct from
  other actions in the room. Never add a second solution or an
  intermediate stop. Only the separate attempt tests the setting.
- Set `effects.failure` to `impression`, `effects.success` to
  `release` and `effects.disturbance` to a `dent` (the `type`)
  with `x` and `y` each from 40 to 960 in the same units. This panel
  requires a disturbance. Keep its trigger and the solution in the
  existing mechanism rules.
- Check both rotations, every socket and the separate attempt on a
  narrow screen, with zoom, keyboard and touch. Cancel a drag and
  confirm that no move occurred. Compare text positions with the probe,
  try the blind stud, then replay the quiet and noisy routes separately.
  Reopen the save after a disturbance to check the dent and encounter.

### A working shutter

The locker stamp turns for local inspection. Its angle never enters
the save. The [Shutter test](../../adventures/5e/smugglers-lantern.json)
uses a **bound rotation**. Each turn moves one step on the named disc,
just like the text buttons. Position zero must match the sample.
Describe the next three positions in clockwise order.

```json
{
  "kind": "shutter",
  "handout": "study",
  "rotation": "plate",
  "sample": { "x": 146, "y": 220, "width": 300, "height": 450 },
  "target": { "x": 544, "y": 215, "width": 306, "height": 460 }
}
```

Use the feature ID that grants the handout, even when another feature
hosts the mechanism. Players can turn the shutter by text before
examining the study. The picture becomes available after discovery.

- Paint two separate squares seen straight on from the lamp. Measure
  each rectangle from the top left, in thousandths of the image width
  for `x` and `width` and height for `y` and `height`. Crop to the edges
  of the plate and centres of the chalk lines. The sample supplies a
  second, movable copy centred on its own pivot.
- Clip the sample's upper left corner one quarter of the way along
  each edge. Centre the hole halfway down the left side, about one
  eighth of a side in. Leave the chalk outline empty. Describe both
  shapes and the ring in the discovery, with no instructions for solving.
- Check all four settings against the text, including both wraps. Only
  casting the shadow projects the clipped shape and light. Check the
  spot after a wrong cast and a restart. Turning again should clear the
  projection. Verify the ladder stays free after a successful cast.

### Three emblem discs

The [Royal seal](../../adventures/5e/goblin-kings-gold.json) uses the
same wrapping turn controls as the shutter. Bind the three disc IDs in
left-to-right artwork order, once each.

```json
{
  "kind": "discs",
  "handout": "seal",
  "rotations": ["left", "centre", "right"]
}
```

- Each disc has one each of `hammer`, `pick` and `crown` in its own
  forward order. This panel supplies those three symbols. Keep the
  starting positions and solution on the controls.
- Use a front-facing 3:2 handout. Centre a figure in each third and
  leave the bottom 13% for the tops of the three empty housings.
  Align the centres horizontally at 1/6, 1/2 and 5/6 of the width.
  Each wheel spans about one fifth of the picture width. Keep emblems,
  gold lines and the sliding bolt out of the background. Describe the
  inscription, figures and tools from left to right in the discovery.
- Check that each pair of arrows names the next emblems and wraps
  both ways. Compare a text turn with a tap at narrow width. Only
  pressing the seal tests the arrangement. Fail once, change a disc
  and restart. The gold lines should still be visible, even after the
  bolt slides clear. Solve on the first press in a fresh run and check
  that no gold lines appear.

## What the validator refuses

Unknown references and malformed fields are refused with a message naming them.
These are the design constraints behind the rest:

- **Reachability.** Every room is reachable from the start. Each essential room
  (one whose fight ends the adventure in victory), and some exit, must be
  reachable without a check or trap, or through checks every band of which
  leaves a way forward (a door's success opens it; a band's `open` opens a
  hidden passage). A locked door counts as open when one of its keys can be
  reached that way and is not hidden in a feature with a check. A key
  carried by an opponent counts only where its encounter is sure to be met,
  including after a move. A band no
  character of the module's maximum level can roll at its DC doesn't count, and
  an authored band nobody can roll is refused. A passage any band, use or flag
  can close is never counted on, and a closer that can cut off an essential room
  or every exit is refused. A check only thieves' tools make is never counted
  on, as the character may carry none. A way a use opens counts only once the
  feature's room and the item are reached for sure: the item in plain sight or
  hidden in a feature with no check, not carried by an opponent, and not used up
  first. A way only a use that costs coin opens is never counted on, as the
  character may not have the coin. An item hidden in a feature with a check
  must be revealed by some band, and a hidden passage opened by a band or a
  use.
- **Sure flags.** Rooms reached and flags set for sure are grown together until
  neither changes, and the reachability rules are checked over them. A flag is
  set for sure by entering a room reached, examining its features, taking its
  items (not those hidden in a feature with a check or carried by an opponent)
  and ending its fight, and by a check reached for sure every band of which sets
  it. Solving a reachable mechanism also counts. Disturbing it requires
  a particular mistake, so its disturbance flag never counts as sure.
  A fight's flag is sure only when every final outcome sets it: `won`, and
  `peaceful` too when the fight is reaction-eligible. Slipping past or fleeing
  leaves a fight unresolved, so `bypassed` and `fled` flags are never counted
  on. A way only an unsure flag opens is never counted on. Every declared flag
  must be set by something and used by something. A hidden passage can't have
  `openWhen` (bands open hidden passages; flags open visible ones), and no
  passage opens and closes on one flag. A topic that `gives` can't be withdrawn
  or wait on an unsure flag. Only the alarm sets the alarm's flag.
- **Avoidable rooms and routes.** Only a long module's room may be `avoidable`.
  An avoidable room lies off every declared route and never holds the victory
  fight. In a long module every room must reach an exit by passages nothing can
  close, so a hurt character can leave with what it found. A long module has at
  least two regions, each with a rest site. Regions are all or nothing: every
  room names one, or none does.
- **Fight actions.** A fight action needs a room where a fight is fought. Its
  approaches name no tool, movement or circumstance; a band has at most two
  effects, a removal stands alone, and a condition is prone (for 1 turn),
  poisoned or paralysed. One that can remove an opponent is once per adventure,
  and never in a room where a boss may be fought or where an opponent carries a
  door's key or an item a use needs (removed, it would strand the character as a
  lost key does).
- **Reactions and surrender.** A reaction-eligible encounter's fight can't end
  the adventure, and none of its opponents may be mindless (Undead, or morale
  `"never"`). No band is hostile, and every band offers `attack` or `let-pass`,
  so the reaction can always end. A parley, toll or trade is authored exactly
  when some band offers it; a parley has 1–3 approaches of Persuasion, Deception
  or Intimidation, a shift is ±1 to ±4, and `surprise-attack` is only on
  `failure-by-5`. `reacts` needs a reaction. A surrender can't be on a mindless
  opponent or one whose fight ends the adventure; only a surrender's topics
  give, each item they give is one the opponent carries, and no item is given
  twice. An item carried by an opponent whose fight ends the adventure is
  refused, as its body is never searched.
- **Wandering encounters.** A wandering encounter sits in no room and has no
  victory ending, `bypassXp`, `sneakAgain`, `lurking`, reaction or surrendering
  opponent. A region table's chance is at least its number of entries, and no
  encounter is in two entries. No room may be held by two encounters.
- **Treasure and magic items.** Treasure, coin and gear are hidden in a feature
  or carried by an opponent, never in plain sight. Findable coin, gems and art
  count toward the budget. The module's length and maximum recommended level
  set both the budget and the allowed number of gems and art objects.
  Each item's tier must be allowed at that level (see
  [treasure.md](treasure.md#treasure)). Magic items come only when the module's
  maximum level is 3 or more: one any class may use (a wand is one) and one
  caster-only item in the caster slot, each no lower than its own minimum level;
  none that any class may attune. A scroll is of a spell the game knows, not a
  cantrip or a reaction spell. A bestiary opponent's loot must be something its
  treasure type could produce. A merchant stocks no magic item, no rare gear and
  uncommon gear only when the module's lowest recommended level is 3 or more;
  one merchant per room.
- **Doors, traps and tools.** A stuck door takes only a force check; a locked
  one any of a key, a pick and a break, never a force. A pick is a Dexterity
  check with thieves' tools, and only a pick or a disarm may name them. A
  retry's `after`, and a `noRollWhen`, can't be `not` (it could never change
  back); a retry's item cost is a tool the check's own advantage doesn't need;
  its damage ending is a defeat.
- **Ids and names.** No id may be a catalogue item's (such as `longsword`), as
  those name the character's own gear. Features, items, doors, traps, creatures
  and topics have unique ids. Names the player types must be unique ignoring
  case: features in a room, opponents in an encounter, doors, and a creature's
  topics.
