/**
 * Dunwich's plants (2027-01-01; docs/FLORA.md, "Dunwich's planting plan"; The Dunwich Horror): what grew too high in summer and died standing. One family of three strokes: the dead spire, straight and black
 * (mullein, teasel, hogweed, dock, reed-mace); the barrow, a low heap with something under it (bramble, fallen grass, hops); the horn, which forks and turns its points up (sumac, thornapple). Ochre, rust and
 * wine, with one pale edge to what is black. Painted on one sheet, and put together one unit high (planting/sprout.ts). Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, plus, stemLine, unit, v, type Make, type Sprout } from '../sprout';
import { along, between, crossed, filled, laid, leafOf, round, UP, type Outline, type Tones } from './handy';

const OCHRE: Tones = [hex('#46371f'), hex('#927243'), hex('#cbae78')];
const STRAW: Tones = [hex('#64522f'), hex('#ae9160'), hex('#decb9e')];
const RUST: Tones = [hex('#3a2118'), hex('#834a2d'), hex('#b67c4f')];
const WINE: Tones = [hex('#2e171a'), hex('#682c29'), hex('#a5604a')];
const RANK: Tones = [hex('#25261b'), hex('#4f4a30'), hex('#8e8055')];
const RED: Tones = [hex('#381614'), hex('#702c24'), hex('#a05c46')];
const FELT: Tones = [hex('#55554a'), hex('#8f8f80'), hex('#c6c5b2')];
const SEDGE: Tones = [hex('#1b1915'), hex('#443d2e'), hex('#8f8163')];
const WILT: Tones = [hex('#4d4a36'), hex('#8f8865'), hex('#c4bd98')];
const HOP: Tones = [hex('#2f2c1c'), hex('#635a36'), hex('#9f9058')];
const CONE: Tones = [hex('#857648'), hex('#c4b27e'), hex('#ece0b6')];
const [BLACK, EDGE, CANE, DRY, FLUFF] = [hex('#2b201d'), hex('#8d7560'), hex('#6c352f'), hex('#a98c62'), hex('#d9c69e')];

const ochre = leafOf(OCHRE, 0);
const straw = leafOf(STRAW, 0);
const rust = leafOf(RUST, 0);
const wine = leafOf(WINE, 6);
const rank = leafOf(RANK, 6);
const red = leafOf(RED, 0);
const felt = leafOf(FELT, 5);
const sedge = leafOf(SEDGE, 0);
const wilt = leafOf(WILT, 0);
const hop = leafOf(HOP, 6);
const cone = leafOf(CONE, 0);

/** A dead stem: black, and one side of it has the moon. */
const dead = (k = 1): Paint => (t, s) => lit(s < -0.25 ? mixed(BLACK, EDGE, 0.75) : BLACK, k * (0.96 + 0.1 * Math.sin(t * 70)));
/** What a bramble's or an oak's leaf is that October has been at. */
const turned = (r: Rng, k: number, from = 0.08, to = 0.96): Paint => {
  const own = r();
  return (own < 0.56 ? wine : own < 0.8 ? rust : rank)(k, from, to);
};

/** Three toothed leaflets on a stalk; now and then one has turned its pale underside up. */
function three(p: Pen, r: Rng, at: Point, turn: number, size: number, paint: Paint): void {
  for (const q of [-1.15, 1.15, 0]) {
    const long = size * (q ? 0.82 : 1) * between(r, 0.88, 1.08);
    const c: Point = [at[0] + Math.sin(turn) * size * (q ? 0.1 : 0.3), at[1] + Math.cos(turn) * size * (q ? 0.1 : 0.3)];
    const pale = r() < 0.09;
    laid(p, c, turn + q + (r() - 0.5) * 0.24, long, long * 0.34, (t, s) => {
      const tooth = Math.abs(s) > 0.72 && Math.abs(((t * 7 + 9) % 1) - 0.5) < 0.17 ? 0.5 : 1;
      return lit(pale ? mixed(paint(t, s), FELT[1], 0.5) : paint(t, s), tooth);
    }, (r() - 0.5) * 0.22, 0.45, 0.5, 0.6);
  }
}

/** A grass blade with a fox's brush at its end, or without. */
function foxtail(p: Pen, r: Rng, line: readonly Point[], long: number, paint: Paint): void {
  const n = line.length - 1;
  const from = 1 - long;
  for (let k = 0; k < 34; k++) {
    const t = from + (1 - from) * (k / 34);
    const { at, way } = along(line, t);
    const s = k % 2 ? 1 : -1;
    const u = (t - from) / (1 - from);
    const out = 9 * Math.sin(Math.PI * Math.min(0.96, u * 0.86 + 0.14)) ** 0.6;
    p.stroke([at, [at[0] + Math.sin(way + s * 0.62) * out, at[1] + Math.cos(way + s * 0.62) * out]], tapered(0.9, 0.4), () => lit(STRAW[2], between(r, 0.84, 1.1)));
  }
  const head = line.slice(Math.floor(from * n));
  p.stroke(head, (t) => 3.6 * Math.sin(Math.PI * Math.min(0.97, t * 0.88 + 0.12)) ** 0.5, paint);
}

/** A teasel's head, from beside it: an egg of bristles, and the long bracts that curve up round it. */
function teaselHead(p: Pen, r: Rng, at: Point, way: number, size: number, k = 1): void {
  const up = (a: number, b: number): Point => [at[0] + Math.sin(way) * a + Math.cos(way) * b, at[1] + Math.cos(way) * a - Math.sin(way) * b];
  const bracts = (front: boolean): void => {
    for (let q = 0; q < 4; q++) {
      const s = q % 2 ? 1 : -1;
      const wide = (front ? 0.3 : 0.62) * size * between(r, 0.8, 1.2);
      p.stroke(bow(up(0, s * size * 0.1), up(size * between(r, 1.1, 1.75), s * wide), s * 0.3, 7), tapered(size * 0.045 + 0.5, 0.4), () => lit(front ? EDGE : DRY, k * between(r, 0.8, 1.05)));
    }
  };
  bracts(false);
  const egg = bow(up(size * 0.04, 0), up(size * 1.16, 0), 0, 9);
  p.stroke(egg, (t) => size * 0.34 * Math.sin(Math.PI * (0.1 + 0.86 * t)) ** 0.62, (t, s) => lit(mixed(hex('#5c452b'), STRAW[2], 0.24 + 0.4 * Math.abs(Math.sin(t * 24 + s * 5)) - 0.3 * Math.max(0, s)), k));
  for (let q = 0; q < Math.round(size * 1.3); q++) {
    const t = between(r, 0.06, 1);
    const s = r() < 0.5 ? -1 : 1;
    const w = size * 0.34 * Math.sin(Math.PI * (0.1 + 0.86 * t)) ** 0.62;
    const a = up(size * 1.16 * t, s * w * between(r, 0.2, 0.96));
    p.stroke([a, [a[0] + Math.sin(way + s * 1.1) * size * 0.16, a[1] + Math.cos(way + s * 1.1) * size * 0.16]], () => 0.65, () => lit(STRAW[2], k * between(r, 0.66, 0.96)));
  }
  bracts(true);
}

