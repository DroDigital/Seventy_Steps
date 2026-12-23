/**
 * R'lyeh built ("The Call of Cthulhu", III; 2026-12-12; world/places/cthulhu.ts stands these): the Great Door, "the immense carved door
 * with the now familiar squid-dragon bas-relief ... like a great barn-door", known for a door by "the ornate lintel, threshold, and jambs
 * around it", which "balanced" and gave "inward at the top"; the "great carven monolith" of the citadel; the "greenish stone blocks" of
 * "unbelievable size" whose angles are wrong, weed on them; and the "angle of masonry which shouldn't have been there; an angle which
 * was acute, but behaved as if it were obtuse". What moves: the door's leaf, balanced and stirring; the weed, as if the sea had not gone;
 * the two walls of the angle, which do not hold still. Each in its own frame, feet at the origin, its front toward +z. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tileUv, tint } from '../meshKit';
import { moving, type Move } from '../motion';
import { ANOMALY, mixRgb, scaleRgb, type Rgb } from '../palette';
import { roughen, topCoat } from '../propKit';
import type { Piece } from '../propShapes';
import { prism } from '../workKit';
import { merged, rnd, signs, tube, wrongBlock, type V3 } from './placesDKit';
import type { ShapeFn } from './types';

const GREEN_STONE: Rgb = [0.34, 0.5, 0.42]; // "greenish stone"
const OOZE: Rgb = [0.16, 0.24, 0.2];
const WEED: Rgb = [0.1, 0.2, 0.13];
const SLIME: Rgb = scaleRgb(ANOMALY.green, 0.5); // the green light in the stone
const DARK: Rgb = [0.015, 0.03, 0.025]; // "a darkness almost material"
const toneOf = (p: Prop, k = 1): Rgb => scaleRgb(p.set?.tint ? mixRgb(GREEN_STONE, p.set.tint, 0.5) : GREEN_STONE, k);

/** A strand of weed hanging from (x, y, z) down `len`, as a flat ribbon that wavers; it sways about its root. `from`: the points of the stone it trails over to there (2026-12-22: it hung a hand's breadth off its block, from nothing). */
function weed(x: number, y: number, z: number, len: number, seed: number, axis: readonly [number, number, number] = [1, 0, 0], from: readonly V3[] = []): THREE.BufferGeometry {
  const n = 7;
  const path: V3[] = [...from, ...Array.from({ length: n }, (_, i): V3 => {
    const t = i / (n - 1);
    return [x + Math.sin(t * 4 + seed) * 0.22 * t, y - len * t, z + Math.cos(t * 3 + seed * 1.7) * 0.18 * t];
  })];
  const g = tube(path, [...from.map((_, i) => 0.08 + i * 0.08), from.length ? 0.2 : 0.06, 0.2, 0.26, 0.24, 0.2, 0.14, 0.03], 5, scaleRgb(WEED, 0.8 + 0.5 * rnd(seed, 1)), 0.3);
  return moving(g, { pivot: [x, y, z], axis, swing: 0.07 + 0.05 * rnd(seed, 2), rate: 0.35 + 0.25 * rnd(seed, 3), phase: seed * 1.3 });
}

