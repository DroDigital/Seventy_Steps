/**
 * What grows over Pnakotus, and what of its gardens is left in stone (2027-01-02; docs/FLORA.md, "Pnakotus's planting plan"): one family, in which every living plant of the Great Sandy Desert stands as one of
 * the Great Race's garden did. Three strokes: the needle (spinifex, the grass-tree's crown, the thorn), the joint (the calamite in stone, the desert oak's tresses, a vine without a leaf), the ring (the hummock
 * that dies from its middle, the flower of paper, a trunk cut through). No living thing here has a leaf one could lay a finger on; the one broad leaf is a print. Straw, silver, bone over red sand, black where
 * fire has been. Each one unit high. Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, pointed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { cells, cloud, clouds, painted, ramp } from '../grain';
import { bearing, plus, rolled, unit, v, type Make, type Sprout } from '../sprout';
import { turned, type Ring } from '../turned';
import { between, UP } from './handy';

const [DARK, NEEDLE, STRAW] = [hex('#2a2417'), hex('#74724a'), hex('#d0c38f')];
const [EARTH, HAY, FLAX] = [hex('#4f3a22'), hex('#a88c55'), hex('#dfca92')];
const [SHADE, SILVER, FROST] = [hex('#2f322e'), hex('#818a7f'), hex('#d0d6ca')];
const [BONE, CREAM] = [hex('#d8c9ac'), hex('#f6eedb')];
const [CHAR, SOOT, ASH] = [hex('#16110f'), hex('#33281f'), hex('#7d6e5e')];
const [CLAY, STONE, PALE] = [hex('#57381f'), hex('#a58157'), hex('#dfbb84')];
const [VARNISH, RUST] = [hex('#40251c'), hex('#8e4b2b')];
const [BLOOD, RED] = [hex('#5c1410'), hex('#a63a28')]; // (2027-01-02: as dusty as all else here. It was the red of a wound, and a lamp made it the brightest thing in the land)
const CLAY_PALE = hex('#c98a66');
const [PITH, WAN, WHITE] = [hex('#6f6650'), hex('#beb594'), hex('#f2ecd8')];

const TURN = Math.PI * 2;

/** The grass-tree's: greyer and greener than what grows at its foot. */
const [REED, REEDTIP] = [hex('#6f6e50'), hex('#b9b28a')];

const SIZES = {
  needles: [256, 256], mat: [256, 256], hummock: [256, 128], hummocks: [512, 128], straw: [256, 256], saltspray: [256, 256], saltbush: [256, 256], paper: [256, 256], papers: [256, 256], head: [128, 128],
  char: [128, 256], skirt: [128, 256], rush: [64, 256], burst: [256, 256], spear: [64, 256], grasstrees: [128, 256], tress: [128, 256], poles: [128, 256], bough: [64, 256], twigs: [256, 256], mulga: [256, 256],
  stem: [256, 256], cut: [128, 128], print: [256, 256], shale: [128, 128], varnished: [128, 128], gibbers: [256, 256], wire: [256, 256], pea: [128, 128], runner: [256, 256], frond: [128, 256], fronds: [256, 256],
  strings: [128, 256],
} as const;
const SHEET = layOut(SIZES);

/** Three colours from the foot to the tip, one side of it in its own shade. */
const spine = (a: RGB, b: RGB, c: RGB, k: number): Paint => (t, s) => lit(t < 0.5 ? mixed(a, b, t * 2) : mixed(b, c, t * 2 - 1), k * (s > 0 ? 1.1 : 0.84));

/** Needles out of one foot, stiff and straight, each its own way; those behind first, and darker. */
function spines(p: Pen, r: Rng, many: number, foot: number, open: number, long: readonly [number, number], wide: number, colours: readonly [RGB, RGB, RGB], flat = 1): void {
  for (let k = 0; k < many; k++) {
    const front = k / many;
    const way = open * (r() * 2 - 1) * (0.25 + 0.75 * r() ** 0.5);
    const high = p.h * between(r, long[0], long[1]) * (1 - 0.1 * Math.abs(way));
    const at: Point = [p.w / 2 + foot * (r() * 2 - 1), -2];
    const to: Point = [at[0] + Math.sin(way) * high * flat, at[1] + Math.cos(way) * high];
    const dead = r() < 0.18;
    p.stroke(bow(at, to, between(r, -0.035, 0.035), 5), tapered(wide, wide * 0.42), spine(colours[0], dead ? mixed(colours[1], ASH, 0.5) : colours[1], dead ? BONE : colours[2], (0.52 + 0.54 * front) * between(r, 0.86, 1.1)));
  }
}

/** A hummock from the side: a dome of needles that all come out of one heart. */
function hummockAt(p: Pen, r: Rng, x: number, half: number, high: number, many: number, k: number): void {
  for (let i = 0; i < many; i++) {
    const front = i / many;
    const way = (r() * 2 - 1) * 1.45;
    const reach = between(r, 0.72, 1.04);
    const foot: Point = [x + Math.sin(way) * half * 0.16, 2 + 6 * r()];
    const to: Point = [x + Math.sin(way) * half * reach, Math.max(3, Math.cos(way * 0.86) * high * reach)];
    p.stroke([foot, to], tapered(1.5, 0.8), spine(DARK, NEEDLE, STRAW, k * (0.44 + 0.62 * front) * between(r, 0.84, 1.12)));
  }
}

/** A round grey bush that the salt has closed up: twigs every way, and on each of them small mealy leaves, the young ones all but white. */
function saltOn(p: Pen, r: Rng, many: number, foot: number, high: number): void {
  for (let k = 0; k < many; k++) {
    const k0 = 0.46 + 0.62 * (k / many);
    const side = r() * 2 - 1;
    const from: Point = [p.w / 2 + side * foot, between(r, -2, foot) * (1 - side * side) * (foot > 40 ? 1 : 0.1)];
    const way = side * 0.9 + between(r, -0.35, 0.35);
    const long = high * between(r, 0.62, 1) * (1 - 0.3 * side * side) - from[1];
    const to: Point = [Math.max(10, Math.min(p.w - 10, from[0] + Math.sin(way) * long * 0.62)), from[1] + Math.cos(way * 0.7) * long * 0.95];
    const line = bow(from, to, between(r, -0.14, 0.14), 8);
    p.stroke(line, tapered(2, 0.9), () => lit(ASH, k0 * 0.84));
    const n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 6.5);
    for (let q = 2; q <= n; q++) {
      const f = (q / n) * (line.length - 1);
      const i = Math.min(line.length - 2, Math.floor(f));
      const at: Point = [line[i]![0] + (line[i + 1]![0] - line[i]![0]) * (f - i), line[i]![1] + (line[i + 1]![1] - line[i]![1]) * (f - i)];
      const s = r() < 0.5 ? 1 : -1;
      const young = 0.6 * (q / n) ** 2 * between(r, 0.5, 1.3);
      p.petal(at, way * 0.5 + s * between(r, 0.3, 1.7), between(r, 8, 17) * (1.15 - 0.4 * (q / n)), between(r, 3.4, 6), (t, e) => lit(mixed(mixed(SHADE, SILVER, 0.3 + 0.7 * t), FROST, young * (0.5 + t * 0.7)), k0 * (e * s > 0 ? 1.08 : 0.82)), 0, 0.5, 0.5);
    }
  }
}

