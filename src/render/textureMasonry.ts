/**
 * Built-surface texels (pure): masonry, flagstones, brick, cobbles, clapboard, shingles and planks,
 * each a function of (u, v) in [0, 1) that tiles across the edges. The textures are 128 texels
 * square (textures.ts), about 4 m of ground: blocks and slabs vary in tone, cracks, moss and wear.
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { crackAcross, laid, splits } from './textureLaid';

/** Colour at texture coordinate (u, v) in [0, 1). Must tile across the edges. */
export type TexelFn = (u: number, v: number, seed: number) => Rgb;

/** Distance in texels from `t` (0..1 across a cell `px` texels wide) to the nearest cell edge. */
export const edgePx = (t: number, px: number): number => Math.min(t, 1 - t) * px;

const MOSS: Rgb = mixRgb(BASE.seaGrey, BASE.charcoal, 0.45);

/**
 * Coursed masonry, laid by hand (2026-12-14, asked: more irregular, more worn): courses of unequal height, each of blocks of unequal
 * length set at its own offset, the joints wandering; per-block tone, grain and tooling, a corner or a face spalled off, cracks, the
 * mortar raked out in places, damp blooming pale with salt low down and green where it stands.
 */
export const stone: TexelFn = (u, v, seed) => {
  const p = laid(u, v, seed, { rows: 8, min: 3, max: 5, rowJitter: 0.35, jitter: 0.4, wander: 0.8, size: 128 });
  const tone = p.id;
  const grain = fbm(u * 16, v * 16, seed, 3, 16);
  const crack = 1 - Math.abs(2 * fbm(u * 8, v * 8, seed + 7, 3, 8) - 1);
  const damp = fbm(u * 2, v * 2, seed + 21, 2, 2);
  const salt = fbm(u * 3, v * 5, seed + 27, 3, 3, 5);
  let c = mixRgb(BASE.charcoal, BASE.seaGrey, 0.3 + 0.4 * tone);
  c = mixRgb(c, BASE.bone, 0.24 * grain + 0.06 * hash2(p.row, p.col, seed + 2));
  c = scaleRgb(c, 0.96 + 0.08 * Math.sin((p.fx * 3 + p.fy * 9 + tone * 5) * 6.28)); // the tooling's faint ridges
  c = mixRgb(c, MOSS, Math.max(0, damp - 0.55) * 1.2);
  c = mixRgb(c, BASE.bone, Math.max(0, salt - 0.62) * 0.9); // nitre blooming out of the stone
  const spall = hash2(p.row, p.col, seed + 9) < 0.22 && (p.fx + p.fy < 0.22 || p.fx - p.fy > 0.78); // a corner broken off
  const face = hash2(p.row, p.col, seed + 13) < 0.06 && fbm(u * 24, v * 24, seed + 15, 2, 24) > 0.52; // a face spalled
  const raked = Math.max(0, fbm(u * 5, v * 5, seed + 33, 2, 5) - 0.5) * 2.4; // mortar gone from the joints
  if (crack > 0.95 && hash2(p.row, p.col, seed + 5) < 0.6) c = scaleRgb(c, 0.55);
  if (p.edge < 1.2 + raked || spall) return scaleRgb(BASE.charcoal, (spall ? 0.85 : 0.6 + 0.2 * grain) * (1 - 0.2 * raked));
  if (face) return scaleRgb(c, 0.7);
  if (p.edge < 2.3) return scaleRgb(c, 0.84); // the arris, worn round
  return c;
};

/**
 * Flagstones, laid by hand (2026-12-14): rows of unequal width of slabs of unequal length, the joints wandering, each slab its own tone,
 * some sunk and darker, some cracked across, their arrises worn round, the middle of the floor worn smooth and dark where feet went,
 * grit and moss in the joints.
 */
