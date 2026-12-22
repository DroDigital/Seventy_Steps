/**
 * Akeley's farmhouse and the Outer Ones' diggings under it ("The Whisperer in Darkness", 2026-12-12). The study: its far wall shelved
 * from floor to roof with the brain-cylinders of the Outer Ones' collection ("a row of a dozen or more" in the tale; here as many as the
 * wall holds, the men of Earth and of worlds beyond), their leads drooping to the machines; the prints of their claws across the floor
 * to the Morris-chair. The farmhouse's rooms: a lamp on its chain, a clock whose pendulum still swings, pots over a kitchen's middle,
 * harness in the barn, jars in the root cellar. Under them the Outer Ones' tunnels, strung with their cables and lit by their nodes,
 * fungus growing where they pass; a wheel turning over the outpost's well. Nothing here has a collider. Render only.
 */

import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import type { Side } from '../roomWalls';
import { ball, bx, cobwebs, dr, hsh, mul, pen, rod, sag, set, taper, turned, type Geo, type Pen } from './wakingBKit';

const PINE: Rgb = [0.45, 0.33, 0.22];
const STEEL: Rgb = [0.6, 0.62, 0.64];
const SOCKET: Rgb = [0.1, 0.1, 0.11];
const CABLE: Rgb = [0.09, 0.09, 0.1];
const NODE: Rgb = [0.72, 0.84, 0.95]; // their lights: a cold blue-white, no anomaly's hue
const JAR: readonly Rgb[] = [[0.6, 0.3, 0.18], [0.5, 0.5, 0.24], [0.34, 0.4, 0.2], [0.55, 0.2, 0.2]];
const FUNGUS: Rgb = [0.62, 0.46, 0.44]; // the Outer Ones are "pinkish", fungoid
const IRON: Rgb = [0.2, 0.19, 0.2];

/** The far wall of the study shelved from a hand over the floor to the roof with the cylinders, their sockets out, a few live; `half` metres to either side of its middle. */
function cylinderWall(p: Pen, half: number): void {
  const wood: Geo[] = [];
  const steel: Geo[] = [];
  const dark: Geo[] = [];
  const live: Geo[] = [];
  const rows = [1.05, 1.8, 2.55, 3.3, 4.05, 4.8];
  for (let s = -half; s <= half + 1e-6; s += 1.9) wood.push(bx(0.08, p.h - 0.4, 0.44, s, 0.3, 0.22, mul(PINE, 0.8))); // the uprights
  for (const y of rows) {
    wood.push(bx(half * 2 + 0.1, 0.05, 0.44, 0, y - 0.05, 0.22, PINE));
    for (let s = -half + 0.22; s < half - 0.1; s += 0.33) {
      if (Math.abs(((s + half) % 1.9) - 0) < 0.12) continue; // not through an upright
      const k = hsh(s * 7, y * 3);
      if (k < 0.08) continue; // a place empty
      const [r, h] = [0.12, 0.3];
      steel.push(dr(r, r, h, s, y, 0.22, mul(STEEL, 0.82 + 0.3 * hsh(y, s)), 10), dr(r * 1.05, r * 1.05, 0.02, s, y + h - 0.03, 0.22, mul(STEEL, 1.15), 10));
      for (const [sx, sy] of [[0, 0.21], [-0.045, 0.11], [0.045, 0.11]] as const) dark.push(ball(0.02, s + sx, y + sy, 0.22 + r * 0.98, SOCKET, 0.6, 0));
      if (k > 0.82) live.push(ball(0.012, s, y + 0.21, 0.22 + r * 1.12, NODE, 1, 0)); // a connexion live
    }
  }
  wood.push(bx(half * 2 + 0.3, 0.1, 0.5, 0, p.h - 0.12, 0.25, mul(PINE, 0.7))); // the cornice under the roof
  p.put('wood', ...wood.map((g) => p.onWall('v+', g, 0)));
  p.put('trim', ...steel.map((g) => p.onWall('v+', g, 0)), ...dark.map((g) => p.onWall('v+', g, 0)));
  p.put('glow', ...live.map((g) => p.onWall('v+', g, 0)));
}

