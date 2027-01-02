/**
 * Vermont's plants (2027-01-01; docs/FLORA.md, "Vermont's planting plan"): one family. What grows lies level, in shelves one over another (a fern's frond, the hobblebush's paired leaves, a hemlock's spray,
 * the brackets on a trunk), or it is a cushion (moss, club-moss, juniper, the tussock by a spring); and through both go white stems by threes. What stays green is nearly black, and cold; what has died is
 * bleached straw and copper paper; there is a little orange, a few red berries, a few blue ones. Painted on one sheet, and put together one unit high (planting/sprout.ts). Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, pointed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, cross, plus, stemLine, unit, v, type Make, type Sprout } from '../sprout';
import { among, between, by, dome, leaf, plain, stand, UP, type Tones } from './handful';

const EVER: Tones = [hex('#1f2822'), hex('#48574a'), hex('#9ca78d')]; // what the frost does not touch
const STRAW: Tones = [hex('#604e35'), hex('#a1875f'), hex('#cdb286')];
const FERN: Tones = [hex('#533e28'), hex('#957548'), hex('#c3a16d')]; // the hay-scented fern: a shade warmer than the grass, or the moon makes snow of it
const COPPER: Tones = [hex('#6b432b'), hex('#b88c66'), hex('#ecd6b2')]; // the beech's leaves, which hang on all winter
const WINE: Tones = [hex('#381f1b'), hex('#6f3c2c'), hex('#ab7a56')]; // the creeper, the brier
const HOBBLE: Tones = [hex('#33241f'), hex('#674538'), hex('#99745d')]; // the hobblebush: the same wine, cold and old (in the creeper's red it was the warmest thing in a green land)
const GOLD: Tones = [hex('#62461f'), hex('#b18a42'), hex('#e8cf8e')];
const AMBER: Tones = [hex('#4d3519'), hex('#926d36'), hex('#bf9d61')]; // the royal fern: gold as it stands in a wood, not as it is in the hand (a whole sea of it by lantern was brass)
const DRAB: Tones = [hex('#45341f'), hex('#8f7043'), hex('#cdaa6c')]; // leaves a month on the ground
const [WHITE, CREAM, EYE] = [hex('#eeeade'), hex('#cdc8b4'), hex('#a57436')];
const RAY = hex('#b8b49f'); // an aster's: cream, and not white (white, they were the brightest thing there is but the flame)
const [BLUE, NIGHT] = [hex('#8fa9d2'), hex('#4c6394')];
const [HIP, CORAL] = [hex('#a83a2a'), hex('#e07a4e')];
const [RUST, PEEL] = [hex('#c06a30'), hex('#efcf9a')]; // a bracket's back, and its rim
const [WOOD, BARK] = [hex('#6b5b4b'), hex('#332b26')];

const SIZES = {
  hayA: [256, 256], hayB: [256, 256], copper: [256, 256], tussock: [256, 256],
  moss: [128, 128], mossside: [128, 128], clubmoss: [128, 128], whorl: [128, 128], barewhorl: [128, 128], winewhorl: [128, 128], whorlmat: [256, 256], litter: [256, 256], litterside: [256, 128],
  hayfrond: [256, 512], fernbank: [256, 256], evergreen: [128, 512], royal: [256, 512], pinna: [128, 256],
  round: [128, 128], hobbleside: [256, 256], spray: [256, 256], hemlock: [256, 512], papery: [256, 256], beech: [256, 512],
  white: [64, 256], goldtwig: [256, 256], birch: [256, 512], awls: [128, 256], juniperside: [256, 128],
  aster: [64, 64], blue: [64, 64], asterside: [256, 256], blueside: [256, 256], rod: [256, 256],
  cane: [128, 512], brierside: [256, 256], shelf: [128, 128], creeper: [256, 512], beard: [128, 512], twig: [32, 256], stalk: [32, 64],
} as const;
const SHEET = layOut(SIZES);

/** The dark of all a clump's leaves together, behind them and `high` texels up: one leaf at a time they were crumbs at six metres, with the mist between them. */
function thicket(p: Pen, r: Rng, high: number): void {
  for (let k = 0; k < 9; k++) {
    const out = (k - 4) / 4;
    p.stroke(bow([128 + out * 34, 4], [128 + out * 82 + (r() - 0.5) * 12, high * between(r, 0.6, 1) * (1 - 0.3 * Math.abs(out))], out * -0.16, 8), (t) => 11 * Math.sin(Math.PI * (0.2 + 0.76 * t)) ** 0.7, plain(EVER, 0.8, 0.1, 0.55));
  }
}

/** Blades out of one foot, those behind first and darker; `heads` of them are stalks gone to seed. */
function clump(p: Pen, r: Rng, of: Tones, many: number, foot: number, wide: number, tall: readonly [number, number], lean: number): void {
  const [cx, h] = [p.w / 2, p.h];
  for (let k = 0; k < many; k++) {
    const back = k / many;
    const side = (r() * 2 - 1) * (0.35 + 0.65 * r());
    const high = h * between(r, tall[0], tall[1]) * (1 - 0.22 * Math.abs(side));
    const a: Point = [cx + side * foot, -2];
    const b: Point = [cx + side * lean * p.w + (r() - 0.5) * 30, high];
    const bent = r() < 0.16; // (one in six is broken over)
    const line = bow(a, b, -side * between(r, 0.1, 0.28), 10) as Point[];
    if (bent) line.splice(7, 4, [line[7]![0] + side * 16, line[7]![1] + 3], [line[7]![0] + side * 34, line[7]![1] - between(r, 8, 26)]);
    p.stroke(line, (t) => wide * (1 - t) ** 0.62 + 0.35, plain(of, 0.68 + 0.42 * back, 0.08, between(r, 0.72, 1)));
  }
}

/** A frond cut once: leaflets to both sides of a rib, longest at `full` of its length. */
function frond(p: Pen, r: Rng, line: readonly Point[], of: Tones, pairs: number, long: number, wide: number, k: number, full: number, turn = 1.2): void {
  const n = line.length - 1;
  for (let i = 0; i < pairs; i++) {
    const t = 0.05 + 0.94 * (i / pairs);
    const [a, b] = [line[Math.min(n - 1, Math.floor(t * n))]!, line[Math.min(n, Math.floor(t * n) + 1)]!];
    const f = t * n - Math.floor(t * n);
    const at: Point = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const way = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const reach = long * (t < full ? 0.55 + 0.45 * Math.sin((Math.PI / 2) * (t / full)) : Math.cos((Math.PI / 2) * ((t - full) / (1 - full))) ** 0.75) + 2;
    for (const s of [-1, 1]) {
      if (r() < 0.035) continue;
      p.petal(at, way + s * (turn - 0.35 * t + (r() - 0.5) * 0.24), reach * (r() < 0.05 ? 0.5 : between(r, 0.84, 1.06)), wide * between(r, 0.8, 1.15), leaf(of, k * (s > 0 ? 1.03 : 0.87) * between(r, 0.85, 1.1), 0.15 + 0.3 * t, 0.75 + 0.25 * t, 4), s * between(r, 0.02, 0.22), 0.32, 0.6);
    }
  }
  p.stroke(line, tapered(2.2, 0.8), plain(of, 0.95, 0.1, 0.8));
}

/** A frond cut twice: each of its leaflets is a little frond. */
function lace(p: Pen, r: Rng, of: Tones, k: number): void {
  const line = bow([128, -2], [128, 506], 0.008, 40);
  for (let i = 0; i < 29; i++) {
    const t = 0.05 + 0.93 * ((i + (r() - 0.5) * 0.55) / 29);
    const at = line[Math.round(t * 40)]!;
    const long = 124 * (1 - t) ** 0.78 + 5;
    for (const s of [-1, 1]) {
      if (r() < 0.03) continue;
      const turn = s * (1.32 - 0.5 * t + (r() - 0.5) * 0.34);
      const m = k * between(r, 0.84, 1.1) * (s > 0 ? 1.03 : 0.9);
      const reach = long * (r() < 0.09 ? 0.5 : between(r, 0.8, 1.06));
      const own = bow(at, [at[0] + Math.sin(turn) * reach, at[1] + Math.cos(turn) * reach], s * 0.06, 12);
      const n = Math.max(3, Math.round(reach / 8.5));
      for (let q = 1; q <= n; q++) {
        const u = q / (n + 0.4);
        const c = own[Math.min(12, Math.round(u * 12))]!;
        const bit = (13.5 * (1 - u) ** 0.6 + 3.4) * (0.62 + 0.38 * (long / 124));
        for (const e of [-1, 1]) p.petal(c, turn + e * 1.02, bit * between(r, 0.8, 1.14), bit * 0.27 + 0.7, leaf(of, m * (e > 0 ? 1.04 : 0.9), 0.28 + 0.25 * u, 0.72 + 0.28 * Math.max(t, u), 3), 0, 0.4, 0.6);
      }
      p.stroke(own, tapered(1.3, 0.6), plain(of, m * 0.9, 0.15, 0.7));
    }
  }
  p.stroke(line, tapered(2.6, 0.9), plain(DRAB, 1, 0.3, 0.9));
}

