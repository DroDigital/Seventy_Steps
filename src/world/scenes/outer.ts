/**
 * The scenes of the outermost realms' secrets (data/poisOuter.ts): the Black Goat's Wood, the Lattice, the Mad Flute, the Spheres and the
 * Court. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { candles, gnawed, HUES, paving, row, scree } from './common';

const BARK: Vec3 = [0.24, 0.21, 0.19];
const GLASS: Vec3 = [0.6, 0.64, 0.74];
const VOID: Vec3 = [0.2, 0.19, 0.25];
const SPHERE: Vec3 = [0.4, 0.44, 0.52];
const COURT: Vec3 = [0.3, 0.27, 0.31];

/** The Thousand Young's den: feelers as thick as saplings up out of a wallow of torn ground, trees pulled in over it, cattle and stranger things trodden into the rim. */
export function thousandYoung(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11;
  k.ground = { ...paving('mycel', [0.32, 0.28, 0.3], { gain: 1, reach: 7 }), bands: [{ r0: 0, r1: 0.42, k: 0.72 }] };
  k.mound([[0.8, 2.4], [0.6, -2.6], [-4.6, -2.8], [-5, 2.6]], -0.8, 2.6);
  k.put('sc_feelers', -2, 0, { s: 1.45, y: -0.8, tint: BARK });
  k.put('sc_feelers', -5.6, 4.8, { s: 0.92, face: 70, tint: BARK });
  k.put('sc_feelers', -5.4, -5.2, { s: 1.02, face: 200, tint: BARK });
  k.glow(-0.6, 0, 'magenta', 0.9, 2.6);
  k.glow(-4.6, 2.4, 'magenta', 1.6, 1.8);
  k.glow(-4.6, -2.8, 'magenta', 1.6, 1.8);
  k.ring(7, 9.8, (a, c, deg, i) => k.put(i % 2 ? 'lb_gnarled_tree' : 'horn_tree', a, c, { s: i % 2 ? 1.25 + (i % 3) * 0.18 : 0.8 + (i % 3) * 0.1, face: deg * 2, round: true, keep: 0.5 }), { arc: [46, 314] });
  for (const [a, c, s, face] of [[4.2, 4.1, 2.4, 30], [3.9, -3.3, 2.1, 130], [2.4, -6.5, 1.9, 210]] as const) k.put('bn_ribcage', a, c, { s, face, walk: true });
  k.put('horn_tree', 5.6, 5.4, { s: 0.62 });
  k.put('horn_tree', 5.4, -6.4, { s: 0.55 });
  k.put('sc_prints', 5.9, 0, { v: 2, face: 178, s: 1.2 });
  k.put('sc_prints', 9.3, 0.8, { v: 2, face: 172, s: 1.2 });
  for (const [a, c, s] of [[-0.4, 4.6, 1.1], [-0.6, -4.4, 1.3], [4.2, 1.9, 0.8]] as const) k.put('nk_fungus', a, c, { s, y: a < 0 ? -0.25 : 0, face: c * 30, glow: 'magenta' });
  k.chest(-1.6, 3.2);
  for (const [a, c] of [[3.4, 0.2], [1.8, -4.6], [1.4, 5.8], [6.6, 2.4], [6.8, -2.4], [8.6, -0.8], [5, -4.6]] as const) k.post(a, c);
  gnawed(k, 10, 3, 9);
  k.motes(-2, 0, 5, HUES.magenta, { rate: 5 });
  k.mist(0, 0, 9);
  k.moon(3, 0, 7, 2);
}

