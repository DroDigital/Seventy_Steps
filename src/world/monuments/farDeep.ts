/**
 * The blueprints of the drowned, the dark and the far (data/monumentsDeep.ts): Mu's temple of green copper, a hall of a hundred
 * pillars, and a spire of wrong angles; Yuggoth's cyclopean bridge, its terraced tower and the works of the fungi; and beyond the Gate
 * a coffin-shaped clock the height of a tower, the titan arch, and a cluster of bridged needle towers. Each lays its ground, its pieces, its
 * guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { arch, brazier, column, edgeStair, moundStair, paving, roundWall, row } from './common';

const RAD = Math.PI / 180;
const poly = (n: number, r: number, turn = 0, squash = 1): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i * 360 / n + turn) * RAD) * r, Math.sin((i * 360 / n + turn) * RAD) * r * squash]);

export function hypostyle(k: Kit): void {
  k.radius = 25;
  k.ground = paving('slab', [0.44, 0.5, 0.48], { gain: 1.1 });
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
    const [a, c] = [15 - i * 5, (j - 2.5) * 4.4 + (j < 3 ? -1.4 : 1.4)]; // a broader aisle up its middle
    const broken = (i * 7 + j * 3) % 5 === 0;
    column(k, a, c, 0.95, broken ? 8 : 11.5, { v: broken ? 3 : 2 });
    if (!broken && j % 3 !== 2 && (i * 7 + (j + 1) * 3) % 5 !== 0) k.built('work_lintel', a, c + 2.2, [2.25, 0.9, 1.2], { y: 11.5, walk: true, face: 0, glow: k.spec.glow });
  }
  k.wall('work_wall', [-19, 13], [-19, -13], 13, 1.4, { v: 1 });
  k.built('work_colossus', -15.4, 0, [2.6, 3, 10], { v: 0, face: 0, glow: k.spec.glow });
  for (const s of [-1, 1]) brazier(k, -12, s * 3.2, 0, 1.3);
  for (const [a, c, id] of [[6, 7, 'pd_pillar_fallen'], [-3, -9, 'pd_pillar_fallen'], [11, -2, 'tp_rubble_1']] as const) k.model(id, a, c, { face: a * 40, round: false, walk: id === 'tp_rubble_1' });
  k.chest(-11, 0);
  k.flask(5, 0);
  for (const [a, c] of [[12.5, 0], [7.5, 0], [2.5, 1.4], [-2.5, -1.4], [-7.5, 0], [7.5, 9], [-2.5, -5.8], [20, 0]] as const) k.post(a, c);
}

export function twistedSpire(k: Kit): void {
  k.radius = 18;
  k.ground = paving('stone', [0.42, 0.5, 0.48], { rays: 7 });
  k.mound(poly(7, 9, 9), 1.2, 3);
  moundStair(k, 8.2, 3, 1.2, 0, 4.4);
  k.built('work_twist', 0, 0, [4.6, 4.6, 32], { y: 1.2, round: true, glow: 'green' });
  k.ring(6, 12.6, (a, c, deg, i) => k.built('slab', a, c, [2.4, 0.8, 7 + (i % 3) * 1.6], { face: deg + 180 + (i % 2 ? 22 : -15), glow: 'green' }), { arc: [40, 320] });
  k.ring(3, 6.6, (a, c) => k.built('work_twist', a, c, [1.2, 1.2, 7], { y: 1.2, round: true, glow: 'green' }), { arc: [120, 240] });
  k.chest(6.4, 0);
  k.flask(4.6, -4.4);
  k.ring(6, 6.9, (a, c) => k.post(a, c), { arc: [-75, 75] });
  for (const s of [-1, 1]) k.post(12.5, s * 3);
}

export function greatBridge(k: Kit): void {
  k.radius = 26;
  k.ground = paving('rot', [0.3, 0.28, 0.3], { gain: 1 });
  for (const s of [-1, 1]) k.mound([[7, s * 7], [7, s * 24], [-7, s * 24], [-7, s * 7]], -4, 3);
  for (const s of [-1, 1]) {
    k.wall('work_wall', [15, s * 4.8], [-15, s * 4.8], 1.6, 1, { v: 3 });
    for (const e of [-1, 1]) k.built('house_tower_square', e * 15.6, s * 5.6, [2.4, 2.4, 17], { lit: e > 0 ? 'fire' : undefined });
    row([-5, s * 5.9], [5, s * 5.9], 3, (a, c) => k.built('work_arch', a, c, [2.42, 0.5, 3.2], { y: -3.6, walk: true, face: 90 }));
  }
  for (const e of [-1, 1]) arch(k, e * 15.6, 0, 0, 8.6, 10, 2.2, { glow: k.spec.glow });
  row([9, 0], [-9, 0], 4, (a, _c, i) => void k.model('px_bollard', a, i % 2 ? 3.4 : -3.4, { round: true }));
  k.chest(0, 1.2);
  k.flask(0, -1.6);
  for (const [a, c] of [[6, 0], [-6, 0], [2, 1.8], [-2, -1.8], [11, 1.5], [-11, -1.5], [20, 0], [-20, 0]] as const) k.post(a, c);
}

export function terracedTower(k: Kit): void {
  k.radius = 20;
  k.ground = paving('slab', [0.3, 0.28, 0.3], { rays: 6 });
  roundWall(k, 8.4, 14, 6.5, 1.3, { skip: [0, 7], v: 1 });
  for (const i of [0, 7]) k.built('work_wall', Math.cos(i * (360 / 14) * RAD) * 8.4, Math.sin(i * (360 / 14) * RAD) * 8.4, [2.2, 0.65, 2.2], { y: 4.3, walk: true, face: i * (360 / 14) });
  [[9.2, 1.2, 6.5], [6.6, 6.5, 7.7], [4.6, 6, 14.2], [2.9, 6.5, 20.2]].forEach(([r, h, y], i) => k.built('work_drum', 0, 0, [r!, r!, h!], { y, walk: true, round: true, v: i ? 12 : 14, glow: i ? k.spec.glow : undefined }));
  k.built('house_tower_spire', 0, 0, [1.5, 1.5, 11], { y: 26.7, walk: true, round: true, glow: k.spec.glow });
  k.ring(6, 4.6, (a, c) => column(k, a, c, 0.5, 6.5, { v: 1 }), { start: 30 });
  k.ring(6, 14.5, (a, c) => k.built('work_drum', a, c, [1.3, 1.3, 2.6], { round: true, v: 6, glow: k.spec.glow }), { start: 30 });
  k.chest(0, 0);
  k.flask(-2.4, 2);
  for (const [a, c] of [[2.6, 0], [-2.6, 0], [0, 2.8], [0, -2.8], [6, 1], [-6, -1], [12.5, 0], [-12.5, 0]] as const) k.post(a, c);
}

export function alienWorks(k: Kit): void {
  k.radius = 25;
  k.ground = paving('slab', [0.34, 0.3, 0.34], { gain: 1.05 });
  k.model('ay_dome', -10, 0, { face: 0, keep: 0.5 });
  k.model('ay_generator', -2, 14, { s: 0.6, face: 270, keep: 0.5 });
  k.model('ay_antenna', -2, -13.5, { face: 90, keep: 0.5 });
  for (const s of [-1, 1]) {
    k.model('ay_pylon', 15, s * 6.5, { s: 0.9, face: 0, keep: 0.5 });
    k.model('wk_tank', 8, s * 17, { round: true, face: 0, keep: 0.5 });
    row([6, s * 3.6], [-3, s * 3.6], 4, (a, c) => {
      k.model('ay_console', a, c, { s: 0.42, face: s > 0 ? 270 : 90, keep: 0.5 });
      k.model('mg_jar', a + 1.3, c, { round: true, face: 0 });
    });
  }
  k.model('wk_pipe_ring', -4.2, 0, { face: 90, keep: 0.5 });
  k.built('work_lintel', 15, 0, [7, 0.8, 1.2], { y: 17.8, walk: true, face: 0, glow: k.spec.glow ?? 'magenta' });
  k.chest(0.6, 0);
  k.flask(3.4, 0);
  for (const [a, c] of [[9, 0], [5.6, 0], [-1.6, 0], [-1, 7], [-1, -7], [12, 10], [12, -10], [20, 0]] as const) k.post(a, c);
}

export function titanArch(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.45, 0.45, 0.52], { gain: 1.1 });
  arch(k, 0, 0, 0, 24, 27, 5.4, { glow: k.spec.glow ?? 'purple' });
  for (const s of [-1, 1]) {
    k.built('work_colossus', 5, s * 15.4, [1.9, 1.9, 10.5], { v: 1, face: s > 0 ? 300 : 60 });
    row([16, s * 5.4], [6, s * 5.4], 3, (a, c) => k.built('hexped', a, c, [1, 1, 1.4], { round: true }));
    brazier(k, 18.6, s * 5.4);
  }
  k.mound([[-6, 5], [-6, -5], [-14, -5], [-14, 5]], 1, 2.4);
  edgeStair(k, -6, 2.4, 1, 0, 6, 0, 0);
  k.built('hexped', -11.6, 0, [1.6, 1.6, 1.6], { y: 1, round: true });
  k.chest(-8.6, 0);
  k.flask(-9, 3);
  for (const [a, c] of [[0, 3], [0, -3], [4, 0], [-4.4, 2.4], [-4.4, -2.4], [11, 0], [-9.4, -3], [18, 0]] as const) k.post(a, c);
}

export function needleTowers(k: Kit): void {
  k.radius = 21;
  k.ground = paving('slab', [0.45, 0.45, 0.52], { rays: 7 });
  const at: [number, number, number, number][] = [[-9, 0, 2.6, 36], [-3, 9, 2, 26], [-3, -9, 2, 28], [6, 12, 1.7, 20], [6, -12, 1.7, 22], [12, 5, 1.5, 15], [12, -5, 1.5, 17]];
  for (const [a, c, r, h] of at) k.built('house_tower_round', a, c, [r, r, h], { round: true });
  for (const [i, j, y] of [[0, 1, 19], [0, 2, 21], [1, 3, 14], [2, 4, 15], [3, 5, 10], [4, 6, 11]] as const) {
    const [p, q] = [at[i]!, at[j]!];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    k.built('work_lintel', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, [len / 2, 0.5, 0.9], { y, walk: true, face: Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD + 90, glow: k.spec.glow });
  }
  roundWall(k, 4.4, 8, 1.3, 0.6, { skip: [0], at: [2, 0] });
  k.built('hexped', 2, 0, [1.3, 1.3, 1.4], { round: true });
  k.chest(4.5, 0);
  k.flask(0.4, 2.2);
  for (const [a, c] of [[8.4, 0], [-4, 3.4], [-4, -3.4], [9, 8], [9, -8], [3.6, 2.4], [16, 0], [3.6, -2.4]] as const) k.post(a, c);
}

/** A temple of green copper on an eight-sided base: a ring of pillars, a cell of metal under a dome, two horns on its roof. */
export function copperTemple(k: Kit): void {
  const verdigris = [0.34, 0.5, 0.44] as const;
  k.radius = 24;
  k.ground = paving('stone', [0.42, 0.5, 0.48], { rays: 8 });
  k.mound(poly(8, 13.4, 22.5), 1.4, 3);
  for (const deg of [0, 180]) moundStair(k, 12.4, 3, 1.4, deg, 6);
  roundWall(k, 7.4, 8, 9, 1, { y: 1.4, stuff: 'metal', tint: verdigris, v: 1, skip: [0] });
  k.built('work_wall', 7.4, 0, [3.2, 0.5, 4.4], { y: 6, walk: true, face: 0, stuff: 'metal', tint: verdigris });
  k.built('work_dome', 0, 0, [8.2, 8.2, 5.4], { y: 10.4, walk: true, v: 0, stuff: 'metal', tint: verdigris });
  for (const s of [-1, 1]) k.built('horn_tree', 0, s * 4.4, [0.7, 0.7, 8], { y: 13.6, walk: true, round: true, face: s * 90, glow: k.spec.glow });
  k.ring(8, 11.2, (a, c) => column(k, a, c, 0.62, 9, { y: 1.4, v: 2, stuff: 'metal', tint: verdigris }), { start: 22.5 });
  k.built('work_drum', -2.4, 0, [1.7, 1.7, 1.2], { y: 1.4, round: true, stuff: 'metal', tint: verdigris, glow: k.spec.glow });
  for (const s of [-1, 1]) brazier(k, 2, s * 4, 1.4);
  for (const s of [-1, 1]) k.built('slab', 18.6, s * 6.4, [2.2, 0.8, 7], { face: s * 20 + 180, glow: 'green' });
  k.chest(1.4, 0);
  k.flask(-1, 4.4);
  for (const [a, c] of [[4, 2], [4, -2], [-1, -4.4], [-4.6, 3], [9.6, 0], [0, 9.6], [0, -9.6], [17, 0]] as const) k.post(a, c);
}

