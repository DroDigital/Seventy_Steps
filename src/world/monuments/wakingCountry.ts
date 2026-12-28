/**
 * The blueprints of the waking world's country and coast (data/monumentsWaking.ts): a covered bridge over a gully, a great barn and its
 * silo, a mill with its wheel, a wreck on the strand, a branch line's station, a windmill, a market arcade between two porticos, a mine's head, a
 * chambered barrow under its stones, and an iron furnace with its kilns. Each lays its ground, its pieces, its guard's posts and its chest.
 */

import type { Kit } from '../monumentKit';
import { arch, brazier, column, edgeStair, hall, moundStair, paving, roundWall, row } from './common';

const EARTH = [0.44, 0.42, 0.38] as const;

export function coveredBridge(k: Kit): void {
  k.radius = 21;
  k.ground = paving('dirt', EARTH, { gain: 1 });
  for (const s of [-1, 1]) k.mound([[4.5, s * 5.4], [4.5, s * 19], [-4.5, s * 19], [-4.5, s * 5.4]], -3.4, 2.6); // the gully, either side of the pier the bridge stands on
  for (const s of [-1, 1]) {
    k.wall('work_wall', [10.5, s * 2.7], [-10.5, s * 2.7], 5, 0.4, { stuff: 'wood', v: 2 });
    for (const e of [-1, 1]) k.wall('work_wall', [e * 10.6, s * 2.9], [e * 10.6, s * 6.4], 1.6, 0.9, { v: 0 }); // the abutments
    k.prop('lamp', 12.4, s * 4.8);
  }
  k.built('work_floor', 0, 0, [2.5, 10.6, 0.3], { y: -0.11, walk: true, stuff: 'wood', face: 0 }); // (2026-12-28: its boards a hand's breadth proud of the ground, as paving is, walkOver.ts: they were fifteen centimetres up, and the chest and every boot stood sunk in them)
  k.built('work_roof', 0, 0, [10.9, 2.9, 2.6], { y: 5, walk: true, face: 90 });
  for (const e of [-1, 1]) {
    k.built('work_gable', e * 10.7, 0, [3.1, 0.2, 2.6], { y: 5, walk: true, stuff: 'wood' });
    k.built('work_wall', e * 10.7, 0, [3.1, 0.2, 0.8], { y: 4.2, walk: true, stuff: 'wood' });
  }
  k.model('rn_cart', -15, -3.5, { face: 60 });
  k.chest(0, 0.6);
  k.flask(-3, -0.8);
  for (const [a, c] of [[6, 0], [-6, 0], [3, 0.8], [-3, 0.8], [14, 0], [-14, 0], [16, 5], [-16, -5]] as const) k.post(a, c);
}

export function greatBarn(k: Kit): void {
  k.radius = 21;
  k.ground = paving('dirt', EARTH, { gain: 1 });
  hall(k, 0, 0, 10, 6.4, 6.4, { stuff: 'clapboard', door: 4.6, back: 4.6, rise: 5.2, thick: 0.5 });
  for (const s of [-1, 1]) row([6, s * 3.2], [-6, s * 3.2], 4, (a, c) => k.built('work_column', a, c, [0.22, 0.22, 6.4], { v: 1, stuff: 'wood', round: true }));
  k.built('work_drum', 5, -10.2, [2.7, 2.7, 11], { round: true, v: 12 });
  k.built('work_cap', 5, -10.2, [2.9, 2.9, 2.8], { y: 11, walk: true, v: 12 });
  for (const [a, c] of [[-4, 4.4], [-5.6, 3.6], [-6.5, -4.4], [3, -4.6]] as const) k.model('hay_bale', a, c, { face: a * 40 });
  k.model('cart', 14.5, 5, { face: 110 });
  for (const [a, c, w] of [[7, 6.71, 0], [-7, 6.71, 0], [0, -6.71, 180]] as const) k.model('rh_boarded_window', a, c, { y: 2.2, face: 90 + w, walk: true });
  row([17, 9], [17, -9], 7, (a, c, i) => i !== 3 && k.model('ms_rail_post', a, c, { face: 0 }));
  k.chest(-7.5, 0);
  k.flask(6, 4);
  for (const [a, c] of [[4, 0], [0, 2], [0, -2], [-4, 0], [13, 0], [-13, 0], [15, -6], [-2, 10]] as const) k.post(a, c);
}