/** The Black Goat's altar: a slab as black as a hole between standing horns, a cloven avenue to it, bowls, fat-lamps, and a great goat's skull grown into the tree behind. */
export function blackAltar(k: SceneKit): void {
  k.radius = 13;
  k.paved = 10;
  k.ground = { ...paving('mud', [0.28, 0.25, 0.24], { gain: 0.95, reach: 6 }), bands: [{ r0: 0.3, r1: 0.36, k: 1.5 }] };
  const altar = k.put('altar_stone', -1.6, 0, { s: 1.35, tint: VOID, keep: 0.25 });
  k.put('horn_tree', -5.8, 0, { s: 1.12 });
  k.glow(-3.4, 0, 'magenta', 2.8, 1.9);
  for (const c of [-1, 1]) {
    k.put('px_fang_big', -4.6, c * 3.7, { s: 0.85, face: c * 90, tint: BARK, keep: 0.4, round: true });
    k.put('horn_tree', 1, c * 4.8, { s: 0.55 });
    k.put('px_brazier', 1.4, c * 2.4, { lit: 'fire', round: true, s: 1.05 });
    k.put('skull_pole', 4.4, c * 2.9, { face: c * -20, s: 1.1 });
    k.put('skull_pole', 7.6, c * 3.3, { face: c * 14, s: 1.02 });
    k.put('lb_gnarled_tree', -7.4, c * 6.4, { s: 1.4, face: c * 70, round: true, keep: 0.5 });
  }
  candles(k, -1.6, 0, 1.9, 7, { arc: [40, 320], black: true });
  standOn(k, altar, 'bowl', -1.4, 0.2, { top: 1.364, walk: true, s: 1.5 });
  standOn(k, altar, 'bn_pile_skull', -1.8, -0.5, { top: 1.364, walk: true, s: 0.62 });
  k.put('sc_prints', 4.6, 0, { v: 2, face: 180, s: 1.15 });
  k.put('sc_prints', 7.8, 0.2, { v: 2, face: 184, s: 1.15 });
  k.put('sc_rite_cloth', 1.8, 0, { glow: 'magenta' });
  k.chest(-3.4, 1.3);
  for (const [a, c] of [[3.4, 1.2], [3.4, -1.4], [-1, 5.6], [-1.2, -5.6], [8.8, 0]] as const) k.post(a, c);
  gnawed(k, 6, 5, 9);
  k.embers(1.4, 2.4, 1.6);
  k.embers(1.4, -2.4, 1.6);
  k.mist(-2, 0, 8);
  k.moon(2.4, 0, 6.5, 1.9);
  k.fx(-1.6, 0, 1, 5);
}

/** The wood that counts: trunks scored in fives to the height of a tall man, all round one another, a pencil's stub, somebody's ledger, and one tree with the tally not yet dry. */
export function woodThatCounts(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = paving('leaves', [0.34, 0.3, 0.26], { gain: 1, reach: 8 });
  for (const [a, c, s, face] of [[-3.2, 0, 1.35, 0], [-1.4, 5.2, 1.1, 300], [-1.6, -5.4, 1.18, 60], [3.4, 7.2, 0.98, 250], [3, -7.4, 1.06, 110], [-6.8, 4, 1.2, 330], [-7, -4.2, 1.12, 30], [7.2, 5.4, 0.92, 220], [7, -5.6, 0.98, 140]] as const) k.put('sc_tally_tree', a, c, { s, face });
  const table = k.put('fh_table', 1.2, 1.6, { s: 1.1, face: 20 });
  standOn(k, table, 'bm_book', 1.26, 1.42, { y: 0.02, walk: true, s: 0.8, face: 110 });
  standOn(k, table, 'lantern', 0.98, 2.2, { lit: 'lamp', flame: 0.95 });
  k.put('nt_stump', 2.3, 1.2, { s: 0.6 });
  k.chest(-1.4, 2.4);
  k.strew(14, 1.4, 8, (a, c, i) => k.put('sc_boards', a, c, { s: 0.6 + (i % 3) * 0.2, face: i * 53, walk: true }));
  k.put('sc_bone_drift', -0.4, -2.4, { s: 0.8 });
  k.put('px_cairn', 4.6, -1.8, { s: 0.92, tint: BARK, keep: 0.5 });
  k.motes(-3, 0, 5, [0.9, 0.86, 0.74], { rate: 6, rise: 0.12 });
  k.mist(0, 0, 9);
  k.moon(-1, 0, 7, 2);
  k.fx(-3.2, 0, 1.4, 5);
}

