/**
 * The blueprints of the waking world's towns and colleges (data/monumentsWaking.ts): an observatory under its slit dome, a rotunda of
 * columns, a campanile walked under, a dissecting theatre's tiers, a gallows on its hill, a mausoleum, an abbey's roofless nave, a
 * chapel with its tower, a lighthouse and its keeper's house. Each lays its ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { arch, brazier, column, edgeStair, hall, moundStair, paving, postRing, ringBeam, roundWall, row } from './common';

const COBBLE = [0.52, 0.5, 0.48] as const;

export function observatory(k: Kit): void {
  k.radius = 20;
  k.ground = paving('cobble', COBBLE, { rays: 12 });
  k.mound(11, 1.2, 4);
  moundStair(k, 11, 4, 1.2, 0, 5);
  roundWall(k, 7, 12, 6.5, 0.9, { y: 1.2, v: 2, stuff: 'brick', skip: [0] });
  k.built('work_wall', 7, 0, [2, 0.45, 2], { y: 1.2 + 4.5, walk: true, stuff: 'brick' });
  k.built('work_dome', 0, 0, [7.5, 7.5, 6.2], { y: 7.7, walk: true, v: 1, face: 35 });
  for (const s of [-1, 1]) column(k, 9.2, s * 2.6, 0.42, 5, { y: 1.2 });
  k.built('work_lintel', 9.2, 0, [3.3, 0.5, 0.8], { y: 6.2, walk: true });
  k.model('uv_armillary', -2.5, 0, { s: 1.5, y: 1.2, round: true });
  for (const s of [-1, 1]) k.prop('lamp', 14, s * 4.8);
  k.chest(-3.2, 4.2);
  k.flask(2, -4);
  for (const [a, c] of [[2.5, 2.5], [2.5, -2.5], [-1, 4.5], [-1, -4.5], [13, 0], [15, 6], [15, -6], [-13, 4]] as const) k.post(a, c);
}

export function rotunda(k: Kit): void {
  k.radius = 18;
  k.ground = paving('cobble', COBBLE, { rays: 8, heart: 0.5 });
  k.mound(9.6, 1, 3);
  for (const deg of [0, 180]) moundStair(k, 9.6, 3, 1, deg, 5);
  k.ring(12, 8, (a, c) => column(k, a, c, 0.56, 7.2, { y: 1 }), { start: 15 });
  ringBeam(k, 8, 12, 8.2, 1.1, 1.3, { glow: k.spec.glow });
  k.built('work_dome', 0, 0, [8.7, 8.7, 4.6], { y: 9.3, walk: true, v: 3 });
  k.built('hexped', -1.5, 0, [1.5, 1.5, 1.7], { y: 1, round: true });
  k.built('work_colossus', -1.5, 0, [0.9, 0.9, 4.6], { y: 2.9, v: 1, walk: true, face: 0 });
  for (const s of [-1, 1]) brazier(k, 13.6, s * 3.6);
  k.chest(1.8, 0);
  postRing(k, 6, 5, [0, 0], 30);
  for (const s of [-1, 1]) k.post(14.5, s * 7);
}

export function campanile(k: Kit): void {
  k.radius = 16;
  k.ground = paving('cobble', COBBLE, { heart: 0.4 });
  for (const deg of [0, 90, 180, 270]) arch(k, Math.cos((deg * Math.PI) / 180) * 3.6, Math.sin((deg * Math.PI) / 180) * 3.6, deg, 8.4, 7.4, 1.3, { stuff: 'brick' });
  k.built('work_belfry', 0, 0, [4.2, 4.2, 22], { y: 7.4, walk: true, stuff: 'brick', v: 0 });
  roundWall(k, 12.5, 16, 1.5, 0.5, { stuff: 'brick', skip: [0, 8] });
  for (const s of [-1, 1]) k.prop('lamp', 13.5, s * 4.8);
  for (const [a, c] of [[-9, 6], [-9, -6]] as const) k.model('bench', a, c, { face: 0 });
  k.chest(0, 0);
  k.flask(-6, 3);
  for (const [a, c] of [[7, 5], [7, -5], [-7, 5], [-7, -5], [10, 0], [-10, 0], [0, 9], [0, -9]] as const) k.post(a, c);
}

/** A theatre: tiers of benches rising behind, a floor before them. `full`: a ring of them, with four gates (an arena). */
export function tiers(k: Kit, radii: readonly number[], step: number, thick: number, n: number, full: boolean, stuff?: 'brick' | 'stone'): void {
  radii.forEach((r, i) => roundWall(k, r, n, step * (i + 1), thick, { stuff, v: i === radii.length - 1 ? 1 : 0, ...(full ? { skip: [0, n / 4, n / 2, (3 * n) / 4] } : { arc: [75, 285] }) }));
}

