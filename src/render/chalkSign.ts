/**
 * The Elder Sign drawn in chalk (2026-12-27): the mark on the doors of those who have shut themselves in (render/shutInFront.ts) and on the ground
 * by each thing they have sent one to fetch (render/errandFigures.ts), in the one hand, for the same stranger made them all. Its five strokes, the
 * branch of Lovecraft's own drawing, each gone over twice by a hand in a hurry: a ribbon whose edges waver, whiter where the chalk was pressed,
 * which lies on whatever it is drawn on, over a panel's edge and into the joint after it.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { scaleRgb, type Rgb } from './palette';

type P3 = readonly [number, number, number];

export const CHALK: Rgb = [0.93, 0.92, 0.86];

/** From and to of each stroke, in shares of the sign's height (x to the right, y up, the foot of the stem at 0): the stem, and two pairs of twigs. */
const STROKES: readonly (readonly [number, number, number, number])[] = [[0, 0, 0, 1], [0, 0.65, -0.24, 0.93], [0, 0.65, 0.24, 0.93], [0, 0.34, -0.3, 0.56], [0, 0.34, 0.3, 0.56]];
/** The two goings-over: how wide of the stroke's breadth, how far to its side, where it begins and ends along it, and how white it is. */
const PASSES = [{ wide: 1, off: 0, from: 0, to: 1, tone: 0.86 }, { wide: 0.52, off: 0.3, from: 0.05, to: 1.06, tone: 1.1 }] as const;

/** A sign `size` metres tall, its strokes about `wide` across, `at` putting each of its points (x, y) where it lies and `facing` being the way that surface looks. `over`: what the chalk's colour is multiplied by, where the texture of the thing it is drawn on would dull or stain it. */
export function chalkSign(size: number, wide: number, at: (x: number, y: number) => P3, facing: P3, over: Rgb = [1, 1, 1]): THREE.BufferGeometry {
  const pos: number[] = [], normal: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = [];
  STROKES.forEach(([x0, y0, x1, y1], k) => PASSES.forEach((pass, j) => {
    const [dx, dy] = [(x1 - x0) * size, (y1 - y0) * size];
    const long = Math.hypot(dx, dy);
    const [ax, ay] = [dy / long, -dx / long]; // across the stroke, to its right
    const n = Math.max(3, Math.round((long * (pass.to - pass.from)) / (wide * 0.9)));
    for (let i = 0; i <= n; i++) {
      const shake = (salt: number): number => hash2(i * 5 + salt, k * 11 + j * 3 + salt, 1928) - 0.5;
      const u = pass.from + ((pass.to - pass.from) * i) / n;
      const half = (wide / 2) * pass.wide * (i === 0 || i === n ? 0.45 : 0.95 + 0.6 * shake(1));
      const side = wide * (pass.off * (k % 2 ? 1 : -1) + 0.22 * shake(2));
      const c = scaleRgb([CHALK[0] * over[0], CHALK[1] * over[1], CHALK[2] * over[2]], pass.tone * (1 + 0.3 * shake(3)));
      for (const s of [-1, 1]) {
        const [x, y] = [x0 * size + dx * u + ax * (side + s * half), y0 * size + dy * u + ay * (side + s * half)];
        pos.push(...at(x, y));
        normal.push(...facing);
        uv.push(x * 2, y * 2);
        colour.push(...c);
      }
      if (i < n) {
        const v = pos.length / 3 - 2;
        index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    }
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setIndex(index);
  return g;
}