/** The first facet: a sheet of the world's own glass with a man in it a step out of true with whoever stands before it, and splinters of the same about its foot. */
export function firstFacet(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = { ...paving('lattice', GLASS, { gain: 1.1, reach: 4 }), spokes: { n: 6, width: 3, k: 1.35, r0: 0.1, r1: 1 } };
  k.put('sc_facet', -3.4, 0, { s: 1.75, tint: GLASS });
  for (const [a, c, s, face] of [[-2.4, 4.6, 1.02, 320], [-2.6, -4.8, 1.1, 38]] as const) k.put('sc_facet', a, c, { s, face, tint: GLASS });
  for (const [a, c, s, id] of [[-6.8, 2.4, 1.25, 'px_shard'], [-6.4, -3, 1.05, 'px_shard'], [-4.6, 7.8, 0.92, 'px_prism'], [-4.8, -8, 1.05, 'px_prism'], [3.4, 8, 0.72, 'px_shard'], [4.4, -7.4, 0.85, 'px_prism']] as const) k.put(id, a, c, { s, face: a * 40, tint: GLASS, keep: 0.4, round: true });
  k.put('swp_lantern', 0.4, 1.7, { lit: 'lamp', flame: 0.9 });
  k.put('sc_prints', 1.2, 0, { v: 1, face: 180, s: 0.8 }); // up to the glass, and none away
  k.put('px_helix', 3.4, 7.6, { s: 0.55, tint: GLASS, keep: 0.5, round: true });
  k.chest(1.4, -2.4);
  k.strew(9, 2, 9, (a, c, i) => k.put('px_shard', a, c, { s: 0.13 + (i % 3) * 0.06, face: i * 77, tint: GLASS, keep: 0.4, walk: true }));
  k.moon(-0.6, 0, 6.5, 2.4);
  k.motes(-3, 0, 4, [0.86, 0.92, 1], { rate: 6, rise: 0.08 });
}

/** Twelve panes on a dial the size of a threshing-floor, each showing the hour it stands for, a gnomon that casts toward none of them, and one hour out. */
export function ringOfHours(k: SceneKit): void {
  k.radius = 15;
  k.paved = 12;
  k.ground = { ...paving('marble', GLASS, { gain: 1.05, reach: 3 }), bands: [{ r0: 0.62, r1: 0.65, k: 0.6 }, { r0: 0.94, r1: 1, k: 0.6 }], spokes: { n: 12, width: 1.4, k: 0.6, r0: 0.3, r1: 0.62 } };
  k.ring(12, 9.4, (a, c, deg, i) => {
    if (i === 0) return;
    if (i === 7) k.put('px_shard', a, c, { s: 0.62, face: 40, tint: GLASS, keep: 0.4, round: true });
    else k.put('sc_facet', a, c, { v: 1, face: deg + 180, s: 1.12, tint: GLASS });
  });
  k.built('work_gnomon', 0, 0, [0.5, 2.2, 4.4], { face: 0, tint: GLASS, stuff: 'slab' });
  k.put('px_armillary', -5.4, 0, { s: 0.5, tint: GLASS, keep: 0.5 });
  k.put('sc_light', 0, 0, { y: 5, flame: 2.4 });
  k.moon(3, 0, 8, 1.4);
  for (const c of [-1, 1]) k.put('sc_dream_lamp', 5.4, c * 3.2, { glow: 'purple', v: 1 });
  k.chest(-3, 1.6);
  for (const [a, c] of [[4.4, 0], [1.6, 4.6], [1.6, -4.6], [-5.6, 3.4], [-5.6, -3.6]] as const) k.post(a, c);
  k.strew(5, 3, 8, (a, c, i) => k.put('px_shard', a, c, { s: 0.15 + (i % 3) * 0.05, face: i * 77, tint: GLASS, keep: 0.4, walk: true }));
  k.motes(0, 0, 8, [0.92, 0.9, 0.78], { rate: 7, rise: 0.1 });
  k.fx(0, 0, 0.2, 7);
}

