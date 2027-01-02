/**
 * Those who wait for him by a road (docs/OUTSIDENESS.md 8.2, IV): "I know too much, and the cult still lives". He is well known by now, and not to his friends alone. Once in a land at the
 * most, and never within twenty minutes of play of the last, three or four of its lesser people stand at the side of the road before him. They are found as he finds anybody: as he comes
 * near one of them opens a dark lantern by a finger's breadth, and somebody coughs; they are before him and never behind, hunt as their kind does, can be gone round, and leave what such
 * people leave. Never in sight of an Elder Sign, in a street, before a horror's court or a gate, or with somebody in his care. Who they are in which land: data/roadsFelt.ts `WAITERS`. Nothing
 * of it draws from the game's chance. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { WAITERS, WAITS, waitedKey } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import { hasLineOfSight } from '../world/colliders';
import { worldLayout } from '../world/placements';
import { regionPlan } from '../world/regionPlan';
import type { Road } from '../world/roads';
import { inDungeon } from '../world/terrain';
import { realmAt } from '../world/worldMap';
import type { Game } from './components';
import { housesNear } from './companySigns';
import { spawnCreature } from './creatures';
import { feel } from './roadsFelt';
import { roadsKept } from './roadsKept';
import { hostId } from './seats';
import { favour } from './standing';
import { fighting, inPlay } from './stirClock';

export interface Waiting {
  land: string;
  them: Entity[];
  light: Entity; // whoever of them has the lantern
  shown: number; // seconds since he opened it; less than nothing: not yet
}
const states = new WeakMap<Game, Waiting>();

/** Who waits for him now, for the picture of the lantern. */
export const waitingNow = (g: Game): Waiting | null => states.get(g)?.them.length ? states.get(g)! : null;

/** Whether nobody would be jumped out at here: clear of all that is lit, lived in or held by a horror. */
export function lonely(at: XZ): boolean {
  const w = worldLayout();
  const { sign, house, court, gate } = WAITS.clear;
  const far = (p: XZ, m: number): boolean => distXZ(p, at) > m;
  return (
    w.signs.every((s) => far(s, sign)) &&
    w.gates.every((s) => far(s, gate)) &&
    w.arenas.every((a) => far(a, a.radius + court)) &&
    w.dungeons.every((d) => far(d.layout.origin, court)) &&
    !housesNear({ x: at.x, y: 0, z: at.z }, house).length
  );
}

/** The place on a road before him: so far along it, in the way he goes. */
export function spotBefore(roads: readonly Road[], me: XZ, yaw: number): { at: XZ; along: XZ; width: number } | null {
  const [near, far] = WAITS.ahead;
  let best: { at: XZ; along: XZ; width: number; off: number } | null = null;
  for (const r of roads) {
    if (!r.pts.some((p, i) => i > 0 && distXZ(p, me) < far + distXZ(p, r.pts[i - 1]!))) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = [r.pts[i - 1]!, r.pts[i]!];
      const long = distXZ(a, b);
      if (long < 1) continue;
      for (let t = 0; t <= long; t += 4) {
        const at = { x: a.x + ((b.x - a.x) * t) / long, z: a.z + ((b.z - a.z) * t) / long };
        const d = distXZ(at, me);
        const off = Math.abs(wrapAngle(yawOf(at.x - me.x, at.z - me.z) - yaw));
        if (d < near || d > far || off > (WAITS.cone * Math.PI) / 360 || (best && off >= best.off)) continue;
        best = { at, along: { x: (b.x - a.x) / long, z: (b.z - a.z) / long }, width: r.width, off };
      }
    }
  }
  return best;
}

