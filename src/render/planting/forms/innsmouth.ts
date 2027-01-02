/**
 * Innsmouth's plants (2027-01-01; docs/FLORA.md, "Innsmouth's planting plan"): one family, of a marsh that the sea goes over and comes back from. What grows lies as the tides have laid it, in cowlicks and
 * whorls, or it leans as the wind off the sea has combed it, all one way; and what does neither is a rag of weed, on the ground, on a stone, in a dead tree. Bleached blond, olive-brown, oxblood, wet black.
 * Painted on one sheet, and put together one unit high (planting/sprout.ts). What the wind has shorn is painted with the sea to its left. Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, cross, plus, stemLine, unit, v, type Make } from '../sprout';
import { among, between, by, CROWD, dome, leaf, plain, sheer, stand, UP, type Tones } from './handful';

const SALT: Tones = [hex('#54432f'), hex('#927453'), hex('#c6a47c')]; // the salt hay, and all that is cured and bleached
const OLIVE: Tones = [hex('#29291d'), hex('#5f5c42'), hex('#a8a07a')]; // what is still alive
const OX: Tones = [hex('#3a1814'), hex('#7c3326'), hex('#a25f45')]; // the glasswort, and a leaf that has turned
const WEED: Tones = [hex('#15140f'), hex('#37311f'), hex('#84743f')]; // what the tide has left, wet
const FELT: Tones = [hex('#464840'), hex('#7c7c6d'), hex('#b5b19c')]; // the wormwood of the dunes
const BONE: Tones = [hex('#857d6e'), hex('#bfb8a3'), hex('#ebe5d3')]; // dry, and dead
const DRIFT: Tones = [hex('#453f38'), hex('#787166'), hex('#a49d8d')]; // dead wood that stands in the weather: the grey of a wharf's piles, and no whiter than the mist behind it (2027-01-02: in bone it was a row of white dashes in the air)
const DOCK: Tones = [hex('#33231d'), hex('#6b4534'), hex('#a57f5a')];
const SILK: Tones = [hex('#4b4238'), hex('#7b705f'), hex('#a59b87')]; // a reed's plume in November: the brown gone out of it, the mist's own grey nearly
const BAY: Tones = [hex('#2a2b21'), hex('#5c5c45'), hex('#a5a07c')];
const [WAX, SLOE, BLOOM] = [hex('#c3c6bd'), hex('#3f4a66'), hex('#a6b4cb')];
const [PITCH, GREY] = [hex('#2a2623'), hex('#8d887c')];

const SIZES = {
  lock: [128, 512], lockB: [128, 512], whorl: [256, 256], lain: [256, 256], lockside: [256, 128], hayheads: [64, 128],
  rush: [256, 256], glass: [128, 128], glassmat: [256, 256], wrack: [256, 256], wrackside: [256, 128],
  statice: [256, 256], felt: [128, 256], feltside: [256, 128], cord: [256, 256], marram: [256, 256], marramfront: [256, 256],
  reed: [256, 512], reedfront: [128, 512], reedbank: [256, 512], reedfoot: [256, 256], dock: [256, 256],
  baytwig: [256, 256], bayside: [256, 256], plumtwig: [256, 256], plumside: [256, 256],
  heap: [256, 256], heapside: [256, 128], bindweed: [256, 512], rags: [128, 512], drowned: [256, 512], pole: [32, 256],
} as const;
const SHEET = layOut(SIZES);

/** The points from `a` that go `long` on at `turn`, bending by `bend` radians on the way. */
function trail(a: Point, turn: number, long: number, bend: number, n = 10): Point[] {
  const out: Point[] = [a];
  let [x, y] = a;
  for (let k = 1; k <= n; k++) {
    const w = turn + bend * (k / n);
    x += (Math.sin(w) * long) / n;
    y += (Math.cos(w) * long) / n;
    out.push([x, y]);
  }
  return out;
}

/** A lock of hay as the ebb has left it: loose hairs laid one way, none beginning or ending where the next one does. */
function lock(p: Pen, r: Rng, sway: number): void {
  for (let k = 0; k < 96; k++) {
    const back = k / 96;
    const side = (r() * 2 - 1) * (0.5 + 0.5 * r());
    const from = between(r, 0, 250) * (0.4 + 0.6 * r());
    const long = between(r, 120, 268);
    const line = Array.from({ length: 12 }, (_, q): Point => {
      const y = from + long * (q / 11);
      return [64 + side * 46 + sway * 20 * Math.sin((y / 512) * Math.PI * 1.7) - side * 8 * (y / 512) + (r() - 0.5) * 2.4, Math.min(508, y)];
    });
    p.stroke(line, (t) => 1.9 * Math.min(1, 0.3 + t * 5) * (1 - t) ** 0.6 + 0.5, plain(r() < 0.3 - 0.2 * back ? OLIVE : SALT, (0.68 + 0.36 * back) * (0.93 + 0.1 * Math.sin(side * 15 + sway * 3)), 0.14 + 0.4 * (from / 512), between(r, 0.6, 1)), 0.97);
  }
}

/** Long flat ribbons of eel-grass and the knotted black weed, heaped as a tide leaves them; `put` says where one begins and how far it goes. */
function heaped(p: Pen, r: Rng, n: number, put: (k: number) => { at: Point; turn: number; long: number; k: number }): void {
  for (let q = 0; q < n; q++) {
    const { at, turn, long, k } = put(q / n);
    const which = r();
    if (which < 0.5) { // (bladder wrack: flat forked thongs, a pair of bladders at each fork)
      const line = trail(at, turn, long, between(r, -1.4, 1.4), 8);
      p.stroke(line, (t) => 3.4 - t, leaf(WEED, k, 0.1, between(r, 0.5, 0.9), 3));
      for (const i of [3, 5, 7]) for (const s of [-1, 1]) {
        p.stroke(trail(line[i]!, turn + s * 0.8, long * 0.24, s * 0.5, 4), (t) => 2.6 - t, leaf(WEED, k * 1.05, 0.2, 0.95, 2));
        p.disc([line[i]![0] + s * 3, line[i]![1]], 2.6, (out) => lit(WEED[2], k * (1.1 - 0.5 * out)));
      }
    } else { // (and eel-grass, gone to paper or still black)
      const of = which < 0.84 ? SALT : WEED;
      p.stroke(trail(at, turn, long * 1.25, between(r, -1.8, 1.8), 10), (t) => 2.3 * (1 - 0.6 * t), plain(of, k * between(r, 0.76, 1), 0.2, 0.9));
    }
  }
}

/** A heart-shaped leaf on its stalk: the bindweed's. */
function heart(p: Pen, r: Rng, c: Point, turn: number, size: number, k: number): void {
  const of = among(r, [OLIVE, SALT, SALT, DOCK] as const);
  for (const s of [-1, 1]) p.petal([c[0] + Math.cos(turn) * s * size * 0.13, c[1] - Math.sin(turn) * s * size * 0.13], turn + s * 0.34, size, size * 0.3, leaf(of, k * (s > 0 ? 1.04 : 0.9), 0.25, between(r, 0.72, 1), 5), s * -0.2, 0.34, 0.7);
  for (const s of [-1, 1]) p.petal(c, turn + s * 2.3, size * 0.36, size * 0.17, leaf(of, k * 0.92, 0.3, 0.6, 2), 0, 0.5, 0.8);
}
/** And its flower, the last of the year: a white trumpet, seen into. */
function trumpet(p: Pen, r: Rng, c: Point, size: number, k: number): void {
  const flat = between(r, 0.5, 0.95);
  p.disc(c, size, (out, a) => lit(mixed(hex('#a9a583'), hex('#eae6d8'), Math.min(1, out * 2.1)), k * (0.9 + 0.1 * Math.cos(a * 5)) * (out > 0.9 ? 0.86 : 1)), flat);
}

