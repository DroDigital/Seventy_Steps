/**
 * The Waite house in Innsmouth, room by room ("The Thing on the Doorstep", with "The Shadow over Innsmouth"; 2026-12-12): old Ephraim
 * Waite's house, which Asenath was raised in, its locked library of the forbidden books, the cellar where Edward Derby buried what wore
 * her body under the old boxes, and the doorstep where it came knocking three and two; portraits of the Waites and the Marshes with the
 * Innsmouth look upon them, the Deep Ones' pale gold, the sea and Devil Reef beyond the windows. What is here hangs, is on a wall or
 * overhead; what a body bumps into is in the rooms' sets. Render only.
 */

import * as THREE from 'three';
import { globeLamp, shipLantern, stormLantern } from '../lampForms';
import { tint } from '../meshKit';
import { wash } from '../wallWash';
import type { Rgb } from '../palette';
import type { RoomOwnFn } from '../roomOwn';
import { grilleCaseGeos } from './shapesLairsB';
import { ball, bar, bookRuns, BRASS, bx, cy, ends, face, fuse, GOLD, laneWalls, locOf, mix, mul, PAPER, plank, rod, strand, IRON, turned, wallFree, type Geo, type Loc, type Side } from './lairsBKit';
import { alongWall, flightOf, wallRail } from './flightLairsB';

const GILT: Rgb = mul(GOLD, 0.75);
const SEA_NIGHT: Rgb = [0.03, 0.05, 0.07];
const MOON: Rgb = [0.86, 0.88, 0.8];
const SALT: Rgb = [0.5, 0.58, 0.54];
const DARK: Rgb = [0.16, 0.11, 0.09];

/** A portrait in its gilt frame (wall frame, centred on x = s at height y): a sitter with the Innsmouth look by `fish` (0 a man, 1 far gone). */
function portrait(s: number, y: number, w: number, fish: number, woman: boolean, k: number): { trim: Geo[]; cloth: Geo[]; shine: Geo[] } {
  const h = w * 1.3;
  const ground: Rgb = mix([0.16, 0.14, 0.1], [0.08, 0.12, 0.12], k % 2);
  const skin: Rgb = mix([0.7, 0.58, 0.46], [0.5, 0.58, 0.5], fish);
  const trim: Geo[] = [bx(w, h, 0.03, s, y, 0.03, ground)];
  // (2026-12-22: each layer of the paint a centimetre before the last, and all at half-centimetres off the wall: its own relief stands at whole ones)
  trim.push(bx(w * 0.62, h * 0.36, 0.02, s, y - h * 0.3, 0.055, woman ? [0.1, 0.12, 0.16] : [0.06, 0.05, 0.05])); // the dark coat or gown
  trim.push(bx(w * 0.36 * (1 + fish * 0.18), h * 0.36, 0.02, s, y + h * 0.06, 0.065, skin)); // the face: wider as it goes
  trim.push(bx(w * 0.12 * (1 - fish * 0.5), h * 0.06, 0.02, s, y - h * 0.11, 0.075, mul(skin, 0.85))); // the chin, receding
  if (woman) trim.push(bx(w * 0.46, h * 0.44, 0.02, s, y + h * 0.14, 0.045, [0.06, 0.05, 0.04])); // her dark hair behind
  else trim.push(bx(w * 0.3, h * 0.12, 0.02, s, y - h * 0.06, 0.085, mix([0.5, 0.48, 0.46], [0.3, 0.32, 0.3], fish))); // his beard
  trim.push(bx(w * 0.16 * (1 + fish), h * 0.012, 0.02, s, y - h * 0.03, 0.095, [0.2, 0.1, 0.1])); // the wide mouth
  const eye = 0.035 * w * (1 + fish * 1.2);
  const shine = [ball(eye, s - w * (0.08 + fish * 0.03), y + h * 0.1, 0.08, [0.7, 0.74, 0.62], 1, 1), ball(eye, s + w * (0.08 + fish * 0.03), y + h * 0.1, 0.08, [0.7, 0.74, 0.62], 1, 1)]; // the eyes that never close, pale and starting
  trim.push(ball(eye * 0.45, s - w * (0.08 + fish * 0.03), y + h * 0.1, 0.08 + eye * 0.8, [0.02, 0.02, 0.02], 1, 0), ball(eye * 0.45, s + w * (0.08 + fish * 0.03), y + h * 0.1, 0.08 + eye * 0.8, [0.02, 0.02, 0.02], 1, 0));
  const cloth: Geo[] = [];
  for (const [x0, y0, x1, y1] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]] as const) cloth.push(plank(s + x0 * w / 2, y + y0 * h / 2, s + x1 * w / 2, y + y1 * h / 2, 0.075, 0.14, GILT, 0.08));
  return { trim, cloth, shine };
}

