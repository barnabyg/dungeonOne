/** Original local illustrations. See market/README.md for provenance. */
import { readFile } from "node:fs/promises";
import { magicOf, type CatalogueId } from "./equipment-5e.js";
import { supplyKey, type HeldMagicItem } from "./magic-items-5e.js";

// Only match the full find ID. A similarly named object in another dungeon
// must never stand in for a trophy the player hasn't brought home.
const treasures = new Map([
  ["goblin-kings-gold/crown", "crown"],
  ["goblin-kings-gold/horn", "horn"],
  ["goblin-kings-gold/turquoise", "turquoise"],
  ["goblin-kings-gold/agate", "agate"],
  ["iron-maw/bracer", "bracer"],
  ["iron-maw/cap", "cap"],
  ["drowned-cathedral/amber", "amber"],
  ["drowned-cathedral/badge", "badge"],
  ["drowned-cathedral/clapper", "clapper"],
  ["drowned-cathedral/garnet", "garnet"],
  ["drowned-cathedral/pearl", "pearl"],
  ["giants-banquet/bowl", "bowl"],
  ["giants-banquet/collar-garnet", "collar-garnet"],
  ["giants-banquet/seahorse", "seahorse"],
  ["last-furnace/gold-hilt", "gold-hilt"],
  ["last-furnace/seal-garnet", "seal-garnet"],
  ["last-furnace/seal-pearl", "seal-pearl"],
  ["smugglers-lantern/lantern-lens", "lantern-lens"],
  ["smugglers-lantern/lantern-quartz", "lantern-quartz"],
  ["smugglers-lantern/lantern-turquoise", "lantern-turquoise"],
  ["golden-eel/compass", "compass"],
  ["golden-eel/pearl-brooch", "pearl-brooch"],
  ["starless-menagerie/amber-eye", "amber-eye"],
  ["starless-menagerie/garnet-eye", "garnet-eye"],
  ["starless-menagerie/sapphire", "sapphire"],
]);

export const MARKET_ART = [
  "stall",
  "shield",
  "potion-of-healing",
  "mace",
  "shortbow",
  "light-crossbow",
  "longbow",
  "arrows",
  "bolts",
  "dagger",
  "club",
  "quarterstaff",
  "shortsword",
  "longsword",
  "greatsword",
  "thieves-tools",
  "leather",
  "studded-leather",
  "chain-shirt",
  "breastplate",
  "chain-mail",
  "plate",
  "potion-of-greater-healing",
  "scroll-cure-wounds",
  "scroll-magic-missile",
  "scroll-guiding-bolt",
  "scroll-aid",
  "scroll-mirror-image",
  "scroll-spiritual-weapon",
  "scroll-scorching-ray",
  "scroll-spirit-guardians",
  "scroll-lightning-bolt",
  "scroll",
  "wand",
  "pearl-of-power",
  "valuables",
  ...treasures.values(),
].map((key) => `/market/${key}.webp`);

export function treasureArt(id: string) {
  return marketArt(treasures.get(id) ?? "valuables");
}

export function gearArt(...ids: CatalogueId[]) {
  return marketArt(...ids.map((id) => magicOf(id)?.base ?? id));
}

export function magicItemArt(item: HeldMagicItem) {
  if (item.potion || item.scroll) {
    const art = marketArt(supplyKey(item));
    return item.scroll && !art.length ? marketArt("scroll") : art;
  }
  return marketArt(
    item.casterItem === "pearl-of-power" ? item.casterItem : "wand",
  );
}

/** A bundle presents the same objects as its separate parts. */
export function marketArt(...keys: string[]) {
  return keys
    .map((key) => `/market/${key}.webp`)
    .filter((url) => MARKET_ART.includes(url));
}

/** Resolve only exact registered URLs, never arbitrary request paths. */
export function readMarketArt(url: string) {
  const file = MARKET_ART.find((path) => path === url);
  return file ? readFile(new URL(".." + file, import.meta.url)) : undefined;
}