/** A plume of reed: thin branches one over the next, longest below, each hung with silk, and all of it blown to the right. */
function plume(p: Pen, r: Rng, line: readonly Point[], long: number, way: number, k: number): void {
  const n = line.length - 1;
  for (let q = 0; q < 34; q++) {
    const t = q / 34;
    const at = line[Math.min(n, Math.floor(t * (n + 1)))]!;
    const reach = long * (0.3 + 1.2 * (1 - t) ** 0.8 * Math.min(1, 0.6 + t * 2)) * between(r, 0.6, 1.12) * (way ? 1 : 0.56); // (from before it is blown at one, or away)
    const s = way || (q % 2 ? 1 : -1);
    const branch = trail(at, s * between(r, 0.05, 0.42), reach, s * (way ? between(r, 0.5, 1.4) : between(r, 0.2, 0.8)), 7);
    const own = k * between(r, 0.72, 1.06) * (0.84 + 0.2 * t);
    p.stroke(branch, () => 0.9, plain(SILK, own * 0.9, 0.1, 0.7), 0.95);
    for (let i = 1; i < 8; i++) for (const e of [-1, 1]) {
      const hair = s * between(r, 0.2, 1.1) + e * between(r, 0.15, 0.5);
      p.stroke(trail(branch[i]!, hair, between(r, 4, 9.5) * (1 - 0.05 * i), s * 0.5, 3), (u) => 1.1 * (1 - u) + 0.4, plain(SILK, own * between(r, 0.84, 1.1), 0.34, between(r, 0.72, 1)), 0.92);
    }
  }
}

/** One reed from foot to plume. `way` 1: as the wind has it, from the side; 0: from before. */
function reedStem(p: Pen, r: Rng, x0: number, x1: number, high: number, way: number, k: number, wide = 1): void {
  const line = bow([x0, -3], [x1, high], way * -0.05, 24);
  for (let q = between(r, 2, 4); q < 19; q += way ? between(r, 1.1, 2.2) : between(r, 2, 3.6)) { // (from before they come at one: few are seen for what they are)
    const at = line[Math.floor(q)]!;
    const s = way || (r() < 0.5 ? 1 : -1);
    const long = (way ? between(r, 84, 158) * (1 - 0.3 * Math.abs(q / 11 - 1)) : between(r, 54, 104)) * wide;
    const bent = r() < 0.22;
    const a = s * (way ? between(r, 0.42, 0.9) : between(r, 0.16, 0.4));
    const blade = trail(at, a, long, s * (bent ? 2.4 : way ? between(r, 0.5, 1.5) : between(r, 0.9, 2.2)), 12);
    p.stroke(blade, (t) => 5.6 * wide * Math.min(1, 0.4 + t * 3) * (1 - t) ** 0.6 + 0.4, leaf(r() < 0.72 ? SALT : DOCK, k * between(r, 0.72, 1.04), 0.15, 0.95, 2));
  }
  p.stroke(line, tapered(3.4 * wide, 2), plain(SALT, k * 0.94, 0.15, 0.7));
  const top = line[24]!;
  if (!way) return void plume(p, r, bow(line[17]!, [top[0], top[1] + 20], 0, 14), 44 * wide, way, k);
  const head = trail(line[18]!, way * 0.12, 142, way * 0.86, 14); // (a flag to the lee, and its weight in it)
  p.stroke(head, (t) => 7.4 * Math.sin(Math.PI * (0.06 + 0.84 * t)) ** 0.9 + 0.5, plain(SILK, k * 0.8, 0.12, 0.6), 0.96); // (its body: its silk alone wears away to dots at ten metres)
  plume(p, r, head, 38 * wide, way, k);
}

