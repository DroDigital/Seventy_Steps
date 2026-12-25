/**
 * The ice, the elder cities and the black worlds in the secrets' scenes: a tent flattened from within, a sledge, a star-shaped mound of
 * snow, a peak with cubes and cave mouths in rows, the tunnel something slid down, shelves of metal cylinders and the cylinder a mind is
 * kept in, a black stone written all over, a nest, and what is dropped under it. (render/scenes/kit.ts; data/sceneKits.ts has their sizes.)
 */

import type { FlameHue } from '../flameRamp';
import { box } from '../meshKit';
import { ANOMALY, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { BONE, BRASS, build, bx, cy, disc, IRON, k, lathe, lump, mix, placed, PLANK, plate, ring, rngOf, shaken, sheet, sp, starOf, stem, strand, toneOf, tube, twoSided, VOID, type G, type ShapeFn } from './kit';

const HUE = { magenta: 'magenta', purple: 'violet', green: 'sickly' } as const satisfies Record<string, FlameHue>;
const CANVAS: Rgb = [0.72, 0.66, 0.53];
const SNOW: Rgb = [0.78, 0.82, 0.88];

/** A pyramid tent brought down: its canvas over what is still under it, two poles through the cloth, the flap torn out and snow drifting in. */
const flatTent: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = toneOf(p, CANVAS, 0.15);
  const cloth = twoSided(sheet(26, 20, (u, v) => k(c, 0.72 + 0.4 * Math.abs(Math.sin(u * 17 + v * 9) * Math.cos(v * 13))), (u, v) => {
    const [x, z] = [(u - 0.5) * 2, (v - 0.5) * 2];
    const edge = Math.max(Math.abs(x), Math.abs(z));
    const over = 0.9 * Math.exp(-((x + 0.34) ** 2) / 0.03 - (z - 0.05) ** 2 / 0.12) + 0.62 * Math.exp(-((x - 0.42) ** 2) / 0.05 - (z + 0.3) ** 2 / 0.06) + 0.4 * Math.exp(-((x - 0.1) ** 2) / 0.02 - (z - 0.5) ** 2 / 0.05);
    const fold = 0.07 * Math.sin(x * 11 + z * 5 + p.seed) + 0.05 * Math.sin(z * 17 - x * 6);
    return [x * w * (1 + 0.05 * Math.sin(z * 9)), 0.05 + h * over * (1 - edge ** 6) + Math.max(0, fold) * (1 - edge ** 4), z * d * (1 + 0.06 * Math.sin(x * 8))];
  }));
  const poles = [stem([-w * 0.34, 0, 0], [-w * 0.28, h * 1.25, 0.1], 0.035, 0.03, 6, k(PLANK, 0.9)), stem([w * 0.1, 0.1, d * 0.4], [w * 1.08, 0.35, -d * 0.1], 0.035, 0.03, 6, k(PLANK, 0.8)), stem([-w * 0.9, 0.06, -d * 0.8], [w * 0.2, 0.12, -d * 1.02], 0.035, 0.03, 6, k(PLANK, 0.85))];
  const guys = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [tube([a! * w * 0.92, 0.06, b! * d * 0.92], [a! * (w + 0.35), 0.03, b! * (d + 0.3)], 0.008, [0.6, 0.55, 0.42], 4), stem([a! * (w + 0.33), 0, b! * (d + 0.28)], [a! * (w + 0.42), 0.2, b! * (d + 0.38)], 0.02, 0.016, 5, PLANK)]);
  const torn = twoSided(sheet(5, 7, k(c, 0.9), (u, v) => [w * 0.35 + u * 0.7 - v * 0.2, 0.1 + 0.3 * Math.sin(u * 4 + v * 3) ** 2 * (1 - v), d * 0.9 + v * 0.9 + 0.08 * Math.sin(u * 13)]));
  const drift = [placed(lump(w * 0.6, 0.24, rngOf(p), k(SNOW, 0.8), SNOW, 0.6, { seg: 14, rows: 7, rough: 0.2 }), -w * 0.5, -0.04, -d * 0.86), placed(lump(w * 0.44, 0.2, rngOf(p, 9), k(SNOW, 0.8), SNOW, 0.6, { seg: 12, rows: 7, rough: 0.2 }), w * 0.7, -0.04, d * 0.6)];
  return build({ cloth: [cloth, torn], wood: [...poles, ...guys], rock: drift }, [], { low: 0.7, reach: 0.3 });
};

