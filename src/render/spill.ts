/**
 * What is spilt or strewn on a floor (2026-12-22). A pool was built of discs laid through one another and a trail of drums set end over
 * end, each a few millimetres from the next: their faces lay in one plane (and in the floor's, or an inlay's) and fought for it. Here a
 * pool is one skin over one outline, a trail one ribbon, both risen in the middle and running out to nothing at the edge; and leaves or
 * boards strewn over each other are told how many lie under each, so that it can be laid on them. Pure but for the geometry it makes.
 */

import * as THREE from 'three';

/** A runnel of a pool: a round of radius `r` about (x, z), its middle within the pool. */
export interface Lobe { x: number; z: number; r: number }

/** A skin from rings of points: each ring as long as the first, joined to the next, the first drawn in to a point at its middle. */
function skin(rings: readonly (readonly [number, number, number][])[]): THREE.BufferGeometry {
  const n = rings[0]!.length;
  const pos: number[] = [];
  const index: number[] = [];
  const c = [0, 1, 2].map((k) => rings[0]!.reduce((s, p) => s + p[k]!, 0) / n);
  pos.push(c[0]!, c[1]!, c[2]!);
  for (const ring of rings) for (const p of ring) pos.push(p[0], p[1], p[2]);
  const at = (r: number, i: number): number => 1 + r * n + (i % n);
  for (let i = 0; i < n; i++) {
    index.push(0, at(0, i), at(0, i + 1));
    for (let r = 0; r + 1 < rings.length; r++) index.push(at(r, i), at(r + 1, i), at(r + 1, i + 1), at(r, i), at(r + 1, i + 1), at(r, i + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => [pos[i * 3]! / 2, pos[i * 3 + 2]! / 2]).flat(), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** How far out a ray at `a` (from the pool's middle, sin along x) meets the pool's edge: an oval `rx` by `rz`, or the furthest of the runnels it crosses. */
function edgeAt(a: number, rx: number, rz: number, lobes: readonly Lobe[]): number {
  const [dx, dz] = [Math.sin(a), Math.cos(a)];
  let r = 1 / Math.hypot(dx / rx, dz / rz);
  for (const l of lobes) {
    const along = l.x * dx + l.z * dz;
    const off = l.r * l.r - (l.x * l.x + l.z * l.z - along * along);
    if (off > 0) r = Math.max(r, along + Math.sqrt(off));
  }
  return r;
}

/** A pool on a floor: an oval `rx` by `rz` with its runnels, `h` deep in the middle, its foot at the origin. */
export function pool(rx: number, rz: number, lobes: readonly Lobe[], h: number, points = 48): THREE.BufferGeometry {
  const edge = Array.from({ length: points }, (_, i) => edgeAt((i / points) * Math.PI * 2, rx, rz, lobes));
  const ring = (share: number, y: number): [number, number, number][] => edge.map((r, i) => [Math.sin((i / points) * Math.PI * 2) * r * share, y, Math.cos((i / points) * Math.PI * 2) * r * share]);
  return skin([ring(0.55, h), ring(0.86, h * 0.86), ring(0.96, h * 0.55), ring(1, 0)]);
}

/** A trail along `line` (x, z and its half-breadth at each point), `h` deep down its middle, its ends drawn in; its foot at y = 0. */
export function trail(line: readonly (readonly [x: number, z: number, half: number])[], h: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const across: readonly (readonly [number, number])[] = [[-1, 0], [-0.9, 0.55], [-0.6, 0.9], [0, 1], [0.6, 0.9], [0.9, 0.55], [1, 0]];
  line.forEach(([x, z, half], i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [sx, sz] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; // to its side
    const end = i === 0 || i === line.length - 1;
    for (const [k, y] of across) pos.push(x + sx * k * half, end ? 0 : y * h, z + sz * k * half);
    if (!i) return;
    const [p, q, n] = [(i - 1) * across.length, i * across.length, across.length];
    for (let k = 0; k + 1 < n; k++) index.push(p + k, q + k, p + k + 1, p + k + 1, q + k, q + k + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => [pos[i * 3]! / 2, pos[i * 3 + 2]! / 2]).flat(), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** How many lie under each of `flat` (its middle and how far it reaches) where they were let fall in turn: 0 for one on the bare floor. */
export function layers(flat: readonly { x: number; z: number; r: number }[]): number[] {
  const on: number[] = [];
  flat.forEach((p, i) => {
    let k = 0;
    for (let j = 0; j < i; j++) if (Math.hypot(p.x - flat[j]!.x, p.z - flat[j]!.z) < p.r + flat[j]!.r) k = Math.max(k, on[j]! + 1);
    on.push(k);
  });
  return on;
}
