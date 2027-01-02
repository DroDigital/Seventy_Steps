/**
 * The plants of the hills west of Arkham (2027-01-01; docs/FLORA.md, "Arkham's planting plan"; The Colour Out of Space). One family, drawn three times over: as it grows where "weeds and briers reigned";
 * sick, near where the Colour lay: swollen, pale, its heads wrung about; and the husk of it, grey and brittle, bent one way and as still as the ash it stands in. Three strokes: the hooked cane, the
 * lodged blade, the swollen hood. Olive, dun, straw and a sallow grey; nothing in it is a healthy green. Painted on one sheet, put together one unit high (planting/sprout.ts). Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, plus, stemLine, unit, v, type Make } from '../sprout';
import { along, between, crossed, filled, laid, leafOf, round, UP, type Outline, type Tones } from './handy';

const MAT: Tones = [hex('#2c2a1a'), hex('#716b42'), hex('#bdb07c')];
const PALE: Tones = [hex('#4b493c'), hex('#96917a'), hex('#d6d0b4')];
const HUSK: Tones = [hex('#3f3d39'), hex('#807d76'), hex('#bcb8ae')];
const RANK: Tones = [hex('#22261a'), hex('#545a38'), hex('#a0a06c')];
const SICK: Tones = [hex('#46463a'), hex('#8b8a70'), hex('#cbc6a4')];
const RUST: Tones = [hex('#38221b'), hex('#7c4f3a'), hex('#b98f66')];
const OCHRE: Tones = [hex('#5c4a26'), hex('#a98a48'), hex('#dcc78c')];
const SEDGE: Tones = [hex('#33311f'), hex('#7c7546'), hex('#c6b980')];
const CABBAGE: Tones = [hex('#2a301e'), hex('#66703f'), hex('#adae74')];
const [GOLD, PALEGOLD, SALLOW, DUNROSE] = [hex('#93793f'), hex('#c9b47c'), hex('#d3c89f'), hex('#96746a')];
const [MAROON, LIVER, SPADIX] = [hex('#54302e'), hex('#7e5148'), hex('#d8c48a')];
const [RAY, RAYDARK, DIMEYE] = [hex('#c6c2b0'), hex('#8c897a'), hex('#8a7440')];
const [CANE, CANESICK, THORN] = [hex('#6b4438'), hex('#74604f'), hex('#b08a6c')];
const [ASH, CINDER, ROT] = [hex('#85878b'), hex('#5b5852'), hex('#4c3a2a')];
const [MOSS, MOSSTIP] = [hex('#3c4226'), hex('#8b8f54')];
const [WOOD, BERRY, BERRYHUSK] = [hex('#57493c'), hex('#b5532f'), hex('#d9b25c')];
const DOWN = hex('#a49b82');
const DARK: RGB = [0.045, 0.045, 0.04];

const rank = leafOf(RANK);
const sick = leafOf(SICK, 5);
const husk = leafOf(HUSK, 5);
const rust = leafOf(RUST);
const ochre = leafOf(OCHRE);
const cabbage = leafOf(CABBAGE, 0);

/** A blade that rises and has gone over, to the right: laid low by its own length. */
function lodged(x: number, reach: number, high: number, over: number): Point[] {
  return Array.from({ length: 13 }, (_, k) => {
    const t = k / 12;
    return [x + reach * t ** 1.5, -2 + high * Math.sin(Math.min(1, t * 1.05) * Math.PI * (0.5 + 0.34 * over))] as const;
  });
}

type State = 'rank' | 'sick' | 'husk';
const GRASS: Record<State, Tones> = { rank: MAT, sick: PALE, husk: HUSK };
/** The grass of each: `sweep` is seen from beside the way it lies, the other from before it. */
function grass(p: Pen, r: Rng, state: State, sweep: boolean): void {
  const tone = leafOf(GRASS[state], 0);
  const many = { rank: 120, sick: 84, husk: 62 }[state];
  for (let k = 0; k < many; k++) {
    const front = k / many;
    const paint = tone((0.6 + 0.5 * front) * between(r, 0.86, 1.12), 0, between(r, 0.7, 1));
    const wide = between(r, 2, 3.8);
    const half = (t: number): number => wide * (1 - t) ** 0.55 + 0.35;
    const u = (r() + r()) / 2; // (thinner toward both ends and only a little lower, so that one runs into the next: low at its ends each was a knob by itself)
    const x = sweep ? 4 + 176 * u : 10 + 236 * u;
    const edge = 1 - 0.3 * Math.abs(u * 2 - 1) ** 2;
    const high = p.h * between(r, 0.3, 0.86) * (1 - 0.3 * front) * edge;
    if (state === 'husk') { // broken: up, and then over at an angle
      const at: Point = [x + between(r, -6, 10), high * between(r, 0.5, 1)];
      const s = sweep || r() < 0.5 ? 1 : -1;
      const end: Point = [at[0] + s * between(r, 18, 58), at[1] + between(r, -46, 18)];
      p.stroke([[x, -2], [x + (at[0] - x) * 0.4, at[1] * 0.55], at, [(at[0] + end[0]) / 2, (at[1] + end[1]) / 2 + 2], end], half, paint);
    } else {
      const s = sweep || r() < 0.5 ? 1 : -1;
      const line = lodged(0, between(r, 30, sweep ? 96 : 46), high, between(r, 0.4, 1)).map(([a, b]) => [x + s * a, b] as const);
      if (state === 'sick' && r() < 0.5) { // its end wound about on itself
        const [ex, ey] = line[line.length - 1]!;
        const turn = between(r, 4, 8);
        for (let q = 1; q < 9; q++) line.push([ex + s * Math.sin(q * 0.8) * turn * (1 - q / 12), ey - turn + Math.cos(q * 0.8) * turn * (1 - q / 12)]);
      }
      p.stroke(line, half, paint);
    }
    if (state !== 'husk' && k % (state === 'sick' ? 40 : 29) === 7) { // a seed head, ragged, gone over with the rest (upright and pale they stood in rows, a comb over the whole field)
      const s = sweep || r() < 0.5 ? 1 : -1;
      const from = sweep ? 20 + 110 * u : 46 + 164 * u;
      const line = lodged(0, between(r, 26, 62), p.h * between(r, 0.62, 0.86) * edge, between(r, 0.2, 0.62)).map(([a, b]) => [from + s * a, b] as const);
      const shade = between(r, 0.62, 0.8);
      p.stroke(line, tapered(1.2, 0.6), () => lit(GRASS[state][1], 1.1));
      for (let i = 0; i < 12; i++) {
        const q = along(line, 0.66 + 0.34 * (i / 12));
        p.petal(q.at, q.way + (i % 2 ? 0.42 : -0.42), between(r, 6, 11) * (1 - i / 26), 1.6, () => lit(GRASS[state][2], shade * between(r, 0.86, 1.08)));
      }
    }
  }
}

/** What stands of a bunch of grass in the fall of the year: a fountain of blades, bleached at their tips and dark down among their feet, each broad enough to be one from some paces off. */
function bunch(p: Pen, r: Rng, state: State): void {
  const tone = leafOf(GRASS[state], 0);
  for (let k = 0; k < 74; k++) {
    const [front, side] = [k / 74, r() * 2 - 1];
    const line = lodged(0, Math.abs(side) * between(r, 64, 132), p.h * between(r, 0.5, 0.96) * (1 - 0.42 * side * side) * (1 - 0.34 * front), state === 'husk' ? between(r, 0, 0.5) : between(r, 0.2, 0.95)).map(([x, y]) => [128 + side * 15 + Math.sign(side) * x, y] as const);
    const own = between(r, 0.62, 1.06);
    const paint = tone(own * (0.66 + 0.42 * front), 0, between(r, 0.72, 1));
    p.stroke(line, (t) => 3.1 * (1 - t) ** 0.6 + 0.5, (t, s) => lit(paint(t, s), 0.5 + 0.72 * Math.min(1, t * 1.5)));
  }
}

