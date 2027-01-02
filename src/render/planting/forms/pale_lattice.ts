/**
 * What grows on the Pale Lattice (2027-01-02; docs/FLORA_OUTER.md), where an hour has stopped. "Dust hangs in the air here and does not fall. The flame has leaned the other way." What it grows is built as its ground and its prisms
 * are, by sixes; and every plant of it is caught at one moment: leaves that have let go and not come down, a clock of seeds half blown, one plant at each hour of its life in the same bed. Three strokes: the six-sided
 * plate, the thin spoke, the leaf that hangs in the air. Bone, chalk, grey with a breath of lilac, glass, and in an open flower one dull gold heart. Each is one unit high. Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';
import { between, by, dome, leaf, plain, stand, UP, type Tones } from './handful';

const BONE: Tones = [hex('#3c3832'), hex('#9b9384'), hex('#e6dfce')];
const STRAW: Tones = [hex('#2f2c2c'), hex('#77716a'), hex('#d8d0c0')];
const CHALK: Tones = [hex('#55525a'), hex('#b5b1b2'), hex('#f3f0ea')];
const GREY: Tones = [hex('#2c2a31'), hex('#6d6a75'), hex('#b9b5bd')];
const GLASS: Tones = [hex('#39434e'), hex('#7c8d9c'), hex('#cfdbe2')];
const [DARK, GOLD, WOOD] = [hex('#27242a'), hex('#b18a45'), hex('#4b4544')];

const SIZES = {
  moss: [256, 256], cushion: [64, 64], comb: [256, 128], plate: [128, 128], glassy: [128, 128], clock: [256, 256], half: [256, 256], seed: [64, 128],
  leaf: [128, 256], petal: [64, 128], grass: [256, 256], heads: [256, 256], bark: [64, 128], pod: [128, 128], lichen: [128, 256],
  hours: [512, 256], clocks: [256, 256], plates: [256, 256], flights: [512, 256],
} as const;
const SHEET = layOut(SIZES);

/** The side of one cushion of the living paving, in texels. */
const CUSHION = 24;

/** How far (x, y) is from the middle of the six-sided cell it lies in (0..1 at its side), and which cell. Written over by each asking. */
const inHex = { out: 0, i: 0, j: 0, turn: 0 };
function hexes(x: number, y: number, size: number): typeof inHex {
  const [q, r] = [(x * 0.57735 - y / 3) / size, (y * 0.66667) / size];
  let [i, j, k] = [Math.round(q), Math.round(r), Math.round(-q - r)];
  const [a, b, c] = [Math.abs(i - q), Math.abs(j - r), Math.abs(k + q + r)];
  if (a > b && a > c) i = -j - k;
  else if (b > c) j = -i - k;
  else k = -i - j;
  const [dx, dy] = [x - size * 1.73205 * (i + j / 2), y - size * 1.5 * j];
  const s = size * 0.86603;
  inHex.out = Math.max(Math.abs(dx), Math.abs(dx * 0.5 + dy * 0.86603), Math.abs(dx * 0.5 - dy * 0.86603)) / s;
  [inHex.i, inHex.j, inHex.turn] = [i, j, Math.atan2(dx, dy)];
  return inHex;
}
const chance = (i: number, j: number, k = 1): number => {
  const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A six-sided plate: its rim, its rings of growth in sixes, the shade gathered at its foot. */
function plateOn(b: Brush, name: string, at: Point, r: number, of: Tones, k = 1, turn = 0): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  painted(b, name, (x, y) => {
    const [u, w] = [x * c - y * s, x * s + y * c];
    const out = Math.max(Math.abs(u), Math.abs(u * 0.5 + w * 0.86603), Math.abs(u * 0.5 - w * 0.86603)) / (r * 0.866);
    if (out > 1) return null;
    const ring = 0.5 + 0.5 * Math.cos(out * 21);
    const spoke = Math.abs(((Math.atan2(u, w) / 1.0472 + 12.5) % 1) - 0.5) < 0.045 ? 0.8 : 1;
    const tone = mixed(mixed(of[0], of[1], 0.5 + 0.6 * out), of[2], out > 0.86 ? 0.9 : 0.16 + 0.42 * ring * out);
    return [lit(tone, k * spoke * (0.9 + 0.2 * clouds(x + 200, y + 200, 24, 5)) * (w > 0 ? 1.04 : 0.9)), ramp(1, 0.96, out)];
  }, at, r * 1.16);
}
/** The clock of seeds from the side: spokes out of one middle, each with its star; `gone` of it has been blown from the one side. */
function clockOn(p: Pen, r: Rng, at: Point, size: number, gone: number, k = 1, n = 120): void {
  p.disc(at, size * 0.1, (out) => lit(mixed(BONE[1], DARK, out), k));
  for (let q = 0; q < n; q++) {
    const a = q * 2.39996;
    const d = Math.sqrt((q + 0.5) / n) * 0.98;
    if (gone && Math.sin(a) * d > 1 - gone + 0.3 * r()) continue;
    const end: Point = [at[0] + Math.sin(a) * size * d, at[1] + Math.cos(a) * size * d];
    const near = 0.62 + 0.42 * (1 - Math.abs(d - 0.75));
    p.stroke([[at[0] + (end[0] - at[0]) * 0.12, at[1] + (end[1] - at[1]) * 0.12], end], () => 0.55, plain(GREY, k * near, 0.3, 1), 0.85);
    for (let w = 0; w < 6; w++) {
      const c = (w / 6) * 6.283 + a;
      p.stroke([end, [end[0] + Math.sin(c) * size * 0.085, end[1] + Math.cos(c) * size * 0.085]], tapered(1.15, 0.5), plain(CHALK, k * near * 1.06, 0.45, 1));
    }
  }
}
/** A leaf from the side or from above, curled as a dry one is. */
const leafOn = (p: Pen, at: Point, turn: number, long: number, wide: number, of: Tones, k: number, bend = 0.12): void => void p.petal(at, turn, long, wide, (t, s) => lit(leaf(of, 1, 0.1, 1, 6)(t, s), k), bend, 0.46, 0.14);

