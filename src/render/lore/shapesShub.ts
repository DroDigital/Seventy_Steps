/**
 * The Black Wood built in code (Shub-Niggurath, "the Black Goat of the Woods with a Thousand Young": "The Whisperer in Darkness", "The Dreams
 * in the Witch House", "The Mound", "Out of the Aeons"; 2026-12-12, render/lore/shapesPlacesB.ts gathers it): her Young, the things of the wood
 * that are and are not trees, a trunk of black ropes twisted together on hoofed legs, its boughs feelers that move and its bark full of
 * wet mouths; the Goat's horn, ringed and turning as a goat's does, risen thirty metres out of the earth; the altar where the litany is
 * said, a slab on its stones with her face cut in it and the offerings of the rite on it. Each in its own frame, feet at the origin, front
 * toward +z, fitted to its prop's box. Render only.
 */

import * as THREE from 'three';
import { bowlFire, candleFire } from '../fireSpot';
import { ANOMALY, mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { lumpAt, movers, pick, shadeBy, slab, solid, tube, turned, type V3 } from './placesBKit';
import type { ShapeFn } from './types';

const ROPE: Rgb = [0.07, 0.06, 0.07]; // her Young: black, with a wet sheen
const HOOF: Rgb = [0.03, 0.03, 0.03];
const LIP: Rgb = [0.3, 0.1, 0.12];
const HORN: Rgb = [0.34, 0.3, 0.27];
const BASALT: Rgb = [0.16, 0.15, 0.16];

type Mover = { geo: THREE.BufferGeometry; move: { pivot: V3; axis: V3; swing: number; rate: number; phase: number } };

/**
 * One of the Thousand Young: a trunk of black ropes twisted together, standing on four short legs that bend as a goat's and end in hooves,
 * thickening into a crown of feelers that curl up and out and move, slowly, each of its own will; mouths open in the trunk, ringed with dark
 * lips, wet and faintly lit within, and what drips from them. Nominal 11 m; `v` 1 a smaller, stooped one.
 */
export const young: ShapeFn = (p) => {
  const H = 11;
  const r = (i: number): number => pick(p.seed, i);
  const glowC = mixRgb(ANOMALY[p.set?.glow ?? 'magenta'], [1, 0.8, 0.8], 0.3);
  const body: THREE.BufferGeometry[] = [];
  const hooves: THREE.BufferGeometry[] = [];
  const wet: THREE.BufferGeometry[] = [];
  const lips: THREE.BufferGeometry[] = [];
  const feelers: Mover[] = [];
  const stoop = p.set?.v === 1 ? 0.8 : 0;
  const lean = (y: number): number => stoop * (y / H) ** 2; // a stooped one bows forward toward +z
  // the legs: four, thick, a joint bent backward a third of the way down, a cloven hoof
  const hip = 2.6;
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4 + (r(k) - 0.5) * 0.4;
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const foot: V3 = [dx * 1.85, 0.32, dz * 1.85];
    body.push(tube([[dx * 0.5, hip + 0.6, dz * 0.5], [dx * 1.1, hip - 0.2, dz * 1.1], [dx * 1.35 - dz * 0.15, 1.2, dz * 1.35 + dx * 0.15], [foot[0], 0.6, foot[2]]], (t) => 0.55 - t * 0.33, 7, ROPE, { steps: 12 }));
    for (const s of [-1, 1]) hooves.push(lumpAt(0.2, foot[0] + s * dz * 0.12, 0.18, foot[2] - s * dx * 0.12, HOOF, [0.9, 0.9, 1.2], k * 2 + s, 0.05, 0)); // the cloven halves
  }
  // the trunk: seven ropes twisting about one another up from the legs, thickening into the crown
  const ropes = 7;
  for (let s = 0; s < ropes; s++) {
    const path: V3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = hip + t * (H * 0.62 - hip);
      const a = s * ((Math.PI * 2) / ropes) + t * 3.2 * (s % 2 ? 1 : -0.6);
      const rad = 0.62 - Math.sin(t * Math.PI) * 0.18 + t * 0.4;
      path.push([Math.cos(a) * rad, y, Math.sin(a) * rad + lean(y)]);
    }
    body.push(tube(path, (t) => 0.34 + 0.1 * Math.sin(t * 12 + s), 6, scaleRgb(ROPE, 0.8 + r(s + 10) * 0.6), { steps: 36 }));
  }
  body.push(tube([[0, hip - 0.3, 0], [0, hip + 1.5, 0.1], [0, H * 0.6, lean(H * 0.6)]], 0.62, 8, scaleRgb(ROPE, 0.7), { steps: 8 })); // its core, behind the ropes
  // the mouths: puckered, ringed, wet within; slime hanging from them
  for (let k = 0; k < 5; k++) {
    const y = hip + 1 + k * 1.05 + r(k + 20) * 0.4;
    const a = k * 2.4 + r(k + 30);
    const rad = 0.78 + (y / H) * 0.3;
    const [x, z] = [Math.cos(a) * rad, Math.sin(a) * rad + lean(y)];
    const ring = new THREE.TorusGeometry(0.26 + r(k) * 0.12, 0.1, 6, 12).lookAt(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    lips.push(tintGeo(ring.translate(x, y, z), scaleRgb(LIP, 0.8 + r(k + 40) * 0.4)));
    wet.push(lumpAt(0.27 + r(k) * 0.08, x - Math.cos(a) * 0.04, y, z - Math.sin(a) * 0.08, glowC, [1, 1.2, 1], k, 0.2, 1));
    if (k % 2 === 0) lips.push(tube([[x + Math.cos(a) * 0.05, y - 0.25, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.12, y - 0.7, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.1, y - 1.1 - r(k + 50) * 0.6, z + Math.sin(a) * 0.1]], (t) => 0.06 * (1 - t * 0.8), 4, scaleRgb(LIP, 1.3), { steps: 5 })); // a rope of drool
  }
  // the crown: feelers out of the trunk's head, curling up and out, each swaying slowly about its root
  const n = 9;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r(k + 60);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const y0 = H * 0.55 + r(k + 70) * H * 0.1;
    const reach = 2.4 + r(k + 80) * 2.4;
    const up = H - y0 - r(k + 90) * 1.8;
    const root: V3 = [dx * 0.7, y0, dz * 0.7 + lean(y0)];
    const curl = (k % 2 ? 1 : -1) * 0.9;
    const path: V3[] = [root, [dx * reach * 0.45, y0 + up * 0.35, dz * reach * 0.45 + lean(y0)], [dx * reach * 0.85, y0 + up * 0.7, dz * reach * 0.85 + lean(y0)], [dx * reach + dz * curl * 0.8, y0 + up * 0.92, dz * reach - dx * curl * 0.8 + lean(y0)], [dx * reach * 0.8 + dz * curl * 1.4, y0 + up * 0.88, dz * reach * 0.8 - dx * curl * 1.4 + lean(y0)]];
    feelers.push({ geo: tube(path, (t) => 0.32 * (1 - t * 0.9), 6, scaleRgb(ROPE, 0.9 + r(k) * 0.4), { steps: 22 }), move: { pivot: root, axis: [-dz, 0, dx], swing: 0.07 + r(k + 100) * 0.06, rate: 0.28 + r(k + 110) * 0.24, phase: r(k + 120) * 6.28 } });
  }
  const shine = (g: THREE.BufferGeometry): THREE.BufferGeometry => shadeBy(g, (_x, y) => 0.8 + 0.4 * Math.max(0, Math.sin(y * 3.1)));
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / 1.9, p.h / H, p.d / 1.9);
  const k3 = [p.w / 1.9, p.h / H, p.d / 1.9] as const;
  return [
    { mat: 'metal', geo: fit(shine(solid(body, { metres: 1.2 }))) },
    { mat: 'rock', geo: fit(solid([...hooves, ...lips], { metres: 0.6 })) },
    { mat: 'glow', geo: fit(solid(wet)) },
    { mat: 'metal', geo: movers(feelers.map(({ geo, move }) => ({ geo: fit(geo), move: { ...move, pivot: [move.pivot[0] * k3[0], move.pivot[1] * k3[1], move.pivot[2] * k3[2]] as V3 } })), 1.2) },
  ];
};
const tintGeo = (g: THREE.BufferGeometry, c: Rgb): THREE.BufferGeometry => {
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
};

