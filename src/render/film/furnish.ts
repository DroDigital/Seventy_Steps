/**
 * The furniture of the films' rooms (2026-12-25): a green-shaded lamp, a reading table, a long bench, an iron bed with someone's shape
 * under its blanket, a longcase clock, an open book, the investigator's lamp. Laid into a kit (setKit.ts), or made as things that move.
 * Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { tint } from '../meshKit';
import { readerChair } from '../npcFurniture';
import type { Rgb } from '../palette';
import { drawnOn, type Drawn } from './paper';
import { printed } from './print';
import { pillow, type Lain } from './pillow';
import { placed, sheet, slab, type Kit, type Place } from './setKit';

export const WALNUT: Rgb = [0.4, 0.25, 0.15];
export const OAK: Rgb = [0.52, 0.36, 0.21];
export const BRASS: Rgb = [0.8, 0.6, 0.3];
/** ...and brass that nobody has polished for forty years. */
export const DULL_BRASS: Rgb = [0.3, 0.215, 0.11];
export const IRON: Rgb = [0.3, 0.3, 0.33];
export const LINEN: Rgb = [0.82, 0.8, 0.76];

type P = readonly [number, number];
export const turned = (points: readonly P[], c: Rgb, n = 36): THREE.BufferGeometry => tint(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n), c);
export const rod = (a: readonly [number, number, number], b: readonly [number, number, number], r: number, c: Rgb, n = 14): THREE.BufferGeometry => {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const way = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return tint(g.translate(...from.add(to).multiplyScalar(0.5).toArray()), c);
};

/** A long table of polished oak on turned legs, `w` by `d`, 0.76 m high. */
export function readingTable(kit: Kit, p: Place, w = 3, d = 1.2, c: Rgb = WALNUT): void {
  const leg = (x: number, z: number): THREE.BufferGeometry => turned([[0, 0], [0.035, 0], [0.05, 0.05], [0.03, 0.09], [0.045, 0.2], [0.052, 0.4], [0.034, 0.55], [0.055, 0.58], [0.055, 0.7], [0, 0.7]], c, 10).translate(x, 0, z);
  kit.put('polish', p, slab(-w / 2, w / 2, 0.72, 0.765, -d / 2, d / 2, c), slab(-w / 2 + 0.06, w / 2 - 0.06, 0.62, 0.72, -d / 2 + 0.06, d / 2 - 0.06, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => leg(sx * (w / 2 - 0.12), sz * (d / 2 - 0.12)))));
}

/** A chair of the reading room's, facing +z. */
export const chair = (kit: Kit, p: Place): void => kit.put('leather', p, readerChair(false));

/** The bench of the reading room: a long seat under a buttoned cushion, a scroll at either end, along x, its seat 0.5 m up. */
export function bench(kit: Kit): void {
  const c = WALNUT;
  const w = 2.3;
  kit.lay('polish', slab(-w / 2, w / 2, 0.3, 0.38, -0.34, 0.34, c), slab(-w / 2 + 0.03, w / 2 - 0.03, 0.24, 0.3, -0.31, 0.31, [0.32, 0.2, 0.12]));
  for (const s of [-1, 1]) {
    for (const z of [-0.27, 0.27]) kit.lay('polish', turned([[0, 0], [0.03, 0], [0.045, 0.04], [0.025, 0.08], [0.04, 0.17], [0.05, 0.25], [0, 0.25]], c, 10).translate(s * (w / 2 - 0.09), 0, z));
    kit.lay('polish', tint(new THREE.CylinderGeometry(0.085, 0.085, 0.68, 28).rotateX(Math.PI / 2).translate(s * (w / 2 + 0.02), 0.6, 0), c), slab(s * w / 2 - 0.035, s * w / 2 + 0.035, 0.36, 0.6, -0.33, 0.33, c));
    for (const z of [-0.345, 0.345]) kit.lay('metal', tint(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 28).rotateX(Math.PI / 2).translate(s * (w / 2 + 0.02), 0.6, z), BRASS));
  }
  const pad = sheet(46, 14, (u, v) => {
    const [x, z] = [(u - 0.5) * (w - 0.12), (0.5 - v) * 0.66];
    const edge = Math.min(1, Math.min(u, 1 - u) * 26, Math.min(v, 1 - v) * 9);
    const tuft = Math.cos(x * 9.4) * Math.cos(z * 14);
    return [x, 0.375 + 0.12 * Math.sqrt(edge) - 0.014 * Math.max(0, tuft) ** 4 * edge, z];
  }, [0.27, 0.12, 0.09]);
  kit.lay('leather', pad);
}

/** A pillow's linen. */
export const TICKING: Rgb = [0.9, 0.88, 0.84];
/** A mattress, metres: half its breadth and half its length, how high it lies, and how round its edges are. The ward's blankets were laid over this one (tools/film/cloth/blanket.js): a sharper edge comes out
 *  through them. */
