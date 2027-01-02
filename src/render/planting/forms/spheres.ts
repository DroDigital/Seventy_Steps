/**
 * What grows in the Gate of Spheres (2027-01-02; docs/FLORA_OUTER.md): one family, which knows one shape. "A congeries of iridescent globes", and the "great masses of toweringly overarching growths" are made of
 * them as well: strings of globes, each a little larger than the one before, that go up out of black water and bend over under the last; spirals of them on the ground; heaps, like spawn; globes on stalks that
 * hold others; pins with a drop at the end; pads with a bead of water in them. Black glass with an oil's film: pearl and teal, and a breath of rose and of gold. A light goes up each string, globe by globe, in
 * order (data/plantWays.ts `counted`: a bough's own phase is a globe's place along its string). Each is one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { hex, layOut, lit, mixed, type Brush, type Pen, type Point, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';
import { turned, type Ring } from '../turned';

const [BLACK, DEEP, TEAL, PEARL] = [hex('#0b1215'), hex('#17292d'), hex('#4f8085'), hex('#dbe6e4')];
const GROUND = hex('#3a4a4a'); // (wet slab: what a globe's lower half gives back)
const [ROSE, GOLD, GREEN] = [hex('#9c5e52'), hex('#ab8f45'), hex('#48665a')]; // (the colours of the film on Yog-Sothoth's own globes, less the violet: shaders/globes.ts)

const TURN = Math.PI * 2;
const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();

/** The film's colours in their order: what one layer more of it does. */
const film = (x: number): RGB => {
  const at = (((x % 1) + 1) % 1) * 5;
  const of = [TEAL, ROSE, GOLD, GREEN, DEEP, TEAL] as const;
  return mixed(of[Math.floor(at)]!, of[Math.floor(at) + 1]!, at % 1);
};

/** A globe of black glass as it is seen, its middle at (0, 0) and its rim at 1: dark to look into, the film at its edge, the sky small at its top, and a light on its shoulder. */
function glass(x: number, y: number, own: number, deep = 1): RGB {
  const d = Math.min(1, Math.hypot(x, y));
  const run = clouds(x * 40 + own * 300 + 300, y * 62 + own * 170 + 300, 34, 5);
  const rim = ramp(0.5, 0.97, d);
  let c = mixed(mixed(BLACK, DEEP, 0.4 + 0.6 * ramp(-0.6, 0.5, -y)), film(run * 1.5 + own + d * 0.55), 0.14 + 0.62 * rim);
  c = lit(c, 1 - 0.42 * ramp(0.62, 0.76, d) * ramp(0.9, 0.78, d));
  const sky = ramp(0.34, 0.12, Math.abs(Math.hypot(x, (y + 0.1) * 0.92) - 0.72)) * ramp(0.1, 0.62, y);
  c = mixed(c, mixed(TEAL, PEARL, 0.62), 0.6 * sky);
  const spot = Math.hypot(x + 0.36, y - 0.42);
  c = mixed(c, PEARL, ramp(0.17, 0.07, spot) + 0.25 * ramp(0.12, 0.05, Math.hypot(x - 0.44, y + 0.5)));
  return lit(c, deep * (0.82 + 0.26 * (y * 0.5 + 0.5)));
}

const SIZES = {
  string: [256, 512], tower: [256, 512],
  skin: [256, 256], beads: [256, 256], pad: [256, 256], heap: [256, 256], pins: [256, 256], pool: [256, 256], lens: [256, 256], spiral: [256, 256],
  stalk: [64, 256], globe: [128, 128], drop: [64, 64], foot: [64, 64],
} as const;
const SHEET = layOut(SIZES);

/** Draws one globe where it lies, over what is there. */
const ball = (p: Pen, x: number, y: number, r: number, own: number, deep = 1): void => void p.disc([x, y], r, (out, a) => glass(Math.sin(a) * out, Math.cos(a) * out, own, deep));

