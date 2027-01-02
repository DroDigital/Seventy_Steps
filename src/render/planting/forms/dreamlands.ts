/**
 * The Dreamlands' plants (2027-01-01; docs/FLORA.md, "The Dreamlands' planting plan"): one family. Every stem ends by bowing, as a sleeper's head does; every blossom is a star of long pointed petals;
 * what is neither is a low round dome. Leaves are a blue-green that pales and silvers to the tip, blossoms moon-white to pale gold, and dusk rose; a few are a clear blue. Painted on one sheet, and put
 * together one unit high (planting/sprout.ts). Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, pointed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, plus, rolled, stemLine, unit, v, type Make, type Sprout } from '../sprout';

const [DEEP, MID, TIP] = [hex('#183133'), hex('#43696b'), hex('#a9c5c3')];
const [WHITE, PALE, HEART] = [hex('#f4efd9'), hex('#cfd3c6'), hex('#e6bd62')];
const [ROSE, DUSK, BLUSH] = [hex('#c98486'), hex('#8a575c'), hex('#dfb5ae')];
const HOLLOW = hex('#5c3639'); // (a rose's throat)
const [THROAT, SHADED] = [hex('#6b4a22'), hex('#8f8c84')]; // (a fallen star's, and the shade of its petals' rims)
const [DULL, DIM, GREY] = [hex('#1f2c2c'), hex('#485957'), hex('#96a5a0')]; // (the hearts', greyer than all the rest: a broad leaf shows its colour as no blade does)
const [BLUE, NIGHT] = [hex('#7c9fd0'), hex('#3f5a92')];
const [WOOD, BARK] = [hex('#6a5f59'), hex('#3a3433')];

/** A leaf's colour: deep at the foot, silvered at the tip, its rib light and one half in its own shade. */
const leaf = (k = 1, from = 0, to = 1): Paint => (t, s) => {
  const h = from + (to - from) * t;
  const c = h < 0.55 ? mixed(DEEP, MID, h / 0.55) : mixed(MID, TIP, (h - 0.55) / 0.45);
  const a = Math.abs(s);
  const rib = a < 0.2 ? 1.16 : s > 0 ? 1.03 : 0.86;
  const vein = a > 0.2 && Math.abs(((t * 7.3 - a * 0.9 + 9) % 1) - 0.5) < 0.13 ? 0.84 : 1; // (its side veins, darker, each drawn on toward the tip)
  return lit(c, k * rib * vein * (a > 0.86 ? 0.8 : 1));
};
/** A leaf that shows its breadth to the lantern (a fern's): a third of its colour taken from it, or it glares. */
const sober = (paint: Paint, k = 1): Paint => (t, s) => {
  const c = paint(t, s);
  const grey = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return lit(mixed(c, [grey, grey, grey], 0.36), k);
};
/** A petal's: its throat warm a good way up, its blade pale with fine veins drawn from it and an edge a shade darker. */
const petal = (throat: RGB, body: RGB, edge: RGB, k = 1): Paint => (t, s) => {
  const a = Math.abs(s);
  const c = mixed(throat, body, Math.min(1, t * (1.9 + 0.9 * a))); // (the warmth runs farthest up the middle)
  const vein = a < 0.1 ? 0.9 : Math.abs(a - 0.42 - 0.12 * t) < 0.07 && t > 0.12 && t < 0.86 ? 0.93 : 1;
  return lit(mixed(c, edge, Math.max(0, a - 0.5) * 1.1 + Math.max(0, t - 0.82) * 1.2), k * vein);
};

/** A dusk rose's petal: dark in the hollow, its own rose along the blade, and edged in its shade, that one petal is told from the next. */
const rosy = (k = 1, spent = 0): Paint => (t, s) => {
  const a = Math.abs(s);
  const c = t < 0.34 ? mixed(HOLLOW, ROSE, t / 0.34) : mixed(ROSE, BLUSH, (t - 0.34) * 0.6);
  const edged = mixed(c, DUSK, Math.min(1, Math.max(0, a - 0.5) * 1.7));
  return lit(mixed(edged, WOOD, spent), k * (a < 0.1 ? 0.86 : s > 0 ? 1.04 : 0.9));
};

const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();

function clump(p: Pen, r: Rng, many: number, foot: number, wide: number, tall: readonly [number, number], lean: number): void {
  const [cx, h] = [p.w / 2, p.h];
  for (let k = 0; k < many; k++) {
    const back = 1 - k / many; // (those behind first, and darker)
    const side = (r() * 2 - 1) * (0.35 + 0.65 * r());
    const high = h * between(r, tall[0], tall[1]) * (1 - 0.25 * Math.abs(side));
    const a: Point = [cx + side * foot, -2];
    const b: Point = [cx + side * lean * p.w + (r() - 0.5) * 20, high];
    const bend = -side * between(r, 0.12, 0.3);
    p.stroke(bow(a, b, bend, 10), (t) => wide * (1 - t) ** 0.62 + 0.3, leaf(0.72 + 0.4 * (1 - back), 0.05, 1));
  }
}

/** A star seen from the front: six long petals and as many short ones behind them, about a warm heart. */
function star(p: Pen, r: Rng, throat: RGB, body: RGB, edge: RGB, n = 6): void {
  const c: Point = [p.w / 2, p.h / 2];
  const long = p.w * 0.475;
  const turn = r() * 0.6;
  for (const [k0, reach, k] of [[0.5, 0.7, 0.74], [0, 1, 1]] as const) for (let i = 0; i < n; i++) {
    const bent = k0 === 0 && i === 2; // (one has not opened as the others have)
    p.petal(c, turn + ((i + k0 + (r() - 0.5) * 0.22) / n) * Math.PI * 2, long * reach * (bent ? 0.8 : between(r, 0.86, 1.02)), long * 0.2 * between(r, 0.86, 1.14), petal(throat, body, edge, k * between(r, 0.94, 1.03)), bent ? 0.34 : (r() - 0.5) * 0.2, 0.4, 0.45);
  }
  p.disc(c, p.w * 0.052, (out) => lit(HEART, 1.1 - 0.4 * out));
}

/** A wild rose from the front: five pointed petals with the dark between them, about a hollow. */
function rose5(p: Pen, c: Point, long: number, half: number, turn: number, k: number, r: Rng): void {
  const bent = Math.floor(r() * 5);
  for (let i = 0; i < 5; i++) p.petal(c, turn + ((i + (r() - 0.5) * 0.24) / 5) * Math.PI * 2, long * (i === bent ? 0.78 : between(r, 0.88, 1)), half * between(r, 0.88, 1.12), rosy(k * between(r, 0.84, 1.06)), i === bent ? 0.3 : (r() - 0.5) * 0.12, 0.42, 0.26);
  p.disc(c, long * 0.17, (out) => lit(HOLLOW, 1 - 0.2 * out));
  p.disc(c, long * 0.1, (out) => lit(HEART, 1 - 0.35 * out));
}

/** A star that hangs half shut, from the side: its petals drawn down and out at their points. */
function hanging(p: Pen, r: Rng, throat: RGB, body: RGB, edge: RGB, at: Point, long: number): void {
  for (const [k, spread] of [[0.72, 0.5], [0.72, -0.5], [0.86, 0.62], [0.86, -0.62], [1, 0.22], [1, -0.24], [1.05, 0]] as const) {
    p.petal(at, Math.PI + spread * between(r, 0.85, 1.05), long * (1 - 0.12 * Math.abs(spread)) * between(r, 0.88, 1.04), long * 0.155, (t, s) => lit(petal(throat, body, edge, k)(t, s), Math.abs(s) > 0.8 ? 0.72 : s > 0.3 ? 0.92 : 1), spread * -0.28, 0.5, 0.36);
  }
  p.disc([at[0], at[1] + long * 0.02], long * 0.11, (out) => lit(MID, 1 - 0.3 * out));
}

const SIZES = {
  grassA: [256, 256], grassB: [256, 256], feather: [256, 512], spire: [128, 512], halfstar: [128, 128], star: [128, 128], rosestar: [128, 128], rosehalf: [128, 128], rosespent: [128, 128], rosebank: [256, 256], neck: [32, 256], bell: [128, 128], petal: [64, 256],
  frond: [128, 512], fiddle: [128, 256], strap: [64, 512], stem: [32, 256], trunk: [64, 256], spray: [256, 256], rosespray: [256, 256], mat: [256, 256], matside: [256, 128],
  moss: [128, 128], heart: [128, 128], caps: [128, 128], reed: [128, 512], lotos: [128, 128], vine: [256, 512], garland: [128, 512], hair: [128, 512], cane: [128, 512], sleep: [256, 256],
  fallen: [64, 128], rosepetal: [64, 128], eye: [32, 32], turf: [256, 256],
} as const;
const SHEET = layOut(SIZES);

