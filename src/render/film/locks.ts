/**
 * Hair that lies together (2027-01-02, the second review of the ward: each hair of a child's head went a way of its own, and it looked like a sponge; each of the bear's did, and it looked like sacking). A
 * lock of a head, or a curl of mohair, is a dozen hairs and more that grow from one place, bend the same way and draw together toward their tips; and it is round, so that light falls on one side of it.
 * Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';

/** What it grows on: puts `p` back on top of it where it has gone in, and gives the way out of it there. */
export type Ground = (p: THREE.Vector3, out: THREE.Vector3) => void;

export interface Lock {
  /** How many hairs, and how far from the middle of it they grow, metres. */
  many: number;
  broad: number;
  /** A hair of it, metres: how long and how wide the greatest is. */
  long: number;
  wide: number;
  /** Radians it turns aside on its way; metres it stands off what it grows on at most; and how much of that is left at its tip. */
  curl: number;
  lift: number;
  ends: number;
  /** How much of its breadth is left at its tip. */
  together: number;
  tone: Rgb;
}

const PICTURE = 0.16; // metres of a hair for one height of its picture (strands.ts)
const DARK = 0.46; // how light a hair is where it grows: the others stand about it

/** Locks as one piece of geometry, each of so many `steps`. */
export function locks(chance: () => number, steps: number): { add(root: THREE.Vector3, way: THREE.Vector3, ground: Ground, lock: Lock): void; done(): THREE.BufferGeometry } {
  const [P, N, U, C, I] = [[] as number[], [] as number[], [] as number[], [] as number[], [] as number[]];
  const line = Array.from({ length: steps + 1 }, () => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), side: new THREE.Vector3(), out: new THREE.Vector3() }));
  const [p, n, on] = Array.from({ length: 3 }, () => new THREE.Vector3());
  return {
    add(root, way, ground, { many, broad, long, wide, curl, lift, ends, together, tone }) {
      // the way its middle goes, on what it grows on
      p.copy(root);
      on.copy(way);
      for (const l of line) {
        ground(p, l.out);
        l.at.copy(p);
        l.way.copy(on.addScaledVector(l.out, -on.dot(l.out)).normalize());
        l.side.crossVectors(l.out, l.way).normalize();
        on.applyAxisAngle(l.out, curl / steps);
        p.addScaledVector(l.way, long / steps);
      }
      for (let h = 0; h < many; h++) {
        const [far, about, own, pale] = [Math.sqrt(chance()), chance() * 2 * Math.PI, chance(), chance()];
        const [aside, along] = [far * Math.cos(about), far * Math.sin(about)];
        const length = 0.72 + 0.28 * own; // of the lock's
        const width = wide * (0.6 + 0.4 * pale);
        const stands = (1 - 0.55 * far * far) * (0.7 + 0.5 * own);
        const first = P.length / 3;
        for (let s = 0; s <= steps; s++) {
          const k = (s / steps) * length;
          const i = Math.min(steps - 1, Math.floor(k * steps));
          const [l, next, f] = [line[i], line[i + 1], k * steps - i];
          const up = lift * stands * ((1 - ends) * Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * k)) + ends * Math.min(1, 1.6 * k));
          const off = aside * broad * (1 - (1 - together) * k * (2 - k));
          p.copy(l.at).lerp(next.at, f).addScaledVector(l.side, off).addScaledVector(l.way, along * broad * (1 - k)).addScaledVector(l.out, up - 0.0006 * (1 - k));
          n.copy(l.out).addScaledVector(l.side, 0.95 * aside).addScaledVector(l.way, 0.7 * (k - 0.4)).normalize();
          const half = (width / 2) * (1 - 0.6 * (s / steps) ** 2);
          for (const hand of [-1, 1]) {
            P.push(p.x + l.side.x * hand * half, p.y + l.side.y * hand * half, p.z + l.side.z * hand * half);
            N.push(n.x, n.y, n.z);
            U.push(own * 3 + hand * 0.004, pale + (k * long) / PICTURE);
            for (const c of tone) C.push(c * (0.86 + 0.28 * pale) * (DARK + (1 - DARK) * Math.min(1, 1.7 * k)));
          }
          if (s < steps) I.push(first + s * 2, first + s * 2 + 3, first + s * 2 + 1, first + s * 2, first + s * 2 + 2, first + s * 2 + 3);
        }
      }
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, all, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(all, size));
      return g.setIndex(I);
    },
  };
}
