/**
 * What grows in the fungoid gardens of Yuggoth (2027-01-01; docs/FLORA.md, "Yuggoth's planting plan"): one family, and none of it has a leaf. Three strokes: the pleat (gills, fans, a ribbed bowl), the cup
 * (whatever has a mouth: goblets, pipes, a net of pores), the lobe (crusts that grow in rings, folds, coral). Dusk pink, ochre, bone, and black. They are painted by their matter (grain.ts) and turned as
 * round things are (turned.ts), each one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { cells, cloud, clouds, painted, ramp } from '../grain';
import { bearing, cross, plus, unit, v, type Make, type Sprout } from '../sprout';
import { skinned, turned, type Ring, type Turned } from '../turned';

const [PINK, ROSE, BLUSH] = [hex('#5c2f2c'), hex('#a96453'), hex('#dfa98e')];
const [UMBER, OCHRE, GOLD] = [hex('#5c3718'), hex('#bd7c2c'), hex('#ecbb62')];
const [HORN, BONE, CREAM] = [hex('#7c6857'), hex('#c2ad92'), hex('#f2e6cd')];
const [PITCH, COAL, SHEEN] = [hex('#151014'), hex('#2e252b'), hex('#80707a')];

const TURN = Math.PI * 2;
const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
/** Three colours from the foot to the tip. */
const along = (a: RGB, b: RGB, c: RGB, t: number): RGB => (t < 0.5 ? mixed(a, b, t * 2) : mixed(b, c, t * 2 - 1));

const SIZES = {
  pipe: [128, 512], rod: [64, 256], stalk: [64, 256],
  crust: [256, 256], crusts: [256, 256], pins: [256, 256], folds: [256, 256], coral: [256, 256], antler: [256, 256], fan: [256, 256], urn: [256, 256], cap: [256, 256], skin: [256, 256], gills: [256, 256],
  net: [256, 256], pitch: [256, 256], rank: [256, 256], row: [256, 256], choir: [256, 256], fans: [256, 256], throat: [128, 128], puff: [128, 128], pans: [256, 256],
} as const;
const SHEET = layOut(SIZES);

/** A crust seen from above: it has grown outward from its middle a ring at a time, each ring its own tone, its rim lobed and pale. */
function crustAt(x: number, y: number, r: number, salt: number, tones: readonly RGB[], lobes: number): readonly [RGB, number] | null {
  const [d, a] = [Math.hypot(x, y) / r, Math.atan2(x, y)];
  if (d > 1.1) return null;
  const turn = a / TURN + 0.5;
  const lobe = Math.abs(Math.sin(turn * Math.PI * lobes + 3 * cloud(turn * 9 + 20, salt, 1, salt)));
  const rim = 0.83 + 0.13 * lobe ** 0.5 + 0.05 * (cloud(x + 900, y + 900, 9, salt) - 0.5);
  const cover = ramp(rim + 0.012, rim - 0.012, d);
  if (cover <= 0) return null;
  const t = d / rim;
  const age = 0.5 + t * 6.4 + 0.9 * (cloud(x + 500, y + 500, 24, salt + 5) - 0.5) + 0.35 * lobe;
  const [k, f] = [Math.floor(age), age % 1];
  const tone = mixed(tones[k % tones.length]!, tones[(k + 1) % tones.length]!, ramp(0.62, 1, f));
  const pleat = 1 + 0.1 * Math.sin(turn * TURN * 46 + 5 * cloud(x + 300, y + 300, 15, salt)) * ramp(0.2, 0.6, t);
  const step = 1 - 0.34 * ramp(0.16, 0, f) * ramp(0.1, 0.3, t); // (each ring stands over the one before it)
  const pale = ramp(0.9, 0.99, t);
  return [lit(mixed(tone, CREAM, 0.72 * pale), pleat * step * (0.84 + 0.34 * clouds(x + 700, y + 700, 30, salt))), cover];
}

/** A cap from above: its skin stretched and broken toward the rim, its crown smooth. */
function capAt(x: number, y: number, r: number, salt: number, deep: RGB, mid: RGB, tip: RGB): readonly [RGB, number] | null {
  const [d, a] = [Math.hypot(x, y) / r, Math.atan2(x, y)];
  const rim = 0.95 + 0.05 * Math.sin(a * 5 + salt) * Math.sin(a * 2 + 1);
  const cover = ramp(rim + 0.01, rim - 0.01, d);
  if (cover <= 0) return null;
  const t = d / rim;
  const c = cells(x + 400 + 14 * cloud(x, y, 30, salt), y + 400 + 14 * cloud(x, y, 30, salt + 9), 9 + 17 * t, salt, 0.9);
  const split = ramp(0.16, 0.02, c.next - c.near) * ramp(0.18, 0.5, t);
  const tone = along(mid, mixed(mid, tip, 0.5), tip, Math.min(1, t * 1.02 + 0.3 * (c.own - 0.5)));
  const ribs = 1 - 0.14 * ramp(0.72, 0.9, t) * (0.5 + 0.5 * Math.sin(a * 44 + 3 * cloud(x, y, 20, salt)));
  return [lit(mixed(mixed(tone, deep, 0.8 * split), deep, 0.34 * ramp(0.3, 0, t)), ribs * (0.82 + 0.36 * clouds(x + 90, y + 90, 26, salt)) * (1 - 0.3 * ramp(0.95, 1, t))), cover];
}