/** A twig with leaves to both sides of it, each bowed. */
function twig(p: Pen, r: Rng, line: readonly Point[], leaves: number, long: number, wide: number, k: number): void {
  p.stroke(line, tapered(1.6, 0.7), () => lit(WOOD, 0.8 * k));
  for (let i = 1; i <= leaves; i++) {
    const t = Math.min(1, (i + (r() - 0.5) * 0.7) / leaves);
    const at = line[Math.min(line.length - 1, Math.round(t * (line.length - 1)))]!;
    const before = line[Math.max(0, Math.round(t * (line.length - 1)) - 1)]!;
    const way = Math.atan2(at[0] - before[0], at[1] - before[1]);
    for (const s of i === leaves ? [0] : [-1, 1]) {
      if (s && r() < 0.1) continue; // (one has fallen)
      p.petal(at, way + s * between(r, 0.55, 1.2), long * (1 - 0.35 * t) * between(r, 0.66, 1.16), wide * between(r, 0.82, 1.14), leaf(k * between(r, 0.82, 1.14), 0.25, 1), s * between(r, -0.3, 0.02));
    }
  }
}

function paint(b: Brush): void {
  const r = createRng(90217);
  b.wither = mixed(WOOD, MID, 0.15);
  clump(b.pen('grassA'), r, 40, 92, 4.2, [0.5, 0.97], 0.5);
  clump(b.pen('grassB'), r, 32, 84, 5.2, [0.4, 0.94], 0.52);
  { // tall grass that ends in plumes, all drawn over to one side
    const p = b.pen('feather');
    clump(p, r, 16, 46, 4.4, [0.28, 0.6], 0.5);
    for (let k = 0; k < 6; k++) {
      const x = 104 + ((k * 2) % 6) * 9 + (r() - 0.5) * 12;
      const over = [66, -44, 96, 22, -18, 52][k]! * between(r, 0.85, 1.15);
      const top: Point = [x + over, [372, 408, 442, 498, 462, 424][k]! + between(r, -12, 8)];
      const line = bow([x, -2], top, -over / 420, 20);
      const m = 0.76 + 0.3 * (k / 6);
      p.stroke(line, tapered(1.9, 1), leaf(m, 0.3, 0.9));
      for (let i = 0; i < 62; i++) {
        const t = 0.55 + 0.45 * (i / 62);
        const at = line[Math.round(t * 20)]!;
        const q = line[Math.min(20, Math.round(t * 20) + 1)]!;
        const f = (t * 20) % 1;
        const foot: Point = [at[0] + (q[0] - at[0]) * f, at[1] + (q[1] - at[1]) * f];
        const s = i % 2 ? 1 : -1;
        const long = 27 * Math.sin(Math.PI * Math.min(1, (t - 0.5) * 1.9)) + 5;
        p.stroke(bow(foot, [foot[0] + s * long * 0.5 + Math.sign(over) * 6, foot[1] + long * 0.8], s * -0.2, 4), (u) => 1.45 * (1 - u) + 0.4, (u) => lit(mixed(mixed(MID, TIP, 0.55), mixed(TIP, WHITE, 0.6), u), m * (s > 0 ? 1.04 : 0.8)));
      }
    }
  }
  { // a spire of white stars: a bare stalk, then whorls of them with the dark between, each half in the shade of the one above it, and the last of it in bud (2027-01-02: they lay on one another, and by a lantern it was one pale slab)
    const p = b.pen('spire');
    const line = bow([60, -2], [72, 506], 0.05, 20);
    p.stroke(line, tapered(3.4, 1.2), leaf(0.9, 0.2, 0.7));
    const many = 25;
    for (let i = 0; i < many; i++) {
      const t = 0.33 + 0.65 * (i / (many - 1)) ** 0.94;
      const at = line[Math.min(20, Math.round(t * 20))]!;
      const s = [-1, 0.9, -0.12, 1, -0.86][i % 5]!;
      const big = Math.max(0, 1 - (t - 0.33) / 0.67);
      const y = t * 506;
      const c: Point = [at[0] + s * (9 + 25 * big ** 0.8) * between(r, 0.72, 1.06), y + between(r, -4, 6)];
      p.stroke(bow([at[0], y - 9], c, s * -0.18, 4), () => 1.3, () => lit(MID, 0.8));
      if (t > 0.72) { // (still shut, and green at the foot)
        p.petal([c[0], c[1] - 2], s * 0.55, 8 + 17 * big, 3 + 3 * big, petal(MID, mixed(TIP, PALE, 0.5), DEEP, between(r, 0.8, 1)));
        continue;
      }
      const long = 15 + 11 * big;
      const turn = r() * 2;
      const k = between(r, 0.78, 1.04);
      for (let q = 0; q < 6; q++) { // (those that hang under it have its shade)
        const a = turn + (q / 6) * Math.PI * 2;
        const under = 0.5 - 0.5 * Math.cos(a);
        p.petal(c, a, long * between(r, 0.86, 1.06), long * 0.19, petal(mixed(HEART, PALE, 0.72), WHITE, mixed(SHADED, PALE, 0.35), k * (1 - 0.4 * under)));
      }
      p.disc(c, 2.3, (out) => mixed(THROAT, HEART, 0.95 - 0.4 * out));
    }
  }
  hanging(b.pen('halfstar'), r, HEART, WHITE, PALE, [64, 120], 112);
  star(b.pen('star'), r, HEART, WHITE, PALE);
  rose5(b.pen('rosestar'), [64, 64], 60, 16, r() * 2, 1, r);
  { // one half shut, from beside; and one that is over, its last petals hanging
    const p = b.pen('rosehalf');
    for (const [a, k] of [[-0.62, 0.72], [0.6, 0.76], [-0.3, 0.9], [0.34, 0.94], [0.02, 1.06]] as const) p.petal([64 + a * 10, 26], a, between(r, 82, 94), 17, rosy(k), a * -0.3, 0.5, 0.5);
    for (const a of [-1.1, -0.5, 0.1, 0.7, 1.2]) p.petal([64, 18], a, between(r, 24, 34), 5, leaf(between(r, 0.85, 1.05), 0.2, 0.9));
    p.disc([64, 20], 9, (out) => lit(MID, 0.95 - 0.3 * out));
    const q = b.pen('rosespent');
    for (const a of [-2.2, 2.5, 1.5]) q.petal([64, 66], a, between(r, 44, 58), 12, rosy(0.82, 0.36), a * 0.1, 0.5, 0.4);
    for (const a of [-1.3, -0.6, 0.1, 0.8, 1.4]) q.petal([64, 62], a, between(r, 26, 38), 5, leaf(between(r, 0.8, 1), 0.3, 0.9));
    q.disc([64, 68], 10, (out) => lit(mixed(HEART, WOOD, 0.5), 1 - 0.4 * out));
  }
  b.pen('neck').stroke([[16, -4], [16, 260]], () => 20, (t, s) => lit(mixed(mixed(MID, TIP, 0.5), mixed(TIP, PALE, 0.5), Math.min(1, t * 1.6)), 1.06 - 0.4 * Math.abs(s + 0.25))); // (silver: it is seen before the grass)
  hanging(b.pen('bell'), r, hex('#d8dcd8'), BLUE, NIGHT, [64, 120], 108);
  { // one petal, for the great blossoms, which are of petals
    const p = b.pen('petal');
    p.stroke(bow([32, 0], [32, 254], 0), pointed(29, 0.5, 0.3), (t, s) => lit(mixed(mixed(mixed(MID, HEART, Math.min(1, t * 9)), WHITE, Math.min(1, t * 3)), PALE, Math.max(0, Math.abs(s) - 0.55)), (Math.abs(s) < 0.08 ? 0.86 : 1 - 0.1 * Math.abs(Math.sin(s * 13))) * (1 - 0.34 * Math.max(0, (Math.abs(s) - 0.6) / 0.4)))); // (its rim in its own shade, or six of them are one white patch)
  }
  { // a fern's frond: its leaflets bowed to the tip, long in the middle
    const p = b.pen('frond');
    const line = bow([64, -2], [64, 508], 0, 40);
    for (let i = 0; i < 40; i++) {
      const t = 0.13 + 0.85 * (i / 40); // (its foot is bare)
      const long = 61 * Math.sin(Math.PI * (0.12 + 0.85 * (i / 40))) ** 0.8 + 3;
      for (const s of [-1, 1]) {
        const torn = r() < 0.05;
        p.petal([64, (t + (r() - 0.5) * 0.013) * 508], s * (1.24 - 0.42 * t + (r() - 0.5) * 0.26), long * (torn ? 0.45 : between(r, 0.84, 1.06)), 5.6 * between(r, 0.8, 1.16), sober(leaf((s > 0 ? 1.02 : 0.86) * between(r, 0.84, 1.12), 0.2 + 0.25 * t, 0.7 + 0.2 * t), 0.86), s * between(r, 0.02, 0.3), 0.3, 0.6);
      }
    }
    p.stroke(line, tapered(2.6, 0.8), sober(leaf(1.1, 0.35, 0.9), 0.9));
  }
  { // a crozier: the frond still coiled
    const p = b.pen('fiddle');
    const line: Point[] = bow([50, -2], [30, 170], 0.1, 10) as Point[];
    const c: Point = [70, 192];
    for (let k = 0; k <= 46; k++) {
      const a = Math.PI + 0.1 + (k / 46) * Math.PI * 3.5;
      const q = 42 * (1 - k / 46) ** 0.8 + 3;
      line.push([c[0] + Math.cos(a) * q * 1.02, c[1] - Math.sin(a) * q]);
    }
    const back: RGB = mixed(MID, TIP, 0.35);
    p.stroke(line, (t) => 6.2 - 2.6 * t, sober((t, s) => lit(mixed(back, TIP, t * 0.9), (s > 0 ? 1.06 : 0.72) * (0.8 + 0.25 * Math.abs(Math.sin(t * 90)))), 0.92));
  }
  b.pen('strap').stroke(bow([32, -2], [34, 510], 0.012, 16), pointed(27, 0.4, 0.5), (t, s) => mixed(lit(leaf(1, 0.05, 1)(t, s), 0.92 + 0.1 * Math.sin(s * 22)), WOOD, t > 0.93 || (s > 0.72 && t > 0.5 && t < 0.62) ? 0.7 : 0), 1,
    { bites: [[56, 236, 8], [57, 250, 6], [6, 352, 7]] });
  b.pen('stem').stroke([[16, -4], [16, 260]], () => 20, (t, s) => lit(mixed(MID, TIP, 0.15 + 0.35 * t), 1.05 - 0.45 * Math.abs(s + 0.25)));
  { // a tree-fern's trunk, and the arbour's wood: scarred where its leaves were
    const p = b.pen('trunk');
    p.stroke([[32, -4], [32, 260]], () => 40, (t, s) => lit(mixed(BARK, WOOD, 0.55 + 0.3 * Math.sin(s * 9 + t * 60)), 1.05 - 0.3 * Math.abs(s)));
    for (let k = 0; k < 60; k++) p.petal([r() * 64, r() * 250], (r() - 0.5) * 0.7, between(r, 14, 26), 4, (t) => lit(mixed(BARK, WOOD, 0.3 + t), between(r, 0.7, 1.15)));
  }
  for (const name of ['spray', 'rosespray'] as const) {
    const p = b.pen(name);
    for (let k = 0; k < 9; k++) {
      const a = (k / 8 - 0.5) * 2.5 + (r() - 0.5) * 0.2;
      const long = between(r, 150, 236) * (1 - 0.18 * Math.abs(a));
      const m = 0.68 + 0.42 * ((k * 5) % 9) / 9;
      twig(p, r, bow([128, 4], [Math.min(246, Math.max(10, 128 + Math.sin(a) * long * 0.9)), 4 + Math.cos(a * 0.72) * long], a * -0.14, 14), 9, 33, 8.4, m);
    }
    if (name === 'rosespray') for (const [x, y, long] of [[62, 176, 31], [136, 218, 27], [112, 138, 35], [196, 172, 30], [176, 104, 24], [58, 104, 22]] as const) rose5(p, [x + (r() - 0.5) * 12, y + (r() - 0.5) * 12], long, long * 0.27, r() * 2, between(r, 0.86, 1.04), r);
  }
  { // a bank of it, as one sees it from afar: the dark of its leaves first, and its blossoms by clusters
    const p = b.pen('rosebank');
    for (let k = 0; k < 12; k++) {
      const a = (k / 11 - 0.5) * 2.3 + (r() - 0.5) * 0.2;
      const long = between(r, 170, 244) * (1 - 0.2 * Math.abs(a));
      twig(p, r, bow([128 + a * 60, -4], [Math.min(246, Math.max(10, 128 + Math.sin(a) * long * 0.85)), Math.cos(a * 0.7) * long], a * -0.16, 14), 12, 26, 7.4, 0.6 + 0.4 * (((k * 5) % 12) / 12));
    }
    for (const [cx, cy, many] of [[64, 120, 4], [118, 190, 5], [190, 140, 5], [150, 92, 3], [214, 74, 2], [34, 66, 2]] as const) for (let k = 0; k < many; k++) {
      const [a, d] = [k * 2.4 + r(), 21 * Math.sqrt(k)];
      rose5(p, [cx + Math.sin(a) * d, cy + Math.cos(a) * d * 0.8], between(r, 13, 17), 4.6, r() * 2, between(r, 0.8, 1.05), r);
    }
  }
  { // the mat of little leaves the fallen stars lie in, from above
    const p = b.pen('mat');
    for (let k = 0; k < 520; k++) {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 112];
      const edge = d / 112;
      p.petal([128 + Math.sin(a) * d, 128 + Math.cos(a) * d], a + (r() - 0.5) * 1.6, between(r, 12, 21), 4.6, leaf(between(r, 0.62, 1.05) * (1.05 - 0.2 * edge), 0.2, 0.85));
    }
    for (const [x, y, long] of [[74, 92, 23], [104, 66, 17], [58, 58, 13], [172, 176, 21], [196, 146, 15], [150, 206, 12]] as const) { // (few, unequal and in two companies, the leaves bare between: a carpet of them is one white sheet)
      const c: Point = [x + (r() - 0.5) * 16, y + (r() - 0.5) * 16];
      const [turn, m] = [r() * 2, between(r, 0.56, 0.84)];
      p.blossom(c, 6, long, long * 0.2, turn, petal(mixed(THROAT, HEART, 0.5), WHITE, SHADED, m));
      p.disc(c, long * 0.13, () => HEART);
    }
  }
  { // and from beside
    const p = b.pen('matside');
    for (let k = 0; k < 90; k++) {
      const x = between(r, 12, 244);
      p.petal([x, -2], (r() - 0.5) * 1.5, between(r, 22, 74), 5.4, leaf(between(r, 0.7, 1.05), 0.1, 0.9));
    }
    for (let k = 0; k < 7; k++) {
      const c: Point = [26 + k * 33 + (r() - 0.5) * 20, between(r, 56, 106)];
      p.stroke(bow([c[0] + (r() - 0.5) * 24, 0], c, 0.1), () => 1.2, leaf(0.9, 0.3, 0.8));
      p.blossom(c, 6, 18, 4.2, r(), petal(HEART, WHITE, PALE, between(r, 0.7, 0.95)));
      p.disc(c, 2.4, () => HEART);
    }
  }
  { // moss: domes the size of a thumb, silvered on their crowns
    const p = b.pen('moss');
    for (let k = 0; k < 150; k++) {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 52];
      const m = between(r, 0.75, 1.1);
      p.disc([64 + Math.sin(a) * d, 64 + Math.cos(a) * d], between(r, 6, 11), (out, turn) => lit(mixed(mixed(MID, TIP, 0.5), DEEP, out ** 1.6), m * (1 + 0.14 * Math.sin(turn * 9))));
    }
  }
  { // a leaf like a heart: two round lobes, and a point that bows
    const p = b.pen('heart');
    const lobe = (k: number): ((out: number, turn: number) => RGB) => (out) => lit(mixed(DULL, DIM, 0.34 + 0.2 * out), k);
    p.disc([64 - 27, 29], 24, lobe(0.84));
    p.disc([64 + 27, 29], 24, lobe(1.02));
    const half = (t: number): number => 50 * (t < 0.1 ? 0.96 + 0.4 * t : Math.cos((Math.PI / 2) * ((t - 0.1) / 0.9) ** 1.12) ** 0.94) * (1 - 0.16 * Math.sin(Math.PI * t));
    p.stroke(bow([64, 37], [67, 126], 0.03), half, (t, s) => {
      const a = Math.abs(s);
      const vein = a < 0.045 ? 1.16 : Math.abs(((a * 0.5 + t * 1.2) * 4.5) % 1 - 0.5) < 0.07 ? 1.07 : 1; // (faint: it is the leaf one is to see)
      const own = mixed(mixed(DULL, DIM, 0.3 + 0.5 * t), GREY, 0.34 * Math.max(0, t - 0.55) / 0.45);
      return lit(mixed(own, WOOD, t > 0.94 ? 0.5 : 0), vein * (s > 0 ? 1.04 : 0.8));
    }, 1, { bites: [[108, 62, 7]] });
  }
  { // pale caps, by threes
    const p = b.pen('caps');
    for (const [x, high, wide, m] of [[30, 58, 17, 0.8], [98, 70, 20, 0.88], [62, 104, 27, 1]] as const) {
      p.stroke(bow([x + 3, -2], [x, high - wide * 0.4], 0.05), tapered(4, 2.8), (_, s) => lit(PALE, m * (0.82 - 0.2 * s)));
      for (let q = 0; q <= 14; q++) p.stroke([[x - wide + (q * wide * 2) / 14, high - wide * 0.45], [x, high - wide * 0.1]], () => 1.6, () => lit(PALE, 0.55 * m));
      p.disc([x, high - wide * 0.42], wide, (out, turn) => (Math.cos(turn) < -0.12 ? lit(PALE, 0.5 * m) : lit(mixed(WHITE, mixed(PALE, WOOD, 0.35), out ** 2), m * (1 - 0.12 * Math.sin(turn)))), 0.92);
    }
  }
  { // a reed: long blades off one cane, and a plume that nods
    const p = b.pen('reed');
    const line = bow([60, -2], [76, 470], 0.03, 20);
    for (let k = 0; k < 9; k++) {
      const y = 20 + k * 38;
      const s = k % 2 ? 1 : -1;
      p.stroke(bow([61 + y * 0.03, y], [64 + s * between(r, 36, 58), y + between(r, 90, 150)], s * 0.2, 8), (t) => 4.2 * (1 - t) ** 0.6 + 0.3, leaf(between(r, 0.78, 1.05), 0.15, 1));
    }
    p.stroke(line, tapered(2.8, 1.6), leaf(1.05, 0.2, 0.8));
    for (let k = 0; k < 64; k++) {
      const t = k / 64;
      const at: Point = [74 + 14 * t * t, 392 + 104 * t];
      const s = k % 2 ? 1 : -1;
      const long = 17 * Math.sin(Math.PI * (0.12 + 0.86 * t)) + 4;
      p.stroke(bow(at, [at[0] + s * long + 5, at[1] + long * 0.3 - 8 * t], -s * 0.2, 4), (u) => 2 * (1 - u) + 0.4, (u) => lit(mixed(WOOD, PALE, 0.35 + 0.55 * u), s > 0 ? 1.05 : 0.85));
    }
  }
  b.pen('lotos').disc([64, 64], 61, (out, turn) => {
    const rib = Math.abs(((turn / (Math.PI * 2)) * 14 + 20) % 1 - 0.5) < 0.05 + 0.05 * (1 - out);
    return lit(mixed(mixed(MID, TIP, 0.18 + 0.1 * out), TIP, out > 0.93 ? 0.6 : 0), (rib ? 1.22 : 1) * (0.94 + 0.08 * Math.sin(turn * 2)));
  });
  { // the antique vine: laid leaves, each over the next, the way water runs
    const p = b.pen('vine');
    for (let k = 0; k < 7; k++) p.stroke(bow([20 + k * 36, -2], [30 + ((k * 97) % 200), 510], (r() - 0.5) * 0.3, 16), tapered(3.4, 1), () => lit(WOOD, 0.8));
    for (let k = 0; k < 330; k++) {
      const t = k / 330;
      const y = 500 - 500 * t + (r() - 0.5) * 30;
      const edge = 1 - 0.55 * Math.max(0, y / 512 - 0.35) ** 1.4; // (it thins to its top, and its rim is never straight)
      const x = 128 + (r() * 2 - 1) * 112 * edge * (0.86 + 0.14 * Math.sin(y * 0.05));
      const m = between(r, 0.66, 1.12);
      p.petal([x, y + 14], Math.PI + (r() - 0.5) * 1.3, between(r, 26, 40), between(r, 9.5, 13), leaf(m, 0.12, 0.92), 0, 0.32, 0.55);
    }
    for (let k = 0; k < 9; k++) {
      const c: Point = [between(r, 50, 206), between(r, 40, 420)];
      p.blossom(c, 6, 17, 4, r(), petal(HEART, WHITE, PALE, between(r, 0.85, 1)));
      p.disc(c, 2.4, () => HEART);
    }
  }
  { // what hangs from the boughs: a cord of leaves and dusk-rose stars, thinning to its end. (Its foot is where it is tied: the top of the cell.)
    const p = b.pen('garland');
    p.stroke(bow([64, 514], [64, 20], 0.02), tapered(1.8, 0.8), () => WOOD);
    for (let k = 0; k < 64; k++) {
      const y = 506 - (k + (r() - 0.5) * 0.9) * 7.6;
      const s = (k % 2 ? 1 : -1) * (r() < 0.12 ? -1 : 1);
      const big = 0.35 + 0.65 * (y / 512);
      p.petal([64, y], Math.PI - s * between(r, 0.5, 1.15), 44 * big * between(r, 0.7, 1.12), 9.5 * big, leaf(between(r, 0.72, 1.08), 0.2, 1), s * between(r, 0, 0.3));
    }
    for (let k = 0; k < 30; k++) {
      const y = 490 - k * 15.6;
      const big = 0.4 + 0.6 * (y / 512);
      const c: Point = [64 + (r() * 2 - 1) * 30 * big, y];
      const body = mixed(ROSE, BLUSH, r() * 0.9);
      const [turn, m] = [r(), between(r, 0.85, 1.05)];
      p.blossom(c, 6, 21 * big, 5 * big, turn, petal(hex('#efd2a2'), body, DUSK, m));
      p.disc(c, 2.3, () => HEART);
    }
  }
  { // grey-hair: the long moss of old boughs
    const p = b.pen('hair');
    for (let k = 0; k < 46; k++) {
      const x = 64 + (r() * 2 - 1) * 50;
      const end: Point = [64 + (x - 64) * between(r, 0.35, 1), 512 - between(r, 180, 506) * (1 - 0.35 * Math.abs(x - 64) / 50)];
      p.stroke(bow([x, 514], end, (r() - 0.5) * 0.1, 16), (t) => 3 * (1 - t) ** 0.5 + 0.5, (t, s) => lit(mixed(mixed(MID, PALE, 0.3), TIP, t), (0.72 + 0.4 * (k / 46)) * (s > 0 ? 1 : 0.85)));
    }
  }
  { // a rose's cane, leaved
    const p = b.pen('cane');
    const line = bow([64, -2], [64, 506], 0.02, 30);
    for (let k = 1; k < 24; k++) for (const s of [-1, 1]) if (r() > 0.08) p.petal([64, (k + (r() - 0.5) * 0.6) * 21], s * between(r, 0.6, 1.35), 52 * (1 - 0.4 * (k / 24)) * between(r, 0.66, 1.1), 12 * between(r, 0.8, 1.12), leaf(between(r, 0.74, 1.1), 0.15, 0.95), s * -0.14, 0.38, 0.4);
    p.stroke(line, tapered(3.2, 1), () => lit(mixed(WOOD, MID, 0.4), 0.9));
  }
  { // a few sleepers, as one sees them from afar
    const p = b.pen('sleep');
    clump(p, r, 18, 70, 5, [0.25, 0.55], 0.42);
    for (let k = 0; k < 7; k++) {
      const x = 40 + k * 29;
      const s = r() < 0.75 ? 1 : -1;
      const high = between(r, 180, 236);
      const line = [...bow([x - s * 6, -2], [x, high - 16], 0.03 * s, 8), [x + s * 5, high - 4] as Point, [x + s * 12, high - 2] as Point, [x + s * 17, high - 10] as Point];
      p.stroke(line, tapered(2.4, 1.6), leaf(1, 0.2, 0.75));
      hanging(p, r, HEART, WHITE, PALE, [x + s * 18, high - 8], 50);
    }
  }
  { // one petal of a fallen star: dark in its throat, a shade down its middle and round its rim, and one half in the other's shade, so that six of them are six
    const p = b.pen('fallen');
    p.stroke(bow([32, 0], [32, 126], 0), pointed(25, 0.46, 0.34), (t, s) => {
      const a = Math.abs(s);
      const c = t < 0.2 ? mixed(THROAT, HEART, t / 0.2) : mixed(HEART, WHITE, Math.min(1, (t - 0.2) / 0.26));
      return lit(mixed(c, SHADED, Math.max(0, a - 0.42) * 1.25), (a < 0.1 ? 0.8 : s > 0 ? 1 : 0.84) * (0.62 + 0.38 * Math.min(1, t / 0.5)));
    });
  }
  { // one of a dusk rose's, and the eye in the middle of either
    const p = b.pen('rosepetal');
    p.stroke(bow([32, 0], [32, 126], 0), pointed(29, 0.6, 0.5), rosy(1));
    const q = b.pen('eye');
    q.disc([16, 16], 15, (out, turn) => lit(mixed(HEART, WOOD, 0.75 * out ** 2), 1.06 - 0.3 * Math.abs(Math.sin(turn * 4)) * out));
  }
  { // the mat alone, as one stands over it: the blossoms in it are of petals there
    const p = b.pen('turf');
    for (let k = 0; k < 560; k++) {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 112];
      p.petal([128 + Math.sin(a) * d, 128 + Math.cos(a) * d], a + (r() - 0.5) * 1.6, between(r, 12, 21), 4.6, leaf(between(r, 0.58, 1.05) * (1.05 - 0.25 * (d / 112)), 0.2, 0.85));
    }
  }
  b.mottle();
}