/** One plant at twelve hours of its life: each drawn from its foot at (x, 0), `h` texels high when it is in flower. */
function hourOn(p: Pen, r: Rng, hour: number, x: number, h: number, k: number): void {
  const high = h * [0.1, 0.28, 0.5, 0.62, 0.68, 0.72, 0.72, 0.7, 0.68, 0.66, 0.64, 0.5][hour]!;
  const lean = hour === 11 ? h * 0.34 : hour * h * 0.006;
  const top: Point = [x + lean, high * (hour === 11 ? 0.55 : 1)];
  const of = hour < 9 ? GREY : BONE;
  p.stroke(hour === 11 ? [[x, 0], [x + 2, high * 0.55], [x + lean * 0.4, high * 0.78], top] : bow([x, 0], top, 0.05, 6), tapered(2.2, 1.5), plain(of, k, 0.1, 0.9));
  for (let q = 0; q < (hour < 1 ? 2 : 4); q++) leafOn(p, [x, h * 0.02 * q], (q % 2 ? 1 : -1) * (0.5 + 0.18 * q), h * (hour < 1 ? 0.14 : 0.3) * between(r, 0.8, 1.1), h * 0.035, hour < 9 ? GLASS : BONE, k * (0.7 + 0.1 * q), (q % 2 ? 1 : -1) * 0.2);
  if (hour < 2) return;
  const petals = (n: number, spread: number, long: number, wide: number, m = 1): void => {
    for (let q = 0; q < n; q++) {
      const s = ((q * 5) % n) / (n - 1) * 2 - 1;
      p.petal(top, s * spread, h * long * (1 - 0.1 * Math.abs(s)), h * wide, (t, e) => lit(mixed(mixed(GLASS[0], CHALK[1], Math.min(1, t * 2)), CHALK[2], t), k * m * (e > 0 ? 1.04 : 0.86) * (0.8 + 0.24 * (q / n))), s * 0.12, 0.6, 0.4);
    }
  };
  if (hour < 4) petals(3, 0.12 * (hour - 1), 0.16 + 0.03 * hour, 0.035 + 0.006 * hour, 0.84);
  else if (hour < 7) {
    petals(6, 0.5 + 0.34 * (hour - 4), 0.28, 0.075);
    p.disc([top[0], top[1] + h * 0.03], h * 0.045, (out) => lit(mixed(GOLD, WOOD, out * 0.6), k * 1.1));
  } else if (hour < 9) {
    petals(hour === 7 ? 4 : 2, 2, 0.24, 0.06, 0.94);
    p.disc(top, h * 0.06, (out) => lit(mixed(GOLD, WOOD, 0.3 + out * 0.6), k));
    for (let q = 0; q < (hour === 7 ? 3 : 6); q++) leafOn(p, [top[0] + h * between(r, 0.05, 0.28), high * between(r, 0.24, 0.9)], between(r, 0.5, 2.6), h * 0.13, h * 0.05, CHALK, k);
  } else {
    p.petal([top[0], top[1] - h * 0.02], hour === 11 ? 2.5 : 0, h * 0.18, h * 0.06, (t, s) => lit(mixed(BONE[0], BONE[2], 0.25 + 0.6 * t), k * (Math.abs(((s + 1) * 3) % 1 - 0.5) < 0.16 ? 0.7 : 1)), 0, 0.55, 0.3);
    if (hour === 10) for (let q = 0; q < 26; q++) p.disc([top[0] + h * 0.3 * r() ** 1.4, top[1] + h * between(r, 0.1, 0.3)], 1.3, () => lit(CHALK[2], k));
  }
}

