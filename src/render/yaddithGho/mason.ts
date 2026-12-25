/**
 * Stonework grown a face at a time: flat faces, each with its own tone, the texture laid by where a face is in the world; the basalt's
 * prisms; and the light of the fires below, baked into every corner (`bakeGlow`): not how bright it is but which way it comes from and how
 * strongly, so the shader can light whatever is carved on a face (shaders/emberLight.ts).
 */

import * as THREE from 'three';
import type { Rng } from '../../core/rng';
import type { V3 } from '../../core/geom';
import type { Vec3 } from '../../data/tuning';
import { CRYPT } from '../../data/yaddithGho';

const METRES = 2; // a texture's repeat, as the dungeons' own is

export interface Stonework {
  /** A flat face, its corners in order as seen from outside (counter-clockwise), one tone or one a corner; `uv` where the texture is not laid by the world, `normals` where it is part of something round. */
  face(pts: readonly V3[], tone: Vec3 | readonly Vec3[], uv?: readonly (readonly [number, number])[], normals?: readonly V3[]): void;
  readonly corners: number;
  done(): THREE.BufferGeometry;
}

export const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const add = (a: V3, b: V3, k = 1): V3 => v(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k);
export const sub = (a: V3, b: V3): V3 => v(a.x - b.x, a.y - b.y, a.z - b.z);
export const cross = (a: V3, b: V3): V3 => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return v(a.x / l, a.y / l, a.z / l);
};
export const times = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];
export const blend = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** `at`: where the texture's grid counts from. */
export function stonework(at: { x: number; z: number }): Stonework {
  let [pos, nor, uvs, col, index] = [new Float32Array(12288), new Float32Array(12288), new Float32Array(8192), new Float32Array(12288), new Uint32Array(12288)];
  let [corners, indices] = [0, 0];
  const twice = <A extends Float32Array | Uint32Array>(a: A): A => {
    const b = new (a.constructor as new (n: number) => A)(a.length * 2);
    b.set(a);
    return b;
  };
  return {
    get corners() {
      return corners;
    },
    face(pts, tone, uv, normals) {
      if ((corners + pts.length) * 3 > pos.length) [pos, nor, uvs, col] = [twice(pos), twice(nor), twice(uvs), twice(col)];
      if (indices + pts.length * 3 > index.length) index = twice(index);
      const from = corners;
      const n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
      const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
      const one = typeof tone[0] === 'number';
      for (let i = 0; i < pts.length; i++, corners++) {
        const [p, m] = [pts[i], normals?.[i] ?? n];
        const [k, q] = [corners * 3, corners * 2];
        pos[k] = p.x;
        pos[k + 1] = p.y;
        pos[k + 2] = p.z;
        nor[k] = m.x;
        nor[k + 1] = m.y;
        nor[k + 2] = m.z;
        const [x, y, z] = [(p.x - at.x) / METRES, p.y / METRES, (p.z - at.z) / METRES];
        uvs[q] = uv ? uv[i][0] : ax >= az && ax > ay ? z : x;
        uvs[q + 1] = uv ? uv[i][1] : ay >= ax && ay >= az ? z : y;
        const c = (one ? tone : tone[i]) as Vec3;
        col[k] = c[0];
        col[k + 1] = c[1];
        col[k + 2] = c[2];
      }
      for (let i = 2; i < pts.length; i++, indices += 3) index.set([from, from + i - 1, from + i], indices);
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, a, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['color', col, 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, corners * size), size));
      const used = index.subarray(0, indices);
      g.setIndex(new THREE.BufferAttribute(corners > 65535 ? used.slice() : new Uint16Array(used), 1));
      return g;
    },
  };
}

const { stone } = CRYPT;

/** The basalt's tone, picked for one stone. */
export const toneOf = (rng: Rng): Vec3 => blend(stone.dark, stone.pale, rng() ** 1.6);

export interface PrismOf {
  sides?: number;
  ends?: readonly [boolean, boolean]; // whether each end is seen
  bend?: number; // metres its middle is off the line
  taper?: number; // its far end's breadth, a share of its near one's
  slant?: number; // how far an end is broken off square, metres
  shade?: number; // of its whole tone
}