/** A club: black, grooved, and ashen from where its tip has ripened. */
function club(p: Pen, r: Rng, line: readonly Point[], half: number, k: number): void {
  const from = between(r, 0.62, 0.8);
  const salt = Math.floor(r() * 900);
  p.stroke(line, (t) => half * (0.62 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.82)) - 0.34 * ramp(0.86, 1, t)), (t, s) => {
    const ash = ramp(from - 0.06, from + 0.16, t + 0.13 * (cloud(t * 60, s * 3 + 9, 3, salt) - 0.5));
    const c = mixed(mixed(COAL, SHEEN, 0.42 * Math.max(0, -s - 0.1) + 0.1 * cloud(t * 90, s * 5 + 9, 2.5, salt + 1)), mixed(BONE, CREAM, ramp(0.8, 1, t)), ash);
    return lit(c, k * (1.06 - 0.44 * Math.abs(s + 0.22)) * (0.86 + 0.28 * cloud(s * 7 + 20, t * 34, 2, salt + 2)));
  });
}

/** A sea of hair-fine black stalks, a bead on each: what closes the ground here, as grass does elsewhere. */
function pinsOn(p: Pen, r: Rng, many: number, foot: number, high: readonly [number, number], lean: number, bead: number): void {
  for (let k = 0; k < many; k++) {
    const back = 1 - k / many;
    const side = (r() * 2 - 1) * (0.3 + 0.7 * r());
    const top: Point = [p.w / 2 + side * lean * p.w + (r() - 0.5) * 14, p.h * between(r, high[0], high[1]) * (1 - 0.2 * Math.abs(side))];
    const line = bow([p.w / 2 + side * foot, -2], top, -side * between(r, 0.02, 0.16), 8);
    p.stroke(line, tapered(1.5, 1), (t, s) => lit(mixed(PITCH, mixed(COAL, ROSE, 0.35), 0.3 + 0.6 * t), (1 - 0.35 * back) * (s < 0 ? 1.15 : 0.85)));
    const big = bead * between(r, 0.6, 1.2);
    const tone = r() < 0.7 ? mixed(BONE, CREAM, r()) : mixed(ROSE, BLUSH, r());
    p.disc(top, big, (out, turn) => lit(tone, (1 - 0.42 * back) * (1.1 - 0.45 * out * out - 0.16 * Math.cos(turn - 2.4))));
  }
}

/** A branching thing: each limb parts in two, again and again, and is palest where it still grows. */
function branched(p: Pen, r: Rng, from: Point, way: number, long: number, half: number, left: number, k: number, colours: readonly [RGB, RGB, RGB], of = left): void {
  const to: Point = [from[0] + Math.sin(way) * long, from[1] + Math.cos(way) * long];
  const [a, e] = [1 - left / of, 1 - (left - 1) / of];
  p.stroke(bow(from, to, between(r, -0.14, 0.14), 6), tapered(half, half * 0.82), (t, s) => lit(along(...colours, (a + (e - a) * t) ** 1.25), k * (1.08 - 0.5 * Math.abs(s + 0.3)) * between(r, 0.96, 1.03)));
  if (left <= 1) {
    p.disc(to, half * 0.96, (out) => lit(colours[2], k * (1.06 - 0.25 * out)));
    return;
  }
  const open = between(r, 0.24, 0.44);
  for (const s of r() < 0.13 ? [1, -1, 0.1] : [1, -1]) branched(p, r, to, way * 0.9 + s * open * between(r, 0.75, 1.25), long * between(r, 0.7, 0.94), half * 0.8, left - 1, k, colours, of);
}

/** A goblet from the side, for the far drawing. */
function goblet(p: Pen, r: Rng, x: number, high: number, wide: number, k: number): void {
  const bowl = (t: number): number => (t < 0.36 ? wide * (0.3 - 0.16 * ramp(0, 0.12, t)) : wide * (0.15 + 0.85 * ramp(0.3, 1, t) ** 0.72));
  p.stroke([[x, -2], [x + between(r, -3, 3), high * 0.5], [x, high]], bowl, (t, s) => {
    const rib = 0.84 + 0.26 * Math.abs(Math.cos(s * 9));
    return lit(mixed(along(UMBER, ROSE, BLUSH, t), PITCH, t < 0.1 ? 0.5 : 0), k * rib * (1.05 - 0.5 * Math.abs(s + 0.25)));
  });
  p.disc([x, high - 1], wide * 1.02, (out) => (out > 0.84 ? lit(CREAM, k) : lit(mixed(PITCH, PINK, 0.35 * out), k)), 0.3);
}

/** A fan on its edge: pleated from its foot, ringed as the crusts are, its rim pale and a little torn. */
function fanAt(x: number, y: number, long: number, open: number, way: number, salt: number, k: number, tones: readonly [RGB, RGB, RGB]): readonly [RGB, number] | null {
  const [d, a] = [Math.hypot(x, y) / long, Math.atan2(x, y) - way];
  const s = a / open;
  if (d > 1.05 || Math.abs(s) > 1.06) return null;
  const rim = (0.93 + 0.055 * Math.sin(a * 17 + salt) + 0.05 * (cloud(a * 22 + 50, 3, 1, salt) - 0.5)) * (1 - 0.2 * Math.abs(s) ** 3);
  const cover = ramp(rim + 0.01, rim - 0.01, d) * ramp(1.04, 0.98, Math.abs(s));
  if (cover <= 0) return null;
  const t = d / rim;
  const age = 0.4 + t * 5.6 + 0.7 * (cloud(x + 300, y, 30, salt) - 0.5);
  const tone = mixed(along(...tones, t), tones[Math.floor(age) % 2 ? 0 : 2]!, 0.26 * ramp(0.5, 0.95, age % 1));
  const pleat = Math.sin(a * 60 + 2.5 * cloud(x + 300, y, 44, salt + 2));
  return [lit(mixed(tone, CREAM, 0.7 * ramp(0.92, 0.985, t)), k * (0.95 + 0.17 * pleat) * (1 - 0.26 * ramp(0.12, 0, age % 1)) * (0.5 + 0.56 * ramp(0, 0.45, t)) * (0.86 + 0.28 * clouds(x + 300, y, 22, salt))), cover];
}

