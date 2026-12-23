/**
 * The roofs over a house-kit dungeon's rooms (2026-11-29: render/dungeonShell.ts drew every room one gable of one pitch, so a
 * house of a dozen rooms was a barn). A roof is a section across its ridge (data/dungeonShells.ts `RoofForm`: a gable, a steep
 * gable, a gambrel, a saltbox's long back, a hip, a mansard) drawn along the room, its ends gabled or hipped; and over it a
 * ridge board, chimneys, and a steeple, cupola or belfry where the house has one. Pure geometry, every face drawn from both
 * sides (the eaves are seen from under them), its UVs by where it is in the world.
 */

import * as THREE from 'three';
import { fbm } from '../core/noise';
import type { RoofForm } from '../data/dungeonShells';
import { tint, worldUv } from './meshKit';
import type { Rgb } from './palette';

/** A section, as shares of the span (across) and of the rise (up). */
const SECTIONS: Readonly<Record<RoofForm, readonly (readonly [number, number])[]>> = {
  gable: [[0, 0], [0.5, 1], [1, 0]],
  steep: [[0, 0], [0.5, 1], [1, 0]],
  hip: [[0, 0], [0.5, 1], [1, 0]],
  saltbox: [[0, 0], [0.36, 1], [1, 0]],
  gambrel: [[0, 0], [0.15, 0.66], [0.5, 1], [0.85, 0.66], [1, 0]],
  mansard: [[0, 0], [0.09, 0.78], [0.3, 1], [0.7, 1], [0.91, 0.78], [1, 0]],
};

/** How steep each form is: its rise over half its span, and the most it may rise. */
export const PITCH: Readonly<Record<RoofForm, readonly [number, number]>> = {
  gable: [0.78, 9], steep: [1.25, 14], hip: [0.7, 9], saltbox: [0.82, 9], gambrel: [0.95, 10], mansard: [1.1, 7],
};

const hipped = (f: RoofForm): boolean => f === 'hip' || f === 'mansard';

/** Where a roof stands: centred at (x, z), its ridge along x or z, reaching a0..a1 along it and b0..b1 across, its eaves at y0. */
export interface RoofSpot {
  x: number;
  z: number;
  alongX: boolean;
  a0: number;
  a1: number;
  b0: number;
  b1: number;
  y0: number;
  gable0: number; // where its gable walls stand along the ridge (the walls' outer faces: under the eaves' overhang)
  gable1: number;
}

/** Triangles split along their longest edge until none is longer than `most` metres (so a colour laid on the corners can vary across a face). */
export function subdivide(tris: readonly number[], most: number): number[] {
  const out: number[] = [];
  const stack: number[][] = [];
  for (let i = 0; i < tris.length; i += 9) stack.push(tris.slice(i, i + 9));
  while (stack.length) {
    const t = stack.pop()!;
    const p = [t.slice(0, 3), t.slice(3, 6), t.slice(6, 9)];
    const len = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const edges = [len(p[0], p[1]), len(p[1], p[2]), len(p[2], p[0])];
    const k = edges.indexOf(Math.max(...edges));
    if (edges[k] <= most || stack.length + out.length / 9 > 20000) {
      out.push(...t);
      continue;
    }
    const [a, b, c] = [p[k], p[(k + 1) % 3], p[(k + 2) % 3]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    stack.push([...a, ...m, ...c], [...m, ...b, ...c]);
  }
  return out;
}

/**
 * Weathers a geometry's colour where it lies (2026-11-29, asked: "those repeating textures you can see them clearly repeating"): each
 * corner darkened or lightened by slow noise of the world, at a scale that is not the texture's, and streaked down a slope, so a roof
 * or a wall of twenty metres is not the one tile of shingles or boards laid over and over.
 */
export function weather(g: THREE.BufferGeometry, amount: number, seed: number): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  const col = g.getAttribute('color');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const broad = fbm(x * 0.09 + y * 0.03, z * 0.09 - y * 0.03, seed, 3) - 0.5; // patches some ten metres across
    const fine = fbm(x * 0.37, z * 0.37 + y * 0.41, seed + 7, 2) - 0.5; // and a few metres
    const k = Math.max(0.55, 1 + amount * (broad * 1.6 + fine * 0.8));
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * (k * 0.97 + 0.03 * (1 - broad)));
  }
  return g;
}

