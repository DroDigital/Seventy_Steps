/**
 * The island in the Miskatonic ("The Dreams in the Witch House"; round 71, laid again 2026-11-28: Kenney's nature kit, the PSX graveyard's coven, a
 * brazier of code; docs/BOSS_PLACES.md). The text's own: "the ill-regarded island in the river" with "the singular angles described by the
 * moss-grown rows of grey standing stones whose origin was so obscure and immemorial", whose "regular lines of ancient standing stones brooded
 * sullenly"; the tall grass that moved on it; that it was rowed out to (a boat is drawn up); and the old white stone of the May-Eve sabbat (the court's
 * own set stands it, where the book is laid). So the stones stand in straight rows, each at its even stride, eight rows that meet at no regular
 * angle about the fight, three of them doubled; the row across the back, behind the white stone, is the tallest; the row across the front parts
 * for the ford. The same lines go on over the water to the far bank. Designed from its hints: the coven in its robes caught still before the back
 * row, the two balefires among them, the dead trees beyond the far bank. The river, its kerbs and the one ford are the river's own
 * (enclosureRiver.ts). The fog is held low so the stones stand over it. Pure: no Three.js.
 */

import { HOUSE } from '../../data/arenaHouses';
import { WATER } from '../enclosureRiver';
import type { ExtraFn } from '../enclosurePlace';
import type { Put } from '../placeKit';

const MOSS: Put = { tint: [0.37, 0.41, 0.38], keep: 0.3 };
const GRASS: Put = { tint: [0.4, 0.44, 0.36], keep: 0.4 };
const MENHIRS = ['nt_menhir_a', 'nt_menhir_c', 'nt_menhir_d', 'nt_menhir_a', 'nt_menhir_b', 'nt_menhir_c'] as const;
const RAD = Math.PI / 180;
const STRIDE = 5.6; // metres between the stones of a row
/** The rows: the bearing of each one's normal from the front in degrees, how far from the fight's middle it passes, and whether a second row stands behind it. */
const ROWS: readonly (readonly [number, number, boolean])[] = [[0, 31, false], [55, 28, false], [96, 27, true], [139, 29, false], [180, 28, true], [228, 27.5, false], [262, 27, true], [311, 28.5, false]];