/** A hemlock's or a yew's spray: twigs to both sides of a bough, each lined with short flat needles. `of` its colours from within to its tips. */
function needled(p: Pen, r: Rng, line: readonly Point[], of: Tones, twigs: number, long: number, needle: number, k: number): void {
  const n = line.length - 1;
  for (let i = 0; i < twigs; i++) {
    const t = 0.04 + 0.94 * (i / twigs);
    const at = line[Math.round(t * n)]!;
    const b = line[Math.min(n, Math.round(t * n) + 1)]!;
    const a = line[Math.max(0, Math.round(t * n) - 1)]!;
    const way = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const s = i % 2 ? 1 : -1;
    const reach = (long * (1 - t) ** 0.7 + 8) * between(r, 0.72, 1.08);
    const turn = way + s * between(r, 0.72, 1);
    const own = bow(at, [at[0] + Math.sin(turn) * reach, at[1] + Math.cos(turn) * reach], s * -0.1, 8);
    const count = Math.max(4, Math.round(reach / 3.1));
    for (let q = 0; q <= count; q++) {
      const u = q / count;
      const c = own[Math.round(u * 8)]!;
      const d = own[Math.min(8, Math.round(u * 8) + 1)]!;
      const f = Math.max(0, u * 8 - Math.round(u * 8));
      const from: Point = [c[0] + (d[0] - c[0]) * f, c[1] + (d[1] - c[1]) * f];
      for (const e of [-1, 1]) {
        const w = turn + e * between(r, 0.75, 1.15);
        const l = needle * between(r, 0.7, 1.1) * (1 - 0.35 * u);
        p.stroke([from, [from[0] + Math.sin(w) * l, from[1] + Math.cos(w) * l]], () => 1.15, plain(of, k * (e > 0 ? 1.05 : 0.86), 0.2 + 0.5 * u * (0.4 + 0.6 * t), 0.5 + 0.5 * u), 0.96);
      }
    }
    p.stroke(own, tapered(1.2, 0.6), () => lit(WOOD, 0.75 * k));
  }
  p.stroke(line, tapered(2.3, 0.8), () => lit(WOOD, 0.8 * k));
}

/** A fallen leaf, its colour its own: a maple's with five points, a beech's, a birch's. */
function fallen(p: Pen, r: Rng, c: Point, size: number, k: number, flat = 1): void {
  const of = ([DRAB, DRAB, COPPER, COPPER, GOLD, GOLD, WINE] as const)[Math.floor(r() * 7)]!;
  const turn = r() * Math.PI * 2;
  const own = leaf(of, k, between(r, 0.14, 0.4), between(r, 0.66, 0.98), 5);
  const at = (way: number, l: number): Point => [c[0] + Math.sin(way) * l, c[1] + Math.cos(way) * l * flat];
  if (r() < 0.55) for (const [a, l] of [[-2, 0.5], [2, 0.5], [-1, 0.82], [1, 0.82], [0, 1]] as const) {
    p.stroke([c, at(turn + a * 0.98, size * l * 0.5), at(turn + a * 0.94, size * l)], pointed(size * 0.24 * (0.6 + 0.4 * flat), 0.45, 0.8), own);
  } else p.stroke([at(turn + Math.PI, size * 0.7), at(turn + 0.2, size * 0.1), at(turn, size * 0.8)], pointed(size * 0.36 * (0.55 + 0.45 * flat), 0.45, 0.35), own);
}

/** A round blossom of many narrow rays, blunt, seen from before or from the side. */
function rays(p: Pen, r: Rng, c: Point, long: number, of: RGB, k: number, eye: RGB, flat = 1): void {
  const n = 10 + Math.floor(r() * 4);
  const turn = r() * 3;
  for (let q = 0; q < n; q++) {
    if (r() < 0.1) continue; // (the last of the year: some are gone)
    const a = turn + ((q + (r() - 0.5) * 0.4) / n) * Math.PI * 2;
    const l = long * between(r, 0.78, 1.06);
    p.stroke([c, [c[0] + Math.sin(a) * l, c[1] + Math.cos(a) * l * flat]], (t) => long * 0.11 * (0.7 + 0.5 * t), (t) => lit(of, k * (0.78 + 0.26 * t)));
  }
  p.disc(c, long * 0.27, (out) => lit(eye, 1.12 - 0.4 * out), Math.max(0.45, flat));
}

/** A heap of hanging, level boughs against the sky: what a small tree of this wood is from afar. `put` draws one bough's foliage from `a` out to `b`. */
function tiers(p: Pen, r: Rng, rows: number, foot: number, wide: number, put: (a: Point, b: Point, k: number, t: number) => void): void {
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const y = foot + (p.h - foot - 30) * t + (r() - 0.5) * 16;
    for (const s of r() < 0.5 ? [-1, 1] : [1, -1]) {
      const reach = (wide * (1 - t) ** 0.72 + 9) * between(r, 0.5, 1.06);
      const from: Point = [p.w / 2, y + (r() - 0.5) * 22];
      put(from, [from[0] + s * reach, from[1] + between(r, -0.34, 0.12) * reach], between(r, 0.74, 1.08), t);
    }
  }
}

