/**
 * What grows in the Piping Dark (2027-01-02; docs/FLORA_OUTER.md): the reed-bed, "reeds as tall as a man, cut for flutes, and the cut ends all bleeding the same dark". One family, and one thing it all is:
 * hollow. Three strokes: the pipe (a jointed cane, by its length among others, as an organ has them), the bore (the dark one looks into, with dried blood about it), the bell (what opens at the end of a
 * pipe). Bone and straw, black-brown, and the brown-red of the cuts. The breath goes up it and over it (data/plantWays.ts `breathed`): the flutter of a point is how much of a hollow stem's face it is.
 * Each is one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { cells, clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Sprout } from '../sprout';
import { turned, type Ring, type Turned } from '../turned';

const [PITH, STRAW, BONE, PALE]: RGB[] = [hex('#3a2c1c'), hex('#8c7448'), hex('#c9b88c'), hex('#ece0bd')];
const [SOOT, CLOT, RUST]: RGB[] = [hex('#120c08'), hex('#431610'), hex('#78321f')];
const DRY: RGB = mixed(mixed(CLOT, RUST, 0.55), PITH, 0.3); // (blood that has been there a long while)
const GREY: RGB = hex('#8d8a76'); // (dried out: what swells on the ground here has none of the reeds' yellow)
const TURN = Math.PI * 2;
/** Where the ribs of a bell run about it, and how broad each is to either side (of its round). */
const RIBS = [[0.02, 0.05], [0.17, 0.032], [0.3, 0.058], [0.46, 0.03], [0.57, 0.046], [0.73, 0.056], [0.88, 0.034]] as const;
const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
const UP: V3 = v(0, 1, 0);

/** A cane's side: round, jointed, its foot dark, each joint a dark line under a pale ring; and what has run down it from the cut. */
const caneOf = (joints: number, seed: number, k = 1, drip = 0.14): Paint => (t, s) => {
  const f = (t * joints + 0.35) % 1;
  const grain = 0.94 + 0.1 * Math.sin(s * 17 + seed * 9 + t * 5);
  const round = 1.1 - 0.52 * Math.abs(s - 0.24) ** 1.5;
  const c = mixed(mixed(PITH, STRAW, ramp(0, 0.16, t)), BONE, 0.2 + 0.55 * ramp(0.1, 0.8, t) + 0.16 * Math.sin(seed * 5 + t * 7));
  const joint = f > 0.94 ? mixed(c, PALE, 0.75) : f > 0.9 || f < 0.03 ? mixed(c, PITH, 0.8) : c;
  const run = drip * (0.55 + 0.45 * Math.sin(s * 9 + seed * 3) * Math.sin(s * 4 + seed));
  const bled = drip ? ramp(1 - run, 1 - run * 0.55, t) : 0;
  return lit(mixed(joint, mixed(CLOT, SOOT, 0.3), bled * 0.9), k * round * grain);
};
const leafOf = (k = 1): Paint => (t, s) => lit(mixed(mixed(PITH, STRAW, Math.min(1, t * 3)), mixed(BONE, RUST, 0.24), t ** 1.4), k * (Math.abs(s) < 0.14 ? 1.2 : s > 0 ? 1.02 : 0.8));

const SIZES = {
  cane: [64, 512], pipe: [128, 512], leaf: [64, 256], plume: [64, 256], bell: [256, 128], throat: [256, 256], bore: [64, 64], gourd: [256, 128], bladder: [64, 64],
  mat: [256, 256], pods: [256, 256], reeds: [256, 512], rushes: [256, 256], stubs: [256, 128], horns: [256, 256], pipes: [256, 512],
} as const;
const SHEET = layOut(SIZES);