/** One head of the paper flower seen from the front: bracts of straw-paper in three rows, and a boss. `age`: how far it has gone back to straw (they stand for years, and no two are of one year). */
function headOn(p: Pen, r: Rng, at: Point, big: number, k: number, flat = 1, age = 0): void {
  const turn = r() * 6;
  const [foot, tip] = [mixed(mixed(HAY, BONE, 0.5), EARTH, age * 0.4), mixed(mixed(BONE, CREAM, 0.68), HAY, age * 0.7)];
  for (const [n, long, tone] of [[13, 1, 0.84], [11, 0.78, 0.97], [8, 0.52, 1.07]] as const) for (let q = 0; q < n; q++) {
    const w = turn + n + ((q + 0.3 * r()) / n) * TURN;
    const out = big * long * between(r, 0.86, 1.06);
    const to: Point = [at[0] + Math.sin(w) * out, at[1] + Math.cos(w) * out * flat];
    p.stroke([at, to], pointed(big * 0.17, 0.62, 0.5), (t, s) => lit(mixed(foot, tip, ramp(0.15, 0.8, t)), k * tone * (1.04 - 0.16 * Math.abs(s))));
  }
  p.disc(at, big * 0.27, (out, w) => lit(mixed(hex('#c79a4a'), hex('#74502a'), out * 0.9), k * (0.94 + 0.16 * Math.sin(w * 9))), flat);
}

/** A bough that parts and parts again, its last twigs bare: what the drought has left of a mulga. */
function bare(p: Pen, r: Rng, from: Point, way: number, long: number, half: number, left: number, k: number): void {
  const to: Point = [from[0] + Math.sin(way) * long, from[1] + Math.cos(way) * long];
  p.stroke(bow(from, to, between(r, -0.1, 0.1), 5), tapered(half, half * 0.66), (t, s) => lit(mixed(mixed(SOOT, ASH, 0.6), FROST, 0.3 + 0.36 * (1 - left / 6) + 0.14 * t), k * (1 - 0.34 * s)));
  if (left <= 0) return;
  for (const s of r() < 0.3 ? [1, -1, 0.1] : [1, -1]) bare(p, r, to, way * 0.9 + s * between(r, 0.2, 0.52), long * between(r, 0.6, 0.88), Math.max(0.8, half * 0.64), left - 1, k);
}

/** Threads that hang, in joints as a horsetail's are, each parted from the next by a dark ring. The cell's foot is where they hang from. */
function tressOn(p: Pen, r: Rng, many: number, k0: number): void {
  for (let k = 0; k < many; k++) {
    const side = (r() * 2 - 1);
    const long = p.h * between(r, 0.5, 0.98) * (1 - 0.3 * Math.abs(side));
    const line = bow([p.w / 2 + side * p.w * 0.14, -3], [p.w / 2 + side * p.w * 0.44, long], side * between(r, 0.05, 0.14), 9);
    const [step, off] = [between(r, 9, 13), r()];
    const tone = between(r, 0.8, 1.14) * (0.62 + 0.46 * (k / many)) * k0;
    p.stroke(line, (t) => 1.75 * (1 - 0.45 * t), (t, s) => lit(mixed(mixed(hex('#3a3a2b'), hex('#7c7a5a'), 0.3 + 0.7 * t), hex('#b7b08a'), ramp(0.62, 1, t)), tone * (s > 0 ? 1.1 : 0.84) * (((t * long) / step + off) % 1 < 0.16 ? 0.5 : 1)));
  }
}

/** The side of a calamite: ribs that run from ring to ring and change places at each. `x`, `y` in shares of the cell. */
function stemAt(x: number, y: number, salt: number): RGB {
  const at = y * 2.6 + 0.02 * Math.sin(x * TURN);
  const [n, f] = [Math.floor(at), at % 1];
  const rib = Math.abs(Math.sin((x * 17 + (n % 2) * 0.5) * Math.PI));
  const ring = ramp(0.1, 0, Math.min(f, 1 - f));
  const worn = clouds(x * 256 + 90, y * 256 + 90, 26, salt);
  return lit(mixed(mixed(CLAY, STONE, 0.3 + 0.7 * rib), PALE, 0.5 * ring + 0.5 * ramp(0.55, 0.85, worn)), (0.62 + 0.42 * rib ** 0.6) * (1 - 0.42 * ramp(0.05, 0, Math.abs(f - 0.12))) * (0.84 + 0.3 * cloud(x * 256 + 40, y * 256 + 40, 4, salt + 3)));
}

/** A frond of the old garden, its leaflets in pairs. `bite`: how many of them are gone. */
function frondOn(p: Pen, r: Rng, line: readonly Point[], wide: number, colours: readonly [RGB, RGB, RGB], k: number, bite: number, lean = 1.12): void {
  const long = Math.hypot(line[line.length - 1]![0] - line[0]![0], line[line.length - 1]![1] - line[0]![1]);
  const many = Math.round(long / 6);
  for (let q = many; q >= 1; q--) for (const s of [-1, 1]) {
    if (r() < bite) continue;
    const t = q / (many + 1);
    const f = t * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(f));
    const [a, b] = [line[i]!, line[i + 1]!];
    const at: Point = [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)];
    const way = Math.atan2(b[0] - a[0], b[1] - a[1]) + s * lean * (1 - 0.35 * t);
    p.petal(at, way, wide * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.82)) ** 0.7 * between(r, 0.9, 1.06), 2.5, (u, e) => lit(u < 0.5 ? mixed(colours[0], colours[1], u * 2) : mixed(colours[1], colours[2], u * 2 - 1), k * (s > 0 ? 1.05 : 0.86) * (1 - 0.16 * e)), s * -0.14, 0.3, 0.8);
  }
  p.stroke(line, tapered(2.6, 0.9), (_, s) => lit(mixed(colours[1], colours[2], 0.5), k * (1 - 0.24 * s)));
}