const UP = v(0, 1, 0);
const CROWD: readonly [number, number] = [0.4, 1.04];

/** Bent cards of grass in a round, leaning out. */
function tuft(b: Sprout, r: Rng, n: number, half: number, reach: number, steps: number, o: Make = {}, high = 1): void {
  for (let k = 0; k < n; k++) {
    const yaw = ((k + (r() - 0.5) * 0.5) / n) * Math.PI * 2;
    const foot = plus(v(0, -0.06, 0), bearing(yaw), 0.16 * half);
    b.card(foot, yaw, high * between(r, 0.82, 1.06), reach * between(r, 0.7, 1.2), half * between(r, 0.85, 1.12), r() < 0.5 ? 'grassA' : 'grassB', steps, { light: CROWD, flutter: 0.1, ...o }, (r() - 0.5) * 0.5);
  }
}
/** Long leaves from the foot, bowing out. */
function straps(b: Sprout, r: Rng, n: number, long: number, half: number, steps: number): void {
  for (let k = 0; k < n; k++) {
    const yaw = ((k + r() * 0.6) / n) * Math.PI * 2;
    const line = stemLine(yaw, long * between(r, 0.62, 1), long * between(r, 0.35, 0.7), 0.3, steps);
    b.strip(line, (t) => half * (0.5 + 0.9 * t) * (t > 0.8 ? 0.8 : 1), bearing(yaw + Math.PI / 2), 'strap', { light: [0.45, 1.02], flex: 0.7 });
  }
}
const last = <T>(list: readonly T[]): T => list[list.length - 1]!;