/**
 * A horn of the Black Goat, risen out of the wood: thirty metres of it, ringed all its length with the ridges of its growing, sweeping up
 * and back and turning outward as a goat's horn turns, black at its root where it comes out of the earth and pale toward its tip. `v` 1:
 * the left one, turned the other way.
 */
export const horn: ShapeFn = (p) => {
  const [W, D, H] = [6, 6, 30];
  const s = p.set?.v === 1 ? -1 : 1;
  const path: V3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const sweep = t * 2.3; // radians it turns, up and back, then out
    path.push([s * (Math.sin(t * Math.PI * 0.9) * 5.2 + t * t * 3), Math.sin(sweep * 0.8) * 26 + t * 4 - 2, -Math.sin(sweep) * 9 + t * t * 6]);
  }
  const g = tube(path, (t) => (2.6 * (1 - t) ** 0.8 + 0.05) * (1 + 0.07 * Math.sin(t * 140)), 12, HORN, { steps: 160 });
  const col = g.getAttribute('color');
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const k = Math.min(1, Math.max(0, (pos.getY(i) + 2) / 26));
    const c = mixRgb([0.08, 0.07, 0.07], scaleRgb(HORN, 1.4), k ** 1.4);
    col.setXYZ(i, c[0], c[1], c[2]);
  }
  const earth: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) earth.push(lumpAt(1.6 + pick(p.seed, k), Math.cos(k) * 2.4, -0.4, Math.sin(k) * 2.4, [0.16, 0.12, 0.11], [1.3, 0.5, 1.3], k, 0.3, 1)); // the earth heaved up about its root
  const fit = (q: THREE.BufferGeometry): THREE.BufferGeometry => q.scale(p.w / W, p.h / H, p.d / D);
  return [
    { mat: 'bone', geo: fit(solid([g], { metres: 3 })) },
    { mat: 'rock', geo: fit(solid(earth, { metres: 2 })) },
  ];
};

