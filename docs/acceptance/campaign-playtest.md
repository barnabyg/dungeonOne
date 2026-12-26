# Uncoached campaign play · #794

## Start without a guide

Use PowerShell 7 at the repository root on Windows with Node 24, npm 11 and a
desktop browser. Leave `OPENAI_API_KEY` unset for button play. Set it for
typed play with the AI Dungeon Master. This creates a fresh library.

```powershell
$p = Join-Path .scratch ("playtest-794-" + [guid]::NewGuid() + "/characters.json")
.\run.bat --seed 1 --characters $p
```

1. In the browser create a character. Read the offers on the sheet, pick
   one and explain what you expect to do there.
2. At a fork or obstacle, say what you see and what you would try **before**
   acting. What makes a risk worth taking? If surprised, what would you try
   next? Record how you knew when to leave.
3. On returning alive, compare **Purse** and **Unsold treasure** with what
   you expected. What would you keep, buy or do next? What moment would
   you tell someone about? Note any choice that felt too familiar.
4. To continue, wait for a complete reply and enabled controls. Press
   Ctrl+C and repeat only the launcher line with the same `$p`. Reopen your
   character and choose **Continue** if still adventuring.

**Stop here for uncoached play. Spoilers follow.**

## First observations before puzzle tuning

Two agents started in separate fresh contexts without a walkthrough. Each
played three adventures through the real browser with Playwright, offline,
using only the game's controls. The [fixture](../../tests/fixtures/play-mechanism.mjs)
offered one adventure at a time and bypassed qualification. Each run used
a disposable library with a new default Fighter at level 1 or a copy of
[Fighter Ada’s library for that level](../../tests/fixtures/libraries)
at levels 2–5. The launcher above gives a player the normal catalogue.

Both agents won all three trips and solved each puzzle on the first attempt.
Neither had to recover from a wrong setting. These were six individual
runs, with no human tester or live DM. Shopping plans below record intentions.
See the [browser journeys](campaign-journeys.md) for actual carry-over and
[preparation trials](campaign-preparation.md) for comparisons across seeds.

### First agent

**The Drowned Cathedral · level 3 · seed 6.** The three-colour braid led
to the bell stair and the carved fish marked a dry route through the stalls.
The tide drawing showed which port lay below the paving. The flap had to
swing away from its stop towards the sea. The agent noticed the sentry
warning, freed the diver’s hose, secured the cracked fourth link and fought
a Skeleton for the pearl. A glowing scabbard justified fighting the
Hobgoblin Warrior, though the ladder pedal went unused. Tiny tracks in wax
stood out. The chandelier left the Giant Wolf Spider on 1 HP. The Fighter
finished the brood and returned at full health with 350 gp in coin and
150 gp unsold. The agent was surprised the clapper was worth only 25 gp
beside the 100 gp pearl and would sell the pearl for a breastplate and shield.

**The Giant’s Banquet · level 4 · seed 1.** Flour prints and the Split Board
offered a way around the Ogre. The dresser chart alone gave the agent a
plate and pie worth four plums. The green hat and muffled toast led to
Nell. Her tip paid off with a +1 longsword despite a slip on the greased
rib. Two attacks with Action Surge finished Honeyjaw without the pepper
spoon. The fight felt easy. So did carrying the bowl in a light pack,
despite the warning. The agent took the awning out with 400 gp, the bowl
and seahorse worth 250 gp each, and a breastplate in mind.

**The Last Furnace · level 5 · seed 16.** On the runner drawing one chute
fed the whistle while the other crossed the stair. Two lugs could straddle
the ridge. The agent freed the smith and fought a Bugbear Warrior for
the +1 shortbow. The warning about the Veteran tipped the decision towards the
pipes and a potion. With mace, Action Surge, Second Wind, a potion and
Athletics on the ram, the Fighter won in round four at 37/44 HP. The
agent remembered the milk cart bell and would buy a breastplate and shield.
Even selling the 250 gp hilt and two 100 gp stones on top of 450 gp cash
would leave the Fighter 600 gp short of plate.

### Second agent

**The Smugglers’ Lantern · level 1 · seed 1.** Vera followed shells and
light, freed the sailor and found the turquoise by the knot. She avoided
the Mastiff. After seeing the spare shutter, the agent could match the
clipped corner and hole directly to the control text without studying the
shadow. The bucket, mace and Second Wind saw Vera through. The mail boat
turning away from the reef stayed with the agent. At 325 XP with 50 gp
and 35 gp unsold, the next priorities were a shield and armour.

**The Wreck of the Golden Eel · level 2 · seed 1.** Matching two bands
made the free crossing so obvious that paying 75 gp felt pointless. The
agent freed Pip, avoided the casks and used the canvas shortcut. The
gull’s feet, beak and nicked wing showed a half turn, carrying the marked
stud to the opposite corner. Mace and Action Surge beat the Wolf. Ada
returned at 20/20 HP with 350 XP, 50 gp and the compass. The agent
wanted a shield and remembered the dangling deckhand and the mooring pine
repeated on the case. Bringing the compass home seemed to promise more
than the joke about north pointing straight down.

**The Starless Menagerie · level 5 · seed 1.** The unbroken talon groove
cutting the paw print showed which animal came last. The agent traced its
path towards Reed and spotted the split upper socket. Helping the keeper
earned a crank, though the nearby drain made the ladder feel redundant.
The agent avoided the spring bow and Owlbear, targeted Spark before
Comet and used Second Wind. The practice star finished the fight for
17 damage with Athletics. Both rows of tooth marks and the search for a
wire in the night sky stood out. Ada left by the drain with 6,750 XP,
450 gp and another 450 gp in the sapphire and mask eyes. The agent would
buy chain mail and a shield.

## Repeated solutions and independent retests

The first agent could explain all three mechanisms, yet changing both
controls worked every time in the Cathedral, Banquet and Furnace. Rescues, rests, danger warnings and ways to
hit a guardian also began to feel familiar. The second agent found that
gong warnings ruled out choices in both the Eel and Menagerie.

At `622f31d` a fresh agent played both revised puzzles in Edge with
isolated libraries for Ada. At the Banquet (level 4, seed 1), the
scales showed tin worth one plum, brass two and the pie three. Brass
crossed the guide, ruling out brass and two plums before the first move.
Keeping tin and pressing **Next helping** twice before weighing opened
the Serving Hatch quietly. At the Furnace (level 5, seed 16), the dashed
crossing on the left avoided the whistle. Two sockets matched the fork
already fitted. Sliding left twice and testing worked. The agent found
both puzzles fair and the feedback clear. Repeating one button twice
still solved both.

At `88f76ce` the Furnace started shut with the thumb installed. Another
fresh agent used Edge offline with level-five Ada and seed 16. The Runner
section picture and **Read description** suggested the left runner
bridged the stair towards sand, with a whistle and wolf on the right.
The agent skipped examining the Pouring plate. The Test lip description
was dense but the sockets and rocking thumb suggested the fork’s outer
lugs. **Slide left**, **Fit the fork** and **Test a bead** dimpled the
sand and opened the Casting Stair at 44/44 HP on the first try. The
agent stopped there. These readings cover first choices. Recovery
after mistakes is covered separately in the [Furnace walkthrough](last-furnace.md).