const silverfall: Form = {
  variants: [4, 3, 2], uneven: 0.16,
  make(b, level, r) {
    if (level === 0) tuft(b, r, 4, 0.8, 0.5, 2); // (broader than it is high: what closes the ground must touch the next)
    else if (level === 1) tuft(b, r, 3, 1.25, 0.5, 2, { flutter: 0 });
    else tuft(b, r, 3, 2.7, 0.5, 1, { flutter: 0, light: [0.55, 1] });
  },
};

const moonmoss: Form = {
  variants: [4, 3, 2], uneven: 0.2,
  make(b, level, r) {
    const lumps = [5, 3, 2][level]!;
    for (let k = 0; k < lumps; k++) { // cushions, each its own height, run together
      const wide = [1.7, 2.7, 7.4][level]! * between(r, 0.75, 1.15);
      const yaw = k * 2.4 + r();
      const at = plus(v(0, 0, 0), bearing(yaw), k ? wide * between(r, 0.6, 0.95) : 0);
      const high = between(r, 0.62, 1.08);
      const [along, side] = [bearing(yaw), bearing(yaw + Math.PI / 2)];
      const line = (level === 0 ? [-1, -0.62, -0.1, 0.5, 1] : [-1, -0.3, 0.45, 1]).map((t) => plus(plus(at, UP, (1 - t * t) * high - 0.16), along, t * wide));
      const m = between(r, 0.74, 1.02);
      b.strip(line, () => wide * 0.86, side, 'moss', { normal: unit(plus(UP, side, (r() - 0.5) * 0.5)), flex: 0, light: [m, m] });
    }
    if (level === 0) for (let k = 0; k < 5; k++) { // and the threads that stand in it
      const yaw = k * 2.4 + r() * 2;
      b.card(plus(v(0, 0.2, 0), bearing(yaw), between(r, 0.4, 1.9)), yaw, between(r, 1, 1.45), 0.4, 0.5, 'grassB', 1, { light: [0.6, 1], u: [0.3, 0.62] });
    }
  },
};

