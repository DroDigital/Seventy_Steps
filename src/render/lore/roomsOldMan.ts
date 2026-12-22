/**
 * The Terrible Old Man's house on Water Street, Kingsport, room by room ("The Terrible Old Man"; 2026-12-12): he was a captain of East
 * India clipper ships; his front yard has gnarled trees and large stones oddly grouped and painted like the idols of an obscure Eastern
 * temple; in his room he keeps a table of peculiar bottles, in each a small piece of lead suspended pendulum-wise from a string, which he
 * calls by name (Jack, Scar-Face, Long Tom, Spanish Joe, Peters, Mate Ellis) and which vibrate as if in answer. What is here hangs, is on a
 * wall or overhead: what a body bumps into is in the rooms' sets (data/hallSetsLairs.ts, data/roomSets.ts). Render only.
 */

import { fireDogs } from '../fireBodies';
import { bowlFire, fireLight } from '../fireSpot';
import type { Rgb } from '../palette';
import type { RoomOwnFn } from '../roomOwn';
import { ball, bar, BRASS, bx, cy, ends, face, hoop, IRON, laneWalls, locOf, mix, mul, OAK, PAPER, plank, rod, ROPE, strand, turned, wallFree, type Geo, type Loc, type Side } from './lairsBKit';
import { alongWall, flightOf, wallRail } from './flightLairsB';

const GREENS: readonly Rgb[] = [[0.16, 0.3, 0.2], [0.34, 0.24, 0.1], [0.3, 0.36, 0.38], [0.14, 0.2, 0.3]];
const SEA: Rgb = [0.12, 0.18, 0.22];
const SAIL: Rgb = [0.72, 0.68, 0.58];
const SIDES: readonly Side[] = ['right', 'left'];

/** A bottle hung by its neck from a string (its pivot the string's top), swinging; `y` the string's top. */
function hungBottle(L: Loc, u: number, y: number, v: number, len: number, k: number): void {
  const c = GREENS[k % 4]!;
  const s = 0.34 + (k % 3) * 0.08;
  const b = y - len - s;
  L.sway('trim', { pivot: [u, y, v], axis: [Math.cos(k * 2.1), 0, Math.sin(k * 2.1)], swing: 0.06 + (k % 4) * 0.025, rate: 0.9 + (k % 5) * 0.21, phase: k * 1.37 },
    rod([u, y, v], [u, b + s, v], 0.006, ROPE, 4),
    turned([[0.001, 0], [0.08, 0.01], [0.085, s * 0.55], [0.05, s * 0.72], [0.025, s * 0.86], [0.03, s]], u, b, v, c, 9));
}

/** A ship's lantern, its bail on a chain: the frame, the glass's glow, its light. */
function shipLantern(L: Loc, u: number, top: number, v: number, len: number, k: number): void {
  const y = top - len;
  const move = { pivot: [u, top, v] as const, axis: [1, 0, k % 2 ? 0.5 : -0.5] as const, swing: 0.035, rate: 0.7 + k * 0.09, phase: k * 2.3 };
  L.sway('trim', move, ...strand(u, top, v, len - 0.05, IRON, 0.025, 4), cy(0.16, 0.13, 0.06, u, y - 0.05, v, BRASS, 8), cy(0.13, 0.16, 0.06, u, y - 0.48, v, BRASS, 8),
    ...[0, 1, 2, 3].map((j) => bx(0.025, 0.38, 0.025, u + Math.sin(j * 1.57 + 0.78) * 0.13, y - 0.26, v + Math.cos(j * 1.57 + 0.78) * 0.13, BRASS)));
  L.sway('glow', move, cy(0.1, 0.1, 0.34, u, y - 0.44, v, [1, 0.8, 0.5], 8));
  L.light('lamp', u, y - 0.3, v, { flame: 0.7 });
}

