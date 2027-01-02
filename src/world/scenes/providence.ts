/**
 * The scenes of Providence's and Kingsport's secrets (data/poisWaking.ts): Curwen's vault, the Starry Wisdom's chapel, the high house over the
 * mist, the bungalow at Pawtuxet, the warrens under Copp's Hill, and the crypt of the Festival. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { deadTree, gnawed, HUES, paving, row, scree } from './common';

const SEXTON: Vec3 = [0.32, 0.33, 0.3];
const SALT: Vec3 = [0.56, 0.54, 0.5];
const CLAY: Vec3 = [0.4, 0.31, 0.24];
const SOOT: Vec3 = [0.2, 0.19, 0.2];

/** The Curwen vault, dug into a bank, its door a hand's breadth open and the chain let fall: green light on the step, and urns that have been emptied. */
export function curwenVault(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11;
  k.ground = paving('flag', SEXTON, { gain: 1, reach: 5 });
  k.mound(4.6, 2.6, 3.6, [-7.6, 0]);
  k.put('wk_crypt', -4.4, 0, { face: 0, s: 0.92, tint: [0.4, 0.42, 0.42], keep: 0.5 });
  k.put('sc_door', -0.7, 0, { v: 2, s: 0.92, glow: 'green' });
  k.put('pd_chain', 0.4, 1.35, { walk: true, s: 0.8 });
  k.glow(-2.6, 0, 'green', 1.6, 1.5);
  k.mist(0.4, 0, 2.6, { colour: [0.4, 0.56, 0.46], rate: 3.4, alpha: 0.2 });
  for (const c of [-3.5, 3.5]) {
    k.put('statue_column', 0.6, c, { s: 0.95 });
    k.put('px_brazier', 3.2, c * 1.2, { lit: 'torch', round: true, s: 0.95 });
  }
  k.put('hut_sarc', 3.8, 7.4, { face: 300, s: 0.95 });
  k.put('coffin', 1.6, -6.6, { face: 72 });
  k.put('gy_coffin_lid', 2.8, -7.4, { walk: true, y: 0.05, face: 30 });
  for (const [a, c, s] of [[1.2, 5, 1], [2, 5.5, 0.8], [0.8, -5.2, 0.9], [6.2, 2.6, 0.7]] as const) k.put('urn', a, c, { s });
  k.put('lb_buried_boxes', -0.4, 7.6, { face: 330 });
  k.put('hnd_grave', 7.2, -4.4, { face: 24, s: 0.95 });
  k.put('swp_lantern', 5.6, -2.6, { lit: 'lamp', flame: 0.8 });
  const stones = ['grave_cross', 'gy_stone_1', 'grave_round', 'gy_stone_7', 'grave_broken', 'cross'];
  k.ring(9, 9.8, (a, c, _deg, i) => (i === 4 ? undefined : k.put(stones[i % stones.length]!, a, c, { face: (i * 41) % 30 - 15, s: 1.05 + (i % 3) * 0.12, keep: 0.8 })), { arc: [-78, 78] });
  k.ring(9, 13.9, (a, c, deg, i) => k.put(i % 4 === 2 ? 'iron_fence_broken' : 'iron_fence', a, c, { face: deg + 180, stretch: [1.75, 0.9, 1], keep: 0.8 }), { arc: [95, 265] });
  deadTree(k, -9.4, 8.6, 3, { s: 0.95 });
  deadTree(k, -9.8, -8.6, 0, { s: 0.88 });
  k.moon(5, 2, 7, 1);
  k.chest(1.4, 1.6);
  k.flask(2.2, 2.4);
  for (const [a, c] of [[3.4, 0], [5.8, 5.2], [4.6, -6.2], [8.8, 1.2], [1.8, -3], [8.4, -7.6]] as const) k.post(a, c);
}