/** The study: the great window on the night sea and Devil Reef, the portraits of Ephraim and of Asenath, the chimneypiece with the pale gold on it. */
const study: RoomOwnFn = (x) => {
  const L = locOf(x);
  const far = face('far', L.half - 0.5);
  const [W, lo, hi] = [11, 1.1, 5.4];
  // The window: the sea, the moon low over it, its track, the black line of the reef and its breakers; the panes in their bars.
  const fwd = (g: Geo): Geo => far.g(g.translate(0, 0, 0.12)); // the window's picture a hand off the wall: a faint face nearer would fight it
  L.add('faint', fwd(bx(W, hi - lo, 0.03, 0, (lo + hi) / 2, 0.03, SEA_NIGHT)));
  L.add('cloth', fwd(bx(W, (hi - lo) * 0.42, 0.02, 0, hi - (hi - lo) * 0.21, 0.06, [0.05, 0.07, 0.11])));
  L.add('glow', fwd(disc(0.42, 0.02, 2.6, 4.15, 0.08, MOON, 18)));
  for (let k = 0; k < 9; k++) L.sway('shine', { pivot: far.p(2.6, 2.1 - k * 0.11, 0.19), bob: 0.012, bobRate: 1.3 + k * 0.3, phase: k * 1.7 }, fwd(bx(0.9 - k * 0.06, 0.03, 0.02, 2.6 + Math.sin(k * 2.2) * 0.12, 2.75 - k * 0.15, 0.065, mul(MOON, 0.7 - k * 0.04))));
  const reef: Geo[] = [];
  for (let k = 0; k < 8; k++) reef.push(bx(0.5 + (k % 3) * 0.3, 0.1 + (k % 2) * 0.08, 0.02, -3.8 + k * 0.7, 2.95, 0.07, [0.015, 0.015, 0.02]));
  L.add('trim', ...reef.map(fwd));
  L.add('cloth', fwd(bx(4.4, 0.03, 0.02, -1.6, 2.86, 0.075, [0.3, 0.34, 0.36])));
  const bars: Geo[] = [];
  for (let k = 0; k <= 10; k++) bars.push(bx(0.08, hi - lo, 0.1, -W / 2 + (k / 10) * W, (lo + hi) / 2, 0.1, DARK));
  for (let k = 0; k <= 5; k++) bars.push(bx(W + 0.1, 0.08, 0.1, 0, lo + (k / 5) * (hi - lo), 0.1, DARK));
  bars.push(bx(W + 0.8, 0.22, 0.5, 0, lo - 0.11, 0.13, mul(DARK, 1.4)), bx(W + 0.8, 0.3, 0.2, 0, hi + 0.18, 0.0, mul(DARK, 1.4))); // (sill and head set back by the hand the picture is brought forward)
  L.add('wood', ...bars.map(fwd));
  for (const e of [-1, 1]) { // its curtains, heavy and stirring in the draught off the sea
    const s = e * (W / 2 + 0.7);
    if (e < 0) L.add('trim', far.g(bar([-W / 2 - 1.4, hi + 0.42, 0.25], [W / 2 + 1.4, hi + 0.42, 0.25], 0.06, 0.06, BRASS)), ...[-W / 2 - 1.3, 0, W / 2 + 1.3].map((o) => far.g(bx(0.06, 0.06, 0.25, o, hi + 0.42, 0.125, BRASS)))); // its rod, on three brackets
    L.sway('cloth', { pivot: far.p(s, hi + 0.4, 0.25), axis: [1, 0, 0], swing: 0.025, rate: 0.5, phase: e }, ...[0, 1, 2, 3].map((j) => far.g(bx(0.36, hi - 0.1, 0.1, s + (j - 1.5) * 0.33, (hi + 0.3) / 2 + 0.05, 0.235 + (j % 2) * 0.06, mix([0.18, 0.24, 0.22], [0.12, 0.18, 0.16], j % 2)))));
  }
  L.light('window', ...(far.p(0, 3, 0.9) as [number, number, number]));
  // The portraits: old Ephraim on the one side, Asenath on the other, larger than life, the eyes pale and staring.
  for (const [side, woman] of [['left', false], ['right', true]] as const) {
    const w = face(side, L.half - 0.5);
    if (!wallFree(x, side, -1.5, 1.5)) continue;
    const p = portrait(0, 3.4, 2.3, woman ? 0.3 : 0.55, woman, woman ? 1 : 0);
    L.add('trim', ...p.trim.map(w.g));
    L.add('cloth', ...p.cloth.map(w.g));
    L.add('shine', ...p.shine.map(w.g));
  }
  // The library he kept locked: his cases of the forbidden books down both walls, behind brass grilles, a chain across each (against
  // the wall, as shallow as a case is: the wall is what a body meets).
  for (const side of ['left', 'right'] as const) {
    const w = face(side, L.half - 0.5);
    for (let s = -21.6, k = 0; s <= 21.61; s += 2, k++) {
      if (Math.abs(s) < 2.4 || (side === 'right' && s > -13.4 && s < -6.6) || !wallFree(x, side, s - 1, s + 1)) continue;
      const [u, , v] = w.p(s, 0, 0.4);
      if (!L.clear(u, v, 0.9)) continue;
      const c = grilleCaseGeos(0.92, 0.22, 3.1, k * 7 + (side === 'left' ? 1 : 2));
      const put = (g: Geo): Geo => w.g(g.translate(s, 0, 0.26));
      L.add('wood', ...c.wood.map(put));
      L.add('cloth', ...c.books.map(put));
      L.add('trim', ...c.metal.map(put));
    }
  }
  // The chimneypiece on the right, its fire long out, and on its mantel under a bell of glass the pale gold of the Deep Ones.
  const r = face('right', L.half - 0.5);
  if (wallFree(x, 'right', -12.5, -7.5)) {
    const marble: Rgb = [0.6, 0.62, 0.6];
    L.add('wall', r.g(bx(0.5, 1.5, 0.55, -11.3, 0.75, 0.28, marble)), r.g(bx(0.5, 1.5, 0.55, -8.7, 0.75, 0.28, marble)), r.g(bx(3.2, 0.4, 0.55, -10, 1.7, 0.28, marble)), r.g(bx(3.5, 0.1, 0.7, -10, 1.95, 0.35, mul(marble, 1.1))));
    L.add('trim', r.g(bx(2.1, 1.5, 0.03, -10, 0.75, 0.03, [0.02, 0.02, 0.02])), r.g(bx(1.2, 0.14, 0.25, -10, 0.08, 0.3, [0.12, 0.11, 0.1])));
    L.add('cloth', r.g(turned([[0.001, 0], [0.18, 0.01], [0.2, 0.06], [0.16, 0.22], [0.1, 0.3], [0.04, 0.36]], 0, 0, 0, mul(GOLD, 0.95), 14).scale(1, 1, 0.6).translate(-10, 2.0, 0.42)));
    L.add('shine', r.g(turned([[0.26, 0], [0.26, 0.5], [0.2, 0.58], [0.06, 0.62], [0.001, 0.62]], 0, 0, 0, [0.32, 0.38, 0.4], 14).scale(1, 1, 0.62).translate(-10, 2.0, 0.42)));
    for (const s of [-11.4, -8.6]) L.add('trim', r.g(cy(0.06, 0.04, 0.3, s, 2.0, 0.42, BRASS, 8)));
  }
};

