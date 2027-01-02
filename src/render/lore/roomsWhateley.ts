/**
 * The Whateley farmhouse under the hill, room by room ("The Dunwich Horror"; 2026-12-12): its upper storey boarded and gutted, "a single
 * huge chamber" from the floor to the ridge, where the twin grew; the tool-shed made ready and kept locked; Old Whateley's crumbling
 * ancient books; the cattle that bore strange wounds; the whippoorwills that gathered in the dark about the house when a soul was to pass,
 * and the night the house burst. What is here hangs, is on a wall or overhead; what a body bumps into is in the rooms' sets. Render only.
 */

import { fireDogs } from '../fireBodies';
import { bowlFire, fireLight } from '../fireSpot';
import { stormLantern } from '../lampForms';
import { lifeShown } from '../models/lifeLoad';
import { roomLife } from '../roomLives';
import type { Rgb } from '../palette';
import { soft } from '../roomLedger';
import type { RoomOwnFn } from '../roomOwn';
import { ball, bar, bx, cy, ends, face, hoop, IRON, laneWalls, locOf, mix, mul, plank, ROPE, rod, strand, turned, wallFree, type Geo, type Loc, type Side } from './lairsBKit';
import { alongWall, flightOf, wallRail, type Flight } from './flightLairsB';

const BOARD: Rgb = [0.4, 0.33, 0.25];
const OLD: Rgb = [0.3, 0.25, 0.19];
const NIGHT: Rgb = [0.03, 0.035, 0.06];
const STORM: Rgb = [0.11, 0.12, 0.16];
const BIRD: Rgb = [0.24, 0.19, 0.14];

/** A whippoorwill sat on a beam at (u, y, v), facing `a`: alive (render/roomLives.ts); or, where those are not drawn, its mottled body, its flat head, its long tail, bobbing a little now and then. */
function whippoorwill(L: Loc, u: number, y: number, v: number, a: number, k: number): void {
  if (lifeShown('whippoorwill')) return roomLife(L.x, 'whippoorwill', u, y, v, a, { minds: 'nothing', size: 0.82 + ((k * 0.618) % 1) * 0.3 });
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const at = (f: number, up: number, side = 0): [number, number, number] => [u + s * f + c * side, y + up, v + c * f - s * side];
  const body = mix(BIRD, [0.36, 0.3, 0.22], (k % 3) * 0.3);
  const geos: Geo[] = [
    ball(0.09, ...at(0, 0.09), body, 0.8, 1).scale(1, 1, 1), ball(0.06, ...at(0.08, 0.15), mul(body, 0.9), 0.85, 1),
    bar(at(-0.05, 0.08), at(-0.26, 0.04), 0.07, 0.02, mul(body, 0.8)), // the tail
    bar(at(-0.02, 0.1, 0.07), at(-0.16, 0.07, 0.07), 0.05, 0.015, mul(body, 0.7)), bar(at(-0.02, 0.1, -0.07), at(-0.16, 0.07, -0.07), 0.05, 0.015, mul(body, 0.7)),
  ];
  L.sway('wood', { pivot: [u, y, v], axis: [c, 0, -s], swing: 0.12, rate: 0.35 + (k % 5) * 0.11, phase: k * 2.7 }, ...geos);
  L.sway('shine', { pivot: [u, y, v], axis: [c, 0, -s], swing: 0.12, rate: 0.35 + (k % 5) * 0.11, phase: k * 2.7 }, ball(0.014, ...at(0.13, 0.17, 0.035), [0.5, 0.42, 0.26], 1, 0), ball(0.014, ...at(0.13, 0.17, -0.035), [0.5, 0.42, 0.26], 1, 0));
}