/** A pitched face's texture laid along the slope: its courses level, however the roof is turned (2026-12-23: by where it is on the map, the shingles of every other roof ran up it). */
function slopeUv(g: THREE.BufferGeometry, metres: number): THREE.BufferGeometry {
  const [pos, normal, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')];
  for (let i = 0; i < pos.count; i++) {
    const up = normal.getY(i) < 0 ? -1 : 1; // (a face and its other side alike)
    const [nx, ny, nz] = [normal.getX(i) * up, normal.getY(i) * up, normal.getZ(i) * up];
    const flat = Math.hypot(nx, nz);
    if (flat < 0.12 || ny < 0.12) continue; // level, or a wall: as it was
    const [ax, az] = [nz / flat, -nx / flat]; // along the slope, level
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    uv.setXY(i, (x * ax + z * az) / metres, (y * flat - ((x * nx + z * nz) / flat) * ny) / metres);
  }
  return g;
}

/** Positions of triangles, drawn both ways round, into a geometry with flat normals and world UVs; split and weathered (`mottle`, 0: one flat colour). */
export function twoSided(tris: number[], c: Rgb, metres = 2, mottle = 0.35): THREE.BufferGeometry {
  const pos: number[] = [];
  const src = mottle > 0 ? subdivide(tris, 2.4) : tris;
  for (let i = 0; i < src.length; i += 9) {
    const [a, b, d] = [src.slice(i, i + 3), src.slice(i + 3, i + 6), src.slice(i + 6, i + 9)];
    pos.push(...a, ...b, ...d, ...a, ...d, ...b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  const out = tint(slopeUv(worldUv(g, { x: 0, z: 0 }, metres), metres), c);
  return mottle > 0 ? weather(out, mottle, Math.round(metres * 17)) : out;
}

export interface RoofPieces {
  roof: number[]; // triangles of its slopes (and its hipped ends)
  gables: number[]; // triangles of its gable walls
  top: number; // its ridge's height
  ridge: [number, number, number, number] | null; // a ridge line, (a0, a1, b, y) in its own frame, for its board
}

/** A roof of `form` rising `rise` over the spot. */
export function roofPieces(s: RoofSpot, form: RoofForm, rise: number): RoofPieces {
  const sec = SECTIONS[form];
  const w = s.b1 - s.b0;
  const len = s.a1 - s.a0;
  const at = (a: number, b: number, y: number): number[] => (s.alongX ? [s.x + a, y, s.z + b] : [s.x + b, y, s.z + a]);
  const inset = (u: number): number => (hipped(form) ? Math.min(Math.min(u, 1 - u) * w, len * 0.46) : 0);
  const pts = sec.map(([u, v]) => ({ b: s.b0 + u * w, y: s.y0 + v * rise, i: inset(u) }));
  const roof: number[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [p, q] = [pts[k], pts[k + 1]];
    roof.push(...at(s.a0 + p.i, p.b, p.y), ...at(s.a1 - p.i, p.b, p.y), ...at(s.a1 - q.i, q.b, q.y));
    roof.push(...at(s.a0 + p.i, p.b, p.y), ...at(s.a1 - q.i, q.b, q.y), ...at(s.a0 + q.i, q.b, q.y));
  }
  const gables: number[] = [];
  if (hipped(form)) {
    // a hipped end, slope over slope as the sides are (2026-12-22: a mansard's, whose slopes lie in different planes, had been drawn as one fan from a corner of its eaves: folded in under its own top)
    for (const [a, sign] of [[s.a0, 1], [s.a1, -1]] as const) for (let k = 0; k < (pts.length - 1) / 2; k++) {
      const [p, q, r, t] = [pts[k], pts[k + 1], pts[pts.length - 2 - k], pts[pts.length - 1 - k]].map((v) => at(a + sign * v.i, v.b, v.y));
      roof.push(...p, ...t, ...q);
      if (pts[k + 1] !== pts[pts.length - 2 - k]) roof.push(...t, ...r, ...q);
    }
  } else {
    // the gable wall stands at the wall's face, under the slopes: cut at its own place along the ridge, its top where the slopes are
    for (const a of [s.gable0, s.gable1]) for (let k = 1; k < pts.length - 1; k++) for (const p of [pts[0], pts[k], pts[k + 1]]) gables.push(...at(a, p.b, p.y));
  }
  const peak = pts.reduce((m, p) => (p.y > m.y ? p : m), pts[0]);
  const ridge: RoofPieces['ridge'] = form === 'mansard' ? null : [s.a0 + peak.i, s.a1 - peak.i, peak.b, peak.y];
  return { roof, gables, top: s.y0 + rise, ridge };
}

/** A line's height at `x` along it, by its points in order. */
const along = (line: readonly (readonly [number, number])[], x: number): number => {
  const k = Math.min(line.length - 2, Math.max(0, line.findIndex(([at]) => x <= at) - 1));
  const [[x0, y0], [x1, y1]] = [line[k], line[k + 1]];
  return y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0 || 1)));
};

/** The height of a roof at `a` along its ridge and `b` across it, for what stands on it: its section's own, and near a hipped end the end's (2026-12-22: a chimney by a hip's end stood on the air over it). */
export function roofHeightAt(s: RoofSpot, form: RoofForm, rise: number, a: number, b: number): number {
  const w = s.b1 - s.b0;
  const across = along(SECTIONS[form], (b - s.b0) / w);
  if (!hipped(form)) return s.y0 + rise * across;
  const end = SECTIONS[form].filter(([u]) => u <= 0.5).map(([u, v]) => [Math.min(u * w, (s.a1 - s.a0) * 0.46), v] as const);
  return s.y0 + rise * Math.min(across, along(end, Math.min(a - s.a0, s.a1 - a)));
}

/** A square pyramid of `w` across standing on (x, y, z), `h` high: a spire's or a cupola's cap. */
export function pyramid(x: number, y: number, z: number, w: number, h: number): number[] {
  const r = w / 2;
  const c = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
  const out: number[] = [];
  for (let k = 0; k < 4; k++) {
    const [p, q] = [c[k], c[(k + 1) % 4]];
    out.push(p[0], y, p[1], q[0], y, q[1], x, y + h, z);
  }
  return out;
}
