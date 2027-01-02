/**
 * The books Peaslee fell asleep over (2026-12-27, asked for: "on his book pages there should be the elder sign and other lovecraftian glyphs/symbols/sigils, but the elder sign should be the most visible of
 * these"): written and drawn by hand on old parchment. In the one before him the Elder Sign stands alone on its page, a hand high and heavily inked, in a ring of characters; beside it are lines of the curved
 * script he wrote in those five years, and a wheel of stars. In the other are nine lesser signs. The branch is Lovecraft's own drawing, as everywhere in the game (signMeshes.ts); every other mark is made up
 * here, after what he only tells of: star-stones with their groups of dots, a three-lobed eye, a cluster of globes, the cones of the Great Race. Render only.
 */

import { createRng } from '../../core/rng';
import { STROKES } from '../signMeshes';
import { agedPaper } from './paper';
import { curved, quill, type P2, type Quill } from './quill';

type Rng = () => number;
/** A mark in a box one wide and one high, y down: its strokes, and its dots. */
interface Mark {
  ways: readonly (readonly P2[])[];
  dots?: readonly P2[];
}

const PAGE = { wide: 2048, high: 2048 * 0.68 }; // the measure all of this is laid out by, both pages together
const TURN = Math.PI * 2;

const arc = (x: number, y: number, r: number, from: number, to: number, ry = r, n = 18): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + ((to - from) * i) / n) * r, y + Math.sin(from + ((to - from) * i) / n) * ry] as const);
const coil = (x: number, y: number, r0: number, r1: number, from: number, turns: number, n = 30): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [a, r] = [from + (turns * TURN * i) / n, r0 + ((r1 - r0) * i) / n];
    return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const;
  });
const wave = (x0: number, x1: number, y: number, high: number, times: number, n = 18): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y + high * Math.sin((TURN * times * i) / n)] as const);

