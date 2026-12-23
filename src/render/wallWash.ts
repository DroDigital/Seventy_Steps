/**
 * A stain worked into a wall (2026-12-14, asked: nitre, damp and soot had been laid on the dungeons' walls as flat cut-outs of one colour,
 * jagged discs that glowed of themselves and read as cheap plaster over the brick). A builder makes a wash as a flat patch on its wall's
 * face, in the wall's own frame, turns it into the room and merges it with its others as it does anything it builds. The patch is never
 * drawn: it carries what the stain is (its size, its colour, how it lies: `aWash`), `stainsOf` reads that back where the patch has come to
 * lie, and the wall's own faces are coloured by it (2026-12-22, render/wallStain.ts): the brick, its joints and its grime run on through
 * it, and there is no sheet to hang over an opening or to fight what else is near the wall. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from './palette';

const SEGS = 8; // a patch's outline: enough to be fitted to its wall by

const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Keep a flat decoration on its stretch of masonry before turning it into the room: move the whole patch just enough to fit, narrowing
 * only patches wider than the wall. Measure the actual outline so irregular blots and groups of drips keep their shapes at a corner.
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

/** A stain where it lies: its middle, the way its wall looks and the way its own breadth runs along it (x, z), its half-sizes and how it stains. */
export interface Stain {
  x: number;
  y: number;
  z: number;
  out: readonly [number, number];
  along: readonly [number, number];
  rx: number;
  ry: number;
  phase: readonly [number, number, number];
  stain: Rgb;
  look: WashLook;
}

/** What a seed makes of a stain's edge and mottle. */
export const washPhase = (seed: number): [number, number, number] => [0, 1, 2].map((i) => rnd(seed, i + 7) * Math.PI * 2) as [number, number, number];

/** How far a stain colours its wall (0..1) at `ux` of its half-breadth along it and `uy` of its half-height over its middle: 0 past its ragged edge. */
export function stainAt(f: Pick<Stain, 'phase' | 'look'>, ux: number, uy: number): number {
  const { strength, foot = 0, rough = 0.5 } = f.look;
  const rho = Math.hypot(ux, uy);
  if (rho >= 0.999) return 0;
  const a = Math.atan2(uy, ux);
  const edge = 0.62 + 0.38 * (1 - rough) + rough * 0.19 * (Math.sin(a * 2 + f.phase[0]) + 0.6 * Math.sin(a * 3 + f.phase[1]) + 0.4 * Math.sin(a * 5 + f.phase[2]));
  const t = Math.min(1, Math.max(0, (edge - rho) / Math.max(0.05, edge * 0.7))); // 0 past its ragged edge, 1 well within it
  const soft = t * t * (3 - 2 * t);
  const mottle = 0.72 + 0.28 * Math.sin(ux * 7.1 + f.phase[1] + uy * 4.3) * Math.sin(uy * 5.7 + f.phase[2]);
  const low = 1 - foot * 0.5 * (uy + 1) + foot * 0.5; // heavier toward its foot
  return Math.min(1, strength * soft * mottle * low);
}

/** A wash `rx` wide and `ry` high (half-sizes) about (x, y), on the plane z, facing +z as a CircleGeometry does; `stain` its colour. */
export function wash(rx: number, ry: number, x: number, y: number, z: number, stain: Rgb, seed: number, look: WashLook): THREE.BufferGeometry {
  const pos = [x, y, z];
  for (let s = 0; s < SEGS; s++) pos.push(x + Math.cos((s / SEGS) * Math.PI * 2) * rx, y + Math.sin((s / SEGS) * Math.PI * 2) * ry, z);
  const n = pos.length / 3;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, 1]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [...stain]).flat(), 3));
  const kept = new Float32Array(n * 4); // its middle carries its phases and strength, the first point of its rim how it lies
  kept.set([...washPhase(seed), look.strength, look.foot ?? 0, look.rough ?? 0.5]);
  g.setAttribute('aWash', new THREE.BufferAttribute(kept, 4));
  g.setIndex(Array.from({ length: SEGS }, (_, s) => [0, 1 + s, 1 + ((s + 1) % SEGS)]).flat());
  return g;
}

/** The same, facing -z as `wallBlot` does (render/lore/lairsAParts.ts): its middle at (x, y) of a wall frame's face at z. */
export const wallWash = (rx: number, ry: number, x: number, y: number, z: number, stain: Rgb, seed: number, look: WashLook): THREE.BufferGeometry =>
  wash(rx, ry, -x, y, -z, stain, seed, look).rotateY(Math.PI);

/** Whether a geometry is a wash, or several merged. */
export const isWash = (g: THREE.BufferGeometry): boolean => !!g.getAttribute('aWash');

/** The stains a geometry of washes holds, where they have come to lie. */
export function stainsOf(g: THREE.BufferGeometry): Stain[] {
  const [p, n, c, k] = ['position', 'normal', 'color', 'aWash'].map((a) => g.getAttribute(a)) as [THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute];
  const apart = !g.index; // its triangles taken apart: middle, rim, the rim's next, by turns
  const [run, top] = apart ? [SEGS * 3, (SEGS / 4) * 3 + 1] : [SEGS + 1, SEGS / 4 + 1];
  const out: Stain[] = [];
  for (let i = 0; i + run <= p.count; i += run) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [ax, az] = [p.getX(i + 1) - x, p.getZ(i + 1) - z];
    const rx = Math.hypot(ax, az);
    out.push({
      x, y, z, rx, ry: p.getY(i + top) - y, out: [n.getX(i), n.getZ(i)], along: [ax / rx, az / rx],
      phase: [k.getX(i), k.getY(i), k.getZ(i)], stain: [c.getX(i), c.getY(i), c.getZ(i)], look: { strength: k.getW(i), foot: k.getX(i + 1), rough: k.getY(i + 1) },
    });
  }
  return out;
}