export const slab: TexelFn = (u, v, seed) => {
  const p = laid(u, v, seed, { rows: 4, min: 2, max: 4, rowJitter: 0.4, jitter: 0.45, wander: 1.2, size: 128 });
  const grain = fbm(u * 16, v * 16, seed, 2, 16);
  const wear = fbm(u * 4, v * 4, seed + 13, 3, 4);
  const path = fbm(u * 1.5, v * 3, seed + 17, 3, 1.5, 3);
  let c = mixRgb(BASE.seaGrey, BASE.bone, 0.1 + 0.28 * p.id);
  c = scaleRgb(c, 0.86 + 0.18 * grain);
  if (hash2(p.row, p.col, seed + 19) < 0.18) c = scaleRgb(c, 0.8); // sunk, and holding the damp
  c = mixRgb(c, BASE.charcoal, Math.max(0, wear - 0.6) * 0.8 + Math.max(0, path - 0.55) * 0.5);
  if (hash2(p.row, p.col, seed + 5) < 0.3 && crackAcross(p, u, v, seed, 0.8)) c = scaleRgb(c, 0.6);
  const chip = hash2(p.row, p.col, seed + 23) < 0.3 && (p.fx + p.fy < 0.16 || (1 - p.fx) + (1 - p.fy) < 0.16);
  if (p.edge < 1.3 || chip) return mixRgb(scaleRgb(c, 0.5), MOSS, 0.4 * grain);
  if (p.edge < 2.4) return scaleRgb(c, 0.88);
  return c;
};

/** Small bricks, 16 × 8 texels in running bond, with pale mortar and burnt headers; (2026-12-14) the courses wander, some bricks spalled to their soft core, the mortar washed out of the joints in places, salt and soot blooming. */
export const brick: TexelFn = (u, v, seed) => {
  const wob = (fbm(u * 6, v * 6, seed + 50, 2, 6) - 0.5) * 0.25;
  const y = v * 16 + wob * 0.6;
  const row = ((Math.floor(y) % 16) + 16) % 16;
  const x = u * 8 + (row % 2) * 0.5 + wob * 0.3 + (hash2(row, 1, seed) - 0.5) * 0.08;
  const col = ((Math.floor(x) % 8) + 8) % 8;
  const [fx, fy] = [x - Math.floor(x), y - Math.floor(y)];
  const washed = Math.max(0, fbm(u * 5, v * 5, seed + 33, 2, 5) - 0.55) * 2;
  const mortar = Math.min(edgePx(fx, 16), edgePx(fy, 8)) - washed;
  const tone = hash2(col, row, seed);
  const soot = fbm(u * 3, v * 3, seed + 2, 2, 3);
  const salt = fbm(u * 3, v * 6, seed + 27, 3, 3, 6);
  let c = mixRgb(scaleRgb(BASE.rust, 0.7), mixRgb(BASE.rust, BASE.bone, 0.3), tone);
  if (tone > 0.9) c = scaleRgb(BASE.rust, 0.45); // an overfired brick
  c = mixRgb(c, BASE.charcoal, Math.max(0, soot - 0.5));
  c = mixRgb(c, BASE.bone, Math.max(0, salt - 0.64) * 0.8);
  c = scaleRgb(c, 0.9 + 0.2 * fbm(u * 32, v * 32, seed, 2, 32));
  if (mortar < 1.1) return washed > 0.4 ? scaleRgb(BASE.charcoal, 0.7) : mixRgb(BASE.seaGrey, BASE.bone, 0.3);
  if (hash2(col, row, seed + 9) < 0.07 && fbm(u * 32, v * 32, seed + 12, 2, 32) > 0.45) return scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.35), 0.8); // spalled to its core
  return c;
};

/** A smooth step from 0 at `a` to 1 at `b`. */
export const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The bricks' form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): the same courses as `brick`, each brick's face standing
 * proud of its mortar over a rounded arris, the joint deeper where the mortar has washed out, a spalled brick's face sunk to its core.
 * 2026-12-21, the review: no face a plane: each brick laid a little out of true (a lean of its own across it), pillowed where its arrises
 * wore round, and pitted by the grain its colour is mottled with; a spalled face rough to its core.
 */