const hole = (p: Pen, at: Point, r: number, k = 1): void => {
  p.disc(at, r * 1.55, (out) => lit(mixed(PALE, STRAW, out), k), 1.3);
  p.disc(at, r, (out) => lit(mixed(SOOT, CLOT, out ** 3 * 0.7), 1), 1.35);
};
/** A cut end, as one sees it from before and a little above. */
function boreOn(p: Pen, at: Point, r: number, k = 1, flat = 1): void {
  p.disc(at, r, (out, a) => (out > 0.72 ? lit(mixed(PALE, RUST, 0.42 + 0.4 * Math.sin(a * 3 + at[0])), k) : lit(mixed(SOOT, CLOT, ramp(0.35, 0.8, out)), 1)), flat);
}
/** A cane in a far picture. */
function caneOn(p: Pen, r: Rng, x: number, high: number, half: number, k: number, lean = 0): void {
  p.stroke([[x, -3], [x + lean * 0.5, high * 0.5], [x + lean, high]], tapered(half * 1.04, half * 0.94), caneOf(Math.max(2, Math.round(high / 74)), r() * 6, k, 0.1 + 0.1 * r()));
  boreOn(p, [x + lean, high], half * 1.12, k, 0.6);
}
const strapOn = (p: Pen, r: Rng, at: Point, side: number, long: number, half: number, k: number): void => void p.stroke(bow(at, [at[0] + side * long * 0.72, at[1] + long * between(r, -0.3, 0.5)], -0.34 * side, 9), (t) => half * Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.86)) ** 0.7, leafOf(k));
/** A bell from its side, its mouth to the left or the right. */
function bellOn(p: Pen, at: Point, side: number, size: number, k: number): void {
  const mouth: Point = [at[0] + side * size * 0.62, at[1] + size * 0.5];
  p.stroke(bow(at, mouth, 0.16 * side, 8), (t) => size * (0.09 + 0.36 * t ** 2.6), (t, s) => lit(mixed(mixed(PITH, STRAW, 0.3 + t), BONE, 0.7 * t), k * (0.94 - 0.35 * s * side) * (0.9 + 0.14 * Math.sin(s * 13))));
  for (const [q, c] of [[1, mixed(STRAW, RUST, 0.35)], [0.86, mixed(CLOT, RUST, 0.6)], [0.72, CLOT], [0.58, SOOT]] as const) p.stroke([[mouth[0] - size * 0.14, mouth[1] + size * 0.38 * q], [mouth[0] + size * 0.14, mouth[1] - size * 0.38 * q]], () => size * 0.17 * q, () => lit(c, k * (q < 0.5 ? 1 : 1.1)));
}

