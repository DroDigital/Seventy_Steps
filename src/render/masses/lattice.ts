/**
 * What the Pale Lattice's masses are built of (2027-01-02; world/massForms.ts; docs/FLORA_OUTER.md): a place where an hour has stopped, built of six-sided columns. The column itself, whole or broken; a pillar that
 * leans as far as it had fallen when it was stopped; the drums of one that broke, still in the line it fell in; a prism burst, its pieces in the air about it; the stones of an arch, apart. None of it moves. Each in its own frame, its
 * foot at the origin. Render only: geometry.
 */

import * as THREE from 'three';
import { fuse, rnd, type V3 } from '../lore/kitPlacesC';
import type { ShapeFn } from '../lore/types';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { faced } from './summit';

const [CHALK, BONE, LILAC, GLASS, SEAM]: readonly Rgb[] = [[1.66, 1.63, 1.61], [1.56, 1.49, 1.39], [1.42, 1.39, 1.54], [1.16, 1.33, 1.49], [0.86, 0.82, 0.93]] as const; // (the light goes into them: on the side away from the moon too they are hardly darker than the ground)

interface Shaft {
  readonly half: number; // from its middle to a side
  readonly from: number;
  readonly to: number;
  readonly seed: number;
  /** How far its top is broken (of its half). */
  readonly broken?: number;
  readonly under?: boolean; // its underside is seen
}
/** How much of a light each of its six sides gives back, going round: no two beside each other alike, so that an edge is seen wherever one stands (the tale's moon is often behind a cloud, and then one is as bright as the next). */
const SIDES = [1.06, 0.8, 0.96, 0.72, 1, 0.86] as const;
const EDGE = 1.24; // (and its edges are worn pale, as light in a crystal's are)
/** A six-sided shaft along y, its edges blunt, and only here and there a joint across it: with one at every two of its breadths it was a stack of crates. */
function shaft({ half, from, to, seed, broken = 0, under = false }: Shaft): THREE.BufferGeometry {
  const r = (k: number): number => rnd(seed, k);
  const blunt = 0.075 + 0.03 * r(8); // (how far an edge's two sides stand from it, in turns of the shaft)
  const points: V3[] = [];
  const rings: number[] = [];
  const marks: number[] = []; // (of each ring: whether what is over it is a seam)
  const ring = (y: number, k: number, seam = 0, chip = 0): void => {
    rings.push(points.length);
    marks.push(seam);
    for (let c = 0; c < 6; c++) for (const side of [-1, 1]) {
      const a = (c / 6) * Math.PI * 2 + Math.PI / 6;
      const own = (half * k * (1 - 0.05 * r(c + 3))) / Math.cos(Math.PI / 6 - blunt);
      points.push([Math.sin(a + side * blunt) * own, y - chip * r(c + 30) * half, Math.cos(a + side * blunt) * own]);
    }
  };
  ring(from, 1);
  const step = half * (3.6 + 2.2 * r(1));
  for (let y = from + step * (0.5 + 0.5 * r(2)), k = 0; y < to - half * 0.9; y += step * (0.75 + 0.5 * r(50 + k++))) {
    const give = 0.97 + 0.05 * r(70 + k);
    ring(y - 0.04, give, 1);
    ring(y - 0.015, 0.94);
    ring(y + 0.015, 0.94, 1);
    ring(y + 0.04, 0.99);
  }
  const slant = broken ? 0 : 0.5 * r(9); // (its head is cut a little aslant)
  ring(to - half * 0.16, 1, 0, broken + slant);
  ring(to, 0.86, 0, broken * 1.15 + slant);
  const faces: [number, number, number][] = [];
  const of: number[] = [];
  const sides: number[] = []; // (of each face: its side going round, and a half between two for an edge)
  for (let q = 0; q + 1 < rings.length; q++) for (let k = 0; k < 12; k++) {
    const [a, b, c, d] = [rings[q]! + k, rings[q]! + ((k + 1) % 12), rings[q + 1]! + k, rings[q + 1]! + ((k + 1) % 12)];
    faces.push([a, b, d], [a, d, c]);
    of.push(q, q);
    sides.push(k / 2, k / 2);
  }
  for (const [end, turned] of [[rings[rings.length - 1]!, false], ...(under ? [[rings[0]!, true] as const] : [])] as const) for (let k = 1; k < 11; k++) {
    faces.push(turned ? [end, end + k + 1, end + k] : [end, end + k, end + k + 1]);
    of.push(-1);
    sides.push(-1);
  }
  const own = mixRgb(mixRgb(CHALK!, BONE!, r(5)), LILAC!, 0.5 * r(6) ** 1.5);
  const first = Math.floor(r(11) * 6);
  return faced(points, faces, ([, y], up, k) => {
    const [q, side] = [of[k]!, sides[k]!];
    if (q >= 0 && marks[q]) return SEAM!;
    const bed = rnd(seed + 7, q + 1);
    const c = broken && (up > 0.5 || q >= rings.length - 2) ? mixRgb(own, GLASS!, 0.55) : own;
    const face = up > 0.5 ? 1.2 : side % 1 === 0 ? EDGE : SIDES[(Math.floor(side) + first) % 6]!;
    return scaleRgb(c, face * (0.98 + 0.12 * bed) * (0.78 + 0.22 * Math.min(1, Math.max(0, (y + 0.2) / 1.6))));
  });
}