/** The prints of the Outer Ones' claws: a pair of pincer-marks a stride, crossing the floor from `a` to `b`. */
function clawPrints(p: Pen, a: readonly [number, number], b: readonly [number, number], seed: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const g: Geo[] = [];
  for (let t = 0.5; t < len; t += 0.9) {
    const side = (Math.round(t / 0.9) % 2 ? 1 : -1) * 0.22;
    const [cx, cz] = [a[0] + ((b[0] - a[0]) * t) / len + Math.cos(turn) * side, a[1] + ((b[1] - a[1]) * t) / len - Math.sin(turn) * side];
    const c = mul([0.2, 0.17, 0.13], 0.8 + 0.3 * hsh(t, seed));
    for (const e of [-1, 1]) g.push(set(bx(0.05, 0.02, 0.2, e * 0.06, 0, 0, c).rotateY(e * 0.35), cx, 0, cz, turn)); // the two blades of a pincer
    g.push(set(bx(0.12, 0.02, 0.06, 0, 0, -0.12, mul(c, 0.9)), cx, 0, cz, turn));
  }
  p.put('trim', ...g);
}

/** A braided rag rug, oval, laid flat on the floor at (u, v): one low solid, its rings coloured by turns. */
function rug(p: Pen, u: number, v: number, rx: number, rz: number, turn = 0): void {
  const cs: Rgb[] = [[0.4, 0.2, 0.16], [0.3, 0.3, 0.26], [0.22, 0.26, 0.34], [0.46, 0.38, 0.24]];
  const pts: [number, number][] = [[0, 0.03]];
  for (let k = 1; k <= 6; k++) pts.push([k / 6, 0.03]);
  pts.push([1, 0]);
  const g = turned(pts.reverse(), 24, cs[0]!).toNonIndexed(); // (2026-12-14: from the rim in, so its faces look up: from the centre out they faced the floor, tests/dungeonView)
  const pos = g.getAttribute('position');
  const col = g.getAttribute('color');
  for (let i = 0; i < pos.count; i += 3) { // each face its ring's colour, by where its middle is
    const r = Math.hypot((pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3);
    const c = cs[Math.min(5, Math.floor(r * 6)) % 4]!;
    for (let j = 0; j < 3; j++) col.setXYZ(i + j, c[0], c[1], c[2]);
  }
  p.put('cloth', set(g.scale(rx, 1, rz), u, 0, v, turn));
}

/** An oil lamp on a chain from the roof at (u, v), its chimney's glow, swinging a little. */
function hangingLamp(p: Pen, u: number, v: number, drop: number, seed: number, lit = true): void {
  const top = p.h - 0.02;
  const y = top - drop;
  const g: Geo[] = [rod([u, top, v], [u, y + 0.3, v], 0.012, IRON, 4), dr(0.18, 0.05, 0.08, u, y + 0.22, v, [0.4, 0.34, 0.2], 10), dr(0.09, 0.12, 0.14, u, y, v, [0.38, 0.32, 0.2], 10), ...[-1, 1].map((e) => rod([u + e * 0.12, y + 0.25, v], [u + e * 0.09, y + 0.1, v], 0.008, IRON, 4))]; // the shade, and the font held under it by two wires
  p.move('wall', g, { pivot: [u, top, v], axis: [1, 0, 0.4], swing: 0.025, rate: 0.7 + 0.2 * hsh(seed, 1), phase: seed });
  if (lit) {
    p.move('glow', [dr(0.05, 0.04, 0.14, u, y + 0.08, v, [1, 0.78, 0.5], 8)], { pivot: [u, top, v], axis: [1, 0, 0.4], swing: 0.025, rate: 0.7 + 0.2 * hsh(seed, 1), phase: seed });
  }
}

/** A tall clock against a wall, its pendulum swinging behind the glass of its case. */
function clock(p: Pen, side: Side, s: number): void {
  const c = mul(PINE, 0.8);
  p.put('wood', ...[bx(0.56, 1.5, 0.3, 0, 0, 0.15, c), bx(0.62, 0.7, 0.34, 0, 1.5, 0.17, mul(c, 1.1)), taper(0.66, 0.36, 0.2, 0.36, 0.25, 0, 2.2, 0.17, mul(c, 1.15))].map((g) => p.onWall(side, g, s)));
  p.put('trim', p.onWall(side, dr(0.2, 0.2, 0.02, 0, 0, 0, [0.82, 0.78, 0.66], 16).rotateX(Math.PI / 2).translate(0, 1.85, 0.35), s), p.onWall(side, bx(0.4, 1.2, 0.02, 0, 0.18, 0.31, [0.05, 0.04, 0.035]), s));
  const [u, v] = p.wallAt(side, s, 0.33);
  const turn = { 'v-': 0, 'v+': Math.PI, 'u+': -Math.PI / 2, 'u-': Math.PI / 2 }[side];
  p.move('shine', [rod([u, 1.35, v], [u, 0.55, v], 0.01, [0.62, 0.5, 0.26], 4), set(dr(0.09, 0.09, 0.02, 0, 0, 0, [0.7, 0.56, 0.28], 12).rotateX(Math.PI / 2), u, 0.5, v, turn)], { pivot: [u, 1.35, v], axis: [Math.sin(turn), 0, Math.cos(turn)], swing: 0.12, rate: Math.PI, phase: 0 });
}

/** Framed pictures on a wall, dim: a print, a photograph of the hills, a sampler. */
function pictures(p: Pen, side: Side, n: number, seed: number): void {
  for (let k = 0; k < n; k++) {
    const s = -p.inner + 1.5 + (k + 0.5) * ((p.inner * 2 - 3) / n);
    if (!p.free(side, s, 0.5)) continue;
    const [w, h] = [0.5 + hsh(k, seed) * 0.4, 0.4 + hsh(seed, k) * 0.4];
    p.put('wood', p.onWall(side, bx(w + 0.08, h + 0.08, 0.04, 0, 1.55, 0.02, mul(PINE, 0.6)), s));
    p.put('trim', p.onWall(side, bx(w, h, 0.02, 0, 1.59, 0.05, mul([0.44, 0.42, 0.36], 0.6 + 0.4 * hsh(k, 3))), s));
  }
}

/** Their cables strung along a passage's roof, sagging from iron hooks, with a node of cold light every few metres. */
function cables(p: Pen, len: number, n: number, seed: number): void {
  const top = p.h - 0.15;
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * 0.35;
    for (let v = -len; v < len - 0.1; v += 3.2) {
      const v2 = Math.min(v + 3.2, len);
      sag(p, 'trim', [u, top, v], [u + 0.05, top, v2], 0.35 + 0.15 * hsh(k, v), 0.025, CABLE, seed + k * 13 + v, 0);
      p.put('trim', rod([u, top + 0.13, v], [u, top - 0.02, v], 0.02, IRON, 4));
    }
  }
  for (let v = -len + 2; v < len - 1; v += 4.5) {
    p.put('glow', ball(0.08, 0, top - 0.42, v, NODE, 1.3, 1));
    p.put('trim', dr(0.1, 0.06, 0.08, 0, top - 0.34, v, [0.3, 0.28, 0.26], 8));
  }
}

