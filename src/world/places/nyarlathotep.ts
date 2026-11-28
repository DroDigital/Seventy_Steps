/**
 * The hall of the Black Pharaoh (round 73's low black wall, its columns with their fires, the rods of the show and the two pyramids kept; docs/BOSS_PLACES.md). The text's own: in the
 * onyx castle "two columns of giant black slaves", "upon their heads were strapped vast helmet-like torches of glittering metal, from which the fragrance of obscure balsams spread in
 * fumous spirals", in their right hands "crystal wands", in their left "long, thin silver trumpets which they blew in turn", and "down the wide lane betwixt the two columns" the "tall,
 * slim figure with the young face of an antique Pharaoh, gay with prismatic robes and crowned with a golden pshent that glowed with inherent light" (The Dream-Quest of Unknown Kadath);
 * the man who "came out of Egypt" and showed a crowd what he had seen with instruments of glass and metal (Nyarlathotep); and the temple the Black Pharaoh built (The Haunter of the
 * Dark). So: the way in from the gate is the wide lane, a column of four black giants on either hand facing across it, a torch on each helmet, a wand of crystal and a silver trumpet
 * upright in their hands; at the back, beyond the wall, the temple's pylon of onyx stands over the court, and in its gateway hangs the young face, gilt, under the double crown; the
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
const SILVER: Put = { tint: [0.8, 0.82, 0.88], keep: 0.3 };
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
      c.add('tr_statue_c', a, cc, { ...ONYX, s: GIANT, face: side > 0 ? 'right' : 'left' });
      c.add('px_brazier', a, cc, { ...GILT, s: 1.15, y: 2.1 * GIANT - 0.3, ...(a < G && { lit: 'torch' as const }), flame: 0.8, walk: true }); // the helmet's torch
      c.add('px_rod', a + 1.25, cc - side * 0.5, { ...SILVER, s: 0.22, y: 1.5, height: 5.6, walk: true }); // the trumpet, held upright
      c.add('px_brazier', a + 1.25, cc - side * 0.5, { ...SILVER, s: 0.6, y: 6.7, walk: true }); // its bell
      c.add('px_shard', a - 1.25, cc - side * 0.5, { tint: [0.74, 0.8, 0.96], keep: 0.5, s: 0.34, y: 2.4, walk: true }); // the wand of crystal
      c.emit({ at: [a + 1.25, cc - side * 0.5], y: [7.8, 8.2], r: 0.3, rate: 0.5, life: [1.6, 2.6], size: [0.45, 0.7], colour: [0.86, 0.88, 1], alpha: 0.85, rise: 0.9, drift: 0.3, shape: 'note', glow: true, reach: 110 }); // the trumpet's note
      if (a < G) c.emit({ at: [a, cc], y: [8, 8.6], r: 0.4, rate: 1.4, life: [3, 5], size: [0.7, 1.2], grow: 2.2, colour: [0.5, 0.46, 0.56], alpha: 0.22, rise: 1.1, drift: 0.35, shape: 'wisp', reach: 110 }); // the balsams' fume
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
  const face = pylon + 5.2;
  c.add('px_mask', face, 0, { ...GILT, keep: 0.5, s: 4.6, y: 8.6, face: 'front' });
  c.add('px_drum', face - 0.5, 0, { ...GILT, s: 1, stretch: [1, 0.42, 1], y: 16.2, walk: true }); // the red crown's ring...
  c.add('px_shard', face - 2, 0, { ...GILT, s: 0.9, height: 6.6, y: 16.4, face: 'front', walk: true }); // ...and its tall back
  c.add('px_bollard', face - 0.5, 0, { tint: [0.92, 0.84, 0.6], keep: 0.4, s: 3.3, stretch: [1, 1.5, 1], y: 16.4, walk: true }); // the white crown within it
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
  c.emit({ at: [face, 0], y: [16, 24], r: 2.2, rate: 4, life: [1.6, 3], size: [0.14, 0.26], colour: [1, 0.86, 0.56], alpha: 0.85, rise: 0.5, drift: 0.3, shape: 'spark', glow: true, reach: 160 });

  return { outline: pts, ahead: G, outer: 12, fogHeight: 4 };
};
