/**
 * The sculptor's tower, room by room ("Hypnos"; 2026-12-12): the studio at the top of an ancient tower where the sculptor and his
 * friend lay through their dreams and their drugs, the friend who would not look on the northern sky, where Corona Borealis climbed
 * each night; the shaft of red-gold light that came through the north window at the end; and the marble head that was found where the
 * friend had been, godlike, poppy-crowned, its pedestal cut ΥΠΝΟΣ. Here it stands under the great north window, black against the
 * Northern Crown. What is here is on a wall or overhead; what a body bumps into is in the rooms' sets. Render only.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import type { RoomOwnFn } from '../roomOwn';
import { arch, archFill, ball, bar, bx, ends, face, GOLD, laneWalls, locOf, MARBLE, mix, mul, turned, wallFree, type Geo, type Loc } from './lairsBKit';
import { alongWall, flightOf, wallRail } from './flightLairsB';
import { waterPlane } from '../waterSheet';

const SKY: Rgb = [0.02, 0.025, 0.06];
const SKY_LOW: Rgb = [0.05, 0.04, 0.07];
const CROWN: Rgb = [1, 0.66, 0.32]; // the red-gold of the Northern Crown
const STAR: Rgb = [0.72, 0.76, 0.9];
const PALE = mul(MARBLE, 0.86);

/** A disc standing upright, facing +z, its middle at (x, y, z). */
const disc = (r: number, t: number, x: number, y: number, z: number, c: Rgb, seg = 12): Geo => tint(new THREE.CylinderGeometry(r, r, t, seg).rotateX(Math.PI / 2).translate(x, y, z), c);

/** The seven stars of Corona Borealis in their half-ring, in a wall's frame about x = 0, the arc's middle at height y. */
const CORONA: readonly (readonly [number, number, number])[] = [[-1.5, -0.55, 0.7], [-1.15, 0.05, 0.8], [-0.62, 0.42, 0.85], [0, 0.52, 1.3], [0.62, 0.42, 0.8], [1.12, 0.05, 0.85], [1.48, -0.5, 0.7]];

