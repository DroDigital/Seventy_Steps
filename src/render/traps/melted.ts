/** Bodies melted out of masses (render/sculpt.ts) for the traps: a stone mask, a bell that grew, a skull (2026-12-31), as the kit's geometries are; each is carved once. Render only. */

import * as THREE from 'three';
import type { Field, Mass } from '../sculpt';
import type { Rgb } from '../palette';
import { carved as carve, hollow, lump as mass } from './carved';
import { flat, laid, own, type Geo } from './kit';

/** A mass of `rgb` for `carved`: how far it melts into the rest, and whether it is cut out of it. */
export const lump = (d: Field, rgb: Rgb, melt = 0.08, cut = false): Mass => (cut ? hollow : mass)(d, rgb, melt);

const done = new Map<string, Geo>();
/** The masses skinned as one body, a unit of theirs `metres` long, its net `cell` units wide; `name` is what it is kept by. */
export function carved(name: string, masses: () => readonly Mass[], metres: number, cell: number, shade = 0.75): Geo {
  let g = done.get(name);
  if (!g) done.set(name, (g = laid(carve(masses(), cell, shade).scale(metres, metres, metres))));
  return g.clone();
}

/** A stone broken off by frost and hammer, about its middle: a ball planed by flats, `w` × `h` × `d`; paler where it was broken last. */
export function boulderOf(w: number, h: number, d: number, seed: number, c: Rgb, cuts = 11): Geo {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.getAttribute('position');
  const flats = Array.from({ length: cuts }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / cuts;
    const a = i * 2.39996 + own(i, seed) * 1.2;
    const s = Math.sqrt(1 - y * y);
    return [Math.cos(a) * s, y, Math.sin(a) * s, 0.66 + 0.3 * own(i, seed + 1), 0.86 + 0.26 * own(i, seed + 2)] as const;
  });
  const col = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let [r, tone] = [1, 1];
    for (const [x, y, z, o, k] of flats) {
      const dot = v.x * x + v.y * y + v.z * z;
      if (dot > 0.01 && o / dot < r) [r, tone] = [o / dot, k];
    }
    const grit = 1 + 0.025 * Math.sin(v.x * 17 + seed) * Math.sin(v.y * 19) * Math.sin(v.z * 23);
    p.setXYZ(i, (v.x * r * grit * w) / 2, (v.y * r * grit * h) / 2, (v.z * r * grit * d) / 2);
    col.set([c[0] * tone, c[1] * tone, c[2] * tone], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return flat(laid(g));
}

/** A sheet over the floor from a height of its own at each place of a grid `w` × `d`: only where `high` says more than nothing. */
export function heaped(w: number, d: number, cell: number, high: (x: number, z: number) => number, paint: (x: number, z: number, h: number) => Rgb): Geo {
  const [nx, nz] = [Math.ceil(w / cell), Math.ceil(d / cell)];
  const at = (i: number, j: number): [number, number, number] => {
    const [x, z] = [(i / nx - 0.5) * w, (j / nz - 0.5) * d];
    return [x, high(x, z), z];
  };
  const [pos, col]: [number[], number[]] = [[], []];
  const net = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => at(i, j)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const q = [net[i]![j]!, net[i]![j + 1]!, net[i + 1]![j + 1]!, net[i + 1]![j]!];
    if (Math.max(...q.map((p) => p[1])) <= 0) continue;
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z] = q[k]!;
      pos.push(x, Math.max(y, -0.012), z);
      col.push(...paint(x, z, y));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const n = new Float32Array(pos.length); // (its normals off the heights themselves, so that no cell shows)
  const e = cell * 0.7;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    const [x, z] = [pos[i]!, pos[i + 2]!];
    v.set(high(x - e, z) - high(x + e, z), 2 * e, high(x, z - e) - high(x, z + e)).normalize();
    n.set([v.x, v.y, v.z], i);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return flat(laid(g));
}
