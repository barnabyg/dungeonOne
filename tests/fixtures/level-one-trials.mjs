// Two-room trials put each fight one move from safety. Only encounter XP
// is at stake. The coin gives the balance harness a goal behind the fight.

import { FIFTH_ADVENTURE_FORMAT } from "../../dist/adventure-5e.js";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";
import { validateModule } from "./bestiary.mjs";

const rug = {
  id: "loose-rug",
  name: "Loose Rug",
  description: "A corner of the rug under the king's boots lies within reach.",
  fightAction: {
    once: "fight",
    check: {
      approaches: [
        { skill: "athletics", dc: 10 },
        { skill: "acrobatics", dc: 10 },
      ],
    },
    bands: {
      failure: { text: "The king plants his feet as you pull." },
      success: {
        text: "You pull the rug from under the king's boots.",
        effects: [{ type: "condition", condition: "prone", turns: 1 }],
      },
    },
  },
};

export function trial(monster, potions = 0, boss = true) {
  const nest = monster === "spider";
  const title = nest ? "Webbed Shaft" : "Throne Room";
  const opponent = nest
    ? { id: "spider", monster }
    : {
        id: "grubnak",
        monster,
        ...(boss ? { boss: true } : {}),
        name: "King Grubnak the Magnificent",
        description:
          "Grubnak pushes his oversized crown above his eyes as he draws a fine blade from the folds of a trailing cloak.",
      };
  return validateModule({
    kind: "dungeon-one-5e-adventure",
    formatVersion: FIFTH_ADVENTURE_FORMAT,
    id: "trial-" + monster,
    title: title + " Trial",
    objective: "Recover the silver piece and return to the entrance.",
    recommendedLevels: { min: 1, max: 1 },
    difficulty: "medium",
    startRoomId: "entrance",
    rooms: [
      {
        id: "entrance",
        name: "Entrance",
        at: [0, 0],
        exit: true,
        description: "Daylight reaches the foot of the stair.",
        features: [],
        items: Array.from({ length: potions }, (_, index) => ({
          id: "potion-" + index,
          name: "Potion of Healing " + (index + 1),
          kind: "potion-of-healing",
          description: "A stoppered vial of red liquid.",
        })),
      },
      {
        id: "arena",
        name: title,
        at: [1, 0],
        description: nest
          ? "Silver strands catch the light above a tangled pack."
          : "A red rug leads to the throne.",
        encounterId: "guard",
        features: [
          {
            id: "purse",
            name: "Purse",
            description: "A purse hangs from a nail.",
            discovery: "Something clinks inside.",
          },
          ...(nest ? [] : [rug]),
        ],
        items: [
          {
            id: "silver",
            hiddenIn: "purse",
            name: "Silver Piece",
            kind: "coin",
            coins: { sp: 1 },
            description: "One tarnished coin.",
          },
        ],
      },
    ],
    passages: [
      {
        id: "approach",
        between: ["entrance", "arena"],
        description: nest
          ? "Silk hangs across the shaft."
          : "Bronze doors stand open.",
        presence: {
          encounter: "guard",
          text: nest
            ? "A few strands tremble."
            : '"Even the mountain bows to Grubnak!" a voice boasts.',
        },
      },
    ],
    encounters: [
      { id: "guard", opponents: [opponent], defeatEndingId: "fallen" },
    ],
    endings: [
      {
        id: "loot",
        kind: "escape-with-loot",
        title: "Silver recovered",
        text: "You leave with the silver.",
      },
      {
        id: "retreat",
        kind: "escape-without-loot",
        title: "Empty pockets",
        text: "You leave empty-handed.",
      },
      {
        id: "fallen",
        kind: "defeat",
        title: "Defeat",
        text: "Your expedition ends here.",
      },
    ],
  });
}

export const startTrials = (libraryPath, seed) =>
  startFifthBrowserServer({
    libraryPath,
    seed,
    adventures: [trial("spider"), trial("goblin-warrior")],
    qualifies: () => true,
  });

if (import.meta.main) {
  const [libraryPath, seed] = process.argv.slice(2);
  const server = await startTrials(libraryPath, Number(seed));
  process.stdout.write(`Open ${server.url}\nLibrary: ${libraryPath}\n`);
  process.once("SIGINT", () => server.close());
}
