/**
 * Yaddith, and the laboratory of Zkauba the wizard ("Through the Gates of the Silver Key"; round 71 and 72: the alien pack's pylons, braced walls, bastions and passages thrown to a pale
 * metal; round 75: the engines of the city and the arcs between its pylons; 2026-11-28: what the tale names is stood in it). The text's Yaddith is "a dim, fantastic world whose five
 * multi-coloured suns, alien constellations, dizzily black crags, clawed, tapir-snouted denizens, bizarre metal towers, unexplained tunnels, and cryptical floating cylinders" Carter had
 * dreamt of, its "labyrinths of inexplicably fashioned metal under a blaze of diverse solar colour". So: five suns of five sizes hang over the back of the city, three in the horror's own
 * hues, one white, one dying; black crags stand far higher than the towers beyond the walls; plain cylinders of metal float about the court at heights no frame holds; a tunnel's barred
 * mouth opens in either side wall, pale slime at its lip, for the "primal tunnels that honeycombed the planet" where the wizards' spells keep "the bleached, viscous bholes", and outside
 * the front wall one of them has broken ground, two bleached loops of it, for the day Yaddith is "a dead world dominated by triumphant bholes". At the back, behind the horror, is the
 * "metal-walled laboratory": the "light-wave envelope" of "abnormally toughened metal" standing in its ring of light on a dais, consoles beside it and the tablets of Nhing in two ranks,
 * under the great frame of the back wall. The rest is the city as it stood: a court walled by braced panels with tall tapered pylons, a bastion at each back corner, passages overhead,
 * a covered bridge over the gate, the tower, hangar, depot, keep, engines and a craft beyond; bolts of green fire leap between the pylons' tops. Design, not text: the forms of the metal
 * buildings (the tale says only that they are bizarre), the arcs. The fog is held low so the pylons and the passages show over it. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { rectOutline, sky, wallRect } from './common';

const METAL: Put = { tint: [0.7, 0.72, 0.68], keep: 0.45 };
const DARK: Put = { tint: [0.46, 0.5, 0.48], keep: 0.45 };
const GREEN = [0.5, 1, 0.75] as const;
const ICE = [0.7, 0.85, 1] as const;
const BLACK: Put = { tint: [0.12, 0.12, 0.16], keep: 0.15 }; // the crags
const BLEACHED = [0.86, 0.84, 0.78] as const; // a bhole, and its slime
// the five suns: (c, metres up, half its breadth, colour): magenta, purple and green are the horror's hues; one is white, one dying
const SUNS: readonly (readonly [number, number, number, readonly [number, number, number]])[] = [[-41, 44, 3.4, [0.85, 0, 0.45]], [-21, 58, 2, [0.95, 0.95, 1]], [3, 50, 4.6, [0.17, 1, 0.63]], [24, 63, 2.6, [0.42, 0.05, 0.68]], [41, 40, 1.7, [0.42, 0.4, 0.46]]];
// the floating cylinders: (a, c, metres up to its foot, metres long)
const CYLINDERS: readonly (readonly [number, number, number, number])[] = [[30, 27, 8, 6], [30, -27, 12, 8], [-6, 31, 16, 5], [-10, -30, 10, 7], [-30, 19, 20, 6], [-31, -17, 13, 9], [54, 21, 15, 7]];

export const zkauba: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const [S, B] = [40, 36];
  const gate = h.gate.width / 2 + 0.9;
  const flank = gate + 1.5; // the gate's pylons' middles (their inner faces reach the gate's posts, so no body slips between)
  wallRect(c, 'ay_wall', G, S, B, flank + 2.3, { ...METAL, height: 8 });

  // the tall pylons: either side of the gate, at the front corners and along the sides; the bastions at the back corners (the tops of those the bolts leap between are kept)
  const tops: V3[] = [];
  const pylon = (a: number, cc: number, k: number, arc = false): void => {
    c.add('ay_pylon', a, cc, { ...METAL, face: 'front', s: k });
    if (arc) tops.push(sky(c, a, cc, 20 * k));
  };
  for (const side of [-1, 1]) {
    pylon(G, side * flank, 1.1, true);
    pylon(G, side * S, 1.0, true);
    c.add('ay_bastion', -B, side * S, { ...DARK, face: 'in', s: 1.0 });
    for (const [a, k, arc] of [[G - 14, 0.75, false], [G - 30, 0.9, true], [G - 44, 0.8, false], [G - 58, 1.05, true]] as const) pylon(a, side * S, k, arc);
    pylon(-B, side * 24, 0.85, true);
    pylon(G, side * (S + flank) / 2, 0.8);
    c.add('px_obelisk', G + 8, side * (flank + 9), { ...METAL, s: 0.8 }); // (the road's pale markers, outside the front wall)
  }

  // overhead: a covered bridge over the gate between its pylons, and passages from the back wall's top to the sides', across the court's back corners
  c.run('ay_passage', [G, -flank + 1.6], [G, flank - 1.6], { ...METAL, y: 11, walk: true, height: 4.4 });
  for (const side of [-1, 1]) {
    c.run('ay_passage', [-B + 2, side * 22], [-12, side * (S - 2)], { ...METAL, y: 6.6, walk: true, height: 4.4 });
    c.run('ay_passage', [G - 4, side * (S - 2)], [G - 28, side * (S - 2)], { ...METAL, y: 6.6, walk: true, height: 4.4 });
  }

  // the way in is kept by consoles and braced stands, the dishes stand on the back wall, listening
  for (const side of [-1, 1]) {
    c.add('ay_console', G - 9, side * 7.5, { ...DARK, face: 'front', turn: side * -18 });
    c.add('ay_stand', G - 17, side * 12.5, { ...DARK, face: 'front' });
    c.add('ay_antenna', -B + 1, side * 13, { ...DARK, face: 'in', y: 8, turn: side * 25 });
  }

  // behind the back wall: a great open frame against the sky with the tower of the city rising in it, a craft where it landed, and beyond the side walls the hangars, the depot, the keep and the engines
  c.add('ay_portal', -B - 2.4, 0, { ...METAL, face: 'in', s: 1.7 }); // (no collider of its own: a frame; and not laid to be walked over, so it stands)
  c.add('ay_tower', -B - 22, 0, { ...METAL, face: 'in', s: 1.0 });
  c.add('ay_tower', -B - 24, -34, { ...DARK, face: 'in', s: 0.8 });
  c.add('ay_craft', -B - 24, 33, { ...METAL, face: 'in', s: 0.8, ground: true });
  for (const [a, cc, id, s, tint] of [
    [-B - 13, -15, 'ay_dome', 1.2, METAL], [-B - 13, 15, 'ay_gantry', 1.1, DARK],
    [-6, S + 17, 'ay_hangar', 0.9, METAL], [14, -(S + 18), 'ay_depot', 0.8, DARK], [-26, S + 16, 'ay_generator', 1.0, DARK], [-27, -(S + 14), 'ay_keep', 1.0, METAL], [22, S + 15, 'ay_generator', 0.8, DARK],
  ] as const) c.add(id, a, cc, { ...tint, face: 'in', s });

  // the laboratory, at the back under the frame: the light-wave envelope in its ring of light on a dais, consoles at either hand, the tablets of Nhing in two ranks
  const lab = -B + 5.5;
  c.add('px_dais', lab, 0, { ...DARK, face: 'front', s: 1.15, walk: true, dye: { glow: [0.4, 0.6, 0.5] } });
  c.built('yad_envelope', lab, 0, { face: 'front', size: [3.2, 3.2, 9.5], y: 1.05, round: true }); // (2026-12-12: a spindle of toughened metal in three claws, three hoops of its light turning about it, a beam going up from its point; render/lore/shapesYaddith.ts)
  c.built('yad_ring', lab, 0, { face: 'front', size: [4, 0.36, 8], y: 1.82 }); // (about the same middle as the envelope's hoops, and clear of them)
  for (const side of [-1, 1]) {
    c.add('ay_console', lab - 2.6, side * 5.2, { ...DARK, face: 'front', turn: side * 24 });
    for (const [a, cc, s] of [[lab + 1.6, 8.2, 0.3], [lab - 1, 11.4, 0.36]] as const) c.add('px_monolith', a, side * cc, { ...DARK, s, face: 'in', dye: { glow: GREEN } });
    for (const [a, cc] of [[lab + 5, 13], [lab + 9, 15.5], [lab + 1.5, 15.2]] as const) c.built('yad_tablets', a, side * cc, { face: 'in', size: [1.6, 0.45, 2.4], tint: DARK.tint }); // the close-binned tablets of the wizards' lore
  }

  // the tunnels: a barred mouth in either side wall, half in the ground, pale slime at its lip
  for (const side of [-1, 1]) {
    c.add('sw_pipe_huge', 1, side * (S - 2.2), { ...DARK, keep: 0.3, face: 'in', s: 3, y: -1.6 });
    c.emit({ at: [1, side * (S - 6)], y: [0.1, 1.2], r: 2.6, rate: 1.6, life: [4, 7], size: [1.4, 2.4], grow: 1.4, colour: BLEACHED, alpha: 0.16, drift: 0.15, shape: 'wisp', reach: 90 });
    c.emit({ at: [1, side * (S - 5.6)], y: [0.05, 0.5], r: 2, rate: 1.4, life: [2, 3.4], size: [0.12, 0.22], colour: BLEACHED, alpha: 0.6, rise: 0.1, shape: 'bubble', reach: 70 });
  }
  // a bhole that has broken ground outside the front wall: two bleached loops of it, the greater nearer the gate
  c.built('yad_bhole', G + 13, -44, { face: 'in', turn: 18, size: [4.2, 4.2, 26], round: true }); // (2026-12-12: reared up out of the burst floor and bent over the front wall, feeling for the city, its round mouth of teeth hung over the court before the gate)
  c.add('px_root', G + 21, -66, { face: 'front', turn: -24, s: 2.3, y: -1.4, keep: 0, dye: { wood: BLEACHED } }); // (another loop of it, breaking ground further off)
  c.emit({ at: [G + 1, -34], y: [16, 20], r: 2.6, rate: 2.4, life: [1.6, 2.6], size: [0.14, 0.26], colour: BLEACHED, alpha: 0.8, gravity: 6, drift: 0.1, shape: 'disc', reach: 120 }); // (slime from the bhole's mouth, where it hangs over the wall)
  c.emit({ at: [G + 13, -58], to: [G + 13, -30], y: [0.2, 6], rate: 2, life: [5, 8], size: [2.4, 4], grow: 1.4, colour: BLEACHED, alpha: 0.14, drift: 0.2, shape: 'wisp', reach: 130 });

  // the black crags, dizzily high beyond the city, and the five suns over its back; the cylinders that float about the court
  for (const [i, [a, cc]] of ([[-57, 53], [-57, -54], [-34, 70], [-37, -71], [6, 72], [-4, -73]] as const).entries()) c.add(i % 2 ? 'px_shard' : 'px_spire', a, cc, { ...BLACK, face: 'in', height: 48 + (i % 3) * 9, s: i % 2 ? 7 : 3.4, y: -3, turn: i * 37 });
  for (const [i, [cc, y, s, glow]] of SUNS.entries()) {
    if (i === 4) c.add('px_sphere', -B - 22, cc, { y: y - s, s, face: 'front', dye: { glow }, keep: 0, walk: true, round: true }); // (the dying one, its corona gone)
    else c.built('car_sun', -B - 24, cc, { face: 'front', size: [s * 1.25, 1, s * 2.5], y: y - s * 1.25, tint: glow }); // (2026-12-12: a disc dull at its rim, its corona turning: render/lore/shapesCarcosa.ts)
  }
  for (const [i, [a, cc, y, len]] of CYLINDERS.entries()) {
    c.built('yad_cylinder', a, cc, { face: 'in', turn: i * 41, size: [0.75 + (i % 3) * 0.15, 0.9, len], y, v: i % 3 === 1 ? 1 : 0, tint: METAL.tint });
    if (i % 2 === 0) c.emit({ at: [a, cc], y: [y - 0.4, y + len + 0.4], r: 1.4, rate: 1.2, life: [2, 4], size: [0.08, 0.14], colour: ICE, alpha: 0.7, drift: 0.3, shape: 'spark', glow: true, reach: 100 });
  }

  // what hums: sparks at the pylons' tops, the bastions' breath, a green mist along the foot of the walls, a glow in the engines
  for (const side of [-1, 1]) {
    for (const [a, cc] of [[G, side * flank], [G, side * S]] as const) c.emit({ at: [a, cc], y: [20, 22], r: 3, rate: 2.6, life: [1.6, 3], size: [0.1, 0.16], colour: GREEN, alpha: 0.9, rise: 0.5, drift: 0.5, shape: 'spark', glow: true, reach: 110 });
    c.emit({ at: [-B, side * S], y: [19, 21], r: 1.6, rate: 2.4, life: [4, 6], size: [1.2, 2.2], grow: 2.2, colour: [0.6, 0.66, 0.62], alpha: 0.24, rise: 1, drift: 0.3, flow: { x: 0.3, z: 0.2 }, shape: 'wisp', reach: 110 });
    c.emit({ at: [-B + 8, side * (S - 7)], to: [G - 8, side * (S - 7)], y: [0.2, 1.4], rate: 2, life: [5, 8], size: [2, 3.4], grow: 1.4, colour: [0.35, 0.7, 0.5], alpha: 0.14, drift: 0.2, shape: 'wisp', glow: true, reach: 100 });
  }
  for (const [a, cc, y] of [[-26, S + 16, 7], [22, S + 15, 5.6], [-B - 22, 0, 40]] as const) c.emit({ at: [a, cc], y: [y, y + 1], r: 3, rate: 2.2, life: [1.6, 3], size: [0.12, 0.2], colour: GREEN, alpha: 0.85, rise: 0.6, drift: 0.5, shape: 'spark', glow: true, reach: 120 });

  // the power of the city: a bolt of green fire from one pylon's top to another's across the court, and, slower, from the tower and its brothers to the dishes
  const puff = { shape: 'spark', count: 8, size: [0.12, 0.22], life: [0.5, 1.1], colour: GREEN, alpha: 0.95, spread: 2.4, rise: 0.4, glow: true } as const;
  const dishes: V3[] = [sky(c, -B + 1, -13, 14), sky(c, -B + 1, 13, 14), sky(c, -B - 22, 0, 40), sky(c, -B - 24, -34, 32)];
  const signals = [
    { kind: 'arc', at: tops, every: [2.6, 5.5], thread: GREEN, core: [1, 1, 1], width: 0.42, puff },
    { kind: 'arc', at: dishes, every: [7, 13], thread: ICE, core: [1, 1, 1], width: 0.5, puff: { ...puff, colour: ICE, count: 12 } },
  ] as const;
  return { outline: rectOutline(G, S, B), ahead: G, outer: 30, fogHeight: 4, signals };
};