/** The squid-dragon of the bas-reliefs, `s` metres to its unit, standing on y = 0 and flattened against the plane z = 0 (its back sunk in it): the pulpy tentacled head, the scaly rubbery body crouched, the prodigious claws, the long narrow wings behind. */
function squidDragon(s: number, c: Rgb, seed: number): { stone: THREE.BufferGeometry[]; eyes: THREE.BufferGeometry[] } {
  const stone: THREE.BufferGeometry[] = [];
  const ball = (r: number, sx: number, sy: number, x: number, y: number, k = 1): void => void stone.push(tint(tileUv(new THREE.SphereGeometry(r * s, 14, 10).scale(sx, sy, 1).translate(x * s, y * s, 0), 2, 2), scaleRgb(c, k)));
  ball(1.5, 1.25, 1.05, 0, 3.1, 0.92); // the bloated body, crouched
  ball(1.0, 1, 0.8, -1.5, 1.2, 0.84); // its knees drawn up
  ball(1.0, 1, 0.8, 1.5, 1.2, 0.84);
  ball(1.25, 1.1, 1.15, 0, 5.9, 1.06); // the head
  for (const e of [-1, 1]) {
    stone.push(tube([[e * 1.5 * s, 4.2 * s, 0], [e * 2.5 * s, 3.2 * s, 0.1 * s], [e * 2.3 * s, 1.7 * s, 0.2 * s], [e * 1.7 * s, 0.5 * s, 0.25 * s]], [0.5 * s, 0.45 * s, 0.38 * s, 0.3 * s], 7, scaleRgb(c, 0.96))); // an arm folded to the knee
    for (let k = -1; k <= 1; k++) stone.push(tint(tileUv(new THREE.ConeGeometry(0.11 * s, 0.7 * s, 5).rotateZ(Math.PI).translate((e * 1.7 + k * 0.26) * s, 0.36 * s, 0.25 * s), 1, 1), scaleRgb(c, 1.15))); // the claws
    // a wing: narrow, ribbed, rising behind the shoulder
    const wing: [number, number][] = [[e * 1.2, -4.4], [e * 3.2, -8.9], [e * 3.9, -6.6], [e * 4.4, -4.2], [e * 3.5, -2.4], [e * 2.2, -2.9]];
    stone.push(prism((e > 0 ? wing : [...wing].reverse()).map(([x, y]) => [x * s, y * s] as [number, number]), -0.5 * s, 0.25 * s, 1, scaleRgb(c, 0.74), true).rotateX(Math.PI / 2));
    for (const [x, y] of [[3.2, 8.9], [3.9, 6.6], [4.4, 4.2]]) stone.push(tube([[e * 1.4 * s, 4.6 * s, 0.2 * s], [e * x * s, y * s, 0.3 * s]], [0.16 * s, 0.07 * s], 5, scaleRgb(c, 0.98)));
  }
  for (let k = 0; k < 7; k++) { // the feelers of the face
    const x = (k - 3) * 0.34;
    const len = 2.3 + 1.6 * rnd(seed, k) - Math.abs(k - 3) * 0.25;
    const sway = (rnd(seed + 9, k) - 0.5) * 1.2;
    stone.push(tube([[x * s, 5.5 * s, 0.6 * s], [(x * 1.3 + sway * 0.3) * s, (5.4 - len * 0.5) * s, 0.9 * s], [(x * 1.5 + sway) * s, (5.4 - len) * s, 0.7 * s]], [0.2 * s, 0.15 * s, 0.05 * s], 6, scaleRgb(c, 1.1 - (k % 2) * 0.14)));
  }
  const eyes = [-1, 1].map((e) => tint(new THREE.SphereGeometry(0.17 * s, 8, 6).scale(1.5, 0.6, 1).rotateZ(e * 0.35).translate(e * 0.62 * s, 6.25 * s, 1.14 * s), SLIME));
  return { stone, eyes };
}

/** Flattens a group built about z = 0 to `k` of its depth and seats its back `sink` behind the face at z. */
const flatten = (geos: THREE.BufferGeometry[], k: number, z: number): THREE.BufferGeometry[] => geos.map((g) => g.scale(1, 1, k).translate(0, 0, z));

/**
 * The Great Door: two jambs of coursed blocks, an ornate lintel of three courses with its frieze, a threshold, and in them the one leaf,
 * carved with the squid-dragon between bands of hieroglyphs, balanced and given inward at the top, the dark behind it and a green light
 * in its seams; weed hangs from the lintel. `p.w` its half breadth, `p.d` its half depth, `p.h` its height.
 */