/** A sledge, half unpacked: ash runners turned up at the bow (+z), its load under a lashed sheet, a box fallen off. */
const sledge: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const ash: Rgb = [0.56, 0.45, 0.32];
  const wood: G[] = [];
  for (const s of [-1, 1]) {
    wood.push(strand([[s * w * 0.8, 0.05, -d], [s * w * 0.8, 0.04, 0], [s * w * 0.8, 0.05, d * 0.72], [s * w * 0.8, 0.24, d * 0.96], [s * w * 0.7, 0.44, d * 0.94]], 0.035, 0.03, ash, 6), bx(0.05, 0.04, d * 1.7, s * w * 0.8, 0.3, -d * 0.1, k(ash, 0.9)));
    for (let i = 0; i < 5; i++) wood.push(bx(0.045, 0.27, 0.045, s * w * 0.8, 0.17, -d * 0.86 + i * d * 0.38, k(ash, 0.8)));
  }
  for (let i = 0; i < 9; i++) wood.push(bx(w * 1.9, 0.025, 0.1, 0, 0.33, -d * 0.92 + i * d * 0.2, k(ash, 0.75 + rng() * 0.35)));
  for (const s of [-1, 1]) wood.push(stem([s * w * 0.7, 0.3, -d * 0.94], [s * w * 0.5, h * 1.25, -d * 1.02], 0.024, 0.02, 6, ash));
  wood.push(tube([-w * 0.52, h * 1.22, -d * 1.02], [w * 0.52, h * 1.22, -d * 1.02], 0.024, ash, 6));
  const load = [bx(w * 1.3, 0.3, d * 0.5, 0, 0.5, -d * 0.55, k(PLANK, 0.9)), bx(w * 1.1, 0.26, d * 0.4, 0.05, 0.48, -d * 0.02, k(PLANK, 0.75)), placed(bx(0.44, 0.3, 0.5, 0, 0, 0, k(PLANK, 1)), w * 1.5, 0.13, d * 0.3, 0.6, 0, 0.16)];
  const c = toneOf(p, CANVAS, 0.15);
  const tarp = twoSided(sheet(12, 14, (u, v) => k(c, 0.75 + 0.35 * Math.abs(Math.sin(u * 9 + v * 15))), (u, v) => {
    const x = (u - 0.5) * 2;
    const top = h * 0.95 - 0.12 * Math.sin(v * 9) ** 2;
    return [x * w * (0.78 + 0.18 * Math.abs(x)), Math.abs(x) < 0.72 ? top + 0.02 * Math.sin(u * 30) : top - (Math.abs(x) - 0.72) * 1.5, -d * 0.86 + v * d * 1.05];
  }));
  const lash = [-0.7, -0.35, 0].map((z) => strand([[-w * 0.86, 0.34, z * d], [-w * 0.6, h * 0.97, z * d], [w * 0.6, h * 0.97, z * d], [w * 0.86, 0.34, z * d]], 0.013, 0.013, [0.62, 0.54, 0.4], 4));
  const trace = strand([[0, 0.4, d * 0.95], [0.2, 0.05, d * 1.25], [-0.3, 0.03, d * 1.5], [0.25, 0.03, d * 1.75]], 0.014, 0.014, [0.36, 0.26, 0.18], 4);
  return build({ wood: [...wood, ...load], cloth: [tarp, ...lash, trace] }, [], { low: 0.6, reach: 0.5 });
};

