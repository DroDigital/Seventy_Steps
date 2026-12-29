/**
 * What lies in and under the ground of the secrets' scenes: a light that stands by itself, a body under its sheet, a tomb whose slab is ajar
 * over a stair, a burrow in a bank, and the dead of the Nameless City in their wrappings. (render/scenes/kit.ts; data/sceneKits.ts has their sizes.)
 */

import { candleFire } from '../fireSpot';
import type { FlameHue } from '../flameRamp';
import { box, tileUv } from '../meshKit';
import type { Rgb } from '../palette';
import { BONE, build, bx, cy, disc, EARTH, k, LINEN, lump, OAK, placed, rngOf, shaken, sheet, sp, strand, toneOf, tube, twoSided, VOID, type G, type ShapeFn } from './kit';

const HUE = { magenta: 'magenta', purple: 'violet', green: 'sickly' } as const satisfies Record<string, FlameHue>;

/** A light with nothing about it: the moon's, through a rent in the cloud, a glow of one of the three hues (`glow`), or warm light come from somewhere near (`lit`). `flame`: how strong; `v` 1: seen as a haze about where it hangs; its height, a tenth of a metre for as far as its kind of light reaches. */
const light: ShapeFn = (p) => {
  const glow = p.set?.glow;
  const power = p.set?.flame ?? 1;
  const wide = p.h * 10;
  if (p.set?.lit && p.set.lit !== 'moon') return [{ mat: 'glow', light: p.set.lit, at: [0, 0, 0], power, haloGain: p.set.v === 1 ? 0.35 : 0, flame: 0.01, ...(p.set.hue && { hue: p.set.hue }) }];
  return [glow && !p.set?.lit ? { mat: 'glow', light: 'sigil', at: [0, 0, 0], hue: HUE[glow], power, wide, haloGain: p.set?.v === 1 ? 0.35 : 0 } : { mat: 'glow', light: 'moon', at: [0, 0, 0], power, wide }];
};

/** Candles stood together in their own wax, each burnt down as far as it has been left. v: 1 of black wax, 2 of tallow and giving no light of their own (one of a ring), 3 both. */
const candleCluster: ShapeFn = (p) => {
  const v = p.set?.v ?? 0;
  const rng = rngOf(p);
  const wax: Rgb = v % 2 ? [0.13, 0.11, 0.13] : [0.78, 0.72, 0.58];
  const n = 5 + Math.floor(rng() * 4);
  const wicks: [number, number, number][] = [];
  const stubs: G[] = [placed(disc(p.w * 0.9, 0, 0, 0, k(wax, 0.7)), 0, 0.012, 0)];
  const dark: G[] = [];
  for (let i = 0; i < n; i++) {
    const [deg, r] = [i * 2.4 + rng() * 0.6, i === 0 ? 0 : p.w * (0.35 + rng() * 0.5)];
    const [x, z] = [Math.cos(deg) * r, Math.sin(deg) * r];
    const [h, w] = [p.h * (0.28 + rng() * 0.72) * (i === 0 ? 1.15 : 1), 0.028 + rng() * 0.02];
    stubs.push(cy(w * 1.08, w * 0.92, h, x, 0, z, k(wax, 0.9 + rng() * 0.2), 8), cy(w * 2, w * 1.2, 0.035, x, 0, z, k(wax, 0.8), 8));
    const run = h * (0.3 + rng() * 0.4);
    stubs.push(cy(w * 0.34, w * 0.2, run, x + Math.cos(i * 1.7) * w, h - run, z + Math.sin(i * 1.7) * w, k(wax, 1.05), 5)); // what has run down it
    dark.push(cy(0.005, 0.005, 0.03, x, h - 0.004, z, [0.08, 0.06, 0.05], 4));
    if (rng() < 0.86 || i === 0) wicks.push([x, h + 0.02, z]);
  }
  return [...build({ wax: stubs, trim: dark }, []), { mat: 'glow', ...candleFire('torch', wicks, 0.42, { halo: 0.6, haloGain: 0.45 }), power: v > 1 ? 0 : 0.75 * (p.set?.flame ?? 1), ...(p.set?.hue && { hue: p.set.hue }) }];
};