export const door: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = toneOf(p);
  const jamb = W * 0.36; // a jamb's breadth
  const open = W - jamb; // half the doorway
  const lintel = H * 0.2;
  const sill = 0.7;
  const still: THREE.BufferGeometry[] = [];
  const carved: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  // the jambs: five courses each, no two set square on one another
  for (const e of [-1, 1]) {
    let y = 0;
    for (let k = 0; k < 5; k++) {
      const h = ((H - lintel) / 5) * (k === 4 ? 1 : 0.9 + 0.2 * rnd(p.seed, k + (e > 0 ? 10 : 0)));
      const top = k === 4 ? H - lintel : y + h;
      still.push(wrongBlock(jamb * (1.02 - k * 0.012), top - y, D * 2 * (1 - k * 0.03), e * (open + jamb / 2), y, 0, scaleRgb(c, 0.74 + 0.1 * ((k + (e > 0 ? 1 : 0)) % 3)), { sx: e * (rnd(p.seed, k + 20) - 0.4) * 0.3, twist: (rnd(p.seed, k + 30) - 0.5) * 0.05, taper: 0.985 }));
      carved.push(...signs(e * (open + jamb / 2) - jamb * 0.36, e * (open + jamb / 2) + jamb * 0.36, y + (top - y) * 0.5, Math.min(1.5, jamb * 0.2), p.seed + k * 7 + (e > 0 ? 50 : 0), scaleRgb(c, 0.42), 0.14).map((g) => g.translate(0, 0, D * (1 - k * 0.03) - 0.02)));
      y = top;
    }
    // a pilaster of bas-reliefs down the doorway's side of each jamb
    carved.push(tint(tileUv(new THREE.BoxGeometry(0.5, H - lintel - sill, 0.3).translate(e * (open + 0.25), sill + (H - lintel - sill) / 2, D - 0.2), 0.5, H / 2), scaleRgb(c, 1.12)));
  }
  // the lintel: three courses across both jambs, each wider than the last, a frieze of signs and a cornice
  for (let k = 0; k < 3; k++) {
    still.push(wrongBlock((W + k * 0.5) * 2, lintel / 3, D * (2 + k * 0.18), 0, H - lintel + (k * lintel) / 3, 0, scaleRgb(c, 0.86 + k * 0.08), { twist: (k - 1) * 0.012, cell: 4 }));
    carved.push(...signs(-W * 0.92, W * 0.92, H - lintel + ((k + 0.5) * lintel) / 3, lintel * 0.2, p.seed + 200 + k * 13, scaleRgb(c, k === 1 ? 1.25 : 0.42), 0.16).map((g) => g.translate(0, 0, D * (1 + k * 0.09) - 0.02)));
  }
  glow.push(...signs(-open * 0.8, open * 0.8, H - lintel + lintel * 0.5, lintel * 0.16, p.seed + 300, SLIME, 0.08).filter((_, i) => i % 3 === 0).map((g) => g.translate(0, 0, D * 1.09 + 0.12)));
  // the threshold, and the dark behind the leaf
  still.push(wrongBlock(open * 2 + 1, sill, D * 2, 0, 0, 0, scaleRgb(c, 0.66), { cell: 4 }), tint(tileUv(new THREE.BoxGeometry(open * 2 + 0.6, H - lintel - sill + 0.4, 0.3).translate(0, sill + (H - lintel - sill) / 2, -D * 0.72), 1, 1), DARK));
  // the green light in the seams: down either side of the leaf and across its head, behind its face
  for (const e of [-1, 1]) glow.push(tint(tileUv(new THREE.BoxGeometry(0.34, H - lintel - sill, 0.2).translate(e * (open - 0.12), sill + (H - lintel - sill) / 2, -D * 0.2), 1, 1), SLIME));
  glow.push(tint(tileUv(new THREE.BoxGeometry(open * 2, 0.9, 0.2).translate(0, H - lintel - 0.5, -D * 0.5), 1, 1), scaleRgb(ANOMALY.green, 0.85))); // the gap where the leaf gives inward at its head: the brightest of the green, what reads of the door across the lagoon

  // the leaf, in its own frame (its foot's hinge on the origin), then given inward at the top
  const [lw, lh, lt] = [open * 2 - 0.5, H - lintel - sill - 0.5, Math.min(1.4, D * 0.5)];
  const leafStone: THREE.BufferGeometry[] = [wrongBlock(lw, lh, lt, 0, 0, 0, scaleRgb(c, 0.8), { cell: 3.5 })];
  const leafCarved: THREE.BufferGeometry[] = [];
  const face = lt / 2;
  for (const [y, hh] of [[lh * 0.03, lh * 0.05], [lh * 0.92, lh * 0.05]] as const) leafStone.push(tint(tileUv(new THREE.BoxGeometry(lw - 0.08, hh, 0.36).translate(0, y + hh / 2, face), lw, hh), scaleRgb(c, 0.98))); // rails across its foot and head
  for (const e of [-1, 1]) leafStone.push(tint(tileUv(new THREE.BoxGeometry(lw * 0.05, lh * 0.84, 0.36).translate(e * (lw * 0.475 - 0.04), lh * 0.5, face), 1, lh), scaleRgb(c, 0.98))); // stiles
  for (const [k, y] of [lh * 0.115, lh * 0.2, lh * 0.8, lh * 0.875].entries()) leafCarved.push(...signs(-lw * 0.43, lw * 0.43, y, lh * 0.045, p.seed + 400 + k * 17, scaleRgb(c, k % 2 ? 0.4 : 1.2), 0.12).map((g) => g.translate(0, 0, face - 0.02)));
  const s = Math.min(lw / 10.5, (lh * 0.52) / 9.4);
  const figure = squidDragon(s, scaleRgb(c, 1.08), p.seed);
  leafStone.push(...flatten(figure.stone, 0.42, face - 0.1 * s).map((g) => g.translate(0, lh * 0.25, 0)));
  const eyes = figure.eyes.map((g) => g.scale(1, 1, 0.42).translate(0, lh * 0.25, face - 0.1 * s));
  // a disc of the stars behind its head, and courses of ooze run down from it
  leafCarved.push(tint(tileUv(new THREE.TorusGeometry(2.6 * s, 0.14 * s, 6, 28).translate(0, lh * 0.25 + 6 * s, face + 0.04), 4, 1), scaleRgb(c, 1.2)));
  for (let k = 0; k < 9; k++) {
    const x = (rnd(p.seed + 60, k) - 0.5) * lw * 0.9;
    const len = lh * (0.12 + 0.3 * rnd(p.seed + 61, k));
    leafCarved.push(tint(tileUv(new THREE.BoxGeometry(0.16 + 0.2 * rnd(p.seed + 62, k), len, 0.06).translate(x, lh * 0.97 - len / 2, face + 0.03), 0.2, len), OOZE));
  }
  const tilt = -0.055;
  const hinge: Move = { pivot: [0, sill, D * 0.1], axis: [1, 0, 0], swing: 0.011, rate: 0.21, phase: p.seed };
  const stand = (geos: THREE.BufferGeometry[]): THREE.BufferGeometry => moving(merged(geos).rotateX(tilt).translate(0, sill, D * 0.1), hinge);

  // weed from the lintel's lip and the jambs' shoulders
  const strands: Piece[] = [];
  for (let k = 0; k < 11; k++) {
    const x = (k / 10 - 0.5) * W * 1.9;
    const inDoor = Math.abs(x) < open;
    const lip = D * (inDoor ? 1.02 : 1.04) + 0.15;
    strands.push({ mat: 'cloth', geo: weed(x, H - lintel + 0.1, lip, (inDoor ? 2.5 : 4) + 5 * rnd(p.seed + 70, k), p.seed + k, [1, 0, 0], [[x, H - lintel + 0.6, lip - 0.45], [x, H - lintel + 0.4, lip - 0.12]]) });
  }
  return [
    { mat: 'slab', geo: merged(still) },
    { mat: 'dressing', geo: merged(carved) },
    { mat: 'glow', geo: merged(glow) },
    { mat: 'slab', geo: stand(leafStone) },
    { mat: 'dressing', geo: stand(leafCarved) },
    { mat: 'glow', geo: stand(eyes) },
    ...strands,
  ];
};

