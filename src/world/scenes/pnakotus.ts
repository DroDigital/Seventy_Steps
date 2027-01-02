/**
 * The scenes of the Great Sandy Desert's secrets (data/poisBeyond.ts): the Yithians' archive, the trapdoor, the Nameless City's low doors,
 * its crawlways and its dead, and the pit the polyps come up by. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { gnawed, HUES, paving, row, scree } from './common';

const SAND: Vec3 = [0.66, 0.56, 0.42];
const BASALT: Vec3 = [0.34, 0.33, 0.37];
const OCHRE: Vec3 = [0.6, 0.47, 0.33];

/** Shelves twice a man's height closing three sides of a paved court, the cylinders asleep on them but for a few, and one taken down onto the reading-stone and left open. */
export function cylinderArchive(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9.2;
  k.ground = paving('octa', BASALT, { gain: 1.15, reach: 4 });
  row([-5.8, 5.2], [-5.8, -5.2], 3, (a, c) => k.put('sc_cylinder_shelf', a, c, { s: 1.08, glow: 'purple' }));
  row([-3, 7.4], [3.4, 7.4], 2, (a, c) => k.put('sc_cylinder_shelf', a, c, { face: 270, s: 1.08, glow: 'purple' }));
  k.put('sc_cylinder_shelf', -3, -7.4, { face: 90, s: 1.08, glow: 'purple' });
  k.put('sc_cylinder_shelf', 3, -8.2, { face: 66, s: 0.98, glow: 'purple', y: -0.35 });
  for (const [a, c] of [[-6, 8], [-6, -8]] as const) k.put('px_prism', a, c, { s: 1, tint: BASALT, keep: 0.3 });
  k.put('px_prism', 6.8, 8, { s: 0.72, tint: BASALT, keep: 0.3 });
  k.put('ar_lectern', -1.6, 0, { s: 1.05, face: 180 });
  k.put('yad_tablets', 1.2, 3.8, { face: 200, s: 0.9, glow: 'purple' });
  k.put('sc_brain', 0.4, -3.4, { v: 1 });
  k.put('sc_dream_lamp', -3.8, 2.6, { glow: 'purple', s: 0.8 });
  k.put('sc_dream_lamp', -3.8, -2.6, { glow: 'purple', s: 0.8 });
  k.put('sc_dream_lamp', 5.4, -3.2, { glow: 'purple', s: 0.8 });
  k.put('lb_sheets', -0.4, 0.8, { y: -0.025, walk: true, face: 40, s: 1.4 });
  k.put('pd_pillar_fallen', 6.4, 3.4, { s: 1, face: 60, tint: BASALT, keep: 0.3 });
  k.chest(-3.8, 0);
  for (const [a, c] of [[1.6, 1], [3.4, -4.6], [3.4, 4.4]] as const) k.post(a, c);
  k.strew(7, 2, 9, (a, c, i) => k.put(i % 2 ? 'tp_rubble_1' : 'tp_rubble_2', a, c, { face: k.rng() * 360, tint: BASALT, keep: 0.3, walk: true }));
  k.moon(1, 0, 7, 1.2);
}

/** The basalt trap in its curb of octagons, one leaf of it raised a hand on its rusted chain, and a warmth and a colour coming up through the gap. */
export function basaltTrapdoor(k: SceneKit): void {
  k.radius = 14;
  k.paved = 9.4;
  k.ground = { ...paving('octa', BASALT, { gain: 1.05, reach: 5 }), bands: [{ r0: 0, r1: 0.42, k: 0.8 }] };
  k.put('sc_trap', 0, 0, { s: 1.25, glow: 'purple' });
  k.glow(0.6, 0, 'purple', 0.9, 1.9);
  k.ring(7, 6.2, (a, c, _deg, i) => (i === 0 ? undefined : k.put(i % 3 === 1 ? 'px_prism' : i % 3 === 2 ? 'pd_pillar_broken' : 'ec_slab', a, c, { face: i * 51 + 180, s: i % 3 === 1 ? 0.85 : i % 3 === 2 ? 1.2 : 1.7, tint: BASALT, keep: 0.3 })));
  k.put('pd_pillar_fallen', 4.4, 5.6, { face: 40, s: 1.15, tint: BASALT, keep: 0.3 });
  k.put('px_derrick', -9.6, 4.6, { s: 0.72, face: 320, tint: OCHRE, keep: 0.6 }); // the party that dug where the dream had said
  k.put('ms_barrel', 3.6, -7.4, { s: 0.92 });
  k.put('fh_crate', 4.6, -7.9, { s: 1.4, face: 20 });
  k.put('shovel_dirt', 5.4, -5.2, { face: 110 });
  k.put('sc_dream_lamp', 3.9, -4, { glow: 'purple', s: 0.8 });
  k.put('px_dune', -10.4, -7.6, { s: 0.6, face: 30, tint: SAND, keep: 0.3, walk: true, y: -0.5 });
  k.chest(-4.4, 0.4);
  scree(k, 7, 5, 12, { tint: BASALT });
  k.motes(0.4, 0, 2.4, HUES.purple, { rate: 7, rise: 0.6 });
  k.moon(4, 1, 7, 1.1);
  k.fx(0.4, 0, 0.3, 5);
}

