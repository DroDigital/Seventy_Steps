/**
 * A stain worked into a wall (2026-12-14, asked: nitre, damp and soot had been laid on the dungeons' walls as flat cut-outs of one colour,
 * jagged discs that glowed of themselves and read as cheap plaster over the brick). A wash is a fan of rings over the wall's own face,
 * drawn in the wall's texture (the `trim` group: the kit's wall texture, the same world-run UVs, drawn nearer at a depth tie): each
 * point carries how far it is stained, `aWash`, and at its rim none, so its edge is never seen; the brick, its joints and its grime run
 * on through it. `settleWash` gives it its colours once the room's stone is known (render/roomOwn.ts): the stone itself at the rim,
 * mixed toward the stain within. Its outline is ragged in the weight, not in the geometry. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from './palette';

const RINGS = 7;
const SEGS = 28;

const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Keep a flat decoration on its stretch of masonry before turning it into the room.
 * Even a wash's unstained rim draws opaque brick. Move the whole patch just enough
 * to fit, narrowing only patches wider than the wall. Measure the actual outline
 * so irregular blots and groups of drips keep their shapes at a corner.
 */
export function fitWallPatch(g: THREE.BufferGeometry, start: number, end: number): THREE.BufferGeometry {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const width = max.x - min.x;
  const span = end - start;
  if (width > span) g.scale(span / width, 1, 1);
  // Three updates the bounding box in place when scaling.
  const shift = min.x < start ? start - min.x : Math.min(0, end - max.x);
  return shift ? g.translate(shift, 0, 0) : g;
}

export interface WashLook {
  /** How far toward the stain its heart is taken (0..1). */
  strength: number;
  /** How much heavier it lies at its foot than at its head (0: even; nitre and damp gather low, soot high). */
  foot?: number;
  /** How ragged its edge is (0..1). */
  rough?: number;
}

/**
 * A wash `rx` wide and `ry` high (half-sizes) about (x, y), on the plane z, facing +z as a CircleGeometry does; `stain` its colour.
 * Its colour is held as the stain until `settleWash` mixes it with the stone.
 */
export function wash(rx: number, ry: number, x: number, y: number, z: number, stain: Rgb, seed: number, look: WashLook): THREE.BufferGeometry {
  const { strength, foot = 0, rough = 0.5 } = look;
  const phase = [0, 1, 2].map((i) => rnd(seed, i + 7) * Math.PI * 2);
  const edgeAt = (a: number): number => 0.62 + 0.38 * (1 - rough) + rough * 0.19 * (Math.sin(a * 2 + phase[0]!) + 0.6 * Math.sin(a * 3 + phase[1]!) + 0.4 * Math.sin(a * 5 + phase[2]!));
  const pos: number[] = [];
  const weight: number[] = [];
  const point = (rho: number, a: number): void => {
    const [ux, uy] = [Math.cos(a) * rho, Math.sin(a) * rho];
    pos.push(x + ux * rx, y + uy * ry, z);
    const edge = edgeAt(a);
    const t = Math.min(1, Math.max(0, (edge - rho) / Math.max(0.05, edge * 0.7))); // 0 past its ragged edge, 1 well within it
    const soft = t * t * (3 - 2 * t);
    const mottle = 0.72 + 0.28 * Math.sin(ux * 7.1 + phase[1]! + uy * 4.3) * Math.sin(uy * 5.7 + phase[2]!);
    const low = 1 - foot * 0.5 * (uy + 1) + foot * 0.5; // heavier toward its foot
    weight.push(rho >= 0.999 ? 0 : Math.min(1, strength * soft * mottle * low));
  };
  point(0, 0);
  for (let r = 1; r <= RINGS; r++) for (let s = 0; s < SEGS; s++) point(r / RINGS, (s / SEGS) * Math.PI * 2);
  const index: number[] = [];
  for (let s = 0; s < SEGS; s++) index.push(0, 1 + s, 1 + ((s + 1) % SEGS));
  for (let r = 1; r < RINGS; r++) {
    const [a0, b0] = [1 + (r - 1) * SEGS, 1 + r * SEGS];
    for (let s = 0; s < SEGS; s++) {
      const s1 = (s + 1) % SEGS;
      index.push(a0 + s, b0 + s, b0 + s1, a0 + s, b0 + s1, a0 + s1);
    }
  }
  const n = pos.length / 3;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, 1]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [...stain]).flat(), 3));
  g.setAttribute('aWash', new THREE.Float32BufferAttribute(weight, 1));
  g.setIndex(index);
  return g;
}

/** The same, facing -z as `wallBlot` does (render/lore/lairsAParts.ts): its middle at (x, y) of a wall frame's face at z. */
export const wallWash = (rx: number, ry: number, x: number, y: number, z: number, stain: Rgb, seed: number, look: WashLook): THREE.BufferGeometry =>
  wash(rx, ry, -x, y, -z, stain, seed, look).rotateY(Math.PI);

/** Whether a geometry is a wash not yet settled. */
export const isWash = (g: THREE.BufferGeometry): boolean => !!g.getAttribute('aWash');

/** Gives a wash its colours over stone `c` (the stone at its rim, the stain within by its weight) and drops its weight. */
export function settleWash(g: THREE.BufferGeometry, c: Rgb): THREE.BufferGeometry {
  const w = g.getAttribute('aWash');
  const col = g.getAttribute('color');
  if (!w || !col) return g;
  for (let i = 0; i < w.count; i++) {
    const t = w.getX(i);
    col.setXYZ(i, c[0] + (col.getX(i) - c[0]) * t, c[1] + (col.getY(i) - c[1]) * t, c[2] + (col.getZ(i) - c[2]) * t);
  }
  g.deleteAttribute('aWash');
  return g;
}