/** The parlour: the Waites and the Marshes on its walls, each further gone than the last, a lamp on its chain, damp coming through the paper. */
const parlour: RoomOwnFn = (x) => {
  const L = locOf(x);
  let k = 0;
  for (const side of ['far', 'right', 'left', 'entry'] as Side[]) {
    const w = face(side, L.half - 0.5);
    for (const s of [-4.5, 4.5]) {
      if (!wallFree(x, side, s - 0.9, s + 0.9)) continue;
      const [u, , v] = w.p(s, 0, 0.5);
      if (!L.clear(u, v, 0.7)) continue;
      const p = portrait(s, 3.1, 1.2, Math.min(1, k * 0.2), k % 3 === 1, k);
      L.add('trim', ...p.trim.map(w.g));
      L.add('cloth', ...p.cloth.map(w.g));
      L.add('shine', ...p.shine.map(w.g));
      k++;
    }
    for (let j = 0; j < 4; j++) { // the salt coming through, risen from the floor (2026-12-23: it had been dark boards hung on the wall)
      const s = -7 + j * 4.3 + ((j * 7 + side.length) % 5) * 0.2;
      const [rx, ry] = [0.8 + (j % 3) * 0.3, 0.9 + (j % 2) * 0.5];
      if (wallFree(x, side, s - rx, s + rx, 1.2)) L.add('trim', w.g(wash(rx, ry, s, ry * 0.85, 0.014, mul(SALT, 1.15), j * 3.7 + side.length, { strength: 0.6, foot: 0.7, rough: 0.9 })));
    }
  }
  const move = { pivot: [0, L.h, 0] as const, axis: [1, 0, 0.3] as const, swing: 0.03, rate: 0.6 };
  L.sway('iron', move, ...strand(0, L.h, 0, 1.4, BRASS, 0.025, 4));
  x.hang(globeLamp(1.1, [0.9, 0.86, 0.66]), [0, L.h - 1.4, 0], move);
};

