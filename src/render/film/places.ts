/**
 * Which corners of a form lie at one place (2026-12-27): a point of a body is there once for each of its places on the page, and once more wherever two faces meet at an edge; whoever goes along the cloth,
 * or rounds it, must know them for one. Render only.
 */

import type * as THREE from 'three';

const FINE = 2e4; // to a twentieth of a millimetre
const [HALF, WIDE] = [65536, 131072]; // so many of those to each side of the middle: three metres

export interface Places {
  /** Of each corner, the place it is at; -1 where it was not asked for. */
  readonly of: Int32Array;
  /** Of each place, a corner that is there: the first of them. */
  readonly first: readonly number[];
}

/** The places of a form's corners, numbered as they come. `is`: which corners are asked for, if not all. */
export function placesOf(pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, is?: (v: number) => boolean): Places {
  const of = new Int32Array(pos.count).fill(-1);
  const first: number[] = [];
  const known = new Map<number, number>();
  for (let v = 0; v < pos.count; v++) {
    if (is && !is(v)) continue;
    const key = ((Math.round(pos.getX(v) * FINE) + HALF) * WIDE + Math.round(pos.getY(v) * FINE) + HALF) * WIDE + Math.round(pos.getZ(v) * FINE) + HALF;
    let at = known.get(key);
    if (at === undefined) {
      known.set(key, (at = first.length));
      first.push(v);
    }
    of[v] = at;
  }
  return { of, first };
}
