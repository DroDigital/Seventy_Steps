/**
 * What grows on the grassy level of K'n-yan (2027-01-01; docs/FLORA.md, "K'n-yan's planting plan"): one family, older than there are leaves that bow. The light comes down on it evenly from a whole roof and
 * there has never been a wind, so all of it stands plumb and is the same on every side. Three strokes: the wheel (leaves in level whorls, one over the other up a stem), the flute (a ribbed and jointed
 * column), the dish (a flower that looks straight up). Grey verdigris, bone, one pale blue, and the old gold of the gorse. Each is one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { cells, clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';
import { turned, type Ring, type Turned } from '../turned';

const [DEEP, MID, TIP] = [hex('#26312d'), hex('#57695c'), hex('#a3b39c')];
const [NIGHT, BLUE, SKY] = [hex('#3d4d76'), hex('#7f95c1'), hex('#c8d6e9')];
const BONE = hex('#d6d2bd');
const [RUST, GOLD, STRAW] = [hex('#4c3f28'), hex('#bf861f'), hex('#e6c878')];
const BLOOM = hex('#ecc65a'); // (the roof's blue takes half the yellow out of it)

const TURN = Math.PI * 2;
const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();

/** A leaf of a whorl: its rib pale and sunk, its one half in its own shade, its tip silvered. */
const blade = (k = 1, from = 0, to = 1): Paint => (t, s) => {
  const h = from + (to - from) * t;
  const c = h < 0.5 ? mixed(DEEP, MID, h * 2) : mixed(MID, TIP, h * 2 - 1);
  const a = Math.abs(s);
  return lit(c, k * (a < 0.16 ? 1.24 : s > 0 ? 1.06 : 0.84) * (a > 0.84 ? 0.8 : 1));
};
/** A petal of the blue flower: night in its throat, its veins drawn from it, its rim pale. */
const petal = (k = 1, pale = 0): Paint => (t, s) => {
  const a = Math.abs(s);
  const c = mixed(mixed(lit(NIGHT, 0.7), BLUE, Math.min(1, t * 1.5)), SKY, Math.min(1, pale + 1.25 * Math.max(0, t - 0.5) + 0.35 * Math.max(0, a - 0.35)));
  const vein = a < 0.08 || Math.abs(a - 0.4) < 0.06 ? 0.86 : 1;
  return lit(c, k * vein * (s > 0 ? 1.06 : 0.86) * (a > 0.9 && t < 0.86 ? 0.7 : 1));
};
/** A column's side: ribs and grooves, a dark ring and a pale one at each joint. */
const flute = (joints: number, ribs: number, foot: RGB, top: RGB, k = 1): Paint => (t, s) => {
  const age = t * joints;
  const f = age % 1;
  const groove = Math.abs(Math.sin((s + 1) * 0.5 * Math.PI * ribs));
  const c = mixed(foot, top, t);
  return lit(f > 0.9 ? mixed(c, BONE, 0.45) : f < 0.07 ? mixed(c, DEEP, 0.7) : c, k * (0.72 + 0.36 * groove) * (1.08 - 0.3 * Math.abs(s + 0.25)));
};

const SIZES = {
  frond: [128, 512], spire: [128, 512],
  reed: [64, 256], cane: [64, 256], thread: [64, 256], vine: [128, 256], bole: [128, 256],
  wheel: [256, 256], wheelet: [256, 256], spokes: [256, 256], moss: [256, 256], dish: [256, 256], mat: [256, 256], sward: [256, 256], tails: [256, 256], dials: [256, 256], gorse: [256, 256], cycads: [256, 256],
  star: [128, 128], spires: [256, 512],
} as const;
const SHEET = layOut(SIZES);

/** A whorl from above: `n` leaves, as even as spokes are, and as worn as leaves are. */
function whorl(p: Pen, r: Rng, at: Point, n: number, long: number, wide: number, turn: number, k = 1, from = 0.05, to = 1): void {
  for (let q = 0; q < n; q++) p.petal(at, turn + ((q + (r() - 0.5) * 0.12) / n) * TURN, long * between(r, 0.88, 1), wide * between(r, 0.88, 1.1), blade(k * between(r, 0.88, 1.06), from, to), (r() - 0.5) * 0.05, 0.5, 0.34);
}
/**
 * The flower from above: petals that part before their ends, so that the dark under it is seen between them, a throat of night, and a bone boss in it. (2027-01-02: two rows of petals
 * lay so close over each other that it was a blue scale, and a bed of them a fish's side.)
 */