/** A brier's leaf of three. */
function three(p: Pen, r: Rng, at: Point, way: number, size: number, paint: Paint): void {
  const stalk = bow(at, [at[0] + Math.sin(way) * size * 0.6, at[1] + Math.cos(way) * size * 0.6], 0.1, 4);
  p.stroke(stalk, () => 1, () => CANE);
  const end = stalk[stalk.length - 1]!;
  for (const s of [-1, 1, 0]) laid(p, end, way + s * 1.15 + (r() - 0.5) * 0.3, size * (s ? 0.8 : 1), size * (s ? 0.27 : 0.33), paint, (r() - 0.5) * 0.3, 0.45, 0.4);
}

/** A brier's cane, root to tip: hooked, and leaved as its state has it. */
function cane(p: Pen, r: Rng, state: State): void {
  const line: Point[] = Array.from({ length: 73 }, (_, k) => [64 + Math.sin(k * 0.18 + 1) * (state === 'sick' ? 7 : 3), -2 + (k / 72) * 512]);
  const body = { rank: CANE, sick: CANESICK, husk: HUSK[1] }[state];
  const knots = [0.17, 0.39, 0.58, 0.8].map((t) => t + (r() - 0.5) * 0.08);
  const thick = (t: number): number => 4.4 - 2.8 * t + (state === 'sick' ? knots.reduce((s, q) => s + 7 * Math.exp(-(((t - q) * 17) ** 2)), 0) : 0);
  const leaves = { rank: 15, sick: 8, husk: 3 }[state];
  const drawn = (): void => void p.stroke(line, thick, (t, s) => lit(mixed(body, THORN, 0.3 * Math.max(0, -s)), (s > 0 ? 0.76 : 1.08) * (0.94 + 0.1 * Math.sin(t * 90))));
  for (let k = 0; k < leaves; k++) {
    const { at, way } = along(line, 0.06 + 0.9 * ((k + r() * 0.6) / leaves));
    const s = k % 2 ? 1 : -1;
    const own = r();
    const paint = state === 'rank' ? (own < 0.46 ? rank : own < 0.8 ? rust : ochre)(between(r, 0.72, 1.06), 0.1, 0.95) : state === 'sick' ? sick(between(r, 0.5, 0.8), 0.1, 1) : husk(between(r, 0.7, 0.95), 0, 0.8); // (the sickened brier is the dark one among what has gone pale: pale on the pale grass it was chopped straw)
    three(p, r, at, way + s * between(r, 0.8, 1.35), between(r, 26, 35) * (state === 'sick' ? between(r, 0.7, 1.3) : 1), paint);
  }
  drawn();
  const many = state === 'sick' ? 26 : 34;
  for (let k = 0; k < many; k++) { // thorns, hooked back toward the root
    const t = 0.02 + 0.96 * (k / many);
    const { at, way } = along(line, t);
    const s = k % 2 ? 1 : -1;
    const from: Point = [at[0] + s * thick(t) * 0.7, at[1]];
    p.petal(from, way + s * 2, between(r, 9, 13.5), 2.4, () => lit(state === 'husk' ? HUSK[2] : THORN, between(r, 0.8, 1.1)), s * 0.3, 0.15, 0.9);
  }
  if (state === 'rank') for (let k = 0; k < 5; k++) { // what the birds left: dried berries
    const { at, way } = along(line, 0.5 + 0.1 * k);
    const s = k % 2 ? -1 : 1;
    const c: Point = [at[0] + s * between(r, 16, 30), at[1] + between(r, 4, 18)];
    p.stroke([at, c], () => 0.9, () => lit(CANE, way ? 0.9 : 0.9));
    for (let q = 0; q < 8; q++) p.disc([c[0] + Math.sin(q * 2.4) * 4, c[1] + Math.cos(q * 2.4) * 4], 2.7, (out) => lit(mixed(hex('#5a4a50'), DARK, out * 0.6), 1.1));
  }
}

/** Goldenrod, as each state has it: a sheaf of stems, each bowed at its head under a plume that stands on one side of it. */
function rods(p: Pen, r: Rng, state: State): void {
  const stems = { rank: 11, sick: 8, husk: 8 }[state];
  const [body, tip] = { rank: [GOLD, PALEGOLD], sick: [hex('#a29a76'), hex('#d9d2b0')], husk: [HUSK[1], HUSK[2]] }[state] as [RGB, RGB];
  const leaf = { rank, sick, husk }[state];
  for (let k = 0; k < stems; k++) {
    const m = 0.74 + 0.32 * (k / stems);
    const side = ((k * 0.618) % 1) * 2 - 1;
    const top: Point = [128 + side * 62, p.h * between(r, 0.5, 0.74)];
    const wry = state === 'rank' ? 0 : 7;
    const stem = bow([128 + side * 34, -2], top, -side * 0.08, 14).map(([x, y], i) => [x + Math.sin(i * 1.1 + k) * wry * (i / 14), y] as const);
    p.stroke(stem, tapered(2.2, 1.1), () => lit({ rank: hex('#6e6340'), sick: CANESICK, husk: HUSK[1] }[state], m));
    if (state === 'sick') p.disc(along(stem, between(r, 0.4, 0.66)).at, between(r, 5, 8), (out) => lit(mixed(SALLOW, CANESICK, out), m * 0.95)); // (a gall)
    const many = { rank: 17, sick: 11, husk: 8 }[state];
    for (let i = 0; i < many; i++) {
      const { at, way } = along(stem, 0.08 + 0.84 * (i / many));
      const s = i % 2 ? 1 : -1;
      p.petal(at, way + s * between(r, 0.5, 1.1) + (state === 'husk' ? s * 1.1 : 0), between(r, 22, 36) * (1 - 0.3 * (i / many)), 3.6, leaf(m * between(r, 0.84, 1.1), 0.1, 0.85), s * 0.2, 0.4, 0.4);
    }
    // the plume: over to the one side; where it is sick it goes on, right round
    const s = side > 0 ? 1 : -1;
    const round_ = state === 'sick' ? between(r, 4.4, 6) : between(r, 1.7, 2.3);
    const size = between(r, 46, 62) * (state === 'sick' ? 0.62 : 1);
    const plume: Point[] = [top];
    let [x, y, a] = [top[0], top[1], s * 0.1];
    for (let i = 1; i <= 16; i++) {
      a += (s * round_) / 16;
      const step = (size / 9) * (1 - 0.4 * (i / 16) * (state === 'sick' ? 1.3 : 0.4));
      [x, y] = [x + Math.sin(a) * step, y + Math.cos(a) * step];
      plume.push([x, y]);
    }
    p.stroke(plume, tapered(1.3, 0.6), () => lit(body, m * 0.7));
    const florets = state === 'husk' ? 34 : 88;
    const over = state === 'rank' ? [0.1, 0.95, 0.25, 0.7, 0.15, 0.5][k % 6]! : 0; // (late October: some of the plumes have gone over into grey down)
    for (let i = 0; i < florets; i++) {
      const t = (i + r()) / florets;
      const q = along(plume, t);
      const wide = (state === 'sick' ? 9 : 15) * (1 - t) ** 0.6 + 3;
      const up = -s * (0.2 + 1.5 * r()); // (they stand on the outer side of its bow)
      const at: Point = [q.at[0] + Math.sin(q.way + up) * wide * r(), q.at[1] + Math.cos(q.way + up) * wide * r()];
      p.petal(at, q.way + up * 0.8 + (r() - 0.5), between(r, 5, 8.5), 2.1, () => lit(mixed(mixed(body, tip, r()), DOWN, over * between(r, 0.6, 1)), m * between(r, 0.82, 1.1)));
    }
  }
}