/** Someone under a sheet, roped at the chest and the ankles: along x, the head at -x, a foot come out of it. */
const shroud: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = toneOf(p, LINEN, 0.2);
  const over = (u: number, v: number): readonly [number, number, number] => { // the height of what is under it along its length, let fall to either side
    const x = -w + u * 2 * w;
    const t = v * 2 - 1;
    const body = Math.max(0.55 * Math.exp(-(((x + w * 0.8) / 0.17) ** 2)), 0.62 * Math.exp(-(((x + w * 0.3) / 0.36) ** 2)), 0.44 * Math.exp(-(((x - w * 0.2) / 0.5) ** 2)), 0.5 * Math.exp(-(((x - w * 0.86) / 0.14) ** 2)));
    const wide = d * (0.62 + 0.3 * Math.exp(-(((x + w * 0.35) / 0.4) ** 2)));
    const fold = 0.025 * Math.sin(x * 19 + t * 5) + 0.02 * Math.sin(x * 7 - t * 9);
    return [x, Math.max(0.02, h * 1.55 * body * Math.sqrt(Math.max(0, 1 - t * t)) + fold * (1 - t * t)), t * wide * (1 + 0.06 * Math.sin(x * 13))];
  };
  const stain = (u: number, v: number): Rgb => {
    const near = Math.exp(-((u - 0.36) ** 2) / 0.012 - (v - 0.6) ** 2 / 0.05);
    return [c[0] * (1 - 0.45 * near), c[1] * (1 - 0.7 * near), c[2] * (1 - 0.72 * near)];
  };
  const rope = [-0.34, 0.62].map((x) => strand([0.01, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.99].map((v) => {
    const at = over((x + 1) / 2, v);
    return [at[0], at[1] + 0.012, at[2]] as [number, number, number];
  }), 0.016, 0.016, [0.4, 0.33, 0.24], 5)); // two turns of rope over it, drawn down to what it covers
  return build({ cloth: [twoSided(sheet(34, 12, stain, over)), ...rope], bone: [placed(sp(0.055, 0, 0, 0, [0.5, 0.5, 0.44], 1, 1.7, 0.8, 7), w * 0.99, h * 0.25, d * 0.24, 0, 0.3)] }, [], { low: 0.7, reach: 0.3 });
};