/** The hidden laboratory: shelves of what was kept in spirits, pale shapes in green jars, and her chalked figures. */
const laboratory: RoomOwnFn = (x) => {
  const L = locOf(x);
  for (const side of ['far', 'right', 'left'] as Side[]) {
    const w = face(side, L.half - 0.5);
    for (const s of [-4, 4]) {
      if (!wallFree(x, side, s - 1.7, s + 1.7)) continue;
      for (const y of [1.4, 2.2, 3.0]) {
        L.add('wood', w.g(bx(3.2, 0.05, 0.36, s, y, 0.2, DARK)));
        for (let j = 0; j < 5; j++) {
          const jx = s - 1.25 + j * 0.62;
          L.add('trim', w.g(cy(0.13, 0.13, 0.38, jx, y + 0.025, 0.2, [0.2, 0.3, 0.22], 7)), w.g(cy(0.135, 0.135, 0.05, jx, y + 0.4, 0.2, mul(IRON, 1.2), 7)));
          L.add('faint', w.g(ball(0.08, jx, y + 0.2, 0.2, mix([0.5, 0.56, 0.44], [0.62, 0.6, 0.5], j % 2), 1.2 + (j % 3) * 0.2, 1)));
        }
      }
    }
    for (let j = 0; j < 7; j++) L.add('trim', w.g(bx(0.5, 0.03, 0.02, -1.2 + j * 0.4, 4.4 + Math.sin(j * 1.9) * 0.3, 0.03, mul(PAPER, 0.85), 0, 0, j * 0.7)));
  }
};

