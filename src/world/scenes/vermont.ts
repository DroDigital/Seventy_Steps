/**
 * The scenes of Vermont's secrets (data/poisWaking.ts): the hollow the Outer Ones brushed clean, the Martense house, the brook after the
 * flood, the black stone of Dark Mountain, and Akeley's farm. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { deadTree, gnawed, HUES, menhir, paving, row, scree } from './common';

const LEAFMOULD: Vec3 = [0.34, 0.3, 0.24];
const SCHIST: Vec3 = [0.4, 0.41, 0.42];
const CHAR: Vec3 = [0.2, 0.18, 0.17];

/** A cave in the hill with its floor swept in arcs, metal cylinders stood ready along the wall, crates marked for the railway, and the claw-prints that end mid-stride. */
export function roundHillCache(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.4;
  k.ground = { ...paving('gravel', SCHIST, { gain: 1, reach: 5 }), bands: [{ r0: 0.2, r1: 0.28, k: 0.72 }, { r0: 0.42, r1: 0.5, k: 0.72 }, { r0: 0.64, r1: 0.7, k: 0.78 }] };
  k.mound(4.4, 3, 3.4, [-8.4, 0]);
  k.put('sc_burrow', -2.6, 0, { s: 1.25, tint: SCHIST, keep: 0.4 });
  k.glow(-3.4, 0, 'purple', 1.2, 1.1);
  for (const [a, c, v] of [[-1.6, 3.9, 0], [-0.9, 4.7, 0], [0.2, 5.1, 1]] as const) k.put('sc_brain', a, c, { v, face: 300 });
  const crate = k.put('fh_crate', 1.9, 5.9, { s: 1.7, face: 20 });
  k.put('fh_crate', 3, 5.2, { s: 1.4, face: 56 });
  standOn(k, crate, 'fh_crate', 1.9, 5.8, { s: 1.2, face: 44 });
  k.put('orn_slate', 0.6, -4.2, { s: 1.4, face: 60 });
  k.put('sc_black_stone', -1.4, -4.9, { s: 0.62, face: 40 });
  k.put('lb_telescope', 4.2, -4.4, { face: 200 });
  k.put('sc_prints', 3.4, 0.2, { v: 2, face: 6, s: 0.8 });
  k.put('swp_lantern', 0.9, -3.2, { lit: 'lamp', flame: 0.85 });
  k.put('shovel_dirt', 3.4, 3.4, { face: 110 });
  for (const [a, c, id, s] of [[-7, 7.4, 'rocks_tall', 1.15], [-7.2, -7.2, 'rock_tall', 1.15], [7.4, 7.6, 'rocks_tall', 0.72], [7.8, -7.8, 'rock_tall', 0.8]] as const) k.put(id, a, c, { s, face: a * 19, round: true, tint: SCHIST, keep: 0.5, y: -0.25 });
  deadTree(k, 2.6, 9.8, 2, { s: 0.85 });
  k.chest(1, 2.3);
  k.keep(1, -1.4);
  k.post(4.6, 1.4);
  k.post(3.6, -2.2);
  scree(k, 7, 5, 12, { tint: SCHIST });
  k.moon(4, 0, 7, 1.1);
  k.motes(-2, 0, 2.6, HUES.purple, { rate: 3 });
}

