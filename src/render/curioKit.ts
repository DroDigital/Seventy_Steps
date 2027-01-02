/**
 * What a small thing to turn in the hand is modelled with (2026-12-23 in curios.ts; a file of its own since 2026-12-27, when the things the
 * side quests send one to fetch wanted it too: errandCurios.ts): a part and the matter it is of, the metals and hides, and the forms the loot's
 * own kit (lootKit.ts) has not: a tube along points, a bevelled slab, a cut star, a cartridge, a stone lit facet by facet. Render only.
 */

import * as THREE from 'three';
import { jitter, lathe, merge } from './lootKit';
import { tint } from './meshKit';
import type { Rgb } from './palette';
import type { Matter, Pose } from './showcase';

export interface CurioPart {
  geo: THREE.BufferGeometry;
  matter: Matter;
  glow?: number;
  clear?: number; // how much of what lies behind it a stone hides
  grain?: number; // repeats of its texture to the metre as it is shown in the menus, where its matter's own are wrong for a face as broad and plain as this one (0: none to be seen)
}
export interface Curio {
  parts: CurioPart[];
  pose: Pose;
}

export const BRASS: Rgb = [0.78, 0.58, 0.27];
export const GOLD: Rgb = [0.92, 0.7, 0.28];
export const BRONZE: Rgb = [0.5, 0.36, 0.2];
export const IRON: Rgb = [0.34, 0.34, 0.37];
export const SILVER: Rgb = [0.74, 0.76, 0.82];
export const SOAPSTONE: Rgb = [0.52, 0.66, 0.55]; // the star-stones' greenish grey, smooth to the thumb
export const LEATHER: Rgb = [0.36, 0.23, 0.15];
export const BLACK: Rgb = [0.12, 0.11, 0.13];
export const ROPE: Rgb = [0.62, 0.52, 0.36];
export const LEAD: Rgb = [0.5, 0.47, 0.44];
export const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export const p = (matter: Matter, geos: THREE.BufferGeometry | readonly THREE.BufferGeometry[], glow?: number): CurioPart => ({ geo: Array.isArray(geos) ? merge(geos as THREE.BufferGeometry[]) : (geos as THREE.BufferGeometry), matter, glow });

/** A tube along points; `thin`: its radius at the far end as a share of the near one's. */
export function tube(points: readonly THREE.Vector3[], r: number, c: Rgb, sides = 6, steps = points.length * 5, thin = 1, closed = false): THREE.BufferGeometry {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...points], closed), steps, r, sides, closed);
  if (thin !== 1) {
    const pos = geo.getAttribute('position');
    const curve = geo.parameters.path;
    const at = new THREE.Vector3();
    for (let i = 0; i <= steps; i++) {
      curve.getPointAt(i / steps, at);
      const k = 1 + (thin - 1) * (i / steps);
      for (let j = 0; j <= sides; j++) {
        const v = i * (sides + 1) + j;
        pos.setXYZ(v, at.x + (pos.getX(v) - at.x) * k, at.y + (pos.getY(v) - at.y) * k, at.z + (pos.getZ(v) - at.z) * k);
      }
    }
    geo.computeVertexNormals();
  }
  return tint(geo, c);
}

/** A flat outline given thickness, its edges bevelled, standing in the xy plane about z 0. */
export function slab(shape: THREE.Shape, depth: number, bevel: number, c: Rgb, segments = 1, curve = 10): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segments, curveSegments: curve });
  return tint(geo.translate(0, 0, -depth / 2 + bevel), c);
}

/** A five-pointed star cut like a gem: ridges from its heart to every point, front and back. */
export function star(r: number, waist: number, thick: number, c: Rgb): THREE.BufferGeometry {
  const rim = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * waist : r;
    return V(Math.cos(a) * rr, Math.sin(a) * rr, 0);
  });
  const [f, b] = [V(0, 0, thick), V(0, 0, -thick)];
  const pos: number[] = [];
  rim.forEach((a, i) => {
    const n = rim[(i + 1) % 10];
    for (const v of [f, a, n, b, n, a]) pos.push(v.x, v.y, v.z);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i] * 12, pos[i + 1] * 12] : [])), 2));
  geo.computeVertexNormals();
  return tint(geo, c);
}

/** A cartridge standing on its base, `k` its size: the case and the bullet. */
export function round(k = 1): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const at = (q: readonly (readonly [number, number])[]): [number, number][] => q.map(([r, y]) => [r * k, y * k]);
  return [
    lathe(at([[0, 0], [0.012, 0], [0.012, 0.004], [0.0102, 0.006], [0.0102, 0.046], [0.0095, 0.049]]), BRASS, 9),
    lathe(at([[0.0095, 0.048], [0.0095, 0.056], [0.008, 0.064], [0.005, 0.07], [0, 0.072]]), LEAD, 9),
  ];
}

/** Each facet lit of itself: a cut stone's vertices parted, its colour a shade apart face by face. */
export function facets(geo: THREE.BufferGeometry, c: Rgb, k = 0.2): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    const face = jitter(c, i / 3, k);
    for (let j = 0; j < 3; j++) col.set(face, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A number of its own for the `i`th piece of a set, 0..1, the same every time. */
export const chance = (i: number, of = 0): number => {
  const s = Math.sin(i * 127.1 + of * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const PARCHMENT: Rgb = [0.84, 0.74, 0.55];
export const INK: Rgb = [0.2, 0.13, 0.1];
export const STRAW: Rgb = [0.78, 0.63, 0.33];

/** Moves the points of a form, and lights it again. */
export function warp(geo: THREE.BufferGeometry, to: (v: THREE.Vector3) => void): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    to(v.fromBufferAttribute(pos, i));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Colours the points of a form by where they are, over the colour they have. */
export function stain(geo: THREE.BufferGeometry, by: (x: number, y: number, z: number, was: Rgb) => Rgb): THREE.BufferGeometry {
  const [pos, col] = [geo.getAttribute('position'), geo.getAttribute('color') as THREE.BufferAttribute];
  for (let i = 0; i < pos.count; i++) col.setXYZ(i, ...by(pos.getX(i), pos.getY(i), pos.getZ(i), [col.getX(i), col.getY(i), col.getZ(i)]));
  return geo;
}

/** A line of handwriting or paint along points on the page, flat on it: `at` lays a point of the page in space. */
export function stroke(points: readonly (readonly [number, number])[], wide: number, c: Rgb, at: (x: number, y: number) => THREE.Vector3): THREE.BufferGeometry {
  return tube(points.map(([x, y]) => at(x, y)), wide, c, 4, Math.max(4, points.length * 3));
}
