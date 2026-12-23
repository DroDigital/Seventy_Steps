/**
 * Natural ground (pure; round 32, painted anew 2026-12-23): meadow grass, dirt, mud, blighted earth, sand, snow, gravel and leaf litter, each a tile
 * of four metres, 256 texels a side, laid thing over thing by render/groundPaint.ts: the turf's blades one by one from their tufts, the earth's
 * crumbs, stones and roots, the mud's dried plates and standing water, the heath's curled crust, the sand's ripples steep on their lee side, the
 * snow the wind has cut, a bed of packed stones, and fallen oak, elm, maple and birch leaves with their veins. (They were functions of soft noise at
 * 128: from a man's height a blur, whatever stood on it.) Each keeps the mean colour it had, so the realms' tints and grades (data/looks.ts) lie on it
 * as they did, stays muted, tiles across its edges, and has its form (`…Form`, 0..1: render/reliefForm.ts) from the very heights it was painted with.
 */

import { fbm, valueNoise } from '../core/noise';
import { hash2 } from '../core/rng';
import { about, blade, cells, clamp01, colourAt, dab, drawsOf, fallen, ground, GROUND_SIZE, heightAt, LEAF_FORMS, lerp, once, power, settle, smooth, stone, texel, twig, type GroundTile } from './groundPaint';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import type { TexelFn } from './textures';

const N = GROUND_SIZE;
const TAU = Math.PI * 2;

/** A colour along `stops`, `t` in 0..1 from the first to the last. */
export function ramp(stops: readonly Rgb[], t: number): Rgb {
  const x = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mixRgb(stops[i], stops[i + 1], x - i);
}

const put = (out: [number, number, number], c: Rgb, k = 1): void => {
  out[0] = c[0] * k;
  out[1] = c[1] * k;
  out[2] = c[2] * k;
};

/** Stones thrown down where `where` lets them lie, big ones first. */
export function stones(t: GroundTile, seed: number, what: number, n: number, [small, big]: readonly [number, number], colours: readonly Rgb[], h: number, where: (u: number, v: number) => boolean = () => true): void {
  const r = drawsOf(seed, what);
  for (let i = 0; i < n; i++) {
    const [u, v] = [r(i, 1), r(i, 2)];
    if (!where(u, v)) continue;
    const rx = big - (big - small) * Math.sqrt(i / n) * (0.7 + 0.3 * r(i, 3));
    stone(t, u * N, v * N, rx, rx * (0.6 + 0.35 * r(i, 4)), r(i, 5) * Math.PI, seed * 131 + what * 17 + i, scaleRgb(colours[Math.floor(r(i, 6) * colours.length)], 0.85 + 0.3 * r(i, 7)), h * (0.55 + 0.45 * (rx / big)));
  }
}

const EARTH_STONES: readonly Rgb[] = [[0.42, 0.37, 0.31], [0.36, 0.34, 0.32], [0.47, 0.41, 0.33], [0.33, 0.29, 0.25]];