/** The characters of the curved script. */
const SCRIPT: readonly Mark[] = [
  { ways: [[...coil(0.42, 0.46, 0.04, 0.34, 0, 1.8), [0.82, 0.16], [0.98, 0.34]]] },
  { ways: [arc(0.46, 0.5, 0.38, 0.9, 5.4), arc(0.6, 0.5, 0.24, 1.2, 5.1)], dots: [[0.7, 0.5]] },
  { ways: [[[0.72, 0.16], [0.42, 0.06], [0.22, 0.28], [0.5, 0.5], [0.76, 0.72], [0.5, 0.96], [0.18, 0.84]]] },
  { ways: [wave(0.06, 0.92, 0.26, 0.07, 1.5), wave(0.06, 0.92, 0.5, 0.07, 1.5), wave(0.06, 0.92, 0.74, 0.07, 1.5)] },
  { ways: [[[0.02, 0.5], [0.28, 0.24], [0.72, 0.24], [0.98, 0.5]], [[0.02, 0.5], [0.28, 0.72], [0.72, 0.72], [0.98, 0.5]], [[0.44, 0.76], [0.38, 1]], [[0.7, 0.72], [0.8, 0.94]]], dots: [[0.5, 0.48]] },
  { ways: [[[0.14, 0.1], [0.2, 0.48], [0.5, 0.62], [0.8, 0.48], [0.86, 0.1]], [[0.5, 0.1], [0.52, 0.6], [0.48, 1.04]]] },
  { ways: [arc(0.84, 0.5, 0.7, 2.2, 4.1), arc(0.84, 0.5, 0.46, 2.1, 4.2), arc(0.84, 0.5, 0.2, 1.8, 4.5)] },
  { ways: [Array.from({ length: 33 }, (_, i) => [0.5 + 0.3 * Math.sin((2 * TURN * i) / 32), 0.5 + 0.44 * Math.cos((TURN * i) / 32)] as const)] },
  { ways: [[...coil(0.5, 0.24, 0.02, 0.17, 1.2, 1.25), [0.42, 0.5], [0.12, 1]], [[0.56, 0.42], [0.66, 0.68], [0.9, 1]]] },
  { ways: [arc(0.5, 0.62, 0.42, 3.4, 6.02)], dots: [[0.26, 0.74], [0.5, 0.66], [0.74, 0.74]] },
  { ways: [[[0.66, 0.02], [0.5, 0.1], [0.46, 0.5], [0.44, 0.92], [0.28, 1.06], [0.14, 0.94]], [[0.24, 0.36], [0.74, 0.3]], [[0.26, 0.56], [0.7, 0.52]]] },
  { ways: [arc(0.44, 0.4, 0.31, -0.4, 5.8), [[0.66, 0.62], [0.84, 0.84], [0.7, 1.06]]], dots: [[0.44, 0.4]] },
  { ways: [[[0.04, 0.78], [0.2, 0.5], [0.36, 0.76], [0.54, 0.48], [0.72, 0.68], [0.94, 0.42], [0.84, 0.18], [0.64, 0.26], [0.7, 0.42]]] },
  { ways: [[[0.14, 0.2], [0.5, 0.5], [0.86, 0.84]], [[0.86, 0.14], [0.5, 0.5], [0.16, 0.88]], [[0.5, 0.02], [0.5, 1]]] },
  { ways: [[[0.3, 0.02], [0.4, 0.5], [0.3, 1.02]], [[0.38, 0.24], [0.62, 0.24], [0.84, 0.12]], [[0.4, 0.5], [0.66, 0.52], [0.9, 0.42]], [[0.37, 0.76], [0.6, 0.8], [0.8, 0.74]]] },
  { ways: [arc(0.5, 0.52, 0.4, -0.7, 4.4), [[0.5, 0.52], [0.7, 0.3], [0.94, 0.12]]] },
  { ways: [[...coil(0.28, 0.34, 0.03, 0.22, 0, 1.3), [0.5, 0.5], [0.66, 0.42]], coil(0.7, 0.68, 0.03, 0.24, Math.PI, 1.4)] },
  { ways: [[[0.08, 0.7], [0.2, 0.26], [0.36, 0.6], [0.5, 0.14], [0.64, 0.6], [0.8, 0.26], [0.92, 0.7]], [[0.1, 0.88], [0.5, 0.98], [0.9, 0.88]]] },
  { ways: [[[0.5, 0.02], [0.2, 0.4], [0.5, 0.96], [0.8, 0.4], [0.5, 0.02]], [[0.5, 0.24], [0.48, 1.1]]] },
  { ways: [arc(0.34, 0.34, 0.22, 0.4, 5.2), arc(0.66, 0.68, 0.22, 3.5, 8.4)] },
  { ways: [[[0.1, 0.16], [0.5, 0.06], [0.88, 0.22], [0.66, 0.44], [0.3, 0.52], [0.22, 0.8], [0.56, 0.98], [0.9, 0.82]]], dots: [[0.6, 0.72]] },
];

/** Puts a mark on the page: `em` pixels high, its box's upper left corner at `x`, `y`, turned about its middle. */
function mark(pen: Quill, { ways, dots = [] }: Mark, x: number, y: number, em: number, wide: number, turned = 0): void {
  const [s, c] = [Math.sin(turned), Math.cos(turned)];
  const at = ([u, v]: P2): P2 => {
    const [a, b] = [(u - 0.5) * em, (v - 0.5) * em];
    return [x + em / 2 + a * c - b * s, y + em / 2 + a * s + b * c];
  };
  for (const way of ways) pen.stroke(curved(way.map(at), way.length > 12 ? 2 : 8), wide);
  for (const d of dots) pen.dot(...at(d), wide * 0.72);
}

/** A hand that writes, and dips its pen when it runs dry. */
function scribe(pen: Quill, rng: Rng, red = false): { line(x0: number, x1: number, y: number, em: number, wide: number, slope?: number): void } {
  let wet = 1;
  return {
    line(x0, x1, y, em, wide, slope = 0) {
      let [x, left] = [x0 + rng() * em * 0.15, 2 + Math.floor(rng() * 5)];
      while (x + em * 0.8 < x1) {
        pen.dip(wet, red);
        const size = em * (0.92 + 0.16 * rng());
        mark(pen, SCRIPT[Math.floor(rng() * SCRIPT.length)], x, y + (x - x0) * slope + (rng() - 0.5) * em * 0.09, size, wide * (0.9 + 0.2 * rng()), (rng() - 0.5) * 0.12);
        wet -= 0.035 + 0.05 * rng();
        if (wet < 0.36) wet = 0.94 + 0.06 * rng();
        x += size * (0.93 + 0.1 * rng());
        if (--left === 0) [x, left] = [x + em * 0.42, 2 + Math.floor(rng() * 5)];
      }
    },
  };
}