/** Pale fungus growing in shelves out of a wall where they have passed. */
function fungus(p: Pen, side: Side, s: number, y: number, n: number, seed: number): void {
  const g: Geo[] = [];
  for (let k = 0; k < n; k++) {
    const r = 0.12 + hsh(k, seed) * 0.22;
    g.push(ball(r, (hsh(seed, k) - 0.5) * 1.6, y + (hsh(k + 3, seed) - 0.5) * 1.4, r * 0.3, mul(FUNGUS, 0.75 + 0.4 * hsh(k, 9)), 0.35, 1));
  }
  p.put('cloth', ...g.map((q) => p.onWall(side, q, s)));
}

const study: RoomOwnFn = (x) => {
  const p = pen(x);
  cylinderWall(p, 11.5);
  for (const e of [-1, 1]) { // the leads from the shelves' middle drooping down to the machines (data/hallSetsEarth.ts: at 0.83 of the radius, 160 degrees from the way in)
    for (let k = 0; k < 3; k++) sag(p, 'trim', [e * (1.2 + k * 0.5), 2.0 + k * 0.6, p.inner - 0.3], [e * 6.4, 1.25, 17.6], 0.6 + k * 0.25, 0.03, CABLE, k * 5 + e, 0);
  }
  clawPrints(p, [1.4, -21], [0.6, 13.8], 3);
  clawPrints(p, [-2.2, -21], [-1.0, 13.6], 9);
  clawPrints(p, [6.8, 16.4], [1.2, 14.2], 5);
  rug(p, 0, 11.6, 2.2, 1.5);
  cobwebs(p, 8);
};