/** The spokes of a hogweed's wheel as they stand in the air, seen from beside it, a little wheel on the end of each. */
function wheel(p: Pen, r: Rng, at: Point, size: number, many: number, k = 1): void {
  for (let q = 0; q < many; q++) {
    const a = ((q + 0.5) / many - 0.5) * 2.5 + (r() - 0.5) * 0.12;
    const long = size * (0.9 + 0.16 * r()) * (1 - 0.24 * Math.abs(a) / 1.25);
    const end: Point = [at[0] + Math.sin(a) * long * 1.12, at[1] + Math.cos(a) * long * 0.8 + size * 0.12];
    p.stroke(bow(at, end, a * 0.14, 6), tapered(size * 0.018 + 0.5, 0.6), dead(k));
    for (let i = 0; i < 6; i++) {
      const b = a * 0.7 + (i / 5 - 0.5) * 2.1;
      const tip: Point = [end[0] + Math.sin(b) * size * 0.15, end[1] + Math.cos(b) * size * 0.12];
      p.stroke([end, tip], () => 0.6, () => lit(EDGE, k * 0.8));
      p.disc(tip, size * 0.022 + 0.8, () => lit(r() < 0.6 ? DRY : FLUFF, k * between(r, 0.8, 1.1)));
    }
  }
}

/** The velvet torch a sumac holds up. */
function torch(p: Pen, r: Rng, foot: Point, way: number, size: number, k = 1): void {
  const line = bow(foot, [foot[0] + Math.sin(way) * size, foot[1] + Math.cos(way) * size], 0.04, 10);
  const half = (t: number): number => size * 0.19 * (t < 0.16 ? 0.5 + 3.1 * t : 1 - 0.78 * ((t - 0.16) / 0.84) ** 1.5);
  p.stroke(line, half, (_, s) => lit(RED[0], k * (s > 0 ? 0.8 : 1.15)));
  const many = Math.round(size * 1.9);
  for (let q = 0; q < many; q++) {
    const t = q / many;
    const { at, way: w } = along(line, t);
    const s = (q * 0.618) % 1 * 2 - 1;
    const c: Point = [at[0] + Math.cos(w) * s * half(t) * 0.92, at[1] - Math.sin(w) * s * half(t) * 0.92];
    p.petal(c, w + s * 0.9, size * 0.075 + 1.5, size * 0.022 + 0.9, () => lit(mixed(RED[1], RED[2], r() * 0.9), k * between(r, 0.72, 1.12) * (s > 0.3 ? 0.84 : 1)));
  }
}

/** A frond of bracken, its side fronds each a small frond, some of them gone. */
function frond(p: Pen, r: Rng, line: readonly Point[], wide: number, tone: (k: number) => Paint, from = 0.2, pairs = 15): void {
  for (let q = pairs - 1; q >= 0; q--) for (const s of [-1, 1]) {
    if (r() < 0.07) continue;
    const t = from + (0.985 - from) * (q / pairs);
    const { at, way } = along(line, t);
    const long = wide * Math.min(1, 1.3 * (1 - (t - from) / (1 - from)) ** 0.86 + 0.05) * between(r, 0.84, 1.08);
    const rib = bow(at, [at[0] + Math.sin(way + s * 1.18) * long, at[1] + Math.cos(way + s * 1.18) * long], s * -0.12, 6);
    const paint = tone(between(r, 0.72, 1.14) * (s > 0 ? 0.92 : 1.06));
    const n = Math.max(3, Math.round(long / 4.4));
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
      const { at: c, way: w } = along(rib, 0.1 + 0.88 * (i / n));
      p.petal(c, w + e * 1.15, Math.max(2.4, long * 0.2 * (1 - 0.72 * (i / n))), Math.max(1.05, long * 0.045), paint);
    }
    p.stroke(rib, tapered(0.9, 0.4), () => lit(RUST[0], 1.1));
  }
  p.stroke(line, tapered(1.9, 0.6), (_, s) => lit(s < 0 ? DRY : RUST[0], 0.9));
}

/** A spire of dock: whorls of winged seeds the colour of old blood. */
function seeds(p: Pen, r: Rng, line: readonly Point[], from: number, k = 1): void {
  p.stroke(line, tapered(2, 0.8), dead(k));
  for (let q = 0; q < 26; q++) {
    const t = from + (1 - from) * (q / 26);
    const { at } = along(line, t);
    const wide = 12 * (1 - 0.62 * (t - from) / (1 - from));
    for (let i = 0; i < 11; i++) {
      const c: Point = [at[0] + (r() + r() - 1) * wide, at[1] + between(r, -5, 4)];
      p.disc(c, between(r, 1.1, 2.3), (out, turn) => lit(mixed(hex('#a1644a'), hex('#4a231c'), 0.25 + out * 0.55), k * between(r, 0.84, 1.14) * (Math.cos(turn) > 0 ? 1.1 : 0.82)));
    }
  }
}

/** A thornapple: it forks, and forks again, a pod in every fork and at every end. */
function forks(p: Pen, r: Rng, at: Point, way: number, long: number, wide: number, left: number): void {
  const end: Point = [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long];
  p.stroke(bow(at, end, (r() - 0.5) * 0.24, 7), tapered(wide, wide * 0.74), (t, s) => lit(s < -0.2 ? mixed(DRY, EDGE, 0.5) : hex('#4a3a2e'), 0.96 + 0.1 * Math.sin(t * 40)));
  if (left > 0) for (const s of [-1, 1]) forks(p, r, end, way * 0.72 + s * between(r, 0.42, 0.66), long * between(r, 0.66, 0.8), wide * 0.72, left - 1);
  pod(p, r, left > 0 ? [end[0] + Math.sin(way) * 8, end[1] + 9] : end, left > 0 ? 6.5 : between(r, 6.5, 9.5));
}

function pod(p: Pen, r: Rng, c: Point, size: number): void {
  for (let q = 0; q < 20; q++) {
    const a = (q / 20) * 6.283 + r() * 0.2;
    p.stroke([[c[0] + Math.sin(a) * size * 0.6, c[1] + Math.cos(a) * size * 0.6], [c[0] + Math.sin(a) * size * 1.5, c[1] + Math.cos(a) * size * 1.5]], tapered(1.3, 0.3), () => lit(DRY, between(r, 0.6, 0.94)));
  }
  p.disc(c, size * 0.9, (out, turn) => lit(mixed(hex('#86704c'), hex('#3c2e22'), out * 0.5 + 0.4 * Math.max(0, Math.sin(turn))), 1));
  for (const a of [-0.85, -0.3, 0.3, 0.85]) p.petal([c[0], c[1] + size * 0.2], a, size * 1.35, size * 0.3, (t, s) => lit(mixed(hex('#54412c'), STRAW[1], t), s > 0 ? 0.74 : 1)); // (split in four at the top)
}

/** A hop cone: papery scales, one over another. */
function hopCone(p: Pen, r: Rng, at: Point, size: number, k = 1): void {
  p.disc([at[0] + 1, at[1] - size * 0.72], size * 0.72, () => hex('#1c1810'));
  const lean = (r() - 0.5) * 0.3;
  for (let q = 5; q >= 0; q--) for (const s of [-1, 1, 0]) { // (an egg, and no brick: full at a third of its length, a point at its end)
    const full = [0.62, 0.95, 1, 0.86, 0.64, 0.36][q]!;
    const c: Point = [at[0] + s * size * 0.2 * full - lean * size * 0.28 * q, at[1] - size * 0.28 * q + 2];
    p.petal(c, Math.PI - s * 0.5 * full + lean, size * 0.56 * (0.5 + 0.5 * full), size * 0.3 * full, cone(k * between(r, 0.7, 1.02) * (s > 0 ? 0.84 : 1) * (1 - 0.05 * q), 0.1 + 0.1 * (5 - q), 0.96));
  }
}

