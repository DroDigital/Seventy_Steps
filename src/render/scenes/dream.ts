/**
 * The Dreamlands' and the outer courts' own pieces for the secrets' scenes: a face as large as a hill, the water lizard of Ib, cats, a
 * silken robe with no one in it, a tree cut with a tally, a lamp whose flame has stopped, reeds that are flutes, dancers with no faces,
 * rows of seats, a throne nobody looks at, and a painted booth. (render/scenes/kit.ts; data/sceneKits.ts has their sizes.)
 */

import type { FlameHue } from '../flameRamp';
import { box } from '../meshKit';
import { ANOMALY, type Rgb } from '../palette';
import { BONE, BRASS, build, bx, cy, disc, GILT, IRON, k, lathe, lit, lump, mix, OAK, placed, plate, ring, rngOf, shaken, sheet, sp, spike, starOf, stem, strand, swayed, toneOf, tube, twoSided, VOID, type G, type ShapeFn, type V3 } from './kit';

const HUE = { magenta: 'magenta', purple: 'violet', green: 'sickly' } as const satisfies Record<string, FlameHue>;

const bump = (x: number, y: number, cx: number, cyy: number, rx: number, ry: number): number => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cyy) / ry) ** 2);

/** Ngranek's: a god's face on the mountain, long narrow eyes, long-lobed ears, a thin nose and a pointed chin, looking out over the sunset (+z). */
const godFace: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = toneOf(p, [0.46, 0.42, 0.41], 0.45);
  const wideAt = (y: number): number => (y < 0.45 ? 0.16 + 0.52 * Math.sin((Math.max(0, y) / 0.45) * Math.PI * 0.5) ** 0.72 : 0.68 - 0.13 * ((y - 0.45) / 0.55) ** 2); // from a pointed chin to a high brow
  const relief = (x: number, y: number): number => { // how far each point stands out of the cliff, of the face's half depth; x from -1 to 1, y from 0 to 1 up it
    const wide = wideAt(y);
    const t = Math.abs(x) / wide;
    const side = Math.max(0, 1 - Math.min(1, t) ** 2.6);
    let z = 0.62 * side ** 0.5 * (0.7 + 0.3 * Math.sin(Math.min(1, y * 1.1) * Math.PI));
    if (t > 1) z = -0.1 - 0.35 * Math.min(1, (t - 1) * 3); // the cliff behind the cheek
    const on = side > 0 ? 1 : 0;
    z += on * (0.36 * bump(x, y, 0, 0.415, 0.075, 0.045) + 0.27 * bump(x, y, 0, 0.5, 0.045, 0.13)); // the nose, thin and long
    z += on * 0.17 * (bump(x, y, -0.32, 0.655, 0.24, 0.024) + bump(x, y, 0.32, 0.655, 0.24, 0.024)); // the brows
    for (const s of [-1, 1]) {
      const slant = 0.578 + 0.09 * (Math.abs(x) - 0.3); // the eyes, long and narrow, their outer ends higher, shut to a slit
      z -= on * 0.27 * bump(x, y, s * 0.31, slant, 0.2, 0.036);
      z += on * 0.21 * bump(x, y, s * 0.31, slant + 0.004, 0.17, 0.02);
      z -= on * 0.16 * bump(x, y, s * 0.31, slant - 0.008, 0.19, 0.0055);
      z += on * 0.09 * bump(x, y, s * 0.43, 0.46, 0.13, 0.06); // the bones of the cheek
      z -= on * 0.06 * bump(x, y, s * 0.27, 0.36, 0.09, 0.08);
    }
    z += on * (0.13 * bump(x, y, 0, 0.292, 0.15, 0.013) + 0.15 * bump(x, y, 0, 0.246, 0.11, 0.016) - 0.17 * bump(x, y, 0, 0.27, 0.2, 0.007)); // a mouth that does not mind you
    z += on * (0.2 * bump(x, y, 0, 0.1, 0.1, 0.06) - 0.07 * bump(x, y, 0, 0.345, 0.03, 0.026));
    return z;
  };
  const face = sheet(96, 120, (u, v) => {
    const [x, y] = [(u - 0.5) * 2, v];
    const e = 0.012;
    const hollow = (relief(x + e * 2, y) + relief(x - e * 2, y) + relief(x, y + e) + relief(x, y - e)) / 4 - relief(x, y); // its hollows are dark, its edges worn pale
    const weather = 0.93 + 0.09 * Math.sin(y * 47 + Math.sin(x * 9) * 2) + 0.05 * Math.sin(x * 61 + y * 23);
    const crack = Math.abs(Math.sin(x * 3.1 + y * 5.7 + 0.4 * Math.sin(y * 19))) < 0.016 ? 0.6 : 1;
    return k(c, Math.min(1.7, Math.max(0.2, 1 - hollow * 11)) * weather * crack);
  }, (u, v) => {
    const [x, y] = [(u - 0.5) * 2, v];
    return [x * w, y * h, -d * 0.25 + relief(x, y) * d * 1.25];
  });
  const cliff = sheet(40, 26, (u, v) => { // the mountain at its back: up from the ground and over the crown, in ledges
    const ledge = Math.abs(Math.sin(v * 23 + Math.sin(u * 11) * 1.4));
    return k(c, (0.42 + 0.2 * v) * (0.8 + 0.35 * ledge) * (0.94 + 0.08 * Math.sin(u * 71 + v * 37)));
  }, (u, v) => {
    const x = (0.5 - u) * 2;
    const out = Math.sqrt(Math.max(0, 1 - x * x)); // (its sides end at the face's own edges)
    const over = Math.max(0, (v - 0.72) / 0.28) ** 1.6; // how far it has leant in to the brow
    const rough = out * Math.sin(v * Math.PI) * (0.1 * Math.sin(v * 23 + Math.sin(u * 11) * 1.4) + 0.07 * Math.sin(u * 27 + v * 9) + 0.05 * Math.sin(u * 53 - v * 31));
    const back = -d * (0.81 + out * (0.42 - 0.22 * v) + rough);
    const front = -d * 0.25 + relief(x, 1) * d * 1.25;
    return [x * w, -0.4 + (h + 0.4) * Math.min(1, Math.sin(Math.min(1, v * 1.12) * Math.PI * 0.5) ** 1.15), back + (front - back) * over];
  });
  const ears: G[] = [];
  for (const s of [-1, 1]) { // long lobed, down to the jaw
    ears.push(strand([[s * w * 0.62, h * 0.65, -d * 0.05], [s * w * 0.74, h * 0.68, d * 0.06], [s * w * 0.78, h * 0.52, d * 0.1], [s * w * 0.72, h * 0.36, d * 0.14], [s * w * 0.68, h * 0.27, d * 0.1]], h * 0.022, h * 0.032, k(c, 1.15), 9, 16), sp(h * 0.04, s * w * 0.69, h * 0.275, d * 0.12, k(c, 1.2), 1, 1.6, 0.8, 10), sp(h * 0.03, s * w * 0.69, h * 0.55, d * 0.02, k(c, 0.45), 1, 2.4, 0.7, 8));
  }
  const rng = rngOf(p);
  const rock: G[] = [];
  for (let i = 0; i < 26; i++) { // the cliff it is carved from, over its brow and either side of it
    const a = -0.3 + (i / 25) * (Math.PI + 0.6);
    const s = h * (0.1 + rng() * 0.08);
    rock.push(placed(lump(s, s * 1.6, rng, k(c, 0.45 + rng() * 0.15), k(c, 0.7), 0.4, { seg: 9, rows: 6, rough: 0.35 }), Math.cos(a) * w * (1.02 + rng() * 0.1), Math.max(-0.3, h * 0.52 + Math.sin(a) * h * 0.5 - s * 0.6), -d * (0.62 + rng() * 0.3), rng() * 6));
  }
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { // and down to the ground under them
    const s = h * (0.12 + rng() * 0.05);
    rock.push(placed(lump(s, s * 1.5, rng, k(c, 0.42 + rng() * 0.14), k(c, 0.66), 0.4, { seg: 9, rows: 6, rough: 0.35 }), side * w * (0.86 + rng() * 0.16), -0.3 + (i / 5) * h * 0.38, -d * (0.6 + rng() * 0.3), rng() * 6));
  }
  for (let i = 0; i < 12; i++) {
    const s = 0.3 + rng() * 0.6;
    rock.push(placed(lump(s, s, rng, k(c, 0.6), k(c, 0.9), 0.4, { seg: 8, rows: 5, rough: 0.35 }), (rng() - 0.5) * 2 * w, -0.15, d * (0.3 + rng() * 0.6), rng() * 6));
  }
  return build({ rock: [face, cliff, ...ears, ...rock] }, [], { low: 0.55, reach: 1.8, metres: 5 });
};

