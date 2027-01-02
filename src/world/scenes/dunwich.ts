/**
 * The scenes of Dunwich's secrets (data/poisWaking.ts): the altar on Sentinel Hill, the hop yard where nothing grows, Bishop's barn stove
 * outward, old Whateley's one stone, the ridge the whippoorwills wait on, and the circle of Round Mountain. `a` runs out of a scene's
 * front, `c` to its left. Pure: no Three.js.
 */

import type { Vec3 } from '../../data/tuning';
import type { SceneKit } from '../sceneKit';
import { standOn } from '../seats';
import { candles, deadTree, gnawed, HUES, menhir, onMound, paving, row, scree } from './common';

const TURF: Vec3 = [0.34, 0.36, 0.28];
const ASHEN: Vec3 = [0.46, 0.44, 0.43];
const LOAM: Vec3 = [0.33, 0.29, 0.23];
const RED: Vec3 = [0.36, 0.24, 0.2];

/** Seven stones about a table of rock on the crown of the hill, blood in its runnels, the skulls of what was brought, and the earth beneath it bright. */
export function sentinelAltar(k: SceneKit): void {
  k.radius = 15;
  k.paved = 10.5;
  k.ground = { ...paving('grass', TURF, { gain: 0.95, reach: 6 }), bands: [{ r0: 0, r1: 0.4, k: 0.72, tint: LOAM }] };
  k.mound(5.4, 1.3, 6);
  const top = (r: number): number => onMound(r, 5.4, 6, 1.3);
  const altar = k.put('sh_altar', 0, 0, { y: 1.26, s: 1.05, face: 0 });
  k.put('wa_sen_pyre', -4, 0, { y: 1.26, s: 0.9 });
  k.embers(-4, 0, 3.4);
  standOn(k, altar, 'unn_horned', 0.1, -1.1, { top: 1.255, walk: true, s: 0.75 });
  standOn(k, altar, 'bowl', 0.2, 1, { top: 1.245, walk: true, s: 1.2 });
  k.ring(7, 7.6, (a, c, deg, i) => {
    menhir(k, a, c, i, { face: deg + 180, y: top(7.6) - 0.3, s: 0.95 + (i % 3) * 0.12, tint: [0.42, 0.44, 0.42], keep: 0.7 });
    if (i % 2 === 0) k.put('bn_skull_pyramid', a * 0.8, c * 0.8, { y: top(6.1) - 0.05, s: 0.8, face: deg });
  }, { start: 26 });
  k.ring(3, 11.6, (a, c, deg, i) => k.put(i ? 'skull_pole' : 'totem', a, c, { face: deg, s: 1 }), { arc: [40, 100] });
  k.ring(3, 11.6, (a, c, deg, i) => k.put(i === 2 ? 'totem' : 'skull_pole', a, c, { face: deg, s: 1 }), { arc: [260, 320] });
  candles(k, 0, 0, 2.9, 7, { y: 1.28, arc: [60, 300] });
  k.glow(1.6, 0, 'green', 1.9, 1.1);
  for (const c of [-3.3, 3.3]) k.put('px_brazier', 1.2, c, { y: 1.22, lit: 'fire', flame: 0.9, round: true });
  k.put('wa_sen_embers', 10.2, 3.2);
  k.moon(5, 0, 7, 1.2);
  k.chest(-2.6, -3.4);
  for (const [a, c] of [[4.2, 0], [1.6, 4.4], [1.6, -4.8], [8.8, 0.6], [-2.4, 5]] as const) k.post(a, c);
  scree(k, 7, 9.5, 14, { tint: TURF });
  k.fx(0, 0, 1.3, 7);
}