function paint(b: Brush): void {
  const r = createRng(90417);
  b.wither = EARTH;
  spines(b.pen('needles'), r, 170, 30, 1.0, [0.5, 0.98], 1.7, [DARK, NEEDLE, STRAW]);
  const mat = b.pen('mat'); // from above: a round the middle of which one does not see into
  mat.disc([128, 128], 92, (out, w) => lit(mixed(DARK, NEEDLE, 0.2 + 0.3 * out), 0.7 + 0.3 * cloud(Math.cos(w) * 20 + 30, out * 20, 4, 3)));
  for (let k = 0; k < 520; k++) {
    const [w, from] = [r() * TURN, 86 * Math.sqrt(r())];
    const long = between(r, 26, 46);
    const way = w + between(r, -0.42, 0.42);
    const at: Point = [128 + Math.sin(w) * from, 128 + Math.cos(w) * from];
    mat.stroke([at, [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long]], tapered(1.5, 0.7), spine(mixed(DARK, NEEDLE, 0.45), r() < 0.2 ? ASH : NEEDLE, STRAW, between(r, 0.8, 1.16)));
  }
  hummockAt(b.pen('hummock'), r, 128, 124, 122, 300, 1);
  const row = b.pen('hummocks');
  for (const [x, half, high, k] of [[196, 70, 92, 0.7], [338, 74, 104, 0.74], [70, 66, 100, 0.92], [440, 68, 86, 0.9], [262, 82, 118, 1.02]] as const) hummockAt(row, r, x, half, high, 120, k);
  const straw = b.pen('straw');
  for (let k = 0; k < 74; k++) { // a bleached tuft, each stalk with its bent awns
    const front = k / 74;
    const side = (r() * 2 - 1) * (0.3 + 0.7 * r());
    const head = r() < 0.5;
    const line = bow([128 + side * 15, -2], [128 + side * 104 + between(r, -10, 10), 256 * between(r, 0.46, 0.93) * (1 - 0.14 * Math.abs(side))], -side * between(r, 0.05, 0.2), 9);
    straw.stroke(line, head ? tapered(1.2, 0.8) : pointed(2, 0.2, 0.7), spine(EARTH, HAY, FLAX, 0.58 + 0.5 * front));
    if (head) {
      const tip = line[line.length - 1]!;
      for (let q = 0; q < 7; q++) straw.stroke([[tip[0], tip[1] - q * 4], [tip[0] + between(r, -11, 11), tip[1] - q * 4 + between(r, 7, 20)]], tapered(1, 0.6), () => lit(mixed(HAY, FLAX, 0.5 + 0.6 * r()), 0.7 + 0.42 * front));
    }
  }
  saltOn(b.pen('saltspray'), r, 15, 20, 246);
  saltOn(b.pen('saltbush'), r, 46, 70, 248);
  const paper = b.pen('paper');
  for (let k = 0; k < 26; k++) {
    const k0 = 0.62 + 0.44 * (k / 26);
    const x = 10 + ((k * 73) % 236);
    const top: Point = [x + between(r, -12, 12), between(r, 96, 238) * (k < 13 ? 1 : 0.84)];
    paper.stroke(bow([x, -2], top, between(r, -0.06, 0.06), 7), tapered(1.7, 1.2), (t) => lit(mixed(EARTH, SILVER, 0.35 + 0.4 * t), k0));
    for (let q = 0; q < 5; q++) paper.petal([x, top[1] * (0.05 + 0.1 * q)], (q % 2 ? 1 : -1) * between(r, 0.3, 0.8), between(r, 22, 34), 1.9, (t) => lit(mixed(SHADE, SILVER, 0.4 + 0.5 * t), k0));
    headOn(paper, r, top, between(r, 12, 18), k0 + 0.02, between(r, 0.42, 0.66), r() ** 2);
  }
  const papers = b.pen('papers'); // the same from above: heads over heads, and the dark of their stalks between
  for (let k = 0; k < 200; k++) papers.petal([between(r, 20, 236), between(r, 20, 236)], r() * 6, between(r, 14, 26), 2, (t) => lit(mixed(DARK, SILVER, 0.2 + 0.4 * t), 0.8));
  for (let k = 0; k < 70; k++) {
    const [w, d] = [k * 2.399, 112 * Math.sqrt((k + 0.5) / 70)];
    headOn(papers, r, [128 + Math.sin(w) * d + between(r, -5, 5), 128 + Math.cos(w) * d + between(r, -5, 5)], between(r, 9, 17), between(r, 0.78, 1.1), between(r, 0.78, 1), r() ** 2);
  }
  headOn(b.pen('head'), r, [64, 64], 60, 1.02);
  painted(b, 'char', (x, y) => { // the feet of all its old leaves, course upon course, as the fire left them
    const [row_, col] = [y / 13, x / 16];
    const [fx, fy] = [((col + (Math.floor(row_) % 2) * 0.5) % 1) - 0.5, row_ % 1];
    const scale = ramp(0.52, 0.3, Math.hypot(fx * 1.05, (fy - 0.45) * 0.9));
    return [lit(mixed(CHAR, mixed(SOOT, ASH, 0.55 * cloud(x, y, 30, 5)), 0.16 + 0.84 * scale), (0.72 + 0.5 * fy * scale) * (0.84 + 0.3 * cloud(x, y, 4, 7))), 1];
  });
  const skirt = b.pen('skirt');
  for (let k = 0; k < 80; k++) {
    const [x, k0] = [r() * 128, 0.52 + 0.55 * (k / 80)];
    skirt.stroke(bow([x, -3], [x + between(r, -16, 16), 256 * between(r, 0.56, 1)], between(r, -0.05, 0.05), 6), tapered(2.1, 0.9), spine(EARTH, r() < 0.4 ? RUST : HAY, FLAX, k0 * between(r, 0.8, 1.05)));
  }
  const rush = b.pen('rush');
  for (let k = 0; k < 13; k++) {
    const s = ((k * 5) % 13) / 12 * 2 - 1;
    rush.stroke(bow([32 + s * 8, -3], [32 + s * 25, 256 * between(r, 0.8, 0.99)], -s * 0.03, 6), tapered(2.5, 0.8), spine(DARK, REED, REEDTIP, 0.66 + 0.42 * (k / 13)));
  }
  const burst = b.pen('burst'); // the crown from the side, out of its middle every way
  for (let k = 0; k < 230; k++) {
    const way = (r() * 2 - 1) * 2.5;
    const long = between(r, 84, 124);
    const at: Point = [128, 122];
    burst.stroke(bow(at, [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long - 10 * Math.abs(way)], way * 0.045, 6), tapered(1.9, 0.9), spine(DARK, Math.abs(way) > 1.9 ? HAY : REED, REEDTIP, 0.5 + 0.58 * (k / 230)));
  }
  b.pen('spear').stroke([[32, -4], [32, 250]], (t) => (t < 0.45 ? 9 + 8 * ramp(0.34, 0.45, t) : 17 * (1 - 0.85 * ramp(0.86, 1, t))), (t, s) => {
    const seed = t > 0.42 ? 0.7 + 0.5 * Math.abs(Math.sin(t * 190 + s * 5)) : 1;
    return lit(t < 0.42 ? mixed(HAY, EARTH, t) : mixed(SOOT, hex('#8a6c4a'), 0.3 + 0.5 * cloud(s * 8 + 20, t * 90, 2, 3)), seed * (1.05 - 0.3 * s));
  });
  const far = b.pen('grasstrees');
  far.stroke([[64, -2], [62, 74]], tapered(12, 10), (t, s) => lit(mixed(CHAR, ASH, 0.16 + 0.24 * Math.abs(Math.sin(t * 30))), 1.1 - 0.4 * s));
  for (let k = 0; k < 130; k++) {
    const way = (r() * 2 - 1) * 2.6;
    const long = between(r, 44, 62);
    far.stroke(bow([63, 84], [63 + Math.sin(way) * long, 84 + Math.cos(way) * long - 6 * Math.abs(way)], way * 0.05, 5), tapered(1.5, 0.8), spine(DARK, Math.abs(way) > 1.9 ? HAY : REED, REEDTIP, 0.56 + 0.52 * (k / 130)));
  }
  far.stroke([[64, 96], [67, 250]], (t) => (t < 0.4 ? 1.6 : 4.2 * (1 - 0.7 * ramp(0.85, 1, t))), (t, s) => lit(t < 0.4 ? HAY : mixed(SOOT, hex('#8a6c4a'), 0.5), 1.05 - 0.2 * s));
  tressOn(b.pen('tress'), r, 46, 1);
  const poles = b.pen('poles'); // a young desert oak whole: a pole, and at every joint of it its tresses
  for (const [x, high, k0] of [[88, 196, 0.72], [44, 250, 1]] as const) {
    poles.stroke([[x, -2], [x + 2, high]], tapered(3.4, 1.4), (_, s) => lit(SOOT, k0 * (1.1 - 0.3 * s)));
    for (let tier = 15; tier >= 1; tier--) for (let q = 0; q < 9; q++) {
      const at: Point = [x, high * (tier / 15.5)];
      const s = (q / 8) * 2 - 1;
      const reach = (13 + 17 * Math.sin(Math.PI * Math.min(1, 0.15 + tier / 17))) * between(r, 0.8, 1.15);
      poles.stroke([at, [at[0] + s * reach * 0.8, at[1] + 7 * (1 - s * s)], [at[0] + s * reach, at[1] - reach * between(r, 0.5, 1)]], tapered(1.4, 0.8), (t) => lit(mixed(hex('#4a4936'), hex('#b0aa84'), t * 0.9), k0 * between(r, 0.72, 1.1)));
    }
  }
  b.pen('bough').stroke([[32, -4], [32, 260]], () => 40, (t, s) => {
    const split = Math.abs(Math.sin(s * 7 + 1.6 * cloud(t * 22, s * 2 + 9, 3, 3)));
    return lit(mixed(mixed(SOOT, ASH, 0.5), FROST, 0.2 + 0.42 * split), (0.72 + 0.36 * split) * (0.86 + 0.26 * cloud(s * 6 + 9, t * 50, 3, 5)) * (1.05 - 0.14 * s));
  });
  bare(b.pen('twigs'), r, [128, -2], 0, 62, 5, 5, 1);
  const mulga = b.pen('mulga');
  for (const s of [-0.5, 0.72, -0.12, 0.34, -0.8]) bare(mulga, r, [128 + s * 10, -2], s * 0.62, between(r, 62, 74), 4.4, 5, 0.8 + 0.24 * r());
  painted(b, 'stem', (x, y) => [stemAt(x / 256, y / 256, 11), 1]);
  painted(b, 'cut', (x, y) => { // a trunk broken through: its rind, and the hollow the sand has filled
    const [d, a] = [Math.hypot(x, y) / 63, Math.atan2(x, y)];
    if (d > 1.02) return null;
    const rib = Math.abs(Math.sin((a * 17) / 2));
    return [lit(d < 0.46 ? mixed(CLAY, hex('#a8683e'), 0.4 + 0.5 * cloud(x + 90, y + 90, 9, 5)) : mixed(STONE, PALE, 0.25 + 0.6 * ramp(0.46, 0.56, d) * (0.5 + 0.5 * Math.sin(d * 44))), (d < 0.46 ? 0.5 + 0.5 * d : 1) * (1 - 0.3 * ramp(0.86, 1, d) * (1 - rib)) * (0.84 + 0.3 * cloud(x + 90, y + 90, 5, 7))), ramp(1.02, 0.98, d)];
  }, [64, 64], 64);
  painted(b, 'print', (x, y) => [lit(mixed(hex('#54463b'), hex('#85705b'), clouds(x, y, 70, 5)), (0.84 + 0.2 * clouds(x, y, 9, 7)) * (1 - 0.34 * ramp(0.06, 0.02, Math.abs(((y / 256) * 5 + 0.3 * cloud(x, y, 40, 9)) % 1 - 0.5)))), 1]);
  const print = b.pen('print');
  for (const [from, to, bend, wide, k] of [[[40, 2], [120, 250], -0.12, 54, 1], [[236, 252], [184, 84], 0.12, 38, 0.92], [[168, 2], [212, 64], 0.1, 24, 0.86]] as const) { // (each leaflet by itself, and the stone between them: a picture of a fern, and as brown as iron turns in the ground. It was a red smear on a pale stone, which is another thing.)
    const line = bow(from as Point, to as Point, bend, 24);
    const many = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / (wide * 0.3));
    for (let q = many; q >= 1; q--) for (const s of [-1, 1]) {
      const t = (q + (s > 0 ? 0.5 : 0)) / (many + 1.5);
      const i = Math.min(line.length - 2, Math.floor(t * (line.length - 1)));
      const way = Math.atan2(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i]![1]) + s * (1.16 - 0.4 * t);
      print.petal(line[i]!, way, wide * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.78)) ** 0.7 * between(r, 0.9, 1.05), wide * 0.1, (u, e) => lit(mixed(hex('#8a5730'), hex('#c08a52'), u), k * (1 - 0.16 * Math.abs(e))), s * -0.1, 0.36, 0.6);
    }
    print.stroke(line, tapered(wide * 0.06, wide * 0.03), () => lit(hex('#a87242'), k));
  }
  painted(b, 'shale', (x, y) => [lit(mixed(CLAY, PALE, 0.3 + 0.5 * cloud(x * 0.3, y * 1.6, 9, 3)), (0.7 + 0.4 * Math.abs(Math.sin(y * 0.32 + 2 * cloud(x, y, 30, 5)))) * (0.84 + 0.3 * cloud(x, y, 4, 7))), 1]);
  painted(b, 'varnished', (x, y) => [lit(mixed(mixed(CHAR, VARNISH, 0.5 + 0.6 * clouds(x, y, 34, 3)), RUST, 0.6 * ramp(0.55, 0.85, clouds(x + 200, y, 22, 5))), 0.84 + 0.34 * cloud(x, y, 5, 7)), 1]);
  painted(b, 'gibbers', (x, y) => { // a pavement the wind has polished: stone close beside stone, and sand in the joints
    const d = Math.hypot(x - 128, y - 128) / 126;
    const c = cells(x + 300 + 5 * cloud(x, y, 24, 3), y + 300 + 5 * cloud(x, y, 24, 5), 20, 7, 0.9);
    const stone = ramp(0.07, 0.17, c.next - c.near) * (c.own < 0.84 - 0.6 * ramp(0.62, 1, d) ? 1 : 0);
    if (stone < 0.3) return null;
    const own = mixed(mixed(CHAR, VARNISH, 0.6), c.own < 0.07 ? PALE : RUST, c.own < 0.07 ? 0.7 : 0.55 * ((c.own * 7.7) % 1));
    return [lit(own, (1.24 - 0.9 * c.near) * (1 + 0.24 * Math.cos(c.way + 0.7)) * (0.86 + 0.28 * cloud(x, y, 4, 11))), stone];
  });
  const wire = b.pen('wire');
  for (let k = 0; k < 150; k++) { // a round of dead wires, each of them bent the way the ball is
    const [w, out] = [r() * TURN, 118 * Math.sqrt(r())];
    const mid: Point = [128 + Math.sin(w) * out * 0.7, 128 + Math.cos(w) * out * 0.7];
    const way = w + Math.PI / 2 + between(r, -0.7, 0.7);
    const long = between(r, 26, 74);
    const a: Point = [mid[0] - Math.sin(way) * long * 0.5, mid[1] - Math.cos(way) * long * 0.5];
    const e: Point = [mid[0] + Math.sin(way) * long * 0.5, mid[1] + Math.cos(way) * long * 0.5];
    const line = bow(a, e, 0.2, 7).filter(([x, y]) => Math.hypot(x - 128, y - 128) < 124);
    if (line.length > 2) wire.stroke(line, () => 1.25, spine(EARTH, HAY, mixed(BONE, FLAX, r()), (0.44 + 0.62 * (k / 150)) * between(r, 0.84, 1.1)));
  }
  const pea = b.pen('pea'); // it looks at one: a flag, a keel, and between them a boss as black as an eye
  const veined = (t: number, s: number): RGB => mixed(mixed(BLOOD, RED, 0.3 + 0.8 * t), CLAY_PALE, 0.5 * ramp(0.4, 0, Math.abs(s)) * ramp(0.24, 0.6, t)); // (each petal has a paler keel, by which it is a petal and no drop)
  pea.petal([64, 66], 0.04, 60, 23, (t, s) => lit(veined(t, s), 1.08 - 0.22 * Math.abs(s)), 0, 0.4, 0.5);
  pea.petal([64, 62], Math.PI + 0.06, 60, 15, (t, s) => lit(veined(1 - t, s), 0.96 - 0.2 * s), 0.05, 0.34, 0.6);
  pea.disc([64, 67], 13, (out, w) => lit(mixed(hex('#3b2a33'), CHAR, 0.3 + out), 1 + 0.5 * ramp(0.3, 0, Math.abs(w - 0.9)) * (1 - out)), 0.8);
  const runner = b.pen('runner');
  for (let k = 0; k < 11; k++) {
    const way = (k / 11) * TURN + between(r, -0.2, 0.2);
    const line = bow([128, 128], [128 + Math.sin(way) * 118 * between(r, 0.7, 1), 128 + Math.cos(way) * 118 * between(r, 0.7, 1)], between(r, -0.16, 0.16), 12);
    frondOn(runner, r, line, 17, [SHADE, hex('#7e8573'), FROST], between(r, 0.76, 1.06), 0.06, 1.2);
  }
  frondOn(b.pen('frond'), r, [[64, -2], [64, 128], [64, 254]], 60, [PITH, WAN, WHITE], 1, 0.05, 1.05);
  const fronds = b.pen('fronds');
  for (let k = 0; k < 9; k++) {
    const s = (((k * 4) % 9) / 8) * 2 - 1;
    frondOn(fronds, r, bow([128 + s * 6, -2], [128 + s * 112, 246 * (1 - 0.5 * s * s) * between(r, 0.84, 1)], -s * 0.26, 10), 26, [PITH, WAN, WHITE], 0.6 + 0.44 * (k / 9), 0.05);
  }
  const strings = b.pen('strings'); // leafless, and as thick at the end as at the foot: joint upon joint
  for (let k = 0; k < 15; k++) {
    const [x, k0] = [14 + ((k * 37) % 100), 0.56 + 0.5 * (k / 15)];
    const top = k < 9 ? 262 : 256 * between(r, 0.5, 0.9);
    const line = [0, 0.25, 0.5, 0.75, 1].map((t): Point => [x + Math.sin(t * 5 + k * 2) * 11 + between(r, -4, 4), -4 + (top + 4) * t]);
    const step = between(r, 15, 22);
    strings.stroke(line, () => 2.3, (t, s) => lit(mixed(hex('#5e614a'), hex('#a7a888'), 0.35 + 0.5 * cloud(t * 40 + k, 3, 4, 7)), k0 * (s > 0 ? 1.14 : 0.8) * (((t * top) / step) % 1 < 0.13 ? 0.45 : 1)));
  }
  b.mottle(0.1);
}

