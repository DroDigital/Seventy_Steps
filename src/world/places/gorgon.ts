/**
 * Riverside, the de Russy plantation house, burned ("Medusa's Coil"; round 71, laid again 2026-11-28: the temple pack for its courses of stone, Bl4ckGh0st's
 * temple ruins for its broken walls and the stone people, Palmyra's columns for the portico, packs 01, 04, 19 and 40; docs/BOSS_PLACES.md). The text's own:
 * a house "of the classic, early nineteenth-century pattern, with two and a half stories and a great Ionic portico whose pillars reached up as far as the
 * attic and supported a triangular pediment", "one of the vast columns having rotted and fallen to the ground" and "the upper piazza or balcony" sagged low;
 * the gate between stone pillars and the drive of trees to it; the attic studio under its north skylight where the painting stood; the cellar where the
 * three were put under lime; other buildings that "had formerly stood near it"; and that the whole of it burned. So the house stands across the back of
 * the court, which is its lawn: the portico whole but for the fallen column, the front wall and its great doorway behind it, the rest burnt out to
 * chimneys, a scrap of the attic with the canvas still up on the rear wall. Designed from its hints: the kitchen's ruin and well to one side, the
 * cellar's hatch and the lime heaped by it to the other. The stone people on the porch and the drive are the game's own (the house's line), not the
 * tale's. 2026-12-12: the portico, its pediment, the fallen column, the roof's burnt frame, the canvas under the north light, Marceline's hair and the
 * great oaks bearded with moss are built in code (render/lore/shapesGorgon.ts). The fight is on the lawn; nothing solid stands in it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { rectOutline } from './common';

const CHAR: Put = { tint: [0.34, 0.31, 0.3], keep: 0.1 };
const MARBLE: Put = { tint: [0.74, 0.7, 0.66], keep: 0.35 };
const BURNT: Put = { tint: [0.2, 0.17, 0.16], keep: 0.1 };
const STONE_PEOPLE: Put = { tint: [0.62, 0.6, 0.58], keep: 0.4 };
const FIGURES = ['tr_statue_a', 'tr_statue_b', 'tr_statue_c', 'tr_statue_d', 'tr_statue_e'] as const;
const COLUMN = 10.6; // metres: a column of the portico, to the attic (its kit's height, data/lore/kitsPlacesB.ts)

/** The house across the back: the portico on `cols`, the front wall on `front`, `wide` to either side, its rear the court's back wall at `-B`. */
function house(c: Court, cols: number, front: number, wide: number, B: number): void {
  const porch = (cols + front) / 2;
  // the portico (2026-12-12, built in code, render/lore/shapesGorgon.ts): six Ionic columns of painted wood on brick plinths, the fifth rotted and fallen along the porch's edge,
  // the entablature and the pediment with its fanlight laid on their heads, sagging where the fifth was and burnt through at its far end; the porch's ceiling behind it
  for (const [i, cc] of [-11, -6.6, -2.2, 2.2, 6.6, 11].entries()) if (i !== 4) c.built('rv_column', cols, cc, { face: 'front', v: i === 5 ? 1 : 0 });
  c.built('rv_column_fallen', cols + 1.5, 7.6, { face: 'front', turn: 4 });
  c.built('rv_pediment', cols, 0, { face: 'front', y: COLUMN, v: 0.254 });
  c.add('fh_floor', (cols + front) / 2 - 0.6, 0, { ...CHAR, face: 'front', stretch: [26.4, 1.2, cols - front - 0.4], y: COLUMN + 0.9, walk: true });
  c.add('tp_floor', porch, 0, { ...CHAR, stretch: [26.4 / 2.4, 1, (cols - front + 1.4) / 2.4], y: 0.02, walk: true, face: 'front' });
  // the upper piazza: what is left of it hangs between the wall and three posts at one end, and a beam of it leans where it broke
  c.add('fh_floor', porch, -8, { ...BURNT, stretch: [8.6, 1.6, 4.4], y: 4.8, face: 'front' });
  for (const [cc, id] of [[-11.8, 'tr_pillar_tall'], [-8, 'tr_pillar_tall'], [-4.2, 'tr_pillar_tall_b']] as const) c.add(id, porch + 1.7, cc, { ...MARBLE, height: id === 'tr_pillar_tall' ? 4.8 : 3.2, stretch: [0.7, 1, 0.7] });
  c.add('fh_beam_lean', porch, -2.4, { ...BURNT, face: 'front', s: 2.6, y: 2 });
  // the front wall: two storeys of windows about the great doorway, the upper storey gone over the door and the far end
  c.run('tp_wall_win', [front, -wide], [front, -2.65], CHAR);
  c.run('tp_wall_win', [front, 2.65], [front, wide], CHAR);
  c.add('tp_doorway', front, 0, { ...CHAR, face: 'front' });
  c.run('tp_wall_win', [front, -wide], [front, -4.6], { ...CHAR, y: 4.8 });
  c.run('tp_wall_win', [front, 4.6], [front, 9.6], { ...CHAR, y: 4.8, height: 3.4 });
  // the ends: half of each wall stands, a gap, and a broken stretch to the rear wall (a way through either end as well as the door)
  for (const side of [-1, 1]) {
    c.run('tp_wall_win', [front, side * wide], [-B, side * wide], { ...CHAR, to: 0.5 });
    c.run('tr_wall_win_b', [front, side * wide], [-B, side * wide], { ...CHAR, from: 0.76, stretch: [1, 1.5, 1.2] });
    c.add('px_chimney', -B + 3.4, side * (wide - 4.2), { height: 15, tint: [0.2, 0.18, 0.18], keep: 0.1 });
  }
  // inside: beams down, rubble, and on the rear wall what is left of the attic: a few boards of its floor, the skylight's frame, and the canvas
  for (const [a, cc, t, id] of [[-B + 4, 6, 20, 'fh_beam_drop'], [-B + 5.5, -5, 100, 'fh_beam_lean'], [-B + 3, -1, 50, 'fh_beam_drop']] as const) c.add(id, a, cc, { ...BURNT, face: 'front', s: 2.4, turn: t });
  for (const [a, cc] of [[-B + 5, 9], [-B + 6.5, -8], [-B + 3, 3], [front - 1.4, -12], [front - 2, 11.5]] as const) c.add('tp_rubble_2', a, cc, { ...CHAR, s: 1.6, jitter: 0.5, walk: true, turn: a * 17 });
  c.add('fh_floor', -B + 2.4, -4, { ...BURNT, stretch: [9, 1.6, 4], y: 8.3, face: 'front' });
  // the roof burnt to its frame over the half storey, the studio's north light in its rear slope, and under the light Marsh's canvas still on its easel
  c.built('rv_rafters', (front - B) / 2, 0, { face: 'front', y: 8.6, size: [15.8, (B + front) / 2 + 0.3, 5.2] });
  c.built('rv_painting', -B + 2.6, -5.5, { face: 'front', y: 8.54, glow: 'magenta' });
  // Marceline's hair, out of an upper window by the door and down over the porch in coils, its ends lifting
  c.built('rv_hair', front + 2.3, 4.4, { face: 'front' });
  c.add('rh_shutter', -B + 1.3, 0, { tint: [0.1, 0.08, 0.12], keep: 0.1, face: 'front', s: 1.25, y: 8.5 });
  c.add('rh_window', -B + 0.9, 0, { ...BURNT, face: 'front', s: 1.5, y: 11.2 });
}