function paint(b: Brush): void {
  const r = createRng(19270715);
  b.wither = WEED[1];
  b.hand = { ...b.hand, bitten: 0.1, folded: 0.18 };
  lock(b.pen('lock'), r, 1);
  lock(b.pen('lockB'), r, -0.8);
  /** What light makes of hay that lies in strands: each bright along its back, with a dark seam to the next, and both broad enough to be seen from a man's height (of single hairs there is only a blur left there). -1..1. */
  const strand = (u: number): number => {
    const t = u - Math.floor(u);
    const own = 0.5 * Math.sin(Math.floor(u) * 12.9898);
    return Math.min(1, (t < 0.16 ? -1 : 0.9 - 1.1 * Math.abs(t - 0.5)) + own * 0.6);
  };
  { // the same from above, where an eddy turned: a crown, as on a head
    const p = b.pen('whorl');
    for (let k = 0; k < 520; k++) {
      const back = k / 520;
      const d = 112 * Math.sqrt(1 - back * 0.98);
      const a = r() * Math.PI * 2;
      const at: Point = [128 + Math.sin(a) * d * 0.84, 128 + Math.cos(a) * d * 0.84];
      const own = 0.82 + 0.1 * Math.sin(a * 5 + d * 0.09) + 0.24 * strand((a * 11) / 6.2832 + d * 0.021);
      p.stroke(trail(at, a + 0.9, between(r, 26, 50), 1.1, 6), (t) => 1.9 * (1 - t) + 0.5, plain(SALT, (0.72 + 0.34 * back) * own, 0.15, between(r, 0.7, 1)));
    }
  }
  { // and the sward from above, combed one way, in strands that close on each other and part again
    const p = b.pen('lain');
    for (let k = 0; k < 430; k++) {
      const back = k / 430;
      const [u, t0] = [r() * 2 - 1, between(r, -0.95, 0.62)];
      const wide = 100 * Math.sqrt(Math.max(0, 1 - t0 * t0)) * (0.8 + 0.2 * r());
      const long = between(r, 46, 96);
      const line = Array.from({ length: 8 }, (_, q): Point => {
        const y = 128 + t0 * 112 + long * (q / 7);
        return [128 + u * wide + 15 * Math.sin(y * 0.021 + 1) + 6 * Math.sin(y * 0.05 + u * 4), Math.min(252, y)];
      });
      p.stroke(line, (t) => 1.9 * (1 - t) ** 0.6 + 0.5, plain(r() < 0.42 - 0.3 * back ? OLIVE : SALT, (0.62 + 0.4 * back) * (0.8 + 0.16 * Math.sin(u * 11 + line[3]![1] * 0.02) + 0.24 * strand(u * 4.6 + line[3]![1] * 0.004)), 0.1, between(r, 0.56, 1)));
    }
  }
  {
    const p = b.pen('lockside');
    for (let k = 0; k < 190; k++) {
      const x = between(r, 4, 200);
      const high = between(r, 34, 92) * Math.sin(Math.PI * Math.min(0.94, (x + 40) / 256)) ** 0.5;
      const line = Array.from({ length: 9 }, (_, q): Point => [x + 62 * (q / 8) ** 1.4, -3 + high * Math.sin(Math.PI * 0.74 * (q / 8))]);
      p.stroke(line, (t) => 2 * (1 - t) ** 0.6 + 0.4, plain(SALT, 0.62 + 0.42 * (k / 190), 0.05, between(r, 0.7, 1)));
    }
  }
  { // and what of it still stands: a few stalks that the last tide did not lay, their short spikes all to one side and close upon each other, and a blade or two. Each is as broad as the eye makes of it: thinner they would be dots over the hay
    const p = b.pen('hayheads');
    for (const [x, x1, high, head, k] of [[24, 10, 82, 0, 0.72], [40, 54, 92, 0, 0.8], [36, 42, 116, 1, 0.92], [28, 24, 102, 1, 1.02]] as const) {
      const line = bow([x, -3], [x1, high], (x - x1) * 0.006 - 0.05, 12);
      p.stroke(line, (t) => (head ? 2.7 : 3.9 * (1 - t) ** 0.5 + 0.4), plain(head ? SALT : OLIVE, k * 0.58, 0.15, 0.85)); // (darker than what lies under them, and their heads lighter: of its own tone they were not seen on it)
      if (head) for (let q = 6; q <= 12; q++) p.stroke(trail(line[q]!, between(r, 0.24, 0.5), 17 - 0.6 * q, 0.4, 4), (t) => 2.5 * Math.sin(Math.PI * (0.2 + 0.7 * t)), (t, s) => lit(mixed(SALT[1], SALT[2], 0.3 + 0.5 * t), k * (s > 0 ? 1 : 0.74)));
    }
  }
  { // the black rush: needles, with a small brown head a hand from the tip
    const p = b.pen('rush');
    for (let k = 0; k < 66; k++) {
      const s = r() * 2 - 1;
      const high = between(r, 84, 240) * (1 - 0.16 * Math.abs(s));
      const line = bow([128 + s * 104, -2], [128 + s * 112 + between(r, -4, 26), high], -s * 0.05 - 0.05, 9);
      p.stroke(line, (t) => 1.7 * (1 - t) + 0.5, plain(OLIVE, 0.66 + 0.4 * (k / 66), 0, between(r, 0.6, 1)));
      if (r() < 0.4) for (let q = 0; q < 5; q++) p.disc([line[7]![0] + (r() - 0.5) * 7, line[7]![1] + r() * 13], between(r, 1.6, 2.6), (out) => lit(DOCK[2], 0.86 - 0.4 * out));
    }
  }
  const jointed = (p: Pen, a: Point, turn: number, long: number, k: number, forks: number): void => {
    const line = trail(a, turn, long, -turn * 0.5, 5);
    p.stroke(line, (t) => 3.1 - 0.9 * t + 0.5 * Math.cos(t * 26), (t, s) => lit(mixed(mixed(OX[0], OX[1], 0.3 + t), OX[2], Math.max(0, t * 1.1 - 0.35)), k * (s > 0 ? 1.06 : 0.84) * (Math.cos(t * 26) < -0.7 ? 0.7 : 1)));
    if (forks > 0) for (const i of [1, 2, 3, 4]) for (const s of [-1, 1]) if (r() > 0.2) jointed(p, line[i]!, turn * 0.4 + s * between(r, 0.4, 0.75), long * between(r, 0.3, 0.5), k * between(r, 0.86, 1.1), forks - 1);
  };
  {
    const p = b.pen('glass');
    for (const [x, turn, high, k] of [[30, -0.3, 74, 0.76], [100, 0.3, 80, 0.8], [50, -0.1, 96, 0.92], [82, 0.16, 90, 0.98], [64, 0, 110, 1.06]] as const) jointed(p, [x, -2], turn, high, k, 1);
  }
  {
    const p = b.pen('glassmat');
    for (let k = 0; k < 150; k++) { // (thick in the middle, a sprig here and there at its rim)
      const [a, d] = [r() * Math.PI * 2, 104 * r() ** 0.62];
      const at: Point = [128 + Math.sin(a) * d, 128 + Math.cos(a) * d];
      const n = d > 74 ? 2 : 4;
      for (let q = 0; q < n; q++) jointed(p, at, a + (r() - 0.5) * 4, between(r, 15, 28), (0.66 + 0.42 * (k / 150)) * between(r, 0.86, 1.1), 0);
    }
  }
  {
    const p = b.pen('wrack');
    heaped(p, r, 150, (k) => {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 88];
      return { at: [128 + Math.sin(a) * d, 128 + Math.cos(a) * d * 0.9], turn: r() * 6.28, long: between(r, 26, 54), k: 0.7 + 0.5 * k };
    });
  }
  {
    const p = b.pen('wrackside');
    heaped(p, r, 100, (k) => {
      const x = between(r, 26, 230);
      return { at: [x, between(r, 0, 66) * Math.sin((Math.PI * x) / 256) ** 0.7 * (1 - 0.6 * k)], turn: (r() < 0.5 ? -1 : 1) * between(r, 0.9, 1.7), long: between(r, 20, 44), k: 0.7 + 0.5 * k };
    });
  }
  { // sea-lavender, which dries where it stands and keeps its shape all winter: a flat cloud of bone
    const p = b.pen('statice');
    for (let k = 0; k < 9; k++) {
      const s = (k - 4) / 4;
      for (const e of [-1, 1]) p.petal([128 + s * 14, 0], s * 1.1 + e * 0.2, between(r, 46, 74), 10, leaf(r() < 0.6 ? OX : OLIVE, between(r, 0.74, 1), 0.15, 0.8, 5), e * 0.1, 0.55, 0.3);
    }
    const spray = (a: Point, turn: number, long: number, deep: number, k: number): void => {
      const line = trail(a, turn, long, -turn * 0.45, 6);
      p.stroke(line, () => 0.75 + 0.45 * deep, plain(BONE, k, 0.1, 0.8));
      if (deep > 0) for (const i of [2, 3, 4, 5, 6]) spray(line[i]!, turn + (i % 2 ? 1 : -1) * between(r, 0.45, 0.8), long * between(r, 0.3, 0.46), deep - 1, k * between(r, 0.9, 1.08));
      else for (let q = 0; q < 6; q++) p.disc([line[6]![0] + (r() - 0.5) * 11, line[6]![1] + (r() - 0.5) * 7], between(r, 1.2, 2.3), (out) => lit(mixed(mixed(BONE[1], BONE[2], 0.5), BLOOM, r() * 0.4), k * (1 - 0.3 * out)));
    };
    for (let k = 0; k < 6; k++) spray([128 + (k - 2.5) * 9, 8], (k - 2.5) * 0.22 + (r() - 0.5) * 0.1, between(r, 128, 160), 2, 0.46 + 0.075 * k);
  }
  { // the grey wormwood the dunes have: felted leaves, cut deep
    const p = b.pen('felt');
    const line = bow([64, -2], [66, 236], 0.03, 20);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      const at = line[2 + i * 2]!;
      const long = between(r, 42, 56) * (1 - 0.06 * i);
      const turn = s * between(r, 0.7, 1.05);
      const own = trail(at, turn, long, -s * 0.3, 8);
      for (const [q, w] of [[3, 0.44], [5, 0.38], [7, 0.3]] as const) for (const e of [-1, 1]) p.petal(own[q]!, turn + e * 0.75, long * w, 5.6, leaf(FELT, between(r, 0.84, 1.06), 0.3, 1, 2), 0, 0.6, 0.6);
      p.stroke(own, () => 5, leaf(FELT, between(r, 0.84, 1.04), 0.15, 0.95, 2));
    }
    p.stroke(line, tapered(3, 1.6), plain(FELT, 0.84, 0.1, 0.9));
  }
  {
    const p = b.pen('feltside');
    for (let k = 0; k < 90; k++) {
      const x = between(r, 18, 238);
      const high = between(r, 12, 92) * Math.sin((Math.PI * x) / 256) ** 0.6 * (1 - 0.35 * (k / 90));
      const turn = (x - 128) / 120 + (r() - 0.5) * 1.6;
      for (const e of [-0.7, 0, 0.7]) p.petal([x, high], turn + e, between(r, 14, 24), 4.8, leaf(FELT, 0.64 + 0.42 * (k / 90), 0.2, 1, 2), 0, 0.6, 0.6);
    }
  }
  { // the tall cord-grass of the creeks' banks
    const p = b.pen('cord');
    for (let k = 0; k < 40; k++) {
      const s = (r() * 2 - 1) * (0.4 + 0.6 * r());
      const high = between(r, 120, 246) * (1 - 0.24 * Math.abs(s));
      const broken = r() < 0.16;
      const line = bow([128 + s * 78, -2], [128 + s * 104 + between(r, 4, 24), high], -s * 0.1 - 0.06, 10) as Point[];
      if (broken) line.splice(6, 5, [line[6]![0] + 16, line[6]![1] + 2], [line[6]![0] + 38, line[6]![1] - between(r, 6, 30)]);
      p.stroke(line, (t) => 4.4 * (1 - t) ** 0.66 + 0.4, leaf(r() < 0.62 ? OLIVE : SALT, 0.62 + 0.44 * (k / 40), 0.05, between(r, 0.74, 1), 1));
    }
    for (let k = 0; k < 9; k++) {
      const x = 38 + k * 22 + (r() - 0.5) * 12;
      const line = bow([128 + (x - 128) * 0.7, -2], [x + 10, between(r, 196, 250)], -0.05, 12);
      p.stroke(line, tapered(1.5, 1), plain(SALT, 0.96, 0.3, 0.8));
      for (let q = 7; q <= 12; q++) for (const s of [-1, 1]) if (r() < 0.8) p.petal(line[q]!, s * between(r, 0.06, 0.34) + 0.08, between(r, 12, 19), 2.1, plain(SALT, between(r, 0.84, 1.06), 0.4, 1));
    }
  }
  { // marram, the sea to its left: every blade springs up and is thrown over
    const p = b.pen('marram');
    for (let k = 0; k < 84; k++) {
      const x = 42 + 74 * r();
      const high = between(r, 90, 226);
      const reach = between(r, 50, 128) * (0.6 + 0.4 * (high / 226));
      const line = Array.from({ length: 12 }, (_, q): Point => [x + (x - 80) * 0.25 * (q / 11) + reach * (q / 11) ** 2.1, -3 + high * Math.sin(Math.PI * 0.64 * (q / 11)) * 1.04]);
      p.stroke(line, (t) => 2.5 * (1 - t) ** 0.55 + 0.4, plain(r() < 0.3 ? OLIVE : SALT, 0.6 + 0.46 * (k / 84), 0.02, between(r, 0.72, 1)));
    }
    for (let k = 0; k < 6; k++) { // (its ears: pale, close, as long as a hand)
      const line = bow([60 + k * 9, -2], [96 + k * 19, between(r, 196, 246)], 0.12, 12);
      p.stroke(line, () => 1.3, plain(SALT, 0.96, 0.2, 0.8));
      p.stroke(line.slice(7), (t) => 4.4 * Math.sin(Math.PI * (0.1 + 0.82 * t)), (t, s) => lit(SALT[2], (s > 0 ? 0.98 : 0.8) * (0.88 + 0.14 * Math.sin(t * 44))));
    }
  }
  {
    const p = b.pen('marramfront');
    for (let k = 0; k < 76; k++) {
      const s = (r() * 2 - 1) * (0.3 + 0.7 * r());
      const line = bow([128 + s * 44, -2], [128 + s * 106, between(r, 90, 226) * (1 - 0.2 * Math.abs(s))], -s * 0.22, 9);
      p.stroke(line, (t) => 2.6 * (1 - t) ** 0.55 + 0.4, plain(r() < 0.3 ? OLIVE : SALT, 0.6 + 0.46 * (k / 76), 0.02, between(r, 0.72, 1)));
    }
  }
  reedStem(b.pen('reed'), r, 66, 98, 436, 1, 1);
  reedStem(b.pen('reedfront'), r, 62, 66, 440, 0, 1);
  const within = (line: readonly Point[]): Point[] => line.map(([x, y]) => [128 + 118 * Math.tanh((x - 128) / 118), y]);
  /** What they stand in: blades on end, each ending at a height of its own, out of a foot narrower than what they come to, so that two stands beside each other close overhead and not along a line. */
  const mass = (p: Pen, most: number): void => {
    for (let k = 0; k < 96; k++) {
      const s = (r() * 2 - 1) * (0.45 + 0.55 * r());
      const high = most * between(r, 0.34, 1) * (1 - 0.56 * Math.abs(s) ** 1.6);
      const line = within(bow([128 + s * 66, -3], [128 + s * 104 + between(r, -4, 30), high], -0.05 - 0.14 * s, 9));
      p.stroke(line, (t) => 5.4 * (1 - t) ** 0.6 + 0.5, leaf(r() < 0.5 ? OLIVE : DOCK, 0.44 + 0.34 * (k / 96), 0.1, between(r, 0.6, 0.9), 0.5));
    }
  };
  {
    const p = b.pen('reedfoot');
    mass(p, 236);
    for (let k = 0; k < 20; k++) { // (and over it the blades that hang, in the light)
      const s = r() * 2 - 1;
      const at: Point = [128 + s * 70, between(r, 40, 196) * (1 - 0.4 * s * s)];
      p.stroke(within(trail(at, 0.3 + r() * 0.6, between(r, 56, 90), between(r, 0.8, 1.9), 10)), (t) => 5 * Math.min(1, 0.4 + t * 3) * (1 - t) ** 0.6 + 0.4, leaf(r() < 0.66 ? SALT : DOCK, between(r, 0.56, 0.84), 0.1, 0.84, 0.5));
    }
  }
  { // a stand of them from some way off: close and dark to the knee, then stems with the mist between them, and over those the plumes, each a flag to the lee. All of it is broad enough to be seen from there, and
    // none of it reaches its cell's edge (what does is cut off in a straight line)
    const p = b.pen('reedbank');
    mass(p, 250);
    const stalks = [[40, 268, 0.66], [198, 292, 0.62], [84, 352, 0.72], [158, 366, 0.7], [62, 312, 0.84], [184, 236, 0.86], [112, 398, 0.86], [138, 322, 0.95], [98, 262, 1], [22, 214, 0.9]] as const;
    for (const [x0, high, k] of stalks) {
      const line = within(bow([x0 + (128 - x0) * 0.16, -3], [x0 + between(r, 4, 14), high], -0.04, 20));
      for (let q = between(r, 1, 3); q < 17; q += between(r, 1.9, 3.6)) {
        const at = line[Math.floor(q)]!;
        const s = r() < 0.84 ? 1 : -1; // (nearly all of them trail from the wind)
        const blade = within(trail(at, s * between(r, 0.4, 0.84), between(r, 62, 112) * (1 - 0.3 * Math.abs(q / 9 - 1)), s * between(r, 0.6, 1.7), 10));
        p.stroke(blade, (t) => 5.4 * Math.min(1, 0.45 + t * 3) * (1 - t) ** 0.6 + 0.4, leaf(r() < 0.66 ? SALT : DOCK, k * between(r, 0.66, 0.94), 0.1, 0.84, 0.5));
      }
      p.stroke(line, tapered(4.2, 3.4), plain(SALT, k * 0.8, 0.1, 0.5));
      const top = line[20]!;
      const head = within(trail([top[0] - 1, top[1] - 8], between(r, 0.16, 0.3), between(r, 84, 112), between(r, 0.5, 0.8), 14));
      plume(p, r, head, between(r, 22, 30), 1, k);
      p.stroke(head, (t) => 8.4 * Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 0.8 + 0.6, plain(SILK, k * 0.9, 0.16, 0.7), 0.94); // (its body: of its silk alone nothing is left from there)
      for (let q = 2; q < 13; q += 1) p.stroke(trail(head[q]!, 0.7 + 0.05 * q, between(r, 14, 26), 0.5, 4), (t) => 2.6 * (1 - t) + 0.4, plain(SILK, k * between(r, 0.8, 1.08), 0.3, 0.8), 0.94);
    }
  }
  { // dock: a rod of rust
    const p = b.pen('dock');
    for (const [x, x1, high] of [[104, 54, 196], [150, 206, 178], [122, 96, 226], [134, 152, 244]] as const) {
      const line = bow([x, -2], [x1, high], (x - x1) * 0.0012, 22);
      p.stroke(line, tapered(3.2, 1.4), plain(DOCK, 0.9, 0.1, 0.6));
      for (let q = 7; q <= 22; q++) for (let w = 0; w < 9; w++) {
        const at = line[q]!;
        const wide = 12 * Math.sin(Math.PI * Math.min(0.92, (q - 5) / 18));
        p.disc([at[0] + (r() - 0.5) * 2 * wide, at[1] + (r() - 0.5) * 9], between(r, 2, 3.6), (out, a) => lit(mixed(DOCK[1], DOCK[2], 0.35 + 0.6 * Math.max(0, Math.cos(a - 0.5)) * (1 - out)), between(r, 0.8, 1.1)));
      }
      for (const q of [2, 4, 6]) for (const s of [-1, 1]) if (r() < 0.7) p.stroke(trail(line[q]!, s * between(r, 0.7, 1.1), between(r, 36, 62), s * 0.9, 8), (t) => 6 * Math.sin(Math.PI * (0.12 + 0.8 * t)), leaf(r() < 0.5 ? OX : DOCK, between(r, 0.8, 1), 0.1, 0.9, 6));
    }
  }
  const bayLeaves = (p: Pen, line: readonly Point[], from: number, k: number, size: number): void => {
    for (let q = from; q < line.length; q++) for (const s of [-1, 1]) {
      const a = Math.atan2(line[q]![0] - line[q - 1]![0], line[q]![1] - line[q - 1]![1]);
      if (r() < 0.9) p.petal(line[q]!, a + s * between(r, 0.3, 0.9), size * between(r, 0.8, 1.15), size * 0.24, leaf(r() < 0.84 ? BAY : DOCK, k * between(r, 0.84, 1.1), 0.2, 1, 3), s * 0.06, 0.62, 0.3);
      if (r() < 0.5) p.disc([line[q]![0] + s * between(r, 2, 7), line[q]![1] + between(r, -3, 3)], between(r, 1.9, 2.9), (out, t) => lit(WAX, k * (1.06 - 0.35 * out + 0.1 * Math.cos(t - 0.7))));
    }
  };
  {
    const p = b.pen('baytwig');
    for (let k = 0; k < 10; k++) {
      const line = trail([118 + k * 2, between(r, 0, 60)], (k / 9 - 0.42) * 2.1, between(r, 120, 176), 0.5, 11);
      p.stroke(line, tapered(2.4, 0.9), () => lit(mixed(PITCH, GREY, 0.36), 0.94));
      bayLeaves(p, line, 4, 0.74 + 0.034 * k, 25);
    }
  }
  /** What a shrub comes to that the wind has shorn: low to the sea, and rising from it in one line. */
  const shorn = (x: number): number => 46 + 186 * Math.min(1, Math.max(0, (x - 8) / 190)) ** 0.8 * (1 - 0.34 * Math.max(0, (x - 190) / 66) ** 1.6);
  {
    const p = b.pen('bayside');
    for (let k = 0; k < 74; k++) {
      const x = between(r, 16, 238);
      const top = shorn(x) * (k < 40 ? between(r, 0.3, 0.9) : between(r, 0.9, 1.02));
      const line = bow([108 + (x - 108) * 0.66, -2], [x, top], between(r, 0.02, 0.12), 11);
      p.stroke(line, tapered(1.9, 0.7), () => lit(mixed(PITCH, GREY, 0.3), 0.8));
      bayLeaves(p, line, 4, 0.58 + 0.5 * (k / 74), 15);
    }
  }
  const plums = (p: Pen, at: Point, k: number): void => {
    if (r() < 0.5) p.petal(at, r() * 6.28, between(r, 12, 18), 5, leaf(r() < 0.7 ? OX : SALT, k * between(r, 0.9, 1.15), 0.25, 1, 4), 0, 0.45, 0.4);
    else p.disc([at[0], at[1] - 3], between(r, 3.2, 4.4), (out, a) => lit(mixed(mixed(BLOOM, SLOE, out), SLOE, 0.3 - 0.3 * Math.cos(a - 0.8)), k));
  };
  {
    const p = b.pen('plumtwig');
    for (let k = 0; k < 9; k++) {
      let at: Point = [122 + k * 2, 0];
      let a = (k / 8 - 0.4) * 1.9;
      for (let q = 0; q < 7; q++) { // (at each knot it turns: no twig of it is straight)
        const line = trail(at, a, between(r, 20, 34), (r() - 0.5) * 0.4, 4);
        p.stroke(line, () => 2.7 - q * 0.3, (t, s) => lit(mixed(PITCH, GREY, 0.2 + 0.08 * q), (s > 0 ? 1.1 : 0.84) * (0.9 + 0.1 * Math.sin(t * 9))));
        at = line[4]!;
        a += (r() - 0.35) * 1.1;
        if (q > 1) for (const s of [-1, 1]) {
          const spur = trail(at, a + s * 0.9, between(r, 10, 24), 0, 3);
          p.stroke(spur, () => 1.1, () => lit(GREY, 0.9));
          if (r() < 0.7) plums(p, spur[3]!, between(r, 0.84, 1.06));
        }
      }
    }
  }
  {
    const p = b.pen('plumside');
    for (let k = 0; k < 46; k++) {
      const x = between(r, 18, 240);
      const top = shorn(x) * between(r, 0.6, 1.04);
      let at: Point = [110 + (x - 110) * 0.5, -2];
      const knots = 6;
      for (let q = 1; q <= knots; q++) {
        const t = q / knots;
        const to: Point = [110 + (x - 110) * (0.5 + 0.5 * t ** 1.3) + (r() - 0.5) * 18, top * t ** 0.8 + (r() - 0.5) * 12];
        p.stroke([at, to], () => 2.5 - 1.7 * t, () => lit(mixed(PITCH, GREY, 0.14 + 0.5 * t), 0.74 + 0.36 * (k / 46)));
        at = to;
        if (q > 2) for (const s of [-1, 1]) {
          const spur = trail(at, s * 0.9 + 0.4, between(r, 7, 16), 0, 2);
          p.stroke(spur, () => 0.9, () => lit(GREY, 0.84));
          if (r() < 0.4) plums(p, spur[2]!, 0.66 + 0.4 * (k / 46));
        }
      }
    }
  }
  { // a heap of bindweed over what nobody has lifted
    const p = b.pen('heap');
    for (let k = 0; k < 120; k++) {
      const [a, d] = [k * 2.399, Math.sqrt(1 - k / 121) * 98];
      const c: Point = [128 + Math.sin(a) * d + (r() - 0.5) * 10, 128 + Math.cos(a) * d + (r() - 0.5) * 10];
      if (k % 5 === 0) p.stroke(trail(c, r() * 6.28, 52, 2.4, 9), () => 1.2, () => lit(DOCK[1], 0.84));
      heart(p, r, c, a + (r() - 0.5) * 2, between(r, 21, 31), 0.66 + 0.4 * (k / 120));
      if (k > 30 && r() < 0.1) trumpet(p, r, c, between(r, 7, 10), 0.96);
    }
  }
  {
    const p = b.pen('heapside');
    for (let k = 0; k < 118; k++) { // (from its foot up, each row over the last)
      const x = between(r, 16, 240);
      const high = 106 * Math.sin((Math.PI * x) / 256) ** 0.5 * (0.12 + 0.88 * (k / 118)) * between(r, 0.78, 1.04);
      heart(p, r, [x, high], Math.PI + (r() - 0.5) * 1.6, between(r, 18, 27), 0.5 + 0.5 * (k / 118));
      if (r() < 0.07) trumpet(p, r, [x, high], between(r, 6, 9), 0.94);
    }
  }
  {
    const p = b.pen('bindweed');
    for (let k = 0; k < 7; k++) p.stroke(Array.from({ length: 24 }, (_, q): Point => [30 + k * 33 + 20 * Math.sin(q * 0.7 + k * 2), q * 22.5]), () => 1.5, () => lit(DOCK[1], 0.9));
    for (let k = 0; k < 110; k++) {
      const y = 498 - 498 * (k / 110) + (r() - 0.5) * 30;
      const edge = 1 - 0.62 * Math.max(0, y / 512 - 0.35) ** 1.2;
      const c: Point = [128 + (r() * 2 - 1) * 102 * edge, y];
      heart(p, r, c, Math.PI + (r() - 0.5) * 1.5, between(r, 25, 38), between(r, 0.72, 1.06));
      if (r() < 0.08) trumpet(p, r, c, between(r, 9, 12), 0.95);
    }
  }
  { // rags: what the sea has hung there
    const p = b.pen('rags');
    for (let k = 0; k < 34; k++) {
      const x = 64 + (r() * 2 - 1) * 42;
      const long = between(r, 0.34, 1) * 500 * (1 - 0.4 * (Math.abs(x - 64) / 50));
      const line = Array.from({ length: 15 }, (_, q): Point => [x + 7 * Math.sin(q * 0.8 + k) + (x - 64) * 0.3 * (q / 14), 514 - long * (q / 14)]);
      const of = r() < 0.72 ? WEED : SALT;
      const m = 0.72 + 0.4 * (k / 34);
      p.stroke(line, (t) => 4.4 * (1 - 0.6 * t), leaf(of, m, 0.1, between(r, 0.6, 1), 7));
      if (of === WEED) for (let q = 3; q < 14; q++) for (const s of [-1, 1]) {
        if (r() < 0.4) continue;
        p.stroke(trail(line[q]!, s * between(r, 2.1, 2.7), between(r, 14, 30), s * 0.4, 4), (t) => 3.2 - 1.6 * t, leaf(WEED, m * 1.05, 0.25, 1, 2));
        if (r() < 0.5) p.disc(line[q]!, 3.6, (out) => lit(WEED[2], m * (1.08 - 0.5 * out)));
      }
    }
  }
  const weathered = (t: number, s: number): RGB => lit(mixed(DRIFT[1], DRIFT[2], 0.34 + 0.3 * Math.sin(t * 30 + s * 4)), 1.06 - 0.5 * Math.max(0, s) ** 1.3 - (Math.abs(((s * 2.4 + Math.sin(t * 7) * 0.4 + 8) % 1) - 0.5) < 0.1 ? 0.3 : 0));
  { // a young cedar the salt came in to: grey wood, its boughs still held up, and the weed in it that the sea has hung there. Its trunk is the last of it to go from sight
    const p = b.pen('drowned');
    const stem = bow([126, -3], [131, 490], -0.02, 20); // (upright: it is its card that leans)
    for (const [at, s, long, turn] of [[3.6, 1, 96, 1.32], [5.4, -1, 92, 1.24], [7.6, 1, 120, 1.1], [9.4, -1, 76, 1.2], [11.2, 1, 86, 1], [13.2, -1, 58, 1.05], [14.8, 1, 60, 0.9], [16.8, -1, 30, 0.9]] as const) { // (few, and the mist between them: more of them close up into one clot)
      const line = trail(stem[Math.round(at)]!, s * turn, long * between(r, 0.9, 1.06), s * -between(r, 0.3, 0.9), 8); // (up again at its end, as a cedar's does)
      p.stroke(line, tapered(7.8 - 0.2 * at, 3.6), (t, w) => lit(weathered(t, w), 0.84));
      for (const q of [4, 6]) p.stroke(trail(line[q]!, s * between(r, 0, 0.5), between(r, 18, 34), s * -0.3, 3), (t) => 4.2 - 1.6 * t, () => lit(DRIFT[2], 0.74));
      if (at === 5.4 || at === 11.2 || at === 14.8) for (let w = 0; w < 6; w++) p.stroke(trail(line[3]!, Math.PI + (r() - 0.5) * 0.4, between(r, 24, 50), (r() - 0.5) * 0.6, 6), (t) => 4.2 * (1 - 0.6 * t), plain(WEED, between(r, 0.8, 1.1), 0.2, 0.9));
    }
    p.stroke(stem, tapered(11, 4), weathered);
  }
  b.pen('pole').stroke([[16, -4], [16, 260]], () => 20, weathered);
  b.mottle();
}