type Level_ = 0 | 1 | 2;
const STIFF: Make = { flex: 0.24, flutter: 0.02 };
const STILL: Make = { flex: 0, flutter: 0 };

/** A hummock about `at`, `wide` units to its rim and `high` to its crown: a round of needles, and a ruff of them standing out of it. */
function hummock(b: Sprout, r: Rng, level: Level_, at: V3, wide: number, high: number, k = 1, ruff = 7): void {
  const dent = r() * 9;
  const wave = (a: number): number => 1 + 0.07 * Math.sin(a * TURN * 2 + dent) + 0.06 * Math.sin(a * TURN * 3 + dent * 2);
  const dome: readonly Ring[] = level === 0 ? [[wide * 0.84, 0], [wide * 0.8, high * 0.36], [wide * 0.52, high * 0.66], [0, high * 0.8]] : [[wide * 0.9, 0], [wide * 0.64, high * 0.6], [0, high * 0.82]];
  turned(b, SHEET, at, dome, level === 0 ? 7 : 5, { cell: 'mat', disc: 'along', flex: 0.1, wave, up: 0.3, light: (_, t) => k * (0.5 + 0.62 * t) });
  for (let q = 0; q < ruff; q++) { // (a low ruff that leans out over the sand, and a high one out of the crown)
    const low = q % 2 === 0;
    const yaw = ((q + (r() - 0.5) * 0.5) / ruff) * TURN;
    const from = plus(plus(at, UP, high * (low ? 0.04 : 0.36)), bearing(yaw), wide * (low ? 0.3 : 0.05 + 0.2 * ((q * 0.37) % 1)));
    b.card(from, yaw, high * (low ? between(r, 0.5, 0.72) : between(r, 0.58, 0.72)), wide * (low ? between(r, 0.62, 0.84) : between(r, 0.24, 0.44)), wide * between(r, 0.5, 0.64), 'needles', 1, { ...STIFF, normal: unit(plus(bearing(yaw), UP, low ? 0.5 : 0.9)), light: [(low ? 0.42 : 0.66) * k, 1.12 * k] }, (r() - 0.5) * 0.4); // (each is lit as the side it is on: the far side of a hummock lies in its own shade)
  }
}