/** A prism of basalt from `a` to `b`, `r` from its axis to its corners: its sides uneven, ash on what faces up, its underside dark. */
export function prism(w: Stonework, a: V3, b: V3, r: number, rng: Rng, tone: Vec3, o: PrismOf = {}): void {
  const { sides = 6, ends = [true, true], bend = 0, taper = 1, slant = 0.06, shade = 1 } = o;
  const along = unit(sub(b, a));
  const up = Math.abs(along.y) > 0.8 ? v(1, 0, 0) : v(0, 1, 0);
  const right = unit(cross(up, along));
  const over = cross(along, right);
  const turn = rng() * Math.PI * 2;
  const reach = Array.from({ length: sides }, () => r * (0.86 + 0.24 * rng()));
  const long = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  const off = [(rng() * 2 - 1) * bend, (rng() * 2 - 1) * bend];
  const ring = (k: number, size: number, tilt: readonly [number, number]): V3[] =>
    reach.map((q, i) => {
      const t = turn + (i / sides) * Math.PI * 2;
      const [x, y] = [Math.cos(t) * q * size, Math.sin(t) * q * size];
      const swell = Math.sin(k * Math.PI);
      const p = add(add(add(a, along, k * long), right, x + off[0] * swell), over, y + off[1] * swell);
      return add(p, along, (x * tilt[0] + y * tilt[1]) / Math.max(r, 0.01));
    });
  const tip = (): [number, number] => [(rng() * 2 - 1) * slant, (rng() * 2 - 1) * slant];
  const rings = [ring(0, 1, tip()), ...(bend > 0 ? [ring(0.5, (1 + taper) / 2, [0, 0])] : []), ring(1, taper, tip())];
  const lit = (n: V3, k: number): Vec3 => {
    const own = times(tone, shade * k * (0.62 + 0.38 * Math.min(1, n.y + 1)));
    return n.y > 0.45 ? blend(own, stone.ash, Math.min(1, (n.y - 0.45) * 1.5) * 0.62) : own;
  };
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const k = 0.84 + 0.26 * rng();
    for (let s = 0; s + 1 < rings.length; s++) {
      const quad = [rings[s][i], rings[s + 1][i], rings[s + 1][j], rings[s][j]].reverse();
      const n = unit(cross(sub(quad[1], quad[0]), sub(quad[2], quad[0])));
      const [u0, u1] = [(s / (rings.length - 1)) * long, ((s + 1) / (rings.length - 1)) * long];
      const wide = Math.hypot(rings[0][i].x - rings[0][j].x, rings[0][i].y - rings[0][j].y, rings[0][i].z - rings[0][j].z);
      const at = turn + i * 0.37;
      w.face(quad, lit(n, k), [[(u0) / METRES + at, wide / METRES], [(u1) / METRES + at, wide / METRES], [(u1) / METRES + at, 0], [(u0) / METRES + at, 0]]);
    }
  }
  const capped = (pts: V3[], out: V3): void => w.face(pts, lit(out, 1.1));
  if (ends[0]) capped([...rings[0]].reverse(), times3(along, -1));
  if (ends[1]) capped(rings[rings.length - 1], along);
}
const times3 = (a: V3, k: number): V3 => v(a.x * k, a.y * k, a.z * k);

/** A place that casts light: the fire in a joint, a small level burner at `y`. */
export interface Burner {
  x: number;
  y: number;
  z: number;
  power: number;
  reach: number;
}

const CELL = 4; // metres: what reaches a place is looked up by where it is

/** Lays on every corner of `g` the light of the burners that reach it: a vector, toward where it comes from, as long as it is strong. A few thousand corners at a time. */
export function* bakeGlow(g: THREE.BufferGeometry, burners: readonly Burner[]): Generator<void, THREE.BufferGeometry> {
  const grid = new Map<number, Burner[]>();
  const key = (i: number, k: number): number => i * 4096 + k;
  for (const b of burners) {
    const [x0, x1, z0, z1] = [b.x - b.reach, b.x + b.reach, b.z - b.reach, b.z + b.reach].map((q) => Math.floor(q / CELL));
    for (let i = x0; i <= x1; i++) for (let k = z0; k <= z1; k++) {
      const cell = grid.get(key(i, k));
      if (cell) cell.push(b);
      else grid.set(key(i, k), [b]);
    }
  }
  const [pos, nor] = [g.getAttribute('position').array, g.getAttribute('normal').array];
  const glow = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i] + nor[i] * 0.02, pos[i + 1] + nor[i + 1] * 0.02, pos[i + 2] + nor[i + 2] * 0.02];
    for (const b of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const [dx, dy, dz] = [b.x - x, b.y - y, b.z - z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > b.reach * b.reach || dy > 0) continue; // (it lights what is over it)
      const d = Math.sqrt(d2) + 1e-4;
      const edge = 1 - d2 / (b.reach * b.reach);
      const k = (b.power * (0.18 - (0.82 * dy) / d) * edge * edge) / (0.22 + d2) / d; // (a fire down a joint throws most of its light straight up)
      glow[i] += dx * k;
      glow[i + 1] += dy * k;
      glow[i + 2] += dz * k;
    }
    if (i % 24000 === 23997) yield;
  }
  g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 3));
  return g;
}