/** Bokrug, the great water lizard, in sea-green stone: seated upon its tail, its hands on its knees, its long head lowered to whoever comes. */
const bokrug: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const c = toneOf(p, [0.2, 0.42, 0.36], 0.25);
  const base = h * 0.17;
  const stone = [cy(w * 0.98, w, base * 0.55, 0, 0, 0, k(c, 0.62), 10), cy(w * 0.84, w * 0.9, base * 0.5, 0, base * 0.52, 0, k(c, 0.75), 10)];
  const s = h / 2.6;
  const at = (x: number, y: number, z: number): V3 => [x * s, base + y * s, z * s];
  const own: G[] = [
    placed(sp(0.42 * s, 0, 0, 0, c, 1, 1.3, 0.85, 14), 0, base + 0.55 * s, -0.12 * s, 0, 0.1), sp(0.34 * s, ...at(0, 1.05, -0.04), k(c, 1.05), 1.05, 1, 0.8, 12), // its belly and its breast
    strand([at(0, 1.2, -0.06), at(0, 1.52, 0.02), at(0, 1.7, 0.18)], 0.24 * s, 0.2 * s, c, 10), // the neck
    placed(sp(0.24 * s, 0, 0, 0, k(c, 1.1), 0.95, 0.72, 1.5, 12), 0, base + 1.78 * s, 0.34 * s, 0, 0.3), placed(sp(0.17 * s, 0, 0, 0, k(c, 1.08), 0.95, 0.6, 1.5, 10), 0, base + 1.68 * s, 0.62 * s, 0, 0.3), // the long head, and the snout
    strand([at(0, 0.35, -0.42), at(0.5, 0.14, -0.62), at(0.84, 0.1, -0.1), at(0.72, 0.09, 0.5), at(0.3, 0.08, 0.74)], 0.23 * s, 0.045 * s, c, 9), // its tail, round it to the front
  ];
  for (const e of [-1, 1]) {
    own.push(strand([at(e * 0.32, 0.36, 0), at(e * 0.46, 0.62, 0.34), at(e * 0.42, 0.14, 0.52)], 0.2 * s, 0.12 * s, k(c, 1.02), 9), sp(0.16 * s, ...at(e * 0.42, 0.08, 0.64), k(c, 1.05), 1, 0.45, 1.7, 9)); // a folded leg, a foot
    own.push(strand([at(e * 0.36, 1.16, 0), at(e * 0.56, 0.88, 0.16), at(e * 0.45, 0.66, 0.44)], 0.12 * s, 0.08 * s, k(c, 1.05), 8));
    for (let i = 0; i < 4; i++) own.push(tube(at(e * 0.45 + (i - 1.5) * 0.05, 0.64, 0.46), at(e * 0.45 + (i - 1.5) * 0.07, 0.58, 0.62), 0.026 * s, k(c, 1.15), 5), tube(at(e * 0.42 + (i - 1.5) * 0.08, 0.06, 0.82), at(e * 0.42 + (i - 1.5) * 0.1, 0.02, 0.98), 0.032 * s, k(c, 1.15), 5));
    own.push(sp(0.075 * s, ...at(e * 0.17, 1.86, 0.42), k(c, 1.15), 1, 1, 1, 8));
  }
  for (let i = 0; i < 15; i++) { // the comb down its back
    const t = i / 14;
    const [y, z] = [1.98 - t * 1.75, 0.2 - Math.sin(t * 2.2) * 0.72 + (t < 0.2 ? 0.1 : 0)];
    own.push(placed(cy(0.075 * s * (1.2 - Math.abs(t - 0.45)), 0.004, 0.24 * s * (1.25 - Math.abs(t - 0.4)), 0, 0, 0, k(c, 1.25), 4), ...at(0, y, z), 0, -1.1 + t * -0.5));
  }
  const eyes = [-1, 1].map((e) => sp(0.043 * s, ...at(e * 0.2, 1.875, 0.47), [0.72, 0.86, 0.52]));
  const cuts = Array.from({ length: 16 }, (_, i) => { // the cylinder writing of Ib round its base
    const a = (i / 16) * Math.PI * 2;
    return placed(bx(0.03, base * 0.26, 0.02, 0, 0, 0, k(c, 0.35)), Math.sin(a) * w * 0.985, base * 0.28, Math.cos(a) * w * 0.985, a, 0, (i % 3) * 0.5 - 0.5);
  });
  return build({ rock: [...own, ...cuts], stone, glassware: eyes }, [], { low: 0.6, reach: 0.9, metres: 1.3 });
};