const column: ShapeFn = (p) => [{ mat: 'slab', geo: shaft({ half: p.w, from: -0.6, to: p.h, seed: p.seed, broken: p.set?.v === 1 ? 1.1 : 0 }) }];

/** A pillar with its foot and its head, leaned `v` degrees over its own edge, before it (+z). */
const leaning: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const body = fuse([
    shaft({ half: w * 1.24, from: -0.5, to: 0.42, seed: p.seed + 1, under: true }),
    shaft({ half: w, from: 0.42, to: h - 0.62, seed: p.seed }),
    shaft({ half: w * 1.14, from: h - 0.62, to: h - 0.34, seed: p.seed + 2, under: true }),
    shaft({ half: w * 1.38, from: h - 0.34, to: h, seed: p.seed + 3, under: true }),
  ]);
  const tilt = ((p.set?.v ?? 0) * Math.PI) / 180;
  body.translate(0, 0, -w * 1.2).rotateX(tilt).translate(0, 0, w * 1.2);
  body.computeVertexNormals();
  return [{ mat: 'slab', geo: body }];
};

/** Its drums, in the line of its fall: the lowest nearly where it was, each further one turned more and further from the last. */
const drums: ShapeFn = (p) => {
  const [w, long] = [p.w, p.d];
  const parts: THREE.BufferGeometry[] = [];
  let on = 0.2;
  const n = 5;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    const size = long * (0.2 - 0.06 * t);
    const g = shaft({ half: w * (k === n - 1 ? 1.35 : 1), from: -size / 2, to: size / 2, seed: p.seed + k * 5, broken: 0.5, under: true });
    const tilt = 0.5 + 0.55 * t + (rnd(p.seed, k) - 0.5) * 0.34;
    on += size / 2;
    g.rotateZ((rnd(p.seed, 20 + k) - 0.5) * 0.7 * t).rotateX(tilt).translate((rnd(p.seed, 40 + k) - 0.5) * w * 1.6 * t, Math.cos(0.88) * on, Math.sin(0.88) * on);
    g.computeVertexNormals();
    parts.push(g);
    on += size / 2 + long * (0.05 + 0.07 * k);
  }
  return [{ mat: 'slab', geo: fuse(parts) }];
};

