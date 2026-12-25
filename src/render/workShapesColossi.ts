/**
 * The colossi among the monuments (world/monumentKit.ts stands them; render/setShapes.ts holds them with the built pieces; 2026-12-25: they
 * were blocks and balls): an enthroned king, a robed watcher, the squatting tentacled one, a horned effigy of logs. Each is drawn
 * through sections laid one over another, so that a robe falls in folds and a brow overhangs. In the piece's own frame, feet at the
 * origin, `p.w` its half breadth, its front toward +z. Render only: geometry.
 */

import type { Prop } from '../world/props';
import { scaleRgb, type Rgb } from './palette';
import type { Piece } from './propShapes';
import { bx, k, placed, plate, ring, sheet, sp, spike, strand, tube, twoSided, type G } from './scenes/kit';
import { block, body, DARK, glowOf, lightAt, rnd, stuffOf, TIMBER } from './workKit';
import { finished, type Groups } from './workMasonry';

const TAU = Math.PI * 2;
/** A section of a form: its height, its middle (x, z), its half breadth and half depth, how deep its folds are cut there. */
type Section = readonly [y: number, x: number, z: number, rx: number, rz: number, fold?: number];

/** A form drawn through its sections, `folds` pleats about it, every other stone of it a little of its own tone. */
function loft(secs: readonly Section[], c: Rgb, o: { folds?: number; seg?: number; rows?: number; sway?: number; square?: number } = {}): G {
  const [seg, rows, n] = [o.seg ?? 28, o.rows ?? secs.length * 4, secs.length - 1];
  const read = (v: number): number[] => { // eased from one section to the next, through all of them
    const t = Math.min(n - 1e-6, v * n);
    const i = Math.floor(t);
    const f = t - i;
    const q = (j: number, m: number): number => secs[Math.min(n, Math.max(0, j))]![m] ?? 0;
    return [0, 1, 2, 3, 4, 5].map((m) => {
      const [a, b, d, e] = [q(i - 1, m), q(i, m), q(i + 1, m), q(i + 2, m)];
      const cubic = 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3);
      return m === 0 ? b + (d - b) * f : Math.max(m === 3 || m === 4 ? 0.004 : -Infinity, cubic);
    });
  };
  const cut = (u: number, v: number, fold: number): number => (o.folds ? fold * (0.5 + 0.5 * Math.cos(u * TAU * o.folds + (o.sway ?? 0) * v)) : 0);
  return sheet(seg, rows, (u, v) => {
    const s = read(v);
    return k(c, (1.1 - 2.4 * cut(u, v, s[5]!)) * (0.95 + 0.1 * rnd(3, Math.floor(v * rows / 3) * 7 + Math.floor(u * 6) * 3)));
  }, (u, v) => {
    const s = read(v);
    const a = u * TAU;
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    const sq = o.square ? 1 / (Math.abs(sin) ** o.square + Math.abs(cos) ** o.square) ** (1 / o.square) : 1;
    const r = (1 - cut(u, v, s[5]!)) * sq;
    return [s[1]! + sin * s[3]! * r, s[0]!, s[2]! + cos * s[4]! * r];
  });
}

/** A hand laid flat, its fingers forward (+z) from (x, y, z), `s` its breadth. */
const hand = (x: number, y: number, z: number, s: number, c: Rgb): G[] => [
  sp(s * 0.55, x, y, z, c, 1, 0.6, 1, 10),
  ...[-1.5, -0.5, 0.5, 1.5].map((f) => tube([x + f * s * 0.26, y + s * 0.06, z + s * 0.3], [x + f * s * 0.3, y - s * 0.16, z + s * (1.15 - Math.abs(f) * 0.12)], s * 0.13, c, 6, s * 0.09)),
];

