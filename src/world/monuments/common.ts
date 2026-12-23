/**
 * What the monuments' blueprints share (world/monumentKit.ts is the kit they build with): a hall of four walls with its doorways and
 * its roof, an arch over a way, steps up a mound, rows and rings of columns, braziers, and the pavings. In a blueprint's frame: `a`
 * out of its front, `c` to the left, degrees turning from the front toward the left. Pure: no Three.js.
 */

import type { GroundSpec } from '../../data/arenaSets';
import type { Vec3 } from '../../data/tuning';
import type { AC, Kit, Opt } from '../monumentKit';
import type { Stuff } from '../props';

const RAD = Math.PI / 180;

export interface HallOpt {
  v?: number; // the walls' variant (render/workShapesWalls.ts `workWall`)
  stuff?: Stuff;
  thick?: number;
  door?: number; // the front doorway's width (3.4; 0: none)
  back?: number; // and doorways in its back and its sides
  sides?: number;
  roof?: 'gable' | 'hip' | 'broken' | 'none';
  rise?: number; // the roof's
  roofStuff?: Stuff;
  y?: number;
  window?: boolean; // a lit round window in its front gable
}

/** A hall: its middle at (a, c), `la` its half length along a, `lc` its half breadth, `h` its walls' height. */
export function hall(k: Kit, a: number, c: number, la: number, lc: number, h: number, o: HallOpt = {}): void {
  const t = o.thick ?? 0.8;
  const y = o.y ?? 0;
  const doors: [number, number, number][] = [];
  if (o.door !== 0) doors.push([0, 0.5, o.door ?? 3.4]);
  if (o.back) doors.push([2, 0.5, o.back]);
  if (o.sides) doors.push([1, 0.5, o.sides], [3, 0.5, o.sides]);
  k.walls('work_wall', [[a + la, c + lc], [a + la, c - lc], [a - la, c - lc], [a - la, c + lc]], h, t, { closed: true, doors, v: o.v, stuff: o.stuff, y });
  for (const [seg, , w] of doors) { // a lintel over each doorway, above a tall body's head
    const [pa, pc, face] = seg === 0 ? [a + la, c, 0] : seg === 2 ? [a - la, c, 0] : seg === 1 ? [a, c - lc, 90] : [a, c + lc, 90];
    const top = Math.min(h - 0.3, 4.6);
    if (h - top > 0.4) k.built('work_wall', pa, pc, [w / 2 + 0.1, t / 2, h - top], { face, y: y + top, walk: true, stuff: o.stuff });
  }
  const roof = o.roof ?? 'gable';
  if (roof === 'none') return;
  const rise = o.rise ?? Math.min(la, lc) * 0.8;
  const along = la >= lc; // the ridge runs the hall's long way
  const [rw, rd] = along ? [la, lc] : [lc, la];
  k.built('work_roof', a, c, [rw + t / 2, rd + t / 2, rise], { face: along ? 90 : 0, y: y + h, walk: true, v: roof === 'hip' ? 1 : roof === 'broken' ? 2 : 0, stuff: o.roofStuff });
  if (roof === 'hip') return;
  for (const s of [1, -1]) k.built('work_gable', along ? a + s * la : a, along ? c : c + s * lc, [rd + t / 2, t / 2, rise], { face: along ? 0 : 90, y: y + h, walk: true, stuff: o.stuff, v: o.window && s === 1 ? 1 : 0 });
}

/** An arch over a way at (a, c), looking toward `face`: two piers and the span on them. `width` and `height` overall; `pier`: the left one alone, where arches stand corner to corner and each has the next one's for its other. */
export function arch(k: Kit, a: number, c: number, face: number, width: number, height: number, depth: number, o: Opt & { pier?: 'left' } = {}): void {
  const W = width / 2;
  const spanH = Math.min(height - 2.6, 0.72 * W + Math.max(0.45, 0.12 * W) * 0.7 + 1.2);
  const [pw, pierH] = [W * 0.28, height - spanH];
  const u = [Math.sin(face * RAD), -Math.cos(face * RAD)] as const; // along its breadth
  for (const s of o.pier ? [1] : [-1, 1]) k.built('work_wall', a + u[0] * s * (W - pw / 2), c + u[1] * s * (W - pw / 2), [pw / 2, depth / 2, pierH], { ...o, face, y: o.y });
  k.built('work_arch', a, c, [W, depth / 2, spanH], { ...o, face, y: (o.y ?? 0) + pierH, walk: true });
}

/** How high the earth of a round mound of radius `R` stands `r` metres from its middle, meeting the level over `blend` metres (2026-12-22: what is set on its slope stands on it, not in it). */
export const onMound = (r: number, R: number, blend: number, rise: number): number => {
  const t = 1 - Math.min(1, Math.max(0, (r - R) / blend));
  return rise * t * t * (3 - 2 * t);
};

/** Steps up the slope of a round mound of radius `R` whose earth meets the level over `blend` metres: at `deg` about it, `width` broad. */
export function moundStair(k: Kit, R: number, blend: number, rise: number, deg: number, width: number, at: AC = [0, 0], y = 0): void {
  const d = R + blend / 2 - (rise < 0 ? (width / 2) ** 2 / (2 * R + blend) : 0); // (down into a pit, whose bank curves in on the flight's sides: a little farther in, so their ends are out of it)
  k.built('work_stair', at[0] + Math.cos(deg * RAD) * d, at[1] + Math.sin(deg * RAD) * d, [width / 2, blend / 2, rise], { face: deg, walk: true, y });
}