/** The Elder Sign, built up stroke beside stroke as one makes a line heavy: the foot of its stem at `x`, `y`, `size` pixels to one of the sign's own. */
function elderSign(pen: Quill, rng: Rng, x: number, y: number, size: number, wide: number): void {
  STROKES.forEach(([sx, sy, lean, long], n) => {
    const broad = wide * (n ? 0.86 : 1);
    const [ox, oy] = [Math.cos(lean), Math.sin(lean)]; // across it
    const sways = [rng() * 6, rng() * 6, rng() * 6];
    /** Half as broad as it is there: a foot that spreads, a stem that thins, an end that runs out to a point. */
    const half = (s: number, side: number): number => {
      const body = 0.36 + 0.64 * (1 - s) ** 0.75 + (n ? 0 : 0.3 * Math.exp(-((s / 0.05) ** 2)));
      const end = Math.sqrt(Math.max(0, 1 - Math.max(0, (s - 0.86) / 0.14) ** 2));
      return (broad / 2) * body * end * (1 + 0.1 * Math.sin(s * 11 + sways[1] + side * 2) + 0.05 * Math.sin(s * 31 + sways[2] * side));
    };
    const at = (s: number, side: number): P2 => {
      const out = side * half(s, Math.sign(side)) + 0.014 * Math.sin(s * 4.4 + sways[0]) * Math.min(1, s * 5) * size;
      return [x + (sx + Math.sin(lean) * long * s) * size + ox * out, y - (sy + Math.cos(lean) * long * s) * size + oy * out];
    };
    const steps = Array.from({ length: 61 }, (_, i) => i / 60);
    pen.dip(0.96);
    pen.fill([...steps.map((s) => at(s, 1)), ...steps.map((s) => at(1 - s, -1))]);
    for (const side of [-0.78, 0.8, -0.3, 0.36]) { // (the pen's own strokes in it, and past its end)
      pen.dip(0.86 + 0.14 * rng());
      const to = 0.9 + 0.12 * rng() * Math.abs(side);
      pen.line(steps.map((s) => at(s * to, side)), broad * 0.13, (k) => 0.5 + 0.5 * Math.min(1, k * 9) * Math.min(1, (1 - k) * 5));
    }
  });
  pen.dip(1);
  pen.dot(x + 0.345 * size, y - 1.33 * size, wide * 0.1); // (and where the pen dripped)
  pen.dot(x + 0.372 * size, y - 1.29 * size, wide * 0.055);
}

/** A circle from a pair of compasses, which never quite closes. */
function compass(pen: Quill, x: number, y: number, r: number, wide: number, from = 0): void {
  pen.line(arc(x, y, r, from, from + TURN + 0.05, r * 1.004, 120), wide, (k) => 0.75 + 0.35 * Math.sin(k * 7 + r));
}

/** Characters all the way round, their feet to the middle. */
function ringed(pen: Quill, rng: Rng, x: number, y: number, r: number, em: number, wide: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TURN - TURN / 4;
    pen.dip(0.55 + 0.45 * rng());
    mark(pen, SCRIPT[(i * 8 + Math.floor(rng() * 3)) % SCRIPT.length], x + Math.cos(a) * r - em / 2, y + Math.sin(a) * r - em / 2, em, wide, a + TURN / 4);
  }
}

