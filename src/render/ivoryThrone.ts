/**
 * Rhan-Tegoth's throne (Phase 18b, 2026-12-22; docs/creature_models/rhan_tegoth.md): "a Cyclopean ivory throne covered with grotesque
 * carvings" (The Horror in the Museum), his own size and in place of the dark stone seat his hall shared with the High Priest's. Four metres
 * wide and five high under a six-metre roof: two steps, a broad low seat worn hollow by something round, a back of nine great tusks
 * bound with bands, a tusk for each arm; and over all of it, in relief, things of too many limbs that climb toward a globe at its crest.
 * Ivory gone yellow, brown in its hollows. Built in the piece's own frame (x along the wall, y up, z out from it: furnitureKit.ts
 * `onWall`). Render only.
 */

import * as THREE from 'three';
import { onWall, type Frame } from './furnitureKit';
import { tint } from './meshKit';
import type { Rgb } from './palette';

type P3 = readonly [number, number, number];

const IVORY: Rgb = [1.0, 0.86, 0.58];
const WORN: Rgb = [1.0, 0.92, 0.7]; // where something heavy has rubbed it
const HOLLOW: Rgb = [0.4, 0.29, 0.17]; // the brown of its cuts and its undersides
const FOOT = 0.55; // how much of its colour the lowest of it keeps
const GOLDEN = 2.39996; // the turn between one carving and the next, so that no two lie alike

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A block with its upper edges cut away, its foot at `y`: a step, the seat. */
function block(w: number, h: number, d: number, y: number, z: number, cut: number, c: Rgb): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 1, 2, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getY(i)) < 1e-6) p.setY(i, h / 2 - cut);
    else if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * (1 - (2 * cut) / w), p.getY(i), p.getZ(i) > 0 ? p.getZ(i) - cut : p.getZ(i));
  }
  g.computeVertexNormals();
  return tint(g.translate(0, y + h / 2, z), c);
}

