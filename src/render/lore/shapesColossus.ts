/**
 * The Colossus's place built in code ("Under the Pyramids"; 2026-12-12, render/lore/shapesPlacesB.ts gathers it): the Great Sphinx
 * couched over the aperture, its royal face half fallen from what was carved there first and its forepaws ending in five heads each
 * ("that five-headed monster ... was merely the fore paw"); the composite mummies of the procession, "men should not have the heads of
 * crocodiles", bearing their offerings and torches, with Khephren and Nitokris at their head; a censer on its chains; a pyramid in its
 * courses. Each in its own frame, feet at the origin, front toward +z, fitted to its prop's box. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { hull, loft } from '../bodyKit';
import { bowlFire, fireSpot } from '../fireSpot';
import { tint } from '../meshKit';
import { moving } from '../motion';
import { ANOMALY, mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { frustum4 } from '../setShapesStone';
import { body, lumpAt, pick, shadeBy, slab, solid, tube, turned, type V3 } from './placesBKit';
import type { ShapeFn } from './types';

const SANDSTONE: Rgb = [0.8, 0.68, 0.5];
const BASALT: Rgb = [0.2, 0.2, 0.22];
const BRONZE: Rgb = [0.5, 0.4, 0.22];
const stoneOf = (p: Prop, own: Rgb = SANDSTONE): Rgb => (p.set?.tint ? mixRgb(own, p.set.tint, 0.6) : own);
/** Scales parts built at a nominal size (W, D, H half extents and height) to the prop's box. */
const fit = (p: Prop, W: number, D: number, H: number) => (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
const corners = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, top: { x0?: number; x1?: number; z0?: number; z1?: number } = {}): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const hi = !!(i & 2);
    out.push([i & 1 ? (hi ? top.x1 ?? x1 : x1) : hi ? top.x0 ?? x0 : x0, hi ? y1 : y0, i & 4 ? (hi ? top.z1 ?? z1 : z1) : hi ? top.z0 ?? z0 : z0]);
  }
  return out;
};

/** A carved head: a skull's lump with a brow, two pits and a mouth, looking toward +z. `r` its size. */
function carvedHead(x: number, y: number, z: number, r: number, c: Rgb, salt: number): THREE.BufferGeometry[] {
  const dark = scaleRgb(c, 0.25);
  return [
    lumpAt(r, x, y, z, c, [1, 1.08, 1.05], salt, 0.1),
    slab(r * 1.5, r * 0.22, r * 0.5, x, y + r * 0.3, z + r * 0.78, scaleRgb(c, 1.1)), // the brow
    slab(r * 0.36, r * 0.26, r * 0.3, x - r * 0.36, y + r * 0.06, z + r * 0.86, dark),
    slab(r * 0.36, r * 0.26, r * 0.3, x + r * 0.36, y + r * 0.06, z + r * 0.86, dark),
    slab(r * 0.8, r * 0.3, r * 0.34, x, y - r * 0.5, z + r * 0.76, dark), // the mouth, open
    lumpAt(r * 0.5, x, y - r * 0.82, z + r * 0.5, scaleRgb(c, 0.9), [1.3, 0.6, 1], salt + 3, 0.1), // the jaw
  ];
}

/**
 * The Great Sphinx, colossal: 26 m across its paws, 66 m from their tips to its rump, 31 m to the crown of its head-cloth. Between the
 * paws, under the breast, is the black aperture and its lintel. The king's face stands on one half of the head; the other half of that
 * later face has fallen, and what it was cut over looks out, black, with five eyes. Each paw ends not in claws but in five heads.
 */