/** The king on his throne, in a robe that falls in folds over his knees, a tall crown on him and his beard in ringlets. */
function king(p: Prop, c: (q?: number) => Rgb): { parts: G[]; eyes: [number, number, number] } {
  const [W, D, H] = [p.w * 2, p.d * 2, p.h];
  const parts: G[] = [
    block(W, H * 0.05, D * 0.98, 0, H * 0.025, 0, c(0.72)), block(W * 0.96, H * 0.05, D * 0.8, 0, H * 0.075, -D * 0.07, c(0.86)),
    block(W * 0.94, H * 0.24, D * 0.56, 0, H * 0.2, -D * 0.18, c(0.8)), bx(W * 0.98, H * 0.022, D * 0.6, 0, H * 0.325, -D * 0.17, c(1.1)),
    plate([[-W * 0.47, 0], [W * 0.47, 0], [W * 0.47, H * 0.4], [W * 0.36, H * 0.5], [0, H * 0.6], [-W * 0.36, H * 0.5], [-W * 0.47, H * 0.4]], D * 0.1, c(0.76), 0.03).translate(0, H * 0.32, -D * 0.41), // the throne's back
    ring(W * 0.28, W * 0.022, 0, H * 0.82, -D * 0.35, c(1.05), 'z', 28),
  ];
  for (let i = 0; i < 15; i++) parts.push(placed(bx(W * 0.028, W * (i % 2 ? 0.13 : 0.2), D * 0.03, 0, W * 0.36, 0, c(1.02)), 0, 0, 0, 0, 0, ((i - 7) / 7) * 1.7).translate(0, H * 0.82, -D * 0.35)); // a sun in rays behind his head
  for (const s of [-1, 1]) {
    parts.push(block(W * 0.09, H * 0.5, D * 0.12, s * W * 0.44, H * 0.57, -D * 0.39, c(0.92)), sp(W * 0.06, s * W * 0.44, H * 0.85, -D * 0.39, c(1.15), 1, 1.2, 1, 10), bx(W * 0.12, H * 0.02, D * 0.15, s * W * 0.44, H * 0.81, -D * 0.39, c(1.14)));
    parts.push(block(W * 0.122, H * 0.05, D * 0.54, s * W * 0.42, H * 0.445, -D * 0.1, c(1.02)), block(W * 0.1, H * 0.13, D * 0.09, s * W * 0.42, H * 0.38, D * 0.1, c(0.9))); // the arms of it
    parts.push(sp(W * 0.075, s * W * 0.42, H * 0.45, D * 0.17, c(1.08), 1, 1.05, 0.9, 10)); // each ending in a beast's head worn smooth
    parts.push(tube([s * W * 0.31, H * 0.69, -D * 0.2], [s * W * 0.4, H * 0.54, -D * 0.1], W * 0.085, c(0.98), 12, W * 0.07), tube([s * W * 0.4, H * 0.54, -D * 0.1], [s * W * 0.41, H * 0.49, D * 0.08], W * 0.07, c(1.02), 12, W * 0.05), ...hand(s * W * 0.41, H * 0.49, D * 0.12, W * 0.1, c(1.06)));
    parts.push(tube([s * W * 0.14, H * 0.38, -D * 0.12], [s * W * 0.17, H * 0.36, D * 0.24], W * 0.13, c(0.96), 14, W * 0.115)); // the thighs
    parts.push(loft([[H * 0.06, s * W * 0.17, D * 0.31, W * 0.16, D * 0.13, 0.12], [H * 0.2, s * W * 0.17, D * 0.27, W * 0.12, D * 0.1, 0.1], [H * 0.34, s * W * 0.17, D * 0.25, W * 0.115, D * 0.1, 0.03], [H * 0.41, s * W * 0.17, D * 0.22, W * 0.08, D * 0.07, 0]], c(0.98), { folds: 11, seg: 33 }));
    parts.push(sp(W * 0.085, s * W * 0.17, H * 0.075, D * 0.42, c(1.1), 1, 0.55, 1.6, 10)); // the feet
  }
  parts.push(sheet(16, 8, (u, v) => c(0.72 + 0.4 * Math.abs(Math.sin(u * Math.PI * 5)) * (1 - 0.3 * v)), (u, v) => [(u - 0.5) * W * 0.24, H * (0.08 + 0.3 * v), D * (0.3 - 0.06 * v + 0.02 * Math.cos(u * Math.PI * 10))])); // the robe let fall between his knees
  parts.push(loft([[H * 0.34, 0, -D * 0.17, W * 0.26, D * 0.19, 0.05], [H * 0.46, 0, -D * 0.18, W * 0.23, D * 0.17, 0.07], [H * 0.58, 0, -D * 0.19, W * 0.28, D * 0.18, 0.05], [H * 0.68, 0, -D * 0.2, W * 0.35, D * 0.16, 0.02], [H * 0.735, 0, -D * 0.2, W * 0.2, D * 0.12, 0], [H * 0.77, 0, -D * 0.19, W * 0.1, W * 0.1, 0]], c(), { folds: 15, seg: 45, sway: 1.4 }));
  parts.push(...[-1, 1].map((s) => strand([[s * W * 0.18, H * 0.73, -D * 0.09], [s * W * 0.08, H * 0.6, -D * 0.0], [0, H * 0.52, D * 0.015]], W * 0.028, W * 0.028, c(1.16), 6)), sp(W * 0.05, 0, H * 0.515, D * 0.02, c(1.25), 1, 1, 0.5, 10)); // his collar and its jewel
  const [hy, hz] = [H * 0.83, -D * 0.17];
  parts.push(loft([[H * 0.76, 0, hz, W * 0.09, W * 0.1], [H * 0.79, 0, hz + W * 0.03, W * 0.115, W * 0.13], [hy, 0, hz + W * 0.02, W * 0.13, W * 0.145], [H * 0.875, 0, hz, W * 0.125, W * 0.14], [H * 0.9, 0, hz, W * 0.1, W * 0.11]], c(1.04), { square: 3 }));
  parts.push(bx(W * 0.22, W * 0.035, W * 0.06, 0, hy + W * 0.075, hz + W * 0.14, c(1.12)), placed(bx(W * 0.045, W * 0.12, W * 0.06, 0, 0, 0, c(1.14)), 0, hy + W * 0.01, hz + W * 0.17, 0, -0.18), bx(W * 0.09, W * 0.02, W * 0.03, 0, hy - W * 0.075, hz + W * 0.15, c(0.8))); // the brow, the nose, the mouth
  for (const s of [-1, 1]) parts.push(sp(W * 0.03, s * W * 0.055, hy + W * 0.035, hz + W * 0.142, k(DARK, 0.8), 1.25, 0.8, 0.6, 8), sp(W * 0.035, s * W * 0.13, hy + W * 0.02, hz + W * 0.01, c(1), 0.5, 1.3, 1, 8));
  for (let i = 0; i < 9; i++) { // the beard, in ringlets
    const x = (i - 4) * W * 0.024;
    const len = H * (0.12 - 0.008 * Math.abs(i - 4));
    parts.push(strand([[x, hy - W * 0.08, hz + W * 0.12 - Math.abs(i - 4) * W * 0.01], [x * 1.1, hy - W * 0.08 - len * 0.5, hz + W * 0.17], [x * 0.9, hy - W * 0.08 - len, hz + W * 0.13]], W * 0.022, W * 0.011, c(i % 2 ? 0.86 : 1), 6));
  }
  parts.push(loft([[H * 0.885, 0, hz - W * 0.01, W * 0.15, W * 0.16], [H * 0.9, 0, hz - W * 0.01, W * 0.15, W * 0.16], [H * 0.93, 0, hz - W * 0.02, W * 0.14, W * 0.15, 0.06], [H * 0.985, 0, hz - W * 0.03, W * 0.175, W * 0.18, 0.06], [H * 0.98, 0, hz - W * 0.03, W * 0.02, W * 0.02]], c(1.12), { folds: 12, seg: 36 }));
  for (let i = 0; i < 9; i++) parts.push(spike(W * 0.025, -W * 0.09, Math.sin((i / 9) * TAU) * W * 0.165, H * 0.98, hz - W * 0.03 + Math.cos((i / 9) * TAU) * W * 0.17, c(1.2), 5));
  return { parts, eyes: [W * 0.055, hy + W * 0.036, hz + W * 0.158] };
}