/** The crusts wear the ground's own browns: they are it, grown up out of itself. */
const CRUSTS: readonly (readonly RGB[])[] = [
  [hex('#b36c3c'), hex('#874c2b'), hex('#d69c60'), hex('#6c3a25')],
  [hex('#a9624a'), hex('#7e4335'), hex('#cf9272'), hex('#5d302a')],
  [hex('#bd8b43'), hex('#8c5b2a'), hex('#e0b973'), hex('#6c4320')],
];
const FANS: readonly [RGB, RGB, RGB] = [UMBER, hex('#bd7438'), hex('#e8b67e')];

function paint(b: Brush): void {
  const r = createRng(70211);
  b.wither = COAL;
  painted(b, 'crust', (x, y) => crustAt(x, y, 126, 11, CRUSTS[0]!, 11), [128, 128], 128);
  painted(b, 'pans', (x, y) => crustAt(x, y, 126, 23, CRUSTS[1]!, 8), [128, 128], 128);
  for (let k = 0; k < 34; k++) { // a mat of them, the small over the great
    const [a, big] = [k * 2.399 + r(), 50 * (1 - k / 44) * between(r, 0.7, 1.1) + 8];
    const d = Math.sqrt(r()) * (124 - big);
    painted(b, 'crusts', (x, y) => crustAt(x, y, big, 31 + k, CRUSTS[k % 3]!, 6 + (k % 4)), [128 + Math.sin(a) * d, 128 + Math.cos(a) * d], big * 1.1);
  }
  pinsOn(b.pen('pins'), r, 120, 104, [0.34, 0.97], 0.47, 4.4);
  painted(b, 'folds', (x, y) => { // lobes that have grown against each other, as a brain's: round and worn pale on their crowns, deep and narrow between
    const d = Math.hypot(x, y) / 127;
    if (d > 1) return null;
    const [u, w] = [x + 400, y + 400];
    const [wx, wy] = [u + 62 * (cloud(u, w, 46, 5) - 0.5) + 18 * (cloud(u, w, 15, 6) - 0.5), w + 62 * (cloud(u, w, 46, 7) - 0.5) + 18 * (cloud(u, w, 15, 8) - 0.5)];
    const run = cloud(u, w, 110, 9) * 3.4; // (which way they run, here)
    const fold = Math.abs(Math.sin(((wx - 400) * Math.cos(run) + (wy - 400) * Math.sin(run)) * 0.105));
    const crown = Math.sqrt(fold);
    return [lit(along(PINK, ROSE, BLUSH, 0.1 + 0.85 * crown * (0.75 + 0.4 * clouds(u, w, 60, 11))), (0.2 + 0.74 * crown) * (1 - 0.34 * ramp(0.72, 1, d)) * (0.88 + 0.24 * clouds(u, w, 12, 15))), 1];
  }, [128, 128], 128);
  for (const [name, n, colours] of [['coral', 6, [UMBER, OCHRE, mixed(GOLD, CREAM, 0.6)]], ['antler', 5, [PINK, ROSE, CREAM]]] as const) {
    const p = b.pen(name);
    for (let k = 0; k < n; k++) {
      const s = (((k * 2) % n) / (n - 1)) * 2 - 1;
      branched(p, r, [128 + s * 30, -2], s * 0.62 + between(r, -0.08, 0.08), between(r, 50, 62) * (1 - 0.12 * Math.abs(s)), 9.5, 5, 0.7 + (0.38 * k) / n, colours);
    }
  }
  club(b.pen('rod'), r, bow([32, -2], [33, 252], 0.02, 14), 25, 1);
  b.pen('stalk').stroke([[32, -4], [32, 260]], () => 40, (t, s) => {
    const groove = Math.abs(Math.sin(s * 8.5 + 1.2 * cloud(t * 20, 4, 3, 3)));
    return lit(mixed(PITCH, mixed(COAL, SHEEN, 0.5), 0.25 + 0.75 * groove), (0.9 + 0.3 * cloud(s * 6 + 9, t * 40, 3, 5)) * (1.06 - 0.2 * Math.abs(s)));
  });
  painted(b, 'fan', (x, y) => fanAt(x, y, 250, 0.72, 0, 41, 1, FANS), [128, 0]);
  painted(b, 'urn', (x, y) => { // the ribs of a bowl, each split toward the lip
    const t = y / 256;
    const split = ramp(0.42, 0.62, t);
    const rib = Math.abs(Math.sin((x / 256) * Math.PI * (12 + 0) + 0.3 * cloud(x, y, 20, 3)));
    const fine = Math.abs(Math.sin((x / 256) * Math.PI * 24));
    const ridge = rib * (1 - split) + fine * split;
    const c = mixed(along(COAL, hex('#a0695f'), BLUSH, t ** 0.85), UMBER, 0.34 * ramp(0.5, 0.85, clouds(x, y, 46, 7)));
    const lip = ramp(0.945, 0.962, t);
    return [lit(mixed(c, CREAM, 0.9 * lip), (0.56 + 0.5 * ridge ** 0.7) * (0.86 + 0.28 * clouds(x, y, 18, 9)) * (1 - 0.3 * ramp(0.93, 0.945, t) * (1 - lip))), 1];
  });
  painted(b, 'throat', (x, y) => {
    const [d, a] = [Math.hypot(x, y) / 62, Math.atan2(x, y)];
    return d > 1.03 ? null : [lit(mixed(PITCH, mixed(PINK, ROSE, ramp(0.6, 1, d)), ramp(0.2, 0.95, d)), (0.8 + 0.3 * Math.abs(Math.sin(a * 12))) * (1 + 0.9 * ramp(0.93, 0.98, d))), ramp(1.03, 0.99, d)];
  }, [64, 64], 64);
  painted(b, 'cap', (x, y) => capAt(x, y, 127, 51, UMBER, hex('#b28050'), hex('#e6c795')), [128, 128], 128);
  painted(b, 'skin', (x, y) => capAt(x, y, 127, 67, PINK, hex('#a8614e'), hex('#dba188')), [128, 128], 128);
  painted(b, 'gills', (x, y) => {
    const [d, a] = [Math.hypot(x, y) / 126, Math.atan2(x, y)];
    const many = d > 0.52 ? 88 : 44; // (a shorter one between each two, toward the rim)
    const blade = Math.abs(Math.sin((a * many) / 2 + 0.5 * cloud(x + 300, y + 300, 30, 3)));
    return d > 1.01 ? null : [lit(mixed(PITCH, mixed(HORN, BONE, ramp(0.3, 1, d)), 0.2 + 0.8 * blade ** 1.4), (0.66 + 0.5 * d) * (0.86 + 0.28 * clouds(x + 300, y + 300, 34, 5)) * (1 + 0.2 * ramp(0.95, 1, d))), ramp(1.01, 0.98, d)];
  }, [128, 128], 128);
  painted(b, 'net', (x, y) => { // a net of ropes about round holes, larger toward its crown
    const t = y / 256;
    const size = 30 + 12 * t;
    const px = (((x / 256) * 8 + (Math.floor(y / size) % 2) * 0.5) % 1) - 0.5;
    const py = ((y / size) % 1) - 0.5;
    const d = Math.hypot(px * 1.06, py) + 0.07 * (cloud(x, y, 9, 3) - 0.5);
    const cover = ramp(0.33, 0.37, d);
    return cover <= 0 ? null : [lit(along(ROSE, BLUSH, CREAM, 0.25 + 0.7 * t), (0.66 + 0.5 * ramp(0.34, 0.56, d)) * (0.84 + 0.3 * clouds(x, y, 16, 5)) * (1 - 0.3 * ramp(0.2, 0, t))), cover];
  });
  painted(b, 'pipe', (x, y) => { // it has grown a ring at a time; its mouth is rolled and pale
    const t = y / 512;
    const age = t * 19 + 0.5 * cloud(x, y, 40, 3) + 0.25 * Math.sin((x / 128) * TURN);
    const f = age % 1;
    const c = along(hex('#4a3026'), OCHRE, hex('#e6cda4'), t ** 1.2);
    const lip = ramp(0.958, 0.972, t);
    return [lit(mixed(mixed(c, UMBER, 0.4 * ramp(0.55, 0.9, clouds(x, y, 40, 5))), CREAM, 0.85 * lip), (1 - 0.34 * ramp(0.24, 0, f) + 0.12 * ramp(0.5, 0.9, f)) * (0.84 + 0.3 * clouds(x, y, 13, 7)) * (0.9 + 0.12 * Math.abs(Math.sin((x / 128) * Math.PI * 9)))), 1];
  });
  painted(b, 'puff', (x, y) => { // a round skin drawn smooth, as a ripe puffball's is: pale on its crown, where it has begun to crack, and brown as leather at its foot; a pore with a dark lip (2027-01-02: it was warted all over, and a row of them was popcorn)
    const d = Math.hypot(x, y) / 62;
    if (d > 1.03) return null;
    const c = cells(x + 200, y + 200, 17, 3, 0.85);
    const crack = ramp(0.16, 0.02, c.next - c.near) * ramp(0.62, 0.3, d);
    const skin = along(CREAM, hex('#d8b892'), hex('#8a5c40'), ramp(0.06, 1, d + 0.16 * (clouds(x + 200, y + 200, 26, 5) - 0.5)));
    const pore = ramp(0.085, 0.045, d);
    return [lit(mixed(mixed(skin, hex('#8d6a4c'), 0.6 * crack), UMBER, 0.9 * pore + 0.4 * ramp(0.15, 0.1, d) * (1 - pore)), 0.9 + 0.16 * clouds(x + 200, y + 200, 9, 7)), ramp(1.03, 0.99, d)];
  }, [64, 64], 64);
  painted(b, 'pitch', (x, y) => { // it creeps, and its skin is drawn into ropes across its way
    const d = Math.hypot(x, y) / 126;
    const a = Math.atan2(x, y);
    const rim = 0.84 + 0.14 * clouds(a * 30 + 200, 9, 22, 3);
    const cover = ramp(rim + 0.02, rim - 0.02, d);
    if (cover <= 0) return null;
    const [wx, wy] = [x + 300 + 50 * cloud(x + 300, y + 300, 70, 5), y + 300 + 60 * cloud(x + 300, y + 300, 60, 7)];
    const rope = Math.abs(Math.sin(wy * 0.085 + 2.2 * cloud(wx, wy, 44, 9)));
    const shine = ramp(0.84, 0.99, rope) * ramp(0.42, 0.72, cloud(wx, wy, 30, 11));
    return [lit(mixed(mixed(PITCH, COAL, 0.25 + 0.55 * rope), SHEEN, 0.62 * shine), 0.9 + 0.2 * cloud(x + 300, y + 300, 5, 13)), cover];
  }, [128, 128], 128);
  far(b, r);
  b.mottle(0.1);
}

