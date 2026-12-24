/**
 * The blueprints of the nearer Outer Dark (data/monumentsDream.ts): the Black Wood's vault of ribs, its mother tree and its horned
 * effigy; the Pale Lattice's nave of crystal, its gnomon and its cage of beams; the Piping Dark's sound mirror, its great horn and
 * its harp. Each lays its ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { brazier, column, moundStair, onMound, paving, postRing, roundWall, row } from './common';

export function ribVault(k: Kit): void {
  k.radius = 22;
  k.ground = paving('flesh', [0.36, 0.24, 0.22], { gain: 1 });
  row([13, 0], [-11, 0], 7, (a) => {
    for (const s of [-1, 1]) k.model('px_fang_big', a, s * 7.6, { s: 1.75, face: s > 0 ? 270 : 90, round: false, dye: { bone: [0.8, 0.76, 0.66] }, keep: 0.6 });
  });
  k.model('bn_ribcage', -15.5, 0, { s: 5, face: 0, keep: 0.7 });
  k.model('sh_altar', -9, 0, { face: 90 });
  for (const [a, c, id] of [[4, 3, 'bn_pile_skull'], [-3, -3.2, 'bn_skull_pyramid'], [9, -2.6, 'bn_pile_skull'], [-6, 3.4, 'bn_skull_pyramid']] as const) k.model(id, a, c, { s: 1.6, round: true });
  for (const s of [-1, 1]) {
    k.built('skull_pole', 16, s * 3.4, [0.25, 0.25, 3], { round: true });
    k.built('horn_tree', 17.5, s * 10, [0.6, 0.6, 9], { round: true, glow: k.spec.glow });
  }
  k.chest(-5.2, 0);
  k.flask(1, -1.5);
  for (const [a, c] of [[10, 0], [5, -1.5], [0, 1.5], [-3, 0], [14.5, 0], [7.5, 1.5], [2.5, -1.6], [19, 0]] as const) k.post(a, c);
}

export function motherTree(k: Kit): void {
  k.radius = 22;
  k.ground = paving('leaves', [0.36, 0.24, 0.22], { gain: 1, rays: 7 });
  k.mound(6, 1.4, 6);
  k.model('gt_dead_9', 0, 0, { s: 3.3, y: 1, walk: true, face: 20, keep: 0.5 });
  k.built('work_drum', 0, 0, [2.3, 2.3, 7], { y: 1, round: true, stuff: 'wood', v: 9 });
  k.ring(6, 6.5, (a, c, deg) => k.model('px_root', a, c, { face: deg + 90, s: 1.1, keep: 0.5 }), { start: 30 });
  k.ring(4, 9.8, (a, c, _d, i) => k.model('px_pod', a, c, { y: -0.1, s: 1.35 + (i % 3) * 0.3, round: true, face: i * 50 }), { start: 52 }); // her pods, fallen and rooted about her foot (2026-12-22: they hung in the air, under no bough)
  k.ring(7, 16.5, (a, c) => k.built('horn_tree', a, c, [0.55, 0.55, 8], { round: true, glow: k.spec.glow }), { start: 25 });
  k.model('altar_stone', 8.6, 0, { y: onMound(8.6, 6, 6, 1.4), face: 0 });
  k.chest(10.6, 2.6);
  k.flask(8, -3);
  k.ring(8, 13.4, (a, c) => k.post(a, c), { start: 0 });
}

export function effigy(k: Kit): void {
  k.radius = 19;
  k.ground = paving('dirt', [0.36, 0.26, 0.24], { gain: 1, heart: 0.35 });
  k.mound(5.4, 1.6, 4.6);
  moundStair(k, 5.4, 4.6, 1.6, 0, 3.6);
  k.built('work_colossus', -1, 0, [5, 1.6, 15], { y: 1.6, v: 3, face: 0, glow: k.spec.glow ?? 'magenta' });
  k.ring(8, 12, (a, c) => k.built('totem', a, c, [0.7, 0.7, 4.6], { round: true }), { start: 22.5 });
  k.ring(8, 15, (a, c, _d, i) => i % 2 === 0 && k.built('skull_pole', a, c, [0.25, 0.25, 2.6], { round: true }));
  for (const [a, c] of [[3.9, 3], [4.1, -2.8]] as const) k.prop('log', a, c, [1.6, 0.25, 0.45], a * 40, 1.6);
  for (const deg of [60, 180, 300]) brazier(k, Math.cos((deg * Math.PI) / 180) * 8, Math.sin((deg * Math.PI) / 180) * 8, onMound(8, 5.4, 4.6, 1.6));
  k.chest(8.6, 0);
  k.flask(6, -3);
  postRing(k, 8, 9.6, [0, 0], 10);
}

export function gnomon(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.74, 0.76, 0.74], { rays: 12, heart: 0.2 });
  k.built('work_gnomon', -2, 0, [0.9, 9, 17], { face: 0, glow: k.spec.glow });
  k.ring(12, 16, (a, c, deg, i) => {
    k.built('work_drum', a, c, [0.9, 0.9, 1.2 + (i % 3) * 0.5], { round: true, v: 6, face: deg, glow: k.spec.glow });
  }, { start: 15 });
  for (const s of [-1, 1]) k.model('uv_hourglass', 9, s * 7.4, { s: 3, round: true, keep: 0.5 });
  k.chest(-2, 4.6);
  k.flask(-2, -4.6);
  for (const [a, c] of [[8, 0], [3, 5], [3, -5], [-8, 5], [-8, -5], [-12, 0], [12, 4], [12, -4]] as const) k.post(a, c);
}

export function lattice(k: Kit): void {
  k.radius = 19;
  k.ground = paving('slab', [0.74, 0.76, 0.74], { rays: 4, heart: 0.42 });
  k.built('work_frame', 0, 0, [7.4, 7.4, 18.4], { walk: true, glow: k.spec.glow });
  k.built('hexped', 0, 0, [1.5, 1.5, 1.5], { round: true });
  k.ring(4, 13.5, (a, c) => k.built('work_frame', a, c, [1.6, 1.6, 6.8], { walk: true, glow: k.spec.glow }), { start: 45 });
  k.ring(8, 11, (a, c, _d, i) => i % 2 === 0 && column(k, a, c, 0.4, 4, { v: 1, glow: k.spec.glow }));
  k.chest(3, 0);
  k.flask(-3, 1);
  postRing(k, 8, 5.6, [0, 0], 22);
}

export function greatHorn(k: Kit): void {
  k.radius = 20;
  k.ground = paving('gravel', [0.32, 0.3, 0.28], { rays: 9 });
  k.built('work_horn', -3, 0, [6.4, 9.5, 12], { face: 0, glow: k.spec.glow });
  k.ring(7, 14.5, (a, c) => k.model('wf_flute', a, c, { round: true, keep: 0.5 }), { arc: [50, 310] });
  for (const s of [-1, 1]) brazier(k, 10, s * 6);
  k.chest(10, 0);
  k.flask(8, 2.6);
  for (const [a, c] of [[13, 3], [13, -3], [8.6, 4.4], [8.6, -4.4], [3, 9.5], [3, -9.5], [16, 0], [-3, 11]] as const) k.post(a, c);
}

/** Two walls of crystal down a nave, rising as they go, to a wall of it across the end that holds a light. */
export function crystalNave(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.74, 0.76, 0.74], { gain: 1.05 });
  for (const s of [-1, 1]) {
    row([13, s * 6], [-9, s * 6], 5, (a, c, i) => k.built('house_crystal', a, c, [2.5, 0.9, 6 + i * 2.6], { face: s > 0 ? 270 : 90, glow: k.spec.glow }));
    column(k, 16.5, s * 3.4, 0.5, 6, { v: 1, glow: k.spec.glow });
  }
  for (const [c, h] of [[-4.4, 15], [0, 21], [4.4, 16]] as const) k.built('house_crystal', -13.6, c, [2.6, 1.1, h], { face: 0, glow: k.spec.glow });
  k.built('hexped', -8.4, 0, [1.4, 1.4, 1.4], { round: true });
  k.built('work_floor', -10.6, 0, [1.4, 0.5, 0.2], { walk: true, face: 0, lit: 'sigil' });
  k.chest(-5.8, 0);
  k.flask(2, 2);
  for (const [a, c] of [[9, 0], [4, 1.6], [-1, -1.6], [-8, 3], [-8, -3], [16.5, 0], [4, 10], [4, -10]] as const) k.post(a, c);
}