/** The watcher: a robe in long folds from its shoulders to a plinth, its sleeves met before it, its hood drawn over nothing. */
function watcher(p: Prop, c: (q?: number) => Rgb): { parts: G[]; dark: G[]; eyes: [number, number, number] } {
  const [W, D, H] = [p.w * 2, p.d * 2, p.h];
  const parts: G[] = [block(W * 0.98, H * 0.045, D * 0.98, 0, H * 0.022, 0, c(0.72)), block(W * 0.88, H * 0.03, D * 0.88, 0, H * 0.058, 0, c(0.9))];
  const q = Math.min(1, D / W);
  parts.push(loft([[H * 0.06, 0, 0, W * 0.44, W * 0.44 * q, 0.12], [H * 0.16, 0, 0, W * 0.37, W * 0.37 * q, 0.13], [H * 0.36, 0, -W * 0.01, W * 0.3, W * 0.28 * q, 0.11], [H * 0.56, 0, -W * 0.01, W * 0.29, W * 0.25 * q, 0.07], [H * 0.7, 0, -W * 0.01, W * 0.36, W * 0.24 * q, 0.03], [H * 0.765, 0, -W * 0.01, W * 0.3, W * 0.2 * q, 0.01], [H * 0.81, 0, 0, W * 0.13, W * 0.13 * q, 0]], c(0.94), { folds: 19, seg: 76, rows: 34, sway: 0.7 }));
  for (const s of [-1, 1]) { // the arms, their wide sleeves hanging from them
    const [elbow, wrist]: [[number, number, number], [number, number, number]] = [[s * W * 0.37, H * 0.555, W * 0.08], [s * W * 0.07, H * 0.565, W * 0.3 * q + W * 0.03]];
    parts.push(tube([s * W * 0.31, H * 0.735, 0], elbow, W * 0.09, c(1), 12, W * 0.095), tube(elbow, wrist, W * 0.095, c(1.02), 14, W * 0.12));
    parts.push(twoSided(sheet(10, 9, (u, v) => c((0.7 + 0.42 * v) * (0.86 + 0.18 * Math.cos(u * Math.PI * 6))), (u, v) => {
      const t = u * 0.96;
      return [elbow[0] + (wrist[0] - elbow[0]) * t, (elbow[1] + (wrist[1] - elbow[1]) * t) - (1 - v) * H * (0.06 + 0.13 * u), elbow[2] + (wrist[2] - elbow[2]) * t + W * 0.02 * Math.cos(u * Math.PI * 6) * (1 - v) + W * 0.05];
    })));
  }
  parts.push(...hand(0, H * 0.572, W * 0.3 * q + W * 0.05, W * 0.1, c(1.14)));
  const dark = [loft([[H * 0.8, 0, W * 0.05, W * 0.1, W * 0.1], [H * 0.86, 0, W * 0.07, W * 0.125, W * 0.12], [H * 0.92, 0, W * 0.05, W * 0.1, W * 0.1], [H * 0.94, 0, W * 0.04, W * 0.03, W * 0.03]], k(DARK, 0.45), { seg: 18 })];
  parts.push(twoSided(sheet(26, 16, (u, v) => c((0.72 + 0.3 * Math.sin(v * Math.PI)) * (0.94 + 0.12 * Math.cos(u * Math.PI * 9))), (u, v) => { // the hood: open before, drawn to a peak behind and over
    const a = (u - 0.5) * TAU * 0.8 + Math.PI;
    const swell = Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.8)) ** 0.7;
    const lip = Math.abs(u - 0.5) * 2;
    const r = W * (0.05 + 0.155 * swell) * (1 + 0.1 * lip ** 6);
    return [Math.sin(a) * r, H * (0.775 + 0.185 * v) + H * 0.02 * lip ** 2 * v, W * 0.02 + Math.cos(a) * r * 1.12 + W * 0.09 * v * lip ** 1.6];
  })), sp(W * 0.075, 0, H * 0.95, -W * 0.02, c(1.02), 1, 0.7, 1.5, 10));
  for (const s of [-1, 1]) parts.push(strand([[s * W * 0.12, H * 0.785, W * 0.12], [s * W * 0.05, H * 0.7, W * 0.23 * q], [s * W * 0.03, H * 0.46, W * 0.29 * q], [s * W * 0.035, H * 0.2, W * 0.37 * q]], W * 0.022, W * 0.026, c(1.14), 6)); // the bands of its stole
  return { parts, dark, eyes: [W * 0.048, H * 0.865, W * 0.196] };
}

