/**
 * The scenes of the secrets under the Mound, in sunken R'lyeh and on Yuggoth (data/poisBeyond.ts). `a` runs out of a scene's front, `c` to
 * its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { candles, gnawed, HUES, paving, row, scree } from './common';

const BLUESTONE: Vec3 = [0.36, 0.4, 0.52];
const GOLDEN: Vec3 = [0.56, 0.47, 0.32];
const SLIMED: Vec3 = [0.26, 0.36, 0.32];
const WRACK: Vec3 = [0.3, 0.33, 0.26];
const PITCH: Vec3 = [0.2, 0.19, 0.25];

/** A terrace over the blue-litten plain: a balustrade, two sphinxes, and the light standing on the flags in one place that is about as wide as a person. */
export function blueTerrace(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = { ...paving('mosaic', BLUESTONE, { gain: 1.05, reach: 3 }), bands: [{ r0: 0.18, r1: 0.24, k: 1.35 }, { r0: 0.86, r1: 0.95, k: 0.7 }] };
  k.ring(9, 10.2, (a, c, deg, i) => k.put(i % 2 ? 'tr_pillar_vb' : 'tr_statue_e', a, c, { face: deg + 180, s: i % 2 ? 1.1 : 1.35, tint: BLUESTONE, keep: 0.35 }), { arc: [72, 288] });
  k.ring(8, 10.2, (a, c, deg) => k.put('gy_rail', a, c, { face: deg + 180, s: 0.82, tint: BLUESTONE, keep: 0.3 }), { arc: [85.5, 274.5] });
  for (const c of [-4.6, 4.6]) {
    k.put('sphinx', 4.8, c, { s: 1.15, tint: BLUESTONE });
    k.put('hs_col_mid', -5.4, c, { s: 0.62, tint: BLUESTONE, keep: 0.35, round: true });
    k.put('sc_dream_lamp', 1, c * 1.45, { glow: 'purple' });
  }
  const dais = k.put('sc_dais', -4.4, 0, { tint: BLUESTONE, glow: 'purple' });
  standOn(k, dais, 'px_armillary', -4.4, 0, { s: 0.6, glow: 'purple', tint: GOLDEN, keep: 0.4 });
  k.glow(0.4, 0, 'purple', 3, 2.2);
  k.glow(-4, 0, 'purple', 1.4, 0.9);
  k.put('sc_runnel', -1.4, 6, { face: 80, glow: 'purple', tint: BLUESTONE });
  k.put('sc_runnel', -1.4, -6, { face: 100, glow: 'purple', tint: BLUESTONE });
  k.motes(0.4, 0, 3, HUES.purple, { rate: 9, rise: -0.25, y: [2.6, 5] });
  k.moon(-1, 0, 8, 1.4);
  k.fx(0.4, 0, 0, 5);
  k.chest(-1.6, 2.4);
}

/** The counting-house of Tsath: a floor of nuggets raked like gravel, a counter with scales and the day's tally, gold heaped to the sills, and lamps to count by. */
export function countingHouse(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9;
  k.ground = { ...paving('mosaic', [0.74, 0.56, 0.3], { gain: 1.25, reach: 3 }), bands: [{ r0: 0.8, r1: 0.9, k: 1.35 }] };
  k.walls('work_wall', [[4.6, 6.6], [-6, 6.6], [-6, -6.6], [4.6, -6.6]], 4.4, 0.7, { tint: GOLDEN, stuff: 'slab', v: 3, doors: [[0, 0.62, 2.2]] });
  for (const c of [-6.6, 6.6]) k.put('tr_pillar_tall_b', 4.9, c, { s: 1.05, tint: GOLDEN, keep: 0.4 });
  k.put('sc_counter', -3.6, 0, { v: 2, s: 1.25 });
  k.put('sc_dream_lamp', -3.7, 2.4, { glow: 'purple', s: 0.8 });
  for (const [a, c, s] of [[-4.2, 4.6, 1.35], [-4.6, -4.4, 1.6], [0.8, 5, 1.1], [1.6, -5, 1.25], [7, 3.2, 0.7]] as const) k.put('sc_gold_heap', a, c, { s, face: a * 60 });
  k.put('lb_gold_chest', -0.6, -4.9, { face: 60, s: 1.15 });
  k.put('lb_gold_chest', -1.4, 5.2, { face: 280, s: 1.05 });
  k.put('nug_stele', -5.2, 1.9, { s: 0.85 });
  k.put('nug_stele', -5.2, -1.9, { s: 0.85 });
  for (const c of [-3.4, 3.4]) k.put('wa_cur_brazier', 3.6, c, { s: 1.05 });
  k.put('cart', 7.8, -3.4, { face: 110, tint: GOLDEN, keep: 0.6 });
  k.put('kf_barrels', 3.2, 5.6, { face: 280, tint: GOLDEN, keep: 0.6 });
  k.put('px_serpent', 8.6, 7, { s: 0.45, face: 210, tint: GOLDEN, keep: 0.3 });
  k.put('sc_light', -3.2, 4.2, { y: 2.6, flame: 1.3, lit: 'lamp' });
  k.put('sc_light', -3.2, -4.2, { y: 2.6, flame: 1.3, lit: 'lamp' });
  k.moon(0.6, 0, 6.5, 1.3);
  k.chest(-1.6, 0);
  k.keep(-5, 0);
  for (const [a, c] of [[1.4, 1.6], [1.4, -1.8], [-2.4, -2.8], [-1.8, 3], [5.6, 1.4], [5.8, -1.4]] as const) k.post(a, c);
}