const SIZES = {
  fall: [256, 256], wire: [256, 128], litter: [256, 256], blacksedge: [256, 128], laid: [256, 256],
  wilted: [256, 256], briarwilt: [256, 256], wiltleaf: [128, 128],
  briar: [256, 256], briarleaf: [128, 128], cane: [64, 512], brierside: [256, 128],
  bracken: [128, 256], brackenside: [256, 128], dock: [128, 256], docks: [256, 256],
  teaselhead: [64, 128], teasel: [128, 256], mullein: [64, 256], mulleins: [128, 256], felt: [64, 128],
  stem: [64, 64], umbel: [128, 128], wheel: [256, 128], hogweed: [256, 256],
  sumacleaf: [64, 256], torch: [64, 128], sumac: [256, 256], thornapple: [256, 256], reedmace: [128, 256],
  shock: [256, 256], cornleaf: [64, 128], hops: [256, 512], hopstring: [128, 512],
} as const;
const SHEET = layOut(SIZES);

function paint(b: Brush): void {
  const r = createRng(1913);
  b.wither = hex('#4c3428');
  const grass = (p: Pen, many: number, wide: number, tone: (r: Rng, k: number) => Paint, low: number, tails: number): void => {
    for (let k = 0; k < many; k++) {
      const side = (r() + r() + r()) / 1.5 - 1; // (thinner toward its edges, so that none of it ends as a board does)
      const x = (0.5 + 0.48 * (k % 3 ? side : 2 * r() - 1)) * p.w;
      const high = p.h * between(r, low, 1) * (1 - 0.3 * side * side);
      const line = bow([x, -3], [x + (r() - 0.5) * 60, high], (r() - 0.5) * 0.34, 12);
      p.stroke(line, (t) => wide * (1 - t) ** 0.55 + 0.35, tone(r, 0.56 + 0.5 * (k / many)));
    }
    for (let k = 0; k < tails; k++) {
      const x = ((k + 0.5 + (r() - 0.5) * 0.7) / tails) * p.w;
      const line = bow([x, p.h * 0.1], [x + (r() - 0.5) * 50, p.h * between(r, 0.72, 0.99)], (r() - 0.5) * 0.3, 20);
      p.stroke(line, () => 0.9, () => lit(STRAW[1], 0.9));
      foxtail(p, r, line, between(r, 0.17, 0.26), (_, s) => lit(mixed(OCHRE[1], STRAW[2], 0.4), s > 0 ? 0.8 : 1.08));
    }
  };
  grass(b.pen('fall'), 150, 2.7, (q, k) => (q() < 0.74 ? ochre : q() < 0.6 ? straw : rust)(k, 0.02, 0.94), 0.34, 15);
  grass(b.pen('wilted'), 150, 2.7, (q, k) => (q() < 0.8 ? wilt : sedge)(k * 1.04, 0.02, 0.96), 0.34, 9);
  grass(b.pen('laid'), 130, 2.8, (q, k) => (q() < 0.5 ? straw : ochre)(k * 1.04, 0.14, 0.96), 0.7, 5);
  {
    const p = b.pen('wire');
    for (let k = 0; k < 150; k++) {
      const x = between(r, 0.02, 0.98) * p.w;
      p.stroke(bow([x, -2], [x + between(r, 4, 40), p.h * between(r, 0.4, 0.98)], -0.2 + (r() - 0.5) * 0.3, 8), (t) => 1.7 * (1 - t) + 0.35, wilt(0.62 + 0.46 * (k / 150), 0.05, 1));
    }
    const q = b.pen('blacksedge');
    for (let k = 0; k < 96; k++) {
      const x = between(r, 0.02, 0.98) * q.w;
      const s = r() < 0.5 ? -1 : 1;
      const high = q.h * between(r, 0.5, 0.97);
      q.stroke(bow([x, -2], [x + s * between(r, 10, 64), high * between(r, 0.6, 1)], s * -between(r, 0.1, 0.42), 9), (t) => 2.5 * (1 - t) ** 0.7 + 0.4, sedge(0.66 + 0.46 * (k / 96), 0, r() < 0.3 ? 1 : 0.74));
    }
  }
  { // oak's leaves as they fell, and what broke off the bracken
    const p = b.pen('litter');
    for (let k = 0; k < 74; k++) {
      const out = 112 * Math.sqrt((((k * 31) % 74) + r()) / 74);
      const at: Point = [128 + Math.sin(k * 2.399) * out, 128 + Math.cos(k * 2.399) * out];
      const turn = r() * 6.28;
      if (k % 9 === 4) {
        frond(p, r, bow(at, [at[0] + Math.sin(turn) * 62, at[1] + Math.cos(turn) * 62], 0.1, 8), 20, (q) => rust(q * 0.9, 0.2, 0.9), 0.1, 9);
        continue;
      }
      const size = between(r, 27, 40);
      const own = r();
      const leaf = (own < 0.5 ? rust : own < 0.74 ? wine : ochre)(between(r, 0.7, 1.04), 0.2, 0.95);
      const step = (t: number): Point => [at[0] + Math.sin(turn) * size * t, at[1] + Math.cos(turn) * size * t];
      for (const pass of [0, 1]) {
        const ink: Paint = pass ? leaf : () => [0.06, 0.045, 0.04];
        const off: Point = pass ? [0, 0] : [1.6, -2.2];
        for (const t of [0.24, 0.48, 0.7]) for (const s of [-1, 1]) p.petal([step(t)[0] + off[0], step(t)[1] + off[1]], turn + s * 1, size * (0.36 - 0.14 * Math.abs(t - 0.5)), size * 0.11, ink, 0, 0.6, 0.8);
        p.petal([at[0] + off[0], at[1] + off[1]], turn, size, size * 0.17, ink, (r() - 0.5) * 0.2, 0.6, 0.4);
      }
      p.stroke([step(-0.14), step(0.86)], () => 0.7, () => lit(OCHRE[2], 0.8));
    }
  }
  { // the bramble's own dark and the leaves over it; one cane; one leaf; and a heap of it from beside
    for (const [whole, one, leaves] of [['briar', 'briarleaf', turned], ['briarwilt', 'wiltleaf', (q: Rng, k: number): Paint => (q() < 0.78 ? wilt : rank)(k, 0.05, 1)]] as const) {
      const p = b.pen(whole);
      filled(p, (t, s) => lit(hex('#1f1616'), 0.9 + 0.3 * Math.sin(t * 23 + s * 6)));
      for (let k = 0; k < 24; k++) p.stroke(bow([between(r, -20, 276), -10], [between(r, -20, 276), 270], (r() - 0.5) * 1.1, 12), () => between(r, 1.1, 2), (_, s) => lit(CANE, (s > 0 ? 0.7 : 1.2) * between(r, 0.8, 1.05)));
      for (let k = 0; k < 290; k++) three(p, r, [between(r, -6, 262), between(r, -8, 250)], (r() - 0.5) * 3.4, between(r, 11, 20), leaves(r, between(r, 0.46, 0.76) + 0.46 * (k / 290)));
      three(b.pen(one), r, [64, 4], 0, 82, (whole === 'briar' ? wine : wilt)(1.04, 0.1, 0.98));
    }
    const c = b.pen('cane');
    const line: Point[] = Array.from({ length: 73 }, (_, k) => [32 + Math.sin(k * 0.21) * 3.5, -2 + (k / 72) * 512]);
    for (let k = 0; k < 15; k++) {
      const { at, way } = along(line, 0.05 + 0.93 * ((k + r() * 0.5) / 15));
      const s = k % 2 ? 1 : -1;
      if (k % 5 === 3) { // berries nobody picked
        const e: Point = [at[0] + s * between(r, 12, 20), at[1] + between(r, 4, 18)];
        c.stroke([at, e], () => 0.9, () => CANE);
        for (let q = 0; q < 9; q++) c.disc([e[0] + Math.sin(q * 2.4) * 4, e[1] + Math.cos(q * 2.4) * 4], 2.7, (out, turn) => lit(mixed(hex('#8a7c80'), hex('#201a1e'), out * 0.5 + 0.4 * Math.max(0, -Math.cos(turn))), 1));
      } else three(c, r, at, way + s * between(r, 0.8, 1.3), between(r, 21, 28), turned(r, between(r, 0.76, 1.1)));
    }
    c.stroke(line, tapered(3.6, 1.5), (t, s) => lit(s < -0.2 ? mixed(CANE, hex('#c08a6c'), 0.6) : CANE, (s > 0 ? 0.74 : 1.06) * (0.94 + 0.1 * Math.sin(t * 90))));
    for (let k = 0; k < 40; k++) {
      const { at, way } = along(line, 0.02 + 0.96 * (k / 40));
      c.petal(at, way + (k % 2 ? 1 : -1) * 1.9, between(r, 7, 10.5), 1.9, () => lit(hex('#b58a70'), between(r, 0.8, 1.1)), 0, 0.15, 0.9);
    }
    const q = b.pen('brierside');
    for (let k = 0; k < 30; k++) {
      const s = r() < 0.5 ? -1 : 1;
      const [from, out, high] = [between(r, 40, 216), between(r, 20, 70), between(r, 62, 124)];
      const over: Point[] = Array.from({ length: 15 }, (_, i) => [from + s * out * (i / 14) ** 1.3, high * Math.sin(Math.PI * Math.min(0.94, (i / 14) * 0.96)) - 2] as const);
      q.stroke(over, tapered(1.9, 0.9), (_, e) => lit(CANE, (e > 0 ? 0.7 : 1.2) * (0.7 + 0.4 * (k / 30))));
      for (let i = 0; i < 11; i++) {
        const { at, way } = along(over, 0.05 + 0.92 * (i / 11));
        three(q, r, at, way + (i % 2 ? 1 : -1) * between(r, 0.6, 1.3), between(r, 13, 20), turned(r, between(r, 0.56, 0.78) + 0.34 * (k / 30)));
      }
    }
  }
  frond(b.pen('bracken'), r, bow([64, -2], [66, 253], 0.05, 20), 60, (k) => (r() < 0.78 ? rust(k, 0.1, 0.96) : ochre(k, 0.1, 0.95)), 0.24, 17);
  {
    const p = b.pen('brackenside');
    for (let k = 0; k < 15; k++) {
      const x = between(r, 34, 222);
      const s = k % 2 ? 1 : -1;
      const high = between(r, 62, 118);
      const line: Point[] = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [x + s * (4 * t + 74 * Math.max(0, t - 0.42) ** 1.2 * 1.6), high * Math.sin(Math.PI * 0.5 * Math.min(1, t * 1.9)) - 70 * Math.max(0, t - 0.55) ** 1.4] as const; });
      frond(p, r, line, between(r, 22, 32), (q) => rust(q * (0.66 + 0.4 * (k / 15)), 0.1, 0.96), 0.34, 10);
    }
  }
  {
    const p = b.pen('dock');
    for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.34; laid(p, [64, 0], a, between(r, 50, 78), between(r, 8, 11), (r() < 0.5 ? rust : ochre)(between(r, 0.7, 0.95), 0.1, 0.9), a * 0.4, 0.5, 0.35); }
    for (const [x, high] of [[30, 190], [98, 206], [46, 232], [76, 252]] as const) seeds(p, r, bow([64, 0], [x, high], (x - 64) * -0.002, 18), 0.38, 0.84 + 0.2 * (high / 252));
    const q = b.pen('docks');
    for (let k = 0; k < 13; k++) { const x = 20 + k * 18 + between(r, -7, 7); seeds(q, r, bow([x + (r() - 0.5) * 12, 0], [x + (r() - 0.5) * 26, between(r, 150, 250)], (r() - 0.5) * 0.1, 16), 0.36, between(r, 0.74, 1.06)); }
  }
  teaselHead(b.pen('teaselhead'), r, [32, 22], 0, 62);
  {
    const p = b.pen('teasel');
    const line = bow([62, 0], [66, 210], 0.03, 16);
    for (const [t, s, high] of [[0.34, -1, 76], [0.34, 1, 88], [0.56, -1, 66], [0.58, 1, 58], [0.76, -1, 40], [0.77, 1, 44]] as const) {
      const { at } = along(line, t);
      const arm = bow(at, [at[0] + s * between(r, 28, 42) * (1.15 - 0.4 * t), at[1] + high * 0.86], s * 0.28, 9);
      p.stroke(arm, tapered(1.9, 1.3), dead());
      p.petal(at, s * 1.2, 24, 3, () => lit(DRY, 0.8), s * -0.3);
      teaselHead(p, r, along(arm, 0.99).at, s * 0.08, between(r, 17, 21), between(r, 0.88, 1.05));
    }
    p.stroke(line, tapered(3, 1.7), dead());
    teaselHead(p, r, [66, 208], 0, 25);
  }
  { // the mullein's candle, and the whole of one from far
    const candle = (p: Pen, x: number, foot: number, top: number, wide: number, k = 1): void => {
      const line = bow([x, foot], [x + (r() - 0.5) * wide, top], 0.01, 12);
      p.stroke(line, tapered(wide * 0.3, wide * 0.24), dead(k));
      for (let q = 0; q < Math.round((top - foot) / 1.5); q++) {
        const t = 0.26 + 0.74 * (q / ((top - foot) / 1.5));
        const { at } = along(line, t);
        const s = ((q * 0.618) % 1) * 2 - 1;
        const w = wide * (t < 0.34 ? 0.72 : 1) * (1 - 0.66 * Math.max(0, t - 0.7) / 0.3);
        p.disc([at[0] + s * w * 0.86, at[1]], wide * 0.25 + 0.5, (out, turn) => lit(mixed(s < 0.1 ? STRAW[1] : EDGE, BLACK, 0.1 + 0.72 * out - 0.2 * Math.cos(turn)), k * between(r, 0.82, 1.12)));
      }
    };
    candle(b.pen('mullein'), 32, 0, 253, 15);
    const p = b.pen('mulleins');
    for (let k = 0; k < 15; k++) { const a = ((k * 0.618) % 1) * 3 - 1.5; laid(p, [64 + a * 10, 2], a, between(r, 30, 50), between(r, 8, 11), felt(between(r, 0.66, 0.98), 0.05, 0.95), a * 0.4, 0.5, 0.5); }
    candle(p, 40, 8, 176, 7, 0.9);
    candle(p, 92, 8, 148, 6.5, 0.9);
    candle(p, 64, 8, 252, 9);
    laid(b.pen('felt'), [32, 4], 0, 118, 25, felt(1, 0.05, 1), 0.08, 0.5, 0.45);
  }
  filled(b.pen('stem'), (t, s) => lit(s < -0.12 ? mixed(BLACK, EDGE, 0.66) : BLACK, 0.94 + 0.16 * Math.sin(t * 60 + s * 3)));
  { // the hogweed's wheel from over it, from beside it, and the whole of one
    const p = b.pen('umbel');
    for (let k = 0; k < 19; k++) {
      const a = (k / 19) * 6.283 + (r() - 0.5) * 0.16;
      const end: Point = [64 + Math.sin(a) * between(r, 40, 52), 64 + Math.cos(a) * between(r, 40, 52)];
      p.stroke([[64, 64], end], tapered(1.6, 0.8), dead());
      for (let i = 0; i < 8; i++) {
        const c: Point = [end[0] + Math.sin(i * 0.785) * 8, end[1] + Math.cos(i * 0.785) * 8];
        p.stroke([end, c], () => 0.5, () => lit(EDGE, 0.9));
        p.disc(c, 2, () => lit(r() < 0.5 ? DRY : FLUFF, between(r, 0.84, 1.1)));
      }
    }
    wheel(b.pen('wheel'), r, [128, 2], 102, 17);
    const q = b.pen('hogweed');
    const line = bow([126, 0], [130, 196], 0.03, 14);
    for (const [t, x, y] of [[0.46, 52, 150], [0.58, 206, 168], [0.3, 190, 92]] as const) {
      const { at } = along(line, t);
      q.stroke(bow(at, [x, y], x > 128 ? 0.24 : -0.24, 9), tapered(2.6, 1.6), dead());
      wheel(q, r, [x, y], 36, 11);
    }
    for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.42; laid(q, [128, 2], a, between(r, 50, 76), 11, rust(between(r, 0.6, 0.85), 0.05, 0.9), a * 0.5, 0.5, 0.4); }
    q.stroke(line, tapered(4.4, 2.4), dead());
    wheel(q, r, [130, 194], 50, 14);
  }
  { // the sumac: one of its leaves, its torch, and the whole of a stand from far
    const leaf = (p: Pen, line: readonly Point[], size: number, pairs: number, k = 1): void => {
      for (let q = pairs - 1; q >= 0; q--) for (const s of [-1, 1]) {
        if (r() < 0.12) continue;
        const { at, way } = along(line, 0.16 + 0.82 * (q / pairs));
        p.petal(at, way + s * between(r, 1, 1.35), size * between(r, 0.84, 1.1) * (1 - 0.34 * (q / pairs)), size * 0.17, (r() < 0.8 ? red : rust)(k * between(r, 0.76, 1.1), 0.15, 1), s * 0.24, 0.36, 0.5);
      }
      p.stroke(line, tapered(1.5, 0.6), () => lit(CANE, k));
    };
    leaf(b.pen('sumacleaf'), bow([32, 0], [32, 244], 0.04, 16), 29, 14);
    const t = b.pen('torch');
    t.stroke([[32, 0], [32, 20]], () => 4, dead());
    torch(t, r, [32, 14], 0, 110);
    const p = b.pen('sumac');
    const arms: [Point, number][] = [];
    for (const [x, y, a] of [[96, 66, -0.5], [150, 58, 0.45], [126, 74, 0]] as const) {
      p.stroke(bow([126, 0], [x, y], 0.08, 7), tapered(5, 3.6), dead());
      for (const s of [-1, 1]) {
        const e: Point = [x + Math.sin(a) * 36 + s * between(r, 20, 34), y + between(r, 84, 126)];
        p.stroke(bow([x, y], e, s * 0.26, 9), tapered(3.4, 2), dead());
        arms.push([e, s * 0.08 + a * 0.2]);
      }
    }
    for (const [e, w] of arms) for (let k = 0; k < 4; k++) {
      const s = k % 2 ? 1 : -1;
      leaf(p, bow(e, [e[0] + s * between(r, 24, 48), e[1] - between(r, -10, 40)], s * 0.4, 9), 13, 9, between(r, 0.72, 1) + w * 0.1);
    }
    for (const [e, w] of arms) torch(p, r, e, w, between(r, 36, 46), between(r, 0.95, 1.12));
  }
  {
    const p = b.pen('thornapple');
    for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.34; laid(p, [128 + a * 30, 6], a + 0.4 * (r() - 0.5), between(r, 40, 62), between(r, 10, 15), (r() < 0.5 ? rank : wine)(between(r, 0.6, 0.86), 0.1, 0.9), a * 0.4, 0.5, 0.4); }
    forks(p, r, [128, 0], 0.02, 74, 5.2, 3);
  }
  { // reed-mace: its blades broken over, its clubs, one that has burst
    const p = b.pen('reedmace');
    for (let k = 0; k < 19; k++) {
      const s = r() < 0.5 ? -1 : 1;
      const x = 64 + (r() - 0.5) * 54;
      const broken = k % 3 === 0;
      const high = between(r, 120, 230);
      const line: Point[] = broken ? [...bow([x, -2], [x + s * 6, high * 0.7], 0.05, 6), [x + s * 22, high * 0.72], [x + s * 42, high * 0.44]] : bow([x, -2], [x + s * between(r, 2, 26), high], s * -0.08, 10);
      p.stroke(line, (t) => 3 * (1 - 0.72 * t), (r() < 0.6 ? ochre : rank)(0.62 + 0.42 * (k / 19), 0.05, 0.9));
    }
    for (const [x, high, burst] of [[44, 190, false], [84, 214, true], [62, 242, false]] as const) {
      const line = bow([62, 0], [x, high], (x - 62) * -0.002, 14);
      p.stroke(line, tapered(1.9, 1), (_, s) => lit(DRY, s > 0 ? 0.7 : 1));
      const from = high - 62;
      if (burst) for (let q = 0; q < 46; q++) { const c: Point = [x + (r() - 0.5) * 15, from + 50 * r()]; p.stroke([c, [c[0] + between(r, 3, 15), c[1] + between(r, -9, 7)]], tapered(1.7, 0.4), () => lit(FLUFF, between(r, 0.8, 1.06))); }
      p.stroke([[x, from + (burst ? 14 : 0)], [x, from + 46]], (t) => 6.4 * Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.28, (t, s) => lit(hex('#6b4128'), (1 - 0.34 * s) * (0.94 + 0.1 * Math.sin(t * 50))));
    }
  }
  { // the last of the corn, tied; and one of its leaves
    const p = b.pen('shock');
    filled(p, () => hex('#2c2115'));
    for (let k = 0; k < 74; k++) {
      const x = between(r, -6, 262);
      p.stroke(bow([x, -12], [x + (r() - 0.5) * 24, 270], (r() - 0.5) * 0.05, 8), () => between(r, 2, 4.4), (t, s) => lit(mixed(OCHRE[1], STRAW[2], 0.24 + 0.3 * (k / 74)), (s > 0 ? 0.68 : 1) * (Math.abs(((t * 6 + k * 0.37) % 1) - 0.5) < 0.03 ? 0.6 : 0.96) * (0.56 + 0.5 * (k / 74))));
    }
    for (let k = 0; k < 44; k++) { const s = r() < 0.5 ? -1 : 1; laid(p, [between(r, 0, 256), between(r, 0, 250)], Math.PI - s * between(r, 0.15, 0.8), between(r, 40, 84), between(r, 4, 6.5), straw(between(r, 0.66, 1.02), 0.1, 0.95), s * 0.3, 0.3, 0.5, 0.5); }
    const q = b.pen('cornleaf');
    q.petal([32, 0], 0.05, 124, 11, straw(1, 0.1, 1), 0.16, 0.3, 0.55);
    q.petal([30, 0], -0.3, 84, 8, straw(0.82, 0.05, 0.9), -0.3, 0.3, 0.55);
  }
  { // hops: bines wound up on each other, leaves of three lobes, and the cones, papery and pale
    const lobes = (p: Pen, at: Point, turn: number, size: number, k: number): void => {
      const ink = (r() < 0.66 ? hop : ochre)(k, 0.1, 0.95);
      for (const a of [-0.9, 0.9, 0]) laid(p, at, turn + a, size * (a ? 0.78 : 1), size * 0.24, ink, 0, 0.42, 0.5, 0.5);
    };
    const p = b.pen('hops');
    for (let k = 0; k < 8; k++) {
      const [x, w, n] = [48 + k * 23, between(r, 10, 26), between(r, 5, 9)];
      const line: Point[] = Array.from({ length: 34 }, (_, i) => [x + Math.sin((i / 34) * n + k * 2) * w * (1 - 0.3 * (i / 34)), -4 + (i / 33) * between(r, 496, 512) * (k % 3 === 2 ? 0.8 : 1)] as const);
      p.stroke(line, tapered(3, 1.1), dead());
      for (let i = 0; i < 21; i++) {
        const { at, way } = along(line, 0.05 + 0.94 * (i / 21));
        const s = i % 2 ? 1 : -1;
        if (r() < 0.56) lobes(p, at, way + s * between(r, 0.8, 2), between(r, 24, 36), between(r, 0.72, 1.14));
        else for (let q = 0; q < 3; q++) hopCone(p, r, [at[0] + s * between(r, 4, 26), at[1] + between(r, -14, 14)], between(r, 11, 15), between(r, 0.86, 1.06));
      }
    }
    const q = b.pen('hopstring'); // (its foot is where it is tied: the top of the cell)
    for (let k = 0; k < 4; k++) {
      const x = 34 + k * 20;
      const line: Point[] = Array.from({ length: 24 }, (_, i) => [x + Math.sin(i * 0.4 + k * 2.1) * 9, 512 - (i / 23) * 500 * (k % 2 ? 1 : 0.72)] as const);
      q.stroke(line, tapered(2.4, 0.9), dead());
      for (let i = 0; i < 15; i++) {
        const { at } = along(line, 0.04 + 0.96 * (i / 15));
        const s = i % 2 ? 1 : -1;
        if (i % 3 === 1) lobes(q, at, Math.PI + s * between(r, 0.3, 1.1), between(r, 20, 28), between(r, 0.7, 1.05));
        else for (let n = 0; n < 2; n++) hopCone(q, r, [at[0] + s * between(r, 3, 15), at[1] - n * 12], between(r, 10, 14), between(r, 0.86, 1.06));
      }
    }
  }
  b.mottle();
}