/** Salt hay: a sward the last tide combed one way, loose locks lifted out of it, now and then a crown where an eddy turned; and here and there a few stalks of it that still stand, with their heads. */
const salthay: Form = {
  variants: [5, 4, 2], bows: true, uneven: 0.13,
  make(b, level, r, n) {
    if (level === 2) {
      dome(b, r, 'whorl', 11, 0.8, { light: [0.98, 0.98] }, false);
      for (const turn of [0.3, 1.9]) b.card(plus(v(0, -0.1, 0), bearing(turn), 2), turn, 1.05, 0.3, 7.5, 'lockside', 1, { light: [0.74, 1.02], flex: 0.1 });
      return;
    }
    const wide = by(level, 2.3, 3.5, 0);
    const crown = n === 0;
    for (let k = 0; k < by(level, 2, 1, 0); k++) { // the sward: it swells a little in the middle
      const yaw = (r() - 0.5) * 0.9;
      const at = plus(v(0, 0, 0), bearing(r() * 6.28), k * 0.9);
      const line = [-1, -0.4, 0.3, 1].map((t) => plus(plus(at, UP, (crown ? 0.5 : 0.42) * (1 - t * t * 0.9) + 0.06 * k), bearing(yaw), t * wide));
      b.strip(line, (t) => wide * (0.84 + 0.2 * Math.sin(Math.PI * t)), bearing(yaw + 1.57), crown ? 'whorl' : 'lain', { light: [0.9, 1], normal: unit(plus(UP, bearing(yaw), 0.15)), flex: 0.15 });
    }
    const curl = r() < 0.5 ? 1 : -1;
    for (let k = 0; k < by(level, 4, 2, 0); k++) {
      const yaw = crown ? k * 1.57 + r() : (r() - 0.5) * 0.9;
      const foot = plus(v(0, 0.1, 0), bearing(k * 2.4), k === 0 ? 0.2 : between(r, 0.5, 1.7));
      const long = between(r, 2.6, 4.4);
      const high = between(r, 0.5, 1.05);
      const steps = by(level, 5, 3, 1);
      let p = foot;
      const line = [p];
      for (let q = 1; q <= steps; q++) {
        const t = q / steps;
        p = plus(p, bearing(yaw + curl * 0.8 * t * t), long / steps);
        line.push(v(p.x, high * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.84)) ** 0.8 + 0.1, p.z));
      }
      b.strip(line, () => by(level, 0.66, 1.1, 1), unit(plus(bearing(yaw + 1.57 + curl * 0.5), UP, (r() - 0.5) * 0.5)), k % 2 ? 'lock' : 'lockB', { light: [0.8, 1.06], normal: unit(plus(UP, bearing(yaw), 0.3)), flex: 0.5, flutter: 0.08, bough: [0, 0.03], phase: r() });
    }
    if (level === 0 && n === 2) for (let k = 0; k < 3; k++) { // (in one tuft of five, and there three together: two to every tuft were a field of pale dashes)
      const at = plus(plus(v(0, 0.16, 0), bearing(0.7), 0.5), bearing(k * 2.2 + r()), between(r, 0.1, 0.6));
      b.card(at, (r() - 0.5) * 1.2, between(r, 1.15, 1.6), between(r, 0.3, 0.9), between(r, 0.5, 0.68), 'hayheads', 3, { light: [0.66, 1.06], flutter: 0.2, bough: [0, 0.06], phase: r(), normal: unit(plus(UP, bearing(1.2), 0.3)), u: k ? [1, 0] : [0, 1] }, k * 1.4);
    }
  },
};