function paint(b: Brush): void {
  const r = createRng(70607);
  b.wither = DRAB[1];
  { // hill grass, cured standing; and the heads over it: redtop's open ones, timothy's close ones
    const p = b.pen('hayA');
    clump(p, r, EVER, 9, 70, 3.4, [0.24, 0.44], 0.4);
    clump(p, r, STRAW, 46, 88, 3.3, [0.4, 0.84], 0.5);
    for (let k = 0; k < 9; k++) {
      const x = 34 + k * 23 + (r() - 0.5) * 12;
      const line = bow([128 + (x - 128) * 0.55, -2], [x, between(r, 196, 250)], (r() - 0.5) * 0.16, 12);
      p.stroke(line, tapered(1.3, 0.8), plain(STRAW, 1, 0.3, 0.9));
      for (let q = 0; q < 22; q++) {
        const c = line[7 + Math.floor((q / 22) * 6)]!;
        const s = q % 2 ? 1 : -1;
        const l = 15 * (1 - q / 26);
        const e: Point = [c[0] + s * l * between(r, 0.5, 1), c[1] + between(r, 2, 11)];
        p.stroke([c, e], () => 0.7, plain(STRAW, 0.95, 0.5, 1), 0.85);
        p.disc(e, 1.7, () => lit(mixed(STRAW[2], WINE[2], r() * 0.5), 1));
      }
    }
  }
  {
    const p = b.pen('hayB');
    clump(p, r, EVER, 8, 60, 3.8, [0.2, 0.4], 0.44);
    clump(p, r, STRAW, 38, 80, 4, [0.34, 0.8], 0.54);
    for (let k = 0; k < 7; k++) {
      const x = 40 + k * 28 + (r() - 0.5) * 14;
      const line = bow([128 + (x - 128) * 0.5, -2], [x, between(r, 200, 246)], (r() - 0.5) * 0.14, 10);
      p.stroke(line, tapered(1.4, 1), plain(STRAW, 0.96, 0.3, 0.9));
      const [a, e] = [line[8]!, line[10]!];
      p.stroke([a, [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], e], (t) => 3.5 * Math.sin(Math.PI * (0.12 + 0.8 * t)), (t, s) => lit(mixed(DRAB[2], STRAW[2], 0.5), (s > 0 ? 1.02 : 0.8) * (0.86 + 0.2 * Math.abs(Math.sin(t * 40)))));
    }
  }
  { // the copper grass of a worn-out pasture: stiff stems that go red at the first frost, a curl of dry leaf at every joint, and up each of them white tufts of seed
    const p = b.pen('copper');
    clump(p, r, [WINE[0], mixed(WINE[1], COPPER[1], 0.4), COPPER[1]], 40, 66, 3.1, [0.34, 0.76], 0.3);
    for (let k = 0; k < 24; k++) {
      const s = (r() * 2 - 1) * (0.5 + 0.5 * r());
      const back = k / 24;
      const line = bow([128 + s * 52, -2], [128 + s * 104, between(r, 176, 250) * (1 - 0.1 * Math.abs(s))], -s * 0.07, 14);
      p.stroke(line, tapered(1.7, 0.8), plain([WINE[1], COPPER[1], COPPER[1]], 0.74 + 0.34 * back, 0.1, 0.9));
      for (const q of [3, 5, 7]) if (r() < 0.7) {
        const way = r() < 0.5 ? -1 : 1;
        p.stroke(bow(line[q]!, [line[q]![0] + way * between(r, 14, 26), line[q]![1] + between(r, 20, 44)], way * -0.3, 8), (t) => 2.2 * (1 - t) ** 0.6 + 0.4, plain(COPPER, 0.72 + 0.34 * back, 0.2, between(r, 0.5, 0.8)));
      }
      if (r() < 0.55) for (let q = 9; q < 15; q++) {
        const c = line[q]!;
        const way = q % 2 ? 1 : -1;
        for (let i = 0; i < 2; i++) p.stroke([c, [c[0] + way * between(r, 2, 7), c[1] + between(r, 2, 7)]], () => 0.8, () => lit(mixed(CREAM, COPPER[2], 0.5), 0.9 + 0.12 * back), 0.9);
      }
    }
  }
  { // the tussock of a wet place: a fountain of narrow leaves that falls to the ground again on every side
    const p = b.pen('tussock');
    for (let k = 0; k < 74; k++) {
      const back = k / 74;
      const s = r() * 2 - 1;
      const reach = s * between(r, 70, 124);
      const peak = between(r, 120, 236) * (1 - 0.3 * Math.abs(s));
      const end = peak * (1 - Math.abs(s) * between(r, 0.5, 1.05));
      const line = Array.from({ length: 13 }, (_, q): Point => {
        const t = q / 12;
        return [128 + s * 46 + reach * 0.74 * t ** 1.35, -2 + peak * Math.sin(Math.PI * Math.min(1, t * 0.9) * 0.78) * 1.02 - Math.max(0, peak - end) * Math.max(0, (t - 0.55) / 0.45) ** 1.6];
      });
      p.stroke(line, (t) => 2.9 * (1 - t) ** 0.5 + 0.4, plain(back < 0.3 ? EVER : STRAW, 0.64 + 0.46 * back, 0, between(r, 0.7, 1)));
    }
  }
  { // moss from above: pillows pressed against each other, pale on their crowns and black in the seams, where the old steps are
    const p = b.pen('moss');
    const pillows = Array.from({ length: 11 }, (_, k) => {
      const [a, d] = [k * 2.399 + r() * 0.5, Math.sqrt((k + 0.4) / 11) * 44];
      return { x: 64 + Math.sin(a) * d, y: 64 + Math.cos(a) * d, size: between(r, 13, 21) * (1 - 0.1 * (d / 44)), k: between(r, 0.84, 1.06) };
    });
    for (let k = 0; k < 130; k++) { // (the seams)
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 56];
      p.petal([64 + Math.sin(a) * d, 64 + Math.cos(a) * d], a + (r() - 0.5) * 2, between(r, 7, 12), 2.8, plain(EVER, between(r, 0.6, 0.8), 0.05, 0.42));
    }
    for (const q of pillows) for (let k = 0; k < 34; k++) {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(1 - k / 34)];
      const crown = (1 - d * d) * (0.86 + 0.14 * Math.cos(a - 0.7)); // (a little lighter to one side)
      const c: Point = [q.x + Math.sin(a) * d * q.size, q.y + Math.cos(a) * d * q.size];
      for (const e of [-0.7, 0, 0.7]) p.petal(c, a + e + (r() - 0.5) * 0.9, between(r, 5, 9) * (e ? 0.8 : 1), 2.1, plain(EVER, q.k * (0.72 + 0.34 * crown) * between(r, 0.9, 1.08), 0.14 + 0.2 * crown, 0.46 + 0.42 * crown));
    }
  }
  {
    const p = b.pen('mossside');
    for (let k = 0; k < 130; k++) {
      const x = between(r, 4, 124);
      const high = between(r, 22, 84) * (1 - 0.35 * Math.abs(x - 64) / 64);
      const line = bow([x, -2], [x + (r() - 0.5) * 22, high], (r() - 0.5) * 0.3, 5);
      for (let q = 1; q <= 5; q++) for (const s of [-1, 1]) p.petal(line[q]!, s * 1.1, 10 * (1.2 - q * 0.14), 2.2, plain(EVER, between(r, 0.7, 1.02), 0.1 + 0.1 * q, 0.5 + 0.1 * q));
    }
    for (let k = 0; k < 11; k++) { // (its fruit, on red hairs)
      const c: Point = [between(r, 18, 110), between(r, 84, 122)];
      p.stroke(bow([c[0] + (r() - 0.5) * 14, 30], c, 0.1, 6), () => 0.8, () => lit(WINE[1], 1.15));
      p.petal(c, 0.5, 8, 2.2, () => COPPER[2]);
    }
  }
  { // club-moss: little firs, with pale candles
    const p = b.pen('clubmoss');
    for (const [x, high, m] of [[28, 74, 0.8], [98, 84, 0.86], [48, 104, 0.96], [80, 66, 1], [64, 112, 1.04]] as const) {
      const line = bow([x + (r() - 0.5) * 6, -2], [x, high - 18], 0.03, 10);
      for (let i = 0; i < 13; i++) for (const s of [-1, 1]) {
        const c = line[Math.round((i / 13) * 10)]!;
        const l = 21 * (1 - i / 15) * between(r, 0.8, 1.1);
        p.stroke(bow(c, [c[0] + s * l, c[1] + l * 0.55], s * -0.25, 5), (t) => 2.5 * (1 - 0.5 * t), plain(EVER, m * between(r, 0.84, 1.08), 0.15 + 0.03 * i, 0.85));
      }
      p.stroke(line, () => 2.4, plain(EVER, m, 0.2, 0.9));
      for (const s of [-1, 1]) p.stroke(bow([x, high - 20], [x + s * 4, high + between(r, 0, 10)], 0.05, 4), () => 1.7, (t) => lit(STRAW[2], 0.84 + 0.16 * t));
    }
  }
  const whorled = (p: Pen, c: Point, size: number, k: number, berries: boolean, frost: number): void => {
    const turn = r() * 2;
    const gone = r() < frost ? 0.94 : 0.05; // (the frost takes a plant, not a leaf of each)
    for (let q = 0; q < 6; q++) {
      const a = turn + ((q + (r() - 0.5) * 0.2) / 6) * Math.PI * 2;
      const of = r() < gone ? WINE : EVER;
      p.petal(c, a, size * between(r, 0.84, 1.05), size * 0.31, leaf(of, k * between(r, 0.74, 1.02), 0.1, of === WINE ? 0.56 : 0.7, 3), (r() - 0.5) * 0.12, 0.45, 0.25);
    }
    if (berries) for (let q = 0; q < 6; q++) {
      const a = q * 2.4;
      const d = q ? size * 0.12 : 0;
      p.disc([c[0] + Math.sin(a) * d, c[1] + Math.cos(a) * d], size * 0.085, (out, t) => lit(mixed(CORAL, HIP, out * 1.1), 1.05 - 0.25 * out + 0.25 * Math.max(0, Math.cos(t - 0.6) - 0.6)));
    }
  };
  whorled(b.pen('whorl'), [64, 64], 59, 0.96, true, 0);
  whorled(b.pen('barewhorl'), [64, 64], 59, 0.9, false, 0);
  whorled(b.pen('winewhorl'), [64, 64], 59, 0.94, false, 1);
  {
    const p = b.pen('whorlmat');
    for (let k = 0; k < 46; k++) {
      const [a, d] = [k * 2.399, Math.sqrt((46 - k - 0.5) / 46) * 98];
      const at: Point = [128 + Math.sin(a) * d + (r() - 0.5) * 9, 128 + Math.cos(a) * d + (r() - 0.5) * 9];
      const caught = at[0] * 0.8 + at[1] * 0.6 > 196; // (the frost has come to it from one side)
      whorled(p, at, between(r, 18, 29), between(r, 0.72, 1), !caught && r() < 0.24, caught ? 0.86 : 0.06);
    }
  }
  {
    const p = b.pen('litter');
    for (let k = 0; k < 96; k++) { // (thick in the middle; at its rim one leaf here and one there, so that no two heaps show where they meet)
      const [a, d] = [r() * Math.PI * 2, 104 * r() ** 0.66];
      fallen(p, r, [128 + Math.sin(a) * d, 128 + Math.cos(a) * d], between(r, 15, 29), 0.7 + 0.4 * (k / 96));
    }
  }
  {
    const p = b.pen('litterside');
    for (let k = 0; k < 74; k++) {
      const x = between(r, 18, 238);
      const top = 78 * Math.sin((Math.PI * x) / 256) ** 1.2;
      fallen(p, r, [x, top * (1 - k / 80) * between(r, 0.2, 1) + 6], between(r, 15, 26), 0.7 + 0.38 * (k / 74), between(r, 0.28, 0.7));
    }
  }
  lace(b.pen('hayfrond'), r, FERN, 0.94);
  { // a bed of it from beside: its fronds lie level, one shelf behind another
    const p = b.pen('fernbank');
    for (let k = 0; k < 22; k++) {
      const back = k / 22;
      const s = r() < 0.72 ? 1 : -1;
      const x = between(r, 34, 222) - s * 20;
      const high = (232 - 120 * back) * between(r, 0.86, 1.04);
      const line = Array.from({ length: 13 }, (_, q): Point => {
        const t = q / 12;
        return [x + s * 76 * t ** 1.7, -2 + high * Math.sin((Math.PI / 2) * Math.min(1, t * 1.25)) - 18 * Math.max(0, t - 0.7) ** 1.5];
      });
      frond(p, r, line, FERN, 17, 29, 3.5, 0.6 + 0.42 * back, 0.55, 1.15);
    }
  }
  frond(b.pen('evergreen'), r, bow([64, -2], [64, 506], 0.006, 30), [hex('#22302a'), hex('#4d6053'), hex('#a3b098')], 27, 54, 7.4, 1, 0.34, 1.32); // (its leaflets have a thumb at the foot: broad there)
  { // the royal fern gone to gold: long oblong leaflets, well apart, and its seed in rust at the top
    const p = b.pen('royal');
    const line = bow([128, -2], [128, 500], 0.01, 40);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const t = 0.13 + 0.67 * ((i + (r() - 0.5) * 0.5) / 7);
      const at = line[Math.round(t * 40)]!;
      const turn = s * (1.2 - 0.3 * t + (r() - 0.5) * 0.26);
      const reach = 122 * (1 - 0.4 * t) * between(r, 0.84, 1);
      const own = bow(at, [at[0] + Math.sin(turn) * reach, at[1] + Math.cos(turn) * reach], s * 0.05, 10);
      frond(p, r, own, r() < 0.28 ? DRAB : AMBER, 7, 30, 5.6, between(r, 0.78, 1.04), 0.5, 1.2);
    }
    for (let k = 0; k < 60; k++) {
      const t = 0.84 + 0.16 * (k / 60);
      const at = line[Math.min(40, Math.round(t * 40))]!;
      const s = k % 2 ? 1 : -1;
      p.petal([at[0], t * 500], s * between(r, 0.5, 1), 17 * (1.2 - (t - 0.84) * 4.4), 3.2, plain(DRAB, between(r, 0.9, 1.2), 0.4, 0.9));
    }
    p.stroke(line, tapered(2.8, 1), plain(DRAB, 1.05, 0.3, 0.9));
  }
  frond(b.pen('pinna'), r, bow([64, -2], [64, 250], 0.02, 16), AMBER, 8, 60, 10.5, 1, 0.45, 1.2);
  { // the hobblebush's leaf, round as a plate, its veins as deep as a washboard's
    const p = b.pen('round');
    const half = (t: number): number => 56 * Math.min(1, (t * 6) ** 0.6) * (1 - t ** 2.6) ** 0.7;
    p.stroke(bow([64, 3], [64, 124], 0.02), half, (t, s) => {
      const a = Math.abs(s);
      const groove = Math.abs(((a * 0.62 + (1 - t) * 1.15) * 7.5) % 1 - 0.5) < 0.1;
      const c = mixed(mixed(HOBBLE[0], HOBBLE[1], 0.45 + 0.7 * t), mixed(HOBBLE[2], GOLD[1], 0.15), 0.14 + 0.46 * a ** 2 * (1 - t * 0.4));
      return lit(a > 0.9 ? mixed(c, DRAB[0], 0.5) : c, (groove || a < 0.045 ? 1.2 : 1) * (s > 0 ? 1.04 : 0.88));
    }, 1, { bites: [[112, 78, 8], [108, 92, 6]] });
  }
  { // the whole of it from beside: pairs of leaves held level, shelf over shelf
    const p = b.pen('hobbleside');
    const shelf: readonly (readonly [number, number, number])[] = [[-1, 74, 104], [1, 92, 110], [-1, 128, 92], [1, 150, 96], [-1, 182, 66], [1, 206, 58], [0, 228, 40]];
    for (const [s, y, out] of shelf) p.stroke(bow([128 + s * 5, -2], [128 + s * out * 0.72, y], s * 0.22, 12), tapered(2.8, 1.6), () => lit(WOOD, 0.62));
    shelf.forEach(([s, y, out], i) => { // (the dark of each shelf first, or a leaf or two at a time was left of it at ten metres)
      const mid = 128 + s * out * 0.58;
      const m = 0.6 + 0.07 * i;
      p.stroke(bow([mid - out * 0.5, y - 4], [mid + out * 0.5, y - 4], s * -0.04, 8), (t) => 8 * Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.6, () => lit(HOBBLE[0], 0.9));
      for (let q = 0; q < 17; q++) {
        const at: Point = [mid + out * 0.5 * (((q * 0.618) % 1) * 2 - 1), y + between(r, -5, 7)];
        const l = between(r, 15, 24);
        p.petal(at, (at[0] > mid ? 1 : -1) * between(r, 1, 2.1), l, l * between(r, 0.26, 0.42), leaf(HOBBLE, m * between(r, 0.84, 1.14), between(r, 0.2, 0.45), between(r, 0.75, 1), 5), between(r, -0.2, 0.2), 0.5, 0.6);
      }
    });
  }
  needled(b.pen('spray'), r, bow([128, 2], [132, 240], 0.03, 30), EVER, 26, 112, 8.4, 1);
  { // a young hemlock, and its bowed leader
    const p = b.pen('hemlock');
    p.stroke(bow([128, -2], [124, 470], 0.01, 16), tapered(5, 1.4), () => lit(BARK, 1.2));
    p.stroke([[124, 462], [122, 486], [132, 498], [144, 494]], tapered(1.8, 1), plain(EVER, 1, 0.5, 1));
    tiers(p, r, 21, 40, 112, (a, c, k, t) => {
      const line = bow(a, c, c[0] > a[0] ? 0.14 : -0.14, 14);
      for (let q = 0; q < 54; q++) {
        const u = (q + 0.5) / 54;
        const at = line[Math.round(u * 14)]!;
        const f: Point = [at[0] + (r() - 0.5) * 7, at[1]];
        p.stroke(bow(f, [f[0] + (c[0] > a[0] ? 1 : -1) * between(r, 2, 10), f[1] - between(r, 4, 30) * (1 - 0.55 * t)], 0.1, 3), (w) => 2.1 * (1 - w) + 0.5, plain(EVER, k * between(r, 0.8, 1.1), 0.1 + 0.3 * u, 0.45 + 0.55 * u));
        if (q % 3 === 0) p.stroke([f, [f[0] + (r() - 0.5) * 8, f[1] + between(r, 2, 6)]], () => 1.4, plain(EVER, k, 0.4, 0.9));
      }
    });
  }
  { // the young beech's leaves, which are paper by now and do not fall
    const p = b.pen('papery');
    for (const [a, long] of [[0, 236], [-0.72, 172], [0.68, 180], [-1.25, 118], [1.22, 112]] as const) {
      const from: Point = [128, a === 0 ? 2 : 62 - Math.abs(a) * 34];
      const line = bow(from, [128 + Math.sin(a) * long * 0.86, from[1] + Math.cos(a * 0.9) * long], a * -0.12, 14);
      p.stroke(line, tapered(1.7, 0.8), () => lit(WOOD, 0.9));
      const n = Math.round(long / 19);
      for (let q = 1; q <= n; q++) {
        const at = line[Math.round((q / n) * 14)]!;
        const s = q === n ? 0 : q % 2 ? 1 : -1;
        if (r() < 0.1 && s) continue;
        p.petal(at, a + s * between(r, 0.7, 1.1), between(r, 30, 42), between(r, 8.5, 11.5), leaf(COPPER, between(r, 0.78, 1.08), 0.18, between(r, 0.75, 1), 8), s * between(r, -0.16, 0.06), 0.42, 0.35);
      }
    }
  }
  {
    const p = b.pen('beech');
    for (const [x, top] of [[120, 480], [138, 420]] as const) p.stroke(bow([x, -2], [x - 6, top], 0.02, 14), tapered(3.8, 1.2), () => lit(mixed(WOOD, CREAM, 0.3), 0.86));
    tiers(p, r, 17, 84, 104, (a, c, k) => {
      const line = bow(a, c, c[0] > a[0] ? 0.08 : -0.08, 12);
      p.stroke(line, tapered(1.6, 0.7), () => lit(WOOD, 0.8));
      for (let q = 0; q < 17; q++) {
        const at = line[Math.round(2 + (q / 17) * 10)]!;
        const s = c[0] > a[0] ? 1 : -1;
        p.petal([at[0] + (r() - 0.5) * 9, at[1] + (r() - 0.5) * 17], s * between(r, 0.9, 2.5), between(r, 15, 27), between(r, 4.4, 7.4), leaf(COPPER, k * between(r, 0.84, 1.12), 0.2, 1, 5), s * 0.1, 0.42, 0.4);
      }
    });
  }
  const birched = (t: number, s: number): RGB => lit(WHITE, 1.02 - 0.42 * Math.max(0, s) ** 1.5 - 0.12 * Math.max(0, -s) + 0 * t);
  {
    const p = b.pen('white');
    p.stroke([[32, -4], [32, 260]], () => 40, birched);
    for (let k = 0; k < 54; k++) {
      const [x, y, l] = [between(r, 2, 62), between(r, 0, 256), between(r, 3, 15)];
      p.stroke([[x - l, y], [x + l, y + (r() - 0.5) * 2]], () => between(r, 0.5, 1.2), () => lit(BARK, between(r, 1.1, 2)), 0.8);
    }
    for (const y of [34, 118, 204]) { // (where a bough was: a black brow)
      const x = between(r, 18, 46);
      p.stroke([[x - 17, y - 9], [x, y + 3], [x + 17, y - 9]], (t) => 4 * Math.sin(Math.PI * (0.1 + 0.8 * t)), () => lit(BARK, 0.9));
    }
  }
  const twiggy = (p: Pen, from: Point, a: number, long: number, leaves: number, k: number): void => {
    const line = bow(from, [from[0] + Math.sin(a) * long, from[1] + Math.cos(a) * long], (r() - 0.5) * 0.2, 10);
    p.stroke(line, tapered(1.5, 0.6), () => lit(BARK, 1.25));
    for (let q = 0; q < leaves; q++) {
      const at = line[Math.floor(between(r, 3, 10.99))]!;
      p.petal(at, a + (r() - 0.5) * 2.6, between(r, 13, 21), between(r, 4.6, 7), leaf(GOLD, k * between(r, 0.84, 1.1), 0.3, 0.95, 4), 0, 0.38, 0.5);
    }
  };
  {
    const p = b.pen('goldtwig');
    for (let k = 0; k < 15; k++) twiggy(p, [128 + (r() - 0.5) * 40, between(r, 2, 90)], (k / 14 - 0.5) * 2.5, between(r, 90, 160), 4, between(r, 0.84, 1.05));
  }
  { // three of them together, as one sees them through a wood
    const p = b.pen('birch');
    for (const [x0, x1, top, w] of [[112, 52, 470, 5.4], [128, 134, 500, 6.4], [142, 206, 440, 5]] as const) {
      const line = bow([x0, -2], [x1, top], (x1 - x0) * 0.0009, 20);
      for (let k = 7; k < 20; k++) for (const s of [-1, 1]) twiggy(p, line[k]!, s * between(r, 0.5, 1.1), between(r, 24, 58), r() < 0.7 ? 2 : 1, 1);
      p.stroke(line, tapered(w, 1.6), birched);
      for (let k = 0; k < 16; k++) {
        const c = line[Math.floor(r() * 17)]!;
        p.stroke([[c[0] - 4, c[1]], [c[0] + 3, c[1] + 1]], () => 1, () => lit(BARK, 1.5), 0.85);
      }
    }
  }
  { // juniper: awls about an upright spray, each with a white line down it, and its berries
    const p = b.pen('awls');
    const JUNIPER: Tones = [hex('#1f2a28'), hex('#4a5b57'), hex('#a4b2a8')];
    for (const [x, high, m] of [[24, 128, 0.7], [104, 140, 0.74], [40, 186, 0.8], [92, 204, 0.86], [64, 246, 1]] as const) {
      const line = bow([64, -2], [x, high], (x - 64) * 0.002, 20);
      p.stroke(line, (t) => 11 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) ** 0.7, plain(JUNIPER, m * 0.62, 0, 0.5)); // (the dark of it: needles alone wear away to dots at ten metres)
      for (let i = 0; i < high / 2.6; i++) {
        const t = (i * 2.6) / high;
        const at = line[Math.round(t * 20)]!;
        for (const s of [-1, 1]) {
          const a = s * between(r, 0.4, 1.15);
          const l = between(r, 11, 20) * (1 - 0.4 * t);
          p.stroke([at, [at[0] + Math.sin(a) * l, at[1] + Math.cos(a) * l]], (u) => 1.9 * (1 - u) + 0.5, plain(JUNIPER, m * (s > 0 ? 1.05 : 0.86), 0.2 + 0.3 * t, 0.7 + 0.3 * t));
        }
      }
    }
    for (let k = 0; k < 8; k++) p.disc([between(r, 34, 94), between(r, 40, 170)], 4.1, (out, a) => lit(mixed(BLUE, NIGHT, out), 1 - 0.2 * Math.cos(a + 2)));
  }
  {
    const p = b.pen('juniperside');
    for (let k = 0; k < 60; k++) {
      const x = between(r, 30, 226);
      const s = (x - 128) / 98;
      const high = 112 * (1 - Math.abs(s) ** 2.6 * 0.5) * between(r, 0.5, 1);
      const line = bow([128 + s * 60, -2], [128 + s * 118, high], -s * 0.16, 12);
      for (let i = 2; i < 26; i++) for (const e of [-1, 1]) {
        const at = line[Math.round((i / 26) * 12)]!;
        p.stroke([at, [at[0] + e * between(r, 3, 8) + s * 4, at[1] + between(r, 3, 10)]], () => 1.3, plain(EVER, between(r, 0.66, 1.05), 0.2, 0.35 + 0.6 * (i / 26)));
      }
    }
  }
  rays(b.pen('aster'), r, [32, 32], 30, RAY, 1, EYE);
  rays(b.pen('blue'), r, [32, 32], 30, BLUE, 1, hex('#d8b45c'));
  for (const [cell, of, many] of [['asterside', RAY, 30], ['blueside', BLUE, 24]] as const) {
    // A cloud of them, level on top: each stem parts and parts again until all its heads come to one height.
    const p = b.pen(cell);
    thicket(p, r, 146);
    for (let k = 0; k < 8; k++) {
      const x = 40 + k * 25 + (r() - 0.5) * 20;
      const top: Point = [x + (r() - 0.5) * 30, between(r, 120, 170)];
      const line = bow([128 + (x - 128) * 0.55 + (r() - 0.5) * 24, -2], top, (r() - 0.5) * 0.26, 10);
      p.stroke(line, tapered(1.9, 1.1), plain(EVER, 0.9, 0.1, 0.7));
      for (let q = 2; q < 9; q++) p.petal(line[q]!, (q % 2 ? 1 : -1) * between(r, 0.8, 1.3), between(r, 22, 36), 5, leaf(r() < 0.16 ? DRAB : EVER, between(r, 0.8, 1.08), 0.2, 0.85), 0.1);
      for (let q = 0; q < 5; q++) p.stroke(bow(top, [top[0] + (q - 2) * between(r, 8, 15), between(r, 190, 226)], (q - 2) * -0.06, 5), () => 1.5, plain(EVER, 0.9, 0.2, 0.6));
    }
    for (let k = 0; k < many; k++) {
      const c: Point = [14 + (228 * ((k * 0.618) % 1)), between(r, 176, 236) - 18 * Math.abs(((k * 0.618) % 1) - 0.5)];
      rays(p, r, c, between(r, 9, 14), of, between(r, 0.78, 1.04), r() < 0.5 ? EYE : WINE[1], between(r, 0.45, 0.95));
    }
  }
  { // goldenrod, half of it gone to grey wool
    const p = b.pen('rod');
    thicket(p, r, 128);
    for (let k = 0; k < 8; k++) {
      const x = 36 + k * 26 + (r() - 0.5) * 22;
      const high = between(r, 168, 214);
      const line = bow([128 + (x - 128) * 0.6 + (r() - 0.5) * 20, -2], [x, high], (r() - 0.5) * 0.22, 12);
      p.stroke(line, tapered(1.8, 1), plain(DRAB, 1, 0.3, 0.8));
      for (let q = 2; q < 11; q++) for (const s of [-1, 1]) p.petal(line[q]!, s * between(r, 0.7, 1.4), between(r, 18, 30), 2.8, leaf(r() < 0.5 ? DRAB : EVER, between(r, 0.8, 1.05), 0.2, 0.8), s * 0.2);
      for (let q = 0; q < 6; q++) { // (its plumes lie level, all their flowers on the upper side)
        const s = q % 2 ? 1 : -1;
        const from = line[Math.max(6, 12 - Math.floor(q / 2))]!;
        const l = between(r, 24, 44) * (1 - q * 0.05);
        const own = bow(from, [from[0] + s * l, from[1] + between(r, 8, 20) - q * 2], s * 0.24, 8);
        const grey = r() < 0.45;
        for (let w = 0; w < 26; w++) {
          const at = own[Math.round((w / 26) * 8)]!;
          p.disc([at[0] + (r() - 0.5) * 4, at[1] + r() * 7], between(r, 1.5, 2.8), (out) => lit(mixed(grey ? CREAM : GOLD[2], grey ? DRAB[2] : GOLD[1], 0.2 + 0.6 * out), between(r, 0.86, 1.06)));
        }
      }
    }
  }
  const hipAt = (p: Pen, c: Point, size: number): void => {
    p.disc(c, size, (out, a) => lit(mixed(CORAL, HIP, 0.25 + 0.9 * out), 1.02 + 0.3 * Math.max(0, Math.cos(a - 0.7) - 0.7)), 1.2);
    for (const s of [-0.5, 0, 0.5]) p.stroke([[c[0], c[1] - size], [c[0] + s * size * 1.5, c[1] - size * 2]], () => 0.7, () => lit(DRAB[1], 1));
  };
  { // the sweet brier: small leaves by sevens gone to rust, thorns, hips
    const p = b.pen('cane');
    const line = bow([64, -2], [64, 506], 0.02, 40);
    p.stroke(line, tapered(3.4, 1.2), () => lit(mixed(WINE[0], WOOD, 0.5), 1.1));
    for (let k = 1; k < 19; k++) {
      const at = line[k * 2]!;
      const s = k % 2 ? 1 : -1;
      p.petal(at, -s * 2.1, 7, 1.7, () => lit(WOOD, 1.2));
      if (r() < 0.2) continue;
      const a = s * between(r, 0.7, 1.15);
      const own = bow(at, [at[0] + Math.sin(a) * 52, at[1] + Math.cos(a) * 52], s * -0.12, 8);
      p.stroke(own, () => 0.9, () => lit(WOOD, 1));
      const of = r() < 0.6 ? WINE : r() < 0.6 ? GOLD : EVER;
      for (const [q, e] of [[3, -1], [3, 1], [5, -1], [5, 1], [7, -1], [7, 1], [8, 0]] as const) p.petal(own[q]!, a + e * 1.05, between(r, 15, 20), 5.4, leaf(of, between(r, 0.84, 1.1), 0.25, 0.95, 4), 0, 0.5, 0.5);
    }
    for (let k = 0; k < 9; k++) {
      const at = line[14 + k * 3 - (k % 2)]!;
      const c: Point = [at[0] + (k % 2 ? 1 : -1) * between(r, 9, 24), at[1] + between(r, 6, 16)];
      p.stroke([at, c], () => 0.9, () => WOOD);
      hipAt(p, c, 5.2);
    }
  }
  {
    const p = b.pen('brierside');
    for (let k = 0; k < 17; k++) {
      const s = r() * 2 - 1;
      const peak = between(r, 110, 214);
      const line = Array.from({ length: 13 }, (_, q): Point => [128 + s * (58 + 66 * (q / 12) ** 1.3), -2 + peak * Math.sin(Math.PI * 0.66 * (q / 12)) * 1.06]);
      p.stroke(line, tapered(2, 0.8), () => lit(mixed(WINE[0], WOOD, 0.5), 1));
      for (let q = 3; q <= 12; q++) for (const e of [-1, 1]) if (r() > 0.2) p.petal(line[q]!, e * between(r, 0.3, 1.5), between(r, 11, 19), 5, leaf(r() < 0.55 ? WINE : r() < 0.5 ? GOLD : EVER, 0.68 + 0.4 * (k / 17), 0.2, 0.95, 4), 0, 0.5, 0.5);
      if (k > 5) hipAt(p, [line[9]![0] + (r() - 0.5) * 12, line[9]![1] + between(r, 2, 12)], 4.2);
    }
  }
  { // a bracket from above: rust at its root, paler in rings to a rim the colour of a peeled stick
    const p = b.pen('shelf');
    p.disc([64, 4], 60, (out, a) => {
      const ring = 0.5 + 0.5 * Math.sin(out * 21 + Math.sin(a * 5) * 0.8);
      return lit(mixed(mixed(mixed(WINE[0], RUST, Math.min(1, out * 1.5)), CORAL, 0.25 * ring), PEEL, Math.max(0, out - 0.8) * 4.6), 0.88 + 0.2 * ring);
    }, 1.98);
  }
  { // the five-fingered creeper on the walls and chimneys
    const p = b.pen('creeper');
    for (let k = 0; k < 6; k++) p.stroke(bow([28 + k * 40, -2], [40 + ((k * 89) % 180), 508], (r() - 0.5) * 0.3, 16), tapered(3, 1), () => lit(WOOD, 0.8));
    for (let k = 0; k < 116; k++) {
      const t = k / 116;
      const y = 496 - 496 * t + (r() - 0.5) * 34;
      const edge = 1 - 0.6 * Math.max(0, y / 512 - 0.3) ** 1.3;
      const c: Point = [128 + (r() * 2 - 1) * 100 * edge, y + 6];
      const m = between(r, 0.72, 1.12);
      const size = between(r, 24, 36);
      const of = r() < 0.86 ? WINE : GOLD;
      for (const a of [-1.5, 1.5, -0.78, 0.78, 0]) p.petal(c, Math.PI + a + (r() - 0.5) * 0.2, size * (1 - 0.16 * Math.abs(a)), size * 0.21, leaf(of, m * between(r, 0.9, 1.1), 0.2, 0.9, 5), 0, 0.55, 0.25);
    }
  }
  { // old-man's-beard: grey-green threads that part and part
    const p = b.pen('beard');
    const PALE: Tones = [hex('#5b665a'), hex('#909c86'), hex('#c8cfb8')];
    for (let k = 0; k < 30; k++) {
      let at: Point = [64 + (r() * 2 - 1) * 30, 514];
      const long = between(r, 0.3, 1) * 498;
      let a = (at[0] - 64) * 0.012;
      const line: Point[] = [at];
      for (let q = 0; q < 14; q++) {
        a = a * 0.72 + (r() - 0.5) * 0.5;
        at = [Math.min(122, Math.max(6, at[0] + Math.sin(a) * (long / 14))), at[1] - Math.cos(a) * (long / 14)];
        line.push(at);
        if (q > 1) for (const s of [-1, 1]) p.stroke(bow(at, [at[0] + s * between(r, 8, 22), at[1] - between(r, 4, 28)], s * 0.3, 4), (t) => 1.1 * (1 - t) + 0.45, plain(PALE, between(r, 0.8, 1.08), 0.35, 1), 0.95);
      }
      p.stroke(line, (t) => 1.9 * (1 - t) + 0.6, plain(PALE, 0.74 + 0.34 * (k / 30), 0.1, 0.9));
    }
  }
  b.pen('stalk').stroke([[16, -4], [16, 68]], () => 20, plain(EVER, 1, 0.2, 0.6));
  b.pen('twig').stroke([[16, -4], [16, 260]], () => 20, (t, s) => lit(mixed(BARK, WOOD, 0.55 + 0.3 * Math.sin(t * 46) * Math.sin(s * 5 + t * 9)), 1.12 - 0.42 * Math.abs(s + 0.3)));
  b.mottle();
}