/** What is seen from afar: a rank of each from the side, in one picture. */
function far(b: Brush, r: Rng): void {
  const rod = b.pen('choir');
  for (let k = 0; k < 24; k++) {
    const x = 8 + ((k * 89) % 240);
    club(rod, r, bow([x, -2], [x + between(r, -14, 14), between(r, 120, 246)], between(r, -0.05, 0.05), 10), between(r, 6.5, 10), 0.66 + 0.4 * (k / 24));
  }
  const row = b.pen('row');
  for (let k = 0; k < 11; k++) goblet(row, r, 22 + ((k * 3) % 11) * 21 + between(r, -5, 5), between(r, 120, 236) * (k < 6 ? 1 : 0.8), between(r, 20, 31), 0.66 + 0.4 * (k / 11));
  const rank = b.pen('rank');
  for (let k = 0; k < 9; k++) {
    const [x, high, wide, m] = [26 + ((k * 4) % 9) * 25.5 + between(r, -5, 5), between(r, 120, 238) * (k < 5 ? 1 : 0.74), between(r, 26, 44), 0.66 + 0.4 * (k / 9)];
    rank.stroke(bow([x + between(r, -6, 6), -2], [x, high - wide * 0.3], 0.03), tapered(5, 3.4), (_, s) => lit(mixed(PITCH, COAL, 0.8), m * (1.1 - 0.4 * s)));
    rank.disc([x, high - wide * 0.34], wide, (out, turn) => (Math.cos(turn) < -0.05 ? lit(mixed(PITCH, HORN, 0.3 + 0.3 * out), m) : lit(mixed(hex('#dcc0a2'), hex('#a0705c'), 0.9 * out ** 2), m * (1.02 - 0.16 * Math.sin(turn)))), 0.46);
    rank.stroke([[x - wide * 0.98, high - wide * 0.34], [x + wide * 0.98, high - wide * 0.34]], () => 1.5, () => lit(CREAM, m));
  }
  for (let k = 0; k < 8; k++) {
    const [x, long, way, m] = [20 + ((k * 3) % 8) * 31, between(r, 150, 244) * (k < 4 ? 1 : 0.76), between(r, -0.3, 0.3), 0.62 + 0.42 * (k / 8)];
    painted(b, 'fans', (px, py) => (py < 0 ? null : fanAt(px, py, long, 0.5, way, 61 + k, m, FANS)), [x, 0], long * 1.1);
  }
}