/** A table-tomb, its ledger slid off and leaning down its side (+x): within, treads going down into the dark, and a light a long way under them. */
const vaultStair: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.5, 0.5, 0.48]);
  const t = 0.24;
  const wall = h * 0.72;
  const [bw, cx] = [w * 0.6, -w * 0.38]; // the tomb's half breadth, and its middle
  const stone: G[] = [
    box(t, wall, d * 2, cx - bw + t / 2, wall / 2, 0, c, 0.4), box(t, wall, d * 2, cx + bw - t / 2, wall / 2, 0, c, 0.4), box(bw * 2 - t * 2, wall, t, cx, wall / 2, -d + t / 2, c, 0.4), box(bw * 2 - t * 2, wall * 0.6, t, cx, wall * 0.3, d - t / 2, c, 0.4),
    box(bw * 2 + 0.2, 0.15, d * 2 + 0.2, cx, 0.075, 0, k(c, 0.8), 0.5), // its plinth, and the moulding along its top
    ...[-1, 1].map((s) => bx(t + 0.1, 0.09, d * 2 + 0.1, cx + s * (bw - t / 2), wall - 0.027, 0, k(c, 1.15))), bx(bw * 2 + 0.06, 0.09, t + 0.07, cx, wall - 0.036, -d + t / 2, k(c, 1.15)),
  ];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) stone.push(bx(0.06, wall * 0.62, 0.18, cx + s * (bw + 0.014), wall * 0.48, -d + 0.42 + i * ((d * 2 - 0.84) / 3), k(c, 0.75))); // pilasters down its sides
  const inner = d * 2 - t * 2;
  const treads: G[] = [];
  for (let i = 0; i < 7; i++) {
    const tall = Math.max(0.03, wall * 0.62 * (1 - i / 6.4));
    treads.push(box(bw * 2 - t * 2, tall, inner / 7 + 0.02, cx, tall / 2, d - t - (i + 0.5) * (inner / 7), k(c, 0.95 - i * 0.12), 0.4), bx(bw * 2 - t * 2, 0.03, 0.05, cx, tall, d - t - i * (inner / 7) - 0.03, k(c, 1.25 - i * 0.12)));
  }
  const lean = Math.atan2(wall, w - (cx + bw) - 0.12);
  const long = wall / Math.sin(lean) + 0.12;
  const onLeaf = (g: G): G => g.rotateZ(-lean).rotateY(0.05).translate(cx + bw + Math.cos(lean) * long * 0.5 + 0.08, wall * 0.5 + 0.1, -d * 0.03);
  const ledger = onLeaf(shaken(tileUv(box(long, 0.17, d * 1.94, 0, 0, 0, k(c, 1.2), 0.35), long, d * 2), 0.014, p.seed));
  const cross = [bx(long * 0.62, 0.035, 0.11, 0.05, 0.085, 0, k(c, 0.5)), bx(0.11, 0.035, d * 0.62, -long * 0.14, 0.085, 0, k(c, 0.5))].map(onLeaf);
  const chips = Array.from({ length: 9 }, () => placed(lump(0.05 + rng() * 0.09, 0.08, rng, c, k(c, 1.2), 0.4, { seg: 6, rows: 4 }), cx + (rng() - 0.5) * bw * 2.2, 0.02, d + rng() * 0.4, rng() * 6));
  const glow = p.set?.glow;
  return build({ stone: [...stone, ...treads], rock: [ledger, ...chips, ...cross] }, [
    { mat: 'glow', geo: sheet(6, 4, (u, v) => k(glow === 'green' ? [0.2, 0.9, 0.5] : [1, 0.62, 0.26], (1 - v) * (0.35 + 0.3 * Math.sin(u * Math.PI))), (u, v) => [cx + (u - 0.5) * (bw * 2 - t * 2), 0.04 + v * wall * 0.55, -d + t + 0.012]) }, // what comes up the stair, on its end wall
    { mat: 'glow', light: glow ? 'sigil' : 'lamp', at: [cx, wall * 0.5, -d * 0.4], ...(glow && { hue: HUE[glow] }), halo: 1.1, haloGain: 0.4, power: 0.9, flame: 0.01 },
  ], { low: 0.5, reach: 0.7 });
};