const spinifex: Form = {
  variants: [6, 4, 3], uneven: 0.16,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.4, 1.9]) b.card(plus(v(0, -0.04, 0), bearing(turn * 2), 0.5), turn, 1, 0.05, 3.1, 'hummocks', 1, { ...STIFF, light: [0.62, 1.04] });
      turned(b, SHEET, v(0, 0, 0), [[1.5, 0], [0, 0.8]], 5, { cell: 'mat', disc: true, flex: 0, light: (_, t) => 0.7 + 0.3 * t });
      return;
    }
    hummock(b, r, level, v(0, -0.05, 0), between(r, 1.05, 1.35) * [1, 1.15, 1][level]!, 1, 1, [14, 7, 0][level]!);
    if (level === 0 && r() < 0.6) hummock(b, r, 1, plus(v(0, -0.05, 0), bearing(r() * 6), 1.25), between(r, 0.5, 0.75), between(r, 0.5, 0.7), 0.95, 6);
  },
};

/** The ring: it goes on outward for a hundred years and dies behind itself, until it is a round of hummocks about bare sand, whole, or open to one side, or a crescent. */
const rings: Form = {
  variants: [6, 4, 3], uneven: 0.1,
  make(b, level, r) {
    const round = between(r, 3.1, 4.5);
    const gap = [0, 0.12, 0.3, 0.46][Math.floor(r() * 3.99)]!;
    const way = r() * TURN;
    const dent = r() * 9;
    const out = (a: number): number => round * (1 + 0.1 * Math.sin(a * 2 + dent) + 0.07 * Math.sin(a * 3 + dent * 2));
    const n = [Math.round(round * 3), Math.round(round * 1.9), 7][level]!;
    for (let k = 0; k < n; k++) {
      const t = (k + (level < 2 ? (r() - 0.5) * 0.4 : 0)) / n;
      if (t < gap) continue;
      const edge = Math.min(1, Math.min(t - gap, 1 - t) * 9); // (it dwindles to its horns)
      const a = way + t * TURN;
      const at = plus(v(0, -0.06, 0), bearing(a), out(a));
      if (level === 2) {
        b.card(at, a, 0.92, 0.1, 1.5 * (round / 3.6), 'hummock', 1, { ...STIFF, light: [0.6, 1.04] });
        continue;
      }
      const big = between(r, 0.72, 1.05) * (gap ? 0.55 + 0.45 * edge : 1);
      hummock(b, r, 1, at, big * between(r, 0.82, 1) * (level ? 1.3 : 1), big * between(r, 0.8, 1), 1, level === 0 ? 4 : 2);
      if (level === 0 && k % 3 === 0) { // what has died behind it
        const back = plus(v(0, -0.02, 0), bearing(a + 0.1), out(a) * 0.66);
        b.card(back, r() * 6, between(r, 0.24, 0.4), 0.2, 0.4, 'needles', 1, { ...STILL, light: [0.5, 0.62], tint: [0.92, 0.94, 1] });
      }
    }
  },
};

