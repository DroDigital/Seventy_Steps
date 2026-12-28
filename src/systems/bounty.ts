/**
 * What a kill pays (2026-12-28; `ECHOES` in playTuning.ts). A creature's data name the Echoes it carries, and everything that reckons
 * with a creature's worth goes by those; for an ordinary one the investigator is paid more than that. A horror's pay has a floor
 * instead: what the next level would cost one who meets it at its standing (data/bossStanding.ts), whichever of Vigour and Might is
 * the dearer, so that every horror is worth a level when it falls.
 * New Game Plus, a relic and a weapon's temper multiply it afterwards (cycles.ts, relics.ts). Pure: no Three.js.
 */

import { BOSS_STANDING } from '../data/bossStanding';
import type { EntityDef } from '../data/schema';
import { ECHOES } from '../data/tuning';
import { levelCost } from './levels';
import { metAs } from './threat';

/** The next level's price for one who meets this horror where it stands: 0 where nothing says how strong they are by then. */
function levelAt(id: string): number {
  const met = metAs(id);
  if (!met) return 0;
  const [vigour, might] = BOSS_STANDING[met];
  return levelCost(Math.max(vigour, might));
}

/** The Echoes killing one pays on the first journey, before relics and tempers. */
export function paidFor(def: Pick<EntityDef, 'id' | 'drops' | 'bossScript'>): number {
  const carried = def.drops.echoes;
  if (carried <= 0) return 0;
  const paid = def.bossScript ? Math.max(carried, levelAt(def.id) * ECHOES.worth) : carried * ECHOES.foe;
  return Math.max(ECHOES.step, Math.round(paid / ECHOES.step) * ECHOES.step);
}