/** A boarded window in a wall's frame about x = s: the dark, the boards nailed across it, and the thin light between them. */
function boarded(s: number, y: number, k: number): { wall: Geo[]; trim: Geo[]; faint: Geo[] } {
  const trim = [bx(1.3, 1.6, 0.03, s, y, 0.03, NIGHT), bx(1.5, 0.12, 0.1, s, y - 0.86, 0.06, OLD), bx(1.5, 0.12, 0.1, s, y + 0.86, 0.06, OLD)];
  const faint: Geo[] = [];
  const wall: Geo[] = [];
  for (let j = 0; j < 5; j++) {
    const yy = y - 0.62 + j * 0.31;
    wall.push(plank(s - 0.8, yy + ((j + k) % 3 - 1) * 0.06, s + 0.8, yy - ((j + k) % 3 - 1) * 0.06, 0.09 + (j % 2) * 0.012, 0.24, mix(BOARD, OLD, (j * 7 + k) % 3 / 2), 0.04));
    if (j < 4) faint.push(bx(1.1, 0.025, 0.02, s, yy + 0.155, 0.05, [0.16, 0.18, 0.24])); // the storm's light between the boards (drawn as relief: render/lore/lairsBKit.ts)
  }
  return { wall, trim, faint };
}

/** The upper storey: the tie beams across the gutted shell and the whippoorwills along them, the burst gable on the far wall, boarded windows. */
const upstairs: RoomOwnFn = (x) => {
  const L = locOf(x);
  const beamY = L.h - 0.75;
  for (let j = -2; j <= 2; j++) { // the tie beams, and the braces up from the walls
    const v = j * 8.5;
    L.add('beam', bx(2 * L.half - 1.2, 0.32, 0.3, 0, beamY, v, OLD));
    for (const e of [-1, 1]) L.add('beam', bar([e * (L.half - 0.6), beamY - 1.6, v], [e * (L.half - 2.4), beamY, v], 0.2, 0.2, mul(OLD, 0.9)));
    if (!x.raised) L.add('beam', bx(0.26, L.h - beamY - 0.16, 0.26, 0, (beamY + L.h) / 2 + 0.08, v, mul(OLD, 0.85))); // the king post up to the ridge
  }
  let k = 0; // the whippoorwills, waiting along them for a soul
  for (let j = -2; j <= 2; j++) {
    const n = 6 + ((j + 4) * 3) % 5;
    for (let i = 0; i < n; i++) {
      const u = -L.half + 3 + ((i + 0.5) / n) * (2 * L.half - 6) + Math.sin(i * 3.1 + j) * 0.8;
      if (Math.abs(u) < 0.5) continue;
      whippoorwill(L, u, beamY + 0.16, j * 8.5 + ((i + j) % 2 ? 0.06 : -0.06), (i + j) % 2 ? 0 : Math.PI, k++);
    }
  }
  // The far gable, burst: the boards torn out about a hole on the storm, Sentinel Hill's crown on the sky and the fire on it.
  const far = face('far', L.half - 0.5);
  const hole: [number, number, number, number][] = [[0, 2.6, 7.2, 3.0], [-0.6, 4.3, 5.4, 1.4], [0.8, 1.4, 4.2, 1.1], [-2.6, 2.8, 2.8, 2.6], [3.2, 3.4, 2.2, 2.2]];
  for (const [cx, cy0, w, h] of hole) L.add('faint', far.g(bx(w, h, 0.03, cx, cy0, 0.15, NIGHT))); // (a hand off the wall: a faint face nearer fights it)
  L.add('cloth', far.g(bx(6.6, 0.9, 0.02, 0, 4.1, 0.17, STORM)), far.g(bx(3.4, 0.5, 0.02, -1.4, 4.6, 0.175, mul(STORM, 1.3))), far.g(bx(2.4, 0.4, 0.02, 2.1, 3.7, 0.175, mul(STORM, 0.8))));
  const hill: Geo[] = [];
  for (let i = 0; i < 10; i++) { const t = i / 9; hill.push(bx(0.72, 0.9 + Math.sin(t * Math.PI) * 1.0, 0.02, -3.2 + t * 6.4, 1.4 + (0.9 + Math.sin(t * Math.PI) * 1.0) / 2 - 0.4, 0.18, [0.012, 0.014, 0.016])); }
  L.add('trim', ...hill.map(far.g));
  { // (2026-12-23: the fire on the crown burns, as small as it is far, and lights nothing here: it was two squares of orange)
    const [u, y, v] = far.p(0.3, 2.87, 0.185);
    L.light('fire', u, y, v, { flame: 0.26, bed: 0, seat: 0, power: 0, halo: 0.7, haloGain: 0.3 });
  }
  for (let i = 0; i < 16; i++) { // the splintered boards, sprung back into the room about it
    const a = (i / 16) * Math.PI * 2;
    const [ex, ey] = [Math.cos(a) * 3.9, 2.7 + Math.sin(a) * 1.9];
    const len = 0.8 + ((i * 7) % 5) * 0.25;
    L.add('wood', far.g(bar([ex, ey, 0.17], [ex + Math.cos(a) * len * 0.5, ey + Math.sin(a) * len * 0.45, 0.32 + ((i * 3) % 4) * 0.15], 0.2, 0.04, mix(BOARD, OLD, (i % 3) / 2))));
  }
  for (const s of [-9, 9]) { // the boarded windows either side of it
    const b = boarded(s, 3.0, s > 0 ? 1 : 0);
    L.add('wall', ...b.wall.map(far.g));
    L.add('trim', ...b.trim.map(far.g));
    L.add('glow', ...b.faint.map(far.g));
  }
  for (const side of ['right', 'left'] as const) {
    const w = face(side, L.half - 0.5);
    for (const s of [-14, -2, 10]) {
      if (!wallFree(x, side, s - 1, s + 1)) continue;
      const b = boarded(s, 3.8, s & 1);
      L.add('wall', ...b.wall.map(w.g));
      L.add('trim', ...b.trim.map(w.g));
      L.add('glow', ...b.faint.map(w.g));
    }
  }
  L.light('sigil', 0, 1.2, L.half - 3, { halo: 0.4 }); // what the storm gives through the hole
};

