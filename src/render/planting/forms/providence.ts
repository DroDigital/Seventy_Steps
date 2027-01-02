/**
 * Providence's and Kingsport's plants (2027-01-02; docs/FLORA.md, "Providence's planting plan"; The Shunned House, The Festival): a hill's old gardens, and the dead's. One family of three strokes: the
 * curtain, which goes up, over and straight down (the long grass, weeping sedge, the weeping elm, wisteria); the mat that creeps (periwinkle, leathery hellebores); the dried globe (hydrangeas, everlastings);
 * and between them yews, upright and black. Slate, black-green, paper-brown, the grey of rime. About the shunned house, what is pale, swollen and bent. Painted on one sheet, and put together one unit high
 * (planting/sprout.ts). Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, plus, stemLine, unit, v, type Make, type Sprout } from '../sprout';
import { along, between, crossed, fallen as lodged, filled, laid, leafOf, round, UP, type Outline, type Tones } from './handy';


const MYRTLE: Tones = [hex('#131b19'), hex('#3c4a45'), hex('#8c9b94')];
const YEW: Tones = [hex('#101614'), hex('#2b3530'), hex('#717f74')];
const RIME: Tones = [hex('#3e433a'), hex('#6a6f65'), hex('#99a19c')]; // (the pale ones are pale beside the myrtle and not beside the lantern: as white as they were, moonlit lawns lay under snow)
const LAWN: Tones = [hex('#2b3126'), hex('#575d4a'), hex('#929a8a')];
const PAPER: Tones = [hex('#433530'), hex('#857065'), hex('#cbb9a8')];
const PEWTER: Tones = [hex('#34383a'), hex('#656a6b'), hex('#9fa4a2')];
const ROSE: Tones = [hex('#1a221d'), hex('#414d41'), hex('#8c9a86')];
const SILVER: Tones = [hex('#4b514f'), hex('#858c89'), hex('#c0c6c2')];
const WILLOW: Tones = [hex('#45422f'), hex('#8b8562'), hex('#c8c29b')];
const UMBER: Tones = [hex('#3c2c25'), hex('#765a49'), hex('#b0937a')];
const GHOST: Tones = [hex('#5c5a4c'), hex('#918f7e'), hex('#c4c1b0')];
const [STEM, MOON, BLUE, DUSK, CUP, BLUSH, GOLD] = [hex('#332b27'), hex('#93887f'), hex('#8ea4d0'), hex('#5a6ea2'), hex('#c9c9b6'), hex('#a07f76'), hex('#b0985f')];
const BRUISE = hex('#6e4f4c');
const SICK: Tones = [hex('#4b4139'), hex('#857a68'), hex('#cfc8b2')];

const myrtle = leafOf(MYRTLE, 0);
const yew = leafOf(YEW, 0);
const rime = leafOf(RIME, 0);
const lawn = leafOf(LAWN, 0);
const paper = leafOf(PAPER, 0);
const pewter = leafOf(PEWTER, 0);
const rose = leafOf(ROSE, 6);
const silver = leafOf(SILVER, 0);
const willow = leafOf(WILLOW, 0);
const umber = leafOf(UMBER, 7);
const ghost = leafOf(GHOST, 0);
const sick = leafOf(SICK, 0);

const stem = (k = 1): Paint => (t, s) => lit(s < -0.2 ? mixed(STEM, MOON, 0.72) : STEM, k * (0.95 + 0.1 * Math.sin(t * 64)));

/** A trail of periwinkle: pairs of shining leaves along it, and now and then the flower, a blue wheel of five. */
function trail(p: Pen, r: Rng, line: readonly Point[], size: number, k: number, flowers = 0): void {
  const n = Math.max(3, Math.round(line.length * 1.5));
  p.stroke(line, tapered(1.3, 0.7), () => lit(UMBER[1], k));
  for (let i = 0; i < n; i++) {
    const { at, way } = along(line, (i + 0.3) / n);
    const turn = i % 2 ? 0.55 : 1.35; // (each pair is set across the last)
    for (const s of [-1, 1]) {
      const long = size * between(r, 0.84, 1.12) * (1 - 0.3 * (i / n));
      const dry = r() < 0.07;
      laid(p, at, way + s * turn, long, long * 0.25, (t, q) => {
        const shine = q < -0.1 && q > -0.62 && t > 0.2 && t < 0.72 ? 1.24 : 1;
        return lit((dry ? umber : myrtle)(k * shine, 0.08, 0.6)(t, q), 1);
      }, (r() - 0.5) * 0.2, 0.45, 0.4, 0.35);
    }
  }
  for (let i = 0; i < flowers; i++) {
    const { at } = along(line, between(r, 0.3, 0.95));
    wheelOf(p, r, at, between(r, 7, 9));
  }
}
function wheelOf(p: Pen, r: Rng, at: Point, size: number): void {
  const own = r() * 6;
  for (let q = 0; q < 5; q++) p.petal(at, own + q * 1.2566, size, size * 0.38, (t, s) => lit(mixed(CUP, t > 0.4 ? BLUE : DUSK, 0.35 + 0.5 * t), s > 0 ? 0.86 : 1.05), 0.2, 0.72, 0.3);
  p.disc(at, size * 0.16, () => CUP);
}

/** One floret of a hydrangea's head, four papery sepals. */
function floret(p: Pen, r: Rng, c: Point, size: number, paint: Paint): void {
  const own = r() * 1.57;
  for (let q = 0; q < 4; q++) p.petal(c, own + q * 1.5708, size, size * 0.46, paint, 0, 0.6, 0.5);
  p.disc(c, size * 0.13, () => lit(PAPER[0], 1));
}
/** A head of it, a dried globe: its florets the colour of old paper, slate where the damp is in them. */
function mop(p: Pen, r: Rng, c: Point, size: number, k = 1, cold = r() < 0.4): void {
  p.disc(c, size * 0.93, (out, turn) => lit(mixed(PAPER[0], hex('#201a1a'), 0.3 + 0.3 * out), k * (Math.cos(turn) > 0 ? 1.1 : 0.8)));
  const n = Math.round(26 + size * 0.55);
  for (let q = 0; q < n; q++) {
    const out = Math.sqrt((n - q - 0.5) / n);
    const a = q * 2.399;
    const at: Point = [c[0] + Math.sin(a) * out * size * 0.88, c[1] + Math.cos(a) * out * size * 0.88];
    const light = 0.62 + 0.34 * (1 - out * out) + 0.24 * Math.cos(a) * out + 0.1 * (r() - 0.5);
    floret(p, r, at, size * 0.2 * (1 - 0.24 * out) * between(r, 0.86, 1.14), (cold ? (r() < 0.86 ? pewter : paper) : (r() < 0.9 ? paper : pewter))(k * light * 1.14, 0.3, 1));
  }
}

