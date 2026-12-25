/**
 * The blueprints of the farther Outer Dark (data/monumentsDream.ts): the Gate of Spheres' great key, its three pillars of what was, is
 * and is to come, and its court of mirrors; the Court's pit, its unlighted chambers and its spiral of rising pillars about the stone in
 * its band. None repeats what a horror's own place there is built of. Each lays its ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { brazier, column, edgeStair, hall, paving, postRing, roundWall } from './common';

const RAD = Math.PI / 180;

/** A key the height of a steeple, stood on its bit in a slab: the shaft, the bow that is a ring, the wards. */
export function greatKey(k: Kit): void {
  const silver = [0.66, 0.68, 0.76] as const;
  k.radius = 19;
  k.ground = paving('slab', [0.42, 0.46, 0.58], { rays: 7, heart: 0.34 });
  k.mound([[5.4, 5.4], [5.4, -5.4], [-5.4, -5.4], [-5.4, 5.4]], 1, 2.4);
  edgeStair(k, 5.4, 2.4, 1, 0, 5);
  k.built('work_column', 0, 0, [0.75, 0.75, 15], { y: 1, v: 0, round: true, stuff: 'metal', tint: silver });
  k.built('work_ring', 0, 0, [3.7, 0.6, 7.4], { y: 15.4, walk: true, face: 0, tint: silver, glow: k.spec.glow ?? 'purple' });
  for (const y of [2.4, 4.6]) k.built('work_wall', 0, -1.7, [1.2, 0.36, 1.3], { y, walk: true, face: 0, stuff: 'metal', tint: silver });
  k.ring(7, 11, (a, c, deg) => k.built('hexped', a, c, [1, 1, 1.5], { round: true, face: deg, glow: k.spec.glow }), { start: 25 });
  for (const s of [-1, 1]) brazier(k, 9.6, s * 3.4);
  k.chest(2.6, 2.6);
  k.flask(2.6, -2.6);
  for (const [a, c] of [[3.4, 0], [-3.4, 0], [0, 3.6], [0, -3.6], [8, 0], [-8, 0], [0, 8], [0, -8]] as const) k.post(a, c);
}

/** Three pillars in a row: one fallen, one whole, one not yet built, only its scaffold standing. */
export function threeAges(k: Kit): void {
  k.radius = 21;
  k.ground = paving('slab', [0.42, 0.46, 0.58], { gain: 1.1 });
  k.mound([[5, 15], [5, -15], [-5, -15], [-5, 15]], 0.9, 2.4);
  edgeStair(k, 5, 2.4, 0.9, 0, 9);
  column(k, 0, 10, 2.3, 13, { y: 0.9, v: 3 }); // what was
  for (const [a, c, turn] of [[9, 13, 70], [-9, 14.5, 20]] as const) k.model('pd_pillar_fallen', a, c, { s: 2.2, face: turn, round: false, keep: 0.4 });
  column(k, 0, 0, 2.3, 25, { y: 0.9, v: 0, glow: k.spec.glow }); // what is
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.built('work_column', e * 2, -10 + s * 2, [0.16, 0.16, 25], { y: 0.9, v: 1, stuff: 'wood', round: true }); // what is to come: its scaffold
  for (const y of [7, 13, 19, 25]) for (const [a, c, face, w] of [[2, -10, 0, 2.2], [-2, -10, 0, 2.2], [0, -8, 90, 2.2], [0, -12, 90, 2.2]] as const) k.built('work_lintel', a, c, [w, 0.1, 0.2], { y, walk: true, face, stuff: 'wood', glow: k.spec.glow });
  k.built('hexped', 4, 0, [1.2, 1.2, 1.3], { y: 0.9, round: true });
  for (const s of [-1, 1]) brazier(k, 11, s * 5);
  k.chest(3.4, 4.6);
  k.flask(3.4, -4.6);
  for (const [a, c] of [[9, 0], [3.6, 7], [3.6, -7], [-3.6, 5], [-3.6, -5], [13, 6], [13, -6], [-9, 0]] as const) k.post(a, c);
}

/** A ring of seven tall mirrors in their frames, all turned to the middle. */
export function mirrorRing(k: Kit): void {
  k.radius = 20;
  k.ground = paving('slab', [0.42, 0.46, 0.58], { rays: 9, heart: 0.3 });
  k.ring(7, 12, (a, c, deg) => {
    const [ua, uc] = [-Math.sin(deg * RAD), Math.cos(deg * RAD)];
    for (const s of [-1, 1]) column(k, a + ua * s * 2.9, c + uc * s * 2.9, 0.5, 9, { v: 1, glow: k.spec.glow });
    k.built('work_lintel', a, c, [3.7, 0.55, 1], { y: 9, walk: true, face: deg, glow: k.spec.glow });
    k.model('ph_mirror', a, c, { s: 2.3, y: 0.9, face: deg + 180, keep: 0.6 });
    k.built('work_wall', a, c, [2.6, 0.3, 0.9], { face: deg });
  }, { start: 180 / 7 });
  k.built('hexped', 0, 0, [1.4, 1.4, 1.4], { round: true, glow: k.spec.glow });
  k.chest(3, 0);
  k.flask(-3, 1.4);
  postRing(k, 8, 6, [0, 0], 0);
}