export const blackman: ExtraFn = (c, h) => {
  const r = h.river!;
  const [R, Ri, P] = [c.R, c.R + r.island, c.R + (h.reach ?? HOUSE.reach)];
  const water = -r.depth * (1 - WATER); // the river's surface, under the land: its bed is r.depth down and the water fills WATER of it
  const polar = (rad: number, deg: number): [number, number] => [Math.cos(deg * RAD) * rad, Math.sin(deg * RAD) * rad];
  const stood: [number, number][] = [];
  const free = (a: number, cc: number, apart: number): boolean => stood.every(([x, z]) => Math.hypot(a - x, cc - z) > apart);

  // the sabbat's great balefire at the island's back, beyond the tallest row: the stones and the coven stand black against it; and the
  // cauldron on its tripod over its embers before the coven's left hand (no stone of a row is stood on either: their ground is kept)
  const pyre = polar(Ri - 4.6, 180);
  const pot = polar(R + 6.2, 152);
  for (const [a, cc, k] of [[...pyre, 3.2], [...pot, 1.6]] as const) for (let i = 0; i < 7; i++) stood.push(i ? [a + Math.cos(i) * k, cc + Math.sin(i) * k] : [a, cc]);
  c.built('bm_pyre', pyre[0], pyre[1], { face: 'in', s: 1.15 });
  c.built('bm_cauldron', pot[0], pot[1], { face: 'in' });
  // the book on the white stone (the set's, its top at 1.9 m), open toward the middle, a leaf of it lifting
  c.built('bm_book', -R * 0.58, 0, { face: 'in', y: 1.126 * 1.7 - 0.18, walk: true, s: 1.25 }); // (on the altar's bed, a hand's breadth lower than its rim)

  // the rows on the island: every stone at its stride along its line, none in the ford's landing, none where two rows cross on a stone already stood
  let n = 0;
  const row = (deg: number, d: number, back: boolean): void => {
    const [na, nc] = polar(1, deg);
    const reach = Math.sqrt(Math.max(0, (Ri - 3) ** 2 - d * d));
    for (let k = -Math.floor(reach / STRIDE); k * STRIDE <= reach; k++) {
      const [a, cc] = [na * d - nc * k * STRIDE, nc * d + na * k * STRIDE];
      if ((a > R && Math.abs(cc) < 4.6) || !free(a, cc, 3.4)) continue;
      const tall = deg === 180 ? (back ? 1.9 : 1.45) - Math.abs(k) * 0.12 : 0.92 + ((n * 7) % 5) * 0.08; // the back rows rise to their middle
      c.add(deg === 180 ? MENHIRS[1 + (n % 2) * 2]! : MENHIRS[n % MENHIRS.length]!, a, cc, { ...MOSS, face: 'in', turn: (n * 67) % 360, s: tall, jitter: 0.2 });
      stood.push([a, cc]);
      if (n++ % 2 === 0) c.add('nt_reed', a + na * 1.9, cc + nc * 1.9, { ...GRASS, face: 'front', s: 1.3, turn: n * 41, jitter: 0.5, walk: true }); // the tall grass at a stone's foot
    }
  };
  for (const [deg, d] of ROWS) row(deg, d, false);
  for (const [deg, d, twice] of ROWS) if (twice) row(deg, d + 6, deg !== 180);
  row(180, 34.5, true); // (the back row's second, the tallest of all)

  // the same lines go on beyond the river: a stone of each where it comes to the far bank, but by the gate
  for (const [deg, d] of ROWS) {
    const [na, nc] = polar(1, deg);
    const t = Math.sqrt((P + 4.3) ** 2 - d * d);
    for (const s of [-1, 1]) {
      const [a, cc] = [na * d - nc * t * s, nc * d + na * t * s];
      if (a > 0 && Math.abs(cc) < 20) continue;
      c.add(MENHIRS[(n++ + 1) % MENHIRS.length]!, a, cc, { ...MOSS, face: 'in', s: 1.25 + (n % 3) * 0.12, turn: n * 53 });
    }
  }

  // the sabbat, caught still (web part wk_keeper, docs/WEB_PARTS.md): the coven in its robes before the back row, turned in on the white stone, a balefire at either end of them
  for (let i = 0; i < 7; i++) c.add('wk_keeper', ...polar(R + 2.5, 140 + (i * 80) / 6), { tint: [0.16, 0.14, 0.2], keep: 0.35, face: 'in', s: 0.95 + (i % 3) * 0.06 });
  for (const deg of [127, 233]) {
    c.add('px_brazier', ...polar(R + 2.6, deg), { s: 1.25, lit: 'fire', tint: [0.2, 0.2, 0.22], keep: 0.4 });
    c.add('bn_ribcage', ...polar(R + 4.4, deg + (deg < 180 ? -4 : 4)), { s: 0.9, tint: [0.6, 0.56, 0.5], keep: 0.65, walk: true });
  }

  // the ford's landing: flat stones laid in the white earth of it, and the boat that was rowed out drawn up on the shore
  for (let a = Ri - 6; a > R + 4; a -= 3.3) c.add('nt_stone_flat', a, (a % 2 > 1 ? 1 : -1) * 0.7, { ...MOSS, face: 'front', s: 0.8, walk: true, jitter: 0.2 });
  c.add('rowboat', ...polar(Ri - 2.6, 24), { tint: [0.3, 0.26, 0.25], keep: 0.4, face: 'out', turn: 18, s: 0.9 });
  c.add('nt_log', ...polar(Ri - 2.2, 338), { tint: [0.35, 0.3, 0.3], keep: 0.35, face: 'out', s: 1.1, turn: 90 });
  c.add('nt_stump', ...polar(Ri - 4.2, 330), { tint: [0.35, 0.3, 0.3], keep: 0.35, s: 0.95 });
  for (let i = 0; i < 16; i++) c.add('nt_reed', ...polar(Ri - 1.9 - (i % 2) * 1.1, 30 + i * 20.2), { ...GRASS, face: 'front', s: 1.5, turn: i * 77, jitter: 0.4, walk: true, ground: true }); // tall grass along the shore

  // the water: lilies on its surface, reeds standing from its bed, away from the ford
  for (const [rad, count, from, to] of [[Ri + 2.8, 7, 22, 338], [Ri + 6.3, 8, 18, 342], [Ri + 9.3, 6, 28, 332]] as const) {
    for (let i = 0; i < count; i++) {
      const [a, cc] = polar(rad, from + ((to - from) * i) / (count - 1));
      c.add('nt_lily', a, cc, { y: water + 0.02, keep: 0.5, tint: [0.2, 0.3, 0.3], jitter: 0.8, s: 1 + (i % 3) * 0.25, walk: true, face: 'front', turn: i * 53 });
    }
  }
  for (let i = 0; i < 12; i++) {
    const [a, cc] = polar(Ri + 1.8 + (i % 3) * 3.2, 25 + i * 28.4);
    c.add('nt_reed', a, cc, { y: -r.depth, keep: 0.4, tint: [0.28, 0.34, 0.3], face: 'front', s: 1.5, jitter: 0.8, walk: true });
  }

  // beyond the far bank at the back: dead trees against the sky, behind everything
  for (const [i, deg] of [150, 171, 192, 213].entries()) c.flora('tree', ...polar(P + 5.4, deg), { form: i % 2 ? 'blasted' : 'dead', h: 10.5 + (i % 2) * 1.8, tint: [0.34, 0.33, 0.35], face: 'front', turn: i * 80 });

  // what breathes: the white stone's runes, the balefires' embers, a mist on the water in six places
  const stone = [-R * 0.58, 0] as const;
  c.emit({ at: stone, y: [0.6, 2.6], r: 1.8, rate: 2.4, life: [3, 5], size: [0.18, 0.26], colour: [0.86, 0.8, 1], alpha: 0.8, rise: 0.35, drift: 0.25, shape: 'rune', glow: true, spin: 0.6, reach: 90 });
  c.emit({ at: pyre, y: [2, 7.5], r: 1.4, rate: 14, life: [1.4, 3], size: [0.08, 0.16], colour: [1, 0.64, 0.26], end: [0.7, 0.18, 0.08], alpha: 0.95, rise: 3.2, drift: 0.7, shape: 'spark', glow: true, reach: 140 }); // the pyre's sparks, going up high
  c.emit({ at: pyre, y: [8, 9.5], r: 0.8, rate: 3, life: [6, 9], size: [1.6, 2.6], grow: 2.6, colour: [0.22, 0.2, 0.2], alpha: 0.32, rise: 1.6, drift: 0.2, flow: { x: 0.4, z: 0.1 }, shape: 'wisp', reach: 140 }); // and its smoke
  c.emit({ at: pot, y: [1.4, 1.8], r: 0.3, rate: 2, life: [3, 5], size: [0.4, 0.7], grow: 1.8, colour: [0.42, 0.48, 0.38], alpha: 0.3, rise: 0.6, drift: 0.15, shape: 'wisp', reach: 70 }); // what the cauldron breathes
  for (const deg of [127, 233]) c.emit({ at: polar(R + 2.6, deg), y: [1.9, 2.4], r: 0.3, rate: 5, life: [1.2, 2.4], size: [0.08, 0.14], colour: [1, 0.6, 0.25], end: [0.7, 0.2, 0.1], alpha: 0.9, rise: 1.3, drift: 0.4, shape: 'spark', glow: true, reach: 90 });
  for (let i = 0; i < 6; i++) {
    const [a, cc] = polar(Ri + 6, 40 + i * 56);
    c.emit({ at: [a, cc], y: [water + 0.1, water + 0.8], r: 5, rate: 1.8, life: [4, 7], size: [1.4, 2.4], grow: 1.8, colour: [0.2, 0.2, 0.28], alpha: 0.3, rise: 0.1, drift: 0.25, flow: { x: 0.3, z: -0.2 }, shape: 'wisp', reach: 100 });
  }
  return { fogHeight: 3.6 };
};
