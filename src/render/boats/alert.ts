/**
 * The Alert (H. P. Lovecraft, "The Call of Cthulhu", III), a small steam yacht of the 1900s, in place of the seven boxes she was until
 * 2026-12-23: a clipper bow under a spike bowsprit, a counter stern, a white deckhouse, one raked funnel, two pole masts in their
 * rigging, a boat in davits, her brass guns, and at the wheel aft the investigator. After photographs and a half-model at the Royal
 * Museums Greenwich (G01344, G02099, F8919). An "island trader" of "evil reputation", three weeks out: her white paint is stained,
 * rust runs from her hawse and scuppers, weed hangs along her waterline. Built in code: no asset file. What moves (the wheel, the gun)
 * is a mesh of its own, by name.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALERT } from '../../data/alertTuning';
import { box, tint } from '../meshKit';
import { CASTER } from '../moonShadow';
import { BASE, mixRgb, scaleRgb, type Rgb } from '../palette';
import { createWorldMaterial } from '../worldMaterial';
import { breadth, deck, rail, strake, transom, type HullLines, type Paint } from './hull';
import { boatShell } from './rowboat';
import { lanternCage, lanternGlass, lettering, rope, spar, type Spot } from './spars';

const WHITE = scaleRgb(BASE.bone, 1.4); // (white paint, over the realm's dark)
const PAINT = scaleRgb(mixRgb(BASE.bone, BASE.seaGrey, 0.12), 1.4);
const RUST: Rgb = [0.42, 0.22, 0.13];
const BOTTOM: Rgb = [0.36, 0.13, 0.1]; // red lead
const WEED: Rgb = [0.13, 0.2, 0.12];
const BLACK = scaleRgb(BASE.charcoal, 1.25);
const IRON = scaleRgb(BASE.charcoal, 1.7);
const PLANK: Rgb = [1.02, 1.04, 0.94]; // (over the dark wood of the texture: scrubbed boards)
const TEAK: Rgb = [0.78, 0.66, 0.54];
const SPAR: Rgb = [1.05, 0.96, 0.74];
const BUFF: Rgb = [0.72, 0.53, 0.3];
const BRASS: Rgb = [0.78, 0.58, 0.26];
const HEMP: Rgb = [0.32, 0.27, 0.2];
const CANVAS: Rgb = [0.62, 0.58, 0.48];
const LAMP: Rgb = [1, 0.74, 0.36];
const LETTER: Rgb = [1.7, 1.45, 0.95]; // (gilt, over the black of her counter)

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (t: number): number => t * t * (3 - 2 * t);
/** A steady pseudo-random number for a place, for the stains. */
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Her lines: full amidships, fine and flared forward under the clipper stem, drawn up aft into a counter. */
export const ALERT_LINES: HullLines = {
  from: ALERT.stern,
  to: ALERT.stem,
  beam: (z) => {
    if (z >= 0) return ALERT.beam * (1 - clamp01(z / ALERT.stem) ** 2.3) + 0.05;
    return ALERT.beam * Math.sqrt(1 - 0.86 * clamp01((-z - 1.5) / 8.5) ** 3.2);
  },
  sheer: (z) => 1.5 + (z > 0 ? 0.95 * (z / ALERT.stem) ** 2 : 0.35 * (z / ALERT.stern) ** 2),
  keel: (z) => {
    if (z > 5.6) return -1.15 + 3.5 * (1 - clamp01(1 - (z - 5.6) / (ALERT.stem - 5.6)) ** 1.9);
    if (z < -5.4) return -1.15 + 2.25 * (1 - clamp01(1 - (-5.4 - z) / (-ALERT.stern - 5.4)) ** 2.1);
    return -1.15;
  },
  full: (z) => (z > 0 ? 0.3 + 0.85 * smooth(clamp01(z / 9)) : 0.3 + 0.34 * smooth(clamp01(-z / 9))),
};
const L = ALERT_LINES;
const RAISED = 0.6; // the bulwark over the deck; aft it is the poop's side
const top = (z: number): number => L.sheer(z) + RAISED;
const POOP: HullLines = { ...L, from: ALERT.stern + 0.05, to: ALERT.poop, sheer: top };

