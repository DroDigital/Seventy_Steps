/**
 * How a crab goes (2027-01-01; data/fauna.ts `sidles`, docs/FAUNA_REALMS.md): sideways, in starts. It runs a little way and stands stock still, and runs again, with that side of it
 * to the fore that it need turn least for; and it goes to ground where it has its hole: under a stone if one is by, or down into the mud. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { SIDLE } from '../data/lifeTuning';
import { nookOf } from '../world/nooks';
import { surface } from '../world/terrain';
import type { Life } from './critterLife';

const TAU = Math.PI * 2;
const QUARTER = Math.PI / 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();

/** Turns where it stands, to face the way `to`, at `rate` radians a second at the most. */
export function turnTo(l: Life, to: number, rate: number, dt: number): void {
  l.face += Math.max(-rate * dt, Math.min(rate * dt, wrap(to - l.face)));
}

/** A moment of going to `to`, at `speed` m/s while it goes. True when it is there. */
export function sidle(l: Life, to: XZ, speed: number, hurry: boolean, dt: number): boolean {
  const [dx, dz] = [to.x - l.x, to.z - l.z];
  const left = Math.hypot(dx, dz);
  if (left < SIDLE.there) return ([l.vx, l.vz] = [0, 0]), true;
  const way = Math.atan2(dx, dz);
  if ((l.start = (l.start ?? 0) - dt) <= 0) {
    l.goes = !l.goes;
    l.start = between(l, SIDLE[hurry ? 'bolts' : 'strolls'][l.goes ? 0 : 1]);
    if (l.goes) l.side = wrap(way - l.face) >= 0 ? 1 : -1; // (its left is a quarter turn on from where it faces)
  }
  if (!l.goes) return ([l.vx, l.vz] = [0, 0]), false;
  turnTo(l, way - l.side! * QUARTER, hurry ? SIDLE.turns[1] : SIDLE.turns[0], dt);
  const heading = l.face + l.side! * QUARTER;
  const pace = speed * Math.max(0, Math.cos(wrap(way - heading)));
  const step = Math.min(left, pace * dt);
  [l.vx, l.vz] = [Math.sin(heading) * pace, Math.cos(heading) * pace];
  [l.x, l.z] = [l.x + Math.sin(heading) * step, l.z + Math.cos(heading) * step];
  l.y = surface(l.x, l.z);
  return false;
}

/** It bolts for its hole and is down it, `takes` seconds after it came there. True when nothing of it is to be seen. */
export function goToGround(l: Life, from: XZ, takes: number, dt: number): boolean {
  l.to ??= nookOf(l, from);
  if (l.down === undefined) {
    if (sidle(l, l.to, l.def.speed, true, dt) || l.t > SIDLE.gives) l.down = 0;
    return false;
  }
  l.down += dt;
  [l.vx, l.vz] = [0, 0];
  l.act = 'dig';
  l.through = Math.min(1, l.down / takes);
  return l.down >= takes;
}
