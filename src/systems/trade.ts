/**
 * Trade (playtest round 12): Echoes spent with a merchant (data/wares.ts). A ware is refused when
 * the investigator is short of Echoes, when its stock is sold out, or when they could carry no more
 * of it (five flasks of oil, as many papers of each salt, and three flasks of each oil for the lantern; a Reagent kit already at its most; the rounds a pocket holds). What has been sold is kept in the
 * overworld and saved. Pure: no Three.js.
 */

import { isLanternOil, LANTERN_OIL_CARRY } from '../data/lanternOils';
import { isSalt, SALT_CARRY } from '../data/salts';
import { GUN, REAGENT } from '../data/tuning';
import { WARES, type WareId } from '../data/wares';
import { giveStones } from './arms';
import { roomFor, silverHeld } from './gun';
import type { Game } from './components';
import { keepScale, oilCarry, roundsCarry } from './keepsakes';
import { takeLanternOil } from './lanternOil';
import { addVial } from './reagent';

/** How many of a ware have been sold in this dream. */
export const soldOf = (g: Game, id: WareId): number => g.overworld?.sold.get(id) ?? 0;

/** How many more of a ware may still be bought (undefined: no end to them). */
export const stockLeft = (g: Game, id: WareId): number | undefined => {
  const s = WARES[id].stock;
  return s === undefined ? undefined : Math.max(0, s - soldOf(g, id));
};

/** Whether they could take one more (their pockets, not their purse). */
export function hasRoom(g: Game, id: WareId): boolean {
  if (id === 'oil') return g.player.oil < oilCarry(g);
  if (id === 'rounds' || id === 'silver') return roomFor(g, GUN.box, id === 'silver');
  if (id === 'vial') return g.player.reagentMax < REAGENT.maxDoses;
  if (isSalt(id)) return g.player.salts[id] < SALT_CARRY;
  if (isLanternOil(id)) return g.player.lantern.flasks[id] < LANTERN_OIL_CARRY;
  return true;
}

/** How many of a ware are carried, and the most that can be: "Oil 5 of 5" (round 24). Undefined for what is not carried by the count (a Star-stone is set in an arm). */
export function carried(g: Game, id: WareId): { have: number; most: number; unit: string } | undefined {
  if (id === 'oil') return { have: g.player.oil, most: oilCarry(g), unit: 'flasks' };
  if (id === 'rounds') return { have: g.player.rounds, most: Math.max(roundsCarry(g), g.player.rounds), unit: 'spare rounds' }; // (a cylinder of lead put back when silver was loaded may stand over what a pocket is filled to: gun.ts pocketHolds)
  if (id === 'silver') return { have: silverHeld(g.player), most: GUN.silver.carry, unit: 'silver rounds' };
  if (id === 'vial') return { have: g.player.reagentMax, most: REAGENT.maxDoses, unit: 'doses' };
  if (isSalt(id)) return { have: g.player.salts[id], most: SALT_CARRY, unit: 'papers' };
  if (isLanternOil(id)) return { have: g.player.lantern.flasks[id], most: LANTERN_OIL_CARRY, unit: 'flasks' };
  return undefined;
}

/** How many carried units one purchase of `id` adds (a box of cartridges grants `GUN.box` spare rounds). */
export const grantOf = (id: WareId): number => (id === 'rounds' || id === 'silver' ? GUN.box : 1);

/** What a merchant asks for a ware: its price, less what a keepsake takes off it (data/keepsakes.ts `prices`). */
export const priceOf = (g: Pick<Game, 'overworld'>, id: WareId): number => Math.round(WARES[id].price * keepScale(g, 'prices'));

export const canBuy = (g: Game, id: WareId): boolean => !!g.overworld && g.player.echoes >= priceOf(g, id) && stockLeft(g, id) !== 0 && hasRoom(g, id);

/** Buys one: the Echoes go, the ware is theirs. False when refused. */
export function buy(g: Game, id: WareId): boolean {
  if (!canBuy(g, id)) return false;
  const price = priceOf(g, id);
  g.player.echoes -= price;
  g.overworld!.sold.set(id, soldOf(g, id) + 1);
  if (id === 'oil') g.player.oil++;
  else if (id === 'rounds') g.player.rounds += GUN.box;
  else if (id === 'silver') g.player.silver += GUN.box;
  else if (id === 'vial') addVial(g);
  else if (isSalt(id)) g.player.salts[id]++;
  else if (isLanternOil(id)) takeLanternOil(g, id, LANTERN_OIL_CARRY);
  else giveStones(g, 1);
  g.events.emit('Echoes', { change: 'spent', amount: price, total: g.player.echoes, on: 'ware' }); // (told with the ware in the pocket: what explains a first flask or salt looks for it there, ui/hints.ts)
  return true;
}