function paint(b: Brush): void {
  const r = createRng(90417);
  b.wither = hex('#6f685c');
  b.hand = { bitten: 0.1, browned: 0.12, folded: 0.14, mottled: 0.12 };
  painted(b, 'moss', (x, y) => { // cushions by sixes, as broad as a palm, each whole and a little apart from the next: the ground's own paving, come alive
    const at = hexes(x + 5 * clouds(x + 400, y + 400, 26, 9) - 2.5, y + 5 * clouds(x + 700, y + 400, 26, 9) - 2.5, CUSHION);
    const [out, own, turn] = [at.out, chance(at.i, at.j), at.turn];
    const from = Math.hypot(CUSHION * 1.73205 * (at.i + at.j / 2), CUSHION * 1.5 * at.j) / 126; // (by the cushion, and not by the point: its edge goes round whole ones)
    const [dx, dy] = [x - CUSHION * 1.73205 * (at.i + at.j / 2), y - CUSHION * 1.5 * at.j];
    const hair = clouds(turn * 26 + 300 + own * 90, out * 9 + 40, 5, 31); // (it is moss: fine hairs, out from the middle and over its edge)
    const edge = Math.max(out, Math.hypot(dx, dy) / (CUSHION * 0.95)) * (1.0 + 0.1 * own + 0.14 * (hair - 0.4)); // (its corners worn round, and no two of a size)
    if (from > 0.8 || (from > 0.5 && own < 0.3)) return null;
    if (edge > 1) return out > 0.9 && from > 0.55 ? null : [lit(GREY[1], 0.72), 1]; // (the shade between two: no darker, or from afar it is black dust on them)
    const round = Math.sqrt(Math.max(0, 1 - edge * edge * 0.95));
    const side = Math.cos(turn - 0.6) * edge; // (each is lit from the one side, as a thing with a height is)
    const tuft = 0.5 * clouds(x * 1.7 + 90, y * 1.7 + 90, 7, 3) + 0.9 * hair - 0.18;
    const c = mixed(mixed(GREY[1], CHALK[1], ramp(0.12, 0.6, round + 0.2 * side)), mixed(CHALK[2], BONE[2], 0.3 + 0.7 * chance(at.i, at.j, 4)), ramp(0.45, 1, round + 0.22 * side) * (0.35 + 0.6 * tuft));
    return [lit(c, (0.74 + 0.2 * own) * (0.82 + 0.16 * side + 0.18 * round)), 1];
  }, [128, 128], 128);
  painted(b, 'cushion', (x, y) => { // one side of a cushion, from its foot to its middle: fine hair, a pale brow, and over that the rings it grew by
    const t = y / 64;
    const hair = clouds(x * 1.6 + 500, y * 0.5 + 60, 5, 31);
    const broad = clouds(x + 900, y + 700, 22, 13);
    const ring = 0.5 + 0.5 * Math.cos((t - 0.44) * 33);
    const brow = Math.exp(-(((t - 0.44) / 0.07) ** 2));
    const c = mixed(mixed(GREY[0], GREY[1], ramp(0, 0.2, t + 0.1 * hair)), mixed(CHALK[1], BONE[2], 0.25 + 0.4 * broad), ramp(0.1, 0.44, t + 0.12 * (hair - 0.5)));
    return [lit(mixed(c, CHALK[2], 0.4 * brow + 0.12 * (1 - ring) * ramp(0.5, 0.6, t)), 0.68 + 0.16 * hair + 0.1 * broad - (t > 0.5 ? 0.1 * ring : 0)), 1];
  });
  const comb = b.pen('comb'); // the lichen's wall: thin teeth side by side, grown together at their foot, their tips broken at every height
  for (let k = 0; k < 74; k++) {
    const x = (k / 73) * 256;
    const high = 60 + 46 * clouds(x, 40, 34, 17) + between(r, -18, 20);
    comb.stroke(bow([x, -2], [x + between(r, -3, 3), high], between(r, -0.04, 0.04), 5), (t) => 2.6 * (1 - 0.35 * t), (t) => lit(mixed(mixed(GREY[0], STRAW[1], Math.min(1, t * 1.4)), CHALK[2], Math.max(0, t - 0.7) * 2), 0.84 + 0.3 * r()));
  }
  plateOn(b, 'plate', [64, 64], 62, [GREY[0], GREY[2], CHALK[2]], 0.94);
  plateOn(b, 'glassy', [64, 64], 62, GLASS, 0.96);
  clockOn(b.pen('clock'), r, [128, 128], 116, 0, 1, 170);
  clockOn(b.pen('half'), r, [128, 128], 116, 0.95, 1, 190);
  const seed = b.pen('seed');
  seed.stroke([[32, 6], [32, 76]], tapered(1.6, 1.2), plain(GREY, 1, 0.3, 1));
  seed.petal([32, 2], 0, 22, 3.6, plain(BONE, 1, 0.2, 0.9));
  for (let k = 0; k < 13; k++) seed.stroke(bow([32, 76], [32 + Math.sin((k / 12 - 0.5) * 3) * 30, 76 + Math.cos((k / 12 - 0.5) * 3) * 42], 0.05, 4), tapered(1.5, 0.7), plain(CHALK, 1.06, 0.5, 1));
  const one = b.pen('leaf'); // it has dried and curled since it let go
  leafOn(one, [64, 4], 0, 246, 52, CHALK, 1, 0.05);
  one.stroke([[64, 0], [66, 244]], tapered(3, 0.8), plain(GREY, 1, 0.2, 0.9));
  const petal = b.pen('petal');
  petal.petal([32, 0], 0, 126, 26, (t, s) => lit(mixed(mixed(GLASS[0], CHALK[1], Math.min(1, t * 2)), CHALK[2], t), (Math.abs(((s + 1) * 3.5) % 1 - 0.5) < 0.12 ? 0.86 : 1) * (s > 0 ? 1.04 : 0.9)), 0.02, 0.62, 0.3);
  for (const name of ['grass', 'heads'] as const) {
    const p = b.pen(name);
    const n = name === 'grass' ? 92 : 46;
    for (let k = 0; k < n; k++) {
      const s = r() * 2 - 1;
      const x = 128 + s * 30 + between(r, -10, 10);
      const end: Point = [128 + s * 104 + between(r, -12, 12), between(r, 120, 246) * (1 - 0.24 * Math.abs(s))];
      const m = 0.62 + 0.46 * (k / n);
      p.stroke(bow([x, -2], end, 0.14 * s, 8), (t) => 2.1 * (1 - t) ** 0.7 + 0.5, plain(k % 4 ? STRAW : GLASS, m, 0, 1));
      if (name === 'heads' && k % 2) for (let q = 0; q < 7; q++) p.petal([end[0] - s * q * 2.4, end[1] - q * 7], (q % 2 ? 0.6 : -0.6) + s * 0.4, 13, 3.1, plain(CHALK, m * 1.05, 0.4, 1));
    }
  }
  const bark = b.pen('bark');
  bark.stroke([[32, -4], [32, 132]], () => 36, (t, s) => lit(mixed(WOOD, GREY[2], 0.26 + 0.3 * clouds(32 + s * 30, t * 128, 9, 21)), (Math.abs(((t * 9 + s * 0.3) % 1) - 0.5) < 0.1 ? 0.62 : 1) * (1 - 0.25 * s)));
  const pod = b.pen('pod');
  pod.petal([64, 2], 0, 122, 40, (t, s) => lit(mixed(BONE[0], BONE[2], 0.2 + 0.66 * t), Math.abs(((s + 1) * 3) % 1 - 0.5) < 0.13 ? 0.66 : 1.02), 0, 0.5, 0.4);
  const lichen = b.pen('lichen');
  for (let k = 0; k < 15; k++) plateOn(b, 'lichen', [18 + ((k * 7) % 15) * 6.6, 14 + k * 16], between(r, 13, 24), k % 3 ? GREY : CHALK, 0.76 + 0.3 * (k / 15), r());
  lichen.stroke([[64, 0], [64, 30]], () => 8, plain(GREY, 0.8));
  far(b, r);
  b.mottle(0.1);
}
/** What is seen from afar. */
function far(b: Brush, r: Rng): void {
  const hours = b.pen('hours');
  for (let k = 0; k < 12; k++) hourOn(hours, r, (k * 5) % 12, 28 + k * 41, 232, 0.9 + 0.14 * r());
  const clocks = b.pen('clocks');
  for (let k = 0; k < 7; k++) {
    const at: Point = [34 + ((k * 3) % 7) * 31, between(r, 120, 214)];
    clocks.stroke(bow([at[0] + between(r, -8, 8), -2], at, between(r, -0.05, 0.05), 6), tapered(2.6, 1.8), plain(GREY, 0.95));
    clockOn(clocks, r, at, between(r, 26, 36), k % 2 ? 0.9 : 0, 0.8 + 0.28 * (k / 7), 44);
  }
  const plates = b.pen('plates');
  for (let k = 0; k < 17; k++) {
    const s = ((k * 7) % 17) / 16 * 2 - 1;
    const top: Point = [128 + s * 96, between(r, 90, 222) * (1 - 0.25 * Math.abs(s))];
    plates.stroke(bow([128 + s * 14, -2], top, 0.18 * s, 7), tapered(3, 1.6), plain([DARK, WOOD, GREY[2]], 1));
    for (let q = 0; q < 3; q++) plateOn(b, 'plates', [top[0] - s * q * 15 + between(r, -7, 7), top[1] - q * 21], between(r, 11, 18), q % 2 ? GLASS : CHALK, 0.72 + 0.3 * (k / 17), r());
  }
  const flights = b.pen('flights'); // the sapling whose leaves are all in the air beside it, on the side they were blown to
  flights.stroke(bow([110, -2], [126, 236], -0.05, 9), tapered(6, 2), plain([DARK, WOOD, GREY[2]], 1));
  for (let k = 0; k < 9; k++) flights.stroke(bow([112 + k * 1.6, 60 + k * 18], [112 + (k % 2 ? 1 : -0.8) * between(r, 30, 66), 96 + k * 17], k % 2 ? -0.16 : 0.16, 6), tapered(2.6, 0.9), plain([DARK, WOOD, GREY[2]], 1));
  for (let k = 0; k < 110; k++) {
    const t = r() ** 1.3;
    leafOn(flights, [70 + 430 * t + between(r, -20, 20), between(r, 70, 236) * (1 - 0.55 * t) + between(r, 4, 20)], r() * 6.28, between(r, 15, 26), between(r, 4, 7), k % 4 ? CHALK : GLASS, between(r, 0.72, 1.08));
  }
}