export const sphinx: ShapeFn = (p) => {
  const c = stoneOf(p);
  const f = fit(p, 13, 33, 31);
  const stone: THREE.BufferGeometry[] = [];
  const old: THREE.BufferGeometry[] = []; // the first carving, black
  const glow: THREE.BufferGeometry[] = [];
  const strata = (g: THREE.BufferGeometry, k = 0.16): THREE.BufferGeometry => shadeBy(g, (x, y, z) => 1 - k * (0.5 + 0.5 * Math.sin(y * 2.1 + Math.sin(x * 0.3 + z * 0.2) * 1.5)) - (y < 3 ? (3 - y) * 0.05 : 0));
  // the trunk: breast, shoulders, the long back, the haunches
  stone.push(strata(body([
    { at: [0, 8.6, 12.5], rx: 6.6, ry: 8.6 }, { at: [0, 10.4, 8], rx: 8.6, ry: 10.4 }, { at: [0, 10.2, 0], rx: 9.4, ry: 10.2 }, { at: [0, 8.6, -10], rx: 9.2, ry: 8.6 },
    { at: [0, 8.4, -21], rx: 9.8, ry: 8.4 }, { at: [0, 6.4, -29], rx: 8.4, ry: 6.4 }, { at: [0, 4.2, -32.6], rx: 4.6, ry: 4.2 },
  ], 12, c, 3.4)));
  for (const s of [-1, 1]) {
    // a forepaw: the leg laid out, cased in later blocks at its foot, and its five heads
    stone.push(strata(body([{ at: [s * 9.4, 3.6, 9], rx: 3.3, ry: 3.8 }, { at: [s * 9.6, 3.1, 18], rx: 3.2, ry: 3.2 }, { at: [s * 9.7, 2.7, 26], rx: 3.3, ry: 2.8 }, { at: [s * 9.7, 2.3, 30.2], rx: 3.2, ry: 2.3 }], 8, scaleRgb(c, 1.04), 4.2)));
    for (let k = 0; k < 6; k++) stone.push(slab(1.5, 1.1, 2.8, s * (9.7 + 3.36) , 0.56, 11.5 + k * 3.1, scaleRgb(c, 0.9 + 0.08 * pick(p.seed, k + (s > 0 ? 9 : 0))), 0, 0, 0)); // the casing of a later reign, a course of it left along the outer side
    for (let k = 0; k < 5; k++) old.push(...carvedHead(s * 9.7 + (k - 2) * 1.32, 1.5 + (k % 2) * 0.5, 31.2 + (k === 2 ? 0.5 : 0), 0.92, BASALT, k + (s > 0 ? 5 : 0)));
    stone.push(strata(lumpAt(7.4, s * 7.6, 5.2, -20, scaleRgb(c, 0.98), [0.8, 1.2, 1.3], 7 + s, 0.06, 2))); // a haunch
    stone.push(strata(body([{ at: [s * 11.2, 1.7, -22], rx: 1.7, ry: 1.7 }, { at: [s * 11.3, 1.6, -12], rx: 1.7, ry: 1.6 }, { at: [s * 11.3, 1.3, -6], rx: 1.6, ry: 1.3 }], 8, c, 4))); // a hind foot along the flank
    // the head-cloth's wing, in its stripes, and the lappet that hangs before the shoulder
    for (let k = 0; k < 6; k++) {
      const [y0, y1] = [15.4 + k * 2.2, 15.4 + (k + 1) * 2.2 - 0.04];
      const [o0, o1] = [8.9 - k * 0.72, 8.9 - (k + 1) * 0.72];
      const [lo, hi] = s > 0 ? [2.6, o0] : [-o0, -2.6];
      stone.push(hull(corners(lo, hi, y0, y1, 3.6, 9.6, s > 0 ? { x1: o1 } : { x0: -o1 }), scaleRgb(c, k % 2 ? 0.86 : 1.06), 0.1));
    }
    stone.push(strata(slab(2.6, 8.4, 1.1, s * 5.1, 15.2, 12.2, scaleRgb(c, 0.96), 0, 0.1)));
    for (let k = 0; k < 5; k++) stone.push(slab(2.7, 0.3, 1.2, s * 5.1, 12 + k * 1.6, 12.34 - (k - 2) * 0.16, scaleRgb(c, 0.8), 0, 0.1));
  }
  stone.push(tube([[7, 2, -30], [11.6, 1.6, -27], [12.2, 1.5, -18], [11.4, 3, -12], [10.4, 5.4, -10.5]], (t) => 1.1 - t * 0.5, 6, scaleRgb(c, 0.92))); // the tail, round the right haunch
  // the head on its neck
  stone.push(strata(body([{ at: [0, 15, 8.2], rx: 4.4, ry: 4.6 }, { at: [0, 19, 9.2], rx: 3.9, ry: 4.2 }], 8, c, 3), 0.1));
  const head = loft([
    { y: 17.2, rx: 2.5, rz: 2.7, z: 10.3 }, { y: 19, rx: 3.5, rz: 3.7, z: 10 }, { y: 22, rx: 4.1, rz: 4.2, z: 9.6 }, { y: 25.2, rx: 4.2, rz: 4.3, z: 9.3 },
    { y: 28.4, rx: 4.3, rz: 4.4, z: 8.8 }, { y: 30.4, rx: 3.5, rz: 3.8, z: 8.2 }, { y: 31, rx: 1.8, rz: 2.2, z: 8 },
  ], c, 10, 3);
  stone.push(strata(head.index ? head.toNonIndexed() : head, 0.1));
  stone.push(slab(9, 1.1, 5.4, 0, 27.6, 9.4, scaleRgb(c, 1.05))); // the band of the head-cloth over the brow
  stone.push(slab(0.9, 1.7, 0.9, 0, 28.9, 13.2, scaleRgb(c, 0.9), 0, -0.2)); // what is left of the uraeus
  // the king's face, on the left of the head as it is looked at; the nose is gone, as it is
  const fz = 13.6;
  stone.push(slab(3.9, 0.55, 0.7, -2.1, 26.2, fz - 0.1, scaleRgb(c, 1.08))); // brow
  old.push(slab(1.5, 0.5, 0.4, -2, 25.3, fz - 0.05, scaleRgb(c, 0.3))); // the eye
  stone.push(slab(1.9, 0.2, 0.5, -2, 25.66, fz, scaleRgb(c, 1.02)), slab(1.9, 0.2, 0.5, -2, 24.94, fz, scaleRgb(c, 1.02))); // its lids
  stone.push(slab(1.3, 2, 0.5, -0.5, 23.6, fz + 0.14, scaleRgb(c, 0.72))); // the scar of the nose
  stone.push(slab(2.5, 0.36, 0.56, -1.5, 21.5, fz + 0.1, scaleRgb(c, 1.04)), slab(2.3, 0.3, 0.52, -1.5, 21.08, fz + 0.06, scaleRgb(c, 0.96))); // lips
  stone.push(lumpAt(1.5, -1.6, 19.4, fz - 0.9, c, [1.1, 0.8, 0.9], 4, 0.05)); // chin
  stone.push(lumpAt(1.6, -3.1, 23.2, fz - 1.2, c, [0.8, 1.3, 0.9], 5, 0.05)); // cheek
  // where the king's face has fallen: the first face, black and shaggy, and its five eyes
  old.push(lumpAt(2.5, 2.2, 23.6, fz - 1.5, BASALT, [0.92, 1.5, 0.9], 11, 0.22, 2));
  old.push(lumpAt(1.5, 1.7, 20.4, fz - 0.9, scaleRgb(BASALT, 0.9), [1.2, 0.9, 1], 12, 0.2)); // a muzzle, pushed forward
  for (let k = 0; k < 7; k++) old.push(tube([[0.6 + k * 0.5, 26.2 - (k % 3) * 0.6, fz - 0.5], [0.9 + k * 0.55, 23.4 - (k % 2), fz + 0.1], [1.1 + k * 0.5, 20.8 - (k % 3) * 0.5, fz - 0.2 - (k % 2) * 0.3]], (t) => 0.3 * (1 - t * 0.6), 5, scaleRgb(BASALT, 0.8 + 0.3 * pick(p.seed, 40 + k)))); // locks of it
  const eyes: readonly V3[] = [[1.2, 25.4, fz + 0.2], [2.9, 25, fz - 0.1], [2, 23.6, fz + 0.5], [1.1, 22.2, fz + 0.4], [3.2, 22.6, fz - 0.3]];
  for (const [i, e] of eyes.entries()) glow.push(tint(new THREE.IcosahedronGeometry(0.2 + 0.06 * (i % 2), 1).translate(e[0], e[1], e[2]), mixRgb(ANOMALY[p.set?.glow ?? 'purple'], [1, 1, 1], 0.35)));
  for (let k = 0; k < 6; k++) stone.push(slab(0.24, 1.5, 0.3, 0.3 + Math.sin(k * 2.1) * 0.4, 27 - k * 1.5, fz + 0.12, scaleRgb(c, 0.4), 0, 0, Math.sin(k * 1.7) * 0.5)); // the crack between the two faces
  // blocks of the fallen face on the paws and the breast, the beard's stump
  for (const [x, y, z, s] of [[7.6, 7.2, 14, 1.5], [9.8, 6.4, 19, 1.2], [3.4, 0.5, 17.5, 1.4], [5.2, 0.4, 22, 1], [11.4, 5.4, 24, 0.9]] as const) stone.push(slab(s * 1.4, s, s * 1.1, x, y, z, scaleRgb(c, 1.08), x, 0.2, 0.15));
  stone.push(slab(1.3, 2.2, 1.2, -0.6, 17.6, fz - 0.2, scaleRgb(c, 0.94)));
  // the aperture between the paws: its jambs, its lintel under a cavetto, the black within, and the steps down into it
  const dark: Rgb = [0.02, 0.02, 0.03];
  stone.push(slab(1.6, 13.4, 2.4, -4.6, 6.7, 13.6, scaleRgb(c, 0.9)), slab(1.6, 13.4, 2.4, 4.6, 6.7, 13.6, scaleRgb(c, 0.9)));
  stone.push(slab(12.6, 1.6, 2.8, 0, 14.1, 13.7, scaleRgb(c, 1.04)), frustum4(6.4, 1.5, 7, 2.1, 1.1, 14.9, scaleRgb(c, 1.1)).translate(0, 0, 13.7));
  old.push(slab(7.6, 13.2, 0.6, 0, 6.6, 13.3, dark));
  for (let k = 0; k < 4; k++) stone.push(slab(7.6, 0.4, 1.3, 0, 0.2 + k * 0.0, 15.3 + k * 1.3, scaleRgb(c, 0.8 + k * 0.05)).translate(0, -k * 0.09, 0));
  // sand drifted against the flanks
  for (const [x, z, r] of [[-11, -2, 5], [11.5, 2, 4.4], [-10.5, -27, 5.4], [9, -30, 4.6]] as const) stone.push(lumpAt(r, x, -r * 0.42, z, [0.86, 0.75, 0.55], [1, 0.7, 1.6], x, 0.05, 2));
  const pieces: Piece[] = [
    { mat: 'stone', geo: solid(stone.map(f)) },
    { mat: 'rock', geo: solid(old.map(f)) },
    { mat: 'glow', geo: solid(glow.map(f)) },
  ];
  // a fire in a bowl on each wrist, and one in the aperture's mouth: what the breast and the lintel are seen by
  const [kx, ky, kz] = [p.w / 13, p.h / 31, p.d / 33];
  for (const s of [-1, 1]) {
    pieces.push({ mat: 'metal', geo: solid([f(turned([[0.5, 0], [0.7, 0.5], [1.5, 1.3], [1.6, 1.5], [1.2, 1.36]], 10, BRONZE).translate(s * 9.5, 6.1, 21))]) });
    pieces.push({ mat: 'glow', ...bowlFire('fire', [s * 9.5 * kx, 7.56 * ky, 21 * kz], 1.24 * Math.min(kx, kz), 3) });
  }
  return pieces;
};

