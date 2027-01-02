/**
 * The scenes of Arkham's secrets (data/poisWaking.ts): the bare hill of the witches, the well on the blasted heath, the stair under Hill
 * Street, the garret where Brown Jenkin ran, and a door that is out of its frame. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { candles, deadTree, gnawed, HUES, menhir, onMound, paving, row, scree } from './common';

const SCORCH: Vec3 = [0.3, 0.27, 0.24];
const DUST: Vec3 = [0.55, 0.54, 0.55];
const CLAY: Vec3 = [0.33, 0.29, 0.25];
const CHAR: Vec3 = [0.2, 0.17, 0.15];

/** A bald knoll crowned with leaning stones, the fires of May Eve on it, and the Black Man's book held out on a black slab. */
export function meadowHill(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9.5;
  k.ground = paving('dirt', SCORCH, { gain: 1.1, reach: 5 });
  k.mound(4.6, 1.5, 6.4);
  const y = (r: number): number => onMound(r, 4.6, 6.4, 1.5);
  k.ring(9, 8.8, (a, c, deg, i) => i !== 0 && menhir(k, a, c, i, { face: deg + 180, y: y(8.8) - 0.35, tint: SCORCH, keep: 0.6, s: 0.62 + (i % 4) * 0.1 }));
  k.put('ar_block', -2.7, 0, { face: 0, y: 1.42, size: [1.25, 0.6, 1.15] });
  k.put('bm_book', -2.7, 0, { y: 2.55, s: 1.15 });
  k.glow(-2.2, 0, 'purple', 3.3, 0.9);
  k.put('bm_pyre', 0.2, 3.1, { y: 1.45, s: 0.62 });
  k.embers(0.2, 3.1, 4.4, { rate: 6 });
  k.smoke(0.2, 3.1, 5.6, { rate: 2 });
  k.put('bm_cauldron', 1.4, -2.7, { y: 1.45, s: 0.95 });
  k.put('wa_sen_embers', 9.2, 2.9, { s: 0.95 });
  k.put('wa_sen_embers', 7.6, -5, { s: 0.8 });
  candles(k, -2.7, 0, 1.75, 5, { arc: [110, 250], y: 1.46 });
  deadTree(k, -10.6, 6.2, 1, { s: 0.85 });
  k.put('orn_rack', -9.6, -6.2, { face: 60, s: 0.8 });
  k.chest(-4.4, 2.2);
  for (const [a, c] of [[3.4, 0.4], [-0.6, -5], [-0.8, 6], [5.6, 4.6], [5.2, -4.2]] as const) k.post(a, c);
  scree(k, 8, 9, 13, { tint: SCORCH });
  k.fx(-2.7, 0, 2.6, 7);
}

/** The well the meteor's guest went down, its curb broken, in a field of grey dust where the trees are dead and reach. */
export function blastedWell(k: SceneKit): void {
  k.radius = 14;
  k.paved = 12.5;
  k.ground = { ...paving('dirt', DUST, { gain: 1.35, reach: 7 }), bands: [{ r0: 0, r1: 0.32, k: 1.2, tint: [0.62, 0.55, 0.6] }] };
  k.mound(3.4, -0.55, 3.6);
  k.put('wk_well', 0, 0, { y: -0.55, face: 24, s: 1.45, glow: 'magenta', tint: DUST, keep: 0.4, round: true });
  k.glow(0, 0, 'magenta', 1.4, 1.7);
  k.ring(8, 3.1, (a, c, deg, i) => k.put(i % 2 ? 'st_rock_1' : 'nt_stone_flat', a, c, { face: deg * 2, s: 0.7, y: -0.66, tint: DUST, keep: 0.2 }), { arc: [40, 320] });
  k.put('col_stone', -6.2, -5, { s: 1.5, face: 40 });
  k.glow(-6.2, -5, 'magenta', 0.9, 0.5);
  for (const [a, c, s] of [[-7.4, 2.4, 1], [-4.2, 7.4, 0.86], [3.2, 9.6, 1.08], [-10.6, -2.8, 0.94], [5.4, -8.6, 0.9], [-5.8, -9.6, 1.05], [9.8, 6.8, 0.8]] as const) k.put('col_tree', a, c, { s, face: a * 31 });
  k.group(-9.4, 8.2, 130, (put) => { // what is left of the Gardners'
    put('fh_wall', 0, 0, { tint: DUST, keep: 0.3, height: 1.7 });
    put('fh_wall', 0, 2, { tint: DUST, keep: 0.3, height: 2.6 });
    put('px_chimney', -0.5, 4, { tint: DUST, keep: 0.4, s: 0.62 });
    put('fh_beam_lean', 1.2, 1.4, { tint: DUST, keep: 0.3, walk: true, s: 1.3, face: 20 });
  });
  k.put('fh_crate', 3.5, 5.5, { tint: DUST, keep: 0.3, face: 50, y: -0.04 }); // (on the lip of the hollow, where the ground is level again)
  k.put('bn_ribcage', 5.2, 3.2, { s: 1.5, face: 100, walk: true, tint: DUST, keep: 0.7 });
  k.put('bn_spine', 5.8, 4.6, { s: 1.2, face: 130, walk: true, tint: DUST, keep: 0.7 });
  row([10.6, -4.2], [12.2, -10], 4, (a, c, i) => k.put('ms_rail_post', a, c, { tint: DUST, keep: 0.3, s: 0.9, face: i * 9 - 10, height: 1.2 - (i % 2) * 0.35 }));
  k.motes(0, 0, 4.5, HUES.magenta, { rate: 9, rise: 0.5 });
  k.mist(0, 0, 9, { colour: [0.6, 0.52, 0.6], alpha: 0.12 });
  k.fx(0, 0, -0.4, 6);
  k.chest(-3.9, 2.9);
}

