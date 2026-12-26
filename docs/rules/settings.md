# Settings

The Settings page (the gear button, **Settings**, at the end of the header)
changes how the game plays; its **Back to …** button returns to the adventure,
sheet or character list it was opened from. Its choices are kept in
`settings.json` beside the character library; with no file every setting is at
its default. The balance gate, the harness, the career simulation, the DM
evaluations and new CLI runs use the defaults. They reflect the difficulty
the game is balanced for. There are no presets, only each setting and
**Reset to defaults**. Characters are not marked for having played on other
settings.

**Each adventure keeps its settings.** Starting an adventure copies every
setting into its session, and it plays by that copy to the end, through reloads
and restarts. A change made during an adventure applies from the next one.
Between adventures the character sheet shows the settings of the moment.

**Trace replay** uses the full set of settings recorded at the start of the
session, even for the opening turn. Replay refuses a trace with missing,
unknown or invalid settings.

**The file.** A setting missing from `settings.json` is at its default. A file
that isn't valid JSON, names an unknown setting, holds a value its setting
doesn't offer or is in another format version is refused with a message naming
it: move it aside to play at the defaults.

**The Dungeon Master's model** is a menu of the models OpenAI's model list
offers the launch's `OPENAI_API_KEY`, fetched when Settings first opens and
kept for the launch. It offers the GPT 5 and later families and the o series,
since they take a thinking level, and leaves out image, audio, realtime,
transcription, speech, search, live, Codex, `-pro`, moderation and embedding
models, aliases such as `chat-latest`, and dated snapshots. The default and the
current model are always offered. Without a key, or when the list can't be
fetched, the menu offers only those and says why. Since the list changes, the
file may name any well-formed model id.

**The Dungeon Master's thinking level** is sent as the model's reasoning
effort; Model default sends none, so the model uses its own. Models take
different levels, and OpenAI's model list doesn't say which, so the server
learns them by asking the model for a level it may not take (minimal, then
none, then max) and reading the levels OpenAI's refusal lists. It does this
when a model is first shown or chosen and keeps the answer for the launch.
Settings then offers that model only Model default and the levels it takes.
Choosing a model that doesn't take the saved level puts the level back to
Model default and says so. When the levels can't be learned, every level is
offered with a note, and the next Settings open tries again. A saved level
the model doesn't take, from a file written earlier, is shown with a warning.
In play, a level the model refuses gets a reply that names the model and level
and points to Settings. A call waits 30 s, 60 s at High and 120 s at Extra high
or Maximum.

| Setting                   | Choices                                                                                      | Default         | Rules                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------- |
| Carrying capacity         | Strength × 5, × 10, × 15 or × 20 lb, or unlimited                                            | × 15            | [Gear](gear.md#carrying-capacity)                                                   |
| Treasure found            | 50%, 75%, 100% or 150% of coin taken and of gems' and art's value                            | 100%            | [Gear](treasure.md#treasure), [Characters](characters.md#leaving-coin-and-settling) |
| Items found               | Normal, or Scarce: each potion, gear, scroll or wand missing with an even chance             | Normal          | [Gear](treasure.md#treasure)                                                        |
| Merchant prices           | × 0.5, × 0.75, × 1, × 1.5 or × 2 the catalogue price                                         | × 1             | [Gear](gear.md#trading-with-merchants)                                              |
| Merchant buy-back         | 25%, 50%, 75% or 100% of catalogue, capped at 50%                                                 | 50%             | [Gear](gear.md#trading-with-merchants)                                              |
| Starting coin             | 0, 10, 25 or 50 gp, given when a new character is saved                                      | 0 gp            | [Characters](characters.md#leaving-coin-and-settling)                               |
| Short rests per adventure | 0, 1, 2, 3, 4 or unlimited (per region in a long module)                                     | 2               | [Rests](combat.md#rests)                                                            |
| Long rest at rest sites   | On or Off (no long rest anywhere)                                                            | On              | [Rests](combat.md#rests)                                                            |
| Last Stand                | Off, DC 11, DC 10 or Automatic (no death save)                                               | DC 11           | [House rules](house-rules.md)                                                       |
| Opponent hit points       | 75%, 100%, 125% or 150% of the stat block's, rounded up                                      | 100%            | [Combat](combat.md#combat)                                                          |
| Wandering encounters      | Off, Normal or Double chance (up to 100)                                                     | Normal          | [Exploring](flags.md#wandering-encounter-tables)                                    |
| Fleeing draws attacks     | On or Off (no attacks, as after Disengage)                                                   | On              | [Exploring](exploring.md)                                                           |
| Morale                    | Never flee, Normal or Flee easily (each DC +2)                                               | Normal          | [Morale](talk-and-stealth.md#morale-and-surrender)                                  |
| Ability scores            | 4d6 drop lowest, standard array, point buy, or 4d6 drop lowest with one reroll               | 4d6 drop lowest | [Characters](characters.md#creating-a-character)                                    |
| XP rate                   | × 0.5, × 1, × 1.5 or × 2                                                                     | × 1             | [Characters](characters.md#experience-and-levels)                                   |
| Dungeon Master model      | OpenAI's listed models (see above)                                                           | `gpt-6-luna`    | The OpenAI model the AI DM answers typed messages with; the session file records it |
| Dungeon Master thinking   | Model default, then those of None, Low, Medium, High, Extra high and Maximum the model takes | Model default   | How hard the AI DM's model reasons before it answers; the session file records it   |

**Sound** is on the Settings page too, but it is not a setting: it is the
header's mute button and volume slider again, kept by the browser rather than in
`settings.json`, applied at once (in an adventure too) and left alone by **Reset
to defaults**. With `--no-sound` the page says sound is off for this launch and
has no sound controls.