const FOOT: readonly [number, number] = [0.34, 0.98];
const STIFF: Make = { flex: 0.16, flutter: 0 };
/** A leaf that hangs in the air at `at`, turned any way. */
function adrift(b: Sprout, r: Rng, at: readonly [number, number, number], long: number, half: number, cell: string, o: Make = {}): void {
  const way = unit(v(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5));
  const side = unit(v(way.z + (r() - 0.5) * 0.5, (r() - 0.5) * 1.1, -way.x + (r() - 0.5) * 0.5));
  const a = v(...at);
  b.strip([plus(a, way, -long / 2), plus(plus(a, UP, long * 0.1), way, 0), plus(a, way, long / 2)], () => half, side, cell, { light: [0.94, 1.06], flex: 0.1, flutter: 0, normal: unit(plus(v(0, 1, 0), way, 0.25)), ...o });
}

/** A six-sided cushion on `at`, `size` from its middle to a corner and `high`: its sides, drawn in a little to the brow, and its crown, all but level. */
function cushion(b: Sprout, r: Rng, at: V3, size: number, high: number, level: number, turn: number): void {
  const tone = between(r, 0.88, 1.06);
  const near = 0.866;
  const middle = plus(plus(at, UP, high * between(r, 1.14, 1.34)), v(between(r, -0.1, 0.1), 0, between(r, -0.1, 0.1)), size);
  for (let k = 0; k < 6; k++) {
    const a = turn + k * 1.0472;
    const out = bearing(a);
    const side = bearing(a + Math.PI / 2);
    const brow = plus(plus(at, out, size * near * 0.84), UP, high);
    const foot = plus(plus(at, out, size * near), UP, -0.12);
    b.strip(level ? [foot, brow] : [foot, plus(plus(at, out, size * near * 1.02), UP, high * 0.5), brow], (t) => size * 0.5 * (level ? 1 - 0.16 * t : t > 0.9 ? 0.84 : 1.02), side, 'cushion', {
      light: [0.6 * tone, 0.94 * tone], v: [0, 0.44], flex: 0, flutter: 0, normal: unit(v(out.x, 0.6, out.z)),
    });
    b.strip([brow, middle], (t) => size * 0.42 * (1 - t), side, 'cushion', { light: [0.96 * tone, 0.88 * tone], v: [0.44, 1], flex: 0, flutter: 0, normal: unit(v(out.x * 0.3, 1, out.z * 0.3)) });
  }
}

