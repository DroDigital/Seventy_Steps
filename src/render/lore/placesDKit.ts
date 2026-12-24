/**
 * What the built pieces of R'lyeh, Carcosa, Yaddith and the Ancient Ones' place share (2026-12-12; render/lore/shapesPlacesD.ts gathers
 * them): a tube drawn through points (a worm, a weed, a chain, a fold of cloth), a block whose angles are wrong, a rag of cloth with a
 * torn foot, a band of carved signs, a hoop. Every geometry has its points, normals, UVs and colours, and is wound outward. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tileUv, tint } from '../meshKit';
import type { Rgb } from '../palette';

export type V3 = readonly [number, number, number];

/** Pieces merged, indexed or not. */
export const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** A scatter in [0, 1) of a seed and a count. */
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A tube through `path`, `radii[i]` thick at each point (one number: the same all along), `sides` round, closed at both ends. Its frame
 * is carried along the path without twisting; `squash` flattens its section across the frame's second axis (a ribbon of weed).
 */
export function tube(path: readonly V3[], radii: number | readonly number[], sides: number, c: Rgb, squash = 1): THREE.BufferGeometry {
  const n = path.length;
  const r = (i: number): number => (typeof radii === 'number' ? radii : radii[Math.min(i, radii.length - 1)]!);
  const pts = path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const tan = pts.map((_, i) => new THREE.Vector3().subVectors(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!).normalize());
  let u = Math.abs(tan[0]!.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const pos: number[] = [];
  const uv: number[] = [];
  const rings: THREE.Vector3[][] = [];
  let run = 0;
  const runs: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = tan[i]!;
    u = u.clone().sub(t.clone().multiplyScalar(u.dot(t))).normalize(); // (carried along: what is left of the last frame's across the new tangent)
    const v = new THREE.Vector3().crossVectors(t, u);
    rings.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return pts[i]!.clone().addScaledVector(u, Math.cos(a) * r(i)).addScaledVector(v, Math.sin(a) * r(i) * squash);
    }));
    if (i > 0) run += pts[i]!.distanceTo(pts[i - 1]!);
    runs.push(run);
  }
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, ua: readonly [number, number], ub: readonly [number, number], ud: readonly [number, number]): void => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
    uv.push(...ua, ...ub, ...ud);
  };
  for (let i = 0; i + 1 < n; i++) {
    const girth = Math.PI * 2 * Math.max(r(i), r(i + 1), 0.01);
    for (let k = 0; k < sides; k++) {
      const [a, b, cc, d] = [rings[i]![k]!, rings[i]![(k + 1) % sides]!, rings[i + 1]![(k + 1) % sides]!, rings[i + 1]![k]!];
      const [u0, u1, v0, v1] = [(k / sides) * girth / 2, ((k + 1) / sides) * girth / 2, runs[i]! / 2, runs[i + 1]! / 2];
      tri(a, b, cc, [u0, v0], [u1, v0], [u1, v1]);
      tri(a, cc, d, [u0, v0], [u1, v1], [u0, v1]);
    }
  }
  for (let k = 0; k < sides; k++) { // the ends
    tri(pts[0]!, rings[0]![(k + 1) % sides]!, rings[0]![k]!, [0.5, 0.5], [1, 0.5], [0.5, 1]);
    tri(pts[n - 1]!, rings[n - 1]![k]!, rings[n - 1]![(k + 1) % sides]!, [0.5, 0.5], [0.5, 1], [1, 0.5]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return tint(g, c);
}

/** A block `w` by `h` by `d` whose foot's middle is (x, y, z), leaned: its top is moved (sx, sz) and turned `twist` radians about the upright, and `taper` times its foot. No right angle is left in it. */
export function wrongBlock(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, o: { sx?: number; sz?: number; twist?: number; taper?: number; cell?: number } = {}): THREE.BufferGeometry {
  const cell = o.cell ?? Math.max(2, Math.max(w, h, d) / 5);
  const n = (s: number): number => Math.max(1, Math.ceil(s / cell));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)).translate(0, h / 2, 0);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / h;
    const k = 1 + ((o.taper ?? 1) - 1) * t;
    const a = (o.twist ?? 0) * t;
    const [px, pz] = [pos.getX(i) * k, pos.getZ(i) * k];
    pos.setXYZ(i, px * Math.cos(a) + pz * Math.sin(a) + (o.sx ?? 0) * t, pos.getY(i), -px * Math.sin(a) + pz * Math.cos(a) + (o.sz ?? 0) * t);
  }
  g.computeVertexNormals();
  return tint(tileUv(g, Math.max(w, d), h), c).translate(x, y, z);
}

