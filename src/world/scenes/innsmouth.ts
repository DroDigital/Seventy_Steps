/**
 * The scenes of Innsmouth's secrets (data/poisWaking.ts): the landing off Devil Reef, the hotel's porch, the Order's doorstep, the refinery's
 * yard, and the slip where Zadok told it. Those before a building stand on the street as it lies, clear of its door (which is behind
 * them) and of the way to it; those on the strand have the sea behind them. `a` runs out of a scene's front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { candles, HUES, row } from './common';

const WET: Vec3 = [0.2, 0.23, 0.24];
const WEED: Vec3 = [0.25, 0.32, 0.25];
const TARRED: Vec3 = [0.26, 0.23, 0.2];

/** Black rock standing out of the swell with green lights on it, and on the strand the altar, the nets, and what was brought up to be given. */
export function devilReef(k: SceneKit): void {
  k.land = true;
  k.radius = 14;
  const rock = { tint: WET, keep: 0.15, round: true };
  for (const [a, c, id, s] of [[-13, -7, 'rocks_sand_a', 1.05], [-15.5, 0.5, 'rocks_sand_b', 1.25], [-13.5, 8, 'rocks_sand_a', 1.15], [-18.5, -4.5, 'px_fang_big', 1.1], [-19, 6, 'rocks_sand_b', 1.45], [-16.8, 12.6, 'px_fang', 1.9]] as const) k.put(id, a, c, { ...rock, s, face: a * 37 });
  for (const [a, c, y] of [[-13.4, -6.4, 3.9], [-15.4, 1, 4.4], [-13.4, 7.4, 4]] as const) k.put('sc_light', a, c, { y, v: 1, glow: 'green', flame: 2.4 });
  k.put('ms_platform', -7.6, 1.2, { s: 0.75, tint: TARRED, keep: 0.6, stretch: [1, 0.5, 1], walk: true, y: -0.5 });
  const altar = k.put('sh_altar', 1.2, 0, { s: 0.8, tint: WET, keep: 0.25 });
  k.put('idol', -1.5, 0, { size: [0.95, 0.95, 2.5], tint: WET, glow: 'green' });
  k.put('sc_rite_cloth', 3.5, 0, { glow: 'green' });
  standOn(k, altar, 'fish', 1, 0.8, { top: 0.95, walk: true });
  standOn(k, altar, 'fish', 1.3, -0.7, { top: 0.96, walk: true, face: 70 });
  for (const c of [-3.4, 3.4]) k.put('px_brazier', 1.6, c, { lit: 'torch', hue: 'sickly', flame: 0.9, round: true });
  k.put('sc_net_rack', 3.8, 7.6, { face: 215 });
  k.put('sc_net_rack', -1.6, 9.4, { face: 250, s: 0.9 });
  k.put('rowboat', -2.4, -6.8, { face: 160, tint: TARRED, keep: 0.6 });
  k.put('ms_barrel', 6.2, 6, {});
  k.put('fh_crate', 5.6, 8.8, { s: 1.5, face: 20 });
  for (const [a, c] of [[4.6, -5.4], [6.4, -3.4], [-4.4, 4.6]] as const) k.put('px_bollard', a, c, { tint: WET, keep: 0.4 });
  for (const [a, c, s] of [[4.4, -8.4, 1.1], [-2.8, 5.6, 0.8], [7.8, 1.9, 0.7]] as const) k.put('st_rock_5', a, c, { ...rock, s });
  k.put('sc_prints', 6.6, -0.6, { v: 1, face: 178, s: 0.8, tint: WET });
  k.put('sc_bone_drift', -0.2, -2.6, { face: 40 });
  k.mist(-6, 0, 10);
  k.motes(-12, 0, 6, HUES.green, { rate: 5 });
  k.fx(-11, 0, 0, 8);
  k.chest(0.6, 5.2);
  for (const [a, c] of [[4.8, 2.4], [5.6, -1.4], [2.6, -5], [1.4, 7.6], [7.4, 4], [8.2, -5.6]] as const) k.post(a, c);
}