function dishOn(p: Pen, r: Rng, at: Point, n: number, long: number, k = 1, pale = 0): void {
  const turn = r() * TURN;
  for (let q = 0; q < n; q++) {
    const way = turn + ((q + (r() - 0.5) * 0.16) / n) * TURN;
    p.petal(at, way, long * between(r, 0.9, 1), long * (2.05 / n) * between(r, 0.92, 1.06), petal(k * between(r, 0.9, 1.06), pale), 0, 0.68, 0.36);
  }
  for (let q = 0; q < n; q++) p.petal(at, turn + ((q + 0.5) / n) * TURN, long * between(r, 0.42, 0.48), long * (0.9 / n), (t) => lit(mixed(NIGHT, BLUE, 0.5 * t), k * (0.62 + 0.3 * t)), 0, 0.5, 0.5);
  p.disc(at, long * 0.25, (out) => lit(mixed(NIGHT, DEEP, 0.4 * out), k * 0.5));
  p.disc(at, long * 0.18, (out, a) => lit(mixed(BONE, GOLD, 0.75 * out ** 2), k * (1.14 - 0.3 * out + 0.12 * Math.sin(a * 9))));
}
/** A whorl seen from its side: a shallow cup of leaves. */
function cup(p: Pen, r: Rng, x: number, y: number, half: number, rise: number, k: number, n = 7): void {
  for (let q = 0; q < n; q++) {
    const s = (q / (n - 1)) * 2 - 1;
    const back = q % 2 === 0;
    p.stroke(bow([x, y], [x + s * half, y + rise * (back ? 1 : 0.55) * (0.5 + 0.5 * Math.abs(s)) * between(r, 0.85, 1.15)], -0.1 * Math.sign(s), 5), (t) => (1 - t ** 3) * Math.max(1.5, half * 0.1) + 0.4, blade(k * (back ? 0.78 : 1), 0.1, 1));
  }
}
const shaft = (p: Pen, x: number, high: number, half: number, k: number, joints = 6, lean = 0): void => void p.stroke([[x, -2], [x + lean, high]], tapered(half, half * 0.6), flute(joints, 2, DEEP, MID, k));

/** A bloom from its side, looking up: the far petals over the rim, the near ones under it. */
function bowlOn(p: Pen, r: Rng, x: number, y: number, half: number, k: number): void {
  for (const [row, drop, shade] of [[7, 0.34, 0.8], [6, 0.1, 1.05]] as const) for (let q = 0; q < row; q++) {
    const s = (q / (row - 1)) * 2 - 1;
    p.petal([x, y], s * 1.34 + (r() - 0.5) * 0.06, half * (0.62 + 0.38 * Math.abs(s)) * (1 - drop * (1 - Math.abs(s))), half * 0.26, petal(k * shade), s * 0.18, 0.62, 0.4);
  }
}