/** A great wall bent like a dish to catch a sound, buttressed behind, and the place before it where what it gathers is heard. */
export function soundMirror(k: Kit): void {
  k.radius = 22;
  k.ground = paving('gravel', [0.32, 0.3, 0.28], { rays: 9 });
  roundWall(k, 15, 24, 13.5, 2.2, { arc: [112, 248], at: [7, 0], v: 1 });
  roundWall(k, 15.6, 24, 3, 3.4, { arc: [112, 248], at: [7, 0] }); // its foot, thicker
  k.built('hexped', 7, 0, [1.3, 1.3, 1.5], { round: true, glow: k.spec.glow });
  k.ring(5, 5.4, (a, c) => k.built('work_drum', a, c, [0.8, 0.8, 1.3], { round: true, v: 6, glow: k.spec.glow }), { at: [7, 0], arc: [120, 240] });
  for (const s of [-1, 1]) {
    brazier(k, 13, s * 8);
    column(k, 0.4, s * 16.4, 0.6, 9, { v: 1, glow: k.spec.glow });
  }
  k.chest(3.6, 0);
  k.flask(5.4, 3);
  for (const [a, c] of [[9.6, 2], [9.6, -2], [2.4, 6.6], [2.4, -6.6], [-1, 3], [-1, -3], [15, 0], [-3.6, 0]] as const) k.post(a, c);
}

