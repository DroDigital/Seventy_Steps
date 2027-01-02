/**
 * The scenes of the Dreamlands' secrets and of the Beyond's (data/poisDream.ts, poisBeyond.ts): the zoogs' ring, Barzai's ledges, the cats of
 * Ulthar and of Saturn, the ghouls' table, Ngranek's face, Ib, Celephaïs, Leng, the moon-beasts' quay, the wamps' fen, Kuranes' hollow, the
 * pipers' ring, the marchers' road and the gulf. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { deadTree, gnawed, HUES, paving, row, scree } from './common';

const LAVA: Vec3 = [0.42, 0.36, 0.36];
const PALE: Vec3 = [0.6, 0.58, 0.62];
const ONYX: Vec3 = [0.24, 0.24, 0.3];
const MOSS: Vec3 = [0.36, 0.4, 0.27];
const IBSTONE: Vec3 = [0.4, 0.5, 0.42];
const LENG: Vec3 = [0.5, 0.46, 0.42];
const BLACK: Vec3 = [0.17, 0.16, 0.2];

/** Little brown shapes on a ring of cut stumps, a moon-tree's wine passed among them in a gourd, and one great flat stone in the middle left free. */
export function zoogCouncil(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10;
  k.ground = paving('leaves', MOSS, { gain: 1, reach: 7 });
  k.ring(8, 5, (a, c, deg, i) => (i === 0 ? undefined : k.put('sc_council', a, c, { face: deg + 180, s: 1 + (i % 3) * 0.12 })));
  const stone = k.put('nt_stone_flat', 0, 0, { s: 1.5, stretch: [1.2, 0.42, 1.2], tint: MOSS, keep: 0.4 });
  standOn(k, stone, 'chalice', 0.2, 0.3, { walk: true, s: 1.4 });
  standOn(k, stone, 'bowl', -0.3, -0.3, { walk: true, s: 1.1 });
  k.put('sc_dream_lamp', -2.2, 0, { glow: 'purple', s: 0.62 });
  k.ring(6, 9, (a, c, deg, i) => k.put('lb_gnarled_tree', a, c, { round: true, face: deg * 2, s: i % 2 ? 1.1 : 1.35, keep: 0.6 }), { arc: [50, 310] });
  for (const [a, c, s] of [[3.8, 3.6, 0.72], [-3.2, 6.6, 0.85], [-6.6, -2.4, 1], [2.6, -6.8, 0.8], [6.8, -3, 0.62]] as const) k.put('mushroom_tall', a, c, { s, round: true, face: a * 50 });
  for (const [a, c, s] of [[7.4, 4.4, 1], [-7.4, 4, 0.9], [-5.6, -6.8, 1.1]] as const) k.put('nk_fungus', a, c, { s, face: c * 40, glow: 'purple' });
  for (const [a, c] of [[1.8, 2.6], [-2.8, 2.4], [2.4, -2.2]] as const) k.put('shn_fungi', a, c, { s: 1.3, walk: true });
  k.motes(0, 0, 7, [0.85, 0.8, 0.5], { rate: 8 });
  k.moon(0, 0, 7.5, 1.4);
  k.chest(-1.7, 2.4);
  for (const [a, c] of [[2.8, 0], [1.4, 3.2], [-0.8, -3], [4.8, -4.6], [6.8, 1], [7.6, -0.8], [-3.6, 0.6], [3, 7.4]] as const) k.post(a, c);
}

/** The last ledge Barzai reached: his staff still upright in a cleft, a lantern on the rock, and above it, on nothing, the hem of the moon going out. */
export function hathegLedge(k: SceneKit): void {
  k.radius = 12;
  k.paved = 8;
  k.ground = paving('crag', PALE, { gain: 1, reach: 5 });
  k.mound([[-1.6, 5.4], [-2.4, -5], [-7.4, -4.6], [-8, 0], [-7, 5]], 2, 1.8);
  k.put('hk_skystone', -4.6, 1.8, { y: 1.95, s: 0.62, face: 12, tint: PALE });
  k.put('sc_robe', -3.4, -1.6, { y: 1.95, s: 1.1 });
  k.put('swp_lantern', -3.2, 0.2, { y: 1.95, lit: 'lamp', flame: 0.9 });
  row([1.4, 0], [-1.2, 0], 3, (a, c, i) => k.put('nt_stone_flat', a, c, { s: 1.05, y: i * 0.55 - 0.42, stretch: [1.2, 1, 0.8], walk: true, tint: PALE, keep: 0.5 }));
  k.glow(-4.6, 0, 'magenta', 5.4, 2);
  for (const [a, c, id, s] of [[-8.4, 6.6, 'px_fang_big', 0.95], [-9.2, -5.8, 'px_fang_big', 1.15], [-9.8, 0.6, 'hx_rocks', 0.42], [0.8, 7.8, 'rock_tall', 0.92], [0.6, -7.8, 'rock_tall', 1]] as const) k.put(id, a, c, { s, face: a * 26, tint: PALE, keep: 0.35, round: true, y: -0.2 });
  k.put('px_cairn', 4, 3.4, { s: 0.9, tint: PALE, keep: 0.5 });
  k.put('hk_barzai', 3.4, -3.4, { s: 0.7, face: 40, tint: PALE });
  k.chest(0.4, 3.4);
  scree(k, 7, 3.6, 11, { tint: PALE });
  k.motes(-4, 0, 5, HUES.magenta, { rate: 7, rise: 0.5, y: [2, 5] });
  k.mist(-4, 0, 8, { colour: [0.66, 0.6, 0.72] });
  k.moon(2, 0, 7.5, 1.2);
  k.fx(-4.4, 0, 2.1, 5.5);
}

