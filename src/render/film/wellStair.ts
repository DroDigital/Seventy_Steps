/**
 * The stair the sleepers speak of (2026-12-26, asked for: "every texture should have way more detail"; it was slabs in a row): hewn steps, worn hollow and broken at their inner edge, going down round a
 * well that has no floor; and on it, one behind another, whoever is asleep at St. Mary's, each wrapped in a blanket and with a light. Seen for a breath in the ward (setVisions.ts), and under
 * Peaslee's table when the floor has gone (readingHall.ts). Render only.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { turned } from './furnish';
import { hewn } from './masonry';
import { sheet, type Kit } from './setKit';

export interface Well {
  inner: number; // metres from its middle to where a step begins...
  outer: number; // ...and to where it ends in the wall
  round: number; // steps to one turn of it
  rise: number; // metres to a step
  steps: number;
  top: number; // the height of the first
  high: number; // metres of wall over the first step...
  walled: number; // ...and metres of it in all, downward
  line?: number; // metres from its middle to the line they walk on who are far down it (a little outside the middle of a step, if it is not said): seen from over it, whoever walks by the wall is hidden by the turn above
}

export interface Walkers {
  /** Has them at a moment of their way down. */
  tick(time: number): void;
  /** Where the light of one of them is, in the well's own frame. */
  light(i: number, into: THREE.Vector3): THREE.Vector3;
}

/** Metres from the line through the middle of a step to its edge, all along it. */
export const treadEdge = (w: Well): number => Math.tan(Math.PI / w.round) * w.outer * 1.06;

const STONE: Rgb = [0.5, 0.5, 0.52];
const KINDS = 14; // stones that are different; the rest are these again, turned

const times = (c: Rgb, l: number): Rgb => [c[0] * l, c[1] * l, c[2] * l];

const WORN = { by: 1.9, wide: 0.055, least: 0.15 } as const; // how much paler a step is where feet have gone over its edge, how far in from there, metres, and how much of that there is at the wall, where nobody goes
/** A step with that edge, `deep` metres before its middle: it is what tells one from the next where there is only a candle. */
function trodden(step: THREE.BufferGeometry, deep: number, w: Well): THREE.BufferGeometry {
  const [at, looks, hue] = ['position', 'normal', 'color'].map((name) => step.getAttribute(name) as THREE.BufferAttribute);
  for (let v = 0; v < hue.count; v += 3) { // (a face with corners of its own; one that goes farther in is where a corner has broken off)
    if (looks.getZ(v) < 0.25 || looks.getY(v) < 0.25 || [0, 1, 2].some((k) => at.getZ(v + k) < deep - WORN.wide)) continue;
    for (let k = 0; k < 3; k++) {
      const out = Math.min(1, Math.max(0, (at.getX(v + k) - w.inner) / (w.outer - w.inner)));
      const by = 1 + (WORN.by - 1) * (1 - (1 - WORN.least) * out);
      hue.setXYZ(v + k, Math.min(1, hue.getX(v + k) * by), Math.min(1, hue.getY(v + k) * by), Math.min(1, hue.getZ(v + k) * by));
    }
  }
  return step;
}

/** Whether the top of a step is there and level `out` metres from the middle of the well and `before` metres before its own middle: a corner of it may be broken off. */
function levelAt(step: THREE.BufferGeometry, out: number, before: number): boolean {
  const at = step.getAttribute('position');
  for (let v = 0; v < at.count; v += 3) {
    if ([0, 1, 2].some((k) => Math.abs(at.getY(v + k)) > 1e-4)) continue;
    const sides = [0, 1, 2].map((k) => {
      const [a, b] = [v + k, v + ((k + 1) % 3)];
      return (at.getX(b) - at.getX(a)) * (before - at.getZ(a)) - (at.getZ(b) - at.getZ(a)) * (out - at.getX(a));
    });
    if (sides.every((d) => d >= 0) || sides.every((d) => d <= 0)) return true;
  }
  return false;
}

/** Of the steps somebody goes down while they are seen from near: how many there are, from the top, and between which distances from the middle of the well their feet come. */
export interface Trodden {
  steps: number;
  from: number;
  to: number;
  rng: () => number;
}

