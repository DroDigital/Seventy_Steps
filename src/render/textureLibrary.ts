/** The University Library's walnut, brass inlay and woven runners, drawn at the world's texel size. */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { ease, edgePx, type TexelFn } from './textureMasonry';

const WALNUT: Rgb = [0.65, 0.47, 0.34];
const BRASS: Rgb = [0.81, 0.66, 0.42];
const BRONZE: Rgb = [0.53, 0.40, 0.26];

/** Perpendicular four-by-one slats in a running herringbone, with grain turned along each slat. */
export const parquet: TexelFn = (u, v, seed) => {
  const [x, y] = [u * 16, v * 16];
  const [col, row] = [Math.floor(x), Math.floor(y)];
  const offset = (col - row + 16) % 8;
  const acrossX = offset < 4;
  const [left, top] = acrossX ? [col - offset, row] : [col, row - (7 - offset)];
  const [length, width] = acrossX ? [x - left, y - top] : [y - top, x - left];
  const board = hash2((left + 16) % 16, (top + 16) % 16, seed);
  const grain = fbm(length * 0.72 + board * 28, width * 9, seed, 3);
  const wear = fbm(u * 3, v * 3, seed + 11, 3, 3);
  const seam = Math.min(edgePx(length / 4, 32), edgePx(width, 8));
  const edge = seam < 0.6 ? 0.66 : seam < 1.4 ? 0.9 : 1;
  const wood = mixRgb(WALNUT, [0.74, 0.59, 0.45], wear * 0.45);
  return scaleRgb(wood, edge * (0.79 + 0.27 * board + 0.21 * grain));
};

/** The parquet's form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): each slat as `parquet` lays it, a shade off level of its own, its arrises eased into the seams. */
export function parquetForm(u: number, v: number, seed: number): number {
  const [x, y] = [u * 16, v * 16];
  const [col, row] = [Math.floor(x), Math.floor(y)];
  const offset = (col - row + 16) % 8;
  const acrossX = offset < 4;
  const [left, top] = acrossX ? [col - offset, row] : [col, row - (7 - offset)];
  const [length, width] = acrossX ? [x - left, y - top] : [y - top, x - left];
  const seam = Math.min(edgePx(length / 4, 32), edgePx(width, 8));
  const slat = 0.82 + 0.12 * hash2((left + 16) % 16, (top + 16) % 16, seed + 5);
  return 0.35 + (slat - 0.35) * ease(0.2, 1.3, seam);
}

/** An open book engraved in patinated brass, with marks around the rim like an instrument dial. */
export const libraryCrest: TexelFn = (u, v, seed) => {
  const [x, y] = [2 * u - 1, 2 * v - 1];
  const [r, w] = [Math.hypot(x, y), Math.abs(x)];
  const angle = Math.atan2(y, x);
  const tick = Math.abs(Math.sin(angle * 16));
  const cardinal = Math.abs(Math.sin(angle * 2)) < 0.095;
  const top = 0.24 + 0.17 * Math.sin(Math.PI * w / 0.62);
  const bottom = top - 0.59;
  let c: Rgb = [0.26, 0.39, 0.36];
  if (r > 0.985 || (r > 0.869 && r < 0.912)) c = BRONZE;
  if ((r > 0.925 && r < 0.976) || (r > 0.686 && r < 0.711)) c = BRASS;
  if ((r > 0.75 && r < 0.843 && tick < 0.23) || (cardinal && r > 0.718 && r < 0.865)) c = BRASS;
  if (w < 0.526 && y < top + 0.015 && y > bottom - 0.06) c = BRONZE;
  if (w < 0.49 && w > 0.014 && y <= top && y >= bottom) {
    const text = w > 0.083 && w < 0.417 && y < top - 0.10 && y > bottom + 0.09;
    c = text && (top - y) % 0.109 < 0.029 ? BRONZE : BRASS;
  }
  const tarnish = fbm(u * 8, v * 8, seed, 3, 8);
  const speckle = hash2(Math.floor(u * 128), Math.floor(v * 128), seed + 1);
  return scaleRgb(c, 0.79 + 0.28 * tarnish + 0.06 * speckle);
};