function paint(b: Brush): void {
  const r = createRng(60331);
  b.wither = hex('#4a3320');
  const cane = b.pen('cane');
  cane.stroke([[32, -40], [32, 552]], () => 46, (t, s) => caneOf(6, 1.3, 1, 0.16)((t * 592 - 40) / 512, Math.max(-1, Math.min(1, s * 1.3))));
  for (const y of [196, 262, 330, 396]) hole(cane, [33 + between(r, -2, 2), y], 7.5);
  const pipe = b.pen('pipe');
  pipe.stroke([[64, -60], [64, 572]], () => 92, (t, s) => caneOf(5, 4.1, 1.04, 0.1)((t * 632 - 60) / 512, Math.max(-1, Math.min(1, s * 1.3))));
  pipe.stroke([[64, 66], [64, 98]], () => 25, (t) => lit(SOOT, 1 - 0.2 * t)); // the slit it speaks by, and its lips
  pipe.stroke([[40, 60], [88, 60]], () => 6.5, () => PALE);
  pipe.stroke([[64, 98], [64, 138]], (t) => 25 * (1 - t), (t) => lit(mixed(PALE, STRAW, t), 1.02));
  for (const y of [206, 262, 318, 374]) hole(pipe, [64 + between(r, -3, 3), y], 12);
  const leaf = b.pen('leaf');
  leaf.petal([32, 2], 0, 250, 15, leafOf(1.04), 0.05, 0.3, 0.3);
  const plume = b.pen('plume'); // as pale as the reed it stands on, its silk all to the one side (in rust, and so thin, it was a brown smear among them)
  for (let k = 0; k < 34; k++) {
    const [y, side] = [20 + k * 6, k % 2 ? 1 : -1];
    plume.petal([32, y], side * between(r, 0.3, 0.75), between(r, 26, 40) * (1 - 0.4 * (k / 34)), 4.4, (t) => lit(mixed(mixed(PITH, STRAW, 0.6), BONE, t), 0.8 + 0.3 * r()), side * 0.14);
  }
  plume.stroke([[32, 0], [32, 232]], tapered(2.6, 1), () => lit(STRAW, 0.8));
  painted(b, 'bell', (x, y) => { // the bell's outside: dry skin over seven ribs, none as broad as the next and hardly lighter than what is between them; only near its lip, here and there, what it has been drinking shows through
    const [u, t] = [x / 256, y / 128];
    let rib = 0;
    let first = 0;
    for (const [at, half] of RIBS) {
      const off = Math.abs(((u - at + 0.012 * Math.sin(t * 5 + at * 30) + 1.5) % 1) - 0.5);
      rib = Math.max(rib, 1 - ramp(half * 0.35, half, off));
      if (off < 0.5 / RIBS.length) first = at;
    }
    const fine = 0.5 + 0.5 * Math.sin(u * TURN * 31 + 3 * clouds(x, y, 40, 27));
    const stain = clouds(x, y * 1.4, 34, 21);
    const skin = mixed(mixed(PITH, STRAW, ramp(0, 0.34, t)), BONE, 0.14 + 0.34 * ramp(0.3, 0.95, t) + 0.3 * (stain - 0.5));
    const low = 0.5 + 0.36 * clouds(x * 1.6, 3, 11, 29) + 0.1 * first; // (how far down from the lip a vein has run)
    const vein = (1 - ramp(0.02, 0.05, Math.abs(clouds(x * 1.25, y * 0.34, 13, 23) - 0.5))) * ramp(low, low + 0.14, t);
    const lip = ramp(0.93, 0.985, t + 0.04 * (clouds(x, 5, 9, 31) - 0.5));
    return [lit(mixed(mixed(skin, BONE, 0.3 * rib), mixed(RUST, CLOT, 0.35), Math.max(0.62 * vein, 0.5 * lip)), (0.86 + 0.14 * rib) * (0.95 + 0.07 * fine)), 1];
  });
  painted(b, 'throat', (x, y) => { // and into it: a thin dry lip, rust, clotted blood, and for more than half of it the dark
    const [d, a] = [Math.hypot(x, y) / 126, Math.atan2(x, y)];
    const edge = 0.965 + 0.03 * Math.sin(a * 11) + 0.02 * Math.sin(a * 5 + 1);
    if (d > edge) return null;
    const ray = clouds(a * 26 + 90, d * 30, 7, 25);
    const q = d + (ray - 0.5) * 0.2;
    const c = q < 0.5 ? SOOT : q < 0.74 ? mixed(SOOT, CLOT, ramp(0.5, 0.7, q)) : q < 0.9 ? mixed(CLOT, DRY, ramp(0.72, 0.9, q)) : mixed(DRY, STRAW, 0.8 * ramp(0.9, 1, q));
    return [lit(c, 0.9 + 0.2 * ray), 1];
  }, [128, 128], 128);
  boreOn(b.pen('bore'), [32, 32], 31);
  painted(b, 'gourd', (x, y) => {
    const t = y / 128;
    const m = clouds(x, y, 34, 41);
    const spot = cells(x, y, 9, 43).near < 0.3;
    return [lit(mixed(mixed(PITH, SOOT, 0.3), mixed(STRAW, GREY, 0.6), ramp(0.3, 0.95, m * 0.6 + t * 0.5)), (spot ? 0.74 : 1) * (0.72 + 0.3 * t)), 1];
  });
  const gourd = b.pen('gourd');
  for (const [x, y, q] of [[128, 78, 15], [88, 62, 11], [168, 60, 11], [112, 36, 8], [148, 34, 8], [20, 70, 11], [236, 50, 9]] as const) hole(gourd, [x, y], q);
  painted(b, 'bladder', (x, y) => {
    const net = cells(x, y, 15, 51);
    return [lit(mixed(mixed(RUST, PITH, 0.6), mixed(STRAW, GREY, 0.7), ramp(0.1, 0.6, net.next - net.near)), (0.72 + 0.4 * (y / 64)) * (net.next - net.near < 0.1 ? 0.7 : 1)), 1];
  });
  painted(b, 'mat', (x, y) => { // what was cut and let lie: under it the chaff, dark and close (a hole as small as a straw is broad is a black speck that comes and goes as one walks), broken through only where a foot has been
    const [d, a] = [Math.hypot(x, y) / 126, Math.atan2(x, y)];
    const worn = clouds(x + 300, y + 300, 46, 91);
    if (d > 0.72 + 0.1 * clouds(x + 300, y + 300, 17, 93) + 0.1 * Math.sin(a * 3 + 1) || (worn > 0.84 && d > 0.24)) return null;
    const chaff = clouds(x * 0.9 + y * 0.5 + 200, (y - x * 0.4) * 3 + 400, 15, 95);
    return [lit(mixed(mixed(PITH, SOOT, 0.35), STRAW, 0.12 + 0.34 * chaff), 0.78 + 0.3 * chaff), 1];
  }, [128, 128], 128);
  const mat = b.pen('mat'); // and on that straws across each other, out over its edge, and here and there a cane
  for (let k = 0; k < 104; k++) {
    const [a, d] = [k * 2.399, Math.sqrt((k + 0.5) / 104) * 92];
    const at: Point = [128 + Math.sin(a) * d, 128 + Math.cos(a) * d];
    const way = (Math.floor(k / 9) * 0.9 + between(r, -0.35, 0.35)) % TURN;
    const long = between(r, 16, 34);
    const ends = [[at[0] - Math.sin(way) * long, at[1] - Math.cos(way) * long], [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long]] as unknown as Point[];
    const fat = k % 15 === 4;
    mat.stroke(ends, () => (fat ? 5 : between(r, 1.6, 2.8)), (t, s) => lit(mixed(mixed(PITH, STRAW, 0.35 + 0.65 * r()), BONE, 0.3 * (1 - Math.abs(s))), (0.58 + 0.4 * (k / 104)) * (1.05 - 0.3 * Math.abs(s)) * (fat && (t * 5) % 1 < 0.16 ? 0.6 : 1)));
  }
  const pods = b.pen('pods');
  for (let k = 0; k < 40; k++) {
    const [a, d] = [k * 2.399, Math.sqrt((k + 0.5) / 40) * 100];
    const q = between(r, 11, 23);
    pods.disc([128 + Math.sin(a) * d, 128 + Math.cos(a) * d], q, (out, w) => lit(mixed(mixed(GREY, STRAW, 0.3), PITH, out ** 1.6), (1.02 - 0.24 * Math.cos(w + 2.4) * out) * between(r, 0.96, 1.04) * (0.66 + 0.4 * (k / 40))));
  }
  far(b, r);
  b.mottle(0.12);
}