export function brickForm(u: number, v: number, seed: number): number {
  const wob = (fbm(u * 6, v * 6, seed + 50, 2, 6) - 0.5) * 0.25;
  const y = v * 16 + wob * 0.6;
  const row = ((Math.floor(y) % 16) + 16) % 16;
  const x = u * 8 + (row % 2) * 0.5 + wob * 0.3 + (hash2(row, 1, seed) - 0.5) * 0.08;
  const col = ((Math.floor(x) % 8) + 8) % 8;
  const [fx, fy] = [x - Math.floor(x), y - Math.floor(y)];
  const washed = Math.max(0, fbm(u * 5, v * 5, seed + 33, 2, 5) - 0.55) * 2;
  const edge = Math.min(edgePx(fx, 16), edgePx(fy, 8));
  const joint = 0.3 - 0.25 * Math.min(1, washed * 1.5); // the mortar's face, deeper where it has washed out
  const core = fbm(u * 32, v * 32, seed + 12, 2, 32);
  const spalled = hash2(col, row, seed + 9) < 0.07 && core > 0.45;
  const lean = (hash2(col, row, seed + 41) - 0.5) * 0.16 * (fx - 0.5) + (hash2(col, row, seed + 43) - 0.5) * 0.12 * (fy - 0.5);
  const pillow = 0.07 * Math.sin(Math.PI * fx) * Math.sin(Math.PI * fy);
  const face = spalled ? 0.4 + 0.3 * core : 0.84 + pillow + lean + 0.06 * (fbm(u * 32, v * 32, seed, 2, 32) - 0.5);
  return joint + (face - joint) * ease(0.4, 1.9, edge - washed);
}

/**
 * Distances to the nearest two seed points and the tone of the nearest stone, from a tiling cell grid; (2026-12-21, for the setts' form) and
 * the way to this point from the nearest seed, in cells.
 */
function voronoi(u: number, v: number, n: number, seed: number): readonly [number, number, number, number, number] {
  const [gx, gy] = [Math.floor(u * n), Math.floor(v * n)];
  let [d1, d2] = [9, 9];
  let col = 0;
  let row = 0;
  let [ox, oy] = [0, 0];
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const [cx, cy] = [gx + i, gy + j];
      const [wx, wy] = [((cx % n) + n) % n, ((cy % n) + n) % n];
      const px = (cx + 0.2 + 0.6 * hash2(wx, wy, seed)) / n;
      const py = (cy + 0.2 + 0.6 * hash2(wx, wy, seed + 1)) / n;
      const d = Math.hypot(u - px, v - py) * n;
      if (d < d1) {
        [d1, d2] = [d, d1];
        col = wx;
        row = wy;
        [ox, oy] = [(u - px) * n, (v - py) * n];
      } else if (d < d2) d2 = d;
    }
  }
  return [d1, d2, hash2(col, row, seed + 3), ox, oy];
}

/** Cobbles: rounded setts from a tiling Voronoi pattern, dark gaps, worn tops; (2026-12-14) some sunk and dark, a few gone to the earth, grit and moss between. */
export const cobble: TexelFn = (u, v, seed) => {
  const [d1, d2, tone] = voronoi(u, v, 8, seed);
  const gap = d2 - d1;
  const dome = Math.max(0, 1 - d1 * 1.4);
  const grit = fbm(u * 32, v * 32, seed, 2, 32);
  let c = mixRgb(BASE.charcoal, BASE.seaGrey, 0.35 + 0.35 * tone);
  c = mixRgb(c, BASE.bone, 0.25 * dome + 0.1 * grit);
  if (tone > 0.86) c = scaleRgb(c, 0.75); // sunk
  if (tone < 0.04) return mixRgb(scaleRgb(BASE.rust, 0.5), BASE.charcoal, 0.5 + 0.3 * grit); // gone: the earth under it
  if (gap < 0.12) return mixRgb(scaleRgb(BASE.charcoal, 0.5), MOSS, 0.3 + 0.3 * grit);
  if (gap < 0.2) return scaleRgb(c, 0.75);
  return c;
};