/** The cellar: its low beams, the coal-chute's mouth, cobwebs, a lantern left on a nail where he dug. */
const cellar: RoomOwnFn = (x) => {
  const L = locOf(x);
  for (const v of [-5, 0, 5]) L.add('beam', bx(2 * L.half - 0.96, 0.3, 0.3, 0, L.h - 1.1, v, mul(DARK, 1.3))); // from wall to wall
  for (let k = 0; k < 10; k++) { // cobwebs from the beams, grey sheets
    const [u, v] = [-6 + (k % 5) * 3, k < 5 ? -5 : 5];
    L.add('faint', bx(1.2, 0.6, 0.01, u, L.h - 1.46, v + 0.02, [0.18, 0.18, 0.18], 0, 0.12, (k % 3) * 0.12)); // (their heads in the beam)
  }
  const w = face('far', L.half - 0.5);
  if (wallFree(x, 'far', 3, 6)) L.add('wood', w.g(bar([4.5, 1.0, 0.1], [4.5, 3.4, 1.4], 0.9, 0.06, mul(DARK, 1.5))), w.g(bx(1.0, 0.8, 0.03, 4.5, 4.2, 0.03, [0.01, 0.01, 0.01])));
  const move = { pivot: [3, L.h - 1.25, 0] as const, axis: [1, 0, 0] as const, swing: 0.02, rate: 0.7 };
  L.sway('iron', move, ...strand(3, L.h - 1.25, 0, 0.55, IRON, 0.02, 2));
  x.hang(stormLantern(), [3, L.h - 1.8, 0], move);
};

const corridor = (dress: (L: Loc, w: ReturnType<typeof face>, k: number) => void, lanes?: (L: Loc, w: ReturnType<typeof face>, x0: number, x1: number) => void): RoomOwnFn => (x) => {
  const L = locOf(x);
  ends(x, (side, k) => dress(L, face(side, 2), k));
  if (lanes) for (const l of laneWalls(x)) lanes(L, face(l.side, 2), l.x0, l.x1);
};

/** A door at a closed end: its panels, its brass knocker; at the stoop, wet prints come to it, and a dark stain under it. */
const door = (wet: boolean) => (L: Loc, w: ReturnType<typeof face>): void => {
  L.add('wood', w.g(bx(1.5, 2.8, 0.08, 0, 1.4, 0.05, [0.2, 0.22, 0.2])), w.g(bx(1.9, 0.2, 0.14, 0, 2.95, 0.07, [0.4, 0.44, 0.42])));
  for (const [px, py] of [[-0.35, 0.8], [0.35, 0.8], [-0.35, 2.0], [0.35, 2.0]] as const) L.add('trim', w.g(bx(0.5, 0.9, 0.03, px, py, 0.1, [0.16, 0.18, 0.16])));
  L.add('cloth', w.g(hoopRing(0, 1.6, 0.12)), w.g(bx(0.12, 0.12, 0.04, 0, 1.76, 0.11, BRASS)));
  if (wet) for (let j = 0; j < 7; j++) L.add('trim', w.g(bx(0.14, 0.012, 0.3, (j % 2 ? 0.22 : -0.22), 0.015, 0.45 + j * 0.42, [0.07, 0.09, 0.08])));
};

/** A brass ring knocker standing out from a door. */
function hoopRing(x: number, y: number, z: number): Geo {
  const parts: Geo[] = [];
  for (let k = 0; k < 10; k++) { const [a0, a1] = [(k / 10) * Math.PI * 2, ((k + 1) / 10) * Math.PI * 2]; parts.push(bar([x + Math.sin(a0) * 0.12, y + Math.cos(a0) * 0.12, z], [x + Math.sin(a1) * 0.12, y + Math.cos(a1) * 0.12, z], 0.03, 0.03, BRASS)); }
  return fuse(parts);
}