/** The coiled father over a dais of warm stone, stooks and drums about it for the harvest rite, and the children's eggs laid along its steps. */
export function yigsAltar(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11.4;
  k.ground = paving('mosaic', GOLDEN, { gain: 1, reach: 5 });
  const dais = k.put('sc_dais', -2, 0, { s: 2.05, tint: GOLDEN, glow: 'green', walk: false });
  standOn(k, dais, 'yg_snake', -3.4, 0, { y: -0.01, s: 0.82, tint: SLIMED, keep: 0.4 });
  k.put('sh_altar', 2, 0, { s: 0.78, tint: GOLDEN, keep: 0.4 });
  k.glow(1, 0, 'green', 2.6, 1.6);
  for (const c of [-1, 1]) {
    k.put('px_brazier', 3.4, c * 3.2, { lit: 'fire', round: true, s: 1.15 });
    k.put('yig_pole', 5.4, c * 5.4, { s: 0.95, face: c * -30 });
    k.put('yig_stook', 1.4, c * 6.8, { s: 1.05 });
    k.put('yig_stook', -0.6, c * 8, { s: 0.92 });
    k.put('px_serpent', -5.8, c * 7, { s: 0.62, face: c * -64, tint: GOLDEN, keep: 0.3 });
    k.put('nug_stele', 8.8, c * 3.2, { s: 0.92 });
  }
  k.put('pip_drum', 5.8, 3.2, { s: 0.42, face: 200 });
  k.put('yig_den', -7.6, 0, { s: 1.25 });
  for (const [a, c, s] of [[0.6, 4.4, 0.6], [1.4, 4.9, 0.5], [0.8, -4.5, 0.62], [1.8, -4.4, 0.5], [0, -5.2, 0.55]] as const) k.put('wk_egg', a, c, { s, tint: [0.62, 0.62, 0.5], keep: 0.4, round: true, face: c * 40 });
  candles(k, 2, 0, 2, 6, { arc: [50, 310] });
  k.chest(4.6, 0.9);
  for (const [a, c] of [[6.4, -0.4], [7.4, 1.6], [6.6, -2.6], [2.8, 5], [2.6, -5.8], [9.6, 0.4]] as const) k.post(a, c);
  gnawed(k, 5, 6, 11, GOLDEN);
  k.embers(3.4, 3.2, 1.6);
  k.embers(3.4, -3.2, 1.6);
  k.moon(3, 0, 8, 1.2);
  k.fx(1, 0, 0.3, 7);
}