type Level_ = 0 | 1 | 2;
const STILL: Make = { flex: 0.38, flutter: 0 };
const firm = (o: Turned): Turned => ({ flex: 0.38, ...o });

/** A cap on its stalk: `tall` to its crown, `out` to its rim. */
function parasol(b: Sprout, r: Rng, level: Level_, foot: V3, tall: number, out: number, skin: 'cap' | 'skin', lean: V3): void {
  const sides = [10, 7, 5][level]!;
  const high = out * between(r, 0.34, 0.5);
  const top = plus(plus(foot, v(0, tall - high, 0)), lean, 0.14 * tall);
  const axis = unit(plus(v(0, 1, 0), lean, 0.3));
  const bent = [foot, plus(plus(foot, v(0, (tall - high) * 0.55, 0)), lean, 0.03 * tall), plus(top, axis, high * 0.3)];
  b.tube(level === 0 ? bent : [bent[0]!, bent[2]!], tapered(out * 0.13, out * 0.085), level === 0 ? 5 : 3, 'stalk', { ...STILL, light: [0.6, 0.9] });
  const phase = r();
  const wave = (a: number): number => 1 + 0.05 * Math.sin(a * TURN * 3 + phase * 9) + 0.03 * Math.sin(a * TURN * 7 + phase * 5);
  const rings: readonly Ring[] = level === 0 ? [[out, 0], [out * 0.94, high * 0.3], [out * 0.66, high * 0.74], [out * 0.3, high * 0.96], [0, high]] : [[out, 0], [out * 0.74, high * 0.66], [0, high]];
  turned(b, SHEET, top, rings, sides, firm({ cell: skin, disc: true, axis, wave, light: (_, t) => 0.86 + 0.2 * t }));
  if (level < 2) turned(b, SHEET, top, [[out * 0.1, high * 0.34], [out * 0.985, 0]], sides, firm({ cell: 'gills', disc: true, axis, wave, light: (_, t) => 0.46 + 0.3 * t, up: 0 }));
}

const crust: Form = {
  variants: [5, 3, 2], uneven: 0.14,
  make(b, level, r) {
    if (level === 2) {
      b.face(v(0, 0.55, 0), v(0, 1, 0), 15, 'crusts', { flex: 0, light: [0.94, 0.94] }, r() * 6);
      return;
    }
    const n = level === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const [turn, big] = [k * 2.3 + r() * 1.5, (level === 0 ? between(r, 1.7, 2.9) : between(r, 3.6, 4.9)) * (1 - 0.14 * k)];
      const off = k === 0 ? 0 : big * 0.75;
      const at = plus(v(0, 0.28 + 0.3 * k, 0), bearing(turn), off);
      const tilt = plus(v(0, 1, 0), bearing(turn + r() - 0.5), 0.06 + 0.1 * r());
      turned(b, SHEET, at, [[big, -0.2], [0, 0.08]], level === 0 ? 8 : 6, { cell: k % 2 ? 'pans' : 'crust', disc: true, axis: unit(tilt), flex: 0, light: (_, t) => 0.98 - 0.12 * t });
    }
  },
};

const pins: Form = {
  variants: [4, 3, 2], uneven: 0.14,
  make(b, level, r) {
    const [n, half, reach] = [[4, 0.66, 0.36], [3, 1.05, 0.4], [3, 2.9, 0.4]][level] as [number, number, number];
    for (let k = 0; k < n; k++) {
      const yaw = ((k + (r() - 0.5) * 0.5) / n) * TURN;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.14 * half), yaw, between(r, 0.84, 1.06), reach * between(r, 0.7, 1.2), half * between(r, 0.86, 1.1), 'pins', level === 2 ? 1 : 2, { flex: 0.62, flutter: level === 0 ? 0.03 : 0, light: [0.5, 1.04] }, (r() - 0.5) * 0.5);
    }
  },
};