/** A Christmas rose from before it: five broad pale petals, blushed at their backs, and a crown of gold threads. */
function cup(p: Pen, r: Rng, c: Point, size: number, k = 1): void {
  const own = r() * 6;
  const blush = between(r, 0.1, 0.6);
  for (let q = 0; q < 5; q++) p.petal(c, own + q * 1.2566 + (r() - 0.5) * 0.14, size * between(r, 0.9, 1.05), size * 0.43, (t, s) => lit(mixed(mixed(hex('#9aa184'), CUP, Math.min(1, t * 2.2)), BLUSH, blush * Math.max(0, t - 0.5) * 1.5), k * (s > 0 ? 0.84 : 1) * (Math.abs(s) < 0.1 ? 0.93 : 1)), 0, 0.56, 0.44);
  for (let q = 0; q < 16; q++) { const a = q * 2.4; p.disc([c[0] + Math.sin(a) * size * 0.24, c[1] + Math.cos(a) * size * 0.24], size * 0.05 + 0.5, () => lit(GOLD, between(r, 0.8, 1.1))); }
  p.disc(c, size * 0.11, () => hex('#7c8460'));
}
/** Its leaf: seven stiff fingers off one stalk, toothed, leathery. */
function hand(p: Pen, r: Rng, at: Point, turn: number, size: number, k: number, lies = true): void {
  const fingers = [-1.9, 1.9, -1.25, 1.25, -0.62, 0.62, 0];
  for (const a of fingers) {
    const long = size * (1 - 0.13 * Math.abs(a)) * between(r, 0.92, 1.06);
    const tooth = (paint: Paint): Paint => (t, s) => lit(paint(t, s), t > 0.45 && Math.abs(s) > 0.74 && ((t * 9) % 1) < 0.34 ? 0.5 : 1);
    (lies ? laid : (q: Pen, ...z: Parameters<Pen['petal']>) => void q.petal(...z))(p, at, turn + a * 0.82, long, long * 0.17, tooth(rose(k * between(r, 0.84, 1.14), 0.1, 0.9)), a * 0.08, 0.62, 0.24);
  }
}

/** A string of small leaves that hangs (or a willow's): down from `line`'s first point. */
function string(p: Pen, r: Rng, line: readonly Point[], size: number, paint: (k: number) => Paint, k = 1, each = 7): void {
  const long = line.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - line[i - 1]![0], q[1] - line[i - 1]![1]) : 0), 0);
  p.stroke(line, tapered(1.3, 0.6), () => lit(UMBER[0], k));
  const n = Math.round(long / each);
  for (let i = 0; i < n; i++) {
    const { at, way } = along(line, (i + r() * 0.6) / n);
    const s = i % 2 ? 1 : -1;
    p.petal(at, way + s * between(r, 0.2, 0.75), size * between(r, 0.74, 1.16), size * 0.13 + 0.5, paint(k * between(r, 0.66, 1.12)), s * 0.14, 0.4, 0.5);
  }
}

/** A weed of the shunned yard: a stem that swells where it should not, and bends where it has swollen. */
function swollen(p: Pen, r: Rng, at: Point, way: number, long: number, fat: number, left: number): void {
  const line = bow(at, [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long], (r() - 0.5) * 0.8, 14);
  const [a, c] = [between(r, 0.2, 0.42), between(r, 0.62, 0.86)];
  const half = (t: number): number => fat * (0.5 - 0.2 * t + 0.95 * Math.exp(-(((t - a) * 9) ** 2)) + 0.75 * Math.exp(-(((t - c) * 10) ** 2)));
  p.stroke(line, half, (t, s) => lit(mixed(sick(1, 0.2, 0.9)(t, s), BRUISE, 0.75 * Math.max(0, Math.sin(t * 21 + s * 2.4)) ** 2), s > 0.1 ? 0.7 : 1.04));
  for (let k = 0; k < 4; k++) {
    const { at: c2, way: w } = along(line, between(r, 0.3, 1));
    const s = k % 2 ? 1 : -1;
    laid(p, c2, w + s * between(r, 1.4, 2.5), long * between(r, 0.2, 0.42), long * 0.075 * between(r, 0.8, 1.7), (t, q) => mixed(sick(0.92, 0.1, 1)(t, q), BRUISE, t > 0.6 ? 0.6 : 0.1), s * between(r, 0.2, 0.7), 0.6, 0.3, 0.5);
  }
  const end = line[line.length - 1]!;
  if (left > 0) for (const s of [-1, 1]) swollen(p, r, end, way + s * between(r, 0.3, 1), long * between(r, 0.5, 0.74), fat * 0.72, left - 1);
  else { // a head that has not opened and has gone soft
    p.disc([end[0], end[1] + fat * 0.6], fat * between(r, 1, 1.7), (out, turn) => lit(mixed(SICK[2], BRUISE, 0.2 + out * 0.6), Math.cos(turn) > -0.2 ? 1 : 0.76), 1.16);
    for (let k = 0; k < 6; k++) p.petal([end[0], end[1] + fat * 0.4], (k - 2.5) * 0.3, fat * 2.3, fat * 0.3, sick(between(r, 0.7, 0.98), 0.1, 0.9), 0.2, 0.4, 0.6);
  }
}

const SIZES = {
  myrtle: [256, 256], myrtleside: [256, 128], rime: [128, 256], close: [256, 128], fallen: [256, 256], ghostgrass: [256, 256],
  mop: [128, 128], hydbody: [256, 256], hydleaf: [128, 128], hydside: [256, 256],
  cup: [128, 128], hand: [128, 128], helleside: [256, 128], pendula: [128, 256], pendside: [256, 256],
  immortelle: [128, 256], everhead: [64, 64], yewbough: [256, 256], yewtip: [64, 128],
  crown: [256, 256], curtain: [128, 512], weeperside: [256, 256], stem: [64, 64],
  ghostweed: [256, 256], ghostskin: [64, 128], ghostleaf: [64, 128],
  wisteria: [256, 512], oldbeard: [256, 512], hair: [128, 512],
} as const;
const SHEET = layOut(SIZES);