/** A burdock's leaf: as broad as a hand is long, its edge in waves, eaten through. */
function dockLeaf(p: Pen, paint: Paint, holes: readonly (readonly [number, number, number])[]): void {
  p.stroke(bow([62, 2], [68, p.h - 4], 0.05, 20), (t) => (t < 0.16 ? 3.4 : 57 * Math.min(1, ((t - 0.13) * 4.2) ** 0.55) * (1 - t) ** 0.5 * 1.14 * (1 + 0.07 * Math.sin(t * 44)) + 1), (t, s) => {
    const a = Math.abs(s);
    const rib = a < 0.06 ? 1.5 : Math.abs(((t * 5.4 - a * 1.25 + 9) % 1) - 0.5) < 0.075 ? 1.22 : 1;
    return lit(paint(t, 0.5), rib * (s > 0 ? 1.04 : 0.84) * (a > 0.9 ? 0.72 : 1) * (0.95 + 0.07 * Math.sin(t * 31 + s * 9)));
  }, 1, { bites: holes });
}

/** A burr: a ball of hooks. */
function burr(p: Pen, r: Rng, c: Point, size: number, k: number): void {
  for (let q = 0; q < 22; q++) p.petal(c, (q / 22) * 6.283 + (r() - 0.5) * 0.3, size * between(r, 0.85, 1.15), size * 0.13, (t) => lit(mixed(hex('#5e4836'), hex('#b79a74'), t), k), 0.2, 0.2, 0.8);
  p.disc(c, size * 0.56, (out) => lit(mixed(hex('#8d6f52'), hex('#4a3729'), out), k));
}

/** The hood of a skunk-cabbage, shut but for a slit, with what is in it. */
function hood(p: Pen, r: Rng, x: number, foot: number, high: number, wide: number, lean: number, k: number): void {
  const line: Point[] = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return [x + lean * high * (0.34 * t * t + 0.2 * Math.max(0, t - 0.72) ** 1.2 * 3), foot + high * (t - 0.1 * Math.max(0, t - 0.7) ** 2 * 6)] as const;
  });
  const half = (t: number): number => wide * (t < 0.34 ? 0.56 + 0.44 * Math.sin((t / 0.34) * 1.57) : (1 - (t - 0.34) / 0.66) ** 0.78) + 0.8;
  p.stroke(line.map(([a, b]) => [a + 2.4, b - 3] as const), (t) => half(t) * 1.06, () => DARK);
  const own = r() * 9;
  p.stroke(line, half, (t, s) => {
    const streak = Math.sin(s * 17 + t * 5 + own) + 0.9 * Math.sin(s * 9 - t * 13 + own * 2) + 0.6 * Math.sin(t * 37 + s * 4);
    const c = mixed(mixed(MAROON, LIVER, 0.3 + 0.5 * t), mixed(CABBAGE[1], OCHRE[2], 0.4 + 0.3 * t), Math.min(1, Math.max(0, streak * 0.5 + 0.22)));
    return lit(c, k * (1.16 - 0.36 * Math.abs(s + 0.3)) * (Math.abs(s) > 0.9 ? 0.8 : 1));
  });
  const [a, b] = [line[3]!, line[11]!];
  const slit = bow([a[0] + lean * wide * 0.28, a[1]], [b[0] + lean * wide * 0.1, b[1]], -lean * 0.16, 10);
  p.stroke(slit, (t) => wide * 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06)) + 0.6, () => lit(MAROON, 0.34));
  const s = along(slit, 0.34).at;
  p.disc(s, wide * 0.19, (out, turn) => lit(mixed(SPADIX, OCHRE[1], out * 0.8 + (Math.sin(turn * 9) > 0 ? 0.14 : 0)), k), 1.25);
  p.stroke(slit.map(([q, w]) => [q + lean * wide * 0.24, w] as const), () => 1.5, () => lit(OCHRE[2], k * 0.92), 0.85); // (its lip)
}

/** A daisy gone wrong: its rays of every length, here three in one and there none. */
function wrongDaisy(p: Pen, r: Rng, c: Point, size: number, k: number): void {
  const n = 15;
  const gap = r() * 6.28;
  for (const ring of [0, 1]) for (let q = 0; q < n; q++) {
    const a = ((q + ring * 0.5 + (r() - 0.5) * 0.7) / n) * 6.283;
    if (Math.cos(a - gap) > 0.9) continue;
    const long = size * between(r, 0.42, 1.06) * (1 - 0.3 * Math.cos(a - gap));
    p.petal(c, a, long, size * between(r, 0.07, 0.16), (t) => lit(mixed(RAYDARK, RAY, Math.min(1, t * 1.5)), k * (ring ? 1 : 0.8)), (r() - 0.5) * 0.9, 0.6, 0.4);
  }
  p.disc([c[0] + size * 0.05, c[1]], size * 0.25, (out, turn) => lit(mixed(DIMEYE, ROT, out * 0.8), k * (1 + 0.14 * Math.sin(turn * 5))), 0.8);
  p.disc([c[0] - size * 0.16, c[1] + size * 0.1], size * 0.15, (out) => lit(mixed(hex('#a68c4c'), ROT, out * 0.8), k)); // (a second eye)
}

/** A hollyhock's blossom as the Gardner yard had them: cups with other cups in them, fleshy, of no colour one would choose. */
function wrongBloom(p: Pen, r: Rng, c: Point, size: number, k: number): void {
  const [body, edge] = r() < 0.55 ? [SALLOW, DUNROSE] : [DUNROSE, SALLOW];
  const turn = r() * 6;
  p.disc([c[0] + 1.6, c[1] - 2.4], size * 1.02, () => DARK, 0.86);
  for (const [q, n, m] of [[1, 6, 0.86], [0.64, 5, 1.02], [0.34, 4, 0.9]] as const) for (let i = 0; i < n; i++) {
    const a = turn + q * 5 + ((i + (r() - 0.5) * 0.3) / n) * 6.283;
    p.petal(c, a, size * q * between(r, 0.84, 1.14), size * q * 0.52, (t, s) => lit(mixed(mixed(body, edge, t * t * 0.9), lit(edge, 0.5), Math.abs(((s * 3.4 + 9) % 1) - 0.5) < 0.12 ? 0.16 : 0), k * m * (0.62 + 0.46 * t)), (r() - 0.5) * 0.4, 0.68, 0.5);
  }
  p.disc(c, size * 0.15, (out) => lit(mixed(SPADIX, ROT, out), k));
}

/** A hollyhock's spire, wrung about at its head. */
function spire(p: Pen, r: Rng, dead: boolean): void {
  const line: Point[] = Array.from({ length: 41 }, (_, k) => {
    const t = k / 40;
    const w = Math.max(0, (t - 0.72) / 0.28);
    return [60 + Math.sin(t * 7) * 6 * t + (w > 0 ? 24 * Math.sin(w * 3.9) * w : 0), -2 + 500 * (t < 0.72 ? t * 1.14 : 0.821 + 0.15 * Math.sin(w * 2.5))] as const;
  });
  const body = dead ? HUSK[1] : mixed(CANESICK, SICK[1], 0.4);
  p.stroke(line, tapered(5.4, 1.9), (t, s) => lit(body, (s > 0 ? 0.78 : 1.08) * (0.94 + 0.1 * Math.sin(t * 120))));
  for (let k = 0; k < (dead ? 7 : 12); k++) { // leaves, great and lobed below
    const t = 0.03 + 0.05 * k;
    const { at, way } = along(line, t);
    const s = k % 2 ? 1 : -1;
    const size = between(r, 30, 46) * (1 - 0.5 * t);
    const turn = way + s * (dead ? between(r, 1.9, 2.7) : between(r, 1, 1.7));
    const end: Point = [at[0] + Math.sin(turn) * size * 0.4, at[1] + Math.cos(turn) * size * 0.4];
    p.stroke([at, end], () => 1.6, () => lit(body, 0.9));
    const paint = (dead ? husk : sick)(between(r, 0.66, 1), 0.05, 0.85);
    for (const q of [-1.2, 1.2, -0.6, 0.6, 0]) laid(p, end, turn + q, size * (dead ? 0.6 : 0.86), size * (dead ? 0.14 : 0.26), paint, (r() - 0.5) * 0.3, 0.6, 0.6);
  }
  const many = dead ? 17 : 15;
  for (let k = 0; k < many; k++) {
    const t = 0.34 + 0.62 * (k / many);
    const { at, way } = along(line, t);
    const s = k % 2 ? 1 : -1;
    const size = (dead ? 11 : between(r, 19, 29)) * (1.05 - 0.55 * ((t - 0.34) / 0.62));
    const c: Point = [Math.min(127 - size * 0.8, Math.max(size * 0.8, at[0] + s * size * 0.8)), Math.min(510 - size, at[1] + 4)];
    if (dead) { // a cup of paper
      p.stroke([at, c], () => 1.2, () => HUSK[1]);
      for (const q of [-0.9, -0.4, 0.1, 0.6]) p.petal(c, way * 0.3 + s * 0.3 + q, size * between(r, 0.9, 1.4), size * 0.26, husk(between(r, 0.8, 1.12), 0.3, 1), 0, 0.5, 0.7);
    } else wrongBloom(p, r, c, size, between(r, 0.84, 1.06));
  }
}

