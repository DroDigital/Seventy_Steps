/**
 * The Rue d'Auseil, room by room ("The Music of Erich Zann"; 2026-12-12): a street exceedingly steep, cobbled, in places stepped, its
 * tall peaked houses leaning back, forward and together so that they almost meet across it like an arch; and at its top, in the peaked
 * garret, Erich Zann's room of bare boards. Its one curtained gable window, which looked not on the city's lights but on the blackness of
 * space illimitable, is not on its wall: it is what is fought here (docs/creature_models/zann_window_thing.md), so the boards are bare from
 * end to end. What is here is on a wall or overhead; what a body bumps into is in the rooms' sets. Render only.
 */

import { candleStub } from '../lampForms';
import type { Rgb } from '../palette';
import { soft } from '../roomLedger';
import type { RoomOwnFn } from '../roomOwn';
import { ball, bar, bx, cy, ends, face, IRON, laneWalls, locOf, mix, mul, PAPER, plank, strand, wallFree, type Geo, type Loc, type Side } from './lairsBKit';
import { alongWall, flightOf, wallRail } from './flightLairsB';
import { tornPaper } from './tornPaper';

const BRASS_DULL: Rgb = [0.5, 0.42, 0.26];
const ROPE_DULL: Rgb = [0.4, 0.36, 0.3];

const BOARDS: Rgb = [0.34, 0.27, 0.2];

/** Bare boards laid up a wall from the floor to `top`, between `x0` and `x1` (a wall's frame), with their seams and a batten. */
function boardWall(x0: number, x1: number, top: number, k: number): { wood: Geo[]; beam: Geo[] } {
  const wood: Geo[] = [bx(x1 - x0 - 0.014, top, 0.04, (x0 + x1) / 2, top / 2, 0.035, BOARDS)];
  const beam: Geo[] = [];
  for (let s = x0 + 0.286; s < x1 - 0.1; s += 0.28) beam.push(bx(0.02, top - 0.05, 0.02, s, top / 2, 0.065, mul(BOARDS, 0.55 + ((Math.round(s * 7) + k) % 3) * 0.1)));
  beam.push(bx(x1 - x0 - 0.014, 0.14, 0.05, (x0 + x1) / 2, 0.07, 0.07, mul(BOARDS, 0.7)));
  return { wood, beam };
}

/** The garret: its peaked roof and bare boards, his candle on its bracket, his sheets pinned up and stirring. */
const garret: RoomOwnFn = (x) => {
  const L = locOf(x);
  const [eave, ridge] = [4.3, L.h - 0.12];
  // The roof's slopes: rafters from the side walls up to the ridge, boards over them, a ridge-beam the length of the room.
  if (!x.raised) for (const e of [-1, 1]) {
    const run = L.half - 0.5;
    const len = Math.hypot(run, ridge - eave);
    const tilt = Math.atan2(ridge - eave, run);
    L.add('wood', bx(len, 0.08, 2 * L.half - 1.04, e * run / 2, (eave + ridge) / 2 + 0.12, 0, mul(BOARDS, 0.8), 0, 0, e * -tilt));
    for (let v = -L.half + 2; v < L.half - 1; v += 2.4) L.add('beam', bar([e * run, eave, v], [0, ridge, v], 0.16, 0.2, mul(BOARDS, 0.6)));
  }
  if (!x.raised) L.add('beam', bx(0.26, 0.3, 2 * L.half - 1.1, 0, ridge - 0.02, 0, mul(BOARDS, 0.55)));
  // Bare boards on the walls, under the eaves; the gable's boards to the ridge.
  let k = 0;
  for (const side of ['right', 'left', 'entry'] as Side[]) {
    const w = face(side, L.half - 0.5);
    for (let s = -L.half + 1; s < L.half - 1; s += 6) {
      const [a, b] = [s, Math.min(s + 6, L.half - 0.6)];
      if (!wallFree(x, side, a, b, 1.8)) continue;
      const bw = boardWall(a, b, side === 'entry' ? 3.2 : eave, k++);
      L.add('wood', ...bw.wood.map(w.g));
      L.add('beam', ...bw.beam.map(w.g));
    }
  }
  const far = face('far', L.half - 0.5);
  for (const [a, b] of [[-L.half + 0.6, 0], [0, L.half - 0.6]] as const) { // (bare from end to end: the one window is the one that is fought, and has come away from its wall: docs/creature_models/zann_window_thing.md)
    const bw = boardWall(a, b, eave, k++);
    L.add('wood', ...bw.wood.map(far.g));
    L.add('beam', ...bw.beam.map(far.g));
  }
  // His candle on its bracket, guttering.
  L.add('trim', far.g(bar([-3.7, 2.2, 0.03], [-3.7, 2.2, 0.34], 0.04, 0.04, IRON)), far.g(cy(0.08, 0.1, 0.04, -3.7, 2.2, 0.34, IRON, 8)));
  x.hang(candleStub(0.14, 0.03), far.p(-3.7, 2.24, 0.34));
  // Strings of sheets pinned up across the eaves, stirring.
  for (let j = 0; j < 6; j++) {
    const v = -L.half + 6 + j * 6.5;
    const u = (j % 2 ? 1 : -1) * 15;
    const top = x.raised ? L.h - 0.02 : eave + 1.2; // (under a raised roof the string is drawn up after it: render/vaults/hang.ts)
    L.sway('cloth', { pivot: [u, top, v], axis: [0, 0, 1], swing: 0.16, rate: 1.6 + j * 0.2, phase: j * 1.1 }, ...strand(u, top, v, top - eave - 0.9, IRON, 0.01, 0), bx(0.34, 0.46, 0.01, u, eave + 0.66, v, j % 2 ? PAPER : mul(PAPER, 0.9)));
  }
};