/** The studio: the great north window with the Northern Crown in it over the head, the star chart and the reliefs on its walls. */
const studio: RoomOwnFn = (x) => {
  const L = locOf(x);
  const far = face('far', L.half - 0.5);
  const [hw, spring, rise] = [6.2, 3.3, 1.9];
  // The night in the window: the sky, lighter at its foot; its stars; the Crown, each star with its glow.
  L.add('faint', ...archFill(hw - 0.1, spring, rise, 0.15, SKY, 11).map((g) => far.g(g.translate(0, 0.5, 0)))); // (a hand off the wall, in the arch's reveal: nearer, a faint face fights the wall)
  L.add('cloth', far.g(bx(2 * hw - 0.2, 1.1, 0.02, 0, 1.1, 0.175, SKY_LOW)));
  for (let k = 0; k < 70; k++) {
    const [sx, sy] = [Math.sin(k * 12.9898) * 43758.5 % 1, Math.sin(k * 78.233) * 12345.7 % 1];
    const [px, py] = [Math.abs(sx) * 2 * (hw - 0.4) - (hw - 0.4), 1.0 + Math.abs(sy) * (spring + rise - 1.0)];
    if (py > spring + 0.5 && Math.abs(px) > Math.sqrt(Math.max(0, 1 - ((py - spring - 0.5) / rise) ** 2)) * (hw - 0.5)) continue;
    L.add('shine', far.g(bx(0.035 + (k % 3) * 0.02, 0.035 + (k % 3) * 0.02, 0.02, px, py, 0.185, mul(STAR, 0.5 + (k % 4) * 0.12))));
  }
  const [cx, cy0, cs] = [0, 4.55, 1.6];
  for (const [sx, sy, b] of CORONA) {
    L.add('glow', far.g(disc(0.06 * b + 0.04, 0.02, cx + sx * cs, cy0 + sy * cs * 0.6, 0.2, CROWN, 10)));
    L.add('glow', far.g(disc(0.22 * b, 0.015, cx + sx * cs, cy0 + sy * cs * 0.6, 0.188, mul(CROWN, 0.32), 12)));
  }
  // The window's frame: its marble arch and jambs, mullions and transoms of iron, a deep sill.
  L.add('wall', ...arch(hw + 0.2, spring + 0.5, rise, 0.5, 0.7, 0, 0.35, PALE, 17).map(far.g));
  L.add('wall', far.g(bx(0.5, spring + 0.5, 0.7, -hw - 0.2, (spring + 0.5) / 2, 0.35, PALE)), far.g(bx(0.5, spring + 0.5, 0.7, hw + 0.2, (spring + 0.5) / 2, 0.35, PALE)));
  L.add('wall', far.g(bx(2 * hw + 1.2, 0.3, 0.9, 0, 0.45, 0.45, mul(PALE, 0.9))));
  const iron: Rgb = [0.1, 0.1, 0.12];
  for (let k = -3; k <= 3; k++) {
    const mx = (k / 3.5) * hw;
    const top = spring + 0.5 + rise * Math.sqrt(Math.max(0, 1 - (mx / (hw + 0.2)) ** 2)) - 0.12;
    L.add('trim', far.g(bx(0.06, top - 0.6, 0.06, mx, (top + 0.6) / 2, 0.24, iron)));
  }
  for (const ty of [1.8, 3.0, spring + 0.5]) L.add('trim', far.g(bx(2 * hw - 0.1, 0.06, 0.06, 0, ty, 0.24, iron)));
  L.light('window', ...(far.p(0, 3.2, 2.6) as [number, number, number]));
  L.light('window', ...(far.p(0, 4.8, 1.2) as [number, number, number]));
  // The walls either side of it: drapes drawn back that the friend would draw across it, on their rods.
  for (const e of [-1, 1]) {
    const s = e * (hw + 1.6);
    L.add('trim', far.g(bar([s - 1.1, 5.6, 0.3], [s + 1.1, 5.6, 0.3], 0.07, 0.07, mul(GOLD, 0.7))));
    L.sway('cloth', { pivot: far.p(s, 5.55, 0.3), axis: [1, 0, 0], swing: 0.018, rate: 0.4, phase: e * 1.3 }, ...[0, 1, 2, 3, 4].map((j) => far.g(bx(0.42, 5.1, 0.12, s + (j - 2) * 0.38, 2.95, 0.24 + (j % 2) * 0.07, mix([0.3, 0.1, 0.12], [0.2, 0.06, 0.1], j % 2)))));
  }
  // On the left wall the friend's chart of the heavens, a great disc with the Crown marked in red-gold; on the right the sculptor's reliefs begun.
  const left = face('left', L.half - 0.5);
  if (wallFree(x, 'left', -3, 3)) {
    L.add('trim', left.g(disc(2.4, 0.03, 0, 3.2, 0.03, [0.08, 0.09, 0.14], 28)), left.g(disc(2.15, 0.02, 0, 3.2, 0.05, [0.04, 0.05, 0.1], 28)));
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; L.add('cloth', left.g(bar([Math.sin(a) * 2.18, 3.2 + Math.cos(a) * 2.18, 0.07], [Math.sin(a) * 2.38, 3.2 + Math.cos(a) * 2.38, 0.07], 0.04, 0.02, mul(GOLD, 0.6)))); }
    for (let k = 0; k < 40; k++) L.add('shine', left.g(bx(0.05, 0.05, 0.02, Math.sin(k * 7.1) * 1.8, 3.2 + Math.cos(k * 4.3) * 1.8, 0.07, mul(STAR, 0.5))));
    for (const [sx, sy] of CORONA) L.add('glow', left.g(bx(0.1, 0.1, 0.02, 0.6 + sx * 0.5, 4.0 + sy * 0.3, 0.075, CROWN)));
  }
  const right = face('right', L.half - 0.5);
  for (const s of [-8, 0, 8]) {
    if (!wallFree(x, 'right', s - 1.6, s + 1.6)) continue;
    L.add('wall', right.g(bx(2.8, 3.2, 0.2, s, 2.6, 0.1, mul(MARBLE, 0.92))));
    const R = 0.5;
    L.add('wall', right.g(ball(R, s - 0.4, 3.1, 0.22, mul(MARBLE, 0.95), 1.25, 2).scale(1, 1, 1)), right.g(bx(1.0, 1.2, 0.14, s - 0.4, 2.0, 0.24, mul(MARBLE, 0.95))));
    L.add('trim', right.g(bx(0.8, 0.5, 0.06, s + 0.7, 1.5, 0.22, mul(MARBLE, 0.8), 0, 0, 0.3)));
  }
};

