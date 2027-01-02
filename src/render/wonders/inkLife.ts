/**
 * Where the inky things are (2027-01-01; data/wondersDeep.ts INK; inkThings.ts). They were always there: so where each is depends on the land and the hour alone, and nothing is begun when they
 * come into sight and nothing ended when they go. Each square of the land has its own, each of those goes round a way of its own, drawn on by the pulls of its bell; what hangs from it is
 * where it was a little before. They keep over head height, or are not seen near by. They mind neither walls nor trees nor one another. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { INK } from '../../data/wondersDeep';
import { WORLD } from '../../data/tuning';
import { surface } from '../../world/terrain';
import { regionAt } from '../../world/worldMap';

const TAU = Math.PI * 2;
const between = (r: number, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * r;
const soft = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Inky {
  x: number; // the middle of its way
  y: number; // the height it keeps to, of its hem
  z: number;
  size: number;
  roam: number;
  lap: number;
  way: 1 | -1;
  phase: number;
  beat: number;
  chance: number;
  from: number; // how far gone the mind must be to see it
  low: boolean; // it goes lower than a head, and is only seen from farther off
}

/** How long what hangs from one is, in its sizes. */
export const HANGS = 1.55;

/** Those that keep to square (i, j), small or great. */
export function inkOf(i: number, j: number, great: boolean): readonly Inky[] {
  const cell = great ? INK.great.cell : INK.cell;
  const rng = createRng((i + 4096) * 8192 + (j + 4096) + (great ? 0x696e6b : 0x6a656c));
  rng();
  const out: Inky[] = [];
  for (let k = 0; k < (great ? 1 : INK.each); k++) {
    const [x, z, s, r, l, w, p, b, c, m, h, o] = Array.from({ length: 12 }, () => rng()) as [number, number, number, number, number, number, number, number, number, number, number, number];
    if (great && c > INK.great.share) continue;
    const [at, to] = [(i + x) * cell, (j + z) * cell];
    const region = regionAt(at, to)?.id;
    if (!region || !INK.regions.includes(region)) continue;
    const size = great ? between(s, INK.greatSize) : between(s * s, INK.size); // (more small ones than large)
    const roam = between(r, INK.roam) * (great ? 2 : 1);
    const low = !great && o < INK.low.share;
    let floor = WORLD.seaLevel; // the highest ground on its way: it is over that, all of it
    for (let a = 0; a < 6; a++) floor = Math.max(floor, surface(at + Math.sin((a / 6) * TAU) * roam, to + Math.cos((a / 6) * TAU) * roam));
    const over = low ? INK.low.over : INK.clear + between(h * h, great ? INK.greatHigh : INK.high);
    out.push({
      x: at, y: floor + over + size * HANGS * (low ? 0.6 : 1) + 0.4, z: to, size, roam, lap: between(l, INK.lap) * (great ? 1.9 : 1), way: w < 0.5 ? 1 : -1, phase: p * TAU,
      beat: between(b, INK.beat) * (great ? 1.7 : 1), chance: c, from: between(great ? 0.25 + 0.75 * m : m, INK.mind), low,
    });
  }
  return out;
}

/** How far into a beat it is, and how far that beat has thrown it on, metres. */
const beatOf = (it: Inky, time: number): number => time / it.beat + it.chance * 7;

/** Where it is at `time`. */
export function inkAt(it: Inky, time: number, out: V3): V3 {
  const b = beatOf(it, time), into = b - Math.floor(b);
  const on = Math.floor(b) + soft(0.02, 0.85, into); // (it goes by throws, and glides out of each)
  const a = it.phase + it.way * ((on - it.chance * 7) * it.beat / it.lap) * TAU;
  const rise = 0.22 * it.size * (soft(0.0, 0.3, into) - soft(0.35, 1, into));
  out.x = it.x + it.roam * Math.sin(a) + 0.3 * it.roam * Math.sin(2 * a + it.chance * 9);
  out.z = it.z + it.roam * Math.cos(a) + 0.3 * it.roam * Math.cos(3 * a + it.chance * 5);
  out.y = it.y + rise + 0.35 * it.size * (0.5 + 0.5 * Math.sin(time * 0.11 + it.chance * 40));
  return out;
}

/** How far into a beat it is (0..1). */
export const pullOf = (it: Inky, time: number): number => { const b = beatOf(it, time); return b - Math.floor(b); };

/** How much of it is seen by a mind so far gone, `d` metres off. */
export function inkSeen(it: Inky, mind: number, d: number): number {
  const has = soft(it.from, it.from + INK.comes, mind);
  if (has <= 0) return 0;
  const near = it.low ? soft(INK.low.from + it.size, INK.low.to + it.size, d) : soft(INK.lens[0], INK.lens[1], d - it.size * 0.6);
  return has * near * (1 - soft(INK.near - INK.fade, INK.near, d));
}