/** A burrow's mouth in a hump of earth: raw clay clawed back from it, roots hanging over it, and what was dragged there. `v` 1: treads cut in it. */
const burrow: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, EARTH, 0.4);
  const [mw, mh] = [w * 0.42, h * 0.56]; // the mouth
  const hump = sheet(26, 16, (_, v) => k(c, 0.8 + 0.35 * v), (u, v) => {
    const a = u * Math.PI;
    const r = Math.sin(v * Math.PI * 0.5);
    const [x, z] = [Math.cos(a) * w * (1 - r * 0.55), -Math.sin(a) * d * 1.5 * (1 - r * 0.72) + d * 0.6];
    const y = h * r * (1 + 0.06 * Math.sin(a * 5 + p.seed));
    return [x + 0.07 * Math.sin(y * 9 + a * 7), y, z + 0.08 * Math.cos(y * 7 + a * 11)];
  });
  const rim: G[] = [];
  const throat: G[] = [];
  for (let i = 0; i <= 12; i++) { // the ragged lip of the mouth, in clods
    const a = (i / 12) * Math.PI;
    const s = 0.2 + rng() * 0.16;
    rim.push(placed(lump(s, s * 1.3, rng, k(c, 0.9 + rng() * 0.3), k(c, 1.3), 0.3, { seg: 7, rows: 5 }), Math.cos(a) * mw * 1.1, Math.sin(a) * mh * 1.08 - 0.08, d * 0.62 + (rng() - 0.5) * 0.16, rng() * 6));
  }
  const face = sheet(24, 5, (_, v) => k(c, 0.95 - v * 0.2), (u, v) => { // the cut face of the bank about it
    const a = (1 - u) * Math.PI;
    const [ix, iy, ox, oy] = [Math.cos(a) * mw, Math.sin(a) * mh, Math.cos(a) * w, Math.sin(a) * h * 0.98];
    return [ix + (ox - ix) * v, iy + (oy - iy) * v, d * 0.62 - v * 0.05 + 0.05 * Math.sin(a * 17 + v * 9)];
  });
  for (let i = 0; i < 5; i++) { // the way in, going down into nothing
    const f = 1 - i * 0.13;
    throat.push(sheet(16, 1, k(c, [0.55, 0.36, 0.2, 0.08, 0.02][i]!), (u, v) => {
      const a = u * Math.PI;
      const g = f - v * 0.13;
      return [Math.cos(a) * mw * g, Math.sin(a) * mh * g, d * 0.6 - (i + v) * d * 0.22];
    }));
  }
  const back = disc(mw, 0, 0, 0, VOID).rotateX(Math.PI / 2).scale(1, mh / mw, 1).translate(0, 0, -d * 0.5);
  const roots = Array.from({ length: 7 }, (_, i) => {
    const x = -mw * 0.9 + (i / 6) * mw * 1.8;
    const top = Math.sqrt(Math.max(0.05, 1 - (x / mw) ** 2)) * mh;
    return strand([[x, top + 0.24, d * 0.6], [x + 0.05, top + 0.02, d * 0.74], [x + (rng() - 0.5) * 0.2, top - 0.2 - rng() * 0.3, d * 0.72], [x + (rng() - 0.5) * 0.3, top - 0.45 - rng() * 0.35, d * 0.7]], 0.035, 0.008, [0.22, 0.17, 0.13], 5);
  });
  const props = [ // two timbers and a cap hold it up
    ...[-1, 1].map((s) => tube([s * mw * 1.02, -0.1, d * 0.74], [s * mw * 0.9, mh * 0.94, d * 0.7], 0.085, OAK, 7)), tube([-mw * 1.2, mh * 0.98, d * 0.72], [mw * 1.2, mh * 1.04, d * 0.72], 0.1, k(OAK, 0.85), 7),
  ];
  const cut = p.set?.v === 1 ? Array.from({ length: 4 }, (_, i) => bx(mw * 1.7, 0.16, 0.34, 0, 0.36 - i * 0.12, d * 0.9 + 0.5 - i * 0.36 + 0.0, k(c, 1.05 - i * 0.16))) : [];
  const bones = Array.from({ length: 5 }, () => placed(tube([-0.16, 0, 0], [0.16, 0, 0], 0.022, k(BONE, 0.85), 5), (rng() - 0.5) * w * 1.3, 0.04, d * 0.95 + rng() * 0.5, rng() * 6));
  return build({ rock: [hump, face, ...rim, ...throat, back, ...cut], bark: [...roots, ...props], bone: bones }, [], { low: 0.6, reach: 0.8 });
};

