/**
 * Indoor surfaces (2026-11-29, asked: the dungeons' insides "exhibit significant repetition and lack regional distinction"): every
 * house-kit dungeon was walled in the one plank and every crypt in the one block. These give the rooms of each its own: cracked
 * plaster over lath, stained and fallen in places (a garret in Arkham, a Paris lodging, a salt-damp parlour in Innsmouth); wood
 * panelling in raised panels (a library, a Vermont farmhouse, a Kingsport sea-captain's house); glazed tiles, crazed and chipped
 * (a brownstone's cold rooms, a church's floor, terracotta in Paris). Pure texels, tiling, of the palette's muted colours.
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { laid } from './textureLaid';
import { ease, edgePx, type TexelFn } from './textureMasonry';

const LATH: Rgb = mixRgb(BASE.rust, BASE.charcoal, 0.55);
const STAIN: Rgb = mixRgb(BASE.rust, BASE.bone, 0.35);

/** Plaster on lath: a pale coat in broad stains, hairline cracks, and here and there fallen away from the dark slats under it. */
export const plaster: TexelFn = (u, v, seed) => {
  const grain = fbm(u * 24, v * 24, seed, 3, 24);
  const stain = fbm(u * 3, v * 3, seed + 11, 3, 3);
  const crack = 1 - Math.abs(2 * fbm(u * 6, v * 6, seed + 5, 4, 6) - 1);
  const fall = fbm(u * 4, v * 4, seed + 17, 3, 4);
  let c = mixRgb(BASE.bone, BASE.seaGrey, 0.25 + 0.15 * grain);
  c = mixRgb(c, STAIN, Math.max(0, stain - 0.5) * 1.6);
  if (crack > 0.985) c = scaleRgb(c, 0.78); // hairlines, not veins
  if (fall > 0.7) {
    const slat = (v * 16) % 1;
    c = slat < 0.7 ? scaleRgb(LATH, 0.8 + 0.4 * fbm(u * 32, v * 4, seed + 3, 2, 32, 4)) : scaleRgb(BASE.charcoal, 0.5);
  } else if (fall > 0.685) c = scaleRgb(c, 0.86); // the broken edge
  return c;
};

/**
 * The plaster's form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): a trowelled coat, a hairline crack a fine groove in it, and
 * where it has fallen the lath standing in slats over the dark behind, the broken edge a step down; never its stains.
 */
export function plasterForm(u: number, v: number, seed: number): number {
  const grain = fbm(u * 24, v * 24, seed, 3, 24);
  const crack = 1 - Math.abs(2 * fbm(u * 6, v * 6, seed + 5, 4, 6) - 1);
  const fall = fbm(u * 4, v * 4, seed + 17, 3, 4);
  const coat = 0.82 + 0.08 * grain - 0.18 * ease(0.975, 0.992, crack);
  const slat = (v * 16) % 1;
  const lath = slat < 0.7 ? 0.3 + 0.05 * fbm(u * 32, v * 4, seed + 3, 2, 32, 4) : 0.05;
  return lath + (coat - lath) * (1 - ease(0.685, 0.7, fall));
}

/** Wood panelling: four raised panels across and two up, stiles and rails between, the grain running up each, a bevel round every panel. */
export const panel: TexelFn = (u, v, seed) => {
  const [x, y] = [u * 4, v * 2];
  const [col, row] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - col, y - row];
  const frame = Math.min(edgePx(fx, 32), edgePx(fy, 64));
  const tone = hash2(col, row, seed);
  const grain = fbm(u * 64, v * 6, seed + 2, 3, 64, 6);
  const streak = Math.sin((u * 128 + grain * 6) * 1.1) * 0.5 + 0.5;
  let c = mixRgb(mixRgb(BASE.rust, BASE.charcoal, 0.45), BASE.bone, 0.12 + 0.1 * tone + 0.12 * streak);
  c = scaleRgb(c, 0.9 + 0.2 * grain);
  if (frame < 4) c = scaleRgb(c, 0.86); // stile and rail
  else if (frame < 5.5) c = scaleRgb(c, fx < 0.5 || fy < 0.5 ? 1.18 : 0.62); // the bevel: lit above and to the left, dark below and to the right
  if (frame < 0.8) c = scaleRgb(BASE.charcoal, 0.7);
  const wear = fbm(u * 3, v * 3, seed + 9, 2, 3);
  return mixRgb(c, BASE.bone, Math.max(0, wear - 0.62) * 0.4);
};

/**
 * The panelling's form, 0..1 (2026-12-20, surface relief): as `panel` frames it, the stiles and rails a flat frame, each panel's field raised
 * from a margin sunk at the frame's inner edge up its bevel, the frame's own joints a groove.
 */
export function panelForm(u: number, v: number): number {
  const [x, y] = [u * 4, v * 2];
  const [fx, fy] = [x - Math.floor(x), y - Math.floor(y)];
  const frame = Math.min(edgePx(fx, 32), edgePx(fy, 64));
  if (frame < 4) return 0.62 - 0.32 * (1 - ease(0.2, 0.9, frame)); // stile and rail, the joint between
  return 0.38 + 0.55 * ease(4, 5.6, frame); // the bevel up to the raised field
}

