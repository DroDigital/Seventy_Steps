/**
 * A body made for a world seen from five metres off, made finer for a lens at arm's length (2026-12-26): every face is cut in four, and the points between are drawn out toward the
 * round the corners' own ways of facing tell of (Boubekeur and Alexa's Phong tessellation), so a hat's brim, a shoulder and a cheek show no corners. Faces that meet at an edge
 * agree on it, whatever each has painted there, so no seam opens. Render only.
 */

import * as THREE from 'three';
import { figureMeshes } from '../figureModels';
import type { Figure } from '../figures';
import { placesOf } from './places';

const ROUND = 0.62; // how far toward the round

/** `g`, four faces to one. Its bones and weights go with it. `flat`: the corners whose faces are left as they are. */
export function finer(g: THREE.BufferGeometry, flat: (v: number) => boolean = () => false): THREE.BufferGeometry {
  const [pos, nrm] = [g.getAttribute('position'), g.getAttribute('normal')];
  const index = g.index!.array;
  const count = pos.count;
  // one normal for each place, whatever its corners' own are: what an edge is rounded by
  const { of: placeOf, first } = placesOf(pos);
  const way = new Float32Array(first.length * 3);
  for (let v = 0; v < count; v++) for (let k = 0; k < 3; k++) way[placeOf[v] * 3 + k] += nrm.getComponent(v, k);
  for (let i = 0; i < way.length; i += 3) {
    const l = Math.hypot(way[i], way[i + 1], way[i + 2]) || 1;
    for (let k = 0; k < 3; k++) way[i + k] /= l;
  }
  const mids = new Map<number, number>();
  const pairs: [number, number][] = [];
  const faces: number[] = [];
  const mid = (a: number, b: number): number => {
    const key = a < b ? a * count + b : b * count + a;
    let m = mids.get(key);
    if (m === undefined) {
      mids.set(key, (m = count + pairs.length));
      pairs.push([a, b]);
    }
    return m;
  };
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    if (flat(a) && flat(b) && flat(c)) {
      faces.push(a, b, c);
      continue;
    }
    const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
    faces.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const out = withPoints(g, pairs);
  const p = out.getAttribute('position');
  pairs.forEach(([a, b], i) => {
    const v = count + i;
    // where the middle lies on the plane through each end, square to that end's way: half of each, by a share
    const d = [0, 1, 2].map((k) => pos.getComponent(b, k) - pos.getComponent(a, k));
    const [wa, wb] = [placeOf[a] * 3, placeOf[b] * 3];
    const [ha, hb] = [(d[0] * way[wa] + d[1] * way[wa + 1] + d[2] * way[wa + 2]) / 2, -(d[0] * way[wb] + d[1] * way[wb + 1] + d[2] * way[wb + 2]) / 2];
    const most = 0.16 * Math.hypot(d[0], d[1], d[2]); // (a hem's sharp fold is not blown out)
    const lift = [0, 1, 2].map((k) => (-ROUND * (ha * way[wa + k] + hb * way[wb + k])) / 2);
    const cut = Math.min(1, most / Math.max(1e-9, Math.hypot(lift[0], lift[1], lift[2])));
    for (let k = 0; k < 3; k++) p.setComponent(v, k, p.getComponent(v, k) + lift[k] * cut);
  });
  out.setIndex(faces);
  out.boundingSphere = g.boundingSphere;
  out.boundingBox = g.boundingBox;
  return out;
}