/** One of the Nameless City's dead, set up seated: its knees drawn to its breast, six thin arms folded round them, its long low head sunk forward, wound in linen that has let go in places. */
const mummy: ShapeFn = (p) => {
  const h = p.h;
  const rng = rngOf(p);
  const c = toneOf(p, [0.62, 0.55, 0.43], 0.25);
  const at = (x: number, y: number, z: number): readonly [number, number, number] => [x * h, y * h, z * h];
  const own: G[] = [
    strand([at(0, 0.02, -0.12), at(0, 0.24, -0.2), at(0, 0.5, -0.12), at(0, 0.66, 0)], 0.17 * h, 0.12 * h, c, 12), // the bent back
    strand([at(0, 0.62, -0.03), at(0, 0.74, 0.04), at(0, 0.78, 0.12)], 0.075 * h, 0.06 * h, k(c, 0.9), 9),
    placed(sp(0.09 * h, 0, 0, 0, k(c, 1.05), 1, 0.78, 1.5, 12), 0, 0.81 * h, 0.17 * h, 0, 0.42), placed(sp(0.058 * h, 0, 0, 0, k(c, 0.95), 1.25, 0.6, 1.7, 9), 0, 0.735 * h, 0.31 * h, 0, 0.5), // the head of a thing that crawled
    placed(cy(0.03 * h, 0.004, 0.09 * h, 0, 0, 0, k(c, 0.8), 5), 0, 0.86 * h, 0.05 * h, 0, -0.9),
  ];
  for (const s of [-1, 1]) {
    own.push(strand([at(s * 0.12, 0.1, -0.08), at(s * 0.17, 0.44, 0.14), at(s * 0.13, 0.5, 0.2), at(s * 0.12, 0.05, 0.22)], 0.085 * h, 0.045 * h, k(c, 0.95), 9), placed(sp(0.05 * h, 0, 0, 0, k(c, 0.85), 1.1, 0.55, 2, 8), s * 0.13 * h, 0.03 * h, 0.29 * h, s * 0.2)); // a leg, folded, and the foot
    for (let i = 0; i < 3; i++) own.push(strand([at(s * 0.14, 0.62 - i * 0.08, -0.02), at(s * 0.25, 0.46 - i * 0.07, 0.12), at(s * 0.1, 0.4 - i * 0.08, 0.27), at(-s * 0.07, 0.42 - i * 0.08, 0.27)], 0.026 * h, 0.017 * h, k(c, 0.78 + i * 0.08), 6));
  }
  const wraps: G[] = [];
  for (let i = 0; i < 13; i++) { // the turns of the linen, round its back, its knees and its arms together
    const y = h * (0.07 + i * 0.045);
    const [rx, rz] = [h * (0.215 - Math.abs(i - 6) * 0.004), h * (0.255 - i * 0.004)];
    const skew = (rng() - 0.5) * 0.22;
    const tone = 0.8 + rng() * 0.4;
    if (rng() < 0.16) continue;
    wraps.push(sheet(26, 2, k(c, tone), (u, v) => {
      const a = u * Math.PI * 2;
      const swell = 1 + 0.05 * Math.sin(a * 3 + i) + (v === 0.5 ? 0.02 : 0);
      return [Math.sin(a) * rx * swell, y + (v - 0.5) * h * 0.04 + Math.sin(a) * skew * 0.12, Math.cos(a) * rz * swell + h * 0.02];
    }));
  }
  const eyes = [-1, 1].map((s) => sp(h * 0.02, s * h * 0.062, h * 0.835, h * 0.235, [0.05, 0.03, 0.02]));
  const loose = [0, 1].map((i) => twoSided(sheet(2, 9, k(c, 0.95 - i * 0.2), (u, v) => [h * (0.2 - i * 0.36) + u * 0.07 + 0.03 * Math.sin(v * 6 + i), h * (0.42 - i * 0.06) - v * h * 0.4, h * 0.14 + 0.05 * Math.sin(v * 5) + v * 0.1])));
  return build({ cloth: [...own, ...eyes, ...wraps, ...loose] }, [], { low: 0.55, reach: 0.4, metres: 0.7 });
};