const blackrush: Form = {
  variants: [3, 2, 2], bows: true, uneven: 0.1,
  make(b, level, r) {
    stand(b, r, ['rush'], by(level, 4, 3, 2), by(level, 0.92, 1.4, 3), 1, 0.34, by(level, 2, 1, 1), { light: [0.5, 1.06], flutter: 0.08 }, by(level, 0.8, 0.9, 1.8));
  },
};

/** Glasswort, gone dark red: it has no leaves, only joints. */
const glasswort: Form = {
  variants: [3, 2, 2], uneven: 0.12,
  make(b, level, r) {
    b.face(v(0, 0.34, 0), v((r() - 0.5) * by(level, 0.2, 0.1, 0.02), 1, (r() - 0.5) * by(level, 0.2, 0.1, 0.02)), by(level, 1.9, 3.1, 11.5), 'glassmat', { light: [0.86, 0.86], flex: 0 }, r() * 3);
    for (let k = 0; k < by(level, 9, 4, 2); k++) b.card(plus(v(0, -0.08, 0), bearing(k * 2.4 + r()), k === 0 ? 0 : between(r, 0.5, 1.9) * by(level, 1, 1.4, 3)), k * 1.3, between(r, 0.74, 1.05), 0.05, by(level, 0.66, 1.1, 5), 'glass', 1, { light: [0.6, 1.08], flex: 0.2 });
  },
};