/** The places of a string's globes: each a little larger than the one before, each against the last. `bend`: how far over it goes; 1 high. */
interface Bead {
  readonly p: V3;
  readonly r: number;
  /** Its place in the string, 0..1. */
  readonly at: number;
}
function stringOf(many: number, grows: number, bend: number, aside: number, own: number): Bead[] {
  const radii = Array.from({ length: many }, (_, k) => grows ** k);
  const all = radii.reduce((s, r) => s + 2 * r, 0);
  const beads: { x: number; y: number; z: number; r: number }[] = [];
  let [x, y, z, gone] = [0, 0, 0, 0];
  for (const r of radii) { // it goes up, leaning a little, and the heavier it is the more it goes over
    const t = (gone + r) / all;
    const a = bend * t ** 1.9 + 0.1 * Math.sin(t * 5 + own);
    const b = aside * Math.sin(t * 3.6 + own * 2);
    const step = (k: number): void => {
      x += Math.sin(b) * k;
      y += Math.cos(a) * Math.cos(b) * k;
      z += Math.sin(a) * k;
    };
    step(r);
    beads.push({ x, y, z, r });
    step(r);
    gone += 2 * r;
  }
  const top = Math.max(...beads.map((b) => b.y + b.r));
  return beads.map((b, k) => ({ p: v(b.x / top, b.y / top, b.z / top), r: (b.r / top) * 1.03, at: k / (many - 1) }));
}