/** Two dozen cats in a ring on the terrace flags about the old brazier of the temple, each at its own business until one looks round. */
export function catsCircle(k: SceneKit): void {
  k.land = true;
  k.radius = 10;
  k.put('wa_cur_brazier', 2.2, 0, { s: 0.9 });
  k.ring(13, 2.6, (a, c, deg, i) => k.put('sc_cat', a, c, { v: [0, 0, 2, 0, 3][i % 5]!, face: deg + ((i * 29) % 40) - 20, s: 1 + (i % 4) * 0.1, tint: [[0.13, 0.12, 0.13], [0.62, 0.42, 0.24], [0.5, 0.48, 0.46], [0.72, 0.68, 0.62], [0.26, 0.22, 0.2]][(i * 3) % 5] as unknown as Vec3 }), { at: [2.2, 0] });
  k.ring(9, 4.3, (a, c, deg, i) => k.put('sc_cat', a, c, { v: [1, 0, 0, 2][i % 4]!, face: deg + ((i * 47) % 70) - 35, s: 1.02 + (i % 3) * 0.1, tint: [[0.5, 0.48, 0.46], [0.13, 0.12, 0.13], [0.62, 0.42, 0.24]][i % 3] as unknown as Vec3 }), { at: [2.2, 0], arc: [-110, 110] });
  for (const [a, c] of [[0.4, 4.6], [0.4, -4.6]] as const) {
    const pillar = k.put('tr_pillar_vb', a, c, { s: 0.92, tint: PALE, keep: 0.5 });
    standOn(k, pillar, 'sc_cat', a, c, { top: 1.3, v: 0, face: c > 0 ? 300 : 60, s: 1.1, tint: [0.13, 0.12, 0.13] });
  }
  k.put('bowl', 1.2, 0.9, { walk: true, s: 1 });
  k.put('bowl', 2.9, -1.1, { walk: true, s: 0.9 });
  k.put('tp_vase_2', 0.5, 5.8, { s: 0.9 });
  k.put('tp_vase_3', 0.4, -5.9, { s: 0.85 });
  k.moon(3, 0, 6, 1);
  k.chest(4, 1.4);
}

/** The ghouls' long table of a fallen slab laid with what they dig, lit by corpse-fat, a painter's easel turned from it, and gravestones carried off to sit on. */
export function ghoulFeast(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9.6;
  k.ground = paving('dirt', [0.35, 0.31, 0.29], { gain: 1, reach: 6 });
  const slab = k.put('nt_menhir_b', 0, 0, { face: 0, stretch: [1.1, 0.22, 0.62], s: 1.05, tint: LAVA, keep: 0.5 }); // (its face goes down in steps from the crown at 1.02 m, where the ribs lie)
  standOn(k, slab, 'bn_ribcage', 0.1, 0.8, { walk: true, s: 1.3, face: 90 });
  standOn(k, slab, 'bn_leg', 0.07, -0.32, { top: 0.7, walk: true, s: 0.75, face: 0 });
  standOn(k, slab, 'chalice', 0.15, -1.06, { top: 0.52, walk: true, s: 1.3 });
  standOn(k, slab, 'sc_candles', 0.68, 1.3, { top: 0.42, hue: 'sickly', s: 0.7 });
  standOn(k, slab, 'sc_candles', 0.1, -1.4, { top: 0.52, hue: 'sickly', v: 2, s: 0.75 });
  for (const [a, c, face, id] of [[1.8, 1.4, 180, 'gy_stone_1'], [1.9, -1.2, 184, 'grave_wide'], [-1.8, 1.5, 0, 'grave_round'], [-1.9, -1.3, 8, 'gy_stone_7'], [0, 3.2, 270, 'grave_wide']] as const) k.put(id, a, c, { face, height: 0.62, s: 1.15 });
  k.put('sc_easel', 3.6, 3.6, { face: 210, s: 1.12 });
  k.put('swp_lantern', 4.2, 4.6, { lit: 'torch', hue: 'sickly', flame: 0.9 });
  k.put('fh_crate', 4.9, 3.4, { s: 1.1, face: 40 });
  k.put('hnd_grave', -5.4, 4.6, { face: 40 });
  k.put('sc_burrow', -6.4, -3.6, { face: 30, s: 1, v: 1 });
  k.put('bn_pile_skull', -3.6, -0.4, { s: 1.15 });
  k.put('bn_skull_pyramid', 3.4, -3.4, { s: 0.95 });
  deadTree(k, -9.8, 3.6, 1, { s: 0.9 });
  deadTree(k, 6.4, -8.4, 4, { s: 0.85 });
  for (const [a, c, id] of [[8, 4.4, 'grave_broken'], [7.6, -4, 'gy_stone_4'], [-1, 9, 'cross'], [-2, -8.6, 'grave_cross']] as const) k.put(id, a, c, { face: a * 9, s: 1.1 });
  k.chest(-3.4, 1.6);
  for (const [a, c] of [[3, 0.1], [3.4, 1.9], [-3.4, -2], [5.6, -1.4], [1.6, 5.2], [0.8, -3.8], [6.8, 1.6]] as const) k.post(a, c);
  gnawed(k, 14, 2.4, 9);
  k.mist(0, 0, 8);
  k.put('sc_light', 0.8, 0.2, { y: 2.2, flame: 1.1, lit: 'torch', hue: 'sickly' });
  k.moon(2.4, 0, 6.5, 1.8);
  k.moon(-6, -1, 6.5, 1.3);
}