/** Something long that has gone over: it stands up, goes across, and lies down again (toward +z, which all its drift does). */
function over(b: Sprout, foot: V3, yaw: number, half: number, high: number, reach: number, cell: string, steps: number, o: Make = {}): void {
  const line = Array.from({ length: steps + 1 }, (_, k): V3 => {
    const t = k / steps;
    return plus(plus(foot, UP, high * (t < 0.42 ? Math.sin((t / 0.42) * 1.57) : 1 - 0.66 * ((t - 0.42) / 0.58) ** 1.7)), bearing(yaw), reach * t ** 1.5);
  });
  b.strip(line, (t) => half * (0.8 + 0.34 * t), bearing(yaw + 1.57), cell, { light: [0.5, 1.05], flex: 0.5, normal: unit(plus(UP, bearing(yaw), 0.3)), ...o });
}

const fallen = (cell: string, half: readonly [number, number, number], reach: number): Form => ({
  variants: [4, 3, 2], bows: true, uneven: 0.12,
  make(b, level, r) {
    const n = [4, 2, 2][level]!;
    for (let k = 0; k < n; k++) { // (each a little across the next, or they lie as tiles do)
      const phase = r();
      const foot = v((k - (n - 1) / 2) * half[level]! * 0.8 + (r() - 0.5) * 0.3, -0.12, between(r, -0.9, -0.1));
      over(b, foot, (k - (n - 1) / 2) * 0.3 + (r() - 0.5) * 1.1, half[level]! * between(r, 0.8, 1.2), between(r, 0.7, 1.12), reach * between(r, 0.7, 1.25), cell, [4, 3, 2][level]!, level === 0 ? { bough: [0, 0.05], phase, flutter: 0.06 } : {});
    }
  },
});