function paint(b: Brush): void {
  const r = createRng(77013);
  b.wither = hex('#3c4a4a');
  painted(b, 'skin', (x, y) => { // the film on a globe laid open, its foot below: dark, and round it the bands run and pool; at its top the sky
    const [u, t] = [x / 256, y / 256];
    const wrap = (s: number): number => clouds(300 + Math.cos(u * TURN) * 46, 300 + Math.sin(u * TURN) * 46 + y * 1.1, s, 9); // (no seam where it meets itself)
    const run = wrap(40) * 1.7 + t * 1.3;
    const band = ramp(0.35, 0.75, wrap(64));
    const c = mixed(mixed(BLACK, mixed(DEEP, GROUND, ramp(0.5, 0.2, t) * 0.55), 0.3 + 0.7 * Math.max(t, ramp(0.1, 0.3, t) * 0.8)), film(run * 0.95), (0.14 + 0.44 * band) * (0.3 + 0.7 * ramp(0.15, 0.85, t))); // (its lower half has more of the ground in it than of the film)
    const cap = ramp(0.74, 0.93, t) * (0.55 + 0.45 * ramp(0.3, 0.6, wrap(30)));
    const glint = ramp(0.045, 0.02, Math.hypot((u - 0.3) * 1.5, t - 0.74)) + ramp(0.035, 0.015, Math.hypot((u - 0.78) * 1.5, t - 0.7));
    return [mixed(mixed(c, mixed(TEAL, PEARL, 0.55), 0.55 * cap), PEARL, glint), 1];
  });
  painted(b, 'foot', (x, y) => { // where a globe lies the stone is wet and has no light
    const d = Math.hypot(x, y) / 31;
    const edge = 0.84 + 0.16 * clouds(x + 90, y + 90, 9, 41);
    return d > edge ? null : [lit(mixed(BLACK, DEEP, 0.5 * ramp(0.7, 1, d)), 0.8), ramp(1, 0.66, d / edge)];
  }, [32, 32], 32);
  ball(b.pen('globe'), 64, 64, 62, 0.2);
  ball(b.pen('drop'), 32, 32, 30, 0.55, 1.1);
  const lens = b.pen('lens'); // a globe looked into, and in it others, and in the largest of those one more
  lens.disc([128, 128], 124, (out, a) => mixed(glass(Math.sin(a) * out, Math.cos(a) * out, 0.7), DEEP, 0.5 * ramp(0.75, 0.3, out)));
  for (const [x, y, s, o] of [[110, 104, 50, 0.1], [172, 142, 30, 0.4], [118, 176, 25, 0.9], [70, 148, 19, 0.6], [158, 84, 17, 0.3], [150, 190, 12, 0.8], [188, 104, 11, 0.2]] as const) ball(lens, x, y, s, o, 1.18);
  ball(lens, 100, 96, 17, 0.45, 1.3);
  const scattered = (p: Pen, at: Point, out: number, sizes: readonly [number, number], tries: number, deep: (d: number) => number): void => { // globes laid against each other and never through: the great first
    const had: [number, number, number][] = [];
    for (let k = 0; k < tries; k++) {
      const s = sizes[1] + (sizes[0] - sizes[1]) * (1 - k / tries) ** 2.2;
      const [a, d] = [r() * TURN, Math.sqrt(r()) * out];
      const [x, y] = [at[0] + Math.sin(a) * d, at[1] + Math.cos(a) * d];
      if (d + s > out + sizes[1] || had.some(([p0, p1, q]) => Math.hypot(p0 - x, p1 - y) < (q + s) * 0.9)) continue;
      had.push([x, y, s]);
      ball(p, x, y, s, r(), deep(d / out));
    }
  };
  const beads = b.pen('beads'); // what closes the ground: beads, in their own dark
  beads.disc([128, 128], 112, (out, a) => lit(mixed(BLACK, DEEP, 0.5 + 0.5 * Math.sin(a * 13 + out * 30)), 0.9));
  scattered(beads, [128, 128], 124, [23, 4.5], 900, (d) => 1.02 - 0.24 * d);
  painted(b, 'pad', (x, y) => { // a leaf that lies on what is black: rings in it, one for every one it has counted, a raised rim, a split
    const d = Math.hypot(x, y) / 126;
    const a = Math.atan2(x, y);
    if (d > 0.97 + 0.03 * Math.sin(a * 3) || (Math.abs(a - 0.5) < 0.1 && d > 0.3)) return null;
    const ring = Math.abs(((d * 7 + 0.12 * Math.sin(a * 2)) % 1) - 0.5) * 2;
    const c = mixed(mixed(BLACK, DEEP, 0.8), film(d * 1.6 + clouds(x + 300, y + 300, 70, 3) * 0.8), 0.2 + 0.3 * ring);
    return [lit(mixed(c, PEARL, 0.55 * ramp(0.86, 0.95, d)), (0.72 + 0.34 * ring) * (1 - 0.25 * ramp(0.8, 0.86, d) * ramp(0.92, 0.87, d))), 1];
  }, [128, 128], 128);
  painted(b, 'pool', (x, y) => { // black water, and in it a sky that is not over it
    const d = Math.hypot(x, y) / 126;
    const a = Math.atan2(x, y);
    const rim = 0.93 + 0.05 * Math.sin(a * 2 + 1) + 0.02 * Math.sin(a * 5);
    if (d > rim) return null;
    const q = d / rim;
    const wave = ramp(0.06, 0.015, Math.abs(q - 0.62 - 0.02 * Math.sin(a * 3))) * 0.3 + ramp(0.05, 0.01, Math.abs(q - 0.3)) * 0.34;
    const sheen = ramp(0.52, 0.8, clouds(x + 300, y * 2.4 + 300, 80, 21));
    const c = mixed(mixed(BLACK, DEEP, 0.25 + 0.5 * sheen), film(q * 2.2 + 0.2), 0.34 * ramp(0.8, 0.97, q) + wave);
    return [mixed(c, PEARL, 0.5 * ramp(0.955, 0.985, q) * (0.5 + 0.5 * Math.sin(a + 0.6))), 1];
  }, [128, 128], 128);
  const heap = b.pen('heap');
  heap.disc([128, 20], 100, () => lit(BLACK, 1), 0.5);
  for (const [x, y, s] of [[70, 92, 34], [186, 84, 38], [124, 128, 44], [36, 44, 30], [220, 40, 29], [150, 60, 52], [92, 40, 44], [188, 24, 26], [60, 14, 22], [126, 12, 24]] as const) ball(heap, x, y, s, r(), 0.72 + 0.34 * (y / 128));
  const stalk = b.pen('stalk');
  stalk.stroke([[32, -4], [32, 260]], () => 30, (t, s) => mixed(mixed(BLACK, DEEP, t), mixed(TEAL, PEARL, 0.4 + 0.4 * t), ramp(0.34, 0.1, Math.abs(s + 0.34)) * 0.75 + ramp(0.86, 1, s) * 0.4));
  const pins = b.pen('pins');
  for (let k = 0; k < 15; k++) {
    const x = 20 + k * 15.4 + between(r, -4, 4);
    const [h, s] = [between(r, 96, 228), between(r, 8, 15)];
    const top: Point = [x + between(r, -9, 9), h];
    pins.stroke([[x, -4], [x + 2, h * 0.5], top], () => 2.6, (t, q) => mixed(lit(DEEP, 1.2), mixed(TEAL, PEARL, 0.5), q > 0 ? 0.2 + 0.4 * t : 0.5 * t));
    ball(pins, top[0], Math.min(top[1], 254 - s), s, r(), 1.1);
  }
  const drawn = (p: Pen, beads2: readonly Bead[], x: number, wide: number, high: number, turn: number): void => {
    for (const q of beads2) ball(p, x + (q.p.z * turn + q.p.x * 0.4) * wide, q.p.y * high + 3, q.r * high, q.at * 0.7, 0.8 + 0.3 * q.at);
  };
  const string = b.pen('string');
  drawn(string, stringOf(12, 1.17, 2.5, 0.1, 1), 44, 470, 470, 1);
  const tower = b.pen('tower');
  drawn(tower, stringOf(13, 1.15, 1.7, 0.1, 2), 26, 440, 480, 1);
  drawn(tower, stringOf(9, 1.2, 2.3, 0.1, 4), 128, 250, 262, -1);
  const spiral = b.pen('spiral');
  for (const q of whorlOf(13, 1.2, 0.3)) ball(spiral, 128 + q.p.x * 40, 124 + q.p.z * 40, q.r * 40, q.at, 0.9 + 0.25 * q.at);
  b.mottle();
}

