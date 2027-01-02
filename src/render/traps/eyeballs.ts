/** Eyes, for what watches (2026-12-31; render/traps/eyes.ts): a ball with its veins, an iris of fibres and a pupil that narrows, and lids that close over it. +z is where it looks. Render only. */

import * as THREE from 'three';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { flat, own, rough, type Geo } from './kit';

export type Pupil = 'round' | 'slit' | 'bar';
export interface EyeLook { r: number; white: Rgb; blood: Rgb; iris: Rgb; rim: Rgb; wide?: number; seed?: number }

/** A skin over a ball about the origin: `at(a, b)` its radius and `paint` its colour, `a` radians off +z (up to `to`) and `b` round it. */
function skin(to: number, rows: number, sides: number, radius: (a: number, b: number) => number, paint: (a: number, b: number) => Rgb, from = 0): Geo {
  const at: number[] = [], col: number[] = [], index: number[] = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) {
    const [a, b] = [from + (to - from) * (i / rows), (j / sides) * Math.PI * 2];
    const r = radius(a, b);
    at.push(Math.sin(a) * Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, Math.cos(a) * r);
    col.push(...paint(a, b));
    if (i < rows && j < sides) {
      const k = i * (sides + 1) + j;
      index.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return flat(g);
}

/** The ball: its white gone over with veins toward the back, the iris `wide` radians off its middle, darker at its rim. */
export function eyeball({ r, white, blood, iris, rim, wide = 0.56, seed = 0 }: EyeLook): Geo {
  const cornea = (a: number): number => r * (1 + 0.07 * Math.max(0, 1 - (a / (wide * 1.05)) ** 2));
  const front = skin(wide, 9, 56, cornea, (a, b) => {
    const t = a / wide;
    const fibre = own(Math.floor((b / (Math.PI * 2)) * 56), seed + Math.floor(t * 3)) * 0.6 + 0.4 * own(Math.floor((b / (Math.PI * 2)) * 23), seed + 7);
    return t > 0.88 ? rim : mixRgb(scaleRgb(iris, 0.55 + 0.75 * fibre), rim, Math.max(0, (t - 0.6) / 0.5));
  });
  const back = skin(Math.PI * 0.72, 16, 56, () => r, (a, b) => {
    const vein = Math.max(0, 1 - Math.abs(Math.sin(b * 9 + Math.sin(a * 7 + b * 3) * 1.1)) * 5.5) * Math.min(1, (a - wide) * 1.4);
    return mixRgb(scaleRgb(white, 1 - 0.28 * Math.min(1, a - wide)), blood, Math.min(0.9, vein + 0.24 * Math.max(0, a - wide - 0.2)));
  }, wide);
  const [p, q] = [front.getAttribute('position').count, back.getAttribute('position').count];
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const [a, b] = [front.getAttribute(name), back.getAttribute(name)];
    const array = new Float32Array((p + q) * a.itemSize);
    array.set(a.array);
    array.set(b.array, a.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize));
  }
  return out;
}

/** The pupil, lying on the eye: scaled along x (a slit), along y (a bar) or both to narrow it. */
export function pupil(r: number, kind: Pupil, wide: number, c: Rgb = [0.008, 0.007, 0.01]): Geo {
  const shape = (b: number): number => {
    const [x, y] = [Math.abs(Math.cos(b)), Math.abs(Math.sin(b))];
    if (kind === 'round') return wide;
    const [along, across] = kind === 'slit' ? [y, x] : [x, y];
    return wide / Math.max(0.0001, (along ** 1.3 + (across / 0.34) ** 1.3) ** (1 / 1.3)); // (pointed at its ends)
  };
  const g = skin(1, 4, 40, () => 1, () => c);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [a, b] = [Math.acos(Math.min(1, Math.max(-1, z))), Math.atan2(y, x)];
    const to = a * shape(b);
    p.setXYZ(i, Math.sin(to) * Math.cos(b) * r * 1.083, Math.sin(to) * Math.sin(b) * r * 1.083, Math.cos(to) * r * 1.083);
  }
  g.computeVertexNormals();
  return g;
}

/** A lid: half a shell over the ball, its edge along x through where the eye looks when it is shut; turned about x it opens. `up`: the upper one. */
export function lid(r: number, up: boolean, c: Rgb, edge: Rgb, seed = 0, thick = 1): Geo {
  const at: number[] = [], col: number[] = [], index: number[] = [];
  const [rows, sides] = [12, 26];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) { // from the edge round and over to the back, side to side
    const [v, u] = [(i / rows) * Math.PI * 0.84, (j / sides) * Math.PI];
    const fold = 1 + thick * (0.035 * Math.exp(-((v / 0.12) ** 2)) + 0.03 * Math.sin(v * 9 + Math.sin(u * 3)) * Math.min(1, v * 2) + 0.02 * rough(u * 2, v * 3, seed));
    const q = r * 1.1 * fold;
    const [x, y, z] = [-Math.cos(u) * q, Math.sin(u) * Math.sin(v) * q, Math.sin(u) * Math.cos(v) * q];
    at.push(x, up ? y : -y, z);
    const s = 0.8 + 0.35 * own(i * 31 + j, seed);
    col.push(...mixRgb(edge, scaleRgb(c, s * (1 + 0.25 * Math.sin(v * 9 + Math.sin(u * 3)))), Math.min(1, v / 0.22)));
    if (i < rows && j < sides) {
      const k = i * (sides + 1) + j;
      const f = [k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1];
      index.push(...(up ? f : f.reverse()));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return flat(g);
}