/** A mound of snow shaped with care into a star of five points, and dots pressed into it in groups. */
const starMound: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const out = starOf(5, w, 0.52);
  const c = toneOf(p, SNOW, 0.1);
  const n = out.length;
  const drift = sheet(n * 3, 5, (_, v) => k(c, 0.62 + 0.42 * v), (u, v) => {
    const q = u * n;
    const i = Math.floor(q) % n;
    const f = q - Math.floor(q);
    const [a, b] = [out[i]!, out[(i + 1) % n]!];
    const s = 1 - v;
    return [(a[0] + (b[0] - a[0]) * f) * s, h * Math.sin(Math.min(1, v * 1.9) * Math.PI * 0.5), (a[1] + (b[1] - a[1]) * f) * s];
  });
  const dots: G[] = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const a = (i / 5) * Math.PI * 2;
    const r = w * (0.18 + j * 0.1);
    dots.push(disc(0.035, Math.sin(a) * r + (j % 2 ? 0.05 : -0.05), h + 0.006, Math.cos(a) * r, [0.32, 0.38, 0.48], true, 7));
  }
  return build({ rock: [drift, ...dots] }, [], { low: 0.8, reach: 0.2 });
};

/**
 * A mountain's horn, sheer: and on its flank ramparts of cubes in rows, and the mouths of caves, square, set as evenly as windows. The
 * caves' mouths pipe. `glow`: a light in them.
 */
const pipingPeak: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.3, 0.32, 0.37], 0.4);
  const ribs = 11;
  const lobes = Array.from({ length: ribs }, () => 0.62 + rng() * 0.5);
  const at = (a: number, t: number): number => { // how far out it stands at a height
    const q = ((a / (Math.PI * 2)) * ribs + ribs) % ribs;
    const [i, f] = [Math.floor(q), q - Math.floor(q)];
    const rib = lobes[i]! * (1 - f) + lobes[(i + 1) % ribs]! * f - 0.16 * Math.sin(f * Math.PI);
    return rib * (1 - t) ** 0.92 * (1 + 0.13 * Math.sin(t * 11 + i * 2.1) * (1 - t) + 0.05 * Math.sin(t * 37 + i)) + 0.02;
  };
  const body = sheet(ribs * 3, 22, (u, v) => {
    const white = Math.max(0, Math.sin(v * 13 + Math.sin(u * 40)) - 0.35) * (0.3 + v);
    return mix(k(c, 0.75 + 0.4 * Math.abs(Math.sin(v * 31 + u * 60))), SNOW, Math.min(0.85, white));
  }, (u, v) => {
    const a = u * Math.PI * 2;
    const r = at(a, v);
    return [Math.sin(a) * r * w, h * v, Math.cos(a) * r * d];
  });
  const cubes: G[] = [];
  const mouths: G[] = [];
  const lights: G[] = [];
  const glow = p.set?.glow;
  for (let r = 0; r < 6; r++) { // the regularity: rows of cubes clinging to it, and between the rows the mouths
    const t = 0.14 + r * 0.105;
    const n = Math.max(3, 9 - r);
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2.5;
      const reach = at((a + Math.PI * 2) % (Math.PI * 2), t);
      const [x, y, z] = [Math.sin(a) * reach * w, h * t, Math.cos(a) * reach * d];
      const s = h * 0.021 * (1.25 - r * 0.09);
      if (rng() < 0.22) continue; // (not all of it is left)
      if ((i + r) % 2) cubes.push(placed(box(s * 2.2, s * (1.6 + rng() * 1.4), s * 2.2, 0, 0, s * 0.1, k(c, 1.25 + rng() * 0.25)), x, y, z, a), placed(box(s * 1.3, s * 1.1, s * 1.3, 0, s * 1.5, 0, k(c, 1.4)), x, y, z, a));
      else {
        mouths.push(placed(bx(s * 1.5, s * 1.7, 1.5, 0, 0, -0.5, VOID), x * 1.01, y, z * 1.01, a), placed(bx(s * 2, s * 0.3, 1.6, 0, s, -0.45, k(c, 1.5)), x * 1.01, y, z * 1.01, a));
        if (glow && (i * 3 + r) % 4 === 0) lights.push(placed(bx(s * 1.1, s * 1.2, 0.04, 0, -s * 0.1, 0.27, k(ANOMALY[glow], 0.8)), x * 1.01, y, z * 1.01, a));
      }
    }
  }
  const extra: Piece[] = glow ? [{ mat: 'glow', geo: build({ glow: lights })[0]!.geo! }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, h * 0.2, d * 0.9], haloGain: 0.2, power: 1.4 }] : [];
  return build({ rock: [body], stone: cubes, slab: mouths }, extra, { low: 0.55, reach: 3, metres: 3 });
};