const puffs: Form = {
  variants: [5, 3, 2], uneven: 0.34,
  make(b, level, r, kind) {
    const n = [[1, 6, 3, 2, 5], [2, 4, 3], [2, 2]][level]![kind % [5, 3, 2][level]!]!; // (one by itself, or a brood of them: no two gatherings alike)
    const way = r() * TURN;
    for (let k = 0; k < n; k++) {
      const big = (k === 0 ? 1 : 0.2 + 0.62 * r() ** 1.6) * [1, 1.1, 1][level]!;
      const wide = big * [0.58, 0.66, 1.5][level]! * between(r, 0.9, 1.1);
      const at = k === 0 ? v(0, 0, 0) : plus(v(0, 0, 0), bearing(way + (r() - 0.5) * 3.4), (0.62 + 0.9 * r() ** 2) * (1 + [0, 0.5, 2.4][level]!));
      const ball: readonly (readonly Ring[])[] = [
        [[wide * 0.5, -0.06], [wide * 0.93, big * 0.26], [wide, big * 0.5], [wide * 0.8, big * 0.8], [wide * 0.36, big * 0.97], [0, big]],
        [[wide * 0.7, -0.05], [wide, big * 0.45], [wide * 0.62, big * 0.88], [0, big]],
        [[wide * 0.8, -0.05], [wide * 0.76, big * 0.7], [0, big]],
      ];
      const rings = ball[level]!;
      turned(b, SHEET, at, rings, [k === 0 ? 9 : 6, 6, 5][level]!, { cell: 'puff', disc: 'along', flex: 0, light: (_, t) => 0.5 + 0.56 * t });
    }
  },
};

const folds: Form = {
  variants: [4, 3, 2], stiff: true, uneven: 0.12,
  make(b, level, r) {
    const n = [3, 2, 1][level]!;
    for (let k = 0; k < n; k++) {
      const big = k === 0 ? 1 : between(r, 0.5, 0.76);
      const wide = big * [0.94, 1.3, 2.7][level]!;
      const at = k === 0 ? v(0, 0, 0) : plus(v(0, 0, 0), bearing(k * 2.5 + r() * 1.4), 0.95 * between(r, 0.8, 1.1) * (level === 1 ? 1.4 : 1));
      const p = r() * 9;
      const wave = (a: number, t: number): number => 1 + (1 - t) * (0.14 * Math.sin(a * TURN * 3 + p) + 0.08 * Math.sin(a * TURN * 5 + p * 2));
      const rings: readonly Ring[] = level === 0 ? [[wide * 0.9, -0.05], [wide, 0.34 * big], [wide * 0.72, 0.8 * big], [0, big]] : [[wide, -0.05], [wide * 0.76, 0.72 * big], [0, big]];
      turned(b, SHEET, at, rings, [k === 0 ? 9 : 7, 7, 6][level]!, { cell: 'folds', disc: 'along', flex: 0, wave, light: (_, t) => 0.56 + 0.5 * t });
    }
  },
};

const coral: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    const kind = r() < 0.72 ? 'coral' : 'antler';
    if (level === 2) {
      for (const turn of [0.2, 1.3, 2.4]) b.card(plus(v(0, -0.03, 0), bearing(turn * 3), 0.5), turn, 0.96, 0.2, 1.25, kind, 1, { ...STILL, light: [0.5, 1.05] });
      return;
    }
    const n = level === 0 ? 7 : 4;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + (r() - 0.5) * 0.5) / n) * TURN;
      const mid = k >= n - 2;
      b.card(plus(v(0, -0.03, 0), bearing(yaw), mid ? 0.04 : 0.12), yaw, mid ? between(r, 0.92, 1.04) : between(r, 0.6, 0.86), mid ? 0.1 : between(r, 0.3, 0.52), (level === 0 ? 0.42 : 0.56) * between(r, 0.85, 1.1), kind, level === 0 ? 3 : 2, { ...STILL, light: [0.42, 1.06] }, (r() - 0.5) * 0.7);
    }
  },
};

const rods: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.06, 1.05, 'choir', 1, { ...STILL, light: [0.62, 1.05] });
      return;
    }
    const n = level === 0 ? 8 : 5;
    for (let k = 0; k < n; k++) {
      const [turn, out] = [k * 2.399 + r() * 0.4, k === 0 ? 0 : 0.1 + 0.2 * Math.sqrt(k / n)];
      const high = k === 0 ? 1 : between(r, 0.5, 0.94);
      const foot = plus(v(0, -0.03, 0), bearing(turn), out);
      const line = [0, 0.4, 0.75, 1].map((t) => plus(plus(foot, v(0, high * t, 0)), bearing(turn + 0.8), high * (0.05 + 0.2 * out) * t * t));
      b.tube(level === 0 ? line : [line[0]!, line[2]!, line[3]!], () => (level === 0 ? 0.052 : 0.07) * between(r, 0.96, 1.04) * (0.75 + 0.3 * high), 3, 'rod', { ...STILL, light: [0.6, 1.1], phase: r() });
    }
  },
};

/** A goblet: ribbed without, black within. */
function urn(b: Sprout, r: Rng, level: Level_, foot: V3, tall: number, lean: V3): void {
  const sides = [tall > 0.8 ? 11 : 8, 7, 5][level]!;
  const [w, axis] = [tall * between(r, 0.34, 0.44), unit(plus(v(0, 1, 0), lean, 0.16))];
  const phase = r() * 9;
  const wave = (a: number, t: number): number => 1 + ramp(0.5, 1, t) * (0.05 * Math.sin(a * TURN * 4 + phase));
  const rings: readonly Ring[] = level === 0
    ? [[w * 0.5, 0], [w * 0.2, tall * 0.1], [w * 0.17, tall * 0.38], [w * 0.5, tall * 0.52], [w * 0.86, tall * 0.76], [w, tall * 0.97], [w * 0.95, tall]]
    : [[w * 0.4, 0], [w * 0.18, tall * 0.3], [w * 0.74, tall * 0.62], [w, tall]];
  turned(b, SHEET, foot, rings, sides, firm({ cell: 'urn', axis, wave, light: (_, t) => 0.6 + 0.44 * t }));
  turned(b, SHEET, foot, level === 0 ? [[w * 0.95, tall], [w * 0.72, tall * 0.84], [w * 0.1, tall * 0.62]] : [[w, tall], [w * 0.1, tall * 0.7]], sides, firm({ cell: 'throat', disc: true, axis, wave: (a) => wave(a, 1), light: () => 0.9 }));
}