const SIZES = {
  matA: [256, 256], matB: [256, 256], paleA: [256, 256], paleB: [256, 256], huskA: [256, 256], huskB: [256, 256], ash: [256, 256], mould: [256, 256], tuft: [256, 256], tufthusk: [256, 256],
  rod: [256, 256], rodsick: [256, 256], rodhusk: [256, 256], sedge: [256, 256], bramble: [256, 256], brambleside: [256, 256], aster: [256, 256], dockside: [256, 256],
  hoodskin: [128, 256], hoodslit: [64, 256], cushion: [256, 128], hoodside: [256, 128], threeleaf: [128, 128], wrongdaisy: [128, 128], wrongbloom: [128, 128], burrs: [128, 128],
  dock: [128, 256], dockstalk: [128, 256], cabbage: [128, 256],
  cane: [128, 512], canesick: [128, 512], canehusk: [128, 512], spire: [128, 512], spirehusk: [128, 512], bittersweet: [256, 512], grape: [256, 512],
} as const;
const SHEET = layOut(SIZES);

function paint(b: Brush): void {
  const r = createRng(18820);
  b.wither = mixed(ROT, OCHRE[1], 0.3);
  for (const [name, state, sweep] of [['matA', 'rank', true], ['matB', 'rank', false], ['paleA', 'sick', true], ['paleB', 'sick', false], ['huskA', 'husk', true], ['huskB', 'husk', false]] as const) grass(b.pen(name), r, state, sweep);
  bunch(b.pen('tuft'), r, 'sick');
  bunch(b.pen('tufthusk'), r, 'husk');
  { // what had been twigs, and lies as it fell in "a fine grey dust or ash which no wind seemed ever to blow about"
    // (2027-01-02: the dust is the ground's own, a photograph of it, data/groundScans.ts `wither` and `ash`. Painted here as sheets that lay over it, it was a pavement of pale flagstones, however their edges were
    // thinned: what is drawn from a sheet is there or is not, and dust has no edge. So only what lies in the dust is painted, thick enough to be seen from a man's height.)
    const p = b.pen('ash');
    const wood = (way: number): Paint => (u, side) => lit(mixed(CINDER, ASH, 0.35 + 0.4 * u), (side * Math.cos(way) > 0 ? 1.14 : 0.5) * between(r, 0.86, 1.1)); // (grey through and through, its far side lit, its near one black with its own shade)
    const stick = (at: Point, way: number, long: number, thick: number, forks: number): void => {
      const line = bow(at, [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long], (r() - 0.5) * 0.3, 8);
      p.stroke(line.map(([x, y]) => [x + 1.6, y - 2.2] as Point), tapered(thick * 1.15, thick * 0.5), () => lit(CINDER, 0.34)); // (what it throws on the dust beside it)
      p.stroke(line, tapered(thick, thick * 0.42), wood(way));
      for (let k = 0; k < forks; k++) {
        const { at: from, way: on } = along(line, between(r, 0.25, 0.8));
        stick(from, on + (k % 2 ? 1 : -1) * between(r, 0.5, 1), long * between(r, 0.28, 0.46), thick * 0.62, 0);
      }
    };
    for (const [x, y, way, long, thick, forks] of [[60, 52, 0.5, 120, 4.6, 3], [196, 78, -0.9, 92, 4, 2], [148, 206, 2.2, 78, 3.8, 2], [52, 190, 1.9, 54, 3.4, 1], [214, 196, 3.5, 46, 3.2, 1]] as const) stick([x, y], way, long, thick, forks);
    for (let k = 0; k < 26; k++) { // and leaves that fell with them, each curled up on itself
      const at: Point = [between(r, 22, 234), between(r, 22, 234)];
      const way = r() * 6.283;
      const size = between(r, 8, 15);
      p.petal([at[0] + 1.5, at[1] - 2], way, size, size * 0.46, () => lit(CINDER, 0.36), 0.3);
      p.petal(at, way, size, size * 0.4, (u, side) => lit(mixed(CINDER, ASH, r() * 0.7), side > 0 ? 1.1 : 0.62 + 0.2 * u), 0.3);
    }
  }
  { // "the dank moss and mattings of infinite years of decay"
    const p = b.pen('mould');
    for (let k = 0; k < 210; k++) {
      const [a, d] = [r() * 6.283, Math.sqrt(r()) * 92];
      laid(p, [128 + Math.sin(a) * d, 128 + Math.cos(a) * d], r() * 6.283, between(r, 20, 34), between(r, 5, 8.5), leafOf([ROT, mixed(ROT, RUST[1], 0.5), mixed(RUST[1], HUSK[1], 0.5)], 6)(between(r, 0.6, 1.05), 0.1, 0.9), (r() - 0.5) * 0.4);
    }
    for (let k = 0; k < 15; k++) { // the moss, in cushions over it
      const [a, d] = [r() * 6.283, Math.sqrt(r()) * 84];
      const [c, size] = [[128 + Math.sin(a) * d, 128 + Math.cos(a) * d] as Point, between(r, 15, 34)];
      p.disc([c[0] + 2, c[1] - 3], size * 1.02, () => DARK, 0.9);
      for (let i = 0; i < size * 9; i++) {
        const [q, e] = [r() * 6.283, Math.sqrt(r())];
        const at: Point = [c[0] + Math.sin(q) * e * size, c[1] + Math.cos(q) * e * size * 0.9];
        p.petal(at, q + (r() - 0.5) * 2, between(r, 4, 8), 1.5, (t) => lit(mixed(MOSS, MOSSTIP, t * 0.9), between(r, 0.7, 1.1) * (1.1 - 0.4 * e * (Math.cos(q) < 0 ? 1 : 0.3))));
      }
    }
    for (let k = 0; k < 13; k++) { // pale cups on what rots
      const c: Point = [between(r, 60, 200), between(r, 60, 200)];
      p.disc([c[0] + 1, c[1] - 1.5], 5, () => DARK);
      p.disc(c, between(r, 3, 5), (out) => lit(mixed(ROT, SALLOW, out), 0.95));
    }
  }
  { // the same from beside it
    const p = b.pen('cushion');
    for (let k = 0; k < 560; k++) {
      const x = between(r, 8, 248);
      const top = 52 * Math.sqrt(Math.max(0, 1 - ((x - 128) / 126) ** 2)) * (0.8 + 0.3 * Math.sin(x * 0.09));
      p.petal([x, top * r()], (r() - 0.5) * 1.4, between(r, 7, 13), 1.7, (t) => lit(mixed(MOSS, MOSSTIP, t), between(r, 0.66, 1.1)));
    }
    for (let k = 0; k < 42; k++) { // its spore stalks
      const x = between(r, 22, 234);
      const end: Point = [x + (r() - 0.5) * 16, between(r, 66, 116)];
      p.stroke(bow([x, 30], end, (r() - 0.5) * 0.3, 5), () => 0.8, () => lit(RUST[1], 0.95));
      p.petal(end, (r() - 0.5) * 2.6, 9, 2.4, () => lit(OCHRE[2], between(r, 0.72, 1)));
    }
  }
  rods(b.pen('rod'), r, 'rank');
  rods(b.pen('rodsick'), r, 'sick');
  rods(b.pen('rodhusk'), r, 'husk');
  { // the river's sedge: a fountain over its own dead
    const p = b.pen('sedge');
    for (const [many, tone, low, high] of [[54, HUSK, 0.16, 0.44], [120, SEDGE, 0.4, 0.94]] as const) for (let k = 0; k < many; k++) {
      const side = (r() * 2 - 1);
      const reach = side * between(r, 50, 118);
      const line = lodged(0, Math.abs(reach), p.h * between(r, low, high) * (1 - 0.35 * Math.abs(side)), tone === HUSK ? 1 : between(r, 0.1, 0.9)).map(([x, y]) => [128 + side * 16 + Math.sign(side) * x, y] as const);
      p.stroke(line, (t) => 2.5 * (1 - t) ** 0.5 + 0.3, leafOf(tone, 0)((0.62 + 0.5 * (k / many)) * (tone === HUSK ? 0.8 : 1), 0, between(r, 0.6, 1)));
    }
    for (let k = 0; k < 15; k++) {
      const top: Point = [128 + (k - 7) * 12 + (r() - 0.5) * 12, between(r, 170, 248)];
      const line = bow([128 + (k - 7) * 2, 0], top, (7 - k) * 0.012, 10);
      p.stroke(line, tapered(1.5, 1), () => lit(SEDGE[1], 1.05));
      for (const t of [0.84, 0.92, 1]) p.petal(along(line, t - 0.07).at, along(line, t).way + (r() - 0.5) * 0.7, between(r, 15, 22), 3.3, (q, s) => lit(mixed(ROT, RUST[2], q * 0.7), s > 0 ? 0.86 : 1.2));
    }
  }
  cane(b.pen('cane'), r, 'rank');
  cane(b.pen('canesick'), r, 'sick');
  cane(b.pen('canehusk'), r, 'husk');
  three(b.pen('threeleaf'), r, [64, 4], 0, 70, rust(1, 0.15, 0.95));
  { // a thicket's own dark, and the leaves before it
    const p = b.pen('bramble');
    filled(p, (t, s) => lit(hex('#1d1a14'), 0.9 + 0.3 * Math.sin(t * 23 + s * 6)));
    for (let k = 0; k < 20; k++) p.stroke(bow([between(r, -20, 276), -10], [between(r, -20, 276), 270], (r() - 0.5) * 0.9, 12), () => between(r, 1.6, 3), () => lit(CANE, between(r, 0.6, 1)));
    for (let k = 0; k < 130; k++) {
      const own = r();
      three(p, r, [between(r, -6, 262), between(r, -8, 250)], (r() - 0.5) * 3, between(r, 18, 30), (own < 0.52 ? rank : own < 0.84 ? rust : ochre)(between(r, 0.5, 0.74) + 0.42 * (k / 130), 0.05, 0.9));
    }
    const q = b.pen('brambleside');
    for (let k = 0; k < 26; k++) { // from beside it: canes over and down to the ground
      const s = r() < 0.5 ? -1 : 1;
      const [out, high] = [between(r, 30, 118), between(r, 110, 236)];
      const line: Point[] = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [128 + s * (between(r, 0, 2) + out * t ** 1.3), high * Math.sin(Math.PI * Math.min(0.94, t * 0.94)) - 2] as const; });
      q.stroke(line, tapered(2.4, 1), (_, e) => lit(CANE, (e > 0 ? 0.7 : 1) * (0.7 + 0.4 * (k / 26))));
      for (let i = 0; i < 13; i++) {
        const { at, way } = along(line, 0.08 + 0.9 * (i / 13));
        const own = r();
        three(q, r, at, way + (i % 2 ? 1 : -1) * between(r, 0.6, 1.3), between(r, 15, 24), (own < 0.5 ? rank : own < 0.84 ? rust : ochre)(between(r, 0.6, 0.8) + 0.3 * (k / 26), 0.05, 0.95));
      }
    }
  }
  { // "The asters and goldenrod bloomed grey and distorted"
    const p = b.pen('aster');
    const heads: Point[] = [];
    for (let k = 0; k < 11; k++) {
      const top: Point = [128 + (k - 5) * 19 + (r() - 0.5) * 22, between(r, 120, 226)];
      const line = bow([128 + (k - 5) * 6, -2], top, (5 - k) * 0.02, 12).map(([x, y], i) => [x + Math.sin(i * 1.3 + k) * 5 * (i / 12), y] as const);
      p.stroke(line, tapered(2.4, 1), () => lit(mixed(CANESICK, SICK[0], 0.3), 0.9));
      for (let i = 0; i < 12; i++) {
        const { at, way } = along(line, 0.06 + 0.84 * (i / 12));
        p.petal(at, way + (i % 2 ? 1 : -1) * between(r, 0.5, 1.5), between(r, 18, 34), 4, sick(between(r, 0.7, 1), 0, 0.8), (r() - 0.5) * 0.9, 0.4, 0.3);
      }
      heads.push(top);
      for (let i = 0; i < 2; i++) {
        const { at } = along(line, 0.6 + 0.2 * i);
        const end: Point = [Math.min(240, Math.max(16, at[0] + (i % 2 ? 1 : -1) * between(r, 16, 34))), at[1] + between(r, 14, 32)];
        p.stroke(bow(at, end, 0.2, 5), () => 0.9, () => lit(CANESICK, 0.9));
        heads.push(end);
      }
    }
    for (const h of heads) wrongDaisy(p, r, h, between(r, 11, 19), between(r, 0.8, 1.04));
  }
  wrongDaisy(b.pen('wrongdaisy'), r, [64, 64], 60, 1);
  wrongBloom(b.pen('wrongbloom'), r, [64, 64], 56, 1);
  dockLeaf(b.pen('dock'), (t, s) => mixed(rank(1.12, 0.1, 0.9)(t, s), OCHRE[1], t > 0.84 ? (t - 0.84) * 4 : 0), [[96, 130, 8], [88, 142, 5], [34, 176, 9], [70, 206, 5], [110, 96, 7], [26, 100, 4]]);
  { // burdock's stalk when it has done with flowering
    const p = b.pen('dockstalk');
    const line = bow([62, -2], [68, 240], 0.05, 16);
    for (let i = 0; i < 9; i++) {
      const { at, way } = along(line, 0.24 + 0.72 * (i / 9));
      const s = i % 2 ? 1 : -1;
      const twig = bow(at, [at[0] + s * between(r, 22, 42), at[1] + between(r, 16, 36)], s * -0.2, 6);
      p.stroke(twig, () => 1.5, () => hex('#6c5540'));
      laid(p, at, way + s * 1.5, between(r, 24, 36), 8, rust(between(r, 0.7, 1), 0.1, 0.8));
      for (const t of [0.5, 1]) burr(p, r, along(twig, t).at, between(r, 8, 11.5), between(r, 0.8, 1.1));
    }
    p.stroke(line, tapered(4.2, 1.6), (_, s) => lit(hex('#78604a'), s > 0 ? 0.74 : 1.08));
    burr(p, r, [68, 240], 12, 1);
    const q = b.pen('burrs');
    for (const [x, y] of [[40, 44], [86, 54], [62, 88]] as const) {
      q.stroke(bow([64, 0], [x, y], 0.1, 5), () => 2, () => hex('#6c5540'));
      burr(q, r, [x, y], 24, 1);
    }
    const d = b.pen('dockside');
    for (let k = 0; k < 22; k++) {
      const a = ((k * 0.618) % 1) * 2.9 - 1.45;
      laid(d, [128 + a * 14, between(r, 0, 22)], a, between(r, 74, 120) * (1 - 0.1 * Math.abs(a)), between(r, 22, 32), (k % 5 === 0 ? ochre : rank)(between(r, 0.66, 0.9) + 0.2 * (k / 22), 0.05, 0.95), a * 0.3, 0.5, 0.35);
    }
    for (const x of [-26, 4, 34]) {
      const stalk = bow([128 + x * 0.4, 0], [128 + x * 1.7, between(r, 170, 236)], x * -0.001, 10);
      d.stroke(stalk, tapered(3, 1.4), (_, s) => lit(hex('#78604a'), s > 0 ? 0.74 : 1.08));
      for (let i = 0; i < 8; i++) {
        const { at } = along(stalk, 0.44 + 0.56 * (i / 7));
        const c: Point = [at[0] + (i % 2 ? 1 : -1) * between(r, 8, 24), at[1] + between(r, 0, 12)];
        d.stroke([at, c], () => 1.2, () => hex('#6c5540'));
        burr(d, r, c, between(r, 7, 10), between(r, 0.8, 1.1));
      }
    }
  }
  { // the hood's skin, streaked as a liver is, and its slit with what is in there
    const skin = b.pen('hoodskin');
    filled(skin, (t, s) => {
      const y = t * 3 - 1;
      const streak = Math.sin(s * 15 + y * 5) + 0.9 * Math.sin(s * 8 - y * 11 + 2) + 0.7 * Math.sin(y * 31 + s * 5);
      return lit(mixed(mixed(MAROON, LIVER, 0.3 + 0.5 * y), mixed(CABBAGE[1], OCHRE[2], 0.4 + 0.3 * y), Math.min(1, Math.max(0, streak * 0.5 + 0.2))), 1.02 + 0.1 * Math.sin(s * 40));
    });
    const p = b.pen('hoodslit');
    const line: Point[] = bow([30, 8], [36, 250], 0.06, 14);
    p.stroke(line, (t) => 25 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.8 + 1, (_, s) => lit(OCHRE[2], 0.96 - 0.14 * s));
    p.stroke(line, (t) => 18 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.9, () => lit(MAROON, 0.26));
    for (let k = 0; k < 40; k++) p.disc([32 + Math.sin(k * 2.4) * 10 * Math.sqrt(k / 40), 82 + Math.cos(k * 2.4) * 24 * Math.sqrt(k / 40)], 3.4, (out) => lit(mixed(SPADIX, OCHRE[0], out * 0.9), 1.08));
  }
  { // its leaf: a paddle on a fat pale rib
    const p = b.pen('cabbage');
    p.stroke(bow([62, 0], [68, 252], 0.05, 20), (t) => (t < 0.1 ? 6 : 56 * Math.min(1, ((t - 0.07) * 3) ** 0.7) * (1 - t) ** 0.46 * 1.05 * (1 + 0.035 * Math.sin(t * 30)) + 1), (t, s) => {
      const a = Math.abs(s);
      const rib = a < 0.1 * (1 - t) + 0.03;
      const vein = Math.abs(((t * 6.4 - a * 0.85 - a * a * 0.5 + 9) % 1) - 0.5) < 0.08;
      return lit(rib ? SALLOW : mixed(cabbage(1, 0.1, 0.95)(t, 0.5), OCHRE[1], Math.max(0, a - 0.72) * 2.2 + (t > 0.88 ? 0.5 : 0)), (rib ? 0.86 : vein ? 1.24 : 1) * (s > 0 ? 1.05 : 0.84));
    }, 1, { bites: [[106, 150, 9], [22, 120, 7], [30, 108, 5], [84, 226, 6]] });
    const q = b.pen('hoodside');
    for (let k = 0; k < 9; k++) {
      const a = ((k * 0.618) % 1) * 2.6 - 1.3;
      laid(q, [128 + a * 30, 0], a, between(r, 80, 116), between(r, 15, 22), cabbage(between(r, 0.7, 1.05), 0.1, 0.95), a * 0.3, 0.5, 0.35);
    }
    for (const [x, high, s] of [[62, 74, -1], [112, 104, 1], [168, 84, 1], [206, 62, -1]] as const) hood(q, r, x, -2, high, high * 0.2, s, between(r, 0.96, 1.12));
  }
  spire(b.pen('spire'), r, false);
  spire(b.pen('spirehusk'), r, true);
  { // bittersweet: ropes wound on each other, and what it is called for
    const p = b.pen('bittersweet');
    for (let k = 0; k < 7; k++) {
      const [x, w, n] = [64 + k * 21, between(r, 12, 34), between(r, 5, 9)];
      const line: Point[] = Array.from({ length: 30 }, (_, i) => [x + Math.sin((i / 30) * n + k * 2) * w * (1 - 0.3 * (i / 30)), -4 + (i / 29) * between(r, 496, 512) * (k % 3 === 2 ? 0.8 : 1)] as const);
      p.stroke(line, tapered(5.5 - 0.4 * k, 1.5), (t, s) => lit(WOOD, (s > 0 ? 0.68 : 1.12) * (0.9 + 0.16 * Math.sin(t * 150 + s * 3))));
      for (let i = 0; i < 24; i++) {
        const { at, way } = along(line, 0.06 + 0.93 * (i / 24));
        const s = i % 2 ? 1 : -1;
        const own = r();
        if (own < 0.6) laid(p, at, way + s * between(r, 0.8, 2.2), between(r, 26, 42), between(r, 11, 16), (own < 0.5 ? ochre : rank)(between(r, 0.84, 1.34), 0.1, 0.95), 0, 0.5, 0.45);
        else if (own < 0.84) for (let q = 0; q < 4; q++) { // the yellow husk thrown open, the red within
          const c: Point = [at[0] + s * between(r, 6, 24), at[1] + between(r, -10, 16)];
          p.stroke([at, c], () => 0.8, () => WOOD);
          for (const a of [0.5, 2.6, 4.7]) p.petal(c, a + r() * 0.5, 8, 3.2, () => lit(mixed(BERRYHUSK, PALEGOLD, 0.4), between(r, 0.9, 1.2)), 0, 0.5, 0.6);
          p.disc(c, 3.7, (out) => lit(mixed(hex('#d98a5c'), BERRY, Math.min(1, out * 1.6)), 1));
        }
      }
    }
  }
  { // wild grape, as it hangs from the boughs. (Its foot is where it is tied: the top of the cell.)
    const p = b.pen('grape');
    for (let k = 0; k < 6; k++) {
      const x = 52 + k * 31;
      const line: Point[] = Array.from({ length: 24 }, (_, i) => [x + Math.sin(i * 0.4 + k * 2.1) * 13, 512 - (i / 23) * 504 * between(r, 0.98, 1) * (k % 2 ? 1 : 0.76)] as const);
      p.stroke(line, tapered(4.2, 1.2), (t, s) => lit(WOOD, (s > 0 ? 0.68 : 1.1) * (0.92 + 0.14 * Math.sin(t * 130))));
      for (let i = 0; i < 13; i++) {
        const { at } = along(line, 0.05 + 0.95 * (i / 13));
        const s = i % 2 ? 1 : -1;
        const own = r();
        const size = between(r, 20, 31);
        const turn = Math.PI + s * between(r, 0.2, 1);
        const c: Point = [at[0] + s * between(r, 6, 20), at[1]];
        const leaf = (own < 0.34 ? rank : own < 0.74 ? rust : ochre)(between(r, 0.66, 1.02), 0.1, 0.95);
        for (const q of [-1.3, 1.3, -0.62, 0.62, 0]) laid(p, c, turn + q, size * (q ? 0.84 : 1), size * 0.36, leaf, 0, 0.5, 0.6);
      }
      for (let i = 0; i < 3; i++) {
        const { at } = along(line, 0.3 + 0.3 * i);
        for (let q = 0; q < 17; q++) {
          const c: Point = [at[0] + (r() - 0.5) * 20 * (1 - q / 20), at[1] - 6 - q * 2.1];
          p.disc(c, 3.9, (out, turn) => lit(mixed(hex('#787770'), hex('#26262a'), out * 0.8 + 0.2 * Math.max(0, -Math.cos(turn))), 1.05));
        }
      }
    }
  }
  b.mottle();
}