/** Meadow turf from above: dark soil and thatch, tufts of blades combed by the lie of the land, the bright ones standing over the dark, straw gone over, clover in patches. */
const turf = once('grass', (seed) => {
  const t = ground((u, v, out) => {
    const soil = fbm(u * 24, v * 24, seed, 3, 24);
    const moss = smooth(0.5, 0.7, fbm(u * 6, v * 6, seed + 3, 3, 6));
    put(out, mixRgb(ramp([[0.09, 0.075, 0.05], [0.19, 0.15, 0.1]], soil), [0.12, 0.16, 0.07], 0.7 * moss));
    return 0.08 + 0.12 * soil;
  });
  const thick = (u: number, v: number): number => fbm(u * 4, v * 4, seed + 11, 3, 4); // where it grows thick, and where the soil shows
  const comb = (u: number, v: number): number => fbm(u * 2, v * 2, seed + 17, 2, 2) * TAU * 1.6;
  const lay = (what: number, tufts: number, per: number, [short, long]: readonly [number, number], foot: readonly Rgb[], tip: readonly Rgb[], h0: number, h1: number, spare: number, wide: number): void => {
    const r = drawsOf(seed, what);
    for (let i = 0; i < tufts; i++) {
      const [u, v] = [r(i, 1), r(i, 2)];
      const full = thick(u, v);
      if (full < spare) continue;
      const lie = comb(u, v);
      const tone = Math.floor(r(i, 3) * foot.length);
      const n = Math.round(per * (0.5 + 1.1 * full));
      for (let k = 0; k < n; k++) {
        const a = r(i, 10 + k * 5);
        const out = r(i, 11 + k * 5) * 5;
        const spread = lie + (a - 0.5) * 4.2; // out from the tuft's middle, more of them the way the turf lies
        const len = lerp(short, long, r(i, 12 + k * 5)) * (0.75 + 0.5 * full);
        const lit = 0.82 + 0.36 * r(i, 13 + k * 5);
        blade(t, u * N + Math.cos(spread) * out, v * N + Math.sin(spread) * out, spread, len, wide, (r(i, 14 + k * 5) - 0.5) * 1.8, scaleRgb(foot[tone], lit), scaleRgb(tip[tone], lit), h0, h1 * (0.8 + 0.2 * r(i, 12 + k * 5)));
      }
    }
  };
  lay(1, 420, 5, [6, 14], [[0.16, 0.13, 0.08], [0.2, 0.16, 0.1]], [[0.33, 0.28, 0.17], [0.27, 0.24, 0.13]], 0.12, 0.26, 0, 0.8); // last year's, lying dead
  lay(2, 760, 9, [8, 17], [[0.07, 0.11, 0.045], [0.09, 0.12, 0.05], [0.08, 0.13, 0.055]], [[0.19, 0.27, 0.11], [0.22, 0.28, 0.12], [0.17, 0.25, 0.115]], 0.2, 0.5, 0.3, 1.15);
  lay(3, 640, 8, [9, 20], [[0.1, 0.15, 0.06], [0.13, 0.17, 0.065], [0.11, 0.17, 0.075]], [[0.32, 0.42, 0.17], [0.4, 0.46, 0.2], [0.29, 0.41, 0.19]], 0.4, 0.85, 0.4, 1.2);
  const r = drawsOf(seed, 4);
  for (let i = 0; i < 90; i++) blade(t, r(i, 1) * N, r(i, 2) * N, r(i, 3) * TAU, lerp(9, 24, r(i, 4)), 0.6, (r(i, 5) - 0.5) * 1.6, [0.27, 0.24, 0.13], scaleRgb([0.48, 0.44, 0.25], 0.75 + 0.35 * r(i, 6)), 0.5, 0.9); // straw
  for (let p = 0; p < 7; p++) { // clover
    const [cx, cy] = [r(p, 31) * N, r(p, 32) * N];
    for (let i = 0; i < 26; i++) {
      const [a, d] = [r(p * 100 + i, 33) * TAU, 26 * Math.sqrt(r(p * 100 + i, 34))];
      const [x, y, s] = [cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.7 + 0.9 * r(p * 100 + i, 35)];
      const turn = r(p * 100 + i, 36) * TAU;
      const lit = 0.8 + 0.4 * r(p * 100 + i, 37);
      for (let l = 0; l < 3; l++) {
        const [lx, ly] = [x + Math.cos(turn + (l * TAU) / 3) * s, y + Math.sin(turn + (l * TAU) / 3) * s];
        about(lx, ly, s, (k, dx, dy) => {
          const q = Math.hypot(dx, dy) / s;
          if (q < 1) dab(t, k, (q > 0.5 && q < 0.75 ? 0.36 : 0.22) * lit, (q > 0.5 && q < 0.75 ? 0.45 : 0.35) * lit, 0.17 * lit, 1, 0.8);
        });
      }
    }
  }
  return settle(t, [0.29, 0.345, 0.165], 1.5, 0.45);
});
export const grass: TexelFn = (u, v, seed) => colourAt(turf(seed), u, v);
/** Grass's form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): its blades standing out of the soil in their tufts, the bare ground between low. */
export const grassForm = (u: number, v: number, seed: number): number => heightAt(turf(seed), u, v);

