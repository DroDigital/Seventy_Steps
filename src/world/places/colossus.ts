/**
 * The temenos of the Sphinx, where the thing beneath the pyramids comes up to be fed ("Under the Pyramids" / "Imprisoned with the Pharaohs"; round 71's court and round 72's pylon, rebuilt 2026-11-28 toward the tale).
 * What the text says and what stands for it:
 * the hall "of Cyclopean columns", "mere bases of things that must each dwarf the Eiffel Tower", their middles "higher than human sight": the court's colonnade is colossal now, square shafts six metres through and thirty high down
 *   both sides under an architrave, two of them broken off, with stumps at the back; the plaques of the old reliefs hang between them;
 * the "great black aperture" to which the procession of Khephren and Nitokris brought its offerings, "flanked at right angles by two giant staircases whose ends were far away in shadow": a doorway twenty metres high in a
 *   taller face of wall at the back, black within, a stair of great blocks climbing away from it along the wall on either hand in two flights, jars and bowls of the offerings set down before it between two fires, a wind out of it;
 * "what huge and loathsome abnormality was the Sphinx originally carven to represent?": the Sphinx itself couches behind the wall beside the aperture, its head over it (the kit's weathered colossal head on a long back of sand-worn stone,
 *   two forepaws to the wall: a rough figure, no model has a sphinx), between the pyramids of Gizeh: three true pyramids (an obelisk's point drawn out, its shaft sunk), the Second behind on the right, in the place of round 72's stepped ones;
 * the gateway temple "nearly buried in sand": the drifts in the corners, against the walls and across the way in.
 * The pylon at the gate (Bruno Macchioni's, pack 24) with its fires and banners, the avenue of jars and braziers and the obelisks before it are the round's own: Gizeh has no pylon. The fight is on the sun-wheel of paving in the
 * middle; nothing solid stands in it. 2026-12-12: the Sphinx (its first face under the king's), the pyramids in their courses, the procession and the censers are built in code (render/lore/shapesColossus.ts). Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { rectOutline } from './common';

const SAND: Put = { tint: [0.84, 0.72, 0.52], keep: 0.3 };
const WORN: Put = { tint: [0.76, 0.66, 0.5], keep: 0.25 };
const DARK: Put = { tint: [0.5, 0.42, 0.32], keep: 0.15 };
const BLACK: Put = { tint: [0.02, 0.02, 0.03], keep: 0 };
const RELIEF = ['tp_door_sun', 'tp_door_moon'] as const;
const FLAGS = ['tp_flag_sun', 'tp_flag_moon', 'tp_flag_stars', 'tp_flag_eclipse'] as const;
const K = 2.6; // the columns' scale: a base 6.2 m through
const COURSE = 2.4 * K;
const SPHINX = 28; // metres behind the back wall the Sphinx's middle lies

/** A Cyclopean column: a base and `courses` shafts, with its capital or broken off below it. Returns its height. */
function shaft(c: Court, a: number, cc: number, courses: number, cap: boolean): number {
  c.add('tp_col_base', a, cc, { ...SAND, s: K, face: 'front' });
  for (let i = 0; i < courses; i++) c.add('tp_col_mid', a, cc, { ...SAND, s: K, face: 'front', y: COURSE * (1 + i) });
  if (cap) c.add('tp_col_top', a, cc, { ...SAND, s: K, face: 'front', y: COURSE * (1 + courses), walk: true });
  return COURSE * (1 + courses) + (cap ? 2.8 * K : 0);
}

/** A pyramid of Gizeh `w` metres square at (a, c), in its courses (render/lore/shapesColossus.ts): `v` 0 the Great, its point lost; 1 the Second, cased at its top; 2 the Third, its foot in granite. */
function pyramid(c: Court, a: number, cc: number, w: number, v: number): void {
  c.built('col_pyramid', a, cc, { face: 'front', size: [w / 2, w / 2, 0.64 * w], v, tint: SAND.tint, turn: v * 7 });
}

