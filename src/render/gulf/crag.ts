/**
 * The rock the cavern of flame is in, seen from outside it (2027-01-02; docs/SLUMBER.md): it hangs in the gulf as the stair does, rough and as broad as a hill, its foot drawn out into the dark under it, and the
 * fire in it shows at its two mouths and down the clefts of its sides: what one goes down toward from the first step, and a red spark over one's head for the rest of the way. Render only: geometry.
 */

import * as THREE from 'three';
import { fbm } from '../../core/noise';
import { hash2 } from '../../core/rng';
import { GULF } from '../../data/gulf';
import { roomPoint } from '../../world/dungeonKit';
import type { Rgb } from '../palette';
import type { GulfPlan } from './places';
import { firelight, Stone, type P3 } from './stone';

const SEED = 8123;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const noise = (x: number, y: number, o = 4): number => fbm(x + 500, y + 500, SEED, o) - 0.5;
const ROCK: Rgb = [0.36, 0.31, 0.3], BLACK: Rgb = [0.16, 0.13, 0.13];

/** How near to the line of a cleft a point of the rock's side is: 1 on it. Round the rock by `t` turns, `up` metres from the cavern's floor. */
function cleftAt(t: number, up: number): number {
  const wide = Math.abs(noise(Math.cos(t * Math.PI * 2) * 2.3 + up * 0.012, Math.sin(t * Math.PI * 2) * 2.3 + up * 0.055, 3));
  return smooth(0.035, 0.004, wide) * smooth(-34, -6, up) * smooth(26, 8, up) * smooth(0.5, 0.62, fbm(t * 9 + 40, up * 0.07, SEED + 3, 2));
}

export function* cragGeometry(plan: GulfPlan): Generator<void, THREE.BufferGeometry> {
  const { cavern } = plan;
  const { beyond, up, down, ember } = GULF.crag;
  const [cx, cy, cz] = [cavern.x, cavern.level, cavern.z];
  const wall = cavern.half + 0.15; // the cavern's own walls stand within it
  const mouths = [-1, 1].map((s): P3 => { const p = roomPoint(cavern, 0, s * (cavern.half + 3.2)); return [p.x, cy + 1.7, p.z]; });
  const s = new Stone((at, n) => {
    const c: [number, number, number] = [0, 0, 0];
    for (const m of mouths) firelight(m, [ember[0] * 2.1, ember[1] * 2.1, ember[2] * 2.1], 30, at, n, 0.5).forEach((v, i) => void (c[i] = c[i]! + v));
    return c;
  });
  const [rows, cols] = [96, 200];
  const at = (r: number, c: number): P3 => {
    const t = (c % cols) / cols, a = t * Math.PI * 2, v = r / rows;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const y = v < 0.5 ? mix(up, 0, (v / 0.5) ** 1.15) : mix(0, -down, ((v - 0.5) / 0.5) ** 1.25); // metres from the cavern's floor
    const square = wall / (x ** 6 + z ** 6) ** (1 / 6); // about the four walls of it, its corners rounded off outside them
    const bulge = beyond * (0.3 + 0.9 * (0.5 + noise(x * 1.9 + 9, z * 1.9 + y * 0.03, 3)) + 0.5 * noise(x * 6, z * 6 + y * 0.11));
    const over = Math.sqrt(Math.max(0, 1 - clamp01((y - 7) / (up - 7)) ** 2.2)); // its crown, that holds the cavern's dome
    const s2 = clamp01(-(y + 1.5) / (down - 1.5));
    const under = (1 - s2) ** 1.15 * (1 + 0.5 * noise(x * 3 + 30, z * 3 + y * 0.02) * smooth(0, 0.3, s2)); // its foot, drawn out
    let q = (square + Math.max(0.4, bulge)) * over * under;
    q *= 1 + 0.05 * Math.sign(noise(y * 0.21, a * 0.6, 2));
    if (y > -1.2 && y < 7.4) q = Math.max(q, square + 0.35);
    q -= cleftAt(t, y) * 2.2;
    let [px, pz] = [x * q, z * q];
    if (Math.abs(px) < 11.5 && y > -7 && y < 12.5) { // about each of its two mouths it is cut back to the wall, and the steps come to it
      const gape = smooth(11.5, 7.6, Math.abs(px) + Math.max(0, y - 8) * 0.9 + 1.6 * noise(y * 0.5, px * 0.5 + 60)) * smooth(-7, -3.2, y);
      pz = Math.sign(pz) * mix(Math.abs(pz), Math.min(Math.abs(pz), wall - 0.28), gape);
      if (Math.abs(px) < 4.6 && y > -5) pz = Math.sign(pz) * Math.min(Math.abs(pz), wall - 0.28);
    }
    if (r === 0) [px, pz] = [0, 0];
    if (r === rows) [px, pz] = [noise(1, 1) * 2, noise(2, 2) * 2];
    return [cx + px, cy + y, cz + pz];
  };
  const turnOf = (p: P3): number => ((Math.atan2(p[0] - cx, p[2] - cz) / (Math.PI * 2)) + 1) % 1;
  s.sheet(rows, cols, at, (r, c) => {
    const k = 0.75 + 0.5 * hash2(r, c % cols, 9);
    return [ROCK[0] * k, ROCK[1] * k, ROCK[2] * k];
  }, (p) => { // where one walks in there is nothing
    const m: P3 = [(p[0]![0] + p[2]![0]) / 2 - cx, (p[0]![1] + p[2]![1]) / 2 - cy, Math.abs((p[0]![2] + p[2]![2]) / 2 - cz)];
    return Math.abs(m[0]) < 4.4 && m[1] > -0.6 && m[1] < 6.4 && m[2] > wall - 2;
  }, (p) => {
    const up_ = p[1] - cy, k = cleftAt(turnOf(p), up_);
    if (k <= 0.01) return null;
    const hot = k * k * 3.2;
    return [ember[0] * hot, ember[1] * hot * (0.6 + 0.9 * k), ember[2] * hot];
  });
  yield;
  // what has broken off it and has not fallen: stones that hang about it
  for (let i = 0; i < 26; i++) {
    const a = (i * 0.6180339 + 0.1) * Math.PI * 2, big = 0.7 + 3.2 * hash2(i, 1, SEED) ** 2.4;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const far = cavern.half + beyond + 3 + 15 * hash2(i, 2, SEED) + big;
    const p: P3 = [cx + x * far, cy + mix(-34, 20, hash2(i, 3, SEED)), cz + z * far];
    if (Math.abs(x * far) < 13 && Math.abs(z) > 0.4) continue; // (clear of the way in and the way on)
    s.sheet(9, 14, (r, c) => {
      const [f, g] = [(r / 9) * Math.PI, ((c % 14) / 14) * Math.PI * 2];
      const n: P3 = [Math.sin(f) * Math.sin(g), Math.cos(f), Math.sin(f) * Math.cos(g)];
      const q = big * (0.75 + 0.9 * (0.5 + noise(n[0] * 1.6 + i * 7, n[2] * 1.6 + n[1] * 2.3)));
      return [p[0] + n[0] * q, p[1] + n[1] * q * 0.8, p[2] + n[2] * q];
    }, () => BLACK);
  }
  return s.geometry();
}