/** Hearts-in-sleep: a rosette of three sizes out of one middle, the great ones lying, the small still standing, and of every three one turned on its side. */
const hearts: Form = {
  variants: [5, 3, 2], uneven: 0.34,
  make(b, level, r) {
    const rounds = ([[[5, 0.82, 0.5, -0.02], [4, 0.6, 0.28, 0.36], [3, 0.4, 0.1, 0.95]], [[4, 1.12, 0.58, 0], [3, 0.78, 0.26, 0.5]], [[4, 3.6, 1.5, 0]]] as const)[level]!;
    let k = Math.floor(r() * 3);
    for (const [n, long0, ring, tilt] of rounds) for (let q = 0; q < n; q++, k++) {
      const yaw = k * 2.4 + (r() - 0.5) * 0.7;
      const out = bearing(yaw);
      const long = long0 * between(r, 0.78, 1.14);
      const up = tilt * between(r, 0.7, 1.3);
      const foot = plus(v(0, level === 2 ? 0.62 : between(r, 0.5, 0.72) - 0.14 * ring, 0), out, ring * between(r, 0.7, 1.2));
      const line = [0, 0.35, 0.7, 1].map((t) => plus(plus(foot, out, long * t * Math.cos(up)), UP, level === 2 ? 0.3 - 0.5 * t * t : long * (Math.sin(up) * t - 0.34 * t * t)));
      const o: Make = { light: [0.56 + 0.1 * q / n, 1], flex: 0.5, flutter: 0.1, phase: r() };
      const side = bearing(yaw + Math.PI / 2);
      const roll = k % 3 === 0 ? (r() < 0.5 ? -1 : 1) * between(r, 0.75, 1.25) : 0;
      if (roll && level < 2) b.strip(line, () => long * 0.46, plus({ x: side.x * Math.cos(roll), y: 0, z: side.z * Math.cos(roll) }, UP, Math.sin(roll)), 'heart', { ...o, normal: unit(plus(side, UP, 0.5)) });
      else if (level === 0) b.vee(line, () => long * 0.56, side, 'heart', 0.32, { ...o, normal: unit(plus(UP, out, 0.35)) });
      else b.strip(line, () => long * 0.53, side, 'heart', { ...o, normal: unit(plus(UP, out, 0.35)) });
      if (level === 0) b.strip([v(0, 0, 0), plus(foot, out, long * 0.14)], () => 0.028, side, 'stem', { light: [0.3, 0.62] });
    }
  },
};

/**
 * Fallen stars: a mat of little leaves, and in it the blossoms, by companies with the bare mat between. Each is a cup of six petals on its own short neck, turned a little aside, of every four one still shut.
 * (2027-01-02: each mat had three of them, flat and level, and over a meadow they were scraps of paper evenly strewn.)
 */