/** The kitchen: the hearth, its crane and kettle, bunches of herbs drying from the joists, a candle box. */
const kitchen: RoomOwnFn = (x) => {
  const L = locOf(x);
  const side: Side = wallFree(x, 'far', -2, 2) ? 'far' : wallFree(x, 'left', -2, 2) ? 'left' : 'right';
  const w = face(side, L.half - 0.5);
  const stone: Rgb = [0.44, 0.42, 0.38];
  L.add('wall', w.g(bx(0.6, 1.7, 0.7, -1.4, 0.85, 0.35, stone)), w.g(bx(0.6, 1.7, 0.7, 1.4, 0.85, 0.35, stone)), w.g(bx(3.4, 0.6, 0.7, 0, 2.0, 0.35, stone)), w.g(bx(1.6, 3.6, 0.5, 0, 4.1, 0.25, mul(stone, 0.9))));
  L.add('beam', w.g(bx(3.7, 0.16, 0.8, 0, 2.38, 0.4, OLD)));
  L.add('trim', w.g(bx(2.2, 1.7, 0.03, 0, 0.85, 0.03, [0.025, 0.02, 0.02])), w.g(bar([-1.0, 0.2, 0.12], [-1.0, 1.5, 0.12], 0.05, 0.05, IRON)), w.g(bar([-1.0, 1.45, 0.12], [0.1, 1.45, 0.45], 0.05, 0.05, IRON)), ...[0.45, 1.25].map((y) => w.g(bx(0.07, 0.05, 0.14, -1.0, y, 0.07, IRON)))); // its fire-back, the crane on its two eyes, its arm
  L.add('trim', w.g(turned([[0.001, 0], [0.22, 0.03], [0.24, 0.2], [0.14, 0.3], [0.05, 0.32]], 0.05, 0.9, 0.45, [0.1, 0.1, 0.1], 12)), w.g(bar([0.05, 1.22, 0.45], [0.05, 1.43, 0.45], 0.02, 0.02, IRON)));
  for (const [x0, x1, y, z, to] of [[-0.5, 0.46, 0.1, 0.2, 0.23], [-0.44, 0.52, 0.1, 0.49, 0.51], [-0.36, 0.44, 0.179, 0.14, 0.17]] as const) L.add('beam', w.g(bar([x0, y, z], [x1, y + 0.01, to], 0.075, 0.065, mul(OLD, 0.42)))); // two logs charred on the hearth and one on the back one, the fire between
  L.add('trim', w.g(fireDogs(0.6, 0.1, 0.56, 0.052)));
  const fire = bowlFire('fire', [0, 0.12, 0], 0.34, 0.72, 0.5);
  L.light('fire', ...(w.p(0, fire.at[1], 0.36) as [number, number, number]), fireLight(fire));
  for (let j = 0; j < 12; j++) { // herbs from the joists
    const [u, v] = [-5 + (j % 6) * 2, j < 6 ? -3 : 3];
    const len = 0.6 + (j % 3) * 0.2;
    L.add('beam', bx(0.18, 0.18, 2 * L.half - 1.4, u, L.h - 0.09, 0, OLD));
    L.sway('cloth', { pivot: [u, L.h - 0.18, v], axis: [1, 0, 0], swing: 0.05, rate: 0.6 + j * 0.07, phase: j }, rod([u, L.h - 0.18, v], [u, L.h - 0.18 - len, v], 0.008, ROPE, 4),
      turned([[0.02, 0], [0.12, 0.12], [0.08, 0.3], [0.02, 0.36]], u, L.h - 0.18 - len - 0.34, v, j % 2 ? [0.36, 0.38, 0.22] : [0.44, 0.34, 0.2], 7));
  }
};

