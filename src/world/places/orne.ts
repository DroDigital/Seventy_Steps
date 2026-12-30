/**
 * Simon Orne's burying ground ("The Case of Charles Dexter Ward"; round 71, and 2026-11-28: packs 05, 06, 08, 09 and 15, Kenney's kits; docs/BOSS_PLACES.md).
 * The text's own: Simon Orne of Salem, who came back as his son Jedediah and wrote from Prague as Josef Nadek, and who had the dead up out of their
 * "essential Saltes"; old burying grounds worked by night, a hole dug to a grave's size and a box carried off; his own warning that "stones are all
 * chang'd now in Nine groundes out of 10. You are never sure till you question"; and the leaden jars in their two kinds, the tall "Custodes" and the squat
 * "Materia", with the greenish-black vapour of a raising. So: a burying ground of the Salem kind, low-walled in rough stone, its slate stones in straight
 * ranks down either side and across the front corners (no railed lots but one family's), a gate between two piers each with its lantern and a paved way
 * to the green; and his night's work in it: graves open with the earth heaped by them, coffins drawn out, a cart to carry them, the diggers' lantern left
 * burning, headstones pulled and stacked, bones thrown down, and before the tomb house at the back the altar with the two ranks of jars either side of
 * it on trestles, Custodes to one hand and Materia to the other. Designed from its hints: the tomb house and its two thin towers, the crypts, the one of
 * the dead already up. The fight is on the open green in the middle; nothing solid stands in it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { rectOutline, wallRect } from './common';

const WALL = 2.4; // metres: low, as a burying ground's is, and more than a body climbs

const SLATES = ['gy_stone_1', 'gy_stone_4', 'gy_stone_7', 'gy_stone_4', 'gy_stone_1', 'grave_round', 'gy_stone_7', 'gy_stone_1', 'gy_stone_4', 'grave_broken', 'gy_stone_7', 'cross'] as const;
const LEAD: Put = { tint: [0.36, 0.37, 0.41], keep: 0.08, whole: true };

/** A rank of slate stones from one point of the court to another, one every 2.6 m, all facing the way in; `skip` leaves a place empty. */
function rank(c: Court, from: readonly [number, number], to: readonly [number, number], k: number, skip: (a: number, cc: number) => boolean): void {
  const n = Math.floor(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2.6);
  for (let i = 0; i <= n; i++) {
    const [a, cc] = [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n];
    if (skip(a, cc)) continue;
    const turn = ((i * 7 + k) % 5) * 3 - 6;
    if ((i + k) % 3 === 0) c.add(SLATES[(i * 5 + k * 3) % SLATES.length]!, a, cc, { face: 'front', jitter: 0.12, turn });
    else c.built('orn_slate', a, cc, { face: 'front', turn, s: 0.9 + ((i * 3 + k * 5) % 4) * 0.12, v: i * 7 + k }); // a slate of Orne's century, its winged death's head
  }
}

/** A family's lot: a plot fenced by a low rail on three sides, its stones facing the way in, at (a, c) in the court's frame. */
function lot(c: Court, a: number, cc: number): void {
  const [w, d] = [6.4, 7.4];
  for (const side of [-1, 1]) c.run('gy_rail', [a - w / 2, cc + side * (d / 2)], [a + w / 2, cc + side * (d / 2)], { height: 0.95, face: 'front' });
  c.run('gy_rail', [a - w / 2, cc - d / 2], [a - w / 2, cc + d / 2], { height: 0.95, face: 'front' });
  for (const [i, id] of (['grave_round', 'cross', 'gy_stone_4'] as const).entries()) c.add(id, a - 1, cc - 2.2 + i * 2.2, { face: 'front', jitter: 0.15 });
}

