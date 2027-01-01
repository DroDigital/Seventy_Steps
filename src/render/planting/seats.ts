/**
 * Where something small may sit on what grows (2027-01-01; docs/FAUNA_REALMS.md; the butterflies, render/wonders/butterflies.ts): points of the leaves and the blossoms themselves, as they have been laid
 * (field.ts tells which squares of them there are), never of what is cut away about a leaf; each with the numbers the wind moves that leaf by, so that whoever sits there goes with it. Render only.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { sheetOf } from './sheets';
import { UNITS } from './stamp';

/** A square of growth that is laid and may be sat on: where its mesh stands, and what it is of. */
export interface Laid {
  readonly x0: number;
  readonly z0: number;
  readonly side: number;
  readonly region: string;
  readonly mesh: THREE.Mesh;
}

/** All there are now, the nearer drawings' alone: by their keys (field.ts). */
export const LAID = new Map<string, Laid>();

export interface Seat extends V3 {
  /** How the leaf faces there. */
  nx: number;
  ny: number;
  nz: number;
  /** How far a gust leans it (metres), and its leaf's own numbers (shaders/wind.ts). */
  sway: number;
  wind: readonly [number, number, number, number];
  taken: boolean;
}

/** What a point is of: how high its plant stands (metres), how high on it the point is (0..1), and how far in a blossom's heart (0..1). */
export type Liked = (tall: number, up: number, heart: number) => boolean;

/** Up to `most` places to sit within `r` metres of (x, z), no two nearer than `apart`. Nothing is laid there yet: null. */
export function seatsAbout(x: number, z: number, r: number, most: number, apart: number, like: Liked, rng: Rng): Seat[] | null {
  const over = [...LAID.values()].filter((q) => Math.abs(q.x0 + q.side / 2 - x) < r + q.side / 2 && Math.abs(q.z0 + q.side / 2 - z) < r + q.side / 2);
  // (the same ground may be laid in two drawings: the farther of them is enough, for its plants are in both)
  const widest = Math.max(0, ...over.map((q) => q.side));
  const squares = over.filter((q) => q.side === widest);
  if (!squares.length) return null;
  const out: Seat[] = [];
  const tries = Math.ceil((most * 220) / squares.length);
  for (const q of squares) {
    const geo = q.mesh.geometry;
    const index = geo.index!.array;
    const [place, root, uv, wind] = (['position', 'aRoot', 'uv', 'aWind'] as const).map((n) => (geo.attributes[n] as THREE.BufferAttribute & { data?: THREE.InterleavedBuffer }).data?.array ?? geo.attributes[n]!.array) as [ArrayLike<number>, ArrayLike<number>, ArrayLike<number>, ArrayLike<number>];
    const normal = (geo.attributes.normal as THREE.InterleavedBufferAttribute).data.array;
    const tint = (geo.attributes.color as THREE.InterleavedBufferAttribute).data.array;
    const { data, width, height } = sheetOf(q.region).image as { data: Uint8Array; width: number; height: number };
    const at = q.mesh.position;
    for (let k = 0; k < tries && out.length < most; k++) {
      const t = Math.floor(rng() * (index.length / 3)) * 3;
      const [a, b, c] = [index[t]!, index[t + 1]!, index[t + 2]!];
      const tall = root[a * 4 + 3]! / 1000;
      const foot = root[a * 4 + 1]!;
      const heart = Math.max(tint[a * 4 + 3]!, tint[b * 4 + 3]!, tint[c * 4 + 3]!) / 255;
      let [p, s] = [rng(), rng()];
      if (p + s > 1) [p, s] = [1 - p, 1 - s];
      const mix = (of: ArrayLike<number>, n: number, o: number): number => of[a * n + o]! * (1 - p - s) + of[b * n + o]! * p + of[c * n + o]! * s;
      const y = mix(place, 4, 1);
      if (!like(tall, (y - foot) / UNITS / Math.max(0.01, tall), heart)) continue;
      const [u, v] = [Math.floor((mix(uv, 2, 0) / 65535) * (width - 1)), Math.floor((mix(uv, 2, 1) / 65535) * (height - 1))];
      if (data[(v * width + u) * 4 + 3]! < 150) continue;
      const [wx, wz] = [at.x + mix(place, 4, 0) / UNITS, at.z + mix(place, 4, 2) / UNITS];
      const wy = at.y + y / UNITS;
      if (Math.hypot(wx - x, wz - z) > r || out.some((o) => Math.hypot(o.x - wx, o.y - wy, o.z - wz) < apart)) continue;
      out.push({
        x: wx, y: wy, z: wz, nx: mix(normal, 4, 0) / 127, ny: mix(normal, 4, 1) / 127, nz: mix(normal, 4, 2) / 127, sway: mix(place, 4, 3) / 32767,
        wind: [wind[a * 4]! / 255, mix(wind, 4, 1) / 255, 0, wind[a * 4 + 3]! / 255], taken: false,
      });
    }
  }
  return out;
}