/** A ship's figurehead in its own frame on a wall (x along, y up, z out): a robed woman leaning out from the stem's knee, a hand at her breast. */
function figurehead(): { wood: Geo[]; trim: Geo[] } {
  const white: Rgb = [0.76, 0.72, 0.64];
  const gilt = mul(BRASS, 1.3);
  const wood = [
    bar([0, 1.9, 0.05], [0, 3.2, 0.9], 0.5, 0.42, [0.3, 0.22, 0.15]), // the knee of the stem it was cut from
    turned([[0.32, 0], [0.36, 0.5], [0.26, 1.1], [0.2, 1.3], [0.1, 1.38]], 0, 0, 0, white, 10).rotateX(0.7).translate(0, 2.55, 0.45), // her robed body leaning out
    ball(0.17, 0, 3.75, 1.3, [0.8, 0.7, 0.58], 1.2, 1), // her head, looking ahead
    ball(0.2, 0, 3.82, 1.2, [0.22, 0.14, 0.1], 1.0, 1), // her hair
    bar([0.24, 3.1, 0.95], [0.08, 3.4, 1.2], 0.1, 0.1, white), bar([-0.24, 3.1, 0.95], [-0.12, 3.25, 1.18], 0.1, 0.1, white),
  ];
  const trim = [bx(0.6, 0.06, 0.08, 0, 2.15, 0.3, gilt, 0, 0.6), hoop(0.24, 0.03, 0, 3.0, 0.86, gilt, 14)];
  return { wood, trim };
}

/** A clipper under sail in a gilt frame, in a wall's frame about x = 0 at height `y`: the sea, the hull, three masts, her canvas. */
function clipper(y: number, w: number): { trim: Geo[]; cloth: Geo[] } {
  const hh = w * 0.62;
  const trim = [bx(w, hh, 0.03, 0, y, 0.03, [0.16, 0.2, 0.26]), bx(w - 0.1, hh * 0.38, 0.02, 0, y - hh * 0.28, 0.05, SEA)];
  trim.push(bx(w * 0.56, 0.12, 0.02, 0, y - hh * 0.12, 0.06, [0.1, 0.08, 0.07]));
  for (const k of [-1, 0, 1]) trim.push(bx(0.02, hh * 0.56, 0.02, k * w * 0.18, y + hh * 0.14, 0.065, [0.12, 0.1, 0.08]));
  const cloth: Geo[] = [];
  for (const k of [-1, 0, 1]) for (let j = 0; j < 3; j++) cloth.push(bx(w * (0.2 - j * 0.035), hh * 0.13, 0.015, k * w * 0.18, y + hh * (-0.02 + j * 0.15), 0.07, mix(SAIL, PAPER, j * 0.2)));
  for (const [x0, y0, x1, y1] of [[-w / 2, -hh / 2, w / 2, -hh / 2], [-w / 2, hh / 2, w / 2, hh / 2], [-w / 2, -hh / 2, -w / 2, hh / 2], [w / 2, -hh / 2, w / 2, hh / 2]] as const) cloth.push(plank(x0, y + y0, x1, y + y1, 0.06, 0.1, mul(BRASS, 1.2), 0.07));
  return { trim, cloth };
}