/** The oldest corner of the burying ground, a slab slid off a stair no sexton dug, and the light that comes up it over what was dragged. */
export function ghoulWarren(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11;
  k.ground = paving('dirt', CLAY, { gain: 1.1, reach: 6 });
  k.put('sc_vault_stair', -1.6, 0, { face: 0, s: 1.15 });
  k.put('crypt_small', -7.6, 4.6, { face: 330, s: 1.25 });
  k.put('hnd_grave', 3.4, 5.4, { face: 24 });
  k.put('hnd_grave', -3.2, -6.4, { face: 100, s: 0.9 });
  k.put('coffin', 5.4, 2.8, { face: 64 });
  k.put('gy_coffin_lid', 6.6, 4.1, { face: 20, y: 0.05, walk: true });
  k.put('swp_lantern', 1.3, 2.7, { lit: 'lamp', flame: 0.75 });
  const stones = ['gy_stone_1', 'gy_stone_4', 'gy_stone_7', 'grave_round', 'grave_broken', 'grave_cross'];
  k.ring(15, 8.8, (a, c, deg, i) => {
    if (deg < 24 || deg > 336 || (deg > 130 && deg < 170)) return;
    const r = 1 + ((i * 5) % 4) * 0.13;
    k.put(stones[i % stones.length]!, a * r, c * r, { face: (i * 37) % 40 - 20, s: 1.05 + (i % 3) * 0.14, keep: 0.8 });
    if (i % 3 === 0) k.put('gy_grave', a * r + 1.5, c * r, { stretch: [1, 1.5, 1], walk: true, tint: CLAY });
  });
  k.put('grave_wide', 4, -5.4, { face: 340, s: 1.1 });
  k.put('statue_obelisk', -9.6, -4.4, { s: 0.85 });
  deadTree(k, -4.8, 10.4, 2, { s: 0.95 });
  deadTree(k, 2, -11.4, 4, { s: 0.9 });
  k.ring(8, 13.8, (a, c, deg, i) => k.put(i % 3 ? 'iron_fence' : 'iron_fence_broken', a, c, { face: deg + 180, stretch: [1.8, 0.85, 1], keep: 0.8 }), { arc: [105, 255] });
  k.chest(-4.7, -1.9);
  k.flask(3.4, -2.4);
  k.keep(-3.6, 5.4);
  for (const [a, c] of [[4.6, 0.2], [0.8, -4.6], [0.2, 7.4], [7.6, -2.6], [-6.4, 0.8], [7.4, 6.2]] as const) k.post(a, c);
  gnawed(k, 11, 2.8, 9);
  k.put('bn_pile_skull', -3.9, 2.6, { s: 0.95, face: 40 });
  k.mist(-1, 0, 8);
  k.moon(4, -3, 6.5, 0.8);
}