/** Dirt: crumbs and clods of brown earth, trodden smooth here and there and cracked where it dried, stones half sunk in it, roots and a few dead stalks. */
const earth = once('dirt', (seed) => {
  const worn = (u: number, v: number): number => smooth(0.42, 0.62, fbm(u * 4, v * 4, seed + 13, 3, 4)); // trodden: no crumbs, a hard skin
  const t = ground((u, v, out) => {
    const broad = fbm(u * 5, v * 5, seed, 3, 5);
    const [wu, wv] = [u + 0.05 * (fbm(u * 14, v * 14, seed + 41, 3, 14) - 0.5), v + 0.05 * (fbm(u * 14, v * 14, seed + 43, 3, 14) - 0.5)];
    const big = cells(wu, wv, 22, seed + 3, 1);
    const clod = clamp01((big.f2 - big.f1) * 2.6) * (0.35 + 0.65 * hash2(big.id, 5, seed));
    const small = cells(wu, wv, 52, seed + 7, 1);
    const crumb = clamp01((small.f2 - small.f1) * 2.2) * (0.3 + 0.7 * hash2(small.id, 6, seed));
    const tone = hash2(small.id, 8, seed);
    const flat = worn(u, v);
    const plate = cells(wu, wv, 9, seed + 19);
    const crack = flat * (1 - smooth(0.02, 0.07, plate.f2 - plate.f1)) * smooth(0.35, 0.6, fbm(u * 6, v * 6, seed + 23, 2, 6));
    const h = 0.26 * broad + lerp(0.3 * clod + 0.22 * crumb, 0.2 + 0.05 * crumb, flat) - 0.2 * crack;
    const c = ramp([[0.15, 0.105, 0.07], [0.27, 0.195, 0.13], [0.4, 0.305, 0.21]], 0.18 + 0.4 * broad + 0.3 * tone * (1 - 0.5 * flat) + 0.16 * flat + 0.12 * (hash2(Math.floor(u * N), Math.floor(v * N), seed + 7) - 0.5));
    put(out, c, 1 - 0.55 * crack);
    return h;
  });
  const r = drawsOf(seed, 2);
  for (let i = 0; i < 9; i++) { // roots that have come up through it
    let [x, y, a] = [r(i, 1) * N, r(i, 2) * N, r(i, 3) * TAU];
    for (let s = 0; s < 7; s++) {
      a += (r(i, 10 + s) - 0.5) * 0.9;
      blade(t, x, y, a, 9, 2 - s * 0.2, 0, [0.25, 0.18, 0.12], [0.36, 0.27, 0.18], 0.42, 0.52);
      x += Math.cos(a) * 7.6;
      y += Math.sin(a) * 7.6;
    }
  }
  stones(t, seed, 3, 150, [1.1, 5.4], EARTH_STONES, 0.85);
  for (let i = 0; i < 90; i++) blade(t, r(i, 41) * N, r(i, 42) * N, r(i, 43) * TAU, lerp(5, 15, r(i, 44)), 0.9, (r(i, 45) - 0.5) * 1.4, [0.3, 0.24, 0.15], [0.46, 0.38, 0.24], 0.4, 0.55); // dead stalks
  return settle(t, [0.287, 0.209, 0.142], 1.7, 0.6);
});
export const dirt: TexelFn = (u, v, seed) => colourAt(earth(seed), u, v);
/** Dirt's form, 0..1 (2026-12-20, surface relief): its clods and crumbs, its cracks sunk, its stones domed out of it. */
export const dirtForm = (u: number, v: number, seed: number): number => heightAt(earth(seed), u, v);