/** `g`, with every edge between two corners that `is` holds for cut until none is longer than `most` metres: what is to fold needs corners to fold at. */
export function divided(g: THREE.BufferGeometry, is: (v: number) => boolean, most: number): THREE.BufferGeometry {
  let out = g;
  const held = Array.from({ length: g.getAttribute('position').count }, (_, v) => is(v));
  for (let round = 0; round < 5; round++) {
    const [{ array: p, itemSize: n3, count }, index] = [out.getAttribute('position') as THREE.BufferAttribute, out.index!.array];
    const cuts = new Map<number, number>();
    const pairs: Between[] = [];
    const cut = (a: number, b: number): number => {
      if (!held[a] || !held[b]) return -1;
      const [i, j] = [a * n3, b * n3];
      const [x, y, z] = [p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]];
      if (x * x + y * y + z * z <= most * most) return -1;
      const [low, high] = a < b ? [a, b] : [b, a];
      const key = low * count + high;
      let m = cuts.get(key);
      if (m === undefined) {
        cuts.set(key, (m = count + pairs.length));
        pairs.push([low, high]);
      }
      return m;
    };
    const faces: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
      const [v0, v1, v2] = [index[i], index[i + 1], index[i + 2]];
      const [m0, m1, m2] = [cut(v0, v1), cut(v1, v2), cut(v2, v0)];
      if (m0 < 0 && m1 < 0 && m2 < 0) {
        faces.push(v0, v1, v2);
        continue;
      }
      const [at, mids] = [[v0, v1, v2], [m0, m1, m2]];
      const n = mids.filter((m) => m >= 0).length;
      if (n === 3) faces.push(at[0], mids[0], mids[2], mids[0], at[1], mids[1], mids[2], mids[1], at[2], mids[0], mids[1], mids[2]);
      else {
        const s = n === 1 ? mids.findIndex((m) => m >= 0) : (mids.findIndex((m) => m < 0) + 1) % 3; // turned so that the first edge is cut, and of two the second
        const [a, b, c] = [at[s], at[(s + 1) % 3], at[(s + 2) % 3]];
        const [ab, bc] = [mids[s], mids[(s + 1) % 3]];
        if (n === 1) faces.push(a, ab, c, ab, b, c);
        else faces.push(ab, b, bc, a, ab, bc, a, bc, c);
      }
    }
    if (!pairs.length) break;
    out = withPoints(out, pairs);
    out.setIndex(faces);
    for (let i = 0; i < pairs.length; i++) held.push(true);
  }
  out.boundingSphere = g.boundingSphere;
  out.boundingBox = g.boundingBox;
  return out;
}

/** Cuts away of a figure's forms all that `keep` is below nought for, through its faces, so that the edge left is a clean one. */
export function cutAway(f: Figure, keep: (g: THREE.BufferGeometry) => (v: number) => number): void {
  for (const o of figureMeshes(f)) {
    const g = o.geometry;
    const [of, index] = [keep(g), g.index!.array];
    const count = g.getAttribute('position').count;
    const kept = new Float32Array(count).fill(NaN);
    const worth = (v: number): number => (Number.isNaN(kept[v]) ? (kept[v] = of(v)) : kept[v]);
    const cuts = new Map<number, number>();
    const pairs: Between[] = [];
    const cut = (a: number, b: number): number => {
      const [low, high] = a < b ? [a, b] : [b, a];
      const key = low * count + high;
      let m = cuts.get(key);
      if (m === undefined) {
        cuts.set(key, (m = count + pairs.length));
        pairs.push([low, high, worth(low) / (worth(low) - worth(high)), worth(low) >= 0 ? low : high]);
      }
      return m;
    };
    const faces: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
      if (worth(index[i]) >= 0 && worth(index[i + 1]) >= 0 && worth(index[i + 2]) >= 0) {
        faces.push(index[i], index[i + 1], index[i + 2]);
        continue;
      }
      const around: number[] = [];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [index[i + k], index[i + ((k + 1) % 3)]];
        if (worth(a) >= 0) around.push(a);
        if (worth(a) >= 0 !== worth(b) >= 0) around.push(cut(a, b));
      }
      for (let k = 2; k < around.length; k++) faces.push(around[0], around[k - 1], around[k]);
    }
    const out = withPoints(g, pairs);
    out.setIndex(faces);
    out.boundingSphere = g.boundingSphere;
    o.geometry = out;
  }
}

/** A point on the line from one corner to another, and how far along it (a half, if it is not said); and, of a cut, which of the two stays. */
type Between = readonly [a: number, b: number, share?: number, stays?: number];

/** `g`'s corners, and after them these points between them; it has no faces yet. */
export function withPoints(g: THREE.BufferGeometry, pairs: readonly Between[]): THREE.BufferGeometry {
  const count = g.getAttribute('position').count;
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const was = g.getAttribute(name) as THREE.BufferAttribute;
    const { itemSize, normalized } = was;
    const Kind = was.array.constructor as new (n: number) => THREE.TypedArray;
    const array = new Kind((count + pairs.length) * itemSize);
    array.set(was.array.subarray(0, count * itemSize) as never);
    out.setAttribute(name, new THREE.BufferAttribute(array, itemSize, normalized));
    if (name === 'aSkinIndex' || name === 'aSkinWeight') continue;
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i];
      const a = pair[0] * itemSize;
      const b = pair[1] * itemSize;
      const share = pair[2] ?? 0.5;
      const at = (count + i) * itemSize;
      for (let k = 0; k < itemSize; k++) array[at + k] = was.array[a + k] * (1 - share) + was.array[b + k] * share;
      if (name === 'aLoose') onHisCoat(array, at, was.array, a, b, share);
    }
  }
  const n = out.getAttribute('normal');
  for (let v = count; v < n.count; v++) {
    const l = Math.hypot(n.getX(v), n.getY(v), n.getZ(v)) || 1;
    n.setXYZ(v, n.getX(v) / l, n.getY(v) / l, n.getZ(v) / l);
  }
  weigh(out, count, pairs);
  if (out.hasAttribute('aFace')) onOneCloth(out, count, pairs);
  return out;
}