/** The Martense mansion with its roof fallen in: the great chimney and two walls, the stair standing worn in the middle of it, and the tunnels their children dug. */
export function martenseMansion(k: SceneKit): void {
  k.radius = 16;
  k.paved = 11.6;
  k.ground = paving('flag', [0.32, 0.31, 0.3], { gain: 1, reach: 5 });
  const black = { tint: CHAR, stuff: 'brick' as const };
  k.walls('work_wall', [[6.4, 7], [-6.4, 7], [-6.4, -7], [2.6, -7]], 5.6, 0.7, { ...black, v: 4, doors: [[1, 0.5, 2.6], [0, 0.42, 1.8]] });
  k.put('px_chimney', -5.2, 4.2, { s: 1.12, tint: [0.3, 0.2, 0.18], keep: 0.4 });
  k.put('fh_hearth', -4.9, -3.6, { s: 1.3, tint: CHAR, keep: 0.4 });
  k.put('rh_stair', -1.6, -2.6, { face: 270, s: 1.5, tint: CHAR, keep: 0.6 });
  k.put('rv_rafters', -3.2, 0.6, { y: 4.4, s: 0.5, face: 6, walk: true });
  k.put('fh_beam_lean', 1.8, 3.4, { face: 40, s: 2, tint: CHAR, keep: 0.6, walk: true });
  k.put('fh_beam_lean', -2.8, 5, { face: 100, s: 1.8, tint: CHAR, keep: 0.6, walk: true });
  k.put('sc_burrow', 7.4, 5.4, { face: 330, s: 0.85, v: 1 });
  k.put('sc_burrow', 2.4, -10.4, { face: 40, s: 0.8, v: 1 });
  k.glow(-2.4, -3, 'purple', 0.8, 0.3);
  k.put('lb_iron_bed', 0.2, 5.4, { face: 90, s: 1.2 });
  k.put('out_feast', -2.8, 1.8, { face: 90, s: 0.9 });
  k.put('unn_sheeted', 2.6, -5.4, { face: 330, s: 0.85 });
  k.put('hnd_grave', 9.2, -4.4, { face: 60, s: 0.95 });
  k.put('grave_broken', 10.4, -2.8, { face: 20 });
  k.put('gy_stone_1', 10.6, -6.4, { face: 350, s: 1.1 });
  k.put('lightpost', 8.8, 2, { face: 170, lit: 'lamp', s: 0.95 });
  deadTree(k, -9.8, 9.4, 0, { s: 1.05 });
  deadTree(k, -10.4, -8.8, 2, { s: 1.1 });
  deadTree(k, 9.4, 10.2, 5, { s: 0.85 });
  k.chest(-4.4, 0.2);
  k.flask(0.6, -4.6);
  for (const [a, c] of [[3.4, 0.6], [-0.8, 3.4], [4.6, -3.8], [6.8, 0.2], [9.8, 4], [5.2, -9.4], [-3.9, -5.4]] as const) k.post(a, c);
  gnawed(k, 10, 2, 11);
  k.strew(9, 2, 10, (a, c, i) => k.put(i % 2 ? 'rn_bricks' : 'pd_debris', a, c, { face: k.rng() * 360, walk: true, tint: [0.3, 0.22, 0.2], keep: 0.4 }));
  k.moon(1.6, 0.4, 7.6, 1.4);
}

/** A bend of the brook after the flood: a black pool banked with wrack, a broken foot-bridge, and what it carried down, pink and many-limbed, caught on the stones. */
export function brookOfBodies(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11;
  k.ground = paving('mud', LEAFMOULD, { gain: 1, reach: 6 });
  k.pool([[4.6, 9.4], [2.2, 5.4], [2.9, 1], [2.4, -4], [4.4, -9.6], [-0.6, -10.4], [-3.4, -5], [-3, 0.2], [-3.8, 5], [-1.2, 10.4]], { depth: 1, under: 0.22, bank: 1.7, tint: [0.045, 0.05, 0.075], foam: [0.3, 0.32, 0.4], flow: [0, -0.5], glow: 0.1 });
  k.put('sc_strange_body', 3.4, 2.6, { face: 24, s: 1.25, y: -0.17 });
  k.put('sc_strange_body', -1, -6, { face: 200, s: 1, y: -0.62 });
  k.glow(2.6, 1.8, 'purple', 0.9, 1.1);
  row([4.6, -0.8], [3, -0.8], 2, (a, c, i) => k.put('mp_deck', a, c, { walk: true, y: 0.12 - i * 0.02, face: 90, tint: LEAFMOULD, keep: 0.7 })); // what the flood left of the foot-bridge, on either bank
  k.put('mp_deck', -3.8, -0.8, { walk: true, y: 0.1, face: 84, tint: LEAFMOULD, keep: 0.7 });
  k.put('fh_beam_lean', 0.4, -1.4, { face: 60, s: 1.6, y: -0.8, walk: true });
  for (const [a, c, s, face] of [[0.8, 6.8, 1.1, 60], [-1.8, 2.6, 1, 130], [1.6, -7.6, 1.2, 100]] as const) k.put('nt_log', a, c, { s, face, y: -0.8, walk: true });
  for (const [a, c, s] of [[0.4, 3.6, 0.9], [-0.8, -2.8, 0.8], [1.4, -4.6, 0.65], [-2, 8.4, 1]] as const) k.put('st_rock_5', a, c, { s, y: -0.85, round: true, tint: SCHIST, keep: 0.4, walk: true });
  for (const [a, c] of [[3.6, 6.4], [3.4, -3.2], [-4.2, 3], [-4.4, -4.6], [4.4, -7], [-3.4, 8.4], [3.8, 4.4]] as const) k.put('sc_reeds', a, c, { s: 0.95 + k.rng() * 0.3, face: k.rng() * 360, walk: true });
  k.put('col_tree', -6.6, 6, { s: 0.9 });
  deadTree(k, -7, -7.4, 1, { s: 0.95 });
  k.put('swp_lantern', 6.4, 2.2, { lit: 'lamp', flame: 0.8 });
  k.put('shovel_dirt', 6.9, 3.2, { face: 200 });
  k.put('fh_crate', 7.4, 0.9, { s: 1.3, face: 30 });
  k.chest(-5.6, 0.6);
  scree(k, 7, 5.6, 12, { tint: SCHIST });
  k.mist(0, 0, 6);
  k.moon(1.4, -1, 7, 1.3);
  k.fx(0.6, 1.4, -0.3, 6);
}