/** The one that squats on its written block: a gross body, claws on its knees and over the block's edge, a pulp of a head with feelers to its lap, and narrow wings folded behind. */
function squatter(p: Prop, c: (q?: number) => Rgb): { parts: G[]; eyes: [number, number, number] } {
  const [W, D, H] = [p.w * 2, p.d * 2, p.h];
  const parts: G[] = [block(W * 1.0, H * 0.035, D * 1.0, 0, H * 0.0175, 0, c(0.7)), block(W * 0.93, H * 0.075, D * 0.93, 0, H * 0.07, 0, c(0.82)), block(W * 0.98, H * 0.025, D * 0.98, 0, H * 0.115, 0, c(1.02))];
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { // the characters about the block, in no known writing
    const x = (i - 5) * W * 0.08;
    parts.push(bx(W * (0.02 + 0.03 * rnd(p.seed, i)), H * 0.035, D * 0.02, x, H * 0.07, s * D * 0.465, c(1.16)), bx(W * 0.05, H * 0.008, D * 0.022, x + W * 0.012, H * (0.055 + 0.03 * rnd(p.seed, i + 20)), s * D * 0.465, c(1.2)));
  }
  parts.push(loft([[H * 0.12, 0, -D * 0.06, W * 0.3, D * 0.28, 0.02], [H * 0.24, 0, -D * 0.05, W * 0.37, D * 0.33, 0.03], [H * 0.4, 0, -D * 0.06, W * 0.33, D * 0.29, 0.03], [H * 0.55, 0, -D * 0.09, W * 0.31, D * 0.22, 0.02], [H * 0.65, 0, -D * 0.08, W * 0.25, D * 0.18, 0], [H * 0.7, 0, -D * 0.05, W * 0.15, D * 0.14, 0]], c(0.9), { folds: 9, seg: 36, rows: 24 }));
  for (let i = 0; i < 4; i++) parts.push(strand([[-W * 0.2, H * (0.3 + i * 0.055), D * 0.2], [0, H * (0.275 + i * 0.055), D * (0.285 - i * 0.02)], [W * 0.2, H * (0.3 + i * 0.055), D * 0.2]], W * 0.02, W * 0.02, c(0.98), 5)); // the rolls of its belly
  for (const s of [-1, 1]) {
    const knee: [number, number, number] = [s * W * 0.34, H * 0.43, D * 0.2];
    parts.push(tube([s * W * 0.2, H * 0.24, -D * 0.05], knee, W * 0.12, c(0.95), 12, W * 0.09), tube(knee, [s * W * 0.31, H * 0.16, D * 0.3], W * 0.085, c(0.98), 12, W * 0.06), sp(W * 0.095, ...knee, c(1.05), 1, 1, 1, 10));
    parts.push(sp(W * 0.09, s * W * 0.31, H * 0.145, D * 0.36, c(1.02), 1.1, 0.5, 1.4, 10));
    for (const f of [-1, 0, 1]) parts.push(strand([[s * W * 0.31 + f * W * 0.05, H * 0.15, D * 0.42], [s * W * 0.31 + f * W * 0.07, H * 0.145, D * 0.49], [s * W * 0.31 + f * W * 0.075, H * 0.085, D * 0.5]], W * 0.022, W * 0.006, c(1.2), 5)); // claws over the block's edge
    const elbow: [number, number, number] = [s * W * 0.42, H * 0.47, D * 0.02];
    parts.push(sp(W * 0.12, s * W * 0.28, H * 0.61, -D * 0.08, c(1), 1, 1, 1, 10), tube([s * W * 0.29, H * 0.61, -D * 0.08], elbow, W * 0.085, c(0.98), 11, W * 0.065), tube(elbow, [s * W * 0.33, H * 0.465, D * 0.27], W * 0.065, c(1), 11, W * 0.05));
    for (const f of [-1.5, -0.5, 0.5, 1.5]) parts.push(strand([[s * W * 0.33 + f * W * 0.03, H * 0.47, D * 0.29], [s * W * 0.33 + f * W * 0.045, H * 0.455, D * 0.36], [s * W * 0.33 + f * W * 0.045, H * 0.36, D * 0.36]], W * 0.018, W * 0.005, c(1.16), 5));
    const wing = (u: number, v: number, off: number): [number, number, number] => {
      const reach = W * (0.08 + 0.36 * u) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.18 + v * 0.75)));
      return [s * (W * 0.1 + reach), H * (0.2 + 0.72 * v - 0.12 * u * (1 - v)), -D * (0.3 + 0.12 * Math.sin(u * Math.PI) - 0.05 * Math.cos(u * Math.PI * 4)) + off];
    };
    parts.push(twoSided(sheet(16, 12, (u, v) => c((0.62 + 0.3 * Math.abs(Math.cos(u * Math.PI * 4))) * (0.85 + 0.2 * v)), (u, v) => wing(s > 0 ? u : 1 - u, v, 0))));
    for (const u of [0, 0.25, 0.5, 0.75, 1]) parts.push(strand([0, 0.25, 0.5, 0.75, 1].map((v) => wing(u, v, 0.02)), W * 0.018, W * 0.012, c(1.02), 5)); // its fingers
    parts.push(spike(W * 0.02, -W * 0.09, ...wing(0.4, 1, 0), c(1.14), 5));
  }
  const [hy, hz] = [H * 0.79, D * 0.02];
  parts.push(loft([[H * 0.66, 0, hz + D * 0.03, W * 0.14, D * 0.13], [H * 0.72, 0, hz + D * 0.05, W * 0.18, D * 0.17], [hy, 0, hz + D * 0.02, W * 0.215, D * 0.2], [H * 0.87, 0, hz - D * 0.04, W * 0.22, D * 0.21, 0.04], [H * 0.945, 0, hz - D * 0.09, W * 0.16, D * 0.17, 0.05], [H * 0.985, 0, hz - D * 0.11, W * 0.03, D * 0.04]], c(1.02), { folds: 7, seg: 35, rows: 24 }));
  for (const s of [-1, 1]) parts.push(placed(sp(W * 0.075, 0, 0, 0, c(1.08), 1.5, 0.62, 0.8, 10), s * W * 0.1, hy + H * 0.045, hz + D * 0.17, 0, 0, s * -0.28), sp(W * 0.045, s * W * 0.1, hy + H * 0.012, hz + D * 0.185, k(DARK, 0.7), 1.2, 0.8, 0.7, 8));
  for (let i = 0; i < 13; i++) { // the feelers of its face
    const t = (i - 6) / 6;
    const [x0, len] = [t * W * 0.15, H * (0.17 + 0.12 * rnd(p.seed, i))];
    const out = 0.04 + 0.05 * rnd(p.seed, i + 30);
    parts.push(strand([[x0, hy - H * 0.045, hz + D * (0.2 - 0.06 * t * t)], [x0 * 1.25, hy - H * 0.045 - len * 0.35, hz + D * (0.24 + out)], [x0 * 1.6, hy - H * 0.045 - len * 0.75, hz + D * (0.2 + out)], [x0 * 1.5 + W * 0.05 * (rnd(p.seed, i + 40) - 0.5), hy - H * 0.045 - len, hz + D * (0.27 + out)]], W * 0.032, W * 0.009, c(i % 2 ? 0.9 : 1.04), 7));
  }
  return { parts, eyes: [W * 0.1, hy + H * 0.012, hz + D * 0.21] };
}