/** A cat. `v` 0: sitting, its tail round its feet; 1: standing; 2: lying, its head up; 3: washing. They face +z, and mind you less than you'd like. */
const cat: ShapeFn = (p) => {
  const rng = rngOf(p);
  const s = p.h / 0.55;
  const coats: readonly Rgb[] = [[0.08, 0.075, 0.08], [0.34, 0.31, 0.29], [0.52, 0.34, 0.2], [0.62, 0.58, 0.52], [0.24, 0.2, 0.17], [0.13, 0.12, 0.13]];
  const c = coats[Math.floor(rng() * coats.length)]!;
  const v = p.set?.v ?? 0;
  const fur: G[] = [];
  const at = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const pale = v === 0 && rng() < 0.4 ? mix(c, [0.8, 0.77, 0.7], 0.7) : k(c, 1.12);
  const head = (y: number, z: number, turn: number): void => {
    const lay = (g: G): G => g.rotateY(turn).translate(...at(0, y, z));
    fur.push(...[sp(0.066 * s, 0, 0, 0, c, 1.02, 0.9, 1, 9), sp(0.032 * s, 0, -0.018 * s, 0.055 * s, pale, 1.2, 0.8, 1, 7), ...[-1, 1].map((e) => placed(cy(0.026 * s, 0.003, 0.055 * s, 0, 0, 0, c, 4), e * 0.038 * s, 0.045 * s, -0.004 * s, 0, 0, -e * 0.2))].map(lay));
    eyes.push(...[-1, 1].map((e) => lay(sp(0.0125 * s, e * 0.027 * s, 0.008 * s, 0.058 * s, [0.66, 0.88, 0.42], 1, 1, 0.6, 6))));
  };
  const eyes: G[] = [];
  const look = (rng() - 0.5) * 0.9;
  if (v === 1) {
    fur.push(placed(sp(0.085 * s, 0, 0, 0, c, 0.9, 0.95, 2.3, 9), 0, 0.24 * s, 0), strand([at(0, 0.26, 0.13), at(0, 0.32, 0.2)], 0.055 * s, 0.045 * s, c, 7), strand([at(0, 0.27, -0.18), at(0.03, 0.42, -0.26), at(0.0, 0.53, -0.22)], 0.022 * s, 0.014 * s, c, 6));
    for (const e of [-1, 1]) for (const z of [-0.13, 0.13]) fur.push(tube(at(e * 0.045, 0.22, z), at(e * 0.045, 0.0, z + 0.02), 0.026 * s, c, 6, 0.018 * s), sp(0.022 * s, ...at(e * 0.045, 0.012, z + 0.035), pale, 1, 0.6, 1.4, 6));
    head(0.375, 0.24, look);
  } else if (v === 2) {
    fur.push(placed(sp(0.1 * s, 0, 0, 0, c, 1.05, 0.72, 2, 10), 0, 0.075 * s, -0.03 * s), strand([at(0, 0.09, 0.12), at(0, 0.16, 0.18)], 0.06 * s, 0.045 * s, c, 7), strand([at(0.05, 0.05, -0.2), at(0.15, 0.03, -0.12), at(0.15, 0.03, 0.06), at(0.08, 0.03, 0.14)], 0.024 * s, 0.015 * s, c, 6));
    for (const e of [-1, 1]) fur.push(strand([at(e * 0.055, 0.05, 0.12), at(e * 0.05, 0.025, 0.26)], 0.028 * s, 0.022 * s, pale, 6));
    head(0.2, 0.21, look);
  } else {
    fur.push(placed(sp(0.1 * s, 0, 0, 0, c, 1, 1.15, 1.15, 10), 0, 0.115 * s, -0.05 * s), strand([at(0, 0.14, -0.03), at(0, 0.26, 0.05), at(0, 0.35, 0.065)], 0.088 * s, 0.05 * s, c, 9), placed(sp(0.05 * s, 0, 0, 0, pale, 0.9, 1.5, 0.6, 8), 0, 0.24 * s, 0.1 * s));
    for (const e of [-1, 1]) {
      const washing = v === 3 && e === 1;
      fur.push(washing ? strand([at(0.05, 0.22, 0.09), at(0.08, 0.27, 0.17), at(0.035, 0.36, 0.17)], 0.028 * s, 0.022 * s, c, 6) : tube(at(e * 0.04, 0.22, 0.08), at(e * 0.035, 0.0, 0.125), 0.027 * s, c, 6, 0.02 * s), sp(0.055 * s, ...at(e * 0.075, 0.06, -0.01), c, 0.8, 1, 1.4, 8), sp(0.024 * s, ...at(e * 0.075, 0.014, 0.09), pale, 1, 0.55, 1.6, 6));
    }
    fur.push(strand([at(-0.04, 0.03, -0.15), at(-0.16, 0.025, -0.07), at(-0.13, 0.025, 0.08), at(-0.01, 0.025, 0.15)], 0.024 * s, 0.014 * s, c, 6));
    head(0.405, 0.095, v === 3 ? 0.35 : look);
  }
  return [...build({ cloth: fur }, [], { low: 0.7, reach: 0.2, metres: 0.6 }), { mat: 'glow', geo: build({ glow: eyes })[0]!.geo! }];
};

/** Yellow silk standing as if worn, and no one in it: the hood empty, the sleeves held out, its hem stirring where there is no wind. */
const robe: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const c = toneOf(p, [0.76, 0.6, 0.2], 0.2);
  const fold = (a: number, y: number): number => 1 + 0.16 * (1 - y) * Math.sin(a * 9 + y * 3) + 0.06 * Math.sin(a * 17 - y * 5);
  const skirt = twoSided(sheet(44, 20, (u, v) => k(c, 0.5 + 0.6 * Math.abs(Math.sin(u * Math.PI * 9 + v * 1.5)) + 0.12 * v), (u, v) => {
    const a = u * Math.PI * 2;
    const r = w * (0.95 - 0.62 * Math.min(1, v * 1.25) + (v > 0.62 ? 0.17 * Math.sin((v - 0.62) * 8.2) : 0)) * fold(a, v);
    return [Math.sin(a) * r, 0.02 + v * h * 0.77, Math.cos(a) * r * 0.86];
  }));
  const hood = twoSided(sheet(22, 12, (u, v) => k(c, 0.62 + 0.4 * Math.sin(u * Math.PI) + 0.1 * Math.sin(v * 9)), (u, v) => { // open at its front, and dark
    const a = 0.62 + u * (Math.PI * 2 - 1.24);
    const r = w * (0.36 + 0.12 * Math.sin(v * Math.PI)) * (1 - 0.72 * v ** 3);
    return [Math.sin(a) * r, h * (0.74 + 0.26 * v), Math.cos(a) * r * 1.15 + w * 0.1 * v];
  }));
  const sleeves = [-1, 1].map((s) => twoSided(sheet(14, 9, (u, v) => k(c, 0.55 + 0.45 * Math.abs(Math.sin(u * 12)) * (0.6 + 0.4 * v)), (u, v) => {
    const a = u * Math.PI * 2;
    const r = w * (0.17 + 0.24 * v * v);
    const [x, y, z] = [s * w * (0.32 + 0.56 * v), h * (0.69 - 0.2 * v - 0.05 * v * v), w * (0.05 + 0.75 * v)];
    return [x + Math.sin(a) * r * 0.6, y + Math.cos(a) * r - r * v * 0.7, z + Math.sin(a) * r * 0.4];
  })));
  const dark = [placed(sp(w * 0.33, 0, 0, 0, VOID, 1, 1.25, 0.8, 10), 0, h * 0.86, 0), ...[-1, 1].map((s) => placed(sp(w * 0.2, 0, 0, 0, VOID, 0.7, 1.2, 0.5, 8), s * w * 0.8, h * 0.47, w * 0.68))];
  const sash = [lathe([[w * 0.47, 0], [w * 0.5, 0.05], [w * 0.46, 0.1]], 0, h * 0.45, 0, k(c, 0.5), 18), strand([[w * 0.1, h * 0.47, w * 0.45], [w * 0.16, h * 0.32, w * 0.58], [w * 0.12, h * 0.14, w * 0.7]], 0.03, 0.022, k(c, 0.5), 5)];
  return [swayed('cloth', [skirt, ...sash], { pivot: [0, h * 0.8, 0], axis: [0.5, 0, 1], swing: 0.018, rate: 0.8 }, { low: 0.55, reach: 0.4, metres: 0.9 }), swayed('cloth', sleeves, { pivot: [0, h * 0.7, 0], axis: [1, 0, 0], swing: 0.035, rate: 0.6, phase: 1 }), ...build({ cloth: [hood, ...dark] })];
};