/** A den under a fallen shelf of rock: cattle split along the back, a man's boots among them, scratches down the stone at the height of a hand. */
export function caveBeasts(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9;
  k.ground = paving('gravel', [0.38, 0.35, 0.36], { gain: 0.95, reach: 5 });
  k.mound(4.4, 3, 2.6, [-9.6, 0]);
  k.put('sc_burrow', -3, 0, { s: 1.4, tint: [0.36, 0.34, 0.36], keep: 0.4 });
  k.glow(-0.4, 0, 'purple', 1.2, 1.3);
  for (const [a, c, id, s] of [[-2.4, 6.4, 'rocks_tall', 1.35], [-2.6, -6.6, 'rocks_tall', 1.3], [2.6, 8, 'rock_tall', 0.92], [3.4, -8, 'rock_tall', 0.85], [-6.8, 8.4, 'nt_menhir_b', 1.05]] as const) k.put(id, a, c, { s, face: a * 31, round: true, tint: [0.36, 0.34, 0.38], keep: 0.4, y: -0.25 });
  for (const [a, c, s, face] of [[0.8, 3.3, 2.5, 30], [2.6, -3.4, 2.3, 110], [5.4, 4.2, 2.1, 200]] as const) k.put('bn_ribcage', a, c, { s, face, walk: true });
  k.put('bn_spine', 1.6, 1.2, { s: 1.7, face: 70, walk: true });
  k.put('bn_pile_skull', -0.6, -3.9, { s: 1.1 });
  k.put('bn_skull_pyramid', -0.9, 4.4, { s: 0.92 });
  k.put('petrified', 4.8, -1.2, { face: 200, s: 1.05 });
  k.put('swp_lantern', 3.8, -0.6, { lit: 'lamp', flame: 0.65 });
  k.put('bedroll', 6.2, -4.4, { face: 40, walk: true });
  k.chest(0.8, 0.4);
  for (const [a, c] of [[2.6, -1], [4.2, 2.4], [1.2, -5.2], [7.4, 1.4]] as const) k.post(a, c);
  gnawed(k, 12, 1.5, 9);
  for (const [a, c] of [[-0.8, 6.9], [4.4, 7.2], [1.8, -7.2]] as const) k.put('nk_fungus', a, c, { s: 0.85, glow: 'purple' });
  scree(k, 5, 6, 11);
  k.moon(3, 1, 7, 1.2);
}

/** What stands in the streets whose corners are wrong: slabs that lean two ways at once, a green sconce at a turning, and the same doorway met more than once. */
export function wrongStreets(k: SceneKit): void {
  const at = (i: number, j: number, da = 0, dc = 0): [number, number] => [k.cell(i, j)[0] + da, k.cell(i, j)[1] + dc];
  k.put('idol', ...at(3, 3, -1.3, 1.3), { size: [0.7, 0.7, 1.9], tint: SLIMED, glow: 'green', face: 220 });
  k.glow(...at(3, 3), 'green', 1.8, 1.1);
  for (const [i, j] of [[0, 1], [6, 1], [1, 5], [5, 5]] as const) k.put('ec_slab', ...at(i, j, 1.4, 1.3), { s: 1.15, face: i * 47 + 20, tint: SLIMED }); // the one stone, wherever one turns
  for (const [i, j] of [[2, 1], [4, 5], [6, 3], [0, 4]] as const) k.put('px_brazier', ...at(i, j, 1.3, -1.3), { lit: 'torch', hue: 'sickly', s: 0.75, round: true });
  for (const [i, j] of [[1, 2], [5, 2], [2, 6], [4, 0]] as const) k.put('yh_coral_a', ...at(i, j, -1.3, 1.2), { s: 0.8, face: j * 50 });
  for (const [i, j] of [[3, 1], [1, 4], [5, 4], [3, 5]] as const) k.put('lb_ooze', ...at(i, j, 0.4, 0.2), { s: 0.8, walk: true, glow: 'green' });
  k.mist(...at(3, 3), 9, { colour: [0.36, 0.5, 0.46] });
}

/** The great carved door stood ajar in its frame on a tilted sill, its leaf three men high, and the green dark on the other side moving. */
export function openDoor(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9.6;
  k.ground = paving('drowned', SLIMED, { gain: 1.05, reach: 5 });
  k.put('rly_door', -6.4, 0, { s: 0.42, glow: 'green' });
  k.glow(-3.6, 0, 'green', 3.2, 2);
  k.glow(-3.4, 1.4, 'green', 0.8, 1.2);
  k.put('sc_slab', -5.6, 8.4, { s: 1.05, face: 336, tint: SLIMED });
  k.put('sc_slab', -5.4, -8.6, { s: 1.17, face: 28, tint: SLIMED });
  k.put('sc_monolith', 2.4, 8.4, { s: 0.95, face: 250, tint: SLIMED });
  k.put('rly_block', 3.4, -8.6, { s: 0.36, face: 40, tint: SLIMED });
  k.put('sc_runnel', 0.4, 0, { s: 1.5, tint: SLIMED, glow: 'green' }); // the sill's gutter, that something is running along
  for (const [a, c, s] of [[1, 5, 1.1], [2.2, -5.4, 1.2], [6, 4.4, 0.85], [-1.4, -6.4, 0.9]] as const) k.put('yh_coral_c', a, c, { s, face: c * 30 });
  for (const [a, c, s] of [[3.2, 1.4, 1.5], [5.4, -1.6, 1.1]] as const) k.put('lb_ooze', a, c, { s, walk: true, glow: 'green' });
  k.put('px_anchor', 5.8, -4.4, { s: 0.7, face: 60, y: -0.15 });
  k.put('lantern', 4.8, -3.4, { lit: 'lamp', flame: 0.8, walk: true }); // that one of the Emma's men let fall
  k.chest(-1.6, 3.4);
  scree(k, 6, 6, 12, { tint: SLIMED });
  k.mist(-2, 0, 7, { colour: [0.34, 0.5, 0.44], alpha: 0.2, rate: 4 });
  k.motes(-3, 0, 4, HUES.green, { rate: 6 });
  k.moon(3, 0, 7.5, 1.6);
  k.glow(-3.6, 5, 'green', 2, 1.3);
  k.glow(-3.6, -5, 'green', 2, 1.3);
  k.fx(-3.4, 0, 0.3, 6);
}