/** The black stone on its shelf over the drop, a lens of glyphs that crawl, quarried blocks cut from it and roped to go, and the lamps they work by. */
export function blackStone(k: SceneKit): void {
  k.radius = 10.5;
  k.paved = 8.4;
  k.ground = paving('gravel', [0.34, 0.34, 0.36], { gain: 0.95, reach: 4 });
  k.put('sc_black_stone', -2.6, 0, { s: 1.35 });
  k.glow(-0.9, 0, 'magenta', 2, 1.6);
  k.ring(5, 6.4, (a, c, deg, i) => menhir(k, a, c, i, { face: deg + 180, s: 0.6 + (i % 3) * 0.1, tint: [0.25, 0.25, 0.28], keep: 0.4, y: -0.2 }), { arc: [110, 250] });
  for (const [a, c, s, face] of [[1.6, 4, 0.8, 30], [2.4, -4.6, 0.7, 70], [3.6, 5, 0.5, 120]] as const) k.put('ar_block', a, c, { s, face, tint: [0.16, 0.16, 0.19] });
  for (const [a, c] of [[0.8, 2.7], [0.8, -2.7]] as const) k.put('sc_brain', a, c, { s: 0.95, v: 1 });
  k.put('sc_fused', 2.6, 0.9, { face: 40 });
  k.put('sc_prints', 4.8, -0.4, { v: 2, face: 8, s: 0.85 });
  k.put('orn_slate', -0.6, 4.6, { s: 1.5, face: 300 });
  k.put('kf_pulley', 0.2, -5, { s: 1.5, face: 40 });
  k.put('swp_lantern', 3.2, 3.2, { lit: 'lamp', flame: 0.8 });
  k.chest(-4.4, 2.2);
  for (const [a, c] of [[3.6, 1.6], [1.6, -1.6], [4.8, -2.8], [-0.8, 2.8]] as const) k.post(a, c);
  scree(k, 6, 5, 9.6, { tint: SCHIST });
  k.motes(-2.4, 0, 3, HUES.magenta, { rate: 6, rise: 0.4 });
  k.moon(2.4, 0, 6.5, 1);
  k.fx(-2.6, 0, 0.3, 6);
}

/** Akeley's farm in its hollow: the white house with one lamp behind the blind, the dog at the end of its chain before the kennel, the box with its flag up, and the wires down. */
export function lonelyFarm(k: SceneKit): void {
  k.radius = 16;
  k.paved = 9;
  k.ground = paving('dirt', LEAFMOULD, { gain: 1, reach: 7 });
  k.house(-6.8, 1.6, [4.6, 3.3, 3.9], 'clapboard', 0, { seed: 23 });
  k.put('lightpost', -1.4, 4.6, { s: 0.9, lit: 'lamp', face: 180 });
  k.put('sc_kennel', 1.2, -4.8, { face: 30 });
  k.put('sc_letter_box', 7.4, 1.9, { face: 180 });
  k.put('lb_sheets', 6.9, 1.4, { walk: true, face: 50, s: 1.2 });
  k.put('ms_shed_b', -5.8, -10, { s: 0.52, face: 40 });
  k.put('hay_bale', -0.8, -9.2, { face: 20 });
  k.put('cart', 2.6, -9, { face: 100 });
  k.put('wk_well', 3.4, 6.8, { s: 0.95, face: 230 });
  const table = k.put('fh_table', 2.2, 1.7, { face: 90, s: 0.8, tint: LEAFMOULD, keep: 0.8 });
  standOn(k, table, 'og_gramophone', 2.2, 1.7, { face: 10, walk: true }); // the machine he played them on, out on the grass with the record still turning
  for (const [a, c] of [[9.8, 7.4], [5.2, 12.2]] as const) k.put('ms_pole', a, c, { s: 1.75, round: true, face: 20, stretch: [1.2, 1, 1.2] });
  k.put('sc_prints', 4, -1.6, { v: 2, face: 30, s: 0.85 });
  k.put('sc_prints', -0.4, 7.4, { v: 2, face: 70, s: 0.85 });
  row([9.6, -9], [12.6, -3.6], 3, (a, c) => k.put('ms_barricade', a, c, { face: 28, tint: LEAFMOULD, keep: 0.7 }));
  row([12.6, 3.8], [10, 9.6], 3, (a, c) => k.put('ms_barricade', a, c, { face: 338, tint: LEAFMOULD, keep: 0.7 }));
  k.put('swp_lantern', 7, 2.9, { lit: 'lamp', flame: 0.8 });
  deadTree(k, -11.4, 9, 3, { s: 1 });
  k.put('sc_boards', -2.8, -1.4, { walk: true, face: 60 });
  k.moon(3, 0, 8, 1.3);
  k.smoke(-6.8, 1.6, 7.6, { rate: 1.6 });
  k.chest(-1.6, -3.1);
}