/**
 * A rag of cloth hung from y = 0 down to -len, `w` wide about x = 0, a few centimetres thick (both its sides are drawn), folded along
 * its width and its foot torn into `teeth` ragged tongues by `seed`; `flare` widens it toward the foot.
 */
export function rag(w: number, len: number, seed: number, c: Rgb, o: { teeth?: number; flare?: number; fold?: number; thick?: number; torn?: number } = {}): THREE.BufferGeometry {
  const teeth = o.teeth ?? Math.max(3, Math.round(w / 0.9));
  const g = new THREE.BoxGeometry(w, len, o.thick ?? 0.05, teeth * 2, Math.max(4, Math.round(len / 1.2)), 1).translate(0, -len / 2, 0);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = [pos.getX(i), pos.getY(i)];
    const t = -y / len;
    const col = Math.round((x / w + 0.5) * teeth * 2);
    const tongue = col % 2 ? 0.25 + 0.75 * rnd(seed, col) : rnd(seed + 3, col) * 0.3;
    const bite = t > 0.999 ? (o.torn ?? 0.3) * len * (1 - tongue) : 0;
    pos.setXYZ(i, x * (1 + (o.flare ?? 0) * t), y + bite, pos.getZ(i) + Math.sin((x / w) * Math.PI * (2 + (seed % 3)) + seed) * (o.fold ?? 0.12) * (0.3 + t));
  }
  g.computeVertexNormals();
  return tint(tileUv(g, w, len), c);
}

/** A row of carved signs on the plane z = 0 facing +z, from x0 to x1 at height y, each about `size` high: strokes, hooks and dots drawn by `seed`, a finger proud of the face. */
export function signs(x0: number, x1: number, y: number, size: number, seed: number, c: Rgb, proud = 0.05): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const count = Math.max(1, Math.floor((x1 - x0) / (size * 0.9)));
  const step = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const x = x0 + (i + 0.5) * step;
    const kind = Math.floor(rnd(seed, i) * 5);
    const bar = (w: number, h: number, dx: number, dy: number, turn = 0): void => void out.push(tint(new THREE.BoxGeometry(w * size, h * size, proud).rotateZ(turn).translate(x + dx * size, y + dy * size, proud / 2), c));
    if (kind === 0) { bar(0.12, 0.9, 0, 0); bar(0.5, 0.12, 0.18, 0.39); }
    else if (kind === 1) { bar(0.12, 0.9, -0.2, 0, 0.3); bar(0.12, 0.9, 0.2, 0, -0.3); }
    else if (kind === 2) { bar(0.6, 0.12, 0, 0.3); bar(0.6, 0.12, 0, -0.3); bar(0.14, 0.14, 0, 0); }
    else if (kind === 3) { bar(0.12, 0.6, -0.22, 0.1); bar(0.5, 0.12, 0, -0.34); bar(0.12, 0.3, 0.22, 0.26); }
    else { bar(0.16, 0.16, -0.2, 0.28); bar(0.16, 0.16, 0.2, 0.28); bar(0.7, 0.12, 0, -0.2, 0.2); }
  }
  return out;
}

/** A hoop of radius `r` and thickness `t` about the origin, lying flat (its axis the upright) until turned. */
export const hoop = (r: number, t: number, c: Rgb, seg = 40, sides = 8): THREE.BufferGeometry => tint(tileUv(new THREE.TorusGeometry(r, t, sides, seg).rotateX(Math.PI / 2), r * 3, 1), c);

/** A chain or cord hanging from (x, y, z) down `len`: a thin square rod. */
export const cord = (x: number, y: number, z: number, len: number, t: number, c: Rgb): THREE.BufferGeometry => tint(tileUv(new THREE.BoxGeometry(t, len, t).translate(x, y - len / 2, z), 1, len), c);

/** A flat star of `n` points in the plane z = 0 facing +z and -z (a thin prism), its outer radius `r`, its inner `r * inset`. */
export function star(n: number, r: number, inset: number, thick: number, c: Rgb): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 ? r * inset : r;
    if (i === 0) shape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else shape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
  return tint(tileUv(g, 0.5, 0.5), c);
}