export const MATTRESS = { wide: 0.44, long: 0.96, low: 0.4, top: 0.56, round: 0.05 } as const;
/** An iron bed along z, its head at -z: rails, a mattress and a pillow, in which a `head` lies, or nobody's (null); 'bare': without one. The top of the mattress is 0.56 m up. `seed`: whose folds; `near`: whether a
 *  lens goes up to it. */
export function ironBed(kit: Kit, p: Place, head: Lain | null | 'bare' = null, seed = 0, near = false, c: Rgb = [0.72, 0.72, 0.7]): void {
  const parts: THREE.BufferGeometry[] = [];
  const [w, l] = [0.46, 1.0];
  for (const [z, h] of [[-l, 1.18], [l, 0.86]] as const) {
    for (const s of [-1, 1]) parts.push(rod([s * w, 0, z], [s * w, h, z], 0.02, c), tint(new THREE.SphereGeometry(0.034, 24, 16).translate(s * w, h + 0.02, z), BRASS));
    parts.push(rod([-w, h - 0.06, z], [w, h - 0.06, z], 0.015, c), rod([-w, 0.42, z], [w, 0.42, z], 0.015, c));
    for (let i = 1; i < 6; i++) parts.push(rod([-w + (2 * w * i) / 6, 0.42, z], [-w + (2 * w * i) / 6, h - 0.06, z], 0.008, c, 12));
  }
  for (const s of [-1, 1]) parts.push(rod([s * w, 0.4, -l], [s * w, 0.4, l], 0.018, c));
  kit.put('metal', p, ...parts);
  const { wide, long, low, top, round } = MATTRESS;
  kit.put('cloth', p, slab(-wide, wide, low, top, -long, long, LINEN, round));
  if (head !== 'bare') kit.put('cloth', p, pillow(head, seed, TICKING, near));
}

/** A cabinet to stand by a bed, 0.76 m high, facing +z: a drawer over a door, each with its knob, and a tumbler and an enamel cup on it. */
export function bedside(kit: Kit, p: Place, c: Rgb): void {
  const d: Rgb = [c[0] * 0.82, c[1] * 0.82, c[2] * 0.82];
  kit.put('lacquer', p,
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => slab(sx * 0.175 - 0.018, sx * 0.175 + 0.018, 0, 0.12, sz * 0.165 - 0.018, sz * 0.165 + 0.018, d))),
    slab(-0.2, 0.2, 0.1, 0.72, -0.19, 0.17, c), slab(-0.225, 0.225, 0.72, 0.752, -0.205, 0.205, c),
    slab(-0.17, 0.17, 0.56, 0.69, 0.168, 0.186, c), slab(-0.17, 0.17, 0.14, 0.53, 0.168, 0.182, c), slab(-0.125, 0.125, 0.185, 0.485, 0.18, 0.19, d));
  kit.put('metal', p, tint(new THREE.SphereGeometry(0.014, 24, 16).translate(0, 0.625, 0.2), BRASS), tint(new THREE.SphereGeometry(0.012, 24, 16).translate(0.14, 0.36, 0.196), BRASS));
  kit.put('glass', p, turned([[0, 0.753], [0.03, 0.753], [0.036, 0.85], [0.034, 0.85], [0.028, 0.758], [0, 0.758]], [0.75, 0.8, 0.82], 16));
  kit.put('glazed', p, turned([[0, 0.753], [0.036, 0.753], [0.041, 0.83], [0.038, 0.83], [0.034, 0.76], [0, 0.76]], [0.85, 0.86, 0.84], 16).translate(-0.1, 0, 0.05));
}

/** How a blanket would lie over anybody in such a bed, from their chin (or `lower` by so many metres) to the bed's foot, their shape under it: a place for each `u` across it and `v` up it. `size`: how much of
 *  the bed they fill (a child less). How it does lie on each of them is worked out ahead of time (blanket.ts); this is for where that has not come. */