function paint(b: Brush): void {
  const r = createRng(135);
  b.wither = hex('#5c4a42');
  { // periwinkle from over it, and the sprays of it that stand up
    const p = b.pen('myrtle');
    for (let k = 0; k < 46; k++) {
      const out = 96 * Math.sqrt((((k * 29) % 46) + r()) / 46);
      const a = k * 2.399;
      const at: Point = [128 + Math.sin(a) * out, 128 + Math.cos(a) * out];
      const turn = r() * 6.283;
      trail(p, r, bow(at, [at[0] + Math.sin(turn) * 44, at[1] + Math.cos(turn) * 44], (r() - 0.5) * 0.6, 6), between(r, 19, 26), between(r, 0.56, 0.82) + 0.42 * (k / 46));
    }
    const q = b.pen('myrtleside');
    for (let k = 0; k < 15; k++) { const x = between(r, 14, 242); trail(q, r, bow([x, -4], [x + (r() - 0.5) * 70, between(r, 56, 116)], (r() - 0.5) * 0.5, 7), 24, between(r, 0.62, 1.02), k === 6 ? 1 : 0); }
  }
  const blades = (p: Pen, many: number, wide: number, tone: (q: Rng, k: number) => Paint, low: number, lean: number): void => {
    for (let k = 0; k < many; k++) {
      const side = (r() + r() + r()) / 1.5 - 1;
      const x = (0.5 + 0.46 * (k % 3 ? side : 2 * r() - 1)) * p.w;
      const high = p.h * between(r, low, 1) * (1 - 0.26 * side * side);
      p.stroke(bow([x, -3], [x + (r() - 0.5) * lean, high], (r() - 0.5) * 0.24, 12), (t) => wide * (1 - t) ** 0.55 + 0.35, tone(r, 0.58 + 0.48 * (k / many)));
    }
  };
  blades(b.pen('rime'), 92, 2.3, (q, k) => (q() < 0.84 ? rime : lawn)(k, 0, q() < 0.7 ? 1 : 0.8), 0.26, 46);
  blades(b.pen('close'), 130, 2, (q, k) => (q() < 0.8 ? lawn : rime)(k, 0.05, 1), 0.36, 40);
  blades(b.pen('ghostgrass'), 120, 2.9, (q, k) => (q() < 0.9 ? ghost : paper)(k * 0.96, 0, 0.96), 0.42, 70);
  { // elm's and willow's leaves under the rime
    const p = b.pen('fallen');
    for (let k = 0; k < 120; k++) {
      const out = 112 * Math.sqrt((((k * 31) % 120) + r()) / 120);
      const at: Point = [128 + Math.sin(k * 2.399) * out, 128 + Math.cos(k * 2.399) * out];
      const own = r();
      const thin = own < 0.34;
      const long = thin ? between(r, 30, 42) : between(r, 20, 31);
      laid(p, at, r() * 6.28, long, long * (thin ? 0.1 : 0.29), (own < 0.34 ? willow : own < 0.72 ? umber : paper)(between(r, 0.62, 0.94), 0.15, 0.9), (r() - 0.5) * 0.4, 0.45, 0.4, 0.45);
    }
  }
  { // the hydrangea
    mop(b.pen('mop'), r, [64, 64], 59, 1.04, false);
    const leaf = (p: Pen, at: Point, turn: number, size: number, k: number): void => laid(p, at, turn, size, size * 0.34, (r() < 0.62 ? umber : rose)(k, 0.05, 0.9), (r() - 0.5) * 0.5, 0.44, 0.4, 0.5);
    const body = b.pen('hydbody');
    filled(body, (t, s) => lit(hex('#1b1817'), 0.9 + 0.3 * Math.sin(t * 19 + s * 5)));
    for (let k = 0; k < 26; k++) { const x = between(r, 0, 256); body.stroke(bow([x, -8], [x + (r() - 0.5) * 50, 264], (r() - 0.5) * 0.3, 8), () => between(r, 1.6, 2.8), stem(between(r, 0.8, 1.2))); }
    for (let k = 0; k < 88; k++) leaf(body, [between(r, 0, 256), between(r, 0, 256)], Math.PI + (r() - 0.5) * 2.4, between(r, 30, 46), 0.6 + 0.44 * (k / 88));
    for (const s of [-0.8, 0.8, 0]) leaf(b.pen('hydleaf'), [64, 6], s, s ? 88 : 112, s ? 0.8 : 1);
    const p = b.pen('hydside');
    const heads: [Point, number][] = [];
    for (let k = 0; k < 17; k++) {
      const a = ((k + 0.5) / 17 - 0.5) * 2.5 + (r() - 0.5) * 0.1;
      const long = between(r, 130, 212) * (1 - 0.16 * Math.abs(a));
      const end: Point = [128 + Math.sin(a) * long * 0.56, Math.max(40, Math.cos(a * 0.8) * long)];
      p.stroke(bow([128 + a * 16, 0], end, a * 0.1, 8), tapered(2.6, 1.6), stem());
      for (let i = 0; i < 4; i++) leaf(p, [128 + (end[0] - 128) * between(r, 0.3, 0.9), end[1] * between(r, 0.3, 0.86)], a + (i % 2 ? 1 : -1) * between(r, 1.2, 2.3), between(r, 24, 38), between(r, 0.6, 0.94));
      heads.push([end, between(r, 19, 27)]);
    }
    for (const [c, size] of heads) mop(p, r, c, size, between(r, 0.84, 1.06));
  }
  { // the Christmas rose
    cup(b.pen('cup'), r, [64, 64], 59);
    hand(b.pen('hand'), r, [64, 30], 0, 88, 1.04);
    const p = b.pen('helleside');
    for (let k = 0; k < 15; k++) { const x = between(r, 30, 226); hand(p, r, [x, between(r, 6, 62)], (x - 128) * 0.008 + (r() - 0.5) * 0.6, between(r, 38, 56), between(r, 0.6, 1)); }
    for (let k = 0; k < 9; k++) {
      const c: Point = [between(r, 26, 230), between(r, 76, 110)];
      p.stroke(bow([c[0] + (r() - 0.5) * 22, 10], c, 0.1, 7), () => 1.6, () => lit(ROSE[2], 0.84));
      cup(p, r, c, between(r, 12, 16), between(r, 0.84, 1.04));
    }
  }
  { // the weeping sedge, its heads hanging from the ends of its stems
    const drawn = (p: Pen, x: number, many: number, k0: number): void => {
      for (let k = 0; k < many * 3; k++) { const s = r() < 0.5 ? -1 : 1; p.stroke(bow([x, -2], [x + s * between(r, 14, 58), between(r, 30, 120)], s * -between(r, 0.2, 0.5), 9), (t) => 3.2 * (1 - t) ** 0.6 + 0.4, (r() < 0.6 ? rose : rime)(k0 * between(r, 0.6, 0.95), 0.05, 0.85)); }
      for (let k = 0; k < many; k++) {
        const s = k % 2 ? 1 : -1;
        const high = between(r, 180, 246);
        const line: Point[] = Array.from({ length: 16 }, (_, i) => { const t = i / 15; return [x + s * (4 + 46 * t ** 2.4 * between(r, 0.98, 1.02)), high * Math.sin(1.57 * Math.min(1, t * 1.16)) - 34 * Math.max(0, t - 0.7) ** 1.1] as const; });
        p.stroke(line, tapered(1.5, 0.8), () => lit(WILLOW[1], k0));
        for (let i = 0; i < 5; i++) {
          const { at } = along(line, 0.6 + 0.4 * (i / 4));
          const long = between(r, 34, 56) * (i === 4 ? 0.7 : 1);
          p.stroke(bow(at, [at[0] + s * 3, at[1] - long], s * 0.06, 8), (t) => 3 * Math.sin(Math.PI * (0.1 + 0.84 * t)) ** 0.5, (t, q) => lit(mixed(UMBER[1], WILLOW[2], 0.16 + 0.44 * Math.abs(Math.sin(t * 40)) * (1 - 0.5 * t)), k0 * (q > 0 ? 0.74 : 1.02)));
        }
      }
    };
    drawn(b.pen('pendula'), 64, 6, 1);
    const q = b.pen('pendside');
    for (const x of [58, 196, 128]) drawn(q, x, 5, x === 128 ? 1 : 0.8);
  }
  { // everlastings: silver leaves, and heads like paper buttons
    const button = (p: Pen, c: Point, size: number, k: number): void => {
      for (let q = 0; q < 9; q++) p.petal(c, q * 0.698 + r() * 0.2, size, size * 0.27, silver(k * between(r, 0.84, 1.06), 0.4, 1), 0, 0.55, 0.6);
      p.disc(c, size * 0.34, (out) => lit(mixed(GOLD, UMBER[1], out), k * 0.9));
    };
    const p = b.pen('immortelle');
    for (let k = 0; k < 8; k++) {
      const s = k % 2 ? 1 : -1;
      const end: Point = [64 + s * between(r, 2, 40), between(r, 176, 226)];
      const line = bow([64 + s * 5, -2], end, s * -0.06, 12);
      p.stroke(line, (t) => (t > 0.94 ? 1.3 : 9 * Math.sin(Math.PI * (0.16 + 0.8 * t)) ** 0.6), () => lit(SILVER[0], 0.74)); // (the shade among its leaves: without it a stand of them was a sieve at six metres)
      p.stroke(line, tapered(1.9, 1.3), () => lit(SILVER[1], 0.84));
      for (let i = 0; i < 13; i++) { const { at, way } = along(line, 0.06 + 0.84 * (i / 13)); p.petal(at, way + (i % 2 ? 1 : -1) * between(r, 0.5, 1.5), between(r, 15, 24), 2.6, silver(between(r, 0.56, 0.9), 0, 0.8), (i % 2 ? 1 : -1) * 0.2, 0.3, 0.6); }
      for (let i = 0; i < 11; i++) { const c: Point = [end[0] + (r() + r() - 1) * 24, end[1] + between(r, 0, 22)]; p.stroke([along(line, 0.94).at, c], () => 0.7, () => SILVER[1]); button(p, c, between(r, 5, 7.5), between(r, 0.78, 1.02)); }
    }
    button(b.pen('everhead'), [32, 32], 29, 1);
  }
  { // yew: every shoot of it upright, black, with the rime on its ends
    const spray = (p: Pen, at: Point, way: number, long: number, k: number): void => {
      const line = bow(at, [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long], (r() - 0.5) * 0.2, 7);
      for (let i = 0; i < Math.round(long / 2.4); i++) { const t = i / (long / 2.4); const { at: c, way: w } = along(line, t); p.petal(c, w + (i % 2 ? 1 : -1) * 0.72, long * 0.19, 1.5, yew(k * between(r, 0.8, 1.2), 0.1 + 0.3 * t, 0.66 + 0.34 * t), 0, 0.4, 0.7); }
      p.stroke(line, tapered(1.1, 0.5), () => lit(YEW[1], k));
    };
    const p = b.pen('yewbough');
    filled(p, () => hex('#0e1312'));
    for (let k = 0; k < 230; k++) spray(p, [between(r, -6, 262), between(r, -26, 244)], (r() - 0.5) * 0.7, between(r, 30, 52), 0.6 + 0.5 * (k / 230));
    for (const [x, a, l] of [[20, -0.16, 88], [44, 0.16, 96], [32, 0, 122]] as const) spray(b.pen('yewtip'), [x, 0], a, l, 1);
  }
  { // the weeping elm: its crown's leaves, its curtain, and the whole of one
    const small = (k: number): Paint => (r() < 0.66 ? willow : r() < 0.5 ? umber : rose)(k, 0.05, 0.96);
    const p = b.pen('crown');
    filled(p, () => hex('#1d1b16'));
    for (let k = 0; k < 420; k++) { const long = between(r, 13, 22); p.petal([between(r, -4, 260), between(r, -4, 260)], Math.PI + (r() - 0.5) * 2.2, long, long * 0.3, small(0.5 + 0.56 * (k / 420)), (r() - 0.5) * 0.4, 0.45, 0.5); }
    const q = b.pen('curtain'); // (from the top of the cell down)
    for (let k = 0; k < 9; k++) { const x = 14 + k * 12.5 + between(r, -4, 4); string(q, r, Array.from({ length: 16 }, (_, i) => [x + Math.sin(i * 0.5 + k * 1.7) * 4, 514 - (i / 15) * 512 * (k % 3 === 1 ? 0.78 : between(r, 0.94, 1))] as const), 17, small, 0.7 + 0.04 * k, 6.5); }
    const w = b.pen('weeperside');
    w.stroke(bow([126, 0], [130, 196], 0.06, 10), tapered(7, 5), stem());
    for (let k = 0; k < 44; k++) {
      const a = ((k * 0.618) % 1) * 2 - 1;
      const top: Point = [128 + a * 54, 232 - 34 * a * a + between(r, -8, 10)];
      const out = 128 + a * between(r, 92, 120);
      string(w, r, [[128 + a * 12, 212], top, [out, 196 - 30 * Math.abs(a)], [out + a * 4, 120], [out + a * 3, between(r, 6, 60)]], 13, small, 0.5 + 0.5 * (k / 44), 5.5);
    }
  }
  filled(b.pen('stem'), (t, s) => lit(s < -0.1 ? mixed(STEM, MOON, 0.6) : STEM, 0.94 + 0.14 * Math.sin(t * 50 + s * 4)));
  { // what grows about the shunned house
    swollen(b.pen('ghostweed'), r, [128, 0], 0.08, 96, 9, 2);
    const p = b.pen('ghostskin');
    filled(p, (t, s) => lit(mixed(SICK[1], BRUISE, 0.85 * Math.max(0, Math.sin(t * 13 + Math.sin(s * 5) * 2)) ** 1.6), (s > 0 ? 0.74 : 1.12) * (0.94 + 0.1 * Math.sin(s * 30 + t * 4))));
    const q = b.pen('ghostleaf');
    q.petal([32, 2], 0, 122, 21, (t, s) => lit(mixed(sick(1, 0.1, 1)(t, s), BRUISE, 0.7 * Math.max(0, Math.sin(t * 11 + s * 4)) ** 2), Math.abs(s) < 0.12 ? 1.12 : 1), 0.1, 0.62, 0.3);
  }
  { // wisteria: its ropes, what leaves are left, and the felted pods it hung out
    const p = b.pen('wisteria');
    const ropes: Point[][] = [];
    for (let k = 0; k < 6; k++) ropes.push(Array.from({ length: 34 }, (_, i) => [56 + k * 29 + Math.sin(i * 0.27 * (1 + k * 0.1) + k * 2) * 17, -4 + (i / 33) * 514 * (k % 3 === 2 ? 0.84 : 1)] as const));
    for (const line of ropes) p.stroke(line, tapered(6.4, 1.6), (t, s) => lit(s < -0.1 ? MOON : hex('#4c443e'), (0.84 + 0.18 * Math.sin(t * 130 + s * 3)) * (s > 0.4 ? 0.7 : 1)));
    for (const line of ropes) for (let i = 0; i < 9; i++) {
      const { at } = along(line, 0.1 + 0.9 * ((i + r() * 0.6) / 9));
      const s = r() < 0.5 ? -1 : 1;
      if (r() < 0.52) { // a leaf of it, its leaflets in pairs, yellowed
        const rib = bow(at, [at[0] + s * between(r, 20, 36), at[1] - between(r, 24, 50)], s * 0.3, 8);
        for (let q = 0; q < 6; q++) for (const e of [-1, 1]) { const { at: c, way } = along(rib, 0.16 + 0.8 * (q / 6)); laid(p, c, way + e * 0.95, between(r, 15, 22), 4.6, (r() < 0.7 ? willow : umber)(between(r, 0.7, 1.04), 0.1, 0.95), 0, 0.45, 0.5, 0.4); }
        p.stroke(rib, () => 1, () => WILLOW[1]);
      } else for (let q = 0; q < 3; q++) { // pods
        const c: Point = [at[0] + s * between(r, 2, 20), at[1] - between(r, 0, 12)];
        p.stroke(bow(c, [c[0] + between(r, -6, 6), c[1] - between(r, 38, 62)], 0.1, 9), (t) => 4.4 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.5 * (1 + 0.16 * Math.sin(t * 22)), (t, e) => lit(mixed(hex('#6e6354'), hex('#bdb09a'), e < 0 ? 0.75 : 0.14), 0.95 + 0.1 * Math.sin(t * 22)));
      }
    }
  }
  { // old man's beard: seed heads like smoke, over what leaves the frost has left
    const puff = (p: Pen, c: Point, size: number, k: number): void => {
      p.disc(c, size * 0.42, (out) => lit(SILVER[1], k * (0.72 + 0.3 * (1 - out))));
      for (let q = 0; q < 58; q++) { // (each seed's plume curls the way the head turns)
        const a = (q / 58) * 6.283 + r() * 0.5;
        const long = size * between(r, 0.55, 1.2);
        p.stroke(bow([c[0] + Math.sin(a) * size * 0.1, c[1] + Math.cos(a) * size * 0.1], [c[0] + Math.sin(a + 0.5) * long, c[1] + Math.cos(a + 0.5) * long], 0.5, 6), tapered(0.9, 0.35), () => lit(r() < 0.24 ? SILVER[1] : SILVER[2], k * between(r, 0.62, 0.98)));
      }
    };
    const p = b.pen('oldbeard');
    for (let k = 0; k < 8; k++) {
      const line: Point[] = Array.from({ length: 30 }, (_, i) => [40 + k * 25 + Math.sin(i * 0.33 + k * 1.9) * 15, -4 + (i / 29) * 512 * (k % 3 === 1 ? 0.82 : 1)] as const);
      p.stroke(line, tapered(2.6, 1), stem());
      for (let i = 0; i < 17; i++) {
        const { at, way } = along(line, 0.05 + 0.94 * (i / 17));
        const s = i % 2 ? 1 : -1;
        if (r() < 0.46) for (const a of [-0.9, 0.9, 0]) laid(p, at, way + s * 1.2 + a, between(r, 17, 26), 6.5, (r() < 0.6 ? rose : umber)(between(r, 0.66, 1), 0.1, 0.9), 0, 0.42, 0.5, 0.45);
        else for (let q = 0; q < 2; q++) puff(p, [at[0] + s * between(r, 4, 24), at[1] + between(r, -12, 14)], between(r, 10, 15), between(r, 0.72, 1));
      }
    }
    const q = b.pen('hair'); // what a willow lets down in two tresses, the last leaves on it (its foot is where it is tied: the top of the cell)
    for (let k = 0; k < 6; k++) { const x = 27 + (k % 3) * 10 + (k < 3 ? 0 : 46); string(q, r, Array.from({ length: 20 }, (_, i) => [x + Math.sin(i * 0.36 + k * 2) * 6, 514 - (i / 19) * 508 * (k % 2 ? 1 : 0.74)] as const), 24, (k2) => willow(k2, 0.1, 1), between(r, 0.74, 1), 9); }
  }
  b.mottle();
}

