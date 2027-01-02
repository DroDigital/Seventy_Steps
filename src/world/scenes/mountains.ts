/**
 * The scenes of the Mountains' secrets (data/poisWaking.ts): Lake's camp, the peaks that pipe, the hall of the Old Ones' histories, the tunnel
 * the shoggoth keeps, and the place Danforth looked back from. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { gnawed, HUES, paving, row, scree } from './common';

const SNOW: Vec3 = [0.66, 0.7, 0.78];
const SLATE: Vec3 = [0.36, 0.38, 0.44];
const ICE: Vec3 = [0.52, 0.6, 0.7];

/** Lake's camp: the tents flat, the sledges turned over, the dogs' corral, the dissecting table still laid out, and the five mounds with a star on each. */
export function wreckedCamp(k: SceneKit): void {
  k.radius = 16;
  k.paved = 13;
  k.ground = paving('snow', SNOW, { gain: 0.95, reach: 7 });
  row([-6.4, -5.6], [-6.4, 5.6], 5, (a, c) => k.put('sc_star_mound', a, c, { s: 1.25, tint: SNOW }));
  for (const [a, c, face] of [[1.6, 6.8, 40], [-1.4, -8, 110], [6.6, -4.8, 300]] as const) k.put('sc_flat_tent', a, c, { face, s: 1.15 });
  k.put('tent', 7.2, 7.4, { face: 210, s: 1.15 });
  k.put('sc_sledge', 4.2, 2.6, { face: 60, s: 1.1 });
  k.put('sc_sledge', 9.4, 0.8, { face: 150, s: 1.1 });
  k.put('ec_table', -1.6, 0.4, { s: 0.95 });
  k.put('ec_body', 1, -2.4, { s: 1.05, face: 60 });
  k.put('swp_lantern', 0.6, 1.4, { lit: 'lamp', flame: 0.9 });
  k.put('px_derrick', -10.4, 5.8, { s: 0.92, face: 330 });
  k.put('fh_crate', 3.4, -6.8, { s: 1.7, face: 16 });
  k.put('fh_crate', 4.6, -7.6, { s: 1.4, face: 60 });
  k.put('ms_barrel', 0.2, 9.4, {});
  k.put('ms_barrel', 1.2, 10.2, { s: 0.9, face: 40 });
  k.put('ak_machine', -3.4, 4, { face: 330, s: 0.95 });
  k.put('bedroll', 3.6, 8.8, { face: 40, walk: true });
  k.put('wa_sen_embers', 4.4, -0.6, { s: 0.9 });
  k.ring(5, 3.1, (a, c, deg, i) => k.put('ms_rail_post', a, c, { face: deg, height: 1.1 - (i % 2) * 0.4, tint: SNOW, keep: 0.6 }), { at: [-3.4, -10.4], arc: [30, 330] });
  for (const [a, c, face] of [[-3.8, -10.6, 20], [-1.6, -11.4, 100], [2.2, 3.8, 200]] as const) k.put('bn_ribcage', a, c, { face, walk: true, s: 1 });
  k.put('sc_prints', 3, -4.2, { v: 1, face: 30, s: 0.8 });
  k.chest(-3.6, -2.4);
  k.keep(-3.8, 1.8);
  k.flask(2.6, 0.4);
  k.vessel(2.2, -5.4);
  for (const [a, c] of [[2.8, -0.9], [6.6, 3.4], [6.2, -1.6], [-0.4, 4.2], [-3.8, -5.6]] as const) k.post(a, c);
  k.strew(8, 3, 13, (a, c, i) => k.put(i % 2 ? 'sc_boards' : 'rh_plank', a, c, { face: k.rng() * 360, walk: true }));
  k.mist(0, 0, 11, { colour: [0.75, 0.8, 0.9], alpha: 0.13, drift: 0.9, rate: 4 });
  k.moon(-1.6, 1, 7.5, 1.5);
}