/** The barn: stall partitions along its walls, harness and yokes, a hay fork, the lantern on its hook; the timbers. */
const barn: RoomOwnFn = (x) => {
  const L = locOf(x);
  for (const side of ['far', 'right', 'left', 'entry'] as const) {
    const w = face(side, L.half - 0.5);
    for (let s = -6; s <= 6; s += 3) {
      if (!wallFree(x, side, s - 1.4, s + 1.4, 1.6)) continue;
      L.add('wood', w.g(bx(0.12, 1.4, 0.28, s - 1.4, 0.7, 0.14, OLD)));
      for (let j = 0; j < 3; j++) L.add('wood', w.g(bx(2.8, 0.18, 0.05, s, 0.3 + j * 0.42, 0.06, mix(BOARD, OLD, j / 2))));
      if ((s / 3) % 2 === 0) L.add('trim', w.g(bar([s - 0.5, 2.2, 0.06], [s + 0.5, 2.2, 0.06], 0.08, 0.05, OLD)), w.g(turned([[0.02, 0], [0.2, 0.2], [0.2, 0.3], [0.02, 0.5]], s, 1.75, 0.1, [0.3, 0.22, 0.14], 8).scale(1, 1, 0.3)));
      else L.add('trim', w.g(bar([s, 0.2, 0.1], [s + 0.15, 2.5, 0.18], 0.04, 0.04, [0.5, 0.42, 0.3])), w.g(bx(0.3, 0.04, 0.04, s + 0.16, 2.55, 0.18, IRON)), w.g(bar([s + 0.06, 2.55, 0.18], [s + 0.06, 2.85, 0.18], 0.02, 0.02, IRON)), w.g(bar([s + 0.26, 2.55, 0.18], [s + 0.26, 2.85, 0.18], 0.02, 0.02, IRON)));
    }
  }
  for (const v of [-4, 4]) L.add('beam', bx(2 * L.half - 1.2, 0.28, 0.28, 0, L.h - 0.5, v, OLD));
  const move = { pivot: [0, L.h - 0.36, 4] as const, axis: [1, 0, 0] as const, swing: 0.04, rate: 0.8 };
  L.sway('iron', move, ...strand(0, L.h - 0.36, 4, 1.25, IRON, 0.02, 3));
  x.hang(stormLantern(1.2), [0, L.h - 1.61, 4], move);
};