/** A pit in three falling rings to a light at its foot, broken walls on each ring, leaning stones about its lip. */
export function vortexPit(k: Kit): void {
  k.radius = 24;
  k.paved = 21;
  k.ground = paving('slab', [0.2, 0.2, 0.26], { rays: 7 });
  k.mound(17, -1.6, 2.4);
  k.mound(11.4, -3.3, 2.4);
  k.mound(5.6, -5.2, 2.4);
  roundWall(k, 14.4, 30, 1.2, 0.6, { y: -1.6, v: 3, skip: [0, 1, 6, 7, 12, 13, 18, 19, 24, 25] });
  roundWall(k, 8.8, 20, 1.2, 0.6, { y: -3.3, v: 3, skip: [2, 3, 7, 8, 12, 13, 17, 18] });
  k.ring(7, 20.4, (a, c, deg, i) => k.built('slab', a, c, [2.2, 0.8, 7 + (i % 3) * 1.5], { face: deg + 180 + (i % 2 ? 16 : -12), glow: k.spec.glow ?? 'magenta' }), { start: 26 });
  k.built('work_floor', 0, 0, [2.2, 2.2, 0.2], { y: -5.2, walk: true, lit: 'sigil', glow: k.spec.glow });
  k.chest(0, 2.4);
  k.flask(2.4, -1);
  for (const [a, c] of [[3, 0], [-3, 0], [0, -3], [7.4, 2], [-7.4, -2], [2, 7.4], [12.6, 0], [-12.6, 0]] as const) k.post(a, c);
}

/** Seven chambers of black stone with no window and no light, a doorway in each toward the middle, more piled on some of them. */
export function darkChambers(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.2, 0.2, 0.26], { gain: 1.05 });
  const room = (a: number, c: number, deg: number | null, storeys: number): void => {
    const toward = deg === null ? 'all' : Math.cos(deg * RAD) > 0.5 ? 'back' : Math.cos(deg * RAD) < -0.5 ? 'front' : 'sides';
    hall(k, a, c, 3, 3, 5.6, { roof: 'none', thick: 0.9, door: toward === 'front' || toward === 'all' ? 2.6 : 0, back: toward === 'back' || toward === 'all' ? 2.6 : 0, sides: toward === 'sides' || toward === 'all' ? 2.6 : 0 });
    k.built('work_lintel', a, c, [3.85, 3.85, 0.9], { y: 5.57, walk: true, face: 0, glow: k.spec.glow });
    for (let s = 1; s < storeys; s++) k.built('work_drum', a, c, [3.3 - s * 0.3, 3.3 - s * 0.3, 5.2], { y: 6.5 + (s - 1) * 5.2, walk: true, round: true, v: 4, face: s * 17 });
  };
  room(0, 0, null, 3);
  k.ring(6, 11.4, (a, c, deg, i) => room(a, c, deg, i % 3 === 0 ? 2 : 1), { start: 30 });
  k.chest(0, 0);
  k.flask(1.4, 1.4);
  k.ring(6, 11.4, (a, c) => k.post(a, c), { start: 30 });
  for (const s of [-1, 1]) k.post(5.6, s * 1.2);
}

/** Pillars winding inward, each taller than the last, to the stone in its band at the middle. */
export function spiralCourt(k: Kit): void {
  k.radius = 24;
  k.ground = paving('slab', [0.2, 0.2, 0.26], { rays: 3, heart: 0.24 });
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const [r, deg] = [20.5 - 15.5 * t, 20 + t * 600];
    column(k, Math.cos(deg * RAD) * r, Math.sin(deg * RAD) * r, 0.5 + 0.45 * t, 3 + 14 * t, { v: i % 7 === 3 ? 3 : 0, glow: k.spec.glow });
  }
  k.built('work_gem', 0, 0, [1.9, 1.9, 9.5], { round: true, glow: k.spec.glow ?? 'magenta' });
  k.chest(0, 4.2);
  k.flask(3.4, -1.6);
  for (const [a, c] of [[3.4, 1], [-3.4, 0], [2.6, -3.4], [8, 3], [-8, -3], [3, 9], [-3, -9], [13, 0]] as const) k.post(a, c);
}