/** A spiral of them on the ground, each larger than the last and laid against it. Its greatest is one high. */
function whorlOf(many: number, grows: number, own: number): Bead[] {
  const out: Bead[] = [];
  let a = own * TURN;
  for (let k = 0; k < many; k++) {
    const r = grows ** k;
    const d = r * 2.35 + 0.4;
    out.push({ p: v(Math.sin(a) * d, r * 0.42, Math.cos(a) * d), r, at: k / (many - 1) });
    a += (r + r * grows) / (d * 1.06);
  }
  const k = 1 / (out[out.length - 1]!.r * 1.42);
  return out.map((q) => ({ p: v(q.p.x * k, q.p.y * k, q.p.z * k), r: q.r * k, at: q.at }));
}

/** A globe's side, from its foot to its crown, in `n` steps. */
const side = (r: number, n: number, sunk = 0): Ring[] => Array.from({ length: n + 1 }, (_, k) => {
  const a = -Math.PI / 2 + sunk + ((Math.PI - sunk) * k) / n;
  return [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r] as const;
});

interface Look {
  readonly fine: number;
  readonly light?: number;
  readonly heart?: number;
  readonly at?: number;
  readonly bob?: number;
  readonly cell?: 'skin' | 'lens';
  readonly sunk?: number;
  readonly flex?: number;
}
/** One globe in the round. */
function globe(b: Sprout, p: V3, r: number, rng: Rng, o: Look): void {
  const turn = rng();
  turned(b, SHEET, p, side(r, o.fine < 5 ? 2 : o.fine < 7 ? 3 : o.fine < 10 ? 5 : 6, o.sunk), o.fine, {
    cell: o.cell ?? 'skin', map: o.cell === 'lens' ? (u, t) => [0.5 + (Math.abs(((u * 2 + 0.5) % 2) - 1) - 0.5) * 0.98 * (1 - Math.abs(t * 2 - 1) ** 2) ** 0.5, 0.5 + (t - 0.5) * 0.98] : (u, t) => [(u + turn) % 1 || (u > 0 ? 1 : 0), t * 0.98],
    light: (_, t) => (o.light ?? 1) * (0.66 + 0.5 * t), up: 0.2, flex: o.flex ?? 1, whole: p.y, bough: [o.bob ?? 0, o.bob ?? 0], phase: Math.min(0.996, o.at ?? 0), heart: o.heart ?? 0,
  });
}
/** The wet dark it lies in, a little broader than it is. */
const wet = (b: Sprout, p: V3, r: number): void => void b.face(v(p.x, 0.035, p.z), v(0, 1, 0), r * 1.34, 'foot', { normal: v(0, 1, 0), flex: 0 });
/** And one from far off: a picture of it, upright. */
const shown = (b: Sprout, p: V3, r: number, yaw: number, o: Make = {}): void => void b.strip([plus(p, v(0, 1, 0), -r), plus(p, v(0, 1, 0), r)], () => r, bearing(yaw + Math.PI / 2), 'globe', { light: [0.5, 0.68], normal: unit(v(Math.sin(yaw) * 0.6, 0.8, Math.cos(yaw) * 0.6)), ...o });