const stars: Form = {
  variants: [7, 3, 2], uneven: 0.1,
  make(b, level, r, which) {
    const wide = [1.75, 2.9, 8.4][level]!;
    const turn = r() * 3;
    b.face(v(0, 0.34, 0), v((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3), wide, level === 0 ? 'turf' : 'mat', { light: [0.82, 0.9], flex: 0.3 }, turn);
    const sides = [3, 2, 2][level]!;
    for (let k = 0; k < sides; k++) b.card(plus(v(0, -0.05, 0), bearing(turn + k * 2), 0.25 * wide * (k - 0.6)), turn + k * 2.1, 0.95, 0.3, wide * 0.72, level === 0 ? 'grassB' : 'matside', 1, { light: [0.5, 0.95], flutter: 0.06 });
    if (level > 0) return;
    const many = [5, 0, 2, 0, 3, 0, 0][which % 7]!;
    const middle = plus(v(0, 0, 0), bearing(turn), many > 1 ? 0.5 : 0);
    for (let k = 0; k < many; k++) {
      const a = turn + k * 2.4;
      const foot = plus(middle, bearing(a), k ? between(r, 0.55, 0.8) * Math.sqrt(k) : 0);
      const shut = k % 4 === 2;
      const size = (k === 0 ? 0.66 : between(r, 0.42, 0.58)) * (shut ? 0.86 : 1);
      const way = bearing(a + (r() - 0.5) * 1.2);
      const at = plus(plus(foot, UP, between(r, 0.55, 0.9)), way, 0.12);
      const phase = r();
      const o: Make = { heart: [0.04, 0.14], flex: 1.4, bough: [0.05, 0.07], phase };
      b.strip([plus(foot, UP, 0.2), at], () => 0.035, bearing(a + 1.57), 'stem', { ...o, light: [0.5, 0.85], heart: [0, 0] });
      const axis = plus(UP, way, shut ? 0.35 : between(r, 0.35, 1));
      b.bloom(at, axis, shut ? 4 : 6, size, size * (shut ? 0.24 : 0.2), shut ? 0.2 : between(r, 0.62, 0.86), 'fallen', 2, { ...o, light: [0.72, 1] }, r() * 2);
      if (!shut) b.face(plus(at, unit(axis), size * 0.16), axis, size * 0.17, 'eye', { ...o, light: [0.9, 0.9] });
    }
  },
};

/** A star on the crook of its neck, as far open as `open` says: of petals near by, of two pictures crossed farther off. */
function sleeper(b: Sprout, r: Rng, level: Level_, yaw: number, high: number, foot: ReturnType<typeof v>, size: number, open: number): void {
  const line = stemLine(yaw, high, high * between(r, 0.18, 0.36), 0.17, level === 0 ? 8 : 4, foot);
  const phase = r();
  const swing: readonly [number, number] = [0, 0.16];
  b.strip(line, tapered(0.02, 0.013), bearing(yaw + Math.PI / 2), 'neck', { light: [0.55, 1.12], bough: swing, phase });
  if (level === 0) b.strip(line, tapered(0.02, 0.013), bearing(yaw), 'neck', { light: [0.5, 0.95], bough: swing, phase });
  const tip = last(line);
  const hang = unit(plus(v(0, -1, 0), bearing(yaw + (r() - 0.5) * 1.2), between(r, 0.15, 0.95)));
  const o: Make = { heart: [0.24, 0.1], bough: [0.16, 0.24], phase };
  if (level === 0) { // three petals over three, the under ones in their shade
    const turn = r() * 2;
    b.bloom(plus(tip, hang, -0.01), hang, 3, size * 1.1, size * 0.2, open * 0.9, 'petal', 3, { ...o, light: [0.7, 0.8] }, turn + Math.PI / 3);
    b.bloom(plus(tip, hang, -0.01), hang, 3, size * 1.18, size * 0.2, open, 'petal', 3, { ...o, light: [0.9, 1.05] }, turn);
  } else for (const turn of [0.4, 1.97]) {
    b.strip([plus(tip, hang, size * 1.06), plus(tip, hang, -size * 0.06)], () => size * 0.55, bearing(yaw + turn), 'halfstar', { ...o, light: [0.92, 1.05], normal: unit(plus(UP, bearing(yaw), 0.5)) });
  }
}
type Level_ = 0 | 1 | 2;

const sleepers: Form = {
  variants: [6, 3, 2], casts: true, uneven: 0.2,
  make(b, level, r, which) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.03, 0), turn, 1, 0.1, 1.5, 'sleep', 1, { light: [0.5, 1.05], heart: [0, 0.12] });
      return;
    }
    tuft(b, r, level === 0 ? 3 : 2, 0.3, 0.3, 2, { light: [0.3, 0.84] }, 0.4);
    const n = level === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) { // the tallest opened, the next half shut, and of every third plant one in bud
      const bud = level === 0 && k === 2 && which % 3 !== 1;
      const size = (level === 0 ? [0.205, 0.165, bud ? 0.1 : 0.14][k]! : [0.23, 0.18][k]!) * between(r, 0.86, 1.14);
      sleeper(b, r, level, r() * Math.PI * 2, k === 0 ? 1 : between(r, 0.56, 0.9), plus(v(0, 0, 0), bearing(k * 2.2 + r()), k === 0 ? 0 : 0.17), size, bud ? 0.1 : k === 0 ? between(r, 0.72, 0.95) : between(r, 0.34, 0.6));
    }
  },
};

const moonfeather: Form = {
  variants: [4, 3, 2], bows: true, casts: true, uneven: 0.14,
  make(b, level, r) {
    const [n, half] = [[4, 0.27], [3, 0.4], [2, 1.15]][level] as [number, number];
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.03, 0), bearing(k * 2.4), 0.09), (r() - 0.5) * 0.9 + (k % 2) * 1.57, between(r, 0.86, 1.06), between(r, 0.16, 0.34), half, 'feather', level === 2 ? 1 : 3, { light: [0.42, 1.08], flutter: level === 0 ? 0.12 : 0, heart: [0, 0.1] }, k % 2 ? Math.PI / 2 : 0);
    if (level < 2) tuft(b, r, level === 0 ? 3 : 2, 0.3, 0.3, 2, {}, 0.42);
  },
};

/** The undying rose: a thicket dark with leaves, and out of it canes that arch, each with a spray of roses toward its end: one or two open, one half shut, here and there one that is over. */
const rose: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.14,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.3, 2.4]) b.card(v(0, -0.04, 0), turn, 0.92, 0.3, 0.9, 'rosebank', 1, { light: [0.45, 1] });
      return;
    }
    const thick = level === 0 ? 7 : 4;
    for (let k = 0; k < thick; k++) {
      const yaw = k * 2.4 + r() * 0.5;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.05), yaw, between(r, 0.5, 0.74), between(r, 0.3, 0.52), level === 0 ? 0.32 : 0.46, level === 1 && k % 2 ? 'rosespray' : 'spray', 2, { light: [0.3, 0.86], flutter: 0.14, bough: [0, 0.06], phase: r() });
    }
    const n = level === 0 ? 7 : 4;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.7) / n) * Math.PI * 2;
      const line = stemLine(yaw, between(r, 0.62, 1), between(r, 0.5, 0.95), 0.4, level === 0 ? 7 : 4, v(0, -0.02, 0));
      const phase = r();
      b.vee(line, (t) => (level === 0 ? 0.12 : 0.16) * (0.5 + 0.6 * Math.sin(2.6 * t + 0.3)), bearing(yaw + Math.PI / 2), 'cane', 0.5, { light: [0.4, 1], bough: [0, 0.12], phase, flutter: 0.1 });
      if (k % 3 === 2) continue; // (this one has none this year)
      const o: Make = { bough: [0.1, 0.12], phase, flex: 1, heart: [0.05, 0.05] };
      const heads = level === 0 ? 3 : 1;
      for (let q = 0; q < heads; q++) {
        const at = line[line.length - 1 - q * (level === 0 ? 1 : 0)]!;
        const way = bearing(yaw + (q - 0.8) * 0.9 + (r() - 0.5) * 0.8);
        const size = (level === 0 ? 0.115 : 0.15) * between(r, 0.78, 1.16);
        const stalk = plus(plus(at, UP, 0.05 + 0.05 * q), way, 0.05);
        if (level === 0) b.strip([at, stalk], () => 0.008, bearing(yaw + 1.57), 'stem', { ...o, light: [0.6, 0.9] });
        if (level === 0 && q === 1) for (const turn of [0, 1.57]) b.strip([plus(stalk, UP, -size * 0.3), plus(plus(stalk, UP, size * 1.3), way, size * 0.4)], () => size * 0.8, bearing(yaw + turn), 'rosehalf', { ...o, light: [0.62, 0.86] });
        else if (level === 0 && q === 2 && r() < 0.5) b.face(stalk, plus(way, UP, 0.2), size * 0.86, 'rosespent', { ...o, light: [0.85, 0.95] }, (r() - 0.5) * 0.7);
        else if (level === 0) { // (of its petals, a shallow cup: a flat picture of one was a pink paper star before the lens)
          const axis = plus(UP, way, between(r, 0.7, 1.5));
          b.bloom(stalk, axis, 5, size, size * 0.31, between(r, 0.62, 0.84), 'rosepetal', 2, { ...o, light: [0.62, 0.9] }, r() * 3);
          b.face(plus(stalk, unit(axis), size * 0.15), axis, size * 0.17, 'eye', { ...o, light: [0.74, 0.74] });
        } else b.face(stalk, plus(UP, way, between(r, 0.7, 1.5)), size, 'rosestar', { ...o, light: [0.78, 0.88] }, r() * 3);
      }
    }
  },
};