const urns: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.05, 1.1, 'row', 1, { ...STILL, light: [0.6, 1.02] });
      return;
    }
    const n = level === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const turn = k * 2.3 + r();
      urn(b, r, level, k === 0 ? v(0, -0.02, 0) : plus(v(0, -0.02, 0), bearing(turn), between(r, 0.36, 0.5)), k === 0 ? 1 : between(r, 0.46, 0.74), k === 0 ? v(0, 0, 0) : bearing(turn));
    }
  },
};

/** One fan: it stands on its foot and is bent about it, as a hand is. */
function fan(b: Sprout, level: Level_, foot: V3, yaw: number, tall: number, deep: number, lean: number, phase: number): void {
  const [out, side] = [bearing(yaw), bearing(yaw + Math.PI / 2)];
  const half = tall * 0.56;
  const [nu, nv] = [[6, 3], [4, 2], [2, 1]][level] as [number, number];
  skinned(b, SHEET, nu, nv, (u, t) => {
    const s = u * 2 - 1;
    return plus(plus(plus(foot, side, s * half * (1 - 0.1 * s * s * t)), v(0, 1, 0), tall * t * (1 - 0.1 * lean * t)), out, tall * (lean * t * t - deep * s * s * t) + 0.02 * Math.sin(s * 9 + phase) * t);
  }, { cell: 'fan', flex: 0.44, phase, up: 0.3, light: (u, t) => (0.62 + 0.44 * t) * (1 - 0.12 * Math.abs(u * 2 - 1)) });
}

const fans: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.1, 1.05, 'fans', 1, { ...STILL, light: [0.55, 1.04] });
      return;
    }
    const n = level === 0 ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.2 + r() * 0.7;
      fan(b, level, plus(v(0, -0.03, 0), bearing(yaw), k === 0 ? 0 : 0.14), yaw, k === 0 ? 1 : between(r, 0.56, 0.9), between(r, 0.24, 0.42), k === 0 ? 0.12 : between(r, 0.2, 0.42), r() * 6);
    }
  },
};

const parasols: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.05, 1.1, 'rank', 1, { ...STILL, light: [0.6, 1.04] });
      return;
    }
    const n = level === 0 ? 3 : 2;
    const skin = r() < 0.6 ? 'cap' : 'skin';
    for (let k = 0; k < n; k++) {
      const turn = k * 2.4 + r();
      parasol(b, r, level, k === 0 ? v(0, -0.02, 0) : plus(v(0, -0.02, 0), bearing(turn), between(r, 0.26, 0.42)), k === 0 ? 1 : between(r, 0.42, 0.74), (k === 0 ? 0.42 : 0.3) * between(r, 0.86, 1.14), skin, plus(v(0, 0, 0), bearing(turn), k === 0 ? 0.3 : 0.7));
    }
  },
};

/** A net of pores blown up like a ball, out of a broken skin. */
const nets: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.06,
  make(b, level, r) {
    const n = level === 0 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const big = k === 0 ? 1 : 0.62;
      const at = k === 0 ? v(0, 0, 0) : plus(v(0, 0, 0), bearing(r() * 6), 0.72);
      const swell = r() * 9;
      turned(b, SHEET, at, [[0.13 * big, -0.03], [0.1 * big, 0.12 * big], [0.24 * big, 0.24 * big]], [6, 5, 3][level]!, firm({ cell: 'urn', light: () => 0.7 }));
      const rings: readonly Ring[] = level === 2 ? [[0.14, 0.16], [0.47, 0.5], [0.3, 0.88], [0, 0.99]] : level === 1 ? [[0.1, 0.15], [0.36, 0.28], [0.47, 0.54], [0.33, 0.86], [0, 1]] : [[0.1, 0.15], [0.3, 0.23], [0.45, 0.42], [0.47, 0.6], [0.37, 0.82], [0.2, 0.95], [0, 1]];
      turned(b, SHEET, at, rings.map(([o, h]): Ring => [o * big, h * big]), [13, 8, 6][level]!, firm({ cell: 'net', wave: (a) => 1 + 0.05 * Math.sin(a * TURN * 2 + swell) + 0.03 * Math.sin(a * TURN * 3 + swell * 2), light: (_, t) => 0.66 + 0.4 * t, up: 0.4 }));
    }
  },
};

