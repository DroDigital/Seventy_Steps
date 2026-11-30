/**
 * The roofs over a house-kit dungeon's rooms (2026-11-29: render/dungeonShell.ts drew every room one gable of one pitch, so a
 * house of a dozen rooms was a barn). A roof is a section across its ridge (data/dungeonShells.ts `RoofForm`: a gable, a steep
 * gable, a gambrel, a saltbox's long back, a hip, a mansard) drawn along the room, its ends gabled or hipped; and over it a
 * ridge board, chimneys, and a steeple, cupola or belfry where the house has one. Pure geometry, every face drawn from both
 * sides (the eaves are seen from under them), its UVs by where it is in the world.
 */

import * as THREE from 'three';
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

/** Positions of triangles, drawn both ways round, into a geometry with flat normals and world UVs. */
export function twoSided(tris: number[], c: Rgb, metres = 3): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 0; i < tris.length; i += 9) {
    const [a, b, d] = [tris.slice(i, i + 3), tris.slice(i + 3, i + 6), tris.slice(i + 6, i + 9)];
    pos.push(...a, ...b, ...d, ...a, ...d, ...b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return tint(worldUv(g, { x: 0, z: 0 }, metres), c);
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
  const end = (a: number, sign: 1 | -1, list: number[], cut: boolean): void => {
    for (let k = 1; k < pts.length - 1; k++) {
      const [p0, p, q] = [pts[0], pts[k], pts[k + 1]];
      const off = (pt: typeof p): number => (cut ? a : a + sign * pt.i);
      list.push(...at(off(p0), p0.b, p0.y), ...at(off(p), p.b, p.y), ...at(off(q), q.b, q.y));
    }
  };
  if (hipped(form)) {
    end(s.a0, 1, roof, false);
    end(s.a1, -1, roof, false);
  } else {
    // the gable wall stands at the wall's face, under the slopes: cut at its own place along the ridge, its top where the slopes are
    end(s.gable0, 1, gables, true);
    end(s.gable1, -1, gables, true);
  }
  const peak = pts.reduce((m, p) => (p.y > m.y ? p : m), pts[0]);
  const ridge: RoofPieces['ridge'] = form === 'mansard' ? null : [s.a0 + peak.i, s.a1 - peak.i, peak.b, peak.y];
  return { roof, gables, top: s.y0 + rise, ridge };
}

/** The height of a roof's slope at `b` across it (its section's own), for what stands on it. */
export function roofHeightAt(s: RoofSpot, form: RoofForm, rise: number, b: number): number {
  const sec = SECTIONS[form];
  const u = Math.min(1, Math.max(0, (b - s.b0) / (s.b1 - s.b0)));
  for (let k = 0; k < sec.length - 1; k++) {
    const [[u0, v0], [u1, v1]] = [sec[k], sec[k + 1]];
    if (u <= u1) return s.y0 + rise * (v0 + ((v1 - v0) * (u - u0)) / (u1 - u0 || 1));
  }
  return s.y0;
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