const strawgrass: Form = {
  variants: [6, 4, 3], bows: true, uneven: 0.12,
  make(b, level, r) {
    const [n, half, reach] = [[4, 0.42, 0.42], [3, 0.66, 0.44], [2, 2, 0.4]][level] as [number, number, number];
    for (let k = 0; k < n; k++) {
      const yaw = (r() - 0.5) * 1.3 + (k % 2 ? 0 : 0.2);
      b.card(plus(v(0, -0.04, 0), bearing((k / n) * TURN + r()), level === 2 ? 0.6 : 0.26), yaw, between(r, 0.78, 1.05), reach * between(r, 0.6, 1.2), half * between(r, 0.86, 1.14), 'straw', level === 2 ? 1 : 2, { light: [0.56, 1.06], flutter: 0.14, flex: 1.15, bough: [0, 0.08], phase: r() }, (k / n) * 2.6);
    }
  },
};

const saltbush: Form = {
  variants: [5, 3, 2], uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.4, 1.9]) b.card(v(0, -0.04, 0), turn, 1, 0.05, 1.35, 'saltbush', 1, { ...STIFF, light: [0.6, 1.04] });
      return;
    }
    const n = [10, 4][level]!;
    for (let k = 0; k < n; k++) { // (round as a hummock is: those about the rim lean out and are lower)
      const yaw = k * 2.399 + r() * 0.4;
      const out = Math.sqrt(k / n);
      b.card(plus(v(0, 0.1 * (1 - out) - 0.03, 0), bearing(yaw), 0.3 * out), yaw, between(r, 0.84, 1) * (1 - 0.42 * out * out), 0.1 + 0.34 * out, (level ? 0.66 : 0.5) * between(r, 0.86, 1.14), level ? 'saltbush' : 'saltspray', level ? 1 : 2, { flex: 0.45, flutter: 0.05, light: [0.5, 1.08] }, (r() - 0.5) * 1.1);
    }
  },
};

/** The flower of paper: small, without a colour, and as long as it lasts the same whether it lives or not. */
const everlasting: Form = {
  variants: [6, 4, 3], uneven: 0.07,
  make(b, level, r) {
    const [heads, half, out] = [[7, 0.27, 0.95], [2, 1.2, 0.6], [1, 2.9, 0]][level] as [number, number, number];
    for (let k = 0; k < (level === 0 ? 2 : 2); k++) b.card(plus(v(0, -0.04, 0), bearing(k * 3 + r()), 0.2), k * 1.5 + r(), 0.96, 0.12, [0.72, 1.3, 2.8][level]!, 'paper', 1, { flex: 0.6, flutter: 0.05, light: [0.6, 1.06] }, 0);
    for (let k = 0; k < heads; k++) {
      const turn = k * 2.399 + r();
      const at = plus(v(0, level ? 0.66 : between(r, 0.56, 1.02), 0), bearing(turn), k ? out * Math.sqrt(k / heads) * between(r, 0.8, 1.15) : 0);
      const tilt = level ? 0.16 : 0.9;
      b.face(at, v((r() - 0.5) * tilt, 1, (r() - 0.5) * tilt), half * between(r, 0.8, 1.2), level ? 'papers' : 'head', { flex: 0.6, light: level ? [1.14, 1.14] : [1.08, 1.08] }, r() * 6);
    }
    if (level === 0) b.face(v(0, 0.56, 0), UP, 1.05, 'papers', { flex: 0.5, light: [0.86, 0.86] }, r() * 6);
  },
};

/** A tree of the desert that is a tuft on a burnt post: a skirt of its dead leaves, a round burst of its living ones, and the spear it flowers on. */
const grasstree: Form = {
  variants: [5, 4, 3], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.4, 1.9]) b.card(v(0, -0.03, 0), turn, 1, 0.03, 0.36, 'grasstrees', 1, { ...STIFF, light: [0.72, 1.04] });
      return;
    }
    const post = between(r, 0.34, 0.52);
    const lean = plus(v(0, 0, 0), bearing(r() * 6), between(r, 0.02, 0.09));
    const top = plus(v(0, post, 0), lean);
    b.tube([v(0, -0.04, 0), plus(v(0, post * 0.5, 0), lean, 0.3), top], tapered(0.072, 0.06), level ? 4 : 7, 'char', { ...STILL, light: [0.7, 1.05], v: [0, post * 2] });
    const crown = between(r, 0.25, 0.32);
    for (let k = 0; k < (level ? 4 : 9); k++) {
      const yaw = k * 2.4;
      b.strip([plus(top, UP, 0.02), plus(plus(top, bearing(yaw), 0.1), UP, -0.02), plus(plus(top, bearing(yaw), 0.15), UP, -post * between(r, 0.5, 0.86))], () => (level ? 0.11 : 0.07), bearing(yaw + 1.57), 'skirt', { flex: 0.2, light: [0.62, 0.92] });
    }
    for (const turn of [0, 1.05, 2.1]) b.strip([plus(top, UP, -crown * 0.95), plus(top, UP, crown * 1.02)], () => crown, bearing(turn + r()), 'burst', { ...STIFF, light: [0.8, 1.06] });
    if (level === 0) for (let k = 0; k < 20; k++) {
      const yaw = k * 2.399 + r() * 0.3;
      const up = 1.35 - 1.7 * (k / 20) ** 0.9; // (from the crown's heart outward and down)
      const way = unit(plus(bearing(yaw), UP, Math.tan(Math.max(-0.7, Math.min(1.4, up)))));
      const long = crown * between(r, 0.9, 1.2);
      b.strip([top, plus(top, way, long * 0.55), plus(plus(top, way, long), UP, -0.16 * long)], (t) => 0.026 * (1 - 0.3 * t), bearing(yaw + 1.57), 'rush', { flex: 0.5, flutter: 0.08, bough: [0, 0.05], phase: r(), light: [0.5, 1.08] });
    }
    if (r() < 0.66) {
      const tip = plus(plus(v(0, 1, 0), lean, 1.5), bearing(r() * 6), 0.03);
      b.tube([top, plus(plus(top, plus(tip, top, -1), 0.5), bearing(r() * 6), 0.012), tip], () => (level ? 0.022 : 0.017), 3, 'spear', { flex: 0.5, light: [0.86, 1.06] });
    }
  },
};

/** A desert oak before it is a tree: for twenty years a pole, and at every joint of it a ruff of tresses. */
const oakpole: Form = {
  variants: [5, 3, 3], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.4, 1.9]) b.card(v(0, -0.02, 0), turn, 1, 0.04, 0.27, 'poles', 1, { flex: 0.5, light: [0.72, 1.04] });
      return;
    }
    const lean = plus(v(0, 0, 0), bearing(r() * 6), between(r, 0.01, 0.06));
    const on = (t: number): V3 => plus(v(0, t, 0), lean, t * t);
    b.tube([on(-0.02), on(0.5), on(0.99)], tapered(0.016, 0.006), 3, 'bough', { flex: 0.5, light: [0.5, 0.8], tint: [0.5, 0.46, 0.42] });
    const tiers = level ? 7 : 13;
    for (let k = 0; k < tiers; k++) {
      const t = 0.14 + 0.84 * (k / (tiers - 1)) ** 0.92;
      const wide = (0.08 + 0.09 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * t))) * between(r, 0.82, 1.16);
      const n = level ? 3 : 5;
      const phase = r();
      for (let q = 0; q < n; q++) {
        const yaw = k * 1.1 + (q / n) * TURN + r() * 0.5;
        const at = on(t);
        const line = [at, plus(plus(at, bearing(yaw), wide * 0.72), UP, wide * 0.3), plus(plus(at, bearing(yaw), wide), UP, -wide * between(r, 0.5, 0.9)), plus(plus(at, bearing(yaw), wide * 1.02), UP, -wide * between(r, 1.3, 1.9))];
        b.strip(level ? [line[0]!, line[1]!, line[3]!] : line, (u) => wide * (level ? 0.72 : 0.5) * (0.5 + 0.5 * u), bearing(yaw + 1.57), 'tress', { flex: 0.55, bough: [0, 0.24], flutter: 0.12, phase: (phase + q * 0.1) % 1, light: [0.58, 1.06] });
      }
    }
  },
};