/** What stands of the Witch-House's garret: walls that meet at no right angle, the gnawed wainscot, and the bed under the slant where it nuzzled. */
export function brownJenkin(k: SceneKit): void {
  k.radius = 11;
  k.paved = 6.4;
  k.ground = paving('boards', [0.36, 0.3, 0.25], { gain: 1.05, reach: 1.5 });
  const old = { tint: CHAR, keep: 0.62 };
  k.put('sc_wainscot', -4.4, 0.9, { face: 0, s: 1.15 });
  row([-5.2, -4.6], [-4.4, -2.1], 2, (a, c, i) => k.put(i ? 'fh_wall' : 'fh_wall_win', a, c, { ...old, face: -16, s: 1.1 }));
  row([-3.6, 4.6], [3.9, 6.5], 4, (a, c, i) => k.put(i === 1 ? 'fh_wall_winl' : 'fh_wall', a, c, { ...old, face: 285, s: 1.1, height: [3.9, 3.7, 2.9, 1.4][i]! })); // the wall that slants inward to the north
  k.put('rn_wall_broken', -2.4, -6.3, { ...old, face: 80, s: 1.2 });
  k.put('px_chimney', 1.4, -6.2, { s: 0.7, tint: [0.36, 0.24, 0.2], keep: 0.6, face: 90 });
  k.put('rh_door', 3.6, -4.9, { ...old, face: 40, y: 0.05, s: 0.95 });
  k.put('lb_iron_bed', -2.6, 3.2, { face: 105, s: 1.2 });
  const table = k.put('fh_table', -0.8, -3.7, { ...old, face: 20 });
  standOn(k, table, 'bookpile', -0.96, -3.56, { walk: true, s: 0.8 });
  standOn(k, table, 'sc_candles', -0.33, -3.76, { s: 0.8 });
  k.put('fh_shelf', -4.3, -1.7, { ...old, face: -16, s: 1.05 });
  k.put('fh_trunk', -3.6, 5, { face: 285, s: 1.2 });
  k.put('fh_beam_lean', 1.2, 3.8, { ...old, face: 70, s: 1.6, walk: true });
  k.put('fh_beam_lean', -1.2, -5.1, { ...old, face: 190, s: 1.4, walk: true });
  k.put('fh_beam_drop', 3, 1.9, { ...old, face: 120, s: 1.4, walk: true });
  k.put('unn_window', -4.87, -4.69, { face: -16, y: 1.2, walk: true, s: 0.8 }); // its frame on the wall, over the gap in it, and four centimetres proud of its stone
  k.put('sc_boards', 1.4, 0.6, { face: 30, walk: true });
  k.put('bn_ribcage', 0.4, 2.3, { face: 140, s: 0.7, walk: true });
  k.chest(-3, 0.9);
  for (const [a, c] of [[0.9, -1.4], [4.8, 0.2], [2.7, 4], [-1.7, -1.2]] as const) k.post(a, c);
  k.strew(9, 1.5, 8, (a, c, i) => k.put(i % 3 === 0 ? 'rn_bricks' : i % 3 === 1 ? 'sc_boards' : 'rh_plank', a, c, { ...(i % 3 && old), ...(i % 3 === 0 && { tint: [0.36, 0.24, 0.2] as Vec3 }), face: k.rng() * 360, walk: true }));
  k.glow(-3.9, 1, 'purple', 0.7, 0.55); // what looks out of the hole
  k.moon(-1.4, 0.9, 4.6, 1.3);
}

/** A door in no wall, knocking, on the grass before the house it was hung for: its step, its mat, the lamp left lit for whoever it is. */
export function crowninshieldDoor(k: SceneKit): void {
  k.land = true;
  k.put('sc_door', 0, 0, { v: 0 });
  k.put('nt_stone_flat', 0.85, 0, { stretch: [1.1, 0.28, 0.6], walk: true });
  k.put('swp_lantern', 0.95, 1.25, { lit: 'lamp', flame: 0.85 });
  k.put('px_bollard', 1.05, -1.25, { s: 0.6 });
  k.put('lb_sheets', 1.6, 0.35, { y: -0.01, walk: true, face: 30, s: 1.3 });
  k.put('sc_boards', -1.3, 0.6, { walk: true, face: 70, s: 0.8 });
  k.put('sc_prints', 3.4, 0.1, { v: 1, face: 180, s: 0.75 });
  k.motes(0.2, 0, 1.4, [0.95, 0.8, 0.5], { rate: 2.5 });
  k.chest(0.3, -3.7); // (beside the door, not before it: whoever knocks there stood behind it all through a talk, 2026-12-29)
}