/** A corridor's closed ends and lanes, dressed. */
const corridor = (dress: (L: Loc, w: ReturnType<typeof face>, k: number) => void, lanes?: (L: Loc, w: ReturnType<typeof face>, x0: number, x1: number) => void): RoomOwnFn => (x) => {
  const L = locOf(x);
  ends(x, (side, k) => dress(L, face(side, 2), k));
  if (lanes) for (const l of laneWalls(x)) lanes(L, face(l.side, 2), l.x0, l.x1);
};

/** Boards nailed over a door at a closed end, a slit of light between, a mark chalked on them. */
const boardedEnd = (L: Loc, w: ReturnType<typeof face>, k: number): void => {
  const b = boarded(0, 1.6, k);
  L.add('wall', ...b.wall.map(w.g), w.g(bx(0.12, 3.0, 0.12, -1.0, 1.5, 0.06, OLD)), w.g(bx(0.12, 3.0, 0.12, 1.0, 1.5, 0.06, OLD)));
  L.add('trim', ...b.trim.map(w.g));
  L.add('glow', ...b.faint.map(w.g));
};

/** Boards leant and nailed along a lane's wall, a stain down it. */
const boardLane = (L: Loc, w: ReturnType<typeof face>, x0: number, x1: number): void => {
  for (let s = x0 + 0.4; s < x1 - 0.2; s += 1.3) L.add('wood', w.g(plank(s, 0.05, s + 0.35, 2.6, 0.1, 0.24, mix(BOARD, OLD, (Math.round(s * 3) & 3) / 3), 0.04)));
};

/** The tool-shed's: saws, a scythe and a rake hung up, the padlocked door at its end. */
const shed = corridor((L, w) => {
  L.add('wood', w.g(bx(1.6, 2.4, 0.06, 0, 1.2, 0.05, BOARD)), w.g(plank(-0.75, 0.3, 0.75, 2.1, 0.09, 0.16, OLD)));
  L.add('trim', w.g(bx(0.24, 0.08, 0.05, 0.62, 1.3, 0.11, IRON)), w.g(bx(0.1, 0.14, 0.06, 0.62, 1.2, 0.13, [0.5, 0.42, 0.28])), w.g(bar([0.57, 1.27, 0.13], [0.67, 1.27, 0.13], 0.02, 0.02, IRON)));
}, (L, w, x0, x1) => {
  const tools: ((s: number) => Geo[])[] = [
    (s) => [bar([s, 1.4, 0.06], [s + 0.1, 2.9, 0.06], 0.04, 0.04, [0.46, 0.38, 0.26]), bar([s + 0.1, 2.9, 0.07], [s + 0.9, 2.6, 0.07], 0.12, 0.012, mul(IRON, 1.5))],
    (s) => [bx(0.7, 0.2, 0.01, s, 2.2, 0.06, mul(IRON, 1.6)), bx(0.12, 0.14, 0.04, s - 0.38, 2.24, 0.06, [0.46, 0.36, 0.24])],
    (s) => [bar([s, 0.8, 0.06], [s, 2.6, 0.06], 0.04, 0.04, [0.46, 0.38, 0.26]), bx(0.5, 0.04, 0.04, s, 2.62, 0.06, IRON), ...[0, 1, 2, 3, 4, 5].map((j) => bx(0.015, 0.1, 0.015, s - 0.22 + j * 0.09, 2.68, 0.06, IRON))],
  ];
  let j = 0;
  for (let s = x0 + 0.6; s < x1 - 0.6; s += 1.4) L.add('trim', ...tools[j++ % 3]!(s).map(w.g));
});

