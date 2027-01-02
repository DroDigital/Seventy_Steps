/**
 * The weapon oils carried and the one on the blade (2026-12-29; data/bladeOils.ts, docs/AFFLICTIONS.md §4). One key chooses which is next to
 * hand, another takes the cloth to the weapon with it (the move `coat`, which walks on slowly; `cloth` is the oil it began with): the oil is spent as the cloth has run the
 * blade, so a blow that cuts it short keeps it. It stays on the weapon it was laid on, whatever is taken up meanwhile, and another wipes it
 * off. What it does is on every blow of that weapon (`oilOn`, asked by combat.ts). Pure: no Three.js.
 */

import type { Carried } from '../data/afflictions';
import { BLADE_OIL_IDS, BLADE_OILS, COATING, type BladeOilId } from '../data/bladeOils';
import type { MoveDef } from '../data/moves';
import type { WeaponId } from '../data/weapons';
import { moveDef } from './actions';
import type { Game } from './components';

/** An oil on a weapon. */
export interface Coat {
  oil: BladeOilId;
  left: number; // frames until it has worn off
}

export const noBladeOils = (): Record<BladeOilId, number> => ({ leech: 0, aconite: 0, phosphorus: 0, rime: 0, moontree: 0 });

/** The kinds carried, in their order. */
const held = (g: Pick<Game, 'player'>): BladeOilId[] => BLADE_OIL_IDS.filter((id) => g.player.bladeOils[id] > 0);

/** Which goes on next: the one chosen, or the first carried where none is, or the last of it is gone. */
export function readyOil(g: Pick<Game, 'player'>): BladeOilId | null {
  const p = g.player;
  return p.bladeOil !== null && p.bladeOils[p.bladeOil] > 0 ? p.bladeOil : held(g)[0] ?? null;
}

/** The next kind carried is chosen. With none carried the press is refused. */
export function nextBladeOil(g: Game): void {
  const p = g.player;
  const order = held(g);
  if (!order.length) return g.events.emit('Refused', { entity: p.id, want: 'bladeOil' });
  const now = readyOil(g)!;
  p.bladeOil = p.bladeOil === null ? now : order[(order.indexOf(now) + 1) % order.length]; // (the first press names what is to hand)
  g.events.emit('OilChosen', { oil: p.bladeOil });
}

/** The oil on the weapon in hand (or on `weapon`), if any. */
export const coatOn = (g: Pick<Game, 'player'>, weapon: WeaponId = g.player.weapon): Coat | undefined => g.player.coats[weapon];

/** What a blow of the weapon in hand carries: by the time it takes, and deeper where it is a critical strike. */
export function oilOn(g: Pick<Game, 'player'>, move: MoveDef | undefined, keen = false): Carried | undefined {
  const coat = coatOn(g);
  if (!coat || !move) return undefined;
  return { kind: BLADE_OILS[coat.oil], load: (move.cancel ?? move.frames) * COATING.load * (keen ? COATING.keen : 1) };
}

export function bladeOilSystem(g: Game): void {
  const p = g.player;
  for (const [weapon, coat] of Object.entries(p.coats) as [WeaponId, Coat][]) {
    if (g.cutscene || --coat.left > 0) continue;
    delete p.coats[weapon];
    if (weapon === p.weapon) g.events.emit('OilSpent', { oil: coat.oil });
  }
  const a = g.ecs.c.actor.get(p.id);
  if (!a || a.frozen || a.move !== 'coat' || a.frame !== moveDef(a)?.item) return;
  const oil = p.cloth;
  if (oil === null || p.bladeOils[oil] <= 0) return;
  p.bladeOils[oil]--;
  p.coats[p.weapon] = { oil, left: COATING.frames };
  if (p.bladeOil === null || p.bladeOil === oil) p.bladeOil = p.bladeOils[oil] > 0 ? oil : held(g)[0] ?? null; // (another chosen meanwhile is the next)
  g.events.emit('OilLaid', { entity: p.id, oil, weapon: p.weapon });
}
