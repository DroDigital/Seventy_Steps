/**
 * How the light of what shines in a wood comes and goes (2026-12-31; data/wonders.ts GROWTH_WAYS): a wave that goes over it, a dark that passes over it, a light that one hands on to another.
 * Pure: no Three.js.
 */

import { GROWTH_WAYS as W } from '../../data/wonders';

export type GrowthWay = 'waves' | 'passing' | 'turns';

const fract = (v: number): number => v - Math.floor(v);
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How bright a growth at (x, z) is now, 0 (at its dimmest) to 1; `off`: metres from whoever is there. */
export function shineOf(way: GrowthWay, x: number, z: number, seed: number, time: number, off: number): number {
  if (way === 'waves') {
    const u = (x * 0.8 + z * 0.6 + 7 * Math.sin(x * 0.05 + z * 0.03)) / W.wave - time / W.lap;
    const wave = Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 2), 3);
    return Math.min(1, Math.max(0, wave * 0.85 + 0.1 * Math.sin(time * 1.3 + seed * 40) + 0.45 * smooth(6, 1.5, off)));
  }
  if (way === 'passing') return 0.55 + 0.45 * Math.sin(time * 0.6 + seed * 50);
  // by turns: each has its own moment in the round, and those near one another follow close
  const at = fract(x * 0.031 + z * 0.023 + seed * 0.16);
  const t = fract(time / (W.turn * W.answers) - at) * W.answers;
  return Math.min(1, smooth(0, 0.35, t) * (1 - smooth(0.5, 1.9, t)) + 0.35 * smooth(7, 2, off));
}

/** A darkness that goes over the land: over which spot it goes and when it is there, the way it goes, and when the next comes. */
export interface DarkPass { x: number; z: number; sin: number; cos: number; over: number; next: number }

/** The next one: it will go over (x, z), which it is then `W.dark.from` metres short of. */
export function newPass(x: number, z: number, time: number, chance: () => number): DarkPass {
  const a = chance() * Math.PI * 2;
  const over = time + W.dark.from / W.dark.speed;
  return { x: x + (chance() - 0.5) * W.dark.aside, z: z + (chance() - 0.5) * W.dark.aside, sin: Math.sin(a), cos: Math.cos(a), over, next: time + W.dark.every * (0.7 + 0.6 * chance()) };
}

/** How much of the light at (x, z) such a dark has put out at `time`, 0..1: it goes at once, as it comes over, and is slow to come back; to either side of its way less and less is put out. */
export function darkOver(p: DarkPass, x: number, z: number, time: number): number {
  const [dx, dz] = [x - p.x, z - p.z];
  const ahead = dx * p.sin + dz * p.cos - (time - p.over) * W.dark.speed; // metres it has yet to come
  const aside = Math.abs(dx * p.cos - dz * p.sin);
  const since = -ahead / W.dark.speed;
  const dark = ahead > 0 ? Math.exp(-((ahead / W.dark.edge) ** 2)) : Math.exp(-since / W.dark.back);
  return dark * (1 - smooth(W.dark.wide * 0.6, W.dark.wide, aside));
}

/** Where it is at `time`: the middle of it, over the land. */
export const darkAt = (p: DarkPass, time: number): { x: number; z: number } => {
  const gone = (time - p.over) * W.dark.speed;
  return { x: p.x + p.sin * gone, z: p.z + p.cos * gone };
};