/** A court that has stopped: a lamp's flame that doesn't move, a jar in the air by its broken half, a bench and a letter, and dust hung like stars. */
export function stilledCourt(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.4;
  k.ground = paving('parquet', [0.5, 0.48, 0.5], { gain: 0.95, reach: 2.5 });
  k.walls('work_wall', [[4, 6.6], [-6.4, 6.6], [-6.4, -6.6], [4, -6.6]], 3.4, 0.45, { tint: GLASS, stuff: 'brick', v: 3, doors: [[0, 0.22, 2.4], [2, 0.6, 2.2]] });
  k.put('sc_still_lamp', -1.4, 0, { s: 1.3 });
  const table = k.put('fh_table', -3.8, 0, { s: 1, face: 90 });
  standOn(k, table, 'lb_sheets', -3.8, 0.1, { y: -0.01, walk: true, s: 0.92 });
  for (const [a, c, face, y] of [[-4, 2.2, 260, 0], [-3.4, -2.4, 70, 0.62]] as const) k.put('sw_chair', a, c, { face, y, walk: y > 0, s: 0.72 });
  k.put('tp_vase_2', 1.2, 2.6, { y: 0.92, walk: true, s: 0.92 });
  k.put('tp_vase_3', 1.7, 3.1, { y: 0.48, walk: true, s: 0.55, face: 40 });
  for (const [a, c, y] of [[2.6, -2.2, 1.6], [1.8, -3, 2.2], [3.2, -2.8, 1.1], [0.9, -2.6, 2.7]] as const) k.put('lb_sheets', a, c, { y, walk: true, s: 0.55, face: y * 90 });
  k.put('bookcase', -5.6, 4.4, { s: 1.1, face: 0 });
  k.put('bookcase_low', -5.7, -3.4, { s: 1.15, face: 0 });
  k.put('bench', 2.6, 5, { face: 270 });
  k.put('sc_facet', 6.6, -3.8, { s: 0.85, face: 210, v: 1, tint: GLASS });
  k.put('px_shard', 6.4, 5.4, { s: 0.62, tint: GLASS, keep: 0.4, round: true, face: 20 });
  k.motes(-1, 0, 6, [1, 0.94, 0.8], { rate: 12, rise: 0.005, y: [0.4, 3.2] });
  k.moon(1, 0, 6, 1.6);
  k.fx(-1.4, 0, 1.5, 4.5);
  k.chest(-0.4, -3.8);
}

/** A rest between two bars: reed-pipes in the ground sounding low, the players' stools drawn round a drum, black stone with the score cut on it, and nobody holding the note. */
export function fluteRest(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = { ...paving('starstone', VOID, { gain: 1.25, reach: 5 }), bands: [{ r0: 0.42, r1: 0.45, k: 1.5 }, { r0: 0.5, r1: 0.53, k: 1.5 }, { r0: 0.58, r1: 0.61, k: 1.5 }, { r0: 0.66, r1: 0.69, k: 1.5 }, { r0: 0.74, r1: 0.77, k: 1.5 }] }; // the five lines of a stave
  k.put('sc_flute_reeds', -3.6, 0, { s: 1.6, tint: VOID });
  k.put('sc_flute_reeds', -5.4, 5.6, { s: 1.1, tint: VOID, face: 60 });
  k.put('sc_flute_reeds', -5.6, -5.4, { s: 1.2, tint: VOID, face: 140 });
  k.put('px_panpipe', -9.4, 0, { s: 0.95, tint: VOID, keep: 0.35 });
  k.put('pip_drum', 0.4, 0, { s: 0.62 });
  k.ring(5, 3.4, (a, c, deg, i) => i !== 0 && k.put('nt_stump', a, c, { s: 0.62, face: deg, tint: VOID, keep: 0.4 }), { at: [0.4, 0] });
  k.glow(-3.4, 0, 'magenta', 2.8, 2);
  k.put('lb_music_rack', 2.4, 1.6, { face: 210, s: 1.05 });
  k.put('lb_music_rack', 2.4, -1.8, { face: 330, s: 1.05 });
  k.put('lb_sheets', 1.6, 0.2, { y: -0.03, walk: true, s: 1.5, face: 30 });
  for (const c of [-1, 1]) {
    k.put('px_chimes', 5.4, c * 6, { s: 0.72, face: c * -60, tint: VOID, keep: 0.4 });
    k.put('sc_dream_lamp', 3.8, c * 3.8, { glow: 'magenta', s: 0.8 });
  }
  k.chest(-1.4, 2.4);
  for (const [a, c] of [[3.6, 0], [5.6, 1.6], [5.6, -1.8], [-2, 5.4], [-2, -5.4]] as const) k.post(a, c);
  scree(k, 6, 7, 13, { tint: VOID });
  k.motes(-2, 0, 7, HUES.magenta, { rate: 9 });
  k.moon(2.4, 0, 6.5, 2);
  k.fx(-3.2, 0, 1, 6);
}