type HeadKind = 'ibis' | 'falcon' | 'bull' | 'crocodile' | 'cat' | 'hippo' | 'king' | 'queen';
const HEADS: readonly HeadKind[] = ['ibis', 'falcon', 'bull', 'crocodile', 'cat', 'hippo', 'king', 'queen'];

/**
 * One of the procession: a swathed body on a plinth with the head of a beast (by its variant: ibis, falcon, bull, crocodile, cat,
 * river-horse), an offering borne on its head or a torch held out; variant 6 is Khephren in his head-cloth with crook and flail, 7
 * Nitokris in her tall plumes, half her face gone. 3.4 m with its plinth.
 */
export const bearer: ShapeFn = (p) => {
  const c = stoneOf(p, [0.3, 0.32, 0.3]);
  const kind = HEADS[(p.set?.v ?? p.seed) % HEADS.length]!;
  const f = fit(p, 0.6, 0.6, 3.4);
  const parts: THREE.BufferGeometry[] = [];
  const gold: THREE.BufferGeometry[] = [];
  const bands = (g: THREE.BufferGeometry): THREE.BufferGeometry => shadeBy(g.index ? g.toNonIndexed() : g, (_x, y) => (Math.sin(y * 34) > 0.72 ? 0.62 : 1)); // the wrappings
  parts.push(slab(1.16, 0.42, 1.16, 0, 0.21, 0, scaleRgb(c, 0.8)), slab(1.02, 0.1, 1.02, 0, 0.47, 0, scaleRgb(c, 1.1)));
  parts.push(bands(loft([{ y: 0.5, rx: 0.2, rz: 0.24, z: 0.05 }, { y: 0.62, rx: 0.2, rz: 0.17 }, { y: 1.3, rx: 0.25, rz: 0.18 }, { y: 1.8, rx: 0.3, rz: 0.2 }, { y: 2.3, rx: 0.4, rz: 0.22 }, { y: 2.52, rx: 0.42, rz: 0.2 }, { y: 2.62, rx: 0.16, rz: 0.15 }], c, 10, 2.6)));
  const lit = !!p.set?.lit;
  const royal = kind === 'king' || kind === 'queen';
  const headY = 2.86;
  // the head
  if (kind === 'ibis') {
    parts.push(lumpAt(0.17, 0, headY, 0.02, c, [0.9, 1.1, 1.1], 1, 0.03));
    parts.push(tube([[0, headY + 0.02, 0.14], [0, headY - 0.02, 0.36], [0, headY - 0.16, 0.54], [0, headY - 0.34, 0.62]], (t) => 0.06 * (1 - t * 0.8), 6, scaleRgb(c, 1.1)));
  } else if (kind === 'falcon') {
    parts.push(lumpAt(0.19, 0, headY, 0, c, [1, 1.05, 1.05], 2, 0.03));
    parts.push(tube([[0, headY, 0.14], [0, headY - 0.03, 0.27], [0, headY - 0.14, 0.3]], (t) => 0.07 * (1 - t * 0.8), 6, scaleRgb(c, 1.15)));
  } else if (kind === 'bull') {
    parts.push(lumpAt(0.2, 0, headY, 0, c, [1, 1, 1.1], 3, 0.03), slab(0.24, 0.2, 0.24, 0, headY - 0.1, 0.2, scaleRgb(c, 0.9)));
    for (const s of [-1, 1]) parts.push(tube([[s * 0.14, headY + 0.1, 0], [s * 0.34, headY + 0.2, 0], [s * 0.36, headY + 0.48, 0]], (t) => 0.055 * (1 - t * 0.8), 6, scaleRgb(c, 1.2)));
    gold.push(tint(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14).rotateX(Math.PI / 2).translate(0, headY + 0.42, 0), BRONZE)); // the disc between its horns
  } else if (kind === 'crocodile') {
    parts.push(lumpAt(0.18, 0, headY, -0.02, c, [1, 0.9, 1.1], 4, 0.03), hull(corners(-0.12, 0.12, headY - 0.14, headY + 0.03, 0.08, 0.64, { x0: -0.07, x1: 0.07 }), scaleRgb(c, 0.95), 0.02));
    for (const s of [-1, 1]) parts.push(slab(0.07, 0.07, 0.09, s * 0.1, headY + 0.13, 0.06, scaleRgb(c, 1.1)));
  } else if (kind === 'cat') {
    parts.push(lumpAt(0.19, 0, headY, 0, c, [1, 1, 1], 5, 0.03), slab(0.14, 0.1, 0.12, 0, headY - 0.07, 0.18, scaleRgb(c, 0.95)));
    for (const s of [-1, 1]) parts.push(tint(new THREE.ConeGeometry(0.07, 0.17, 4).translate(s * 0.12, headY + 0.24, 0), c));
  } else if (kind === 'hippo') {
    parts.push(lumpAt(0.21, 0, headY, -0.02, c, [1.05, 0.95, 1], 6, 0.03), lumpAt(0.17, 0, headY - 0.09, 0.24, scaleRgb(c, 0.95), [1.25, 0.85, 1.1], 7, 0.03));
    for (const s of [-1, 1]) parts.push(slab(0.06, 0.08, 0.05, s * 0.15, headY + 0.19, -0.04, c));
  } else {
    parts.push(lumpAt(0.17, 0, headY, 0.02, c, [0.92, 1.15, 1], 8, 0.02), slab(0.07, 0.1, 0.07, 0, headY - 0.02, 0.18, c));
    if (kind === 'queen') parts.push(lumpAt(0.13, 0.08, headY - 0.02, 0.1, [0.03, 0.03, 0.03], [0.9, 1.2, 0.8], 9, 0.25)); // the half of her face that the rats had
  }
  // the wig or the head-cloth, and what is worn on it
  if (kind === 'king') {
    for (const s of [-1, 1]) parts.push(hull(corners(s > 0 ? 0.05 : -0.46, s > 0 ? 0.46 : -0.05, 2.5, 3.08, -0.16, 0.1, s > 0 ? { x1: 0.2 } : { x0: -0.2 }), scaleRgb(c, 1.1), 0.02));
    gold.push(slab(0.06, 0.16, 0.06, 0, headY + 0.2, 0.17, BRONZE), slab(0.08, 0.3, 0.08, 0, 2.6, 0.2, BRONZE));
    gold.push(tube([[-0.2, 2.2, 0.26], [0.1, 2.6, 0.28], [0.26, 2.78, 0.26], [0.3, 2.66, 0.3]], 0.025, 5, BRONZE), slab(0.04, 0.7, 0.04, 0.2, 2.42, 0.27, BRONZE, 0, 0, 0.5)); // the crook, and the flail
  } else {
    parts.push(slab(0.44, 0.5, 0.2, 0, headY - 0.16, -0.14, scaleRgb(c, 0.85)));
    for (const s of [-1, 1]) parts.push(slab(0.12, 0.52, 0.1, s * 0.2, headY - 0.36, 0.1, scaleRgb(c, 0.85)));
    if (kind === 'queen') for (const s of [-1, 1]) gold.push(slab(0.1, 0.56, 0.04, s * 0.07, headY + 0.46, 0, BRONZE, 0, 0, -s * 0.06));
  }
  const pieces: Piece[] = [];
  if (royal) {
    for (const s of [-1, 1]) parts.push(tube([[s * 0.4, 2.36, 0], [s * 0.36, 2.02, 0.2], [-s * 0.06, 2.24, 0.27]], 0.075, 6, c)); // the arms crossed on the breast
  } else if (lit) {
    parts.push(tube([[0.4, 2.36, 0], [0.42, 2.06, 0.26], [0.36, 2.2, 0.5]], 0.07, 6, c), tube([[-0.4, 2.36, 0], [-0.38, 1.9, 0.08], [-0.3, 1.6, 0.16]], 0.07, 6, c));
    gold.push(tint(new THREE.CylinderGeometry(0.03, 0.04, 1.7, 6).translate(0.36, 2.3, 0.52), BRONZE), turned([[0.03, 3.1], [0.13, 3.26], [0.14, 3.34]], 8, BRONZE).translate(0.36, 0, 0.52));
    pieces.push({ mat: 'glow', ...fireSpot('torch', [0.36 * (p.w / 0.6), 3.36 * (p.h / 3.4), 0.52 * (p.d / 0.6)], 1.2) });
  } else {
    for (const s of [-1, 1]) parts.push(tube([[s * 0.4, 2.38, 0], [s * 0.5, 2.8, 0.04], [s * 0.34, 3.14, 0.02]], 0.07, 6, c)); // the arms up, to what is borne on the head
    gold.push(slab(0.86, 0.05, 0.46, 0, 3.16, 0, BRONZE));
    const what = p.seed % 3;
    if (what === 0) gold.push(turned([[0.07, 3.18], [0.14, 3.3], [0.1, 3.4]], 8, BRONZE).translate(-0.2, 0, 0), turned([[0.06, 3.18], [0.1, 3.26], [0.05, 3.4]], 8, BRONZE).translate(0.2, 0, 0));
    else if (what === 1) parts.push(lumpAt(0.13, 0, 3.27, 0, scaleRgb(c, 1.2), [1.8, 0.7, 1.1], 10, 0.1), lumpAt(0.08, 0.2, 3.24, 0.08, scaleRgb(c, 1.1), [1, 0.8, 1], 11, 0.1));
    else gold.push(turned([[0.1, 3.18], [0.2, 3.24], [0.22, 3.3], [0.2, 3.31]], 10, BRONZE));
  }
  pieces.unshift({ mat: 'stone', geo: solid(parts.map(f), { metres: 0.8 }) });
  if (gold.length) pieces.push({ mat: 'metal', geo: solid(gold.map(f), { metres: 0.8 }) });
  return pieces;
};

