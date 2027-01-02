/**
 * 2027-01-02, the trodden ways through the snow (data/snowTuning.ts `trails`; docs/SURFACE_MAPS.md): a road there was a strip of dents, one to each cell, turned any way and as many everywhere, and read as
 * pockmarks. It is what went along it now: two sledges with their runners' lines, the dogs that drew one of them, men who walked beside, there and back; each on a line of its own that strays as a walker's
 * does, and all of it blown full in long stretches, so that a way is now a path and now a few prints going on under the drift. It is pressed into the field his own steps are pressed into
 * (render/snowField.ts), before he comes: so it is as deep, as lit and as shaded as they are, and a step of his goes through it.
 * `marksOf` is pure: the same road always has the same marks. No Three.js.
 */

import type { XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { SNOW } from '../data/snowTuning';
import { regionPlan } from '../world/regionPlan';
import { realmAt } from '../world/worldMap';
import { lumps, snowField, type Press } from './snowField';

const T = SNOW.trails;

/** Ten metres or so of a road: what is pressed along it, and when it was last. */
export interface Stretch {
  x: number; // its middle
  z: number;
  half: number; // metres from there to its farther end
  make: () => Press[];
  marks: Press[] | null;
  at: number; // the seconds it was last begun at
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** What the wind has left of an old mark at a place, 0 (blown full) to 1. */
export const leftAt = (x: number, z: number, old = 0): number =>
  smooth((0.64 * lumps(x + 31, z - 17, T.drift.span[0]) + 0.36 * lumps(x - 5, z + 43, T.drift.span[1]) - old * 0.5 - T.drift.from) / (T.drift.to - T.drift.from));

/** How far a line strays `s` metres along its road, -1..1: the same line, whichever stretch of it is asked for. */
const strays = (s: number, over: number, seed: number): number => 2 * lumps(s, seed * 91.7, over) - 1;

interface Line { off: number; strays: number; over: number }

/** The road's own curve about its `i`th piece: the point `t` of the way along it (0..1), `off` metres to its left, and the way it goes there. */
function curve(pts: readonly XZ[], i: number): (t: number, off: number) => { x: number; z: number; yaw: number } {
  const [b, c] = [pts[i]!, pts[i + 1]!];
  const a = pts[i - 1] ?? { x: 2 * b.x - c.x, z: 2 * b.z - c.z };
  const d = pts[i + 2] ?? { x: 2 * c.x - b.x, z: 2 * c.z - b.z };
  const along = (k: 'x' | 'z', t: number): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
  const going = (k: 'x' | 'z', t: number): number => 0.5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t);
  return (t, off) => {
    const [dx, dz] = [going('x', t), going('z', t)];
    const l = Math.hypot(dx, dz) || 1;
    return { x: along('x', t) + (dz / l) * off, z: along('z', t) - (dx / l) * off, yaw: Math.atan2(dx, dz) };
  };
}

/** An old print: a sole, or a paw, along `yaw`, its edges gone soft. */
function print(x: number, z: number, yaw: number, half: number, ball: number, heel: number, deep: number): Press {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [from, to] = [heel - half, half - ball];
  const reach = half + 0.02;
  return {
    x0: x - reach, z0: z - reach, x1: x + reach, z1: z + reach, wall: Math.min(T.wall, ball * 0.55), lip: 0, spill: 0, rough: 0.01, firm: T.firm, old: true, depth: deep,
    inside(px, pz) {
      const along = (px - x) * s + (pz - z) * c;
      const t = Math.min(1, Math.max(0, (along - from) / (to - from || 1)));
      const at = from + (to - from) * t;
      return heel + (ball - heel) * t - Math.hypot(px - x - s * at, pz - z - c * at);
    },
  };
}

/** A bit of a runner's line. */
function line(a: XZ, b: XZ, half: number, deep: (x: number, z: number) => number): Press {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const l2 = dx * dx + dz * dz || 1;
  return {
    x0: Math.min(a.x, b.x) - half, z0: Math.min(a.z, b.z) - half, x1: Math.max(a.x, b.x) + half, z1: Math.max(a.z, b.z) + half, wall: T.runner.wall, lip: 0, spill: 0, rough: 0.004, firm: T.firm, old: true, depth: deep,
    inside(px, pz) {
      const t = Math.min(1, Math.max(0, ((px - a.x) * dx + (pz - a.z) * dz) / l2));
      return half - Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
    },
  };
}

/** All that is pressed along the `i`th piece of a road, which begins `from` metres along it; `seed`, the road's own; `half`, half the road's breadth. */
export function marksOf(pts: readonly XZ[], i: number, from: number, half: number, seed: number): Press[] {
  const out: Press[] = [];
  const [a, b] = [pts[i]!, pts[i + 1]!];
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  if (long < 0.5) return out;
  const at = curve(pts, i);
  const room = half / 2; // (the lines are laid out for a road four metres wide)
  const offOf = (l: Line, s: number, n: number): number => room * (l.off + l.strays * strays(s, l.over, seed + n));
  const chance = (k: number, n: number): number => hash2(k, n, 7000 + Math.floor(seed * 997));
  /** Every `every` metres of the whole road, those of them that fall within this piece: so that a line goes on over the joint. */
  const each = (every: number, put: (s: number, t: number, k: number) => void): void => {
    for (let k = Math.ceil(from / every); k * every < from + long; k++) put(k * every, (k * every - from) / long, k);
  };
  const D = T.dogs;
  each(D.every, (s, t, k) => {
    const sled = T.sledges[0]!;
    const [side, turn] = [chance(k, 1) * 2 - 1, (chance(k, 2) - 0.5) * 0.5];
    const p = at(t, offOf(sled, s, 1) + side * D.wide);
    const left = leftAt(p.x, p.z, 0.04);
    if (left > 0.3) out.push(print(p.x, p.z, p.yaw + turn, D.size[0], D.size[1], D.size[1], D.deep * left * (0.7 + 0.5 * chance(k, 3))));
  });
  T.sledges.forEach((l, n) => {
    for (const side of [-1, 1]) each(T.runner.step, (s, t) => {
      const [p, q] = [at(t, offOf(l, s, n + 1) + side * T.runner.gauge), at(t + T.runner.step / long, offOf(l, s + T.runner.step, n + 1) + side * T.runner.gauge)];
      if (Math.max(leftAt(p.x, p.z, l.old), leftAt(q.x, q.z, l.old)) > 0.06) out.push(line(p, q, T.runner.half, (x, z) => l.deep * leftAt(x, z, l.old)));
    });
  });
  const B = SNOW.boots;
  T.men.forEach((l, n) => each(l.stride, (s, t, k) => {
    const foot = k % 2 ? 1 : -1;
    const p = at(t + ((chance(k, 20 + n) - 0.5) * 0.1) / long, offOf(l, s, 10 + n) + foot * 0.1);
    const left = leftAt(p.x, p.z, l.old);
    if (left < 0.2) return;
    const yaw = p.yaw + (l.way < 0 ? Math.PI : 0) + foot * l.way * 0.1 + (chance(k, 30 + n) - 0.5) * 0.12;
    out.push(print(p.x, p.z, yaw, (B.length / 2) * 1.05, (B.width / 2) * 1.1, B.width * 0.46, l.deep * left * (0.85 + 0.3 * chance(k, 40 + n))));
  }));
  return out;
}

const roads = new Map<string, Stretch[]>();
/** The stretches of a realm's roads. */
function stretchesOf(realm: string, pts: () => readonly { pts: readonly XZ[]; width: number }[]): Stretch[] {
  let all = roads.get(realm);
  if (all) return all;
  all = [];
  pts().forEach((road, n) => {
    let gone = 0;
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const [a, b] = [road.pts[i]!, road.pts[i + 1]!];
      const [from, long] = [gone, Math.hypot(b.x - a.x, b.z - a.z)];
      gone += long;
      all!.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, half: long / 2, make: () => marksOf(road.pts, i, from, road.width / 2, 0.37 + n * 1.618), marks: null, at: -Infinity });
    }
  });
  roads.set(realm, all);
  return all;
}