/** A tusk or a limb: a round of `sides` drawn along a line of points, its thickness given at each, its end closed to a point. */
function horn(line: readonly P3[], thick: readonly number[], sides: number, c: Rgb, end: Rgb = c): THREE.BufferGeometry {
  const at = line.map((p) => new THREE.Vector3(...p));
  const [pos, col, idx]: [number[], number[], number[]] = [[], [], []];
  const side = new THREE.Vector3(0, 0, 1);
  at.forEach((p, i) => {
    const way = at[Math.min(i + 1, at.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize();
    const u = side.clone().addScaledVector(way, -side.dot(way)).normalize();
    const v = way.clone().cross(u);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const q = p.clone().addScaledVector(u, Math.cos(a) * thick[i]).addScaledVector(v, Math.sin(a) * thick[i]);
      pos.push(q.x, q.y, q.z);
      col.push(...mix(c, end, i / (at.length - 1)));
      if (i + 1 < at.length) {
        const [a0, a1] = [i * sides + k, i * sides + ((k + 1) % sides)];
        idx.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A lump of the carving, squashed toward what it is cut on. (Round: what has a light of its own shows every flat of a coarse one, tests/growths.test.ts.) */
const lump = (x: number, y: number, z: number, rx: number, ry: number, rz: number, turn: number, c: Rgb): THREE.BufferGeometry =>
  tint(new THREE.IcosahedronGeometry(1, 1).scale(rx, ry, rz).rotateZ(turn).translate(x, y, z), c);

/** Something of too many limbs in relief, climbing the way `turn` points, its limbs each bent another way and ending in a hook. */
function crawler(out: THREE.BufferGeometry[], x: number, y: number, z: number, size: number, turn: number, limbs: number, seed: number): void {
  const [ux, uy] = [-Math.sin(turn), Math.cos(turn)];
  const place = (a: number, b: number, d: number): P3 => [x + size * (a * uy + b * ux), y + size * (b * uy - a * ux), z + size * d];
  out.push(lump(x, y, z + 0.05 * size, 0.2 * size, 0.34 * size, 0.13 * size, turn, IVORY));
  const [hx, hy, hz] = place(0.05 * Math.sin(seed), 0.42, 0.07);
  out.push(lump(hx, hy, hz, 0.13 * size, 0.13 * size, 0.12 * size, turn, WORN));
  for (let k = 0; k < limbs; k++) {
    const o = k % 2 ? 1 : -1;
    const along = 0.24 - (0.52 * Math.floor(k / 2)) / Math.max(1, Math.ceil(limbs / 2) - 1);
    const bend = 0.16 * Math.sin(seed + 2.1 * k);
    const reach = 0.52 + 0.14 * Math.sin(1.7 * seed + 3.3 * k);
    const line = [place(o * 0.12, along, 0.03), place(o * 0.36, along + 0.16 + bend, 0.1), place(o * reach, along + 0.02 + 1.4 * bend, 0.05), place(o * (reach + 0.02), along - 0.16 + bend, 0.02)];
    out.push(horn(line, [0.075, 0.06, 0.045, 0.012].map((t) => t * size), 4, IVORY, mix(IVORY, HOLLOW, 0.45)));
  }
}

/** The tusks of the back, from its middle out: how far aside each stands at its foot, how high it goes and how far over it leans. */
const TUSKS = [[0, 4.52, 0], [0.38, 4.42, 0.16], [0.76, 4.16, 0.36], [1.13, 3.74, 0.6], [1.47, 3.16, 0.78]] as const;

/** The whole of it in its own frame. */
export function ivoryThrone(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const worn = mix(IVORY, HOLLOW, 0.25);
  out.push(block(4.1, 0.28, 1.6, 0, 0.8, 0.05, worn), block(3.5, 0.28, 1.34, 0.28, 0.67, 0.05, IVORY));
  out.push(block(3.0, 0.52, 1.08, 0.56, 0.54, 0.09, mix(IVORY, HOLLOW, 0.12)));
  out.push(tint(new THREE.SphereGeometry(1, 12, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.12, 0.07, 0.42).translate(0, 1.06, 0.56), WORN)); // the seat, polished
  out.push(block(2.9, 3.0, 0.2, 0.9, 0.1, 0.05, mix(HOLLOW, IVORY, 0.12))); // the dark behind the tusks
  for (const [x, high, lean] of TUSKS) {
    for (const o of x ? [-1, 1] : [1]) {
      const line = [0, 0.3, 0.62, 0.86, 1].map((t): P3 => [o * (x + lean * t * t), 0.86 + (high - 0.86) * t, 0.3 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 0.05 * t]);
      out.push(horn(line, [0.21, 0.205, 0.17, 0.1, 0.015], 7, IVORY, mix(IVORY, WORN, 0.6)));
    }
  }
  for (const [y, half] of [[1.42, 1.62], [2.62, 1.74]] as const) { // the bands that bind them
    const line = [-1, -0.5, 0, 0.5, 1].map((t): P3 => [t * half, y + 0.1 * (1 - t * t), 0.42 + 0.1 * (1 - t * t)]);
    out.push(horn(line, [0.1, 0.12, 0.13, 0.12, 0.1], 6, mix(IVORY, HOLLOW, 0.3)));
  }
  for (const o of [-1, 1]) { // the arms: a tusk that comes down off the back and curls at its end, on a post of heads one over another
    const arm: P3[] = [[o * 1.5, 1.75, 0.3], [o * 1.62, 1.62, 0.72], [o * 1.64, 1.5, 1.12], [o * 1.6, 1.62, 1.4], [o * 1.52, 1.86, 1.44], [o * 1.5, 1.98, 1.3]];
    out.push(horn(arm, [0.19, 0.21, 0.19, 0.14, 0.08, 0.015], 7, IVORY, WORN));
    for (let k = 0; k < 3; k++) {
      const [x, y] = [o * 1.62, 0.72 + 0.27 * k];
      out.push(lump(x, y, 1.0, 0.23 - 0.02 * k, 0.17, 0.24, 0.5 * k, mix(IVORY, HOLLOW, 0.1 * k)));
      for (const e of [-1, 1]) out.push(lump(x + e * 0.09, y + 0.03, 1.21, 0.045, 0.06, 0.04, 0, HOLLOW));
    }
  }
  const crest = [0, 4.62, 0.34] as const; // the globe at the top, its six limbs down over the tusks
  out.push(tint(new THREE.IcosahedronGeometry(0.42, 1).scale(1, 0.95, 0.72).translate(...crest), WORN));
  out.push(lump(0, 4.8, 0.62, 0.2, 0.19, 0.17, 0, IVORY));
  for (const [ex, ey] of [[-0.09, 4.79], [0.09, 4.79], [0, 4.9]]) out.push(lump(ex, ey, 0.77, 0.035, 0.035, 0.03, 0, HOLLOW));
  out.push(horn([[0, 4.72, 0.76], [0.01, 4.62, 0.87], [0.03, 4.5, 0.86]], [0.05, 0.045, 0.03], 5, IVORY));
  for (let k = 0; k < 6; k++) {
    const [o, i] = [k % 2 ? 1 : -1, Math.floor(k / 2)];
    const [w, d] = [0.72 + 0.3 * i, 4.3 - 0.5 * i];
    out.push(horn([[o * 0.3, 4.66 - 0.1 * i, 0.4], [o * w, 4.92 - 0.3 * i, 0.52], [o * (w + 0.12), d + 0.12, 0.5], [o * (w - 0.02), d - 0.22, 0.46]], [0.1, 0.075, 0.055, 0.012], 5, WORN, IVORY));
  }
  let n = 0; // the climbers: over the back in three uneven rows, along the seat's front and the steps'
  for (const [x, y, size] of [[-1.12, 1.98, 0.74], [-0.38, 2.12, 0.86], [0.46, 1.94, 0.8], [1.16, 2.1, 0.7], [-0.82, 3.06, 0.78], [0.04, 3.2, 0.92], [0.86, 3.12, 0.74], [-0.34, 3.98, 0.6], [0.4, 3.9, 0.56]]) {
    crawler(out, x, y, 0.5 + 0.06 * (1 - Math.abs(x) / 1.6) - 0.19 * Math.max(0, y - 3.2), size, 0.55 * Math.sin(GOLDEN * ++n) - 0.2 * x, 6 + (n % 3), GOLDEN * n); // (the highest set back with the tusks, which bow toward the wall up there: 2026-12-24, one had hung a hand's breadth before them)
  }
  for (const [x, y, z, size] of [[-1.02, 0.82, 1.08, 0.5], [-0.34, 0.8, 1.08, 0.56], [0.38, 0.83, 1.08, 0.52], [1.04, 0.8, 1.08, 0.48]]) crawler(out, x, y, z, size, Math.PI / 2 + 0.35 * Math.sin(GOLDEN * ++n), 8, GOLDEN * n);
  return out.map(shaded);
}

/** Darker toward its foot and toward the wall, as dust and grease and the want of light have made it. */
function shaded(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < p.count; i++) {
    const low = Math.min(1, Math.max(0, p.getY(i) / 1.5));
    const back = Math.min(1, Math.max(0, (p.getZ(i) - 0.12) / 0.34));
    const k = (FOOT + (1 - FOOT) * low) * (0.5 + 0.5 * back);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * (0.94 + 0.06 * back), c.getZ(i) * k * (0.86 + 0.14 * back));
  }
  return g;
}

/** The throne stood in the middle of a hall's far wall. */
export const ivoryThroneOn = (f: Frame): THREE.BufferGeometry[] => ivoryThrone().map((g) => onWall(f, g, 0, 0));