const SHEET = 0.24; // the height the mud's water stands at, level
/** Mud: dark wet earth worked into ruts and lumps, dried to curling plates on its high ground, water standing level in its low, straw trodden in. */
const slough = once('mud', (seed) => {
  const wetAt = (u: number, v: number): number => fbm(u * 4, v * 4, seed, 4, 4);
  const t = ground((u, v, out) => {
    const wet = wetAt(u, v);
    const warp = fbm(u * 3, v * 3, seed + 6, 2, 3);
    const rut = 0.5 + 0.5 * Math.sin((u * 5 + warp * 1.4) * TAU);
    const [wu, wv] = [u + 0.02 * (fbm(u * 12, v * 12, seed + 41, 2, 12) - 0.5), v + 0.02 * (fbm(u * 12, v * 12, seed + 43, 2, 12) - 0.5)];
    const lump = cells(wu, wv, 26, seed + 4);
    const pat = clamp01(1.1 - lump.f1 * 1.5) * (0.4 + 0.6 * hash2(lump.id, 3, seed));
    const fine = fbm(u * 48, v * 48, seed + 9, 2, 48);
    const dry = 1 - smooth(0.34, 0.44, wet);
    const plate = cells(wu, wv, 12, seed + 23);
    const gap = plate.f2 - plate.f1;
    const crack = dry * (1 - smooth(0.03, 0.09, gap));
    const curl = dry * smooth(0.08, 0.14, gap) * (1 - smooth(0.14, 0.3, gap)); // a plate's rim, lifted as it dried
    let h = 0.3 + 0.2 * (1 - wet) + 0.2 * rut + lerp(0.22 * pat, 0.06, dry) + 0.07 * fine + 0.1 * curl - 0.3 * crack;
    let c = ramp([[0.085, 0.065, 0.05], [0.17, 0.132, 0.1], [0.3, 0.24, 0.185]], 0.2 + 0.32 * pat + 0.26 * fine + 0.42 * dry * hash2(plate.id, 4, seed) - 0.12 * wet);
    c = scaleRgb(c, (1 - 0.6 * crack) * (1 + 0.3 * curl));
    const pool = smooth(0.545, 0.575, wet);
    const bank = smooth(0.49, 0.55, wet) * (1 - pool);
    c = scaleRgb(c, 1 - 0.35 * bank); // soaked at the water's edge
    if (pool > 0) {
      const glint = 0.5 + 0.5 * Math.sin((v * 22 + fbm(u * 5, v * 5, seed + 31, 2, 5) * 7) * TAU);
      c = mixRgb(c, ramp([[0.13, 0.125, 0.12], [0.225, 0.225, 0.225]], 0.25 + 0.45 * smooth(0.56, 0.75, wet) + 0.1 * glint), pool);
      h = pool >= 1 ? SHEET : lerp(h, SHEET, pool);
    }
    put(out, c);
    return h;
  });
  const r = drawsOf(seed, 2);
  const shore = (u: number, v: number): boolean => wetAt(u, v) < 0.52;
  stones(t, seed, 3, 60, [1.2, 4.2], [[0.27, 0.24, 0.21], [0.22, 0.21, 0.2], [0.31, 0.26, 0.2]], 0.78, shore);
  for (let i = 0; i < 80; i++) {
    const [u, v] = [r(i, 1), r(i, 2)];
    if (shore(u, v) && shore(u + 0.05, v) && shore(u - 0.05, v) && shore(u, v + 0.05) && shore(u, v - 0.05)) blade(t, u * N, v * N, r(i, 3) * TAU, lerp(6, 13, r(i, 4)), 1.1, (r(i, 5) - 0.5) * 1.2, [0.18, 0.15, 0.1], [0.36, 0.3, 0.2], 0.55, 0.66);
  }
  return settle(t, [0.177, 0.14, 0.108], 1.5, 0.6);
});
export const mud: TexelFn = (u, v, seed) => colourAt(slough(seed), u, v);
/** Mud's form, 0..1 (2026-12-20, surface relief): its lumps, ruts and curled plates, and where the water stands a level sheet: water has no grain. */
export const mudForm = (u: number, v: number, seed: number): number => heightAt(slough(seed), u, v);