const wire: Form = {
  variants: [4, 3, 2], bows: true, uneven: 0.08,
  make(b, level, r) {
    for (let k = 0; k < [3, 2, 2][level]!; k++) b.card(plus(v(0, -0.06, 0), bearing(k * 2.1), 0.4), (r() - 0.5) * 0.6, between(r, 0.8, 1.05), between(r, 0.5, 1), [1.7, 2.9, 7.4][level]!, 'wire', level === 0 ? 2 : 1, { light: [0.56, 1.06], flutter: level === 0 ? 0.08 : 0 }, k * 1.05);
  },
};

const litter: Form = {
  variants: [4, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const w = [2.9, 5, 13][level]!;
    b.face(v(0, 0.22, 0), v(((r() - 0.5) * 0.4) / w, 1, ((r() - 0.5) * 0.4) / w), w, 'litter', { flex: 0, light: [0.96, 0.96] }, r() * 6);
    if (level === 0) for (let k = 0; k < 2; k++) b.card(plus(v(0, 0, 0), bearing(r() * 6), w * 0.4), r() * 6, between(r, 0.8, 1.3), 1, 0.8, 'briarleaf', 1, { flex: 0.1, light: [0.8, 1.06] });
  },
};

const LOW: Outline = (t) => [0.86 * (1 - t ** 2.5) ** 0.55 * (t < 0.1 ? 0.92 + 0.8 * t : 1), 0.84 * t ** 0.86 - 0.05];
/** Bramble over something: a low heap of its leaves, and its canes out of that and into the ground again. */
const heap = (cell: string, leaf: string, loops: readonly [number, number, number]): Form => ({
  variants: [4, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    round(b, r, { line: LOW, staves: [8, 6, 5][level]!, steps: [4, 3, 2][level]!, cell, sprays: level === 2 ? undefined : { cell: leaf, many: level === 0 ? 60 : 16, size: level === 0 ? 0.11 : 0.2 } });
    for (let k = 0; k < loops[level]!; k++) {
      const yaw = k * 2.399 + r() * 0.8;
      const [far, high] = [between(r, 1, 1.5), between(r, 0.98, 1.2)];
      const side = bearing(yaw + 1.57);
      const wry = (r() - 0.5) * 0.6;
      const steps = [6, 4, 2][level]!;
      const line = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        return plus(plus(v(0, high * (0.56 + 1.5 * t - 2.06 * t * t) * 1.06 - 0.02, 0), bearing(yaw), 0.24 + (far - 0.24) * t), side, wry * t * t);
      });
      b.strip(line, () => [0.075, 0.1, 0.2][level]!, side, 'cane', { light: [0.78, 0.92], bough: [0, 0.07], phase: r(), flutter: 0.05, v: [0, 0.7] });
    }
  },
});