/**
 * Her altar: a slab of black stone on two rough uprights before the closed mouth of the cave, her face cut in the slab's front (a goat's, long,
 * its eyes slotted, its horns sweeping round the corners), a channel cut along its top and the stain run out of it, and the offerings of the
 * rite on it: the bowl, sheaves and fruit of the field, pods of her young split open, bones of the kid, a ring of guttered candles. 4.8 m.
 */
export const altar: ShapeFn = (p) => {
  const [W, D, H] = [2.4, 1.3, 1.6];
  const stone: THREE.BufferGeometry[] = [];
  const things: THREE.BufferGeometry[] = [];
  const wax: THREE.BufferGeometry[] = [];
  const stain: THREE.BufferGeometry[] = [];
  const glowC = mixRgb(ANOMALY[p.set?.glow ?? 'magenta'], [1, 0.8, 0.8], 0.3);
  for (const s of [-1, 1]) stone.push(lumpAt(0.62, s * 1.5, 0.5, 0, BASALT, [0.9, 1.1, 1.4], s + 3, 0.12, 1));
  stone.push(slab(4.6, 0.46, 2.3, 0, 1.3, 0, scaleRgb(BASALT, 1.2)));
  stone.push(slab(4.3, 0.06, 0.18, 0, 1.56, 0, [0.06, 0.05, 0.05])); // the channel along its top
  // her face in its front: the long head, two slotted eyes, the muzzle, the horns round the corners
  const fz = 1.16;
  stone.push(lumpAt(0.36, 0, 1.24, fz, scaleRgb(BASALT, 1.4), [0.8, 0.45, 0.3], 7, 0.08, 1));
  for (const s of [-1, 1]) {
    stone.push(slab(0.2, 0.05, 0.06, s * 0.2, 1.36, fz + 0.12, [0.03, 0.03, 0.03], 0, 0, s * 0.25)); // its eye, slotted as a goat's
    stone.push(tube([[s * 0.28, 1.44, fz + 0.06], [s * 0.9, 1.48, fz + 0.1], [s * 1.6, 1.34, fz + 0.08], [s * 2.05, 1.2, fz - 0.1], [s * 2.25, 1.24, fz - 0.6]], (t) => 0.09 * (1 - t * 0.6), 5, scaleRgb(BASALT, 1.5), { steps: 18 }));
  }
  // what ran out of the channel, down the front and pooled before it
  stone.push(slab(0.24, 0.5, 0.03, 0.35, 1.26, 1.19, [0.16, 0.03, 0.04]), slab(0.12, 0.3, 0.03, -0.55, 1.3, 1.19, [0.14, 0.03, 0.04]));
  // the offerings
  things.push(turned([[0.12, 1.56], [0.32, 1.66], [0.36, 1.78], [0.3, 1.8]], 12, [0.36, 0.3, 0.22]).translate(-0.5, 0, 0.1)); // the bowl
  for (let k = 0; k < 3; k++) things.push(tube([[0.8 + k * 0.12, 1.55, -0.6], [1.1 + k * 0.08, 1.6, 0], [1.5 + k * 0.1, 1.58, 0.4]], 0.07, 4, [0.62, 0.52, 0.28], { steps: 4 })); // sheaves
  for (let k = 0; k < 5; k++) things.push(lumpAt(0.1, -1.6 + k * 0.18, 1.62, -0.5 + (k % 2) * 0.2, [[0.5, 0.12, 0.14], [0.6, 0.4, 0.12], [0.36, 0.1, 0.2]][k % 3] as unknown as Rgb, [1, 1, 1], k, 0.1, 0)); // fruit of the field
  things.push(lumpAt(0.26, -1.4, 1.74, 0.45, [0.82, 0.4, 0.55], [1, 1.5, 1], 5, 0.12, 1)); // a pod of her young, split
  stain.push(lumpAt(0.1, -1.4, 1.74, 0.62, glowC, [1, 2.2, 0.6], 6, 0.1, 0));
  stain.push(slab(4.1, 0.06, 0.1, 0, 1.6, 0, scaleRgb(glowC, 0.55))); // what is in the channel, lit of itself
  things.push(lumpAt(0.12, 0.3, 1.64, 0.5, [0.78, 0.74, 0.64], [1.4, 0.8, 1], 8, 0.1, 1)); // the kid's skull, its two small horns
  for (const s of [-1, 1]) things.push(tube([[0.3 + s * 0.06, 1.7, 0.5], [0.3 + s * 0.12, 1.82, 0.44], [0.3 + s * 0.16, 1.86, 0.36]], 0.02, 4, [0.7, 0.64, 0.54], { steps: 3 }));
  for (let k = 0; k < 4; k++) things.push(tube([[0.6 + k * 0.1, 1.57, 0.6 - k * 0.1], [0.9 + k * 0.1, 1.57, 0.4 - k * 0.12]], 0.025, 4, [0.76, 0.72, 0.62], { steps: 1 })); // its bones
  // candles guttered on the slab's corners and at its foot, black wax run down
  const candles: readonly V3[] = [[-2.1, 1.53, 0.9], [-2.1, 1.53, -0.9], [2.1, 1.53, 0.9], [2.1, 1.53, -0.9], [-1.4, 0, 1.6], [1.6, 0, 1.5], [0.2, 0, 1.9]];
  for (const [i, [x, y, z]] of candles.entries()) wax.push(turned([[0.1, 0], [0.12, 0.04], [0.06, 0.08], [0.06, 0.18 + pick(p.seed, i) * 0.3]], 8, [0.12, 0.1, 0.1]).translate(x, y, z));
  const fit = (q: THREE.BufferGeometry): THREE.BufferGeometry => q.scale(p.w / W, p.h / (H + 0.3), p.d / D);
  const k3 = [p.w / W, p.h / (H + 0.3), p.d / D] as const;
  const out: Piece[] = [
    { mat: 'rock', geo: fit(solid(stone, { metres: 1 })) },
    { mat: 'bone', geo: fit(solid(things, { metres: 0.5 })) },
    { mat: 'wax', geo: fit(solid(wax, { metres: 0.5 })) },
    { mat: 'glow', geo: fit(solid(stain, { metres: 0.5 })) },
  ];
  for (const [i, [x, y, z]] of candles.entries()) if (i % 2 === 0) out.push({ mat: 'glow', ...candleFire('torch', [[x * k3[0], (y + 0.18 + pick(p.seed, i) * 0.3) * k3[1], z * k3[2]]], 0.8) });
  out.push({ mat: 'glow', ...bowlFire('fire', [-0.5 * k3[0], 1.8 * k3[1], 0.1 * k3[2]], 0.27 * Math.min(k3[0], k3[2])) }); // the fire in the bowl, that lights her face from above
  return out;
};

export const SHUB_SHAPES: Readonly<Record<string, ShapeFn>> = { sn_young: young, sn_horn: horn, sn_altar: altar };