/** Hill grass: it has lain over the one way since the rains of September. */
const hillgrass: Form = {
  variants: [4, 3, 2], bows: true, uneven: 0.13,
  make(b, level, r) {
    if (level === 0) stand(b, r, ['hayA', 'hayB'], 4, 0.68, 1, 0.62, 2);
    else if (level === 1) stand(b, r, ['hayA', 'hayB'], 3, 1.15, 1, 0.5, 2, { flutter: 0 });
    else stand(b, r, ['hayA', 'hayB'], 3, 2.9, 1, 0.5, 1, { flutter: 0, light: [0.58, 1] }, 1.4);
  },
};

/** The copper grass: it stands where the hill grass has lain down. */
const coppergrass: Form = {
  variants: [4, 3, 2], bows: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 0) stand(b, r, ['copper'], 4, 0.6, 1, 0.26, 2);
    else if (level === 1) stand(b, r, ['copper'], 3, 1, 1, 0.24, 1, { flutter: 0 });
    else stand(b, r, ['copper'], 3, 2.4, 1, 0.24, 1, { flutter: 0, light: [0.58, 1] }, 1.3);
  },
};

const moss: Form = {
  variants: [3, 2, 2], uneven: 0.14,
  make(b, level, r) {
    dome(b, r, 'moss', by(level, 2.1, 3.9, 11), by(level, 0.92, 0.92, 1), { heart: [0, 0] }, level < 2);
    if (level === 0) for (let k = 0; k < 3; k++) b.card(plus(v(0, 0.2, 0), bearing(k * 2.1 + r()), between(r, 0.5, 1.2)), k * 2.1, 0.85, 0.1, 1.05, 'mossside', 1, { light: [0.7, 1.08], flex: 0.2 });
  },
};