const bracken: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 1.1, ['brackenside'], 1);
      return;
    }
    const n = level === 0 ? 6 : 4;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.399 + r() * 0.7;
      const [high, out, hang] = [between(r, 0.56, 1.04), between(r, 0.36, 0.72), k % 3 === 2 ? between(r, 0.7, 1) : between(r, -0.15, 0.3)];
      const foot = plus(v(0, -0.04, 0), bearing(yaw + 1), between(r, 0, 0.18));
      const line = [0, 0.24, 0.46, 0.74, 1].map((t) => plus(plus(foot, UP, high * Math.min(1, t * 2.15) - hang * Math.max(0, t - 0.5) ** 1.3 * 2), bearing(yaw), 0.08 * t + out * Math.max(0, t - 0.3) * 1.43));
      const o: Make = { light: [0.5, 1.06], bough: [0, 0.1], phase: r(), flutter: 0.07 };
      if (level === 0) b.vee(line, () => 0.25, bearing(yaw + 1.57), 'bracken', -0.22, o);
      else b.strip([line[0]!, line[2]!, line[4]!], () => 0.34, bearing(yaw + 1.57), 'bracken', o);
    }
  },
};

const dock: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.9, ['docks'], 1.02);
      return;
    }
    const n = level === 0 ? 4 : 2;
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.04, 0), bearing(k * 2.4), 0.12), r() * 6, between(r, 0.78, 1.04), 0.1, level === 0 ? 0.27 : 0.4, level === 0 ? 'dock' : 'docks', 2, { light: [0.5, 1.06], flex: 0.6, flutter: 0.05, phase: r(), bough: [0, 0.04] }, (k / n) * Math.PI);
  },
};