/** The Rue d'Auseil's top landing with nothing under it: a stair going up to a garret door, its window lit on the void, the viol's case and the sheets blown down the steps. */
export function zannsStair(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9;
  k.ground = paving('cobble', [0.4, 0.38, 0.42], { gain: 1.1, reach: 4 });
  k.put('sc_zann_stair', -2.6, 0, { s: 1.25 });
  k.put('lightpost', 2.4, 3.4, { s: 1, lit: 'lamp', face: 200 });
  k.put('lb_sheets', 2.45, 0.4, { y: -0.04, walk: true, s: 1.7, face: 20 });
  k.put('lb_sheets', 3.4, -1.4, { y: -0.03, walk: true, s: 1.5, face: 110 });
  k.put('lb_sheets', 0.4, 2.2, { walk: true, s: 1.2, face: 70 });
  k.put('lb_music_rack', 1, -3, { face: 40, s: 1.05 });
  k.put('fh_trunk', 0.4, -4.4, { s: 1.4, face: 24 });
  for (const [a, c, s, face] of [[-5, 6.4, 0.85, 40], [-5.4, -6.6, 1, 320], [-9, 2.6, 0.72, 20]] as const) k.put('px_shard', a, c, { s, face, tint: VOID, keep: 0.4, round: true });
  row([3.2, 7.4], [-2.8, 7.4], 3, (a, c) => k.put('px_bollard', a, c, { s: 0.85, tint: VOID, keep: 0.4 }));
  row([3.2, -7.4], [-2.8, -7.4], 3, (a, c) => k.put('px_bollard', a, c, { s: 0.85, tint: VOID, keep: 0.4 }));
  k.put('signpost', 5.6, -4.2, { s: 1.1, face: 30 });
  k.put('px_panpipe', -9.4, -2.4, { s: 0.72, tint: VOID, keep: 0.4 });
  k.motes(-1, 0, 5, [0.86, 0.84, 0.96], { rate: 6, y: [0.4, 4] });
  k.moon(3, 1, 7, 2.2);
  k.moon(-3, 2.4, 8.5, 1.6);
  k.chest(4, 1.2);
}

/** A choir on its tiers with its mouths open and no sound: dancers in stone up three steps, the conductor's stand, and the quiet itself as a dark place in the air. */
export function muteChoir(k: SceneKit): void {
  k.radius = 12.5;
  k.paved = 9;
  k.ground = paving('starstone', VOID, { gain: 1.25, reach: 3.5 });
  for (const [r, y, n] of [[4.8, 0, 7], [6.5, 0.5, 8], [8.2, 1, 9]] as const) {
    if (y > 0) k.ring(n, r + 0.05, (a, c, deg) => k.put('nt_stone_flat', a, c, { face: deg, s: 1, stretch: [1.5 + r * 0.08, 0.5 + y, 0.76], y: -0.48, walk: true, tint: VOID, keep: 0.3 }), { arc: [110, 250] }); // a stone to each singer, rooted in the floor (laid on it, as they were, the upper step was sunk flush as paving is, and its row stood on air)
    k.ring(n, r, (a, c, deg, i) => k.put('sc_dancer', a, c, { face: deg + 180, y, s: 1.02 + ((i * 7) % 3) * 0.06, v: i + n, tint: SPHERE }), { arc: [110, 250] });
  }
  k.put('lb_music_rack', 0.4, 0, { face: 180, s: 1.15 });
  k.put('lb_sheets', 1, 0.4, { y: -0.025, walk: true, s: 1.4, face: 60 });
  k.glow(-2.4, 0, 'purple', 3.4, 2.4);
  for (const c of [-1, 1]) {
    k.put('sc_dream_lamp', 1.8, c * 4.4, { glow: 'purple' });
    k.put('px_chimes', 4.6, c * 6.8, { s: 0.62, face: c * -50, tint: VOID, keep: 0.4 });
    k.put('sc_flute_reeds', -1.4, c * 8, { s: 0.95, tint: VOID, face: c * 40 });
  }
  k.chest(2.6, -1.8);
  scree(k, 4, 6, 11, { tint: VOID });
  k.motes(-2, 0, 5, HUES.purple, { rate: 8, rise: -0.15, y: [2, 5] });
  k.moon(1, 0, 7, 2.1);
  k.fx(-2, 0, 1.4, 5.5);
}

