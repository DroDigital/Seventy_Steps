/**
 * What flies up as a thing is struck and as it parts (docs/IMPACT.md §5): the dust that lay in it, splinters off the torn wood, crumbs of
 * pottery, the glitter of glass, and what was in it: wine from some of the casks (data/breakables.ts CASK_WINE), which runs out on the floor,
 * and whatever a bottle held. Little of it, and it falls: nothing here burns or bursts. Render only.
 */

import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { breakDef, type Breakable } from '../../world/breakables';
import { CASK_WINE } from '../../data/breakables';
import type { BloodPools } from '../bloodPools';
import type { Rgb } from '../palette';
import type { Particles } from '../particles';
import { cornersOf, type ThingPart } from './drawnThings';

const WINE: Rgb = [0.2, 0.035, 0.06]; // in the air, with the light through it
const SPILT: Rgb = [0.095, 0.03, 0.038]; // ...and what soaks into the boards: nearly black, or it is taken for blood
const FRESH: Rgb = [0.74, 0.58, 0.4]; // torn wood
const GLINT: Rgb = [0.62, 0.72, 0.68];

const spread = (v: number): number => (Math.random() - 0.5) * 2 * v;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** A number of a thing's own, the same every time it is asked. */
export const ownDice = (key: string, salt: number): number => {
  let h = salt;
  for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
  return hash2(h, h >>> 13, salt);
};

/** Whether there is wine in a cask. */
export const holdsWine = (b: Pick<Breakable, 'key' | 'form'>): boolean => b.form === 'cask' && ownDice(b.key, 77) < CASK_WINE;

/** The colour most of a thing is, by its corners. */
export function tintOf(parts: readonly ThingPart[]): Rgb {
  const sum = [0, 0, 0];
  let n = 0;
  for (const p of parts) {
    const c = p.mesh.geometry.getAttribute('color');
    if (!c || p.mat === 'liquid') continue;
    const corners = cornersOf(p);
    for (let k = 0; k < corners.length; k += 7) {
      const i = corners[k];
      sum[0] += c.getX(i);
      sum[1] += c.getY(i);
      sum[2] += c.getZ(i);
      n++;
    }
  }
  return n ? [sum[0] / n, sum[1] / n, sum[2] / n] : [0.5, 0.45, 0.4];
}

export interface Hit { at: V3; dir: V3; force: number }

/** Off the place that was struck: a puff, and splinters or crumbs. */
export function chips(p: Particles, b: Breakable, tint: Rgb, { at, dir, force }: Hit, many: number): void {
  const { stuff } = breakDef(b);
  const floor = b.y + 0.01;
  const pale: Rgb = stuff === 'wood' ? mix(tint, FRESH, 0.65) : stuff === 'glass' ? GLINT : mix(tint, [0.7, 0.64, 0.56], 0.45);
  for (let i = 0; i < many; i++) {
    const v = 0.5 + Math.random() * (1.1 + force * 1.6);
    p.spawn({
      x: at.x + spread(0.06), y: at.y + spread(0.06), z: at.z + spread(0.06),
      vx: dir.x * v * 0.35 + spread(0.9) - dir.x * 0.5, vy: 0.5 + Math.random() * 1.5, vz: dir.z * v * 0.35 + spread(0.9) - dir.z * 0.5,
      life: 1.4 + Math.random() * 2.2, size: stuff === 'wood' ? 0.03 + Math.random() * 0.045 : 0.02 + Math.random() * 0.03,
      color: mix(pale, tint, Math.random() * 0.6), alpha: 1, gravity: 9.4, drag: 0.5, shape: stuff === 'wood' && i % 3 ? 'dash' : 'shard', spin: spread(9), rot: Math.random() * 6.3, hold: 0.7, floor, bounce: 0.22,
    });
  }
}

/** The dust of the whole of it as it comes down, and what was in it. */
export function ruin(p: Particles, marks: BloodPools, b: Breakable, tint: Rgb, hit: Hit, liquid: Rgb | null, time: number): void {
  const { stuff } = breakDef(b);
  const size = Math.max(0.25, Math.min(1.3, (b.hx + b.hz + b.h) / 3));
  const dust: Rgb = mix(mix(tint, [0.5, 0.46, 0.4], 0.6), [0.3, 0.28, 0.25], 0.2);
  const n = stuff === 'glass' ? 3 : Math.round(5 + 6 * size);
  const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
  for (let i = 0; i < n; i++) {
    const [x, z] = [spread(b.hx), spread(b.hz)];
    p.spawn({
      x: b.x + x * c + z * s, y: b.y + 0.08 + Math.random() * b.h * 0.7, z: b.z + z * c - x * s,
      vx: hit.dir.x * 0.35 + spread(0.35), vy: 0.12 + Math.random() * 0.25, vz: hit.dir.z * 0.35 + spread(0.35),
      life: 1.1 + Math.random() * 1.5, size: 0.22 + size * 0.3 * Math.random(), grow: 2.4, color: dust, alpha: 0.2 + 0.1 * Math.random(), gravity: 0.12, drag: 1.7, shape: 'puff', rot: Math.random() * 6.3, thick: Math.random(), spin: spread(0.4),
    });
  }
  chips(p, b, tint, hit, Math.round((stuff === 'glass' ? 16 : 9) + 8 * size * (0.4 + hit.force)));
  const wine = holdsWine(b);
  const wet = wine ? WINE : liquid;
  if (!wet) return;
  const cask = b.form === 'cask';
  for (let i = 0; i < (cask ? 34 : 9); i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * Math.min(b.hx, b.hz) * 0.8;
    p.spawn({
      x: b.x + Math.sin(a) * r, y: b.y + b.h * (0.15 + Math.random() * 0.6), z: b.z + Math.cos(a) * r,
      vx: Math.sin(a) * (0.3 + Math.random() * 0.8) + hit.dir.x * 0.5, vy: Math.random() * 0.7, vz: Math.cos(a) * (0.3 + Math.random() * 0.8) + hit.dir.z * 0.5,
      life: 0.7 + Math.random() * 0.5, size: 0.03 + Math.random() * 0.05, color: wet, alpha: 0.9, gravity: 9.8, drag: 0.2, shape: 'streak', stretch: 0.2, hold: 0.6, floor: b.y + 0.01, bounce: 0,
    });
  }
  const pool = (off: number, across: number, grow: number): void => {
    const a = Math.random() * Math.PI * 2;
    marks.lay({ x: b.x + Math.sin(a) * off, z: b.z + Math.cos(a) * off, from: b.y, size: across, color: wine ? SPILT : wet, wet: true, kind: 0, yaw: a, grow, life: 70 }, time);
  };
  pool(0, cask ? 1.7 + size * 0.6 : 0.42, cask ? 4 : 1.4);
  if (cask) {
    pool(0.55, 1.0, 5);
    pool(0.7, 0.8, 6);
  }
}