/** The paving, come alive: a few cushions by sixes, each against the next, highest where the first of them began. */
const moss: Form = {
  variants: [5, 3, 2], uneven: 0.12,
  make(b, level, r) {
    if (level === 2) return void dome(b, r, 'moss', 2, 0.6, { light: [0.98, 1.04] }, false); // (one sheet of it: two that cross would cut each other's cushions up)
    const size = 1.16; // (as broad as two hands: smaller, they were gravel from where he is seen)
    const from = r() * 6.28;
    const many = by(level, 4, 3, 0);
    for (let k = 0; k < many; k++) {
      const a = from + (k * 2 + (r() < 0.3 ? 1 : 0)) * 1.0472;
      const first = k === 0;
      if (k > 1 && r() < 0.3) continue;
      const at = first ? v(0, 0, 0) : plus(v(0, 0, 0), bearing(a), size * 1.732 * between(r, 0.98, 1.06));
      cushion(b, r, at, size * (first ? 1 : between(r, 0.74, 1)), first ? between(r, 0.56, 0.74) : between(r, 0.26, 0.56), level, from);
    }
  },
};
/** The lichen that stands along the sides of six-sided cells, as a comb's walls do: one cell or some of them together, and here and there a wall that never was built. */
const combs: Form = {
  variants: [5, 3, 2], stiff: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['comb'], 2, 0.9, 0.8, 0, 1, { light: FOOT, flex: 0, flutter: 0 });
    const size = 0.62;
    const cells = by(level, 4, 2, 0);
    for (let c = 0; c < cells; c++) {
      const a = (c - 1) * 1.0472 + 0.5236;
      const mid = c ? plus(v(0, 0, 0), bearing(a), size * 1.732) : v(0, 0, 0);
      for (let k = 0; k < 6; k++) {
        if (r() < (c ? 0.34 : 0.16)) continue;
        const turn = k * 1.0472 + 0.5236;
        const high = between(r, 0.5, 1) * (c ? 0.72 : 1);
        b.card(plus(plus(mid, bearing(turn), size * 0.866), UP, -0.06), turn, high, 0.1 * high, size * 0.54, 'comb', by(level, 2, 1, 1), { light: [0.5, 1.08], flex: 0, flutter: 0 });
      }
    }
  },
};
const grass: Form = {
  variants: [5, 3, 2], uneven: 0.1,
  make(b, level, r, n) {
    stand(b, r, n % 2 ? ['grass', 'heads'] : ['heads', 'grass'], by(level, 4, 2, 2), by(level, 0.4, 0.46, 0.66), 1, 0.16, by(level, 4, 2, 1), { light: [0.32, 0.96], flex: 0.6, flutter: 0 });
  },
};
/** Bare branches in angles of sixty degrees, and on them the plates, all of them turned the same way. */
const plates: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, bows: true,
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['plates'], 2, 0.62, 1.02, 0.04, 1, { light: FOOT, ...STIFF });
    const arms = by(level, 7, 5, 0);
    const from = r() * 6.28;
    for (let k = 0; k < arms; k++) {
      const yaw = from + k * 1.0472 + between(r, -0.1, 0.1);
      const [out, high] = [between(r, 0.22, 0.5) * (k === 6 ? 0.2 : 1), between(r, 0.55, 0.9)];
      const knee = plus(v(0, high * 0.42, 0), bearing(yaw), out * 0.72);
      const line = [v(0, -0.03, 0), knee, plus(plus(knee, UP, high * 0.58), bearing(yaw), out * 0.28)];
      b.tube(line, tapered(0.02, 0.009), by(level, 4, 2, 2), 'bark', { light: [0.62, 0.98], ...STIFF });
      for (let q = 0; q < by(level, 5, 3, 0); q++) {
        const t = 0.35 + 0.65 * (q / by(level, 4, 2, 1));
        const at = plus(plus(knee, UP, high * 0.58 * t), bearing(yaw + (q % 2 ? 1.2 : -1.2)), 0.07 + 0.05 * (1 - t));
        b.face(at, unit(v((r() - 0.5) * 0.5, 0.7, 1)), by(level, 0.1, 0.14, 0) * (1.25 - 0.5 * t) * between(r, 0.8, 1.15), q % 3 === 1 ? 'plate' : 'glassy', { ...STIFF, light: [0.5 + 0.28 * t, 0.56 + 0.34 * t] }, r() * 6.28);
      }
    }
  },
};
/** The seeds' clock: a stalk and a ball of spokes; the half of it that the gust took stands in the air beside it. */
const clock: Form = {
  variants: [5, 3, 2], stiff: true, bows: true, casts: true,
  make(b, level, r, n) {
    if (level === 2) return void stand(b, r, ['clocks'], 2, 0.56, 1.05, 0.03, 1, { light: FOOT, ...STIFF });
    const blown = n % 3 !== 0;
    const ball = between(r, 0.2, 0.25);
    const top = v((r() - 0.5) * 0.08, 1 - ball, 0.05);
    b.tube([v(0, -0.02, 0), v(0.02, 0.5, 0.01), top], tapered(0.013, 0.009), by(level, 4, 3, 2), 'bark', { light: [0.56, 1], flex: 0.3, flutter: 0 });
    const cards = by(level, 4, 2, 0);
    for (let k = 0; k < cards; k++) { // (the blown side is to the card's right, and that is turned down the wind: +z)
      const turn = blown ? Math.PI * 0.5 + (k - (cards - 1) / 2) * 0.5 : (k * Math.PI) / cards;
      const side = blown ? bearing(turn - Math.PI / 2) : bearing(turn);
      b.strip([plus(top, UP, -ball), plus(top, UP, ball)], () => ball, side, blown ? 'half' : 'clock', { light: [0.9, 1.05], flex: 0.3, flutter: 0, normal: unit(plus(UP, bearing(turn), 0.5)) });
    }
    if (!blown) b.face(top, UP, ball, 'clock', { light: [0.9, 1], flex: 0.3, flutter: 0 });
    else for (let k = 0; k < by(level, 11, 4, 0); k++) {
      const t = r();
      const at = v(top.x + (r() - 0.5) * (0.2 + 0.5 * t), top.y + (r() - 0.35) * (0.24 + 0.3 * t), top.z + 0.14 + 0.95 * t);
      b.card(at, r() * 6.28, 0.13, (r() - 0.5) * 0.12, 0.05, 'seed', 1, { light: [1, 1.05], flex: 0.1, flutter: 0 }, r() * 3);
    }
    for (let k = 0; k < by(level, 6, 3, 0); k++) b.card(v(0, -0.02, 0), r() * 6.28, between(r, 0.12, 0.24), between(r, 0.1, 0.2), 0.035, 'leaf', 2, { light: [0.45, 0.9], ...STIFF });
  },
};
/** One plant, and the hour it is for this one of them: from the sprout to the dry stalk. */
const hours: Form = {
  variants: [12, 12, 2], bows: true, uneven: 0.04,
  make(b, level, r, n) {
    if (level === 2) return void stand(b, r, ['hours'], 2, 1.1, 1.05, 0.02, 1, { light: FOOT, ...STIFF }, 0.1);
    const high = [0.12, 0.34, 0.6, 0.74, 0.8, 0.84, 0.84, 0.82, 0.8, 0.78, 0.76, 0.6][n]!;
    const dry = n > 8;
    for (let k = 0; k < by(level, n ? 6 : 3, 3, 0); k++) {
      const yaw = k * 2.39996 + 0.4;
      const long = (n ? between(r, 0.24, 0.38) : 0.16) * (dry ? 0.8 : 1);
      b.strip([0, 0.5, 1].map((t) => plus(v(0, long * (dry ? 0.4 * t * (1 - t) : 0.75 * t ** 0.8), 0), bearing(yaw), long * t)), () => by(level, 0.055, 0.08, 0), bearing(yaw + 1.57), 'leaf', { light: dry ? [0.4, 0.66] : [0.42, 0.94], ...STIFF, normal: unit(plus(UP, bearing(yaw), 0.3)) });
    }
    if (n === 0) return;
    const top = n === 11 ? v(0, high * 0.42, 0.42) : v(0, high, 0.04);
    b.tube(n === 11 ? [v(0, -0.02, 0), v(0, high * 0.6, 0.03), v(0, high * 0.72, 0.2), top] : [v(0, -0.02, 0), v(0.015, high * 0.5, 0.01), top], tapered(0.014, 0.009), by(level, 4, 3, 2), 'bark', { light: [0.6, 1.1], ...STIFF });
    const flower = (count: number, long: number, half: number, open: number, light: readonly [number, number]): void => void b.bloom(top, UP, count, long, half, open, 'petal', by(level, 3, 2, 1), { light, flex: 0.3, flutter: 0 });
    if (n < 2) return;
    if (n < 4) flower(4, 0.13 + 0.03 * n, 0.045, 0.05 + 0.1 * (n - 2), [0.6, 0.94]);
    else if (n < 7) {
      flower(6, 0.25, 0.085, 0.35 + 0.28 * (n - 4), [0.66, 1.1]);
      if (level === 0) flower(5, 0.17, 0.06, 0.2 + 0.24 * (n - 4), [0.7, 1.05]);
      b.face(plus(top, UP, 0.045), UP, 0.05, 'pod', { tint: GOLD_TINT, light: [1, 1], flex: 0.3, flutter: 0 });
    } else if (n < 9) {
      flower(n === 7 ? 4 : 1, 0.22, 0.08, 1.25, [0.6, 1]);
      b.face(plus(top, UP, 0.04), UP, 0.055, 'pod', { tint: GOLD_TINT, light: [0.9, 0.9], flex: 0.3, flutter: 0 });
      for (let k = 0; k < by(level, n === 7 ? 3 : 7, 2, 0); k++) adrift(b, r, [(r() - 0.5) * 0.3, high * between(r, 0.16, 0.95), 0.08 + 0.42 * r()], 0.19, 0.07, 'petal');
    } else {
      b.bloom(top, n === 11 ? v(0, -0.7, 0.7) : UP, 3, 0.19, 0.075, n === 10 ? 0.4 : 0.1, 'pod', 2, { light: [0.66, 1], flex: 0.3, flutter: 0 });
      if (n === 10) for (let k = 0; k < by(level, 12, 4, 0); k++) adrift(b, r, [(r() - 0.5) * 0.3, high + between(r, 0.06, 0.34), 0.05 + 0.55 * r() ** 1.4], 0.07, 0.03, 'seed');
    }
  },
};
const GOLD_TINT = [1.05, 0.8, 0.42] as const;
/** A sapling the gust took every leaf of: they are in the air down the wind of it, thick by its boughs and thin where the first of them had got to, and some lie. */
const flight: Form = {
  variants: [4, 3, 2], bows: true, casts: true,
  make(b, level, r) {
    if (level === 2) { // (its picture has the way the leaves went to its right)
      for (const turn of [0.14, -0.2]) b.strip([v(Math.sin(turn) * 0.44, 0, 0.44), v(Math.sin(turn) * 0.44, 1.03, 0.44)], () => 0.96, unit(v(Math.sin(turn), 0, 1)), 'flights', { light: FOOT, ...STIFF, normal: unit(v(1, 1, 0)) });
      return;
    }
    const trunk = [v(0, -0.03, 0), v(0.02, 0.3, 0.02), v(-0.01, 0.62, 0.06), v(0.02, 1, 0.13)];
    b.tube(trunk, tapered(0.026, 0.006), by(level, 6, 4, 3), 'bark', { light: [0.6, 1], flex: 0.3, flutter: 0 });
    const boughs = by(level, 11, 6, 0);
    for (let k = 0; k < boughs; k++) {
      const t = 0.26 + 0.66 * (k / boughs);
      const yaw = k * 2.39996;
      const long = 0.36 * (1.1 - t) + 0.07;
      const at = v(0, t, 0.03 + 0.08 * t);
      const end = plus(plus(plus(at, UP, long * 0.62), bearing(yaw), long), v(0, 0, 1), 0.07);
      b.tube([at, plus(plus(at, UP, long * 0.2), bearing(yaw), long * 0.55), end], tapered(0.011, 0.003), by(level, 3, 2, 2), 'bark', { light: [0.7, 1.04], flex: 0.3, flutter: 0 });
    }
    const n = by(level, 74, 26, 0);
    for (let k = 0; k < n; k++) {
      const t = r() ** 1.25;
      const y = between(r, 0.3, 1.02) * (1 - 0.62 * t) + 0.04;
      adrift(b, r, [(r() - 0.5) * (0.5 + 0.35 * t), y, -0.12 + 1.75 * t], by(level, 0.088, 0.13, 0) * between(r, 0.8, 1.25), by(level, 0.024, 0.036, 0), 'leaf', { light: k % 4 ? [0.96, 1.08] : [0.66, 0.8] });
    }
  },
};
const lichen: Form = {
  variants: [3, 2, 2],
  make(b, level, r) { stand(b, r, ['lichen'], by(level, 3, 2, 2), 0.36, 1, 0.1, 1, { light: FOOT, ...STIFF }); },
  drape: draped({ cell: 'lichen', half: [0.3, 0.2], sprays: 5, out: 0.14, part: { u: [0, 1], v: [0, 0.5] } }),
};

export const PALE_LATTICE_FORMS: Family = {
  region: 'pale_lattice', sheet: SHEET, paint,
  forms: { moss, combs, grass, plates, clock, hours, flight, lichen },
  tones: [[1, 0.98, 0.94], [0.93, 0.95, 0.99]] as readonly [RGB, RGB],
};