/**
 * A censer hung on three chains from a bracket of stone let into a column's side: the bracket stands still, the chains and the bowl
 * swing slowly as one, an ember in the bowl. Its top is the bracket (the piece is stood with its foot where the bowl hangs).
 */
export const censer: ShapeFn = (p) => {
  const c = stoneOf(p);
  const h = p.h;
  const top = h - 0.5;
  const k = p.w / 0.7;
  const hung: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    hung.push(tube([[0, top, 0], [Math.cos(a) * 0.2 * k, top - (top - 1.2) * 0.6, Math.sin(a) * 0.2 * k], [Math.cos(a) * 0.5 * k, 1.05, Math.sin(a) * 0.5 * k]], 0.035, 4, [0.3, 0.26, 0.2], { steps: 6 }));
  }
  hung.push(turned([[0.12, 0.02], [0.4, 0.3], [0.6, 0.8], [0.56, 1.1], [0.5, 1.14]], 10, BRONZE).scale(k, 1, k));
  hung.push(turned([[0.5, 1.12], [0.3, 1.5], [0.08, 1.7], [0.06, 1.86]], 8, scaleRgb(BRONZE, 0.8)).scale(k, 1, k).translate(0, 0.14, 0)); // its pierced lid, lifted on the chains
  const move = { pivot: [0, top, 0] as const, axis: (p.seed % 2 ? [1, 0, 0] : [0.3, 0, 1]) as V3, swing: 0.045, rate: 0.55 + pick(p.seed, 1) * 0.2, phase: pick(p.seed, 2) * 6.28 };
  const ember = tint(new THREE.IcosahedronGeometry(0.3 * k, 1).scale(1, 0.4, 1).translate(0, 1.16, 0), [1, 0.5, 0.2]);
  return [
    { mat: 'stone', geo: solid([slab(0.7, 0.6, 2.6, 0, h - 0.3, -0.9, c), slab(0.5, 0.5, 0.9, 0, h - 0.75, -1.6, scaleRgb(c, 0.85), 0, 0.5)]) },
    { mat: 'metal', geo: moving(solid(hung, { metres: 0.8 }), move) },
    { mat: 'glow', geo: moving(solid([ember]), move), light: 'fire', at: [0, 1.25, 0], flame: 0 }, // (an ember glowing under its lid: no flame stands in a censer)
  ];
};