const STILL: Make = { flex: 0, flutter: 0 };

/** Grass that lies all one way, in heaps and hollows. */
const mat = (front: string, sweep: string, over: number, o: Make = {}, foot = 0.44, wide = 1): Form => ({
  variants: [4, 3, 2], bows: true, uneven: 0.12,
  make(b, level, r) {
    const half = [0.84, 1.3, 2.9][level]! * wide;
    const n = [2, 2, 1][level]!;
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * 0.5;
      b.card(v((r() - 0.5) * 0.3, -0.05, z), (r() - 0.5) * 0.5, between(r, 0.8, 1.05), over * between(r, 0.7, 1.25), half * between(r, 0.86, 1.1), front, level === 2 ? 1 : 2, { light: [foot, 1.05], flutter: level === 0 ? 0.1 : 0, ...o });
      b.card(v(z * 0.9, -0.05, -0.1), 0.2 * (r() - 0.5), between(r, 0.82, 1.06), over * 0.3, half * between(r, 0.86, 1.1), sweep, level === 2 ? 1 : 2, { light: [foot, 1.05], flutter: level === 0 ? 0.1 : 0, ...o }, -Math.PI / 2 + (r() - 0.5) * 0.5);
    }
  },
});

/** What lies in the dust: brittle twigs, and leaves as grey as it is. (Its one unit is as broad as the others' are, so that it lies on a slope as they do. From far off none of it is seen, and the dust is the ground's.) */
const ash: Form = {
  variants: [4, 3, 2], uneven: 0.03,
  make(b, level, r) {
    const n = level === 0 ? 3 : 1;
    for (let k = 0; k < n; k++) {
      const [a, out] = [r() * 6.283, k ? between(r, 0.7, 1.5) : 0];
      b.face(v(Math.sin(a) * out, between(r, 0.05, 0.16), Math.cos(a) * out), v((r() - 0.5) * 0.05, 1, (r() - 0.5) * 0.05), between(r, 1.9, 2.5) * (level === 2 ? 1.5 : 1), 'ash', { flex: 0, light: [0.98, 0.98], normal: UP }, r() * 6);
    }
  },
};

