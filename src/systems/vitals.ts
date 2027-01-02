/** Per-step recovery: stamina regen (or sprint drain), poise refill after a calm spell, the training dummy's heal. */

import { STANCE } from '../data/bossStance';
import { COMBAT, SANITY } from '../data/tuning';
import { roadsInBody } from './bothRoads';
import type { Game } from './components';
import { keepScale } from './keepsakes';
import { breathOf } from './lanternLight';
import { tickStamina, windedAfter } from './stamina';
import { breathShare, spentShare } from './measure';
import { fighting } from './sanity';
import { asSeat, pilotOf } from './seats';

export function vitalsSystem(g: Game, dt: number): void {
  const { stamina, poise, health } = g.ecs.c;
  for (const [id, s] of stamina) {
    const a = g.ecs.c.actor.get(id);
    const pilot = pilotOf(g, id);
    const sprint = !!pilot?.sprinting; // (a companion's sprint drains its own: coop.ts)
    const unmoored = id === g.player.id && g.mind.band === 'unmoored'; // a mind come apart tires the body (round 23)
    tickStamina(s, sprint ? 'sprint' : a?.move === 'guardBreak' ? 'broken' : a?.guard ? 'guard' : 'idle', dt, (unmoored ? SANITY.unmoored.stamina : 1) * (pilot ? asSeat(g, id, () => breathShare(g)) * breathOf(g, id) : 1), sprint ? keepScale(g, 'sprint') * asSeat(g, id, () => spentShare(g)) : 1);
    if (pilot) windedAfter(pilot, s); // the bar's recovery clears it, a run asked for or not
  }
  for (const [id, po] of poise) {
    if (++po.calm >= (g.ecs.c.fight.has(id) ? STANCE.mend : COMBAT.poiseReset)) po.value = po.max;
    if (po.broken && g.ecs.c.actor.get(id)?.move !== 'parried') po.broken = false; // the opening has passed untaken
    if (po.grace) po.grace--;
  }
  roadsInBody(g, () => !fighting(g), dt); // (wounds that close by themselves, and the first blow of the next fight: 2027-01-02)
  for (const h of health.values()) if (h.immortal && ++h.calm >= COMBAT.dummyReset) h.hp = h.max;
}