/** The god's face, long-lobed and narrow-eyed, cut in the lava of the mountain-side, with the climber's rope, his bivouac, and a stair of worn holds beneath the chin. */
export function ngranekFace(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9;
  k.ground = paving('gravel', LAVA, { gain: 1, reach: 6 });
  k.put('sc_face', -6.4, 0, { s: 1.12, tint: LAVA });
  for (const [a, c, id, s, face] of [[-6.2, 9.6, 'hx_rocks', 0.72, 20], [-6.6, -9.6, 'hx_rocks', 0.76, 200], [-0.6, 9.4, 'rock_tall', 0.95, 40], [-0.4, -9.8, 'rock_tall', 1.05, 130]] as const) k.put(id, a, c, { s, face, tint: LAVA, keep: 0.25, round: true, y: -0.3 });
  k.glow(-1.2, 0, 'purple', 1, 0.8);
  k.moon(-0.6, 2.4, 6.5, 2.4);
  k.moon(0.4, -1.4, 9.5, 2.6);
  k.put('px_cairn', 3.8, -3.6, { s: 1, tint: LAVA, keep: 0.5 });
  k.put('wa_sen_embers', 4.4, 2.8, { s: 1 });
  k.put('bedroll', 5.4, 4, { face: 40, walk: true });
  k.put('fh_trunk', 6.2, 2.6, { face: 110, s: 1.1 });
  const ledge = k.put('nt_stone_flat', -1.8, 0, { s: 1.5, tint: LAVA, keep: 0.4 });
  for (const c of [-1.5, 1.5]) k.put('tp_vase_3', -1.5, c, { s: 0.92, tint: LAVA, keep: 0.6 });
  standOn(k, ledge, 'sc_candles', -1.5, 0);
  k.chest(0.6, 3.4);
  scree(k, 10, 3, 12, { tint: LAVA });
  k.mist(-3, 0, 6);
  k.fx(-3.6, 0, 4.6, 5);
}

/** Bokrug in sea-green stone at the tide's edge on steps of the old city, the beings' lamps burning wet about him, and Ib's grey monoliths going out into the water. */
export function ibShore(k: SceneKit): void {
  k.land = true;
  k.radius = 14;
  const ib = { tint: IBSTONE, keep: 0.35 };
  k.put('sc_bokrug', -2.6, 0, { s: 1.5, glow: 'green' });
  k.put('sc_dais', -2.6, 0, { tint: IBSTONE, s: 1.2, v: 1, stretch: [1, 0.8, 1] });
  k.glow(-1, 0, 'green', 2.4, 1.6);
  for (const c of [-3.4, 3.4]) k.put('sc_dream_lamp', 0.4, c, { glow: 'green', s: 0.85 });
  row([-7, 5], [-15, 9], 4, (a, c, i) => k.put('sc_monolith', a, c, { tint: IBSTONE, s: 0.8 + (i % 2) * 0.24, face: i * 20 }));
  row([-7, -5], [-15, -9], 4, (a, c, i) => k.put('sc_monolith', a, c, { tint: IBSTONE, s: 0.98 - (i % 2) * 0.24, face: i * 31 }));
  k.put('sc_rite_cloth', 2, 0, { glow: 'green' });
  k.put('tp_vase_2', 1.4, 1.8, { ...ib, s: 0.9 });
  k.put('fish', 1.2, -1.9, { walk: true, face: 40 });
  k.put('ec_slab', 3.6, 6.8, { tint: IBSTONE, s: 1, face: 230 });
  k.put('sc_monolith', 4.6, -7.2, { tint: IBSTONE, s: 0.7, face: 140 });
  k.put('pd_pillar_fallen', 5.4, 4, { ...ib, face: 60, s: 0.92 });
  for (const [a, c] of [[-4.8, 3.6], [-5, -3.4], [1.8, 5.8], [2.4, -5.8]] as const) k.put('sc_reeds', a, c, { s: 1.15, walk: true, face: a * 30 });
  k.put('sc_prints', 4.6, -0.4, { v: 1, face: 184, s: 0.85 });
  k.motes(-2, 0, 5, HUES.green, { rate: 9 });
  k.mist(-5, 0, 8);
  k.fx(-3.6, 0, 0, 7);
  k.chest(1.9, 3.6);
  k.vessel(1.9, -3.7);
  for (const [a, c] of [[3.9, 0.9], [3.8, -2.2], [5.8, -0.4], [0.6, 5.1], [0.6, -5], [7.6, 1]] as const) k.post(a, c);
}

