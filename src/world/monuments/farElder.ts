/**
 * The blueprints of the elder cities (data/monumentsDeep.ts): the Mountains' five-pointed tower, twin towers bridged high, and a ring of
 * needle spires about a sunk court; Pnakotus's great dome, its stepped platform and its avenue of enthroned kings before a pylon;
 * K'n-yan's temple on its podium, its arena's tiers, and the coiled serpent on its dais. Each lays its ground, its pieces, its guard's
 * posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { brazier, column, edgeStair, hall, moundStair, paving, peristyle, postRing, roundWall, row } from './common';
import { tiers } from './wakingTown';

const RAD = Math.PI / 180;
const star = (r: number, inner = 0.5): [number, number][] => Array.from({ length: 10 }, (_, i) => [Math.cos(i * 36 * RAD) * r * (i % 2 ? inner : 1), Math.sin(i * 36 * RAD) * r * (i % 2 ? inner : 1)]);
const square = (h: number, d = h): [number, number][] => [[h, d], [h, -d], [-h, -d], [-h, d]];

export function starTower(k: Kit): void {
  k.radius = 21;
  k.ground = paving('slab', [0.5, 0.52, 0.56], { rays: 5 });
  k.mound(star(15), 1.1, 2.6);
  for (let i = 0; i < 5; i++) moundStair(k, 7.6, 2.6, 1.1, 36 + i * 72, 4);
  k.built('work_star', 0, 0, [5.6, 5.6, 31], { y: 1.1, round: true });
  k.ring(5, 11.5, (a, c) => k.built('work_star', a, c, [1.5, 1.5, 8.5], { y: 1.1, round: true }));
  k.ring(5, 17.5, (a, c, deg) => k.built('work_drum', a, c, [1.7, 1.7, 3], { round: true, v: 4, face: deg }), { start: 36 });
  k.chest(6.6, 0);
  k.flask(-5.4, 4);
  k.ring(8, 8.4, (a, c) => k.post(a, c), { start: 36 });
}

export function bridgeTowers(k: Kit): void {
  k.radius = 22;
  k.ground = paving('slab', [0.5, 0.52, 0.56], { heart: 0.4 });
  for (const s of [-1, 1]) {
    k.built('house_tower_square', 0, s * 10, [3.6, 3.6, 27], {});
    k.built('house_tower_round', -9, s * 5, [2.6, 2.6, 11], { round: true });
    k.wall('work_wall', [3.6, s * 10], [12, s * 10], 3.2, 1.2, { v: 3 });
  }
  k.built('work_lintel', 0, 0, [6.6, 1.5, 2], { y: 19, walk: true, face: 0, glow: k.spec.glow });
  k.built('work_lintel', 0, 0, [6.6, 1.1, 1.4], { y: 9, walk: true, face: 0 });
  k.built('hexped', 0, 0, [1.6, 1.6, 1.5], { round: true });
  k.ring(5, 5.2, (a, c) => k.built('work_drum', a, c, [0.9, 0.9, 1.6], { round: true, v: 5 }), { start: 36 });
  k.chest(-3, 0);
  for (const [a, c] of [[3.4, 0], [8, 3], [8, -3], [-4.5, 3.4], [-4.5, -3.4], [14, 0], [-13, 0], [0, 15.5]] as const) k.post(a, c);
}

export function elderSpires(k: Kit): void {
  k.radius = 21;
  k.ground = paving('slab', [0.5, 0.52, 0.56], { rays: 5, heart: 0.34 });
  k.mound(star(6.4, 0.6), -1.3, 2.4);
  k.ring(5, 10.5, (a, c, _d, i) => k.built('house_tower_spire', a, c, [2.5, 2.5, 26 + (i % 3) * 4], { round: true }), { start: 36 });
  k.ring(5, 16.5, (a, c, deg) => k.built('work_drum', a, c, [2.2, 2.2, 3.4], { round: true, v: 4, face: deg }));
  k.ring(5, 16.5, (a, c) => k.built('house_tower_round', a, c, [1.7, 1.7, 7], { round: true }), { start: 36 });
  k.built('hexped', 0, 0, [1.4, 1.4, 1.5], { y: -1.3, round: true });
  k.chest(2.6, 0);
  k.flask(-2.4, 1.6);
  k.ring(8, 7, (a, c) => k.post(a, c), { start: 12 });
}

export function greatDome(k: Kit): void {
  k.radius = 24;
  k.ground = paving('slab', [0.56, 0.5, 0.44], { rays: 16 });
  roundWall(k, 11.5, 16, 7.5, 1.5, { skip: [0, 4, 8, 12], v: 1 });
  for (const i of [0, 4, 8, 12]) k.built('work_wall', Math.cos(i * 22.5 * RAD) * 11.5, Math.sin(i * 22.5 * RAD) * 11.5, [2.5, 0.75, 2.7], { y: 4.8, walk: true, face: i * 22.5 });
  k.built('work_dome', 0, 0, [12.4, 12.4, 9.5], { y: 7.5, walk: true, v: 3, stuff: 'stone' });
  k.ring(8, 6.2, (a, c) => column(k, a, c, 0.7, 7.5, { v: 2 }), { start: 22.5 });
  k.model('px_armillary', 0, 0, { s: 0.75, round: true });
  k.ring(4, 18.5, (a, c) => k.model('px_obelisk', a, c, { round: true }), { start: 45 });
  k.chest(-3.6, 0);
  k.flask(3, 2.6);
  for (const [a, c] of [[8.5, 0], [-8.5, 0], [0, 8.5], [0, -8.5], [3.6, 3.6], [-3.6, -3.6], [16, 0], [0, 16]] as const) k.post(a, c);
}

export function ziggurat(k: Kit): void {
  k.radius = 27;
  k.ground = paving('slab', [0.54, 0.5, 0.44]);
  const [rise, tiersOf] = [2.6, [17.5, 12.2, 7]];
  tiersOf.forEach((half, i) => {
    k.mound(square(half), rise * (i + 1), 2.4);
    edgeStair(k, half, 2.4, rise, 0, 6.4 - i, 0, rise * i);
    for (const [a, c, face] of [[0, half, 90], [0, -half, 90], [-half, 0, 0]] as const) k.built('work_wall', a, c, [half, 0.4, 1.1], { y: rise * (i + 1) - 0.1, walk: true, face, v: 3 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) if (i < 2 || e < 0) brazier(k, e * (half - 1.3), s * (half - 1.3), rise * (i + 1));
  });
  const top = rise * 3;
  for (const s of [-1, 1]) for (const e of [-1, 1]) column(k, e * 3.6, s * 3.6, 0.6, 7, { y: top, v: 2 });
  k.built('work_lintel', 0, 0, [4.6, 4.6, 0.9], { y: top + 7, walk: true, glow: k.spec.glow });
  k.built('work_cap', 0, 0, [5, 5, 4.2], { y: top + 7.9, walk: true, stuff: 'slab' });
  k.model('altar_stone', -1, 0, { y: top, face: 0 });
  for (const s of [-1, 1]) k.built('pylon', 23.4, s * 7.4, [1.5, 1.5, 7.5], { lit: 'fire' });
  k.chest(1.6, 0);
  for (const [a, c] of [[4.8, 2], [4.8, -2], [-4.8, 0], [10, 4], [10, -4], [15, 6], [15, -6], [23.5, 0]] as const) k.post(a, c);
}

export function pylonAvenue(k: Kit): void {
  k.radius = 26;
  k.ground = paving('slab', [0.56, 0.5, 0.44], { gain: 1.1 });
  row([20, 7.4], [-2, 7.4], 5, (a, c) => k.built('work_colossus', a, c, [2.2, 2.6, 8.4], { v: 0, face: 270 }));
  row([20, -7.4], [-2, -7.4], 5, (a, c) => k.built('work_colossus', a, c, [2.2, 2.6, 8.4], { v: 0, face: 90 }));
  for (const s of [-1, 1]) {
    k.built('house_dam', -9, s * 9.5, [5.5, 2.4, 14], { face: 0 });
    k.model('px_obelisk', -3.6, s * 4.6, { round: true });
    k.wall('work_wall', [-11, s * 15], [-22, s * 9], 5, 1, { v: 0 });
  }
  k.built('work_lintel', -9, 0, [4.4, 2, 2.6], { y: 9.4, walk: true, face: 0, glow: k.spec.glow });
  k.wall('work_wall', [-22, 9], [-22, -9], 5, 1, { v: 0 });
  k.model('altar_stone', -19, 0, { face: 0 });
  k.chest(-16.5, 0);
  k.flask(-18.2, 5.4);
  for (const [a, c] of [[-13, 0], [-15, 4.5], [-15, -4.5], [-4, 0], [4, 2], [4, -2], [12, 0], [22, 0]] as const) k.post(a, c);
}

export function temple(k: Kit): void {
  k.radius = 25;
  k.ground = paving('slab', [0.46, 0.5, 0.62]);
  k.mound(square(13.6, 9.4), 1.6, 3);
  edgeStair(k, 13.6, 3, 1.6, 0, 9);
  peristyle(k, 11.6, 7.6, 3.3, 0.62, 8, { y: 1.6, glow: k.spec.glow });
  hall(k, -2.4, 0, 6, 4.4, 7, { y: 1.6, door: 3.6, roof: 'none', thick: 0.9, v: 1 });
  k.built('work_roof', 0, 0, [12.6, 8.4, 3.2], { y: 10.6, walk: true, face: 90, stuff: 'slab' });
  for (const e of [-1, 1]) k.built('work_gable', e * 12.4, 0, [8.6, 0.5, 3.2], { y: 10.6, walk: true });
  k.built('work_colossus', -6, 0, [2, 2, 5.6], { y: 1.6, v: 2, face: 0, glow: k.spec.glow ?? 'green' });
  for (const s of [-1, 1]) {
    brazier(k, 16.6, s * 6);
    brazier(k, -1.5, s * 2.8, 1.6);
  }
  k.chest(-2.4, 0);
  k.flask(8.6, 3);
  for (const [a, c] of [[1.4, 1.6], [1.4, -1.6], [8.6, 0], [0, 6], [0, -6], [-9.8, 3], [18, 0], [10, -5.6]] as const) k.post(a, c);
}

export function arena(k: Kit): void {
  k.radius = 26;
  k.ground = paving('sand', [0.5, 0.5, 0.56], { heart: 0.4 });
  tiers(k, [12, 14.6, 17.2], 1.5, 2.7, 20, true, 'stone');
  roundWall(k, 19.4, 20, 8, 1, { v: 3, skip: [0, 5, 10, 15] });
  for (const i of [0, 5, 10, 15]) k.built('work_wall', Math.cos(i * 18 * RAD) * 19.4, Math.sin(i * 18 * RAD) * 19.4, [3.2, 0.5, 3], { y: 5, walk: true, face: i * 18, v: 3 });
  k.built('hexped', 0, 0, [1.6, 1.6, 1.3], { round: true });
  k.built('totem', 0, 0, [0.6, 0.6, 4.4], { y: 1.4, round: true, walk: true });
  k.ring(4, 8.6, (a, c) => brazier(k, a, c), { start: 45 });
  k.chest(-2.8, 0);
  k.flask(2.8, 1);
  postRing(k, 8, 6.4, [0, 0], 22);
}

export function serpentShrine(k: Kit): void {
  k.radius = 23;
  k.ground = paving('slab', [0.44, 0.5, 0.6], { rays: 8 });
  k.mound(10.5, 1.3, 3);
  moundStair(k, 10.5, 3, 1.3, 0, 6);
  k.model('yg_snake', -3, 0, { s: 2.3, y: 1.3, face: 0, keep: 0.5 });
  k.ring(8, 14.5, (a, c, deg) => k.model('px_fang_big', a, c, { face: deg + 180, round: true, s: 1.2 }), { start: 22.5 });
  k.model('sh_altar', 6.4, 0, { y: 1.3, face: 0 });
  for (const s of [-1, 1]) {
    brazier(k, 8.4, s * 4.4, 1.3);
    brazier(k, 16.4, s * 4);
  }
  k.chest(8.8, 0);
  k.flask(4.6, -4.6);
  for (const [a, c] of [[5, 3.4], [5, -3.4], [8, 7], [8, -7], [16.5, 0], [0, 12], [0, -12], [-12, 0]] as const) k.post(a, c);
}
