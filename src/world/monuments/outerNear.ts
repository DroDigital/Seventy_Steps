/**
 * The blueprints of the nearer Outer Dark (data/monumentsDream.ts): the Black Wood's vault of ribs, its mother tree and its horned
 * effigy; the Pale Lattice's nave of crystal, its gnomon and its cage of beams; the Piping Dark's organ, its great horn and its
 * henge of chimes. Each lays its ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { brazier, column, moundStair, paving, postRing, row } from './common';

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
  k.ring(5, 9.5, (a, c, _d, i) => k.model('px_pod', a, c, { y: 5 + (i % 3) * 2.2, s: 1.6, walk: true, face: i * 50 }), { start: 60 });
  k.ring(7, 16.5, (a, c) => k.built('horn_tree', a, c, [0.55, 0.55, 8], { round: true, glow: k.spec.glow }), { start: 25 });
  k.model('altar_stone', 8.6, 0, { face: 0 });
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
  for (const [a, c] of [[4.6, 3.4], [5, -3.2]] as const) k.prop('log', a, c, [1.6, 0.25, 0.45], a * 40);
  for (const deg of [60, 180, 300]) brazier(k, Math.cos((deg * Math.PI) / 180) * 8, Math.sin((deg * Math.PI) / 180) * 8);
  k.chest(8.6, 0);
  k.flask(6, -3);
  postRing(k, 8, 9.6, [0, 0], 10);
}

export function crystalNave(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.74, 0.76, 0.74], { gain: 1.1 });
  for (const s of [-1, 1]) {
    row([12, s * 6], [-8, s * 6], 4, (a, c, i) => k.built('house_crystal', a, c, [2.6, 0.9, 7 + i * 1.6], { face: s > 0 ? 270 : 90, glow: k.spec.glow }));
    k.model('px_prism', -13, s * 5.5, { s: 2, face: s * 20, round: true, keep: 0.5 });
    row([15.5, s * 3.4], [15.5, s * 3.4], 1, (a, c) => column(k, a, c, 0.5, 6, { v: 1, glow: k.spec.glow }));
  }
  k.model('px_prism', -15, 0, { s: 3.6, face: 0, round: true, keep: 0.5 });
  k.built('hexped', -8, 0, [1.4, 1.4, 1.4], { round: true });
  k.chest(-5.6, 0);
  k.flask(2, 2);
  for (const [a, c] of [[9, 0], [4, 1.6], [-1, -1.6], [-8, 3], [-8, -3], [16, 0], [4, 10], [4, -10]] as const) k.post(a, c);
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

export function greatOrgan(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.32, 0.3, 0.28], { gain: 1.05 });
  k.built('work_pipes', -8, 0, [7.5, 1.3, 19], { face: 0, glow: k.spec.glow });
  for (const s of [-1, 1]) {
    k.built('work_pipes', -4.6, s * 11.5, [4.4, 1.1, 12.5], { face: s * 32, glow: k.spec.glow });
    k.model('px_panpipe', 9.5, s * 9, { face: s * 300, keep: 0.5 });
    k.model('wf_flute', 15, s * 4.4, { round: true, keep: 0.5 });
  }
  k.model('sh_altar', -4.4, 0, { face: 90 });
  row([2, 3.2], [8, 3.2], 3, (a, c) => k.model('bench', a, c, { face: 180 }));
  row([2, -3.2], [8, -3.2], 3, (a, c) => k.model('bench', a, c, { face: 180 }));
  k.chest(-1, 0);
  k.flask(-3, 4);
  for (const [a, c] of [[1.6, 0], [5, 0], [10, 0], [-2, 6], [-2, -6], [5, 6.5], [5, -6.5], [16, 0]] as const) k.post(a, c);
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

export function chimeHenge(k: Kit): void {
  k.radius = 20;
  k.ground = paving('slab', [0.32, 0.3, 0.28], { rays: 8, heart: 0.3 });
  k.ring(8, 12, (a, c, deg) => {
    const [ua, uc] = [-Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
    for (const s of [-1, 1]) column(k, a + ua * s * 2.7, c + uc * s * 2.7, 0.45, 8, { v: 1 });
    k.built('work_lintel', a, c, [3.4, 0.5, 0.9], { y: 8, walk: true, face: deg, glow: k.spec.glow });
    k.model('px_chimes', a, c, { y: 1.9, walk: true, face: deg, keep: 0.5 });
  }, { start: 22.5 });
  k.model('px_drum', 0, 0, { s: 1.5, round: true, keep: 0.5 });
  k.chest(4, 0);
  k.flask(-4.6, 1.4);
  postRing(k, 8, 6.4, [0, 0], 0);
}
