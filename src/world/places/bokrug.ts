/**
 * The quay of Ib on the still lake of Mnar, and Sarnath across the water on the night of its doom ("The Doom That Came to Sarnath"; round 71's gate court, round 75's basin, rebuilt 2026-11-28 toward the tale).
 * What the text says and what stands for it:
 * "a vast still lake that is fed by no stream and out of which no stream flows": the lake is the back two thirds of the place, forty metres by seventy and more, still, green-black, waded to the knee; the court widens to hold it;
 * "the grey rock Akurion, which rears high above it near the shore": a grey crag standing out of the water, the tallest thing in the lake, lesser rocks at its foot;
 * "the grey stone city Ib" of which "nothing was spared", whose "grey sculptured monoliths" the men of Sarnath cast into the lake: the near court is its quay, grey-green, an arcade in ruin down both sides (zacharykozak's), the
 *   stumps of a colonnade in the shallows, four carved stones still standing on the shore with their faces to the water and eight more in it where they were thrown;
 * the lilies on the water and the rushes in which the idol was found "half buried": lilies over the lake, reeds all round its bank (the sea-green idol itself is the court's own set, in the ring);
 * Sarnath "open only on the side toward the lake; where a green stone sea-wall kept back the waves": the far wall is that sea-wall, low and green, and over it the city: the pillared fronts of palaces, "the towers and the domes
 *   of fated Sarnath", the dome of Zokkar's gardens and the "tower-like temples", the greatest in the middle with a green light in its high chamber, where the altar of chrysolite bore the sign of DOOM;
 * "the damnable green mists that arose from the lake to meet the moon" and the "weird lights ... seen over the lake": mist over the water and climbing the sea-wall, slow green lights above it; the green fire in the braziers is the
 *   flame the beings of Ib kindled. Sarnath's lions and elephants at its gates, its onyx streets and its multi-coloured stone are not shown: no model has the beasts, and the place keeps the game's few colours.
 * The fight is on the quay; nothing solid stands in it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put, Run } from '../placeKit';
import { within } from './common';
import { bed, shaped, SURFACE, type PoolSpec } from './water';

const MARBLE: Put = { tint: [0.62, 0.74, 0.68], keep: 0.4 };
const MOSS: Put = { tint: [0.4, 0.58, 0.46], keep: 0.35 };
const GREY: Put = { tint: [0.44, 0.5, 0.48], keep: 0.2 };
const IB = 'sickly'; // the colour of the flame its beings kindled: every fire of the court's
const PALE: Put = { tint: [0.72, 0.8, 0.76], keep: 0.3 }; // Sarnath's marble, across the water

// the lake of Mnar: a basin 1.2 m deep from the quay's edge to the sea-wall, its bank 2.6 m from the walls and the fight's fog
const LAKE: PoolSpec = {
  pts: [[-29.6, -30], [-29.2, -12], [-29.2, 12], [-29.6, 30], [-33, 37], [-45, 38.5], [-60, 37.5], [-72, 34], [-79, 24], [-80.5, 8], [-80.5, -8], [-79, -24], [-72, -34], [-60, -37.5], [-45, -38.5], [-33, -37]],
  depth: 1.2, bank: 2.6, tint: [0.08, 0.18, 0.16], foam: [0.5, 0.66, 0.58], glow: 0.15,
};
// the stones of Ib thrown into it: [a, c, model, scale]
const SUNK: readonly (readonly [number, number, 'nt_menhir_a' | 'nt_menhir_c' | 'nt_menhir_d' | 'px_monolith', number])[] = [
  [-37, -22, 'nt_menhir_c', 1.1], [-42, -5, 'px_monolith', 0.5], [-48, -29, 'nt_menhir_a', 1.2], [-58, -15, 'nt_menhir_d', 1.3],
  [-64, 5, 'px_monolith', 0.45], [-70, -23, 'nt_menhir_c', 0.9], [-43, 30, 'nt_menhir_a', 1], [-67, 27, 'nt_menhir_d', 1.5],
];

export const bokrug: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const [S, W, B, J] = [34, 46, 86, -26]; // the quay's half-breadth and the lake's, the sea-wall behind, and where the court widens for the water
  const gate = h.gate.width / 2 + 0.9;
  const tower = h.gate.width / 2 + 3.65; // inner face sits right on the gate jamb, sealing wall, doors and fog
  const ground = shaped(c, [LAKE]);
  const [bedY, surfY] = [bed(LAKE), -LAKE.depth * SURFACE];
  const glyph = { glow: [0.3, 0.62, 0.48] } as const;

  // the quay's wall of grey-green stone about the court, and the lower walls about the lake: the far one is Sarnath's sea-wall
  const high: Run = { ...MOSS, stretch: [1, 1.9, 3.2], height: 4.6 };
  const low: Run = { ...MOSS, tint: [0.34, 0.56, 0.44], stretch: [1, 1.2, 3.6], height: 3.2 };
  for (const side of [-1, 1]) {
    c.run('tp_wall_mid', [G, side * gate], [G, side * S], high);
    c.run('tp_wall_mid', [G, side * S], [J, side * S], high);
    c.run('tp_wall_mid', [J, side * S], [J, side * W], high);
    c.run('tp_wall_mid', [J, side * W], [-B, side * W], low);
  }
  c.run('tp_wall_mid', [-B, W], [-B, -W], low);

  // the gate towers: a base, a top, a banner of the moon over the court, the lit fire on the top
  for (const side of [-1, 1]) {
    c.add('tp_tower_bot', G - 0.6, side * tower, { ...MARBLE, face: 'front' });
    c.add('tp_tower_top', G - 0.6, side * tower, { ...MARBLE, face: 'front', y: 7.68, s: 1.1 });
    c.add('px_brazier', G - 0.6, side * tower, { y: 13.5, s: 1.6, tint: [0.3, 0.34, 0.32], keep: 0.4, lit: 'torch', hue: IB, walk: true });
    c.add('tp_flag_moon', G - 2, side * tower, { y: 3.4, face: 'back', s: 1.7, walk: true }); // (2026-12-22: on the tower's face; it hung two metres before it)
  }

  // the arcade down both sides of the quay: three bays of two storeys of round arches, whole in places, broken in others, flags laid before them; where it ends at the water a column broken at its foot
  for (const side of [-1, 1]) {
    for (const [i, a] of ([22, 2, -16] as const).entries()) c.add('ar_arcade', a, side * (S - 2.7), { ...GREY, face: 'in', keep: 0.4, stretch: [1, 0.78 + (((i + (side > 0 ? 1 : 0)) * 5) % 4) * 0.07, 1], jitter: 0 });
    c.add('tp_floor', (G + J) / 2, side * (S - 5.8), { ...MOSS, face: 'front', stretch: [2.6 / 2.4, 1, (G - J - 4) / 2.4], y: 0.02, walk: true });
    c.add('tp_col_base', J - 2.2, side * (S + 4), { ...MOSS, s: 1.0 });
    c.add('tp_rubble_1', J - 1.4, side * (S + 1.8), { ...MOSS, s: 1.5, walk: true, jitter: 0.2 });
  }

  // the shore: four of Ib's carved stones still standing with their faces to the water, cracked flags, fallen shafts, steps going down into the lake, a green fire either side of them
  for (const cc of [-27, -16, 16, 27]) c.add('px_monolith', -26.4, cc, { ...GREY, dye: glyph, s: 0.55, face: 'back', turn: cc * 0.4 });
  for (const [a, cc, id] of [[-25.8, -22, 'tp_floor_ruin_1'], [-26, 21.5, 'tp_floor_ruin_2'], [-25.9, 8, 'tp_floor_ruin_2'], [-25.9, -9, 'tp_floor_ruin_1'], [-25.6, 31.5, 'tp_floor_ruin_1']] as const) c.add(id, a, cc, { ...MOSS, face: 'front', s: 1.6, stretch: [1.5, 1, 1.5], y: 0.03, walk: true, turn: a * 11 });
  for (const [a, cc] of [[-25.4, 12.5], [-25.2, -30], [-25.6, -12.6]] as const) c.add('tp_rubble_1', a, cc, { ...MOSS, s: 1.5, walk: true, jitter: 0.2 });
  c.add('tp_stairs', -28.4, 0, { ...MOSS, face: 'front', stretch: [4, -bedY / 2.76, 0.55], y: bedY, walk: true });
  for (const side of [-1, 1]) c.add('px_brazier', -26.2, side * 5.4, { s: 1.5, tint: [0.3, 0.34, 0.32], keep: 0.4, lit: 'torch', hue: IB });

  // the lake: the old colonnade's stumps in the shallows, Akurion rearing out of it with lesser rocks at its foot, the stones of Ib where they were thrown, lilies
  for (const [i, [a, cc]] of ([[-33.5, -10], [-35.6, -4], [-33, 3.4], [-36.4, 9.4], [-34.2, 14.6]] as const).entries()) {
    c.add('tp_col_base', a, cc, { ...MOSS, y: bedY, s: 1.0 + (i % 2) * 0.1, jitter: 0.3 });
    if (i % 3 === 1) c.add('tp_col_mid', a, cc, { ...MOSS, y: bedY + 2.4, s: 1.0, jitter: 0 });
  }
  c.add('nt_menhir_b', -53, 14, { ...GREY, tint: [0.4, 0.42, 0.42], y: bedY, s: 4.4, turn: 35 });
  for (const [a, cc, s] of [[-45, 19, 2.6], [-58, 22, 3.2], [-60, 9, 2.2], [-49, 6, 1.8]] as const) c.add('nt_stone_flat', a, cc, { ...GREY, tint: [0.4, 0.42, 0.42], y: bedY, s, turn: a * 29 });
  for (const [a, cc, id, s] of SUNK) c.add(id, a, cc, { ...GREY, dye: glyph, y: bedY - (id === 'px_monolith' ? 0.35 : 0.2), s, turn: (a * 37 + cc * 11) % 360 });
  for (let i = 0; i < 22; i++) if (!within(c, -34 - ((i * 7) % 41), -26 + ((i * 17) % 53), 0.2)) c.add('nt_lily', -34 - ((i * 7) % 41), -26 + ((i * 17) % 53), { y: surfY + 0.05, keep: 0.5, tint: [0.2, 0.34, 0.3], jitter: 0.5, s: 1.2 + (i % 3) * 0.3, walk: true, face: 'front', turn: i * 53 });

  // the beings of Ib (2026-12-12, render/lore/shapesIb.ts): "green voiceless things with bulging eyes, pouting, flabby lips, and curious ears", standing to the thigh in the still water
  // where Ib was, each swaying or turning slowly where it stands, a golden platter set with rubies and diamonds in its paws and an uncouth flame in it, each lighting the water about it
  const BEINGS: readonly (readonly [number, number])[] = [[-38.5, -17], [-42.5, -11.5], [-39.5, -1.5], [-42, 4.5], [-40, 12.5], [-38.5, 21], [-47.5, -8], [-51.5, -2], [-46.5, 25]];
  for (const [i, [a, cc]] of BEINGS.entries()) c.built('ib_being', a, cc, { y: bedY, face: 'in', turn: (i % 3 - 1) * 14, s: 1.5 + (i % 4) * 0.08, v: i % 2, glow: 'green', lit: 'torch', hue: IB });
  // the altar of chrysolite on which the sign of DOOM was written, brought down to Sarnath's sea-wall over the far shore: its stone alight and turning over the water
  c.built('ib_doom', -B + 3.2, 0, { face: 'front', s: 2.0, ground: true });

  // the rushes: reeds and bushes all round the lake's bank, thicker toward the sea-wall, grounded to the sloping shore
  const mid = [-55, 0] as const;
  LAKE.pts.forEach(([a, cc], i) => {
    const [na, nc] = LAKE.pts[(i + 1) % LAKE.pts.length]!;
    for (const t of a > -31 ? [] : [0, 0.33, 0.66]) {
      const [pa, pc] = [a + (na - a) * t, cc + (nc - cc) * t];
      const len = Math.hypot(pa - mid[0], pc - mid[1]);
      const out = 1.7 + ((i * 3 + Math.round(t * 3)) % 3) * 0.8;
      const [ra, rc] = [pa + ((pa - mid[0]) / len) * out, pc + ((pc - mid[1]) / len) * out];
      const s = 1.3 + ((i + Math.round(t * 3)) % 3) * 0.3;
      if ((i + Math.round(t * 3)) % 4 === 3) c.flora('bush', ra, rc, { form: i % 2 ? 'round' : 'juniper', h: 1.3 * s, r: 1.1 * s, y: -0.1, tint: [0.28, 0.36, 0.3], jitter: 0.5, face: 'front' });
      else c.add('nt_reed', ra, rc, { keep: 0.5, tint: [0.28, 0.36, 0.3], jitter: 0.5, s, y: -0.1, walk: true, ground: true, face: 'front' });
    }
  });
  for (const [a, cc, id] of [[J - 2, 40, 'tp_vase_3'], [J - 2, -40, 'tp_vase_2'], [G - 6, 6.6, 'tp_vase_1'], [G - 6, -6.6, 'tp_vase_3']] as const) c.add(id, a, cc, { ...MOSS, s: 1.4, jitter: 0.2 });

  // Sarnath over the sea-wall: palace fronts, the dome of Zokkar's gardens and two lesser domes, tower-like temples, the greatest in the middle
  const far = -B - 6;
  for (const cc of [-37, 39]) c.add('ar_arcade', far, cc, { ...PALE, face: 'front', stretch: [1.1, 0.9, 1] });
  c.add('cs_temple', far - 8, -8, { ...PALE, s: 2.3, face: 'front' });
  for (const [a, cc, s] of [[far - 5, 20, 1.3], [far - 8, -56, 1.5]] as const) c.add('ay_dome', a, cc, { ...PALE, keep: 0.1, s, face: 'front' });
  for (const [a, cc, s] of [[far - 15, 7, 4.6], [far - 18, -24, 3.1], [far - 20, 31, 2.7], [far - 14, 55, 2.1]] as const) c.add('cs_temple_tower', a, cc, { ...PALE, keep: 0.2, s, face: 'front' });
  for (const [a, cc, s] of [[far - 4, -20, 1.7], [far - 6, 52, 1.4], [far - 12, -42, 2.2]] as const) {
    c.add('tp_tower_bot', a, cc, { ...PALE, s, face: 'front' });
    c.add('tp_tower_top', a, cc, { ...PALE, s: s * 1.1, y: 7.68 * s, face: 'front' });
    c.add('tp_tower_top', a, cc, { ...PALE, s: s * 0.8, y: 7.68 * s + 5.28 * s * 1.1, face: 'front', turn: 90 });
  }

  // the way in: a floor of flags from the gate to the ring, two braziers of green fire either side, reeds and lilies gathered along the road beyond
  c.add('tp_floor', (G + c.R + 3) / 2, 0, { ...MOSS, face: 'front', stretch: [4.4 / 2.4, 1, (G - c.R) / 2.4], y: 0.02, walk: true });
  for (const side of [-1, 1]) c.add('px_brazier', G - 7, side * 4.6, { y: 0, s: 1.5, tint: [0.3, 0.34, 0.32], keep: 0.4, lit: 'torch', hue: IB });
  for (let i = 0; i < 16; i++) {
    const a = G + 3 + (i % 8) * 2.1;
    const side = i < 8 ? -1 : 1;
    const cc = side * (6.5 + (i % 4) * 2.1);
    if (i % 3 === 2) c.flora('bush', a, cc, { form: i % 2 ? 'bracken' : 'round', h: 1.6, r: 1.3, tint: [0.28, 0.36, 0.3], jitter: 0.9, face: 'front' });
    else c.add('nt_reed', a, cc, { keep: 0.5, tint: [0.28, 0.36, 0.3], jitter: 0.9, s: 1.4, walk: true, ground: true, face: 'front' });
  }

  // what the water does: the green mist on it and climbing the sea-wall to the city, the weird lights over it, a green fire's embers at the towers, the light in the high temple's chamber
  c.emit({ at: [-55, -30], to: [-55, 30], y: [surfY + 0.1, surfY + 1.2], r: 16, rate: 6, life: [5, 8], size: [2.4, 4], grow: 1.6, colour: [0.45, 0.7, 0.6], alpha: 0.2, rise: 0.12, drift: 0.2, flow: { x: 0.3, z: 0.1 }, shape: 'wisp', reach: 130 });
  c.emit({ at: [-B, -42], to: [-B, 42], y: [1, 9], r: 3, rate: 4, life: [6, 10], size: [3, 5.5], grow: 1.8, colour: [0.4, 0.68, 0.56], alpha: 0.18, rise: 0.5, drift: 0.2, shape: 'wisp', reach: 150 });
  c.emit({ at: [-52, -28], to: [-52, 28], y: [surfY + 0.6, 4.5], r: 14, rate: 3.6, life: [4, 7], size: [0.12, 0.22], colour: [0.5, 1, 0.75], alpha: 0.8, rise: 0.12, drift: 0.5, shape: 'spark', glow: true, reach: 120 });
  for (const side of [-1, 1]) c.emit({ at: [G - 0.6, side * tower], y: [14, 16], r: 0.6, rate: 3, life: [2.4, 4], size: [0.1, 0.16], colour: [0.4, 1, 0.55], alpha: 0.8, rise: 1, drift: 0.3, shape: 'spark', glow: true, reach: 110 });
  c.emit({ at: [far - 15, 7], y: [39, 42], r: 1.6, rate: 5, life: [1.5, 3], size: [0.3, 0.6], grow: 1.2, colour: [0.17, 1, 0.63], alpha: 0.9, drift: 0.3, shape: 'spark', glow: true, reach: 220 });

  const outline: [number, number][] = [[G, -S], [G, S], [J, S], [J, W], [-B, W], [-B, -W], [J, -W], [J, -S]];
  return { outline, ahead: G, outer: 26, fogHeight: 4, ...ground };
};