/** A marble statue in a niche at a closed end: the niche's shadow, its arch, a draped figure in it. */
function niche(L: Loc, w: ReturnType<typeof face>, k: number): void {
  L.add('trim', ...archFill(0.75, 2.4, 0.75, 0.03, [0.1, 0.1, 0.12], 6).map(w.g));
  L.add('wall', ...arch(0.9, 2.4, 0.9, 0.22, 0.3, 0, 0.15, PALE, 9).map(w.g), w.g(bx(0.24, 2.4, 0.3, -0.9, 1.2, 0.15, PALE)), w.g(bx(0.24, 2.4, 0.3, 0.9, 1.2, 0.15, PALE)));
  const robe = mul(MARBLE, 0.96);
  L.add('wall', w.g(bx(0.9, 0.5, 0.3, 0, 0.25, 0.2, PALE)), w.g(bar([0, 0.5, 0.2], [0, 1.9, 0.18], 0.55, 0.3, robe)), w.g(ball(0.17, 0, 2.08, 0.2, robe, 1.2, 1)));
  if (k % 2) L.add('wall', w.g(bar([0.25, 1.7, 0.2], [0.55, 2.4, 0.25], 0.1, 0.1, robe)));
  else L.add('wall', w.g(bar([-0.25, 1.6, 0.22], [-0.4, 1.1, 0.35], 0.1, 0.1, robe)));
}

/** Pilasters and a frieze of the meander along a lane's walls, a laurel in a vase in its corners. */
function colonnade(L: Loc, w: ReturnType<typeof face>, x0: number, x1: number): void {
  for (let s = x0 + 0.7; s < x1 - 0.3; s += 2.4) L.add('wall', w.g(bx(0.4, 4.2, 0.12, s, 2.1, 0.06, PALE)), w.g(bx(0.55, 0.2, 0.2, s, 4.3, 0.1, PALE)), w.g(bx(0.55, 0.25, 0.2, s, 0.13, 0.1, PALE)));
  L.add('trim', w.g(bx(x1 - x0, 0.3, 0.06, (x0 + x1) / 2, 4.7, 0.05, mul(PALE, 0.9))));
  for (let s = x0 + 0.2; s < x1 - 0.3; s += 0.5) L.add('trim', w.g(bx(0.3, 0.04, 0.04, s + 0.15, 4.62, 0.1, mul(PALE, 0.6))), w.g(bx(0.04, 0.16, 0.04, s + 0.28, 4.7, 0.1, mul(PALE, 0.6))));
}

const corridor = (dress: (L: Loc, w: ReturnType<typeof face>, k: number) => void, lanes?: (L: Loc, w: ReturnType<typeof face>, x0: number, x1: number) => void): RoomOwnFn => (x) => {
  const L = locOf(x);
  ends(x, (side, k) => dress(L, face(side, 2), k));
  if (lanes) for (const l of laneWalls(x)) lanes(L, face(l.side, 2), l.x0, l.x1);
};

