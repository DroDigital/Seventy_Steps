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
import { edgePx, type TexelFn } from './textureMasonry';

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

/** Glazed tiles: eight across and down in two tones, grout between, the glaze crazed, a corner chipped here and there, grime in the joints. */
export const tile: TexelFn = (u, v, seed) => {
  const [x, y] = [u * 8, v * 8];
  const [col, row] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - col, y - row];
  const grout = Math.min(edgePx(fx, 16), edgePx(fy, 16));
  const checker = (col + row) % 2;
  const tone = hash2(col, row, seed);
  const craze = 1 - Math.abs(2 * fbm(u * 20, v * 20, seed + 4, 3, 20) - 1);
  const grime = fbm(u * 2, v * 2, seed + 13, 2, 2);
  let c = checker ? mixRgb(BASE.bone, BASE.seaGrey, 0.2 + 0.1 * tone) : mixRgb(BASE.charcoal, BASE.seaGrey, 0.45 + 0.15 * tone);
  if (craze > 0.97) c = scaleRgb(c, 0.75);
  c = mixRgb(c, BASE.charcoal, Math.max(0, grime - 0.55) * 0.8);
  const chip = hash2(col, row, seed + 7) < 0.12 && fx + fy < 0.22;
  if (grout < 1.3 || chip) c = scaleRgb(mixRgb(BASE.charcoal, BASE.bone, 0.25), 0.8 + 0.3 * grime);
  else if (grout < 2.2) c = scaleRgb(c, 1.08); // the glaze's edge catches the light
  return c;
};