/** What is seen from afar: a rank of each from the side, in one picture. */
function far(b: Brush, r: Rng): void {
  const reeds = b.pen('reeds');
  for (const [n, k, top] of [[13, 0.5, 500], [11, 0.78, 440], [9, 1.02, 372]] as const) for (let i = 0; i < n; i++) { // three ranks, each by its length
    const t = i / (n - 1);
    const x = 14 + t * 228 + between(r, -4, 4);
    const high = top * (n === 11 ? 1 - 0.5 * t : 0.5 + 0.5 * t) * between(r, 0.94, 1.02);
    if (r() < 0.45) strapOn(reeds, r, [x, high * between(r, 0.35, 0.7)], r() < 0.5 ? -1 : 1, between(r, 50, 90), 5, k * 0.95);
    caneOn(reeds, r, x, Math.min(500, high), between(r, 6.4, 8.6), k * between(r, 0.9, 1.08), between(r, -7, 7));
  }
  const rushes = b.pen('rushes');
  for (let k = 0; k < 46; k++) {
    const [x, high, m] = [6 + ((k * 89) % 244), between(r, 110, 246) * (k < 24 ? 1 : 0.7), 0.5 + 0.56 * (k / 46)];
    const lean = between(r, -16, 16);
    rushes.stroke(bow([x, -2], [x + lean, high], 0.05 * Math.sign(lean), 6), tapered(3.2, 2.4), caneOf(3, k, m, 0.1));
    if (k % 3 === 0) boreOn(rushes, [x + lean, high], 3.6, m, 0.7);
  }
  const stubs = b.pen('stubs');
  for (let k = 0; k < 19; k++) caneOn(stubs, r, 10 + ((k * 7) % 19) * 13, between(r, 46, 112) * (k < 9 ? 1 : 0.66), between(r, 6, 8.5), 0.6 + 0.44 * (k / 19), between(r, -9, 9));
  const horns = b.pen('horns');
  for (let k = 0; k < 11; k++) {
    const [x, high, m] = [30 + ((k * 4) % 11) * 19, between(r, 92, 196) * (k < 5 ? 1 : 0.72), 0.6 + 0.44 * (k / 11)];
    horns.stroke(bow([x, -2], [x + 6, high], 0.05, 6), tapered(4.2, 3), caneOf(3, k, m, 0));
    if (k % 2) strapOn(horns, r, [x, high * 0.2], k % 4 === 1 ? 1 : -1, 60, 6, m * 0.9);
    bellOn(horns, [x + 6, high - 4], 1, between(r, 38, 52), m);
  }
  const pipes = b.pen('pipes');
  for (const [n, k, top, half] of [[7, 0.62, 500, 15], [6, 1, 400, 19]] as const) for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = 28 + t * 200;
    const high = top * (1 - 0.62 * Math.abs(t - (n === 7 ? 0.35 : 0.62)) ** 1.1);
    caneOn(pipes, r, x, high, half, k);
    if (n === 6) {
      pipes.stroke([[x, 42], [x, 62]], () => half * 0.55, () => SOOT);
      pipes.stroke([[x - half * 0.6, 40], [x + half * 0.6, 40]], () => 3, () => PALE);
      for (let y = 130; y < high - 60; y += 62) hole(pipes, [x, y], half * 0.3);
    }
  }
}