/** Wormius' stone: a triangular stand with five strange carvings on a sea of dressed flags, the page that names it under glass, and globes hung at the corners like bubbles. */
export function wormiusStone(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10;
  k.ground = { ...paving('starstone', SPHERE, { gain: 1.1, reach: 4 }), spokes: { n: 5, width: 5, k: 1.4, r0: 0.18, r1: 1, twist: 24 } };
  const stand = k.put('sc_dais', -2.4, 0, { s: 1.5, v: 2, tint: SPHERE, glow: 'green', walk: false });
  standOn(k, stand, 'sc_monolith', -2.4, 0, { s: 0.95, y: 0.1, tint: SPHERE, glow: 'green' });
  k.put('hnd_case', 1.8, 2.2, { s: 1.05, face: 330 });
  const desk = k.put('sh_altar', 1.8, -2.2, { s: 0.62, face: 20, tint: SPHERE, keep: 0.3 }); // (2026-12-31: a level block; the Great Race's lectern, taller than a man, stood up through the book)
  standOn(k, desk, 'bm_book', 1.8, -2.2, { top: 0.744, y: 0.02, walk: true, face: 20 });
  for (const [a, c, s] of [[-6.8, 5.8, 0.42], [-7, -5.6, 0.5], [3.6, 6.8, 0.32], [4, -6.6, 0.36]] as const) k.put('sc_bubbles', a, c, { s: s * 2.2, glow: 'green', face: a * 30 });
  k.put('sc_dream_lamp', -0.4, 3.4, { glow: 'green' });
  k.put('sc_dream_lamp', -0.4, -3.4, { glow: 'green' });
  k.put('sc_slab', -9, 0, { s: 1.5, tint: SPHERE });
  k.put('pd_pillar_broken', 6.4, 3.2, { s: 1.15, tint: SPHERE, keep: 0.4 });
  k.put('bn_spine', 4.4, 0.8, { s: 1.4, face: 60, walk: true }); // whoever last read the page out
  candles(k, -2.4, 0, 3.4, 5, { arc: [120, 240] });
  k.chest(2.2, 0);
  scree(k, 6, 5, 11, { tint: SPHERE });
  k.motes(-2, 0, 6, [0.8, 0.92, 0.9], { rate: 7 });
  k.moon(0.4, 0, 7, 2);
}

/** The globes in choir: spheres over a still pool, the largest breathing, small ones round it in their order, and their light going round on the water. */
export function globeChoir(k: SceneKit): void {
  k.radius = 13.5;
  k.paved = 10.4;
  k.ground = { ...paving('mosaic', SPHERE, { gain: 1.1, reach: 3 }), bands: [{ r0: 0.4, r1: 0.48, k: 1.4 }] };
  k.pool(3.5, { depth: 0.9, under: 0.16, bank: 0.35, tint: [0.02, 0.06, 0.055], foam: [0.24, 0.5, 0.42], glow: 0.35 });
  k.put('yog_globe', 0, 0, { s: 0.95, y: 1, glow: 'green', walk: true, round: true });
  k.ring(7, 5.4, (a, c, deg, i) => i !== 0 && k.put('sc_bubbles', a, c, { s: 0.72 + (i % 3) * 0.2, face: deg, glow: 'green' }));
  k.glow(0, 0, 'green', 3, 2.4);
  k.ring(9, 8.8, (a, c, deg, i) => i !== 0 && k.put(i % 3 === 0 ? 'pd_pillar_broken' : 'hs_col_mid', a, c, { s: i % 3 === 0 ? 1.15 : 0.55, tint: SPHERE, keep: 0.4, round: true, face: deg }));
  k.put('sc_rite_cloth', 4.9, 0, { glow: 'green', v: 1 });
  for (const c of [-2.4, 2.4]) k.put('sc_dream_lamp', 6.8, c, { glow: 'green', s: 0.85 });
  k.motes(0, 0, 6, HUES.green, { rate: 12, rise: 0.4 });
  k.moon(3, 0, 7, 1.8);
  k.fx(0, 0, 0, 7);
  k.chest(-6.4, 0);
  for (const [a, c] of [[6.2, 0.2], [1.4, 7.2], [1.4, -7.4], [-7, 1.7], [8.4, -0.6]] as const) k.post(a, c);
}