/** A flight of onyx going up to a gate that stands on nothing, its leaves open on a colour of morning, singing under the breath. */
export function onyxStair(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9;
  k.ground = paving('onyx', ONYX, { gain: 1.25, reach: 3 });
  k.mound([[-3.4, 4.2], [-3.4, -4.2], [-8.6, -4.2], [-8.6, 4.2]], 2.4, 0.7);
  k.built('work_stair', -1.4, 0, [2.5, 2.1, 2.42], { face: 0, walk: true, tint: ONYX, stuff: 'slab' });
  k.put('out_arch', -5.6, 0, { y: 2.38, s: 1.05, tint: ONYX });
  k.put('tp_door_leaf', -5.2, 2.6, { y: 2.38, s: 0.62, face: 60, tint: ONYX, keep: 0.4, walk: true });
  k.put('tp_door_leaf', -5.2, -2.6, { y: 2.38, s: 0.62, face: 120, tint: ONYX, keep: 0.4, walk: true });
  for (const c of [-1, 1]) {
    k.put('hs_col_mid', -4, c * 3.9, { y: 2.3, s: 0.5, tint: ONYX, keep: 0.35, round: true });
    k.put('sphinx', 2, c * 4.4, { s: 0.92, tint: ONYX });
    k.put('px_brazier', 1.6, c * 2.8, { lit: 'torch', round: true, s: 1 });
    k.put('tp_flag_moon', -2.8, c * 5, { s: 1.35, face: 0 });
    k.put('tp_vase_3', -1.2, c * 3.4, { s: 0.92, tint: ONYX, keep: 0.6 });
    k.put('tr_pillar', 6.6, c * 4.6, { s: 1.15, tint: ONYX, keep: 0.4 });
  }
  k.put('sc_light', -5, 0, { y: 4.4, flame: 1.8 });
  k.moon(2, 0, 7, 1.6);
  k.motes(-5, 0, 3, [1, 0.9, 0.62], { rate: 9, y: [2.4, 5] });
  k.fx(-5.4, 0, 2.4, 4.5);
  k.chest(3.4, 0.9);
}

/** Squat stone huts of a village on the edge of the plateau, one window lit from in it with the yellow mask set out on the sill, and the fire where they dance. */
export function lengEdge(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10;
  k.ground = paving('gravel', LENG, { gain: 0.95, reach: 6 });
  k.put('sc_leng_hut', -4.4, 0, { v: 1, s: 1.25, tint: LENG, glow: 'purple' });
  k.put('sc_leng_hut', -2.4, 7.6, { s: 1.1, face: 310, tint: LENG });
  k.put('sc_leng_hut', -3, -7.4, { s: 1.15, face: 44, tint: LENG });
  k.put('sc_leng_hut', 6.6, 8.6, { s: 0.95, face: 220, tint: LENG });
  k.put('bm_cauldron', 2.8, 3.4, { s: 1 });
  k.ring(4, 2.6, (a, c, deg, i) => k.put(i % 2 ? 'nt_stump' : 'nt_stone_flat', a, c, { s: 0.6, face: deg, tint: LENG, keep: 0.5 }), { at: [2.8, 3.4], start: 40 });
  for (const [a, c, face] of [[2, -5.6, 200], [6.8, -3.4, 140]] as const) k.put('skull_pole', a, c, { face, s: 1.05 });
  k.put('horn_tree', -8.4, 4, { s: 0.62 });
  k.put('horn_tree', -8.8, -4.2, { s: 0.72 });
  k.put('totem', 5, -7.6, { s: 1, face: 30 });
  k.put('sc_rite_cloth', 1.6, -0.4, { glow: 'purple', v: 1 });
  k.put('hay_bale', 0.6, 9.2, { s: 0.82, face: 40, tint: LENG, keep: 0.6 });
  k.glow(-1.6, 0, 'purple', 1.4, 1.2);
  k.chest(-1, -2.8);
  k.keep(-0.8, 1.2);
  for (const [a, c] of [[5.4, 0.6], [-0.7, 1], [2.2, -2.2], [5.4, -1.8], [7.2, 3], [3.6, -7]] as const) k.post(a, c);
  gnawed(k, 6, 3, 10);
  scree(k, 6, 7, 13, { tint: LENG });
  k.mist(0, 0, 9, { drift: 0.7 });
  k.moon(3, 0, 7.5, 1.3);
  k.fx(-3, 0, 0.5, 5);
}

/** A quay of black stone standing over an oily pool, bollards with the cut cable still about one, the lamps the slave-galleys steer by, and crates of rubies nobody will touch. */
export function moonbeastQuay(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10;
  k.ground = paving('basalt', BLACK, { gain: 1.1, reach: 4 });
  k.pool([[-2.2, 9.4], [-2.2, -9.4], [-7.6, -8.4], [-9.6, 0], [-7.6, 8.4]], { depth: 2, under: 0.7, bank: 0.9, tint: [0.03, 0.025, 0.035], foam: [0.3, 0.28, 0.36], glow: 0.08 });
  k.walls('work_wall', [[-1.7, 9.2], [-1.7, -9.2]], 0.62, 0.8, { tint: BLACK, stuff: 'slab', doors: [[0, 0.5, 2.6]] });
  row([-0.6, 6.4], [-0.6, -6.4], 4, (a, c) => k.put('px_bollard', a, c, { tint: BLACK, keep: 0.3 }));
  k.put('pd_chain', -0.6, 2.1, { walk: true, y: -1.4 });
  k.put('px_hull', -6, 3.4, { face: 90, s: 0.9, y: -1.7, tint: BLACK, keep: 0.3 }); // the galley's tender, scuttled
  k.put('work_galley', -7.4, -4.4, { size: [1.6, 4.2, 6], y: -1.5, tint: BLACK, face: 14, walk: true });
  for (const c of [-4.4, 4.4]) k.put('sc_dream_lamp', 0.4, c * 1.4, { glow: 'purple', s: 0.95 });
  k.put('fh_crate', 3, 5.4, { s: 1.6, face: 18, tint: BLACK, keep: 0.6 });
  k.put('fh_crate', 4.2, 5.8, { s: 1.3, face: 50, tint: BLACK, keep: 0.6 });
  k.put('lb_gold_chest', 3.4, -5, { face: 200, s: 1.1 });
  k.put('kf_barrels', 5.2, -5.8, { face: 210, tint: BLACK, keep: 0.6 });
  k.put('kf_pulley', 1.6, 6.8, { face: 90, s: 1.6 });
  k.put('skull_pole', 6.4, 3.4, { s: 1.1, face: 180 });
  k.put('px_obelisk_s', 7.4, -2.6, { s: 0.8, tint: BLACK, keep: 0.3, round: true });
  k.chest(1.2, -2.6);
  for (const [a, c] of [[2.8, 1.6], [3.2, -1.8], [5.4, 0.6], [2, 3.8], [6, -3.9]] as const) k.post(a, c);
  scree(k, 5, 6, 12, { tint: BLACK });
  k.mist(-5, 0, 7, { colour: [0.44, 0.44, 0.56], rate: 4 });
  k.glow(-3, 5.4, 'purple', 1.4, 1.5);
  k.glow(-3, -5.4, 'purple', 1.4, 1.5);
  k.moon(2, 0, 7.5, 1.7);
  k.moon(-6, -1, 7, 1.7);
}

