/** Per-step recovery: stamina regen (or sprint drain), poise refill after a calm spell, the training dummy's heal. */

import { COMBAT, SANITY } from '../data/tuning';
import type { Game } from './components';
import { keepScale } from './keepsakes';
import { tickStamina, windedAfter } from './stamina';
import { pilotOf } from './seats';

export function vitalsSystem(g: Game, dt: number): void {
  const { stamina, poise, health } = g.ecs.c;
  for (const [id, s] of stamina) {
    const a = g.ecs.c.actor.get(id);
    const pilot = pilotOf(g, id);
    const sprint = !!pilot?.sprinting; // (a companion's sprint drains its own: coop.ts)
    const unmoored = id === g.player.id && g.mind.band === 'unmoored'; // a mind come apart tires the body (round 23)
    tickStamina(s, sprint ? 'sprint' : a?.move === 'guardBreak' ? 'broken' : a?.guard ? 'guard' : 'idle', dt, unmoored ? SANITY.unmoored.stamina : 1, sprint ? keepScale(g, 'sprint') : 1);
    if (pilot) windedAfter(pilot, s); // the bar's recovery clears it, a run asked for or not
  }
  for (const po of poise.values()) {
    if (++po.calm >= COMBAT.poiseReset) po.value = po.max;
    if (po.grace) po.grace--;
  }
  for (const h of health.values()) if (h.immortal && ++h.calm >= COMBAT.dummyReset) h.hp = h.max;
}