/** Stained white: rust running down from the scuppers and the hawse, grime gathering toward the water. */
const topsides: Paint = (z, y) => {
  const cell = Math.round(z / 0.65);
  const run = hash(cell) > 0.62 ? hash(cell + 31) : 0;
  const down = clamp01((L.sheer(z) - y) / 1.5);
  const hawse = Math.exp(-((z - 7.6) ** 2) / 0.25) * 0.9;
  const stained = mixRgb(PAINT, RUST, clamp01(Math.max(run * 0.55, hawse) * (0.35 + 0.65 * down)));
  return scaleRgb(stained, 0.98 - 0.34 * down ** 2 - 0.06 * hash(cell * 3 + Math.round(y * 4)));
};
const bootTop: Paint = (z, y) => mixRgb(WEED, scaleRgb(PAINT, 0.45), clamp01((y - 0.05) / 0.5) * hash(Math.round(z * 1.4) + 7));
const bottom: Paint = (z) => mixRgb(BOTTOM, WEED, 0.55 * hash(Math.round(z * 1.7)));
const planks: Paint = (z, x) => scaleRgb(PLANK, 0.74 + 0.2 * hash(Math.round(x * 6) * 13 + Math.round(z / 3)));

/** Her pieces by what they are made of: painted boards, bare wood, metal. */
interface Stuff { paint: THREE.BufferGeometry[]; wood: THREE.BufferGeometry[]; iron: THREE.BufferGeometry[] }

/** The shell: bottom, boot-top with its weed, topsides strake on strake, a black sheer strake with a gilt line, the bulwarks in and out, the decks. */
function shell({ paint, wood, iron }: Stuff): void {
  const STRAKES = 5;
  const side = (k: number) => (z: number): number => 0.34 + (L.sheer(z) - 0.54) * (k / STRAKES);
  paint.push(...strake(L, L.keel, () => 0.06, bottom, { rows: 3 }), ...strake(L, () => 0.06, () => 0.34, bootTop, { rows: 1, stations: 44 }));
  for (let k = 0; k < STRAKES; k++) paint.push(...strake(L, side(k), side(k + 1), (z, y) => scaleRgb(topsides(z, y), y - side(k)(z) < 0.02 ? 0.74 : 1), { rows: 2, stations: 44 }));
  paint.push(
    ...strake(L, (z) => L.sheer(z) - 0.2, top, (z, y) => scaleRgb(BLACK, y > L.sheer(z) + 0.4 ? 1.1 : 1), { rows: 2 }),
    ...strake({ ...L, from: ALERT.poop }, L.sheer, top, () => scaleRgb(BUFF, 0.8), { rows: 1, inset: 0.09, stations: 24 }),
    transom(L, ALERT.stern, top(ALERT.stern), (_z, y) => (y > L.sheer(ALERT.stern) - 0.2 ? BLACK : scaleRgb(PAINT, 0.8)), true, 8),
  );
  wood.push(deck({ ...L, from: ALERT.poop }, planks, { stations: 26, inset: 0.05 }), deck(POOP, planks, { stations: 10, inset: 0.02 }), ...rail(L, (z) => top(z) + 0.03, 0.11, 0.045, TEAK));
  iron.push(...rail(L, (z) => L.sheer(z) - 0.2, 0.035, 0.035, BRASS, { out: 0.02 }));
  // the poop's front, and a ladder of three steps down to the main deck on either side
  const [front, z0] = [L.sheer(ALERT.poop), ALERT.poop];
  paint.push(box(L.beam(z0) * 2 - 0.1, RAISED, 0.08, 0, front + RAISED / 2, z0, scaleRgb(WHITE, 0.86)));
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) wood.push(box(0.62, 0.05, 0.2, side * 1.45, front + 0.16 + k * 0.17, z0 + 0.52 - k * 0.17, TEAK));
}