/** A coffin-shaped clock the height of a tower on a stepped dais, lesser ones about it, no two keeping the same hour. */
export function greatClock(k: Kit): void {
  k.radius = 21;
  k.ground = paving('slab', [0.45, 0.45, 0.52], { rays: 11, heart: 0.3 });
  k.mound(7.4, 1.2, 3);
  moundStair(k, 7.4, 3, 1.2, 0, 5);
  k.built('work_clock', -2.6, 0, [4.4, 1.7, 23], { y: 1.2, face: 0, glow: k.spec.glow ?? 'purple' });
  k.ring(6, 13.5, (a, c, deg, i) => k.built('work_clock', a, c, [1.3 + (i % 3) * 0.25, 0.6, 6.5 + (i % 4) * 1.6], { face: deg + 180 + (i % 2 ? 14 : -9), glow: k.spec.glow ?? 'purple' }), { arc: [55, 305] });
  for (const s of [-1, 1]) brazier(k, 12.4, s * 4);
  k.built('hexped', 3.4, 0, [1.2, 1.2, 1.2], { y: 1.2, round: true });
  k.chest(0.6, 2.8);
  k.flask(0.6, -2.8);
  for (const [a, c] of [[5.4, 2.6], [5.4, -2.6], [1, 5.6], [1, -5.6], [10, 0], [-2.6, 9.6], [-2.6, -9.6], [15, 6]] as const) k.post(a, c);
}