function paint(b: Brush): void {
  const r = createRng(80923);
  b.wither = hex('#5f5740');
  const wheel = b.pen('wheel');
  whorl(wheel, r, [128, 128], 9, 124, 21, 0.2, 0.84, 0, 0.9);
  whorl(wheel, r, [128, 128], 9, 74, 15, 0.55, 1.05, 0.1, 1);
  wheel.disc([128, 128], 9, (out) => lit(mixed(TIP, DEEP, out), 1));
  const wheelet = b.pen('wheelet');
  whorl(wheelet, r, [128, 128], 14, 124, 12, 0, 0.84, 0, 0.9);
  whorl(wheelet, r, [128, 128], 11, 82, 11, 0.3, 1.04, 0.1, 1);
  const spokes = b.pen('spokes');
  for (let q = 0; q < 30; q++) {
    const a = ((q + (r() - 0.5) * 0.2) / 30) * TURN;
    const long = 124 * between(r, 0.86, 1);
    spokes.stroke([[128, 128], [128 + Math.sin(a) * long * 0.5, 128 + Math.cos(a) * long * 0.5], [128 + Math.sin(a) * long, 128 + Math.cos(a) * long]], tapered(4.4, 3), (t, s) => lit(t * 9 % 1 > 0.84 ? mixed(MID, BONE, 0.5) : mixed(DEEP, mixed(MID, TIP, 0.6), 0.25 + 0.75 * t), (s > 0 ? 1.06 : 0.86) * (q % 2 ? 1 : 0.86)));
  }
  painted(b, 'moss', (x, y) => { // cushions grown against each other in the joints of a pavement: of star-heads, each a light in its own dark
    const d = Math.hypot(x, y) / 126;
    const [u, w] = [x + 300, y + 300];
    const rim = 0.8 + 0.2 * clouds(u, w, 40, 3);
    const cover = ramp(rim + 0.015, rim - 0.015, d);
    if (cover <= 0) return null;
    const big = cells(u, w, 46, 5, 0.8);
    const head = cells(u, w, 6.4, 7, 0.85);
    const swell = ramp(0.75, 0.1, big.near);
    const old = ramp(0.62, 0.8, clouds(u, w, 52, 13));
    return [lit(mixed(mixed(DEEP, mixed(MID, hex('#8d9a6c'), 0.45), 0.2 + 0.8 * swell), hex('#8b8258'), 0.5 * old), (0.66 + 0.5 * ramp(0.6, 0.1, head.near)) * (0.8 + 0.32 * swell)), cover];
  }, [128, 128], 128);
  dishOn(b.pen('dish'), r, [128, 128], 8, 124);
  dishOn(b.pen('star'), r, [64, 64], 6, 61, 1.05, 0.34);
  const reed = b.pen('reed');
  reed.stroke([[32, -4], [32, 260]], () => 40, (t, s) => flute(7, 5, lit(DEEP, 1.1), mixed(MID, TIP, 0.35))(t, s));
  const cane = b.pen('cane');
  for (let k = 0; k < 11; k++) for (const side of [-1, 1]) {
    const y = 8 + k * 23 + (side > 0 ? 11 : 0);
    cane.petal([32, y], side * 1.25, between(r, 15, 21), 4.2, (t) => lit(mixed(hex('#6b5638'), STRAW, t * 0.8), side > 0 ? 1 : 0.8), 0, 0.1, 0.9);
  }
  cane.stroke([[32, -4], [32, 260]], () => 8.5, (t, s) => lit(mixed(hex('#3d3428'), hex('#7d6c4c'), 0.5 - 0.5 * s), 0.9 + 0.2 * Math.sin(t * 60)));
  const thread = b.pen('thread');
  thread.stroke([[32, -2], [32, 258]], () => 2, () => lit(MID, 0.9));
  for (let k = 0; k < 11; k++) cup(thread, r, 32, 6 + k * 23, between(r, 19, 27), 11, 0.8 + 0.3 * (k % 2), 5);
  const vine = b.pen('vine');
  vine.stroke([[64, -2], [64, 258]], () => 4.5, flute(6, 2, hex('#544a38'), hex('#7b7050')));
  for (let k = 0; k < 6; k++) { // at each joint a wheel laid flat to the stone, and at some a flower
    const at: Point = [64, 21 + k * 42.6];
    whorl(vine, r, at, 7, between(r, 40, 54), 11, k * 0.45, 0.82 + 0.1 * (k % 3), 0.05, 1);
    if (k % 3 === 1) dishOn(vine, r, [at[0] + between(r, -5, 5), at[1] + 3], 7, 22);
  }
  const bole = b.pen('bole'); // the scars its leaves have left, in courses
  bole.stroke([[64, -4], [64, 260]], () => 74, () => hex('#3b3830'));
  for (let y = 0; y < 15; y++) for (let x = -1; x < 6; x++) {
    const at: Point = [x * 26 + (y % 2) * 13 + 6, y * 18.5];
    bole.petal(at, 0, 25, 11, (t, s) => lit(mixed(hex('#4f4a3e'), hex('#9b9178'), t), (s > 0 ? 1.05 : 0.8) * between(r, 0.96, 1.04)), 0, 0.5, 0.6);
  }
  const frond = b.pen('frond'); // stiff, its leaflets set as the teeth of a comb are, one here and there broken out
  for (let k = 0; k < 44; k++) for (const s of [-1, 1]) {
    const t = k / 44;
    if (r() < 0.05) continue;
    const long = 62 * Math.min(1, 0.35 + t * 4) * (1 - 0.72 * t ** 2.2) * between(r, 0.92, 1);
    frond.petal([64, 14 + t * 476], s * (1.16 - 0.5 * t), long, 6.2, blade((s > 0 ? 1.04 : 0.8) * between(r, 0.9, 1.06), 0.15, 0.8 + 0.2 * t), s * 0.06, 0.4, 0.7);
  }
  frond.stroke([[64, -2], [64, 496]], tapered(5.5, 1.6), (t, s) => lit(mixed(hex('#6f6a4e'), BONE, 0.3 + 0.3 * t), s > 0 ? 1.06 : 0.84));
  const spire = b.pen('spire'); // whorl on whorl, and in the axil of each a ring of flowers, opened from the foot up
  spire.stroke([[64, -2], [64, 496]], tapered(13, 4), flute(16, 3, DEEP, MID));
  for (let k = 21; k >= 0; k--) {
    const t = k / 21;
    const [y, half] = [18 + t * 462, 58 * (1 - 0.74 * t ** 1.3)];
    cup(spire, r, 64, y, half, 15 * (1 - 0.5 * t), 0.72 + 0.3 * (k % 2), 9);
    if (k > 3) for (let q = -2; q <= 2; q++) if (Math.abs(q) * 9 < half * 0.7) {
      const at: Point = [64 + q * half * 0.24 + between(r, -2, 2), y + 11 - Math.abs(q) * 1.5];
      if (t < 0.8) p_star(spire, r, at, 8.4 * (1 - 0.35 * t), 0.95);
      else spire.disc(at, 4.2 * (1.5 - t), (out) => lit(mixed(BLUE, NIGHT, out), 0.95));
    }
  }
  far(b, r);
  b.mottle(0.13);
}
const p_star = (p: Pen, r: Rng, at: Point, long: number, k: number): void => {
  const turn = r() * 6;
  for (let q = 0; q < 6; q++) p.petal(at, turn + (q / 6) * TURN, long * between(r, 0.85, 1.05), long * 0.34, petal(k, 0.2), 0, 0.6, 0.5);
  p.disc(at, long * 0.2, () => lit(BONE, k));
};