export function mill(k: Kit): void {
  k.radius = 21;
  k.ground = paving('dirt', EARTH, { gain: 1 });
  k.mound([[9, -7.2], [9, -11], [-9, -11], [-9, -7.2]], -2.2, 1.6); // the race
  hall(k, 0, 0, 7.5, 5, 7.6, { v: 2, door: 3.4, sides: 0, roof: 'broken', rise: 5.4, thick: 1 }); // fieldstone, its roof fallen in
  k.built('work_wheel', 1, -6.6, [4.4, 1, 8.8], { y: -2.2, face: 90, walk: true });
  k.built('work_wheel', -5, 6.4, [1.6, 0.4, 3.2], { face: 90, walk: true }); // a spare stone's frame, leaned on the wall
  hall(k, -3, 10.5, 3.4, 3, 3.4, { stuff: 'wood', door: 0, sides: 2.6, roof: 'gable', rise: 2, thick: 0.4 });
  for (const s of [-1, 1]) k.wall('work_wall', [9, -9.1 + s * 2.6], [-9, -9.1 + s * 2.6], 2.5, 0.5, { y: -1.6 }); // (2026-12-22: down into the race's banks: they stood at the yard's level, over them)
  k.wall('work_wall', [12, -9.1], [18, -9.1], 2.6, 0.5, { stuff: 'wood', v: 0, y: 0.6, walk: true }); // the flume that fed it
  for (const [a, c] of [[3.4, 2.6], [4.6, 3.4], [-5, -3.2]] as const) k.model('rn_barrel', a, c, { round: true });
  k.model('rn_cart', 12.5, 4.5, { face: 70 });
  k.chest(-5.6, -0.6);
  k.flask(-3, 10.5);
  for (const [a, c] of [[4, 0], [0, -2.4], [0, 2.6], [-2.6, -2.6], [12, 0], [14, 6], [4, 9.5], [-13, -2]] as const) k.post(a, c);
}

export function shipwreck(k: Kit): void {
  k.radius = 21;
  k.ground = paving('sand', [0.5, 0.48, 0.44], { gain: 1 });
  k.model('wreck', -4, 0, { s: 1.35, face: 115, keep: 0.6 });
  k.model('wreck', 13, -12.5, { s: 0.62, face: 250, keep: 0.6 }); // her stern, broken off and thrown further up
  for (const [a, c, h] of [[6, 14.5, 14], [-2, -14, 9]] as const) { // two spars driven into the sand
    k.built('work_column', a, c, [0.32, 0.32, h], { v: 1, stuff: 'wood', round: true });
    k.built('work_lintel', a, c, [3.2, 0.14, 0.3], { y: h * 0.72, walk: true, stuff: 'wood', face: a * 20 });
  }
  for (const [a, c, id] of [[15.5, -5.4, 'barrel'], [16.8, -4.4, 'barrel'], [3, 11.5, 'crate'], [0, 17, 'rowboat'], [16.5, 6.5, 'cannon'], [14.6, 8, 'crate']] as const) k.model(id, a, c, { face: a * 61, round: id === 'barrel' });
  for (const [a, c, id] of [[-12, -12, 'rocks_sand_a'], [-15, 9, 'rocks_sand_b']] as const) k.model(id, a, c, { round: true, face: 40 });
  for (const s of [-1, 1]) brazier(k, 19, s * 9);
  k.chest(10, 0);
  k.flask(8, 3);
  for (const [a, c] of [[12, 3], [13, -2], [8, -5], [9, 6.5], [15, 1], [17, -1.4], [11.5, 9.5], [5.5, 5.5]] as const) k.post(a, c);
}