/** A tunnel's mouth, round as a bore, in a face of rock or ice: its walls glazed with slime, and a gleam a long way down it. Its mouth is +z. */
const bore: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = toneOf(p, [0.36, 0.39, 0.44], 0.45);
  const R = Math.min(w * 0.6, h * 0.42);
  const cyy = R * 0.86;
  const at = (a: number): readonly [number, number] => [Math.cos(a) * R, Math.max(0.02, cyy + Math.sin(a) * R)];
  const across = (a: number): number => (Math.sin(a) > 0 ? Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.3 * 1.06 : Math.cos(a) * (1 + 0.06 * (1 - Math.abs(Math.sin(a))))); // (broad at its foot: it stands in the ground, not on it)
  const face = sheet(40, 7, (u, v) => mix(k(c, 0.75 + 0.35 * Math.abs(Math.sin(u * 47 + v * 11))), SNOW, v > 0.8 && Math.sin(u * Math.PI * 2) < 0 ? 0.6 : 0), (u, v) => { // the rock about it
    const a = u * Math.PI * 2;
    const [x, y] = at(-a);
    const out = 1 + 0.12 * Math.sin(a * 5 + p.seed) + 0.07 * Math.sin(a * 13);
    const [ox, oy] = [across(a) * w * out, Math.max(-0.1, h * 0.5 - Math.sin(a) * h * 0.5 * out)];
    const f = v ** 0.8;
    return [x + (ox - x) * f, y + (oy - y) * f, d * (0.75 - f * f * 1.35) + 0.12 * Math.sin(a * 17 + v * 14) * v];
  });
  const body = sheet(40, 12, (u, v) => { // and the rock it goes into, shut behind it
    const top = Math.sin(u * Math.PI * 2) < 0;
    const ledge = Math.abs(Math.sin(u * 47 + v * 19 + Math.sin(v * 9) * 2));
    return mix(k(c, 0.62 + 0.35 * ledge), SNOW, top ? 0.55 * (1 - v * 0.6) : 0);
  }, (u, v) => {
    const a = u * Math.PI * 2;
    const t = v * Math.PI * 0.5;
    const out = 1 + (0.12 * Math.sin(a * 5 + p.seed) + 0.07 * Math.sin(a * 13)) * (1 - v * 0.5) + 0.05 * Math.sin(v * Math.PI) * Math.sin(a * 9 + v * 23);
    const s = Math.cos(t) ** 0.62;
    return [across(a) * w * out * s, Math.max(-0.1, h * 0.5 - Math.sin(a) * h * 0.5 * out) * s, -d * (0.6 + 0.55 * Math.sin(t)) + 0.12 * Math.sin(a * 17 + 14) * (1 - v)];
  });
  const slime: G[] = [];
  const tube1 = (z0: number, z1: number, k0: number, k1: number): G => sheet(30, 3, (_, v) => k(mix(c, [0.16, 0.3, 0.26], 0.6), k0 + (k1 - k0) * v), (u, v) => {
    const [x, y] = at(u * Math.PI * 2);
    const z = z0 + (z1 - z0) * v;
    const s = 1 + 0.025 * Math.sin(Math.round(u * 30) * 2.1 + (z / d) * 7); // (by its depth, so that one length meets the next)
    return [x * s, y * s, z];
  });
  slime.push(tube1(d * 0.76, d * 0.1, 0.95, 0.5), tube1(d * 0.1, -d * 0.4, 0.5, 0.16), tube1(-d * 0.4, -d * 0.95, 0.16, 0.02));
  const lip = placed(ring(R * 1.01, R * 0.05, 0, 0, 0, k([0.3, 0.42, 0.38], 1.1), 'z', 34), 0, cyy, d * 0.78);
  const rng = rngOf(p);
  const drips = Array.from({ length: 13 }, (_, i) => {
    const a = 0.25 + (i / 12) * (Math.PI - 0.5);
    const [x, y] = at(a);
    const len = 0.2 + rng() * R * 0.4;
    return strand([[x, y + 0.05, d * 0.72], [x * 0.98, y - len * 0.5, d * 0.7], [x * 0.98, y - len, d * 0.7]], 0.05 + rng() * 0.04, 0.012, [0.3, 0.44, 0.38], 5);
  });
  const trail = Array.from({ length: 7 }, (_, i) => placed(sheet(9, 2, k([0.24, 0.36, 0.3], 0.8 + rng() * 0.4), (u, v) => [(u - 0.5) * R * (1.2 - i * 0.07), 0.05 + 0.03 * Math.sin(u * 9 + v * 3), (0.5 - v) * 0.9]), (rng() - 0.5) * 0.4, 0, d * 0.8 + i * 0.5));
  const glow = p.set?.glow ?? 'green';
  const back = placed(disc(R * 1.05, 0, 0, 0, VOID), 0, cyy, -d * 0.93, 0, Math.PI / 2);
  const eyes = Array.from({ length: 16 }, () => sp(0.03 + rng() * 0.05, (rng() - 0.5) * R * 1.3, cyy + (rng() - 0.5) * R, -d * (0.55 + rng() * 0.3), k(ANOMALY[glow], 0.7 + rng() * 0.5), 1, 1, 1, 6));
  return [...build({ rock: [face, body, back], glassware: [], liquid: [], slab: [...slime, lip, ...drips, ...trail] }, [], { low: 0.55, reach: 1.2, metres: 2.4 }), { mat: 'glow', geo: build({ glow: eyes })[0]!.geo! }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, cyy, -d * 0.2], haloGain: 0.12, power: 1.5 }, { mat: 'glow', light: 'moon', at: [w * 0.2, h * 0.9, d + 2.4], power: 0.9 }];
};