/**
 * Where on a coat's net (clothFaces.ts) a point between two is. That is told by the four points of the mesh it lies on, and they have numbers for names: what is halfway between two such numbers is somewhere else altogether (a sleeper's nightshirt,
 * cut at the blanket's edge, threw a leaf of itself over the sheet). So it lies on the mesh of one of the two, as that one does: of the one that is cloth at all, or that stays, or is nearer.
 */
function onOneCloth(g: THREE.BufferGeometry, count: number, pairs: readonly Between[]): void {
  const [face, on, off, way] = ['aFace', 'aCloth', 'aOff', 'aWay'].map((name) => g.getAttribute(name) as THREE.BufferAttribute);
  const SKIN = 3; // (the last number of aCloth: how much of it is skin)
  pairs.forEach(([a, b, share = 0.5, stays = share < 0.5 ? a : b], i) => {
    const its = on.getComponent(a, SKIN) >= 1 ? b : on.getComponent(b, SKIN) >= 1 ? a : stays;
    const v = count + i;
    const one = [0, 1, 2, 3].every((k) => face.getComponent(a, k) === face.getComponent(b, k));
    for (let k = 0; k < 4; k++) {
      face.setComponent(v, k, face.getComponent(its, k)); // (of one mesh too: a number that was halved comes back a hair less than it was, and was cut down to the next)
      if (one) continue;
      off.setComponent(v, k, off.getComponent(its, k));
      if (k < SKIN) {
        on.setComponent(v, k, on.getComponent(its, k));
        way.setComponent(v, k, way.getComponent(its, k));
      }
    }
  });
}

const ALL_ROUND = 65536; // (as `aLoose` counts it)
/** Where on the cloth of his coat (`aLoose`, coatTopRig.ts) a point between two is: how far round him they are goes from the most to nought down his back, so it is told the short way round; and an end that is not of the cloth has no place there. */
function onHisCoat(to: THREE.TypedArray, at: number, its: THREE.TypedArray, a: number, b: number, share: number): void {
  const TAKES = 2;
  if (!its[a + TAKES] || !its[b + TAKES]) {
    const end = its[a + TAKES] ? a : b;
    [to[at], to[at + 1]] = [its[end], its[end + 1]];
  } else if (Math.abs(its[a] - its[b]) > ALL_ROUND / 2) {
    const far = (x: number): number => (x < ALL_ROUND / 2 ? x + ALL_ROUND : x);
    to[at] = (far(its[a]) * (1 - share) + far(its[b]) * share) % ALL_ROUND;
  }
}

/** What holds a point between two: the bones of both, the four that hold it most. */
function weigh(g: THREE.BufferGeometry, count: number, pairs: readonly Between[]): void {
  const [bones, weights] = [g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  if (!bones) return;
  const [ids, raw] = [bones.array, weights.array];
  const whole = raw instanceof Float32Array ? 1 : raw instanceof Uint16Array ? 65535 : 255;
  const [bone, held] = [new Int32Array(8), new Float64Array(8)]; // whoever has hold of either end, and how much
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    const share = pair[2] ?? 0.5;
    let n = 0;
    for (let end = 0; end < 2; end++) for (let k = pair[end as 0 | 1] * 4, to = k + 4; k < to; k++) {
      if (raw[k] <= 0) continue;
      let at = 0;
      while (at < n && bone[at] !== ids[k]) at++;
      if (at === n) {
        bone[n] = ids[k];
        held[n++] = 0;
      }
      held[at] += raw[k] * (end ? share : 1 - share);
    }
    for (let k = 1; k < n; k++) { // the one that has most of it first
      const [b, w] = [bone[k], held[k]];
      let at = k;
      for (; at > 0 && held[at - 1] < w; at--) [bone[at], held[at]] = [bone[at - 1], held[at - 1]];
      [bone[at], held[at]] = [b, w];
    }
    n = Math.min(4, n);
    let sum = 0;
    for (let k = 0; k < n; k++) sum += held[k];
    let left = whole;
    const at = (count + i) * 4;
    for (let k = 0; k < 4; k++) {
      const its = k >= n ? 0 : whole === 1 ? held[k] / (sum || 1) : k === n - 1 ? left : Math.min(left, Math.round((held[k] / (sum || 1)) * whole)); // (no more than is left: under nought it would be all of it)
      left -= its;
      ids[at + k] = n ? bone[k < n ? k : 0] : 0;
      raw[at + k] = its;
    }
  }
}