/** The Alert's rail and ribs in the weed above the tide: her mast down across them, an anchor, the boat, a deck-lamp nobody has filled, and the log on a crate. */
export function johansensLanding(k: SceneKit): void {
  k.land = true;
  k.radius = 14;
  const hulk = { tint: WRACK, keep: 0.5 };
  k.put('px_hull', -5.6, 0.6, { ...hulk, face: 16, s: 1.05, y: -0.9 });
  k.put('px_mast', -6.2, -8, { ...hulk, s: 0.95, face: 40, y: -0.6 });
  k.put('px_anchor', 1.8, -3.6, { ...hulk, s: 0.85, face: 130, y: -0.25 });
  k.put('rowboat', 2.6, 5.2, { ...hulk, face: 60, s: 1 });
  const crate = k.put('fh_crate', 2.4, -0.8, { s: 1.5, face: 20, tint: WRACK, keep: 0.6 });
  standOn(k, crate, 'lb_sheets', 2.4, -0.8, { top: 0.71, y: -0.015, face: 20, walk: true, s: 0.8 }); // (within the lid's rim)
  k.put('swp_lantern', 3.4, -1.6, { lit: 'lamp', flame: 0.9 });
  k.put('ms_barrel', 0.6, 3.4, { ...hulk, face: 20 });
  k.put('ms_barrel', -0.4, -5.8, { ...hulk, s: 0.9 });
  row([-9.4, 5.6], [-3.8, 8.6], 3, (a, c, i) => k.put('ms_pole', a, c, { ...hulk, s: 1.05 + (i % 2) * 0.3, stretch: [1.6, 1, 1.6], round: true }));
  k.put('fh_beam_lean', -1.8, 3, { ...hulk, s: 1.8, face: 70, walk: true });
  k.put('fh_beam_lean', -2.4, -3, { ...hulk, s: 1.7, face: 120, walk: true });
  for (const [a, c, s] of [[-3.4, 5.6, 1], [1.2, 7.8, 0.85], [5.2, -6, 0.9], [-7.4, -4.6, 1.1]] as const) k.put('yh_coral_a', a, c, { s, face: a * 40 });
  for (const [a, c, id, s] of [[-11.5, 5.5, 'rocks_sand_a', 0.72], [-12, -6.4, 'rocks_sand_b', 0.8], [7.6, 6.8, 'sc_monolith', 0.62]] as const) k.put(id, a, c, { s, tint: SLIMED, keep: 0.25, round: true, face: a * 9 });
  k.put('sc_net_rack', -1, 8.4, { ...hulk, face: 250, s: 0.9 });
  k.keep(1.2, 0.9);
  k.chest(3.6, -5.4);
  k.strew(6, 2, 9, (a, c, i) => k.put(i % 2 ? 'rh_plank' : 'sc_boards', a, c, { ...hulk, face: k.rng() * 360, walk: true }));
  k.mist(-5, 0, 8);
  k.moon(0, 0, 7, 1.6);
  k.moon(-6, 1, 6.5, 1.3);
  k.glow(-3.4, 1.6, 'green', 1, 1.5);
  k.fx(-5, 0.6, 0.2, 7);
}