/**
 * The great carven monolith that crowns the citadel: four courses, each turned and leaned from the one under it, so that no line of it
 * runs true from foot to head; bands of hieroglyphs lit green on every course, the squid-dragon cut in its second, a broken head.
 */
export const monolith: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = toneOf(p, 0.82);
  const stone: THREE.BufferGeometry[] = [];
  const carved: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const shares = [0.3, 0.27, 0.24, 0.19];
  let [y, x, z, yaw] = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const h = H * shares[k]!;
    const [w, d] = [W * 2 * (1 - k * 0.17), D * 2 * (1 - k * 0.15)];
    const [sx, sz] = [(rnd(p.seed, k) - 0.35) * W * 0.34, (rnd(p.seed, k + 5) - 0.5) * D * 0.3];
    const group: THREE.BufferGeometry[] = [wrongBlock(w, h, d, 0, 0, 0, scaleRgb(c, 0.78 + 0.1 * (k % 2)), { sx, sz, taper: 0.9, twist: (k % 2 ? -1 : 1) * 0.1, cell: Math.max(4, h / 5) })];
    const marks: THREE.BufferGeometry[] = [];
    const lit: THREE.BufferGeometry[] = [];
    for (const [r, t] of [0.2, 0.5, 0.8].entries()) { // bands of signs on its front and back, following its lean
      const k1 = 1 - 0.1 * t;
      const band = (side: 1 | -1, to: THREE.BufferGeometry[], col: Rgb, pick: (i: number) => boolean): void => void to.push(...signs(-w * 0.4 * k1, w * 0.4 * k1, h * t, Math.min(h * 0.07, w * 0.12), p.seed + k * 31 + r * 7 + (side > 0 ? 0 : 99), col, 0.3).filter((_, i) => pick(i)).map((g) => (side > 0 ? g : g.rotateY(Math.PI)).translate(sx * t, 0, side * ((d / 2) * k1 - 0.08) + sz * t)));
      for (const side of [1, -1] as const) {
        band(side, marks, scaleRgb(c, 0.4), (i) => i % 4 !== 1);
        band(side, lit, SLIME, (i) => i % 4 === 1);
      }
    }
    if (k === 1) { // the Thing itself, cut in the second course
      const s = Math.min(w / 11, h / 13);
      const fig = squidDragon(s, scaleRgb(c, 1.15), p.seed + 3);
      group.push(...flatten(fig.stone, 0.45, (d / 2) * 0.95).map((g) => g.translate(sx * 0.4, h * 0.3, sz * 0.4)));
      lit.push(...fig.eyes.map((g) => g.scale(1, 1, 0.45).translate(sx * 0.4, h * 0.3, (d / 2) * 0.95 + sz * 0.4)));
    }
    const place = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(yaw).translate(x, y - (k ? 0.4 : 0), z);
    stone.push(...group.map(place));
    carved.push(...marks.map(place));
    glow.push(...lit.map(place));
    [x, z] = [x + (sx * Math.cos(yaw) + sz * Math.sin(yaw)) * 0.7, z + (-sx * Math.sin(yaw) + sz * Math.cos(yaw)) * 0.7];
    y += h;
    yaw += (rnd(p.seed, k + 40) - 0.5) * 0.7;
  }
  // its head: broken, three shards standing from the last course
  for (let k = 0; k < 3; k++) stone.push(wrongBlock(W * 0.34, H * (0.04 + 0.03 * k), D * 0.4, x + (k - 1) * W * 0.3, y - 0.6, z + (rnd(p.seed, 50 + k) - 0.5) * D * 0.4, scaleRgb(c, 0.9), { sx: (k - 1) * 0.8, taper: 0.3 + 0.2 * k, twist: 0.4 }));
  return [{ mat: 'slab', geo: merged(stone) }, { mat: 'dressing', geo: merged(carved) }, { mat: 'glow', geo: merged(glow) }];
};