/** A metal cylinder a foot high, with a plate of curved marks and a cap: its foot at (x, y, z), or lying. */
const cylinderOf = (x: number, y: number, z: number, s: number, c: Rgb, lying = false): G[] => {
  const parts = [cy(0.12 * s, 0.12 * s, 0.44 * s, 0, 0, 0, c, 14), cy(0.135 * s, 0.135 * s, 0.05 * s, 0, 0, 0, k(c, 0.8), 14), cy(0.135 * s, 0.125 * s, 0.07 * s, 0, 0.39 * s, 0, k(c, 1.2), 14), sp(0.05 * s, 0, 0.47 * s, 0, k(c, 1.3), 1, 0.6, 1, 8), bx(0.13 * s, 0.17 * s, 0.02 * s, 0, 0.21 * s, 0.115 * s, k(c, 1.5)), bx(0.08 * s, 0.012 * s, 0.024 * s, 0, 0.24 * s, 0.117 * s, k(c, 0.4)), bx(0.09 * s, 0.012 * s, 0.024 * s, 0, 0.2 * s, 0.117 * s, k(c, 0.4))];
  return parts.map((g) => (lying ? g.translate(0, -0.22 * s, 0).rotateX(Math.PI / 2) : g).translate(x, y, z));
};

/** Cyclopean shelves of basalt, a metal case in every hole of them, one drawn out and lying open on the ledge. */
const cylinderShelf: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.3, 0.31, 0.35], 0.4);
  const [nx, ny] = [Math.max(3, Math.round(w / 0.29)), Math.max(3, Math.round((h - 0.5) / 0.6))];
  const [sx, sy] = [(2 * w - 0.3) / nx, (h - 0.55) / ny];
  const stone: G[] = [box(w * 2 + 0.16, 0.3, d * 2 + 0.12, 0, 0.15, 0, k(c, 0.9), 0.6), box(w * 2 + 0.2, 0.25, d * 2 + 0.16, 0, h - 0.125, 0, k(c, 1.1), 0.6), box(w * 2, h - 0.4, 0.16, 0, h / 2, -d + 0.08, k(c, 0.5), 0.8)];
  for (let i = 0; i <= nx; i++) stone.push(box(i % nx ? 0.07 : 0.17, h - 0.5, d * 1.9, -w + 0.15 + i * sx, 0.3 + (h - 0.55) / 2, 0, k(c, 0.85 + rng() * 0.2), 0.7));
  for (let j = 1; j < ny; j++) stone.push(box(w * 2 - 0.1, 0.08, d * 1.94, 0, 0.3 + j * sy, 0, k(c, 1), 0.7));
  const metal: G[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const roll = rng();
    if (roll < 0.1) continue; // one that was taken out, and read
    const tone = k([0.52, 0.56, 0.6], 0.6 + rng() * 0.6);
    metal.push(...cylinderOf(-w + 0.15 + (i + 0.5) * sx, 0.34 + j * sy, d * 0.42 + (roll > 0.92 ? 0.24 : 0), Math.min(1.1, sy / 0.52), tone));
  }
  metal.push(...cylinderOf(w * 0.4, 0.13, d + 0.42, 1, [0.6, 0.64, 0.68], true));
  return build({ stone, metal, cloth: [placed(sheet(6, 3, [0.7, 0.7, 0.62], (u, v) => [u * 0.6, 0.03 + 0.06 * Math.sin(u * 5) ** 2, -v * 0.22]), -w * 0.1, 0, d + 0.4)] }, [], { low: 0.5, reach: 1.1, metres: 2 });
};