/** The Legrasse raid's clearing: the monolith with the little statuette on top, eight feet of it, a ring of fire about it, and the scaffolds with nobody on them now. */
export function bayouRite(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11.2;
  k.ground = { ...paving('mud', [0.3, 0.3, 0.26], { gain: 0.95, reach: 6 }), bands: [{ r0: 0, r1: 0.36, k: 0.75 }] };
  const shaft = k.put('px_obelisk_s', 0, 0, { s: 0.9, tint: SLIMED, keep: 0.3, round: true, height: 3.4 });
  standOn(k, shaft, 'idol', 0, 0, { top: 3.07, y: 0.03, size: [0.42, 0.42, 1.15], walk: true, tint: SLIMED, glow: 'magenta' }); // (on the shoulder of the shaft, its point within the idol's base)
  k.glow(0, 0, 'magenta', 4.2, 1.5);
  k.ring(8, 3.3, (a, c, deg, i) => (i === 0 ? undefined : k.put('wa_sen_embers', a, c, { s: 1.05, face: deg })));
  k.ring(10, 6.9, (a, c, deg, i) => (i === 0 ? undefined : i % 3 === 0 ? k.put('orn_gallows', a, c, { face: deg + 90, size: [1.7, 0.6, 5.2] }) : k.put('skull_pole', a, c, { face: deg + 180, s: 1 + (i % 2) * 0.15 })));
  k.put('pip_drum', 5.6, 3.4, { s: 0.42, face: 200 });
  k.put('pip_drum', 5.4, -3.6, { s: 0.38, face: 160 });
  k.put('sc_rite_cloth', 4, 0, { glow: 'magenta', v: 1 });
  for (const [a, c, s] of [[-10.4, 6.4, 0.95], [-10.6, -6.2, 1.05]] as const) k.put('rv_oak', a, c, { s: s * 0.72, face: a * 30 });
  for (const [a, c] of [[8.6, 7], [9, -6.6], [-4, 10.6], [-3.6, -10.8]] as const) k.put('sc_reeds', a, c, { s: 1.2, walk: true });
  k.chest(-1.9, 0);
  for (const [a, c] of [[5, 0.9], [1.2, 5], [1.2, -5], [-4.3, 0.4], [3.4, -5.6], [8.6, 0.4]] as const) k.post(a, c);
  gnawed(k, 7, 4.2, 10);
  k.embers(0, 0, 1, { r: 3.4, rate: 9 });
  k.mist(0, 0, 9);
  k.moon(7, 0, 7.5, 1);
  k.fx(0, 0, 0, 6);
}

/** The nave under the sea's own vault: pillars green to their capitals and leaning in, benches heaped by the current, the font brimming, and the light of the deep in the apse. */
export function sunkenNave(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = paving('drowned', SLIMED, { gain: 1, reach: 4 });
  const deep = { tint: SLIMED, keep: 0.3 };
  for (const side of [1, -1]) row([6.6, side * 4.8], [-6, side * 4.8], 4, (a, c, i) => (side === 1 && i === 1 ? k.put('pd_pillar_broken', a, c, { ...deep, s: 1.3 }) : k.put('hs_col_mid', a, c, { ...deep, s: 0.58, round: true })));
  row([-8.4, 4.6], [-8.4, -4.6], 3, (a, c, i) => k.put('rn_arch_goth', a, c, { ...deep, s: i === 1 ? 1.75 : 1.35 }));
  k.put('idol', -7, 0, { size: [1.2, 1.2, 3.2], tint: SLIMED, glow: 'green' });
  k.glow(-6.4, 0, 'green', 2.6, 2);
  k.put('sh_altar', -4.4, 0, { ...deep, s: 0.72 });
  k.put('pd_pillar_fallen', 2.6, 3.4, { ...deep, s: 1.05, face: 34 });
  k.put('fountain', 1.4, -1.9, { ...deep, s: 0.42, face: 20, glow: 'green' });
  for (const [a, c, face] of [[3.8, -3, 170], [0.2, 2.4, 210], [-1.6, -3.2, 150]] as const) k.put('bench', a, c, { ...deep, face, s: 1.05 });
  for (const [a, c, s] of [[4.8, 6.6, 1.1], [-3.4, 6.6, 0.95], [-1.4, -6.8, 1.15], [7.4, -6.4, 0.9]] as const) k.put('yh_coral_c', a, c, { s, face: c * 30 });
  for (const c of [-2.4, 2.4]) k.put('px_brazier', -5.4, c, { lit: 'torch', hue: 'sickly', round: true });
  k.put('cb_bell', 5.4, 2, { ...deep, s: 1.3, face: 20 });
  k.put('lb_ooze', -2.4, 0.2, { s: 1.4, walk: true, glow: 'green' });
  k.chest(-3, 1.7);
  for (const [a, c] of [[3.4, 0.2], [0.4, 0], [-1.2, 3.6], [5.8, -1.2], [-2.8, -1.8], [6.8, 3.4], [8.8, 0.6]] as const) k.post(a, c);
  scree(k, 6, 5, 12, { tint: SLIMED });
  k.mist(0, 0, 8, { colour: [0.32, 0.46, 0.44], alpha: 0.18 });
  k.motes(-3, 0, 6, HUES.green, { rate: 7, rise: 0.35 });
  k.moon(2, 0, 7.5, 1);
}

