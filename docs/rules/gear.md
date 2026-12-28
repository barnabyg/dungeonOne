# Gear

## Weapons and armour

`src/equipment-5e.ts` holds the SRD 5.2 catalogue (every weapon, ammunition,
armour, shield, thieves' tools and +1 item, with price, weight, damage and type,
properties, mastery and tier) and the one rules module that derives AC and
attacks from what is equipped. Prices are stored in copper.

- **Cheaper is never strictly better.** Within each table no item is both
  cheaper and strictly better than another; a test checks it, counting a used
  mastery and a lighter weapon as advantages (so the light crossbow's bigger die
  doesn't make the bows redundant).
- **Tiers** limit where an item can appear: starting kits hold common items
  only; see [Treasure](treasure.md#treasure) and
  [Trading](#trading-with-merchants).
- **Masteries.** Sap, Vex, Graze and Nick are used (see [Combat](combat.md)).
  Slow (club, light crossbow, longbow) is omitted: it reduces speed, which needs
  positions. Topple (quarterstaff) is unused, as no class here masters a
  quarterstaff. A mastery can be chosen only for a weapon whose mastery is used
  (`MASTERY_WEAPONS`).
- **Ranged weapons.** Ranges are omitted: every target is in range. Loading
  limits a weapon to one attack per action, which matters only with Extra
  Attack.
- **Attacks.** The first weapon listed is the one attacked with. Finesse uses
  the higher of Strength and Dexterity, for attack and damage; ranged uses
  Dexterity; others Strength. A versatile weapon uses its larger die when
  nothing else is held.
- **Hands.** A two-handed weapon (every ranged weapon) refuses a shield or
  second weapon. A second weapon is held only for the light-weapon extra attack,
  so both must be light, and it refuses a shield. No ranged weapon is light.
- **Armour class.** Body armour's AC plus Dexterity up to its cap (heavy adds
  none), or 10 + Dexterity without; +2 for a shield the class is trained with;
  +1 for Defense while wearing body armour (a shield alone is not armour); +1
  each for +1 armour and a trained +1 shield.
- **Untrained armour (SRD 5.2).** Body armour of a category the class isn't
  trained with gives disadvantage on every D20 Test using Strength or Dexterity:
  weapon attacks, Strength and Dexterity checks and skills (sneaking's Stealth
  included), Strength and Dexterity saves, and initiative. The roll names the
  armour as its source ("Chain mail (untrained)"). The wearer also
  [cannot cast spells](spells.md), even from a scroll or wand. An untrained
  shield adds no AC and does not prevent casting. The Fighter is trained
  with all armour and shields.
- **Strength and Dexterity requirements.** Heavy armour below its Strength score
  costs 10 feet of speed in SRD 5.2; without positions the shortfall is recorded
  and nothing changes, so equipping it is allowed. A heavy melee weapon attacks
  with disadvantage below Strength 13, and a heavy ranged weapon (the longbow)
  below **Dexterity 13**.
- **Thieves' tools** are carried, never equipped: stowed gear that can be
  dropped, bought and sold. See [Exploring](exploring.md).

## Carrying capacity

SRD 5.2's capacity is Strength × 15 lb, and its only consequence, slower speed,
does nothing without positions. So (a house rule) the engine **refuses**
whatever would take a character over capacity. The carrying capacity
[setting](settings.md) makes it Strength × 5, × 10, × 15 (the default) or × 20
lb, or unlimited: then nothing is refused for weight, and the sheet and the
adventure show the weight carried with no capacity.

- **Weights.** Catalogue items weigh their SRD 5.2 weight, equipped or stowed.
  Arrows and bolts count one by one (7 arrows weigh 0.35 lb). Coin weighs 50 to
  the pound, carried as the fewest coins worth the purse. Modules author no
  weights: a Potion of Healing weighs ½ lb, a key nothing, and treasure 1 lb
  each. The play screen and shop round the displayed load to the nearest tenth
  of a pound. The capacity check uses the exact weight.
- **Refused:** taking anything (dropped gear and ammunition included) and
  buying, when the weight afterwards would exceed capacity; the reply names the
  weight, the load and the capacity. Dropping, equipping and selling are never
  refused for weight.
- **Over capacity.** No count limits stowed gear. A sheet over capacity stays
  valid and loads, but can take nothing until it drops or sells enough. Every
  starting kit fits the 45 lb capacity of Strength 3.

## Changing gear

A character carries what it has equipped and its **stowed** gear (catalogue
weapons, armour and shields not equipped). AC and attacks always come from what
is equipped.

- **Finding gear.** A module places an item of kind `gear` naming a catalogue
  item, in a feature or on an opponent; taking stows it, and a bundle of arrows
  or bolts adds 20. Each piece is found once per character, kept or not. Gear is
  not loot: carrying it out doesn't make an escape _with loot_.
- **Outside a fight.** **Equip** body armour (the old armour is stowed), a
  shield, or a second light weapon beside a light one held. **Wield** stows the
  weapons held and takes up a stowed one; a two-handed weapon is refused with a
  shield worn. **Unequip** armour, a shield or a second weapon; the last weapon
  held stays in hand, as unarmed strikes are not modelled. **Drop** stowed gear
  only; it lies in the room and can be taken back.
- **Donning and doffing (SRD 5.2).** Light armour 1 minute on and 1 off, medium
  5 and 1, heavy 10 and 5; a shield the Utilize action. The result reports the
  time. There are no deadline clocks yet; when they come they will count it, and
  each trade's minutes.
- **In a fight: one object interaction per turn.** Drawing a second light weapon
  or swapping the weapon held uses the turn's one object interaction and no
  action; a second change that turn is refused. This abstracts SRD 5.2's
  equipping or unequipping a weapon with each attack and a second interaction
  costing the Utilize action. A Thief's Fast Hands makes a second change with
  its bonus action. Armour and shields can't be changed and nothing dropped
  until the fight ends.
- **Keeping it.** A victory or an escape keeps exactly what the character holds
  at the end; a defeat or abandonment leaves it as it started.

## Town market

Choose **Visit town** at a surviving ending or from a living character’s
sheet while between adventures. Starting an adventure directly is always
free. Browse **All stock** or choose a category. Select an item to check
training, compare equipment and see the price, purse and load after trading.
Each purchase or sale saves immediately and leaves you in town. Choose
**Leave town** to return to the updated sheet. On a phone, switch between
**Stock** and **Your possessions** or press Escape to return from an item
to its list.

Each character sees later offers with their required level and current price.
Earlier stock remains on sale. Town unlocks are independent of starting
kits, merchant stock and dungeon treasure. A weapon and ammunition bought
together must fit and be affordable in a single trade. Purchases go into
the pack. Buying a shield leaves your hands and AC unchanged until you
choose **Equip Shield**. You can do this from the receipt or select a
stowed shield under **Your possessions**, including one found on an
adventure. Equipping a shield stows any shield already in hand. To free
that hand, select the equipped shield and choose **Unequip**.

Check the comparison first. An untrained shield user gains no AC. If both
hands are occupied by two weapons or a two-handed weapon, put a weapon
away or switch to a one-handed weapon first. Each gear change is free,
saves immediately and sets the gear you return to if you abandon your
next adventure.

**From level 1** at default prices

| Purpose | Stock and prices |
| --- | --- |
| Ranged weapons | Shortbow or light crossbow for 25 gp each. Both are simple, two-handed weapons. |
| Melee weapons | Club 1 sp, quarterstaff 2 sp, dagger 2 gp, mace 5 gp and shortsword 10 gp. The shortsword is a martial finesse weapon. The others are simple weapons. |
| Ammunition | 20 arrows for the shortbow or 20 bolts for the light crossbow, 1 gp per bundle. |
| Armour and shields | Leather armour 10 gp, chain shirt 50 gp, shield 10 gp. |
| Tools | Thieves' tools 25 gp. Use from the pack to pick locks or disarm traps where offered. |
| Healing supplies | Potion of Healing 50 gp, ½ lb. Any class can drink it for 2d4 + 2 HP. |
| Spell scrolls | Cure Wounds for Clerics and Magic Missile for Wizards, 50 gp each, weightless. |

**Spending expedition rewards.** In the [direct journey](../acceptance/iron-maw-handoff.md),
the mine pays 15 gp in coin. Selling the horn and turquoise brings that
to 50 gp while keeping the crown. A shield leaves 40 gp, a shortbow with
arrows leaves 24 gp and a class scroll uses the whole purse. Compare the
bow to attacking with two weapons before buying. The Maw adds 75 gp if
you collect the direct coin. Keep or sell its 25 gp trophy separately.
A level unlock does not guarantee you can afford the new stock.

**From level 2** the armourer adds these offers at default prices.

| Offer | Price | What to compare |
| --- | --- | --- |
| Longsword | 15 gp | 1d8 in one hand with a shield or 1d10 with both hands free. |
| Greatsword | 50 gp | 2d6 with both hands. Below Strength 13, Heavy gives disadvantage. |
| Longbow | 50 gp or 51 gp with 20 arrows | 1d8 with both hands. Heavy checks Dexterity 13. Unlike the light crossbow, it can fire twice with Extra Attack. |
| Spell Scroll (Guiding Bolt) | 50 gp | Clerics can make a ranged spell attack for 4d6 radiant damage. A hit gives the next attack on the target advantage. |

All three weapons use martial proficiency. Anyone can buy one. Check the
preview for your actual attack bonus, mastery, hands and Fighting Style.
The AC shown for a two-handed weapon assumes you first unequip your shield.
The shield stays equipped until you take it off yourself.

**From level 3** the armourer adds two suits at default prices.

| Armour | Price | Weight | What to compare |
| --- | --- | --- | --- |
| Studded leather | 45 gp | 13 lb | Light. AC 12 plus your full Dexterity modifier. A Rogue gains 1 AC over ordinary leather with no Stealth penalty. |
| Chain mail | 75 gp | 55 lb | Heavy. AC 16 regardless of Dexterity. Stealth has disadvantage. Below Strength 13, the sheet records a 10 ft speed penalty. Fighters and Protector Clerics have heavy armour training. Thaumaturges lack it. |

Both suits leave a shield in place. Allow room for both suits until you
sell or drop the spare. Compare AC before buying, especially if your
current armour is magical.

These are ordinary suits from the [SRD 5.2.1 armour table, page 92](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=92).
Neither has a magic rarity. The game gives both the uncommon availability
tier for dungeon merchants and treasure.

**Level 3 supplies** cost 200 gp each at default prices.

| Item | Who can use it | Effect |
| --- | --- | --- |
| Potion of Greater Healing | Any class | Recover 4d4 + 4 HP. Each bottle weighs ½ lb. |
| Spell Scroll (Aid) | Cleric | Raise current and maximum HP by 5 until a long rest. |
| Spell Scroll (Mirror Image) | Wizard | Create three duplicates in a fight. A duplicate can take a hit for you. |

**From level 4** the following options compete for the same savings.

| Offer | Price | What to compare |
| --- | --- | --- |
| Breastplate | 400 gp | Medium, 20 lb. AC 14 plus Dexterity modifier (maximum +2). Both Cleric orders and Fighters gain 1 AC over a chain shirt at the same weight. No Strength requirement or Stealth penalty. |
| Spell Scroll (Spiritual Weapon) | 200 gp | Clerics attack with a bonus action and can keep attacking with the weapon on later turns while concentrating. |
| Spell Scroll (Scorching Ray) | 200 gp | Wizards make three ranged spell attacks for 2d6 fire each. Choose one foe or split the rays. |

The game assigns the ordinary [breastplate](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.pdf#page=92)
the rare availability tier to reserve it for town. It cannot appear in
starting gear, dungeon merchants’ stock or placed treasure.

**From level 5** the following offers join all earlier stock.

| Offer | Price | What to compare |
| --- | --- | --- |
| Plate armour | 1,500 gp | Heavy, 65 lb. AC 18. Disadvantage on Stealth, plus a 10 ft speed penalty below Strength 15. Check heavy armour training before replacing a lighter suit. |
| Spell Scroll (Spirit Guardians) | 200 gp | Clerics catch up to three foes. Each takes 3d8 radiant damage on casting and at the end of its turns while concentration lasts, half on a successful Wisdom save. |
| Spell Scroll (Lightning Bolt) | 200 gp | Wizards hit up to four foes for 8d6 lightning damage, half on a successful Dexterity save. Copying an unknown Lightning Bolt costs another 150 gp, or 350 gp all in. |

For example, saving 50, 75, 450 and 650 gp leaves 1,225 gp. You need
275 gp more for plate, plus anything you spent along the way. Compare
optional finds and voluntary sales with keeping chain mail and carrying
reserves. At default prices 900 gp buys eighteen Potions of Healing.
They weigh 9 lb together. Payment removes the weight of the coins you
spent, but any suit you replace still weighs the same in your pack.

A scroll requires the spell on your class list to buy or read. You need no
prepared spell or slot. Each scroll casts once. Read Cure Wounds on yourself
when hurt, or choose Magic Missile or Guiding Bolt from a scroll in combat.
Drinking a potion in combat spends your bonus action, or your reaction
during Last Stand.

A Wizard can also copy an unknown spell into the spellbook between
adventures if they have slots of that level. Copying consumes the scroll.
The fee is always 50 gp per spell level, even if merchant prices change.
For example, buying Mirror Image costs 200 gp by default and copying it
costs a further 100 gp, for 300 gp total. Prepare the spell on your sheet
to cast it with a slot. Copying leaves any level-up choices outstanding.

Look for **(town)** after the potion name on the adventure. A victory or escape
keeps unused town supplies. Potions found in the dungeon stay behind.
Abandonment restores the supplies you started with. You can hold up to
1,000 town supplies at a time, separate from items you find.

A mace **Fighter** can add a shield for +2 AC. A **Rogue** can keep a shortbow
and arrows for ranged Sneak Attacks when eligible. A **Cleric** can try locks
with thieves' tools even without the Rogue's proficiency bonus. A **Wizard**
can wield a light crossbow with bolts for a Dexterity attack without a spell
slot. Check the comparison before buying. Two-handed weapons need both
hands free of a shield and other weapons.

**Wield** replaces all held weapons. With one Light weapon in hand,
**Equip** can add a second Light weapon instead. Check both attacks
before choosing. **Unequip** stows gear but keeps at least one weapon
in hand. Equipping body armour stows the old suit. These changes also
work with gear brought home from a dungeon, even with an empty purse.

**Selling and settlement**

- Sell a gem or art object for its recorded value, one stowed ordinary item
  or a complete ammunition bundle. Town excludes treasure whose pickup sets a
  story flag unless the flag selects a victory on departure. Equipped gear,
  potions, scrolls and magic items are excluded too. Selling a find
  never removes its entry from the ledger.
- Check the quantity, proceeds and new purse before confirming a sale.
  Cancel or select another row to keep the item. After a purchase, the
  receipt shows the saved purse. **Buy another** previews a further purchase.
- Trading uses the same prices and weight rules as the shops below. Changes
  to the library or market terms invalidate the quote. If confirmation is
  interrupted, check the refreshed possessions and purse before deciding
  again. **Retry refresh** reads the saved character without repeating a trade.

[Browser walkthrough](../acceptance/town-market.md)

## Trading with merchants

A module may make a creature a **merchant**, with catalogue stock and the
minutes (1–60) each trade takes; a reaction may make its opponents one (see
[Parley, tolls and trade](talk-and-stealth.md#parley-tolls-and-trade)). During an
adventure, trade outside a fight in the merchant's room.

- **Prices.** A merchant sells its stock without limit at catalogue price times
  the merchant prices [setting](settings.md): × 0.5, × 0.75, × 1 (the default),
  × 1.5 or × 2, rounded to the nearest copper and at least 1 cp. It buys carried
  catalogue gear at the merchant buy-back setting's 25%, 50% (the default), 75%
  or 100% of catalogue price, **rounded down to the copper** and capped at
  the lowest possible asking price (× 0.5, rounded as for buying). The same cap
  applies to ammunition, including after changing settings. Gems and art
  objects sell at their full held value. It buys no potions and no magic items. The
  AI DM can name only offers the engine lists, never a price.
- **Ammunition** trades by the 20, at the same settings: 1 gp to buy and 5 sp to
  sell at the defaults; fewer than 20 can't be sold.
- **Stock.** Common gear always; uncommon only when the module's lowest
  recommended level is 3 or more; never rare or magic. The validator enforces
  this. No starting kit has a bow, so bows come from town, merchants and finds.
  In town a shortbow and 20 arrows cost 26 gp at default settings.
- **Buying** is refused with too little coin or if it would break carrying
  capacity.
- **Selling.** Equipped gear sells only once the player confirms it, so the AI
  DM has no offer for it. Sold body armour is doffed first; the last weapon held
  is never sold.
- **Coin and treasure** found earlier can be spent or sold at once; the ledger
  records the find, so neither becomes findable again, and escaping after
  selling found treasure is escaping with loot.
- **Rollback.** A victory or escape keeps the trades; a defeat or abandonment
  restores coin and gear.
- **The shop.** In the browser a merchant's card has **Trade**, which opens the
  shop over the session area (opening it takes no time; its door's bell rings):
  the wares, the chosen item's details with its one Buy or Sell and what it
  leaves in the purse, and the pack grouped by what the merchant pays (treasure,
  gear marked worn or in hand, ammunition, and what it doesn't buy). Buttons
  trade only there; the AI DM's trade tool still trades in the merchant's room.
  **Sell all treasure** names the coin and minutes first, then sells each gem
  and art object as its own trade. A band's reaction trade opens the same shop,
  and leaving it returns to the reaction.
- **The balance gate** plays no trades, but its one-hit-kill measure tries each
  weapon a merchant sells, as it does each placed weapon.
