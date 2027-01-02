/**
 * Small solid things rooted in a body's skin (2027-01-02, docs/AFFLICTION_LOOKS.md §3): crystals, boils, threads that hang, eyes. Places are chosen on its mesh once, spread over it by area; each has the bones of its own
 * vertex, so the card carries what grows there as it carries the skin, whatever the body is and whatever it does. The same draws and the same numbers as the layers of a mantle (./layers.ts). Render only.
 */

import * as THREE from 'three';
import type { AilSkin } from './layers';

/** Where on a body they grow. */
export interface Rooting {
  count: number; // places on a body
  near?: { patches: number; reach: number }; // in so many patches, each so wide (a share of the body's height); without it, all over
  wants?(n: THREE.Vector3, up: number, at: THREE.Vector3): number; // how much one wants to be where the skin faces `n` at rest, `up` (0..1) of the body's height, and is `at`
}

/** A number in 0..1 after another, the same each time. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The vertices of `geo` that they grow from, the first of them the first to grow: by area, and each as far as can be from those before it. */
export function rootsOn(geo: THREE.BufferGeometry, { count, near, wants }: Rooting): number[] {
  const [p, n, index] = [geo.getAttribute('position'), geo.getAttribute('normal'), geo.index];
  const under = geo.getAttribute('aUnder');
  const faces = Math.floor((index ? index.count : p.count) / 3);
  const at = (i: number): number => (index ? index.getX(i) : i);
  let [low, high] = [Infinity, -Infinity];
  for (let i = 0; i < p.count; i++) [low, high] = [Math.min(low, p.getY(i)), Math.max(high, p.getY(i))];
  const tall = Math.max(1e-6, high - low);
  const [a, b, c, q] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const sums = new Float32Array(faces);
  let all = 0;
  for (let f = 0; f < faces; f++) {
    const i = at(f * 3);
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, at(f * 3 + 1)).sub(a);
    c.fromBufferAttribute(p, at(f * 3 + 2)).sub(a);
    const covered = (under?.getX(i) ?? 0) > 0.3; // (skin that a coat lies over)
    q.fromBufferAttribute(n, i);
    all += covered ? 0 : b.cross(c).length() * (wants?.(q, (a.y - low) / tall, a) ?? 1);
    sums[f] = all;
  }
  const roll = dice(count * 7919 + p.count);
  const one = (): number => {
    const w = roll() * all;
    let [lo, hi] = [0, faces - 1];
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (sums[m]! < w) lo = m + 1;
      else hi = m;
    }
    return at(lo * 3 + Math.floor(roll() * 3));
  };
  const far = (i: number, from: readonly number[]): number => {
    a.fromBufferAttribute(p, i);
    return from.reduce((d, j) => Math.min(d, a.distanceToSquared(b.fromBufferAttribute(p, j))), Infinity);
  };
  const spread = (many: number, tries: number, pick: () => number): number[] => {
    const out: number[] = [];
    while (out.length < many) {
      let [best, most] = [pick(), -1];
      const lately = out.slice(-48); // (enough of them to keep apart from)
      for (let t = 0, i = best; t < tries; t++, i = pick()) {
        const d = far(i, lately);
        if (d > most) [best, most] = [i, d];
      }
      out.push(best);
    }
    return out;
  };
  if (!near) return spread(count, 5, one);
  const middles = spread(near.patches, 10, one);
  const reach = (near.reach * tall) ** 2;
  return spread(count, 2, () => {
    for (let t = 0; t < 160; t++) { // (a small patch is seldom hit by chance)
      const i = one();
      if (far(i, middles) < reach * (0.15 + 0.85 * roll())) return i;
    }
    return one();
  });
}

/** What of a vertex places it, and so what grows there. */
const ROOT = ['position', 'normal', 'aSkinIndex', 'aSkinWeight', 'aPart', 'aMorph0', 'aMorph1', 'aMorph2', 'aMorph3', 'aMorphAt', 'aLoose', 'aUnder'];

export interface Rooted {
  geo: THREE.InstancedBufferGeometry;
  /** Makes room for `bodies` bodies. */
  grow(bodies: number): void;
}

/** `shape` (its corners in `aShape`, and an index) at every one of `roots` on the body of `skin`. */
export function rootedGeometry(skin: AilSkin, roots: readonly number[], shape: THREE.BufferGeometry): Rooted {
  const geo = new THREE.InstancedBufferGeometry();
  for (const [name, a] of Object.entries(shape.attributes)) geo.setAttribute(name, a);
  geo.setIndex(shape.index);
  return {
    geo,
    grow(bodies) {
      for (const name of ROOT) {
        const from = skin.geo.getAttribute(name);
        if (!from) continue;
        const { itemSize, normalized } = from;
        const Kind = (from as THREE.BufferAttribute).array.constructor as new (n: number) => Float32Array;
        const to = new THREE.InstancedBufferAttribute(new Kind(bodies * roots.length * itemSize), itemSize, normalized);
        to.gpuType = (from as THREE.BufferAttribute).gpuType;
        for (let b = 0, i = 0; b < bodies; b++) for (const r of roots) {
          for (let k = 0; k < itemSize; k++) to.setComponent(i, k, from.getComponent(r, k));
          i++;
        }
        geo.setAttribute(name, to);
      }
    },
  };
}
