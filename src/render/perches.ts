/**
 * 2026-12-15, a perched critter sits on what is drawn (data/fauna.ts, world/haunts.ts). The haunts set a bird or a cat up on its prop
 * by the prop's planned height, but the prop is drawn otherwise: every piece stands `PROP_DROP` under its plan (propMeshes.ts), a
 * stone's or a cross's top is rounded or narrower than its box, a house's roof runs higher than the plan, and a tree's limbs are
 * where the flora library grew them. So a crow stood 15 cm over a headstone, 30 over a rock, 40 over a cross, sat inside a roof, or
 * on the air beside a bough. Here a perch is carried onto the drawn prop: the highest upward face of its solid pieces under the
 * perch (leaves are no seat), or else the top of the nearest drawn face, a limb's, within reach of where the haunt would have it.
 */

import * as THREE from 'three';
import type { Nest } from '../world/haunts';
import { surface } from '../world/terrain';
import { isMoving } from './motion';
import { housePieces } from './houseMesh';
import { PROP_DROP } from './propMeshes';
import { propPieces, type PropMat } from './propShapes';
import { settleOnLand } from './propSettle';

const GREY = [0.5, 0.5, 0.5] as const;
/** What a critter does not sit on: leaves, light, panes and what is not solid. */
const NO_SEAT: ReadonlySet<PropMat> = new Set<PropMat>(['leaf', 'foliage', 'glow', 'pane', 'glass', 'glassware', 'liquid', 'mirror']);
export const PERCH = {
  up: 0.55, // the least a face's normal points up to be sat on
  below: 1.2, // metres under the planned perch a face under it may lie and still be its seat
  above: 1.0, // ...and over it (a roof's ridge above its eaves)
  reach: 1.8, // metres from the planned perch the nearest seat is looked for when none is under it
};

interface Seat { x: number; y: number; z: number }

/** The faces of a prop's solid pieces as drawn, in world coordinates, three points a face. */
function drawnFaces(n: Nest, region: string | undefined, leaves: boolean): Float32Array {
  const p = n.on!;
  const pieces = p.kind === 'house' ? housePieces(p, GREY, region) : propPieces(p, GREY, region);
  const put = pieces.map((q) => (q.geo && (!NO_SEAT.has(q.mat) || (leaves && (q.mat === 'leaf' || q.mat === 'foliage'))) && !isMoving(q.geo) ? q.geo.rotateY(p.yaw).translate(p.x, p.y - PROP_DROP, p.z) : undefined));
  settleOnLand(put, p, surface);
  const out: number[] = [];
  for (const g of put) {
    if (!g) continue;
    const pos = g.getAttribute('position');
    const idx = g.getIndex();
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = idx ? idx.getX(i + k) : i + k;
        out.push(pos.getX(v), pos.getY(v), pos.getZ(v));
      }
    }
    g.dispose();
  }
  return new Float32Array(out);
}

const [a, b, c, e1, e2, nor] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** The face's points into a, b, c and its upward share; 0 when it is edge-on or faces down. */
function face(f: Float32Array, i: number): number {
  a.fromArray(f, i);
  b.fromArray(f, i + 3);
  c.fromArray(f, i + 6);
  nor.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
  const len = nor.length();
  return len > 1e-9 ? Math.abs(nor.y) / len : 0; // either winding: a drawn top is a top
}

/** The highest seat straight under (x, z) within the band about `y`, or null. */
function under(f: Float32Array, x: number, z: number, y: number): number | null {
  let best: number | null = null;
  for (let i = 0; i < f.length; i += 9) {
    if (face(f, i) < PERCH.up) continue;
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(d) < 1e-12) continue;
    const l1 = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
    const l2 = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    const l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const h = l1 * a.y + l2 * b.y + l3 * c.y;
    if (h >= y - PERCH.below && h <= y + PERCH.above && (best === null || h > best)) best = h;
  }
  return best;
}

/** Nothing of the prop drawn just over (x, y, z): a seat under a bough or an eave is no seat. */
function open(f: Float32Array, x: number, y: number, z: number): boolean {
  for (let i = 0; i < f.length; i += 9) {
    if (face(f, i) <= 0) continue;
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(d) < 1e-12) continue;
    const l1 = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
    const l2 = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    const l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const h = l1 * a.y + l2 * b.y + l3 * c.y;
    if (h > y + 0.02 && h < y + 0.6) return false;
  }
  return true;
}

/** The middle of the nearest upward face within `reach` of the planned perch, open above. */
function nearest(f: Float32Array, n: Nest, reach: number): Seat | null {
  let [best, far] = [null as Seat | null, reach ** 2];
  for (let i = 0; i < f.length; i += 9) {
    if (face(f, i) < PERCH.up) continue;
    const [x, y, z] = [(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3]; // on the face itself
    const d2 = (x - n.x) ** 2 + (y - n.y) ** 2 + (z - n.z) ** 2;
    if (d2 >= far || !open(f, x, y, z)) continue;
    [best, far] = [{ x, y, z }, d2];
  }
  return best;
}

/** Where a nest on a prop truly sits, its prop drawn in `region`'s forms: on the top under it, else the nearest top within reach,
 *  else the nearest anywhere on the prop, else the same among its leaves; one on no prop, or on one with no top at all, is as it was. */
export function perchOf(n: Nest, region: string | undefined): Nest {
  if (!n.on) return n;
  for (const leaves of [false, true]) {
    const f = drawnFaces(n, region, leaves);
    const y = under(f, n.x, n.z, n.y);
    if (y !== null && open(f, n.x, y, n.z)) return { ...n, y };
    const seat = nearest(f, n, PERCH.reach) ?? nearest(f, n, Infinity);
    if (seat) return { ...n, ...seat };
  }
  return n;
}