/** What is seen from afar: a rank of each from the side, in one picture. */
function far(b: Brush, r: Rng): void {
  const mat = b.pen('mat');
  for (let k = 0; k < 46; k++) {
    const [a, d] = [k * 2.399, Math.sqrt((k + 0.5) / 46) * 104];
    whorl(mat, r, [128 + Math.sin(a) * d, 128 + Math.cos(a) * d], 7, between(r, 20, 27), 6.5, r() * 6, 0.74 + 0.32 * r(), 0.05, 0.95);
  }
  const sward = b.pen('sward');
  for (let k = 0; k < 34; k++) {
    const [x, high, m] = [8 + ((k * 89) % 240), between(r, 110, 244) * (k < 16 ? 1 : 0.72), 0.58 + 0.46 * (k / 34)];
    shaft(sward, x, high, 2.4, m);
    for (let y = high; y > 26; y -= between(r, 34, 46)) cup(sward, r, x, y, between(r, 19, 26), 12, m, 5);
  }
  const tails = b.pen('tails');
  for (let k = 0; k < 13; k++) {
    const [x, high, m] = [14 + ((k * 5) % 13) * 19, between(r, 150, 250) * (k < 6 ? 1 : 0.76), 0.6 + 0.44 * (k / 13)];
    shaft(tails, x, high, 4.6, m, 8);
    for (let n = 1; n < 9; n++) {
      const t = n / 9;
      const half = 27 * (1 - 0.72 * t);
      for (const s of [-1, -0.55, 0.5, 1]) tails.stroke(bow([x, high * t], [x + s * half, high * t + 15 * (1.2 - t)], -0.16 * Math.sign(s), 4), tapered(2.1, 1.2), (q) => lit(mixed(MID, TIP, 0.2 + 0.7 * q), m * (Math.abs(s) < 0.6 ? 0.8 : 1)));
    }
    tails.petal([x, high - 6], 0, 22, 4, () => lit(mixed(MID, BONE, 0.5), m));
  }
  const dials = b.pen('dials');
  for (let k = 0; k < 15; k++) {
    const [x, high, m] = [18 + ((k * 4) % 15) * 15.6, between(r, 130, 234) * (k < 7 ? 1 : 0.74), 0.62 + 0.42 * (k / 15)];
    shaft(dials, x, high, 2.6, m, 7);
    for (const t of [0.3, 0.58]) cup(dials, r, x, high * t, 20 * (1.2 - t), 10, m, 7);
    bowlOn(dials, r, x, high - 3, between(r, 19, 25), m);
  }
  const gorse = b.pen('gorse');
  for (let k = 0; k < 74; k++) { // every shoot of it straight, every shoot of it thorns, and flowered from the middle up
    const s = ((k * 31) % 74) / 73 * 2 - 1;
    const [foot, top, m]: [Point, Point, number] = [[128 + s * 70, between(r, -2, 60)], [128 + s * 116 + between(r, -8, 8), between(r, 120, 246) * (1 - 0.3 * s * s)], 0.56 + 0.5 * (k / 74)];
    gorse.stroke([foot, top], tapered(2.6, 1.5), (t) => lit(mixed(DEEP, MID, 0.3 + t * 0.7), m));
    for (let t = 0.18; t < 1; t += 0.075) for (const w of [-1, 1]) {
      const at: Point = [foot[0] + (top[0] - foot[0]) * t, foot[1] + (top[1] - foot[1]) * t];
      gorse.petal(at, w * between(r, 0.6, 1), 11, 2.2, (q) => lit(mixed(MID, TIP, q), m * (w > 0 ? 1.04 : 0.8)), 0, 0.2, 0.9);
      if (t > 0.46 && r() < 0.4 + 0.5 * t) gorse.disc([at[0] + w * between(r, 1, 7), at[1] + between(r, -4, 9)], between(r, 4, 7.6), (out) => lit(mixed(BLOOM, GOLD, out * 1.3 - 0.1), m * between(r, 0.86, 1.24)), 0.85);
    }
  }
  const cycads = b.pen('cycads');
  for (const [x, high, m] of [[66, 96, 0.72], [190, 122, 0.84], [126, 64, 1.02]] as const) {
    cycads.stroke([[x, -2], [x, high]], tapered(13, 10), (t, s) => lit(mixed(hex('#3b3830'), hex('#8b8069'), Math.abs(Math.sin(t * 24 + s * 2))), m * (1 - 0.3 * s)));
    for (let q = 0; q < 15; q++) {
      const s = (q / 14) * 2 - 1;
      const line = bow([x, high], [x + s * 64, high + 74 - 62 * Math.abs(s) ** 1.6 + between(r, -6, 6)], -0.2 * s, 9);
      cycads.stroke(line, (t) => 5.6 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) + 0.6, (t, e) => lit(mixed(MID, TIP, 0.2 + 0.6 * t), m * (q % 2 ? 0.8 : 1) * (Math.abs(e) < 0.2 ? 1.2 : 0.9) * (Math.sin(t * 90) > -0.2 ? 1 : 0.66)));
    }
  }
  const spires = b.pen('spires');
  for (const [x, high, m] of [[52, 470, 0.8], [204, 392, 0.78], [128, 500, 1]] as const) {
    shaft(spires, x, high, 7, m, 14);
    for (let k = 19; k >= 1; k--) {
      const t = k / 20;
      const half = 44 * (1 - 0.74 * t ** 1.3);
      cup(spires, r, x, high * t, half, 13, m * (0.76 + 0.3 * (k % 2)), 7);
      if (k > 4) for (const q of [-0.5, 0, 0.5]) spires.disc([x + q * half * 0.8, high * t + 9], 5 * (1.25 - 0.6 * t), (out) => lit(mixed(SKY, BLUE, 0.3 + out), m), 0.7);
    }
  }
}