const LIT = 0.5; // how far a globe shines of itself when the light is in it

const strung = (many: readonly number[], grows: readonly number[], bend: readonly number[], cell: 'string' | 'tower', half: number, leads: number): Form => ({
  make(b, level, r, n) {
    if (level === 2) {
      const s = n % 2 ? -1 : 1;
      b.strip([v(half * 0.62 * s, -0.01, 0), v(half * 0.62 * s, 1.07, 0)], () => half, v(1, 0, 0), cell, { u: s > 0 ? [0, 1] : [1, 0], normal: v(0, 0.7, 0.7), light: [0.8, 1.05], heart: [0.03, 0.06], phase: 0.5 });
      b.strip([v(0, -0.01, half * 0.62), v(0, 1.07, half * 0.62)], () => half, v(0, 0, 1), cell, { normal: v(0.7, 0.7, 0), light: [0.8, 1.05], heart: [0.03, 0.06], phase: 0.5 });
      return;
    }
    for (let q = 0; q < leads; q++) {
      const s = q === 0 ? 1 : between(r, 0.42, 0.66);
      const yaw = q === 0 ? 0 : between(r, 1.6, 4.6);
      const [c, d] = [Math.cos(yaw), Math.sin(yaw)];
      const from = q === 0 ? v(0, 0, 0) : v(between(r, -0.12, 0.12), 0, between(r, -0.12, 0.04));
      const beads = stringOf(many[n % many.length]! - (q ? 3 : 0), grows[n % grows.length]!, bend[n % bend.length]!, (r() < 0.5 ? -1 : 1) * between(r, 0.12, 0.34), r() * 6);
      for (const e of beads) {
        const p = v(from.x + (e.p.x * c + e.p.z * d) * s, e.p.y * s, from.z + (e.p.z * c - e.p.x * d) * s);
        const size = e.r * s;
        if (level === 0) globe(b, p, size, r, { fine: size > 0.07 ? 12 : size > 0.035 ? 9 : 6, at: e.at, heart: LIT, bob: 0.1 + 0.6 * e.at, light: 0.8 + 0.28 * e.at });
        else if (size > 0.055) globe(b, p, size, r, { fine: 6, at: e.at, heart: LIT, bob: 0.1 + 0.6 * e.at, light: 0.8 + 0.28 * e.at });
        else shown(b, p, size * 1.05, 0.6 + e.at * 2.2, { phase: Math.min(0.996, e.at), heart: [LIT, LIT], bough: [0.1 + 0.6 * e.at, 0.1 + 0.6 * e.at], light: [0.5, 0.7] });
      }
    }
  },
  variants: [5, 3, 2], bows: true, casts: true, uneven: 0.12,
});