/** Blighted earth: a dead crust cracked and curled over black soil, ash drifted in its low places, sick olive mould in rings, brittle grey stalks. */
const blight = once('rot', (seed) => {
  const t = ground((u, v, out, x, y) => {
    const [wu, wv] = [u + 0.05 * (fbm(u * 7, v * 7, seed + 41, 3, 7) - 0.5), v + 0.05 * (fbm(u * 7, v * 7, seed + 43, 3, 7) - 0.5)];
    const blot = fbm(u * 6, v * 6, seed, 4, 6);
    const fine = fbm(u * 40, v * 40, seed + 5, 3, 40);
    const plate = cells(wu, wv, 15, seed + 9);
    const gap = plate.f2 - plate.f1;
    const whole = smooth(0.32, 0.5, fbm(u * 5, v * 5, seed + 21, 3, 5)); // the crust is whole here, and crumbled to black soil there
    const crack = whole * (1 - smooth(0.03, 0.1, gap));
    const curl = whole * smooth(0.08, 0.13, gap) * (1 - smooth(0.13, 0.26, gap));
    const ash = smooth(0.56, 0.7, fbm(u * 4, v * 4, seed + 31, 4, 4));
    const mould = fbm(u * 5, v * 5, seed + 37, 3, 5);
    const ring = smooth(0.54, 0.6, mould) * (0.55 + 0.45 * Math.sin(mould * 95));
    let c = ramp([[0.075, 0.068, 0.064], [0.16, 0.14, 0.12], [0.26, 0.235, 0.19]], 0.18 + 0.42 * whole * hash2(plate.id, 2, seed) + 0.4 * fine + 0.16 * (blot - 0.5));
    c = mixRgb(c, [0.25, 0.26, 0.145], 0.62 * ring * (0.5 + 0.5 * fine));
    c = mixRgb(c, [0.36, 0.35, 0.315], 0.55 * ash * (0.45 + 0.55 * fine));
    c = scaleRgb(c, (1 - 0.62 * crack) * (1 + 0.34 * curl) * (0.92 + 0.16 * hash2(x, y, seed + 3)));
    put(out, c);
    return 0.3 + 0.16 * blot + 0.16 * whole + 0.16 * fine * (1 - 0.6 * ash) + 0.18 * curl - 0.36 * crack + 0.06 * ring;
  });
  const r = drawsOf(seed, 2);
  for (let i = 0; i < 26; i++) twig(t, r(i, 1) * N, r(i, 2) * N, r(i, 3) * TAU, lerp(10, 26, r(i, 4)), seed * 7 + i, scaleRgb([0.25, 0.225, 0.19], 0.7 + 0.5 * r(i, 5)), 0.72, 1.3);
  for (let i = 0; i < 120; i++) blade(t, r(i, 11) * N, r(i, 12) * N, r(i, 13) * TAU, lerp(4, 13, r(i, 14)), 0.9, (r(i, 15) - 0.5) * 1.6, [0.2, 0.185, 0.15], [0.4, 0.375, 0.3], 0.5, 0.64);
  stones(t, seed, 3, 60, [1, 3.6], [[0.27, 0.255, 0.235], [0.2, 0.19, 0.18]], 0.74);
  return settle(t, [0.205, 0.197, 0.147], 1.6, 0.6);
});
export const rot: TexelFn = (u, v, seed) => colourAt(blight(seed), u, v);
/** Blighted earth's form, 0..1 (2026-12-20, surface relief): its crust's plates curled at their rims, its cracks sunk, its stalks and stones on it. */
export const rotForm = (u: number, v: number, seed: number): number => heightAt(blight(seed), u, v);

