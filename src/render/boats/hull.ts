/**
 * A boat's hull from its lines, as a shipwright gives them: along the keel (z, bows toward +z) its half-breadth at the deck, its sheer
 * (the deck's height), its keel's height and how full its sections are. Strakes are cut from it between any two heights, so each band of
 * paint (the bottom, the boot-top, the topsides) keeps a crisp edge; and with them the deck, the bulwarks' inner face and the rail.
 * Origin amidships at the waterline. Used by the Alert (alert.ts) and the rowing boats (rowboat.ts).
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';

export interface HullLines {
  from: number; // the stern
  to: number; // the stem
  beam(z: number): number; // half the breadth at the deck
  sheer(z: number): number; // the deck's edge
  keel(z: number): number; // the lowest of the section
  full(z: number): number; // the section's fullness: 0.25 a barge's bilge, 1 a straight V, above it a flare
}

export type Paint = (z: number, y: number) => Rgb;
type Point = readonly [number, number, number];

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Half the breadth at height `y` of the section at `z`; above the deck the side goes on up as the bulwark. */
export function breadth(l: HullLines, z: number, y: number): number {
  const [k, d] = [l.keel(z), l.sheer(z)];
  const u = Math.min(1, Math.max(0, (y - k) / Math.max(1e-4, d - k)));
  return l.beam(z) * u ** l.full(z);
}

/** A sheet of quads through a grid of points, coloured at each; `flip` turns its face over. */
export function sheet(rows: readonly (readonly Point[])[], paint: (row: number, col: number, p: Point) => Rgb, uv: (p: Point) => readonly [number, number], flip = false): THREE.BufferGeometry {
  const [position, color, uvs, index]: number[][] = [[], [], [], []];
  const n = rows[0].length;
  rows.forEach((row, r) => row.forEach((p, c) => {
    position.push(...p);
    color.push(...paint(r, c, p));
    uvs.push(...uv(p));
  }));
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let c = 0; c + 1 < n; c++) {
      const [a, b, d, e] = [r * n + c, r * n + c + 1, (r + 1) * n + c, (r + 1) * n + c + 1];
      index.push(...(flip ? [a, d, b, b, d, e] : [a, b, d, b, e, d]));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

const stationsOf = (l: HullLines, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => lerp(l.from, l.to, i / n));

/**
 * One strake of the shell on both sides, between the heights `low` and `high` (each a function of z), in `rows` strips. `inset` draws it
 * that much further in with its face turned over: the bulwark's inner side.
 */
export function strake(l: HullLines, low: (z: number) => number, high: (z: number) => number, paint: Paint, { stations = 30, rows = 3, inset = 0, grain = 1 } = {}): THREE.BufferGeometry[] {
  return [-1, 1].map((side) => {
    const grid = Array.from({ length: rows + 1 }, (_, r) => stationsOf(l, stations).map((z): Point => {
      const [k, a] = [l.keel(z), low(z)];
      const y = Math.max(k, lerp(a, Math.max(a, high(z)), r / rows));
      return [side * Math.max(0.01, breadth(l, z, y) - inset), y, z];
    }));
    return sheet(grid, (_r, _c, p) => paint(p[2], p[1]), (p) => [p[1] / grain, p[2] / grain], (side > 0) !== inset > 0); // (the boards run the length of her)
  });
}

/** The deck between the bulwarks, a little higher in the middle (its camber). */
export function deck(l: HullLines, paint: Paint, { stations = 30, across = 6, inset = 0.06, camber = 0.08, drop = 0, grain = 1 } = {}): THREE.BufferGeometry {
  const grid = stationsOf(l, stations).map((z) => Array.from({ length: across + 1 }, (_, i): Point => {
    const s = (i / across) * 2 - 1;
    const half = Math.max(0.01, breadth(l, z, l.sheer(z) - drop) - inset);
    return [s * half, l.sheer(z) - drop + camber * (1 - s * s) * Math.min(1, half), z];
  }));
  return sheet(grid, (_r, _c, p) => paint(p[2], p[0]), (p) => [p[0] / grain, p[2] / grain], true);
}

/** A rail or a rubbing strake: a square bar of half-width `w` and half-height `h` run along both sides at the height `at`. */
export function rail(l: HullLines, at: (z: number) => number, w: number, h: number, c: Rgb, { stations = 30, out = 0 } = {}): THREE.BufferGeometry[] {
  return [-1, 1].map((side) => {
    const ring: readonly (readonly [number, number])[] = [[-w, -h], [w, -h], [w, h], [-w, h], [-w, -h]];
    const grid = ring.map(([dx, dy]) => stationsOf(l, stations).map((z): Point => [side * Math.max(0, breadth(l, z, Math.min(at(z), l.sheer(z))) + out + dx), at(z) + dy, z]));
    return sheet(grid, () => c, (p) => [p[0] + p[1], p[2]], side > 0);
  });
}

/** Closes the hull at one end: a fan over the section there, up to the height `top`. */
export function transom(l: HullLines, z: number, top: number, paint: Paint, aft: boolean, rows = 6): THREE.BufferGeometry {
  const grid = Array.from({ length: rows + 1 }, (_, r) => {
    const y = lerp(l.keel(z), top, r / rows);
    const half = breadth(l, z, y);
    return [-1, 0, 1].map((s): Point => [s * half, y, z]);
  });
  return sheet(grid, (_r, _c, p) => paint(z, p[1]), (p) => [p[1], p[0]], aft);
}