/** The place the dream is thickest: a slab couch among leaning monoliths, the sculptor's clay and the poet's leaves about it, and over it the shape they all made. */
export function dreamingChamber(k: SceneKit): void {
  k.radius = 15;
  k.paved = 10.6;
  k.ground = { ...paving('drowned', SLIMED, { gain: 1, reach: 6 }), spokes: { n: 9, width: 5, k: 0.72, r0: 0.16, r1: 1, twist: 60 } };
  k.put('rly_monolith', -8.8, 0, { s: 0.16, tint: SLIMED, glow: 'green' });
  k.ring(7, 8.6, (a, c, deg, i) => k.put(i % 2 ? 'sc_monolith' : 'sc_slab', a, c, { face: deg + 180 + (i % 3) * 9 - 9, s: i % 2 ? 1.1 : 0.94, tint: SLIMED, ...(i % 2 && { glow: 'green' as const }) }), { arc: [48, 312] });
  const plinth = k.put('hexped', -4.8, 0, { s: 0.85, tint: SLIMED });
  standOn(k, plinth, 'idol', -4.8, 0, { top: 1.35, y: 0.05, size: [0.85, 0.85, 2.3], walk: true, tint: SLIMED, glow: 'green' });
  k.glow(-3.2, 0, 'green', 2.8, 2.8);
  k.glow(-7, 5, 'green', 2.4, 1.6);
  k.glow(-7, -5, 'green', 2.4, 1.6);
  k.put('lb_couch', 0.2, 0, { face: 90, s: 1.15 });
  k.put('lb_sculpt_stand', 1.6, 3.4, { face: 210, s: 1.1 });
  k.put('lb_sculpt_stand', 2.8, -3.6, { face: 140, s: 1.1 });
  k.put('sc_easel', 3.4, 2.4, { face: 200 });
  k.put('lb_sheets', 0.8, -1.9, { y: -0.035, walk: true, face: 30, s: 1.6 });
  k.put('lb_sheets', 2.4, 0.9, { y: -0.025, walk: true, face: 100, s: 1.4 });
  candles(k, 0.2, 0, 2.5, 7, { arc: [60, 300], hue: 'sickly' });
  k.put('lb_ooze', -2.4, 1.6, { s: 1.4, walk: true, glow: 'green' });
  k.chest(-2.4, -2.6);
  scree(k, 5, 6, 12, { tint: SLIMED });
  k.motes(-1, 0, 6, HUES.green, { rate: 9 });
  k.mist(0, 0, 8, { colour: [0.32, 0.48, 0.42], alpha: 0.18 });
  k.moon(3, 0, 7, 1.6);
  k.fx(-3.4, 0, 0.3, 7);
}

/** Black cliffs dropping to a river of pitch that moves by itself, a stand of fungi along the lip, pale and lit from in them, bent as if to listen. */
export function pitchCliffs(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.4;
  k.ground = paving('obsidian', PITCH, { gain: 1.1, reach: 5 });
  k.pool([[-1.6, 9.6], [0.2, 4.4], [-0.8, 0], [0.4, -4.6], [-1.4, -9.8], [-5.4, -9.4], [-4.6, -4], [-5, 0.6], [-4.4, 4.8], [-5.6, 9.2]], { depth: 1.7, under: 0.5, bank: 1.1, tint: [0.02, 0.016, 0.03], foam: [0.26, 0.16, 0.4], flow: [0, 0.35], glow: 0.2 });
  for (const [a, c, id, s] of [[-7.6, 5.4, 'sc_slab', 1], [-8.2, 0, 'sc_slab', 1.22], [-7.6, -5.8, 'sc_slab', 1.05], [-9.4, 8.4, 'sc_monolith', 0.95]] as const) k.put(id, a, c, { s, face: c * -4, tint: PITCH, keep: 0.25 });
  for (const [a, c, s, id] of [[2, 3.4, 1.5, 'nk_fungus'], [1.6, -2.4, 1.25, 'nk_fungus'], [3.4, 5.6, 1, 'nk_fungus'], [2.8, -5.4, 1.7, 'nk_fungus'], [4.8, -7.4, 1, 'nk_fungus'], [-6.4, 2.8, 1.1, 'nk_fungus']] as const) k.put(id, a, c, { s, face: a * 60, glow: 'purple' });
  for (const [a, c, s] of [[1.6, 5, 1], [2.4, -4, 0.8], [4.4, 7.4, 1.1]] as const) k.put('mushroom_tall', a, c, { s, tint: [0.6, 0.5, 0.66], keep: 0.4, face: c * 40, round: true });
  k.glow(-2.4, 1.6, 'purple', 0.8, 1.9);
  k.glow(2.4, -4.4, 'purple', 1.4, 0.9);
  k.put('px_chimes', 5.4, -3.4, { s: 0.52, face: 300, tint: PITCH, keep: 0.4 });
  k.chest(5.2, 1.6);
  scree(k, 6, 4, 11, { tint: PITCH });
  k.motes(-2, 0, 5, HUES.purple, { rate: 9, rise: 0.45 });
  k.mist(-2.6, 0, 6, { colour: [0.36, 0.3, 0.5] });
  k.moon(3, 0, 7, 1.3);
  k.moon(-6, 0, 6.5, 1.2);
  k.fx(-2.4, 0, -0.4, 6);
}