/** Sand: the wind's ripples, long on the wind's side and steep on the lee, forking and dying out, finer ones across them, dark grains gathered in their troughs, a shell or a pebble. */
const dune = once('sand', (seed) => {
  const t = ground((u, v, out, x, y) => {
    const warp = fbm(u * 3, v * 3, seed, 3, 3);
    const warp2 = fbm(u * 7, v * 7, seed + 8, 3, 7);
    const phase = v * 14 + warp * 3.4 + warp2 * 1.1;
    const f = phase - Math.floor(phase);
    const crest = f < 0.72 ? smooth(0, 0.72, f) : 1 - smooth(0.72, 1, f);
    const strong = smooth(0.25, 0.55, fbm(u * 4, v * 4, seed + 21, 3, 4)); // blown flat here and there
    const cross = 0.5 + 0.5 * Math.sin((u * 26 + v * 9 + warp2 * 4 + warp * 2) * TAU);
    const drift = fbm(u * 4, v * 4, seed + 4, 3, 4);
    const grain = hash2(x, y, seed + 1);
    const coarse = valueNoise(u * 128, v * 128, seed + 2, 128, 128);
    const h = 0.24 * drift + (0.16 + 0.4 * strong) * crest + 0.07 * cross * (1 - strong) + 0.05 * coarse;
    const heavy = strong * (1 - smooth(0.0, 0.3, crest)) * smooth(0.35, 0.65, coarse); // the heavy dark grains lie in the troughs
    let c = ramp([[0.47, 0.365, 0.235], [0.62, 0.5, 0.33], [0.76, 0.64, 0.45]], 0.22 + 0.3 * drift + 0.24 * crest * strong + 0.16 * grain + 0.14 * coarse);
    c = mixRgb(c, [0.33, 0.265, 0.19], 0.5 * heavy);
    if (grain > 0.985) c = scaleRgb(c, 1.22);
    put(out, c);
    return h;
  });
  stones(t, seed, 3, 46, [0.9, 3], [[0.5, 0.44, 0.35], [0.4, 0.36, 0.31], [0.62, 0.56, 0.46], [0.7, 0.64, 0.55]], 0.8);
  return settle(t, [0.617, 0.499, 0.33], 0.9, 0.5);
});
export const sand: TexelFn = (u, v, seed) => colourAt(dune(seed), u, v);
/** Sand's form, 0..1 (2026-12-20, surface relief): the wind's ripples over the slow swell of its drift, and what lies on them. */
export const sandForm = (u: number, v: number, seed: number): number => heightAt(dune(seed), u, v);