/** They take their places, two to a side of the road; false where the ground has no room for them. */
function stand(g: Game, land: string, who: readonly string[], s: { at: XZ; along: XZ; width: number }, me: V3): boolean {
  const middle = { x: s.at.x, y: g.world.ground(s.at.x, s.at.z) + 0.9, z: s.at.z };
  const places = who.map((_, i) => {
    const side = (i % 2 ? 1 : -1) * (s.width / 2 + WAITS.aside - 1.4 * (i >> 1));
    const on = (i >> 1) * 2.6 + (i % 2) * 1.3;
    return { x: s.at.x + s.along.z * side + s.along.x * on, z: s.at.z - s.along.x * side + s.along.z * on };
  });
  const open = places.filter((p) => Math.abs(g.world.ground(p.x, p.z) - middle.y + 0.9) < 1.4 && hasLineOfSight(g.world, middle, { x: p.x, y: g.world.ground(p.x, p.z) + 0.9, z: p.z }));
  if (open.length < who.length) return false;
  const them = places.flatMap((p, i): Entity[] => {
    const e = spawnCreature(g, who[i]!, { ...p, yaw: yawOf(me.x - p.x, me.z - p.z) });
    if (e === undefined) return [];
    const br = g.ecs.c.brain.get(e);
    if (br) br.def = { ...br.def, params: { ...br.def.params, roam: 0 } }; // (they wait: they make no rounds)
    return [e];
  });
  if (!them.length) return false;
  states.set(g, { land, them, light: them[0]!, shown: -1 });
  return true;
}

/** They are gone, those that stand and those that lie there. */
function gone(g: Game): void {
  for (const e of states.get(g)?.them ?? []) if (g.ecs.c.transform.has(e)) g.ecs.despawn(e);
  states.delete(g);
}

/** Whether they could be met here and now. */
function may(g: Game, me: V3): string | null {
  const land = realmAt(me.x, me.z)?.id;
  if (!land || !WAITERS[land] || g.overworld!.told.has(waitedKey(land)) || g.care || g.demo || !inPlay(g) || inDungeon(me.x, me.z) || fighting(g, me)) return null;
  const m = g.ecs.c.mover.get(hostId(g));
  return Math.hypot(m?.vx ?? 0, m?.vz ?? 0) > 1 ? land : null; // (on his way somewhere)
}

/** One step of those who are there. */
function there(g: Game, w: Waiting, me: V3): void {
  const c = g.ecs.c;
  const near = Math.min(...w.them.map((e) => (c.transform.has(e) ? distXZ(c.transform.get(e)!.pos, me) : Infinity)));
  if (w.shown < 0 && near <= WAITS.shows) {
    w.shown = 0;
    g.overworld!.told.add(waitedKey(w.land));
    roadsKept(g).since = 0;
    g.events.emit('RoadSound', { what: 'cough', at: { ...c.transform.get(w.light)!.pos } });
    feel(g, 'waited');
  } else if (w.shown >= 0) w.shown += 1 / SIM.hz;
  if (near > WAITS.lets) gone(g);
}

/** Each step. */
export function waitsForHim(g: Game): void {
  if (!g.overworld) return;
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  const w = states.get(g);
  if (w) return there(g, w, me);
  if (g.frame % WAITS.look || !favour(g, 'waited')) return;
  const kept = roadsKept(g);
  kept.since ??= (WAITS.apart - 8) * 60; // (the first of them no sooner than some minutes after the step)
  if (inPlay(g)) kept.since += WAITS.look / SIM.hz;
  if (kept.since < WAITS.apart * 60) return;
  const land = may(g, me);
  if (!land || hash2(g.frame, Math.round(me.x), 0x3a17) > 0.25) return;
  const region = realmAt(me.x, me.z)!;
  const m = g.ecs.c.mover.get(hostId(g))!;
  const s = spotBefore(regionPlan(region).roads, me, yawOf(m.vx, m.vz));
  if (s && lonely(s.at) && lonely(me)) stand(g, land, WAITERS[land]!, s, me);
}

/** Call once per game: a rest, a rising and a journey leave nobody standing there. */
export function registerWaits(g: Game): void {
  if (!g.overworld) return;
  for (const on of ['Rested', 'Respawned', 'Travelled'] as const) g.events.on(on, () => gone(g));
}