const parlour: RoomOwnFn = (x) => {
  const p = pen(x);
  hangingLamp(p, 0, 0, 1.4, 1);
  for (const side of ['u+', 'u-', 'v+', 'v-'] as const) if (p.free(side, -3.5, 0.6)) { clock(p, side, -3.5); break; }
  pictures(p, 'u+', 3, 2);
  pictures(p, 'u-', 3, 5);
  rug(p, 0, 0, 2.6, 1.8, 0.3);
};

const kitchen: RoomOwnFn = (x) => {
  const p = pen(x);
  const top = p.h - 0.02;
  p.put('beam', bx(3.2, 0.12, 0.12, 0, top - 1.2, 2.5, IRON), rod([-1.5, top, 2.5], [-1.5, top - 1.2, 2.5], 0.015, IRON, 4), rod([1.5, top, 2.5], [1.5, top - 1.2, 2.5], 0.015, IRON, 4)); // the pot-rack, on its chains
  for (let k = 0; k < 6; k++) { // pots and pans hung from it, stirring when anything passes
    const u = -1.3 + k * 0.52;
    const big = hsh(k, 2) < 0.5;
    const g: Geo[] = [rod([u, top - 1.18, 2.5], [u, top - 1.52, 2.5], 0.008, IRON, 4), big ? dr(0.16, 0.18, 0.2, u, top - 1.72, 2.5, [0.16, 0.15, 0.15], 10) : dr(0.13, 0.13, 0.04, u, top - 1.55, 2.5, [0.18, 0.17, 0.17], 10)];
    p.move('wall', g, { pivot: [u, top - 1.26, 2.5], axis: [1, 0, 0], swing: 0.04, rate: 1.1 + 0.2 * hsh(k, 5), phase: k * 1.3 });
  }
  for (let k = 0; k < 5; k++) { // bunches of herbs drying from the beam
    const u = -2.4 + k * 1.2;
    p.move('cloth', [rod([u, top, -2.4], [u, top - 0.5, -2.4], 0.006, [0.4, 0.36, 0.3], 4), taper(0.18, 0.18, 0.06, 0.06, 0.4, u, top - 0.9, -2.4, mul([0.36, 0.4, 0.24], 0.8 + 0.3 * hsh(k, 1)))], { pivot: [u, top, -2.4], axis: [1, 0, 0], swing: 0.03, rate: 0.8, phase: k });
  }
  hangingLamp(p, -3, -4.5, 1.6, 4, false);
  for (const side of ['u+', 'u-', 'v+', 'v-'] as const) if (p.free(side, 3, 0.8)) { pictures(p, side, 2, 7); break; }
};

