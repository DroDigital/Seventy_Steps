/**
 * The hall of the Black Pharaoh (round 73's low black wall, its columns with their fires, the rods of the show and the two pyramids kept; docs/BOSS_PLACES.md). The text's own: in the
 * onyx castle "two columns of giant black slaves", "upon their heads were strapped vast helmet-like torches of glittering metal, from which the fragrance of obscure balsams spread in
 * fumous spirals", in their right hands "crystal wands", in their left "long, thin silver trumpets which they blew in turn", and "down the wide lane betwixt the two columns" the "tall,
 * slim figure with the young face of an antique Pharaoh, gay with prismatic robes and crowned with a golden pshent that glowed with inherent light" (The Dream-Quest of Unknown Kadath);
 * the man who "came out of Egypt" and showed a crowd what he had seen with instruments of glass and metal (Nyarlathotep); and the temple the Black Pharaoh built (The Haunter of the
 * Dark). So: the way in from the gate is the wide lane, a column of four black giants on either hand facing across it, each a whole slave (`nya_slave`, 2026-12-12): a helmet of
 * gold with its torch alight, a loincloth of shifting silk, a crystal wand in the right hand and in the left a silver trumpet that each lifts to his lips and lowers in turn; at the
 * back, beyond the wall, the temple's pylon of onyx stands over the court, and in its gateway the Pharaoh stands on his plinth (`nya_pharaoh`), young-faced, in robes banded with
 * every colour, crook and flail crossed on his breast, crowned with the double crown of red and white that glows with its own gold light; the
 * rods of the show stand on the dais before it, a spark climbing each, two obelisks beside them; a rank of seated stone watchers on plinths keeps either side, as the crowd sat. A
 * note rises from each trumpet's bell. The pylon, the obelisks and the watchers are designed from those hints: the throne-room of the text is lost to sight in its own
 * dark. The slaves' torches and the wall's are the only fires. Sparks climb the rods; ash goes by. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, column, polar, wallAbout } from './common';

const BASALT: Put = { tint: [0.17, 0.16, 0.2], keep: 0.3 };
const ONYX: Put = { tint: [0.1, 0.1, 0.14], keep: 0.2 };
const GILT: Put = { tint: [0.78, 0.62, 0.3], keep: 0.4 };
const SHADOW: Put = { tint: [0.3, 0.28, 0.36], keep: 0.3 };
const LANE = 7.6; // metres from the middle of the way in to each column of slaves
const GIANT = 3; // their scale: 6.3 m

export const nyarlathotep: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const gate = h.gate.width / 2 + 0.9;
  const near = (th: number): number => Math.cos(bearing(th) / 2) ** 10;
  const r = (th: number): number => G - 3 + 3 * near(th); // the wall comes out to the gate at the front
  const pts = polar(r, 44);
  wallAbout(c, 'tp_wall_mid', pts, gate, { ...BASALT, stretch: [1, 2.2, 6], height: 5, lap: 0.4 });

  // twelve columns of basalt stood from the wall, a bowl on each and a fire in every other; the two either side of the gate stand taller
  for (let i = 0; i < 12; i++) {
    const th = ((i + 0.5) * 2 * Math.PI) / 12;
    const tall = bearing(th) < 0.35;
    const [a, cc] = [Math.cos(th) * (r(th) - 1.6), Math.sin(th) * (r(th) - 1.6)];
    const top = column(c, a, cc, tall ? 4 : 3, { ...BASALT, s: 1.5 });
    c.add('px_brazier', a, cc, { ...GILT, s: 1.6, y: top, ...(i % 2 === 0 && { lit: 'torch' as const }), walk: true });
  }

  // the two columns of giant black slaves either side of the wide lane, facing across it: three within the gate and one without, a torch on each helmet, the wand and the trumpet in their hands
  for (const a of [G + 6, G - 4.6, G - 10, G - 15.4]) {
    for (const side of [1, -1]) {
      const cc = side * LANE;
      c.built('nya_slave', a, cc, { y: -0.08, face: side > 0 ? 'right' : 'left', size: [1.1, 0.9, 2.1 * GIANT], tint: [0.07, 0.06, 0.065], lit: 'torch', flame: a < G ? 1.4 : 1 }); // (render/lore/placesENyarlathotep.ts: his torch-helmet, wand, silk and trumpet)
      c.emit({ at: [a, cc - side * 2.6], y: [6.2, 6.6], r: 0.3, rate: 0.5, life: [1.6, 2.6], size: [0.45, 0.7], colour: [0.86, 0.88, 1], alpha: 0.85, rise: 0.9, drift: 0.3, shape: 'note', glow: true, reach: 110 }); // the trumpet's note
      if (a < G) c.emit({ at: [a, cc], y: [6.8, 7.4], r: 0.4, rate: 1.4, life: [3, 5], size: [0.7, 1.2], grow: 2.2, colour: [0.5, 0.46, 0.56], alpha: 0.22, rise: 1.1, drift: 0.35, shape: 'wisp', reach: 110 }); // the balsams' fume
    }
  }

  // the watchers: a rank of seated stone figures on plinths down either side, turned in on the middle, as the crowd sat at the show
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const th = 0.82 + i * 0.235;
      const [a, cc] = [Math.cos(th) * (G - 9.6), side * Math.sin(th) * (G - 9.6)];
      c.add('tp_col_base', a, cc, { ...BASALT, s: 0.8, stretch: [1, 0.52, 1.1], face: 'in' });
      c.add('fg_seat', a, cc, { ...SHADOW, s: 1.15 + ((i * 5) % 3) * 0.1, y: 0.95, face: 'in' });
    }
  }

  // the dais and the instruments of the show: four rods of metal, a spark climbing each; an obelisk either side
  const back = -(c.R + 5);
  c.add('tp_floor', back, 0, { ...BASALT, face: 'front', stretch: [11, 1.6, 4.2], walk: true });
  for (const [i, cc] of [-13, -9, 9, 13].entries()) c.add('px_rod', back + 1.5, cc, { tint: [0.62, 0.64, 0.74], keep: 0.5, s: 1, height: 13 + (i % 2) * 3 });
  for (const side of [-1, 1]) {
    c.add('px_obelisk', back - 3, side * 16, { ...ONYX, s: 1.25, height: 19, face: 'front' });
    c.add('px_brazier', back - 2, side * 5.4, { ...GILT, s: 2, lit: 'torch' });
  }

  // beyond the back of the wall: the pylon of the Black Pharaoh's temple, of onyx; in its gateway the young face, gilt, under the pshent; a black pyramid either side
  const pylon = -(G + 6);
  c.add('eg_pylon', pylon, 0, { ...ONYX, s: 0.62, face: 'front', y: -0.4 });
  const face = pylon + 5.6;
  for (const side of [-1, 1]) c.add('tr_statue_c', face, side * 9.6, { ...ONYX, s: GIANT, face: 'front' }); // (2026-12-14, the merge: a colossus before each tower of the pylon, as at the temples of the Nile; the last stand of a model the round's places had all let go)
  c.built('nya_pharaoh', face, 0, { face: 'front', size: [2.7, 2.2, 21] }); // the tall slim figure with the young face, in prismatic robes, the pshent glowing (render/lore/placesENyarlathotep.ts)
  for (const side of [-1, 1]) c.add('wk_pyramid', -(c.R + 10), side * 43, { ...BASALT, s: 0.6, face: 'in', y: -1.5, walk: true });

  // the gate: tall basalt columns framing the 12 m doors, seated colossi that watch the way, obelisks beyond them
  for (const side of [-1, 1]) {
    const top = column(c, G, side * (h.gate.width / 2 + 1.45), 3, { ...BASALT, s: 1.6 });
    c.add('px_brazier', G, side * (h.gate.width / 2 + 1.45), { ...GILT, y: top, s: 1.5, lit: 'torch', walk: true });
    c.add('fg_seat', G + 0.4, side * (gate + 3.4), { ...BASALT, s: 3.4, face: 'front' });
    c.add('px_obelisk', G + 6, side * (gate + 7.5), { ...BASALT, s: 1.3, face: 'front' });
  }

  // sparks up the rods; ash across the floor; a small cold light at the gate; the crown's own light
  for (const cc of [-13, -9, 9, 13]) c.emit({ at: [back + 1.5, cc], y: [1, 14], r: 0.6, rate: 5, life: [1.2, 2.4], size: [0.1, 0.2], colour: [0.78, 0.78, 1], alpha: 0.9, rise: 7, drift: 0.2, shape: 'spark', glow: true, reach: 140 });
  c.emit({ at: [0, 0], y: [0.3, 5], r: c.R + 6, rate: 5, life: [5, 9], size: [0.12, 0.22], colour: [0.5, 0.46, 0.58], alpha: 0.5, rise: -0.3, drift: 0.6, flow: { x: 0.5, z: 0.2 }, shape: 'spark', reach: 140 });
  c.emit({ at: [G - 3, 0], y: [0.6, 4], r: 3, rate: 1.6, life: [3, 5], size: [0.16, 0.3], colour: [0.8, 0.7, 1], alpha: 0.7, rise: 0.4, drift: 0.4, shape: 'rune', glow: true, spin: 0.5, reach: 110 });
  c.emit({ at: [face, 0], y: [19, 23], r: 1.6, rate: 4, life: [1.6, 3], size: [0.14, 0.26], colour: [1, 0.86, 0.56], alpha: 0.85, rise: 0.5, drift: 0.3, shape: 'spark', glow: true, reach: 160 });

  return { outline: pts, ahead: G, outer: 12, fogHeight: 4 };
};