export function theatre(k: Kit): void {
  k.radius = 19;
  k.ground = paving('cobble', COBBLE, { heart: 0.3 });
  tiers(k, [7.5, 9.7, 11.9], 1.3, 2.2, 20, false, 'brick');
  roundWall(k, 13.7, 20, 7, 0.7, { stuff: 'brick', v: 2, arc: [75, 285] });
  for (const s of [-1, 1]) {
    column(k, 3.5, s * 9.5, 0.5, 7);
    k.prop('lamp', 9, s * 6);
  }
  k.built('work_lintel', 3.5, 0, [10.4, 0.6, 1], { y: 7, walk: true });
  k.model('altar_stone', 0, 0, { face: 90 });
  k.model('fh_table', -2.6, 2.6, { face: 30 });
  k.chest(-4, 0);
  k.flask(6, -3.2);
  for (const [a, c] of [[2.2, 2.4], [2.2, -2.4], [-2, -3.6], [5.5, 0], [-4.5, 3], [10, 3], [10, -3], [1, 5.2]] as const) k.post(a, c);
}

export function gallowsHill(k: Kit): void {
  k.radius = 21;
  k.ground = paving('dirt', [0.42, 0.4, 0.36], { gain: 1, heart: 0.4 });
  k.mound(7.5, 3.6, 8);
  moundStair(k, 7.5, 8, 3.6, 0, 3.6);
  k.built('work_gallows', -1.5, 0, [5, 1.6, 10.5], { y: 3.6, face: 0 });
  for (const s of [-1, 1]) k.built('work_gallows', 1.5, s * 5.2, [1.3, 0.9, 6.5], { y: 3.6, face: s * 70 }); // two gibbets beside the great scaffold
  for (const [a, c, id, sz] of [[-13, 11, 'gt_dead_4', 1.3], [-15, -9, 'gt_dead_8', 1.5], [10, -15, 'gt_dead_6', 1.2], [-4, 17, 'gt_dead_3', 1.1], [-3, -17, 'gt_dead_5', 1.3]] as const) k.model(id, a, c, { s: sz, round: true, face: (a * 37) % 360, keep: 0.6 });
  roundWall(k, 18.6, 26, 1.5, 0.6, { v: 4, arc: [25, 335] });
  k.ring(14, 16.4, (a, c, deg, i) => (i % 3 === 0 ? k.prop('cross', a, c) : k.prop('grave', a, c, undefined, deg + 180)), { arc: [40, 320] });
  for (const s of [-1, 1]) k.prop('lamp', 17.5, s * 4.8);
  k.model('coffin', 3.6, 2.6, { face: 70, y: 3.6 });
  k.chest(3.4, -2.4);
  for (const [a, c] of [[4.6, 0.3], [-4.4, 3], [-4.4, -3], [-1, 6.2], [18.5, 0], [12, 9], [12, -9], [-12, 0]] as const) k.post(a, c);
}

export function mausoleum(k: Kit): void {
  k.radius = 17;
  k.ground = paving('slab', COBBLE);
  k.mound([[8.5, 6.5], [8.5, -6.5], [-7, -6.5], [-7, 6.5]], 1, 3);
  edgeStair(k, 8.5, 3, 1, 0, 6);
  hall(k, -1.5, 0, 4.5, 4.4, 6, { y: 1, door: 3, roof: 'none', thick: 0.9 });
  row([6.6, 4.4], [6.6, -4.4], 4, (a, c) => column(k, a, c, 0.5, 6, { y: 1 }));
  k.built('work_lintel', 6.6, 0, [5.2, 0.6, 1], { y: 7, walk: true, glow: k.spec.glow });
  k.built('work_roof', 0.2, 0, [7.2, 5.2, 2.4], { y: 8, walk: true, face: 90, stuff: 'slab' });
  for (const a of [7.1, -6.4]) k.built('work_gable', a, 0, [5.4, 0.45, 2.4], { y: 8, walk: true });
  for (const s of [-1, 1]) {
    k.prop('obelisk', 11.5, s * 5.5, [0.45, 0, 3.4]);
    k.model('coffin', -3.4, s * 2.2, { y: 1, face: 0 });
    k.model('urn', 4.2, s * 3.2, { y: 1, round: true });
  }
  roundWall(k, 14.5, 24, 1.1, 0.45, { arc: [50, 310] });
  k.chest(-4.4, 0);
  k.flask(1.6, 2.7);
  for (const [a, c] of [[0.6, 0], [-0.4, 1.9], [-0.4, -1.9], [6.4, 0], [12, 0], [11, 8], [11, -8], [-11, 0]] as const) k.post(a, c);
}