/** Up, over, and straight down to the ground: a fall of it toward `yaw`. */
function falls(yaw: number, high: number, out: number, end: number, foot: V3, steps: number): V3[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    return plus(plus(foot, bearing(yaw), out * Math.min(1, t * 1.5) ** 0.9), UP, t < 0.45 ? high * Math.sin((t / 0.45) * 1.57) : high + (end - high) * ((t - 0.45) / 0.55) ** 1.5);
  });
}

/** Long grass that parts at its crown and falls to all sides, like hair. */
const mane = (tint?: RGB): Form => ({
  variants: [5, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const n = [10, 6, 3][level]!;
    const turn = r() * 6.283;
    const own = between(r, 0.84, 1.06); // (one tuft duller, one paler: white on every one of them was crumbs; and from some way off its foot and its tip are nearer each other, or a lawn of it glitters)
    for (let k = 0; k < n; k++) {
      const yaw = turn + (k / n) * 6.283 + (r() - 0.5) * 1.1;
      const foot = plus(v((r() - 0.5) * 0.7, -0.1, (r() - 0.5) * 0.7), bearing(yaw), 0.05);
      const line = falls(yaw, between(r, 0.5, 1.1), [1.3, 1.8, 3][level]! * between(r, 0.6, 1.3), between(r, 0, 0.3), foot, [4, 3, 2][level]!);
      b.strip(line, (t) => [0.3, 0.6, 2][level]! * (0.6 + 0.5 * t), bearing(yaw + 1.57), 'rime', { light: level === 0 ? [0.6 * own, 1.02 * own] : [0.72 * own, 0.94 * own], flex: 0.5, tint, ...(level === 0 ? { bough: [0, 0.05] as const, phase: r(), flutter: 0.06 } : {}) });
    }
  },
});