export const orne: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach); // the gate
  const [S, B] = [c.R + 16, c.R + 16];
  const pier = h.gate.width / 2 - HOUSE.lap + 0.65; // a pier's middle: it laps the gate's seal
  wallRect(c, 'gy_wall', G, S, B, pier + 0.6, { stretch: [1, 1, 1.8], height: WALL });
  for (const side of [-1, 1]) {
    c.add('gy_pillar', G, side * pier, { stretch: [4.3, 1, 2.7], height: 5, face: 'front' });
    c.add('lantern', G, side * pier, { y: 5, s: 2.2, lit: 'lamp', round: true });
  }
  // the pillars along the wall, and at its corners
  for (const [a, cc] of [[G, S], [G, -S], [-B, S], [-B, -S]] as const) c.add('gy_pillar', a, cc, { stretch: [4.3, 1, 2.7], height: 4.2, face: 'front' });
  for (let t = -S + 12; t < S - 1; t += 12) {
    c.add('gy_pillar', t, S, { stretch: [3, 1, 2], height: 3.2, face: 'front' });
    c.add('gy_pillar', t, -S, { stretch: [3, 1, 2], height: 3.2, face: 'front' });
  }
  // the chapel behind, and its towers
  c.add('cs_temple', -B + 5, 0, { s: 1.5 });
  for (const side of [-1, 1]) c.add('cs_temple_tower', -B + 4, side * 12, { s: 1.1 });
  // the paved way
  for (let a = G - 2; a > c.R + 4; a -= 4) c.add('gy_flag', a, 0, { walk: true, face: 'front', y: 0.04, s: 0.9 });
  // the slate stones in their ranks: two down either side and two across each front corner, none by the ring, in the crypt's corner, under a tree or in the one family's railed lot
  const taken = (a: number, cc: number): boolean => Math.hypot(a, cc) < c.R + 2.6 || (a < -B + 14 && cc < -S + 14) || (a < -B + 9 && cc > S - 9) || (a > G - 11 && Math.abs(cc) > S - 9) || (Math.abs(a - 28) < 4.6 && Math.abs(cc - 22.5) < 5);
  for (const [k, side] of ([-1, 1] as const).entries()) {
    for (const [j, cc] of [c.R + 5.6, c.R + 9.2].entries()) rank(c, [-B + 10, side * cc], [G - 13.2, side * cc], k * 2 + j, taken);
    for (const [j, a] of [G - 5.4, G - 9].entries()) rank(c, [a, side * 10.4], [a, side * (c.R + 2.6)], k * 2 + j + 4, taken);
  }
  lot(c, 28, 22.5);
  // a little crypt of the old family in the far corner, and the open grave's own plot fenced in iron, its gate toward the way
  c.add('crypt_small', -B + 9, -S + 9, { s: 1.5, face: 'in' });
  const [f0, f1, g0, g1] = [-B + 9.6, -B + 19.6, 10.8, 23]; // (its near side stands off the altar's end: a body passes between them, so the chapel's side is no closed yard; tests/enclosedAudit.test.ts)
  c.run('iron_fence', [f0, g0], [f0, g1], { s: 1.2, face: 'front' });
  c.run('iron_fence', [f1, g0], [f1, g1], { s: 1.2, face: 'front' });
  c.run('iron_fence', [f0, g1], [f1, g1], { s: 1.2, face: 'front' });
  c.run('iron_fence', [f0, g0], [f1 - 4.4, g0], { s: 1.2, face: 'front' });
  c.add('iron_gate', f1 - 4.3, g0 + 1.6, { s: 1.4, face: 'front' }); // (the gate stands open on the fence's end, swung in: a body walks through, never shut in; 2026-12-22: it was set across the gap to be walked through, and so sunk to its finials)
  // the open grave and what was in it, by the chapel
  c.add('gy_grave', -B + 14, 14, { yaw: 0.4, walk: true });
  c.add('gy_coffin', -B + 14.4, 14.2, { yaw: 0.4 + 0.15, walk: true, y: 0.05 });
  c.add('gy_coffin_lid', -B + 12.4, 17, { yaw: 1.2, walk: true });
  // what was dug up is not what was put down: bones thrown about the open plot, a heap of skulls at the crypt's door, and before the chapel an altar with a ring of candles lit on it (the way's omen: the lamps are lit, no one lit them)
  c.add('bn_pile_skull', -B + 11.6, 20.4, { yaw: 0.8, walk: true, s: 1.2 });
  c.add('bn_ribcage', -B + 16.6, 17.6, { yaw: 2.2, walk: true, s: 1.4 });
  c.add('bn_leg', -B + 12.2, 12.4, { yaw: 0.3, walk: true, s: 1.3 });
  c.add('bn_spine', -B + 17.8, 11.6, { yaw: 1.7, walk: true, s: 1.3 });
  c.add('bn_skull_pyramid', -B + 12.8, -S + 13.2, { face: 'in', s: 1.4, walk: true });
  const altar = -(c.R + 3.4);
  c.add('altar_stone', altar, 0, { face: 'in', s: 1.25 });
  for (const cc of [-0.6, 0.6]) c.add('candles', altar, cc, { y: 1.27, s: 1.4, lit: 'torch', walk: true, face: 'in' });
  // the jars of lead in their two kinds, a rank on a trestle either side of the altar: the tall Custodes to the left, the squat Materia to the right
  for (const side of [-1, 1]) {
    c.built('orn_rack', altar - 0.4, side * 5.9, { face: 'in', v: side > 0 ? 0 : 1, s: 1.05 }); // the shelves of the Salts, each under its word
    c.add(side > 0 ? 'tp_vase_1' : 'tp_vase_3', altar + 1.2, side * 7.9, { ...LEAD, s: side > 0 ? 1.1 : 0.85, face: 'in', turn: side * 40 }); // one set down before them, its stopper out
  }
  // the night's work: two graves open with the earth heaped by them, a cart to carry the boxes with one on it, pulled stones stacked by it, and the diggers' lantern left burning
  for (const [a, cc, yaw] of [[-13.6, -26.2, 0.2], [-21.4, -23.4, 1.3]] as const) {
    c.add('gy_grave', a, cc, { yaw, walk: true });
    c.add('shovel_dirt', a + 1.9, cc + 1.5, { yaw: yaw + 2, s: 1.2 });
  }
  c.add('rn_cart', -17.2, -20.4, { yaw: 2.5, s: 1.05, tint: [0.36, 0.32, 0.3], keep: 0.4 });
  c.add('gy_coffin', -17.2, -20.4, { yaw: 2.5 + 1.5708, y: 1.05, s: 0.9 });
  for (const [i, id] of (['gy_stone_1', 'gy_stone_7', 'grave_broken'] as const).entries()) c.add(id, -19.6 - i * 0.45, -18.2 + i * 0.3, { yaw: 0.9 + i * 0.12, walk: true, y: 0.12 });
  c.add('lantern', -15.4, -22.8, { s: 2.4, lit: 'lamp', round: true });
  // the hanging tree of Salem over the night's work, its limb out toward the gate and three ropes from it, turning in no wind
  c.built('orn_gallows', -B + 7, -21, { face: 'left', s: 1.1 });
  c.add('chalice', altar, 0, { y: 1.34, s: 1.6, walk: true, face: 'in' });
  // dug up and not put back (web parts, docs/WEB_PARTS.md): coffins half out of the ground, one of the dead risen at the back, crosses by the chapel's path, a candelabrum either side of the altar
  for (const [a, cc, yaw] of [[-B + 14, -12, 0.5], [-B + 13.4, -19.5, 2.4], [-B + 13, 27, 1.1]] as const) c.add('wk_coffin', a, cc, { yaw, y: 0.02, tint: [0.4, 0.34, 0.3], keep: 0.5 });
  c.add('wk_crypt', -B + 5.2, 22, { face: 'in', s: 0.85, tint: [0.55, 0.55, 0.58], keep: 0.4 }); // a mausoleum by the chapel
  c.built('bones_laid', -B + 11.4, -15.6, { face: 'in', turn: 30, walk: true }); // (2026-12-22: laid by the coffin it came out of; it was a toy's skeleton, upright, its parts apart in the air)
  for (const side of [-1, 1]) {
    c.add('wk_cross', -B + 13, side * 11.4, { face: 'front', turn: side * 12, tint: [0.5, 0.5, 0.52], keep: 0.4 });
    c.add('wk_candelabrum', altar, side * 2.5, { face: 'in', lit: 'torch', flame: 0.45, s: 1.1 });
  }

  // trees over the wall, and two bare ones taller than they beyond its back corners
  for (const side of [-1, 1]) c.flora('tree', -B - 6, side * (S + 4), { form: 'dead', h: 10.5, yaw: side * 2.1 });
  for (const [a, cc, form, hgt] of [[G - 6, S - 5, 'dead', 8], [G - 4, -S + 6, 'blasted', 6.5], [-B + 6, S - 5, 'dead', 7.5], [-B + 5, -S + 6, 'dead', 8.5], [0, S - 3, 'blasted', 7], [6, -S + 3, 'dead', 6]] as const) {
    c.flora('tree', a, cc, { form, h: hgt, yaw: a * 3 });
  }
  // what rises from it: a low mist lying along the lots, and over the open grave a thin violet wisp, as of something let go
  c.emit({ at: [altar + 1.4, 0], r: 1.1, y: [0.2, 1.2], rate: 2.6, life: [3, 5], size: [0.7, 1.3], grow: 2, colour: [0.15, 0.2, 0.16], end: [0.1, 0.12, 0.1], alpha: 0.4, rise: 0.7, drift: 0.2, shape: 'wisp', reach: 70 });
  c.emit({ at: [altar, 0], r: 0.6, y: [1.6, 2.4], rate: 3.2, life: [6, 9], size: [1, 1.8], grow: 2.8, colour: [0.2, 0.3, 0.2], end: [0.06, 0.08, 0.07], alpha: 0.34, rise: 1.5, drift: 0.25, flow: { x: 0.12, z: 0.05 }, shape: 'wisp', reach: 110 }); // and its column, going up over the burying ground as the formula is said // the greenish-black vapour of a raising
  for (const side of [-1, 1]) c.emit({ at: [-S + 14, side * (c.R + 9)], to: [S - 14, side * (c.R + 9)], y: [0.1, 0.7], rate: 2.2, life: [6, 9], size: [2.2, 3.6], grow: 1.5, colour: [0.46, 0.5, 0.52], alpha: 0.2, drift: 0.12, flow: { x: 0.08, z: 0 }, shape: 'wisp', reach: 60 });
  c.emit({ at: [-B + 14, 14], r: 0.7, y: [0.2, 0.6], rate: 1.4, life: [3, 4.5], size: [0.5, 0.9], grow: 1.8, colour: [0.52, 0.4, 0.7], end: [0.3, 0.28, 0.4], alpha: 0.32, rise: 0.5, drift: 0.2, shape: 'wisp', glow: true, reach: 50 });
  c.emit({ at: [-B + 8, -S + 8], to: [G - 8, -S + 8], y: [0.3, 1.8], rate: 1.6, life: [3, 5], size: [0.08, 0.14], colour: [0.6, 0.55, 0.9], alpha: 0.7, drift: 0.4, rise: 0.1, shape: 'spark', glow: true, reach: 70 }); // and cold lights low over the graves, as of what the earth has not quite kept
  return { outline: rectOutline(G, S, B), ahead: G, outer: 12, fogHeight: 3.4 };
};