/** The terraced fungus: cap over cap up one black trunk, each less than the one under it, as the towers of this world are built. */
const terraces: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.07,
  make(b, level, r) {
    const lean = plus(v(0, 0, 0), bearing(r() * 6.28), 0.05 * r());
    const sides = [14, 9, 6][level]!;
    const many = 5 + Math.floor(r() * 2.99);
    const skin = r() < 0.5 ? 'cap' : 'skin';
    turned(b, SHEET, v(0, -0.02, 0), [[0.085, 0], [0.048, 0.1], [0.036, 0.6], [0.022, 0.97]], [7, 5, 3][level]!, firm({ cell: 'stalk', axis: unit(plus(v(0, 1, 0), lean)), light: (_, t) => 0.8 + 0.3 * t, flex: 0.24 }));
    for (let k = 0; k < many; k++) {
      const t = k / (many - 1);
      const [high, out] = [0.2 + 0.78 * t ** 0.84, between(r, 0.24, 0.34) * (1 - 0.68 * t) * (k === 0 ? 0.78 : 1)];
      const at = plus(plus(v(0, high - 0.05 * (1 - t) - 0.02, 0), lean, high), bearing(r() * 6), out * 0.16);
      const axis = unit(plus(plus(v(0, 1, 0), lean), bearing(r() * 6), 0.13 * r()));
      const phase = r() * 9;
      const wave = (a: number): number => 1 + 0.085 * Math.sin(a * TURN * 2 + phase) + 0.045 * Math.sin(a * TURN * 5 + phase * 3);
      const rings: readonly Ring[] = level === 2 ? [[out, -0.006], [0.02, out * 0.36]] : [[out * 0.95, out * -0.06], [out, out * 0.03], [out * 0.78, out * 0.13], [out * 0.42, out * 0.25], [0.02, out * 0.4]];
      turned(b, SHEET, at, rings, sides, firm({ cell: skin, disc: true, axis, wave, light: (_, q) => 1.02 - 0.16 * q, flex: 0.24 }));
      turned(b, SHEET, at, [[0.02, out * 0.1], [out * 0.99, 0.006]], sides, firm({ cell: 'gills', disc: true, axis, wave, light: (_, q) => 0.5 + 0.34 * q, up: 0, flex: 0.24 }));
    }
  },
};

/** Pipes that stand together by their heights, as an organ's do, each with its mouth open. */
const pipes: Form = {
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.07,
  make(b, level, r) {
    const n = [9, 6, 4][level]!;
    const way = r() * 6;
    for (let k = 0; k < n; k++) {
      const turn = way + k * 2.399;
      const tall = k === 0 ? 1 : Math.max(0.3, 1 - 0.68 * (k / n) - 0.1 * r());
      const wide = (0.036 + 0.024 * tall) * between(r, 0.9, 1.15) * [1, 1.12, 1.5][level]!;
      const foot = plus(v(0, -0.02, 0), bearing(turn), k === 0 ? 0 : 0.075 + 0.05 * Math.sqrt(k));
      const axis = unit(plus(v(0, 1, 0), bearing(turn), k === 0 ? 0.02 : 0.05 + 0.05 * r()));
      const rings: readonly Ring[] = level === 2 ? [[wide, 0], [wide * 1.5, tall]] : [[wide * 1.2, 0], [wide * 0.9, tall * 0.3], [wide, tall * 0.82], [wide * 1.55, tall * 0.965], [wide * 1.5, tall]];
      turned(b, SHEET, foot, rings, [8, 6, 4][level]!, firm({ cell: 'pipe', axis, map: (u, t) => [u, 1 - tall * (1 - t)], light: (_, t) => 0.56 + 0.5 * t, flex: 0.24 }));
      turned(b, SHEET, foot, [[wide * 1.5, tall], [wide * 0.5, tall - wide * 2.4]], [8, 6, 4][level]!, firm({ cell: 'throat', disc: true, axis, light: () => 0.8, flex: 0.24 }));
    }
  },
};

const pitch: Form = {
  variants: [4, 2, 2],
  make(b, level, r) {
    const wide = [10.6, 14, 24][level]!; // (it lies over itself: where the ground shows through it in the lantern, it is a field of embers)
    b.face(v(0, 0.55 + 0.4 * r(), 0), v(0, 1, 0), wide * between(r, 0.92, 1.08), 'pitch', { flex: 0, light: [1, 1], normal: unit(v(0.1, 1, 0.1)) }, r() * 0.9);
  },
};

/** What climbs here: shelves, one over the other up the stone, each with its pleats beneath it. */
const shelves: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape(b, line, out, r) {
    const long = line.reduce((s, p, k) => (k ? s + Math.hypot(p.x - line[k - 1]!.x, p.y - line[k - 1]!.y, p.z - line[k - 1]!.z) : 0), 0);
    for (let d = between(r, 0, 0.12); d < long; d += between(r, 0.13, 0.3)) {
      const t = d / long;
      const k = Math.min(line.length - 2, Math.floor(t * (line.length - 1)));
      const f = t * (line.length - 1) - k;
      const at = plus(line[k]!, plus(line[k + 1]!, line[k]!, -1), f);
      const n = unit({ x: out[k]!.x, y: 0, z: out[k]!.z });
      const side = unit(cross(v(0, 1, 0), n));
      const big = (0.36 - 0.2 * t) * between(r, 0.55, 1.15);
      const mid = plus(plus(at, side, (r() - 0.5) * 0.34), n, -0.03);
      const [dip, turn] = [between(r, -0.1, 0.12), r() * 6];
      const shelf = (drop: number) => (u: number, q: number): V3 => {
        const a = (u - 0.5) * Math.PI;
        return plus(plus(plus(mid, side, Math.sin(a) * q * big), n, Math.cos(a) * q * big * 0.86), v(0, 1, 0), (dip * q * q - drop * (1 - q)) * big);
      };
      const half = (u: number, q: number): readonly [number, number] => {
        const a = (u - 0.5) * Math.PI + turn;
        return [0.5 + 0.49 * q * Math.sin(a), 0.5 + 0.49 * q * Math.cos(a)];
      };
      skinned(b, SHEET, 5, 1, (u, q) => shelf(0)(1 - u, q), { cell: r() < 0.5 ? 'crust' : 'pans', map: half, flex: 0, up: 0.4, light: (_, q) => 0.72 + 0.34 * q });
      skinned(b, SHEET, 5, 1, shelf(0.34), { cell: 'gills', map: half, flex: 0, up: 0, light: (_, q) => 0.4 + 0.34 * q });
    }
  },
};

export const YUGGOTH_FORMS: Family = {
  region: 'yuggoth',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.93, 1], [1.08, 1.02, 0.95]],
  forms: { crust, pins, puffs, folds, coral, rods, urns, fans, parasols, nets, terraces, pipes, pitch, shelves },
};