/** A temple sunk to its upper floor in brown water: the pediment and the tops of its columns, reeds, and low broad nests raked together on the roof-slabs. */
export function wampFen(k: SceneKit): void {
  k.radius = 15;
  k.paved = 9.6;
  k.ground = paving('mud', [0.36, 0.33, 0.26], { gain: 0.95, reach: 6 });
  k.pool([[-0.4, 8.4], [1, 3], [0.4, -3.4], [-0.6, -8.4], [-7.4, -9], [-10, 0], [-7.6, 9]], { depth: 1.5, under: 0.3, bank: 1.8, tint: [0.055, 0.055, 0.035], foam: [0.3, 0.3, 0.2] });
  k.put('cs_temple', -5.6, 0, { s: 0.92, y: -4.4, tint: PALE, keep: 0.5 });
  for (const [a, c, h] of [[-1.6, 4.6, 0.8], [-1.4, -4.8, 0.72], [-5.8, 7, 0.9], [-6, -7, 0.62]] as const) k.put('pd_pillar_broken', a, c, { s: h * 1.4, y: -1.5, tint: PALE, keep: 0.5 });
  k.put('pd_pillar_fallen', 2.6, 5.6, { face: 60, s: 1.1, tint: PALE, keep: 0.5 });
  for (const [a, c, s] of [[2.6, -3, 0.95], [4.6, 2.2, 0.8], [3.4, 8, 0.72]] as const) k.put('sc_nest', a, c, { s, tint: [0.4, 0.34, 0.24], face: a * 60 });
  for (const [a, c] of [[2.6, -3], [4.6, 2.2]] as const) k.put('wk_egg', a, c, { s: 0.42, y: 0.25, walk: true, tint: [0.6, 0.58, 0.44], keep: 0.4 });
  for (const [a, c, y] of [[0.8, 5.6, -0.42], [0.6, -6.6, -0.32], [-3, 8.6, -0.5], [-3.4, -8.8, -0.5], [1.4, 1.2, -0.42], [-8.8, 4.4, -0.5], [-8.6, -4.6, -0.5], [1.8, -1, 0]] as const) k.put('sc_reeds', a, c, { s: 1.05 + k.rng() * 0.4, face: k.rng() * 360, walk: true, y }); // (up out of the water wherever the bank goes down into it)
  for (const [a, c] of [[-2.2, 2], [-3, -2.6], [-2.4, 6.4]] as const) k.put('nt_lily', a, c, { y: -0.36, walk: true, s: 1.1 });
  k.put('sc_dream_lamp', 1.8, -5.2, { glow: 'green', s: 0.72 });
  k.glow(-2.6, 0, 'green', 1.1, 1.9);
  k.moon(-4, 4, 7, 1.4);
  k.put('rv_oak', 5.6, -10.4, { s: 0.55 });
  k.chest(2.8, 0);
  for (const [a, c] of [[5, -0.8], [6.4, 4.2], [5.2, -4], [7, 1], [6.8, -2.4]] as const) k.post(a, c);
  gnawed(k, 6, 2.4, 9);
  k.mist(-2, 0, 8, { rate: 4 });
  k.moon(2, 0, 7, 1.7);
}

/** A lawn like Trevor Towers' in the middle of a wood, and pressed in the long grass the shape of a man lying easy, a candle-lantern and a coat folded beside him. */
export function kuranesHollow(k: SceneKit): void {
  k.radius = 13;
  k.paved = 11;
  k.ground = paving('grass', [0.4, 0.46, 0.3], { gain: 1.12, reach: 8 });
  k.put('sc_hollow', 0, 0, { s: 1.35, face: 70 });
  k.put('swp_lantern', 0.4, 2.2, { lit: 'lamp', flame: 0.85 });
  k.put('bedroll', -0.8, 2.6, { walk: true, s: 0.62, face: 20 });
  k.put('bookpile', 0.9, 2.9, { walk: true, face: 40 });
  k.put('bench', -3.4, -2.6, { face: 30 });
  k.put('tr_arch', -7.4, 0, { s: 1.5, face: 0, tint: PALE, keep: 0.6 });
  row([-6.8, 5.8], [-6.8, 2.6], 2, (a, c) => k.put('hedge', a, c, { face: 0, s: 0.92 }));
  row([-6.8, -2.6], [-6.8, -5.8], 2, (a, c) => k.put('hedge', a, c, { face: 0, s: 0.92 }));
  k.put('statue_column', 2.4, -5.6, { s: 0.9 });
  k.put('tp_vase_3', -5, 3.4, { s: 1 });
  k.put('tp_vase_3', -5, -3.6, { s: 1 });
  for (const [a, c, s] of [[4.8, 4.8, 0.9], [-1.6, 6.6, 0.75], [3.8, -7.6, 0.85]] as const) k.put('st_rock_5', a, c, { s, tint: MOSS, keep: 0.6, round: true, y: -0.2 });
  k.chest(-2.6, 3.4);
  k.strew(16, 1.8, 10, (a, c) => k.put('shn_fungi', a, c, { s: 0.55 + k.rng() * 0.4, walk: true }));
  k.motes(0, 0, 6, [1, 0.88, 0.55], { rate: 9 });
  k.moon(0.4, -0.6, 6, 2);
  k.fx(0, 0, 0.3, 4);
}