/** The captain's room of bottles: a great iron hoop under the roof hung with bottles that answer him, his lanterns on it; figureheads on the walls; harpoons and oars crossed. */
const bottles: RoomOwnFn = (x) => {
  const L = locOf(x);
  const [R, ring] = [6.5, L.h - 1.35];
  // The hoop: an iron ring as a ship's top might carry, on four chains from the roof beams.
  L.add('trim', hoop(R, 0.07, 0, ring, 0, IRON, 48), hoop(R - 0.18, 0.04, 0, ring - 0.06, 0, mul(IRON, 1.3), 48));
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    L.add('trim', ...strand(Math.sin(a) * R, L.h, Math.cos(a) * R, L.h - ring, IRON, 0.035, 5));
    L.add('beam', bx(0.3, 0.2, 0.3, Math.sin(a) * R, L.h - 0.1, Math.cos(a) * R, OAK));
  }
  for (let k = 0; k < 44; k++) { // the bottles on their strings all about it, two rows deep
    const a = (k / 44) * Math.PI * 2 + (k % 2) * 0.05;
    const rr = k % 2 ? R - 0.12 : R + 0.02;
    hungBottle(L, Math.sin(a) * rr, ring - 0.04, Math.cos(a) * rr, 0.35 + ((k * 7) % 5) * 0.12, k);
  }
  for (let k = 0; k < 4; k++) shipLantern(L, Math.sin(k * Math.PI / 2) * (R - 0.1), ring - 0.05, Math.cos(k * Math.PI / 2) * (R - 0.1), 0.6, k);
  // A smaller hoop over the far end, above his table, the six that have names: larger bottles, longer strings.
  for (let k = 0; k < 6; k++) hungBottle(L, -3 + k * 1.2, L.h, L.half - 5.2, 1.6 + (k % 2) * 0.3, 100 + k);
  L.add('beam', bx(8.4, 0.24, 0.3, 0, L.h - 0.12, L.half - 5.2, OAK));
  // The side walls: a figurehead leaning out over each, between them crossed harpoons and oars.
  for (const side of SIDES) {
    const w = face(side, L.half - 0.5);
    for (const s of [-9, 9]) {
      if (!wallFree(x, side, s - 1, s + 1)) continue;
      const [u, , v] = w.p(s, 0, 0.5);
      if (!L.clear(u, v, 1.2)) continue;
      const f = figurehead();
      L.add('wood', ...f.wood.map((g) => w.g(g.translate(s, 0, 0))));
      L.add('trim', ...f.trim.map((g) => w.g(g.translate(s, 0, 0))));
    }
    for (const s of [-15, 0, 15]) {
      if (!wallFree(x, side, s - 1.4, s + 1.4)) continue;
      const iron = mul(IRON, 1.4);
      L.add('trim', w.g(bar([s - 1.3, 2.6, 0.1], [s + 1.3, 4.6, 0.1], 0.05, 0.05, [0.4, 0.32, 0.22])), w.g(bar([s + 1.3, 2.6, 0.14], [s - 1.3, 4.6, 0.14], 0.05, 0.05, [0.4, 0.32, 0.22])));
      L.add('trim', w.g(bar([s + 1.3, 4.6, 0.1], [s + 1.55, 4.85, 0.1], 0.12, 0.03, iron)), w.g(bar([s - 1.3, 4.6, 0.14], [s - 1.55, 4.85, 0.14], 0.12, 0.03, iron)));
      for (const [ds, y, out] of [[0, 3.6, 0.24], [-0.7, 3.04, 0.17], [0.7, 3.04, 0.2]] as const) L.add('trim', w.g(bar([s + ds, y - 0.05, -0.04], [s + ds, y - 0.05, out], 0.045, 0.045, iron)), w.g(bx(0.045, 0.09, 0.03, s + ds, y - 0.01, out, iron))); // the hooks they are hung on (2026-12-22: they crossed on the air, 7 cm off the wall)
      L.add('wood', w.g(bar([s, 2.4, 0.2], [s, 5.2, 0.2], 0.08, 0.06, [0.5, 0.42, 0.3])), w.g(bx(0.28, 0.9, 0.05, s, 2.2, 0.2, [0.5, 0.42, 0.3])));
    }
  }
  // Over the far wall's dresser of bottles, a sea-chart of the Indies and a pair of crossed cutlasses.
  const far = face('far', L.half - 0.5);
  L.add('trim', far.g(bx(3.6, 1.0, 0.03, 0, 5.1, 0.04, mul(PAPER, 0.7))));
  for (let k = 0; k < 7; k++) L.add('trim', far.g(bx(0.5 + (k % 3) * 0.3, 0.012, 0.02, -1.2 + k * 0.4, 4.9 + (k % 2) * 0.3, 0.06, SEA, 0, 0, (k % 3) * 0.3)));
};

/** The front hall: the clipper she was in her gilt frame over the way through, a ship's bell, the glass, oilskins on their pegs. */
const frontHall: RoomOwnFn = (x) => {
  const L = locOf(x);
  for (const side of ['far', 'right', 'left', 'entry'] as const) {
    const w = face(side, L.half - 0.5);
    if (wallFree(x, side, -1.6, 1.6)) {
      const c = clipper(3.6, 2.6);
      L.add('trim', ...c.trim.map(w.g));
      L.add('cloth', ...c.cloth.map(w.g));
    }
    if (side === 'right' && wallFree(x, side, 3, 5)) { // the ship's bell on its bracket, its rope's tail
      L.add('trim', w.g(bar([4, 3.1, 0.03], [4, 3.1, 0.5], 0.06, 0.06, IRON)), w.g(bx(0.3, 0.08, 0.06, 4, 3.1, 0.05, IRON)));
      L.add('cloth', w.g(turned([[0.22, 0], [0.2, 0.06], [0.15, 0.24], [0.1, 0.34], [0.04, 0.38]], 4, 2.6, 0.48, mul(BRASS, 1.25), 14)));
      L.sway('trim', { pivot: w.p(4, 2.6, 0.48), axis: [1, 0, 0], swing: 0.05, rate: 0.8 }, w.g(rod([4, 2.6, 0.48], [4, 1.8, 0.48], 0.015, ROPE, 5)));
    }
    if (side === 'left' && wallFree(x, side, -5, -3)) { // the glass in its case, the oilskins and a sou'wester on their pegs
      L.add('wood', w.g(bx(0.3, 1.1, 0.08, -4, 3.0, 0.05, OAK)));
      L.add('cloth', w.g(bx(0.2, 0.2, 0.02, -4, 3.25, 0.1, [0.84, 0.8, 0.7])), w.g(bx(0.012, 0.09, 0.02, -4, 3.27, 0.115, [0.1, 0.08, 0.06], 0, 0, 0.6)));
      for (const k of [0, 1, 2]) {
        const s = 3.2 + k * 0.7;
        L.add('trim', w.g(bar([s, 2.0, 0.03], [s, 2.05, 0.2], 0.04, 0.04, OAK)));
        if (k < 2) L.add('cloth', w.g(bx(0.5, 1.2, 0.1, s, 1.4, 0.14, [0.46, 0.4, 0.16])), w.g(bx(0.44, 0.2, 0.12, s, 1.98, 0.14, [0.42, 0.36, 0.14])));
        else L.add('cloth', w.g(cy(0.18, 0.14, 0.16, s, 1.9, 0.18, [0.46, 0.4, 0.16], 10)));
      }
    }
  }
  shipLantern(L, 0, L.h, 0, 1.6, 0);
};