/** Row on row of cylinders on racks of black metal, their lenses alight and turning together, and one on the stand before them plugged in and ready to be agreeable. */
export function cylinderVault(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.8;
  k.ground = paving('lattice', PITCH, { gain: 1.15, reach: 3 });
  for (let r = 0; r < 3; r++) for (const c of [-5.6, -4.3, -3, 3, 4.3, 5.6]) k.put('sc_brain', 3 - r * 2.7, c, { v: r === 1 ? 1 : 0, face: c > 0 ? 320 : 40, s: 1 + r * 0.06 });
  row([-6.2, 5], [-6.2, -5], 3, (a, c) => k.put('sc_cylinder_shelf', a, c, { s: 1, glow: 'purple', tint: PITCH }));
  k.put('ak_machine', -3.4, 0, { s: 1.1, face: 0 });
  k.put('sc_brain', -1.4, 0, { s: 1.25, v: 1 });
  k.glow(-1, 0, 'purple', 2, 1.5);
  for (const c of [-7.4, 7.4]) {
    k.put('px_rod', -2.8, c, { s: 0.42, tint: PITCH, keep: 0.4, round: true });
    k.put('px_rod', 3.2, c, { s: 0.42, tint: PITCH, keep: 0.4, round: true });
    k.glow(0.4, c * 0.6, 'purple', 1.8, 0.8);
  }
  k.put('yad_cylinder', -7.6, 7.8, { s: 0.72 });
  k.put('yad_cylinder', -7.6, -7.8, { s: 0.72 });
  k.put('sc_fused', 6.4, 3.4, { s: 1.1 });
  k.put('sc_prints', 5.6, -0.4, { v: 2, face: 4, s: 0.9 });
  k.chest(-4.9, 1.9);
  k.keep(-4.8, -1.9);
  for (const [a, c] of [[1.4, 1], [4.8, 1.8], [4.8, -2.2]] as const) k.post(a, c);
  scree(k, 4, 8, 12, { tint: PITCH });
  k.motes(-1, 0, 5, HUES.purple, { rate: 5 });
}

/** A roof of black slabs burst upward from under, nests of glassy droppings and wire beneath it, and the fused spill running down every ledge. */
export function wingedRoost(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.4;
  k.ground = paving('obsidian', PITCH, { gain: 1.05, reach: 5 });
  k.ring(8, 7.6, (a, c, deg, i) => (i === 0 ? undefined : k.put(i % 2 ? 'sc_slab' : 'px_fang_big', a, c, { face: deg + (i % 2 ? 180 : 0), s: i % 2 ? 0.84 + (i % 3) * 0.14 : 0.85, tint: PITCH, keep: 0.25, round: i % 2 === 0 })));
  k.put('px_spire', -10, 1.6, { s: 0.62, tint: PITCH, keep: 0.3, round: true });
  for (const [a, c, s] of [[-2.6, 2.6, 1.15], [-2.8, -3.2, 1], [3.4, 4, 0.82]] as const) k.put('sc_nest', a, c, { s, face: a * 50 });
  for (const [a, c, s] of [[0.6, 0.4, 1.3], [1.4, -4.4, 1.1], [4.8, -0.8, 0.9], [-0.4, 5.6, 1], [-5.6, 0, 1.3], [5.8, 2.6, 0.7]] as const) k.put('sc_fused', a, c, { s, face: a * 70 });
  for (const [a, c, s] of [[-2.6, 2.6, 0.5], [-3.2, 3.2, 0.4], [-2.8, -3.2, 0.45]] as const) k.put('wk_egg', a, c, { s, y: 0.3, walk: true, tint: [0.44, 0.38, 0.5], keep: 0.3, face: c * 60 });
  k.glow(-2.6, 0, 'purple', 1.6, 1.7);
  k.put('px_pod', 4.6, -5.6, { s: 1, glow: 'purple', round: true });
  k.chest(-4.9, -0.7);
  for (const [a, c] of [[2.6, 1.4], [2.6, -2], [5.8, 0.6], [0.2, -2.6], [7.8, -3], [7.6, 1.6]] as const) k.post(a, c);
  gnawed(k, 6, 2, 9);
  scree(k, 6, 5, 12, { tint: PITCH });
  k.motes(0, 0, 6, HUES.purple, { rate: 5 });
  k.moon(3, 0, 7.5, 1);
}