/** `under`: each of those is a stone of its own that lies just where a foot finds it, and is not broken there; the others are a few kinds again and again, and lie as they have sunk. */
export function wellStair(kit: Kit, rng: () => number, w: Well, under?: Trodden): void {
  const each = (2 * Math.PI) / w.round;
  const tone = (l: number): Rgb => times(STONE, l);
  const stone = (by: () => number): THREE.BufferGeometry => {
    const deep = treadEdge(w);
    const from = w.inner + 0.14 * (by() - 0.35) + (by() < 0.12 ? 0.3 : 0);
    return trodden(hewn(by, [from, -0.3 - 0.1 * by(), -deep], [w.outer + 0.25, 0, deep], tone(0.8 + 0.4 * by()), { ease: 0.03, chips: 0.45, deep: 0.26 }), deep, w);
  };
  const firm = (step: THREE.BufferGeometry): boolean => [under!.from, under!.to].every((r) => [-0.01, 0.2].every((z) => levelAt(step, r, z)));
  const treads = Array.from({ length: KINDS }, () => stone(rng));
  for (let i = 0; i < w.steps; i++) {
    const [sunk, askew, kind] = [0.015 * rng(), 0.012 * (rng() - 0.5), treads[Math.floor(rng() * KINDS)]];
    if (!under || i >= under.steps) {
      kit.put('trodden', { y: w.top - w.rise * i - sunk, yaw: -each * i + askew }, kind.clone());
      continue;
    }
    let own = stone(under.rng);
    while (!firm(own)) own = stone(under.rng);
    kit.put('trodden', { y: w.top - w.rise * i, yaw: -each * i }, own);
  }
  const high = 0.66;
  const about = Math.round((2 * Math.PI * w.outer) / 1.05);
  const wide = (Math.PI * w.outer) / about + 0.012;
  const stones = Array.from({ length: KINDS }, () => hewn(rng, [w.outer - 0.05 * rng(), 0.01, -wide], [w.outer + 0.5, high - 0.01, wide], tone(0.6 + 0.36 * rng()), { ease: 0.026, chips: 0.25, deep: 0.3 }));
  const rows = Math.ceil(w.walled / high);
  for (let row = 0; row < rows; row++)
    for (let j = 0; j < about; j++) {
      if (rng() < (row < 2 ? 0.45 - 0.2 * row : 0.01)) continue; // (its head is broken, and here and there a stone is gone)
      kit.put('crag', { y: w.top + w.high - (row + 1) * high, yaw: ((j + 0.5 * (row % 2)) / about) * 2 * Math.PI }, stones[Math.floor(rng() * KINDS)].clone());
    }
  const behind = new THREE.CylinderGeometry(w.outer + 0.3, w.outer + 0.3, w.walled - 2.2 * high, 48, 1, true).scale(-1, 1, 1).translate(0, w.top + w.high - 2.2 * high - (w.walled - 2.2 * high) / 2, 0);
  kit.put('crag', {}, tint(behind, times(STONE, 0.12))); // (what is seen in its joints)
}

/** What is under all of it, `y` metres down: a light with no edge to it, `k` of its strength; and `heart` of it, where it is brightest, `wide` of the way to its edge. */
export function deepLight(kit: Kit, w: Well, y: number, k = 1, heart = 0, wide = 0.2): void {
  const at = (u: number, v: number): readonly [number, number, number] => [Math.cos(2 * Math.PI * u) * v * w.outer * 1.3, 0, Math.sin(2 * Math.PI * u) * v * w.outer * 1.3];
  kit.put('glow', { y }, sheet(48, 24, at, (_, v) => {
    const [far, near] = [k * Math.exp(-((v / 0.36) ** 2)), heart * Math.exp(-((v / wide) ** 2))];
    return [0.03 * far + 0.3 * near, 0.18 * far + 0.8 * near, 0.145 * far + 0.62 * near];
  }));
}

/** Of someone's height: how broad and how deep a blanket hangs about them. */
const FALL: readonly (readonly [y: number, broad: number, deep: number])[] = [
  [1.735, 0, 0], [1.725, 0.045, 0.055], [1.69, 0.092, 0.108], [1.62, 0.122, 0.142], [1.53, 0.125, 0.145], [1.45, 0.128, 0.138], [1.4, 0.16, 0.142], [1.35, 0.212, 0.152], [1.27, 0.25, 0.166], [1.1, 0.262, 0.184], [0.7, 0.262, 0.2], [0.03, 0.295, 0.25],
];
const fallen = (y: number, k: 1 | 2): number => {
  const i = FALL.findIndex((f) => f[0] <= y);
  if (i <= 0) return FALL[i === 0 ? 0 : FALL.length - 1][k];
  const [a, b] = [FALL[i - 1], FALL[i]];
  return a[k] + ((b[k] - a[k]) * (a[0] - y)) / (a[0] - b[0]);
};