/** The porch of an hotel nobody stops at: its board, a settle, a lamp that shows the wrong colour, wet trunks nobody came back for, and the damp prints that go in. */
export function gilmanHouse(k: SceneKit): void {
  k.land = true;
  k.radius = 9;
  k.put('signpost', 4.4, 3.4, { s: 1.1, face: 12 });
  k.put('sc_dream_lamp', 1.4, 3, { glow: 'green', s: 0.85 });
  k.put('bench', 0.9, -4.4, { face: 0 });
  const trunk = k.put('fh_trunk', 1.2, 4.7, { s: 1.35, face: 14 });
  k.put('fh_crate', 0.9, 5.9, { s: 1.4, face: 40 });
  standOn(k, trunk, 'fh_trunk', 1.2, 4.7, { y: -0.02, s: 1.1, face: 24 });
  k.put('ms_barrel', 1, -6.2, { s: 0.95 });
  k.put('ms_barrel', 1.9, -6.9, { s: 0.85, tint: WEED, keep: 0.6 });
  k.put('sc_net_rack', 3.6, -5.9, { face: 330, s: 0.8 }); // (clear of the next house's wall)
  k.put('fish', 3.4, 2.7, { walk: true, face: 80 });
  k.put('sc_prints', 4.2, 0.3, { v: 1, face: 4, s: 0.9 });
  k.put('lb_ooze', 2.4, -1.9, { walk: true, s: 0.8, glow: 'green' });
  k.put('sc_bill_board', 5.7, -3.9, { face: 338, s: 0.85 });
  k.put('lantern', 0.9, -3.4, { lit: 'lamp', flame: 0.7, walk: true });
  k.mist(2, 0, 5);
  for (const [a, c] of [[3.6, 5], [2.6, -3.4], [5.8, 1.6], [6.6, -2], [1.6, 1.6], [7.2, 4.4], [4, -1.6]] as const) k.post(a, c);
  k.chest(2.6, 0.2);
}

/** The Order's step: two pillars green to the height of a tide, the braziers that burn wrong, a tiara under glass, and the banner of the Esoteric Order. */
export function dagonHall(k: SceneKit): void {
  k.land = true;
  k.radius = 10;
  for (const c of [-3.4, 3.4]) {
    k.put('kf_column', 1, c, { s: 1.05, tint: WEED, keep: 0.4, round: true });
    k.put('sc_dream_lamp', 3.8, c * 1.35, { glow: 'green', s: 0.92 });
    k.put('banner', 0.9, c * 1.75, { s: 0.72, glow: 'green', tint: [0.2, 0.3, 0.27] });
  }
  k.put('idol', 5.8, 6.4, { size: [1, 1, 2.6], tint: WET, glow: 'green', face: 330 });
  k.put('sc_runnel', 5.4, -5.8, { face: 60, glow: 'green', tint: WET });
  k.put('sc_bokrug', 0.8, -7.6, { s: 0.85, glow: 'green', face: 20 });
  k.put('hexped', 0.9, 7.8, { s: 0.7, tint: WET, face: 340 });
  k.put('sc_counter', 7, -0.1, { v: 1, s: 0.75, face: 0, walk: true, y: 0.02 });
  candles(k, 7, -0.1, 1.35, 5, { hue: 'sickly', black: true });
  k.put('sc_prints', 3.6, 0.1, { v: 1, s: 0.9 });
  k.put('fish', 2.6, 1.8, { walk: true, face: 40 });
  k.mist(3, 0, 6);
  k.fx(1.2, 0, 0.4, 6);
  k.chest(1.6, 1.9);
  for (const [a, c] of [[4.6, 1.8], [4.4, -2], [2.8, -4.9], [2.8, 5.6], [8.4, 3], [8.4, -3.2]] as const) k.post(a, c);
}