/** A hollow cane on `at`: `half` its breadth, its front before it, leaned `over` to its front and `aside`. The breath is in its face. */
function caneAt(b: Sprout, at: V3, high: number, half: number, sides: number, rows: number, cell: 'cane' | 'pipe', over: number, aside: number, light: number, breath: number, r: Rng): V3 {
  const axis = unit(v(aside, 1, over));
  const rings: Ring[] = Array.from({ length: rows + 1 }, (_, k) => [half * (1.1 - 0.16 * (k / rows)), (high * k) / rows]);
  const o: Turned = { cell, axis, arc: [0.5, 1.5], light: (_, t) => light * (0.5 + 0.56 * t), up: 0.2, flex: 0.55, flutter: (_, t) => breath * Math.sin(Math.PI * Math.min(1, 0.1 + t)) ** 0.5 };
  turned(b, SHEET, at, rings, sides, o);
  const top = plus(at, axis, high);
  b.face(plus(top, axis, half * 0.06), unit(v(axis.x, axis.y, axis.z + 0.75)), half * 1.22, 'bore', { light: [light * 1.1, light * 1.1], flex: 0.55, normal: UP }, r() * 6);
  return top;
}
function strapAt(b: Sprout, from: V3, yaw: number, long: number, wide: number, light: number, level: number, r: Rng): void {
  const [out, lift] = [bearing(yaw), between(r, 0.3, 0.62)];
  const line = (level === 0 ? [0, 0.3, 0.65, 1] : [0, 0.5, 1]).map((t) => plus(plus(from, out, long * t * (1 - 0.15 * t)), UP, long * (lift * t - 0.95 * t * t)));
  b.strip(line, (t) => wide * (1 - 0.4 * t), bearing(yaw + Math.PI / 2), 'leaf', { light: [light * 0.8, light * 1.1], bough: [0, 0.34], phase: r(), flex: 0.6 });
}

/** The reed: a rank of them, each shorter than the one beside it, cut; a few let stand and gone to plume. */
const reed: Form = {
  variants: [6, 4, 3], bows: true, casts: true, uneven: 0.12,
  make(b, level, r, n) {
    if (level === 2) {
      for (const [turn, k] of [[0.1, 1], [1.3, 0.94], [2.3, 0.9]] as const) b.card(plus(v(0, -0.03, 0), bearing(turn * 2.1), 0.1), turn, k, 0.03, 0.46, 'reeds', 1, { light: [0.42, 1.06], flex: 0.55 }, 0);
      return;
    }
    const flip = n % 2 ? 1 : -1;
    const many = level === 0 ? 6 : 3;
    for (let k = 0; k < many; k++) {
      const t = k / (many - 1);
      const high = 0.98 * (1 - 0.56 * t ** 0.9) * between(r, 0.95, 1.03);
      const at = v(flip * (t - 0.42) * 0.3 + between(r, -0.012, 0.012), -0.02, between(r, -0.05, 0.05) + (k % 2) * 0.05);
      const top = caneAt(b, at, high, between(r, 0.0135, 0.019) * (level ? 1.5 : 1), level === 0 ? 5 : 3, level === 0 ? 5 : 3, 'cane', between(r, -0.02, 0.07), between(r, -0.05, 0.05), between(r, 0.86, 1.1), 0.5, r);
      if (k === 1 && n % 3 === 0) for (const turn of [0, 1.5]) b.card(plus(top, UP, -0.02), 0.5 + turn * 0.2, 0.25, 0.13, 0.06, 'plume', 3, { light: [0.84, 1.1], bough: [0, 0.3], phase: 0.3, flex: 0.9 }, turn);
      if (k < (level === 0 ? 4 : 2)) strapAt(b, plus(at, UP, high * between(r, 0.3, 0.72)), flip * between(r, 0.6, 2.4) + (k % 2) * 3, between(r, 0.16, 0.3), 0.017 * (level ? 1.6 : 1), 0.95, level, r);
    }
    for (let k = 0; k < (level === 0 ? 2 : 2); k++) b.card(v(between(r, -0.1, 0.1), -0.03, -0.1 - 0.06 * k), 0.3 + k * 1.2, between(r, 0.5, 0.72), 0.02, 0.2, 'reeds', 1, { light: [0.34, 0.74], flex: 0.5, v: [0, 0.98] });
  },
};

