import {
  characterProfile,
  validateCharacter,
  type CharacterSheet,
} from "./character-5e.js";
import {
  equipItem,
  isArmourId,
  isShieldId,
  isWeaponId,
  itemName,
  swapWeapon,
  unequipItem,
  type CatalogueId,
} from "./equipment-5e.js";
import { loadout, marketComparison, shieldRefusal } from "./item-stats-5e.js";

function gearChange(sheet: CharacterSheet, action: string, item: string) {
  if (action === "wield" && isWeaponId(item)) {
    return swapWeapon(sheet, item);
  }
  if (isArmourId(item) || isWeaponId(item)) {
    if (action === "equip") {
      return equipItem(sheet, item);
    }
    if (action === "unequip") {
      return unequipItem(sheet, item);
    }
  }
  throw new Error("Invalid town gear request.");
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
  if (!isArmourId(item) && !isWeaponId(item)) {
    return [];
  }
  const current = loadout(characterProfile(sheet), item);
  function preview(action: "wield" | "equip" | "unequip") {
    const change = gearChange(sheet, action, item);
    const base = { item, name: itemName(item), action };
    if (change.refusal) {
      return {
        ...base,
        comparison:
          action === "wield" ? marketComparison(item, sheet) : { current },
        reason: isShieldId(item)
          ? (shieldRefusal(change.refusal.code, sheet) ?? change.refusal.reason)
          : change.refusal.reason,
      };
    }
    return {
      ...base,
      stowed: equipped ? [itemName(item)] : change.replaced.map(itemName),
      comparison: {
        current,
        proposed: loadout(characterProfile({ ...sheet, ...change.gear }), item),
        action:
          action === "wield"
            ? "If wielded"
            : equipped
              ? "If unequipped"
              : "If equipped",
      },
    };
  }
  if (equipped) {
    return [preview("unequip")];
  }
  const equip = preview("equip");
  if (isArmourId(item)) {
    return [equip];
  }
  const wield = preview("wield");
  return "reason" in equip ? [wield] : [wield, equip];
}