const mould: Form = {
  variants: [4, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const w = [2.6, 4.4, 12][level]!;
    b.face(v(0, 0.24, 0), v(((r() - 0.5) * 0.3) / w, 1, ((r() - 0.5) * 0.3) / w), w, 'mould', { flex: 0, light: [0.94, 0.94] }, r() * 6);
    for (let k = 0; k < [3, 1, 1][level]!; k++) b.card(plus(v(0, -0.1, 0), bearing(k * 2.2 + r()), w * 0.3), r() * 3, between(r, 0.7, 1.1), 0.1, [1.05, 1.9, 5][level]!, 'cushion', 1, { flex: 0.2, light: [0.66, 1.06] });
  },
};

/** Canes over each other: up, across, and into the ground again. */
const canes = (cell: string, still: boolean, many: readonly [number, number, number] = [10, 6, 4]): Form => ({
  variants: [4, 3, 2], casts: true, uneven: 0.08, bows: still,
  make(b, level, r) {
    const n = many[level]!;
    for (let k = 0; k < n; k++) {
      const yaw = still ? (r() - 0.5) * 2.2 : ((k + r() * 0.8) / n) * 6.283;
      const foot = plus(v(0, -0.03, 0), bearing(yaw + 2.2 + r() * 1.8), between(r, 0.1, 0.5));
      const line = stemLine(yaw, between(r, 0.5, 1.02), between(r, 0.8, 1.7), between(r, 0.55, 1.05), [7, 5, 3][level]!, foot);
      const phase = r();
      const o: Make = { light: [0.52, 1.05], ...(still ? STILL : { bough: [0, 0.1] as const, phase, flutter: 0.05 }) };
      b.strip(line, () => [0.13, 0.17, 0.3][level]!, bearing(yaw + Math.PI / 2), cell, o);
      if (level === 0) b.strip(line, () => 0.1, unit(v(0, 1, 0)), cell, { ...o, light: [0.46, 0.92] });
    }
  },
});