const STILL: Make = { flex: 0.3, flutter: 0 };
const LIT: V3 = v(0, 1, 0);
const upright = (o: Turned): Turned => ({ flex: 0.3, ...o });

/** A whorl: a shallow cone of leaves about the stem at `at`, its rim `rise` over its middle. */
function wheelAt(b: Sprout, at: V3, r: number, rise: number, sides: number, cell: string, turn: number, light: number, o: Partial<Turned> = {}): void {
  const spin = turn % 1;
  turned(b, SHEET, at, [[0, 0], [r, rise]], sides, upright({ cell, disc: true, arc: [spin, spin + 1], map: undefined, light: (_, t) => light * (0.82 + 0.22 * t), up: 1.1, ...o }));
}
/** A level picture of a whorl, for the lower drawings: one square. */
const flat = (b: Sprout, at: V3, r: number, cell: string, turn: number, light: number): void => void b.face(at, LIT, r, cell, { ...STILL, light: [light, light], normal: LIT }, turn);

/** What closes the ground: stems no thicker than a thread, and on each two or three wheels. */
const sward: Form = {
  variants: [6, 4, 3], uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.35, 2.4]) b.card(plus(v(0, -0.05, 0), bearing(turn * 2), 0.5), turn, 1, 0.25, 2.3, 'sward', 1, { ...STILL, light: [0.55, 1.34] });
      b.face(v(0, 0.45, 0), LIT, 3.6, 'mat', { flex: 0, light: [1, 1] }, r() * 6);
      return;
    }
    const n = level === 0 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const [turn, out] = [k * 2.3 + r(), k === 0 ? 0.1 : between(r, 0.55, 0.95)];
      const high = k === 0 ? 1 : between(r, 0.6, 0.95);
      const foot = plus(v(0, 0, 0), bearing(turn), out * (level ? 1.5 : 1));
      const half = (level === 0 ? 0.72 : 1.25) * between(r, 0.9, 1.15);
      wheelAt(b, plus(foot, LIT, high * 0.9), half * 0.78, 0.13, level === 0 ? 6 : 4, 'wheel', r(), 1.04);
      if (level === 0) wheelAt(b, plus(foot, LIT, high * 0.5), half, 0.16, 5, 'wheelet', r(), 0.74);
      else flat(b, plus(foot, LIT, high * 0.45), half * 1.2, 'wheelet', r() * 6, 0.66);
    }
    for (let k = 0; k < (level === 0 ? 2 : 1); k++) b.card(plus(v(0, -0.05, 0), bearing(r() * 6), 0.2), r() * 6, 0.95, 0.06, level === 0 ? 0.6 : 1, 'sward', 1, { ...STILL, light: [0.5, level === 0 ? 1.06 : 1.22] });
  },
};