/** Snow the wind has cut: long scales of old crust undercut at their windward ends, fresh drift soft in their lee, blue where it is hollow, a glitter of facets. */
const drifts = once('snow', (seed) => {
  const t = ground((u, v, out) => {
    const drift = fbm(u * 4, v * 4, seed, 4, 4);
    const crust = fbm(u * 32, v * 32, seed + 6, 3, 32);
    put(out, ramp([[0.5, 0.58, 0.73], [0.66, 0.735, 0.855], [0.84, 0.885, 0.95]], 0.02 + 0.74 * drift + 0.26 * crust));
    return 0.34 * drift + 0.05 * crust;
  });
  const r = drawsOf(seed, 1);
  for (let i = 0; i < 74; i++) { // the scales, laid one over another, all to the wind
    const [x, y] = [r(i, 1) * N, r(i, 2) * N];
    const [long, broad] = [lerp(16, 50, power(r(i, 3), 1.6)), lerp(5, 13, r(i, 4))];
    const a = 0.22 * (r(i, 5) - 0.5);
    const [co, si] = [Math.cos(a), Math.sin(a)];
    const base = t.h[texel(x, y)] + 0.05;
    about(x, y, long + 2, (k, dx, dy) => {
      const [p, q] = [(dx * co + dy * si) / long, (-dx * si + dy * co) / broad];
      const edge = 1 - 0.18 * valueNoise((dx + 60) * 0.18, (dy + 60) * 0.3, seed + i, 0);
      const run = (p + 1) / 2;
      if (p < -edge * Math.sqrt(Math.max(0, 1 - q * q)) || p > 1 || Math.abs(q) > 1 - run * run) return;
      const back = 1 - run; // highest at the end the wind cut, running out to nothing down it
      const rise = back * (1 - (q / (1 - run * run)) ** 2);
      const top = base + 0.36 * rise - 0.02;
      if (top <= t.h[k]) return;
      const l = 0.93 + 0.17 * rise;
      dab(t, k, Math.min(1, t.rgb[k * 3] * l + 0.03), Math.min(1, t.rgb[k * 3 + 1] * l + 0.025), Math.min(1, t.rgb[k * 3 + 2] * l + 0.015), smooth(0.02, 0.16, rise), top);
    });
  }
  const done = settle(t, [0.492, 0.545, 0.638], 1.9, 0.75); // (the land's tints are doubled for grounds half as pale as snow: at its own white the lantern burnt it out to nothing)
  for (let i = 0; i < N * N; i++) { // the facets that catch a light, and what grit has blown over it
    const g = hash2(i & 255, i >> 8, seed + 1);
    if (g > 0.9955) (done.rgb[i * 3] = 1), (done.rgb[i * 3 + 1] = 1), (done.rgb[i * 3 + 2] = 1);
    else if (g < 0.0012) (done.rgb[i * 3] = 0.36), (done.rgb[i * 3 + 1] = 0.38), (done.rgb[i * 3 + 2] = 0.44);
  }
  return done;
});
export const snow: TexelFn = (u, v, seed) => colourAt(drifts(seed), u, v);
/** Snow's form, 0..1 (2026-12-20, surface relief): its drifts and the wind's scales over them; never its glitter or grit. */
export const snowForm = (u: number, v: number, seed: number): number => heightAt(drifts(seed), u, v);

const STONES: readonly Rgb[] = [[0.42, 0.39, 0.35], [0.5, 0.46, 0.4], [0.35, 0.35, 0.36], [0.46, 0.41, 0.32], [0.31, 0.29, 0.28], [0.54, 0.5, 0.45]];

/** Gravel: a bed of stones packed by their own weight, fist-sized to grit, each worn, faceted and speckled, the larger ones lying over the small, dark sand between. */
const shingleBed = once('gravel', (seed) => {
  const t = ground((u, v, out, x, y) => {
    const [wu, wv] = [u + 0.008 * (fbm(u * 20, v * 20, seed + 41, 2, 20) - 0.5), v + 0.008 * (fbm(u * 20, v * 20, seed + 43, 2, 20) - 0.5)];
    const grit = cells(wu, wv, 62, seed + 3);
    const small = clamp01((grit.f2 - grit.f1) * 2.1);
    const own = hash2(grit.id, 1, seed);
    const c = mixRgb(scaleRgb([0.135, 0.122, 0.106], 0.7 + 0.6 * hash2(x, y, seed)), scaleRgb(STONES[Math.floor(own * STONES.length)], 0.46 + 0.26 * hash2(grit.id, 2, seed)), smooth(0.12, 0.45, small));
    put(out, c);
    return 0.04 + 0.2 * small * (0.4 + 0.6 * own);
  });
  const r = drawsOf(seed, 5);
  const mid = 20; // the bed itself: a stone to a cell, so they lie side by side and not in heaps
  for (let i = 0; i < mid * mid; i++) {
    if (r(i, 1) < 0.16) continue; // (a gap, the grit showing)
    const [gx, gy] = [i % mid, Math.floor(i / mid)];
    const [x, y] = [((gx + 0.5 + (r(i, 2) - 0.5) * 0.7 + (gy % 2) * 0.5) / mid) * N, ((gy + 0.5 + (r(i, 3) - 0.5) * 0.7) / mid) * N];
    const rx = lerp(4, 8.4, power(r(i, 4), 1.4));
    stone(t, x, y, rx, rx * (0.62 + 0.34 * r(i, 5)), r(i, 6) * Math.PI, seed * 211 + i, scaleRgb(STONES[Math.floor(r(i, 7) * STONES.length)], 0.7 + 0.24 * r(i, 8) + 0.035 * rx), 0.34 + 0.05 * rx + 0.08 * r(i, 9));
  }
  stones(t, seed, 6, 26, [8, 13], STONES, 1);
  return settle(t, [0.335, 0.317, 0.284], 1.6, 0.5);
});
export const gravel: TexelFn = (u, v, seed) => colourAt(shingleBed(seed), u, v);
/** Gravel's form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): each stone a worn dome as high as it is big, the grit between them low. */
export const gravelForm = (u: number, v: number, seed: number): number => heightAt(shingleBed(seed), u, v);