/** As high as a man and over: one heavy string, or one and a lesser. */
const string = strung([13, 12, 14, 11], [1.15, 1.17, 1.14], [2.3, 2.6, 1.9, 2.45], 'string', 0.27, 1);
/** And those that go over everything. */
const tower = strung([18, 17, 20], [1.118, 1.128, 1.108], [2.0, 2.45, 1.6], 'tower', 0.27, 2);

const sprig: Form = { // knee high: three or four short ones from a foot
  make(b, level, r, n) {
    if (level === 2) {
      b.strip([v(0, -0.02, 0), v(0, 1, 0)], () => 0.56, bearing(n), 'pins', { light: [0.8, 1.05], heart: [0.02, 0.05], phase: 0.5 });
      return;
    }
    const many = 3 + (n % 2);
    const turn = r() * TURN;
    for (let q = 0; q < many; q++) {
      const yaw = turn + (q / many) * TURN + between(r, -0.3, 0.3);
      const s = q === 0 ? 1 : between(r, 0.5, 0.86);
      const [c, d] = [Math.cos(yaw), Math.sin(yaw)];
      for (const e of stringOf(level === 0 ? 7 : 5, level === 0 ? 1.27 : 1.42, between(r, 1.5, 2.3), 0.1, r() * 6)) {
        const p = v((e.p.x * c + e.p.z * d) * s + d * 0.05, e.p.y * s, (e.p.z * c - e.p.x * d) * s + c * 0.05);
        if (level === 0) globe(b, p, e.r * s, r, { fine: e.r * s > 0.1 ? 8 : e.r * s > 0.06 ? 6 : 4, at: e.at, heart: LIT, bob: 0.3 * e.at, light: 0.84 + 0.2 * e.at });
        else shown(b, p, e.r * s, yaw + 1, { phase: Math.min(0.996, e.at), heart: [LIT, LIT] });
      }
    }
  },
  variants: [5, 3, 2], casts: true, uneven: 0.14,
};

const whorl: Form = { // laid out on the ground, as a snail's shell is
  make(b, level, r, n) {
    if (level === 2) {
      b.face(v(0, 0.3, 0), v(0.05, 1, 0.1), 1.9, 'spiral', { normal: v(0, 1, 0), flex: 0, heart: [0.04, 0.04], phase: 0.5 }, n);
      return;
    }
    const beads = whorlOf(level === 0 ? 13 - (n % 3) : 8, level === 0 ? 1.2 : 1.36, r());
    if (level === 0) for (const e of beads) if (e.r > 0.14) wet(b, e.p, e.r);
    for (const e of beads) globe(b, v(e.p.x, e.p.y * 0.78, e.p.z), e.r, r, { fine: level === 0 ? (e.r > 0.3 ? 12 : e.r > 0.14 ? 9 : 6) : e.r > 0.3 ? 8 : 5, at: e.at, heart: LIT * 0.8, light: 0.84 + 0.24 * e.at, sunk: 0.5, flex: 0 });
  },
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.12,
};

const heap: Form = { // spawn
  make(b, level, r, n) {
    if (level === 2) {
      b.strip([v(0, -0.06, 0), v(0, 1.02, 0)], () => 0.95, bearing(n * 1.4), 'heap', { light: [0.7, 1.05], flex: 0 });
      return;
    }
    const many = level === 0 ? 9 + (n % 4) : 5;
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const s = k === 0 ? 0.52 : between(r, 0.17, 0.42) * (1 - 0.3 * (k / many));
      const a = turn + k * 2.4;
      const d = k === 0 ? 0 : between(r, 0.5, 0.64) + 0.42 * Math.sqrt(k / many);
      const on = k > 6 ? 0.34 : 0; // (some on the others' shoulders)
      const at = v(Math.sin(a) * d * (on ? 0.55 : 1), s * 0.52 + on * 0.9 + (k === 0 ? 0.1 : 0), Math.cos(a) * d * (on ? 0.55 : 1));
      if (level === 0 && !on) wet(b, at, s);
      globe(b, at, s, r, { fine: level === 0 ? (s > 0.4 ? 11 : s > 0.24 ? 8 : 6) : 6, at: k / many, heart: 0.16, light: 0.78 + 0.3 * (s / 0.5), sunk: 0.3, flex: 0.1 });
    }
  },
  variants: [5, 3, 2], uneven: 0.16,
};