const mulga: Form = {
  variants: [5, 3, 3], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.4, 1.9]) b.card(v(0, -0.03, 0), turn, 1, 0.03, 0.62, 'mulga', 1, { ...STIFF, light: [0.8, 1.04] });
      return;
    }
    const n = level ? 5 : 7;
    for (let k = 0; k < n; k++) { // many stems out of one foot, opening as a hand does
      const yaw = k * 2.399 + r() * 0.5;
      const tall = between(r, 0.5, 0.72);
      const reach = (k === 0 ? 0.06 : between(r, 0.18, 0.36));
      const line = [0, 0.4, 1].map((t) => plus(v(0, -0.03 + tall * t, 0), bearing(yaw + 0.25 * t), 0.03 + reach * t ** 1.2));
      const tip = line[2]!;
      b.tube(line, tapered(0.022, 0.01), level ? 3 : 4, 'bough', { flex: 0.14, light: [0.62, 1] });
      for (let q = 0; q < (level ? 2 : 4); q++) {
        const way = unit(plus(plus(bearing(yaw + (q - 1) * 1.25 + r() * 0.4), UP, between(r, 0.9, 2)), v(0, 0, 0)));
        const from = q === 0 ? tip : plus(line[1]!, plus(tip, line[1]!, -1), between(r, 0.3, 0.9));
        const long = between(r, 0.3, 0.44);
        b.strip([plus(from, way, -0.02), plus(from, way, long)], () => long * 0.5, bearing(yaw + q * 2 + r()), 'twigs', { flex: 0.24, bough: [0, 0.03], phase: r(), light: [0.86, 1.08] });
      }
    }
  },
};

/** A length of a calamite's trunk from `a` along `axis`. */
function length(b: Sprout, r: Rng, level: Level_, at: V3, axis: V3, long: number, half: number, k = 1): void {
  const sides = [9, 6, 4][level]!;
  const turns = Math.max(1, Math.round(half * 7)) / 2;
  const from = r();
  const map = (u: number, t: number): readonly [number, number] => [Math.min(0.999, ((u * 1.999 * Math.min(1, turns)) % 1)), 0.02 + ((from * 0.3 + t * Math.min(0.66, long * 0.3)) % 0.96)];
  const swell: readonly Ring[] = level === 2 ? [[half, 0], [half, long]] : [[half * 0.98, 0], [half * 1.06, long * 0.05], [half, long * 0.12], [half * 0.98, long * 0.9], [half * 1.05, long * 0.97], [half, long]];
  turned(b, SHEET, at, swell, sides, { cell: 'stem', axis, map, flex: 0, up: 0.35, light: () => 0.6 * k });
  turned(b, SHEET, at, [[half, long], [half * 0.1, long - half * 0.1]], sides, { cell: 'cut', disc: true, axis, flex: 0, light: () => 0.54 * k });
  if (Math.abs(axis.y) < 0.8 && level < 2) turned(b, SHEET, at, [[half * 0.1, half * 0.1], [half, 0]], sides, { cell: 'cut', disc: true, axis, flex: 0, light: () => 0.5 * k });
}

/** What the trunks of that garden have broken into: a stump standing in its own ring of sand, and lengths of it lying as they fell. */
const drums: Form = {
  variants: [6, 4, 3], stiff: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    const standing = r() < 0.55;
    const half = between(r, 0.34, 0.46);
    if (standing) length(b, r, level, v(0, -0.2, 0), unit(plus(UP, bearing(r() * 6), between(r, 0.02, 0.2))), 1.15, half);
    const n = level === 2 ? (standing ? 0 : 1) : standing ? Math.floor(r() * 2.5) : 2;
    for (let k = 0; k < n; k++) {
      const turn = r() * 6;
      const axis = unit(plus(bearing(turn + 1.57 + (r() - 0.5)), UP, between(r, -0.08, 0.14)));
      const long = between(r, 0.8, 2.1);
      const thick = half * (standing ? 0.86 : 1.05);
      const at = plus(plus(v(0, thick * 0.55, 0), bearing(turn), standing ? 0.95 : k * 1.15), axis, -long / 2);
      length(b, r, level, at, axis, long, thick, 0.96);
    }
  },
};

/** A slab split out of the rock the city stands on, and in it the one broad leaf there is. */
const fernslab: Form = {
  variants: [5, 3, 2], stiff: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    const yaw = r() * 6;
    const tilt = r() < 0.3 ? between(r, 0.95, 1.3) : between(r, 0.26, 0.7); // (a few stand yet, the most have gone over)
    const [out, side] = [bearing(yaw), bearing(yaw + 1.57)];
    const up = unit(plus(v(0, Math.sin(tilt), 0), out, -Math.cos(tilt)));
    const long = Math.min(2, 1.08 / Math.sin(tilt));
    const wide = between(r, 0.42, 0.72) * (tilt < 0.9 ? 1.2 : 1);
    const deep = between(r, 0.1, 0.17);
    const face = unit(plus(v(0, Math.cos(tilt), 0), out, Math.sin(tilt)));
    const foot = plus(v(0, -0.1, 0), up, 0);
    const dent = Array.from({ length: 5 }, () => between(r, 0.84, 1.06));
    const [lo, hi] = [0.9 * dent[3]!, 1.0 * dent[4]!];
    const [flip, from] = [r() < 0.5, r() * 0.36];
    const show: readonly [number, number] = [from, from + 0.64];
    b.strip([foot, plus(foot, up, long * 0.5), plus(foot, up, long)], (t) => wide * (t < 0.3 ? lo : t < 0.8 ? hi : 0.78), side, 'print', { ...STILL, normal: unit(plus(face, UP, 0.35)), light: [0.86, 1.06], u: flip ? [show[1], show[0]] : show, v: r() < 0.5 ? [0, 1] : [1, 0] });
    if (level === 2) return;
    const back = plus(foot, face, -deep);
    const tipAt = (at: V3): V3 => plus(at, up, long);
    b.strip([tipAt(foot), tipAt(back)], () => wide * 0.78, side, 'shale', { ...STILL, normal: unit(plus(up, UP, 0.5)), light: [1.05, 0.95], v: [0, 0.2] });
    for (const s of [-1, 1]) b.strip([plus(plus(foot, side, s * wide * lo), face, -deep / 2), plus(plus(plus(foot, up, long * 0.5), side, s * wide * hi), face, -deep / 2), plus(plus(tipAt(foot), side, s * wide * 0.78), face, -deep / 2)], () => deep / 2, face, 'shale', { ...STILL, normal: unit(plus({ x: side.x * s, y: 0, z: side.z * s }, UP, 0.3)), light: [0.7, 0.9], u: [0, 0.3] });
    b.strip([back, tipAt(back)], (t) => wide * (t < 0.5 ? lo : 0.78), { x: -side.x, y: 0, z: -side.z }, 'shale', { ...STILL, normal: unit(plus(plus(v(0, 0, 0), face, -1), UP, 0.3)), light: [0.6, 0.8] });
    if (level === 0) for (let k = 0; k < 3; k++) { // what has come off it
      const at = plus(v(0, 0.02, 0), bearing(yaw + k * 2.1 + r()), between(r, 0.5, 0.95));
      turned(b, SHEET, at, [[0.19, -0.05], [0.16, 0.07], [0, 0.09]], 4, { cell: 'shale', disc: true, flex: 0, light: () => 0.95 });
    }
  },
};