/** Three needles of rock pierced by rows of square mouths too even for frost, the drift between them scoured clean by the breath that comes out. */
export function pipingPeaks(k: SceneKit): void {
  k.radius = 16;
  k.paved = 12;
  k.ground = paving('snow', SNOW, { gain: 0.92, reach: 8 });
  k.put('sc_peak', -8.6, 0.6, { s: 1.12 });
  k.put('sc_peak', -4.4, 10.4, { s: 0.62, face: 300 });
  k.put('sc_peak', -4.6, -10, { s: 0.72, face: 56 });
  k.glow(-3, 0, 'green', 5.8, 1.2);
  k.glow(-2.8, 1.4, 'green', 1.5, 1.1);
  k.put('ec_slab', 2.6, 4.6, { s: 1.1, face: 330, tint: SLATE });
  k.put('px_panpipe', 0.4, -4.4, { s: 0.42, face: 30, tint: SLATE, keep: 0.4 });
  for (const [a, c, id, s] of [[4.8, 7.8, 'rocks_tall', 0.8], [3.8, -7.6, 'rock_tall', 0.72], [9.6, 5.4, 'rock_tall', 0.5], [8.6, -6.4, 'rocks_tall', 0.55]] as const) k.put(id, a, c, { s, face: a * 40, tint: SLATE, keep: 0.4, round: true, y: -0.2 });
  k.chest(-2.2, 3.6);
  scree(k, 9, 3.5, 13, { tint: SLATE });
  k.put('sc_sledge', 6.2, 1.8, { face: 210, s: 1 });
  k.mist(-2, 0, 9, { colour: [0.75, 0.84, 0.86], alpha: 0.16, drift: 1.1, rate: 4 });
  k.moon(3, 0, 8, 1.5);
  k.fx(-3.6, 0.4, 1, 8);
}

/** Two walls of the Old Ones' carving meeting under a broken vault: band over band of the city's years, and at the end the one done in haste, with a lamp left burning to read it by. */
export function sculpturedHall(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9.6;
  k.ground = paving('elder', SLATE, { gain: 1.05, reach: 3 });
  row([-6, 3.4], [-6, -3.4], 2, (a, c) => k.put('sc_frieze', a, c, { s: 1.08 }));
  row([-2.6, 7.2], [4.4, 7.2], 2, (a, c) => k.put('sc_frieze', a, c, { face: 270, s: 1.08 }));
  k.put('sc_frieze', -2.6, -7.2, { face: 90, s: 1.08, v: 1 });
  for (const [a, c] of [[-6.1, 7.2], [-6.1, -7.2], [0.9, 7.6]] as const) k.put('px_prism', a, c, { s: 0.92, tint: SLATE, keep: 0.4 });
  k.put('pd_pillar_broken', 2.4, -7, { s: 1.1, tint: SLATE, keep: 0.3 });
  k.put('pd_pillar_fallen', 5.6, -5.4, { s: 1.05, face: 30, tint: SLATE, keep: 0.3 });
  k.put('px_star', -3.6, 0, { s: 0.42, tint: ICE, keep: 0.4, glow: 'green' });
  k.put('ec_cone', 3.6, 3.8, { s: 0.62 });
  const table = k.put('ec_table', -0.4, -2.6, { s: 0.92 });
  standOn(k, table, 'lb_sheets', -0.4, -2.6, { y: -0.025, walk: true, s: 1.2 });
  k.put('swp_lantern', -1.4, -5.6, { lit: 'lamp', flame: 1 });
  k.put('swp_lantern', -4, 4.8, { lit: 'lamp', flame: 1 });
  k.put('sc_sledge', 6.4, 1.6, { face: 40 });
  k.put('px_shard', 7.6, 7.2, { s: 0.7, tint: ICE, keep: 0.4 });
  k.put('px_shard', 8.4, -3.4, { s: 0.6, tint: ICE, keep: 0.4, face: 60 });
  k.chest(-3.4, -4.4);
  k.post(1.4, 0.8);
  k.strew(8, 2, 9, (a, c, i) => k.put(i % 2 ? 'tp_rubble_1' : 'tp_rubble_2', a, c, { face: k.rng() * 360, tint: SLATE, keep: 0.3, walk: true }));
  k.moon(0, 0, 7, 1.4);
  k.mist(0, 0, 8, { colour: [0.7, 0.78, 0.9], alpha: 0.1 });
}

