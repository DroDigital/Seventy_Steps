/** Spars, ropes and turned work for the boats: a bar between two points, a rope that sags, a lantern, a name cut in the planks. */

import * as THREE from 'three';
import { box, tint } from '../meshKit';
import type { Rgb } from '../palette';

export type Spot = readonly [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from `a` to `b`, thinning from `r0` to `r1`. */
export function spar(a: Spot, b: Spot, r0: number, r1: number, c: Rgb, sides = 6, along = 1): THREE.BufferGeometry {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const d = q.clone().sub(p);
  const geo = new THREE.CylinderGeometry(r1, r0, d.length(), sides, along);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  return tint(geo.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), c);
}

/** A rope from `a` to `b`, hanging `sag` metres in the middle. */
export function rope(a: Spot, b: Spot, sag: number, r: number, c: Rgb, steps = 5): THREE.BufferGeometry[] {
  if (sag <= 0) return [spar(a, b, r, r, c, 3)];
  const at = (t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  return Array.from({ length: steps }, (_, i) => spar(at(i / steps), at((i + 1) / steps), r, r, c, 3));
}

/** A ship's lantern: iron cap and cage; its glass is `lanternGlass`, lit. */
export function lanternCage([x, y, z]: Spot, s: number, c: Rgb): THREE.BufferGeometry[] {
  const posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => box(0.03 * s, 0.34 * s, 0.03 * s, x + i * 0.1 * s, y, z + k * 0.1 * s, c));
  return [...posts, box(0.28 * s, 0.05 * s, 0.28 * s, x, y - 0.18 * s, z, c), tint(new THREE.ConeGeometry(0.2 * s, 0.16 * s, 6).translate(x, y + 0.24 * s, z), c)];
}

export const lanternGlass = ([x, y, z]: Spot, s: number, c: Rgb): THREE.BufferGeometry => box(0.15 * s, 0.28 * s, 0.15 * s, x, y, z, c);

/** Letters cut in strokes on a face of 4 by 6: each stroke from (x0, y0) to (x1, y1). */
const LETTERS: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  A: [[0, 0, 2, 6], [2, 6, 4, 0], [0.8, 2.2, 3.2, 2.2]],
  D: [[0, 0, 0, 6], [0, 6, 2.6, 6], [2.6, 6, 4, 4.4], [4, 4.4, 4, 1.6], [4, 1.6, 2.6, 0], [2.6, 0, 0, 0]],
  E: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3], [0, 0, 4, 0]],
  I: [[2, 0, 2, 6]],
  L: [[0, 6, 0, 0], [0, 0, 4, 0]],
  N: [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]],
  R: [[0, 0, 0, 6], [0, 6, 3.4, 6], [3.4, 6, 4, 4.6], [4, 4.6, 3.4, 3.1], [3.4, 3.1, 0, 3.1], [1.6, 3.1, 4, 0]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]],
  U: [[0, 6, 0, 1.4], [0, 1.4, 1.2, 0], [1.2, 0, 2.8, 0], [2.8, 0, 4, 1.4], [4, 1.4, 4, 6]],
};

/** `word` in raised letters `tall` metres high, centred on the origin in the xy plane, read from -z (so x runs the other way): the name on a stern. */
export function lettering(word: string, tall: number, c: Rgb, deep = 0.02): THREE.BufferGeometry[] {
  const k = tall / 6;
  const wide = word.length * 5.6 * k - 1.6 * k;
  return [...word].flatMap((ch, n) => (LETTERS[ch] ?? []).map(([x0, y0, x1, y1]) => {
    const [ax, bx] = [x0, x1].map((x) => wide / 2 - (n * 5.6 + x) * k);
    const [ay, by] = [y0, y1].map((y) => (y - 3) * k);
    const len = Math.hypot(bx - ax, by - ay);
    return tint(new THREE.BoxGeometry(len + 0.7 * k, 0.75 * k, deep).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, 0), c);
  }));
}