/** A disc standing upright, facing +z (a moon, a clock's face), its middle at (x, y, z). */
const disc = (r: number, t: number, x: number, y: number, z: number, c: Rgb, seg = 16): Geo => tint(new THREE.CylinderGeometry(r, r, t, seg).rotateX(Math.PI / 2).translate(x, y, z), c);

/** The forbidden books behind their grilles at the library's ends, the chain across them, and more along its lanes. */
const bookEnd = (L: Loc, w: ReturnType<typeof face>, k: number): void => {
  for (let j = 0; j < 4; j++) {
    const y = 0.4 + j * 0.7;
    L.add('wood', w.g(bx(3.6, 0.05, 0.36, 0, y, 0.2, DARK)));
    L.add('trim', ...bookRuns(-1.75, 1.75, y + 0.025, 0.17, 0.26, 0.6, k * 4 + j).map(w.g));
  }
  for (let b = 0; b <= 12; b++) L.add('cloth', w.g(bx(0.025, 2.9, 0.025, -1.8 + b * 0.3, 1.75, 0.42, BRASS)));
  for (let j = 0; j < 9; j++) L.add('trim', w.g(bx(j % 2 ? 0.12 : 0.03, 0.07, j % 2 ? 0.03 : 0.09, -1.2 + j * 0.3, 1.8 - Math.sin((j / 8) * Math.PI) * 0.3, 0.46, IRON)));
};

/** The dressing room: a man's clothes on their pegs, one coat sodden and fouled; a long glass. */
const dressing = corridor((L, w, k) => {
  if (k === 0) {
    L.add('wood', w.g(bx(1.0, 2.0, 0.06, 0, 1.4, 0.06, DARK)));
    L.add('shine', w.g(bx(0.8, 1.8, 0.02, 0, 1.4, 0.1, [0.16, 0.2, 0.2])));
  }
}, (L, w, x0, x1) => {
  for (let s = x0 + 0.6, i = 0; s < x1 - 0.4; s += 0.9, i++) {
    if (i % 4 === 2) continue; // (2026-12-22: a stretch of bare wall between them, for the wall's own torch: it hung on the coats)
    L.add('trim', w.g(bar([s, 2.1, 0.03], [s, 2.15, 0.22], 0.04, 0.04, BRASS)));
    const foul = Math.round(s * 7) % 3 === 0;
    L.add('cloth', w.g(bx(0.55, 1.38, 0.12, s, 1.44, 0.16, foul ? [0.14, 0.18, 0.14] : [0.16, 0.15, 0.18])));
    if (foul) L.add('trim', w.g(bx(0.3, 0.6, 0.02, s, 0.25, 0.24, [0.06, 0.08, 0.06])));
  }
});

const cases = corridor(bookEnd, (L, w, x0, x1) => {
  for (const y of [0.5, 1.2, 1.9, 2.6]) {
    L.add('wood', w.g(bx(x1 - x0, 0.05, 0.3, (x0 + x1) / 2, y, 0.17, DARK)));
    L.add('trim', ...bookRuns(x0 + 0.1, x1 - 0.1, y + 0.025, 0.15, 0.22, 0.58, Math.round(x0 * 7 + y * 13)).map(w.g));
  }
});

/** The locked library: its cases from end to end of every wall, and over the crossing a ship's lantern, the one light in it (2026-12-23: a torch had burned in the middle of a case). */
const library: RoomOwnFn = (x) => {
  cases(x);
  const L = locOf(x);
  const move = { pivot: [0, L.h, 0] as const, axis: [1, 0, 0.4] as const, swing: 0.025, rate: 0.65 };
  L.sway('iron', move, ...strand(0, L.h, 0, 1.3, IRON, 0.022, 4));
  x.hang(shipLantern(1.15), [0, L.h - 1.3, 0], move);
};