/** What each tide has left at its highest: a dark line of it that winds over the whole marsh. */
const wrack: Form = {
  variants: [4, 3, 2], uneven: 0.12,
  make(b, level, r) {
    dome(b, r, 'wrack', by(level, 2.9, 3.9, 10), 0.74, { light: [1, 1] }, level === 0);
    for (let k = 0; k < by(level, 3, 2, 1); k++) b.card(plus(v(0, -0.12, 0), bearing(k * 2.1 + r()), between(r, 0.3, 1.2)), k * 1.3 + r(), between(r, 0.8, 1.1), 0.2, by(level, 1.9, 2.8, 7), 'wrackside', 1, { light: [0.8, 1.1], flex: 0, flutter: 0.06 });
  },
};

const statice: Form = {
  variants: [3, 3, 2], uneven: 0.08,
  make(b, level, r) {
    stand(b, r, ['statice'], by(level, 4, 3, 2), by(level, 0.62, 0.8, 1.8), 1, 0.16, by(level, 2, 1, 1), { light: [0.6, 1.04], flutter: 0.16 }, by(level, 0.3, 0.5, 1.3));
  },
};

const wormwood: Form = {
  variants: [3, 3, 2], uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      stand(b, r, ['feltside'], 3, 2.2, 1, 0.2, 1, { light: [0.66, 1.02], flutter: 0 }, 1);
      return;
    }
    const n = by(level, 15, 8, 0);
    for (let k = 0; k < n; k++) { // (it creeps: what is old lies out flat, and only the youngest, in the middle, stand)
      const yaw = k * 2.399 + r() * 0.8;
      const out = Math.sqrt((k + 0.5) / n);
      const line = stemLine(yaw, between(r, 0.86, 1.05) * (1 - 0.62 * out), 0.3 + 1.25 * out * between(r, 0.8, 1.1), 0.34 * out, by(level, 3, 2, 1), plus(v(0, -0.05, 0), bearing(yaw), 0.1 + 0.3 * out));
      b.strip(line, () => by(level, 0.23, 0.38, 0), bearing(yaw + 1.57), 'felt', { light: [0.55, 1.04], normal: unit(plus(UP, bearing(yaw), 0.5)), bough: [0, 0.04], phase: r() });
    }
  },
};

