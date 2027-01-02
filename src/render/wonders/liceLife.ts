/**
 * How the sea-lice live (2027-01-01; data/seaLice.ts). In the dark they sit in heaps about the slabs and go a hand's breadth now and then. Where the light comes they run from it like
 * spilled beads, in starts, every one its own way, and are down the cracks or sit where the dark begins; when it has gone they come up again one by one. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../core/rng';
import { SEA_LICE as L } from '../../data/seaLice';
import { chunkContent } from '../../world/chunks';
import { waterOver } from '../../world/herds';
import { inDungeon, standable } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';

export interface Louse {
  readonly home: { x: number; z: number };
  readonly seed: number;
  readonly long: number; // metres
  x: number;
  y: number;
  z: number;
  face: number;
  rise: number; // how the ground goes up before it, metres to a metre
  vx: number;
  vz: number;
  vy: number;
  left: number; // seconds of this start, or of this stop
  goes: boolean;
  way: 'sits' | 'feels' | 'runs' | 'hides';
  t: number; // seconds more of it
  hid: number; // 0 on the slab, 1 down a crack
  gait: number; // radians its legs have gone
}
export interface Company { readonly x: number; readonly y: number; readonly z: number; readonly lice: Louse[]; readonly rng: Rng }
/** What they run from: where it is, and how far it is felt. */
export interface Light { x: number; z: number; reach: number }
/** The height of the ground as it is drawn. */
export type Ground = (x: number, z: number) => number;

const TAU = Math.PI * 2;
const STONES: ReadonlySet<string> = new Set(['monolith', 'pillar', 'rock', 'ruin', 'obelisk', 'wall']);
const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const dry = (x: number, z: number): boolean => standable(x, z) && !inDungeon(x, z) && waterOver(x, z) < -0.04;

/** How far it is from (x, z) to the edge of the nearest stone. */
function stoneBy(x: number, z: number): number {
  return chunkContent(chunkOf(x), chunkOf(z)).props.reduce((d, p) => (STONES.has(p.kind) ? Math.min(d, Math.abs(Math.hypot(p.x - x, p.z - z) - Math.min(p.w, p.d) / 2)) : d), Infinity);
}

/** The company of the square (i, j) of the land, or null where there is none: of four places of it the driest and the nearest a stone. */
export function companyAt(i: number, j: number, ground: Ground): Company | null {
  const rng = createRng(((i + 4096) * 8192 + (j + 4096)) ^ 0x6c6963);
  rng();
  if (rng() > L.often) return null;
  let best: { x: number; z: number; d: number } | null = null;
  for (let k = 0; k < 4; k++) {
    const [x, z] = [(i + rng()) * L.square, (j + rng()) * L.square];
    const c = chunkContent(chunkOf(x), chunkOf(z));
    if ((c.region ?? c.coast)?.id !== L.region || !dry(x, z)) continue;
    const y = ground(x, z);
    if (Math.max(Math.abs(ground(x + 1, z) - y), Math.abs(ground(x, z + 1) - y)) > L.slope) continue;
    const d = stoneBy(x, z);
    if (!best || d < best.d) best = { x, z, d };
  }
  if (!best) return null;
  const heaps = Array.from({ length: L.heaps }, () => ({ a: rng() * TAU, r: L.spread * 0.6 * Math.sqrt(rng()), wide: 0.25 + 0.45 * rng() }));
  const lice: Louse[] = [];
  const n = Math.round(between(rng, L.count));
  for (let k = 0; k < n; k++) {
    const h = heaps[Math.floor(rng() * heaps.length)]!;
    const [a, r] = [rng() * TAU, h.wide * L.spread * 0.7 * rng()];
    const at = { x: best.x + Math.sin(h.a) * h.r + Math.sin(a) * r, z: best.z + Math.cos(h.a) * h.r + Math.cos(a) * r };
    if (!dry(at.x, at.z)) continue;
    lice.push({ home: at, seed: rng(), long: between(rng, L.size), ...at, y: ground(at.x, at.z), face: rng() * TAU, rise: 0, vx: 0, vz: 0, vy: 0, left: 0, goes: false, way: 'sits', t: rng() * L.strolls[1], hid: 0, gait: 0 });
  }
  return lice.length > 8 ? { x: best.x, y: ground(best.x, best.z), z: best.z, lice, rng } : null;
}

