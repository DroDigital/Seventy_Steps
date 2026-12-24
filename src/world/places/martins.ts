/**
 * Martin's Beach, by the Wavecrest Inn near Gloucester ("The Horror at Martin's Beach", with Sonia Greene; round 71, 72, 75, and 2026-11-28: pack 04's
 * shacks, Poly Haven's pier, Kenney's kits, and a hull, a mast, a derrick and an anchor of code; docs/BOSS_PLACES.md). The text's own: the beach of a resort,
 * its cottages and their piazzas, "the cliff-perched Wavecrest Inn" over it with its lights; "the hotel wharf" where Capt. Orne moored the vessel he had
 * fitted as a floating museum for the thing the smack Alma killed, and from which it broke in a storm; the life-guards, their ring and the rope, and the
 * line of men who could not let go of it and went down the sand with it into the sea, under a moon. So: the sea wall about the beach (the house's own
 * name), the inn lit on a rock beyond its back corner, the cottages down either side, the bathing tents and benches, the boardwalk with its lamps from the
 * gate to the sand, the life-guards' lookouts on the corner platforms, the tide let in at the back with the wharf out across it (round 75's basin and
 * causeway, a body may wade it to the knee), the museum's hulk cast back on its ribs in the shallows, the placard at the wharf's foot, and the rope lying
 * down the sand to the water where it went under. Designed from its hints: the derrick, the anchors, the stores; the fish on the sand are the way's own
 * omen. 2026-12-12: the inn, the life-line with the men on it and the museum's cradle with the hide are built in code (render/lore/shapesMartins.ts).
 * The fight is on the sand in the middle. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { rectOutline } from './common';
import { bed, shaped, SURFACE, type PoolSpec, type TerraceSpec } from './water';

const CONCRETE: Put = { tint: [0.5, 0.54, 0.52], keep: 0.3 };
const BOARD: Put = { tint: [0.46, 0.42, 0.38], keep: 0.55 };
const SALTED: Put = { tint: [0.42, 0.4, 0.36], keep: 0.4 };

// the sea's tide basin along the back wall (a ahead of the court, c to its left): the bed sunk 1.1 m, its edge 3.4 m from the wall, its far side 4 m beyond the fight's fog; a plank causeway left standing across it
const BASIN: PoolSpec = {
  pts: [[-29.4, -17], [-29, -10], [-29, 10], [-29.4, 17], [-32, 18.8], [-34.2, 17], [-34.6, 8], [-34.6, -8], [-34.2, -17], [-32, -18.8]],
  depth: 1.1, bank: 2.6, tint: [0.16, 0.3, 0.3], foam: [0.72, 0.8, 0.76], flow: [0.45, 0], glow: 0.3,
};
const CAUSEWAY: TerraceSpec = { pts: [[-28.4, -2.8], [-28.4, 2.8], [-34, 2.8], [-34, -2.8]], rise: 0, blend: 0.7 };

export const martins: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const [S, B] = [c.R + 16, c.R + 14];
  const gate = h.gate.width / 2 + 0.6;
  const ground = shaped(c, [BASIN], [CAUSEWAY]);
  const [bedY, surfY] = [bed(BASIN), -BASIN.depth * SURFACE];
  const wall: Put = { ...CONCRETE, stretch: [1, 1, 2.4], height: 4.4 };
  const sea: Put = { ...CONCRETE, stretch: [1, 1, 2.4], height: 6.4 };
  c.run('ms_barricade', [G, -gate], [G, -S], wall);
  c.run('ms_barricade', [G, gate], [G, S], wall);
  c.run('ms_barricade', [G, S], [-B, S], wall);
  c.run('ms_barricade', [G, -S], [-B, -S], wall);
  c.run('ms_barricade', [-B, S], [-B, -S], sea);
  for (const side of [-1, 1]) c.add('ms_barricade', G, side * (h.gate.width / 2 + 0.85), { ...CONCRETE, face: 'front', stretch: [0.5, 1, 2.6], height: 5 }); // concrete gate piers capping the sea wall ends

  // a raised platform at each corner: a lookout on two, the derrick on one, the mast on another
  const corner = (a: number, cc: number): void => { c.add('ms_platform', a, cc, { ...CONCRETE, s: 1.8, face: 'front' }); };
  for (const [a, cc] of [[G - 4.6, S - 4.6], [G - 4.6, -S + 4.6], [-B + 4.6, S - 4.6], [-B + 4.6, -S + 4.6]] as const) corner(a, cc);
  const hut: readonly [number, number] = [G - 4.6, S - 4.6];
  c.add('ms_shack', ...hut, { ...BOARD, y: 3.6, s: 0.62, face: 'in' });
  const out = Math.hypot(...hut);
  c.add('lantern', hut[0] - (hut[0] * 3.3 + hut[1] * 0.95) / out, hut[1] - (hut[1] * 3.3 - hut[0] * 0.95) / out, { y: 3.6, s: 1.8, lit: 'lamp', round: true }); // the lookout's lamp, on the boards by the door (2026-12-22: its flame stood on the ridge of the roof)
  c.add('ms_shack', -B + 4.6, -S + 4.6, { ...BOARD, y: 3.6, s: 0.62, face: 'in' });
  c.add('px_derrick', -32.6, 0, { s: 1.1, face: 'out', tint: [0.4, 0.34, 0.3], keep: 0.3 }); // at the causeway's head, its jib over the basin
  c.add('px_mast', -B + 4.6, S - 4.6, { y: 3.6, s: 1.3, tint: [0.44, 0.4, 0.36], keep: 0.4 });

  // the cabins along either side, the net shed at the back, the lean-tos where the catch was sorted
  const cabins: readonly (readonly [string, number, number, number])[] = [
    ['ms_shack', -16, 33, 0.95], ['ms_shack', -6, 34.5, 0.9], ['ms_leanto', 10, 33.5, 0.95], ['ms_shack', 24, 34, 1.0],
    ['ms_leanto', -16, -33.5, 0.95], ['ms_shack', -4, -34, 0.9], ['ms_shack', 14, -33.5, 0.95], ['ms_leanto', 27, -34, 0.9],
  ];
  for (const [id, a, cc, s] of cabins) c.add(id, a, cc, { ...BOARD, s, face: 'in', jitter: 0.5 });
  c.add('ms_shed_a', -B + 7.4, -26.2, { ...SALTED, face: 'front' });
  c.add('ms_shed_b', -B + 7.4, 26.2, { ...SALTED, face: 'front' });

  // the boardwalk and its rail, a lamp on every other post
  for (let a = G - 2; a > c.R + 2; a -= 1.9) for (const side of [-1, 1]) c.add('mp_deck', a, side * 1.2, { walk: true, y: 0.1, face: 'front', stretch: [1.1, 1, 1], tint: [0.4, 0.38, 0.36], keep: 0.5 }); // (the pier's planks, from Poly Haven)
  for (let a = G - 6, n = 0; a > c.R + 2; a -= 8, n++) for (const side of [-1, 1]) c.add('mp_frame', a, side * 4.8, { y: -0.6, s: 0.8, face: 'front', turn: n * 70 + (side > 0 ? 35 : 0), walk: true, tint: [0.36, 0.34, 0.32], keep: 0.5 }); // the piles of it, where it was meant to go out over the water
  for (const side of [-1, 1]) {
    c.run('ms_rail', [G - 2, side * 3.1], [c.R + 3, side * 3.1], { y: 1.2, walk: true, face: 'front', tint: [0.44, 0.4, 0.36], keep: 0.4 });
    let n = 0;
    for (let a = G - 2; a >= c.R + 3; a -= 4) {
      c.add('ms_rail_post', a, side * 3.1, { face: 'front', tint: [0.44, 0.4, 0.36], keep: 0.4 });
      if (n++ % 2 === 0) { c.add('ms_pole', a, side * 3.4, { s: 1.3, face: 'front', tint: [0.36, 0.33, 0.3], keep: 0.4 }); c.add('lantern', a, side * 3.4, { y: 4.4, s: 1.6, lit: 'lamp', round: true }); }
    }
  }

  // the causeway across the basin: planks on piles to the derrick at its head, a rail either side, piles standing out of the water beside it
  for (let a = -29.2; a > -33.6; a -= 1.9) for (const side of [-1, 1]) c.add('mp_deck', a, side * 1.05, { walk: true, y: 0.1, face: 'front', stretch: [0.95, 1, 1], tint: [0.4, 0.38, 0.36], keep: 0.5 });
  for (const side of [-1, 1]) {
    c.run('ms_rail', [-28.8, side * 2.3], [-33.4, side * 2.3], { y: 1.0, walk: true, face: 'front', tint: [0.44, 0.4, 0.36], keep: 0.4 });
    for (const a of [-28.9, -31.1, -33.3]) c.add('ms_rail_post', a, side * 2.3, { height: 1.25, face: 'front', tint: [0.44, 0.4, 0.36], keep: 0.4 }); // (2026-12-22: the posts it runs on, set in the causeway's bank)
  }
  for (const [a, cc, t] of [[-30.4, -5, 0.2], [-32.6, 6.4, 1.1], [-30, 9.6, 2.3], [-33.2, -11.8, 0.6], [-30.8, 15, 1.7], [-33, 3.6, 2.9]] as const) c.add('mp_frame', a, cc, { y: bedY, s: 0.8, walk: true, turn: t * 57, tint: [0.36, 0.34, 0.32], keep: 0.5 });

  // what the sea left and the men: a hull on its ribs in the shallows with a rowboat and a canoe afloat, an anchor against the sea wall, barrels, pallets, a stack of barricades for a breakwater
  c.add('px_hull', -32.4, -8, { yaw: 1.5708 - 0.1, s: 1.2, y: bedY + 0.1, tint: [0.4, 0.34, 0.28], keep: 0.5 });
  c.add('rowboat_afloat', -31.8, 17.4, { yaw: 0.35, s: 1.2, y: surfY, ...SALTED });
  c.add('nt_canoe', -32.6, 6.2, { yaw: 1.2, s: 1.2, y: surfY, ...SALTED });
  c.add('nt_canoe', 17, 30.5, { yaw: 0.7, s: 1.2, ...SALTED }); // (one is drawn up on the sand)
  c.add('wreck', -B - 9, -16, { yaw: 1.2, s: 0.6, tint: [0.4, 0.36, 0.3], keep: 0.5 }); // out on the sand beyond the sea wall, what the tide left, seen over it
  c.add('rocks_sand_b', -B - 3.4, -(S - 8), { s: 1.5, jitter: 1.2, tint: [0.56, 0.54, 0.48], keep: 0.4 });

  // the cliff-perched Wavecrest Inn: a long house of pale boards on a rock beyond the back corner, seen over the sea wall, two of its lamps lit
  const inn: readonly [number, number] = [-B - 11, S - 9];
  // (2026-12-12: the inn built in code, render/lore/shapesMartins.ts: three storeys of white boards, its tower and its two piazzas, a few windows lit; 2026-12-22: on a crag of its own,
  // `mb_crag`, as long as it is, with rocks fallen about its foot: it stood on the shoulder of one rock, and most of it on nothing)
  const [ia, ic] = [inn[0] - 1, inn[1] - 1];
  const far = Math.hypot(ia, ic);
  const by = (x: number, z: number): readonly [number, number] => [ia - (z * ia + x * -ic) / far, ic - (z * ic + x * ia) / far]; // (a place in the inn's own frame: along its front, and out from it toward the court)
  c.built('mb_crag', ...by(1.9, 1.8), { yaw: c.yawAt(c.put(ia, ic), 'in'), tint: [0.44, 0.43, 0.4] });
  for (const [x, z, s, yaw, id] of [[-17.6, 3.4, 1.05, 0.4, 'rocks_sand_a'], [19, 4.6, 1.25, 2.1, 'rocks_sand_b'], [-7.4, 10.8, 0.8, 1.2, 'rocks_sand_b'], [9.4, 11, 0.7, 3.3, 'rocks_sand_a'], [-14.4, 1.4, 1.1, 4.4, 'rocks_sand_a'], [6, -8.6, 1.2, 5.1, 'rocks_sand_b']] as const) c.add(id, ...by(x, z), { s, yaw, tint: [0.44, 0.43, 0.4], keep: 0.2 });
  c.built('mb_inn', ia, ic, { face: 'in', y: 7.2, s: 0.8 });
  for (const side of [-1, 1]) c.add('lantern', ...by(side * 3.4, 7.2), { y: 7.35, s: 2, lit: 'lamp', round: true });

  // the beach: bathing tents in a row before the cottages, benches turned to the water, the life-guards' post and the rope down the sand to where it went under, the placard and the moorings at the wharf's foot, fish left by the tide all one way
  for (const a of [-10.5, -6, -1.5]) c.add('tent', a, 27.6, { tint: [0.66, 0.64, 0.6], keep: 0.3, face: 'right', jitter: 0.2 });
  for (const [a, cc] of [[-20, -27], [-12, -28.4]] as const) c.add('bench', a, cc, { ...BOARD, face: 'back' });
  // the life-line out of the guards' reel, and the men on it who could not let go, the foremost drawn in to the chest (render/lore/shapesMartins.ts)
  c.built('mb_lifeline', -27.3, 12.2, { face: 'right' });
  c.add('px_bollard', -25.6, 8, { ...SALTED, s: 0.9, ground: true });
  // the cradle of Capt. Orne's floating museum, come ashore from the hulk, the hide left on it in rags
  c.built('mb_cradle', -27.2, -19, { face: 'front', turn: 6 });
  c.add('signpost', -27.2, -5.2, { ...BOARD, face: 'front', s: 1.2, ground: true });
  for (const side of [-1, 1]) c.add('px_bollard', -28.1, side * 3.4, { ...SALTED, ground: true });
  for (const [a, cc] of [[-26.6, -8.8], [-27.2, -1.2], [-26.4, 4.6], [-26.8, 15.6], [-25.8, 17]] as const) c.add('fish', a, cc, { yaw: c.yawAt(c.put(a, cc), 'back') + 0.3, s: 1.1, walk: true });
  c.add('px_anchor', -B + 1.6, 22.6, { face: 'front', s: 1.5, y: 0 });
  c.add('px_anchor', G - 2.6, S - 12, { face: 'front', s: 1.1, turn: 40 });
  for (const [a, cc] of [[-27, 24.5], [-26, 25.6], [-24.5, 25], [18, -29.6], [19.4, -29]] as const) c.add('ms_barrel', a, cc, { jitter: 0.25, s: 1.1, ...SALTED });
  for (const [a, cc, t] of [[-8, 27.6, 0.4], [-6.6, 27.9, 1.1], [20, 28.4, 2.2]] as const) c.add('ms_pallet', a, cc, { yaw: t, walk: true, ...BOARD });
  for (const [a, cc] of [[G - 12, S - 1.6], [G - 15, S - 1.6]] as const) c.add('ms_barricade', a, cc, { ...CONCRETE, stretch: [1, 1.2, 1.2], face: 'out' });

  // the sea beyond the wall: spray and mist along its foot, and a tide pool breathing a green light
  c.emit({ at: [-B + 2.5, -S + 6], to: [-B + 2.5, S - 6], y: [0.2, 1.4], rate: 3, life: [5, 8], size: [2.2, 3.6], grow: 1.5, colour: [0.58, 0.68, 0.66], alpha: 0.22, drift: 0.2, flow: { x: 0.5, z: 0.1 }, shape: 'wisp', reach: 80 });
  c.emit({ at: [-29.6, 0], to: [-33.6, 0], y: [surfY, surfY + 0.5], r: 14, rate: 4.4, life: [2.4, 4], size: [0.1, 0.18], colour: [0.4, 0.95, 0.65], alpha: 0.7, rise: 0.25, drift: 0.2, shape: 'bubble', glow: true, reach: 90 });
  c.emit({ at: [-31.6, 0], y: [surfY + 0.1, surfY + 1], r: 14, rate: 2.2, life: [3, 5], size: [1.4, 2.4], grow: 1.2, colour: [0.3, 0.7, 0.55], alpha: 0.16, rise: 0.2, flow: { x: 0.4, z: 0 }, shape: 'wisp', glow: true, reach: 90 });
  c.emit({ at: [-33.6, 12.2], y: [surfY, surfY + 0.3], r: 1.2, rate: 3, life: [1.2, 2.2], size: [0.5, 1], grow: 2.2, colour: [0.7, 0.8, 0.76], alpha: 0.4, shape: 'ring', reach: 80 }); // where the rope goes under, the water is not still
  return { outline: rectOutline(G, S, B), ahead: G, outer: 12, fogHeight: 3.6, ...ground };
};
