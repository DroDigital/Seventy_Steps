/**
 * What a trap throws up (2026-12-31): matter, lit by whatever light is there, that falls and settles. Dust off stone, grit from a joint, splinters of a floor
 * broken through, drops, sparks of iron on stone. Nothing here glows but a spark and a glint; but what must be read in a hall with no light in it has a share of its
 * grains that catch some all the same (`caught`): a warning nobody can see is none. Render only.
 */

import type { V3 } from '../../core/geom';
import { DUST } from '../../data/trapLooks';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Particles } from '../particles';

const any = (a: number, b: number): number => a + (b - a) * Math.random();
const turn = (): number => Math.random() * Math.PI * 2;
/** How many of `perSecond` fall in `dt` seconds. */
export const often = (perSecond: number, dt: number): number => { const n = perSecond * dt; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };

/** What a floor or a wall of this stuff comes off as. */
export const dustOf = (texture: string): Rgb => (DUST[texture] ?? DUST.other) as Rgb;

/** `caught`: how much of its own colour shows with no light on it (0: none, it is lit as all else is). */
export interface Cloud { n: number; r?: number; out?: number; up?: number; size?: number; grow?: number; alpha?: number; life?: number; color: Rgb; sink?: number; way?: V3; caught?: number }
/** Dust that hangs: `n` puffs within `r` metres, borne outward at `out` m/s, up at `up`, and along `way`. */
export function dust(p: Particles, at: V3, o: Cloud): void {
  const { r = 0.3, out = 0.4, up = 0.25, size = 0.35, grow = 2.6, alpha = 0.3, life = 1.6, sink = 0.12, way, caught = 0 } = o;
  for (let i = 0; i < o.n; i++) {
    const [a, d] = [turn(), Math.sqrt(Math.random())];
    const v = out * any(0.5, 1.2);
    p.spawn({
      x: at.x + Math.sin(a) * d * r, y: at.y + any(0, 0.12), z: at.z + Math.cos(a) * d * r, vx: Math.sin(a) * v + (way?.x ?? 0), vy: up * any(0.4, 1.3) + (way?.y ?? 0), vz: Math.cos(a) * v + (way?.z ?? 0),
      life: life * any(0.6, 1.3), size: size * any(0.6, 1.3), grow, color: scaleRgb(o.color, any(0.8, 1.1) * (caught || 1)), glow: caught > 0, alpha: alpha * any(0.6, 1), gravity: sink, drag: 1.8, shape: 'puff', thick: Math.random() * 0.99, rot: turn(), spin: any(-0.4, 0.4),
    });
  }
}

export interface Bits { n: number; r?: number; out?: number; up?: number; size?: number; color: Rgb; other?: Rgb; long?: boolean; floor?: number; way?: V3; life?: number; caught?: number }
/** Bits that fly and fall and lie a moment: grit and chips, or splinters (`long`). */
export function bits(p: Particles, at: V3, o: Bits): void {
  const { r = 0.2, out = 1, up = 1.6, size = 0.035, life = 1.5, way, caught = 0 } = o;
  for (let i = 0; i < o.n; i++) {
    const [a, d] = [turn(), Math.sqrt(Math.random())];
    const v = out * any(0.3, 1.2);
    p.spawn({
      x: at.x + Math.sin(a) * d * r, y: at.y + 0.02, z: at.z + Math.cos(a) * d * r, vx: Math.sin(a) * v + (way?.x ?? 0), vy: up * any(0.3, 1.2) + (way?.y ?? 0), vz: Math.cos(a) * v + (way?.z ?? 0),
      life: life * any(0.6, 1.4), size: size * any(0.6, 1.5), color: scaleRgb(mixRgb(o.color, o.other ?? o.color, Math.random()), caught || 1), glow: caught > 0, alpha: 1, gravity: 9.6, drag: 0.5, shape: o.long && i % 3 ? 'dash' : 'shard', spin: any(-9, 9), rot: turn(), hold: 0.7, floor: o.floor ?? p.ground?.(at.x, at.z) ?? at.y, bounce: 0.24,
    });
  }
}

/** Drops of water thrown up. */
export function drops(p: Particles, at: V3, o: Bits): void {
  const { r = 0.3, out = 1, up = 2.6, size = 0.05, way, caught = 0 } = o;
  for (let i = 0; i < o.n; i++) {
    const [a, d] = [turn(), Math.sqrt(Math.random())];
    const v = out * any(0.3, 1.2);
    p.spawn({
      x: at.x + Math.sin(a) * d * r, y: at.y + 0.05, z: at.z + Math.cos(a) * d * r, vx: Math.sin(a) * v + (way?.x ?? 0), vy: up * any(0.4, 1.2) + (way?.y ?? 0), vz: Math.cos(a) * v + (way?.z ?? 0),
      life: any(0.5, 1), size: size * any(0.6, 1.4), color: scaleRgb(o.color, caught || 1), glow: caught > 0, alpha: 0.8, gravity: 9.8, drag: 0.2, shape: 'streak', stretch: 0.14, hold: 0.6, floor: o.floor ?? p.ground?.(at.x, at.z) ?? at.y, bounce: 0,
    });
  }
}

/** Sparks of iron on stone. */
export function sparks(p: Particles, at: V3, n: number, speed = 3, way?: V3): void {
  for (let i = 0; i < n; i++) {
    const a = turn();
    p.spawn({ x: at.x, y: at.y, z: at.z, vx: Math.sin(a) * speed * any(0.2, 1) + (way?.x ?? 0), vy: any(0.2, 1) * speed * 0.7 + (way?.y ?? 0), vz: Math.cos(a) * speed * any(0.2, 1) + (way?.z ?? 0), life: any(0.18, 0.5), size: 0.03, grow: 0.4, color: [1, 0.8, 0.45], colorEnd: [0.7, 0.2, 0.05], glow: true, gravity: 7, drag: 0.8, shape: 'streak', stretch: 0.09, hold: 0.3 });
  }
}

/** Light caught for a moment on a point of steel: what there is to see of a thing that waits in the dark. */
export function glint(p: Particles, at: V3, size: number, color: Rgb = [0.95, 0.9, 0.78]): void {
  p.spawn({ x: at.x, y: at.y, z: at.z, life: 0.22, size, grow: 0.25, color, colorEnd: scaleRgb(color, 0.4), glow: true, shape: 'cross', rot: any(-0.25, 0.25), spin: 1.2, hold: 0.25 });
}