/** A tree dead from the root, its trunk cut all round with strokes in fives, as high as a man can reach and then a good deal higher. */
const tallyTree: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.24, 0.21, 0.2], 0.3);
  const trunkR = (y: number): number => w * (0.62 + 0.42 * Math.exp(-y * 1.3) - 0.3 * (y / h));
  const tall = h * 0.62;
  const trunk = sheet(26, 30, (u, v) => k(c, 0.75 + 0.4 * Math.abs(Math.sin(u * 63 + Math.sin(v * 21) * 1.5))), (u, v) => {
    const a = u * Math.PI * 2;
    const y = v * tall;
    const r = trunkR(y) * (1 + 0.09 * Math.sin(a * 5 + y * 0.6) + 0.04 * Math.sin(a * 13));
    return [Math.sin(a) * r + 0.2 * Math.sin(y * 0.5), y - 0.2, Math.cos(a) * r];
  });
  const wood: G[] = [trunk];
  const branch = (from: V3, dir: number, up: number, len: number, r: number, deep: number): void => {
    const to: V3 = [from[0] + Math.sin(dir) * Math.cos(up) * len, from[1] + Math.sin(up) * len, from[2] + Math.cos(dir) * Math.cos(up) * len];
    wood.push(stem(from, to, r, r * 0.55, 6, k(c, 0.8 + rng() * 0.3)));
    if (deep) for (const s of [-1, 1]) branch(to, dir + s * (0.4 + rng() * 0.6), up + (rng() - 0.6) * 0.7, len * (0.55 + rng() * 0.2), r * 0.52, deep - 1);
  };
  for (let i = 0; i < 6; i++) branch([0.2 * Math.sin(tall * 0.5), tall * (0.72 + i * 0.05), 0], i * 1.1 + rng(), 0.3 + rng() * 0.6, h * 0.17, w * 0.24, 2);
  for (let i = 0; i < 7; i++) wood.push(strand([[0, 0.5, 0], [Math.sin(i * 0.9) * w * 1.2, 0.2, Math.cos(i * 0.9) * w * 1.2], [Math.sin(i * 0.9) * w * 2.3, -0.12, Math.cos(i * 0.9) * w * 2.3]], w * 0.3, 0.06, c, 7));
  const cuts: G[] = [];
  const pale: Rgb = [0.62, 0.52, 0.38];
  for (let y = 0.5; y < tall * 0.86; y += 0.34) {
    const n = Math.floor((trunkR(y) * Math.PI * 2) / 0.44);
    for (let i = 0; i < n; i++) {
      if (y > 2.4 && rng() < 0.12) continue;
      const a = (i / n) * Math.PI * 2 + y;
      const r = trunkR(y) * (1 + 0.09 * Math.sin(a * 5 + y * 0.6) + 0.04 * Math.sin(a * 13)) + 0.012;
      const last = y > tall * 0.8 && i > n / 2;
      if (last) continue;
      const lay = (g: G): G => placed(g, Math.sin(a) * r + 0.2 * Math.sin(y * 0.5), y - 0.2, Math.cos(a) * r, a);
      const tone = k(pale, y > 3 ? 1.15 : 0.55 + (y / 3) * 0.5);
      for (let q = 0; q < 4; q++) cuts.push(lay(bx(0.02, 0.2 + rng() * 0.05, 0.03, (q - 1.5) * 0.062, 0, 0, tone)));
      cuts.push(lay(bx(0.3, 0.02, 0.034, 0, 0, 0, tone).rotateZ(0.5)));
    }
  }
  return build({ bark: wood, wood: cuts }, [], { low: 0.5, reach: 1.2 });
};

/** A lamp on its table that went out of the reach of time: the flame leaning in a draught and staying leaned, the dust it lit hanging, a drop off a glass halfway down. */
const stillLamp: ShapeFn = (p) => {
  const h = p.h;
  const rng = rngOf(p);
  const top = h * 0.52;
  const c = toneOf(p, OAK, 0.2);
  const wood = [cy(p.w, p.w * 0.96, 0.06, 0, top - 0.06, 0, c, 20), lathe([[0.3, 0], [0.26, 0.05], [0.07, 0.12], [0.05, top * 0.5], [0.09, top * 0.75], [0.06, top - 0.08]], 0, 0, 0, k(c, 0.8), 10)];
  const lamp = [lathe([[0.12, 0], [0.13, 0.03], [0.05, 0.07], [0.1, 0.16], [0.11, 0.22], [0.05, 0.27], [0.06, 0.3]], 0, top, 0, BRASS, 16), ring(0.055, 0.012, 0, top + 0.3, 0, k(BRASS, 1.2), 'y', 14)];
  const chimney = lathe([[0.05, 0], [0.085, 0.08], [0.055, 0.22], [0.048, 0.36]], 0, top + 0.3, 0, [0.85, 0.88, 0.9], 14);
  const flame = placed(sp(0.032, 0, 0, 0, [1, 0.78, 0.4], 0.8, 2.6, 0.8, 9), 0.028, top + 0.42, 0, 0, 0, -0.55);
  const dust: G[] = [];
  for (let i = 0; i < 130; i++) {
    const [a, r, y] = [rng() * 6.283, 0.15 + rng() * 1.25, top + rng() * (h - top) * 1.2];
    dust.push(sp(0.006 + rng() * 0.007, Math.sin(a) * r, y, Math.cos(a) * r, k([1, 0.84, 0.6], 0.35 + 0.5 / (1 + r * 2)), 1, 1, 1, 4));
  }
  const spilt = [lathe([[0.045, 0], [0.05, 0.12], [0.046, 0.12], [0.04, 0.01]], 0, 0, 0, [0.75, 0.85, 0.88], 12)].map((g) => placed(g, p.w * 0.95, top - 0.02, 0.12, 0, 0, -1.1));
  const drops = [0.12, 0.2, 0.31].map((q, i) => sp(0.017 + i * 0.004, p.w * 1.12 + q * 0.2, top - q, 0.12, [0.8, 0.88, 0.95], 1, 1.5, 1, 7));
  const page = twoSided(sheet(6, 5, (u) => k([0.82, 0.78, 0.66], 0.8 + 0.2 * Math.sin(u * 4)), (u, v) => [-p.w * 0.5 - 0.1 + u * 0.22, top + 0.02 + 0.2 * Math.sin(u * 2.2), 0.1 + v * 0.3])); // a leaf, half turned
  return [...build({ wood, metal: lamp, cloth: [page], glassware: [chimney, ...spilt, ...drops] }, [], { low: 0.6, reach: 0.6 }), { mat: 'glow', geo: build({ glow: [flame, ...dust] })[0]!.geo! }, { mat: 'glow', light: 'window', at: [0.03, top + 0.45, 0], halo: 0.5, haloGain: 0.25, power: 1.3 }];
};