const barn: RoomOwnFn = (x) => {
  const p = pen(x);
  const top = p.h - 0.02;
  for (const side of ['u+', 'u-'] as const) { // harness, collars and coils of rope on pegs along the walls
    for (let s = -5.5; s <= 5.5; s += 2.2) {
      if (!p.free(side, s, 0.6)) continue;
      p.put('wood', p.onWall(side, rod([0, 1.9, 0], [0, 1.9, 0.25], 0.03, PINE, 5), s));
      const collar = dr(0.32, 0.32, 0.1, 0, 0, 0, [0.28, 0.18, 0.12], 12).rotateX(Math.PI / 2).scale(1, 1.3, 1);
      p.put('cloth', p.onWall(side, hsh(s, 3) < 0.5 ? collar.translate(0, 1.5, 0.16) : dr(0.25, 0.25, 0.14, 0, 0, 0, [0.5, 0.42, 0.3], 12).rotateX(Math.PI / 2).translate(0, 1.6, 0.14), s));
      p.put('cloth', p.onWall(side, bx(0.06, 0.9, 0.02, 0.15, 0.95, 0.12, [0.24, 0.16, 0.1]), s));
    }
  }
  p.put('beam', bx(0.25, 0.25, p.inner * 2, 0, top - 0.6, 0, mul(PINE, 0.7))); // the hay-track's beam
  p.move('wall', [rod([0, top - 0.5, 1], [0, top - 2.6, 1], 0.012, [0.5, 0.42, 0.3], 4), dr(0.14, 0.14, 0.06, 0, 0, 0, IRON, 12).rotateX(Math.PI / 2).translate(0, top - 0.8, 1), taper(0.3, 0.1, 0.02, 0.1, 0.4, 0, top - 3.0, 1, IRON)], { pivot: [0, top - 0.72, 1], axis: [1, 0, 0], swing: 0.06, rate: 0.6, phase: 1 }); // the pulley and the hay-fork on its rope
  hangingLamp(p, 2.5, -3, 1.8, 7);
  cobwebs(p, 6);
};

const rootCellar: RoomOwnFn = (x) => {
  const p = pen(x);
  for (const side of ['u+', 'u-', 'v+', 'v-'] as const) {
    for (let s = -5; s <= 5; s += 2.5) {
      if (!p.free(side, s, 1.1)) continue;
      const g: Geo[] = [];
      const jars: Geo[] = [];
      for (const y of [0.9, 1.5, 2.1]) {
        g.push(bx(2.2, 0.04, 0.3, 0, y, 0.15, mul(PINE, 0.75)));
        for (let k = 0; k < 7; k++) if (hsh(s + y, k) > 0.2) jars.push(dr(0.07, 0.07, 0.2, -0.95 + k * 0.32, y + 0.04, 0.15, mul(JAR[k % 4]!, 0.7), 8));
      }
      g.push(bx(0.06, 2.3, 0.3, -1.1, 0, 0.15, mul(PINE, 0.7)), bx(0.06, 2.3, 0.3, 1.1, 0, 0.15, mul(PINE, 0.7)));
      p.put('wood', ...g.map((q) => p.onWall(side, q, s)));
      p.put('trim', ...jars.map((q) => p.onWall(side, q, s))); // the preserves
    }
  }
  const top = p.h - 0.02;
  for (let k = 0; k < 6; k++) { // strings of onions from the joists
    const [u, v] = [-3 + k * 1.2, (k % 2 ? 1.5 : -1.5)];
    const g: Geo[] = [rod([u, top, v], [u, top - 1.1, v], 0.008, [0.5, 0.44, 0.3], 4)];
    for (let i = 0; i < 6; i++) g.push(ball(0.06, u + (i % 2 ? 0.05 : -0.05), top - 0.4 - i * 0.12, v, [0.6, 0.46, 0.26], 1.1, 1));
    p.move('cloth', g, { pivot: [u, top, v], axis: [1, 0, 0], swing: 0.03, rate: 0.7, phase: k });
  }
  cobwebs(p, 8);
};

/** A room of their diggings: cables down its roof, fungus on its walls. */
const diggings = (n: number, seed: number): RoomOwnFn => (x) => {
  const p = pen(x);
  const len = x.r.def.kind === 'corridor' ? 7.5 : p.inner - 0.5;
  cables(p, len, n, seed);
  for (const side of ['u+', 'u-'] as const) for (const s of [-4, 3.5]) if (p.free(side, s, 0.9)) fungus(p, side, s, 1.2 + hsh(s, seed), 7, seed + s);
};