/** A tall narrow house's front on a lane's wall, leaning: its door, its shuttered windows in two rows, its upper storey thrust out over the lane on a beam. */
function houseFront(L: Loc, w: ReturnType<typeof face>, s: number, wide: number, k: number): void {
  const stone: Rgb = mix([0.56, 0.52, 0.46], [0.46, 0.44, 0.42], k % 3 / 2);
  const lean = ((k * 7) % 5 - 2) * 0.05;
  L.add('wall', w.g(bx(wide - 0.06, 3.22, 0.1, s, 1.61, 0.05, stone)));
  L.add('wall', w.g(bx(wide - 0.06, 2.5, 0.83 + Math.abs(lean) * 4, s, 4.52, 0.385 + Math.abs(lean) * 2, mul(stone, 0.92), 0, lean, 0))); // the overhang (2026-12-22: over the doorways' lintels: a hand lower, those by a lane's end were taken out to clear its doorway and their windows left on the air)
  L.add('beam', w.g(bx(wide, 0.18, 0.9, s, 3.31, 0.45, [0.26, 0.2, 0.15]))); // (2026-12-22: and the beam under it, and its braces, which by a lane's end are short ones, clear of the way through)
  const byDoor = Math.abs(s) + 0.4 * wide > L.half - 1.75;
  for (const off of [-0.32, 0.32]) L.add('beam', w.g(byDoor ? bar([s + off * wide, 2.86, 0.06], [s + off * wide, 3.2, 0.3], 0.12, 0.12, [0.26, 0.2, 0.15]) : bar([s + off * wide, 2.48, 0.06], [s + off * wide, 3.23, 0.7], 0.12, 0.12, [0.26, 0.2, 0.15])));
  if (k % 2) {
    L.add('wood', w.g(bx(0.9, 2.1, 0.06, s, 1.05, 0.1, [0.24, 0.18, 0.14])));
    L.add('trim', w.g(bx(0.06, 0.06, 0.04, s + 0.3, 1.0, 0.14, IRON)));
  } else {
    L.add('trim', w.g(bx(0.7, 1.0, 0.03, s, 1.7, 0.11, [0.04, 0.035, 0.03])));
    for (const e of [-1, 1]) L.add('wood', w.g(bx(0.36, 1.0, 0.04, s + e * 0.55, 1.7, 0.13, mix([0.3, 0.32, 0.26], [0.36, 0.26, 0.2], k % 2))));
  }
  const lit = k % 5 === 2;
  L.add(lit ? 'glow' : 'trim', w.g(bx(0.6, 0.9, 0.05, s, 4.3, 0.815 + Math.abs(lean) * 4, lit ? [0.86, 0.64, 0.36] : [0.04, 0.04, 0.05])));
  if (lit) L.light('window', ...(w.p(s, 4.3, 1.4) as [number, number, number]));
}

const corridor = (dress: (L: Loc, w: ReturnType<typeof face>, k: number) => void, lanes?: (L: Loc, w: ReturnType<typeof face>, x0: number, x1: number, k: number) => void): RoomOwnFn => (x) => {
  const L = locOf(x);
  ends(x, (side, k) => dress(L, face(side, 2), k));
  let k = 0;
  if (lanes) for (const l of laneWalls(x)) lanes(L, face(l.side, 2), l.x0, l.x1, k++);
};

