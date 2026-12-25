// A long level-one module at both limits. The inline rat carries one
// of the five valuables and part of the 20 gp in coin.
import { randomUUID } from "node:crypto";
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";
import { validateModule } from "./bestiary.mjs";
import { longTunnelsFile, room } from "./modules.mjs";

export function treasureTunnelsFile() {
  const file = structuredClone(longTunnelsFile);
  file.id = "treasure-tunnels";
  file.title = "The Treasure Tunnels";
  file.recommendedLevels = { min: 1, max: 1 };
  file.endings.push({
    id: "loot",
    kind: "escape-with-loot",
    title: "Out with the loot",
    text: "You climb the stair with your finds.",
  });
  file.flags = ["horn-taken"];
  const alcove = room(file, "alcove");
  alcove.features[0].discovery = "The chest has a velvet lining.";
  alcove.features.push({
    id: "niche",
    name: "Wall Niche",
    description: "A ledge lies in shadow above the chest.",
    discovery: "A recess runs along the back of the ledge.",
    changed: [{ when: "horn-taken", description: "The ledge is bare." }],
  });
  file.passages.find(({ id }) => id === "stair-to-cellar").door = {
    id: "cellar-door",
    name: "Cellar Door",
    description: "A narrow door with an iron lock.",
    state: "locked",
    keyItemIds: ["cellar-key"],
  };
  alcove.items.push(
    {
      id: "cellar-key",
      name: "Cellar Key",
      description: "An iron key.",
      kind: "key",
      hiddenIn: "iron-chest",
    },
    {
      id: "crown",
      name: "Copper Crown",
      description: "Etched birds circle the band.",
      kind: "treasure",
      treasure: "art-25gp",
      hiddenIn: "iron-chest",
    },
    {
      id: "horn",
      name: "Drinking Horn",
      description: "The silver rim bears a family crest.",
      kind: "treasure",
      treasure: "art-25gp",
      hiddenIn: "niche",
      sets: "horn-taken",
    },
    {
      id: "agate",
      name: "Blue Agate",
      description: "Pale bands cross the stone.",
      kind: "treasure",
      treasure: "gem-10gp",
      hiddenIn: "iron-chest",
    },
  );
  const cellar = room(file, "rat-cellar");
  cellar.features[0].discovery = "Something glints under the sacks.";
  cellar.items.push(
    {
      id: "quartz",
      name: "Quartz",
      description: "A clear crystal.",
      kind: "treasure",
      treasure: "gem-10gp",
      hiddenIn: "gnawed-sacks",
    },
    {
      id: "azurite",
      name: "Azurite",
      description: "A deep blue stone.",
      kind: "treasure",
      treasure: "gem-10gp",
      hiddenIn: "giant-rat",
    },
    {
      id: "pouch",
      name: "Pouch",
      description: "A pouch of silver.",
      kind: "coin",
      coins: { sp: 199 },
      hiddenIn: "gnawed-sacks",
    },
    {
      id: "rat-coin",
      name: "Silver Piece",
      description: "A silver piece caught in the fur.",
      kind: "coin",
      coins: { sp: 1 },
      hiddenIn: "giant-rat",
    },
  );
  return file;
}

// Keep the manual walkthrough and browser test on the same first adventure.
export function startTreasureTunnels(libraryPath) {
  return startFifthBrowserServer({
    libraryPath,
    seed: 1,
    adventures: [validateModule(treasureTunnelsFile())],
    qualifies: () => true,
  });
}

if (import.meta.main) {
  const libraryPath = `.scratch/treasure-${randomUUID()}/characters.json`;
  const server = await startTreasureTunnels(libraryPath);
  process.stdout.write(`Open ${server.url}\nLibrary: ${libraryPath}\n`);
  process.once("SIGINT", () => server.close());
}