/**
 * Glazed tiles, laid by hand (2026-12-14, asked: the two-tone checkerboard was "repetitive and lacked aesthetic appeal"): eight courses of
 * seven to nine, unequal and wandering, in one glaze, each tile a shade of its own, set a little off true so the grout runs uneven; here and there one put back in a
 * tile of another batch, one cracked through, a corner chipped, one gone to its bed of mortar; the glaze crazed, worn matte where feet
 * went, and grime in the joints and along the worn way.
 */
export const tile: TexelFn = (u, v, seed) => {
  // courses a little unequal, each set on from the last and wandering, so no joint runs straight through the floor
  const p = laid(u, v, seed, { rows: 8, min: 7, max: 9, rowJitter: 0.12, jitter: 0.1, wander: 1.4, size: 128 });
  const [col, row, fx, fy] = [p.col + 13 * p.row, p.row, p.fx, p.fy];
  const grout = p.edge - (0.4 + 0.5 * hash2(col, row, seed + 23)); // texels inside its own edge
  const tone = hash2(col, row, seed);
  const odd = hash2(col, row, seed + 31); // a tile of another batch, or none at all
  const craze = 1 - Math.abs(2 * fbm(u * 20, v * 20, seed + 4, 3, 20) - 1);
  const grime = fbm(u * 2, v * 2, seed + 13, 2, 2);
  const path = fbm(u * 1.5, v * 3, seed + 17, 3, 1.5, 3); // where feet went
  let c = mixRgb(BASE.bone, BASE.seaGrey, 0.16 + 0.32 * tone);
  c = scaleRgb(c, 0.9 + 0.16 * fbm(u * 64, v * 64, seed + 2, 2, 64)); // the glaze pooled unevenly in the kiln
  if (odd < 0.07) c = mixRgb(c, mixRgb(BASE.rust, BASE.bone, 0.45), 0.55); // a later tile, warmer
  else if (odd < 0.12) c = mixRgb(c, BASE.seaGrey, 0.5);
  if (craze > 0.975) c = scaleRgb(c, 0.8);
  const worn = Math.max(0, path - 0.5) * 2;
  c = mixRgb(c, mixRgb(BASE.seaGrey, BASE.charcoal, 0.3), worn * 0.45); // the glaze gone to the biscuit
  c = mixRgb(c, BASE.charcoal, Math.max(0, grime - 0.55) * 0.9);
  const bed = scaleRgb(mixRgb(BASE.charcoal, BASE.bone, 0.22), 0.75 + 0.35 * fbm(u * 48, v * 48, seed + 8, 2, 48));
  if (odd > 0.97) return scaleRgb(bed, 0.85); // gone: its bed of mortar
  const chip = hash2(col, row, seed + 7) < 0.16 && (fx + fy < 0.24 || 2 - fx - fy < 0.18);
  const crack = hash2(col, row, seed + 41) < 0.18 && Math.abs((fx - 0.5) * Math.sin(tone * 6.28) - (fy - 0.5) * Math.cos(tone * 6.28) + (fbm(u * 40, v * 40, seed + 9, 2, 40) - 0.5) * 0.12) < 0.04;
  if (grout < 0.7 || chip) return mixRgb(scaleRgb(c, 0.74), bed, 0.3 + 0.3 * grime); // grout gone the floor's own grey, not a black grid
  if (crack) return scaleRgb(c, 0.55);
  if (grout < 1.5) return scaleRgb(c, 1.04 - 0.1 * worn); // the glaze's edge catches the light, but not where it is worn
  return c;
};

/**
 * The tiles' form, 0..1 (2026-12-20, surface relief): each tile as `tile` lays it, set a little off true (its own height), its glazed edge
 * rounded down to the grout, a chipped corner and a crack sunk into it, a tile gone a hollow down to its bed; never its glaze or grime.
 */
export function tileForm(u: number, v: number, seed: number): number {
  const p = laid(u, v, seed, { rows: 8, min: 7, max: 9, rowJitter: 0.12, jitter: 0.1, wander: 1.4, size: 128 });
  const [col, row, fx, fy] = [p.col + 13 * p.row, p.row, p.fx, p.fy];
  const grout = p.edge - (0.4 + 0.5 * hash2(col, row, seed + 23));
  const tone = hash2(col, row, seed);
  const bed = 0.12;
  if (hash2(col, row, seed + 31) > 0.97) return bed; // gone
  const chip = hash2(col, row, seed + 7) < 0.16 && (fx + fy < 0.24 || 2 - fx - fy < 0.18);
  const crack = hash2(col, row, seed + 41) < 0.18 && Math.abs((fx - 0.5) * Math.sin(tone * 6.28) - (fy - 0.5) * Math.cos(tone * 6.28) + (fbm(u * 40, v * 40, seed + 9, 2, 40) - 0.5) * 0.12) < 0.04;
  const face = 0.82 + 0.12 * hash2(col, row, seed + 3) - (chip ? 0.34 : 0) - (crack ? 0.22 : 0);
  return 0.3 + (face - 0.3) * ease(0.3, 1.6, grout);
}