/** The mouth of the bore, glazed and ribbed where it has been squeezed through, the slime running out over the ice, and two penguins' worth of bones without a head. */
export function shoggothTunnel(k: SceneKit): void {
  k.radius = 15;
  k.paved = 10;
  k.ground = { ...paving('basalt', [0.27, 0.3, 0.34], { gain: 1, reach: 5 }), bands: [{ r0: 0, r1: 0.4, k: 0.72 }] };
  k.put('sc_bore', -4.8, 0, { s: 1.06 });
  k.glow(-6, 0, 'green', 2.2, 2);
  for (const [a, c, s] of [[1.4, 1.4, 1.7], [4.2, -1, 1.3], [6.6, 0.8, 0.9]] as const) k.put('lb_ooze', a, c, { s, face: a * 40, walk: true, glow: 'green' });
  for (const [a, c, id, s] of [[-3.2, 8, 'rocks_tall', 1.3], [-3, -8.2, 'rocks_tall', 1.35], [2.8, 8.8, 'px_shard', 0.8], [3.4, -8.4, 'px_shard', 0.92], [-9.6, 7.6, 'rock_tall', 1.5], [-9.8, -7.4, 'rock_tall', 1.5]] as const) k.put(id, a, c, { s, face: a * 33, tint: SLATE, keep: 0.3, round: true, y: -0.2 });
  k.put('sc_sledge', 5.6, 4.6, { face: 240 });
  k.put('ec_body', 1.8, -4.6, { s: 1.05, face: 200 });
  k.put('ec_body', 7.6, -4, { s: 0.95, face: 100 });
  k.put('swp_lantern', 4.6, 3.4, { lit: 'lamp', flame: 0.7 });
  k.chest(-0.6, 3.6);
  for (const [a, c] of [[2.8, 0.2], [6.2, 2.4], [5.4, -2.6]] as const) k.post(a, c);
  gnawed(k, 6, 2.5, 9);
  scree(k, 6, 7, 13, { tint: SLATE });
  k.mist(-1, 0, 5, { colour: [0.46, 0.6, 0.55], alpha: 0.18, rate: 4 });
  k.moon(4, 0, 7.5, 1.1);
}

/** A lip of rock with a field-glass on it, trained on the gap: a cairn, a dropped goggle-strap and glove by it, and the light of the pass coming up from below. */
export function danforthsVista(k: SceneKit): void {
  k.radius = 12;
  k.paved = 8;
  k.ground = paving('snow', SNOW, { gain: 0.95, reach: 6 });
  k.mound(3, 1.3, 4.2, [-3, 0]);
  k.put('sc_field_glass', -3.4, 0, { y: 1.28, face: 180 });
  k.put('swp_lantern', -2.6, 1.2, { y: 1.26, lit: 'lamp', flame: 0.85 });
  k.put('px_cairn', 1.6, -3.6, { s: 0.95, tint: SLATE, keep: 0.5 });
  k.put('ms_pole', 1.6, -3.6, { y: 1.1, s: 0.72, walk: true });
  k.put('sc_peak', -8.8, 6.4, { s: 0.55, face: 330 });
  k.put('sc_peak', -8.8, -6.4, { s: 0.6, face: 30 });
  k.glow(-7.6, 0, 'green', 1.2, 1.7);
  k.glow(-9.4, 0, 'purple', 3.4, 1.2);
  k.put('sc_sledge', 3.8, 3.6, { face: 230, s: 1.05 });
  k.put('fh_crate', 4.8, 4.8, { s: 1.4, face: 30 });
  k.put('bedroll', 2.6, 4.6, { face: 60, walk: true });
  k.put('wa_sen_embers', 3.8, 1.2, { s: 0.85 });
  k.put('sc_prints', 1.2, 0, { v: 1, face: 2, s: 0.8 });
  for (const [a, c, s] of [[-1.4, 6, 0.7], [-1.6, -6, 0.75], [6.8, -5.6, 0.5]] as const) k.put('rock_tall', a, c, { s, face: a * 50, round: true, tint: SLATE, keep: 0.4, y: -0.2 });
  k.chest(-0.2, 2.7);
  scree(k, 6, 5, 11, { tint: SLATE });
  k.mist(-8, 0, 6, { colour: [0.6, 0.8, 0.8], alpha: 0.2, rate: 4, y: [0, 2.4] });
  k.motes(-7.5, 0, 4, HUES.green, { rate: 4 });
  k.moon(1, 0, 7, 1.3);
}