/** A cylinder with a mind in it, on its stand: three sockets in a triangle, a lens, a disc and a tall thing of tubes plugged into them, and a little lamp to say it hears. */
const brainCylinder: ShapeFn = (p) => {
  const h = p.h;
  const s = h / 0.9;
  const c = toneOf(p, [0.56, 0.58, 0.62], 0.15);
  const base = p.set?.v === 1 ? 0 : h * 0.34;
  const metal = [lathe([[0.17 * s, 0], [0.17 * s, 0.5 * s], [0.15 * s, 0.53 * s], [0.06 * s, 0.56 * s]], 0, base, 0, c, 18), ring(0.172 * s, 0.014 * s, 0, base + 0.05 * s, 0, k(c, 0.7), 'y', 20), ring(0.172 * s, 0.014 * s, 0, base + 0.46 * s, 0, k(c, 0.7), 'y', 20)];
  for (const [x, y] of [[-0.05, 0.14], [0.05, 0.14], [0, 0.23]] as const) metal.push(placed(cy(0.022 * s, 0.022 * s, 0.03 * s, 0, 0, 0, [0.2, 0.2, 0.22], 8), x * s, base + y * s, 0.168 * s, 0, Math.PI / 2));
  const stone = base ? [lathe([[0.26 * s, 0], [0.24 * s, base * 0.2], [0.16 * s, base * 0.4], [0.17 * s, base * 0.85], [0.22 * s, base]], 0, 0, 0, [0.26, 0.26, 0.3], 8)] : [];
  const cords = [strand([[-0.05 * s, base + 0.14 * s, 0.18 * s], [-0.16 * s, base + 0.1 * s, 0.32 * s], [-0.34 * s, base + 0.02, 0.2 * s]], 0.012 * s, 0.012 * s, [0.12, 0.12, 0.13], 5), strand([[0.05 * s, base + 0.14 * s, 0.18 * s], [0.2 * s, base + 0.1 * s, 0.3 * s], [0.33 * s, base + 0.02, 0.1 * s]], 0.012 * s, 0.012 * s, [0.12, 0.12, 0.13], 5)];
  const glow = p.set?.glow ?? 'green';
  return build({ metal, stone, cloth: cords }, [{ mat: 'glow', geo: build({ glow: [sp(0.03 * s, 0, base + 0.575 * s, 0, k(ANOMALY[glow], 1), 1, 0.7, 1, 8), ring(0.062 * s, 0.008 * s, 0, base + 0.555 * s, 0, k(ANOMALY[glow], 0.7), 'y', 14)] })[0]!.geo! }], { low: 0.65, reach: 0.4 });
};

