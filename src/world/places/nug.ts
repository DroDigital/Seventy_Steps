/**
 * The twin temples of Nug and Yeb ("The Mound": in K'n-yan stood the temples of "Yig, Tulu, Nug, Yeb, and the Not-to-Be-Named One", and "the rites of Nug and Yeb sickened" Zamacona; "Out of the Aeons" names them with
 * Shub-Niggurath and Yig; the letters make them the twin spawn of Yog-Sothoth and Shub-Niggurath, and call Yeb "of the whispering mists"; "The Last Test" has "the Black Litany of Nug and Yeb"). The text gives no more of the
 * place than that: two temples, a rite, black stone as the vaults under K'n-yan are of basalt. So this is designed from those hints (round 71's twin mound, round 75's channels, built on 2026-11-28):
 * the twins have one house in two halves. Either side of the fight a temple stands: a black stepped pyramid twenty-two metres high outside the wall (the web part's stepped pyramid, cut black), a coal burning on its top, and at
 *   its foot within the wall its porch of three black tiers and a doorway facing the court, flanked by two black stones; a banner of the eclipse over Nug's, of the stars over Yeb's;
 * a gallery of arches across the back joins them, and behind it crags of columnar basalt stand over the wall;
 * from each door a channel of green slime runs down the court's edge toward the gate (cut in the ground, a man's knee deep, a body may wade them): what the rite leaves; skulls are heaped at the doors;
 * on Yeb's side a mist lies along the court, for the one name the letters give him; on Nug's the coals' embers.
 * Black obelisks stand out on the road to it. The fog is held low so the temples stand over it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { column, rectOutline, wallRect } from './common';
import { shaped, strip, SURFACE, type PoolSpec } from './water';

const BASALT: Put = { tint: [0.22, 0.22, 0.28], keep: 0.25 };
const SLIME: Put = { tint: [0.4, 0.62, 0.34], keep: 0.5 };

// a channel of slime from a shrine's door along the court's edge, then in toward the way: its bed's edge a metre beyond the fight's fog, its bank 1.4 m
const channel = (side: number): PoolSpec => ({
  pts: strip([[-3.9, side * 28.4], [30, side * 28.4], [38.5, side * 6.9]], 1.3),
  depth: 0.9, bank: 1.4, tint: [0.28, 0.52, 0.2], foam: [0.72, 0.95, 0.5], flow: [0.5, side * -0.1], glow: 0.9,
});

const PYR = 56; // metres from the court's middle line to each temple's pyramid, beyond the side wall
const TOP = 26 * 0.85 - 1.1; // its top, where the coal burns

export const nug: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const [S, B] = [41, 36];
  const gate = h.gate.width / 2 + 0.9;
  const ground = shaped(c, [channel(-1), channel(1)]);
  const surfY = -0.9 * SURFACE;
  wallRect(c, 'tp_wall_mid', G, S, B, gate, { ...BASALT, stretch: [1, 1, 3.6], height: 6.4 });
  for (const side of [-1, 1]) { // flanking basalt gate columns framing the 8 m gate and closing the wall ends
    const top = column(c, G, side * (h.gate.width / 2 + 1.3), 2, { ...BASALT, s: 1.35 });
    c.add('px_brazier', G, side * (h.gate.width / 2 + 1.3), { y: top, s: 1.4, tint: [0.3, 0.26, 0.28], keep: 0.4, lit: 'fire', walk: true });
  }

  // a tower at each corner of the wall, a fire on its top
  for (const [a, cc] of [[G - 3.4, S - 3.4], [G - 3.4, -S + 3.4], [-B + 3.4, S - 3.4], [-B + 3.4, -S + 3.4]] as const) {
    c.add('tp_tower_bot', a, cc, { ...BASALT, face: 'front' });
    c.add('tp_tower_top', a, cc, { ...BASALT, face: 'front', y: 7.68, s: 1.1 });
    c.add('px_brazier', a, cc, { y: 13.3, s: 1.5, tint: [0.3, 0.26, 0.28], keep: 0.4, lit: 'fire', walk: true });
  }

  // the shrines: three tiers each, narrowing, a coal on the top; a door at the foot facing the court, flanked by two black stones; a banner over it
  for (const side of [-1, 1]) {
    for (const [i, [cc, w, d]] of ([[33.2, 12, 18], [34.6, 8, 12.4], [35.8, 5, 7]] as const).entries()) {
      c.add('tp_floor', -6, side * cc, { ...BASALT, face: 'front', stretch: [w / 2.4, 5, d / 2.4], y: i * 2.4 });
    }
    // the temple itself behind its porch, outside the wall: the stepped pyramid, black, the coal on its top (a block within it: no body walks into its face)
    c.add('wk_pyramid', -6, side * PYR, { ...BASALT, keep: 0.12, face: 'in', s: 0.85, y: -0.5 });
    c.add('tp_wall_mid', -6, side * PYR, { ...BASALT, face: 'front', stretch: [22 / 2.4, 3 / 2.4, 20 / 0.48] });
    c.add('px_brazier', -6, side * PYR, { y: TOP, s: 2.4, tint: [0.3, 0.26, 0.28], keep: 0.4, lit: 'fire', flame: 1.8, walk: true });
    c.add('tp_doorway', -6, side * 27.1, { ...BASALT, face: 'in', s: 0.78, height: 4.6 });
    for (const a of [-10.4, -1.6]) c.add('px_obelisk_s', a, side * 26.9, { ...BASALT, s: 0.8 });
    c.add(side > 0 ? 'tp_flag_stars' : 'tp_flag_eclipse', -6, side * 26.62, { y: 0.72, face: 'in', s: 1.6 }); // drawn across the door, hung from its lintel (2026-12-22: it hung over it on nothing)
    c.add('bn_skull_pyramid', -3.6, side * 26.4, { s: 1.4, jitter: 0.2, tint: [0.6, 0.58, 0.5], keep: 0.7, ground: true });
    c.add('bn_pile_skull', -8.6, side * 26.4, { s: 1.5, jitter: 0.3, tint: [0.6, 0.58, 0.5], keep: 0.7, ground: true });
  }

  // the gallery across the back that joins them: nine arches and a beam over them, a flag on each third pier
  c.run('tp_arch', [-31, -27], [-31, 27], { ...BASALT, s: 2, face: 'front', lap: 0.2 });
  c.run('tp_beam', [-31, -27.5], [-31, 27.5], { ...BASALT, y: 6.2, s: 1.2, lap: 0.2 });
  for (const cc of [-18, 0, 18]) c.add('tp_flag_stars', -29.25, cc, { y: 2.6, face: 'front', turn: 180, s: 1.5, walk: true }); // (2026-12-22: before the arches' faces: they hung inside the stone)

  // the twins themselves, over the gallery and the back wall (2026-12-12, render/lore/shapesNug.ts): two colossi of basalt enthroned side by side, masked in gold with one slit,
  // Nug's head before the eclipse and his slit blue as K'n-yan's light, Yeb's before a star and his red as Yoth's; a bowl of fire in each lap, and from each one's fist a censer of gold
  // swinging slowly on its chain over the wall; the crags of columnar basalt stand back beyond them and at the corners
  for (const [v, side] of [[0, -1], [1, 1]] as const) c.built('nug_twin', -B - 11.5, side * 13, { face: 'front', s: 1.3, v, lit: 'fire', flame: 0.9, tint: [0.3, 0.3, 0.36] });
  for (const [i, [a, cc, k]] of ([[-B - 11, -33, 3.2], [-B - 17, -0.5, 3.4], [-B - 15, 26, 2.6], [-B - 13, 33, 2.8], [-B - 9, 41, 2.4], [-B - 9, -45, 2.2], [-B - 16, -25, 2.4]] as const).entries()) c.add((['bs_a', 'bs_b', 'bs_c'] as const)[i % 3]!, a, cc, { ...BASALT, keep: 0.15, s: k, face: 'front', turn: i * 67, ground: true });
  // the Black Litany cut on steles of basalt, its lines laid in with gold: a pair before the gallery's middle, two along each side between the porches and the gate
  for (const side of [-1, 1]) {
    c.built('nug_stele', -27.6, side * 6.4, { face: 'in', tint: [0.3, 0.3, 0.36] });
    for (const a of [-17, 12]) c.built('nug_stele', a, side * 25.2, { face: 'in', s: 0.9, tint: [0.3, 0.3, 0.36] });
  }

  // the channels of slime: from each door along the court's edge toward the gate, then drawing in to run either side of the way, ending at the wall
  for (const side of [-1, 1]) c.add('px_trough', -6, side * 28.4, { ...SLIME, walk: true, s: 1.1, face: 'front' }); // (the door's own trough, the channel running on from it)
  for (const [i, side] of ([-1, 1] as const).entries()) {
    c.add('px_obelisk', G + 6, side * 9.4, { ...BASALT, s: 1.05, jitter: 0.2 });
    c.add('px_obelisk', G + 16, side * (12 + i * 1.8), { ...BASALT, s: 0.85, jitter: 0.3 });
  }
  for (const [a, cc] of [[22, 21], [28, -23], [12, -22], [-22, 18]] as const) c.add('tp_rubble_2', a, cc, { ...BASALT, s: 1.6, jitter: 0.6, walk: true, turn: a * 13 });

  // what rises: embers from the coals and the doors, the slime's breath and its bubbles, a green haze along the channels
  for (const side of [-1, 1]) {
    c.emit({ at: [-6, side * PYR], y: [TOP + 0.6, TOP + 3], r: 1.2, rate: 4, life: [2, 3.6], size: [0.1, 0.18], colour: [1, 0.35, 0.15], end: [0.7, 0.1, 0.1], alpha: 0.9, rise: 1.1, drift: 0.3, shape: 'spark', glow: true, reach: 110 });
    c.emit({ at: [-6, side * 26.6], y: [0.6, 4], r: 1.7, rate: 3, life: [2, 3.4], size: [0.1, 0.16], colour: [1, 0.4, 0.2], alpha: 0.8, rise: 0.5, drift: 0.3, shape: 'spark', glow: true, reach: 90 });
    c.emit({ at: [-3, side * 28.4], to: [30, side * 28.4], y: [surfY, surfY + 0.5], rate: 3.4, life: [2, 3.6], size: [0.1, 0.2], colour: [0.5, 0.95, 0.4], alpha: 0.7, rise: 0.3, drift: 0.2, shape: 'bubble', glow: true, reach: 90 });
    c.emit({ at: [-3, side * 28.4], to: [30, side * 28.4], y: [surfY, surfY + 1.2], rate: 1.6, life: [3, 5], size: [1.4, 2.4], grow: 1.5, colour: [0.35, 0.6, 0.3], alpha: 0.14, rise: 0.15, shape: 'wisp', glow: true, reach: 90 });
  }
  for (const [side, col] of [[-1, [0.45, 0.62, 1]], [1, [1, 0.38, 0.14]]] as const) c.emit({ at: [-B - 8.5, side * 13], y: [17.2, 20.5], r: 2.2, rate: 3, life: [2.4, 4], size: [0.1, 0.2], colour: col, end: [0.3, 0.1, 0.1], alpha: 0.9, rise: 1.0, drift: 0.4, shape: 'spark', glow: true, reach: 140 }); // the lap fires: Nug's paler, as K'n-yan's light is blue
  c.emit({ at: [-24, 30.5], to: [24, 30.5], y: [0.2, 2.4], r: 4, rate: 3, life: [5, 8], size: [2.4, 4], grow: 1.6, colour: [0.5, 0.52, 0.56], alpha: 0.18, drift: 0.3, shape: 'wisp', reach: 100 }); // Yeb's side: the whispering mist
  return { outline: rectOutline(G, S, B), ahead: G, outer: 16, fogHeight: 4, ...ground };
};
