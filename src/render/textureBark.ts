/**
 * 2026-12-22, a tree's bark (docs/SURFACE_MAPS.md): long plates between furrows that wander, meet and part again up the trunk, each plate
 * standing out by its own measure and lifting at its lower end, so that a trunk's outline is broken wherever one plate gives way to the
 * next. The trees wore the planks' texture before it, whose joints run straight up a trunk, where nothing of a groove is seen from the side.
 * u runs round the trunk and v up it. Pure; it tiles.
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { scaleRgb, type Rgb } from './palette';
import type { TexelFn } from './textureMasonry';

/** Its colour, which is the planks' on the average, so that a trunk is as dark as it was. */
const BASE: Rgb = [0.399, 0.293, 0.247];

const COLS = 16; // furrows round one repeat
const ROWS = 6; // and the breaks up each of its ridges
const WANDER = 0.62; // how far a furrow strays from its place, in columns: past a half, so two of them meet and a ridge between them runs out

const wrap = (i: number, n: number): number => ((i % n) + n) % n;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** What is at (u, v): how far from the nearest furrow's and the nearest break's middle (in shares of a repeat), and the plate it is of: its own number, and how far down it (0 at its upper end, 1 at its lower). */
function plate(u: number, v: number, seed: number): { furrow: number; crack: number; id: number; down: number } {
  const x = (u + (fbm(u * 24, v * 24, seed + 11, 2, 24) - 0.5) * 0.02) * COLS; // (ragged)
  const y = (v + (fbm(u * 24, v * 24, seed + 12, 2, 24) - 0.5) * 0.03) * ROWS;
  const c = Math.floor(x);
  let [furrow, col] = [9, c - 2];
  for (let i = c - 2; i <= c + 3; i++) {
    const at = i + (fbm(wrap(i, COLS), v * 5, seed + 41, 2, COLS, 5) - 0.5) * 2 * 1.6 * WANDER;
    furrow = Math.min(furrow, Math.abs(x - at));
    if (at <= x) col++;
  }
  const across = x - col - 0.5;
  col = wrap(col, COLS);
  const r = Math.floor(y);
  let [crack, below, above] = [9, -9, 9];
  let id = 0;
  for (let k = r - 2; k <= r + 2; k++) {
    const kk = wrap(k, ROWS);
    if (hash2(col, kk, seed + 53) > 0.84) continue; // (a break left out: a longer plate)
    const two = Math.floor(wrap(col + (kk % 2), COLS) / 2); // two ridges break at nearly one height
    const at = k + 0.5 + (hash2(two, kk, seed + 51) - 0.5) * 0.72 + (hash2(col, kk, seed + 52) - 0.5) * 0.2 + (hash2(col, kk, seed + 55) - 0.5) * 0.36 * across; // (and none of them level)
    crack = Math.min(crack, Math.abs(y - at));
    if (at <= y && at > below) [below, id] = [at, hash2(col, kk, seed + 54)];
    if (at > y) above = Math.min(above, at);
  }
  return { furrow: furrow / COLS, crack: crack / ROWS, id, down: (above - y) / Math.max(above - below, 1e-6) };
}

/** What is cut at (u, v), 0 (nothing) to 1 (its floor), and how far the plate there stands out, 0 to 1. */
function cut(u: number, v: number, seed: number): { deep: number; top: number; id: number } {
  const p = plate(u, v, seed);
  const wide = -0.002 + 0.014 * fbm(u * 6, v * 5, seed + 13, 2, 6, 5); // half a furrow's floor: wide here, there no more than a crease
  const furrow = 1 - smooth(wide, wide + 0.012, p.furrow);
  const crack = (1 - smooth(0.001, 0.011, p.crack)) * smooth(0.34, 0.52, fbm(u * 18, v * 9, seed + 14, 2, 18, 9)); // (a break comes and goes across a ridge)
  return { deep: Math.max(furrow, crack * 0.85), top: 0.52 + 0.38 * p.id + 0.4 * (p.down - 0.5), id: p.id };
}

/** The fibre of a plate's face, drawn out along the trunk. */
const fibre = (u: number, v: number, seed: number): number => fbm(u * 40, v * 9, seed + 21, 3, 40, 9);

export const bark: TexelFn = (u, v, seed) => {
  const c = cut(u, v, seed);
  const old = fbm(u * 6, v * 4, seed + 31, 3, 6, 4); // paler and darker, a hand's breadth at a time
  return scaleRgb(BASE, (0.36 + 0.66 * fibre(u, v, seed) + 0.4 * old + 0.3 * c.id) * (1 - 0.5 * c.deep));
};

/** Its form, 0..1 (render/reliefForm.ts): the plates' rough faces, down to the furrows between them. */
export function barkForm(u: number, v: number, seed: number): number {
  const c = cut(u, v, seed);
  return Math.min(1, Math.max(0, (c.top + 0.44 * (fibre(u, v, seed) - 0.5)) * (1 - c.deep)));
}