/** The horned effigy: logs bound with rope into legs, ribs and spread arms, brush packed in it, trophies hung from its hands, a beast's skull over all under branching horns. */
function effigy(p: Prop): { parts: G[]; bone: G[]; cloth: G[]; eyes: [number, number, number] } {
  const [W, H] = [p.w * 2, p.h];
  const parts: G[] = [];
  const cloth: G[] = [];
  const bark = (i: number): Rgb => scaleRgb(TIMBER, 0.7 + 0.5 * rnd(p.seed, i));
  const log = (a: [number, number, number], b: [number, number, number], r: number, i: number): void => {
    const mid: [number, number, number] = [(a[0] + b[0]) / 2 + (rnd(p.seed, i) - 0.5) * r, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + (rnd(p.seed, i + 1) - 0.5) * r];
    parts.push(strand([a, mid, b], r, r * 0.82, bark(i), 8));
  };
  const rope: Rgb = [0.56, 0.48, 0.34];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { // the legs and arms, each of several logs
      const [ox, oz] = [Math.cos(i * 1.57) * W * 0.03, Math.sin(i * 1.57) * W * 0.03];
      log([s * W * 0.17 + ox * 1.6, 0, oz * 1.6], [s * W * 0.09 + ox, H * 0.42, oz], W * 0.03, i * 3 + (s > 0 ? 50 : 0));
      if (i < 3) log([s * W * 0.1, H * (0.66 + i * 0.015), oz], [s * W * (0.42 + i * 0.035), H * (0.77 + i * 0.012), oz * 0.6], W * 0.024, i * 3 + (s > 0 ? 80 : 20));
    }
    for (const t of [0.12, 0.5, 0.86]) cloth.push(ring(W * 0.062, W * 0.009, s * W * (0.17 - 0.08 * t), H * 0.42 * t, 0, rope, 'y', 14), ring(W * 0.066, W * 0.009, s * W * (0.17 - 0.08 * t), H * 0.42 * t + W * 0.022, 0, rope, 'y', 14));
    for (let i = 0; i < 5; i++) parts.push(tube([s * W * 0.45, H * 0.785, 0], [s * W * (0.47 + 0.03 * rnd(p.seed, i)), H * (0.83 + 0.03 * rnd(p.seed, i + 5)) - Math.abs(i - 2) * H * 0.012, (i - 2) * W * 0.03], W * 0.009, bark(i + 130), 5, W * 0.004)); // its fingers, of twigs
    for (let i = 0; i < 2; i++) { // what is hung from its arms
      const [x, len] = [s * W * (0.3 + i * 0.13), H * (0.07 + 0.05 * rnd(p.seed, i + (s > 0 ? 3 : 7)))];
      const y = H * (0.735 + i * 0.03);
      cloth.push(tube([x, y, 0], [x, y - len, 0], W * 0.005, rope, 4));
      parts.push(ring(W * 0.03, W * 0.006, x, y - len - W * 0.03, 0, bark(i + 160), 'z', 12), ...[0, 1.05, 2.1].map((a) => placed(bx(W * 0.056, W * 0.007, W * 0.007, 0, 0, 0, bark(i + 170)), x, y - len - W * 0.03, 0, 0, 0, a)));
    }
  }
  for (let i = 0; i < 9; i++) { // the body, of logs bound together
    const a = (i / 9) * TAU;
    log([Math.sin(a) * W * 0.12, H * 0.37, Math.cos(a) * W * 0.07], [Math.sin(a) * W * 0.17, H * 0.72, Math.cos(a) * W * 0.09], W * 0.03, i * 4 + 100);
  }
  for (const [y, r] of [[0.41, 0.15], [0.5, 0.165], [0.59, 0.18], [0.68, 0.195]] as const) for (const o of [0, W * 0.02]) cloth.push(ring(W * r, W * 0.01, 0, 0, 0, rope, 'y', 20).scale(1, 1, 0.64).translate(0, H * y + o, 0));
  for (let i = 0; i < 26; i++) { // the brush packed in it
    const a = rnd(p.seed, i + 200) * TAU;
    const y = H * (0.4 + 0.32 * rnd(p.seed, i + 230));
    parts.push(tube([Math.sin(a) * W * 0.1, y, Math.cos(a) * W * 0.06], [Math.sin(a + 0.5) * W * 0.22, y + H * (rnd(p.seed, i + 260) - 0.3) * 0.08, Math.cos(a + 0.5) * W * 0.13], W * 0.007, bark(i + 290), 4, W * 0.002));
  }
  const y = H * 0.83;
  parts.push(tube([0, H * 0.5, 0], [0, y + W * 0.04, W * 0.01], W * 0.045, TIMBER, 12, W * 0.035), ...[0.6, 0.7].map((t, i) => tube([-W * 0.18, H * t, (i - 0.5) * W * 0.1], [W * 0.18, H * t, (0.5 - i) * W * 0.1], W * 0.02, bark(i + 340), 7))); // the post its skull is set on (2026-12-12: the skull hung 3% of its height over the body)
  const white = scaleRgb([0.86, 0.82, 0.72], 0.95);
  const bone: G[] = [loft([[0, 0, -W * 0.02, W * 0.045, W * 0.045], [W * 0.06, 0, 0, W * 0.085, W * 0.075], [W * 0.13, 0, 0, W * 0.082, W * 0.07], [W * 0.2, 0, 0, W * 0.05, W * 0.045, 0.05], [W * 0.29, 0, 0, W * 0.036, W * 0.034], [W * 0.31, 0, 0, W * 0.006, W * 0.006]], white, { seg: 20, folds: 4 }).rotateX(Math.PI / 2 + 0.42).translate(0, y, -W * 0.03)]; // a long skull, its muzzle down and forward
  for (const s of [-1, 1]) {
    bone.push(sp(W * 0.03, s * W * 0.062, y + W * 0.0, W * 0.075, k(DARK, 0.6), 0.7, 0.9, 1.1, 8));
    const root: [number, number, number] = [s * W * 0.05, y + W * 0.05, -W * 0.02];
    const horn: [number, number, number][] = [root, [s * W * 0.18, H * 0.895, -W * 0.06], [s * W * 0.28, H * 0.945, -W * 0.02], [s * W * 0.25, H * 0.995, W * 0.05]];
    bone.push(strand(horn, W * 0.032, W * 0.006, scaleRgb(white, 0.86), 8));
    for (const [i, len] of [[1, 0.13], [2, 0.12]] as [number, number][]) bone.push(strand([horn[i]!, [horn[i]![0] + s * W * 0.05, horn[i]![1] + W * 0.05, W * 0.03], [horn[i]![0] + s * W * 0.04, horn[i]![1] + W * len, W * 0.06]], W * 0.017, W * 0.004, scaleRgb(white, 0.9), 6)); // the tines
  }
  return { parts, bone, cloth, eyes: [W * 0.066, y + W * 0.004, W * 0.098] };
}