/** What moss makes of a stone or a stump: a soft mound, and a few ferns that have taken root on it. */
const hummock: Form = {
  variants: [3, 2, 2], uneven: 0.12,
  make(b, level, r) {
    const wide = by(level, 1.15, 1.3, 2.4);
    dome(b, r, 'moss', wide, 0.94, { light: [0.82, 0.82] }, level < 2);
    for (let k = 0; k < by(level, 5, 3, 0); k++) { // (its skirt: the strips alone would show what they are)
      const a = k * 1.257 + r() * 0.4;
      b.card(plus(v(0, -0.08, 0), bearing(a), wide * 0.72), a + Math.PI, 0.72, -0.3, 0.62, 'mossside', 1, { light: [0.5, 1], flex: 0.1, normal: unit(plus(UP, bearing(a), 0.8)) });
    }
    for (let k = 0; k < by(level, 4, 2, 0); k++) {
      const a = r() * 6.28;
      const line = stemLine(a, between(r, 0.3, 0.42), between(r, 0.5, 0.8), 0.5, level === 0 ? 4 : 2, plus(v(0, 0.78, 0), bearing(a), 0.14));
      b.strip(line, () => 0.1, bearing(a + Math.PI / 2), 'evergreen', { light: [0.6, 1.06], flex: 0.5, bough: [0, 0.06], phase: r() });
    }
  },
};