/** A stem of it with its arms, and on each arm a head one can walk round. */
const teasel: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    if (level > 0) {
      crossed(b, r, 2, level === 1 ? 0.3 : 0.44, ['teasel'], 1, { light: [0.6, 1.08] });
      if (level === 1) b.card(v(0.2, -0.04, 0.1), r() * 6, 0.8, 0.06, 0.24, 'teasel', 1, { light: [0.55, 1] }, r() * 3);
      return;
    }
    const phase = r();
    const o: Make = { light: [0.7, 1.05], flex: 0.55, phase, bough: [0, 0.03] };
    const head = (at: V3, way: V3, size: number): void => {
      for (const turn of [0, 1.57]) b.strip([plus(at, way, -size * 0.16), plus(at, way, size * 1.04)], () => size * 0.3, bearing(phase * 6 + turn), 'teaselhead', { ...o, light: [0.96, 1.1], bough: [0.03, 0.04] });
    };
    for (let m = 0; m < 2; m++) {
      const tall = m ? between(r, 0.6, 0.78) : 0.86;
      const foot = m ? plus(v(0, 0, 0), bearing(phase * 6), 0.24) : v(0, 0, 0);
      const top = plus(foot, v((r() - 0.5) * 0.1, tall, (r() - 0.5) * 0.1));
      b.tube([plus(foot, UP, -0.04), plus(foot, UP, tall * 0.5), top], tapered(0.014, 0.008), 3, 'stem', o);
      head(top, UP, 0.17);
      for (let k = 0; k < (m ? 2 : 6); k++) {
        const yaw = phase * 6 + Math.floor(k / 2) * 1.5 + (k % 2) * Math.PI + (r() - 0.5) * 0.3;
        const from = tall * (0.4 + 0.19 * Math.floor(k / 2));
        const long = between(r, 0.2, 0.3) * (1.1 - 0.2 * Math.floor(k / 2));
        const at = plus(foot, UP, from);
        const arm = [0, 0.4, 1].map((t) => plus(plus(at, bearing(yaw), long * 0.72 * Math.sin(t * 1.57)), UP, long * (0.25 * t + 0.85 * t * t)));
        b.strip(arm, () => 0.011, bearing(yaw + 1.57), 'stem', o);
        b.strip(arm, () => 0.011, unit(plus(UP, bearing(yaw), -0.6)), 'stem', o);
        head(arm[2]!, unit(plus(UP, bearing(yaw), 0.12)), between(r, 0.11, 0.145));
      }
    }
  },
};

const mullein: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.24, ['mulleins'], 1, { light: [0.8, 1.06], flex: 0.3 });
      return;
    }
    const n = level === 0 ? 9 : 5;
    for (let k = 0; k < n; k++) { // the rosette: felt, pale, its outer leaves gone down
      const yaw = k * 2.399 + r() * 0.4;
      const ring = (k + 0.5) / n;
      const line = stemLine(yaw, between(r, 0.13, 0.2) * (1.15 - 0.7 * ring), between(r, 0.14, 0.2) * (0.7 + 0.6 * ring), 0.5 * ring, 3, v(0, -0.01, 0));
      b.strip(line, () => 0.05, bearing(yaw + 1.57), 'felt', { light: [0.66, 1.08], flex: 0.1, flutter: 0.05 });
    }
    const spires = level === 0 ? 3 : 2;
    for (let k = 0; k < spires; k++) {
      const high = k ? between(r, 0.5, 0.74) : 1.02;
      const at = plus(v(0, -0.02, 0), bearing(k * 2.1 + 1), k ? 0.05 : 0);
      for (const turn of [0, 1.57]) b.card(at, k * 2.1 + 1, high, k ? 0.06 : 0.03, 0.056 * (k ? 0.84 : 1), 'mullein', 3, { light: [0.7, 1.1], flex: 0.34, phase: 0.3 }, turn);
    }
  },
};

const hogweed: Form = {
  variants: [3, 3, 2], casts: true, uneven: 0.06,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.5, ['hogweed'], 1.06, { flex: 0.4 });
      return;
    }
    const o: Make = { light: [0.66, 1.06], flex: 0.5, phase: r(), bough: [0, 0.03] };
    const wheelAt = (at: V3, size: number, lean: V3): void => {
      const turn = r() * 3;
      const many = level === 0 ? 3 : 2;
      for (let k = 0; k < many; k++) b.strip([at, plus(at, unit(plus(UP, lean, 0.3)), size * 1)], () => size, bearing(turn + (k * Math.PI) / many), 'wheel', { ...o, light: [0.9, 1.08], bough: [0.03, 0.05] });
      b.face(plus(at, UP, size * 0.8), plus(UP, lean, 0.4), size * 0.94, 'umbel', { ...o, light: [1, 1.06], bough: [0.05, 0.05] }, turn);
    };
    const top = v((r() - 0.5) * 0.1, 0.84, (r() - 0.5) * 0.1);
    b.tube([v(0, -0.03, 0), v(top.x * 0.2, 0.42, top.z * 0.2), top], tapered(0.019, 0.009), level === 0 ? 5 : 3, 'stem', o);
    wheelAt(top, 0.21, v(0, 0, 0));
    for (let k = 0; k < (level === 0 ? 3 : 2); k++) {
      const yaw = k * 2.3 + r();
      const from = 0.34 + 0.13 * k;
      const long = between(r, 0.26, 0.34);
      const arm = [0, 0.5, 1].map((t) => plus(plus(v(0, from, 0), bearing(yaw), long * 0.62 * Math.sin(t * 1.57)), UP, long * (0.4 * t + 0.6 * t * t)));
      b.tube(arm, tapered(0.011, 0.007), 3, 'stem', o);
      wheelAt(arm[2]!, between(r, 0.12, 0.17), bearing(yaw));
    }
    for (let k = 0; k < (level === 0 ? 5 : 3); k++) { // its own great leaves, down about its foot
      const yaw = k * 2.4 + r();
      b.strip(stemLine(yaw, between(r, 0.14, 0.24), between(r, 0.16, 0.26), 0.9, 3), () => 0.09, bearing(yaw + 1.57), 'bracken', { light: [0.5, 1], flex: 0.3 });
    }
  },
};