/** A branch line's station, given up: the rails, a platform and its house, a water tank on stilts, a car left on the line. */
export function depot(k: Kit): void {
  k.radius = 22;
  k.ground = paving('gravel', [0.44, 0.44, 0.42], { gain: 1 });
  for (const a of [-5.7, -4.3]) k.court.run('ms_rail', [a, -20], [a, 20], { walk: true });
  k.mound([[5.6, 12], [5.6, -12], [-1.8, -12], [-1.8, 12]], 0.8, 1.6); // the platform
  k.built('work_floor', 1.9, 0, [11.8, 3.5, 0.3], { y: 0.8, walk: true, stuff: 'wood', face: 0 });
  hall(k, 2.6, 0, 2.3, 6, 4.2, { y: 0.8, stuff: 'clapboard', v: 2, door: 2.4, back: 2.4, roof: 'hip', rise: 2.8, thick: 0.4 });
  row([-1, 9], [-1, -9], 5, (a, c) => k.built('work_column', a, c, [0.14, 0.14, 3.6], { y: 0.8, v: 1, stuff: 'wood', round: true })); // the canopy's posts
  k.built('work_roof', -0.4, 0, [10.46, 1.3, 0.7], { y: 4.4, walk: true, face: 0, v: 0 });
  for (const [da, dc] of [[1.5, 1.5], [1.5, -1.5], [-1.5, 1.5], [-1.5, -1.5]] as const) k.built('work_column', -11 + da, 13 + dc, [0.24, 0.24, 7], { v: 1, stuff: 'wood', round: true });
  k.model('wk_tank', -11, 13, { y: 7, walk: true, round: true, keep: 0.5 });
  k.built('work_cap', -11, 13, [2.5, 2.5, 2], { y: 9.8, walk: true, v: 10 });
  for (const a of [-5.7, -4.3]) for (const c of [-12.2, -11.2, -6.8, -5.8]) k.built('work_wheel', a, c, [0.42, 0.08, 0.84], { y: 0.25, face: 0, stuff: 'metal', walk: true }); // (2026-12-22: the box car's wheels, on the rails: it hung over them)
  k.built('work_wall', -5, -9, [4.6, 1.35, 2.9], { y: 0.95, face: 0, stuff: 'wood' }); // a box car, left where it stopped
  k.built('work_roof', -5, -9, [4.7, 1.4, 0.5], { y: 3.85, walk: true, face: 0, stuff: 'metal' });
  k.built('work_column', -8, 3, [0.13, 0.13, 9], { v: 1, stuff: 'metal', round: true }); // the signal
  k.built('work_lintel', -8, 2.1, [1.1, 0.08, 0.32], { y: 8.2, walk: true, stuff: 'metal', face: 0 });
  for (const [a, c, id] of [[4.6, 8.6, 'crate'], [4.9, -8.4, 'barrel'], [9.5, -6, 'rn_cart']] as const) k.model(id, a, c, { face: a * 37, round: id === 'barrel', y: a < 5.4 ? 0.8 : 0 });
  for (const c of [-14, 14]) k.prop('lamp', 8.5, c);
  k.chest(2.6, 0);
  k.flask(4.4, -3);
  for (const [a, c] of [[2.6, 3.4], [2.6, -3.4], [7.6, 4], [-2.8, 0], [9, 0.5], [10, -3], [-8.5, -3], [-9, 8]] as const) k.post(a, c);
}