export function overBed(size: number, seed: number, lower = 0): (u: number, v: number) => readonly [number, number, number] {
  const rng = createRng(seed);
  const [lean, wrinkle] = [(rng() - 0.5) * 0.06, 4 + rng() * 3];
  const from = -0.55;
  const long = size * 1.46; // metres of them under it
  /** How high they come over the mattress, `down` metres from the chin: the shoulders, the breast, the legs, the feet. */
  const height = (down: number): number => {
    const k = down / long;
    const legs = 0.39 - 0.15 * Math.min(1, Math.max(0, (k - 0.22) / 0.42));
    const feet = 0.13 * Math.exp(-(((k - 0.965) / 0.045) ** 2));
    return (legs + feet) * (0.45 + 0.55 * size) * (k < 1 ? 1 : Math.exp(-(((k - 1) / 0.05) ** 2))) * Math.min(1, 0.4 + down * 1.9); // (low under the chin, so that a face is seen)
  };
  const [half, turn, hang] = [0.505, 0.05, 0.25]; // it lies to the mattress's edge, goes over it in a bend, and hangs
  const reach = half - turn + (turn * Math.PI) / 2 + hang;
  return (u, v) => {
    const along = Math.abs(u - 0.5) * 2 * reach;
    const round = Math.min(Math.PI / 2, Math.max(0, along - half + turn) / turn);
    const x = Math.sign(u - 0.5) * (along < half - turn ? along : half - turn + turn * Math.sin(round));
    const falls = turn * (1 - Math.cos(round)) + Math.max(0, along - (reach - hang));
    const s = x / 0.47;
    const down = lower + (1 - v) * (0.98 - from - lower);
    const k = down / long;
    const parted = k > 0.5 && k < 1.02 ? 1 - 0.22 * Math.exp(-((s / 0.11) ** 2)) : 1; // between the legs
    const broad = (0.8 - 0.2 * Math.min(1, k)) * (0.6 + 0.4 * size);
    const hump = Math.exp(-(Math.abs((s - lean) / broad) ** 5)) * height(down) * parted;
    const fold = 0.012 * Math.sin(s * wrinkle + down * 8 + seed) * Math.min(1, down * 4) + 0.008 * Math.sin(down * 19 + s * 3 + seed * 2);
    const drop = Math.min(1, falls / 0.08);
    const swing = 0.012 * drop * (1 + Math.sin(down * 11 + seed * 1.3 + Math.sin(down * 5 + s))) * Math.min(1, falls / 0.2); // (its hanging side in long folds)
    return [x + Math.sign(x) * swing, 0.58 + hump + fold * (1 - drop) + Math.abs(fold) * 0.4 - falls * (1 - 0.06 * Math.sin(down * 4 + seed)), from + down];
  };
}

/** How high an open book's pages lie, from its spine (0) to their edge (1); and how long they are, of what both together are across. */
export const pagesRise = (x: number): number => 0.016 + 0.034 * Math.sin(Math.min(1, x * 1.7) * Math.PI) ** 0.8 * (1 - x * 0.55) + 0.006 * (1 - x);
export const PAGES_LONG = 0.68;

/** A book lying open, its spine along z, `w` metres across both pages: its leaves in their two heaps, and the pages it is open at (`pages` draws them), which it gives. */
export function openBook(kit: Kit, p: Place, w = 0.5, pages: (ctx: CanvasRenderingContext2D) => void = printed): Drawn {
  const rise = pagesRise;
  const long = w * PAGES_LONG;
  kit.put('leather', p, slab(-w / 2 - 0.012, w / 2 + 0.012, 0, 0.007, -w * 0.355, w * 0.355, [0.22, 0.1, 0.08]));
  const leaves: Rgb = [0.74, 0.66, 0.5];
  const dark: Rgb = [0.56, 0.47, 0.33];
  for (const s of [-1, 1]) { // the edges of the leaves under them, a line for every few
    const edge = (at: (u: number) => [number, number, number]): THREE.BufferGeometry => sheet(20, 10, (u, v) => {
      const [x, y, z] = at(u);
      return [x, 0.007 + (y - 0.0075) * v, z];
    }, (_, v) => (Math.round(v * 10) % 2 ? leaves : dark));
    const side = (z: number) => (u: number): [number, number, number] => [s * u * (w / 2), rise(u), z];
    kit.put('paper', p, s > 0 ? edge(side(long / 2)) : edge((u) => side(long / 2)(1 - u)), s > 0 ? edge((u) => side(-long / 2)(1 - u)) : edge(side(-long / 2)), edge((u) => [s * (w / 2), rise(1), s * (0.5 - u) * long]));
  }
  const page = sheet(48, 2, (u, v) => {
    const x = Math.abs(u - 0.5) * 2;
    return [(u - 0.5) * w, rise(x) + 0.0006, (0.5 - v) * long];
  }, [1, 1, 1]);
  const print = drawnOn(placed(page, p), 2048, 2048 * PAGES_LONG, w);
  pages(print.ctx);
  print.changed();
  kit.root.add(print.mesh);
  return print;
}

/** A felt hat lying where it was put down. */
export function feltHat(kit: Kit, p: Place, c: Rgb = [0.34, 0.25, 0.17]): void {
  kit.put('leather', { scale: [1.16, 1, 0.98], ...p }, turned([[0.092, 0.004], [0.13, 0], [0.165, 0.008], [0.168, 0.014], [0.13, 0.008], [0.093, 0.014]], c, 28), turned([[0.094, 0.01], [0.092, 0.06], [0.086, 0.1], [0.07, 0.122], [0.035, 0.118], [0, 0.104]], c, 28), turned([[0.0955, 0.012], [0.0945, 0.04]], [0.14, 0.09, 0.07], 28));
}
