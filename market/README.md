# Town market illustrations

Original artwork made for Dungeon One with OpenAI's built-in image generation
tool. No third-party art or additional credits were used. The only reference
for background removal was the original treasure sheet made for this game.
The rules and equipment retain their [SRD 5.2 attribution](../README.md).

The shopkeeper and stall form one panoramic painting. The shield and healing
potion reappear on the counter. Four sheets of nine objects were painted as
transparent sprites. The level-four and level-five additions use a separate painting of
a breastplate and a sheet of scrolls with distinct clasps. Each object was
exported separately with FFmpeg as a 240 × 240 WebP. The scene uses a 1440 × 480 WebP. The browser crops the scene around
the shopkeeper on small screens.

Use the same illustration in stock, comparison, inspection and possessions.
Bundles pair the weapon with its ammunition. Enhanced gear shares its base
item's painting. Scrolls in stock have different seals, other spells use
a plain scroll and wands share one painting. Unknown valuables use a purse.
Match named treasures by full adventure and item ID, only for a character
who still holds the find. Keep these separate from adventure handouts.

Register each local file in `src/market-art-5e.ts`. Name stock pictures after
their catalogue or supply key, including the `scroll-` prefix for spells.
Name each campaign trophy picture after its item ID. `npm.cmd run check:package`
checks the current catalogue, campaign finds and packaged launcher responses.