/** A harp the height of a steeple: a pillar, a lesser one, a neck stepping down between them, and its strings. */
export function greatHarp(k: Kit): void {
  k.radius = 19;
  k.ground = paving('slab', [0.32, 0.3, 0.28], { rays: 11, heart: 0.3 });
  k.built('work_wall', 0, 0, [8.6, 1.5, 1.6], { face: 0, v: 1 }); // the soundboard, along its foot
  column(k, 0, -7.4, 1.3, 21, { v: 0, glow: k.spec.glow });
  column(k, 0, 7.4, 1, 8.5, { v: 0 });
  [[-4.9, 19.6], [0, 15.4], [4.9, 11.2]].forEach(([c, y]) => k.built('work_lintel', 0, c!, [2.9, 0.8, 1.9], { y: y!, walk: true, face: 0, glow: k.spec.glow }));
  for (let i = 0; i < 13; i++) { // its strings, from the soundboard to the neck over them
    const c = -5.7 + i * 0.96; // (2026-12-22: the first stood inside the pillar)
    k.built('work_column', 0, c, [0.13, 0.13, (c < -2.45 ? 19.6 : c < 2.45 ? 15.4 : 11.2) - 1.6], { y: 1.6, v: 1, stuff: 'metal', walk: true, tint: [0.8, 0.82, 0.7] });
  }
  k.ring(6, 12, (a, c, deg) => k.built('work_drum', a, c, [0.8, 0.8, 1.2], { round: true, v: 6, face: deg }), { arc: [-60, 60] });
  for (const s of [-1, 1]) brazier(k, 5.6, s * 9.6);
  k.chest(3.4, 0);
  k.flask(3.4, 3.4);
  for (const [a, c] of [[5.6, 2], [5.6, -2], [3, 6], [3, -6], [9, 0], [-3.4, 3], [-3.4, -3], [14, 0]] as const) k.post(a, c);
}