/** The outpost: a gantry of their black metal across the roof over the well, a wheel turning slowly under it, its cable down into the well's black. */
const outpost: RoomOwnFn = (x) => {
  const p = pen(x);
  const top = p.h - 0.05;
  p.put('trim', bx(p.inner * 2, 0.3, 0.32, 0, top - 0.3, 0, mul(IRON, 0.8)), bx(0.32, 0.3, p.inner * 2, 0, top - 0.6, 0, mul(IRON, 0.75))); // two girders crossed under the roof
  for (const e of [-1, 1]) p.put('trim', rod([e * 0.5, top - 0.6, 0], [e * 0.12, top - 1.6, 0], 0.05, IRON, 5)); // the wheel's hangers
  const wheel: Geo[] = [dr(0.9, 0.9, 0.08, 0, 0, 0, mul(IRON, 1.2), 16).rotateX(Math.PI / 2).translate(0, top - 1.6, 0)];
  for (let k = 0; k < 6; k++) wheel.push(bx(0.06, 1.7, 0.06, 0, -0.85, 0, IRON).rotateZ((k / 6) * Math.PI).translate(0, top - 1.6, 0));
  p.move('trim', wheel, { pivot: [0, top - 1.6, 0], axis: [0, 0, 1], spin: 0.35 });
  p.put('trim', rod([0.88, top - 1.6, 0], [0.88, -5, 0], 0.025, CABLE, 4)); // its cable, down the shaft (the room's own well, world/dungeonParts.ts)
  p.put('glow', ball(0.12, 0, top - 0.85, 0, NODE, 1.2, 1));
  for (const side of ['u+', 'u-', 'v+', 'v-'] as const) if (p.free(side, 4.5, 0.9)) fungus(p, side, 4.5, 1.4, 8, 3);
};

/** The brain-cylinders' hall: a mass of their cables gathered over its middle and dropping to the shelves. */
const cylinders: RoomOwnFn = (x) => {
  const p = pen(x);
  const top = p.h - 0.1;
  p.put('trim', dr(0.5, 0.4, 0.6, 0, top - 0.6, 0, mul(IRON, 0.8), 10));
  p.put('glow', ball(0.22, 0, top - 0.75, 0, NODE, 0.8, 1));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    sag(p, 'trim', [Math.sin(a) * 0.4, top - 0.5, Math.cos(a) * 0.4], [Math.sin(a) * (p.inner - 0.4), 2.6 + hsh(k, 3) * 1.2, Math.cos(a) * (p.inner - 0.4)], 0.7, 0.025, CABLE, k, 0);
  }
  for (const side of ['u+', 'u-'] as const) if (p.free(side, -4, 0.9)) fungus(p, side, -4, 3.6, 6, 11);
};

/** The hangar: where they come and go on their wings; pale pods of their growth hanging from the roof, swaying. */
const hangar: RoomOwnFn = (x) => {
  const p = pen(x);
  cables(p, 7, 2, 21);
  const top = p.h - 0.02;
  for (let k = 0; k < 5; k++) {
    const v = -6 + k * 3;
    const u = (hsh(k, 4) - 0.5) * 1.6;
    p.move('cloth', [rod([u, top, v], [u, top - 0.9, v], 0.02, mul(FUNGUS, 0.6), 4), ball(0.32, u, top - 1.3, v, mul(FUNGUS, 0.9), 1.5, 1)], { pivot: [u, top, v], axis: [1, 0, 0.3], swing: 0.05, rate: 0.5, phase: k * 1.7, bob: 0.04 });
  }
};

export const AK_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'akeley/study': study,
  'akeley/parlour': parlour,
  'akeley/kitchen': kitchen,
  'akeley/barn': barn,
  'akeley/root_cellar': rootCellar,
  'akeley/tunnel': diggings(2, 1),
  'akeley/gallery': diggings(3, 5),
  'akeley/span': diggings(2, 9),
  'akeley/vault': diggings(4, 13),
  'akeley/outpost': outpost,
  'akeley/cylinders': cylinders,
  'akeley/hangar': hangar,
};