/** Hop poles standing over ash-coloured ground that has cracked: their strings hang empty, and the birds sit along them facing one way. */
export function hopYard(k: SceneKit): void {
  k.radius = 14;
  k.paved = 12.6;
  k.ground = { ...paving('dirt', ASHEN, { gain: 1.25, reach: 5 }), spokes: { n: 7, width: 3, k: 0.6, r0: 0.05, r1: 0.7, twist: 24 } };
  for (const [a, s] of [[-6.6, 0.95], [-2.8, 1], [5.4, 0.9]] as const) for (const side of [1, -1]) k.put('sc_hop_poles', a, side * 6.4, { s, face: side * 3 });
  k.put('sc_hop_poles', -10.2, 0, { s: 0.95, face: 4 });
  // each row along a span of the wires where they run most nearly level, turned as the poles lean there
  k.put('sc_birds', -10.12, 0.2, { y: 4.19, face: 4, s: 0.86 });
  k.put('sc_birds', -2.72, 5, { y: 4.21, face: 9, s: 0.8 });
  k.put('sc_birds', 5.21, -9.7, { y: 3.47, face: -3, s: 0.72 });
  k.mound(1.9, -0.8, 1.5);
  k.ring(9, 2.9, (a, c, deg, i) => k.put('st_rock_1', a, c, { face: deg * 3, s: 0.5 + (i % 3) * 0.14, y: -0.3, tint: ASHEN, keep: 0.2, walk: true }));
  k.glow(0, 0, 'purple', 0.3, 1.2);
  k.mist(0, 0, 2.4, { colour: [0.5, 0.4, 0.6], rate: 3 });
  for (const [a, c, face] of [[2.6, 5.4, 100], [-4.6, -2.8, 20], [3.6, -3.6, 160]] as const) k.put('log', a, c, { face, s: 0.8, tint: ASHEN, keep: 0.4 });
  k.put('ms_barricade', 9.8, 5.6, { face: 24, tint: ASHEN, keep: 0.5 });
  k.put('fh_crate', -5.4, 2.2, { s: 1.3, tint: ASHEN, keep: 0.5, face: 14 });
  k.put('cart', -7.4, -10.4, { tint: ASHEN, keep: 0.5, face: 74 });
  deadTree(k, 9.2, -9.2, 3, { tint: ASHEN, s: 0.95 });
  deadTree(k, -9.6, 9.8, 5, { tint: ASHEN, s: 0.9 });
  k.chest(-4, 2.2);
  k.strew(10, 3, 12, (a, c, i) => k.put(i % 2 ? 'ms_pole' : 'nt_stump', a, c, { ...(i % 2 ? { y: 0.1, stretch: [1, 0.3, 1] as const } : { s: 0.6 }), tint: ASHEN, keep: 0.4, face: k.rng() * 360 }));
  k.moon(1.5, 3, 6.5, 1.5);
  k.fx(0, 0, -0.5, 5);
}

/** The barn at Bishop's with its long wall burst from within: its boards flung in a fan, what is left of the cattle, and the track that goes off through the grass. */
export function bishopFarm(k: SceneKit): void {
  k.radius = 16;
  k.paved = 13;
  k.ground = paving('dirt', LOAM, { gain: 1.1, reach: 6 });
  k.put('wf_barn', -8.3, 1.5, { s: 1.25, face: 0 });
  k.put('hay_bale', -11.8, 6, { face: 8 });
  k.put('hay_bale', -10.4, 6.5, { face: 96, s: 0.9 });
  k.put('bn_ribcage', -8.2, 0.4, { s: 2.6, face: 70, walk: true });
  k.put('sc_boards', -6.4, 3.4, { s: 1.4, face: 100, walk: true, tint: RED, keep: 0.6 });
  row([-2.2, -3.6], [-2.2, 6.2], 5, (a, c, i) => k.put('fh_beam_lean', a + (i % 2) * 0.8, c, { face: 160 + i * 14, s: 1.7, tint: RED, keep: 0.6, walk: true }));
  k.chest(-1.3, -0.6);
  k.flask(-0.4, 5.4);
  for (const [a, c] of [[4.4, 0.6], [1.4, -4.2], [5.4, 4.4], [9.4, 0.8], [0.8, 6.9], [9.6, 7]] as const) k.post(a, c);
  k.strew(15, 1.6, 9, (a, c, i) => k.put(i % 3 === 0 ? 'sc_boards' : 'rh_plank', a, c, { face: Math.atan2(c - 1, a + 6) * 57.3 + 90 + k.rng() * 30, s: 1.2 + k.rng() * 0.6, walk: true, tint: RED, keep: 0.6 }), { at: [-3, 1.4], arc: [-65, 65], way: 0 });
  k.put('sc_prints', 1.6, 1.8, { v: 0, s: 1.35, face: 16 });
  k.put('sc_prints', 8.8, 3.8, { v: 0, s: 1.35, face: 14 });
  k.put('lb_pen', 3.8, -7.4, { face: 100, s: 1.15 });
  const bale = k.put('hay_bale', -2.6, -5.8, { face: 20 });
  k.put('hay_bale', -1.4, -7.6, { face: 74 });
  standOn(k, bale, 'hay_bale', -2.2, -6.7, { y: -0.01, face: 48, s: 0.9 });
  k.put('cart', 7.6, -3.6, { face: 150, y: 0.1 });
  k.put('ms_barrel', -0.6, 8.8, { s: 0.95 });
  k.put('ms_barrel', 0.6, 9.6, { s: 0.9, face: 60 });
  k.put('wk_well', 6.2, 9.4, { s: 0.95, face: 210 });
  k.group(-8.4, -10.2, 34, (put) => {
    put('ms_shack', 0, 0, { s: 0.7 });
    put('fh_crate', 3.8, 1.3, { s: 1.4, face: 12 });
  });
  k.put('px_chimney', -12, -6.4, { s: 0.62, tint: RED, keep: 0.6 });
  row([10.6, -8.6], [13.8, -1.6], 3, (a, c) => k.put('ms_barricade', a, c, { face: 25, tint: LOAM, keep: 0.6 }));
  k.put('bn_ribcage', 1.4, -3.6, { s: 2.2, face: 60, walk: true });
  k.put('bn_ribcage', 4.4, 6, { s: 2, face: 10, walk: true });
  gnawed(k, 7, 3, 12);
  k.put('lightpost', 3.6, -10.6, { lit: 'lamp', face: 90, s: 0.9 });
  k.put('swp_lantern', -2.2, 3.6, { lit: 'lamp', flame: 0.7 });
  k.moon(3, 2, 7.5, 1.5);
}