/** The yard's own: weathered clapboard on its walls, gutters dripping, a pump; the trees and stones are its set's. */
const wellYard: RoomOwnFn = (x) => {
  const L = locOf(x);
  for (const side of ['far', 'right', 'left', 'entry'] as const) {
    const w = face(side, L.half - 0.5);
    for (let s = -7; s <= 7; s += 3.5) {
      if (!wallFree(x, side, s - 0.8, s + 0.8, 1.9)) continue;
      L.add('trim', w.g(bx(1.1, 1.5, 0.03, s, 3.4, 0.03, [0.05, 0.05, 0.06])), w.g(bx(1.3, 0.1, 0.1, s, 4.2, 0.06, [0.5, 0.5, 0.48])), w.g(bx(1.3, 0.1, 0.12, s, 2.6, 0.07, [0.5, 0.5, 0.48])));
      for (const sx of [-0.62, 0.62]) L.add('wood', w.g(bx(0.36, 1.5, 0.05, s + sx, 3.4, 0.07, [0.24, 0.3, 0.26]))); // shutters, the paint gone
      L.add('trim', w.g(bx(0.03, 1.5, 0.04, s, 3.4, 0.05, [0.4, 0.4, 0.38])), w.g(bx(1.1, 0.03, 0.04, s, 3.4, 0.05, [0.4, 0.4, 0.38])));
    }
  }
};

/** A corridor's closed ends and its lanes' walls, dressed by its room. */
const corridor = (dress: (L: Loc, w: ReturnType<typeof face>, k: number) => void, lanes?: (L: Loc, w: ReturnType<typeof face>, x0: number, x1: number) => void): RoomOwnFn => (x) => {
  const L = locOf(x);
  ends(x, (side, k) => dress(L, face(side, 2), k));
  if (lanes) for (const l of laneWalls(x)) lanes(L, face(l.side, 2), l.x0, l.x1);
};

/** The gate in the picket fence, which none of the street will pass; the end wall's weatherboards. */
const gate = corridor((L, w) => {
  for (let k = -5; k <= 5; k++) L.add('wood', w.g(bx(0.09, 1.3 + (k % 2) * 0.08, 0.04, k * 0.17, 0.65, 0.06, [0.62, 0.6, 0.54])), w.g(bx(0.1, 0.1, 0.05, k * 0.17, 1.33 + (k % 2) * 0.08, 0.06, [0.62, 0.6, 0.54], 0, 0, 0.78)));
  L.add('wood', w.g(bx(2.0, 0.07, 0.05, 0, 0.4, 0.1, [0.56, 0.54, 0.48])), w.g(bx(2.0, 0.07, 0.05, 0, 1.05, 0.1, [0.56, 0.54, 0.48])));
  L.add('trim', w.g(bx(0.14, 0.04, 0.06, -0.9, 0.5, 0.14, IRON)), w.g(bx(0.14, 0.04, 0.06, -0.9, 1.0, 0.14, IRON)));
}, (L, w, x0, x1) => {
  for (let s = x0 + 0.3; s < x1; s += 0.17) L.add('wood', w.g(bx(0.09, 1.2, 0.04, s, 0.6, 0.06, [0.6, 0.58, 0.52])));
  L.add('wood', w.g(bx(x1 - x0, 0.07, 0.05, (x0 + x1) / 2, 0.9, 0.1, [0.54, 0.52, 0.46])));
});