/** Fungi stood in a ring each taller than a man, their gills lit in turn, about a trodden round with a machine's horn at its heart taking it all down. */
export function ringOfFungi(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = { ...paving('fungus', [0.34, 0.27, 0.36], { gain: 1, reach: 5 }), bands: [{ r0: 0.36, r1: 0.44, k: 1.4 }] };
  k.put('sc_fungus_ring', 0, 0, { s: 1.55, glow: 'magenta' });
  k.ring(11, 6.6, (a, c, deg, i) => (i === 0 ? undefined : k.put('nk_fungus', a, c, { s: 1.35 + ((i * 3) % 4) * 0.24, face: deg, glow: 'magenta' })));
  k.ring(7, 9.7, (a, c, deg, i) => k.put('mushroom_tall', a, c, { s: 0.9 + (i % 3) * 0.24, tint: [0.62, 0.46, 0.62], keep: 0.4, face: deg, round: true }), { arc: [50, 310] });
  k.put('og_gramophone', -0.4, 0, { s: 1.15 });
  k.glow(0, 0, 'magenta', 1.6, 2);
  for (const [a, c] of [[-3.2, 3], [-3.2, -3], [2.6, -3.4]] as const) k.put('sc_brain', a, c, { v: 1, s: 0.9, face: c * -40 });
  k.put('sc_fused', 4, 2.4, { s: 1 });
  k.put('px_pod', -8.6, 5.4, { s: 1.05, glow: 'magenta', round: true });
  k.put('px_pod', -8.4, -5.8, { s: 0.85, glow: 'magenta', round: true });
  k.motes(0, 0, 7, HUES.magenta, { rate: 13, rise: 0.35 });
  k.mist(0, 0, 8, { colour: [0.5, 0.34, 0.5] });
  k.fx(0, 0, 0, 6.5);
  k.chest(-2.3, 0.4);
  for (const [a, c] of [[3.8, 0], [1.2, 3.8], [0.8, -4], [-4.4, 0], [8.4, 1]] as const) k.post(a, c);
}

/** The tower without a window, its door toward the earth on a stair too tall for legs, and the ground about it pale where its shadow ought to lie. */
export function lightlessTower(k: SceneKit): void {
  k.radius = 16;
  k.paved = 12;
  k.ground = { ...paving('basalt', PITCH, { gain: 1.05, reach: 6 }), bands: [{ r0: 0.5, r1: 1, k: 1.3 }] };
  k.put('sc_lightless', -6, 0, { glow: 'purple' });
  for (let i = 0; i < 4; i++) k.put('sc_dais', -1 + i * 0.62, 0, { s: 1, stretch: [0.86 - i * 0.05, (4 - i) * 0.95, 0.36], v: 1, tint: PITCH, walk: false }); // its stair, each step as high as a man's thigh
  for (const c of [-1, 1]) {
    k.put('px_obelisk_s', 4.8, c * 3.4, { s: 0.92, tint: PITCH, keep: 0.25, round: true });
    k.put('px_obelisk_s', 8.6, c * 3.8, { s: 0.72, tint: PITCH, keep: 0.25, round: true });
    k.put('sc_dream_lamp', 3, c * 2.4, { glow: 'purple', s: 0.8, ...(c === 1 && { v: 1 }) });
    k.put('px_fang_big', -6.4, c * 7.6, { s: 0.92, tint: PITCH, keep: 0.25, round: true, face: c * 70 });
  }
  k.put('sc_mummy', 1.4, 5.6, { face: 20 });
  k.put('nk_fungus', -1.2, 7.4, { s: 1.2, glow: 'purple' });
  k.put('nk_fungus', -1.6, -7, { s: 1.4, glow: 'purple' });
  k.chest(5.4, -1.2);
  scree(k, 8, 7, 14, { tint: PITCH });
  k.mist(0, 0, 10, { colour: [0.36, 0.32, 0.5] });
  k.moon(5, 0, 9, 1.8);
  k.moon(2.6, 5, 13, 1.8);
}