/** What was left standing of those that were cut. */
const stubble: Form = {
  variants: [5, 3, 2], uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.06, 0), turn, 1, 0.1, 2.6, 'stubs', 1, { light: [0.5, 1], flex: 0 });
      return;
    }
    const n = level === 0 ? 6 : 0;
    for (let k = 0; k < n; k++) {
      const [turn, out] = [k * 2.399 + r(), k ? between(r, 0.3, 1.1) : 0];
      caneAt(b, plus(v(0, -0.1, 0), bearing(turn), out), k ? between(r, 0.5, 0.95) : 1.05, between(r, 0.1, 0.14), 5, 1, 'cane', between(r, -0.16, 0.2), between(r, -0.16, 0.16), between(r, 0.8, 1.05), 0.12, r);
    }
    if (level === 1) for (const turn of [0.3, 1.8]) b.card(v(0, -0.06, 0), turn + r(), 1, 0.1, 1.3, 'stubs', 1, { light: [0.5, 1.02], flex: 0 });
  },
};

const litter: Form = {
  variants: [4, 3, 2], uneven: 0.14,
  make(b, level, r) {
    const big = [5.6, 6.8, 11][level]!; // (each well over the edge of the next: what was left bare between them was black specks)
    b.face(v(0, 0.5, 0), unit(v(between(r, -0.5, 0.5) / big, 1, between(r, -0.5, 0.5) / big)), big, 'mat', { flex: 0, light: [0.95, 0.95] }, r() * 6);
    if (level > 0) return;
    for (let k = 0; k < 2; k++) strapAt(b, plus(v(0, 0.3, 0), bearing(r() * 6), 2), r() * 6, between(r, 2, 3.4), 0.3, 0.9, 1, r);
    const many = Math.floor(r() * 3); // and a cane or two that was not good enough, whole, where it was dropped
    for (let k = 0; k < many; k++) {
      const [at, way, long, half] = [plus(v(0, 0.55, 0), bearing(r() * 6), between(r, 0.4, 2.6)), r() * 6, between(r, 2.6, 4.4), between(r, 0.24, 0.36)];
      const ends = [plus(at, bearing(way), -long), plus(v(at.x, at.y + between(r, -0.1, 0.3), at.z), bearing(way), long)] as const;
      turned(b, SHEET, ends[0], [[half, 0], [half, long], [half * 0.94, long * 2]], 5, { cell: 'cane', axis: unit(plus(ends[1], ends[0], -1)), light: () => between(r, 0.72, 0.8), up: 0.6, flex: 0, map: (u, t) => [Math.abs(u * 2 - 1), 0.3 + 0.7 * t] });
      b.face(ends[1], bearing(way), half * 1.1, 'bore', { light: [0.9, 0.9], flex: 0 });
    }
  },
};

/** Rushes as thick as hair, knee high: too thin for anybody's flute. */
const rush: Form = {
  variants: [5, 3, 2], uneven: 0.12, casts: true,
  make(b, level, r) {
    const [n, half] = [[5, 0.42], [3, 0.58], [2, 1.15]][level] as [number, number];
    for (let k = 0; k < n; k++) {
      const yaw = ((k + (r() - 0.5) * 0.4) / n) * TURN;
      b.card(plus(v(0, -0.04, 0), bearing(yaw), 0.07 * (level === 2 ? 3 : 1)), yaw, k ? between(r, 0.72, 0.98) : 1, between(r, 0.08, 0.34), half * between(r, 0.85, 1.1), 'rushes', level === 0 ? 2 : 1, { light: [0.4, 1.1], bough: [0, 0.16], phase: r(), flex: 0.9 }, (r() - 0.5) * 0.5);
    }
  },
};