const moss: Form = {
  variants: [4, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const big = [3.4, 4.6, 9][level]!;
    if (level === 2) b.face(v(0, 0.5, 0), LIT, big, 'moss', { flex: 0, light: [0.95, 0.95] }, r() * 6);
    else for (let k = 0; k < (level === 0 ? 2 : 1); k++) {
      const wide = big * (k ? 0.6 : 1);
      turned(b, SHEET, k ? plus(v(0, 0.1, 0), bearing(r() * 6), big * 0.8) : v(0, 0, 0), [[wide, -0.25], [wide * 0.55, 0.75], [0, 1]], level === 0 ? 8 : 5, { cell: 'moss', disc: true, flex: 0, light: (_, t) => 0.8 + 0.22 * t });
    }
  },
};

/** The bluish flowers of the plain: a few dishes at their own heights over a wheel of leaves. */
const bluets: Form = {
  variants: [6, 4, 3], uneven: 0.08,
  make(b, level, r) {
    const n = [3, 3, 3][level]!;
    const wide = [1, 1.35, 3][level]!;
    if (level < 2) flat(b, v(0, 0.3, 0), 0.95 * wide, 'wheel', r() * 6, 0.78);
    else b.face(v(0, 0.35, 0), LIT, 3.2, 'mat', { flex: 0, light: [0.8, 0.8] }, r() * 6);
    for (let k = 0; k < n; k++) {
      const [turn, out] = [k * 2.399 + r() * 0.5, k === 0 ? 0.14 : between(r, 0.62, 0.98) * (level === 2 ? 2.6 : wide)];
      const at = plus(v(0, k === 0 ? 1 : between(r, 0.5, 0.92), 0), bearing(turn), out);
      const half = (level === 0 ? 0.37 : level === 1 ? 0.5 : 0.86) * between(r, 0.7, 1.15);
      const cell = r() < 0.3 ? 'star' : 'dish'; // (the younger ones, paler)
      if (level === 0) {
        wheelAt(b, at, half, half * 0.34, 6, cell, r(), 1.02, { heart: 0.05 });
        b.strip([v(at.x * 0.7, 0.05, at.z * 0.7), at], () => 0.018, bearing(turn + 1.5), 'reed', { ...STILL, light: [0.5, 0.9] });
      } else b.face(at, v((r() - 0.5) * 0.4, 1, (r() - 0.5) * 0.4), half, cell, { ...STILL, light: level === 1 ? [1.1, 1.1] : [1.28, 1.28], heart: level === 1 ? [0.09, 0.09] : [0.17, 0.17] }, r() * 6);
    }
  },
};

/** The same flower grown tall: a jointed stem, two wheels of leaves, and the one dish of it held up level to the roof. */
const dials: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.03, 1, 'dials', 1, { ...STILL, light: [0.5, 1.4], heart: [0, 0.13] });
      b.face(v(0, 0.86, 0), LIT, 0.34, 'dish', { ...STILL, light: [1.34, 1.34], heart: [0.17, 0.17] }, r() * 6);
      return;
    }
    const n = level === 0 ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const [turn, out] = [k * 2.399 + r() * 0.5, k === 0 ? 0 : 0.14 + 0.13 * Math.sqrt(k)];
      const high = k === 0 ? 0.96 : between(r, 0.5, 0.86);
      const foot = plus(v(0, -0.03, 0), bearing(turn), out);
      b.tube([foot, plus(foot, LIT, high)], tapered(0.016, 0.011), level === 0 ? 3 : 2, 'reed', { ...STILL, light: [0.5, 0.95] });
      wheelAt(b, plus(foot, LIT, high * 0.3), 0.17, 0.05, level === 0 ? 6 : 4, 'wheelet', r(), 0.78);
      if (level === 0) wheelAt(b, plus(foot, LIT, high * 0.62), 0.11, 0.045, 5, 'wheelet', r(), 0.95);
      const half = between(r, 0.12, 0.16);
      wheelAt(b, plus(foot, LIT, high), half, half * 0.4, level === 0 ? 8 : 5, 'dish', r(), 1.04, { heart: 0.07 });
    }
  },
};