const LEAVES: readonly Rgb[] = [[0.5, 0.32, 0.16], [0.56, 0.43, 0.21], [0.42, 0.25, 0.13], [0.36, 0.3, 0.155], [0.3, 0.22, 0.13], [0.46, 0.37, 0.19]];
const KINDS = ['oak', 'elm', 'maple', 'elm', 'birch', 'oak'] as const satisfies readonly (keyof typeof LEAF_FORMS)[];

/** Leaf litter: black leaf mould and twigs, last year's leaves gone to brown lace, and over them this year's: oak, elm, maple and birch, each veined and folded, lying every way. */
const litterFloor = once('leaves', (seed) => {
  const t = ground((u, v, out) => {
    const mould = fbm(u * 30, v * 30, seed, 3, 30);
    const bit = cells(u, v, 48, seed + 5);
    put(out, ramp([[0.085, 0.062, 0.042], [0.2, 0.148, 0.1]], 0.65 * mould + 0.35 * hash2(bit.id, 1, seed)));
    return 0.1 * mould + 0.05 * clamp01(1 - bit.f1);
  });
  const r = drawsOf(seed, 1);
  const n = 760;
  for (let i = 0; i < n; i++) {
    const late = i / n; // the last to fall lie highest, and have not browned yet
    if (i === 320) for (let k = 0; k < 24; k++) twig(t, r(k, 41) * N, r(k, 42) * N, r(k, 43) * TAU, lerp(14, 40, r(k, 44)), seed * 9 + k, [0.24, 0.185, 0.135], 0.56, 1.8);
    const kind = KINDS[Math.floor(r(i, 1) * KINDS.length)];
    const len = lerp(13, 25, r(i, 2)) * (kind === 'maple' ? 0.92 : kind === 'birch' ? 0.62 : 1);
    fallen(t, kind, r(i, 3) * N, r(i, 4) * N, len, r(i, 5) * TAU, seed * 613 + i, scaleRgb(LEAVES[Math.floor(r(i, 6) * LEAVES.length)], 0.78 + 0.36 * r(i, 7)), 0.2 + 0.66 * late, clamp01(1.05 - late * 1.3) * (0.6 + 0.4 * r(i, 8)));
  }
  return settle(t, [0.333, 0.243, 0.13], 1.5, 0.5);
});
export const leaves: TexelFn = (u, v, seed) => colourAt(litterFloor(seed), u, v);
/** Leaf litter's form, 0..1 (2026-12-20, surface relief): each leaf over those that fell before it, its rim curled a little up. */
export const leavesForm = (u: number, v: number, seed: number): number => heightAt(litterFloor(seed), u, v);