/** A door standing in its frame with no wall, swung open on elsewhere, its step worn, a key as long as an arm laid before it, and the stones that were its house. */
export function threshold(k: SceneKit): void {
  k.radius = 12.5;
  k.paved = 9;
  k.ground = { ...paving('slab', SPHERE, { gain: 1.05, reach: 4 }), spokes: { n: 9, width: 4, k: 1.3, r0: 0.12, r1: 1, twist: 40 } };
  k.put('sc_door', -2.4, 0, { v: 2, s: 1.55, tint: SPHERE, glow: 'green' });
  k.put('nt_stone_flat', -1.2, 0, { s: 1.4, stretch: [1.2, 0.3, 0.7], walk: true, tint: SPHERE, keep: 0.4 });
  k.glow(-0.4, 0, 'green', 2, 2);
  k.put('yog_key', -0.4, 4.4, { s: 0.72, face: 40, tint: GLASS, keep: 0.5 });
  k.put('sc_bubbles', -5.8, 4.8, { s: 1.15, glow: 'green' });
  k.put('sc_bubbles', -6, -4.6, { s: 0.95, glow: 'green', face: 90 });
  for (const [a, c, id, s] of [[-3.4, 6.8, 'wall_ruin', 1], [-3.6, -6.8, 'wall_ruin', 0.9], [2.4, 7.2, 'pd_pillar_broken', 1.2], [2.6, -7, 'pd_pillar_broken', 1.05]] as const) k.put(id, a, c, { s, face: c > 0 ? 300 : 60, tint: SPHERE, keep: 0.4 });
  k.put('pd_pillar_fallen', 4.6, -4.6, { s: 1, face: 30, tint: SPHERE, keep: 0.4 });
  k.put('sc_prints', 1.6, -0.2, { v: 1, face: 180, s: 0.8 });
  k.put('lantern', 2.4, -1.4, { lit: 'lamp', flame: 0.8, walk: true });
  k.chest(0.6, -2.8);
  scree(k, 6, 4, 11, { tint: SPHERE });
  k.motes(-1.8, 0, 3, HUES.green, { rate: 10 });
  k.moon(3, 0, 6.5, 1.8);
  k.fx(-2, 0, 0.4, 4.5);
}

/** A road the dancers wore: flags dished by the going-round of them, some still at it in stone, drums set by the way, torches that burn toward the Court. */
export function dancersRoad(k: SceneKit): void {
  k.radius = 16;
  k.paved = 12.4;
  k.ground = { ...paving('rosette', COURT, { gain: 1.1, reach: 6 }), spokes: { n: 7, width: 9, k: 0.78, r0: 0.1, r1: 1, twist: 210 } };
  k.put('pip_drum', 0, 0, { s: 0.92 });
  k.glow(0, 0, 'magenta', 3, 2.4);
  k.ring(7, 4.4, (a, c, deg, i) => i !== 0 && k.put('sc_dancer', a, c, { face: deg + 100, s: 1.12 + (i % 2) * 0.12, v: i, tint: COURT }));
  k.ring(10, 8.6, (a, c, deg, i) => i !== 0 && i !== 5 && k.put('sc_dancer', a, c, { face: deg + 250, s: 1.32 + (i % 3) * 0.1, v: i + 3, tint: VOID }));
  for (const c of [-1, 1]) {
    k.put('px_brazier', 5.8, c * 3.2, { lit: 'fire', round: true, s: 1.2 });
    k.put('px_brazier', -6, c * 2.8, { lit: 'fire', round: true, s: 1.2 });
    k.put('px_fang_big', -9.4, c * 6.4, { s: 1.15, face: c * 90, tint: COURT, keep: 0.4, round: true });
    k.put('tr_statue_e', 11.4, c * 4.2, { s: 1.55, face: 180, tint: COURT, keep: 0.4 });
  }
  k.put('pip_player', -11, 0, { s: 0.42, round: true });
  k.embers(0, 0, 1, { r: 6, rate: 7 });
  k.motes(0, 0, 9, HUES.magenta, { rate: 10 });
  k.moon(3, 0, 7, 1.9);
  k.fx(0, 0, 0.2, 7.5);
  k.chest(-5.2, 0);
  for (const [a, c] of [[2.4, 0], [6.8, 0.6], [-1.6, 6.4], [-1.6, -6.6]] as const) k.post(a, c);
}