/** Jointed rushes older than any leaf: at each joint a cup of wires, the next within it, and a pale cone at the top. */
const tails: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.09,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.03, 0.95, 'tails', 1, { ...STILL, light: [0.5, 1.42] });
      return;
    }
    const n = level === 0 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const [turn, out] = [k * 2.399 + r() * 0.5, k === 0 ? 0 : 0.2 + 0.1 * k * r()];
      const high = k === 0 ? 1 : between(r, 0.5, 0.88);
      const foot = plus(v(0, -0.03, 0), bearing(turn), out);
      b.tube([foot, plus(foot, LIT, high * 1.02)], tapered(0.026, 0.012), level === 0 ? 4 : 3, 'reed', { ...STILL, light: [0.5, 1.1] });
      const joints = level === 0 ? 6 : 4;
      for (let j = 1; j <= joints; j++) {
        const t = j / (joints + 0.8);
        wheelAt(b, plus(foot, LIT, high * (0.06 + 0.86 * t)), high * (0.23 - 0.15 * t) * (level === 0 ? 1 : 1.15), high * (0.11 - 0.03 * t), level === 0 ? 6 : 4, 'spokes', r(), 0.7 + 0.5 * t, { flex: 0.5 });
      }
      const cone = high * between(r, 0.12, 0.17);
      turned(b, SHEET, plus(foot, LIT, high * 0.97), [[0.018, 0], [0.036, cone * 0.35], [0.027, cone * 0.75], [0, cone]], level === 0 ? 5 : 3, upright({ cell: 'bole', light: (_, t) => 1.05 + 0.45 * t, tint: [1.28, 1.3, 1.22], up: 0.5 }));
    }
  },
};

/** "The gorse-grown plain of Nith." */
const gorse: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.12,
  make(b, level, r) {
    const [n, half] = [[7, 0.5], [4, 0.66], [3, 1.3]][level] as [number, number];
    for (let k = 0; k < n; k++) {
      const yaw = ((k + (r() - 0.5) * 0.4) / n) * TURN;
      const mid = k % 3 === 0;
      b.card(plus(v(0, -0.06, 0), bearing(yaw), mid ? 0.03 : 0.16 * (level === 2 ? 3 : 1)), yaw, mid ? between(r, 0.94, 1.05) : between(r, 0.66, 0.88), mid ? 0.06 : 0.3, half * between(r, 0.88, 1.1), 'gorse', level === 0 ? 2 : 1, { ...STILL, light: [0.36, 1.26] }, (r() - 0.5) * 0.5);
    }
  },
};

/** Briers: canes that leave the ground and go back to it, hoop over hoop. */
const briers: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    const n = [6, 4, 3][level]!;
    for (let k = 0; k < n; k++) {
      const yaw = (k / n) * Math.PI + between(r, -0.16, 0.16);
      const [span, high] = [between(r, 0.62, 1.15), k === 0 ? 1 : between(r, 0.5, 0.9)];
      const out = bearing(yaw);
      const mid = plus(v(0, 0, 0), bearing(yaw + 1.57), (r() - 0.5) * 0.7);
      const steps = [8, 5, 3][level]!;
      const line = Array.from({ length: steps + 1 }, (_, i) => {
        const a = (i / steps) * Math.PI;
        return plus(plus(mid, out, -Math.cos(a) * span), LIT, Math.sin(a) * high - 0.05);
      });
      const wide = [0.05, 0.075, 0.12][level]!;
      b.strip(line, () => wide, bearing(yaw + 1.57), 'cane', { ...STILL, light: [0.85, 0.85], normal: unit(plus(LIT, bearing(yaw + 1.57), 0.5)) });
      if (level < 2) b.strip(line, () => wide, (t) => plus(v(0, 0, 0), plus(plus(v(0, 0, 0), out, -Math.cos(t * Math.PI)), LIT, Math.sin(t * Math.PI))), 'cane', { ...STILL, light: [0.7, 0.7] });
      if (level < 2) for (const t of level === 0 ? [0.3, 0.5, 0.7] : [0.5]) {
        const a = t * Math.PI;
        flat(b, plus(plus(mid, out, -Math.cos(a) * span), LIT, Math.sin(a) * high - 0.03), between(r, 0.15, 0.22), 'wheel', r() * 6, 0.9);
      }
    }
  },
};