/** Two ledges further on: flat stones worn into dishes by dancers, and at each of them a pipe as long as a tree laid down, or stood, or still held. */
export function pipersRing(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11.2;
  k.ground = { ...paving('starstone', BLACK, { gain: 1.2, reach: 5 }), bands: [{ r0: 0.4, r1: 0.62, k: 1.3 }] };
  k.ring(9, 6.4, (a, c, deg, i) => k.put('nt_stone_flat', a, c, { face: deg + 90, s: 1.45, stretch: [1.3, 0.35, 1], y: -0.1, walk: true, tint: PALE, keep: 0.3 + (i % 2) * 0.1 }));
  for (const [a, c, face, s] of [[-8.2, 3.6, 20, 0.36], [-8.6, -3.4, -20, 0.4]] as const) k.put('pip_player', a, c, { s: s * 0.72, face, round: true });
  k.put('px_panpipe', -9.2, 0, { s: 0.92, tint: PALE, keep: 0.4 });
  k.put('pip_drum', 0, 0, { s: 0.62 });
  k.glow(0, 0, 'magenta', 2, 2.2);
  for (const [a, c, face] of [[3.2, 7.6, 40], [2.6, -8, 130]] as const) k.put('px_shard', a, c, { s: 0.92, face, tint: PALE, keep: 0.4, round: true });
  k.ring(5, 4, (a, c, deg, i) => i !== 0 && k.put('sc_dancer', a, c, { face: deg + 120, s: 1.05, tint: BLACK, v: i }), { start: 10 });
  k.put('px_chimes', 7.6, 5.8, { s: 0.72, face: 220, tint: PALE, keep: 0.4 });
  k.chest(-3, 0.2);
  for (const [a, c] of [[2.6, 0], [0.2, 5.4], [0.2, -5.6], [8.8, 0.6]] as const) k.post(a, c);
  scree(k, 6, 8, 14, { tint: BLACK });
  k.motes(0, 0, 7, HUES.magenta, { rate: 11, rise: 0.5 });
  k.moon(4, 0, 8, 1.2);
  k.fx(0, 0, 1.4, 6.5);
}

/** A road of prints, thousands, all one way: they come up out of the ground at the front and go over the lip into a rent at the back, past a sign in no language, a dropped hat, a shoe. */
export function marchersRoad(k: SceneKit): void {
  k.radius = 14;
  k.paved = 11.6;
  k.ground = paving('dirt', [0.4, 0.38, 0.42], { gain: 1.05, reach: 6 });
  for (let i = 0; i < 5; i++) for (const c of [-3, -1, 1, 3]) k.put('sc_prints', 9.4 - i * 3.9 + (c % 2) * 0.6, c * 0.92 + (i % 2) * 0.4, { v: 1, face: 178 + ((i * 7 + c) % 7), s: 0.92 + ((i + c) % 3) * 0.06 });
  k.put('kc_gate_rock', -10.4, 0, { s: 1.5, tint: BLACK, keep: 0.3 });
  k.glow(-9.4, 0, 'purple', 2.4, 2.6);
  for (const side of [1, -1]) for (const [a, id, s] of [[7.4, 'lightpost', 0.95], [1.4, 'lightpost', 0.95], [-4.6, 'lightpost', 0.95]] as const) k.put(id, a, side * 5.4, { s, face: side * -90, ...(a > 5 && side === 1 && { lit: 'lamp' as const }) });
  k.put('sc_bill_board', 5, -6.6, { face: 60 });
  k.put('sc_boards', 3, 1, { walk: true, face: 20 });
  k.put('lantern', -1.6, 4.4, { lit: 'lamp', flame: 0.6, walk: true });
  k.put('bench', -1.4, -6, { face: 90 });
  k.put('cart', -6.4, 6, { face: 170, y: 0.05 });
  k.put('lb_sheets', 6, 3.4, { walk: true, face: 50, s: 1.2 });
  k.chest(-6.2, -4.4);
  scree(k, 6, 7, 13, { tint: BLACK });
  k.motes(-8, 0, 4, HUES.purple, { rate: 7 });
  k.mist(-6, 0, 7, { colour: [0.4, 0.34, 0.52], rate: 4 });
  k.moon(4, 0, 8, 1.4);
  k.fx(-9.6, 0, 0.6, 6);
}