/**
 * A pyramid of Gizeh in its courses, `2w` square: variant 0 the Great, its casing gone and its point lost; 1 the Second, with the
 * casing still on its upper quarter; 2 the Third, its lower courses cased in dark granite.
 */
export const pyramid: ShapeFn = (p) => {
  const c = stoneOf(p);
  const v = p.set?.v ?? 0;
  const [w, h] = [p.w, p.h];
  const n = 22;
  const parts: THREE.BufferGeometry[] = [];
  const cased = v === 1 ? 0.74 : 2;
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n];
    if (t0 >= cased) break;
    if (v === 0 && t1 > 0.965) break; // the Great Pyramid's point is gone
    const tone = v === 2 && i < 5 ? mixRgb(c, [0.34, 0.24, 0.22], 0.7) : scaleRgb(c, 0.86 + 0.16 * pick(p.seed, i));
    parts.push(frustum4(w * (1 - t0), w * (1 - t0), w * (1 - t1) + w * 0.012, w * (1 - t1) + w * 0.012, h / n, t0 * h, tone));
  }
  if (v === 1) parts.push(frustum4(w * (1 - cased) + w * 0.03, w * (1 - cased) + w * 0.03, 0.02, 0.02, h * (1 - cased), cased * h, scaleRgb(c, 1.12)));
  return [{ mat: 'stone', geo: shadeBy(solid(parts, { metres: 4 }), (x, y, z) => 0.9 + 0.1 * Math.sin(x * 0.7 + z * 0.9 + y * 0.4)) }];
};

export const COLOSSUS_SHAPES: Readonly<Record<string, ShapeFn>> = { col_sphinx: sphinx, col_bearer: bearer, col_censer: censer, col_pyramid: pyramid };