/** The loggia: its arches open on a painted night, the Crown low in it. */
const loggia = corridor((L, w, k) => {
  L.add('faint', ...archFill(1.5, 2.6, 1.3, 0.15, SKY, 8).map(w.g));
  L.add('wall', ...arch(1.7, 2.6, 1.4, 0.3, 0.3, 0, 0.15, PALE, 11).map(w.g), w.g(bx(0.3, 2.6, 0.3, -1.7, 1.3, 0.15, PALE)), w.g(bx(0.3, 2.6, 0.3, 1.7, 1.3, 0.15, PALE)), w.g(bx(3.6, 1.0, 0.3, 0, 0.5, 0.15, PALE)));
  for (let j = 0; j < 7; j++) L.add('wall', w.g(bx(0.14, 0.7, 0.14, -1.35 + j * 0.45, 1.35, 0.2, PALE)));
  if (k === 0) for (const [sx, sy] of CORONA) L.add('glow', w.g(bx(0.06, 0.06, 0.02, sx * 0.7, 3.0 + sy * 0.5, 0.18, CROWN)));
  else for (let j = 0; j < 12; j++) {
    const sx = Math.sin(j * 5.3) * 1.3;
    L.add('shine', w.g(bx(0.04, 0.04, 0.02, sx, Math.min(2.2 + Math.abs(Math.cos(j * 3.1)) * 1.4, 2.5 + 1.3 * Math.sqrt(1 - (sx / 1.5) ** 2)), 0.18, mul(STAR, 0.5)))); // (within the arch)
  }
}, colonnade);

const statues = corridor(niche, colonnade);

/** A garland of laurel hung in a swag in a wall's frame from (x0, y0) to (x1, y1), sagging `sag` in its middle: leaves as small lumps. */
function swag(x0: number, y0: number, x1: number, y1: number, sag: number, z: number): Geo[] {
  const out: Geo[] = [];
  const n = Math.max(10, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.11)); // (leaf on leaf: 2026-12-22, ten to a swag of three metres hung each by itself)
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    out.push(ball(0.09 - Math.abs(t - 0.5) * 0.06, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag, z, k % 2 ? [0.2, 0.3, 0.16] : [0.26, 0.36, 0.18], 0.8, 0));
  }
  return out;
}

/** The outer stair up from the atrium to the terrace: a marble balustrade along each wall climbing under its rail, pilasters every few
 *  steps with the laurel swagged between them, and urns on their caps. */
const outerStair: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  for (const wall of F.walls) {
    alongWall(F, wall, 0.32, (s, y) => L.add('wall', wall.w.g(turned([[0.07, 0], [0.09, 0.08], [0.05, 0.22], [0.1, 0.5], [0.05, 0.72], [0.08, 0.8]], s, y - 0.05, 0.16, PALE, 8))), 0.3);
    L.add('wall', ...wallRail(F, wall, 0.82, 0.16, PALE, PALE, 50, 0.16));
    L.add('wall', ...wallRail(F, wall, -0.04, 0.16, mul(PALE, 0.9), PALE, 50, 0.12));
    alongWall(F, wall, 3.1, (s, y) => {
      L.add('wall', wall.w.g(bx(0.36, 4.0, 0.12, s, y + 1.9, 0.06, PALE)), wall.w.g(bx(0.5, 0.18, 0.2, s, y + 3.95, 0.1, PALE)));
      L.add('wall', wall.w.g(turned([[0.12, 0], [0.18, 0.08], [0.2, 0.22], [0.1, 0.36], [0.13, 0.42]], s, y + 4.04, 0.1, mul(MARBLE, 0.92), 10)));
      const n = s + 3.1;
      if (n <= F.run[1] - 0.6) L.add('cloth', ...swag(s + 0.2, y + 3.6 + (F.y(wall.v(n)) - y) * 0.05, n - 0.2, F.y(wall.v(n)) + 3.6, 0.55, 0.16).map(wall.w.g));
    }, 0.6);
  }
};

/** The turret stair down to its barred foot: slits in the thick wall, each a sliver of the night with a star or two in it, and in the last at
 *  its head the Northern Crown. */