/** A cliff of dressed ochre with its row of doors no higher than a man's thigh, the crawling kings carved over them, and mummies propped at the sills. */
export function lowDoors(k: SceneKit): void {
  k.radius = 13;
  k.paved = 9;
  k.ground = paving('sand', SAND, { gain: 1.05, reach: 6 });
  k.mound([[-7.4, 9.4], [-7.4, -9.4], [-10.4, -7.6], [-11, 0], [-10.4, 7.6]], 3.1, 2);
  row([-4.6, 6.8], [-4.6, -6.8], 3, (a, c, i) => k.put('sc_low_doors', a - (i === 1 ? 0.3 : 0), c, { face: i === 0 ? 346 : i === 2 ? 14 : 0, s: 1.05 }));
  k.glow(-3.4, 0, 'green', 0.6, 1);
  for (const [a, c, face] of [[-2, 3.3, 20], [-2, -3.4, 340], [0.4, 7.2, 300]] as const) k.put('sc_mummy', a, c, { face, s: 1.05 });
  k.put('ar_block', 1.6, -4.8, { face: 40, s: 0.95, tint: OCHRE, keep: 0.4 });
  const altar = k.put('sh_altar', 1.8, 4.4, { face: 60, s: 0.62, tint: OCHRE, keep: 0.4 });
  standOn(k, altar, 'bowl', 1.8, 4.4, { top: 0.744, walk: true, s: 1.1 });
  for (const c of [-1.8, 1.8]) k.put('wa_cur_brazier', 0.4, c, { s: 0.92 });
  k.put('px_serpent', 7.4, 7.8, { s: 0.5, face: 140, tint: OCHRE, keep: 0.3 });
  k.put('tr_pillar', 6.4, -6.2, { s: 1.1, tint: OCHRE, keep: 0.4 });
  k.put('tr_pillar_vb', 4, -8.2, { s: 1.1, tint: OCHRE, keep: 0.4, face: 20 });
  k.put('px_dune', 3.4, 10.4, { s: 0.45, face: 100, tint: SAND, keep: 0.3, walk: true, y: -0.4 });
  k.chest(-1.8, 0);
  for (const [a, c] of [[2.6, 1], [2.8, -1.6], [4.6, 3.6], [4.6, -3.4], [-0.6, 5.4], [-0.6, -5.6], [7.2, 0.8]] as const) k.post(a, c);
  gnawed(k, 7, 2, 10, SAND);
  scree(k, 5, 5, 11, { tint: OCHRE });
  k.moon(3, 0, 7, 1.3);
}

/** What is met at the turnings of the crawlways: a lamp still burning, a mummy sat against the wall, jars of old spice, a frieze of the ones who crawled. */
export function crawlways(k: SceneKit): void {
  const [m, n] = [3, 6];
  const at = (i: number, j: number, da = 0, dc = 0): [number, number] => [k.cell(i, j)[0] + da, k.cell(i, j)[1] + dc];
  k.put('sc_dream_lamp', ...at(m, m, 1.2, 1.2), { glow: 'green', s: 0.8 });
  k.put('sc_mummy', ...at(m, m, -1.3, 1.3), { face: 210 });
  for (const [i, j] of [[0, 0], [n, 0], [0, n], [n, n], [1, m], [5, m], [m, 5], [m, 1]] as const) {
    const s = (i * 3 + j * 5) % 4;
    if (s === 0) k.put('sc_mummy', ...at(i, j, 1.3, 1.3), { face: i * 60 });
    else if (s === 1) k.put('tp_vase_3', ...at(i, j, 1.3, -1.3), { s: 0.9, tint: OCHRE, keep: 0.6 });
    else if (s === 2) k.put('wa_cur_brazier', ...at(i, j, -1.3, -1.3), { s: 0.75 });
    else k.put('bn_pile_skull', ...at(i, j, 1.2, 1.2), { s: 0.8, tint: SAND, keep: 0.7 });
  }
  for (const [i, j] of [[2, 2], [4, 4], [2, 5], [5, 1], [1, 1]] as const) k.put('sc_bone_drift', ...at(i, j, 0.9, -0.9), { s: 0.8, face: i * 70 });
  for (const [i, j] of [[4, 2], [1, 5], [5, 5]] as const) k.put('sc_candles', ...at(i, j, 1.4, 1.4), {});
  k.mist(...at(m, m), 9, { colour: [0.66, 0.6, 0.46], alpha: 0.1 });
}