/** A stand of reeds that are not reeds: thin pipes, each with its stops cut in it, growing in clumps and swaying to no wind. */
const fluteReeds: ShapeFn = (p) => {
  const rng = rngOf(p);
  const c = toneOf(p, [0.5, 0.47, 0.4], 0.3);
  const tufts: G[][] = [[], [], []];
  const n = Math.round(34 * p.w * p.d);
  for (let i = 0; i < n; i++) {
    const [a, r] = [rng() * 6.283, Math.sqrt(rng())];
    const [x, z, tall] = [Math.sin(a) * r * p.w, Math.cos(a) * r * p.d, p.h * (0.5 + rng() * 0.5) * (1 - r * 0.3)];
    const rad = 0.022 + rng() * 0.024;
    const lean: V3 = [x + (rng() - 0.5) * 0.35, tall, z + (rng() - 0.5) * 0.35];
    const own = k(c, 0.7 + rng() * 0.6);
    const into = tufts[i % 3]!;
    const on = (t: number, dx = 0, dz = 0): V3 => [x + (lean[0] - x) * t + dx, tall * t, z + (lean[2] - z) * t + dz];
    into.push(tube([x, -0.05, z], lean, rad, own, 6, rad * 0.85), placed(ring(rad, rad * 0.3, 0, 0, 0, k(own, 1.35), 'y', 8), ...lean));
    for (let q = 0; q < 5; q++) into.push(sp(rad * 0.42, ...on(0.5 + q * 0.09, 0, rad * 0.82), VOID, 1, 1.3, 0.6, 5));
    if (i % 4 === 0) into.push(tube(on(0.36), on(0.44, rad * 2.2, 0), rad * 1.05, k(own, 0.7), 5)); // a joint
  }
  return tufts.flatMap((g, i) => (g.length ? [swayed('wood', g, { pivot: [0, 0, 0], axis: [i - 1, 0, 1], swing: 0.03, rate: 0.55 + i * 0.13, phase: i * 2 }, { low: 0.5, reach: 0.7 })] : []));
};

/** A dancer of the court: a robe turning, sleeves lifted, a smooth place where a face would go. `v` turns its step. It never comes to the end of the measure. */
const dancer: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const v = p.set?.v ?? 0;
  const c = toneOf(p, [0.2, 0.17, 0.24], 0.35);
  const spin = v * 1.7;
  const skirt = twoSided(sheet(36, 12, (u, t) => k(c, 0.55 + 0.75 * Math.abs(Math.sin(u * 28 + t * 3)) * (0.6 + 0.4 * t)), (u, t) => {
    const a = u * Math.PI * 2 + t * 0.9;
    const r = w * (0.24 + 0.78 * (1 - t) ** 1.6) * (1 + 0.14 * (1 - t) * Math.sin(a * 7));
    return [Math.sin(a) * r, 0.05 + 0.07 * Math.sin(a * 3) * (1 - t) + t * h * 0.52, Math.cos(a) * r];
  }));
  const body = lathe([[w * 0.24, 0], [w * 0.2, h * 0.06], [w * 0.33, h * 0.2], [w * 0.3, h * 0.27], [w * 0.1, h * 0.31], [w * 0.09, h * 0.36]], 0, h * 0.55, 0, k(c, 1.15), 14);
  const head = placed(sp(w * 0.22, 0, 0, 0, [0.7, 0.66, 0.68], 0.9, 1.22, 1, 18), 0.02, h * 0.94, 0, 0, 0.1, 0.16);
  const veil = twoSided(sheet(12, 9, (u) => k(c, 0.8 + 0.5 * Math.abs(Math.sin(u * 9))), (u, t) => {
    const a = 1.1 + u * (Math.PI * 2 - 2.2);
    const r = w * (0.25 + 0.4 * t * t);
    return [Math.sin(a) * r, h * (1.005 - 0.36 * t), Math.cos(a) * r - w * 0.18 * t];
  }));
  const arms = [-1, 1].flatMap((s) => {
    const up = s === 1 ? 1 : 0.35;
    const hand: V3 = [s * w * 0.95, h * (0.72 + 0.26 * up), w * 0.25 * s];
    const elbow: V3 = [s * w * 0.62, h * (0.74 + 0.06 * up), w * 0.08];
    return [strand([[s * w * 0.28, h * 0.8, 0], elbow, hand], w * 0.1, w * 0.06, k(c, 1.1), 7), sp(w * 0.07, ...hand, [0.6, 0.56, 0.58], 1, 1.5, 0.7, 7), twoSided(sheet(5, 6, (u) => k(c, 0.7 + 0.5 * Math.sin(u * 9) ** 2), (u, t) => [elbow[0] + (hand[0] - elbow[0]) * u, elbow[1] + (hand[1] - elbow[1]) * u - t * h * 0.17 * (0.4 + u * 0.6), elbow[2] + (hand[2] - elbow[2]) * u + 0.05 * Math.sin(t * 6)]))];
  });
  return [swayed('cloth', [skirt, body, veil, ...arms].map((g) => g.rotateY(spin)), { pivot: [0, 0, 0], axis: [0, 1, 0], swing: 0.5, rate: 0.7, phase: v * 1.3 }, { low: 0.55, reach: 0.5, metres: 0.8 }), swayed('wax', [head.rotateY(spin)], { pivot: [0, 0, 0], axis: [0, 1, 0], swing: 0.5, rate: 0.7, phase: v * 1.3 })];
};