/** Steps in the black going up toward a ringed star, the lean many-coloured cats of Saturn on every one of them, looking down. */
export function catsOfSaturn(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9;
  k.ground = paving('starstone', BLACK, { gain: 1.25, reach: 4 });
  k.mound([[-2.6, 4.2], [-2.6, -4.2], [-8.8, -4.2], [-8.8, 4.2]], 2.6, 0.7);
  k.built('work_stair', -0.4, 0, [2.6, 2.3, 2.62], { face: 0, walk: true, tint: BLACK, stuff: 'slab' });
  k.put('px_star', -7.4, 0, { y: 2.6, s: 0.72, tint: PALE, keep: 0.4, glow: 'purple', walk: true });
  const cats: readonly (readonly [number, number, number, number, number])[] = [[-3.4, 1.6, 2.6, 0, 1.6], [-3.5, -1.8, 2.6, 1, 1.7], [-3.2, 0.2, 2.6, 2, 1.7], [1.2, 3.2, 0, 0, 1.8], [1.4, -3.4, 0, 0, 1.7], [4.4, 5, 0, 1, 1.8], [3.8, -5.4, 0, 2, 1.7], [-3, 3.6, 2.6, 0, 1.5], [-3, -3.7, 2.6, 3, 1.6]];
  for (const [a, c, y, v, s] of cats) k.put('sc_cat', a, c, { y, v, s, face: c * -6, tint: [[0.44, 0.34, 0.56], [0.32, 0.44, 0.5], [0.5, 0.36, 0.42]][Math.abs(Math.round(a * 3 + c)) % 3] as unknown as Vec3, glow: 'purple' });
  for (const c of [-1, 1]) {
    k.put('px_helix', -3.6, c * 6.4, { s: 0.62, tint: PALE, keep: 0.6, round: true });
    k.put('px_shard', 2.6, c * 7.4, { s: 0.85, face: c * 40, tint: PALE, keep: 0.4, round: true });
    k.put('sc_dream_lamp', 1.6, c * 4.5, { glow: 'purple', s: 0.9 });
  }
  k.put('px_armillary', 7, 6.4, { s: 0.42, tint: PALE, keep: 0.5 });
  k.glow(-5, 0, 'purple', 5, 2);
  k.chest(2, 0.9);
  for (const [a, c] of [[3.8, 1.8], [3.8, -1.8], [6.2, 0], [5.4, 3.2], [6, -3.4], [1.6, 5.9], [7.6, -1.4]] as const) k.post(a, c);
  gnawed(k, 5, 3, 9);
  scree(k, 5, 6, 12, { tint: BLACK });
  k.motes(-5, 0, 5, HUES.purple, { rate: 7, y: [2.6, 6] });
  k.moon(3, 0, 7.5, 1.4);
}

/** The last rock before the gulf: a broken stair running out over it, arms of black stone crowding up from under the lip as if they had been leaning there a while. */
export function gulfEdge(k: SceneKit): void {
  k.radius = 12.5;
  k.paved = 9;
  k.ground = paving('starstone', BLACK, { gain: 1.2, reach: 4 });
  k.pool([[-1.4, 8.8], [-0.2, 4], [-1.2, 0], [-0.4, -4.4], [-1.8, -8.8], [-8, -7.4], [-10, 0], [-8, 7.4]], { depth: 3.4, under: 1.9, bank: 1, tint: [0.01, 0.01, 0.018], foam: [0.2, 0.2, 0.3] });
  k.ring(9, 4.4, (a, c, _deg, i) => k.put(i % 2 ? 'px_fang_big' : 'px_shard', a, c, { y: -3.2, s: i % 2 ? 0.92 : 1.1, face: i * 40 + 180, tint: BLACK, keep: 0.2, walk: true, round: true }), { at: [-6, 0] });
  k.put('px_root', -5.6, 0.6, { y: -2.4, s: 0.9, face: 90, tint: BLACK, keep: 0.2, walk: true });
  k.put('tp_stairs', 1.2, 0, { s: 0.72, tint: PALE, keep: 0.3, face: 180, y: -0.02 });
  k.put('sc_field_glass', 1.8, 3.4, { face: 180 });
  k.put('lantern', 1.6, 2.6, { lit: 'lamp', flame: 0.9, walk: true });
  for (const c of [-1, 1]) k.put('px_obelisk_s', 1.6, c * 6.2, { s: 0.95, tint: BLACK, keep: 0.3, round: true });
  k.put('px_cairn', 4.2, -4, { s: 0.95, tint: PALE, keep: 0.4 });
  k.put('sc_robe', 3.6, 5.2, { s: 1 });
  k.chest(3.4, 1.4);
  scree(k, 7, 3, 11, { tint: BLACK });
  k.motes(-5, 0, 6, [0.86, 0.86, 1], { rate: 10, y: [-1.6, 2.4], rise: 0.12 });
  k.mist(-5, 0, 6, { colour: [0.36, 0.36, 0.5], y: [-1.8, 0], rate: 4 });
  k.moon(3, 0, 7.5, 1.6);
  k.put('sc_light', -5, 0, { y: -1, flame: 1.4 });
  k.fx(-5.4, 0, -1.6, 6);
}