/** The embalmed sat in rows, tier over tier, every wrapped face to the sunset, with an avenue left down the middle of them and an offering-table at its head. */
export function mummiesRest(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.6;
  k.ground = paving('sand', SAND, { gain: 1.08, reach: 6 });
  for (let r = 0; r < 4; r++) for (const c of [-6.4, -4.7, -3, 3, 4.7, 6.4]) {
    const a = 3.4 - r * 2.7;
    if (r === 0 && Math.abs(c) > 6) continue;
    k.put('sc_mummy', a + ((Math.abs(c * 10) % 3) - 1) * 0.15, c + (r % 2) * 0.35 * Math.sign(c), { face: k.rng() * 16 - 8, s: 1 + k.rng() * 0.14, y: r * 0.02 });
  }
  row([-8.6, 5.4], [-8.6, -5.4], 5, (a, c, i) => k.put(i === 3 ? 'tr_pillar_vb' : 'tr_pillar', a, c, { s: 1.35, tint: OCHRE, keep: 0.4, face: i * 90 }));
  k.put('hut_sarc', -7, 0, { s: 1.12, face: 0, tint: OCHRE });
  k.put('px_serpent', -10.6, 0, { s: 0.62, tint: OCHRE, keep: 0.3, face: 0 });
  for (const c of [-1.7, 1.7]) {
    k.put('wa_cur_brazier', -5.4, c, { s: 1.02 });
    k.put('wa_cur_brazier', 5.6, c * 1.5, { s: 1.02 });
    k.put('tp_vase_3', -6.8, c * 1.6, { s: 1, tint: OCHRE, keep: 0.6 });
  }
  k.put('tr_statue_b', 8.4, 4.4, { s: 1.4, tint: OCHRE, keep: 0.4, face: 200 });
  k.put('tr_pillar_b', 8.4, -4.4, { s: 1.4, tint: OCHRE, keep: 0.4 });
  k.chest(-5, 0);
  for (const [a, c] of [[1.8, 0], [-2, 0], [5.8, 0], [7.4, 2], [7.4, -2.4], [-0.2, 8.6]] as const) k.post(a, c);
  gnawed(k, 5, 7, 11, SAND);
  k.moon(1, 0, 7.5, 1.6);
}

/** A round pit with the sand running round and into it, windowless basalt cones about its lip, and a green breath standing up out of the middle. */
export function polypPit(k: SceneKit): void {
  k.radius = 14;
  k.paved = 11.6;
  k.ground = { ...paving('sand', [0.56, 0.5, 0.42], { gain: 1.05, reach: 6 }), spokes: { n: 6, width: 9, k: 0.78, r0: 0.18, r1: 1, twist: 150 } };
  k.mound(4.4, -0.8, 2.6);
  k.pool(3.1, { depth: 3.6, under: 2.6, bank: 0.7, tint: [0.012, 0.02, 0.016], foam: [0.1, 0.24, 0.16], glow: 0.12 });
  k.ring(11, 3.9, (a, c, deg, i) => k.put('nt_stone_flat', a, c, { face: deg + 90, y: -0.1, s: 0.9, tint: BASALT, keep: 0.3, walk: true, stretch: [1, 1 + (i % 3) * 0.3, 1] }));
  k.glow(0, 0, 'green', -0.6, 1.7);
  k.ring(5, 8.4, (a, c, deg, i) => k.put('ec_cone', a, c, { s: 0.92 + (i % 3) * 0.24, face: deg, tint: BASALT, keep: 0.4 }), { arc: [62, 298] });
  k.put('sc_monolith', -11, 0, { s: 1.15, tint: BASALT, keep: 0.3 });
  k.put('pd_pillar_fallen', 6.2, 6.4, { s: 1.1, face: 130, tint: BASALT, keep: 0.3 });
  k.put('sc_prints', 6.6, -3.8, { v: 0, face: 30, s: 1.1, tint: SAND });
  k.put('bn_ribcage', 5.2, -6.2, { s: 1.8, face: 40, walk: true });
  k.chest(-6, 1.6);
  for (const [a, c] of [[7, 1], [1.4, 6.6], [1, -6.8]] as const) k.post(a, c);
  scree(k, 6, 6.4, 12, { tint: BASALT });
  k.mist(0, 0, 4.4, { colour: [0.5, 0.6, 0.46], rate: 5, alpha: 0.2, y: [-1.6, 0.8] });
  k.motes(0, 0, 4, [0.8, 0.72, 0.5], { rate: 10, rise: 0.4, drift: 1.2, glow: false });
  k.moon(6, 0, 7.5, 1.1);
  k.fx(0, 0, -1.8, 6);
}