export const gorgon: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const [S, B] = [c.R + 12, c.R + 16];
  const gate = h.gate.width / 2 + 0.9;
  const [cols, front, wide] = [-(c.R + 2.4), -(c.R + 7.2), 15.6];
  const garden: Put = { ...CHAR, stretch: [1, 1, 2.2], height: 3.2 };

  // the garden wall all round, and the house's own rear wall across the back of it
  c.run('tp_wall_mid', [G, -gate], [G, -S], garden);
  c.run('tp_wall_mid', [G, gate], [G, S], garden);
  for (const side of [-1, 1]) {
    c.run('tp_wall_mid', [G, side * S], [-B, side * S], garden);
    c.run('tp_wall_mid', [-B, side * S], [-B, side * wide], garden);
  }
  c.run('tp_wall_mid', [-B, wide], [-B, -wide], { ...CHAR, stretch: [1, 1, 2.4], height: 8.4 });
  // the gate's stone pillars, tall enough to frame the 4.6 m doors and their fog, a lamp on each
  for (const side of [-1, 1]) {
    c.add('tr_pillar', G, side * (h.gate.width / 2 + 0.72), { ...MARBLE, stretch: [1.6, 1, 1.8], height: 5, face: 'front' });
    c.add('lantern', G, side * (h.gate.width / 2 + 0.72), { y: 5, s: 2, lit: 'lamp', round: true });
  }
  house(c, cols, front, wide, B);

  // the drive: its trees dead on either hand from the gate to the lawn, and two more by the garden wall
  for (const side of [-1, 1]) {
    for (const [a, cc, form, hgt] of [[G - 3.6, 8.2, 'blasted', 10.2], [G - 10.4, 8.8, 'dead', 10.8]] as const) c.flora('tree', a, side * cc, { form, h: hgt, tint: BURNT.tint, face: 'front', turn: a * 31 * side });
    // the great oaks of the grounds, dead since the burning and bearded with moss that stirs (render/lore/shapesGorgon.ts)
    for (const [a, cc, s, t] of [[G - 9, 23.5, 1, 20], [2, 31.4, 1.15, 75], [-B - 7, 26, 1.25, 140]] as const) c.built('rv_oak', a, side * cc, { face: 'front', turn: t * side, s });
  }

  // the kitchen that stood by the house: its front wall with the doorway, a corner, its chimney, and the well before it
  const [kf, k0, k1] = [front + 1.2, 21.6, 31];
  c.run('tr_wall_win_b', [kf, k0], [kf, k0 + 3.2], { ...CHAR, stretch: [1, 1.6, 1.2] });
  c.add('tr_arch', kf, k0 + 5.2, { ...CHAR, face: 'front', s: 1.7 });
  c.run('tr_wall_b', [kf, k0 + 7.2], [kf, k1], { ...CHAR, stretch: [1, 1.4, 1.2] });
  c.run('tr_wall_win_b', [kf, k1], [-B + 1, k1], { ...CHAR, to: 0.55, stretch: [1, 1.6, 1.2] });
  c.add('px_chimney', -B + 2.6, 26.4, { height: 10.5, tint: [0.2, 0.18, 0.18], keep: 0.1 });
  c.add('wk_well', kf + 5.4, 24, { tint: [0.34, 0.31, 0.3], keep: 0.2 });
  for (const [a, cc, hh] of [[kf + 4.2, 29.6, 3.4], [kf + 8, 29.2, 1.6]] as const) c.add('hs_col_mid', a, cc, { ...BURNT, s: 0.72, height: hh }); // the kitchen gallery's posts, burnt to stumps
  for (const [a, cc, id] of [[kf + 1.6, 27.6, 'tr_pillar_vb'], [kf - 2.4, 24.4, 'tr_pillar_b']] as const) c.add(id, a, cc, { ...MARBLE, jitter: 0.3, stretch: [1.4, 1, 1.4], turn: a * 37, walk: true });

  // the cellar at the other end: a broken wall about its hatch, and the lime heaped by it with the casks and the spade
  const cf = front + 0.6;
  c.run('tr_wall_b', [cf - 6.4, -21.4], [cf - 6.4, -30.6], { ...CHAR, stretch: [1, 0.8, 1.2] });
  c.add('tr_arch_b', cf - 6.4, -20.2, { ...CHAR, face: 'front', s: 1.6 });
  for (const cc of [-24.2, -26.1]) c.add('ms_pallet', cf - 3.4, cc, { ...BURNT, face: 'front', s: 1.5, walk: true });
  c.add('px_dune', cf + 0.6, -27.4, { tint: [0.86, 0.85, 0.8], keep: 0.08, s: 0.3, yaw: 0.5 });
  c.add('shovel_dirt', cf - 0.6, -24.6, { tint: [0.8, 0.79, 0.75], keep: 0.3, yaw: 2.2 });
  for (const [a, cc] of [[cf + 2.4, -24.6], [cf + 2.8, -25.9]] as const) c.add('rn_barrel', a, cc, { ...CHAR, s: 1.2, jitter: 0.15 });

  // the stone people: on the porch between the columns, at its end, and a few on the drive; none on the lawn
  const porch = (cols + front) / 2;
  const at: readonly (readonly [number, number, number])[] = [[porch, -9.2, 0], [porch + 0.4, -4.4, 4], [porch + 0.5, 9.4, 3], [porch, 13.4, 1], [front + 1.3, 1.5, 4], [G - 6.5, 12.4, 0], [G - 12.5, -12.6, 1], [G - 15, 13.6, 3]];
  for (const [i, [a, cc, k]] of at.entries()) c.add(FIGURES[k]!, a, cc, { ...STONE_PEOPLE, face: i % 3 === 0 ? 'front' : 'in', turn: (i * 47) % 70 - 30, s: 1.08, jitter: 0.2 });
  for (const [a, cc, id] of [[cols + 0.2, -13.6, 'tp_vase_3'], [cols + 0.2, 13.6, 'tp_vase_2'], [G - 4, 6, 'tp_vase_1'], [G - 4.4, -6.5, 'tp_vase_3']] as const) c.add(id, a, cc, { ...CHAR, s: 1.3, jitter: 0.3 });
  c.add('wk_horse', G - 15.5, -9.4, { ...STONE_PEOPLE, face: 'in', turn: 25, s: 0.95 }); // (web parts, docs/WEB_PARTS.md): a horse reared on its plinth by the drive, a knight on his knee at the porch's end, figures in the garden wall's corners
  c.add('wk_knight', cols + 1.4, -16.4, { ...STONE_PEOPLE, face: 'in', turn: -20 });
  for (const side of [-1, 1]) c.add('wk_statue', G - 3.4, side * (S - 3.6), { ...STONE_PEOPLE, face: 'in', turn: side * 25 });

  // what still lifts from it: embers along the front wall, the chimneys' smoke, ash across the lawn from the porch, and a few sparks of no honest colour before the canvas
  c.emit({ at: [front - 1, -wide + 1], to: [front - 1, wide - 1], y: [0.6, 6], rate: 4.4, life: [2, 4], size: [0.1, 0.18], colour: [1, 0.55, 0.22], end: [0.8, 0.2, 0.1], alpha: 0.9, rise: 0.8, drift: 0.35, shape: 'spark', glow: true, reach: 90 });
  for (const side of [-1, 1]) c.emit({ at: [-B + 3.4, side * (wide - 4.2)], y: [15, 15.5], r: 0.6, rate: 3, life: [4, 6], size: [0.9, 1.5], grow: 2.4, colour: [0.22, 0.2, 0.2], alpha: 0.3, rise: 0.9, drift: 0.2, flow: { x: 0.3, z: 0.2 }, shape: 'wisp', reach: 110 });
  c.emit({ at: [porch, -S + 6], to: [porch, S - 6], y: [0.3, 3.5], rate: 3, life: [4, 7], size: [0.1, 0.2], colour: [0.6, 0.58, 0.56], alpha: 0.6, drift: 0.3, flow: { x: 0.8, z: 0 }, shape: 'disc', reach: 90 });
  c.emit({ at: [-B + 2.6, -5.5], y: [8.8, 11], r: 1.2, rate: 1.6, life: [2, 3.4], size: [0.08, 0.14], colour: [0.85, 0.1, 0.5], alpha: 0.7, rise: 0.3, drift: 0.2, shape: 'spark', glow: true, reach: 80 });
  return { outline: rectOutline(G, S, B), ahead: G, outer: 12, fogHeight: 3.6 };
};
