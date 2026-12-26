import {
  characterProfile,
  validateCharacter,
  type CharacterSheet,
} from "./character-5e.js";
import {
  equipItem,
  isShieldId,
  itemName,
  unequipItem,
  type CatalogueId,
} from "./equipment-5e.js";
import { loadout, shieldRefusal } from "./item-stats-5e.js";

function gearChange(sheet: CharacterSheet, action: string, item: string) {
  if (!isShieldId(item) || (action !== "equip" && action !== "unequip")) {
    throw new Error("Invalid town gear request.");
  }
  return action === "equip" ? equipItem(sheet, item) : unequipItem(sheet, item);
}

/** Resolve the command against the character inside the library write. */
export function changeTownGear(
  sheet: CharacterSheet,
  action: string,
  item: string,
) {
  const change = gearChange(sheet, action, item);
  if (change.refusal) {
    throw new Error(change.refusal.reason);
  }
  return validateCharacter({ ...sheet, ...change.gear });
}

/** Use the same change for the preview, including displaced gear. */
export function townGearActions(
  sheet: CharacterSheet,
  item: CatalogueId,
  equipped: boolean,
) {
  if (!isShieldId(item)) {
    return [];
  }
  const action = equipped ? "unequip" : "equip";
  const change = gearChange(sheet, action, item);
  const base = { item, name: itemName(item), action };
  const current = loadout(characterProfile(sheet));
  if (change.refusal) {
    return [
      {
        ...base,
        comparison: { current },
        reason:
          shieldRefusal(change.refusal.code, sheet) ?? change.refusal.reason,
      },
    ];
  }
  return [
    {
      ...base,
      stowed: equipped ? [itemName(item)] : change.replaced.map(itemName),
      comparison: {
        current,
        proposed: loadout(characterProfile({ ...sheet, ...change.gear })),
        action: equipped ? "If unequipped" : "If equipped",
      },
    },
  ];
}