const closeTurf: Form = {
  variants: [4, 3, 2], uneven: 0.08,
  make(b, level, r) {
    const n = [5, 3, 2][level]!; // (it leans every way, and far enough to be seen from over it)
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.08, 0), bearing(k * 2.4), [1.1, 1.7, 2.6][level]! * (k / n) ** 0.5), r() * 6, between(r, 0.8, 1.05), between(r, 0.9, 1.5), [1.3, 2.9, 10.5][level]!, 'close', 1, { light: [0.66, 1.05], flutter: level === 0 ? 0.06 : 0 }, r() * 3);
  },
};

/** What lies flat, one leaf over another. */
const sheetOf = (cell: string, wide: readonly [number, number, number], up?: string): Form => ({
  variants: [4, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const w = wide[level]!;
    b.face(v(0, between(r, 0.3, 0.6), 0), v(((r() - 0.5) * 0.5) / w, 1, ((r() - 0.5) * 0.5) / w), w, cell, { flex: 0, light: [0.96, 0.96] }, r() * 6);
    if (up && level < 2) for (let k = 0; k < (level === 0 ? 2 : 1); k++) b.card(plus(v(0, -0.06, 0), bearing(r() * 6), w * 0.35), r() * 6, between(r, 0.8, 1.1), 0.3, level === 0 ? 0.95 : 1.7, up, 1, { flex: 0.1, light: [0.6, 1.06] }, r() * 3);
  },
});