/** The street: house fronts leaning over its lanes, and at its ends the high wall that shuts it in, ivied, nothing seen over it. */
const street = corridor((L, w, k) => {
  const stone: Rgb = [0.36, 0.36, 0.38];
  L.add('wall', w.g(bx(4.0, 5.6, 0.3, 0, 2.8, 0.15, stone)));
  for (let j = 0; j < 7; j++) L.add('wall', w.g(bx(3.98, 0.04, 0.33, 0, 0.6 + j * 0.75, 0.16, mul(stone, 0.7))));
  for (let j = 0; j < 18; j++) L.add('cloth', w.g(cy(0.25 + (j % 3) * 0.08, 0.2, 0.08, -1.7 + (j % 6) * 0.7, 3.2 + Math.floor(j / 6) * 0.8 + ((j + k) % 2) * 0.2, 0.32, [0.12, 0.18, 0.12], 7).rotateX(0)));
}, (L, w, x0, x1, k) => {
  for (let s = x0 + 0.1, j = 0; s < x1 - 0.8; j++) {
    const wide = 1.7 + ((j + k) % 3) * 0.3;
    if (s + wide > x1 + 0.2) break;
    houseFront(L, w, s + wide / 2, wide, j * 3 + k);
    s += wide;
  }
});

/** Lengths of the house's paper coming off the wall about `s`, `foot` to `head` over the floor (render/lore/tornPaper.ts; 2026-12-23: they had been flat boxes). */
function papered(L: Loc, w: { g(geo: Geo): Geo }, s: number, foot: number, head: number, lengths: number, seed: number): void {
  const torn = tornPaper(s, foot, head, lengths, seed, [1, 0.94, 0.78]);
  L.add('paper', soft(w.g(torn.sheet)));
  L.add('cloth', soft(w.g(torn.back)));
}

/** The lodging's rooms: a door at each end with a number on it, lanes of peeling paper and a gas bracket. */
const lodging = corridor((L, w, k) => {
  L.add('wood', w.g(bx(1.2, 2.3, 0.06, 0, 1.15, 0.05, [0.3, 0.22, 0.16])), w.g(bx(1.5, 0.12, 0.1, 0, 2.36, 0.06, [0.24, 0.18, 0.13])));
  L.add('cloth', w.g(bx(0.16, 0.12, 0.02, 0, 1.8, 0.09, [0.7, 0.62, 0.36])), w.g(bx(0.03, 0.08, 0.02, -0.03 + (k % 2) * 0.05, 1.8, 0.1, [0.1, 0.08, 0.06])));
}, (L, w, x0, x1) => {
  for (let s = x0 + 0.9, k = 0; s < x1 - 0.8; s += 2.1, k++) if (Math.abs(s - (x0 + x1) / 2) > 0.9) papered(L, w, s, 1.0, 3.4, 1 + (k % 2), s * 5 + x0);
  L.add('trim', w.g(bar([(x0 + x1) / 2, 2.2, 0.03], [(x0 + x1) / 2, 2.25, 0.3], 0.03, 0.03, IRON)));
});

/** A flight of the old house: the steep stair the Rue's houses have, its paper peeling up the wall in long strips, a worn rail polished
 *  where hands have gone, and on the second flight, nearest his door, the pages of his music the wind out of the garret has carried down
 *  and pinned against the walls, stirring. */
const flight = (pages: number): RoomOwnFn => (x) => {
  const F = flightOf(x);
  const L = F.L;
  for (const wall of F.walls) {
    const [rail, ...brackets] = wallRail(F, wall, 0.92, 0.08, [0.22, 0.16, 0.12], [0.22, 0.16, 0.12], 1.5, 0.07);
    L.add('polishedWood', rail);
    L.add('wood', ...brackets);
    const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
    L.add('wood', bar([a, F.y(wall.v(a)) + 0.1, 0.02], [b, F.y(wall.v(b)) + 0.1, 0.02], 0.24, 0.06, [0.2, 0.15, 0.12]));
    alongWall(F, wall, 0.75, (s, y, k) => {
      const hang = 0.8 + ((k * 5) % 4) * 0.35;
      if (k % 3 !== 2) papered(L, wall.w, s, y + 3.2 - hang, y + 4.6, 1, k * 3.7 + s);
    }, 0.5);
    alongWall(F, wall, 15 / Math.max(1, pages), (s, y, k) => {
      const yy = y + 1.4 + ((k * 7) % 5) * 0.4;
      L.sway('cloth', { pivot: wall.w.p(s, yy + 0.2, 0.04), axis: [1, 0, 0], swing: 0.12, rate: 1.4 + (k % 4) * 0.3, phase: k * 1.3 }, wall.w.g(bx(0.3, 0.4, 0.008, s, yy, 0.05, mix(PAPER, [0.7, 0.66, 0.54], k % 2), 0, 0, ((k % 3) - 1) * 0.12)));
      L.add('trim', wall.w.g(bx(0.02, 0.02, 0.07, s, yy + 0.17, 0.035, IRON))); // the nail it is on
      for (let j = 0; j < 4; j++) L.sway('trim', { pivot: wall.w.p(s, yy + 0.2, 0.04), axis: [1, 0, 0], swing: 0.12, rate: 1.4 + (k % 4) * 0.3, phase: k * 1.3 }, wall.w.g(bx(0.24, 0.006, 0.006, s, yy + 0.1 - j * 0.07, 0.058, [0.2, 0.18, 0.16], 0, 0, ((k % 3) - 1) * 0.12)));
    }, 1.2);
  }
};