/** The nave of the Starry Wisdom, roofless: pointed arches down either side, swept flags, candles set the length of it, and the empty box on its altar. */
export function starryWisdom(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = paving('slab', [0.36, 0.35, 0.38], { gain: 1.05, reach: 3 });
  const stone = { tint: SOOT, keep: 0.45 };
  for (const side of [1, -1]) {
    row([7, side * 4.6], [-6.2, side * 4.6], 5, (a, c, i) => (side === -1 && i === 1 ? k.put('rn_wall_broken', a, c, { ...stone, face: 90 * side, s: 1.35 }) : k.put('rn_arch_goth', a, c, { ...stone, face: 90 * side, s: 1.12 })));
    for (const a of [4.9, 1.7, -1.6]) k.put('sc_candles', a, side * 1.7, { s: 1.2, v: 0, ...(a === 1.7 && { v: 2 }) });
    k.put('rn_flag', -8.6, side * 3.2, { ...stone, y: 1.46, walk: true, s: 1.1 }); // hung in the crown of the arch either side of the altar's
    k.put('wk_candelabrum', -5.4, side * 2.1, { lit: 'torch', flame: 0.55, s: 0.92 });
    for (const a of [3.4, 1.2]) k.put('bench', a, side * 2.95, { face: 180, s: 1.05, ...stone });
  }
  row([-8.6, 3.2], [-8.6, -3.2], 3, (a, c, i) => k.put('rn_arch_goth', a, c, { ...stone, s: i === 1 ? 1.6 : 1.2 }));
  k.put('sw_altar', -5.8, 0, { s: 1.1 });
  k.glow(-5.4, 0, 'magenta', 2.6, 1.1);
  k.put('sw_pulpit', -4.2, 6.7, { face: 270, s: 0.88 });
  k.put('sw_organ', -10.8, 0, { s: 0.95 });
  k.put('sw_chair', -3.2, -6.4, { face: 60 });
  k.put('pd_chandelier', 0.2, 0.2, { s: 0.72, face: 20, y: -0.3, walk: true });
  k.put('rn_bricks', 8.8, 3.8, stone);
  k.put('rn_bricks', -7.4, -5.8, { ...stone, face: 50 });
  k.put('pd_debris', 3.4, -7.2, { ...stone, face: 20 });
  k.put('px_fang', 9.8, -4.8, { ...stone, s: 0.5 });
  k.moon(1, 0, 6.5, 0.8);
  k.motes(-5, 0, 3, HUES.magenta, { rate: 4 });
  k.fx(-5.8, 0, 1.6, 5);
  k.chest(-3.4, 2.6);
  k.keep(-3.2, -1.6);
  k.vessel(8.3, -1);
  for (const [a, c] of [[-3.4, 0.2], [2.6, 0.2], [6.4, 0], [9.2, 1.6], [6.2, -2.8], [-1.6, 0]] as const) k.post(a, c);
}

/** The grey gambrel house at the very edge, its one lit pane toward the land and its door toward the gulf, and the mist standing level with its step. */
export function highHouse(k: SceneKit): void {
  k.radius = 8.5;
  k.paved = 7.5;
  k.ground = paving('crag', [0.46, 0.47, 0.48], { gain: 1.05, reach: 4 });
  k.house(-4.4, 0.4, [3.4, 2.7, 3.2], 'hovel', 180, { seed: 7 });
  k.put('sc_dream_lamp', 0.9, 2.9, { glow: 'purple', s: 0.8 });
  k.glow(-7.8, 0.4, 'purple', 1.8, 1.2);
  for (const [a, c, s] of [[1.4, -4.2, 0.72], [-0.4, 5.6, 0.62], [3.6, 5, 0.5]] as const) k.put('rock_tall', a, c, { s, tint: [0.46, 0.47, 0.48], keep: 0.6, face: a * 60, round: true });
  row([0.6, -1.9], [4.6, -3.2], 3, (a, c) => k.put('ms_barricade', a, c, { face: 70, s: 0.62, tint: [0.42, 0.42, 0.42], keep: 0.5 }));
  k.put('lb_telescope', 1.8, 0.9, { face: 180 });
  k.put('bench', 0.3, -1, { face: 0, s: 0.9 });
  k.put('px_anchor', 3.4, 3, { s: 0.55, face: 40, y: -0.15 });
  k.put('hedge', 4.4, -5.8, { s: 0.6, face: 40 });
  k.mist(-9, 0, 9, { rate: 7, y: [-2, 0.4], size: [3, 5], alpha: 0.24, colour: [0.56, 0.58, 0.68] });
  k.mist(-2, 0, 7, { alpha: 0.12 });
  k.fx(-9.5, 0, -1.5, 8);
  k.chest(1.4, -0.6);
}