/** Prints in the ground: each a hollow, its floor dark and its rim thrown up. `v` 0: round, as big as a hogshead; 1: bare feet, all one way (+z); 2: cloven. */
const prints: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const rng = rngOf(p);
  const c = toneOf(p, EARTH, 0.7);
  const v = p.set?.v ?? 0;
  const out: G[] = [];
  const hollow = (x: number, z: number, rx: number, rz: number, a: number): void => {
    out.push(placed(sheet(14, 3, (_, t) => k(c, t < 0.3 ? 0.22 : t < 0.7 ? 0.5 : 1.2), (u, t) => {
      const th = u * Math.PI * 2;
      const r = 0.12 + t * 1.06;
      return [-Math.sin(th) * rx * r, 0.028 + (t > 0.55 && t < 0.9 ? 0.045 : t >= 0.9 ? -0.02 : 0), Math.cos(th) * rz * r];
    }), x, 0, z, a), placed(disc(1, 0, 0.026, 0, k(c, 0.18), true, 12, rx * 0.5, rz * 0.5), x, 0, z, a));
  };
  if (v === 0) {
    const n = Math.max(3, Math.round(w * d * 0.5));
    for (let i = 0; i < n; i++) {
      const s = 0.42 + rng() * 0.14;
      hollow((rng() - 0.5) * 2 * (w - 0.5), -d + 0.5 + ((i + rng() * 0.5) / n) * (d * 2 - 1), s, s * 0.94, rng() * 3);
    }
  } else if (v === 1) {
    for (let i = 0, z = -d + 0.2; z < d - 0.2; i++, z += 0.17) hollow((rng() - 0.5) * 2 * (w - 0.15), z, 0.055, 0.135, (rng() - 0.5) * 0.24);
  } else {
    for (let i = 0, z = -d + 0.2; z < d - 0.2; i++, z += 0.22) {
      const x = (rng() - 0.5) * 2 * (w - 0.2);
      for (const s of [-1, 1]) hollow(x + s * 0.05, z, 0.042, 0.1, s * 0.16);
    }
  }
  return build({ rock: out }, [], { low: 1, reach: 0.1, metres: 1 });
};

/** An outline of a man lying, pressed into tall grass: the grass flat within it, and standing round it. */
const hollowOfAMan: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const flat: Rgb = toneOf(p, [0.46, 0.5, 0.3], 0.3);
  const lies = (x: number, z: number): boolean => { // a man on his back along x, his head at -x, an arm flung out
    const body = Math.abs(z) < 0.27 && x > -0.52 && x < 0.2;
    const legs = x >= 0.2 && x < 0.98 && Math.min(Math.abs(z - 0.13 - (x - 0.2) * 0.08), Math.abs(z + 0.13 + (x - 0.2) * 0.12)) < 0.1;
    const head = Math.hypot(x + 0.74, z) < 0.17;
    const arm = Math.abs(z - 0.3 - (x + 0.42) * -0.7) < 0.09 && x > -0.86 && x < -0.3 && z > 0.2;
    const arm2 = Math.abs(z + 0.36) < 0.08 && x > -0.46 && x < 0.22;
    return body || legs || head || arm || arm2;
  };
  const blades: G[] = [];
  for (let i = 0; i < 1500; i++) {
    const [x, z] = [(rng() - 0.5) * 2 * w, (rng() - 0.5) * 2 * d];
    const out = Math.hypot(x / w, z / d);
    if (out > 1) continue;
    const inHim = lies(x, z);
    const tall = inHim ? 0.24 : h * (0.55 + rng() * 0.5) * (1 - Math.max(0, out - 0.72) * 1.8);
    const g = cy(0.012, 0.002, tall, 0, 0, 0, k(flat, inHim ? 1.7 + rng() * 0.4 : 0.9 + rng() * 0.6), 3);
    blades.push(placed(g, x, inHim ? 0.03 : 0, z, inHim ? 1.2 + rng() * 0.7 : rng() * 6.3, inHim ? 1.42 : (rng() - 0.3) * 0.4));
  }
  return build({ leaf: blades }, [], { low: 0.6, reach: 0.3 });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_light: light, sc_candles: candleCluster, sc_shroud: shroud, sc_vault_stair: vaultStair, sc_burrow: burrow, sc_mummy: mummy, sc_prints: prints, sc_hollow: hollowOfAMan,
};