const clubmoss: Form = {
  variants: [3, 2, 1], uneven: 0.1,
  make(b, level, r) {
    for (let k = 0; k < by(level, 4, 3, 2); k++) b.card(plus(v(0, -0.06, 0), bearing(k * 2.4 + r()), k === 0 ? 0 : between(r, 0.4, 1) * by(level, 1, 1.5, 3)), k * 1.2 + r(), between(r, 0.72, 1), 0.06, by(level, 0.62, 0.95, 2.6), 'clubmoss', 1, { light: [0.55, 1.04], flex: 0.3 });
  },
};

/** In leaf with its berries, in leaf without, and after the frost. */
const WHORLS = ['whorl', 'barewhorl', 'barewhorl', 'barewhorl', 'winewhorl', 'winewhorl'] as const;

const bunchberry: Form = {
  variants: [3, 2, 2], uneven: 0.1,
  make(b, level, r) {
    if (level > 0) {
      b.face(v(0, 0.6, 0), v(0.02, 1, 0.03), by(level, 1, 2.9, 7.4), 'whorlmat', { light: [0.94, 0.94], flex: 0.2 }, r() * 3);
      if (level === 1) for (const a of [0, 2.1]) b.face(plus(v(0, 0.8, 0), bearing(a), 1.5), plus(UP, bearing(a), 0.3), 1, 'whorl', { light: [0.9, 1.02], flex: 0.5 }, r() * 3);
      else b.card(v(0, -0.05, 0), r() * 3, 1, 0.2, 4, 'mossside', 1, { light: [0.5, 0.9], flex: 0.1 });
      return;
    }
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4 + r() * 0.5;
      const at = plus(v(0, between(r, 0.5, 1), 0), bearing(a), k === 0 ? 0 : between(r, 0.8, 1.9));
      b.face(at, plus(UP, bearing(a), between(r, 0, 0.42)), between(r, 0.72, 1.06), among(r, WHORLS), { light: [0.9, 1.02], flex: 0.5 }, r() * 3);
    }
  },
};

const litter: Form = {
  variants: [3, 2, 1], uneven: 0.12,
  make(b, level, r) {
    dome(b, r, 'litter', by(level, 3.1, 4, 8.8), 0.52, { light: [1, 1] }, level === 0);
    for (let k = 0; k < by(level, 2, 2, 1); k++) b.card(plus(v(0, -0.1, 0), bearing(k * 2 + r()), between(r, 0.3, 0.8)), k * 1.7 + r(), 0.92, 0.22, by(level, 1.9, 2.5, 5.6), 'litterside', 1, { light: [0.7, 1], flex: 0, flutter: 0.05 });
  },
};

/** One frond that rises, and lies level. */
function lying(b: Sprout, r: Rng, yaw: number, high: number, reach: number, half: number, cell: string, steps: number, o: Make = {}, at = v(0, -0.02, 0), tilt = 0.3): void {
  const line = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    return plus(plus(at, UP, high * (Math.sin((Math.PI / 2) * Math.min(1, t * 1.5)) - 0.16 * Math.max(0, (t - 0.6) / 0.4) ** 1.6)), bearing(yaw), reach * (0.12 * t + 0.88 * t ** 1.55));
  });
  const side = unit(plus(bearing(yaw + Math.PI / 2), UP, (r() - 0.5) * 2 * tilt));
  b.strip(line, () => half, side, cell, { light: [0.44, 1.06], flex: 0.8, bough: [0, 0.11], phase: r(), flutter: 0.1, normal: unit(plus(UP, bearing(yaw), 0.25)), ...o });
}

/** The hay-scented fern: no tuft, but single fronds out of a running root, all of them turned to where the light was. */
const hayfern: Form = {
  variants: [4, 3, 2], bows: true, uneven: 0.13,
  make(b, level, r) {
    if (level === 2) {
      stand(b, r, ['fernbank'], 3, 1.75, 1, 0.24, 1, { light: [0.5, 1.02], flutter: 0 }, 0.9);
      return;
    }
    const n = by(level, 6, 4, 0);
    for (let k = 0; k < n; k++) {
      const at = plus(v(0, -0.03, 0), bearing(k * 2.4), k === 0 ? 0 : between(r, 0.14, 0.42));
      lying(b, r, (r() - 0.5) * 1.5, between(r, 0.66, 1), between(r, 0.5, 0.86), by(level, 0.27, 0.36, 0), 'hayfrond', by(level, 5, 3, 1), {}, at, 0.5);
    }
  },
};

