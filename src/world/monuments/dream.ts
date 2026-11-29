/**
 * The blueprints of the dream and the summit above it (data/monumentsDream.ts): Baharna's twin beacons over their quay arch, a palace
 * of domes and minarets, Inganok's sixteen-sided temple, the winged lions over the stair into the abyss; and on the Cloud Summit a
 * stair cut for gods, a hermit's keep, and a bell hung between two piers. Each lays its ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { arch, brazier, column, edgeStair, hall, moundStair, paving, postRing, roundWall, row } from './common';

export function twinBeacons(k: Kit): void {
  k.radius = 24;
  k.ground = paving('cobble', [0.54, 0.5, 0.56]);
  for (const s of [-1, 1]) {
    k.built('work_lighthouse', 0, s * 12.5, [3.2, 3.2, 25], { round: true });
    k.wall('work_wall', [-1.5, s * 9.3], [-1.5, s * 6.2], 5, 1.4, {});
    row([10, s * 8], [18, s * 8], 3, (a, c) => k.model('px_bollard', a, c, { round: true }));
  }
  arch(k, -1.5, 0, 0, 13, 12, 2.6, { glow: k.spec.glow });
  k.mound([[-6, 9], [-6, -9], [-16, -9], [-16, 9]], 1, 2.6);
  edgeStair(k, -6, 2.6, 1, 0, 8);
  k.model('rowboat', 12, 3.4, { face: 30 });
  k.model('fountain', -11, 0, { y: 1, round: true });
  for (const s of [-1, 1]) brazier(k, -8, s * 6.5, 1);
  k.chest(-7.6, 0);
  k.flask(-11, 4);
  for (const [a, c] of [[3, 2.5], [3, -2.5], [-1.5, 0], [-8, 3], [-8, -3], [-13.5, 0], [9, 0], [16, 0]] as const) k.post(a, c);
}

export function domedPalace(k: Kit): void {
  k.radius = 26;
  k.ground = paving('slab', [0.62, 0.54, 0.6], { rays: 8 });
  k.mound([[11.5, 11.5], [11.5, -11.5], [-11.5, -11.5], [-11.5, 11.5]], 1, 2.6);
  for (const deg of [0, 90, 180, 270]) edgeStair(k, 11.5, 2.6, 1, deg, 6);
  hall(k, 0, 0, 8, 8, 8.5, { y: 1, v: 2, door: 4, back: 4, sides: 4, roof: 'none', thick: 1 });
  k.built('work_drum', 0, 0, [7.4, 7.4, 2.6], { y: 9.5, walk: true, round: true, glow: k.spec.glow });
  k.built('work_dome', 0, 0, [7.6, 7.6, 10.5], { y: 12.1, walk: true, v: 2 });
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    k.built('house_tower_round', e * 10.2, s * 10.2, [1.5, 1.5, 21], { y: 1, round: true });
    k.built('work_dome', e * 10.2, s * 10.2, [1.8, 1.8, 3.4], { y: 21.6, walk: true, v: 2 });
    column(k, e * 3.4, s * 3.4, 0.5, 8.5, { y: 1, v: 2 });
  }
  k.model('wk_throne', -5, 0, { y: 1, face: 0, keep: 0.5 });
  for (const s of [-1, 1]) brazier(k, 15.5, s * 3.6);
  k.chest(-2, 0);
  k.flask(2.6, 5);
  for (const [a, c] of [[2, 0], [0, 5.4], [0, -5.4], [5.4, 2], [5.4, -2], [10, 0], [-10, 0], [17, 0]] as const) k.post(a, c);
}

export function polygonTemple(k: Kit): void {
  k.radius = 23;
  k.ground = paving('slab', [0.34, 0.34, 0.4], { rays: 16 });
  roundWall(k, 10, 16, 10, 1.3, { v: 1, skip: [0] });
  k.built('work_wall', 10, 0, [2.2, 0.65, 5.4], { y: 4.6, walk: true, face: 0 });
  k.built('work_dome', 0, 0, [10.8, 10.8, 4.4], { y: 10, walk: true, v: 0, stuff: 'stone' });
  k.built('work_belfry', 0, 0, [1.7, 1.7, 13], { y: 13.6, walk: true, v: 1, glow: k.spec.glow });
  k.ring(8, 5.6, (a, c) => column(k, a, c, 0.55, 10, { v: 1 }), { start: 22.5 });
  k.model('fountain', 0, 0, { round: true });
  k.ring(7, 17, (a, c) => k.model('px_obelisk_s', a, c, { round: true }), { arc: [51, 309] });
  for (const s of [-1, 1]) brazier(k, 13.5, s * 3.4);
  k.chest(-7.4, 0);
  k.flask(3.2, -2.6);
  for (const [a, c] of [[3.6, 0], [-3.6, 0], [0, 3.6], [0, -3.6], [7.6, 1], [-7.4, 3], [15, 0], [-7.4, -3]] as const) k.post(a, c);
}

export function guardianStair(k: Kit): void {
  k.radius = 24;
  k.ground = paving('slab', [0.4, 0.38, 0.44], { gain: 1.05 });
  k.mound(5, -4.2, 7, [-5, 0]);
  moundStair(k, 5, 7, -4.2, 0, 5, [-5, 0]);
  for (const s of [-1, 1]) {
    k.built('work_wall', 9.5, s * 9.5, [3.4, 5.6, 2.2], { face: 0 });
    k.built('sphinx', 9.5, s * 9.5, [2.8, 5.4, 8], { y: 2.2, face: 0, walk: true });
    brazier(k, 16, s * 5);
  }
  k.ring(9, 14.5, (a, c, _d, i) => column(k, a, c, 0.7, 9, { v: i % 3 === 1 ? 3 : 0 }), { at: [-5, 0], arc: [70, 290] });
  k.built('work_floor', -5, 0, [2.4, 2.4, 0.3], { y: -4.2, walk: true, lit: 'sigil', glow: k.spec.glow });
  k.chest(-5, 1.6);
  k.flask(-3, -1.6);
  for (const [a, c] of [[-2.4, 0], [-5, -2.4], [-7.4, 0], [4.6, 2.6], [4.6, -2.6], [13, 0], [-5, 9.5], [-5, -9.5]] as const) k.post(a, c);
}

export function skyStair(k: Kit): void {
  k.radius = 22;
  k.ground = paving('stone', [0.62, 0.62, 0.68], { gain: 1.1 });
  for (let i = 0; i < 8; i++) k.built('work_wall', 10 - i * 2.9, 0, [4.6, 1.5, 1.7 * (i + 1)], { face: 0, v: 0 });
  arch(k, -13.2, 0, 0, 9.2, 10, 2, { y: 13.6, walk: true, glow: k.spec.glow });
  k.built('work_wall', -13.2, 0, [4.6, 1.6, 13.6], { face: 0 });
  for (const s of [-1, 1]) {
    k.built('pylon', 13.5, s * 8, [1.7, 1.7, 9], { lit: 'fire' });
    row([8, s * 7.6], [-10, s * 7.6], 4, (a, c) => column(k, a, c, 0.5, 5 + (a < 0 ? 3 : 0), { v: 1 }));
  }
  k.chest(15, 0);
  k.flask(13, 3.4);
  for (const [a, c] of [[17.5, 3], [17.5, -3], [5, 11], [5, -11], [-4, 11], [-4, -11], [-13, 6.5], [-13, -6.5]] as const) k.post(a, c);
}

export function bellFrame(k: Kit): void {
  k.radius = 19;
  k.ground = paving('stone', [0.62, 0.62, 0.68], { rays: 12, heart: 0.3 });
  for (const s of [-1, 1]) {
    k.built('work_wall', 0, s * 7, [1.7, 1.7, 14], { face: 0, v: 1 });
    k.built('pylon', 9, s * 7, [1.4, 1.4, 6], { lit: 'fire' });
  }
  k.built('work_lintel', 0, 0, [9.4, 1.7, 2.2], { y: 14, walk: true, face: 0, glow: k.spec.glow });
  k.built('work_bell', 0, 0, [3.6, 3.6, 7.4], { y: 5.6, walk: true, glow: k.spec.glow });
  k.built('work_column', 0, 0, [0.16, 0.16, 1.4], { y: 12.8, walk: true, v: 1 });
  k.ring(12, 13.5, (a, c, deg) => k.built('work_drum', a, c, [0.8, 0.8, 1.6], { round: true, v: 6, face: deg }), { start: 15 });
  k.chest(0, 0);
  k.flask(2.4, 2.4);
  postRing(k, 8, 4.2, [0, 0], 22);
}

/** A hermit's keep under the summit: a tower of piled stone in a walled yard, a cell beside it, prayer banners up the way to it. */
export function hermitage(k: Kit): void {
  k.radius = 21;
  k.ground = paving('stone', [0.62, 0.62, 0.68], { gain: 1.05 });
  k.mound(9.4, 1.3, 4);
  moundStair(k, 9.4, 4, 1.3, 0, 4.4);
  k.built('house_keep', -3.4, 0, [4.4, 3.6, 13.5], { y: 1.3, face: 0 });
  roundWall(k, 8.6, 16, 2.2, 0.7, { y: 1.3, v: 3, skip: [0] });
  hall(k, 4.4, -4.4, 1.9, 1.8, 2.8, { y: 1.3, door: 0, sides: 1.7, roof: 'hip', rise: 1.6, thick: 0.5, roofStuff: 'slab' });
  for (const s of [-1, 1]) {
    row([19, s * 3.4], [12.5, s * 3.4], 3, (a, c) => k.built('banner', a, c, [1.1, 0.3, 6 + (a % 2)], { round: true, face: 90 }));
    k.built('pylon', 15.5, s * 7.6, [1.3, 1.3, 5.5], { lit: 'fire' });
  }
  k.ring(7, 12.6, (a, c, deg) => k.built('banner', a, c, [1, 0.3, 5], { round: true, face: deg }), { arc: [70, 290] });
  k.chest(2.6, 2.6);
  k.flask(4.4, -4.4);
  for (const [a, c] of [[5.6, 0.6], [1.5, 5], [6.4, 3.4], [-3.4, 6.4], [-3.4, -6.4], [12, 0], [16.5, 3], [16.5, -3]] as const) k.post(a, c);
}
