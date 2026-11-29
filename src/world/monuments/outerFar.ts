/**
 * The blueprints of the farther Outer Dark (data/monumentsDream.ts): the Gate of Spheres' orrery, its standing ring and its congeries
 * of globes over a pit; the Court's ring of dancing colossi, its black pyramid and its spiral of rising columns. Each lays its
 * ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { arch, brazier, column, moundStair, paving, postRing, row } from './common';

const RAD = Math.PI / 180;

export function orrery(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.42, 0.46, 0.58], { rays: 12, heart: 0.36 });
  k.mound(8.4, 1, 3);
  for (const deg of [0, 120, 240]) moundStair(k, 8.4, 3, 1, deg, 4.4);
  k.model('px_armillary', 0, 0, { s: 3, y: 1, walk: true, face: 30, keep: 0.45 });
  k.built('work_drum', 0, 0, [2, 2, 2.4], { y: 1, round: true, v: 8, glow: k.spec.glow });
  for (const [deg, r, w, h] of [[20, 13, 1.5, 7], [95, 15.5, 2.2, 10], [170, 12.5, 1, 5.5], [235, 16.5, 2.8, 12], [300, 14, 1.3, 8.5]] as const) {
    const [a, c] = [Math.cos(deg * RAD) * r, Math.sin(deg * RAD) * r];
    k.prop('globe', a, c, [w, 0, h]);
    column(k, a, c, 0.36, 2.4, { v: 1, glow: k.spec.glow });
  }
  k.chest(4.4, 0);
  k.flask(-3.4, 3);
  postRing(k, 8, 5.6, [0, 0], 22);
}

export function ringGate(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.42, 0.46, 0.58], { gain: 1.1 });
  k.built('work_ring', 0, 0, [12.5, 1.8, 18.5], { walk: true, face: 0, glow: k.spec.glow ?? 'purple' });
  for (const s of [-1, 1]) {
    k.built('work_wall', 0, s * 9.4, [1.9, 2.6, 3.4], { face: 90 });
    row([17, s * 4.4], [5, s * 4.4], 4, (a, c, i) => {
      column(k, a, c, 0.45, 2.6 + i * 1.3, { v: 1 });
      k.model('px_sphere', a, c, { y: 2.6 + i * 1.3, s: 0.5 + i * 0.16, walk: true, round: true, keep: 0.5 });
    });
    row([-5, s * 4.4], [-13, s * 4.4], 3, (a, c) => column(k, a, c, 0.5, 5.4, { v: 3 }));
  }
  k.built('hexped', -9, 0, [1.4, 1.4, 1.4], { round: true });
  k.chest(-6.4, 0);
  k.flask(-9, 2.6);
  for (const [a, c] of [[0, 0], [0, 3.6], [0, -3.6], [5, 0], [-4, 2], [-4, -2], [12, 0], [-12, 0]] as const) k.post(a, c);
}

export function congeries(k: Kit): void {
  k.radius = 20;
  k.ground = paving('slab', [0.42, 0.46, 0.58], { rays: 9, heart: 0.4 });
  k.mound(5.4, -2.2, 6);
  for (const [a, c, r, h] of [[0, 0, 3.6, 12], [3.4, 2.6, 1.6, 6.5], [-2.6, 3.6, 2.2, 17], [-3.6, -2.4, 1.3, 5.4], [2.4, -3.8, 2.6, 21], [5.6, -0.6, 1, 9], [-5.4, 0.8, 1.7, 9.5], [0.6, 5.6, 1.1, 13.5], [-0.8, -6, 1.5, 8]] as const) k.prop('globe', a, c, [r, 0, h]);
  k.ring(4, 14.5, (a, c, deg) => k.model('px_globes', a, c, { round: true, face: deg, keep: 0.5 }), { start: 45 });
  for (const deg of [0, 180]) k.model('px_helix', Math.cos(deg * RAD) * 16, Math.sin(deg * RAD) * 16, { round: true, keep: 0.5 });
  k.built('work_floor', 0, 0, [1.8, 1.8, 0.3], { y: -2.2, walk: true, lit: 'sigil' });
  k.chest(0, 1.2);
  k.flask(1.6, -1.2);
  postRing(k, 8, 9.4, [0, 0], 22);
}

export function dancers(k: Kit): void {
  k.radius = 24;
  k.ground = paving('slab', [0.2, 0.2, 0.26], { rays: 7, heart: 0.3 });
  const ids = ['fg_dance_a', 'fg_dance_b', 'fg_dance_c', 'fg_dance_d'] as const;
  k.ring(7, 14, (a, c, deg, i) => k.model(ids[i % 4]!, a, c, { s: 5.2, face: deg + 90 + (i % 2 ? 25 : -20), round: true, keep: 0.3 }), { start: 25 });
  k.model('px_drum', 0, 0, { s: 2.2, round: true, lit: 'fire', keep: 0.5 });
  k.ring(7, 20, (a, c) => brazier(k, a, c), { start: 0 });
  k.chest(6, 0);
  k.flask(-5.6, 2);
  postRing(k, 8, 8.4, [0, 0], 0);
}

export function blackPyramid(k: Kit): void {
  k.radius = 30;
  k.ground = paving('slab', [0.2, 0.2, 0.26], { gain: 1.1 });
  k.built('ziggurat', -11, 0, [14, 14, 22], { face: 0 }); // stepped, windowless, its one black door toward the avenue
  k.built('work_cap', -11, 0, [3.4, 3.4, 4.6], { y: 22, walk: true, stuff: 'stone', glow: k.spec.glow ?? 'magenta' });
  k.built('work_floor', -11, 0, [0.6, 0.6, 0.2], { y: 27, walk: true, lit: 'sigil' });
  arch(k, 4.6, 0, 0, 7.6, 8.6, 2.4, { glow: k.spec.glow ?? 'magenta' });
  for (const s of [-1, 1]) {
    row([25, s * 7.6], [13, s * 7.6], 3, (a, c) => k.built('sphinx', a, c, [1.4, 3, 3.8], { face: s > 0 ? 270 : 90 }));
    k.model('px_obelisk', 7.4, s * 10, { s: 1.4, round: true, keep: 0.4 });
    k.wall('work_wall', [3.4, s * 3.9], [3.4, s * 13.5], 4.4, 1.6, { v: 0 });
    brazier(k, 8.4, s * 3.2);
  }
  k.chest(8.6, 0);
  k.flask(15, -3);
  for (const [a, c] of [[11, 2.6], [11, -2.6], [16, 0], [21, 2], [21, -2], [7.4, 6], [7.4, -6], [27, 0]] as const) k.post(a, c);
}

export function spiralCourt(k: Kit): void {
  k.radius = 24;
  k.ground = paving('slab', [0.2, 0.2, 0.26], { rays: 3, heart: 0.24 });
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const [r, deg] = [20.5 - 15.5 * t, 20 + t * 600];
    column(k, Math.cos(deg * RAD) * r, Math.sin(deg * RAD) * r, 0.5 + 0.45 * t, 3 + 14 * t, { v: i % 7 === 3 ? 3 : 0, glow: k.spec.glow });
  }
  k.model('px_monolith', 0, 0, { s: 1.2, face: 30, keep: 0.3 });
  k.built('work_floor', 0, 4.2, [1, 1, 0.3], { walk: true, lit: 'sigil' });
  k.chest(0, 4.2);
  k.flask(3.4, -1.6);
  for (const [a, c] of [[3.4, 1], [-3.4, 0], [2.6, -3.4], [8, 3], [-8, -3], [3, 9], [-3, -9], [13, 0]] as const) k.post(a, c);
}