const servants = corridor((L, w) => {
  for (let j = 0; j < 8; j++) L.add('trim', w.g(bx(0.08, 0.08, 0.04, -1.4 + j * 0.4, 2.4, 0.04, BRASS)), w.g(rod([-1.4 + j * 0.4, 2.36, 0.06], [-1.4 + j * 0.4, 2.1, 0.06], 0.008, IRON, 4)));
  L.add('wood', w.g(bx(3.5, 0.5, 0.06, 0, 2.6, 0.04, DARK)));
});

/** The main stairs down to the parlour, barred at their foot: a runner held by brass rods on every tread, the panelled dado climbing with
 *  them under a mahogany rail, and the Waites and the Marshes going down the wall, the Innsmouth look on each a little further gone. */
const mainStairs: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  const up = F.y(L.half) > F.y(-L.half) ? 1 : -1;
  for (const st of F.steps) {
    L.add('cloth', bx(1.7, 0.03, st.v1 - st.v0 + 0.002, 0, st.top + 0.02, (st.v0 + st.v1) / 2, [0.3, 0.08, 0.09]));
    for (const e of [-1, 1]) L.add('trim', bx(0.08, 0.012, st.v1 - st.v0 - 0.06, e * 0.7, st.top + 0.04, (st.v0 + st.v1) / 2, [0.12, 0.2, 0.18]));
    const rv = up > 0 ? st.v1 - 0.05 : st.v0 + 0.05;
    L.add('trim', rod([-0.95, st.top + 0.05, rv], [0.95, st.top + 0.05, rv], 0.014, mul(BRASS, 1.2), 6));
  }
  for (const wall of F.walls) {
    const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
    for (let s = a, j = 0; s < b - 0.2; s += 0.9, j++) L.add('wood', wall.w.g(bx(0.84, 0.8, 0.04, s + 0.45, F.y(wall.v(s + 0.45)) + 0.5, 0.04, mix(DARK, [0.24, 0.16, 0.12], j % 2))));
    L.add('wood', ...wallRail(F, wall, 0.98, 0.06, [0.24, 0.13, 0.1], [0.24, 0.13, 0.1], 0.9, 0.1));
    L.add('trim', ...wallRail(F, wall, 0.86, 0.1, mul(BRASS, 0.9), BRASS, 2.1, 0.05));
    if (wall.side === 'left') {
      alongWall(F, wall, 3.6, (s, y, k) => {
        const p = portrait(s, y + 2.6, 1.0 + (k % 2) * 0.2, Math.min(1, 0.15 + k * 0.2), k % 2 === 1, k);
        L.add('trim', ...p.trim.map(wall.w.g));
        L.add('cloth', ...p.cloth.map(wall.w.g));
        L.add('shine', ...p.shine.map(wall.w.g));
      }, 1.4);
    }
  }
};

/** The cellar stair: stone steps slick with the sea that comes up through the ground here, a rope rail in rings, the walls ringed white with
 *  the lines of salt it has left, and weed hung drying on the rope. */
const cellarStair: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  for (const wall of F.walls) {
    L.add('trim', ...wallRail(F, wall, 0.95, 0.1, mul(SALT, 0.7), IRON, 1.7, 0.05));
    const lo = Math.min(F.y(-L.half), F.y(L.half));
    for (let j = 0; j < 4; j++) {
      const yy = lo + 0.5 + j * 0.42 + (j % 2) * 0.1;
      const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
      // a line of salt runs level along the wall wherever the steps are below it
      const reach = (s: number): boolean => F.y(wall.v(s)) < yy - 0.2;
      let s0 = a;
      while (s0 < b && !reach(s0)) s0 += 0.1;
      let s1 = b;
      while (s1 > a && !reach(s1)) s1 -= 0.1;
      if (s1 - s0 > 0.5) L.add('trim', wall.w.g(bx(s1 - s0, 0.05 + (j % 2) * 0.03, 0.02, (s0 + s1) / 2, yy, 0.035, mix(SALT, [0.86, 0.88, 0.82], j / 3))));
    }
    alongWall(F, wall, 1.1, (s, y, k) => {
      if (k % 2) return;
      L.sway('cloth', { pivot: wall.w.p(s, y + 0.93, 0.1), axis: [1, 0, 0], swing: 0.05, rate: 0.8 + k * 0.05, phase: k }, ...[0, 1, 2].map((j) => wall.w.g(bx(0.06, 0.5 + j * 0.16, 0.02, s - 0.08 + j * 0.08, y + 0.93 - (0.25 + j * 0.08), 0.1, mix([0.14, 0.22, 0.12], [0.24, 0.28, 0.14], j / 2)))));
    }, 0.8);
  }
};