/** Steps up the front (or the side `face` looks from) of a mound whose edge there is `edge` metres from (0, 0). */
export function edgeStair(k: Kit, edge: number, blend: number, rise: number, face: number, width: number, off = 0, y = 0): void {
  const d = edge + blend / 2;
  const [fa, fc] = [Math.cos(face * RAD), Math.sin(face * RAD)];
  k.built('work_stair', fa * d - fc * off, fc * d + fa * off, [width / 2, blend / 2, rise], { face, walk: true, y });
}

/** `n` things from one point to another, both ends among them. */
export function row(from: AC, to: AC, n: number, fn: (a: number, c: number, i: number) => void): void {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    fn(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, i);
  }
}

/** A column of radius `r` and height `h`. */
export const column = (k: Kit, a: number, c: number, r: number, h: number, o: Opt = {}): void => void k.built('work_column', a, c, [r, r, h], { round: true, ...o });

/** A brazier burning at (a, c). */
export const brazier = (k: Kit, a: number, c: number, y = 0, s = 1): void => void k.model('px_brazier', a, c, { lit: 'fire', y, s, round: true, keep: 0.5 });

/** A colonnade about a rectangle: columns every `step` along its sides (none where `skip` says), a beam on their heads. */
export function peristyle(k: Kit, la: number, lc: number, step: number, r: number, h: number, o: Opt & { beam?: number; skip?: (a: number, c: number) => boolean } = {}): void {
  const beam = o.beam ?? Math.max(0.9, h * 0.12);
  const [na, nc] = [Math.max(2, Math.round((2 * la) / step) + 1), Math.max(2, Math.round((2 * lc) / step) + 1)];
  const put = (a: number, c: number): void => void (o.skip?.(a, c) || column(k, a, c, r, h, o));
  for (const s of [1, -1]) {
    row([la, s * lc], [-la, s * lc], na, put);
    row([s * la, lc], [s * la, -lc], nc, (a, c, i) => i > 0 && i < nc - 1 && put(a, c));
    k.built('work_lintel', 0, s * lc, [la + r * 1.3, r * 1.2, beam], { face: 90, y: (o.y ?? 0) + h, walk: true, tint: o.tint, glow: o.glow });
    k.built('work_lintel', s * la, 0, [lc + r * 1.3, r * 1.2, beam], { face: 0, y: (o.y ?? 0) + h, walk: true, tint: o.tint, glow: o.glow });
  }
}

/**
 * A monument's floor: the texture laid over the land within its paved ground, its edge ragged and giving way to the land over a few
 * metres (no drawn circle, no rim), a paler heart and rays from it if asked.
 */
export const paving = (texture: string, tint: Vec3, o: { gain?: number; rays?: number; heart?: number; reach?: number } = {}): GroundSpec => ({
  texture, tint, gain: o.gain ?? 1.1, reach: o.reach ?? 6, ragged: 2.6,
  ...(o.heart && { bands: [{ r0: 0, r1: o.heart, k: 1.2 }] }),
  ...(o.rays && { spokes: { n: o.rays, width: 4, k: 0.8, r0: 0.2, r1: 0.9 } }),
});

/** A round wall of `n` straight lengths at radius `R` (to their middles): none where `skip` names a length (0 is the front's, counted toward the left), or beyond `arc`. */
export function roundWall(k: Kit, R: number, n: number, h: number, thick: number, o: Opt & { skip?: readonly number[]; arc?: readonly [number, number]; at?: AC; id?: string } = {}): void {
  const [a0, c0] = o.at ?? [0, 0];
  const rc = R / Math.cos(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const deg = (i * 360) / n;
    if (o.skip?.includes(i) || (o.arc && (deg < o.arc[0] || deg > o.arc[1]))) continue;
    const [d0, d1] = [(deg - 180 / n) * RAD, (deg + 180 / n) * RAD];
    k.wall(o.id ?? 'work_wall', [a0 + Math.cos(d0) * rc, c0 + Math.sin(d0) * rc], [a0 + Math.cos(d1) * rc, c0 + Math.sin(d1) * rc], h, thick, o);
  }
}

/** A ring of beams on the heads of `n` columns standing at radius `R`, `y` up. */
export function ringBeam(k: Kit, R: number, n: number, y: number, h: number, thick: number, o: Opt & { at?: AC } = {}): void {
  const [a0, c0] = o.at ?? [0, 0];
  for (let i = 0; i < n; i++) {
    const [d0, d1] = [((i * 360) / n) * RAD, (((i + 1) * 360) / n) * RAD];
    const [p, q] = [[a0 + Math.cos(d0) * R, c0 + Math.sin(d0) * R], [a0 + Math.cos(d1) * R, c0 + Math.sin(d1) * R]] as const;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    k.built('work_lintel', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, [len / 2 + thick * 0.3, thick / 2, h], { ...o, face: ((i + 0.5) * 360) / n, y, walk: true });
  }
}

/** Posts for a guard on a ring about (a, c). */
export const postRing = (k: Kit, n: number, radius: number, at: AC = [0, 0], start = 20): void => k.ring(n, radius, (a, c) => k.post(a, c), { at, start });