/** The family's ground on the hill: every stone looks to the church but one, at the head, larger, turned north, with fresh earth and a book's candles before it. */
export function whateleysPlot(k: SceneKit): void {
  k.radius = 14;
  k.paved = 10.5;
  k.ground = paving('grass', [0.34, 0.35, 0.28], { gain: 1, reach: 6 });
  k.mound(2.7, 0.7, 2.6, [-5.6, 0]);
  k.put('hnd_stone', -6.4, 0, { y: 0.62, face: 200, s: 0.95 });
  k.put('gy_grave', -4.5, 0.5, { y: 0.68, stretch: [1.4, 2, 1.2], walk: true, tint: LOAM, face: 20 });
  k.put('bm_book', -4.2, -1.3, { y: 0.68, face: 20 });
  candles(k, -5.6, 0, 2.2, 6, { y: 0.68, arc: [40, 320] });
  k.glow(-5, 0, 'green', 1.6, 0.45);
  for (let r = 0; r < 3; r++) for (const c of [-7.2, -4.7, -2.3, 2.3, 4.7, 7.2]) {
    const a = 5.6 - r * 3.4;
    if (r === 2 && Math.abs(c) < 4) continue;
    const i = r * 6 + Math.round(c);
    k.put(['gy_stone_1', 'gy_stone_4', 'grave_round', 'gy_stone_7', 'grave_broken'][((i % 5) + 5) % 5]!, a, c + (r % 2) * 0.4, { face: k.rng() * 14 - 7, s: 1 + k.rng() * 0.25, keep: 0.8 });
    if (k.rng() < 0.6) k.put('gy_grave', a + 1.5, c + (r % 2) * 0.4, { walk: true, tint: TURF, stretch: [1, 1.3, 1] });
  }
  k.put('hnd_grave', 2, 9.4, { face: 80, s: 0.95 });
  k.put('shovel_dirt', 0.2, 10.4, { face: 30 });
  k.ring(11, 12.6, (a, c, deg, i) => k.put(i % 4 === 2 ? 'iron_fence_broken' : 'gy_wall', a, c, { face: deg + 180, tint: TURF, keep: 0.6, s: 1.05 }), { arc: [38, 322] });
  k.put('gy_pillar', 11, 3.1, { s: 1.4 });
  k.put('gy_pillar', 11, -3.1, { s: 1.4 });
  k.put('iron_gate', 11, 1.7, { face: 70, s: 1.1 });
  k.put('swp_lantern', 9.8, -3.6, { lit: 'lamp', flame: 0.8 });
  deadTree(k, -9.6, 5.4, 0, { s: 1.05 });
  k.put('sc_bird_tree', -9.8, -6.2, { s: 0.95 });
  k.mist(0, 0, 9);
  k.moon(-2, 0, 7, 1.4);
  k.chest(-3.6, 2.6);
  k.keep(-3.4, -3.4);
  k.vessel(-2.2, 0.1);
  for (const [a, c] of [[0.8, 0], [7.8, 1.2], [-2.4, -5.9]] as const) k.post(a, c);
}

