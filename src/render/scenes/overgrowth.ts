/**
 * What years do to a wall, laid at its foot and up its face (world/monumentDress.ts sets them about the monuments; 2026-12-25): ivy, the
 * weed and shells of a wall the sea has had, and what the wind banks against it: snow, sand or ash. A piece's back is the wall it stands
 * to, its front +z. (render/scenes/kit.ts; data/sceneKits.ts has their sizes.)
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { build, k, mix, placed, rngOf, sheet, strand, toneOf, twoSided, type G, type ShapeFn } from './kit';

/** Leaves by the hundred, each folded on its rib: laid straight into one geometry. */
class Leaves {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];
  /** A leaf at (x, y, z) hanging `len` long and `wide` broad, turned `turn` about its stalk and lifted `lift` off the wall. */
  add(x: number, y: number, z: number, len: number, wide: number, turn: number, lift: number, c: Rgb): void {
    const [s, q] = [Math.sin(turn), Math.cos(turn)];
    const at = (u: number, v: number, w: number): [number, number, number] => [x + u * q + v * s, y - v * q + u * s, z + w];
    const [stalk, tip, left, right] = [at(0, 0, 0.01), at(0, len, lift), at(-wide, len * 0.38, lift * 0.75), at(wide, len * 0.38, lift * 0.75)];
    const rib = at(0, len * 0.45, lift * 0.35);
    for (const [a, b, d, tone] of [[stalk, left, rib, 1.08], [left, tip, rib, 0.96], [tip, right, rib, 0.8], [right, stalk, rib, 0.9]] as const) {
      this.pos.push(...a, ...b, ...d);
      for (let i = 0; i < 3; i++) this.col.push(c[0] * tone, c[1] * tone, c[2] * tone);
    }
  }
  geometry(): G {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((this.pos.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    return g;
  }
}

/** Ivy up a wall: a few old stems forking from the ground, leaves thick low down and about them, thin at the edge of where it has got to. `v` 1: gone red and black. */
const ivy: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const red = p.set?.v === 1;
  const [green, turned]: [Rgb, Rgb] = red ? [[0.3, 0.09, 0.08], [0.12, 0.05, 0.07]] : [toneOf(p, [0.16, 0.24, 0.12], 0.12), [0.36, 0.22, 0.1]];
  const stems: G[] = [];
  const leaves = new Leaves();
  const runs: [number, number][][] = [];
  const roots = Math.max(2, Math.round(w * 1.3));
  for (let i = 0; i < roots; i++) {
    const x0 = (((i + 0.5) / roots) * 2 - 1) * w * 0.7 + (rng() - 0.5) * 0.3;
    const top = h * (0.55 + 0.45 * rng()) * (1 - 0.35 * Math.abs(x0 / w));
    const run: [number, number][] = [];
    for (let j = 0, x = x0; j <= 6; j++) {
      run.push([Math.max(-w, Math.min(w, x)), (j / 6) * top]);
      x += (rng() - 0.5) * 0.55;
    }
    runs.push(run);
    stems.push(strand(run.map(([x, y]) => [x, y, 0.03]), 0.035, 0.01, k([0.32, 0.26, 0.2], 0.8 + rng() * 0.3), 5));
    for (const j of [2, 3, 4]) { // forks
      if (rng() < 0.3) continue;
      const [x, y] = run[j]!;
      const side = rng() < 0.5 ? -1 : 1;
      const fork: [number, number][] = [[x, y], [x + side * 0.35, y + 0.25], [Math.max(-w, Math.min(w, x + side * (0.6 + rng() * 0.5))), y + 0.4 + rng() * 0.5]];
      if (fork[2]![1] > h) continue;
      runs.push(fork);
      stems.push(strand(fork.map(([a, b]) => [a, b, 0.025]), 0.02, 0.007, [0.3, 0.25, 0.19], 4));
    }
  }
  for (const run of runs) for (let i = 0; i < run.length - 1; i++) {
    const [a, b] = [run[i]!, run[i + 1]!];
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 58);
    for (let j = 0; j < n; j++) {
      const t = rng();
      const away = (rng() + rng() + rng() - 1.5) * 0.5 * (1.15 - 0.6 * ((a[1] + (b[1] - a[1]) * t) / h));
      const [x, y] = [a[0] + (b[0] - a[0]) * t + away, a[1] + (b[1] - a[1]) * t + (rng() - 0.3) * 0.3];
      if (y < 0.05 || y > h || Math.abs(x) > w) continue;
      const size = 0.085 + rng() * 0.075;
      const c = k(mix(green, turned, rng() < 0.16 ? 0.9 : rng() * 0.25), 0.7 + rng() * 0.75);
      leaves.add(x, y, 0.02 + rng() * 0.09, size * 1.25, size * 0.62, (rng() - 0.5) * 1.5, 0.05 + rng() * 0.07, c);
    }
  }
  return build({ bark: stems, leaf: [leaves.geometry()] }, [], { low: 0.6, reach: 0.8 });
};