/**
 * The crest's form, 0..1 (2026-12-20, surface relief): the brass of `libraryCrest` raised from its patina, the bronze lines cut into it (the
 * rims, the book's edges and lines of text), as an engraved inlay stands; never its tarnish.
 */
export function libraryCrestForm(u: number, v: number): number {
  const [x, y] = [2 * u - 1, 2 * v - 1];
  const [r, w] = [Math.hypot(x, y), Math.abs(x)];
  const angle = Math.atan2(y, x);
  const tick = Math.abs(Math.sin(angle * 16));
  const cardinal = Math.abs(Math.sin(angle * 2)) < 0.095;
  const top = 0.24 + 0.17 * Math.sin(Math.PI * w / 0.62);
  const bottom = top - 0.59;
  const [PATINA, CUT, RAISED] = [0.45, 0.2, 0.9];
  let h = PATINA;
  if (r > 0.985 || (r > 0.869 && r < 0.912)) h = CUT;
  if ((r > 0.925 && r < 0.976) || (r > 0.686 && r < 0.711)) h = RAISED;
  if ((r > 0.75 && r < 0.843 && tick < 0.23) || (cardinal && r > 0.718 && r < 0.865)) h = RAISED;
  if (w < 0.526 && y < top + 0.015 && y > bottom - 0.06) h = CUT;
  if (w < 0.49 && w > 0.014 && y <= top && y >= bottom) {
    const text = w > 0.083 && w < 0.417 && y < top - 0.10 && y > bottom + 0.09;
    h = text && (top - y) % 0.109 < 0.029 ? CUT + 0.25 : RAISED;
  }
  return h;
}

/** A garnet runner with double selvage, linked gold lozenges and a quieter inner weave. */
export const libraryRunner: TexelFn = (u, v, seed) => {
  const [x, y] = [Math.min(u, 1 - u), Math.min(v, 1 - v)];
  const edge = Math.min(x, y * 3.2);
  const side = Math.abs(u - 0.5);
  const repeat = v * 5;
  const down = Math.abs(repeat - Math.floor(repeat) - 0.5) * 2;
  const diamond = side / 0.28 + down;
  let c: Rgb = [0.49, 0.23, 0.24];
  if (edge < 0.027 || (edge > 0.106 && edge < 0.131)) c = [0.29, 0.17, 0.20];
  else if (edge < 0.05 || (edge >= 0.131 && edge < 0.149)) c = BRASS;
  else if (edge < 0.106) {
    const lace = Math.abs(Math.sin((x < y * 3.2 ? v * 38 : u * 11) * Math.PI));
    c = lace > 0.67 ? BRONZE : [0.35, 0.18, 0.21];
  } else if (diamond < 0.23) c = BRASS;
  else if (diamond < 0.92) c = [0.37, 0.21, 0.23];
  else if (diamond < 1.07) c = BRONZE;
  const wear = fbm(u * 6, v * 12, seed, 3, 6, 12);
  const weave = hash2(Math.floor(u * 128), Math.floor(v * 128), seed + 3);
  return scaleRgb(c, 0.83 + 0.21 * wear + 0.10 * weave);
};

/**
 * The runner's form, 0..1 (2026-12-20, surface relief): its weave, the warp and weft over and under a texel at a time, the corded selvage and
 * the gold lozenges a little proud of the ground, the dark edge sunk; never its wear.
 */
export function libraryRunnerForm(u: number, v: number): number {
  const [x, y] = [Math.min(u, 1 - u), Math.min(v, 1 - v)];
  const edge = Math.min(x, y * 3.2);
  const side = Math.abs(u - 0.5);
  const repeat = v * 5;
  const down = Math.abs(repeat - Math.floor(repeat) - 0.5) * 2;
  const diamond = side / 0.28 + down;
  const weave = (Math.floor(u * 128) + Math.floor(v * 128)) % 2 === 0 ? 0.08 : 0;
  let h = 0.5;
  if (edge < 0.027 || (edge > 0.106 && edge < 0.131)) h = 0.3;
  else if (edge < 0.05 || (edge >= 0.131 && edge < 0.149)) h = 0.8;
  else if (diamond < 0.23 || (diamond >= 0.92 && diamond < 1.07)) h = 0.7;
  return h + weave;
}