/** A bench of a lecture hall, its book ledge, and in some of its places a coat, a hat, a programme: whoever sat there has not come back. */
const seats: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, OAK, 0.2);
  const wood: G[] = [bx(w * 2, 0.05, d * 0.9, 0, h * 0.44, 0, c), placed(bx(w * 2, h * 0.52, 0.05, 0, 0, 0, k(c, 0.9)), 0, h * 0.72, -d * 0.62, 0, -0.12), bx(w * 2, 0.045, 0.2, 0, h * 0.98, -d * 0.78, k(c, 1.12))];
  const n = Math.max(2, Math.round(w * 1.4));
  for (let i = 0; i <= n; i++) wood.push(bx(0.06, h * 0.96, d * 1.5, -w + 0.03 + i * ((2 * w - 0.06) / n), h * 0.48, -d * 0.1, k(c, 0.75)));
  const cloth: G[] = [];
  for (let i = 0; i < n; i++) {
    const x = -w + (i + 0.5) * ((2 * w) / n);
    const roll = rng();
    if (roll < 0.35) cloth.push(twoSided(sheet(9, 9, (u, t) => k([0.22, 0.2, 0.2], 0.7 + 0.5 * Math.abs(Math.sin(u * 7 + t * 4))), (u, t) => [x + (u - 0.5) * 0.5, h * (0.98 - Math.min(t, 0.62) * 0.8) + 0.03 * Math.sin(u * 9), -d * 0.6 + 0.07 + Math.max(0, t - 0.55) * 0.9 + 0.03 * Math.sin(u * 11 + t * 5)])));
    else if (roll < 0.6) cloth.push(cy(0.15, 0.16, 0.02, x, h * 0.44 + 0.03, 0.02, [0.15, 0.14, 0.14], 16), cy(0.09, 0.1, 0.11, x, h * 0.44 + 0.04, 0.02, [0.17, 0.155, 0.15], 14));
    if (rng() < 0.5) cloth.push(placed(bx(0.15, 0.006, 0.22, 0, 0, 0, [0.8, 0.76, 0.64]), x + 0.1, h * 0.44 + 0.03, 0.12, rng()));
  }
  return build({ wood, cloth }, [], { low: 0.6, reach: 0.5 });
};

/** The throne: basalt, much too large, on its steps, a canopy of points over it and no one in it; the arms worn by hands of the wrong size. */
const throne: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.2, 0.19, 0.24], 0.4);
  const stone: G[] = [];
  for (let i = 0; i < 3; i++) stone.push(box(w * (2 - i * 0.24), h * 0.05, d * (2 - i * 0.24), 0, h * 0.025 + i * h * 0.05, -d * 0.02 * i, k(c, 0.85 + i * 0.1), 0.5));
  const y0 = h * 0.15;
  const [sw, sd] = [w * 0.66, d * 0.6];
  stone.push(box(sw * 2, h * 0.15, sd * 1.5, 0, y0 + h * 0.075, -d * 0.16, c, 0.5), box(sw * 1.7, h * 0.03, sd * 1.4, 0, y0 + h * 0.165, -d * 0.12, k(c, 1.3), 0.5));
  for (const s of [-1, 1]) { // the arms, ending in heads worn quite smooth
    stone.push(box(w * 0.2, h * 0.27, sd * 1.4, s * sw * 0.95, y0 + h * 0.135, -d * 0.14, k(c, 1.08), 0.5));
    stone.push(sp(w * 0.17, s * sw * 0.95, y0 + h * 0.29, d * 0.26, k(c, 1.35), 1, 0.85, 1.25, 12));
  }
  const rock: G[] = [];
  const back = h * 0.56;
  rock.push(plate([[-sw * 0.96, 0], [sw * 0.96, 0], [sw * 0.86, back * 0.72], [sw * 0.42, back * 0.9], [0, back * 1.05], [-sw * 0.42, back * 0.9], [-sw * 0.86, back * 0.72]], d * 0.24, c, 0.03).translate(0, y0 + h * 0.12, -d * 0.62));
  for (let i = -3; i <= 3; i++) { // the points of it, going up out of the light
    const tall = h * (0.26 - Math.abs(i) * 0.03);
    rock.push(placed(cy(w * 0.07, 0.01, tall, 0, 0, 0, k(c, 1.15), 5), i * sw * 0.29, y0 + h * 0.12 + back * (1.0 - Math.abs(i) * 0.1), -d * 0.62, 0, 0.06, -i * 0.07));
  }
  const inlay: G[] = [];
  const glow = p.set?.glow ?? 'purple';
  const hue = ANOMALY[glow];
  inlay.push(placed(ring(sw * 0.34, 0.03, 0, 0, 0, k(hue, 0.7), 'z', 30), 0, y0 + h * 0.12 + back * 0.62, -d * 0.62 + d * 0.13), placed(plate(starOf(7, sw * 0.27, 0.42), 0.02, k(hue, 0.55)), 0, y0 + h * 0.12 + back * 0.62, -d * 0.62 + d * 0.135));
  for (let i = 0; i < 8; i++) inlay.push(bx(0.025, back * (0.1 + rng() * 0.16), 0.02, (i - 3.5) * sw * 0.2, y0 + h * 0.2 + back * 0.2, -d * 0.62 + d * 0.135, k(hue, 0.45)));
  const cushion = [placed(lump(sw * 0.62, h * 0.035, rng, [0.2, 0.09, 0.16], [0.32, 0.14, 0.24], 0.5, { seg: 16, rows: 6, rough: 0.08 }), 0, y0 + h * 0.175, -d * 0.1)];
  return build({ stone, rock, cloth: cushion }, [{ mat: 'glow', geo: build({ glow: inlay })[0]!.geo! }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, h * 0.5, d * 0.3], haloGain: 0.1, power: 1.4 }], { low: 0.5, reach: 1.6, metres: 2.4 });
};

/** A ring of little fluted toadstools, as many to a yard as it can take, their undersides alight (`glow`). */
const fungusRing: ShapeFn = (p) => {
  const rng = rngOf(p);
  const flesh: G[] = [];
  const gills: G[] = [];
  const glow = p.set?.glow ?? 'purple';
  const n = Math.round(p.w * 17);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.05;
    const r = p.w * (0.9 + (rng() - 0.5) * 0.16);
    const s = 0.5 + rng() ** 2 * 1.3;
    const tall = 0.17 * s + p.h * 0.18 * rng();
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const lean: V3 = [x + (rng() - 0.5) * 0.08, tall, z + (rng() - 0.5) * 0.08];
    const cap = 0.07 + 0.07 * s;
    const own = mix([0.66, 0.6, 0.6], ANOMALY[glow], 0.12 + rng() * 0.14);
    flesh.push(tube([x, -0.02, z], lean, 0.02 * s + 0.008, k(own, 0.9), 6, 0.016 * s), placed(lathe([[cap, 0], [cap * 0.9, cap * 0.3], [cap * 0.5, cap * 0.62], [0.004, cap * 0.75]], 0, 0, 0, k(own, 0.62 + rng() * 0.4), 10), ...lean, 0, (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.3));
    if (rng() < 0.6) gills.push(disc(cap * 0.86, lean[0], lean[1] - 0.004, lean[2], k(ANOMALY[glow], 0.4 + rng() * 0.5), false, 9));
  }
  return build({ cloth: flesh }, [{ mat: 'glow', geo: build({ glow: gills })[0]!.geo! }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, 0.6, 0], haloGain: 0.1, power: 0.9 }], { low: 0.6, reach: 0.14, metres: 0.6 });
};