/** A thicket higher than a man: a round of its own dark leaves, and canes thrown out of it on every side. */
const HEAP: Outline = (t) => [0.52 * (1 - t ** 2.2) ** 0.6 * (t < 0.12 ? 0.9 + 0.8 * t : 1), 0.74 * t ** 0.82 - 0.05];
const thicket: Form = {
  variants: [3, 2, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.74, ['brambleside'], 1.02, { flex: 0.3 });
      return;
    }
    round(b, r, { line: HEAP, staves: level === 0 ? 8 : 6, steps: level === 0 ? 4 : 3, cell: 'bramble', sprays: { cell: 'threeleaf', many: level === 0 ? 52 : 16, size: level === 0 ? 0.17 : 0.26 } });
    const n = level === 0 ? 12 : 6;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.4 + r();
      const at = plus(v(0, between(r, 0.3, 0.55), 0), bearing(yaw), between(r, 0.1, 0.3));
      const line = stemLine(yaw, between(r, 0.3, 0.52), between(r, 0.5, 0.85), between(r, 0.7, 1.5), level === 0 ? 7 : 4, at);
      const o: Make = { light: [0.74, 1.06], bough: [0, 0.12], phase: r(), flutter: 0.05 };
      b.strip(line, () => (level === 0 ? 0.08 : 0.11), bearing(yaw + Math.PI / 2), 'cane', o);
    }
  },
};

const sheaf = (cell: string, half: number, still = false, one?: string): Form => ({
  variants: [4, 3, 2], bows: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    const o: Make = still ? STILL : { bough: [0, 0.08], phase: r(), flutter: 0.06 };
    if (level === 2) {
      b.card(v(0, -0.04, 0), 0, 1.02, 0.24, half * 2.5, cell, 1, { light: [0.5, 1.06], ...(still ? STILL : {}) });
      b.card(v(0, -0.04, 0), 0, 0.96, 0.24, half * 2.3, cell, 1, { light: [0.5, 1.06], ...(still ? STILL : {}) }, Math.PI / 2);
      return;
    }
    const n = level === 0 ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.5) / n) * 6.283;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.07), still ? (r() - 0.5) * 0.8 : yaw, between(r, 0.74, 1.03), between(r, 0.16, 0.38) * (still ? 1.9 : 1), half * (level === 0 ? 1 : 1.3), cell, level === 0 ? 3 : 2, { light: [0.44, 1.06], ...o }, still ? yaw : (r() - 0.5) * 0.7);
    }
    if (one && level === 0) for (let k = 0; k < 6; k++) {
      const yaw = k * 2.4 + r();
      const out = between(r, 0.08, 0.42);
      b.face(plus(v(0, between(r, 0.66, 0.96) - out * 0.3, 0), bearing(yaw), out), plus(UP, bearing(yaw), between(r, 0.3, 1.5)), between(r, 0.06, 0.1), one, { light: [0.95, 1.05], bough: [0.08, 0.08], phase: r() }, r() * 3);
    }
  },
});

/** Burdock: leaves that lie out over everything, and the stalks with their burrs. */
const burdock: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.95, ['dockside'], 1);
      return;
    }
    const n = level === 0 ? 9 : 6;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.4 + r() * 0.6;
      const ring = (k + 0.5) / n;
      const long = between(r, 0.6, 0.86);
      const line = stemLine(yaw, (0.62 - 0.42 * ring) * between(r, 0.86, 1.1), long * (0.6 + 0.5 * ring), 0.35 + 0.6 * ring, level === 0 ? 5 : 3, v(0, -0.02, 0));
      b.strip(line, () => 0.25 * long * 1.2, bearing(yaw + Math.PI / 2 + (r() - 0.5) * 0.4), 'dock', { light: [0.52, 1.06], flex: 0.5, flutter: 0.08, phase: r(), bough: [0, 0.08] });
    }
    for (let k = 0; k < (level === 0 ? 3 : 2); k++) {
      const o: Make = { light: [0.6, 1.08], flex: 0.7, phase: r() };
      const [yaw, high] = [r() * 6, k ? between(r, 0.66, 0.9) : 1.02];
      for (const turn of level === 0 ? [0, 1.57] : [0]) b.card(plus(v(0, 0, 0), bearing(k * 2.1), 0.1), yaw, high, 0.14 + 0.1 * k, 0.25, 'dockstalk', 2, o, turn);
    }
  },
};

