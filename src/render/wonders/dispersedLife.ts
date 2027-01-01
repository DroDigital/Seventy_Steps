/**
 * How the dispersed of K'n-yan come and go (2026-12-31; data/wondersFar.ts DISPERSED). One is gathered up out of the blue light on an old paved way, goes some steps along it, and frays as it goes; some
 * while after it is elsewhere. Now and then two go side by side. They are nobody's foes: whoever comes near one sees it go to pieces sooner, and none is ever within `never` metres. Pure: no
 * Three.js.
 */

import type { Rng } from '../../core/rng';
import { DISPERSED } from '../../data/wondersFar';
import { chunkContent } from '../../world/chunks';
import { surface } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import { chunksWithin } from './beds';
import { bears, gapAt, type Solids } from './footing';
import type { Seen } from './medusaLife';

export interface Shade {
  x: number;
  y: number;
  z: number;
  yaw: number;
  dx: number; // the way it goes
  dz: number;
  ox: number; // where it began
  oz: number;
  went: number; // metres
  speed: number;
  pace: number;
  seed: number;
  size: number;
  halts: number; // the second of its walk at which it stands a while (beyond its end: never)
  age: number; // seconds since it began to gather
  walks: number; // seconds it goes before it begins to fray
  frays: number; // seconds since it began to (below 0: it has not)
  haste: number; // how much faster than it would
  fray: number; // 0..1
  way: number; // -1 while it is gathered, 1 as it goes
  shown: number;
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far one goes that walks so long, metres: to where the last of it is gone. */
const farOf = (walks: number): number => DISPERSED.pace * (walks + DISPERSED.frays * 0.8);

/** One, or two side by side, on a paved way near him; none where this try finds no way that is clear. `ahead`: the way the picture looks. */
export function shadesAt(rng: Rng, w: Solids, me: { x: number; z: number }, ahead: number, others: readonly Shade[], room: number): Shade[] {
  const D = DISPERSED;
  const ways = chunksWithin(me.x, me.z, D.to).flatMap(([cx, cz]) => [...chunkContent(cx, cz).roads]);
  if (!ways.length || room < 1) return [];
  const road = ways[Math.floor(rng() * ways.length)]!;
  const long = Math.hypot(road.b.x - road.a.x, road.b.z - road.a.z);
  if (long < 1) return [];
  const t = rng();
  const way = rng() < 0.5 ? 1 : -1;
  const [dx, dz] = [((road.b.x - road.a.x) / long) * way, ((road.b.z - road.a.z) / long) * way];
  const walks = between(rng, D.walks);
  const two = room > 1 && rng() < D.pair;
  const side = (rng() - 0.5) * Math.max(0, road.width - 2 * D.room - (two ? D.apart : 0));
  const [x, z] = [road.a.x + (road.b.x - road.a.x) * t + dz * side, road.a.z + (road.b.z - road.a.z) * t - dx * side];
  const off = Math.hypot(x - me.x, z - me.z);
  if (off < D.from || off > D.to) return [];
  const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(x - me.x, z - me.z) - ahead), Math.cos(Math.atan2(x - me.x, z - me.z) - ahead)));
  if (turn > 0.75 && rng() < 0.8) return []; // (mostly where he looks: it is rare enough)
  if (others.some((o) => Math.hypot(o.x - x, o.z - z) < 6)) return [];
  const starts = two ? [-D.apart / 2, D.apart / 2] : [0];
  const far = farOf(walks);
  for (const s of starts) for (let m = 0; m <= far; m += 0.7) {
    const [px, pz] = [x + dx * m + dz * s, z + dz * m - dx * s];
    if (Math.hypot(px - me.x, pz - me.z) < D.shy + 0.8 || !bears(D.region, px, pz, 3) || gapAt(w, px, pz, D.room + 0.1).room < D.room) return [];
  }
  const halts = rng() < 0.45 ? walks * (0.35 + 0.3 * rng()) : 1e9;
  return starts.map((s, i): Shade => {
    const [px, pz] = [x + dz * s, z - dx * s];
    return {
      x: px, y: surface(px, pz), z: pz, yaw: Math.atan2(dx, dz), dx, dz, ox: px, oz: pz, went: 0, speed: 0, pace: D.pace * (two ? 1 : 0.9 + 0.2 * rng()), seed: rng(), size: 0.96 + 0.07 * rng(),
      halts, age: -0.5 * i, walks: walks + 0.8 * i, frays: -1, haste: 1, fray: 1, way: -1, shown: 1,
    };
  });
}

/** One moment of it; `closing`: how fast he comes towards it, m/s. False once it is gone. */
export function pass(o: Shade, dt: number, seen: Seen, closing: number): boolean {
  const D = DISPERSED;
  o.age += dt;
  const off = Math.hypot(o.x - seen.me.x, o.z - seen.me.z);
  const startled = off - Math.max(0, closing) * 0.55 < D.shy || seen.peace < 0.95;
  const walked = o.age - D.gathers;
  if (o.frays < 0 && (walked > o.walks || startled)) {
    // (one that is startled while it is being gathered goes from as far as it had come)
    o.frays = o.fray * D.frays;
    o.way = o.fray > 0.5 ? o.way : 1;
  }
  if (startled) o.haste = 3.2;
  if (o.frays >= 0) {
    o.frays += dt * o.haste;
    o.fray = Math.min(1, o.frays / D.frays);
  } else {
    o.fray = 1 - Math.min(1, Math.max(0, o.age) / D.gathers);
    if (o.fray <= 0) o.way = 1;
  }
  const standing = walked > o.halts && walked < o.halts + 2.4;
  const want = standing ? 0 : o.pace * smooth(-0.6, 1.2, walked) * (1 - 0.35 * (o.frays >= 0 ? o.fray : 0));
  o.speed += (want - o.speed) * (1 - Math.exp(-dt * 3.5));
  o.went += o.speed * dt;
  const sway = 0.1 * Math.sin(o.went * 0.7 + o.seed * 20);
  const [x, z] = [o.ox + o.dx * o.went + o.dz * sway, o.oz + o.dz * o.went - o.dx * sway];
  [o.x, o.z] = [x, z];
  o.y += (surface(x, z) - o.y) * (1 - Math.exp(-dt * 10));
  o.shown = smooth(D.never, D.never + 1.2, off) * (0.35 + 0.65 * seen.peace);
  return !(o.frays >= D.frays || (o.frays >= 0 && o.shown <= 0));
}

/** Whether (x, z) is in a part of the land that has paved ways at all (for the photographs and the tests). */
export const paved = (x: number, z: number): boolean => chunkContent(chunkOf(x), chunkOf(z)).roads.length > 0;
