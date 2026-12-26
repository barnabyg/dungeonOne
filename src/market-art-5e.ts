/** Original local illustrations. See market/README.md for provenance. */
import { readFile } from "node:fs/promises";
import { magicOf, type CatalogueId } from "./equipment-5e.js";
import type { HeldMagicItem } from "./magic-items-5e.js";

// Only match the full find ID. A similarly named object in another dungeon
// must never stand in for a trophy the player hasn't brought home.
const treasures = new Map([
  ["goblin-kings-gold/crown", "crown"],
  ["goblin-kings-gold/horn", "horn"],
  ["goblin-kings-gold/turquoise", "turquoise"],
  ["goblin-kings-gold/agate", "agate"],
  ["iron-maw/bracer", "bracer"],
  ["iron-maw/cap", "cap"],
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
  "chain-mail",
  "plate",
  "potion-of-greater-healing",
  "scroll-cure-wounds",
  "scroll-magic-missile",
  "scroll-guiding-bolt",
  "scroll-aid",
  "scroll-mirror-image",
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
  if (item.potion) {
    return marketArt(item.potion);
  }
  if (item.scroll) {
    const art = marketArt("scroll-" + item.scroll);
    return art.length ? art : marketArt("scroll");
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