export function abbey(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', COBBLE, { gain: 1.05 });
  for (const s of [-1, 1]) {
    row([8.2, s * 5.2], [-10.2, s * 5.2], 5, (a, c) => arch(k, a, c, 90, 4.8, 9.5, 1.2));
    k.wall('work_wall', [10.6, s * 9.4], [-12.6, s * 9.4], 5.5, 0.9, { v: 4 });
  }
  k.walls('work_wall', [[-12.6, 9.4], [-12.6, -9.4]], 12, 1.1, { v: 2 });
  k.built('work_gable', -12.6, 0, [9.9, 0.55, 5], { y: 12, walk: true, v: 1 });
  k.walls('work_wall', [[10.6, 9.4], [10.6, -9.4]], 8, 1, { doors: [[0, 0.5, 4]], v: 1 });
  k.built('work_belfry', 13.4, 6.4, [2.5, 2.5, 25], { v: 1 });
  k.model('altar_stone', -9.6, 0, { face: 0 });
  for (const [a, c, id] of [[2, 1.5, 'pd_debris'], [-4, -2, 'rn_bricks'], [5, -7.6, 'pd_debris'], [-7, 7.4, 'rn_bricks']] as const) k.model(id, a, c, { face: a * 50, walk: true });
  k.ring(9, 18, (a, c, deg) => k.prop('grave', a, c, undefined, deg + 180), { arc: [110, 250] });
  k.chest(-7.4, 0);
  k.flask(-9.6, 3);
  for (const [a, c] of [[4, 0], [-1, 2.4], [-1, -2.4], [-4.6, 0], [7, 7.3], [7, -7.3], [-5, 7.3], [15, -2]] as const) k.post(a, c);
}

export function chapel(k: Kit): void {
  k.radius = 18;
  k.ground = paving('dirt', [0.44, 0.42, 0.4], { gain: 1 });
  hall(k, -1, 0, 8, 4.6, 6.2, { v: 2, stuff: k.spec.v === 1 ? 'stone' : 'clapboard', door: 3.2, rise: 4.4, window: true });
  k.built('work_belfry', 4.4, 7.4, [2.6, 2.6, k.spec.v === 1 ? 15 : 22], { v: k.spec.v === 1 ? 0 : 1, stuff: k.spec.v === 1 ? 'stone' : 'clapboard' });
  k.model('altar_stone', -7.2, 0, { face: 0 });
  row([-3.5, 2.2], [3, 2.2], 3, (a, c) => k.model('bench', a, c, { face: 180 }));
  row([-3.5, -2.2], [3, -2.2], 3, (a, c) => k.model('bench', a, c, { face: 180 }));
  k.ring(11, 14, (a, c, deg, i) => (i % 2 ? k.prop('cross', a, c) : k.prop('grave', a, c, undefined, deg + 180)), { arc: [100, 300] });
  for (const s of [-1, 1]) k.prop('lamp', 11.5, s * 4.8);
  k.chest(-5.4, 0);
  for (const [a, c] of [[0, 0], [-3, 0], [3.6, 0], [13, 4.6], [13, -6.6], [-12, 0], [0, -9], [-2, 10.5]] as const) k.post(a, c);
}

export function lighthouse(k: Kit): void {
  const broken = k.spec.v === 1; // the stump of one, a wrong light in its cracks
  k.radius = 18;
  k.ground = paving('gravel', [0.46, 0.46, 0.46], { gain: 1 });
  k.mound(7.5, 1.6, 5);
  moundStair(k, 7.5, 5, 1.6, 0, 3.6);
  k.built('work_lighthouse', -1, 0, [3.5, 3.5, broken ? 17 : 31], { y: 1.6, round: true, v: broken ? 1 : 0 });
  roundWall(k, 6.6, 14, 1.2, 0.5, { y: 1.6, skip: [0] });
  hall(k, 10.5, -9.5, 3.4, 3, 3.4, { stuff: broken ? 'stone' : 'clapboard', door: 0, sides: 2.4, roof: broken ? 'broken' : 'gable', rise: 2.2 });
  k.model('rowboat', 12, 7.5, { face: 40 });
  for (const [a, c] of [[6, 10.5], [7.2, 9.4], [13.5, -3.5]] as const) k.model('barrel', a, c, { round: true });
  k.model('px_anchor', 15, 2.5, { face: 20, round: true });
  k.chest(10.5, -9.5);
  k.flask(4, 3.5);
  for (const [a, c] of [[4.4, 2.6], [4.4, -2.6], [-1, 5], [-1, -5], [13, 0], [9, 5], [14.5, -8.5], [-6, 0]] as const) k.post(a, c);
}
