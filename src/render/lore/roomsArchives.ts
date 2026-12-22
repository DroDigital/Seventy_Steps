/**
 * The archives of the Great Race under Pnakotus ("The Shadow Out of Time", 2026-12-12). Their walls are the "titanic" blocks of the
 * city with "curved tops", in courses Peaslee knew from his dreams: here each bay a curved-topped block standing proud of the wall, a
 * curved-topped panel within it, a line of the race's hieroglyphs across its middle. Over the trap-door room's shaft the bands of metal
 * that held the great trap-doors down, bolted; the lid of one thrown off and lying by it. Nothing here has a collider. Render only.
 */

import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import type { Side } from '../roomWalls';
import { arched, CASE_METAL, caseGeos } from './shapesArchives';
import { ball, bx, dr, hsh, mul, pen, turned, type Geo, type Pen } from './wakingBKit';

/** A band round the curb's face from `y` up `h`, a hand proud of it. */
const band = (y: number, h: number, c: Rgb): Geo => turned([[2.76, 0], [2.81, 0], [2.81, h], [2.76, h], [2.76, 0]], 40, c, 0, y, 0);

const SIDES: readonly Side[] = ['u+', 'u-', 'v+', 'v-'];
const KNOB: Rgb = [0.62, 0.58, 0.44];

/** The walls' courses of curved-topped blocks, `about` so many metres a block, where the walls are clear; with `cases`, a bank of the record cases stood in each block's panel ("rectangular vaults of rustless metal"), shallow, as a wall's own. */
function courses(p: Pen, c: Rgb, about: number, seed: number, cases = false): void {
  const tall = Math.min(p.h - 0.5, 5.2);
  for (const side of SIDES) {
    for (const [k, { s, w: bay }] of p.bays(side, about, 0, tall, 0.48).entries()) { // (2026-12-22: each free stretch filled from end to end; they stood at places counted from the corner, half in the buttresses)
      const tone = 0.9 + 0.2 * hsh(k, seed);
      const g: Geo[] = [arched(bay - 0.21, tall, 0.1, mul(c, 1.1 * tone)).translate(0, 0, 0.055), arched(bay - 0.71, tall - 0.5, 0.18, mul(c, 0.8 * tone)).translate(0, 0.1, 0.095)]; // the block and the panel within it
      const glyphs = 5 + Math.floor(hsh(seed, k) * 4);
      const gy = cases ? 2.6 : 2.1; // (over the cases, where they stand in it)
      for (let q = 0; q < glyphs; q++) { // a line of the hieroglyphs across it
        const x = (q - (glyphs - 1) / 2) * ((bay - 1) / glyphs);
        const h = 0.08 + hsh(q, k + seed) * 0.16;
        g.push(bx(0.06, h, 0.04, x, gy - h / 2, 0.2, mul(c, 1.35)), ball(0.03, x + 0.06, gy + h / 2 + 0.05, 0.19, mul(c, 1.35), 0.7, 0));
      }
      g.push(bx(bay - 0.6, 0.06, 0.04, 0, gy - 0.32, 0.2, mul(c, 1.25)), bx(bay - 0.6, 0.06, 0.04, 0, gy + 0.28, 0.2, mul(c, 1.25))); // the line's rules
      p.put('trim', ...g.map((q) => p.onWall(side, q, s)));
      if (cases) p.put('shine', ...caseGeos(bay - 1.1, 4, Math.max(2, Math.round((bay - 1.1) / 0.45)), seed + k * 7).map((q) => p.onWall(side, q.scale(1, 1, 0.55).translate(0, 0.1, 0.18 + 0.17), s)));
    }
  }
}

/** The metal bands of the sealed trap-door about the shaft's curb (world/dungeonParts.ts: a curb of 2.75 m, 0.9 high), bolted; the lid of one thrown down beside it. */
function sealedShaft(p: Pen): void {
  const m = mul(CASE_METAL, 0.8);
  const g: Geo[] = [band(0.66, 0.14, m), band(0.18, 0.1, mul(m, 0.9))]; // two bands round the curb's face
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    g.push(ball(0.05, Math.sin(a) * 2.83, 0.73, Math.cos(a) * 2.83, KNOB, 1, 0));
  }
  for (let k = 0; k < 4; k++) { // the straps that ran over the lid, burst and bent back down the curb
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    g.push(bx(0.2, 0.8, 0.04, 0, 0, 0, m).translate(0, 0.08, 2.83).rotateY(a));
  }
  p.put('trim', ...g);
  const [lu, lv] = [-4.4, 3.2];
  p.put('trim', dr(1.6, 1.6, 0.08, lu, 0, lv, mul(m, 0.75), 24), bx(3.1, 0.06, 0.18, lu, 0.07, lv, m), bx(0.18, 0.06, 3.1, lu, 0.07, lv, m), dr(0.3, 0.28, 0.08, lu, 0.07, lv, KNOB, 12)); // the lid, thrown down, its bands and seal
}

/** A hall of the archives: its courses of blocks, the record cases in them. */
const hall = (bay: number, seed: number): RoomOwnFn => (x) => courses(pen(x), mul(x.c, 1), bay, seed, true);

const trapdoor: RoomOwnFn = (x) => {
  const p = pen(x);
  courses(p, x.c, 3.1, 7);
  sealedShaft(p);
};

export const AR_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'archives/vault': hall(4.6, 1),
  'archives/reading': hall(3.6, 2),
  'archives/machines': hall(3.6, 3),
  'archives/earth_race': hall(3.1, 4),
  'archives/trapdoor': trapdoor,
};