let doing: { of: Stretch; next: number } | null = null;
let clock = 0;

/** A new game, or a journey: the snow is whole again, and the ways have yet to be trodden in it. */
export function trailsClear(): void {
  doing = null;
  for (const all of roads.values()) for (const s of all) s.at = -Infinity;
}

/** The ways about (x, z) pressed in, the nearest first, `budget` marks of them in this frame (Infinity: all). `dt` seconds have gone by. */
export function layTrails(x: number, z: number, dt: number, budget: number = T.budget): void {
  clock += dt;
  const realm = realmAt(x, z);
  if (!realm || !T.realms.includes(realm.id)) return;
  const all = stretchesOf(realm.id, () => regionPlan(realm).roads);
  for (let left = budget; left > 0; ) {
    if (!doing) {
      let [best, of] = [Infinity, null as Stretch | null];
      for (const s of all) {
        const away = Math.hypot(s.x - x, s.z - z) - s.half;
        if (away > T.reach) {
          s.marks = null; // (made again in no time where he comes back)
          continue;
        }
        if (clock - s.at >= T.again && away < best) [best, of] = [away, s];
      }
      if (!of) return;
      of.at = clock;
      of.marks ??= of.make();
      doing = { of, next: 0 };
    }
    const marks = doing.of.marks;
    while (marks && left > 0 && doing.next < marks.length) {
      snowField.press(marks[doing.next++]!);
      left--;
    }
    if (!marks || doing.next >= marks.length) doing = null;
  }
}