/** A long table laid for a council of small folk: stumps to sit on, cups of the moon-tree's wine, a paper with marks all down it. */
const councilTable: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.36, 0.28, 0.21], 0.3);
  const wood: G[] = [];
  for (let i = 0; i < 3; i++) wood.push(shaken(bx(w * 2 - rng() * 0.3, 0.09, (d * 0.62 * 2) / 3 - 0.02, (rng() - 0.5) * 0.1, h * 0.52, ((i - 1) * d * 0.62 * 2) / 3, k(c, 0.85 + rng() * 0.3)), 0.012, i));
  for (const s of [-0.7, 0.7]) wood.push(cy(0.2, 0.26, h * 0.5, s * w, 0, 0, k(c, 0.7), 9));
  const stools = [-0.75, -0.25, 0.25, 0.75].flatMap((u) => [-1, 1].map((s) => cy(0.17, 0.2, h * 0.3, u * w + (rng() - 0.5) * 0.15, 0, s * d * 1.02, k(c, 0.75 + rng() * 0.3), 9)));
  const cups: G[] = [];
  const wine: G[] = [];
  for (let i = 0; i < 9; i++) {
    const [x, z] = [(rng() - 0.5) * w * 1.7, (rng() - 0.5) * d * 0.9];
    cups.push(lathe([[0.035, 0], [0.055, 0.03], [0.06, 0.09], [0.052, 0.09], [0.045, 0.03]], x, h * 0.565, z, k([0.5, 0.36, 0.2], 0.7 + rng() * 0.5), 10));
    if (rng() < 0.7) wine.push(disc(0.05, x, h * 0.565 + 0.07, z, [0.42, 0.16, 0.36], true, 10));
  }
  const gourd = lathe([[0.1, 0], [0.16, 0.1], [0.13, 0.22], [0.05, 0.28], [0.07, 0.4], [0.03, 0.46]], w * 0.25, h * 0.565, 0.02, [0.5, 0.4, 0.2], 14);
  const paper = [placed(bx(0.3, 0.005, 0.42, 0, 0, 0, [0.76, 0.7, 0.54]), -w * 0.3, h * 0.57, 0, 0.2), ...Array.from({ length: 11 }, (_, i) => placed(bx(0.05 + rng() * 0.16, 0.004, 0.012, 0, 0, 0, [0.16, 0.1, 0.08]), -w * 0.3 - 0.03, h * 0.5735, -0.17 + i * 0.034, 0.2))];
  const candle = [cy(0.03, 0.034, 0.16, -w * 0.62, h * 0.565, 0.05, [0.8, 0.74, 0.58], 9)];
  return build({ wood: [...wood, ...stools, ...cups, gourd], liquid: wine, cloth: paper, wax: candle }, [lit('lamp', -w * 0.62, h * 0.565 + 0.2, 0.05, 0.35)], { low: 0.6, reach: 0.5 });
};

/** A tall stone lamp of the dream cities on its pillar: a pierced head, a light in it (`glow`: of what hue; `v` 1: dead). */
const dreamLamp: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const c = toneOf(p, [0.45, 0.42, 0.45], 0.5);
  const stone = [box(w * 2, h * 0.07, w * 2, 0, h * 0.035, 0, k(c, 0.8), 0.5), lathe([[w * 0.72, 0], [w * 0.5, h * 0.05], [w * 0.34, h * 0.1], [w * 0.3, h * 0.38], [w * 0.38, h * 0.55], [w * 0.62, h * 0.63], [w * 0.7, h * 0.66], [w * 0.66, h * 0.672], [w * 0.1, h * 0.674]], 0, h * 0.07, 0, c, 8)];
  const y = h * 0.735;
  const ribs = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return strand([[Math.sin(a) * w * 0.5, y, Math.cos(a) * w * 0.5], [Math.sin(a) * w * 0.72, y + h * 0.075, Math.cos(a) * w * 0.72], [Math.sin(a) * w * 0.52, y + h * 0.18, Math.cos(a) * w * 0.52]], w * 0.07, w * 0.06, k(c, 1.2), 5);
  });
  const cap = [lathe([[w * 0.72, 0], [w * 0.76, h * 0.015], [w * 0.4, h * 0.05], [w * 0.13, h * 0.08], [w * 0.17, h * 0.1], [0.005, h * 0.13]], 0, y + h * 0.15, 0, k(c, 1.1), 8)];
  const glow = p.set?.glow;
  const dead = p.set?.v === 1;
  const flame = sp(w * 0.3, 0, y + h * 0.075, 0, glow ? k(ANOMALY[glow], 1.1) : [1, 0.76, 0.42], 1, 1.4, 1, 10);
  return build({ stone, rock: [...ribs, ...cap] }, dead ? [] : [{ mat: 'glow', geo: build({ glow: [flame] })[0]!.geo! }, glow ? { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, y + h * 0.08, 0], haloGain: 0.4, power: 1.6 } : { mat: 'glow', light: 'lamp', at: [0, y + h * 0.08, 0], flame: 0.01, halo: 1, haloGain: 0.6 }], { low: 0.55, reach: 1 });
};

/** Things on a cloth spread for a rite: a drum, a bowl, knives set out, bones cast (`v` 1: flutes laid in a fan, and no one's hands to them). */
const riteCloth: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const rng = rngOf(p);
  const c = toneOf(p, [0.34, 0.13, 0.14], 0.4);
  const mat = sheet(18, 14, (u, v) => {
    const edge = Math.min(u, 1 - u, v, 1 - v);
    return edge < 0.06 ? k(GILT, 0.7) : edge < 0.1 ? k(c, 0.6) : k(c, 0.85 + 0.25 * Math.sin(u * 40) * Math.sin(v * 31));
  }, (u, v) => [(u - 0.5) * 2 * w, 0.03 + 0.02 * Math.sin(u * 11 + v * 7) ** 2, (0.5 - v) * 2 * d]);
  const wood: G[] = [];
  const bone: G[] = [];
  const metal: G[] = [];
  if (p.set?.v === 1) {
    for (let i = 0; i < 9; i++) {
      const a = -1 + i * 0.25;
      const lay = (g: G): G => placed(g, Math.sin(a) * w * 0.5, 0.07, -d * 0.4 + Math.cos(a) * d * 0.8, a);
      const own = k(i % 2 ? BONE : [0.36, 0.27, 0.18], 0.8 + rng() * 0.3);
      bone.push(lay(placed(cy(0.022, 0.026, 0.62, 0, -0.31, 0, own, 8), 0, 0, 0, 0, Math.PI / 2)));
      for (let q = 0; q < 6; q++) bone.push(lay(sp(0.009, 0, 0.022, -0.1 + q * 0.06, VOID, 1, 0.5, 1, 5)));
    }
  } else {
    wood.push(lathe([[0.18, 0], [0.24, 0.12], [0.21, 0.3], [0.23, 0.34]], -w * 0.5, 0.04, -d * 0.3, [0.3, 0.17, 0.12], 16));
    bone.push(disc(0.22, -w * 0.5, 0.385, -d * 0.3, [0.74, 0.66, 0.52], true, 16));
    metal.push(lathe([[0.08, 0], [0.2, 0.08], [0.24, 0.13]], w * 0.25, 0.04, 0, BRASS, 18), lathe([[0.235, 0.13], [0.2, 0.09], [0.05, 0.035]], w * 0.25, 0.04, 0, k(BRASS, 0.8), 18)); // a bowl, and its inside
    for (let i = 0; i < 4; i++) metal.push(placed(plate([[0, 0], [0.035, 0.05], [0.025, 0.26], [0, 0.34], [-0.02, 0.2]], 0.01, [0.56, 0.56, 0.58]), -w * 0.1 + i * 0.16, 0.05, d * 0.45, 0, Math.PI / 2), placed(cy(0.018, 0.018, 0.13, 0, 0, 0, IRON, 6), -w * 0.1 + i * 0.16, 0.055, d * 0.43, 0, -Math.PI / 2));
    for (let i = 0; i < 12; i++) bone.push(placed(tube([-0.05, 0, 0], [0.05, 0, 0], 0.011, k(BONE, 0.9), 5), w * 0.55 + (rng() - 0.5) * 0.5, 0.06, -d * 0.4 + (rng() - 0.5) * 0.5, rng() * 6));
  }
  return build({ cloth: [mat], wood, bone, metal }, [], { low: 1, reach: 0.1, metres: 0.8 });
};