const gibbers: Form = {
  variants: [5, 4, 3], uneven: 0.12,
  make(b, level, r) {
    if (level > 0) {
      b.face(v(0, 0.4, 0), UP, level === 1 ? 7 : 15, 'gibbers', { ...STILL, light: [1, 1] }, r() * 6);
      return;
    }
    b.face(v(0, 0.16, 0), UP, 4.6, 'gibbers', { ...STILL, light: [0.96, 0.96] }, r() * 6);
    for (let k = 0; k < 3; k++) {
      const big = between(r, 0.5, 1.2) * (k ? 0.7 : 1);
      const dent = r() * 9;
      turned(b, SHEET, plus(v(0, -0.1, 0), bearing(k * 2.2 + r()), k ? between(r, 1.6, 3.2) : 0.4), [[big * 1.3, 0], [big * 1.1, big * 0.6], [0, big * 0.9]], 6, { cell: 'varnished', disc: true, flex: 0, wave: (a) => 1 + 0.16 * Math.sin(a * TURN * 2 + dent) + 0.1 * Math.sin(a * TURN * 3 + dent), up: 0.3, light: (_, t) => 0.72 + 0.44 * t });
    }
  },
};

/** What the wind has made of a thornbush, and rolls before it until a wall stands in the way. */
const rolypoly: Form = {
  variants: [5, 3, 2], uneven: 0.12,
  make(b, level, r) {
    const n = [3, 2, 2][level]!;
    for (let k = 0; k < n; k++) {
      const big = (k ? between(r, 0.3, 0.44) : 0.52) * (level === 2 ? 1.2 : 1);
      const at = plus(v(0, big * 0.9, 0), bearing(k * 2.3 + r()), k ? 0.5 + big : 0);
      const spin = r() * 6;
      for (const q of level === 0 ? [0, 1, 2] : [0, 1]) b.face(at, unit(plus(bearing(spin + q * 1.05 + (q ? 0.5 : 0)), UP, q === 2 ? 1.6 : 0.15)), big, 'wire', { flex: 0.3, flutter: 0, bough: [0.02, 0.05], phase: r(), light: [0.72, 1.06] }, r() * 6);
    }
  },
};

/**
 * The desert pea: a mat of grey feathers, and out of it, by threes, upright stalks with a ring of flowers at the head of each, hung outward, every flower with its black boss toward whoever comes. (2027-01-02:
 * the flowers lay singly on the mat, and were shreds of something red.)
 */
const bloodpea: Form = {
  variants: [5, 3, 2], uneven: 0.06,
  make(b, level, r) {
    const wide = [1.5, 1.9, 3][level]!;
    b.face(v(0, 0.14, 0), UP, wide, 'runner', { ...STILL, light: [0.84, 0.84] }, r() * 6);
    if (level === 0) b.face(v(0.3, 0.24, 0.2), unit(v(0.2, 1, 0.1)), wide * 0.62, 'runner', { ...STILL, light: [0.98, 0.98] }, r() * 6);
    const way = r() * 6;
    for (let k = 0; k < 3; k++) {
      const at = plus(v(0, 0, 0), bearing(way + k * 2.1 + r() * 0.4), wide * [0.16, 0.36, 0.5][k]!);
      const high = [1, 0.84, 0.66][k]! * between(r, 0.94, 1.04);
      const head = plus(plus(at, UP, high), bearing(r() * 6), 0.06);
      const phase = r();
      if (level < 2) for (const turn of [0, 1.57]) b.strip([at, head], () => 0.028, bearing(turn), 'bough', { flex: 0.5, phase, light: [0.5, 0.8] });
      const [n, big] = [[5, 4, 2][level]!, [0.21, 0.25, 0.36][level]!];
      for (let q = 0; q < n; q++) {
        const turn = way + k + (q / n) * TURN;
        b.face(plus(plus(head, bearing(turn), big * 0.62), UP, -big * 0.42), unit(plus(bearing(turn), UP, 0.34)), big, 'pea', { flex: 0.5, flutter: 0.03, phase, light: [0.86, 1.1] }, (r() - 0.5) * 0.24);
      }
    }
  },
};

/** What the old garden's own growth would be: "some of a ghastly, fungoid pallor". A great fern without a colour, where the air of the vaults comes up. */
const palefern: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.05,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.4, 1.9]) b.card(v(0, -0.03, 0), turn, 1, 0.04, 0.95, 'fronds', 1, { flex: 0.5, light: [0.6, 1.04] });
      return;
    }
    const n = level ? 6 : 11;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.399 + r() * 0.3;
      const inner = k < 3;
      const [high, reach] = inner ? [between(r, 0.86, 1), between(r, 0.3, 0.5)] : [between(r, 0.52, 0.78), between(r, 0.8, 1.1)];
      const line = [0, 0.22, 0.45, 0.7, 0.9, 1].map((t) => plus(v(0, 0.02 + high * Math.sin(Math.min(1, t * 1.2) * 1.57) - 0.3 * high * Math.max(0, t - 0.62) ** 1.3 * 3, 0), bearing(yaw), 0.04 + reach * t ** 1.5));
      const phase = r();
      b.vee(line, (t) => (level ? 0.24 : 0.19) * Math.sin(Math.PI * Math.min(1, 0.2 + 0.75 * t)), bearing(yaw + 1.57), 'frond', 0.34, { flex: 0.6, bough: [0, 0.16], flutter: 0.06, phase, light: [0.5, 1.06] });
    }
    if (level === 0) for (let k = 0; k < 3; k++) {
      const yaw = r() * 6;
      b.strip(rolled([0, 0.3, 0.6, 1].map((t) => plus(v(0, between(r, 0.5, 0.56) * t, 0), bearing(yaw), 0.02 + 0.08 * t * t)), 0.05, 1.2, 7), (t) => 0.022 * (1 - 0.5 * t), bearing(yaw + 1.57), 'bough', { flex: 0.4, light: [0.9, 1.3] });
    }
  },
};

/** What climbs here has no leaf: strings in joints, hung over the blocks as if they had been let down. */
const stringvine: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'strings', half: [0.24, 0.17], sprays: 1.6, out: 0.15, part: { u: [0.1, 0.9], v: [0.55, 0.9] } }),
};

export const PNAKOTUS_FORMS: Family = {
  region: 'pnakotus',
  sheet: SHEET,
  paint,
  tones: [[0.92, 0.94, 1], [1.07, 1.02, 0.93]],
  forms: { spinifex, rings, strawgrass, saltbush, everlasting, grasstree, oakpole, mulga, drums, fernslab, gibbers, rolypoly, bloodpea, palefern, stringvine },
};