/** A spur of rock with one dead tree thick with birds, and more along every edge and rail, all turned toward whoever has come up. */
export function whippoorwills(k: SceneKit): void {
  k.radius = 12;
  k.paved = 8.5;
  k.ground = paving('crag', [0.42, 0.42, 0.4], { gain: 1.05, reach: 6 });
  k.mound(3.2, 1.7, 4.4, [-3.6, 0]);
  k.put('sc_bird_tree', -3.8, 0, { y: 1.62, s: 1.2 });
  const stones = ([[-7.6, 4.6, 'rocks_tall', 1.15], [-8.2, -3.8, 'rock_tall', 1.25], [-3.4, -7.8, 'rocks_tall', 0.9], [-2.8, 8.2, 'rock_tall', 0.9]] as const).map(([a, c, id, s]) => k.put(id, a, c, { s, face: a * 23, y: -0.3, round: true }));
  const log = k.put('nt_log', 2.4, 4.8, { face: 70, s: 1.15 });
  standOn(k, log, 'sc_birds', 1.75, 4.98, { top: 1.24, y: -0.02, face: 70, s: 0.9 }); // (this side of the bough's stump)
  standOn(k, stones[1]!, 'sc_birds', -8.95, -4.2, { y: -0.02, face: 0, s: 0.32 });
  standOn(k, stones[0]!, 'sc_birds', -7.62, 4.44, { y: -0.02, face: 0, s: 0.36 });
  row([3.4, -4.4], [7.2, -7.4], 3, (a, c, i) => {
    const rail = k.put('ms_barricade', a, c, { face: 42, s: 0.95, tint: TURF, keep: 0.6 });
    if (i !== 1) standOn(k, rail, 'sc_birds', a, c, { y: -0.02, face: 42, s: 0.95 });
  });
  deadTree(k, 5.2, 9, 1, { s: 0.72 });
  k.put('grave_cross', 1.7, 0, { face: 8, s: 1.1 }); // whoever it was they last waited for
  k.put('gy_grave', 3.1, 0, { walk: true, tint: LOAM, stretch: [1, 1.5, 1] });
  k.put('sc_candles', 2.2, -0.75);
  k.chest(-0.8, 3.6);
  scree(k, 9, 4, 11, { tint: [0.42, 0.42, 0.4] });
  k.moon(0.6, 0, 7.5, 1.6);
  k.mist(0, 0, 8);
  k.fx(-3.8, 0, 3, 7);
}

/** Two rings of old stone, the inner capped, about a black glass basin that answers: the farmers' lanterns are still set out at their feet. */
export function roundStones(k: SceneKit): void {
  k.radius = 15;
  k.paved = 11.6;
  k.ground = { ...paving('gravel', [0.4, 0.4, 0.38], { gain: 1, reach: 6 }), bands: [{ r0: 0.42, r1: 0.52, k: 0.7 }, { r0: 0, r1: 0.22, k: 0.66 }] };
  k.ring(6, 5.6, (a, c, deg, i) => i % 2 === 0 && k.put('trilith', a, c, { face: deg, s: 1, stretch: [1, 1.05, 1.1] }), { start: 30 });
  k.ring(11, 10.4, (a, c, deg, i) => (i === 0 ? undefined : menhir(k, a, c, i, { face: deg + 180, s: 0.72 + (i % 4) * 0.12, y: -0.2 })));
  k.put('nt_menhir_c', 5.2, -11.4, { round: true, face: 60, s: 0.7, y: -0.25 });
  k.pool(1.7, { depth: 0.9, under: 0.14, bank: 0.9, tint: [0.09, 0.03, 0.07], foam: [0.5, 0.2, 0.4], glow: 0.35 });
  k.ring(10, 2.75, (a, c, deg, i) => k.put('nt_stone_flat', a, c, { face: deg + 90, s: 0.62, y: -0.28, stretch: [1.25, 0.9, 0.8], walk: true, tint: [0.36, 0.34, 0.36], keep: 0.4 + (i % 2) * 0.2 }));
  k.glow(0, 0, 'magenta', 0.9, 1.9);
  k.moon(4.5, 0, 7.5, 1.3);
  const plinth = k.put('hexped', -3.8, 0, { s: 0.75 });
  standOn(k, plinth, 'statue_ring', -3.8, 0, { top: 1.087, s: 0.62, walk: true });
  k.ring(3, 8.1, (a, c, deg) => k.put('swp_lantern', a, c, { lit: 'lamp', flame: 0.7, face: deg }), { arc: [70, 290], start: 0 });
  k.put('totem', 8.6, 4.4, { s: 0.95, face: 200 });
  k.put('skull_pole', 9.4, -4.2, { face: 160 });
  deadTree(k, -12.4, -4.4, 2, { s: 0.9 });
  k.chest(-1.8, 3.8);
  for (const [a, c] of [[3.8, 0], [0, -4], [-6.8, 3.2], [7.8, 1], [-6.2, -4.4]] as const) k.post(a, c);
  scree(k, 6, 6.8, 13);
  k.motes(0, 0, 3.4, HUES.magenta, { rate: 7, rise: 0.6 });
  k.fx(0, 0, 0, 6);
}