export function windmill(k: Kit): void {
  k.radius = 17;
  k.ground = paving('dirt', EARTH, { gain: 1 });
  k.mound(8, 1.2, 4);
  moundStair(k, 8, 4, 1.2, 0, 3.6);
  k.built('house_tower_round', -1, 0, [4, 4, 15], { y: 1.2, round: true });
  k.built('work_sails', 2.4, 0, [9.5, 0.6, 9.5], { y: 1.2 + 12, walk: true, face: 0 });
  roundWall(k, 6.8, 14, 1.1, 0.4, { y: 1.2, skip: [0], stuff: 'wood' });
  hall(k, 9.5, -10, 3.2, 2.8, 3.2, { stuff: 'clapboard', door: 0, sides: 2.4, rise: 2 });
  for (const [a, c] of [[11, 9], [12.6, 8.2], [10.4, 10.8]] as const) k.model('hay_bale', a, c, { face: a * 30 });
  k.model('cart', 13.5, 2, { face: 100 });
  k.chest(9.5, -10);
  for (const [a, c] of [[4.6, 2.4], [4.6, -2.4], [-1, 5.2], [-1, -5.2], [12, 0], [13, -6], [10, 6], [-6, 0]] as const) k.post(a, c);
}

export function arcade(k: Kit): void {
  k.radius = 22;
  k.ground = paving('cobble', [0.5, 0.48, 0.46]);
  k.mound([[14.5, 7.4], [14.5, -7.4], [-14.5, -7.4], [-14.5, 7.4]], 0.8, 2.4);
  for (const e of [1, -1]) {
    edgeStair(k, 14.5, 2.4, 0.8, e > 0 ? 0 : 180, 9);
    for (const c of [5.6, 2.4, -2.4, -5.6]) column(k, e * 13, c, 0.55, 8, { y: 0.8 });
    k.built('work_lintel', e * 13, 0, [6.6, 0.7, 1.1], { y: 8.8, walk: true });
    k.built('work_gable', e * 13, 0, [6.9, 0.5, 2.6], { y: 9.9, walk: true });
  }
  for (const s of [-1, 1]) {
    k.wall('work_wall', [11, s * 6.2], [-11, s * 6.2], 8.8, 0.9, { y: 0.8, stuff: 'brick', v: 2 });
    for (const a of [6, -6]) k.prop('lamp', a, s * 4.8, undefined, undefined, 0.8);
  }
  k.built('work_roof', 0, 0, [13.4, 6.7, 2.6], { y: 9.9, walk: true, face: 90, v: 2 });
  k.model('fountain', 0, 0, { y: 0.8, round: true });
  k.chest(-5, 0);
  k.flask(7, -2.4);
  for (const [a, c] of [[9, 0], [5, 1.6], [5, -1.6], [-9, 0], [-3, 1.6], [-3, -1.6], [17, 3], [-17, -3]] as const) k.post(a, c);
}

export function minehead(k: Kit): void {
  k.radius = 21;
  k.ground = paving('gravel', [0.42, 0.42, 0.4], { gain: 1 });
  k.mound(4.6, 4.4, 5, [-16.4, 0]);
  k.model('kc_gate_rock', -8.4, 0, { s: 1.35, face: 0 }); // (2026-12-22: at the hill's foot, its rails running in under it: it stood to its middle in the hill, and the rails and the sill's light with it)
  k.built('work_wall', -8.6, 0, [2.6, 0.3, 5.2], { face: 0, tint: [0.012, 0.014, 0.014], glow: undefined }); // the adit's dark
  k.built('work_floor', -5.6, 0, [1.5, 0.35, 0.3], { face: 0, walk: true, lit: 'sigil' });
  k.model('px_derrick', -1.5, 10, { s: 1.75, face: 90, keep: 0.6 });
  k.model('ms_shed_a', 5, -9.5, { s: 0.8, face: 90, keep: 0.6 });
  k.court.run('ms_rail', [-8.2, 0.7], [13, 0.7], { walk: true });
  k.court.run('ms_rail', [-8.2, -0.7], [13, -0.7], { walk: true });
  k.model('rn_cart', 4.5, 0, { face: 90 });
  for (const [a, c, id] of [[8, 5, 'ms_barrel'], [9.2, 5.8, 'ms_barrel'], [0, -4, 'fh_crate'], [1, -4.8, 'fh_crate'], [12.5, -6, 'wk_generator']] as const) k.model(id, a, c, { face: a * 23, round: id === 'ms_barrel' });
  for (const [a, c] of [[-3, -11], [-9, 12]] as const) k.model('rocks_tall', a, c, { round: true, face: 50 });
  for (const s of [-1, 1]) k.prop('lamp', 14, s * 4.8);
  k.chest(-4.6, 5.6);
  k.flask(5, -5.5);
  for (const [a, c] of [[-4.5, 0], [0, 2.6], [0, -2.6], [7, 2], [10, 0], [3, 6], [12, 7], [15, -5]] as const) k.post(a, c);
}