/** The deckhouse forward of the funnel, the engine casing abaft it, the hatch, the skylight, the gun's platform, the wheel's pedestal. */
function houses({ paint, wood }: Stuff): void {
  const [y, a, b] = [L.sheer(1.6), -0.5, 3.5];
  const mid = (a + b) / 2;
  paint.push(box(2.5, 1.95, b - a, 0, y + 0.97, mid, scaleRgb(WHITE, 0.94), 0.65));
  wood.push(box(2.62, 0.16, b - a + 0.12, 0, y + 0.1, mid, TEAK), box(3, 0.09, b - a + 0.6, 0, y + 1.99, mid, scaleRgb(PLANK, 1.1), 1), box(3.06, 0.05, b - a + 0.66, 0, y + 1.93, mid, TEAK));
  for (const side of [-1, 1]) {
    for (const z of [0.15, 1.05, 1.95, 2.85]) wood.push(box(0.06, 0.62, 0.66, side * 1.26, y + 1.3, z, TEAK));
    for (const z of [-0.45, 0.6, 1.5, 2.4, 3.45]) paint.push(box(0.05, 1.8, 0.1, side * 1.27, y + 0.98, z, scaleRgb(WHITE, 0.8)));
  }
  for (const x of [-0.72, 0.72]) wood.push(box(0.62, 0.62, 0.06, x, y + 1.3, b + 0.01, TEAK)); // her two forward windows
  wood.push(box(0.78, 1.66, 0.06, 0, y + 0.9, a - 0.02, TEAK));
  paint.push(box(0.5, 0.5, 0.03, 0, y + 1.3, a - 0.06, scaleRgb(BLACK, 0.8))); // the door aft
  const e = L.sheer(-2.2);
  paint.push(box(1.9, 0.85, 2.7, 0, e + 0.42, -2.35, scaleRgb(WHITE, 0.8), 0.65));
  wood.push(box(2.02, 0.07, 2.82, 0, e + 0.87, -2.35, TEAK));
  for (const side of [-1, 1]) {
    wood.push(box(0.72, 0.06, 0.9, side * 0.42, e + 0.98, -3.15, TEAK));
    paint.push(box(0.6, 0.02, 0.78, side * 0.42, e + 1.02, -3.15, scaleRgb(BASE.seaGrey, 0.6)));
  }
  const f = L.sheer(4.35);
  wood.push(box(1.1, 0.3, 1, 0, f + 0.18, 4.25, TEAK), box(1.2, 0.05, 1.1, 0, f + 0.35, 4.25, PLANK));
  const g = L.sheer(ALERT.gun[1]);
  wood.push(tint(new THREE.CylinderGeometry(0.78, 0.84, 0.16, 12).translate(0, g + 0.14, ALERT.gun[1]), TEAK));
  // the wheel's pedestal, and the grating the helmsman stands on
  const w = ALERT.wheel[0];
  wood.push(box(0.34, 0.92, 0.34, 0, w + 0.46, ALERT.wheel[1] + 0.3, TEAK), box(0.44, 0.08, 0.44, 0, w + 0.05, ALERT.wheel[1] + 0.3, scaleRgb(TEAK, 0.8)), box(1.2, 0.05, 1.1, 0, w + 0.015, ALERT.wheel[1] - 0.6, scaleRgb(TEAK, 0.85)));
  for (let k = 0; k < 5; k++) wood.push(box(1.16, 0.02, 0.06, 0, w + 0.05, ALERT.wheel[1] - 1.05 + k * 0.23, scaleRgb(PLANK, 1.05)));
}

const FORE = { z: 5.15, tall: 9.4, rake: -0.35 };
const MAIN = { z: -4.05, tall: 8.6, rake: -0.55 };

