/**
 * What the built pieces of the Colour's heath, the Black Man's island, Orne's burying ground and Hutchinson's castle share (2026-12-12;
 * render/lore/placesA*.ts): parts merged with their texture laid by where each face is (so no face is smeared or drawn coarser than its
 * neighbour: tests/structAudit.ts), a body that moves as one (render/motion.ts), turned solids with no pinched pole, a rod between two
 * points, and words cut in a board from a five-by-seven face. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, tint, worldUv } from '../meshKit';
import { moving, type Move } from '../motion';
import { scaleRgb, type Rgb } from '../palette';
import { stem } from '../propKit';
import type { Piece, PropMat } from '../propShapes';

const ORIGIN = { x: 0, z: 0 };

export const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
/** Parts made one geometry that stands still, its texture run by where each face is. */
export const still = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => worldUv(merged(parts), ORIGIN);
/** Parts made one geometry that moves as one body. */
export const live = (parts: THREE.BufferGeometry[], m: Move): THREE.BufferGeometry => moving(still(parts), m);

/** A box, its middle at (x, y, z). */
export const bx = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => box(w, h, d, x, y, z, c);
/** A rod from a to b, `r` thick (to `r1` at b). */
export const rod = (a: readonly number[], b: readonly number[], r: number, c: Rgb, seg = 5, r1 = r): THREE.BufferGeometry => stem(a, b, r, r1, seg, c);
/** A ball at (x, y, z), drawn out by (sx, sy, sz). */
export const ball = (r: number, x: number, y: number, z: number, c: Rgb, sx = 1, sy = 1, sz = 1, seg = 8): THREE.BufferGeometry =>
  tint(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)).scale(sx, sy, sz).translate(x, y, z), c);
/** A solid turned about the upright from [radius, height] points, foot to top (a point on the axis is drawn a hair off it, so no face is pinched to nothing). */
export const turned = (points: readonly (readonly [number, number])[], sides: number, c: Rgb): THREE.BufferGeometry =>
  tint(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.004), y)), sides), c);
/** A drum standing on `y`. */
export const drum = (r0: number, r1: number, h: number, sides: number, y: number, c: Rgb): THREE.BufferGeometry =>
  tint(new THREE.CylinderGeometry(Math.max(r1, 0.004), Math.max(r0, 0.004), h, sides).translate(0, y + h / 2, 0), c);
/** A geometry turned about x, y, z (in that order) and moved. */
export const set = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.BufferGeometry => {
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};

/** A scatter in [0, 1) of a seed and a count: the same every time. */
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Pieces from groups by material: each group one still geometry. */
export function gather(groups: Partial<Record<PropMat, THREE.BufferGeometry[]>>, extra: Piece[] = []): Piece[] {
  const out: Piece[] = [];
  for (const [mat, geos] of Object.entries(groups) as [PropMat, THREE.BufferGeometry[]][]) if (geos.length) out.push({ mat, geo: still(geos) });
  return [...out, ...extra];
}

// A face of five by seven for the few letters the signs need (the wooden signs over Curwen's shelves read "Custodes" and "Materia").
const FACE: Readonly<Record<string, readonly string[]>> = {
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
};

/** `text` in strokes `t` deep standing off the plane z = `z`, its middle at (x, y), each letter `size` high: a run of a row is one bar. */
export function lettering(text: string, x: number, y: number, z: number, size: number, c: Rgb, t = 0.012): THREE.BufferGeometry[] {
  const cell = size / 7;
  const step = cell * 6.2;
  const out: THREE.BufferGeometry[] = [];
  const x0 = x - (text.length * step - cell * 1.2) / 2;
  [...text].forEach((ch, n) => {
    const rows = FACE[ch];
    if (!rows) return;
    rows.forEach((row, j) => {
      for (let i = 0; i < 5; i++) {
        if (row[i] !== '#') continue;
        let k = i;
        while (k + 1 < 5 && row[k + 1] === '#') k++;
        const w = (k - i + 1) * cell;
        out.push(bx(w, cell, t, x0 + n * step + i * cell + w / 2, y + size / 2 - (j + 0.5) * cell, z + t / 2, c));
        i = k;
      }
    });
  });
  return out;
}

/** A chain or rope hanging from `top` to `foot`: a thin rod. */
export const hang = (top: readonly number[], foot: readonly number[], c: Rgb, r = 0.018): THREE.BufferGeometry => rod(foot, top, r, c, 4);

/** A colour darkened toward its foot: a part's shade by height, between y0 (k) and y1 (1). */
export function shadeUp(g: THREE.BufferGeometry, y0: number, y1: number, k: number): THREE.BufferGeometry {
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < col.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - y0) / Math.max(y1 - y0, 1e-3)));
    const f = k + (1 - k) * t;
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
  }
  return g;
}

export const dark = (c: Rgb, k: number): Rgb => scaleRgb(c, k);