/**
 * The setts' form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): the same cells as `cobble`, read as height, never its paint.
 * A sett rises from its joint over a rounded shoulder to a worn crown; a sunk one stands lower; where one is gone the earth lies lowest.
 * 2026-12-21, the review: each settled a little askew in its bed (a tilt its own, by its tone's hash) and its top pitted by the grit its colour
 * is flecked with.
 */
export function cobbleForm(u: number, v: number, seed: number): number {
  const [d1, d2, tone, ox, oy] = voronoi(u, v, 8, seed);
  if (tone < 0.04) return 0;
  const t = Math.min(1, Math.max(0, (d2 - d1 - 0.08) / 0.24));
  const shoulder = t * t * (3 - 2 * t);
  const dome = Math.max(0, 1 - d1 * 1.4);
  const askew = Math.PI * 2 * ((tone * 7.31) % 1);
  const tilt = 0.12 * ((tone * 13.7) % 1) * (Math.cos(askew) * ox + Math.sin(askew) * oy);
  const pits = 0.05 * (fbm(u * 32, v * 32, seed, 2, 32) - 0.5);
  return Math.min(1, Math.max(0, 0.12 + shoulder * ((0.62 + 0.26 * dome) * (tone > 0.86 ? 0.72 : 1) + tilt + pits)));
}

/** Clapboard siding: horizontal boards 8 texels tall, each lapped over the next, weathered paint peeling to grey wood. */
export const clapboard: TexelFn = (u, v, seed) => {
  const y = v * 16;
  const row = Math.floor(y);
  const fy = y - row;
  const peel = fbm(u * 12, v * 4, seed + 5, 3, 12, 4); // long along the boards (round 32: hard dark blobs read as camouflage)
  const streak = fbm(u * 32, v * 2, seed + 1, 2, 32, 2);
  const paint = mixRgb(BASE.bone, BASE.seaGrey, 0.3 + 0.2 * hash2(0, row, seed));
  let c = peel > 0.6 ? mixRgb(paint, mixRgb(BASE.seaGrey, BASE.charcoal, 0.15), Math.min(0.65, (peel - 0.6) * 6)) : paint; // grey wood, where the paint has gone
  c = scaleRgb(c, 0.8 + 0.25 * streak);
  if (fy > 0.82) c = scaleRgb(c, 0.5); // the shadow under the lap
  else c = scaleRgb(c, 0.85 + 0.15 * fy);
  if (Math.floor(u * 2 + hash2(row, 2, seed)) !== Math.floor(u * 2 + hash2(row, 2, seed) + 0.012)) c = scaleRgb(c, 0.6); // a butt joint
  return c;
};

/**
 * The boards' form, 0..1 (2026-12-20, surface relief): each board a wedge, thickest at its butt (the foot of its course, `fy` 0) and thinning
 * up to where the board above laps over it, so each course steps out over the next; a butt joint a shallow groove. As `clapboard` lays them.
 */
export function clapboardForm(u: number, v: number, seed: number): number {
  const y = v * 16;
  const row = Math.floor(y);
  const fy = y - row;
  const along = u * 2 + hash2(row, 2, seed) + 0.006; // (the joint `clapboard` draws is the 0.012 before each whole)
  const butt = Math.abs(along - Math.round(along)) * 64; // texels to the joint along the board
  return (0.95 - 0.7 * fy) - 0.18 * (1 - ease(0.3, 1.2, butt));
}