const asphodel: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) { // several, each its own height, or a band of them is a fence
      for (let k = 0; k < 3; k++) {
        const yaw = k * 1.9 + r();
        const foot = plus(v(0, 0, 0), bearing(k * 2.1 + r()), k ? between(r, 0.4, 0.85) : 0);
        b.strip(stemLine(yaw, k ? between(r, 0.55, 0.92) : 1, 0.16, 0.04, 2, foot), () => 0.2, bearing(yaw + 1.2), 'spire', { light: [0.6, 1.02], v: [0, 1] });
      }
      return;
    }
    const spires = level === 0 ? 3 : 2;
    for (let k = 0; k < spires; k++) {
      const yaw = (r() - 0.5) * 2.6;
      const high = k === 0 ? 1 : between(r, 0.42, 0.86);
      const line = stemLine(yaw, high, between(r, 0.12, 0.36), 0.08, level === 0 ? 5 : 3, plus(v(0, 0, 0), bearing(k * 2.5 + r()), k ? 0.16 : 0)); // (each bowed at its tip)
      const o: Make = { heart: [0, 0.1], light: [0.66, 1.05], bough: [0, 0.09], phase: r() };
      for (const turn of [0, Math.PI / 2]) b.strip(line, () => (level === 0 ? 0.085 : 0.12) * (0.7 + 0.3 * high), bearing(yaw + turn), 'spire', o);
    }
    straps(b, r, level === 0 ? 9 : 5, 0.62, level === 0 ? 0.03 : 0.045, level === 0 ? 4 : 2);
  },
};

const bells: Form = {
  variants: [3, 2, 1], bows: true, casts: true,
  make(b, level, r) {
    for (let w = 0; w < [2, 2, 1][level]!; w++) {
      const yaw = (r() - 0.5) * 0.8;
      const high = w ? between(r, 0.64, 0.82) : 1;
      const line = stemLine(yaw, high, 0.36, 0.16, 8, plus(v(0, 0, 0), bearing(yaw + 2), w * 0.12));
      b.strip(line, tapered(0.014, 0.007), bearing(yaw + Math.PI / 2), 'stem', { light: [0.5, 1], bough: [0, 0.12], phase: 0.3 });
      const n = [11, 6, 4][level]!;
      for (let k = 0; k < n; k++) {
        const at = line[Math.min(8, 2 + Math.round((k / n) * 6.4))]!;
        const side = bearing(yaw + (k % 2 ? 1.1 : -1.1) + (r() - 0.5) * 0.5);
        const size = [0.115, 0.15, 0.21][level]! * (1.18 - 0.55 * (k / n));
        const tip = plus(at, side, 0.05);
        const broad = bearing(yaw + Math.PI / 2 + (r() - 0.5) * 1.6);
        b.strip([plus(tip, v(0, -1, 0), size * 1.05), tip], () => size * 0.56, broad, 'bell', { heart: [0.16, 0.05], bough: [0.2, 0.1], phase: r(), normal: unit(plus(UP, side, 0.6)) });
      }
    }
    if (level < 2) straps(b, r, level === 0 ? 8 : 5, 0.5, 0.036, level === 0 ? 4 : 2);
  },
};

const ferns: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.14,
  make(b, level, r) {
    const n = [9, 6, 5][level]!;
    for (let k = 0; k < n; k++) { // an outer round that arches low, and an inner one that stands over it
      const inner = k % 3 === 2;
      const yaw = k * 2.3 + r() * 0.5;
      const high = inner ? between(r, 0.82, 1) : between(r, 0.5, 0.72);
      const line = stemLine(yaw, high, inner ? between(r, 0.42, 0.6) : between(r, 0.72, 0.98), 0.3, [6, 3, 2][level]!, v(0, -0.02, 0));
      const o: Make = { light: [0.34, 1.04], flex: 0.8, bough: [0, 0.1], phase: r(), flutter: 0.08 };
      const side = bearing(yaw + Math.PI / 2);
      if (level === 0) b.vee(k % 3 === 1 ? rolled(line, 0.04) : line, () => 0.165, side, 'frond', 0.42, o);
      else if (level === 1) b.vee(line, () => 0.2, side, 'frond', 0.42, o);
      else b.strip(line, () => 0.32, side, 'frond', o);
    }
    for (let k = 0; k < [2, 1, 1][level]!; k++) { // the young ones, still asleep: few, and no paler than the rest, or a slope of them is a page of curls
      const yaw = k * 2.1 + r();
      const high = between(r, 0.78, 1.08);
      b.strip([0, 0.5, 1].map((t) => plus(v(0, high * t - 0.02, 0), bearing(yaw), 0.16 * t * t)), () => high * (level === 2 ? 0.3 : 0.21), bearing(yaw + 0.6), 'fiddle', { light: [0.34, 0.74], flex: 0.6, heart: [0, 0.05] });
    }
  },
};

const domecaps: Form = {
  variants: [3, 2, 1], stiff: true,
  make(b, level, r) {
    const n = [3, 2, 1][level]!;
    for (let k = 0; k < n; k++) {
      const at = k === 0 ? v(0, -0.03, 0) : plus(v(0, -0.03, 0), bearing(k * 2.2 + r()), between(r, 0.7, 1.3) * (level === 1 ? 1.5 : 1));
      const big = k === 0 ? 1 : between(r, 0.55, 0.8);
      const yaw = r() * 3;
      for (const turn of [0, 1.57]) b.card(at, yaw + turn, big, 0, big * (level === 2 ? 1.4 : 0.56), 'caps', 1, { flex: 0, light: [0.62, 1.02], normal: unit(v(Math.sin(yaw) * 0.3, 1, 0.2)) });
    }
  },
};

/** The great lily of Kled: a stem one looks up at, leaves like blades, and heads the length of an arm, bowed. */
const lily: Form = {
  variants: [3, 2, 2], bows: true, casts: true,
  make(b, level, r) {
    const yaw = (r() - 0.5) * 0.5;
    const line = stemLine(yaw, 1, 0.24, 0.05, [9, 6, 3][level]!);
    if (level === 2) b.strip(line, tapered(0.014, 0.008), bearing(yaw + 1.57), 'stem', { light: [0.5, 1] });
    else b.tube(line, tapered(0.012, 0.007), 3, 'stem', { light: [0.45, 1] });
    const leaves = [15, 8, 5][level]!;
    for (let k = 0; k < leaves; k++) { // (from the foot, and then up the stem, shorter)
      const low = k < leaves * 0.6;
      const t = low ? 0 : 0.16 + 0.5 * ((k - leaves * 0.6) / (leaves * 0.4)) + 0.05 * r();
      const at = line[Math.round(t * (line.length - 1))]!;
      const turn = k * 2.4 + r() * 0.6;
      const long = low ? between(r, 0.42, 0.68) : between(r, 0.34, 0.24) * (1.1 - 0.5 * t);
      const leafLine = stemLine(turn, long * 0.8, long * 0.78, 0.46, [6, 3, 2][level]!, at);
      const o: Make = { light: [0.42, 1.04], flex: 0.7, bough: [0, 0.08], phase: r() };
      if (level < 2) b.vee(leafLine, () => long * (level === 0 ? 0.105 : 0.14), bearing(turn + Math.PI / 2), 'strap', 0.5, o);
      else b.strip(leafLine, () => long * 0.16, bearing(turn + Math.PI / 2), 'strap', o);
    }
    const heads = level === 2 ? 2 : 3;
    for (let k = 0; k < heads; k++) {
      const at = line[Math.round((1 - k * 0.12) * (line.length - 1))]!;
      const way = yaw + (k === 0 ? 0 : k === 1 ? 1.5 : -1.4);
      const neck = plus(plus(at, bearing(way), k === 0 ? 0.01 : 0.085), UP, k === 0 ? 0 : 0.03);
      if (k > 0 && level < 2) b.strip([at, plus(plus(at, bearing(way), 0.05), UP, 0.035), neck], () => 0.006, bearing(way + 1.57), 'stem', { light: [0.8, 1] });
      const axis = unit(plus(bearing(way), UP, k === 0 ? -0.62 : -0.35));
      const o: Make = { heart: [0.34, 0.1], bough: [0.1, 0.16], phase: 0.3 * k, light: [0.95, 1.06] };
      const long = (k === 0 ? 0.18 : 0.15) * (level === 2 ? 1.2 : 1);
      b.bloom(neck, axis, 6, long, long * (level === 2 ? 0.32 : 0.21), 0.78, 'petal', [4, 3, 2][level]!, o, r());
      if (level === 0) for (let q = 0; q < 3; q++) b.strip([neck, plus(neck, unit(plus(axis, bearing(q * 2.1), 0.16)), long * 0.72)], () => 0.0035, v(0, 1, 0), 'petal', { tint: [1, 0.78, 0.42], v: [0.1, 0.3], heart: [0.5, 0.7], bough: [0.1, 0.13], phase: 0.3 * k });
    }
  },
};