/** Masts, bowsprit, davits, the rail's stanchions, funnel, cowls, windlass, anchors: the round and the iron things. */
function sparsAndIron({ wood, iron }: Stuff): void {
  // the bowsprit, its cap, and the gilt trailboards curling under it
  const heel: Spot = [0, L.sheer(8.2) + 0.32, 7.8];
  const tip: Spot = [0, 4.05, 13.6];
  wood.push(spar(heel, tip, 0.17, 0.07, SPAR, 8, 3), spar([0, 3.2, 10.25], [0, 3.27, 10.42], 0.2, 0.2, BLACK, 8));
  for (const side of [-1, 1]) {
    const curl: Spot[] = [[side * 0.5, 1.75, 7.5], [side * 0.3, 2.05, 8.5], [side * 0.14, 2.45, 9.4], [side * 0.08, 2.72, 10.1], [side * 0.05, 2.55, 10.35], [side * 0.04, 2.38, 10.12]];
    for (let i = 0; i + 1 < curl.length; i++) wood.push(spar(curl[i], curl[i + 1], 0.07 - i * 0.008, 0.062 - i * 0.008, BRASS, 5));
  }
  // the masts, each with its cap, its cross-trees and its boom's furled sail laced along it
  for (const m of [FORE, MAIN]) {
    const foot = L.sheer(m.z);
    const head: Spot = [0, foot + m.tall, m.z + m.rake];
    wood.push(spar([0, foot - 0.1, m.z], head, 0.17, 0.08, SPAR, 8, 5), box(1.5, 0.06, 0.09, 0, foot + m.tall * 0.72, m.z + m.rake * 0.72, TEAK));
    iron.push(spar([0, foot, m.z], [0, foot + 0.35, m.z], 0.24, 0.21, IRON, 8), tint(new THREE.SphereGeometry(0.12, 6, 4).translate(...head), BRASS));
  }
  const gaff = L.sheer(FORE.z) + 2.75;
  wood.push(spar([0, gaff, FORE.z - 0.2], [0, gaff + 0.35, FORE.z - 4.3], 0.085, 0.06, SPAR, 6));
  // the funnel: buff, its top black, a brass steam pipe up its after side
  const [f0, f1]: [Spot, Spot] = [[0, L.sheer(-1.6) + 0.8, -1.7], [0, L.sheer(-1.6) + 4.5, -2.35]];
  const part = (t: number): Spot => [0, f0[1] + (f1[1] - f0[1]) * t, f0[2] + (f1[2] - f0[2]) * t];
  iron.push(spar(f0, part(0.78), 0.52, 0.49, scaleRgb(BUFF, 0.92), 14, 4), spar(part(0.78), f1, 0.49, 0.49, BLACK, 14), spar(part(0.985), part(1.012), 0.56, 0.56, BLACK, 14), spar(part(0.76), part(0.785), 0.53, 0.53, BRASS, 14), spar(f0, part(0.05), 0.62, 0.6, IRON, 14));
  iron.push(spar([0, f0[1], -2.45], [0, f1[1] + 0.25, -3.02], 0.06, 0.06, BRASS, 6), tint(new THREE.CylinderGeometry(0.43, 0.43, 0.05, 14).translate(f1[0], f1[1] - 0.12, f1[2]), [0.02, 0.02, 0.02]));
  // two cowl ventilators before it, turned to the wind
  for (const side of [-1, 1]) {
    const y = L.sheer(-0.9);
    const x = side * 1.18;
    iron.push(spar([x, y, -1.05], [x, y + 1.7, -1.05], 0.15, 0.14, scaleRgb(BUFF, 0.85), 8), tint(new THREE.SphereGeometry(0.29, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(Math.PI * 0.5).translate(x, y + 1.82, -1), scaleRgb(BUFF, 0.85)), tint(new THREE.CircleGeometry(0.25, 9).translate(x, y + 1.82, -0.9), [0.3, 0.08, 0.06]));
  }
  // the windlass and its chain, an anchor catted at either bow, bitts, and the stanchions of the poop's rail
  const w = L.sheer(8.15);
  iron.push(spar([-0.5, w + 0.3, 8.1], [0.5, w + 0.3, 8.1], 0.15, 0.15, IRON, 8), box(0.1, 0.5, 0.34, -0.36, w + 0.24, 8.1, IRON), box(0.1, 0.5, 0.34, 0.36, w + 0.24, 8.1, IRON));
  for (const side of [-1, 1]) {
    const x = side * (L.beam(7.6) + 0.12);
    const y = L.sheer(7.6);
    iron.push(spar([x, y + 0.1, 7.6], [x * 1.04, y - 0.95, 7.45], 0.055, 0.05, IRON, 6), spar([x * 1.04, y - 0.95, 7.05], [x * 1.04, y - 0.8, 7.9], 0.06, 0.05, IRON, 5), spar([x - 0.28, y + 0.08, 7.6], [x + 0.28, y + 0.08, 7.6], 0.045, 0.045, IRON, 5));
    for (const z of [-3.6, 4.0]) iron.push(spar([side * (L.beam(z) - 0.32), L.sheer(z), z], [side * (L.beam(z) - 0.32), L.sheer(z) + 0.42, z], 0.09, 0.09, IRON, 6));
  }
  const POSTS = 8;
  const edge = (t: number): Spot => { // round the stern from one break of the poop to the other
    const a = (t - 0.5) * Math.PI;
    const z = ALERT.stern + 0.22 + (ALERT.poop - ALERT.stern - 0.3) * (1 - Math.cos(a)) ;
    return [Math.sign(Math.sin(a)) * Math.min(L.beam(z) - 0.1, Math.abs(Math.sin(a)) * 3.2), top(z), z];
  };
  const posts = Array.from({ length: POSTS + 1 }, (_, i) => edge(i / POSTS));
  posts.forEach(([x, y, z], i) => {
    iron.push(spar([x, y, z], [x, y + 0.86, z], 0.028, 0.024, WHITE, 5));
    if (i) for (const h of [0.45, 0.86]) (h > 0.8 ? wood : iron).push(spar([posts[i - 1][0], posts[i - 1][1] + h, posts[i - 1][2]], [x, y + h, z], h > 0.8 ? 0.045 : 0.016, h > 0.8 ? 0.045 : 0.016, h > 0.8 ? TEAK : HEMP, 5));
  });
  // the davits over the starboard side, their boat slung under a cover
  for (const z of [-3.1, -0.4]) {
    const [x, y] = [-(L.beam(z) - 0.1), top(z)];
    const bend: Spot[] = [[x, y - 0.3, z], [x, y + 1.35, z], [x - 0.22, y + 1.72, z], [x - 0.62, y + 1.82, z]];
    for (let i = 0; i + 1 < bend.length; i++) iron.push(spar(bend[i], bend[i + 1], 0.06, 0.055, WHITE, 6));
    iron.push(...rope([x - 0.6, y + 1.8, z], [x - 0.6, y + 0.95, z], 0, 0.02, HEMP));
  }
  // carronades at the waist, two a side, run out over the rail
  for (const side of [-1, 1]) for (const z of [0.6, 2.7]) {
    const y = L.sheer(z) + 0.5;
    const x = side * (L.beam(z) - 0.35);
    iron.push(spar([x - side * 0.4, y, z], [x + side * 0.72, y + 0.16, z], 0.14, 0.095, BRASS, 8), spar([x + side * 0.66, y + 0.15, z], [x + side * 0.74, y + 0.165, z], 0.13, 0.13, BRASS, 8));
    wood.push(box(0.6, 0.3, 0.34, x - side * 0.15, y - 0.3, z, TEAK));
  }
}

/** The standing rigging: shrouds with ratlines, the stays. */
function rigging(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (const m of [FORE, MAIN]) {
    const foot = L.sheer(m.z);
    const hounds: Spot = [0, foot + m.tall * 0.9, m.z + m.rake * 0.9];
    for (const side of [-1, 1]) {
      const feet = [0.35, -0.35, -1.05].map((dz): Spot => [side * (L.beam(m.z + dz) + 0.02), top(m.z + dz), m.z + dz]);
      for (const p of feet) out.push(...rope(p, hounds, 0, 0.022, BLACK));
      for (let k = 1; k <= 9; k++) {
        const t = k * 0.085;
        const on = (p: Spot): Spot => [p[0] + (hounds[0] - p[0]) * t, p[1] + (hounds[1] - p[1]) * t, p[2] + (hounds[2] - p[2]) * t];
        out.push(spar(on(feet[0]), on(feet[2]), 0.014, 0.014, HEMP, 3));
      }
    }
  }
  const [fore, main]: [Spot, Spot] = [[0, L.sheer(FORE.z) + FORE.tall * 0.95, FORE.z - 0.33], [0, L.sheer(MAIN.z) + MAIN.tall * 0.95, MAIN.z - 0.52]];
  out.push(...rope(fore, [0, 4.02, 13.5], 0.12, 0.032, BLACK), ...rope([0, fore[1] - 2.2, fore[2] + 0.1], [0, 3.35, 10.9], 0.1, 0.032, BLACK), ...rope([0, 4, 13.4], [0, 0.42, 6.72], 0.12, 0.024, IRON));
  for (const side of [-1, 1]) out.push(...rope(main, [side * 1.15, top(-9.2) + 0.86, -9.1], 0.1, 0.03, BLACK));
  return out;
}

/** What is of canvas and rope: the furled sails, the boat's cover, coils, a lifebelt, weed trailing from her side. */
function canvas(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const gaff = L.sheer(FORE.z) + 2.98;
  const bundle = (a: Spot, b: Spot, r: number, n: number): void => { // a sail rolled on its spar, its gaskets drawn tight
    const at = (t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.05 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const [p, q] = [i / n, (i + 1) / n];
      const m = (p + q) / 2;
      out.push(spar(at(p), at(m), r * 0.72, r, scaleRgb(CANVAS, 0.86 + 0.14 * hash(i + n)), 7), spar(at(m), at(q), r, r * 0.72, scaleRgb(CANVAS, 0.8 + 0.14 * hash(i * 3 + n)), 7));
    }
  };
  bundle([0, gaff + 0.05, FORE.z - 0.35], [0, gaff + 0.36, FORE.z - 4.15], 0.21, 6);
  const m = L.sheer(MAIN.z);
  bundle([0, m + 1.2, MAIN.z + 0.26], [0, m + 6.1, MAIN.z - 0.12], 0.17, 7); // the main brailed up against its mast, out of the helmsman's sight
  bundle([0, 3.35, 9.2], [0, 3.95, 12.6], 0.13, 5);
  for (const [x, y, z, r] of [[1.55, L.sheer(4.6) + 0.06, 4.7, 0.3], [-1.5, L.sheer(-3.9) + 0.06, -4.0, 0.28], [0.95, top(-8.4) + 0.05, -8.4, 0.3], [-0.6, L.sheer(7.4) + 0.06, 7.45, 0.24]] as const) for (let k = 0; k < 3; k++) out.push(tint(new THREE.TorusGeometry(r - k * 0.045, 0.045, 4, 12).rotateX(Math.PI / 2).translate(x, y + k * 0.06, z), scaleRgb(HEMP, 1.5 - k * 0.1)));
  for (const side of [-1, 1]) {
    out.push(tint(new THREE.TorusGeometry(0.25, 0.07, 6, 14).rotateY(Math.PI / 2).translate(side * 1.0, L.sheer(-2.4) + 0.47, -2.55), scaleRgb(BASE.bone, 1)));
    for (let i = 0; i < 26; i++) { // weed off the boot-top
      const z = -8 + i * 0.62 + 0.3 * hash(i + side * 9);
      if (L.keel(z) > 0) continue;
      const long = 0.2 + 0.35 * hash(i * 5 + side);
      out.push(box(0.03, long, 0.09 + 0.1 * hash(i), side * (breadth(L, z, 0.3) + 0.02), 0.42 - long / 2 + 0.12 * hash(i * 7), z, scaleRgb(WEED, 0.9 + 0.7 * hash(i * 11))));
    }
  }
  return out;
}

/** Lanterns slung outboard fore and aft, so that whoever wades to her in the dark finds her side. */
const OUTBOARD = [4.6, -6.9] as const;
/** Where her lanterns burn: masthead, taffrail, the after corners of the deckhouse, outboard. */
export const GLASS: readonly Spot[] = [[0, L.sheer(FORE.z) + 6.6, FORE.z + 0.16], [0, top(-9.7) + 1.2, -9.72], [-1.32, L.sheer(-0.4) + 1.78, -0.78], [1.32, L.sheer(-0.4) + 1.78, -0.78],
  ...[-1, 1].flatMap((side): Spot[] => OUTBOARD.map((z) => [side * (L.beam(z) + 0.62), top(z) + 0.02, z]))];

/** Her lights, amber and small: the lamps, the deckhouse's windows behind their glass, a few ports along her side. */
function lights(): { iron: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[]; dim: THREE.BufferGeometry[] } {
  const iron = GLASS.flatMap((p, i) => lanternCage(p, i === 1 ? 1.5 : 1.15, IRON));
  for (const [x, y, z] of GLASS.slice(4)) iron.push(spar([Math.sign(x) * (L.beam(z) - 0.1), y - 0.02, z], [x, y + 0.42, z], 0.03, 0.03, IRON, 5), spar([x, y + 0.42, z], [x, y + 0.24, z], 0.014, 0.014, IRON, 4)); // the brackets they are slung from
  const lit = GLASS.map((p, i) => lanternGlass(p, i === 1 ? 1.5 : 1.15, LAMP));
  const dim: THREE.BufferGeometry[] = [];
  const y = L.sheer(1.6);
  for (const side of [-1, 1]) {
    for (const z of [0.15, 1.05, 1.95, 2.85]) dim.push(box(0.03, 0.46, 0.5, side * 1.29, y + 1.3, z, scaleRgb(LAMP, z === 1.95 ? 0.3 : 0.62)));
    for (const z of [-6.8, -5.4, -3.2, -1.8, -0.4, 1, 2.4, 3.8]) {
      const h = L.sheer(z) - 0.62;
      const slope = Math.atan2(breadth(L, z, h + 0.1) - breadth(L, z, h - 0.1), 0.2);
      const ring = (g: THREE.BufferGeometry, off: number, c: Rgb): THREE.BufferGeometry => tint(g.rotateY(side * Math.PI / 2).rotateZ(-side * slope).translate(side * (breadth(L, z, h) + off), h, z), c);
      iron.push(ring(new THREE.TorusGeometry(0.15, 0.03, 4, 10), 0.012, BRASS));
      dim.push(ring(new THREE.CircleGeometry(0.14, 10), 0.012, scaleRgb(LAMP, hash(z * 3 + side) > 0.45 ? 0.6 : 0.12)));
    }
  }
  for (const x of [-0.72, 0.72]) dim.push(box(0.46, 0.46, 0.03, x, y + 1.3, 3.55, scaleRgb(LAMP, 0.55)));
  return { iron, lit, dim };
}

/** The wheel, its axle at its own origin: eight spokes with their handles, the king spoke's turned in brass. */
export function wheelGeometry(): THREE.BufferGeometry {
  const parts = [tint(new THREE.TorusGeometry(0.34, 0.035, 5, 20), TEAK), tint(new THREE.TorusGeometry(0.34, 0.016, 4, 20).translate(0, 0, -0.035), BRASS), tint(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 10).rotateX(Math.PI / 2), BRASS)];
  for (let k = 0; k < 8; k++) {
    const [s, c] = [Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4)];
    parts.push(spar([0, 0, 0], [s * 0.36, c * 0.36, 0], 0.022, 0.02, TEAK, 5), spar([s * 0.36, c * 0.36, 0], [s * 0.5, c * 0.5, 0], 0.017, 0.026, k ? TEAK : BRASS, 5));
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** The bow gun, its trunnions at its own origin, laid along +z: a long brass gun with its rings, cascabel and sight. */
export function gunGeometry(): THREE.BufferGeometry {
  const profile = [[0, -0.86], [0.05, -0.86], [0.07, -0.8], [0.045, -0.74], [0.17, -0.68], [0.185, -0.6], [0.165, -0.52], [0.16, -0.1], [0.175, -0.06], [0.175, 0.02], [0.15, 0.06], [0.115, 1.05], [0.135, 1.1], [0.15, 1.2], [0.12, 1.24], [0.075, 1.25], [0.07, 1.05]] as const;
  const barrel = tint(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 14).rotateX(Math.PI / 2), BRASS);
  const cheeks = [-1, 1].flatMap((s) => [box(0.08, 0.34, 0.95, s * 0.25, -0.2, -0.12, TEAK), spar([s * 0.3, -0.38, 0.26], [s * 0.22, -0.38, 0.26], 0.12, 0.12, IRON, 10), spar([s * 0.3, -0.38, -0.46], [s * 0.22, -0.38, -0.46], 0.12, 0.12, IRON, 10)]);
  const parts = [barrel, ...cheeks, spar([-0.32, 0, 0], [0.32, 0, 0], 0.05, 0.05, BRASS, 6), box(0.44, 0.08, 0.8, 0, -0.36, -0.1, TEAK), box(0.02, 0.08, 0.02, 0, 0.17, 1.08, BRASS)];
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

const joined = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

export interface AlertModel {
  root: THREE.Group; // its origin at the waterline amidships, bows toward +z
  wheel: THREE.Object3D;
  gun: THREE.Object3D;
}

export function buildAlert(): AlertModel {
  const stuff: Stuff = { paint: [], wood: [], iron: [] };
  shell(stuff);
  houses(stuff);
  sparsAndIron(stuff);
  const lamp = lights();
  stuff.paint.push(joined(boatShell({ long: 3.6, beam: 0.62, deep: 0.62, covered: true })).translate(-(L.beam(-1.7) + 0.52), top(-1.7) + 0.3, -1.75));
  const stern = ALERT.stern - 0.03;
  stuff.iron.push(...lamp.iron, joined(lettering('ALERT', 0.36, LETTER)).translate(0, top(stern) - 0.36, stern), joined(lettering('DUNEDIN', 0.19, LETTER)).translate(0, top(stern) - 0.72, stern));
  const root = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    if (name !== 'lamps' && name !== 'panes') mesh.layers.enable(CASTER); // (the moon's shadow of her funnel and houses on her deck; her lanterns are carried, and shine past her ironwork)
    root.add(mesh);
    return mesh;
  };
  const metal = createWorldMaterial({ texture: 'cloth', finish: 'metal', seed: 8, neutralCloth: true, vary: 0.2, vertexColors: true }); // (as every other iron thing: propMeshes.ts `metal`)
  add(joined(stuff.paint), createWorldMaterial({ texture: 'cloth', seed: 5, uvScale: [0.5, 0.5], neutralCloth: true, vary: 0.35, vertexColors: true }), 'hull');
  add(joined(stuff.wood), createWorldMaterial({ texture: 'wood', uvScale: [0.5, 0.5], vertexColors: true }), 'wood');
  add(joined(stuff.iron), metal, 'iron');
  add(joined([...rigging(), ...canvas()]), createWorldMaterial({ texture: 'cloth', vertexColors: true }), 'canvas');
  add(joined(lamp.lit), createWorldMaterial({ texture: 'cloth', neutralCloth: true, emissive: 1, vertexColors: true }), 'lamps');
  add(joined(lamp.dim), createWorldMaterial({ texture: 'cloth', neutralCloth: true, emissive: 0.85, vertexColors: true }), 'panes');
  const wheel = add(wheelGeometry(), metal, 'wheel');
  wheel.position.set(0, ALERT.wheel[0] + 1.16, ALERT.wheel[1]);
  const gun = add(gunGeometry(), metal, 'gun');
  gun.position.set(0, ALERT.gun[0], ALERT.gun[1]);
  return { root, wheel, gun };
}