/** The black stone of the round hills: half worn smooth, greenish black, and on the rest of its face writing that no hand of ours cut, still alight in the cuts. */
const blackStone: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.12, 0.14, 0.14], 0.15);
  const at = (u: number, v: number): readonly [number, number, number] => {
    const a = u * Math.PI * 2;
    const sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) ** 0.75; // near to square, its corners gone
    const taper = 1 - 0.3 * v ** 2.4 - (v > 0.94 ? (v - 0.94) * 8 : 0);
    const worn = 0.04 * Math.sin(a * 3 + v * 7 + p.seed) + 0.03 * Math.sin(a * 7 - v * 11);
    return [Math.sin(a) * w * 0.8 * sq * taper * (1 + worn), h * Math.min(1, v * 1.02), Math.cos(a) * d * 0.8 * sq * taper * (1 + worn)];
  };
  const body = sheet(32, 20, (u, v) => k(c, 0.8 + 0.6 * Math.abs(Math.sin(u * 23 + v * 17)) * 0.6 + v * 0.3), at);
  const cap = sheet(16, 1, k(c, 1.3), (u, v) => {
    const q = at(u, 0.98);
    return [q[0] * (1 - v), q[1], q[2] * (1 - v)];
  });
  const cuts: G[] = [];
  const glow = p.set?.glow ?? 'magenta';
  const hue = ANOMALY[glow];
  for (let r = 0; r < 9; r++) for (let i = 0; i < 7; i++) { // rows of it, the worn half of the face bare
    const [x, y] = [-w * 0.52 + i * w * 0.17, h * (0.84 - r * 0.075)];
    if (x > w * (0.12 + 0.3 * Math.sin(r * 1.3)) || rng() < 0.1) continue;
    const z = d * (0.83 - 0.16 * (y / h) ** 2.4);
    const s = w * 0.055;
    const lay = (g: G): G => placed(g, x, y, z, 0, 0, (rng() - 0.5) * 0.3);
    const col = k(hue, 0.7 + rng() * 0.5);
    const kind = Math.floor(rng() * 4);
    if (kind === 0) cuts.push(lay(ring(s, s * 0.17, 0, 0, 0, col, 'z', 10, 4.4)));
    else if (kind === 1) cuts.push(...[0, 1, 2].map((q) => lay(bx(s * 0.24, s * (1 + q * 0.5), 0.02, (q - 1) * s * 0.7, 0, 0, col))));
    else if (kind === 2) cuts.push(lay(plate(starOf(3, s * 1.2, 0.3), 0.02, col)), lay(sp(s * 0.22, s * 1.1, s * 0.5, 0, col)));
    else cuts.push(lay(bx(s * 1.8, s * 0.24, 0.02, 0, s * 0.4, 0, col)), lay(bx(s * 0.24, s * 1.4, 0.02, -s * 0.3, -s * 0.2, 0, col)), lay(sp(s * 0.22, s * 0.6, -s * 0.5, 0, col)));
  }
  const chips = Array.from({ length: 9 }, () => placed(shaken(bx(0.14 + rng() * 0.2, 0.08 + rng() * 0.1, 0.16, 0, 0, 0, k(c, 1.2)), 0.03, rng() * 90), (rng() - 0.5) * w * 2.6, 0.04, d * 0.9 + rng() * 0.6, rng() * 6)); // where someone has been cutting it
  return build({ rock: [body, cap, ...chips] }, [{ mat: 'glow', geo: build({ glow: cuts })[0]!.geo! }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [-w * 0.3, h * 0.55, d + 0.9], haloGain: 0.12, power: 1.4 }], { low: 0.6, reach: 0.9 });
};