const cordgrass: Form = {
  variants: [4, 3, 2], bows: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    stand(b, r, ['cord'], by(level, 4, 3, 3), by(level, 0.42, 0.56, 1.15), 1, 0.36, by(level, 3, 2, 1), { light: [0.4, 1.05] }, by(level, 0.28, 0.4, 0.9));
  },
};

const marram: Form = {
  variants: [7, 4, 2], bows: true, uneven: 0.12,
  make(b, level, r) {
    const own = level < 2 ? between(r, 0.62, 1.08) : 1; // (no two alike beside each other: a tussock of this year, one of ten)
    const off = (r() - 0.5) * 0.9;
    for (let k = 0; k < by(level, 3, 2, 2); k++) sheer(b, plus(v(0, -0.05, 0), bearing(1.57), (k - 1) * by(level, 0.16, 0.24, 0.7) + (r() - 0.5) * 0.1), off + (k - 1) * 0.5 + (r() - 0.5) * 0.3, own * between(r, 0.8, 1.05), by(level, 0.66, 0.8, 1.6) * (0.5 + 0.5 * own), 'marram', by(level, 2, 1, 1));
    for (let k = 0; k < by(level, 2, 1, 1); k++) b.card(v(0, -0.05, k ? 0.12 : -0.1), off + (r() - 0.5) * 0.4, own * between(r, 0.8, 0.95), between(r, 0.5, 0.75), by(level, 0.52, 0.7, 1.4), 'marramfront', by(level, 3, 2, 1), { light: CROWD, flutter: 0.1 });
  },
};

/** Reeds: a stand of them, each with its plume thrown to the same side. */
const reed: Form = {
  variants: [4, 3, 2], bows: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level > 0) {
      for (let k = 0; k < 2; k++) sheer(b, plus(v(0, -0.02, 0), bearing(1.57), (k - 0.5) * 0.14), (k ? 0.5 : -0.4) + (r() - 0.5) * 0.3, between(r, 0.9, 1.02), by(level, 0.24, 0.42, 1), 'reedbank', by(level, 1, 2, 1), { light: [0.5, 1.03] }, 0.03);
      b.card(v(0, -0.02, 0), 0, 0.94, 0.14, by(level, 0.24, 0.3, 1), 'reedbank', 1, { light: [0.5, 1.03] });
      return;
    }
    for (let k = 0; k < 7; k++) {
      const at = plus(v(0, -0.02, 0), bearing(k * 2.4), k === 0 ? 0 : between(r, 0.06, 0.24));
      const yaw = (r() - 0.5) * 0.7;
      const high = between(r, 0.66, 1.02);
      const [phase, lean] = [r(), between(r, 0.02, 0.12)];
      const o: Make = { light: [0.45, 1.05], phase, bough: [0, 0.05], flutter: 0.14 };
      sheer(b, plus(at, bearing(yaw), 0.07), yaw, high, 0.25, 'reed', 4, o, lean);
      b.card(at, yaw, high * 0.97, 0.12, 0.11, 'reedfront', 3, o);
    }
    for (let k = 0; k < 3; k++) { // (what they stand in: a stem and a blade are less than a point of the picture at ten metres, and of these alone nothing is left there but the plumes, in the air)
      b.card(plus(v(0, -0.02, 0), bearing(k * 2.1 + 0.6), 0.09), k * 1.05 - 0.9, between(r, 0.46, 0.62), 0.05, 0.25, 'reedfoot', 2, { light: [0.42, 0.96], flutter: 0.1, u: k === 1 ? [1, 0] : [0, 1] });
    }
  },
};

const dock: Form = {
  variants: [3, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    stand(b, r, ['dock'], by(level, 3, 3, 2), by(level, 0.44, 0.56, 0.95), 1, 0.1, by(level, 2, 1, 1), { light: [0.5, 1.05], flutter: 0.05 }, by(level, 0.2, 0.3, 0.7));
  },
};

/** A shrub the wind off the sea has shorn: twigs of it all along that one line. */
const crouched = (twig: string, side: string, long: number): Form => ({
  variants: [3, 2, 2], bows: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const yaw of [-0.5, 0.5]) sheer(b, v(0, -0.04, 0.1), yaw, 1, 0.9 * long, side, 1, { light: [0.55, 1.02], flutter: 0 });
      b.card(v(0, -0.04, 0), 0, 0.9, 0.3, 0.7 * long, side, 1, { light: [0.5, 1], flutter: 0 });
      return;
    }
    const n = by(level, 24, 12, 0);
    for (let k = 0; k < n; k++) {
      const t = (k + r()) / n; // (from the sea's side to the lee)
      const across = (r() * 2 - 1) * 0.58 * long * Math.sin(Math.PI * (0.15 + 0.7 * t));
      const top = (0.24 + 0.78 * t ** 0.75 * (1 - 0.3 * Math.max(0, t - 0.8) * 5)) * (1 - 0.4 * (across / long) ** 2) * between(r, 0.72, 1.02);
      const z = (t - 0.45) * 1.5 * long;
      const size = by(level, 0.3, 0.4, 0) * between(r, 0.84, 1.15);
      const foot = v(across * 0.5, Math.max(-0.05, top - size * 2), z * 0.72);
      const tip = v(across + (r() - 0.5) * 0.1, top, z + size * 0.5);
      const mid = plus(v((foot.x + tip.x) / 2, (foot.y + tip.y) / 2, (foot.z + tip.z) / 2), UP, size * 0.2);
      b.strip([foot, mid, tip], () => size, unit(plus(bearing(r() * 3.1), UP, (r() - 0.5) * 0.8)), twig, { light: [0.5 + 0.1 * t, 1.06], bough: [0, 0.08], phase: r(), flutter: 0.12, flex: 0.6, normal: unit(v(across, 0.8, 0.2)) });
    }
    for (let k = 0; k < by(level, 4, 2, 0); k++) { // (the stems under it)
      const z = (k / 4 - 0.4) * long;
      b.strip([v(0, -0.05, z * 0.3), v((r() - 0.5) * 0.2, 0.3, z * 0.7), v((r() - 0.5) * 0.5, 0.62, z * 1.1)], tapered(0.022, 0.01), bearing(r() * 3), 'pole', { light: [0.24, 0.4], flex: 0.5 });
    }
  },
});