/**
 * A block of the city's masonry: three courses of green stone of unbelievable size, each leaned its own way and none square, mud and
 * weed on its head, a seam of the green light in one joint, weed hanging from its shoulder (`v` 1: bare of weed, for what stands far off).
 */
export const block: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = toneOf(p);
  const stone: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const lean = (rnd(p.seed, 1) - 0.5) * 0.18 * Math.min(H, W * 3);
  const cuts = [0, 0.38 + 0.1 * rnd(p.seed, 2), 0.72 + 0.08 * rnd(p.seed, 3), 1];
  for (let k = 0; k < 3; k++) {
    const [y0, y1] = [H * cuts[k]!, H * cuts[k + 1]!];
    const inset = 1 - k * 0.05 - 0.04 * rnd(p.seed, 4 + k);
    const g = wrongBlock(W * 2 * inset, y1 - y0 + (k ? 0.3 : 0), D * 2 * inset, lean * cuts[k]! + (k ? (rnd(p.seed, 7 + k) - 0.5) * W * 0.16 : 0), y0 - (k ? 0.3 : 0), k ? (rnd(p.seed, 10 + k) - 0.5) * D * 0.14 : 0, scaleRgb(c, 0.72 + 0.12 * ((k + p.seed) % 3)), { sx: lean * (cuts[k + 1]! - cuts[k]!), sz: (rnd(p.seed, 13 + k) - 0.5) * D * 0.2, twist: (rnd(p.seed, 16 + k) - 0.5) * 0.12, taper: 0.97 });
    stone.push(k === 2 ? topCoat(g, OOZE, 0.9) : g);
  }
  // rubble at its foot, fallen from it
  for (let k = 0; k < 3; k++) stone.push(tint(tileUv(roughen(new THREE.DodecahedronGeometry(0.5 + 0.5 * rnd(p.seed, 20 + k), 0).scale(1.3, 0.7, 1), 0.2, p.seed + k).translate((rnd(p.seed, 23 + k) - 0.5) * W * 1.6, 0.2, D * (0.75 + 0.2 * rnd(p.seed, 26 + k)) * (k % 2 ? 1 : -1)), 1.5, 1.5), scaleRgb(c, 0.6)));
  const out: Piece[] = [{ mat: 'slab', geo: merged(stone) }];
  if (p.set?.glow) {
    const y = H * cuts[1]!;
    glow.push(tint(tileUv(new THREE.BoxGeometry(W * 1.5, 0.12, 0.12).translate(lean * cuts[1]!, y - 0.08, D * 0.97), 1, 1), SLIME), tint(tileUv(new THREE.BoxGeometry(0.12, H * 0.2, 0.12).translate(lean * cuts[1]! + W * 0.3, y - H * 0.1, D * 0.97), 1, 1), scaleRgb(SLIME, 0.7)));
    out.push({ mat: 'glow', geo: merged(glow) });
  }
  if (p.set?.v !== 1) {
    const n = 2 + Math.floor(rnd(p.seed, 30) * 3);
    for (let k = 0; k < n; k++) {
      const side = rnd(p.seed, 31 + k) < 0.5 ? 1 : -1;
      const [x, len] = [lean + (rnd(p.seed, 34 + k) - 0.5) * W * 1.5, Math.min(H * 0.6, 2 + 4 * rnd(p.seed, 37 + k))];
      out.push({ mat: 'cloth', geo: weed(x, H - 0.2, side * (D * 0.93 + 0.12), len, p.seed + k * 3, [1, 0, 0], [[x, H - 0.04, side * D * 0.55], [x, H + 0.04, side * D * 0.8]]) });
    }
  }
  return out;
};