export const colossus: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const [S, B] = [c.R + 26, c.R + 26]; // (the court was 14 m about the fight's ring; the pylon is 85 m across, and the court stands before it)
  const gate = h.gate.width / 2 + 0.7;
  // The doorway's threshold is 6.3 m up the mesh and the lintel 18.74 m (the middle under the threshold is empty). A set piece is drawn 0.15 m into the ground, so this lands the threshold on the court the gate stands on. The fires and banners come down with the mesh.
  const DROP = 6.3 - 0.15;
  const [foot, crown] = [33, 38.6 - DROP]; // the towers reach 33 m either side of the gate's middle; the fires stand on their roofs, 38.6 m up the mesh (2026-12-22: they stood at 31.4, shut in under them)
  const wall: Put = { ...SAND, stretch: [1, 1, 2.6], height: 9 };

  // the wall, and the pylon that stands in its front
  c.run('tp_wall_mid', [G, -foot + 2], [G, -S], wall);
  c.run('tp_wall_mid', [G, foot - 2], [G, S], wall);
  c.run('tp_wall_mid', [G, S], [-B, S], wall);
  c.run('tp_wall_mid', [G, -S], [-B, -S], wall);
  c.run('tp_wall_mid', [-B, S], [-B, -S], { ...wall, height: 10 });
  c.add('eg_pylon', G, 0, { ...SAND, face: 'front', jitter: 0, y: -DROP });
  for (const side of [-1, 1]) {
    c.add('px_brazier', G, side * 19, { y: crown, s: 2.6, lit: 'fire', round: true });
    for (let i = 0; i < 2; i++) c.add(FLAGS[(i + (side > 0 ? 2 : 0)) % 4]!, G + 5.6, side * (12 + i * 14), { y: 7 - DROP, s: 3.4, face: 'front', walk: true });
    for (const cc of [12, 26]) c.add('ms_pole', G + 5.35, side * cc, { s: 2, height: 9.6, face: 'front' }); // and the masts they hang from, before the pylon's leaning face (2026-12-22: they hung on nothing)
    c.add('px_obelisk', G + 9, side * (gate + 9), { ...WORN, s: 1.0 });
  }

  // the avenue: vases either side, a brazier between each pair
  for (let a = G - 6; a > c.R + 4; a -= 5.2) for (const side of [-1, 1]) {
    c.add(a % 2 > 1 ? 'tp_vase_2' : 'tp_vase_3', a, side * 6.8, { ...WORN, s: 1.9, jitter: 0.2 });
    c.add('px_brazier', a - 2.6, side * 4.2, { s: 1.3, lit: 'fire', round: true });
  }

  // the Cyclopean columns down both sides, an architrave on those that stand whole, a carved plaque on the wall between each pair; two stumps at the back, either side of the stairs
  const at = S - 9;
  const rows: readonly (readonly [number, number, boolean])[] = [[-B + 12, 3, true], [-B + 29, 3, true], [-B + 46, 3, true], [-B + 63, 3, true]];
  let top = 0;
  for (const side of [-1, 1]) {
    for (const [i, [a, courses, cap]] of rows.entries()) {
      const broken = (side > 0 && i === 1) || (side < 0 && i === 3); // (one of each row is broken off: the left's second at two courses, the right's last at one)
      const hgt = shaft(c, a, side * at, broken ? (side > 0 ? 2 : 1) : courses, broken ? false : cap);
      if (!broken) top = hgt;
      if (i > 0) c.add(RELIEF[(i + (side > 0 ? 1 : 0)) % 2]!, a - 8.5, side * (S - 1.4), { ...WORN, face: side > 0 ? 'right' : 'left', s: 2.2, y: 0.6, walk: true });
    }
    // the architrave lies on the whole columns that stand next to one another
    if (side > 0) c.run('tp_beam', [-B + 43, side * at], [-B + 66, side * at], { ...WORN, s: K * 0.8, y: top - 0.6 });
    else c.run('tp_beam', [-B + 9, side * at], [-B + 49, side * at], { ...WORN, s: K * 0.8, y: top - 0.6 });
    shaft(c, -B + 12.5, side * 26, 0, false);
  }

  // the aperture: a doorway twenty metres high in a taller face of the back wall, black within, and the fires and offerings before it
  c.run('tp_wall_mid', [-B - 0.9, -15], [-B - 0.9, 15], { ...DARK, stretch: [1, 1, 3.4], height: 22 });
  c.add('tp_doorway', -B + 1.5, 0, { ...SAND, face: 'front', s: 3 });
  c.add('tp_wall_mid', -B + 0.7, 0, { ...BLACK, face: 'front', stretch: [10.4 / 2.4, 17.6 / 2.4, 1.2] });
  for (const side of [-1, 1]) c.add('px_brazier', -B + 9, side * 9.6, { s: 2, lit: 'fire', round: true });
  for (const [a, cc, id, s] of [[-B + 8, -4.4, 'tp_vase_3', 1.6], [-B + 9.6, -2, 'tp_vase_2', 1.4], [-B + 8.4, 0.6, 'tp_vase_3', 1.9], [-B + 9.8, 2.8, 'tp_vase_1', 1.6], [-B + 8, 4.8, 'tp_vase_2', 1.7]] as const) c.add(id, a, cc, { ...WORN, s, jitter: 0.2 });
  for (const [a, cc] of [[-B + 11.4, -3.2], [-B + 11.8, 0.4], [-B + 11.2, 3.6], [-B + 12.6, -1.2]] as const) c.add('bowl', a, cc, { ...WORN, s: 2.2, round: true });

  // the two giant staircases, at right angles to the way to it: two flights of great blocks along the wall on either hand, the second on its pier, climbing away into the corner (a block within the first: a body does not walk into its steps)
  const [sw, sh, sl] = [1.92 * 3, 2.76 * 3, 4.8 * 3];
  for (const side of [-1, 1]) {
    const from = 11.5;
    const a = -B + 1.1 + sw / 2;
    c.add('tp_stairs', a, side * (from + sl / 2), { ...SAND, face: side > 0 ? 'left' : 'right', s: 3 });
    c.add('tp_wall_mid', a, side * (from + sl * 0.7), { ...SAND, face: 'front', stretch: [(sl * 0.6) / 2.4, 1.6 / 2.4, (sw - 1) / 0.48] });
    c.add('tp_stairs', a, side * (from + sl * 1.5), { ...SAND, face: side > 0 ? 'left' : 'right', s: 3, y: sh });
    c.add('tp_wall_mid', a, side * (from + sl * 1.5), { ...DARK, face: 'front', stretch: [sl / 2.4, sh / 2.4, sw / 0.48] });
  }

  // the Sphinx behind the back wall, couched along it and seen from its flank over the wall, its head to the left (2026-12-12, render/lore/shapesColossus.ts): the king's face half fallen from what was cut first,
  // the aperture between its forepaws and their five heads, the fires on its wrists
  c.built('col_sphinx', -B - SPHINX, 12, { face: 'left', turn: 25, s: 1.2, tint: [0.82, 0.7, 0.5] }); // (turned a quarter toward the court: its two faces look over the back wall at the fight)

  // the pyramids of Gizeh beyond the walls: the Great behind the Sphinx's rump, the Second off the left wall, the Third off the right
  pyramid(c, -B - 28, -54, 46, 0);
  pyramid(c, -34, S + 27, 40, 1);
  pyramid(c, -18, -(S + 25), 30, 2);

  // the procession of Khephren and Nitokris to the aperture: composite mummies on their plinths in two files, the beasts' heads, their offerings borne up and their torches,
  // the king and the queen at their head (render/lore/shapesColossus.ts)
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const v = i === 0 ? (side > 0 ? 6 : 7) : (i * 2 + (side > 0 ? 1 : 0)) % 6;
    c.built('col_bearer', -B + 6.4 + i * 3.6, side * 7.2, { face: 'back', v, ...(i % 2 === 1 && { lit: 'torch' as const }), tint: [0.32, 0.3, 0.27] });
  }
  // censers hung on their chains from brackets let into the columns' inner faces
  for (const side of [-1, 1]) for (const [i, [a]] of rows.entries()) if (!((side > 0 && i === 1) || (side < 0 && i === 3))) c.built('col_censer', a, side * (at - 2.8), { y: 2.5, face: side > 0 ? 'right' : 'left', size: [0.7, 0.7, 7.5] }); // (2026-12-22: over the plinths: hung to the ground, their bowls were inside them)

  // the sand: drifts in the corners, against the walls and across the way in from the desert
  const drifts: readonly (readonly [number, number, number, number, number])[] = [
    [-B + 5, S - 6, 15, 3.8, 9], [-B + 5, -S + 6, 14, 3.4, 8], [14, S - 3.6, 12, 3, 7], [-20, -S + 3.6, 13, 3.2, 7], [G - 9, S - 5, 11, 2.6, 6],
    [-4, S + 8, 18, 4.4, 10], [G + 7, -S + 6, 16, 3.4, 9], [26, -S - 9, 17, 3.6, 9],
  ];
  for (const [i, [a, cc, w, hh, d]] of drifts.entries()) c.add('px_dune', a, cc, { tint: [0.85, 0.74, 0.54], keep: 0.35, stretch: [w / 12, hh / 3, d / 8], face: 'in', turn: i * 41 });

  // what moves in it: sand blown along the walls, the braziers' smoke, the wind out of the aperture, grains of the court's gold
  for (const side of [-1, 1]) c.emit({ at: [-B + 4, side * (S - 4)], to: [G - 8, side * (S - 4)], y: [0.2, 1.8], rate: 3.2, life: [4, 7], size: [1.4, 2.4], grow: 1.4, colour: [0.78, 0.66, 0.46], alpha: 0.16, drift: 0.2, flow: { x: 0, z: side * 0.9 }, shape: 'wisp', reach: 90 });
  for (const side of [-1, 1]) c.emit({ at: [G, side * 19], y: [crown + 1.5, crown + 2], r: 0.6, rate: 3, life: [4, 7], size: [1, 1.7], grow: 2.4, colour: [0.3, 0.26, 0.22], alpha: 0.26, rise: 1, drift: 0.2, flow: { x: -0.2, z: 0.3 }, shape: 'wisp', reach: 110 });
  c.emit({ at: [-B + 3, -4], to: [-B + 3, 4], y: [0.5, 12], r: 1.5, rate: 3.4, life: [4, 7], size: [2, 3.6], grow: 1.8, colour: [0.12, 0.1, 0.1], alpha: 0.3, drift: 0.3, flow: { x: c.f.x * 1.4, z: c.f.z * 1.4 }, shape: 'wisp', reach: 110 });
  c.emit({ at: [8, -S + 14], to: [8, S - 14], y: [0.4, 3], rate: 2.4, life: [3, 6], size: [0.07, 0.12], colour: [1, 0.82, 0.5], alpha: 0.6, drift: 0.5, rise: 0.15, shape: 'spark', glow: true, reach: 80 });
  return { outline: rectOutline(G, S, B), ahead: G, outer: 24, fogHeight: 4 };
};