/** The bindweed's heaps, over the sleepers of a line and the beds of a garden. */
const bindheap: Form = {
  variants: [3, 2, 2], uneven: 0.1,
  make(b, level, r) {
    const wide = by(level, 1.3, 1.6, 3.2);
    dome(b, r, 'heap', wide, 0.9, { light: [0.9, 0.9] }, level < 2);
    for (let k = 0; k < by(level, 7, 5, 2); k++) {
      const a = k * ((Math.PI * 2) / by(level, 7, 5, 2)) + r() * 0.4;
      b.card(plus(v(0, -0.08, 0), bearing(a), wide * 0.86), a, 1, -0.3, by(level, 0.96, 1.4, 3), 'heapside', 1, { light: [0.52, 1.04], flex: 0.1, normal: unit(plus(UP, bearing(a), 0.8)) });
    }
    if (level === 0) for (let k = 0; k < 5; k++) {
      const a = r() * 6.28;
      b.card(plus(v(0, 0.5, 0), bearing(a), between(r, 0, 0.8)), a, 0.5, 0.4, 0.5, 'heapside', 1, { light: [0.9, 1.1], flutter: 0.14, bough: [0, 0.05], phase: r() });
    }
  },
};

/** A young cedar that the salt came in to. */
const drowned: Form = {
  variants: [3, 2, 2], bows: true, casts: true, uneven: 0.05,
  make(b, level, r) {
    const stem = Array.from({ length: 6 }, (_, q) => v(0.02 * Math.sin(q * 2 + r()), (q / 5) * 0.99 - 0.02, 0.16 * (q / 5) ** 1.5));
    if (level > 0) { // (from some way off it is a picture of itself: of boughs as thin as they are only dots are left)
      for (const turn of [0.5, 2.07]) b.strip(stem, () => 0.25, bearing(turn), 'drowned', { light: [0.62, 0.98], flex: 0.4, normal: unit(plus(UP, bearing(turn + 1.57), 0.6)) });
      b.tube(stem, by(level, tapered(0, 0), tapered(0.028, 0.015), tapered(0.042, 0.024)), 3, 'pole', { light: [0.6, 0.96], flex: 0.4 }); // (and its trunk as broad as a point of the picture there, that it goes last)
      return;
    }
    b.tube(stem, tapered(0.027, 0.0085), 5, 'pole', { light: [0.6, 0.94], flex: 0.4 });
    for (let k = 0; k < 15; k++) {
      const t = 0.18 + 0.76 * (k / 15);
      const at = stem[Math.round(t * 5)]!;
      const from = v(at.x, t * 0.97, 0.16 * t ** 1.5);
      const yaw = (k % 3 === 0 ? Math.PI : 0) + between(r, -1.3, 1.3);
      const reach = between(r, 0.16, 0.4) * (1.14 - t) ** 0.8 * (Math.cos(yaw) > 0 ? 1.1 : 0.66); // (longest to the lee)
      const mid = plus(plus(from, bearing(yaw * 0.7), reach * 0.6), UP, reach * between(r, 0.16, 0.34));
      const end = plus(plus(from, bearing(yaw * 0.7), reach), UP, reach * between(r, 0.62, 1)); // (out, and then up)
      const [phase, side] = [r(), bearing(yaw * 0.7 + 1.57)];
      for (const broad of [side, UP]) b.strip([from, mid, end], tapered(0.0125, 0.005), broad, 'pole', { light: [0.56, 0.86], flex: 0.4, bough: [0, 0.03], phase, normal: unit(plus(UP, bearing(yaw), 0.8)) });
      for (const s of [-1, 1]) { // (its own twigs, as bare)
        const at2 = s < 0 ? mid : v((mid.x + end.x) / 2, (mid.y + end.y) / 2, (mid.z + end.z) / 2);
        const out = bearing(yaw * 0.7 + s * between(r, 0.5, 1));
        b.strip([at2, plus(plus(at2, out, reach * 0.3), UP, reach * between(r, 0.3, 0.56))], tapered(0.008, 0.0035), unit(plus(cross(UP, out), UP, 0.5)), 'pole', { light: [0.7, 0.94], flex: 0.4, bough: [0.03, 0.05], phase, normal: unit(plus(UP, out, 0.6)) });
      }
      if (r() < 0.44) {
        const hang = between(r, 0.1, 0.26);
        for (const turn of [0, 1.5]) b.strip([plus(mid, UP, -hang), plus(mid, UP, -hang * 0.34), mid], (t) => (t > 0.9 ? 0.014 : 0.045), bearing(turn + r()), 'rags', { v: [0.3, 1], light: [1, 0.86], flex: 0.4, bough: [0.3, 0.03], phase, normal: unit(v(0.3, 1, 0.2)) });
      }
    }
  },
};

/** Weed on a stone, a pile, a wall's foot: up to where the tide comes, and hanging from there. */
const rockweed: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape(b, line, out, r) {
    const n = line.length - 1;
    const across = (k: number): V3 => unit(cross(UP, { x: out[k]!.x, y: 0, z: out[k]!.z }));
    for (let k = n; k >= 1; k--) for (let q = 0; q < 4; q++) { // (the highest first: each hangs over the one below)
      const i = Math.max(0, k - 1);
      const t = q * 0.25;
      const at = plus({ x: line[k]!.x + (line[i]!.x - line[k]!.x) * t, y: line[k]!.y + (line[i]!.y - line[k]!.y) * t, z: line[k]!.z + (line[i]!.z - line[k]!.z) * t }, across(k), (r() * 2 - 1) * 0.26);
      at.y -= r() * 0.24; // (a tide's line is no ruler's)
      const long = between(r, 0.3, 0.66);
      const half = between(r, 0.12, 0.2);
      const phase = r();
      b.strip([plus(plus(at, UP, -long), out[k]!, 0.035), plus(plus(at, UP, -long * 0.45), out[k]!, 0.075), plus(at, out[k]!, 0.012)], (q) => half * (1 - 0.5 * q * q), across(k), 'rags', { v: [0.16 + 0.3 * r(), 1], light: [1.08, 0.84], flex: 0, bough: [0.06, 0], flutter: 0.06, phase, normal: unit(plus(out[k]!, UP, 0.8)) });
    }
  },
};
const twined = draped({ cell: 'bindweed', half: [0.3, 0.2], sprays: 3, out: 0.17, part: { u: [0.3, 0.7], v: [0.1, 0.22] } });
const bindweed: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    twined(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: twined,
};
const rags: Form = {
  variants: [3, 3, 3],
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.3, 1.85]) b.strip([0, 0.35, 0.68, 1].map((t) => v(0, -1 + t, 0)), (t) => 0.13 + 0.05 * t, bearing(turn + r() * 0.3), 'rags', { normal: unit(v(0.2, 1, 0.3)), light: [1.08, 0.8], bough: [0.4, 0], phase, flutter: 0.1, flex: 0.9 });
  },
};

export const INNSMOUTH_FORMS: Family = {
  region: 'innsmouth',
  sheet: SHEET,
  paint,
  tones: [[0.92, 0.95, 0.98], [1.07, 1.03, 0.95]],
  forms: {
    salthay, blackrush, glasswort, wrack, statice, wormwood, cordgrass, marram, reed, dock, bayberry: crouched('baytwig', 'bayside', 0.95), beachplum: crouched('plumtwig', 'plumside', 0.8), bindheap, drowned,
    rockweed, bindweed, rags,
  },
};