/**
 * The angle that should not be there: two walls of the green stone meeting far too sharply, their faces shaded as an open corner's are
 * (lightest in the throat, where an acute one is darkest), and neither holding still: each turns a little about the edge they share,
 * one against the other, so the eye cannot say how wide the angle is. The throat is toward +z; `p.w`, `p.d` its box, `p.h` its height.
 */
export const angle: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = toneOf(p);
  const len = Math.hypot(W, D * 2) * 0.96;
  const half = Math.atan2(W, D * 2) * 0.82; // each wall's turn from the throat's line
  const out: Piece[] = [];
  const apex: V3 = [0, 0, -D + 0.6];
  for (const e of [-1, 1]) {
    const wall: THREE.BufferGeometry[] = [];
    const carved: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 3; k++) { // three courses, the throat's end brightest
      const [y0, y1] = [(H * k) / 3, (H * (k + 1)) / 3 - (k === 2 ? rnd(p.seed, k + (e > 0 ? 3 : 0)) * H * 0.12 : 0)];
      const g = wrongBlock(1.5 - k * 0.2, y1 - y0, len, 0, y0, len / 2, scaleRgb(c, 0.8 + 0.08 * k), { sx: e * 0.3 * (k - 1), twist: e * 0.02, cell: 3 });
      const col = g.getAttribute('color');
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i++) { const t = 1.25 - 0.6 * Math.min(1, Math.max(0, pos.getZ(i) / len)); col.setXYZ(i, col.getX(i) * t, col.getY(i) * t, col.getZ(i) * t); }
      wall.push(g);
    }
    for (const side of [-1, 1]) carved.push(...signs(side > 0 ? -(len - 1) : 1.5, side > 0 ? -1.5 : len - 1, H * 0.52, H * 0.07, p.seed + (e > 0 ? 40 : 0) + side, scaleRgb(c, 0.4), 0.1).map((g) => g.rotateY((side * Math.PI) / 2).translate(side * 0.63, 0, 0))); // (on both faces of its middle course)
    const turn = (g: THREE.BufferGeometry): THREE.BufferGeometry => moving(g.rotateY(e * half).translate(apex[0], apex[1], apex[2]), { pivot: apex, axis: [0, 1, 0], swing: 0.035, rate: 0.27, phase: e > 0 ? 0 : Math.PI });
    out.push({ mat: 'slab', geo: turn(merged(wall)) }, { mat: 'dressing', geo: turn(merged(carved)) });
  }
  // the stone they turn on, and the green light in the throat
  out.push({ mat: 'slab', geo: wrongBlock(1.8, H * 1.04, 1.8, apex[0], 0, apex[2], scaleRgb(c, 0.7), { twist: 0.5, taper: 0.7 }) });
  out.push({ mat: 'glow', geo: tint(tileUv(new THREE.BoxGeometry(0.16, H * 0.8, 0.16).translate(0, H * 0.45, apex[2] + 1.05), 1, 1), SLIME) });
  return out;
};

export const RLYEH: Readonly<Record<string, ShapeFn>> = { rly_door: door, rly_monolith: monolith, rly_block: block, rly_angle: angle };