const turret: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  const up = F.y(L.half) > F.y(-L.half) ? 1 : -1;
  for (const wall of F.walls) {
    alongWall(F, wall, 2.4, (s, y, k) => {
      L.add('wall', wall.w.g(bx(0.5, 1.7, 0.3, s - 0.38, y + 2.0, 0.15, mul(PALE, 0.92))), wall.w.g(bx(0.5, 1.7, 0.3, s + 0.38, y + 2.0, 0.15, mul(PALE, 0.92))), wall.w.g(bx(1.26, 0.22, 0.34, s, y + 2.96, 0.17, PALE)), wall.w.g(bx(1.26, 0.18, 0.36, s, y + 1.06, 0.18, PALE)));
      L.add('faint', wall.w.g(bx(0.26, 1.7, 0.02, s, y + 2.0, 0.145, SKY)));
      const head = Math.abs(wall.v(s) - up * L.half) < 2.5 && wall.side === 'right';
      if (head) for (const [sx, sy] of CORONA) L.add('glow', wall.w.g(bx(0.035, 0.035, 0.02, s + sx * 0.07, y + 2.2 + sy * 0.6, 0.165, CROWN)));
      else for (let j = 0; j < 1 + (k % 3); j++) L.add('shine', wall.w.g(bx(0.03, 0.03, 0.02, s + (j - 1) * 0.06, y + 1.6 + ((k * 3 + j * 5) % 7) * 0.12, 0.165, mul(STAR, 0.6))));
    }, 1.0);
    L.add('wall', ...wallRail(F, wall, 0.9, 0.12, PALE, PALE, 2.4, 0.08));
  }
};

/** A medallion of the friend's head in profile under its laurel, in a wall's frame about x = s, its middle at y. */
function medallion(s: number, y: number, k: number): Geo[] {
  const st = mul(MARBLE, 0.95);
  const d = k % 2 ? 1 : -1;
  return [
    tint(new THREE.CylinderGeometry(0.75, 0.8, 0.1, 24).rotateX(Math.PI / 2).translate(s, y, 0.05), mul(MARBLE, 0.86)),
    ball(0.32, s + d * 0.04, y + 0.05, 0.13, st, 1.15, 1).scale(1, 1, 0.45).translate(0, 0, 0.07),
    bx(0.12, 0.16, 0.08, s + d * 0.33, y - 0.02, 0.16, st, 0, 0, d * 0.4),
    bx(0.22, 0.32, 0.08, s - d * 0.02, y - 0.38, 0.14, st, 0, 0, -d * 0.25),
    ...swag(s - 0.32, y + 0.22, s + 0.32, y + 0.22, -0.16, 0.2),
  ];
}

/** A small hall of the tower: on each wall its stretch of the friend carved, his head in medallions, laurel swagged over them. */
const medallionHall = (sky: boolean): RoomOwnFn => (x) => {
  const L = locOf(x);
  let k = 0;
  for (const side of ['far', 'entry', 'right', 'left'] as const) {
    const w = face(side, L.half - 0.5);
    for (const sOff of [-2.6, 2.6]) {
      if (!wallFree(x, side, sOff - 1.1, sOff + 1.1)) continue;
      if (sky && k % 2) {
        L.add('faint', ...archFill(0.9, 2.2, 0.8, 0.15, SKY, 6).map((g) => w.g(g.translate(sOff, 0.6, 0))));
        L.add('wall', ...arch(1.05, 2.8, 0.9, 0.22, 0.24, sOff, 0.12, PALE, 9).map(w.g), w.g(bx(0.26, 2.2, 0.24, sOff - 1.05, 1.7, 0.12, PALE)), w.g(bx(0.26, 2.2, 0.24, sOff + 1.05, 1.7, 0.12, PALE)), w.g(bx(2.4, 0.6, 0.26, sOff, 0.3, 0.13, PALE)));
        for (let j = 0; j < 6; j++) L.add('shine', w.g(bx(0.04, 0.04, 0.02, sOff + Math.sin(j * 4.1 + k) * 0.7, 1.2 + Math.abs(Math.cos(j * 2.3 + k)) * 2.0, 0.18, mul(STAR, 0.55))));
      } else L.add('wall', ...medallion(sOff, 2.7, k).map(w.g));
      k++;
    }
    if (wallFree(x, side, -0.6, 0.6)) L.add('wall', w.g(bx(0.5, 4.2, 0.14, 0, 2.1, 0.07, PALE)), w.g(bx(0.66, 0.24, 0.22, 0, 4.2, 0.11, PALE)));
  }
};