/** Roof shingles: staggered rows of 16 × 13 texel slates, shadowed lower edges, moss and a few gaps. */
export const shingle: TexelFn = (u, v, seed) => {
  const y = v * 10; // an even number of rows, so the stagger tiles
  const row = Math.floor(y);
  const x = u * 8 + (row % 2) * 0.5 + 0.25 * hash2(row, 0, seed);
  const col = Math.floor(x);
  const [fx, fy] = [x - col, y - row];
  const tone = hash2(col % 8, row, seed);
  const moss = fbm(u * 4, v * 4, seed + 8, 3, 4);
  let c = mixRgb(scaleRgb(BASE.charcoal, 0.9), BASE.seaGrey, 0.2 + 0.4 * tone);
  c = mixRgb(c, MOSS, Math.max(0, moss - 0.55) * 1.4);
  c = scaleRgb(c, 1.05 - 0.4 * fy);
  if (edgePx(fx, 16) < 0.9 || tone > 0.96) c = scaleRgb(BASE.charcoal, 0.4);
  return c;
};

/**
 * The slates' form, 0..1 (2026-12-20, surface relief): as `shingle` lays them, each slate thickest at its butt and thinning up under the
 * course above, the joints between slates of a course a groove, a slate gone a hole down to the course beneath.
 */
export function shingleForm(u: number, v: number, seed: number): number {
  const y = v * 10;
  const row = Math.floor(y);
  const x = u * 8 + (row % 2) * 0.5 + 0.25 * hash2(row, 0, seed);
  const col = Math.floor(x);
  const [fx, fy] = [x - col, y - row];
  if (hash2(col % 8, row, seed) > 0.96) return 0.05; // gone
  const slate = 0.95 - 0.65 * fy;
  return 0.15 + (slate - 0.15) * ease(0.3, 1.4, edgePx(fx, 16));
}

/** Planks of unequal width with dark seams, wavy grain and knots; (2026-12-14) their ends butted at their own heights, nailed there, worn pale and stained dark where used. */
export const wood: TexelFn = (u, v, seed) => {
  const b = splits(8, 0.35, seed, 3);
  let plank = 0;
  while (plank < 7 && u >= b[plank + 1]!) plank++;
  const fx = (u - b[plank]!) / (b[plank + 1]! - b[plank]!);
  const pw = (b[plank + 1]! - b[plank]!) * 128;
  const warp = fbm(u * 32, v * 4, seed + plank * 31, 3, 32, 4);
  const grain = 0.5 + 0.5 * Math.sin((fx * 5 + warp * 2.5) * Math.PI * 2);
  const knot = fbm(u * 16, v * 16, seed + 77, 2, 16);
  const butt = hash2(plank, 4, seed); // where this plank meets the next along it
  const fy = (((v - butt) % 1) + 1) % 1;
  const second = 0.35 + 0.3 * hash2(plank, 5, seed); // a second joint along it: two boards to a plank's run, each its own tone, the step only ever at a joint (so it tiles)
  const piece = hash2(plank, fy < second ? 1 : 2, seed + 6);
  let c = mixRgb(scaleRgb(BASE.rust, 0.55), BASE.rust, 0.3 + 0.4 * hash2(plank, 0, seed) + 0.08 * piece);
  c = mixRgb(c, BASE.bone, 0.08 + 0.14 * grain);
  c = mixRgb(c, BASE.charcoal, Math.max(0, fbm(u * 3, v * 3, seed + 91, 2, 3) - 0.6) * 0.9); // stains
  if (knot > 0.8) c = scaleRgb(c, 0.6);
  const end = Math.min(fy, 1 - fy, Math.abs(fy - second)) * 128;
  if (edgePx(fx, pw) < 1 || end < 0.8) return scaleRgb(BASE.charcoal, 0.6);
  if (end < 4 && Math.abs(fx - 0.3) * pw < 0.9) return scaleRgb(BASE.charcoal, 0.45); // a nail's head
  if (end < 4 && Math.abs(fx - 0.7) * pw < 0.9) return scaleRgb(BASE.charcoal, 0.45);
  return c;
};