/** Antlers, and on every point a torch with what is left of the leaves hung about it. */
const sumac: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.52, ['sumac'], 1.05, { flex: 0.5 });
      return;
    }
    const phase = r();
    const sides = level === 0 ? 4 : 3;
    const o: Make = { light: [0.7, 1.05], flex: 0.5, phase };
    const fork = v((r() - 0.5) * 0.08, between(r, 0.2, 0.3), (r() - 0.5) * 0.08);
    b.tube([v(0, -0.03, 0), fork], tapered(0.026, 0.021), sides, 'stem', o);
    const tips: { at: V3; yaw: number }[] = [];
    const horns = 3;
    for (let k = 0; k < horns; k++) {
      const yaw = phase * 6 + (k / horns) * 6.283 + (r() - 0.5) * 0.5;
      const [out, high] = [between(r, 0.2, 0.34), between(r, 0.32, 0.46)];
      const line = [0, 0.35, 0.7, 1].map((t) => plus(plus(fork, bearing(yaw), out * Math.sin(t * 1.5)), UP, high * (0.3 * t + 0.7 * t * t)));
      b.tube(line, tapered(0.019, 0.012), sides, 'stem', o);
      tips.push({ at: line[3]!, yaw });
      if (k < (level === 0 ? 3 : 1)) {
        const way = yaw + (r() < 0.5 ? 1 : -1) * between(r, 0.7, 1.1);
        const [o2, h2] = [between(r, 0.12, 0.2), between(r, 0.16, 0.3)];
        const from = line[1]!;
        const tine = [0, 0.5, 1].map((t) => plus(plus(from, bearing(way), o2 * Math.sin(t * 1.5)), UP, h2 * (0.3 * t + 0.7 * t * t)));
        b.tube(tine, tapered(0.014, 0.01), 3, 'stem', o);
        tips.push({ at: tine[2]!, yaw: way });
      }
    }
    for (const { at, yaw } of tips) {
      const own = r();
      for (const turn of [0, 1.57]) b.strip([plus(at, UP, -0.02), plus(at, unit(plus(UP, bearing(yaw), 0.1)), 0.19)], () => 0.046, bearing(yaw + turn), 'torch', { ...o, light: [0.9, 1.12], bough: [0.02, 0.05] });
      const leaves = level === 0 ? 5 : 3;
      for (let k = 0; k < leaves; k++) {
        const w = yaw + k * (6.283 / leaves) + own;
        const long = between(r, 0.2, 0.32);
        b.strip([0, 0.4, 1].map((t) => plus(plus(plus(at, UP, -0.02 - 0.03 * k * 0.4), bearing(w), long * 0.86 * t), UP, long * (0.3 * t - 0.95 * t * t))), () => 0.075, bearing(w + 1.57), 'sumacleaf', { light: [0.72, 1.06], bough: [0.02, 0.16], phase: (phase + own + k * 0.13) % 1, flutter: 0.1, flex: 0.5 });
      }
    }
  },
};

const thornapple: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    crossed(b, r, [3, 2, 2][level]!, [0.48, 0.52, 0.8][level]!, ['thornapple'], 1, { light: [0.66, 1.08], flex: 0.5, flutter: 0.03 });
  },
};

const reedmace: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    const n = [4, 2, 2][level]!;
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.03, 0), bearing(k * 1.9), level === 0 ? 0.14 : 0), r() * 6, between(r, 0.8, 1.04), between(r, 0.02, 0.12), [0.24, 0.32, 0.5][level]!, 'reedmace', level === 0 ? 3 : 1, { light: [0.5, 1.05], flex: 0.8, flutter: 0.05, phase: r(), bough: [0, 0.04] }, (k / n) * Math.PI + r() * 0.3);
  },
};

const TIED: Outline = (t) => (t < 0.62 ? [0.35 - 0.24 * (t / 0.62) ** 0.9, 0.95 * t] : [0.11 + 0.16 * ((t - 0.62) / 0.38) ** 0.8 * (t > 0.99 ? 0 : 1), 0.95 * t]);
const cornshock: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.06,
  make(b, level, r) {
    round(b, r, {
      line: TIED, staves: [9, 7, 5][level]!, steps: [8, 6, 6][level]!, cell: 'shock',
      sprays: level === 2 ? undefined : { cell: 'cornleaf', many: level === 0 ? 30 : 12, size: level === 0 ? 0.24 : 0.32 },
      whips: level === 2 ? undefined : { cell: 'cornleaf', many: level === 0 ? 12 : 5, long: [0.16, 0.34], half: 0.045 },
    });
  },
};

/** The grass where it lay, pressed round and round, and what stood there snapped off and pressed with it. */
const pressed: Form = {
  variants: [2, 2, 2], uneven: 0.05,
  make(b, level, r) {
    const turn = r() * 6;
    const steps = [5, 3, 2][level]!;
    for (const [ring, many] of [[5.2, 7], [3.4, 5], [1.7, 3]] as const) {
      const n = Math.max(3, Math.round(many * [1, 0.8, 0.5][level]!));
      for (let k = 0; k < n; k++) {
        const from = turn + (k / n) * 6.283 + ring;
        const arc = (6.283 / n) * 1.3;
        const lie = between(r, 0.2, 0.5);
        const line = Array.from({ length: steps + 1 }, (_, i) => plus(v(0, lie * Math.sin(Math.PI * (0.08 + 0.86 * (i / steps))) + 0.06 * (k % 2), 0), bearing(from + arc * (i / steps)), ring * (1 + 0.05 * (i / steps))));
        b.strip(line, () => 1.06, (t) => unit(plus(bearing(from + arc * t), UP, 0.16)), 'laid', { flex: 0, light: [0.6, 0.86], normal: UP });
      }
    }
    if (level < 2) for (let k = 0; k < (level === 0 ? 8 : 4); k++) {
      const yaw = k * 2.4 + turn;
      const at = plus(v(0, 0.24, 0), bearing(yaw), between(r, 2, 5.4));
      const way = bearing(yaw + 1.3 + r() * 0.6);
      b.strip([at, plus(plus(at, way, 1.2), UP, between(r, 0.1, 0.6)), plus(plus(at, way, 2.5), UP, between(r, -0.1, 0.3))], () => 0.3, bearing(yaw + 2.9), k % 2 ? 'cane' : 'mullein', { flex: 0.1, light: [0.8, 1], normal: UP });
    }
  },
};

const hops: Form = {
  variants: [1, 1, 1], casts: true, uneven: 0.1,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'hops', half: [0.44, 0.36], sprays: 3, out: 0.28, part: { u: [0.3, 0.66], v: [0.3, 0.46] } }),
};

const hopstring: Form = {
  variants: [3, 3, 3], casts: true,
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.2, 1.75]) b.strip([0, 0.3, 0.62, 1].map((t) => v(0, -1 + t, 0)), () => 0.14, bearing(turn + r() * 0.3), 'hopstring', { normal: unit(v(0.2, 1, 0.3)), light: [1, 0.74], bough: [0.45, 0], phase, flutter: 0.08, flex: 0.8 });
  },
};

export const DUNWICH_FORMS: Family = {
  region: 'dunwich',
  sheet: SHEET,
  paint,
  tones: [[0.96, 0.94, 0.9], [1.08, 1.02, 0.96]],
  forms: {
    fallgrass: fallen('fall', [0.36, 0.72, 1.9], 1.5), wire, litter, blacksedge: fallen('blacksedge', [0.5, 1, 2.6], 1),
    wiltgrass: fallen('wilted', [0.36, 0.72, 1.9], 1.5), barrow: heap('briar', 'briarleaf', [10, 5, 2]), wiltbarrow: heap('briarwilt', 'wiltleaf', [5, 3, 1]),
    bracken, dock, teasel, mullein, hogweed, sumac, thornapple, reedmace, cornshock, laid: pressed, hops, hopstring,
  },
};