/** A wall the sea has had: ribbons of weed hung on it, and shells crusted thick about its foot. */
const weed: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const dark = toneOf(p, [0.16, 0.19, 0.11], 0.15);
  const strips: G[] = [];
  const shells: G[] = [];
  const n = Math.round(w * 9);
  for (let i = 0; i < n; i++) {
    const [x, top] = [(rng() * 2 - 1) * w, h * (0.3 + 0.7 * rng()) * (1 - 0.3 * rng())];
    const [len, wide, bend] = [Math.min(top - 0.03, 0.5 + rng() * h * 0.5), 0.05 + rng() * 0.07, (rng() - 0.5) * 0.3];
    const c = k(mix(dark, [0.36, 0.24, 0.1], rng() * 0.5), 0.75 + rng() * 0.6);
    strips.push(twoSided(sheet(2, 6, (u, v) => k(c, (0.7 + 0.5 * v) * (u === 0.5 ? 1.15 : 0.95)), (u, v) => {
      const s = 1 - v; // (from its tip up to where it holds)
      return [x + (u - 0.5) * 2 * wide * (1 - s ** 3 * 0.75) + bend * s * s + 0.03 * Math.sin(s * 9 + i), top - len * s, 0.02 + 0.05 * Math.sin(s * Math.PI) + 0.02 * Math.sin(s * 13 + i) + 0.02 * Math.abs(u - 0.5)];
    })));
  }
  for (let i = 0; i < Math.round(w * 46); i++) {
    const low = rng() ** 2.2;
    const [x, y, r] = [(rng() * 2 - 1) * w, 0.03 + low * h * 0.6, 0.02 + rng() * 0.045];
    const c = k([0.72, 0.69, 0.6], 0.6 + rng() * 0.5);
    shells.push(placed(sheet(6, 1, (_, v) => k(c, 0.75 + 0.35 * v), (u, v) => [Math.sin(u * Math.PI * 2) * r * (1 - v * 0.55), v * r * 1.1, Math.cos(u * Math.PI * 2) * r * (1 - v * 0.55)]), x, y, 0.0, 0, Math.PI / 2));
  }
  return build({ cloth: strips, bone: shells }, [], { low: 0.6, reach: 0.8 });
};

const BANKS: readonly (readonly [Rgb, Rgb])[] = [[[0.6, 0.66, 0.76], [0.84, 0.88, 0.94]], [[0.42, 0.34, 0.25], [0.62, 0.52, 0.38]], [[0.13, 0.12, 0.14], [0.27, 0.25, 0.28]]];

/** What the wind has banked against a wall: `v` 0 snow, 1 sand, 2 ash. High at its back, scooped and rippled down to nothing before it. */
const bank: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const [under, over] = BANKS[p.set?.v ?? 0] ?? BANKS[0]!;
  const seed = p.seed % 97;
  const crest = (x: number): number => (1 - Math.abs(x) ** 3.2) * (0.62 + 0.24 * Math.sin(x * 3.1 + seed) + 0.14 * Math.sin(x * 8.3 + seed * 1.7));
  const lie = sheet(26, 12, (u, v) => k(mix(under, over, Math.min(1, 0.25 + 0.9 * (1 - v) * crest((u - 0.5) * 2))), 0.94 + 0.09 * Math.sin(v * 24 + Math.sin(u * 9 + seed) * 2)), (u, v) => {
    const x = (u - 0.5) * 2;
    const out = 1 - v; // (its foot first)
    const reach = d * 2 * (0.7 + 0.3 * crest(x));
    const y = h * crest(x) * (1 - out) ** 1.7 + 0.018 * Math.sin(out * 21 + x * 5) * (1 - out) * out * 4;
    return [x * w, Math.max(-0.06, y - 0.05 * out ** 6), -d + out * reach];
  });
  return build({ rock: [lie] }, [], { low: 1 });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_ivy: ivy,
  sc_weed: weed,
  sc_bank: bank,
};