/** The hall where the crawling chaos lectured: rows of seats before a stage of boards, the bill still pasted up, the apparatus of glass, and the door out of it onto snow. */
export function theHall(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9.6;
  k.ground = paving('boards', [0.4, 0.32, 0.27], { gain: 0.9, reach: 2 });
  k.walls('work_wall', [[6.6, 6.8], [-7, 6.8], [-7, -6.8], [6.6, -6.8]], 4, 0.45, { tint: COURT, stuff: 'brick', v: 3, doors: [[1, 0.5, 3.2]] });
  const stage = k.put('mp_deck', -4.4, 0, { s: 2.2, y: -0.25, face: 0, stretch: [1, 5, 1], walk: true }); // (boards down to the floor: a deck a hand thick hung there with nothing under it)
  standOn(k, stage, 'ak_machine', -4.8, 1.3, { top: 0.62, s: 1.1, face: 340 });
  standOn(k, stage, 'ar_lectern', -4.2, -1.4, { top: 0.62, s: 1, face: 0 });
  k.glow(-4.4, 0.6, 'magenta', 2.8, 1.6);
  for (const a of [-0.6, 1.4, 3.4]) for (const c of [-3.2, 3.2]) k.put('sc_seats', a, c, { face: 180, s: 1.05 });
  k.put('sc_bill_board', 8, 4.4, { face: 340, s: 1.05 });
  k.put('lightpost', 8, -3.4, { s: 1, lit: 'lamp', face: 180 });
  k.put('ph_mirror', -5.8, -4.4, { s: 1.15, face: 30 });
  k.put('px_shard', -5.6, 4.6, { s: 0.55, tint: GLASS, keep: 0.4, round: true });
  for (const c of [-6.2, 6.2]) k.put('px_brazier', -0.6, c, { lit: 'torch', round: true, s: 1 });
  k.put('lb_sheets', 0.6, 0.2, { y: -0.025, walk: true, s: 1.4 });
  k.put('sc_boards', 4.6, -0.8, { walk: true, s: 1.1 });
  k.put('unn_sheeted', 5.2, 4.6, { face: 40, s: 1 });
  k.moon(2, 0, 6.5, 1.8);
  k.motes(-3, 0, 4, [0.95, 0.88, 0.7], { rate: 6, rise: 0.08 });
  k.chest(2.4, 0.4);
}

/** The Unnoticed: a throne as large as a house's front, dust on its arms, one small chair set before it, and hangings nobody ever drew. */
export function theUnnoticed(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.4;
  k.ground = { ...paving('frieze', COURT, { gain: 1, reach: 4 }), bands: [{ r0: 0, r1: 0.24, k: 1.4 }] };
  k.put('sc_throne', -6.4, 0, { s: 1.35, tint: COURT });
  k.put('sc_dais', -6.4, 0, { s: 2.1, v: 1, tint: COURT, stretch: [1, 0.4, 1] });
  k.put('sw_chair', 0.4, 0, { face: 180, s: 0.62 });
  k.put('sc_candles', 0.9, 0.7, {});
  for (const c of [-1, 1]) {
    k.put('hs_col_mid', -3.4, c * 5.4, { s: 0.85, tint: COURT, keep: 0.3, round: true });
    k.put('hs_col_mid', 1.6, c * 6.2, { s: 0.8, tint: COURT, keep: 0.3, round: true });
    k.put('tp_flag_moon', -1, c * 6.4, { s: 1.9, face: c * -40, tint: COURT, keep: 0.4 });
    k.put('px_brazier', -2.6, c * 2.8, { round: true, s: 1.2 }); // never lit
    k.put('pip_player', -9.6, c * 4.8, { s: 0.3, face: c * -20, round: true });
  }
  k.put('pd_pillar_fallen', 6.2, 4.4, { s: 1.2, face: 130, tint: COURT, keep: 0.4 });
  k.put('pd_pillar_broken', 6.4, -5.2, { s: 1.3, tint: COURT, keep: 0.4 });
  k.put('lb_sheets', 0, -0.9, { walk: true, face: 30 });
  k.chest(-2.2, 0);
  scree(k, 6, 6, 12, { tint: COURT });
  k.motes(-4, 0, 6, [0.9, 0.86, 0.76], { rate: 9, rise: -0.06, y: [1, 5] });
  k.put('sc_light', -3.6, 0, { y: 4.6, flame: 2.2 });
  k.moon(3, 0, 7, 2.2);
  k.moon(-2.6, 2.6, 9, 1.8);
  k.fx(-5, 0, 2.2, 6);
}