export function barrow(k: Kit): void {
  k.radius = 21;
  k.ground = paving('grass', [0.42, 0.46, 0.4], { gain: 1, reach: 4 });
  k.mound(8, 4, 8);
  moundStair(k, 8, 8, 4, 0, 3);
  k.ring(6, 6.9, (a, c, deg, i) => k.model((['nt_menhir_a', 'nt_menhir_c', 'nt_menhir_d'] as const)[i % 3]!, a, c, { y: 4, round: true, face: deg + 90 }), { start: 30 });
  k.built('trilith', -1.5, 0, [2.5, 1, 5.2], { y: 4, face: 0, glow: k.spec.glow });
  for (const s of [-1, 1]) k.model('nt_menhir_b', 16.5, s * 3.6, { round: true, s: 0.8, face: 0 });
  k.built('trilith', 17, 0, [2.2, 0.9, 4.4], { face: 0, walk: true });
  k.ring(16, 17.5, (a, c, deg, i) => i % 2 === 0 && k.model('st_rock_5', a, c, { round: true, face: deg }), { arc: [30, 330] });
  k.chest(1.5, 0);
  for (const [a, c] of [[3, 1.8], [3, -1.8], [-4.2, 1.6], [-4.2, -1.6], [0.5, 4], [19, 4], [19, -4], [12, 10]] as const) k.post(a, c);
}

export function furnace(k: Kit): void {
  k.radius = 21;
  k.ground = paving('gravel', [0.4, 0.38, 0.36], { gain: 1 });
  k.built('pylon', -3, 0, [4.4, 4.4, 13], { lit: 'fire', face: 0 });
  for (const deg of [0, 90, 270]) arch(k, -3 + Math.cos((deg * Math.PI) / 180) * 4.9, Math.sin((deg * Math.PI) / 180) * 4.9, deg, 4.4, 4.6, 1.2, { stuff: 'brick' });
  row([8, 11], [-8, 11], 3, (a, c) => {
    k.built('work_drum', a, c, [3, 3, 1.4], { round: true, stuff: 'brick' });
    k.built('work_dome', a, c, [3, 3, 3], { y: 1.4, walk: true, stuff: 'brick' });
  });
  hall(k, 7.5, -8.5, 4.6, 3.6, 4, { stuff: 'wood', door: 0, sides: 5, roof: 'gable', rise: 2.2, thick: 0.4 });
  for (const [a, c, id] of [[3.6, 3.4, 'ms_barrel'], [10.5, 3, 'rn_cart'], [-10, -8, 'rocks_tall']] as const) k.model(id, a, c, { face: a * 31, round: id !== 'rn_cart' });
  k.prop('log', 12, -2);
  for (const s of [-1, 1]) brazier(k, 3.4, s * 3.2);
  k.chest(7.5, -8.5);
  k.flask(0, 6.4);
  for (const [a, c] of [[4.5, 0], [2, 6.5], [0.4, -6.6], [8, 5.6], [14, 0.5], [15, 4], [-3, 7.5], [15, 8]] as const) k.post(a, c);
}