/** A bell at `at` that looks along `axis`, `size` long: its ribbed outside, and its throat. */
function bellAt(b: Sprout, at: V3, axis: V3, size: number, sides: number, level: number, light: number, phase: number): void {
  const own = { axis, bough: [0.1, 0.16] as const, phase, flex: 1 };
  const out: readonly Ring[] = level === 0 ? [[0.045, 0], [0.065, 0.24], [0.12, 0.52], [0.24, 0.78], [0.42, 0.95], [0.5, 0.97]] : [[0.05, 0], [0.12, 0.5], [0.3, 0.86], [0.5, 0.97]];
  const into: readonly Ring[] = level === 0 ? [[0.5, 0.975], [0.4, 0.965], [0.22, 0.84], [0.07, 0.56], [0, 0.5]] : [[0.5, 0.975], [0.26, 0.88], [0, 0.5]]; // (nearer its mouth than its outside is, all the way down)
  const wave = (a: number, t: number): number => 1 + 0.05 * Math.sin(a * TURN * 5 + phase * 9) * t;
  turned(b, SHEET, at, out.map(([o, u]) => [o * size, u * size]), sides, { ...own, cell: 'bell', map: (u, t) => [u, t], light: (_, t) => light * (0.72 + 0.4 * t), up: 0.3, flutter: (_, t) => (t > 0.7 ? 0 : 0.6 * Math.sin((Math.PI * t) / 0.7)), wave }); // (its neck fills; its lip, where the throat is sewn to it, keeps still)
  turned(b, SHEET, at, into.map(([o, u]) => [o * size, u * size]), sides, { ...own, cell: 'throat', disc: true, light: (_, t) => light * (1.12 - 0.3 * t), up: 0.5, wave: (a, t) => wave(a, 1 - t) });
}

/** The horn flower: a bent cane with a bell on it; of the two or three to a foot the one has its throat toward where the breath comes from, and the others hearken to either side of that, and up: so from wherever one comes, some are looked into. */
const horn: Form = {
  variants: [5, 4, 2], stiff: true, bows: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.57]) b.card(v(0, -0.03, 0), turn + Math.PI / 2, 1.06, 0.03, 0.6, 'horns', 1, { light: [0.5, 1.12], flex: 0.9 });
      for (const [x, y, z] of [[0, 0.84, 0.2], [-0.4, 0.66, 0.1]] as const) b.face(v(x, y, z), unit(v(x * 0.2, 0.36, 1)), 0.19, 'throat', { light: [1.1, 1.1], flex: 0.9 }, r() * 6);
      return;
    }
    const n = level === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const high = k === 0 ? 0.8 : between(r, 0.42, 0.66);
      const [x, z] = [k === 0 ? 0 : (k === 1 ? 1 : -1) * between(r, 0.14, 0.26), k === 0 ? 0 : between(r, -0.12, 0.12)];
      const back = between(r, 0.06, 0.13);
      const line = [v(x * 0.35, -0.03, z * 0.4), v(x * 0.7, high * 0.45, z - back * 0.7), v(x, high * 0.85, z - back * 0.5), v(x, high, z + 0.02)];
      const phase = r();
      const half = 0.021 * (k ? 0.85 : 1);
      b.tube(line, tapered(half * 1.25, half * 0.95), level === 0 ? 5 : 3, 'cane', { light: [0.5, 1], bough: [0, 0.1], phase, flex: 1, v: [0, 0.9] });
      const yaw = k === 0 ? between(r, -0.3, 0.3) : (k === 1 ? 1 : -1) * between(r, 0.85, 1.75);
      bellAt(b, line[3]!, unit(plus(bearing(yaw), UP, k === 0 ? between(r, 0.3, 0.6) : between(r, 0.5, 1.15))), between(r, 0.34, 0.42) * (k ? 0.86 : 1), level === 0 ? 11 : 7, level, between(r, 0.92, 1.1), phase);
    }
    for (let k = 0; k < (level === 0 ? 5 : 2); k++) strapAt(b, v(0, 0.02, 0), (k / 5) * TURN + r(), between(r, 0.3, 0.5), 0.036, 0.8, level, r);
  },
};

