/**
 * A body made for a world seen from five metres off, made finer for a lens at arm's length (2026-12-26): every face is cut in four, and the points between are drawn out toward the
 * round the corners' own ways of facing tell of (Boubekeur and Alexa's Phong tessellation), so a hat's brim, a shoulder and a cheek show no corners. Faces that meet at an edge
 * agree on it, whatever each has painted there, so no seam opens. Render only.
 */

import * as THREE from 'three';
import { figureMeshes } from '../figureModels';
import type { Figure } from '../figures';

const ROUND = 0.62; // how far toward the round

/** `g`, four faces to one. Its bones and weights go with it. `flat`: the corners whose faces are left as they are. */
export function finer(g: THREE.BufferGeometry, flat: (v: number) => boolean = () => false): THREE.BufferGeometry {
  const [pos, nrm] = [g.getAttribute('position'), g.getAttribute('normal')];
  const index = g.index!.array;
  const count = pos.count;
  // one normal for each place, whatever its corners' own are: what an edge is rounded by
  const placeOf = new Uint32Array(count);
  const places = new Map<string, number>();
  for (let v = 0; v < count; v++) {
    const key = `${Math.round(pos.getX(v) * 2e4)},${Math.round(pos.getY(v) * 2e4)},${Math.round(pos.getZ(v) * 2e4)}`;
    let at = places.get(key);
    if (at === undefined) places.set(key, (at = places.size));
    placeOf[v] = at;
  }
  const way = new Float32Array(places.size * 3);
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
        pairs.push([low, high, worth(low) / (worth(low) - worth(high))]);
      }
      return m;
    };
    const faces: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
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

/** A point on the line from one corner to another, and how far along it (a half, if it is not said). */
type Between = readonly [a: number, b: number, share?: number];

/** `g`'s corners, and after them these points between them; it has no faces yet. */
function withPoints(g: THREE.BufferGeometry, pairs: readonly Between[]): THREE.BufferGeometry {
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
    pairs.forEach(([a, b, share = 0.5], i) => {
      for (let k = 0; k < itemSize; k++) array[(count + i) * itemSize + k] = was.array[a * itemSize + k] * (1 - share) + was.array[b * itemSize + k] * share;
    });
  }
  const n = out.getAttribute('normal');
  for (let v = count; v < n.count; v++) {
    const l = Math.hypot(n.getX(v), n.getY(v), n.getZ(v)) || 1;
    n.setXYZ(v, n.getX(v) / l, n.getY(v) / l, n.getZ(v) / l);
  }
  weigh(out, count, pairs);
  return out;
}

/** What holds a point between two: the bones of both, the four that hold it most. */
function weigh(g: THREE.BufferGeometry, count: number, pairs: readonly Between[]): void {
  const [bones, weights] = [g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  if (!bones) return;
  const [ids, raw] = [bones.array, weights.array];
  const whole = raw instanceof Float32Array ? 1 : raw instanceof Uint16Array ? 65535 : 255;
  const held = new Map<number, number>();
  pairs.forEach(([a, b, share = 0.5], i) => {
    held.clear();
    for (const [v, part] of [[a, 1 - share], [b, share]]) {
      for (let k = v * 4; k < v * 4 + 4; k++) if (raw[k] > 0) held.set(ids[k], (held.get(ids[k]) ?? 0) + raw[k] * part);
    }
    const most = [...held].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = most.reduce((s, x) => s + x[1], 0) || 1;
    let left = whole;
    const at = (count + i) * 4;
    most.forEach(([bone, w], k) => {
      const its = whole === 1 ? w / sum : k === most.length - 1 ? left : Math.round((w / sum) * whole);
      left -= its;
      ids[at + k] = bone;
      raw[at + k] = its;
    });
    for (let k = most.length; k < 4; k++) [ids[at + k], raw[at + k]] = [most[0]?.[0] ?? 0, 0];
  });
}