/** The fern that is green under the snow: a dark round, close to the ground. */
const woodfern: Form = {
  variants: [3, 3, 2], uneven: 0.12,
  make(b, level, r) {
    const n = by(level, 9, 7, 5);
    for (let k = 0; k < n; k++) lying(b, r, ((k + r() * 0.5) / n) * Math.PI * 2, between(r, 0.5, 1), between(r, 1, 1.5), by(level, 0.17, 0.22, 0.5), 'evergreen', by(level, 4, 3, 2), {}, v(0, -0.03, 0), 0.35);
  },
};

/** The royal fern, gold now: a few tall stems, and off each, shelf over shelf, its side fronds held level. */
const royal: Form = {
  variants: [3, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    const n = by(level, 5, 5, 4);
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.5) / n) * Math.PI * 2;
      const line = stemLine(yaw, between(r, 0.78, 1), between(r, 0.3, 0.5), 0.04, by(level, 6, 4, 2), v(0, -0.02, 0));
      const phase = r();
      const o: Make = { bough: [0, 0.1], phase, flutter: 0.08 };
      if (level > 0) {
        b.strip(line, () => by(level, 0, 0.25, 0.44), bearing(yaw + Math.PI / 2), 'royal', { light: [0.5, 1.05], ...o });
        continue;
      }
      b.strip(line, tapered(0.011, 0.006), bearing(yaw + Math.PI / 2), 'twig', { light: [0.6, 1], ...o });
      b.strip(line.slice(-3), () => 0.07, bearing(yaw + Math.PI / 2), 'royal', { v: [0.72, 1], u: [0.3, 0.7], ...o });
      for (let q = 0; q < 5; q++) for (const s of [-1, 1]) {
        const at = line[Math.min(5, 2 + Math.round(q * 0.72))]!;
        const from = plus(at, UP, (q % 2) * 0.05);
        const turn = yaw + s * between(r, 1, 1.45);
        const reach = between(r, 0.22, 0.32) * (1 - 0.09 * q);
        b.strip([from, plus(plus(from, bearing(turn), reach * 0.55), UP, 0.035), plus(plus(from, bearing(turn), reach), UP, 0.01)], () => 0.085, unit(plus(bearing(turn + 1.57), UP, (r() - 0.5) * 0.5)), 'pinna', { light: [0.72 + 0.06 * q, 1.06], normal: UP, bough: [0.06, 0.14], phase, flutter: 0.12 });
      }
    }
  },
};

/** The hobblebush: it trips who walks here. Canes that go up and then out, and its plates of leaves in pairs along them, in shelves: what is under a shelf is in its shade. */
const hobblebush: Form = {
  variants: [3, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level > 0) stand(b, r, ['hobbleside'], 3, 0.72, 1, 0.1, 1, { light: [0.5, 1], flutter: 0 }, 0.3);
    if (level === 2) return;
    const n = by(level, 9, 4, 0);
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.6) / n) * Math.PI * 2;
      const high = 0.4 + 0.58 * (((k * 0.618) % 1) * 0.8 + 0.2 * r());
      const reach = between(r, 0.42, 0.66);
      const steps = by(level, 6, 4, 0);
      const line = Array.from({ length: steps + 1 }, (_, q) => plus(v(0, high * Math.sin((Math.PI / 2) * Math.min(1, (q / steps) * 1.3)) - 0.02, 0), bearing(yaw), reach * (q / steps) ** 1.25));
      const phase = r();
      for (const side of [bearing(yaw + Math.PI / 2), UP]) b.strip(line, tapered(0.014, 0.008), side, 'twig', { light: [0.5, 0.9], bough: [0, 0.1], phase });
      const pairs = by(level, 7, 3, 0);
      const shade = 0.64 + 0.4 * high;
      for (let q = 0; q < pairs; q++) for (const s of [-1, 1]) {
        const along0 = steps * (0.36 + (0.64 * (q + 1)) / pairs);
        const [from, next] = [line[Math.floor(along0)]!, line[Math.min(steps, Math.floor(along0) + 1)]!];
        const at = plus(from, plus(next, from, -1), along0 % 1);
        const turn = yaw + s * (q === pairs - 1 ? 0.62 : between(r, 1, 1.5));
        const size = by(level, 0.046, 0.1, 0) * between(r, 0.82, 1.3);
        const c = plus(at, bearing(turn), size * 1.05);
        const wide = unit(plus(bearing(turn + 1.57), UP, (r() - 0.5) * 0.9));
        const own = cross(bearing(turn), wide);
        const normal = unit(plus(plus(UP, bearing(turn), 0.25), own, own.y < 0 ? -1.1 : 1.1)); // (half of it the leaf's own, or the moon lies alike on them all, as on cut card)
        b.strip([at, plus(c, UP, size * 0.18), plus(plus(at, bearing(turn), size * 2.1), UP, -size * between(r, 0.1, 0.9))], () => size, wide, 'round', { light: [0.6 * shade, 1.02 * shade], normal, bough: [0.1, 0.14], phase, flutter: 0.16 });
      }
    }
  },
};

/** The boughs of a small tree of this wood: in shelves up its stem, each hung a little, shorter to the top. */
function shelves(b: Sprout, r: Rng, rows: number, many: number, foot: number, wide: number, cell: string, half: number, steps: number, hang: number, o: Make = {}): void {
  let turn = r() * 6;
  for (let i = 0; i < rows; i++) {
    const t = i / rows;
    const y = foot + (0.97 - foot) * t;
    for (let k = 0; k < many; k++) {
      turn += 2.399;
      const reach = (wide * (1 - t) ** 0.75 + 0.06) * between(r, 0.72, 1.06);
      const at = v(0, y + (r() - 0.5) * 0.04, 0);
      const line = Array.from({ length: steps + 1 }, (_, q) => plus(plus(at, bearing(turn), reach * (q / steps)), UP, reach * (0.16 * (q / steps) - hang * (q / steps) ** 2)));
      const side = unit(plus(bearing(turn + Math.PI / 2), UP, (k % 2 ? 1 : -1) * between(r, 0.15, 0.5)));
      b.strip(line, () => half * (0.5 + 0.5 * (1 - t)), side, cell, { light: [0.5, 1.02 + 0.06 * t], normal: unit(plus(UP, bearing(turn), 0.35)), flex: 0.5, bough: [0, 0.18], phase: r(), flutter: 0.06, ...o });
    }
  }
}

const hemlock: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.77]) b.card(v(0, -0.02, 0), turn, 1, 0, 0.27, 'hemlock', 1, { light: [0.6, 1.02], flex: 0.5 });
      return;
    }
    const stem = [0, 0.35, 0.7, 0.94, 1].map((t, k) => plus(v(0, t - 0.02 - (k === 4 ? 0.02 : 0), 0), bearing(0.5), k === 4 ? 0.05 : 0));
    b.tube(stem, tapered(0.012, 0.003), 3, 'twig', { light: [0.6, 0.9], flex: 0.5 });
    shelves(b, r, by(level, 9, 7, 0), by(level, 4, 3, 0), 0.1, 0.34, 'spray', by(level, 0.14, 0.17, 0), by(level, 3, 2, 1), 0.52);
    if (level === 1) b.card(v(0, 0, 0), r() * 3, 1, 0, 0.2, 'hemlock', 1, { light: [0.45, 0.8], flex: 0.5 });
  },
};

const beech: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.5, 2.07]) b.card(v(0, -0.02, 0), turn, 1, 0, 0.27, 'beech', 1, { light: [0.6, 1.02], flex: 0.5 });
      return;
    }
    b.tube(stemLine(0.3, 0.97, 0.05, 0, 4, v(0, -0.02, 0)), tapered(0.011, 0.003), 3, 'twig', { light: [0.9, 1.2], flex: 0.6 });
    shelves(b, r, by(level, 7, 6, 0), by(level, 3, 2, 0), 0.2, 0.33, 'papery', by(level, 0.15, 0.19, 0), by(level, 3, 2, 1), 0.3, { flutter: 0.34 });
    if (level === 1) b.card(v(0, 0, 0), r() * 3, 1, 0, 0.24, 'beech', 1, { light: [0.55, 0.95], flex: 0.5 });
  },
};

/** Three young birches from one foot, leaning out of each other's light, a few coins of gold left on them. */
const birches: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.05,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.1, 1.67]) b.card(v(0, -0.02, 0), turn, 1, 0, 0.25, 'birch', 1, { light: [0.82, 1.04], flex: 0.5 });
      return;
    }
    for (let k = 0; k < 3; k++) {
      const yaw = k * 2.1 + r() * 0.5;
      const high = k === 0 ? 1 : between(r, 0.74, 0.92);
      const reach = k === 0 ? 0.05 : between(r, 0.16, 0.26);
      const line = Array.from({ length: by(level, 7, 5, 0) }, (_, q, n = by(level, 7, 5, 0)) => plus(v(0, high * (q / (n - 1)) - 0.02, 0), bearing(yaw), 0.014 + reach * (q / (n - 1)) ** 1.3));
      b.tube(line, by(level, tapered(0.0115, 0.0045), tapered(0.016, 0.009), tapered(0.016, 0.009)), by(level, 5, 3, 3), 'white', { light: [0.84, 1.04], flex: 0.42, v: [0, 1] });
      for (let q = 0; q < by(level, 7, 4, 0); q++) {
        const at = line[Math.min(line.length - 1, Math.round(between(r, 0.5, 1) * (line.length - 1)))]!;
        const a = q * 2.4 + yaw;
        const size = between(r, 0.1, 0.15) * by(level, 1, 1.4, 1);
        b.strip([at, plus(plus(at, bearing(a), size), UP, size * 1.1), plus(plus(at, bearing(a), size * 1.9), UP, size * 1.2)], () => size * 0.9, unit(plus(bearing(a + 1.57), UP, (r() - 0.5) * 0.8)), 'goldtwig', { light: [0.9, 1.06], flex: 0.5, bough: [0, 0.24], phase: r(), flutter: 0.5 });
      }
    }
  },
};

