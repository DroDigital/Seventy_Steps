/**
 * How the dead tree of the whippoorwills grew ("The Dunwich Horror"; the set piece `sc_bird_tree`), and where on its boughs the birds sit: its limbs
 * for whoever builds it (render/scenes/country.ts), its perches for whoever lives there (world/sceneLives.ts). In the tree's own frame, its foot at
 * the origin; the same every time for a tree. Pure: no Three.js.
 */

import { createRng } from '../core/rng';
import type { Prop } from './props';

type At = readonly [number, number, number];

export interface Limb {
  from: At;
  to: At;
  thick: number; // metres through at its root, half...
  thin: number; // ...and at its end
  sides: number;
  shade: number; // times the bark's colour
}

/** A bird on a bough. */
export interface Perch {
  at: At; // on the middle of the bough
  thick: number; // how far through the bough is there, half
  turn: number; // about its own feet, from the way the tree faces (+z)
  slope: number; // how steeply it lies, its head up, as the bough does under it: on one too steep to sit across, along it, as a nightjar sleeps
  size: number;
  tone: number; // how light it is of its kind
  shines: boolean; // whether its eyes catch the light
}

const ACROSS = 0.62; // radians a bough may climb and still be sat across
const [LENGTH, BREADTH] = [0.3, 0.12]; // metres of it one of the usual size takes up, lying along it, and across it

export function growBirdTree(p: Pick<Prop, 'h' | 'w' | 'seed'>): { limbs: Limb[]; perches: Perch[] } {
  const { h, w } = p;
  const rng = createRng(p.seed * 31 + 7); // (as render/scenes/kit.ts rngOf: the tree is the one it was)
  const limbs: Limb[] = [];
  const perches: Perch[] = [];
  const settle = (a: At, b: At, thick: number, thin: number): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const climb = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]));
    const along = Math.atan2(b[0] - a[0], b[2] - a[2]);
    let free = 0; // how far along it the next may sit
    for (let t = 0.12; t < 1; t += 0.2 / len + rng() * 0.12) {
      const size = 0.85 + rng() * 0.4;
      const tone = 0.7 + rng() * 0.6;
      const at: At = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const turn = (rng() - 0.5) * 0.5;
      const shines = rng() < 0.7;
      const through = thick + (thin - thick) * t;
      const steep = Math.abs(climb) > ACROSS;
      const faces = !steep ? turn : climb > 0 ? along : along + Math.PI;
      const runs = Math.cos(along - faces); // how far it lies along the bough rather than across it
      const room = size * (BREADTH + (LENGTH - BREADTH) * Math.abs(runs));
      if (t * len < free) continue;
      free = t * len + room;
      perches.push({ at, thick: through, turn: faces, size, tone, shines, slope: Math.atan(Math.tan(climb) * runs) });
    }
  };
  const grow = (from: At, dir: number, up: number, len: number, r: number, deep: number): void => {
    const to: At = [from[0] + Math.sin(dir) * Math.cos(up) * len, from[1] + Math.sin(up) * len, from[2] + Math.cos(dir) * Math.cos(up) * len];
    limbs.push({ from, to, thick: r, thin: r * 0.62, sides: 7, shade: 0.85 + rng() * 0.3 });
    if (deep < 2) settle(from, to, r, r * 0.62);
    if (deep > 0) for (const s of [-1, 1]) grow(to, dir + s * (0.4 + rng() * 0.45), up * 0.85 + (rng() - 0.4) * 0.7, len * (0.62 + rng() * 0.16), r * 0.6, deep - 1);
  };
  let at: At = [0, -0.2, 0];
  let r = w * 0.62;
  for (let i = 0; i < 4; i++) {
    const to: At = [at[0] + (rng() - 0.5) * 0.35, at[1] + h * 0.12, at[2] + (rng() - 0.5) * 0.35];
    limbs.push({ from: at, to, thick: r, thin: r * 0.88, sides: 10, shade: 1 });
    [at, r] = [to, r * 0.88];
  }
  for (let i = 0; i < 5; i++) grow(at, i * 1.26 + rng() * 0.5, 0.45 + rng() * 0.65, h * 0.22, r * 0.6, 2);
  for (let i = 0; i < 6; i++) limbs.push({ from: [0, 0.3, 0], to: [Math.sin(i * 1.05) * w * 2, -0.1, Math.cos(i * 1.05) * w * 2], thick: w * 0.32, thin: 0.05, sides: 6, shade: 1 });
  return { limbs, perches };
}
