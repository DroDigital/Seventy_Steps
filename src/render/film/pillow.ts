/**
 * A pillow that somebody lies in (2027-01-02, the review: the head "reads as a cut-off head lying on a pillow"). Feathers give way under a head and stand up round it: the linen goes down to the skin in a soft lip,
 * with the dark between them, and folds run out from there, close together by the head and fading before the pillow's edge. One that nobody has lain in is plump. In the bed's own frame (furnish.ts `ironBed`:
 * its head at -z), metres. Render only.
 */

import type * as THREE from 'three';
import type { Rgb } from '../palette';
import { sheet } from './setKit';
import { chances } from './wisps';

/** Where a head lies in it: the middle of the head, and half its breadths, across the bed and along it; and how far down the bed the shoulders lie on it. */
export interface Lain {
  x: number;
  z: number;
  across: number;
  along: number;
  shoulders: number;
  weighs?: number; // how deep it lies there, of what a man's does
}

const HALF = { across: 0.335, along: 0.265, middle: -0.72 }; // from against the bars at its head to where the sheet begins (the blankets were laid on that end of it: tools/film/cloth/blanket.js `BED`)
const [ON, FULL] = [0.552, 0.125]; // how high it begins, and how much higher it is in its middle
const LIP = { deep: 0.066, wide: 0.036, up: 0.027, at: 0.06, about: 0.042 }; // how far down the linen goes at the head, over what breadth; and how high it stands up, how far from the head, over what breadth
const FOLDS = { many: 19, wide: [0.045, 0.12], long: [0.045, 0.14], deep: [0.0035, 0.0085] } as const; // radians; metres they go on for, and how deep they are
const SHOULDERS = { up: 0.016, rises: 0.95, half: [0.25, 0.34], soft: 0.02 } as const; // it is pressed down to so far over the mattress where they are, rises from there to either side, and is free again so far from the middle
const NECK = 0.62; // radians to either side of the way to the shoulders within which there are none
const GRID = { fine: [150, 210], coarse: [72, 100] } as const; // rows and columns of its corners, where a lens goes up to it and where none does

const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** One, with a `head` in it or none; `seed`: whose folds; `near`: whether it is seen from near by. */
export function pillow(head: Lain | null, seed: number, tone: Rgb, near = false): THREE.BufferGeometry {
  const chance = chances(9001 + seed * 77);
  const among = ([a, b]: readonly [number, number]): number => a + (b - a) * chance();
  const folds = Array.from({ length: FOLDS.many }, (_, i) => ({
    at: NECK + ((i + 0.2 + 0.6 * chance()) / FOLDS.many) * 2 * (Math.PI - NECK), // once round, from beside the one shoulder to beside the other
    wide: among(FOLDS.wide),
    long: among(FOLDS.long),
    deep: among(FOLDS.deep),
    bent: 2.6 * (chance() - 0.5),
  }));
  /** How high the linen lies there, and how much light comes to it. */
  const lies = (a: number, b: number, x: number, z: number): readonly [number, number] => {
    const full = Math.sqrt(Math.max(0, (1 - a ** 6) * (1 - b ** 6)));
    const waves = 0.004 * Math.sin(a * 5 + seed) * Math.cos(b * 4 + seed * 1.7) + 0.0018 * Math.sin(a * 17 + b * 9 + seed * 3);
    if (!head) return [ON + (FULL + 0.012 + waves) * full, 1];
    const [dx, dz] = [(x - head.x) / head.across, (z - head.z) / head.along];
    const q = Math.hypot(dx, dz) || 1e-6;
    const off = (q - 1) * Math.min(head.across, head.along); // metres from the side of the head, near enough
    const shoulders = smooth(0.35, 0.9, dz / q);
    const weighs = head.weighs ?? 1;
    const up = weighs * LIP.up * Math.exp(-(((off - LIP.at) / LIP.about) ** 2)) * (1 - 0.8 * shoulders);
    const down = weighs * LIP.deep * (1 - smooth(-0.004, LIP.wide, off));
    const round = (Math.atan2(dx, dz) + 2 * Math.PI) % (2 * Math.PI); // 0: the way to the shoulders
    let [creased, hollow] = [0, 0];
    if (off > 0) for (const f of folds) {
      const s = (round - f.at - f.bent * off) / f.wide;
      if (Math.abs(s) > 4) continue;
      const much = f.deep * smooth(0, 0.016, off) * Math.exp(-off / f.long);
      const valley = Math.exp(-(s ** 2)); // a fold goes in sharply, and stands up beside that
      creased += much * (0.75 * Math.exp(-(((s - 1.7) / 1.1) ** 2)) - valley);
      hollow += (much / FOLDS.deep[1]) * valley;
    }
    const light = (1 - 0.84 * (1 - smooth(-0.002, LIP.wide * 1.25, off))) * (1 - 0.38 * Math.min(1, hollow));
    const free = ON + (FULL + up + waves) * full - (down - creased) * Math.min(1, full * 1.4);
    const pressed = ON + SHOULDERS.up + SHOULDERS.rises * Math.abs(z - head.shoulders) + 0.3 * creased;
    const k = Math.min(1, Math.max(0, 0.5 + (pressed - free) / (2 * SHOULDERS.soft)));
    const under = pressed + (free - pressed) * k - SHOULDERS.soft * k * (1 - k);
    const there = smooth(SHOULDERS.half[1], SHOULDERS.half[0], Math.abs(x - head.x));
    return [free + (under - free) * there, light * (1 - 0.5 * there * smooth(0.01, 0.08, free - under))];
  };
  const spot = (u: number, v: number): readonly [number, number, number, number] => {
    const [a, b] = [2 * u - 1, 2 * v - 1];
    const drawn = 1 - 0.11 * (a * b) ** 2; // (it is drawn in at its corners)
    const [x, z] = [a * HALF.across * drawn, HALF.middle - b * HALF.along * drawn];
    const [y, light] = lies(a, b, x, z);
    return [x, y, z, light];
  };
  const [rows, columns] = GRID[near ? 'fine' : 'coarse'];
  return sheet(columns, rows, (u, v) => {
    const [x, y, z] = spot(u, v);
    return [x, y, z];
  }, (u, v) => {
    const light = spot(u, v)[3];
    return [tone[0] * light, tone[1] * light, tone[2] * (0.94 * light + 0.06)];
  });
}