const lens: Form = { // one on a stalk, and in it others
  make(b, level, r, n) {
    const s = 0.2 + 0.03 * (n % 3);
    const top = v(0.06 * (n % 2 ? 1 : -1), 1 - s, 0.05);
    if (level === 2) {
      b.strip([v(0, 0, 0), v(0, 1 - s, 0)], () => 0.03, v(1, 0, 0), 'stalk', { light: [0.6, 1] });
      b.strip([v(0, 1 - 2 * s, 0), v(0, 1, 0)], () => s, v(1, 0, 0), 'lens', { light: [0.9, 1.05], heart: [0.05, 0.05], phase: 0.5 });
      return;
    }
    b.tube([v(0, -0.02, 0), v(-top.x * 0.4, 0.34, 0.03), v(top.x * 0.4, 0.66, 0), v(top.x, 1 - 1.9 * s, top.z)], (t) => 0.03 - 0.014 * t, level === 0 ? 5 : 3, 'stalk', { light: [0.5, 1.05] });
    globe(b, top, s, r, { fine: level === 0 ? 14 : 7, cell: 'lens', at: 0.9, heart: 0.3, bob: 0.4, light: 1.05 });
    const buds = level === 0 ? 5 : 2;
    for (let k = 0; k < buds; k++) { // and up its stalk those that will be
      const h = 0.1 + 0.52 * (k / buds);
      const e = 0.032 + 0.03 * (k / buds);
      const a = r() * TURN;
      globe(b, v(Math.sin(a) * (0.03 + e * 0.8), h, Math.cos(a) * (0.03 + e * 0.8)), e, r, { fine: level === 0 ? 7 : 5, at: k / buds, heart: LIT });
    }
  },
  variants: [4, 3, 2], stiff: true, casts: true, uneven: 0.12,
};

const pins: Form = { // hair, with a drop at the end of each
  make(b, level, r, n) {
    if (level > 0) {
      const many = level === 1 ? 2 : 1;
      for (let k = 0; k < many; k++) b.card(v(0, -0.03, 0), n + k * 1.6, 1.02, 0.08, level === 1 ? 0.62 : 0.8, 'pins', 1, { light: [0.55, 1.1], heart: [0, 0.06], phase: 0.5 });
      return;
    }
    const many = 8 + (n % 4);
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const a = turn + k * 2.4;
      const [h, d] = [k === 0 ? 1 : between(r, 0.5, 0.95), 0.05 + 0.34 * Math.sqrt(k / many)];
      const e = between(r, 0.042, 0.075);
      const foot = v(Math.sin(a) * d * 0.5, -0.02, Math.cos(a) * d * 0.5);
      const top = v(Math.sin(a) * d * 1.5, h - e, Math.cos(a) * d * 1.5);
      b.strip([foot, v((foot.x + top.x) * 0.42, h * 0.55, (foot.z + top.z) * 0.42), top], (t) => 0.013 - 0.005 * t, bearing(a + 1.2), 'stalk', { light: [0.5, 1.1], phase: h, heart: [0, 0.05] });
      globe(b, top, e, r, { fine: 6, at: (k + 1) / (many + 1), heart: LIT * 0.6, bob: 0.25 });
    }
  },
  variants: [6, 3, 2], uneven: 0.16,
};