/** The lodging's hall: the rooms let to whoever comes, the paper hanging off its walls, a cheap print and a crucifix, the doors of the
 *  rooms numbered, a line of washing strung across it under the beams. */
const lodgingHall: RoomOwnFn = (x) => {
  const L = locOf(x);
  let k = 0;
  for (const side of ['far', 'entry', 'right', 'left'] as const) {
    const w = face(side, L.half - 0.5);
    for (const s of [-3.6, 0, 3.6]) {
      if (!wallFree(x, side, s - 0.9, s + 0.9)) continue;
      if ((k + 1) % 3) {
        L.add('wood', w.g(bx(1.05, 2.2, 0.06, s, 1.1, 0.055, [0.3, 0.22, 0.16])), w.g(bx(1.3, 0.12, 0.1, s, 2.26, 0.065, [0.24, 0.18, 0.13])));
        L.add('cloth', w.g(bx(0.14, 0.1, 0.02, s, 1.75, 0.095, [0.7, 0.62, 0.36])), w.g(bx(0.03, 0.07, 0.02, s - 0.03 + (k % 2) * 0.06, 1.75, 0.105, [0.1, 0.08, 0.06])));
        L.add('trim', w.g(ball(0.035, s + 0.38, 1.05, 0.12, BRASS_DULL, 1, 0)));
      } else if (k % 2) {
        L.add('trim', w.g(bx(0.7, 0.9, 0.03, s, 1.9, 0.03, [0.2, 0.16, 0.12])), w.g(bx(0.56, 0.74, 0.02, s, 1.9, 0.05, [0.5, 0.46, 0.38])), w.g(bx(0.4, 0.26, 0.02, s, 1.82, 0.06, [0.24, 0.3, 0.32])));
      } else {
        L.add('wood', w.g(bx(0.08, 0.7, 0.05, s, 1.95, 0.04, [0.2, 0.14, 0.1])), w.g(bx(0.42, 0.08, 0.05, s, 2.1, 0.04, [0.2, 0.14, 0.1])));
      }
      k++;
    }
    for (let s = -5.6; s < 5.7; s += 0.7) {
      const j = Math.round(s * 10);
      if (!wallFree(x, side, s - 0.3, s + 0.3, 1.8) || j % 3 === 0) continue;
      papered(L, w, s, 2.6 - (Math.abs(j * 7) % 5) * 0.2, 4.4, 1, j * 1.9 + side.length);
    }
  }
  const y = L.h - 1.4;
  L.add('trim', bar([-7.5, y, -1.63], [7.5, y, 1.63], 0.02, 0.02, ROPE_DULL)); // from wall to wall
  for (let j = 0; j < 7; j++) {
    const t = (j + 0.5) / 7;
    const [u, v] = [-6.9 + 13.8 * t, -1.5 + 3 * t];
    const shirt = j % 3 === 1;
    L.sway('cloth', { pivot: [u, y, v], axis: [0.98, 0, 0.21], swing: 0.08, rate: 0.6 + j * 0.07, phase: j }, bx(shirt ? 0.6 : 0.4, shirt ? 0.7 : 0.9, 0.02, u, y - (shirt ? 0.35 : 0.45), v, mix([0.72, 0.7, 0.62], [0.5, 0.48, 0.44], (j % 3) / 2), Math.atan2(3, 13.8) * -1 + 0));
  }
};

export const ZANN: Readonly<Record<string, RoomOwnFn>> = {
  'rue_dauseil/garret': garret,
  'rue_dauseil/street': street,
  'rue_dauseil/alley': street,
  'rue_dauseil/hallway': lodging,
  'rue_dauseil/stairhead': lodging,
  'rue_dauseil/landlord': lodging,
  'rue_dauseil/lodging': lodgingHall,
  'rue_dauseil/back_stair': flight(0),
  'rue_dauseil/first_flight': flight(0),
  'rue_dauseil/second_flight': flight(9),
};

void plank;
