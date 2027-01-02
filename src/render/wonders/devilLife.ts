/**
 * How the snow devils of the ice go about (2026-12-31; data/wondersFar.ts SNOW_DEVILS). One gets up where the wind has an edge to turn on: first its skirt goes round, then the column climbs out
 * of it. It walks down the wind in a wandering line, stands and spins, goes on; its foot leads and its head comes after, so it leans and bows. It turns aside from walls and from whoever
 * stands on the ice. Now and then its column breaks, the part above the break thins away on the wind, and it climbs up again from below; and at last it lets go of the ground and drops to
 * nothing. Pure: no Three.js.
 */

import type { Rng } from '../../core/rng';
import { SNOW_DEVILS } from '../../data/wondersFar';
import { surface } from '../../world/terrain';
import { bears, gapAt, type Solids } from './footing';
import type { Seen } from './medusaLife';

export interface Devil {
  x: number; // its foot
  y: number;
  z: number;
  vx: number; // m/s
  vz: number;
  tx: number; // where its head is, metres from over its foot
  tz: number;
  sx: number; // how the ground slopes there, metres to a metre
  sz: number;
  high: number;
  wide: number;
  spin: number; // radians a second at its foot, its sign the way it goes round
  turn: number; // and how far it has gone round
  seed: number;
  age: number;
  stays: number;
  grown: number; // 0..1: how far up it has climbed
  skirt: number; // 0..1: how much snow it lifts at its foot
  shown: number; // 0..1: how thick it is
  torn: number; // 0..1: how far its column has parted...
  tornAt: number; // ...and how far up it, 0..1, which goes up again from...
  tornFrom: number; // ...here
  tears: number; // seconds since it parted (below 0: it is whole)
  breaks: number; // seconds to the next parting
  went: number; // metres it has gone
  small: boolean;
  falls: number; // seconds since it let go (below 0: it has not)
  pause: number; // seconds it stands yet; below 0, seconds since it stood
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

/** One at (x, z), `size` of the way from the smallest to the largest (0..1); or a small one, that soon falls. */
export function devilAt(rng: Rng, x: number, z: number, size: number, small = false): Devil {
  const D = SNOW_DEVILS;
  const mix = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;
  return {
    x, y: surface(x, z), z, vx: 0, vz: 0, tx: 0, tz: 0, sx: 0, sz: 0,
    high: mix(small ? D.small.high : D.high, size), wide: small ? D.small.wide * (0.8 + 0.4 * size) : mix(D.wide, 0.7 * size + 0.3 * rng()), small, went: 0, spin: mix(D.spin, 1 - size) * (rng() < 0.5 ? -1 : 1), turn: rng() * TAU, seed: rng(),
    age: 0, stays: between(rng, D.stays), grown: 0, skirt: 0, shown: 0, torn: 0, tornAt: 0.5, tornFrom: 0.5, tears: -1, breaks: between(rng, D.breaks), falls: -1, pause: 0,
  };
}

/** Somewhere about `eye` where one may get up, or null where this try finds none: never a second one near. */
export function placeFor(rng: Rng, w: Solids, eye: { x: number; z: number }, others: readonly Devil[]): { x: number; z: number } | null {
  const D = SNOW_DEVILS;
  const [a, r] = [rng() * TAU, D.from + (D.to - D.from) * Math.sqrt(rng())];
  const [x, z] = [eye.x + Math.sin(a) * r, eye.z + Math.cos(a) * r];
  if (r < D.apart + 6 && others.some((o) => Math.hypot(o.x - eye.x, o.z - eye.z) < D.apart + 6)) return null;
  if (!bears(D.region, x, z, D.court) || others.some((o) => Math.hypot(o.x - x, o.z - z) < 20)) return null;
  return gapAt(w, x, z, D.walls + 1).room > D.walls ? { x, z } : null;
}

/** One moment of its life. `wind`: the way the land's wind blows; `blows`: how hard (1 on a calm night); `shy`: how near it comes to him. False once there is nothing left of it. */
export function walk(d: Devil, dt: number, w: Solids, seen: Seen, wind: { x: number; z: number }, blows: number, rng: Rng, shy: number = SNOW_DEVILS.shy): boolean {
  const D = SNOW_DEVILS;
  d.age += dt;
  const calm = seen.peace;
  if (d.falls < 0 && (d.age > d.stays || (d.small && d.went > D.small.runs) || calm < 0.95)) d.falls = 0;
  if (d.falls >= 0) d.falls += dt * (calm < 0.95 ? 2 : 1);
  const over = d.falls < 0 ? 0 : d.falls / D.falls;
  if (over >= 1) return false;
  // it gets up: its skirt first, and its column out of it
  d.skirt = smooth(0, 0.45 * D.forms, d.age) * (1 - smooth(0, 0.75, over));
  d.grown = smooth(0.25 * D.forms, 1.5 * D.forms, d.age);
  d.shown = smooth(0.2 * D.forms, D.forms, d.age) * (1 - smooth(0.25, 1, over));
  // its column parts: what is over the break thins away on the wind, and it climbs up again from there
  if (d.tears >= 0) {
    d.tears += dt;
    d.torn = smooth(0, 0.28 * D.mends, d.tears);
    d.tornAt = d.tornFrom + (1.15 - d.tornFrom) * smooth(0.35 * D.mends, D.mends, d.tears);
    if (d.tears > D.mends) [d.tears, d.torn] = [-1, 0];
  } else if ((d.breaks -= dt) < 0 && d.falls < 0) [d.breaks, d.tears, d.tornFrom] = [between(rng, D.breaks), 0, 0.22 + 0.4 * rng()];
  // where it would go: down the wind, off to one side and then the other
  const s = d.seed * 60;
  if (d.pause > 0) d.pause -= dt;
  else if ((d.pause -= dt) < -6 - 8 * d.seed && rng() < dt * 0.25) d.pause = 1.5 + 3 * rng();
  const still = d.pause > 0 ? 0.18 : 1;
  const off = 1.15 * Math.sin(d.age * 0.21 + s) + 0.55 * Math.sin(d.age * 0.53 + s * 1.7);
  const along = Math.atan2(wind.x, wind.z) + off;
  const pace = (D.pace[0] + (D.pace[1] - D.pace[0]) * (0.5 + 0.5 * Math.sin(d.age * 0.34 + s * 2.3))) * still * (0.8 + 0.2 * blows);
  let [wx, wz] = [Math.sin(along) * pace, Math.cos(along) * pace];
  const [hx, hz] = [d.x - seen.me.x, d.z - seen.me.z];
  const near = Math.hypot(hx, hz) || 1e-3;
  const keep = shy > D.shy ? shy : D.shy * 1.8;
  if (near < keep) {
    const k = 4.5 * (1 - near / keep) * (shy > D.shy ? 2 : 1);
    [wx, wz] = [wx + (hx / near) * k, wz + (hz / near) * k];
  }
  const g = gapAt(w, d.x + d.vx * 0.5, d.z + d.vz * 0.5, D.walls + 1.5);
  if (g.room < D.walls + 1.5) {
    const k = 4 * (1 - Math.max(0, g.room) / (D.walls + 1.5));
    [wx, wz] = [wx + g.x * k, wz + g.z * k];
    if (g.room < 0.5 && d.falls < 0) d.falls = 0; // (nowhere to turn: it breaks on the wall)
  }
  const ease = 1 - Math.exp(-dt * 1.3);
  [d.vx, d.vz] = [d.vx + (wx - d.vx) * ease, d.vz + (wz - d.vz) * ease];
  const [nx, nz] = [d.x + d.vx * dt, d.z + d.vz * dt];
  if (bears(D.region, nx, nz, D.court, 0.9)) {
    d.went += Math.hypot(nx - d.x, nz - d.z);
    [d.x, d.z] = [nx, nz];
  } else {
    [d.vx, d.vz] = [0, 0];
    if (d.falls < 0) d.falls = 0;
  }
  const y = surface(d.x, d.z);
  d.y += (y - d.y) * (1 - Math.exp(-dt * 6));
  const k = 1 - Math.exp(-dt * 2);
  d.sx += ((surface(d.x + 1.5, d.z) - surface(d.x - 1.5, d.z)) / 3 - d.sx) * k;
  d.sz += ((surface(d.x, d.z + 1.5) - surface(d.x, d.z - 1.5)) / 3 - d.sz) * k;
  // its head comes after its foot, and leans down the wind; let go of, it goes with the wind altogether
  const gone = smooth(0, 1, over);
  const lean = d.high * (0.1 + 0.05 * blows) * (1 + 1.6 * gone);
  const [ax, az] = [wind.x * lean - d.vx * d.high * 0.11, wind.z * lean - d.vz * d.high * 0.11];
  const lag = 1 - Math.exp((-dt * 11) / d.high);
  [d.tx, d.tz] = [d.tx + (ax - d.tx) * lag, d.tz + (az - d.tz) * lag];
  d.turn += d.spin * dt * (0.75 + 0.25 * d.shown);
  return true;
}
