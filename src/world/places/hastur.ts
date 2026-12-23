/**
 * The theatre of Carcosa (round 71; round 72: Marin Pette's Roman theatre of Palmyra, the cavea cut into wedges, and its columns, with the stage curtains of mynameismary's theatre
 * weathered yellow, pack 08's arch and flags, a mask made in code, docs/BOSS_PLACES.md; 2026-11-28: Carcosa and Hali stood about it). Lovecraft only names them ("Hastur ... the Lake of
 * Hali ... the Yellow Sign", "The Whisperer in Darkness"); the place is Chambers's, whom he took them from ("The King in Yellow"): "Along the shore the cloud waves break, / The twin suns
 * sink behind the lake, / The shadows lengthen / In Carcosa", "the towers of Carcosa rose behind the moon", "the Pallid Mask", "where flap the tatters of the King". The fight is the
 * stage of the play. Fourteen wedges of the old bowl stand about it, their tiers rising away from the floor, a wall of chords closing them all round; the front's three are left out,
 * where the way in runs between the tiers; one at the back, where a stage house closes the ring: a raised floor, a proscenium arch with masks along its crown, the Pallid Mask the
 * greatest of them, the King's seat before it, and behind it the theatre's columns with the curtains hung yellow and torn between them and his tatters on the tall ones. Behind the
 * stage lies the lake of Hali, flat and black, cloud breaking on its shore, and on its far side the twin suns are half sunk, their heads seen over the theatre's rim at either hand of
 * the stage; at the back's left hand a pale moon hangs, and the towers of Carcosa stand behind it; more of the city's spired towers rise beyond the rim. On the tiers a restrained
 * audience sits, pale and still, and spectral eyes open among the rows. Design, not text: the theatre itself (the play is the text's; its house is the game's), the black ring over the
 * stage ("black stars rise"). The lake is a sheet and its cloud, not water (no ground is shaped here). The fog is held low so the tiers show over it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { column } from './common';

const STONE: Put = { tint: [0.74, 0.7, 0.8], keep: 0.5 };
const GHOST: Put = { tint: [0.72, 0.74, 0.9], keep: 0.3 };
const CLOTH: Put = { tint: [0.9, 0.76, 0.34], keep: 0.75 }; // the curtains, weathered yellow
const RAD = Math.PI / 180;
const [MID, WALL] = [40.3, 52]; // the wedge's middle, and the apothem of the wall of chords behind its outer face (the face stands 51.07 m out)
const CORNER = WALL / Math.cos(10 * RAD); // a chord's corner, 10 degrees either side of a wedge's axis
const TIER = (r: number): number => 3.9 - 0.36 * (MID - r); // the height of the tiers at a radius (a little under their treads)

export const hastur: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const gate = h.gate.width / 2 + 0.9;
  const polar = (rad: number, deg: number): [number, number] => [Math.cos(deg * RAD) * rad, Math.sin(deg * RAD) * rad];

  // the wedges: all but the front's (the way in) and the back's (the stage house); each has its wall of one chord behind its outer face
  const wedges: number[] = [];
  for (let i = 2; i < 17; i++) if (i !== 9) wedges.push(i * 20); // (the front's three are left out: the way in is a fan, opening as it goes in, and the stake and candle stand clear in it)
  for (const deg of wedges) {
    c.add('hs_cavea', ...polar(MID, deg), { ...STONE, face: 'in' });
    c.run('tp_wall_mid', polar(CORNER, deg - 10), polar(CORNER, deg + 10), { ...STONE, stretch: [1, 3.8, 4], height: 9 });
  }

  // the passage's mouth: a wall from each wedge's corner in to the gate, capped by tall piers framing the 10 m gate
  for (const side of [-1, 1]) {
    const [a, cc] = polar(CORNER, 30);
    c.run('tp_wall_mid', [G, side * gate], [a, side * cc], { ...STONE, stretch: [1, 3.8, 4], height: 9 });
    column(c, G, side * (h.gate.width / 2 + 1.35), 3, { ...STONE, s: 1.45 });
    c.add('px_brazier', G - 9, side * 4.1, { y: 0, s: 1.6, tint: [0.4, 0.38, 0.46], keep: 0.4, lit: 'torch' });
    c.add('px_brazier', G - 17, side * 4.9, { y: 0, s: 1.6, tint: [0.4, 0.38, 0.46], keep: 0.4, lit: 'torch' });
    c.add(side > 0 ? 'tp_flag_eclipse' : 'tp_flag_moon', G - 1.4, side * (gate + 0.7), { y: 3.2, face: 'front', turn: 180, stretch: [1, 1.6, 1], s: 1.8, walk: true });
  }

  // lamps along the fan's edge, on posts
  for (const side of [-1, 1]) for (const [a, cc] of [[G + 1.8, gate + 1.6], [G - 21, 9.5]] as const) c.add('lightpost', a, side * cc, { lit: 'lamp', tint: [0.7, 0.68, 0.8], keep: 0.4 });

  // the stage house: the back's chord closing the gap (taller than the rest), a raised floor in two widths, the proscenium arch with masks along its crown, the theatre's tall columns
  // either side, and behind the arch a row of its middle columns with the curtains hung yellow between them against the wall
  const sw = WALL * Math.tan(10 * RAD) + 0.2;
  c.run('tp_wall_mid', [-WALL, -sw], [-WALL, sw], { ...STONE, stretch: [1, 5.6, 4], height: 13.4 });
  c.add('tp_floor', -38, 0, { ...STONE, face: 'front', y: -0.25, stretch: [13.2 / 2.4, 1, 8 / 2.4] });
  c.add('tp_floor', -47, 0, { ...STONE, face: 'front', y: -0.25, stretch: [17.6 / 2.4, 1, 10 / 2.4] });
  c.add('tp_arch', -41, 0, { ...STONE, face: 'front', s: 4.2 });
  c.add('wk_throne', -36.4, 0, { tint: [0.95, 0.8, 0.38], keep: 0.1, face: 'front', y: 0.25 }); // the King's seat, on the stage floor before the arch (web part, docs/WEB_PARTS.md)
  c.add('px_ring', -58, -14, { y: 22, s: 2, face: 'front', tint: [0.12, 0.1, 0.16], keep: 0.3, walk: true }); // the black sun the way's omen names, risen over the lake
  for (const side of [-1, 1]) {
    c.add('tp_flag_eclipse', -37.6, side * 5.3, { ...GHOST, face: 'front', stretch: [3, 3.4, 1], y: 2.4, walk: true });
    c.add('ms_pole', -37.85, side * 5.3, { ...GHOST, s: 1.5, height: 10.8, face: 'front' }); // (2026-12-22: the mast it hangs from)
    c.add('hs_col_tall', -44.8, side * 6.9, { ...STONE });
    c.add(side > 0 ? 'tp_flag_moon' : 'tp_flag_eclipse', -43.4, side * 6.9, { face: 'front', s: 2.2, stretch: [1, 2.3, 1], y: 6.4, dye: { cloth: [0.9, 0.76, 0.34] }, keep: 0.3, walk: true }); // (the tatters of the King)
    c.add('px_brazier', -35.6, side * 5.7, { y: 0, s: 1.4, tint: [0.4, 0.38, 0.46], keep: 0.4, lit: 'torch' });
  }
  for (const cc of [-5.4, -1.8, 1.8, 5.4]) c.add('hs_col_mid', -49.4, cc, { ...STONE });
  c.run('tp_beam', [-50.6, -8.4], [-50.6, 8.4], { ...STONE, y: 11, stretch: [1, 0.55, 0.3] }); // (2026-12-22: the beam the curtains hang from)
  for (const [i, cc] of [-3.6, 0, 3.6].entries()) c.add('hs_curtain', -50.6, cc, { ...CLOTH, face: 'front', stretch: [0.22, 0.9 + (i % 2) * 0.1, 1], y: 0.4, walk: true });
  // (the masks sit on what is left of the arch's crown, down its broken slope; 2026-12-22: they stood in a level row over it, on nothing)
  for (const [i, [cc, y]] of ([[-5.4, 12.1], [-2.7, 11.55], [0, 10], [2.7, 7.5]] as const).entries()) c.add('px_mask', -41, cc, { y, s: 2.2 + (i % 2) * 0.5, face: 'front', tint: [0.9, 0.86, 0.72], keep: 0.8, walk: true });
  // the King himself, as the play hangs him over its stage (2026-12-12): two masts and a yard behind the proscenium, and from the yard the Pallid Mask in its hood under a
  // diadem, the yoke of his shoulders and his tatters streaming down behind the arch's opening, scalloped and stirring, the Sign worked in the broadest; nothing in the robe
  c.built('car_king', -47.4, 0, { face: 'front', size: [5.6, 1, 19.5] });

  // the audience: on the tiers, a few in each wedge, seated in the colour of the dust, turned to the floor
  let n = 0;
  for (const [i, deg] of wedges.entries()) {
    if (i % 3 === 2) continue;
    for (const r of i % 2 ? [35.4, 42] : [37.5, 46]) {
      const off = ((n++ * 7) % 9) - 4;
      const [a, cc] = polar(r, deg + (r < 39 ? (off < 0 ? -4.4 + off * 0.5 : 4.4 + off * 0.5) : off)); // (2026-12-22: a wedge's lower tiers part about its middle for the way down: whoever sat there sat on the air)
      c.add('fg_seat', a, cc, { ...GHOST, y: TIER(r), face: 'in', s: 1.1, walk: true });
    }
  }
  // the towers of the city, beyond the rim: slender, spired, no two of a height
  for (const [i, deg] of [58, 128, 232, 302].entries()) c.add('cs_temple_tower', ...polar(CORNER + 11, deg), { ...STONE, face: 'in', s: 2.6 + ((i * 3) % 4) * 0.22 });

  // behind the stage: the lake of Hali, flat and black, the twin suns half sunk on its far shore, and at the left hand the moon with the towers of Carcosa behind it
  c.add('tp_floor', -67, 0, { tint: [0.07, 0.07, 0.11], keep: 0, face: 'front', stretch: [54 / 2.4, 1, 21 / 2.4], walk: true });
  // (2026-12-12: render/lore/shapesCarcosa.ts) the twin suns sinking behind the lake, each more than half under the far shore, its corona turning; the black stars risen
  // over them, turning, blacker than the sky; the towers of Carcosa on the far shore with the moon hung before them; the cloud waves breaking along Hali's near shore
  for (const [side, v, r, sink] of [[1, 0, 15, 5], [-1, 1, 12, 4]] as const) c.built('car_sun', -80, side * 26, { face: 'front', size: [r, 1, r * 2], y: -sink, v });
  for (const [a, cc, y, r] of [[-70, -3, 34, 2.4], [-76, 12, 42, 1.8], [-66, 22, 30, 1.4], [-80, -24, 38, 2], [-62, -16, 46, 1.2], [-84, 3, 50, 1.6]] as const) c.built('car_blackstar', a, cc, { face: 'front', size: [r, 0.4, r * 2], y });
  c.built('car_towers', -85.5, 2, { face: 'front', size: [22, 8, 62], y: -2, v: 1 }); // (risen over the stage wall, the King's effigy before them)
  c.built('car_towers', -76, -34, { face: 'front', turn: 24, size: [14, 6, 40], y: -2 });
  c.built('car_waves', -64.5, 0, { face: 'front', size: [26, 9, 2], y: 0.05 });
  for (const [a, cc, k] of [[-75, 37, 3.4], [-73, -42, 4.1]] as const) c.add('cs_temple_tower', a, cc, { ...GHOST, face: 'front', s: k, y: -1 });
  c.emit({ at: [-58, -26], to: [-58, 26], y: [0.1, 1.6], rate: 5, life: [6, 10], size: [3.4, 6], grow: 1.5, colour: [0.8, 0.78, 0.86], alpha: 0.18, drift: 0.2, flow: { x: 0.5, z: 0 }, shape: 'wisp', reach: 150 });
  c.emit({ at: [-74, -24], to: [-74, 24], y: [0.1, 1.2], rate: 3, life: [7, 11], size: [4, 7], grow: 1.4, colour: [0.7, 0.68, 0.78], alpha: 0.14, drift: 0.2, flow: { x: 0.4, z: 0.1 }, shape: 'wisp', reach: 150 });

  // what moves: a pale light among the seats, dust on the stage, the braziers' sparks, and eyes opening in the rows (the audience that is not there)
  c.emit({ at: [0, 0], y: [5, 10], r: MID, rate: 3.2, life: [4, 7], size: [0.14, 0.26], colour: [0.85, 0.8, 1], alpha: 0.7, rise: 0.2, drift: 0.4, shape: 'spark', glow: true, reach: 120 });
  c.emit({ at: [0, 0], y: [0.2, 2.2], r: c.R, rate: 3.4, life: [5, 8], size: [2, 3.6], grow: 1.4, colour: [0.74, 0.7, 0.62], alpha: 0.12, drift: 0.3, flow: { x: 0.5, z: 0.5 }, shape: 'wisp', reach: 110 });
  for (const deg of [50, 100, 140, 220, 260, 310]) {
    const at = polar(40, deg);
    c.emit({ at, y: [2.6, 6.4], r: 7, rate: 0.9, life: [3, 5.5], size: [0.26, 0.42], colour: [1, 0.86, 0.38], end: [0.9, 0.6, 0.2], alpha: 0.6, rise: 0.05, drift: 0.12, shape: 'eye', glow: true, reach: 110 });
    c.emit({ at, y: [2.2, 5.2], r: 8, rate: 1.4, life: [4, 7], size: [1.6, 2.6], grow: 1.2, colour: [0.82, 0.72, 0.38], alpha: 0.1, rise: 0.25, drift: 0.2, shape: 'wisp', reach: 100 });
  }
  for (const side of [-1, 1]) c.emit({ at: [G - 13, side * 4.5], y: [1.4, 4], r: 4, rate: 2.2, life: [2.4, 4], size: [0.1, 0.16], colour: [1, 0.7, 0.4], alpha: 0.8, rise: 0.7, drift: 0.3, shape: 'spark', glow: true, reach: 90 });
  const outline: [number, number][] = [[G, 0], ...Array.from({ length: 16 }, (_, k) => polar(CORNER, 30 + k * 20))]; // (the passage's walls run from the gate to the corners at 30 degrees either side)
  return { outline, ahead: G, outer: 28, fogHeight: 4 };
};