/** Barzai's shelf over the cloud, one step below the last: his robe on the staff in the wind, his book held open by a stone, and prints that stop at the lip. */
export function barzaisLedge(k: SceneKit): void {
  k.radius = 12;
  k.paved = 8.6;
  k.ground = paving('crag', PALE, { gain: 1.08, reach: 5 });
  k.mound([[0.8, 4.6], [0.4, -4.8], [-7, -5.2], [-8, 0], [-7, 5.2]], 1.5, 2);
  k.put('sc_robe', -3.4, 0.4, { y: 1.46, s: 1.3 });
  k.put('hk_barzai', -6.2, -2.4, { y: 1.46, s: 0.62, face: 30, tint: PALE });
  k.put('nt_stone_flat', -2, -2.2, { y: 1.42, s: 1.1, tint: PALE, keep: 0.5 });
  k.put('bookpile', -2, -2.2, { y: 2.42, walk: true });
  k.put('swp_lantern', -1.2, 2.6, { y: 1.46, lit: 'lamp', flame: 0.95 });
  k.put('sc_prints', -4.6, 1.8, { y: 1.44, v: 1, face: 180, s: 0.62 });
  for (const [a, c, id, s] of [[-7.6, 6.8, 'px_fang_big', 0.85], [-8.6, -6.4, 'px_fang_big', 1], [2.4, 7.4, 'rock_tall', 0.82], [2.2, -7.6, 'rock_tall', 0.92]] as const) k.put(id, a, c, { s, face: a * 21, tint: PALE, keep: 0.35, round: true, y: -0.2 });
  k.put('px_cairn', 4.6, 3, { s: 0.95, tint: PALE, keep: 0.5 });
  k.put('tr_statue_e', 4.4, -3.8, { s: 1.4, face: 200, tint: PALE, keep: 0.5 });
  k.chest(1.8, 1.2);
  scree(k, 7, 4, 11, { tint: PALE });
  k.mist(-6, 0, 8, { rate: 7, y: [-0.4, 1.4], size: [2.6, 4.4], alpha: 0.2, colour: [0.7, 0.7, 0.84] });
  k.moon(-2.4, 0, 6.5, 2.1);
}

/** A round of white stone polished by feet that were not feet, seven gods' plinths about it with only their sandals left, the light coming down on the middle. */
export function dancingFloor(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11.4;
  k.ground = { ...paving('marble', PALE, { gain: 1.1, reach: 4 }), bands: [{ r0: 0.3, r1: 0.36, k: 0.66 }, { r0: 0.66, r1: 0.7, k: 0.66 }], spokes: { n: 12, width: 2, k: 0.7, r0: 0.36, r1: 0.66, twist: 18 } };
  k.ring(8, 9.8, (a, c, _deg, i) => {
    if (i === 0) return;
    if (i === 3 || i === 6) k.put('pd_pillar_broken', a, c, { s: 1.3, tint: PALE, keep: 0.5 });
    else k.put('hs_col_mid', a, c, { s: 0.62, tint: PALE, keep: 0.5, round: true });
  });
  k.ring(5, 6.8, (a, c, deg, i) => k.put('sc_dancer', a, c, { face: deg + 130, s: 1.3 + (i % 2) * 0.14, tint: PALE, v: i }), { arc: [60, 300] });
  k.put('px_helix', -11.6, 0, { s: 0.85, tint: PALE, keep: 0.6, round: true });
  k.glow(0, 0, 'purple', 4, 2.4);
  for (const c of [-3.6, 3.6]) k.put('sc_dream_lamp', 5.8, c, { glow: 'purple' });
  k.put('px_panpipe', -10, 5.6, { s: 0.62, face: 330, tint: PALE, keep: 0.5 });
  k.put('pip_drum', -9.4, -5.8, { s: 0.55, face: 20 });
  k.motes(0, 0, 6, HUES.purple, { rate: 12, rise: -0.3, y: [3, 6] });
  k.mist(0, 0, 10, { colour: [0.66, 0.66, 0.84] });
  k.moon(3, 0, 8, 1.6);
  k.fx(0, 0, 0, 7);
  k.chest(-3.4, 0);
  for (const [a, c] of [[2.6, 1.6], [2.6, -1.8], [-1, 4], [-1, -4.2], [7.8, 0]] as const) k.post(a, c);
}

/** The lip of the cloud-sea with a landing of stone built out to nothing, a bell on it, a boat drawn up for a tide that is made of weather. */
export function cloudSeaEdge(k: SceneKit): void {
  k.radius = 12;
  k.paved = 8;
  k.ground = paving('marble', PALE, { gain: 1.02, reach: 5 });
  k.mound([[-3.4, 8], [-2.6, 3], [-3.4, -8], [-9.4, -7], [-9.8, 0], [-9.4, 7]], -2.6, 1.2);
  k.put('mp_deck', -3.2, 0, { s: 1.5, y: -0.06, walk: true, tint: PALE, keep: 0.6 });
  k.put('mp_deck', -5.8, 0, { s: 1.5, y: -0.08, walk: true, tint: PALE, keep: 0.6 });
  for (const [a, c] of [[-3.2, 1.7], [-3.2, -1.7], [-6.6, 1.7], [-6.6, -1.7]] as const) k.put('ms_pole', a, c, { y: -2.5, s: 1, stretch: [1.6, 1, 1.6], walk: true });
  k.put('work_skiff', -6, 3.4, { size: [0.7, 1.9, 2.6], y: -1, face: 10, walk: true, tint: PALE });
  k.put('cb_bell', -1.2, 2.6, { s: 1.35, face: 90 });
  k.put('sc_dream_lamp', -1.4, -2.6, { glow: 'purple', s: 0.9 });
  k.put('tr_statue_a', 3, 5, { s: 1.45, face: 200, tint: PALE, keep: 0.6 });
  k.put('tr_pillar_b', 3, -5.2, { s: 1.4, tint: PALE, keep: 0.6 });
  k.put('bench', 1.6, -2.6, { face: 180 });
  k.chest(1.4, 1.6);
  scree(k, 5, 4, 10, { tint: PALE });
  k.mist(-7, 0, 7, { rate: 9, y: [-1.8, -0.4], size: [3, 5], alpha: 0.26, colour: [0.72, 0.72, 0.86] });
  k.put('sc_light', -7, 0, { y: -1.2, flame: 2.2 });
  k.moon(1, 0, 7, 1.6);
  k.fx(-7, 0, -1.4, 6);
}