/** Older than flowers: a scarred bole, and about its head one wheel of stiff fronds, level, and turned up at their ends. */
const cycads: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    const bole = between(r, 0.34, 0.5);
    const sides = [7, 5, 3][level]!;
    turned(b, SHEET, v(0, -0.03, 0), [[0.15, 0], [0.115, bole * 0.5], [0.13, bole]], sides, upright({ cell: 'bole', light: (_, t) => 0.72 + 0.3 * t, flex: 0.05 }));
    for (const [row, n, long, lift] of level === 0 ? [[0, 13, 0.92, 0.3], [1, 7, 0.6, 0.62]] as const : level === 1 ? [[0, 9, 0.92, 0.32]] as const : [[0, 7, 0.95, 0.34]] as const) for (let k = 0; k < n; k++) {
      const yaw = ((k + (row ? 0.5 : 0) + (r() - 0.5) * 0.22) / n) * TURN;
      const out = bearing(yaw);
      const own = long * between(r, 0.9, 1.06);
      const steps = [4, 2, 2][level]!;
      const line = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        return plus(plus(v(0, bole - 0.03, 0), out, 0.07 + own * (t - 0.2 * t ** 3)), LIT, own * (lift * 1.6 * t ** 2.1 + 0.08 * t) * (1 - bole) * 1.5);
      });
      const side = bearing(yaw + Math.PI / 2);
      const o: Make = { flex: 0.3, bough: [0, 0.14], phase: k / n, light: [0.66, 1.06] };
      const half = own * [0.13, 0.17, 0.24][level]!;
      if (level === 0) b.vee(line, () => half, side, 'frond', 0.42, o);
      else b.strip(line, () => half, side, 'frond', { ...o, normal: unit(plus(LIT, out, -0.3)) });
    }
  },
};

/** A column of whorls with the blue flower in each, as high as two men. */
const spires: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.06,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.25, 2.3]) b.card(v(0, -0.02, 0), turn, 1, 0, 0.14, 'spire', 1, { ...STILL, light: [0.6, 1.2], heart: [0, 0.08] });
      return;
    }
    b.tube([v(0, -0.02, 0), v(0, 0.99, 0)], tapered(0.026, 0.008), level === 0 ? 6 : 4, 'reed', { ...STILL, light: [0.6, 1.1] });
    const many = level === 0 ? 17 : 10;
    for (let k = 0; k < many; k++) {
      const t = k / (many - 1);
      const [high, half] = [0.05 + 0.92 * t ** 0.94, 0.135 * (1 - 0.76 * t ** 1.25) * between(r, 0.92, 1.06)];
      wheelAt(b, v(0, high, 0), half, half * 0.36, level === 0 ? 7 : 5, 'wheelet', r(), 0.66 + 0.4 * t, { flex: 0.24 });
      if (t > 0.16 && t < 0.96) {
        const petals = half * 0.72;
        wheelAt(b, v(0, high + 0.013, 0), petals, petals * 0.5, level === 0 ? 6 : 4, 'dish', r(), 1, { flex: 0.24, heart: 0.06 });
      }
    }
  },
};

/** What climbs: each stem straight up the stone, a wheel at each joint. */
const vine: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'vine', half: [0.26, 0.2], sprays: 2.2, out: 0.14, part: { u: [0.1, 0.9], v: [0.02, 0.17] } }),
};

/** What hangs, plumb: from its tie (nought) down a unit. */
const threads: Form = {
  variants: [3, 3, 3], casts: true,
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.2, 1.77]) b.strip([0, 0.5, 1].map((t) => v(0, -1 + t, 0)), () => 0.1, bearing(turn + r() * 0.3), 'thread', { normal: unit(v(0.2, 1, 0.3)), light: [1, 0.72], bough: [0.24, 0], phase, flex: 0.5 });
  },
};

export const KN_YAN_FORMS: Family = {
  region: 'kn_yan',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.95, 0.99], [1.08, 1.04, 0.95]],
  forms: { sward, moss, bluets, dials, tails, gorse, briers, cycads, spires, vine, threads },
};
export type { Ring };