/** Hay at the ends of the loft and the stalls, a pulley's block on its rope. */
const hay = corridor((L, w, k) => {
  for (let j = 0; j < 6; j++) L.add('cloth', w.g(ball(0.5 + (j % 3) * 0.15, -1.4 + j * 0.55, 0.25, 0.3, mix([0.56, 0.48, 0.26], [0.44, 0.38, 0.2], (j % 3) / 2), 0.55, 1)));
  if (k === 0) L.sway('trim', { pivot: w.p(0, L.h, 0.8), axis: [1, 0, 0], swing: 0.05, rate: 0.7 }, w.g(rod([0, L.h, 0.8], [0, 2.6, 0.8], 0.02, ROPE, 5)), w.g(bx(0.16, 0.3, 0.12, 0, 2.5, 0.8, [0.36, 0.28, 0.2])), w.g(cy(0.1, 0.1, 0.05, 0, 2.5, 0.85, IRON, 10).rotateX(0)));
}, boardLane);

/** The garret and the landing under the boarded upstairs: its ends boarded, the books stacked by them. */
const garret = corridor((L, w, k) => {
  boardedEnd(L, w, k);
  for (let j = 0; j < 5; j++) L.add('wood', w.g(bx(0.5, 0.08, 0.36, -1.5 + (j % 2) * 0.1, 0.04 + j * 0.085, 0.4, mix([0.3, 0.2, 0.14], [0.2, 0.16, 0.12], (j % 3) / 2), 0, 0, (j % 3 - 1) * 0.04)));
}, boardLane);

const boardedRoom = corridor(boardedEnd, boardLane);

/** The yard: a fence's rails at its ends, a chopping block's axe-marks on a stump-high beam. */
const yard = corridor((L, w) => {
  for (const y of [0.5, 1.1]) L.add('wood', w.g(bx(3.6, 0.12, 0.08, 0, y, 0.12, [0.42, 0.38, 0.32])));
  for (const s of [-1.6, 0, 1.6]) L.add('wood', w.g(bx(0.14, 1.4, 0.14, s, 0.7, 0.1, OLD)));
}, (L, w, x0, x1) => {
  for (let s = x0 + 0.8; s < x1 - 0.3; s += 1.8) L.add('wood', w.g(bx(0.14, 1.3, 0.14, s, 0.65, 0.1, OLD)));
  for (const y of [0.45, 1.05]) L.add('wood', w.g(bx(x1 - x0, 0.1, 0.06, (x0 + x1) / 2, y, 0.12, [0.42, 0.38, 0.32])));
});

/** The board walls of a flight: upright planks of every age nailed edge to edge, gapped where they have shrunk, a rail of a split pole. */
function boardFlight(F: Flight, L: Loc, wall: Flight['walls'][number]): void {
  const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
  for (let s = a, j = 0; s < b - 0.1; j++) {
    const wide = 0.26 + ((j * 5) % 3) * 0.06;
    const lo = F.y(wall.v(s + wide / 2)) - 0.4;
    L.add('wood', soft(wall.w.g(bx(wide - 0.026, L.h - lo, 0.04, s + wide / 2, (lo + L.h) / 2, 0.055, mix(BOARD, OLD, ((j * 7) % 4) / 3)))));
    s += wide + (j % 6 === 3 ? 0.04 : 0);
  }
  L.add('wood', ...wallRail(F, wall, 0.9, 0.16, mul(OLD, 0.9), OLD, 1.6, 0.08));
}

/** The hay stair up from the stalls: board walls, hay spilling from the loft through the gaps at its head, harness and a coil of rope on
 *  pegs, a hay fork hung up. */
