/**
 * The scenes of the university's two secrets (data/poisWaking.ts): the potter's field where someone has been digging, and the shell of the
 * laboratory that burned. `a` runs out of a scene's front, `c` to its left, in metres. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import { paving, row } from '../monuments/common';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';

const LOAM: Vec3 = [0.34, 0.28, 0.23];
const ASH: Vec3 = [0.3, 0.29, 0.29];
const GREEN: Vec3 = [0.42, 1, 0.5];

/** Rows of the nameless under plank crosses, three of them opened by lantern light, and the cart that waits for what lay below. */
export function pottersField(k: SceneKit): void {
  k.radius = 14;
  k.paved = 12;
  k.ground = paving('dirt', LOAM, { gain: 1.15, reach: 5 });
  const opened = new Set(['0:1', '1:3', '2:0']);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
    const [a, c] = [5.4 - r * 3.9, -7.6 + i * 3.6 + (r % 2) * 0.7];
    if (Math.abs(c) < 1 && r === 0) continue;
    if (Math.hypot(a, c) > 12.4) continue;
    if (opened.has(`${r}:${i}`)) {
      k.put('hnd_grave', a, c, { face: k.rng() * 14 - 7, keep: 0.8 });
      k.put('cross_wood', a - 2.2, c + 0.7, { face: 40, y: -0.5, keep: 0.8 });
      k.put('swp_lantern', a + 1, c - 1.9, { lit: 'lamp', flame: 0.6 });
      continue;
    }
    k.put('gy_grave', a, c, { face: k.rng() * 10 - 5, stretch: [1, 1.6, 1], walk: true, tint: LOAM });
    k.put(k.rng() < 0.75 ? 'cross_wood' : 'gy_stone_4', a - 1.35, c, { face: k.rng() * 30 - 15, s: 0.75 + k.rng() * 0.2, keep: 0.7 });
  }
  k.put('gt_dead_5', -9.2, 7.6, { s: 0.95, round: true, face: 200 });
  const cart = k.put('cart', 7.2, 6.2, { face: 118, keep: 0.75, s: 1.1 }); // (2026-12-31: a sound one, its bed level: on the wreck tipped over on its wheel what lay under the sheet hung in the air)
  standOn(k, cart, 'sc_shroud', 7.01, 6.55, { top: 0.814, y: -0.02, face: 28 });
  k.put('shovel_dirt', 4.2, -8.4, { face: 60 });
  k.put('coffin', -1.6, -9.9, { face: 66, keep: 0.8 });
  k.put('gy_coffin_lid', 0.7, -10.2, { face: 20, y: 0.04, walk: true });
  k.put('ms_leanto', -10.4, -4.6, { s: 0.55, face: 8, keep: 0.7 });
  k.put('fh_crate', -7.6, -6.9, { s: 1.3, face: 20 });
  k.put('lightpost', 9.6, -3.2, { face: 150, lit: 'lamp', s: 0.9 });
  k.ring(9, 13.2, (a, c, deg, i) => i !== 4 && k.put(i % 3 === 1 ? 'iron_fence_broken' : 'iron_fence', a, c, { face: deg + 180, keep: 0.8, stretch: [1.35, 0.8, 1] }), { arc: [70, 290] });
  k.chest(-4.9, -4.9);
  for (const [a, c] of [[4.2, 1.6], [-4.4, 1.4], [-7, -2.4], [2.6, -6.2]] as const) k.post(a, c);
  k.strew(5, 3, 12, (a, c) => k.put('sc_boards', a, c, { face: k.rng() * 360, walk: true }));
  k.mist(0, 0, 10);
}

/** Two walls and a stack left standing over the benches: the straps, the still and the phials, and what glows in the ash. */
export function burnedLaboratory(k: SceneKit): void {
  k.radius = 10;
  k.paved = 8.4;
  k.ground = paving('dirt', ASH, { gain: 1.05, reach: 5 });
  const char = { tint: [0.16, 0.15, 0.15] as Vec3, keep: 0.45 };
  row([-5.4, 5], [-5.4, -5], 6, (a, c, i) => k.put(i === 1 || i === 4 ? 'fh_wall_win' : i === 3 ? 'fh_wall_thin' : 'fh_wall', a, c, { ...char, height: [2.2, 3.5, 3.2, 1.6, 3.4, 2.6][i]! }));
  row([-4.2, 5.8], [3.6, 5.8], 5, (a, c, i) => i !== 3 && k.put(i === 2 ? 'fh_wall_winl' : 'fh_wall', a, c, { ...char, face: 270, height: [3.5, 3, 2.1, 0, 1.1][i]! }));
  k.put('rn_wall_broken', 3.4, -5.8, { ...char, face: 90 });
  k.put('rn_wall_broken', -3, -6, { ...char, face: 90, s: 1.15 });
  k.put('px_chimney', -5.1, -3.1, { s: 0.75, tint: [0.3, 0.2, 0.17], keep: 0.6 });
  k.put('fh_beam_lean', -3.6, 3.4, { ...char, face: 40, s: 1.4, walk: true });
  k.put('fh_beam_lean', 0.6, 4.6, { ...char, face: 120, s: 1.3, walk: true });
  k.put('fh_beam_drop', -4.4, 0.2, { ...char, face: 8, s: 1.5, walk: true });
  const bed = k.put('lb_iron_bed', -0.4, 0.4, { face: 90, s: 1.25 });
  standOn(k, bed, 'sc_shroud', -0.4, 0.5, { top: 0.535, y: -0.02, face: 0, s: 1.05 });
  k.put('al_still', -3.5, -1.6, { face: 20, s: 1.05 });
  k.put('lb_bottle_table', -3.7, 2.2, { face: 0, glow: 'green' });
  const table = k.put('fh_table', 1.8, 3.2, { ...char, face: 78 });
  standOn(k, table, 'lb_retort', 1.9, 3.5, { face: 60, walk: true });
  standOn(k, table, 'lb_reagent', 1.5, 2.8, { walk: true });
  standOn(k, table, 'lb_microscope', 1.97, 2.84, { walk: true, face: 200 });
  k.put('lb_stand', 1.4, -3.3, { face: 300 });
  k.put('lb_burner', 0.4, -3.8, { lit: 'torch', hue: 'sickly', flame: 0.5, walk: true });
  k.put('mun_boiler', -1.8, -4.8, { face: 40, s: 0.8 });
  k.put('fh_shelf', -5, 1.1, { ...char, face: 0, s: 1.15 });
  k.put('bookpile', -4.2, 1.2, { walk: true });
  k.put('lb_ooze', 0.5, 1.4, { walk: true, glow: 'green', s: 1.4 });
  k.put('pd_debris', 4.6, -3.4, { ...char, face: 30 });
  k.put('rn_bricks', -4.4, -4.9, { tint: [0.4, 0.24, 0.2], face: 70 });
  k.put('rn_bricks', 4.2, 4.6, { tint: [0.4, 0.24, 0.2], face: 10 });
  k.chest(-1.4, 3.6);
  k.flask(2.8, -1.6);
  k.vessel(3.4, 0.7);
  k.strew(9, 2, 8.4, (a, c, i) => k.put(i % 3 === 0 ? 'sc_boards' : i % 3 === 1 ? 'rh_plank' : 'lb_round', a, c, { ...(i % 3 < 2 && char), face: k.rng() * 360, walk: true }));
  k.smoke(-3.6, 3.2, 0.2, { rate: 1.4 });
  k.motes(-0.5, 0.5, 5, GREEN, { rate: 3 });
  k.fx(-0.4, 0.4, 0.4, 6);
}