/** A flower's head that is round from wherever one looks: what is painted flat on its cell, bent over it twice. */
function globe(b: Sprout, at: V3, way: V3, size: number, o: Make, turn: number): void {
  const s0 = unit(v(way.z + 0.01, 0, -way.x));
  const u0 = v(way.y * s0.z - way.z * s0.y, way.z * s0.x - way.x * s0.z, way.x * s0.y - way.y * s0.x);
  for (const q of [0, 1]) {
    const [c, e] = [Math.cos(turn + q * 1.57), Math.sin(turn + q * 1.57)];
    const along0 = plus(v(s0.x * c, s0.y * c, s0.z * c), u0, e);
    const side = plus(v(-s0.x * e, -s0.y * e, -s0.z * e), u0, c);
    const line = ([[-0.94, -0.5], [-0.52, 0.34], [0.52, 0.34], [0.94, -0.5]] as const).map(([x, h]) => plus(plus(at, along0, x * size), way, h * size * (1 - 0.08 * q)));
    b.strip(line, () => size, side, 'mop', { normal: unit(plus(way, UP, 0.5)), ...o });
  }
}

const MOUND: Outline = (t) => [0.56 * (1 - t ** 2.6) ** 0.55 * (t < 0.14 ? 0.8 + 1.4 * t : 1), 0.74 * t ** 0.9 - 0.05];
/** A hydrangea that flowered all summer and was not cut: bare canes, brown leaves, and its heads, dried where they stood. */
const hydrangea: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.66, ['hydside'], 1.02, { flex: 0.3, light: [0.56, 1.04] });
      return;
    }
    round(b, r, { line: MOUND, staves: level === 0 ? 7 : 6, steps: level === 0 ? 4 : 3, cell: 'hydbody', sprays: level === 0 ? { cell: 'hydleaf', many: 16, size: 0.2 } : undefined }, { light: [0.5, 0.96] });
    const n = level === 0 ? 17 : 10;
    const turn = r() * 6;
    for (let k = 0; k < n; k++) {
      const up = Math.sqrt((k + 0.5) / n);
      const yaw = turn + k * 2.399;
      const way = unit(plus(v(0, 1.25 - 1.1 * up, 0), bearing(yaw), up));
      const at = plus(plus(v(0, 0.16, 0), bearing(yaw), 0.56 * up), UP, 0.72 * Math.sqrt(1 - 0.72 * up * up) * between(r, 0.9, 1.06));
      const size = between(r, 0.1, 0.145) * (level === 0 ? 1 : 1.2);
      const k2 = between(r, 0.82, 1.06);
      const o: Make = { light: [0.68 * k2, 0.96 * k2], flex: 0.5, phase: (turn + k * 0.17) % 1, bough: [0.03, 0.05], tint: r() < 0.26 ? [0.86, 0.94, 0.96] : [1, 0.97, 0.92] };
      if (level === 0) globe(b, at, way, size, o, r() * 3);
      else b.face(at, way, size, 'mop', o, r() * 6);
    }
  },
};