/** Curwen's bungalow in earth salted white: its chimney smokes, its cellar hatch lies open on a light too deep for a cellar, and beside it the vats. */
export function pawtuxetFarm(k: SceneKit): void {
  k.radius = 16;
  k.paved = 14;
  k.ground = { ...paving('dirt', SALT, { gain: 1.3, reach: 7 }), bands: [{ r0: 0.55, r1: 1, k: 0.85 }] };
  k.house(-6.6, 2.4, [4.4, 3.1, 2.7], 'clapboard', 0, { seed: 11 });
  k.put('sc_vault_stair', 1, -4.6, { face: 20, s: 0.95, tint: SALT, keep: 0.4 });
  k.glow(1, -4.6, 'green', 0.7, 0.9);
  k.put('rh_door', 2.6, -7.4, { face: 30, y: 0.12, stretch: [1, 0.2, 5], walk: true });
  k.put('ms_leanto', -9, -8.4, { s: 0.75, face: 20, tint: SALT, keep: 0.7 });
  k.put('al_still', -6.2, -5.6, { face: 30, s: 1.1 });
  k.put('shn_carboys', -4.6, -7.4, { face: 340, s: 1.1 });
  k.put('lb_buried_boxes', 4.4, 5.2, { face: 30, s: 1.15 });
  k.put('coffin', 5.8, 2.6, { face: 74 });
  k.put('sc_shroud', 7.4, 3.6, { y: 0.03, face: 50 });
  k.put('hnd_grave', 6.6, -1.4, { face: 100, s: 0.9 });
  k.put('cart', 8.6, 7.2, { face: 140 });
  k.put('wk_well', -0.6, 9.8, { s: 0.92, face: 200 });
  k.put('lightpost', 2.4, 0.9, { lit: 'lamp', s: 0.9, face: 100 });
  k.put('swp_lantern', -2.6, 3.8, { lit: 'lamp', flame: 0.7 });
  k.ring(8, 14.6, (a, c, deg, i) => k.put('ms_barricade', a, c, { face: deg + 180, tint: SALT, keep: 0.5, s: 1.05 + (i % 2) * 0.1 }), { arc: [60, 300] });
  for (const [a, c, i] of [[-12.4, 8.4, 1], [9.4, -9.6, 4], [-12.6, -3.6, 3]] as const) deadTree(k, a, c, i, { tint: SALT, s: 0.9 });
  k.chest(-2.8, -2.8);
  for (const [a, c] of [[3.4, -2.6], [3.4, 3.2], [7.4, 0.8], [-1.6, 6.4], [-3.2, -5.2], [9.6, 3.2]] as const) k.post(a, c);
  gnawed(k, 6, 4, 12);
  k.smoke(-6.6, 2.4, 6.4, { rate: 2 });
  k.moon(4, 1, 7.5, 1);
}

