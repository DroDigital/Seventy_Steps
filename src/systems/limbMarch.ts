/**
 * Involuntary Formations (2027-01-02; docs/OUTSIDENESS.md 7.3; data/limbBlows.ts FORMATIONS): at the last stage a band of lesser foes that has not
 * seen the investigator yet falls into a line by itself and walks away, slowly, to the southeast. "They know where they are going." None of
 * them looks about it; one that comes upon him, or is struck, wakes, and the line with it. It harms nobody, and nothing of it is kept.
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, wrapAngle, yawOf } from '../core/geom';
import { FORMATIONS as F, KIN } from '../data/limbBlows';
import { isAbsent, type Actor, type Brain, type Game, type Mover, type Transform } from './components';
import { outsideStage } from './outsideness';
import { sight } from './perception';
import { walk } from './tactics';
import { hasLineOfSight } from '../world/colliders';

export interface Band {
  who: Entity[]; // from the head of the line
  until: number;
  again: number; // the frame from which another may form
}

/** Whether one of them may be drawn into it: a lesser foe, at its post or on its rounds, that knows of nobody. */
function free(g: Game, id: Entity, br: Brain): boolean {
  const c = g.ecs.c;
  const d = c.dread.get(id);
  return br.state === 'idle' && !br.target && !(br.aware ?? 0) && d?.tier === 'lesser' && !KIN.has(d.id) && br.def.params.mobile && br.def.params.hide === 'none' && br.def.archetype !== 'ally'
    && c.combatant.get(id)?.faction === 'enemy' && !c.fight.has(id) && !c.minion.has(id) && !c.phantom.has(id) && !isAbsent(g, id) && c.actor.get(id)?.move === null && (c.health.get(id)?.hp ?? 0) > 0;
}

/** Looks about for a band, now and then. True as one falls in. */
export function formsUp(g: Game, b: Band): boolean {
  const c = g.ecs.c;
  if (b.who.length) {
    b.who = b.who.filter((e) => c.transform.has(e) && (c.health.get(e)?.hp ?? 0) > 0 && c.brain.get(e)?.state === 'idle');
    if (g.frame < b.until && b.who.length >= 2) return false;
    for (const e of b.who) Object.assign(c.brain.get(e)!, { state: 'return', target: null, aware: 0 });
    b.who = [];
    return false;
  }
  if (!g.overworld || g.frame < b.again || g.frame % F.every || outsideStage(g) < F.stage || g.cutscene) return false;
  const me = c.transform.get(g.player.id)!.pos;
  const near = [...c.brain].filter(([id, br]) => free(g, id, br) && distXZ(c.transform.get(id)!.pos, me) <= F.within).map(([id]) => id);
  const at = (e: Entity) => c.transform.get(e)!.pos;
  for (const e of near) {
    const band = near.filter((o) => distXZ(at(o), at(e)) <= F.apart).sort((p, q) => distXZ(at(p), at(e)) - distXZ(at(q), at(e))).slice(0, F.most);
    if (band.length < F.least) continue;
    const along = (o: Entity): number => at(o).x * F.way.x + at(o).z * F.way.z;
    b.who = band.sort((p, q) => along(q) - along(p));
    b.until = g.frame + F.for;
    b.again = g.frame + F.again;
    return true;
  }
  return false;
}

/** Whether he can see it: one of them near enough, and nothing between. */
export function marchSeen(g: Game, b: Band): boolean {
  const { transform } = g.ecs.c;
  const me = transform.get(g.player.id)!.pos;
  return b.who.some((e) => {
    const at = transform.get(e)?.pos;
    return !!at && distXZ(at, me) <= F.seen && Math.abs(wrapAngle(yawOf(at.x - me.x, at.z - me.z) - g.camera.yaw)) < 0.6 && hasLineOfSight(g.world, { ...me, y: me.y + 1.6 }, { ...at, y: at.y + 1.4 });
  });
}

/** One of the line walks in it. True while it does. */
export function marches(g: Game, b: Band, id: Entity, br: Brain, a: Actor, m: Mover, tr: Transform): boolean {
  if (br.state !== 'idle') return false; // (struck, or called: awake)
  const me = g.player.id;
  const to = g.ecs.c.transform.get(me)!.pos;
  const sees = sight(g, id, me, br.def.params) >= 1 && distXZ(tr.pos, to) <= Math.max(F.close, br.def.params.aggro * 0.5);
  if (sees || distXZ(tr.pos, to) <= F.close * 0.5) {
    for (const e of b.who) { // (and the line with it)
      const other = g.ecs.c.brain.get(e);
      if (other?.state === 'idle') Object.assign(other, { state: 'alert', target: me, aware: e === id ? 0.9 : 0.5, last: { x: to.x, z: to.z } });
    }
    return false;
  }
  if (a.move !== null) return true;
  const n = b.who.indexOf(id);
  const head = g.ecs.c.transform.get(b.who[0]!)?.pos;
  if (n === 0 || !head) walk(m, tr.pos, { x: tr.pos.x + F.way.x, z: tr.pos.z + F.way.z }, F.pace);
  else {
    const place = { x: head.x - F.way.x * F.gap * n, z: head.z - F.way.z * F.gap * n };
    const off = distXZ(tr.pos, place);
    walk(m, tr.pos, { x: place.x + F.way.x * 2, z: place.z + F.way.z * 2 }, off > 0.5 ? Math.min(br.speed, F.pace * 1.9) : F.pace);
  }
  if (Math.hypot(m.vx, m.vz) > 0.05) m.face = yawOf(m.vx, m.vz);
  return true;
}