/** The fountain's room: at each wall a mask, its mouth running into a basin on the wall, and the well's water far below. */
const fountain: RoomOwnFn = (x) => {
  const L = locOf(x);
  let k = 0;
  for (const side of ['far', 'entry', 'right', 'left'] as const) {
    const w = face(side, L.half - 0.5);
    if (!wallFree(x, side, -1.2, 1.2)) continue;
    L.add('wall', w.g(turned([[0.2, 0], [0.7, 0.05], [0.78, 0.3], [0.72, 0.34], [0.3, 0.3]], 0, 0.6, 0, mul(MARBLE, 0.9), 16).scale(1, 1, 0.5).translate(0, 0, 0.36)));
    L.add('wall', w.g(bx(0.3, 0.6, 0.2, 0, 0.3, 0.3, PALE)));
    L.add('pool', w.g(waterPlane(1.1, 0.5, 0, 0.935, 0.38, [0.16, 0.24, 0.26], 0.6)));
    L.add('wall', w.g(tint(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 18).rotateX(Math.PI / 2).translate(0, 2.2, 0.06), PALE)));
    L.add('wall', w.g(ball(0.3, 0, 2.2, 0.14, mul(MARBLE, 0.95), 1.1, 1).scale(1, 1, 0.5).translate(0, 0, 0.06)), w.g(bx(0.16, 0.08, 0.14, 0, 2.02, 0.26, [0.16, 0.16, 0.18])));
    for (let j = 0; j < 6; j++) { const a = (j / 5) * Math.PI; L.add('cloth', w.g(ball(0.08, Math.cos(a) * 0.34, 2.2 + Math.sin(a) * 0.34, 0.2, [0.22, 0.32, 0.18], 0.8, 0))); }
    L.sway('shine', { pivot: w.p(0, 2.0, 0.3), bob: 0.03, bobRate: 3.1 + k * 0.4, phase: k }, w.g(bx(0.05, 1.08, 0.04, 0, 1.43, 0.34, [0.6, 0.72, 0.76])), w.g(bx(0.1, 0.05, 0.08, 0, 0.92, 0.36, [0.7, 0.8, 0.84])));
    k++;
  }
};

export const HYPNOS: Readonly<Record<string, RoomOwnFn>> = {
  'sculptor_studio/studio': studio,
  'sculptor_studio/loggia': loggia,
  'sculptor_studio/landing': statues,
  'sculptor_studio/foot': statues,
  'sculptor_studio/atrium': statues,
  'sculptor_studio/outer_stair': outerStair,
  'sculptor_studio/turret': turret,
  'sculptor_studio/gallery': medallionHall(false),
  'sculptor_studio/terrace': medallionHall(true),
  'sculptor_studio/fountain': fountain,
  'sculptor_studio/garden': corridor(niche, (L, w, x0, x1) => { for (let s = x0 + 0.6; s < x1 - 0.2; s += 1.1) if (Math.abs(s) < L.half - 2.6) L.add('cloth', w.g(ball(0.42, s, 0.42, 0.2, [0.16, 0.26, 0.14], 1.1, 1)), w.g(ball(0.3, s + 0.4, 0.9, 0.16, [0.2, 0.32, 0.16], 1.2, 1))); }),
};