/** A cut in a clay bank shored with ship's timber, the stair that goes in under the hill, the old well, and Pickman's canvas left on its easel facing the hole. */
export function coppsHillWarrens(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.8;
  k.ground = paving('dirt', CLAY, { gain: 1.1, reach: 5 });
  k.mound(4, 2.5, 3, [-8, 1.2]);
  k.put('sc_burrow', -2.2, 1.2, { v: 1, s: 1.12, y: 0 });
  k.glow(-3.2, 1.2, 'green', 1.1, 0.5);
  k.put('wk_well', 1.8, -5.8, { s: 0.95, face: 40, tint: CLAY, keep: 0.6 });
  k.put('sc_easel', 2.4, 3.6, { face: 150, s: 1.12 });
  k.put('swp_lantern', 1.6, 4.5, { lit: 'lamp', flame: 0.85 });
  k.put('rv_painting', -0.6, 5.8, { face: 300, s: 0.72 });
  const crate = k.put('fh_crate', 3.4, 5.2, { s: 1.2, face: 20 });
  standOn(k, crate, 'ph_bottle', 3.4, 5.2, { top: 0.57, walk: true, s: 0.5 });
  k.put('shovel_dirt', 0.5, -2.4, { face: 60 });
  k.put('hnd_grave', 5.4, -1.9, { face: 110, s: 0.85 });
  k.put('coffin', -0.4, -4.4, { face: 96, s: 0.95 });
  for (const [a, c, id, s] of [[4.4, 7.6, 'gy_stone_1', 1.1], [6.6, 5.2, 'grave_round', 1.1], [7.8, -4.4, 'gy_stone_7', 1.15], [5, -7.8, 'grave_broken', 1], [8.8, 2.6, 'grave_wide', 1]] as const) k.put(id, a, c, { s, face: a * 5 - 30, keep: 0.8 });
  k.put('bn_pile_skull', -1.2, -1.4, { face: 30, s: 0.95 });
  k.chest(1.4, 5);
  for (const [a, c] of [[3.8, 0.8], [2.9, -3.4], [6.4, 1.9], [0.6, 7.4]] as const) k.post(a, c);
  gnawed(k, 7, 2, 8.5, [0.6, 0.52, 0.42]);
  deadTree(k, -9.4, -5.4, 5, { s: 0.82 });
  scree(k, 5, 6, 12, { tint: CLAY });
  k.moon(3, 0, 6.5, 0.9);
}

/** A tomb among leaning slate, its slab aside, green light on the under-side of the snowless boughs and a line of prints that all go down: the lamps they left at the head of the stair. */
export function festivalCrypt(k: SceneKit): void {
  k.radius = 15.5;
  k.paved = 11;
  k.ground = paving('snow', [0.6, 0.63, 0.68], { gain: 0.85, reach: 6 });
  k.put('sc_vault_stair', -1, 0, { face: 0, s: 1.3, tint: [0.42, 0.44, 0.48] });
  k.glow(-1.4, 1, 'green', 0.6, 1.7);
  k.glow(-1, 0.4, 'green', 3.4, 0.7);
  k.put('cs_temple_tower', -8.6, 0, { s: 0.62, tint: [0.3, 0.32, 0.36], keep: 0.4, round: true });
  row([10.4, 0.7], [4.4, 0.2], 3, (a, c, i) => k.put('sc_prints', a, c, { v: 1, s: 0.95, face: 4 - i * 4 }));
  for (const [a, c] of [[2.6, 2.6], [2.5, -2.8], [4.8, 3.4], [4.6, -3.4]] as const) k.put('sc_dream_lamp', a, c, { s: 0.42, glow: 'green', v: Math.abs(c) > 3 ? 1 : 0 });
  const stones = ['gy_stone_1', 'grave_round', 'gy_stone_4', 'grave_wide', 'gy_stone_7', 'grave_broken'];
  for (const [r, n, from] of [[7.2, 9, 38], [10, 13, 28]] as const) k.ring(n, r, (a, c, _deg, i) => k.put(stones[(i * 5 + n) % stones.length]!, a, c, { face: ((i * 53) % 34) - 17, s: 1.05 + (i % 3) * 0.14, keep: 0.75 }), { arc: [from, 360 - from] });
  k.put('crypt_small', 4.4, 9.4, { face: 250, s: 1.15 });
  k.put('gt_dead_4', -7, 7.6, { round: true, face: 40, keep: 0.6 });
  k.put('gt_dead_6', -6.4, -8.4, { round: true, face: 120, keep: 0.6, s: 0.95 });
  k.put('gt_dead_9', 5.6, -11.2, { round: true, face: 10, keep: 0.6, s: 0.8 });
  k.put('sc_rite_cloth', 1.6, 5.4, { glow: 'green', face: 300, v: 1 });
  k.mist(0, 0, 9, { colour: [0.5, 0.58, 0.58] });
  k.moon(6, 1, 7, 0.9);
  k.motes(-1, 0, 3, HUES.green, { rate: 5 });
  k.fx(-1.4, 0.8, 0.2, 6);
  k.chest(-1.4, 4.4);
  k.vessel(1.6, -3.55);
  for (const [a, c] of [[3.6, 0.6], [6.6, 2.4], [6.4, -2.2], [0.9, -4.8], [-3.2, -4.2], [8.8, 3]] as const) k.post(a, c);
}