/** A nest of what they could carry: beams, ribs, rails, torn plate, trodden into a ring, eggs like fused glass in the middle of it. */
const nest: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const wood: G[] = [];
  const bone: G[] = [];
  const n = Math.round(70 * w);
  for (let i = 0; i < n; i++) {
    const a = rng() * 6.283;
    const [r, y] = [w * (0.66 + rng() * 0.28), h * rng() ** 1.2 * 0.7];
    const l = 0.5 + rng() * 0.9;
    const stick = placed(tube([-l / 2, 0, 0], [l / 2, 0, 0], 0.025 + rng() * 0.035, k([0.26, 0.23, 0.25], 0.6 + rng() * 0.8), 5), Math.sin(a) * r, y + 0.05, Math.cos(a) * r, a + (rng() - 0.5) * 0.9, 0, (rng() - 0.5) * 0.7);
    (i % 6 ? wood : bone).push(i % 6 ? stick : placed(strand([[-0.4, 0, 0], [-0.15, 0.24, 0], [0.2, 0.26, 0], [0.45, 0, 0]], 0.03, 0.014, k(BONE, 0.8), 5), Math.sin(a) * r, y, Math.cos(a) * r, a, rng()));
  }
  const bed = placed(lump(w * 0.78, h * 0.4, rng, [0.17, 0.16, 0.18], [0.28, 0.26, 0.3], 0.5, { seg: 16, rows: 7, rough: 0.2 }), 0, 0, 0);
  wood.push(ring(w * 0.79, h * 0.36, 0, h * 0.3, 0, [0.13, 0.115, 0.125], 'y', 26)); // the packed ring they are thrust into
  const glass: G[] = [];
  const glow = p.set?.glow ?? 'purple';
  for (let i = 0; i < 4; i++) glass.push(placed(sp(0.27, 0, 0, 0, mix([0.3, 0.28, 0.34], ANOMALY[glow], 0.35), 1, 1.4, 1, 12), Math.sin(i * 1.7) * w * 0.27, h * 0.44, Math.cos(i * 1.7) * w * 0.27, i, 0.3));
  return build({ wood, bone, rock: [bed], glassware: glass }, [{ mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, h * 0.8, 0], haloGain: 0.1, power: 0.9 }], { low: 0.5, reach: 0.4 });
};

/** Droppings like fused glass: run, pooled and set. */
const fused: ShapeFn = (p) => {
  const rng = rngOf(p);
  const glass: G[] = [];
  for (let i = 0; i < 7; i++) {
    const [a, r, s] = [rng() * 6.3, rng() * p.w * 0.7, 0.16 + rng() * 0.3];
    glass.push(placed(lump(s, p.h * (0.4 + rng() * 0.6), rng, [0.2, 0.19, 0.25], [0.44, 0.4, 0.56], 0.5, { seg: 10, rows: 7, rough: 0.12 }), Math.sin(a) * r, -0.02, Math.cos(a) * r, rng() * 6));
  }
  return build({ glassware: glass, metal: [disc(p.w * 0.8, 0, 0.02, 0, [0.12, 0.12, 0.16], true, 14)] });
};

/** An instrument left on its legs: a glass on a tripod turned to the pass (+z), its cap hanging, a notebook fallen under it. */
const fieldGlass: ShapeFn = (p) => {
  const h = p.h;
  const wood = [0, 2.1, 4.2].map((a) => stem([Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], [0, h * 0.8, 0], 0.024, 0.02, 6, PLANK));
  const barrel = [cy(0.05, 0.065, 0.62, 0, -0.3, 0, BRASS, 12), cy(0.072, 0.072, 0.08, 0, 0.28, 0, k(BRASS, 1.2), 12), cy(0.04, 0.035, 0.12, 0, -0.42, 0, IRON, 10)].map((g) => placed(g, 0, h * 0.92, 0, 0, 1.42));
  const book = [placed(bx(0.2, 0.03, 0.15, 0, 0, 0, [0.3, 0.14, 0.12]), 0.4, 0.03, 0.35, 0.7), placed(bx(0.19, 0.012, 0.14, 0, 0.02, 0, [0.8, 0.76, 0.64]), 0.41, 0.03, 0.36, 0.75, 0.05)];
  return build({ wood, metal: [...barrel, sp(0.05, 0, h * 0.82, 0, IRON)], cloth: book }, [], { low: 0.6, reach: 0.4 });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_flat_tent: flatTent, sc_sledge: sledge, sc_star_mound: starMound, sc_peak: pipingPeak, sc_bore: bore, sc_cylinder_shelf: cylinderShelf, sc_brain: brainCylinder, sc_black_stone: blackStone,
  sc_nest: nest, sc_fused: fused, sc_field_glass: fieldGlass,
};