/** The garden: the painted stones set into its walls, the ivy over them. */
const garden = corridor((L, w, k) => {
  const paint: Rgb[] = [[0.56, 0.16, 0.12], [0.2, 0.3, 0.5], [0.66, 0.5, 0.2]];
  for (const s of [-1.1, 0.9]) {
    const h = 1.6 + ((k + (s > 0 ? 1 : 0)) % 2) * 0.4;
    L.add('wall', w.g(turned([[0.5, -0.05], [0.55, h * 0.3], [0.45, h * 0.8], [0.2, h]], s, 0, 0, [0.5, 0.49, 0.46], 8).scale(1, 1, 0.42)));
    L.add('trim', w.g(ball(0.09, s - 0.15, h * 0.72, 0.23, [0.86, 0.82, 0.66], 0.8, 1)), w.g(ball(0.09, s + 0.15, h * 0.72, 0.23, [0.86, 0.82, 0.66], 0.8, 1)), w.g(ball(0.045, s - 0.15, h * 0.72, 0.29, [0.04, 0.04, 0.04], 1, 0)), w.g(ball(0.045, s + 0.15, h * 0.72, 0.29, [0.04, 0.04, 0.04], 1, 0)));
    L.add('trim', w.g(bx(0.5, 0.07, 0.06, s, h * 0.5, 0.22, paint[(k + 1) % 3]!)), w.g(bx(0.7, 0.06, 0.05, s, h * 0.3, 0.2, paint[k % 3]!)));
  }
  for (let j = 0; j < 14; j++) L.add('cloth', w.g(ball(0.18 + (j % 3) * 0.06, -1.6 + (j % 7) * 0.5, 2.6 + Math.floor(j / 7) * 0.6 + (j % 2) * 0.2, 0.08, [0.16, 0.24, 0.14], 0.6, 1)));
}, (L, w, x0, x1) => {
  for (let s = x0 + 0.6; s < x1 - 0.3; s += 1.2) L.add('cloth', w.g(ball(0.3, s, 0.3, 0.12, [0.18, 0.26, 0.14], 0.7, 1)), w.g(ball(0.22, s + 0.5, 0.25, 0.1, [0.2, 0.3, 0.16], 0.7, 1)));
});

/** The kitchen: the hearth with its crane and kettle at its end, pots and a string of dried fish over the lanes. */
const kitchen = corridor((L, w, k) => {
  if (k > 0) return;
  const brick: Rgb = [0.42, 0.24, 0.18];
  L.add('wall', w.g(bx(0.4, 1.6, 0.6, -1.15, 0.8, 0.3, brick)), w.g(bx(0.4, 1.6, 0.6, 1.15, 0.8, 0.3, brick)), w.g(bx(2.7, 0.5, 0.6, 0, 1.85, 0.3, brick)), w.g(bx(2.9, 0.1, 0.7, 0, 2.15, 0.35, OAK)));
  L.add('trim', w.g(bx(1.9, 1.6, 0.03, 0, 0.8, 0.03, [0.03, 0.025, 0.02])), w.g(bar([-0.8, 0.2, 0.1], [-0.8, 1.4, 0.1], 0.04, 0.04, IRON)), w.g(bar([-0.8, 1.35, 0.1], [0.1, 1.35, 0.4], 0.04, 0.04, IRON)));
  L.add('trim', w.g(turned([[0.001, 0], [0.18, 0.02], [0.2, 0.18], [0.12, 0.26], [0.04, 0.28]], 0.05, 0.85, 0.4, [0.12, 0.12, 0.12], 10)), w.g(bar([0.05, 1.12, 0.4], [0.05, 1.33, 0.4], 0.02, 0.02, IRON)));
  for (const [x0, x1, y, z, to] of [[-0.44, 0.4, 0.09, 0.18, 0.21], [-0.38, 0.46, 0.09, 0.38, 0.41], [-0.34, 0.36, 0.15, 0.18, 0.4]] as const) L.add('trim', w.g(bar([x0, y, z], [x1, y + 0.01, to], 0.065, 0.055, [0.1, 0.075, 0.06]))); // two logs charred on the hearth and one across them
  L.add('trim', w.g(fireDogs(0.5, 0.09, 0.5, 0.047)));
  const fire = bowlFire('fire', [0, 0.11, 0], 0.29, 0.62, 0.45);
  L.light('fire', ...(w.p(0, fire.at[1], 0.3) as [number, number, number]), fireLight(fire));
}, (L, w, x0, x1) => {
  for (let s = x0 + 0.5; s < x1; s += 0.7) L.add('trim', w.g(bar([s, 2.4, 0.03], [s, 2.4, 0.15], 0.03, 0.03, IRON)), w.g(cy(0.13, 0.15, 0.18, s, 2.05, 0.18, mul(IRON, 1.1), 9)));
});