const hellebore: Form = {
  variants: [4, 3, 2], uneven: 0.08,
  make(b, level, r, which) {
    if (level === 2) {
      crossed(b, r, 2, 1.25, ['helleside'], 1, { flex: 0.2 });
      return;
    }
    const n = level === 0 ? 8 : 5;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.399 + r() * 0.5;
      const ring = (k + 0.5) / n;
      const at = plus(v(0, (0.5 - 0.26 * ring) * between(r, 0.84, 1.1), 0), bearing(yaw), 0.12 + 0.52 * ring);
      b.face(at, plus(UP, bearing(yaw), 0.3 + 0.7 * ring), level === 0 ? 0.36 : 0.48, 'hand', { light: [0.64, 1.06], flex: 0.3, flutter: 0.04, phase: r() }, Math.PI + (r() - 0.5) * 0.5);
    }
    const cups = (level === 0 ? [9, 2, 0, 5] : [5, 1, 2])[which % (level === 0 ? 4 : 3)]!; // (some have all their flowers out and some none: as many on each was a pattern of white dots)
    for (let k = 0; k < cups; k++) {
      const yaw = k * 2.1 + r();
      const out = between(r, 0.1, 0.56);
      const high = between(r, 0.7, 1) - out * 0.2;
      const line = stemLine(yaw, high, out, 0.1, 3, v(0, -0.02, 0));
      if (level === 0) b.strip(line, () => 0.022, bearing(yaw + 1.57), 'stem', { light: [0.8, 1.3], flex: 0.5 });
      b.face(line[3]!, plus(bearing(yaw), UP, between(r, 0.3, 1.3)), between(r, 0.14, 0.19) * (level === 0 ? 1 : 1.25), 'cup', { light: [0.94, 1.04], flex: 0.5, bough: [0.05, 0.07], phase: r() }, r() * 6);
    }
  },
};

const pendula: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.84, ['pendside'], 1);
      return;
    }
    const n = level === 0 ? 5 : 3;
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.04, 0), bearing(k * 2.4), 0.1), r() * 6, between(r, 0.78, 1.04), between(r, 0.05, 0.2), level === 0 ? 0.3 : 0.4, 'pendula', level === 0 ? 3 : 2, { light: [0.5, 1.06], flutter: 0.06, bough: [0, 0.08], phase: r() }, (k / n) * Math.PI);
    if (level === 0) for (let k = 0; k < 5; k++) b.strip(falls(k * 1.26 + r(), between(r, 0.34, 0.5), between(r, 0.4, 0.7), 0.04, v(0, -0.06, 0), 3), () => 0.13, bearing(k * 1.26 + 1.57), 'rime', { light: [0.4, 0.84], flex: 0.5 });
  },
};

const immortelle: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.72, ['immortelle'], 1.02, { light: [0.5, 0.88] });
      return;
    }
    const n = level === 0 ? 6 : 3;
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.05, 0), bearing(k * 2.4 + r()), 0.12 + 0.5 * (k / n)), k * 2.4 + r(), between(r, 0.66, 1.06) * (1 - 0.2 * (k / n)), between(r, 0.1, 0.5), level === 0 ? 0.34 : 0.52, 'immortelle', 2, { light: [0.5, 0.88], flex: 0.7, flutter: 0.05, bough: [0, 0.04], phase: r() }, (k / n) * Math.PI);
    if (level === 0) for (let k = 0; k < 15; k++) { const yaw = k * 2.4; const out = 0.3 * Math.sqrt((k + 0.5) / 15); b.face(plus(v(0, 0.97 - out * 0.34 + (r() - 0.5) * 0.06, 0), bearing(yaw), out), plus(UP, bearing(yaw), out * 1.4 + 0.1), between(r, 0.05, 0.072), 'everhead', { light: [0.64, 0.75], bough: [0.03, 0.03], phase: r() }, r() * 3); }
  },
};

/** One of the yews of a burying-ground: it never spread, it only went up, in two or three points. */
const yewflame: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.05,
  make(b, level, r) {
    const points = [3, 2, 1][level]!;
    const turn = r() * 6;
    for (let m = 0; m < points; m++) {
      const high = m ? between(r, 0.66, 0.86) : 1;
      const at = bearing(turn + m * 2.3);
      const off = m ? 0.075 : 0;
      const wide = (level === 2 ? 0.2 : m ? 0.12 : 0.15) * between(r, 0.92, 1.1);
      const line: Outline = (t) => [wide * Math.min(1, 0.62 + 2.2 * t) * (1 - Math.max(0, t - 0.34) / 0.66) ** 0.72 + 0.004, high * t - 0.03];
      const moved = new Shifted(b, at.x * off, at.z * off);
      round(moved.as(), r, { line, staves: [7, 5, 5][level]!, steps: [6, 4, 3][level]!, cell: 'yewbough' }, { light: [0.66, 1.08], flex: 0.3 });
      if (level < 2) for (let k = 0; k < (level === 0 ? 20 : 7); k++) { // (its shoots stand, close to it)
        const t = 0.06 + 0.9 * ((k + r()) / (level === 0 ? 20 : 7));
        const yaw = turn + k * 2.399;
        const [o, h] = line(t);
        const foot = plus(plus(plus(v(0, 0, 0), at, off), bearing(yaw), o * 0.86), UP, h);
        const long = between(r, 0.09, 0.15);
        b.strip([foot, plus(plus(foot, UP, long), bearing(yaw), long * 0.16)], () => long * 0.3, bearing(yaw + 1.57 + (r() - 0.5)), 'yewtip', { light: [0.72 + 0.2 * t, 1.1], flex: 0.3, flutter: 0.03, normal: unit(plus(bearing(yaw), UP, 0.6)) });
      }
    }
  },
};
/** A sprout that sets a strip of another down a little to one side. */
class Shifted {
  constructor(private readonly b: Sprout, private readonly x: number, private readonly z: number) {}
  as(): Sprout {
    const { b, x, z } = this;
    return { strip: (line: readonly V3[], ...rest: unknown[]) => (b.strip as (...a: unknown[]) => Sprout).call(b, line.map((p) => v(p.x + x, p.y, p.z + z)), ...rest) } as unknown as Sprout;
  }
}