/** Gourds hollowed by themselves and holed as an ocarina is. */
const gourd: Form = {
  variants: [5, 3, 2], stiff: true, uneven: 0.1, casts: true,
  make(b, level, r) {
    const n = [3, 2, 2][level]!;
    for (let k = 0; k < n; k++) {
      const size = k === 0 ? 1 : between(r, 0.45, 0.72);
      const at = k === 0 ? v(0, -0.06, 0) : plus(v(0, -0.06, 0), bearing(k * 2.5 + r()), between(r, 0.7, 1) * (level === 2 ? 1.8 : 1));
      const axis = unit(v(between(r, -0.3, 0.3), 1, between(r, -0.3, 0.3)));
      const q = size * 0.92;
      const rings: readonly Ring[] = level === 0 ? [[0.28, 0], [0.47, 0.18], [0.5, 0.4], [0.36, 0.63], [0.16, 0.78], [0.1, 0.94], [0.14, 1]] : [[0.3, 0], [0.5, 0.36], [0.2, 0.74], [0.12, 1]];
      const turn = r();
      turned(b, SHEET, at, rings.map(([o, u]) => [o * q, u * q]), level === 0 ? 9 : 5, { cell: 'gourd', axis, arc: [turn, turn + 1], light: (_, t) => 0.72 + 0.4 * t, up: 0.4, flex: 0.1, flutter: 0.34 });
      b.face(plus(at, axis, q), axis, q * 0.15, 'bore', { light: [1, 1], flex: 0.1 });
    }
  },
};

/** Bladders that fill and empty. */
const bladders: Form = {
  variants: [5, 3, 2], stiff: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      b.face(v(0, 0.6, 0), UP, 4.4, 'pods', { flex: 0, light: [0.95, 0.95] }, r() * 6);
      return;
    }
    const n = level === 0 ? 7 : 3;
    if (level === 1) b.face(v(0, 0.3, 0), UP, 1.9, 'pods', { flex: 0, light: [0.82, 0.82] }, r() * 6);
    for (let k = 0; k < n; k++) {
      const q = k === 0 ? 1 : between(r, 0.42, 0.85);
      const at = k === 0 ? v(0, -0.1, 0) : plus(v(0, -0.1, 0), bearing(k * 2.399 + r() * 0.4), 0.52 + 0.22 * k);
      turned(b, SHEET, at, [[0.16 * q, 0], [0.46 * q, 0.34 * q], [0.38 * q, 0.76 * q], [0, q]], level === 0 ? 7 : 5, { cell: 'bladder', map: (u, t) => [Math.abs(u * 4 - 2) % 1, t], light: (_, t) => (0.6 + 0.5 * t) * between(r, 0.98, 1.02), up: 0.4, flex: 0, flutter: (_, t) => 0.9 * Math.sin(Math.PI * Math.min(1, t + 0.2)) });
    }
  },
};

/** The organ stalk: pipes grown into one foot, by their length, each with its slit and its lip. */
const pipes: Form = {
  variants: [4, 3, 2], stiff: true, bows: true, casts: true, uneven: 0.07,
  make(b, level, r, n) {
    if (level === 2) {
      for (const turn of [0, 1.57]) b.card(v(0, -0.02, 0), turn, 1, 0.02, 0.2, 'pipes', 1, { light: [0.5, 1.08], flex: 0.3 });
      return;
    }
    const many = level === 0 ? 7 : 5;
    const flip = n % 2 ? 1 : -1;
    for (let k = 0; k < many; k++) {
      const t = k / (many - 1);
      const a = flip * (t - 0.3) * 2.5;
      const high = 0.99 * (1 - 0.62 * t ** 0.85) * between(r, 0.96, 1.02);
      const half = (0.05 - 0.018 * t) * (level ? 1.1 : 1);
      caneAt(b, v(Math.sin(a) * 0.1, -0.02, Math.cos(a) * 0.1 - 0.05), high, half, level === 0 ? 8 : 5, level === 0 ? 6 : 3, 'pipe', between(r, -0.01, 0.05), Math.sin(a) * 0.05, between(r, 0.7, 0.88), 0.7, r);
    }
    for (let k = 0; k < (level === 0 ? 6 : 3); k++) strapAt(b, plus(v(0, 0.01, 0), bearing((k / 6) * TURN), 0.1), (k / 6) * TURN + r(), between(r, 0.12, 0.2), 0.018, 0.75, level, r);
  },
};

export const PIPING_DARK_FORMS: Family = {
  region: 'piping_dark',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.9, 0.9], [1.1, 1.05, 0.98]],
  forms: { reed, stubble, litter, rush, horn, gourd, bladders, pipes },
};