/** The pantry: shelves of crocks and jars up its end walls, a cask, salt fish on a line. */
const pantry = corridor((L, w) => {
  for (const y of [0.9, 1.6, 2.3]) {
    L.add('wood', w.g(bx(3.6, 0.05, 0.36, 0, y, 0.2, mul(OAK, 1.2))));
    for (let j = 0; j < 9; j++) L.add('trim', w.g(turned([[0.08, 0], [0.1, 0.1], [0.09, 0.22], [0.05, 0.26]], -1.6 + j * 0.4, y + 0.025, 0.2, j % 2 ? [0.6, 0.5, 0.36] : [0.34, 0.3, 0.26], 8)));
  }
}, (L, w, x0, x1) => {
  L.add('trim', w.g(rod([x0 + 0.2, 2.6, 0.2], [x1 - 0.2, 2.6, 0.2], 0.008, ROPE, 4)));
  for (let s = x0 + 0.5; s < x1 - 0.3; s += 0.45) L.add('wood', w.g(bx(0.1, 0.5, 0.02, s, 2.32, 0.2, [0.56, 0.48, 0.34])));
});

/** Upstairs: his sea-chests at the lanes' ends under a chart, and a clipper's portrait. */
const upper = corridor((L, w) => {
  const c = clipper(2.4, 1.8);
  L.add('trim', ...c.trim.map(w.g));
  L.add('cloth', ...c.cloth.map(w.g));
});

/** The stair up from the kitchen: a ship's companionway in a house, its rope rail rove through brass eyes, the captain's ships in their frames
 *  climbing with it, a barometer, and the ship's bell at its head that no one rings. */
const stair: RoomOwnFn = (x) => {
  const F = flightOf(x);
  const L = F.L;
  const up = F.y(L.half) > F.y(-L.half) ? 1 : -1;
  for (const wall of F.walls) {
    L.add('trim', ...wallRail(F, wall, 0.9, 0.14, ROPE, BRASS, 1.8, 0.06));
    alongWall(F, wall, 2.3, (s, y, k) => {
      if (wall.side === 'left' && k === 1) { // the barometer, its brass dial on a long case
        L.add('wood', wall.w.g(bx(0.16, 1.0, 0.06, s, y + 1.9, 0.04, OAK)));
        L.add('trim', wall.w.g(cy(0.16, 0.16, 0.05, 0, -0.025, 0, BRASS, 16).rotateX(Math.PI / 2).translate(s, y + 2.4, 0.07)), wall.w.g(bx(0.02, 0.6, 0.02, s, y + 1.75, 0.08, [0.5, 0.1, 0.08])));
        return;
      }
      const c = clipper(0, 0.8 + (k % 2) * 0.2);
      const at = (g: Geo): Geo => wall.w.g(g.translate(s, y + 1.9, 0));
      L.add('trim', ...c.trim.map(at));
      L.add('cloth', ...c.cloth.map(at));
    }, 1.2);
  }
  const bv = up * (L.half - 1.2);
  L.add('trim', bx(0.12, 0.4, 0.08, 2.95, F.y(bv) + 2.6, bv, BRASS), bx(0.46, 0.05, 0.06, 2.67, F.y(bv) + 2.42, bv, BRASS));
  L.sway('trim', { pivot: [2.5, F.y(bv) + 2.4, bv], axis: [0, 0, 1], swing: 0.03, rate: 0.9 }, turned([[0.16, 0], [0.15, 0.06], [0.11, 0.22], [0.06, 0.3], [0.02, 0.33]], 2.5, F.y(bv) + 2.04, bv, mul(BRASS, 1.15), 12), ...strand(2.5, F.y(bv) + 2.04, bv, 0.42, ROPE, 0.02, 0));
};

export const OLD_MAN: Readonly<Record<string, RoomOwnFn>> = {
  'old_man_house/bottles': bottles,
  'old_man_house/front_hall': frontHall,
  'old_man_house/well_yard': wellYard,
  'old_man_house/gate': gate,
  'old_man_house/garden': garden,
  'old_man_house/kitchen': kitchen,
  'old_man_house/pantry': pantry,
  'old_man_house/upper': upper,
  'old_man_house/stair': stair,
};