/** Thorns of the grove: black limbs out of the ground, forking, wet, the ends of them feeling about. */
const feelers: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.13, 0.12, 0.13], 0.2);
  const groups: G[][] = [[], [], []];
  const n = Math.max(3, Math.round(w * 4));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rng();
    const r = w * 0.55 * rng();
    const into = groups[i % 3]!;
    const tall = h * (0.55 + rng() * 0.45);
    const out = 0.4 + rng() * 0.8;
    const tip: V3 = [Math.sin(a) * (r + w * out * 0.8), tall * 0.86, Math.cos(a) * (r + w * out * 0.8)];
    const mid: V3 = [Math.sin(a) * (r + w * 0.3), tall * 0.55, Math.cos(a) * (r + w * 0.3)];
    into.push(strand([[Math.sin(a) * r, -0.2, Math.cos(a) * r], mid, [mid[0] * 1.15, tall, mid[2] * 1.15], tip], 0.15 + rng() * 0.09, 0.02, k(c, 0.8 + rng() * 0.5), 8, 16));
    into.push(strand([mid, [mid[0] * 1.6 + 0.1, tall * 0.62, mid[2] * 1.6], [mid[0] * 2, tall * 0.5, mid[2] * 2 + 0.1]], 0.08, 0.014, k(c, 1.1), 6));
    for (let q = 0; q < 6; q++) into.push(placed(ring(0.04, 0.012, 0, 0, 0, [0.4, 0.3, 0.32], 'z', 8), mid[0] * (1 + q * 0.03), tall * (0.56 + q * 0.07), mid[2] * (1 + q * 0.03) + 0.1, a));
  }
  return groups.flatMap((g, i) => (g.length ? [swayed('rock', g, { pivot: [0, 0, 0], axis: [i - 1, 0, 1], swing: 0.045, rate: 0.7 + i * 0.2, phase: i * 2.1 }, { low: 0.5, reach: 0.9 })] : []));
};

/** Spikes of rock grown the wrong way: `v` 0 in a cluster up out of the ground, black; 1 a bowed rib. */
const fangs: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.24, 0.24, 0.28], 0.5);
  const rock: G[] = [];
  const n = Math.max(3, Math.round((w + d) * 3));
  for (let i = 0; i < n; i++) {
    const [a, r] = [rng() * 6.283, Math.sqrt(rng())];
    const [x, z] = [Math.sin(a) * r * w * 0.8, Math.cos(a) * r * d * 0.8];
    const tall = h * (1 - r * 0.65) * (0.7 + rng() * 0.3);
    const at: V3 = [x * 1.3 + (rng() - 0.5) * 0.4, tall, z * 1.3 + (rng() - 0.5) * 0.4];
    rock.push(shaken(stem([x, -0.3, z], at, (0.16 + 0.2 * (1 - r)) * Math.max(0.7, w), 0.015, 6, k(c, 0.7 + rng() * 0.6)), 0.03, i + p.seed));
  }
  rock.push(spike(0, 0, 0, w * 0.4, h * 0.3, k(c, 0.8)));
  return build({ rock }, [], { low: 0.5, reach: 1.1 });
};

/** Globes run together like bubbles on water, thin as breath: a rim of colour on each, and deep in the largest a spark that is a long way off. */
const bubbles: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const glow = p.set?.glow ?? 'green';
  const film: G[] = [];
  const rims: G[] = [];
  const sparks: G[] = [];
  const all: [number, number, number, number][] = [[0, h * 0.42, 0, h * 0.42]];
  for (let i = 0; i < 11; i++) { // each against one that is there already
    const [on, r] = [all[Math.floor(rng() * Math.min(all.length, 5))]!, h * (0.08 + rng() ** 2 * 0.24)];
    const [a, up] = [rng() * Math.PI * 2, rng() * 1.5 - 0.55];
    const far = (on[3] + r) * 0.9;
    all.push([on[0] + Math.sin(a) * Math.cos(up) * far * Math.min(1, w / h + 0.2), Math.max(r * 0.8, on[1] + Math.sin(up) * far), on[2] + Math.cos(a) * Math.cos(up) * far, r]);
  }
  all.forEach(([x, y, z, r], i) => {
    const hue = mix([0.55, 0.85, 0.95], [0.9, 0.7, 0.95], (i * 0.37) % 1);
    film.push(sp(r, x, y, z, hue, 1, 1, 1, 20));
    for (const [turn, tilt, c] of [[i * 1.3, 0.5, mix(hue, ANOMALY[glow], 0.45)], [i * 1.3 + 1.7, -0.7, mix(hue, [1, 1, 1], 0.3)]] as const) rims.push(placed(ring(r * 1.004, 0.004 + r * 0.008, 0, 0, 0, k(c, 0.6), 'z', 36), x, y, z, turn, tilt));
    rims.push(placed(sheet(5, 4, (u, v) => k([0.9, 0.96, 1], Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.8), (u, v) => { // the window it gives back, that is in no wall here
      const [b, e] = [0.5 + u * 0.55, 0.45 + v * 0.45];
      return [Math.sin(b) * Math.cos(e) * r * 1.008, Math.sin(e) * r * 1.008, Math.cos(b) * Math.cos(e) * r * 1.008];
    }), x, y, z, i * 0.9));
    if (i < 4) sparks.push(sp(r * 0.1, x, y, z, k(ANOMALY[glow], 0.9), 1, 1, 1, 7), ring(r * 0.3, 0.006, x, y, z, k(ANOMALY[glow], 0.45), i % 2 ? 'x' : 'y', 22));
  });
  return [{ mat: 'glassware', geo: build({ glassware: film })[0]!.geo! }, { mat: 'glow', geo: build({ glow: [...rims, ...sparks] })[0]!.geo! }];
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_bubbles: bubbles,
  sc_face: godFace, sc_bokrug: bokrug, sc_cat: cat, sc_robe: robe, sc_tally_tree: tallyTree, sc_still_lamp: stillLamp, sc_flute_reeds: fluteReeds, sc_dancer: dancer, sc_seats: seats, sc_throne: throne,
  sc_fungus_ring: fungusRing, sc_council: councilTable, sc_dream_lamp: dreamLamp, sc_rite_cloth: riteCloth, sc_feelers: feelers, sc_fangs: fangs,
};