const tips: Form = { // and the shortest of it, no higher than the ankle
  make(b, level, r, n) {
    if (level > 0) {
      b.card(v(0, -0.03, 0), n, 1.02, 0.08, level === 1 ? 0.8 : 1, 'pins', 1, { light: [0.55, 1.1], heart: [0, 0.06], phase: 0.5 });
      return;
    }
    const many = 5 + (n % 3);
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const a = turn + k * 2.4;
      const [h, d] = [k === 0 ? 1 : between(r, 0.45, 0.95), 0.1 + 0.8 * Math.sqrt(k / many)];
      const e = between(r, 0.07, 0.12);
      const top = v(Math.sin(a) * d * 1.2, h - e, Math.cos(a) * d * 1.2);
      b.strip([v(Math.sin(a) * d, -0.02, Math.cos(a) * d), top], () => 0.02, bearing(a + 1.2), 'stalk', { light: [0.5, 1.1], phase: h });
      globe(b, top, e, r, { fine: 4, at: (k + 1) / (many + 1), heart: 0.1, light: 0.74, bob: 0.25 });
    }
  },
  variants: [6, 2, 2], uneven: 0.18,
};

const pads: Form = { // leaves on black water, a bead on each
  make(b, level, r, n) {
    const many = level === 0 ? 3 + (n % 3) : level === 1 ? 2 : 1;
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const a = turn + k * 2.3;
      const s = k === 0 ? 1.5 : between(r, 0.65, 1.1);
      const d = k === 0 ? 0 : (1.5 + s) * between(r, 0.86, 1.02);
      const at = v(Math.sin(a) * d, 0.2 + 0.2 * (k % 2), Math.cos(a) * d);
      b.face(at, v(0.06 * Math.sin(a * 3), 1, 0.06 * Math.cos(a * 3)), s * (level === 2 ? 1.5 : 1), 'pad', { normal: v(0, 1, 0), flex: 0 }, a * 2);
      if (level === 0) globe(b, plus(at, v(0.3 * s * Math.sin(a * 5), s * 0.14, 0.3 * s * Math.cos(a * 5))), s * 0.24, r, { fine: 6, at: k / many, heart: 0.12, flex: 0 });
    }
  },
  variants: [4, 2, 1], uneven: 0.14,
};

const beads: Form = { // what closes the ground
  make(b, level, r, n) {
    const a = r() * TURN;
    b.face(v(0, 0.16, 0), v(0.08 * Math.sin(a), 1, 0.08 * Math.cos(a)), 1.7, 'beads', { normal: v(0, 1, 0), flex: 0, light: [0.94, 1] }, a);
    if (level > 0) return;
    const many = 4 + (n % 3);
    for (let k = 0; k < many; k++) {
      const [w, d] = [a + k * 2.4, 1.3 * Math.sqrt((k + 0.4) / many)];
      const s = between(r, 0.18, 0.44) * (k === 0 ? 1.2 : 0.7);
      globe(b, v(Math.sin(w) * d, 0.16 + s * 0.3, Math.cos(w) * d), s, r, { fine: s > 0.3 ? 6 : 5, at: k / many, heart: 0.07, light: 0.86, sunk: 0.5, flex: 0 });
    }
  },
  variants: [6, 2, 2], uneven: 0.18,
};

const pool: Form = { // a hand of black water, lying where there is nothing to hold it
  make(b, _level, r) {
    const a = r() * TURN;
    b.face(v(0, 0.35, 0), v(0, 1, 0), 9, 'pool', { normal: v(0, 1, 0), flex: 0 }, a);
  },
  variants: [3, 2, 1], uneven: 0.06,
};

export const SPHERES_FORMS: Family = {
  region: 'spheres',
  sheet: SHEET,
  paint,
  forms: { string, tower, sprig, whorl, heap, lens, pins, tips, pads, beads, pool },
  tones: [[0.94, 1, 1.02], [1.05, 1.01, 0.97]],
};