/** Someone who has got up in the night with the blanket round head and shoulders, a hand under it that holds a light. */
function wrapped(seed: number, c: Rgb): THREE.BufferGeometry {
  const [p, q, s] = [seed * 1.7, seed * 2.9, seed * 4.1];
  const yOf = (v: number): number => 1.735 * (1 - v) ** 1 + 0.03 * v;
  const at = (u: number, v: number): readonly [number, number, number] => {
    const [a, y] = [u * 2 * Math.PI, yOf(1 - (1 - v) ** 1.25)];
    const low = Math.min(1, Math.max(0, (1.42 - y) / 1.2));
    const front = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)); // 0 before them
    const folds = low ** 0.8 * (0.016 * Math.cos(7 * a + p + 0.8 * Math.sin(2 * y + q)) + 0.014 * Math.abs(Math.cos(5.5 * a + q + 0.4 * y)) + 0.007 * Math.cos(17 * a + s));
    const face = Math.exp(-((front / 0.62) ** 2)) * Math.exp(-(((y - 1.575) / 0.075) ** 4)); // the hollow of the hood
    const lap = Math.exp(-(((front - 0.12) / 0.09) ** 2)) * Math.min(1, Math.max(0, (1.45 - y) / 0.1)) * 0.03; // where its two edges meet
    const hand = Math.exp(-((front / 0.36) ** 2)) * Math.exp(-(((y - 1.03) / 0.12) ** 2)) * 0.13;
    const k = 1 + (folds - lap) / 0.2;
    const [x, z] = [Math.cos(a) * fallen(y, 1) * k, Math.sin(a) * fallen(y, 2) * k];
    const bowed = 0.055 * Math.max(0, (y - 1.35) / 0.38);
    return [x, y - 0.02 * low * Math.abs(Math.cos(5.5 * a + q)), z + bowed + hand - 0.085 * face];
  };
  return sheet(96, 90, (u, v) => at(1 - u, 1 - v), (u, v) => {
    const [a, y] = [(1 - u) * 2 * Math.PI, yOf(1 - v ** 1.25)];
    const front = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    const face = Math.exp(-((front / 0.5) ** 2)) * Math.exp(-(((y - 1.575) / 0.07) ** 4));
    const stripe = Math.abs(y - 0.24) < 0.035 || Math.abs(y - 0.34) < 0.014 ? 0.42 : 1;
    return times(c, (1 - 0.93 * face) * stripe);
  });
}

/** `n` of them, `apart` steps from one to the next, the first `ahead` steps down already. */
export function walkers(kit: Kit, w: Well, n: number, apart: number, ahead: number): Walkers {
  const each = (2 * Math.PI) / w.round;
  const forms = [[0.44, 0.45, 0.47], [0.52, 0.47, 0.4], [0.36, 0.38, 0.42]].map((c, i) => wrapped(i + 1, c as unknown as Rgb));
  const all = Array.from({ length: n }, (_, i) => {
    const root = new THREE.Group();
    kit.root.add(root);
    kit.thing('wool', forms[i % forms.length].clone(), root);
    kit.thing('wax', turned([[0, 1.0], [0.013, 1.0], [0.012, 1.17], [0.009, 1.175], [0, 1.172]], [0.85, 0.8, 0.66], 12).translate(0, 0, 0.335), root);
    const flame = kit.thing('glow', turned([[0, 1.176], [0.007, 1.186], [0.0095, 1.2], [0.006, 1.224], [0, 1.25]], [1.0, 0.72, 0.34], 12).translate(0, 0, 0.335), root);
    return { root, flame, at: ahead + i * apart + 0.05 * Math.sin(i * 5.3), seed: i * 1.7 };
  });
  const r = w.line ?? (w.inner + w.outer) / 2 + 0.12;
  return {
    tick(time) {
      for (const { root, flame, at, seed } of all) {
        const u = at + time; // (all in the same step)
        const down = u - 0.11 * Math.sin(2 * Math.PI * u); // (a foot comes down, and then the other)
        const a = -each * (u + 0.25 * (down - u));
        const off = r + 0.07 * Math.sin(seed * 3);
        root.position.set(Math.cos(a) * off, w.top - w.rise * down, -Math.sin(a) * off);
        root.rotation.set(0.02 * Math.sin(u * Math.PI * 2), a + 0.04 * Math.sin(u * Math.PI + seed), 0.035 * Math.sin(u * Math.PI + seed));
        flame.scale.set(1, 1 + 0.012 * Math.sin(time * 13 + seed * 5), 1);
      }
    },
    light(i, into) {
      const { root } = all[i % all.length];
      root.updateMatrixWorld(true);
      return kit.root.worldToLocal(into.set(0, 1.27, 0.35).applyMatrix4(root.matrixWorld));
    },
  };
}