/** An elm made to weep: a crown like an umbrella, and all of it hanging to the ground. */
const weeper: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.06,
  make(b, level, r) {
    const phase = r();
    if (level === 2) {
      crossed(b, r, 2, 0.5, ['weeperside'], 1.02, { flex: 0.3 });
      return;
    }
    const wry = plus(v(0, 0.42, 0), bearing(phase * 6), 0.07);
    b.tube([v(0, -0.03, 0), wry, v(0, 0.84, 0)], tapered(0.034, 0.024), level === 0 ? 6 : 4, 'stem', { light: [0.7, 1], flex: 0.1 });
    const CAP: Outline = (t) => [0.31 * (1 - t ** 2) ** 0.5 + 0.004, 0.8 + 0.2 * t];
    round(b, r, { line: CAP, staves: level === 0 ? 8 : 5, steps: level === 0 ? 3 : 2, cell: 'crown' }, { light: [0.84, 1.08], flex: 0.2 });
    const n = level === 0 ? 17 : 9;
    for (let k = 0; k < n; k++) {
      const yaw = (k / n) * 6.283 + (r() - 0.5) * 0.3;
      const [out, top, end] = [between(r, 0.34, 0.47), between(r, 0.86, 0.97), k % 4 === 3 ? between(r, 0.34, 0.5) : between(r, 0.02, 0.2)];
      const line = [[0.16, top], [out * 0.74, top - 0.03], [out, top - 0.16], [out + 0.03, (top + end) / 2 - 0.06], [out + 0.015, end]].map(([o, h]) => plus(v(0, h!, 0), bearing(yaw), o!));
      const o: Make = { light: [1.16, 0.8], bough: [0, 0.3], phase: (phase + k * 0.21) % 1, flutter: 0.06, flex: 0.4, v: [1, k % 2 ? 0.02 : 0.2], normal: unit(plus(bearing(yaw), UP, 0.45)) };
      b.strip(level === 0 ? line : [line[0]!, line[2]!, line[4]!], () => (level === 0 ? 0.085 : 0.15), bearing(yaw + 1.57), 'curtain', o);
    }
  },
};

/** A weed of the shunned yard, as thick as a wrist where it should be thin. */
const ghostweed: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08, bows: true,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.56, ['ghostweed'], 1.04, { flex: 0.1 });
      return;
    }
    for (let m = 0; m < (level === 0 ? 3 : 2); m++) {
      const yaw = (r() - 0.5) * 1.5 + (m === 1 ? 2.6 : 0);
      const high = m ? between(r, 0.46, 0.76) : between(r, 0.86, 1);
      const reach = between(r, 0.24, 0.5);
      const steps = level === 0 ? 9 : 5;
      const sway = between(r, 0.05, 0.11);
      const line = Array.from({ length: steps + 1 }, (_, k) => { const t = k / steps; return plus(plus(v(0, high * (1.25 * t - 0.25 * t ** 3) - 0.03, 0), bearing(yaw), reach * t ** 1.7), bearing(yaw + 1.57), sway * Math.sin(t * 7 + m)); });
      const [a, c] = [between(r, 0.18, 0.36), between(r, 0.6, 0.8)];
      const fat = (t: number): number => (t > 0.995 ? 0.01 : 0.02 * (1 - 0.3 * t) + 0.046 * Math.exp(-(((t - a) * 8) ** 2)) + 0.036 * Math.exp(-(((t - c) * 9) ** 2)) + 0.05 * Math.exp(-(((t - 0.95) * 12) ** 2)));
      b.tube(line, fat, level === 0 ? 5 : 3, 'ghostskin', { light: [0.62, 1.04], flex: 0.25 });
      for (let k = 0; k < (level === 0 ? 6 : 3); k++) {
        const at = line[Math.min(steps, 2 + Math.floor(r() * (steps - 1)))]!;
        const w = yaw + k * 2.2 + r();
        const long = between(r, 0.16, 0.34);
        b.strip([at, plus(plus(at, bearing(w), long * 0.55), UP, long * 0.2), plus(plus(at, bearing(w), long * 0.9), UP, -long * 0.45)], () => long * between(r, 0.24, 0.4), bearing(w + 1.57), 'ghostleaf', { light: [0.72, 1.02], flex: 0.3, bough: [0, 0.06], phase: r() });
      }
    }
  },
};

const climber = (cell: string, half: readonly [number, number], sprays: number, out: number): Form => ({
  variants: [1, 1, 1], casts: true, uneven: 0.1,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell, half, sprays, out, part: { u: [0.3, 0.66], v: [0.3, 0.46] } }),
});

const hair: Form = {
  variants: [3, 3, 3], casts: true,
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.2, 1.75]) b.strip([0, 0.3, 0.62, 1].map((t) => v(0, -1 + t, 0)), () => 0.13, bearing(turn + r() * 0.3), 'hair', { normal: unit(v(0.2, 1, 0.3)), light: [1.04, 0.76], bough: [0.5, 0], phase, flutter: 0.08, flex: 0.8 });
  },
};

export const PROVIDENCE_FORMS: Family = {
  region: 'providence',
  sheet: SHEET,
  paint,
  tones: [[0.94, 0.97, 1], [1.06, 1.03, 0.98]],
  forms: {
    rime: mane(), hoar: mane([1.1, 1.12, 1.16]), close: closeTurf, myrtle: sheetOf('myrtle', [1.9, 3.2, 8], 'myrtleside'), fallen: sheetOf('fallen', [2.9, 5, 13]),
    ghostgrass: lodged('ghostgrass', [0.3, 0.66, 1.9], 1.6), ghostweed, hydrangea, hellebore, pendula, immortelle, yewflame, weeper,
    wisteria: climber('wisteria', [0.46, 0.38], 1.6, 0.3), oldbeard: climber('oldbeard', [0.42, 0.34], 3, 0.28), hair,
  },
};