/** A splinter along `way`, pointed at both its ends. */
function splinter(at: V3, way: THREE.Vector3, long: number, half: number, c: Rgb): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(half * 0.5, half, long * 0.5, 4).toNonIndexed();
  const tip = new THREE.ConeGeometry(half * 0.5, long * 0.3, 4).translate(0, long * 0.4, 0).toNonIndexed();
  const foot = new THREE.ConeGeometry(half, long * 0.2, 4).rotateX(Math.PI).translate(0, -long * 0.35, 0).toNonIndexed();
  const all = fuse([g, tip, foot]).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way)).translate(...at);
  all.computeVertexNormals();
  const n = all.getAttribute('normal');
  const col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) col.set(scaleRgb(c, 0.82 + 0.3 * Math.abs(n.getX(i)) + 0.12 * n.getY(i)), i * 3);
  all.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return all;
}
/** What it was: pieces in the upper half of a ball about the stump, the great ones near, the fine ones at its rim, every one pointing from the middle; none has gone further. */
const shards: ShapeFn = (p) => {
  const r = (k: number): number => rnd(p.seed, k);
  const parts: THREE.BufferGeometry[] = [];
  const n = 54;
  for (let k = 0; k < n; k++) {
    const up = 0.04 + 0.96 * ((k + 0.5) / n); // (even over the half of a ball)
    const a = k * 2.39996 + r(1);
    const flat = Math.sqrt(1 - up * up);
    const way = new THREE.Vector3(Math.sin(a) * flat, up, Math.cos(a) * flat);
    const out = 0.34 + 0.66 * r(10 + k) ** 0.6;
    const size = (1.15 - out) * (0.6 + 0.7 * r(70 + k));
    const at: V3 = [way.x * p.w * out, 0.1 + way.y * p.h * out, way.z * p.w * out];
    way.x += (r(130 + k) - 0.5) * 0.5;
    way.z += (r(190 + k) - 0.5) * 0.5;
    parts.push(splinter(at, way.normalize(), p.w * (0.1 + 0.46 * size), p.w * (0.018 + 0.085 * size), mixRgb(mixRgb(CHALK!, GLASS!, 0.75 * r(250 + k)), LILAC!, 0.3 * r(310 + k))));
  }
  return [{ mat: 'bone', geo: fuse(parts) }];
};

/** The stones of a round arch, each where it was but for a hand's breadth, and toward its one end further and further down and out of the line. */
const arch: ShapeFn = (p) => {
  const r = (k: number): number => rnd(p.seed, k);
  const parts: THREE.BufferGeometry[] = [];
  const n = 9;
  const half = p.w;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const a = Math.PI * (1 - t);
    const gone = Math.max(0, (t - 0.38) / 0.62) ** 1.5;
    const g = new THREE.BoxGeometry(p.d * 1.5, (Math.PI * half) / n * 0.8, p.d * 1.7, 1, 1, 1).toNonIndexed();
    g.rotateZ(a + (r(k) - 0.5) * 0.9 * gone).rotateX((r(20 + k) - 0.5) * 1.1 * gone);
    g.translate(Math.cos(a) * half * (1 + 0.1 * gone), Math.sin(a) * half * (1 - 0.42 * gone) + 0.12, (r(40 + k) - 0.3) * 1.9 * gone);
    g.computeVertexNormals();
    const c = scaleRgb(mixRgb(CHALK!, k % 2 ? BONE! : LILAC!, 0.5), 0.86 + 0.2 * r(60 + k));
    const m = g.getAttribute('normal');
    const col = new Float32Array(m.count * 3);
    for (let i = 0; i < m.count; i++) col.set(scaleRgb(c, 0.85 + 0.15 * m.getY(i)), i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  }
  return [{ mat: 'slab', geo: fuse(parts) }];
};

export const LATTICE_SHAPES: Readonly<Record<string, ShapeFn>> = { lt_prism: column, lt_lean: leaning, lt_drums: drums, lt_shards: shards, lt_arch: arch };