/** The refinery's yard: a counter of bars and a tiara under a lamp, crates of the strange gold broken open, a boiler still stoked, and the scales. */
export function marshRefinery(k: SceneKit): void {
  k.land = true;
  k.radius = 12;
  const counter = k.put('sc_counter', 2.2, 3.6, { v: 1, face: 0 });
  standOn(k, counter, 'lantern', 1.98, 3.72, { top: 0.923, lit: 'lamp', walk: true }); // (between the bars and the weights)
  k.put('sc_gold_heap', 1.6, 6.4, { s: 0.95 });
  k.put('mun_boiler', 0.9, -6.4, { face: 10, s: 1.15 });
  k.put('mun_coal', 2.4, -7.8, { s: 1.1, face: 20 });
  k.smoke(0.9, -6.4, 3.9, { rate: 2.6 });
  k.put('kf_barrels', 5, 7.4, { face: 320, s: 1.15 });
  k.put('kf_pulley', 4, -4.9, { face: 90, s: 1.3 });
  const crate = k.put('fh_crate', 4.4, 5.4, { s: 1.6, face: 16 });
  k.put('fh_crate', 5.5, 4.9, { s: 1.4, face: 50 });
  standOn(k, crate, 'fh_crate', 4.5, 5.3, { s: 1.2, face: 70 });
  k.put('lb_gold_chest', 6, -5.8, { face: 330, s: 1.15 });
  k.put('cart', 8.4, 4.6, { face: 105 });
  k.put('sc_hooks', 1.2, -3.6, { y: 0 });
  k.put('ms_pallet', 6.6, -3, { walk: true, face: 14 });
  k.put('sc_counter', 6.2, -8.2, { v: 0, face: 300, s: 0.95 });
  k.put('lightpost', 8.2, -4.6, { lit: 'lamp', face: 120, s: 0.95 });
  k.put('sc_prints', 5, 0.2, { v: 1, face: 6, s: 0.85 });
  k.chest(6.2, 3.4); // (by the crates, ready for the cart: not before whoever keeps the counter)
  k.flask(3.4, -3.3);
  k.keep(7.2, -1.4);
  for (const [a, c] of [[5, 1.9], [5, -1.4], [3.6, -6.2], [7.4, 1.2]] as const) k.post(a, c);
  k.strew(5, 2, 8, (a, c, i) => k.put(i % 2 ? 'rh_plank' : 'sc_boards', a, c, { face: k.rng() * 360, walk: true }));
}

/** A slip gone to weed, the dory on it, an upended keg and a bottle where two men sat, and a green shine under the tide. */
export function zadoksSlip(k: SceneKit): void {
  k.land = true;
  k.radius = 14;
  const slip = k.put('sc_slipway', -4.2, 0.6, { face: 180, s: 1.15 });
  standOn(k, slip, 'rowboat', -4.6, 0.65, { top: 0.3, face: 90, tint: TARRED, keep: 0.6 }); // (where the slip lies level: higher up the strand falls away under a boat's length)
  const keg = k.put('ms_barrel', 3, -3.4, { s: 0.85 });
  k.put('fh_crate', 4.1, -4.4, { s: 1.2, face: 30 });
  k.put('nt_stump', 2.2, -5, { s: 0.7 });
  standOn(k, keg, 'ph_bottle', 3, -3.4, { walk: true, s: 0.7 });
  k.put('swp_lantern', 3.9, -2.6, { lit: 'lamp', flame: 0.8 });
  k.put('sc_net_rack', 4.6, 5.4, { face: 210 });
  k.put('sc_net_rack', 0.4, 7.4, { face: 255, s: 0.92 });
  k.put('px_anchor', 2, 3.8, { s: 0.75, face: 40, y: -0.2 });
  row([-6.4, -4.4], [-13, -5.4], 5, (a, c, i) => k.put('ms_pole', a, c, { s: 1.15 + (i % 2) * 0.25, tint: WET, keep: 0.4, face: i * 40, stretch: [1.6, 1, 1.6], round: true }));
  row([-6.8, 5.4], [-12.6, 6.4], 4, (a, c, i) => k.put('ms_pole', a, c, { s: 1.35 - (i % 2) * 0.35, tint: WET, keep: 0.4, face: i * 40, stretch: [1.6, 1, 1.6], round: true }));
  for (const [a, c, id, s] of [[-9.5, -10.5, 'rocks_sand_b', 0.8], [-10.5, 12, 'rocks_sand_a', 0.75], [6.4, 9.4, 'st_rock_5', 1.1]] as const) k.put(id, a, c, { s, tint: WET, keep: 0.25, round: true, face: a * 21 });
  k.put('ms_shack', 9, -9.4, { face: 330, s: 0.72 });
  k.put('fish', 1.4, 2.2, { walk: true, face: 20 });
  k.put('sc_prints', -1.4, -3, { v: 1, face: 6, s: 0.85, tint: WET });
  k.glow(-8.5, 0.8, 'green', 0.9, 1.2);
  k.mist(-6, 0, 9);
  k.fx(-9, 0.6, 0, 8);
  k.chest(1.2, 5.2);
}