const hayStair: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  const up = F.y(L.half) > F.y(-L.half) ? 1 : -1;
  for (const wall of F.walls) {
    boardFlight(F, L, wall);
    alongWall(F, wall, 2.6, (s, y, k) => {
      L.add('trim', wall.w.g(bx(0.05, 0.05, 0.2, s, y + 1.8, 0.16, OLD)));
      if ((k + (wall.side === 'left' ? 1 : 0)) % 2) L.add('cloth', ...strand(s, y + 1.78, 0.24, 0.9, [0.24, 0.16, 0.1], 0.05, 0).map(wall.w.g), wall.w.g(hoop(0.22, 0.03, 0, 0, 0, [0.2, 0.14, 0.1], 14).rotateX(Math.PI / 2).translate(s, y + 0.68, 0.24)));
      else L.add('cloth', wall.w.g(hoop(0.24, 0.05, 0, 0, 0, ROPE, 14).rotateX(Math.PI / 2).translate(s, y + 1.55, 0.26)), wall.w.g(hoop(0.2, 0.05, 0, 0, 0, mul(ROPE, 0.9), 14).rotateX(Math.PI / 2).translate(s + 0.04, y + 1.5, 0.3)));
    });
    for (let j = 0; j < 7; j++) {
      const s = wall.x(up * (L.half - 0.6 - j * 0.45));
      L.add('cloth', wall.w.g(ball(0.34 + (j % 3) * 0.1, s, L.h - 0.4 - (j % 2) * 0.3, 0.14, mix([0.58, 0.5, 0.28], [0.44, 0.38, 0.2], (j % 3) / 2), 0.5, 1)));
    }
  }
  const fv = -up * 2;
  L.add('trim', ...[bar([2.91, F.y(fv) + 0.9, fv], [2.91, F.y(fv) + 2.9, fv + 0.3], 0.04, 0.04, [0.46, 0.38, 0.26]), bx(0.04, 0.04, 0.34, 2.91, F.y(fv) + 2.95, fv + 0.3, IRON),
    ...[-1, 0, 1].map((j) => bar([2.91, F.y(fv) + 2.95, fv + 0.3 + j * 0.13], [2.91, F.y(fv) + 3.4, fv + 0.36 + j * 0.15], 0.02, 0.02, IRON))]);
};

/** The loft stair down to the kitchen, boarded at its foot: boards nailed across its walls and over one another, crossed and doubled, a
 *  chain stapled along them, and the dark of what came down it once, run down the boards from above. */
const loftStair: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  for (const wall of F.walls) {
    boardFlight(F, L, wall);
    alongWall(F, wall, 1.9, (s, y, k) => {
      L.add('wall', wall.w.g(plank(s - 0.8, y + 0.6 + (k % 2) * 0.3, s + 0.8, y + 2.2 - (k % 2) * 0.3, 0.1, 0.24, mix(BOARD, OLD, (k % 3) / 2), 0.05)), wall.w.g(plank(s - 0.8, y + 2.2, s + 0.8, y + 0.6, 0.15, 0.22, mix(OLD, BOARD, (k % 3) / 2), 0.05)));
      L.add('trim', ...([[-0.7, k % 2 ? 0.96 : 0.7, 0.13], [0.7, k % 2 ? 1.84 : 2.1, 0.13], [-0.7, 2.1, 0.18], [0.7, 0.7, 0.18]] as const).map(([dx, dy, z]) => wall.w.g(bx(0.03, 0.03, 0.06, s + dx, y + dy, z, IRON)))); // a nail through each board's end
      const len = 1.6 + (k % 3) * 0.7;
      L.add('trim', wall.w.g(bx(0.12 + (k % 2) * 0.08, len, 0.02, s + 0.45, L.h - len / 2 - 0.1, 0.085, [0.07, 0.08, 0.05])));
    }, 0.9);
    L.add('trim', ...wallRail(F, wall, 2.5, 0.1, mul(IRON, 0.8), IRON, 1.3, 0.035));
  }
};

export const WHATELEY: Readonly<Record<string, RoomOwnFn>> = {
  'whateley_farm/upstairs': upstairs,
  'whateley_farm/kitchen': kitchen,
  'whateley_farm/barn': barn,
  'whateley_farm/shed': shed,
  'whateley_farm/boarded': boardedRoom,
  'whateley_farm/garret': garret,
  'whateley_farm/landing': garret,
  'whateley_farm/hayloft': hay,
  'whateley_farm/stalls': hay,
  'whateley_farm/yard': yard,
  'whateley_farm/hay_stair': hayStair,
  'whateley_farm/loft': loftStair,
};