/** A stone of five points, with its groups of dots. */
function starStone(pen: Quill, x: number, y: number, r: number, wide: number): void {
  const tip = (i: number, far: number): P2 => [x + Math.sin((i * TURN) / 10) * far, y - Math.cos((i * TURN) / 10) * far];
  const rim: P2[] = [];
  for (let i = 0; i < 10; i += 2) rim.push(...[tip(i, r), tip(i + 0.35, r * 0.72), tip(i + 1, r * 0.4), tip(i + 1.65, r * 0.72)]);
  pen.stroke([...rim, rim[0], rim[1]], wide);
  for (let i = 0; i < 10; i += 2) for (let k = 0; k < 3 + (i % 4); k++) pen.dot(...tip(i + (k % 2 ? 0.16 : -0.14), r * (0.24 + 0.1 * k)), wide * 0.55);
  pen.line(arc(x, y, r * 0.13, 0, TURN), wide * 0.6);
}
/** The three-lobed eye. */
function lobedEye(pen: Quill, x: number, y: number, r: number, wide: number): void {
  const lobe = (far: number): P2[] => Array.from({ length: 61 }, (_, i) => {
    const a = (i / 60) * TURN;
    const out = far * (0.62 + 0.38 * Math.cos(3 * a));
    return [x + Math.sin(a) * out, y - Math.cos(a) * out] as const;
  });
  pen.stroke(lobe(r), wide);
  pen.stroke(lobe(r * 0.7), wide * 0.6);
  pen.line([[x, y - r * 0.14], [x, y + r * 0.14]], wide * 1.7);
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * TURN;
    const from = r * (0.74 + 0.38 * Math.cos(3 * a));
    pen.stroke([[x + Math.sin(a) * from, y - Math.cos(a) * from], [x + Math.sin(a) * (from + r * (i % 2 ? 0.16 : 0.26)), y - Math.cos(a) * (from + r * (i % 2 ? 0.16 : 0.26))]], wide * 0.6);
  }
}
/** Globes that crowd at a gate. */
function globes(pen: Quill, x: number, y: number, r: number, wide: number): void {
  for (const [u, v, s] of [[0, 0, 0.36], [0.52, -0.3, 0.27], [-0.5, -0.36, 0.3], [-0.46, 0.4, 0.24], [0.36, 0.5, 0.31], [0.04, -0.7, 0.2], [0.82, 0.2, 0.15], [-0.86, 0.05, 0.14], [-0.02, 0.82, 0.13]] as const) {
    pen.stroke(arc(x + u * r, y + v * r, s * r, u * 5, u * 5 + TURN + 0.1, s * r, 40), wide);
    pen.stroke(arc(x + u * r, y + v * r, s * r * 0.7, 3.4, 4.6), wide * 0.6);
    for (let k = 0; k < 5; k++) pen.stroke(arc(x + u * r, y + v * r, s * r * (0.94 - k * 0.09), 0.15 + k * 0.05, 1.35 - k * 0.05), wide * 0.35);
  }
}
/** A whorl of five arms about nothing. */
function whorl(pen: Quill, x: number, y: number, r: number, wide: number): void {
  for (let i = 0; i < 5; i++) pen.stroke(coil(x, y, r * 0.13, r, (i * TURN) / 5, 0.62), wide);
  pen.line(arc(x, y, r * 0.12, 0, TURN), wide * 0.8);
}
/** One of the Great Race, as he remembered them: a ridged cone as broad as it is high; and out of its top four ridged limbs, two that end in nippers, one in trumpets, one in a globe with three eyes. */
function cone(pen: Quill, x: number, y: number, r: number, wide: number): void {
  const at = (u: number, v: number): P2 => [x + u * r, y + v * r];
  const way = (points: readonly P2[], by = wide): void => pen.stroke(curved(points.map(([u, v]) => at(u, v))), by);
  /** A limb along `line`, so thick at its root and at its end, with its ridges; gives its end and which way that goes. */
  const limb = (line: readonly P2[], from: number, to: number): { end: P2; way: number } => {
    const mid = curved(line, 14);
    const side = (i: number, s: number): P2 => {
      const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const thick = from + ((to - from) * i) / (mid.length - 1);
      return at(mid[i][0] - ((b[1] - a[1]) / long) * thick * s, mid[i][1] + ((b[0] - a[0]) / long) * thick * s);
    };
    for (const s of [-1, 1]) pen.stroke(mid.map((_, i) => side(i, s)), wide * (s > 0 ? 1.15 : 0.8));
    for (let i = 2; i < mid.length - 1; i += 2) {
      const [p, q, on] = [side(i, -1), side(i, 1), side(Math.min(mid.length - 1, i + 1), 0)];
      pen.stroke([p, [(p[0] + q[0] + 2 * on[0]) / 4, (p[1] + q[1] + 2 * on[1]) / 4], q], wide * 0.42);
    }
    const [a, b] = [mid[mid.length - 3], mid[mid.length - 1]];
    return { end: b, way: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  const half = (v: number): number => 0.16 + 0.66 * v ** 1.25; // of the cone, from its top (0) to its foot (1)
  const down = (v: number): number => -0.3 + 1.24 * v;
  const steps = Array.from({ length: 13 }, (_, i) => i / 12);
  for (const s of [-1, 1]) way(steps.map((v) => [s * half(v), down(v)] as const), wide * (s > 0 ? 1.3 : 1));
  for (let k = 0; k <= 15; k++) {
    const v = (k + 0.4) / 15.4;
    const [w, d] = [half(v), down(v)];
    way(Array.from({ length: 9 }, (_, i) => [w * (-1 + i / 4), d + 0.11 * v ** 0.5 * (1 - (i / 4 - 1) ** 2) + 0.006 * Math.sin(i * 2 + k)] as const), wide * (k === 15 ? 1.1 : 0.42));
  }
  for (let k = 0; k < 26; k++) { // its shaded side
    const v = 0.1 + (k / 26) * 0.88;
    const w = half(v);
    way([[w * 0.98, down(v)], [w * (0.72 - 0.1 * Math.sin(k)), down(v) + 0.055 + 0.05 * v]], wide * 0.4);
  }
  for (let k = 0; k <= 18; k++) way([[half(1) * (-1 + k / 9), down(1) + 0.11 * (1 - (k / 9 - 1) ** 2)], [half(1) * (-1 + k / 9) * 1.03, down(1) + 0.06 + 0.11 * (1 - (k / 9 - 1) ** 2)]], wide * 0.5); // the fringe it goes on
  for (const line of [[[-0.12, -0.3], [-0.44, -0.62], [-0.84, -0.56], [-0.98, -0.2]], [[0.13, -0.28], [0.5, -0.5], [0.9, -0.34], [0.98, 0.02]]] as const) { // the nippers
    const { end, way: a } = limb(line, 0.075, 0.05);
    for (const s of [-1, 1]) way([end, [end[0] + 0.13 * Math.cos(a + s * 0.95), end[1] + 0.13 * Math.sin(a + s * 0.95)], [end[0] + 0.25 * Math.cos(a + s * 0.42), end[1] + 0.25 * Math.sin(a + s * 0.42)], [end[0] + 0.29 * Math.cos(a + s * 0.08), end[1] + 0.29 * Math.sin(a + s * 0.08)]], wide * 1.5);
  }
  const horns = limb([[0.06, -0.32], [0.26, -0.72], [0.56, -0.94], [0.8, -0.9]], 0.07, 0.045);
  for (const s of [-0.7, -0.24, 0.24, 0.7]) {
    const a = horns.way + s;
    const tip = (far: number, off: number): P2 => [horns.end[0] + far * Math.cos(a) - off * Math.sin(a), horns.end[1] + far * Math.sin(a) + off * Math.cos(a)];
    way([horns.end, tip(0.1, 0.012), tip(0.19, 0.045)], wide * 0.8);
    way([horns.end, tip(0.1, -0.012), tip(0.19, -0.045)], wide * 0.8);
    way([tip(0.19, 0.045), tip(0.205, 0), tip(0.19, -0.045)], wide * 0.8);
  }
  const neck = limb([[-0.05, -0.32], [-0.2, -0.66], [-0.14, -0.94]], 0.075, 0.055);
  const [hx, hy] = [neck.end[0] + 0.03, neck.end[1] - 0.17];
  pen.stroke(arc(...at(hx, hy), r * 0.19, 0.5, 0.7 + TURN, r * 0.17, 40), wide * 1.2);
  for (const [k, u] of [-0.1, 0.01, 0.11].entries()) {
    pen.stroke(arc(...at(hx + u, hy + 0.01), r * (k === 1 ? 0.046 : 0.038), 0, TURN, r * 0.05, 16), wide * 0.6);
    pen.dot(...at(hx + u, hy + 0.012), wide * 0.75);
  }
  for (const u of [-0.12, -0.04, 0.05, 0.13]) {
    way([[hx + u, hy - 0.15 + Math.abs(u) * 0.4], [hx + u * 1.5, hy - 0.26], [hx + u * 2, hy - 0.33]], wide * 0.6);
    pen.dot(...at(hx + u * 2, hy - 0.35), wide * 0.95);
  }
  for (let k = 0; k < 8; k++) way([[hx - 0.13 + k * 0.037, hy + 0.13], [hx - 0.15 + k * 0.043, hy + 0.22], [hx - 0.13 + k * 0.036 + 0.02 * Math.sin(k * 2), hy + 0.3]], wide * 0.45);
}
/** An eye with a slit in it, and what it looks out of. */
function lidded(pen: Quill, x: number, y: number, r: number, wide: number): void {
  const lid = (up: number): P2[] => curved(([[-1, 0], [-0.5, -0.46], [0, -0.6], [0.5, -0.46], [1, 0]] as const).map(([u, v]) => [x + u * r, y + v * r * up] as const));
  for (const up of [1, -1]) pen.stroke(lid(up), wide * 1.2);
  pen.stroke(lid(1.45).slice(4, -4), wide * 0.7);
  pen.stroke(arc(x, y, r * 0.4, 0, TURN, r * 0.43, 40), wide);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TURN;
    pen.stroke([[x + Math.cos(a) * r * 0.39, y + Math.sin(a) * r * 0.42], [x + Math.cos(a) * r * (0.2 + 0.05 * (i % 3)), y + Math.sin(a) * r * (0.25 + 0.05 * (i % 3))]], wide * 0.4);
  }
  pen.fill([[x, y - r * 0.33], [x + r * 0.07, y - r * 0.1], [x + r * 0.07, y + r * 0.1], [x, y + r * 0.33], [x - r * 0.07, y + r * 0.1], [x - r * 0.07, y - r * 0.1]]);
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI + ((i + 0.5) / 15) * Math.PI;
    pen.stroke([[x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 0.95], [x + Math.cos(a) * r * (i % 2 ? 1.22 : 1.34), y + Math.sin(a) * r * (i % 2 ? 1.1 : 1.24)]], wide * 0.55);
  }
}
/** The moon by night, from none to full and back. */
function moons(pen: Quill, x0: number, x1: number, y: number, r: number, wide: number): void {
  for (let i = 0; i < 7; i++) {
    const x = x0 + ((x1 - x0) * i) / 6;
    pen.stroke(arc(x, y, r, 0.4, 0.4 + TURN, r, 30), wide);
    const lit = Math.abs(i - 3) / 3; // 1 dark, 0 full
    const side = i < 3 ? -1 : 1;
    if (lit > 0.05) for (let k = 0; k < 7; k++) {
      const v = -0.86 + (k / 6) * 1.72;
      const half = Math.sqrt(1 - v * v) * r;
      pen.line([[x + side * half, y + v * r], [x + side * half * (1 - 2 * lit), y + v * r]], wide * 0.6);
    }
  }
}
/** A wheel of the sky: its circles, its houses, and what is marked in it. */
function wheel(pen: Quill, rng: Rng, x: number, y: number, r: number): void {
  for (const [k, wide] of [[1, 2.6], [0.945, 1.3], [0.83, 1.5], [0.5, 1.2], [0.14, 1.6]] as const) compass(pen, x, y, r * k, wide, rng() * 6);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TURN;
    const from = i % 5 ? 0.945 : 0.14;
    pen.line([[x + Math.cos(a) * r * from, y + Math.sin(a) * r * from], [x + Math.cos(a) * r, y + Math.sin(a) * r]], i % 5 ? 1.1 : 1.3);
  }
  ringed(pen, rng, x, y, r * 0.888, r * 0.085, 2.1, 24);
  const stars: P2[] = Array.from({ length: 17 }, (_, i) => {
    const [a, d] = [i * 2.4 + rng() * 0.4, r * (0.2 + 0.58 * ((i * 0.618) % 1))];
    return [x + Math.cos(a) * d, y + Math.sin(a) * d] as const;
  });
  for (const p of stars) pen.dot(...p, 2.6 + 3.4 * rng());
  for (const path of [[0, 5, 13, 8], [3, 11, 6], [2, 10, 15, 7, 12]]) pen.line(path.map((i) => stars[i]), 1.4);
  pen.dip(1, true);
  pen.line(arc(...stars[13], 13, 0, TURN), 2.2);
  pen.dot(...stars[13], 5);
}