/** The servants' stair, long and steep from the cellar to the servants' hall: a plain rail, a lamp's soot up the wall, and at its head the
 *  bell board, a bell on a spring for each of the house's rooms, stirring now and then though no one has rung from them in years. */
const servantsStair: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  const up = F.y(L.half) > F.y(-L.half) ? 1 : -1;
  for (const wall of F.walls) {
    L.add('wood', ...wallRail(F, wall, 0.9, 0.08, [0.36, 0.28, 0.2], [0.36, 0.28, 0.2], 2.0, 0.06));
    const [a, b] = F.run.map(wall.x).sort((p, q) => p - q) as [number, number];
    L.add('wood', bar([a, F.y(wall.v(a)) + 0.1, 0.02], [b, F.y(wall.v(b)) + 0.1, 0.02], 0.22, 0.06, [0.24, 0.18, 0.14]));
  }
  const wall = F.walls[0]!;
  const s0 = wall.x(up * (L.half - 2.4));
  const y0 = Math.max(F.y(L.half), F.y(-L.half));
  const w = wall.w;
  L.add('wood', w.g(bx(2.6, 0.9, 0.05, s0, y0 + 3.1, 0.035, [0.3, 0.22, 0.16])), w.g(bx(2.7, 0.08, 0.1, s0, y0 + 3.58, 0.06, [0.26, 0.18, 0.13])));
  for (let k = 0; k < 8; k++) {
    const bs = s0 - 1.1 + k * 0.315;
    L.add('trim', w.g(bx(0.18, 0.08, 0.02, bs, y0 + 2.8, 0.07, mix(PAPER, [0.7, 0.66, 0.5], k % 2))));
    L.sway('trim', { pivot: w.p(bs, y0 + 3.4, 0.065), axis: [0, 0, 1], swing: 0.06 + (k % 3) * 0.03, rate: 2.2 + k * 0.37, phase: k * 1.9 }, w.g(rod([bs, y0 + 3.4, 0.065], [bs, y0 + 3.2, 0.12], 0.008, mul(IRON, 1.4), 5)), w.g(turned([[0.06, 0], [0.055, 0.03], [0.035, 0.08], [0.01, 0.1]], bs, y0 + 3.08, 0.13, mul(BRASS, 1.2), 10)));
  }
};

export const WAITE: Readonly<Record<string, RoomOwnFn>> = {
  'waite_house/study': study,
  'waite_house/parlour': parlour,
  'waite_house/laboratory': laboratory,
  'waite_house/cellar': cellar,
  'waite_house/stoop': corridor(door(true), (L, w, x0, x1) => { for (let s = x0 + 0.5; s < x1; s += 0.8) L.add('trim', w.g(bx(0.14, 0.012, 0.3, s, 0.015, 0.6 + (Math.round(s) & 1) * 0.5, [0.07, 0.09, 0.08]))); }),
  'waite_house/library': library,
  'waite_house/dressing_room': dressing,
  'waite_house/servant_hall': servants,
  'waite_house/landing': corridor(door(false)),
  'waite_house/stairs': mainStairs,
  'waite_house/cellar_stair': cellarStair,
  'waite_house/servants_stair': servantsStair,
};