/** The juniper of an old pasture: one plant as broad as a cart, flat on top, as dark as a hole but for its tips. */
const juniper: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.05, 2.1]) b.card(v(0, -0.06, 0), turn, 1, 0.1, 1.5, 'juniperside', 1, { light: [0.6, 1.06], flex: 0.3 });
      return;
    }
    for (let k = 0; k < by(level, 3, 2, 0); k++) b.card(v(0, -0.08, 0), k * 1.05 + r() * 0.3, 0.82, 0.06, 1.2, 'juniperside', 1, { light: [0.4, 0.8], flex: 0.3 }); // (what one sees between its sprays: more of it)
    const n = by(level, 30, 15, 0);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const yaw = k * 2.399;
      const size = by(level, 0.74, 0.94, 0) * between(r, 0.8, 1.16);
      const at = plus(v(0, 0.3 * (1 - t) - 0.06, 0), bearing(yaw), Math.sqrt(t) * 0.84);
      const up = between(r, 0.74, 1) * (1 - 0.36 * t);
      b.strip([at, plus(plus(at, bearing(yaw), size * 0.34), UP, size * up * 0.56), plus(plus(at, bearing(yaw), size * 0.86), UP, size * up * 0.74)], () => size * 0.42, unit(plus(bearing(yaw + 1.57), UP, (r() - 0.5) * 0.7)), 'awls', { light: [0.52, 1.14], flex: 0.35, bough: [0, 0.07], phase: r(), normal: unit(plus(UP, bearing(yaw), 0.5)) });
    }
  },
};

const clouds = (side: string, head: string, share: number): Form => ({
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    if (level === 2) {
      stand(b, r, [side], 3, 1, 1, 0.1, 1, { light: [0.5, 1.02], flutter: 0 }, 0.9);
      return;
    }
    stand(b, r, [side], by(level, 3, 3, 0), by(level, 0.48, 0.6, 0), 1, 0.16, 2, { light: [0.45, 1.04] }, 0.3);
    if (level === 0) for (let k = 0; k < share; k++) { // a head here and there on its own stalk, turned a little outward: seen from its edge it is a white dash in the air
      const a = k * 2.399 + r();
      const out = Math.sqrt((k + 0.4) / share) * 0.42;
      const at = plus(v(0, between(r, 0.8, 0.94), 0), bearing(a), out);
      const o: Make = { bough: [0.02, 0.07], phase: r(), flex: 1.1 };
      b.strip([plus(v(0, 0.46, 0), bearing(a), out * 0.6), plus(v(0, 0.66, 0), bearing(a), out * 0.84), plus(at, UP, -0.01)], () => 0.011, bearing(a + 1.57), 'stalk', { light: [0.5, 0.8], ...o });
      b.face(at, plus(UP, bearing(a), between(r, 0.7, 1.15)), between(r, 0.044, 0.06), head, { heart: [0.08, 0.08], light: [0.9, 0.9], ...o, bough: [0.07, 0.07] }, r() * 3);
    }
  },
});

const goldenrod: Form = {
  variants: [4, 3, 2], bows: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    stand(b, r, ['rod'], by(level, 4, 3, 3), by(level, 0.38, 0.5, 0.95), 1, 0.2, by(level, 3, 2, 1), { light: [0.44, 1.04] }, by(level, 0.3, 0.4, 0.8));
  },
};

/** The "fragrant brier" of the precipices. */
const brier: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      stand(b, r, ['brierside'], 3, 0.95, 1, 0.1, 1, { light: [0.5, 1], flutter: 0 }, 0.4);
      return;
    }
    const n = by(level, 8, 5, 0);
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.7) / n) * Math.PI * 2;
      const line = stemLine(yaw, between(r, 0.5, 1), between(r, 0.6, 1.05), 0.55, by(level, 6, 4, 0), v(0, -0.02, 0));
      const phase = r();
      b.strip(line, (t) => by(level, 0.15, 0.2, 0) * (1.05 - 0.3 * t), unit(plus(bearing(yaw + Math.PI / 2), UP, 0.2)), 'cane', { light: [0.45, 1.04], bough: [0, 0.12], phase, flutter: 0.12 });
      b.strip(line, (t) => by(level, 0.12, 0.16, 0) * (1.05 - 0.3 * t), UP, 'cane', { light: [0.4, 0.9], bough: [0, 0.12], phase });
    }
  },
};

/** The tussock sedge: where it stands the ground is water under the moss. */
const tussock: Form = {
  variants: [3, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const n = by(level, 5, 3, 2);
    const from = r() * 3;
    for (let k = 0; k < n; k++) b.card(v(0, -0.04, 0), from + (k * Math.PI) / n, between(r, 0.84, 1), 0, by(level, 0.74, 0.84, 1.5), 'tussock', 2, { light: [0.4, 1.06], flutter: 0.12, bough: [0, 0.06], phase: r() }, 0);
    if (level === 0) for (let k = 0; k < 7; k++) { // (and some toward whoever stands over it)
      const yaw = k * 0.9 + r();
      b.strip(stemLine(yaw, between(r, 0.66, 0.9), between(r, 0.5, 0.74), 0.5, 4, v(0, -0.02, 0)), (t) => 0.2 * (1 - 0.5 * t), bearing(yaw + Math.PI / 2), 'hayA', { light: [0.42, 1.06], flutter: 0.14, bough: [0, 0.08], phase: r() });
    }
  },
};

/** A shelf of fungus: a half-round that stands out level from what it grows on, and hangs a little at its rim. */
function shelf(b: Sprout, at: V3, out: V3, size: number, k: number): void {
  const level = unit({ x: out.x, y: 0, z: out.z });
  const side = unit(cross(UP, level));
  const back = plus(at, level, -size * 0.25);
  const o: Make = { flex: 0, normal: unit(plus(UP, level, 0.45)), light: [0.8 * k, 1.06 * k] };
  b.strip([back, plus(plus(back, level, size * 0.75), UP, size * 0.1), plus(plus(back, level, size * 1.3), UP, -size * 0.06)], () => size, side, 'shelf', o);
  b.strip([plus(plus(back, level, size * 0.5), UP, -size * 0.34), plus(plus(back, level, size * 1.24), UP, -size * 0.04)], (t) => size * (0.5 + 0.38 * t), side, 'shelf', { ...o, v: [0.55, 0.96], light: [0.42 * k, 0.72 * k], normal: level });
}

const mossed = draped({ cell: 'creeper', half: [0.3, 0.2], sprays: 3, out: 0.17, part: { u: [0.3, 0.6], v: [0.1, 0.24] } });
/** The moss that goes up a trunk, a stone, an old wall from the wet side, and the brackets that come out of it. */
const sleeve: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape(b, line, out, r) {
    const n = line.length - 1;
    const across = (k: number): V3 => unit(cross(UP, { x: out[k]!.x, y: 0, z: out[k]!.z }));
    const most = 0.2 + 0.1 * r();
    for (let k = 0; k < n; k++) { // (a pad to each stretch of it, each over the next below: it is moss and not a ribbon)
      const t = k / n;
      const half = most * (1 - 0.6 * t) * (0.8 + 0.5 * r());
      const mid = plus(plus({ x: (line[k]!.x + line[k + 1]!.x) / 2, y: (line[k]!.y + line[k + 1]!.y) / 2, z: (line[k]!.z + line[k + 1]!.z) / 2 }, out[k]!, 0.02), across(k), (r() - 0.5) * 0.12);
      const long = 0.22 + 0.06 * r();
      b.strip([plus(plus(mid, UP, -long), out[k]!, 0.005), plus(mid, out[k]!, 0.045), plus(plus(mid, UP, long), out[k]!, 0.002)], () => half, across(k), 'moss', { flex: 0, normal: unit(plus(out[k]!, UP, 0.7)), light: [0.66, 0.98] });
      if (r() < 0.55) b.card(plus(mid, out[k]!, 0.01), Math.atan2(out[k]!.x, out[k]!.z), 0.12, 0.07, half * 0.9, 'mossside', 1, { flex: 0, light: [0.7, 1.04], normal: unit(plus(out[k]!, UP, 0.8)) });
    }
    if (r() > 0.34 || n < 2) return;
    const many = 2 + Math.floor(r() * 4);
    const from = 1 + Math.floor(r() * (n - 1));
    for (let k = 0; k < many; k++) {
      const i = Math.min(n, from);
      const up = k * (0.085 + 0.03 * r());
      shelf(b, plus(plus(plus(line[i]!, UP, up), across(i), (r() - 0.5) * 0.14), out[i]!, 0.01), out[i]!, (0.1 - 0.012 * k) * (0.8 + 0.5 * r()), 0.9 + 0.16 * r());
    }
  },
};
const creeper: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    mossed(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: mossed,
};

/** Old-man's-beard, from its bough (nought) down a unit. */
const beard: Form = {
  variants: [3, 3, 3],
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.3, 1.85]) b.strip([0, 0.35, 0.68, 1].map((t) => v(0, -1 + t, 0)), (t) => 0.13 + 0.07 * t, bearing(turn + r() * 0.3), 'beard', { normal: unit(v(0.2, 1, 0.3)), light: [1.04, 0.8], bough: [0.45, 0], phase, flutter: 0.1, flex: 0.9 });
  },
};

export const VERMONT_FORMS: Family = {
  region: 'vermont',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.96, 0.98], [1.08, 1.02, 0.94]],
  forms: {
    hillgrass, coppergrass, moss, hummock, clubmoss, bunchberry, litter, hayfern, woodfern, royal, hobblebush, hemlock, beech, birches, juniper,
    asters: clouds('asterside', 'aster', 6), blueasters: clouds('blueside', 'blue', 6), goldenrod, brier, tussock, sleeve, creeper, beard,
  },
};