/** The skunk-cabbages "by the woods across the road": hoods that push out of the leaf-mould, and leaves no such plant has in October. */
const hoods: Form = {
  variants: [4, 3, 2], stiff: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 1.5, ['hoodside'], 1.02, { flex: 0.2 });
      return;
    }
    const n = level === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.3 + r();
      const at = plus(v(0, -0.04, 0), bearing(yaw), k ? between(r, 0.34, 0.6) : 0.05);
      const high = k ? between(r, 0.5, 0.78) : between(r, 0.84, 1.02);
      const turn = r() * 3;
      const line = [0, 0.2, 0.42, 0.66, 0.86, 1].map((t) => plus(plus(at, UP, high * (t - 0.34 * Math.max(0, t - 0.66))), bearing(turn), high * (0.16 * t * t + 1.3 * Math.max(0, t - 0.66) ** 1.5)));
      const fat = (t: number): number => high * (t < 0.36 ? 0.15 + 0.055 * Math.sin((t / 0.36) * 1.57) : 0.205 * (1 - (t - 0.36) / 0.64) ** 0.72 + 0.004);
      b.tube(line, fat, level === 0 ? 6 : 4, 'hoodskin', { light: [0.62, 1.1], flex: 0.1 });
      if (level === 0) b.strip([0.1, 0.34, 0.6, 0.78].map((t) => { // (on the side it hangs over to)
        const [p0, p1] = [line[Math.floor(t * 5)]!, line[Math.ceil(t * 5)]!];
        const q = t * 5 - Math.floor(t * 5);
        return plus(plus(p0, plus(p1, p0, -1), q), bearing(turn), fat(t) * 1.03);
      }), () => high * 0.07, bearing(turn + Math.PI / 2), 'hoodslit', { light: [0.94, 1.06], flex: 0.1, normal: unit(plus(UP, bearing(turn), 1)) });
    }
    for (let k = 0; k < (level === 0 ? 7 : 4); k++) {
      const yaw = k * 2.4 + r() * 0.8 + 0.6;
      const long = between(r, 0.8, 1.25);
      const line = stemLine(yaw, between(r, 0.42, 0.86), long * between(r, 0.5, 0.85), between(r, 0.3, 0.8), level === 0 ? 4 : 2, plus(v(0, -0.02, 0), bearing(yaw), 0.1));
      b.strip(line, () => long * 0.26, bearing(yaw + Math.PI / 2 + (r() - 0.5) * 0.5), 'cabbage', { light: [0.5, 1.05], flex: 0.4, flutter: 0.07, phase: r() });
    }
  },
};

const tussock: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 1.1, ['sedge'], 1);
      return;
    }
    const n = level === 0 ? 5 : 3;
    for (let k = 0; k < n; k++) b.card(v(0, -0.06, 0), (k / n) * 6.283 + r() * 0.5, between(r, 0.84, 1.04), between(r, 0.06, 0.26), 0.66, 'sedge', 2, { light: [0.48, 1.06], flutter: 0.1, bough: [0, 0.06], phase: r() }, (r() - 0.5) * 0.4);
  },
};

/** A bunch of dead grass by itself, as it stands in poor ground with bare earth about it. */
const tuft = (cell: string): Form => ({
  variants: [5, 3, 2], bows: true, casts: true, uneven: 0.1,
  make(b, level, r, n) {
    if (level === 2) {
      crossed(b, r, 2, 0.8, [cell], 1, { light: [0.4, 1.06] });
      return;
    }
    const own = [1, 0.8, 1.14, 0.9, 1.04][n]!;
    const cards = level === 0 ? 5 : 3;
    for (let k = 0; k < cards; k++) {
      const yaw = (k / cards) * 6.283 + r() * 0.7;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.05), yaw, between(r, 0.8, 1.06) * own * (k % 2 ? 0.8 : 1), between(r, 0.14, 0.44), (level === 0 ? 0.64 : 0.74) * own, cell, level === 0 ? 3 : 2, { light: [0.4, 1.1], flutter: level === 0 ? 0.1 : 0, phase: r() }, (r() - 0.5) * 0.5);
    }
  },
});

/** One of the yard's hollyhocks, or what is left of one. */
const tower = (cell: string, still: boolean, one?: string): Form => ({
  variants: [3, 3, 2], casts: true, uneven: 0.08, bows: still,
  make(b, level, r) {
    const n = [3, 2, 2][level]!;
    for (let k = 0; k < n; k++) {
      const yaw = still ? (r() - 0.5) * 0.9 : k * 2.3 + r();
      const high = k ? between(r, 0.62, 0.86) : between(r, 0.94, 1.04);
      const at = plus(v(0, -0.02, 0), bearing(k * 2.3), k ? between(r, 0.1, 0.2) : 0);
      const o: Make = still ? { ...STILL, light: [0.62, 1.06] } : { light: [0.56, 1.08], bough: [0, 0.05], phase: r(), flex: 0.7 };
      const turns = level === 2 ? [0] : [0, 1.57];
      for (const turn of turns) b.card(at, yaw, high, (still ? 0.3 : 0.1) * between(r, 0.6, 1.4), high * (level === 2 ? 0.19 : 0.13), cell, level === 0 ? 4 : 2, o, turn + (level === 2 ? k * 1.5 : 0));
      if (one && level === 0) for (let q = 0; q < 4; q++) {
        const w = q * 2.4 + r();
        b.face(plus(plus(at, UP, high * between(r, 0.42, 0.86)), bearing(w), 0.045), plus(bearing(w), UP, between(r, 0, 0.5)), between(r, 0.036, 0.052), one, { light: [0.96, 1.06], bough: [0.03, 0.03], phase: r() }, r() * 6);
      }
    }
  },
});

const bittersweet: Form = {
  variants: [1, 1, 1], casts: true, uneven: 0.1,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'bittersweet', half: [0.42, 0.34], sprays: 3, out: 0.28, part: { u: [0.3, 0.66], v: [0.3, 0.46] } }),
};

const grapevine: Form = {
  variants: [3, 3, 3], casts: true,
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.2, 1.75]) b.strip([0, 0.3, 0.62, 1].map((t) => v(0, -1 + t, 0)), () => 0.2, bearing(turn + r() * 0.3), 'grape', { normal: unit(v(0.2, 1, 0.3)), light: [1, 0.72], bough: [0.45, 0], phase, flutter: 0.08, flex: 0.8 });
  },
};

export const ARKHAM_FORMS: Family = {
  region: 'arkham',
  sheet: SHEET,
  paint,
  tones: [[0.94, 0.96, 0.9], [1.08, 1.02, 0.94]],
  forms: {
    matgrass: mat('matB', 'matA', 0.62, {}, 0.52, 1.2), palegrass: mat('paleB', 'paleA', 0.74, {}, 0.64, 1.35), huskgrass: mat('huskB', 'huskA', 0.8, STILL, 0.62, 1.15), ash, mould,
    brier: canes('cane', false), swollenbrier: canes('canesick', false, [7, 5, 4]), huskbrier: canes('canehusk', true), thicket,
    goldenrod: sheaf('rod', 0.5), crookrod: sheaf('rodsick', 0.5), huskrod: sheaf('rodhusk', 0.5, true), greyaster: sheaf('aster', 0.48, false, 'wrongdaisy'),
    burdock, hoods, tussock, paletuft: tuft('tuft'), husktuft: tuft('tufthusk'), hollyhock: tower('spire', false, 'wrongbloom'), huskstalk: tower('spirehusk', true), bittersweet, grapevine,
  },
};
