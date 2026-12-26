/** Original local illustrations. See market/README.md for provenance. */
import { readFile } from "node:fs/promises";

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
].map((key) => `/market/${key}.webp`);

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