/** A colossus: `v` 0 an enthroned king, 1 a robed watcher standing, 2 the tentacled one squatting, 3 a horned effigy of logs. Eyes of light where its place glows. */
export function workColossus(p: Prop): Piece[] {
  const v = p.set?.v ?? 0;
  const mat = stuffOf(p, v === 3 ? 'wood' : 'stone');
  const c = (q = 1): Rgb => body(p, q, v === 3 ? 'wood' : 'stone');
  const g: Groups = {};
  let eyes: [number, number, number];
  if (v === 3) {
    const e = effigy(p);
    Object.assign(g, { [mat]: e.parts, bone: e.bone, cloth: e.cloth });
    eyes = e.eyes;
  } else {
    const made: { parts: G[]; dark?: G[]; eyes: [number, number, number] } = v === 0 ? king(p, c) : v === 1 ? watcher(p, c) : squatter(p, c);
    g[mat] = [...made.parts, ...(made.dark ?? [])];
    eyes = made.eyes;
  }
  const W = p.w * 2;
  if (p.set?.glow) g.glow = [-1, 1].map((s) => sp(W * 0.021, s * eyes[0], eyes[1], eyes[2], glowOf(p), 1.35, 0.8, 0.8, 8));
  return finished(p, g, p.set?.glow ? [lightAt('sigil', 0, eyes[1], eyes[2] + 0.8)] : [], { metres: 2.6 });
}