/** Old parchment that lay open at this place often: stained at a corner, thumbed at the edges, what is written on its other side faint through it. */
function parchment(ctx: CanvasRenderingContext2D, rng: Rng, unit: number): void {
  const { width: w, height: h } = ctx.canvas;
  agedPaper(ctx, '#cdb68a', false);
  for (let i = 0; i < 70; i++) { // clouds in the skin it was made of
    const [x, y, r] = [rng() * w, rng() * h, (0.03 + 0.09 * rng()) * w];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng() < 0.55 ? 'rgba(112,72,30,.085)' : 'rgba(255,240,206,.1)');
    g.addColorStop(1, 'rgba(112,72,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const [x0, x1] of [[0, 0.055], [1, 0.945]]) { // browned where the air gets at it
    const g = ctx.createLinearGradient(x0 * w, 0, x1 * w, 0);
    g.addColorStop(0, 'rgba(70,40,14,.42)');
    g.addColorStop(1, 'rgba(70,40,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  for (const [y0, y1] of [[0, 0.06], [1, 0.94]]) {
    const g = ctx.createLinearGradient(0, y0 * h, 0, y1 * h);
    g.addColorStop(0, 'rgba(70,40,14,.36)');
    g.addColorStop(1, 'rgba(70,40,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.save();
  ctx.filter = `blur(${2.2 * unit}px)`;
  ctx.strokeStyle = 'rgba(70,42,20,.1)';
  ctx.lineWidth = 3 * unit;
  for (let y = 130; y < 1290; y += 58) for (const x0 of [130, 1150]) for (let x = x0; x < x0 + 760; x += 34 + 24 * rng()) {
    ctx.beginPath();
    ctx.arc(x * unit, y * unit, (8 + 9 * rng()) * unit, rng() * 6, rng() * 6 + 3);
    ctx.stroke();
  }
  // where it was wet once: a tide's edge
  const edge = (k: number): void => {
    ctx.beginPath();
    ctx.moveTo(w, h * (0.52 - 0.03 * k));
    for (let i = 0; i <= 24; i++) {
      const s = i / 24;
      const a = (s * Math.PI) / 2;
      const r = (0.44 + 0.03 * k) * h * (1 + 0.1 * Math.sin(s * 9 + 1) + 0.05 * Math.sin(s * 23));
      ctx.lineTo(w - Math.sin(a) * r * 0.9, h - Math.cos(a) * r);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
  };
  ctx.filter = `blur(${3 * unit}px)`;
  ctx.fillStyle = 'rgba(104,70,30,.13)';
  edge(0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(84,50,20,.3)';
  ctx.lineWidth = 2.6 * unit;
  ctx.stroke();
  ctx.fillStyle = 'rgba(104,70,30,.07)';
  edge(2.4);
  ctx.fill();
  ctx.restore();
  for (const [x, y, r] of [[0.03, 0.93, 0.05], [0.975, 0.9, 0.055], [0.97, 0.08, 0.04]] as const) { // thumbs
    const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
    g.addColorStop(0, 'rgba(58,36,16,.34)');
    g.addColorStop(1, 'rgba(58,36,16,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x * w - r * w, y * h - r * w, 2 * r * w, 2 * r * w);
  }
  const gutter = ctx.createLinearGradient(w * 0.4, 0, w * 0.6, 0);
  gutter.addColorStop(0, 'rgba(44,26,10,0)');
  gutter.addColorStop(0.5, 'rgba(44,26,10,.68)');
  gutter.addColorStop(1, 'rgba(44,26,10,0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.4, 0, w * 0.2, h);
  ctx.strokeStyle = 'rgba(110,70,40,.17)'; // the lines it was ruled with, a dry point's
  ctx.lineWidth = 1.2 * unit;
  for (const x of [112, 884, 1166, 1938]) ctx.strokeRect(x * unit, 0, 0, h);
}

/** Draws on a page of `PAGE`'s measure, however many pixels it has. */
function onPage(ctx: CanvasRenderingContext2D, seed: number, draw: (pen: Quill, rng: Rng) => void): void {
  const rng = createRng(seed);
  parchment(ctx, rng, ctx.canvas.width / PAGE.wide);
  const pen = quill(PAGE.wide, Math.round(PAGE.high), seed + 1);
  draw(pen, rng);
  ctx.save();
  ctx.scale(ctx.canvas.width / PAGE.wide, ctx.canvas.height / PAGE.high);
  pen.soak(ctx);
  ctx.restore();
}

/** The book he had before him: the script and the wheel of stars on the left, the Elder Sign on the right. */
export function elderPages(ctx: CanvasRenderingContext2D): void {
  onPage(ctx, 1908, (pen, rng) => {
    const [hand, red] = [scribe(pen, rng), scribe(pen, rng, true)];
    red.line(150, 860, 84, 58, 7.5);
    for (const y of [176, 236, 296, 356]) hand.line(122, 884, y, 40, 5.2, 0.004);
    wheel(pen, rng, 318, 640, 200);
    for (let y = 450; y < 860; y += 60) hand.line(556, 884, y, 40, 5.2, 0.004);
    pen.dip(0.9);
    moons(pen, 170, 830, 916, 25, 2.4);
    for (const y of [982, 1042, 1102, 1162, 1222]) hand.line(122, 884, y, 40, 5.2, 0.004);
    pen.dip(0.7);
    cone(pen, 54, 1130, 40, 2.6);
    whorl(pen, 50, 420, 32, 3);

    const [x, y] = [1552, 556];
    pen.dip(0.75);
    compass(pen, x, y, 392, 4.4, 1);
    compass(pen, x, y, 382, 1.8, 3);
    compass(pen, x, y, 322, 3, 5);
    ringed(pen, rng, x, y, 352, 44, 5, 38);
    pen.dip(0.5);
    pen.line([[x, y - 318], [x, y + 318]], 1.1); // what it was laid out by
    pen.line([[x - 318, y], [x + 318, y]], 1.1);
    pen.line(arc(x, y, 236, 0, TURN, 236, 90), 1);
    elderSign(pen, rng, x, y + 282, 418, 50);
    pen.dip(0.95, true);
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (TURN / 4);
      pen.dot(x + Math.cos(a) * 284, y + Math.sin(a) * 284, 7);
      pen.line(arc(x + Math.cos(a) * 284, y + Math.sin(a) * 284, 16, 0, TURN, 16, 24), 2);
    }
    pen.dip(0.85);
    starStone(pen, 1212, 1010, 52, 4);
    lobedEye(pen, 1892, 1004, 48, 4);
    for (const line of [1030, 1086]) hand.line(1290, 1816, line, 36, 4.6, -0.004);
    for (const line of [1150, 1208, 1266]) hand.line(1166, 1938, line, 38, 5, -0.004);
  });
}

/** The other one: lines of script with their drawings, and nine lesser signs in their squares. */
export function lesserPages(ctx: CanvasRenderingContext2D): void {
  onPage(ctx, 1913, (pen, rng) => {
    const [hand, red] = [scribe(pen, rng), scribe(pen, rng, true)];
    red.line(122, 640, 90, 50, 6.5);
    for (let y = 172; y < 1270; y += 60) hand.line(y > 460 && y < 940 ? 520 : 122, 884, y, 40, 5.2, -0.003);
    pen.dip(0.9);
    cone(pen, 304, 742, 162, 4.6);
    const signs = [[1, starStone], [3, lobedEye], [5, globes], [7, whorl], [2, lidded]] as const;
    for (let i = 0; i < 9; i++) {
      const [x, y] = [1296 + (i % 3) * 258, 280 + Math.floor(i / 3) * 388];
      pen.dip(0.6);
      pen.line([[x - 118, y - 122], [x + 118, y - 122], [x + 118, y + 122], [x - 118, y + 122], [x - 118, y - 122]], 2);
      pen.dip(0.95);
      const drawn = signs.find(([at]) => at === i)?.[1];
      if (i === 4) elderSign(pen, rng, x, y + 98, 146, 22);
      else if (drawn) drawn(pen, x, y, i === 2 ? 80 : 88, 6);
      else mark(pen, SCRIPT[i === 6 ? 14 : i * 2], x - 84, y - 84, 168, 11);
      hand.line(x - 112, x + 122, y + 146, 34, 4.4);
      red.line(x - 112, x - 60, y - 168, 32, 4.4);
    }
  });
}