/** The tree-crozier: a fern that has become a tree, its crown a fountain, its new fronds still asleep in the middle of it. */
const treecrozier: Form = {
  variants: [3, 2, 2], casts: true,
  make(b, level, r) {
    const yaw = r() * 6.28;
    const trunk = Array.from({ length: [6, 4, 3][level]! }, (_, k, n = [6, 4, 3][level]!) => {
      const t = k / (n - 1);
      return plus(v(0, 0.47 * t - 0.02, 0), bearing(yaw), 0.05 * Math.sin(t * 2.6));
    });
    b.tube(trunk, (t) => 0.05 - 0.008 * t + 0.02 * Math.max(0, 0.15 - t) * 6, [6, 5, 3][level]!, 'trunk', { light: [0.55, 0.9], flex: 0.35 });
    const top = last(trunk);
    for (let k = 0; k < [6, 4, 0][level]!; k++) { // last year's, hung about the stem
      const turn = k * 2.2 + r();
      const long = between(r, 0.2, 0.34);
      b.strip([0, 0.5, 1].map((t) => plus(plus(top, bearing(turn), 0.05 + 0.1 * Math.sin(t * 2.4)), UP, 0.02 - long * t)), () => 0.05, bearing(turn + 1.57), 'frond', { tint: [0.78, 0.62, 0.56], light: [0.6, 0.9], flex: 0.3, bough: [0, 0.1], phase: r() });
    }
    const n = [16, 11, 8][level]!;
    for (let k = 0; k < n; k++) { // a lower round that bows nearly to the ground, and two that stand over it, each leaf's end rolled
      const turn = k * 2.4 + (r() - 0.5) * 0.5;
      const ring = k % 3;
      const high = [0.2, 0.34, 0.46][ring]! * between(r, 0.88, 1.1);
      const line = stemLine(turn, high, [0.66, 0.56, 0.36][ring]! * between(r, 0.88, 1.1), [1.5, 0.62, 0.3][ring]!, [7, 4, 3][level]!, top);
      const o: Make = { light: [0.5, 1.06], flex: 0.4, bough: [0, 0.2], phase: r(), flutter: 0.1 };
      const side = bearing(turn + Math.PI / 2);
      if (level === 0) b.vee(rolled(line, 0.036, 1.2), () => 0.115, side, 'frond', ring ? 0.4 : 0.22, o);
      else if (level === 1) b.vee(line, () => 0.13, side, 'frond', 0.4, o);
      else b.strip(line, () => 0.17, side, 'frond', o);
    }
    for (let k = 0; k < [5, 4, 2][level]!; k++) { // and the young ones, still asleep in the middle of it
      const turn = k * 1.9 + r();
      const high = between(r, 0.3, 0.5);
      b.strip([0, 0.5, 1].map((t) => plus(plus(top, UP, high * t), bearing(turn), 0.1 * t * t)), () => high * 0.24, bearing(turn + 0.7), 'fiddle', { light: [0.7, 1.16], flex: 0.4, bough: [0, 0.06], phase: r() });
    }
    if (level < 2) straps(b, r, 7, 0.26, 0.024, 3);
  },
};

/** The rose-arbour: a shrub that is a dome of blossom, its outer sprays hung to the ground. */
const arbour: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    const stems = [5, 3, 2][level]!;
    for (let k = 0; k < stems; k++) {
      const yaw = ((k + r() * 0.6) / stems) * Math.PI * 2;
      const line = stemLine(yaw, between(r, 0.5, 0.72), between(r, 0.14, 0.3), 0, 4, plus(v(0, -0.02, 0), bearing(yaw), 0.03));
      b.strip(line, tapered(0.02, 0.008), bearing(yaw + 1.57), 'trunk', { light: [0.55, 0.8], flex: 0.5, u: [0.2, 0.6] });
      if (level === 0) b.strip(line, tapered(0.02, 0.008), bearing(yaw), 'trunk', { light: [0.55, 0.8], flex: 0.5, u: [0.2, 0.6] });
    }
    for (let k = 0; k < [5, 4, 2][level]!; k++) b.card(v(0, 0.06, 0), k * 1.3 + r(), 0.72, 0.1, 0.3, k % 2 ? 'rosespray' : 'spray', 1, { light: [0.3, 0.66], flex: 0.5 }); // (what one sees between them)
    const n = [34, 19, 10][level]!;
    const size = [0.24, 0.31, 0.46][level]!;
    for (let k = 0; k < n; k++) { // sprays over a dome: those of its crown stand up and out, those of its skirt hang
      const t = (k + 0.5) / n;
      const turn = k * 2.399;
      const low = t ** 0.72;
      const ring = Math.sqrt(1 - (1 - low) ** 2) * 0.47; // (a dome, its crown broad)
      const at = v(Math.sin(turn) * ring * 0.66, 0.8 - 0.5 * low * low, Math.cos(turn) * ring * 0.66);
      const up = Math.cos(low * 2.5);
      const line = [0, 0.5, 1].map((q) => plus(plus(at, bearing(turn), size * (0.55 + 0.45 * low) * 1.5 * q), UP, size * (up * 1.25 * q - 0.75 * low * q * q)));
      const yaw = turn + Math.PI / 2;
      const out = unit(plus(bearing(turn), UP, 0.9 * (1 - low) + 0.25));
      const phase = r();
      b.strip(line, () => size * 0.66, bearing(yaw + (r() - 0.5) * 0.5), (k * 7) % 10 < 6 ? 'rosespray' : 'spray', { normal: out, light: [0.55 + 0.25 * (1 - low), 1.08 - 0.22 * low], flex: 0.5, bough: [0.05, 0.26], phase, flutter: 0.28, heart: [0, 0.12] });
      if (level === 0 && k % 2) b.strip(line, () => size * 0.5, unit(plus(UP, bearing(yaw), 0.5)), 'spray', { normal: out, light: [0.4, 0.85], flex: 0.5, bough: [0.05, 0.26], phase, flutter: 0.28 });
    }
  },
};

const reeds: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    const [n, half] = [[6, 0.085], [4, 0.12], [3, 0.4]][level] as [number, number];
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.05, 0), bearing(k * 2.4), k === 0 ? 0 : between(r, 0.08, 0.2)), r() * 6.28, between(r, 0.72, 1.04), between(r, 0.05, 0.22), half, 'reed', level === 2 ? 1 : 3, { light: [0.45, 1.05], flutter: 0.06, flex: 1.15 });
    if (level < 2) tuft(b, r, 2, 0.16, 0.2, 2, {}, 0.45);
  },
};

const lotosleaf: Form = {
  variants: [3, 2, 1],
  make(b, level, r) {
    const n = [4, 3, 2][level]!;
    for (let k = 0; k < n; k++) b.face(plus(v(0, 0.35 + 0.6 * (k / n), 0), bearing(k * 2.4 + r()), k === 0 ? 0 : between(r, 1.2, 2.3)), v((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3), between(r, 0.9, 1.6) * [1, 1.4, 3][level]!, 'lotos', { flex: 0.2, light: [0.95, 0.95] }, r() * 6);
  },
};

/** What climbs: one unit of it, flat against what it climbs, its leaves standing off it. It faces +z. */
const vine: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'vine', half: [0.34, 0.22], sprays: 3.2, out: 0.2, part: { u: [0.3, 0.62], v: [0.3, 0.46] } }),
};

/** What hangs: from its tie (nought) down a unit. */
const hung = (cell: 'garland' | 'hair', half: number, heart: number): Form => ({
  variants: [3, 3, 3], casts: true,
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.2, 1.75]) {
      const line = [0, 0.3, 0.62, 1].map((t) => v(0, -1 + t, 0));
      b.strip(line, () => half, bearing(turn + r() * 0.3), cell, { normal: unit(v(0.2, 1, 0.3)), light: [1, 0.72], heart: [heart, heart * 0.6], bough: [0.5, 0], phase, flutter: 0.1, flex: 0.9 });
    }
  },
});

export const DREAMLAND_FORMS: Family = {
  region: 'dreamlands',
  sheet: SHEET,
  paint,
  tones: [[0.86, 0.97, 1.02], [1.1, 1.04, 0.93]],
  forms: {
    silverfall, moonmoss, hearts, stars, sleepers, moonfeather, rose, asphodel, bells, ferns, domecaps, lily, treecrozier, arbour, reeds, lotosleaf,
    vine, garland: hung('garland', 0.13, 0.14), greyhair: hung('hair', 0.15, 0),
  },
};