/** Sets it off for `seconds` along `face` at `pace`, by the ground as it is where that ends; false where it would be wet there. */
function setsOff(q: Louse, face: number, pace: number, seconds: number, ground: Ground): boolean {
  const [vx, vz] = [Math.sin(face) * pace, Math.cos(face) * pace];
  const to = { x: q.x + vx * seconds, z: q.z + vz * seconds };
  if (waterOver(to.x, to.z) > -0.03) return false;
  [q.y, q.vx, q.vz, q.vy, q.face, q.left, q.goes] = [ground(q.x, q.z), vx, vz, (ground(to.x, to.z) - ground(q.x, q.z)) / seconds, face, seconds, true];
  q.rise = q.vy / pace;
  return true;
}

const stop = (q: Louse, seconds: number): void => void ([q.goes, q.left, q.vx, q.vy, q.vz] = [false, seconds, 0, 0, 0]);

/** A moment of one of them. */
export function liveLouse(q: Louse, rng: Rng, dt: number, light: Light, ground: Ground): void {
  const [dx, dz] = [q.x - light.x, q.z - light.z];
  const d = Math.hypot(dx, dz);
  const reach = light.reach * (0.86 + 0.28 * q.seed);
  q.t -= dt;
  if (q.way === 'hides') {
    q.hid = Math.min(1, q.hid + dt / 0.13);
    if (Math.hypot(q.home.x - light.x, q.home.z - light.z) < reach + 1) q.t = Math.max(q.t, between(rng, L.back));
    if (q.t > 0) return;
    Object.assign(q, { x: q.home.x, z: q.home.z, y: ground(q.home.x, q.home.z), face: rng() * TAU, rise: 0, way: 'sits', t: between(rng, L.strolls) });
    stop(q, 1);
    return;
  }
  q.hid = Math.max(0, q.hid - dt / 0.5);
  if (q.way === 'sits' && d < reach) [q.way, q.t] = ['feels', L.waits * rng() * (0.3 + 0.7 * Math.min(1, d / Math.max(0.1, reach)))];
  if (q.way === 'feels' && q.t <= 0) {
    [q.way, q.t] = ['runs', between(rng, L.runs)];
    stop(q, 0);
  }
  if (q.way === 'runs' && q.t <= 0) {
    if (d < reach || rng() < L.cracks) [q.way, q.t] = ['hides', between(rng, L.back)];
    else [q.way, q.t] = ['sits', between(rng, L.strolls)];
    stop(q, 0.2);
    return;
  }
  if (q.goes) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    q.gait += (Math.hypot(q.vx, q.vz) * dt * TAU) / (q.long * 0.9);
  }
  if ((q.left -= dt) > 0) return;
  if (q.way === 'runs') {
    if (q.goes) return stop(q, between(rng, L.stops));
    const face = Math.atan2(dx, dz) + (rng() - 0.5) * 2 * L.aside;
    if (!setsOff(q, face, between(rng, L.speed), between(rng, L.starts), ground)) [q.way, q.t] = ['hides', between(rng, L.back)];
    return;
  }
  if (q.goes || q.t > 0) return stop(q, 0.3);
  q.t = between(rng, L.strolls);
  const home = Math.hypot(q.home.x - q.x, q.home.z - q.z) > 0.5;
  setsOff(q, home ? Math.atan2(q.home.x - q.x, q.home.z - q.z) : q.face + (rng() - 0.5) * 2, L.ambles * (0.6 + 0.8 * rng()), 0.5 + 1.3 * rng(), ground);
}
