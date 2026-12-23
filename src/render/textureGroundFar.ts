/**
 * 2026-12-23, the grounds of the far realms and the roads (pure; render/groundPaint.ts, as render/textureGround.ts's are). Where a realm's open land
 * was laid with a floor made for a room (one metre flag repeated to the horizon in K'n-yan, on the Pale Lattice and about Azathoth's court, a wall's
 * courses lying on the Cloud Summit's snow and all over R'lyeh, a body's skin on Yuggoth) it has a ground of its own now: great worn flags no two
 * alike with silt and moss between, R'lyeh's cyclopean faces tilted each its own way with weed in their joints, a floor of six-sided plates cut with
 * figures, black rope lava cracked by the drums, Yuggoth's beds of fungus, sinew and veins, a still black mere, and frost-split crag with snow in its
 * clefts; and the towns' setts, domed and worn. Which lies where is render/groundFaces.ts's; the simulation knows none of it (a step there sounds and
 * prints as it did). Each keeps the mean colour of the ground it stands for, tiles, and has its form from the heights it was painted with.
 */

import { fbm, valueNoise } from '../core/noise';
import { hash2 } from '../core/rng';
import { about, blade, cells, clamp01, colourAt, dab, drawsOf, ground, GROUND_SIZE, heightAt, lerp, once, power, settle, smooth, stone, texel, type GroundTile } from './groundPaint';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { ramp, stones } from './textureGround';
import type { TexelFn } from './textures';

const N = GROUND_SIZE;
const TAU = Math.PI * 2;
type Out = [number, number, number];
const put = (out: Out, c: Rgb, k = 1): void => {
  out[0] = c[0] * k;
  out[1] = c[1] * k;
  out[2] = c[2] * k;
};

/** A ground's colour and its form, from the tile `make` paints. */
export interface Face { texel: TexelFn; form: (u: number, v: number, seed: number) => number }
function face(name: string, make: (seed: number) => GroundTile): Face {
  const of = once(name, make);
  return { texel: (u, v, seed) => colourAt(of(seed), u, v), form: (u, v, seed) => heightAt(of(seed), u, v) };
}

/** Little cushions of moss or silt weed set along a joint: `where` says whether one may grow at (u, v). */
function cushions(t: GroundTile, seed: number, what: number, n: number, c: Rgb, h: number, where: (u: number, v: number) => boolean): void {
  const r = drawsOf(seed, what);
  for (let i = 0; i < n; i++) {
    const [u, v] = [r(i, 1), r(i, 2)];
    if (!where(u, v)) continue;
    const s = lerp(1.2, 3.6, r(i, 3));
    const lit = 0.7 + 0.5 * r(i, 4);
    about(u * N, v * N, s, (k, dx, dy) => {
      const q = Math.hypot(dx, dy) / s;
      if (q > 0.75 + 0.35 * hash2(k, i, seed)) return;
      const l = lit * (0.7 + 0.5 * (1 - q)) * (0.8 + 0.4 * hash2(k, 3, seed + i));
      dab(t, k, c[0] * l, c[1] * l, c[2] * l, 0.92, h * (1 - 0.5 * q * q));
    });
  }
}

/** Where a random-coursed floor's joints run: four courses to the tile, three to five stones to a course, none the width of its neighbour. */
function coursed(seed: number): (u: number, v: number) => { d: number; id: number; x: number; y: number } {
  const rows = 4;
  const top = Array.from({ length: rows }, (_, k) => (k + (hash2(k, 1, seed) - 0.5) * 0.45) / rows);
  const cuts = top.map((_, k) => {
    const n = 3 + Math.floor(hash2(k, 2, seed) * 2.99);
    return Array.from({ length: n }, (_, i) => (((i + (hash2(k * 9 + i, 3, seed) - 0.5) * 0.5) / n + hash2(k, 4, seed)) % 1 + 1) % 1).sort((a, b) => a - b);
  });
  const within = (edges: readonly number[], x: number): [number, number, number] => { // which piece x is in, and how far from its two ends
    let k = edges.length - 1;
    for (let i = 0; i < edges.length; i++) if (x >= edges[i]) k = i;
    if (x < edges[0]) return [edges.length - 1, x + 1 - edges[edges.length - 1], edges[0] - x];
    const next = k + 1 < edges.length ? edges[k + 1] : edges[0] + 1;
    return [k, x - edges[k], next - x];
  };
  return (u, v) => { // (the courses are shifted so that no joint lies along the tile's own edge)
    const [row, a, b] = within(top, (v + 0.5 / rows) % 1);
    const [col, c, e] = within(cuts[row], u);
    const [dx, dy] = [Math.min(c, e) * N, Math.min(a, b) * N];
    const round = 5; // its corners worn round
    const d = dx < round && dy < round ? round - Math.hypot(round - dx, round - dy) : Math.min(dx, dy);
    return { d, id: row * 16 + col, x: (c - e) / (c + e), y: (a - b) / (a + b) };
  };
}

/** Great flags laid in courses, no two of a size: worn hollow, chipped at their edges, one in three cracked across, silt and moss between them. */
export const flag = face('flag', (seed) => {
  const at = coursed(seed);
  const wob = (u: number, v: number): [number, number] => [(((u + 0.014 * (fbm(u * 9, v * 9, seed + 41, 3, 9) - 0.5)) % 1) + 1) % 1, (((v + 0.014 * (fbm(u * 9, v * 9, seed + 43, 3, 9) - 0.5)) % 1) + 1) % 1];
  const t = ground((u, v, out, x, y) => {
    const s = at(...wob(u, v));
    const own = hash2(s.id, 7, seed);
    const chip = 5.5 * smooth(0.56, 0.74, fbm(u * 26, v * 26, seed + 5, 3, 26));
    const d = s.d - 1.4 - chip;
    const grain = fbm(u * 40, v * 40, seed + 9, 3, 40);
    const broad = fbm(u * 5, v * 5, seed + 13, 3, 5);
    const a = own * TAU;
    const line = Math.abs(Math.cos(a) * s.x + Math.sin(a) * s.y - 0.5 * (own - 0.5) + 0.7 * (fbm(u * 12, v * 12, seed + 17, 3, 12) - 0.5));
    const crack = hash2(s.id, 8, seed) < 0.36 ? 1 - smooth(0.012, 0.04, line) : 0;
    const pit = smooth(0.12, 0.05, valueNoise(u * 80, v * 80, seed + 19, 80)) * 0.7;
    const silt = ramp([[0.15, 0.15, 0.125], [0.26, 0.255, 0.21]], 0.5 * grain + 0.5 * hash2(x, y, seed));
    const flagC = scaleRgb(mixRgb([0.42, 0.45, 0.44], [0.47, 0.46, 0.4], hash2(s.id, 9, seed)), (0.78 + 0.36 * own) * (0.74 + 0.4 * grain + 0.14 * broad) * (1 - 0.3 * pit));
    const on = smooth(-0.6, 0.8, d);
    const stain = smooth(0.55, 0.75, fbm(u * 7, v * 7, seed + 23, 4, 7));
    put(out, scaleRgb(mixRgb(silt, mixRgb(flagC, [0.3, 0.34, 0.27], 0.35 * stain), on), 1 - 0.6 * crack * on));
    const dish = 0.06 * (1 - s.x * s.x) * (1 - s.y * s.y); // trodden hollow at its middle
    return lerp(0.1 + 0.06 * grain, 0.62 + 0.14 * own + 0.07 * s.x * (own - 0.5) + 0.07 * grain - dish - 0.09 * pit, smooth(-0.6, 2.4, d)) - 0.3 * crack * on;
  });
  const joint = (u: number, v: number): boolean => at(...wob(u, v)).d < 3.4 && fbm(u * 4, v * 4, seed + 31, 3, 4) > 0.44;
  cushions(t, seed, 4, 1500, [0.27, 0.31, 0.17], 0.5, joint);
  stones(t, seed, 5, 70, [0.8, 2.4], [[0.42, 0.42, 0.38], [0.33, 0.34, 0.33]], 0.8);
  return settle(t, [0.396, 0.426, 0.418], 1.1, 0.4);
});

/** R'lyeh's: great faces of green stone that meet at no right angle, each tilted its own way, slime and black water in their joints, weed out of them and barnacles on their edges. */
export const cyclops = face('cyclops', (seed) => {
  const at = (u: number, v: number): ReturnType<typeof cells> => cells(u + 0.09 * (fbm(u * 3, v * 3, seed + 41, 2, 3) - 0.5), v + 0.09 * (fbm(u * 3, v * 3, seed + 43, 2, 3) - 0.5), 5, seed + 3, 1);
  const t = ground((u, v, out, x, y) => {
    const s = at(u, v);
    const gap = s.f2 - s.f1;
    const own = hash2(s.id, 7, seed);
    const grain = fbm(u * 36, v * 36, seed + 9, 3, 36);
    const vein = 1 - Math.abs(2 * fbm(u * 7, v * 7, seed + 15, 4, 7) - 1);
    const tilt = s.dx * (hash2(s.id, 1, seed) - 0.5) + s.dy * (hash2(s.id, 2, seed) - 0.5);
    const slime = smooth(0.5, 0.72, fbm(u * 6, v * 6, seed + 21, 4, 6));
    const on = smooth(0.05, 0.1, gap + 0.05 * (grain - 0.5));
    let c = scaleRgb(mixRgb([0.27, 0.31, 0.29], [0.33, 0.32, 0.28], own), (0.74 + 0.5 * grain) * (0.86 + 0.3 * own));
    const groove = smooth(0.955, 0.985, vein);
    c = scaleRgb(c, 1 - 0.42 * groove);
    c = mixRgb(c, scaleRgb([0.2, 0.28, 0.2], 0.75 + 0.5 * grain), 0.65 * slime);
    if (hash2(x, y, seed) > 0.988) c = scaleRgb(c, 1.5); // wet
    put(out, mixRgb(scaleRgb([0.09, 0.115, 0.105], 0.8 + 0.4 * grain), c, on));
    const rim = smooth(0.08, 0.2, gap);
    return lerp(0.12, 0.5 + 0.2 * own + 0.75 * tilt + 0.08 * grain - 0.1 * groove, smooth(0.04, 0.13, gap)) * (0.86 + 0.14 * rim);
  });
  const r = drawsOf(seed, 4);
  const near = (u: number, v: number): number => { const s = at(u, v); return s.f2 - s.f1; };
  for (let i = 0; i < 260; i++) { // weed out of the joints, lying where the water left it
    const [u, v] = [r(i, 1), r(i, 2)];
    if (near(u, v) > 0.13) continue;
    const lit = 0.7 + 0.6 * r(i, 6);
    const lie = r(i, 3) * TAU;
    for (let k = 0; k < 4; k++) blade(t, u * N, v * N, lie + (r(i, 10 + k) - 0.5) * 1.6, lerp(7, 20, r(i, 20 + k)), 2.1, (r(i, 30 + k) - 0.5) * 2.4, scaleRgb([0.11, 0.14, 0.09], lit), scaleRgb([0.21, 0.25, 0.14], lit), 0.4, 0.84);
  }
  for (let i = 0; i < 46; i++) { // barnacles, in their crowds along an edge
    const [u, v] = [r(i, 41), r(i, 42)];
    if (near(u, v) > 0.24 || near(u, v) < 0.07) continue;
    for (let k = 0; k < 9; k++) {
      const [x, y, s] = [u * N + (r(i * 20 + k, 43) - 0.5) * 17, v * N + (r(i * 20 + k, 44) - 0.5) * 17, 1.1 + 1.4 * r(i * 20 + k, 45)];
      about(x, y, s + 0.6, (j, dx, dy) => {
        const q = Math.hypot(dx, dy) / s;
        if (q < 1) dab(t, j, ...scaleRgb([0.46, 0.46, 0.4], q < 0.4 ? 0.34 : 0.8 + 0.3 * q), 1, q < 0.4 ? 0.8 : 0.95 - 0.1 * q, true);
      });
    }
  }
  return settle(t, [0.258, 0.272, 0.272], 1.4, 0.55);
});

/** The Pale Lattice's: six-sided plates of clouded crystal, each cut with a figure of its own (a star, a triangle's thirds, rings), hairline cracks and pale dust in the cuts. */
export const lattice = face('lattice', (seed) => {
  const [nx, ny] = [5, 6];
  const plate = (u: number, v: number): { d: number; id: number; x: number; y: number } => {
    let [f1, f2, id, bx, by] = [9, 9, 0, 0, 0];
    for (let j = Math.floor(v * ny) - 1; j <= Math.floor(v * ny) + 1; j++) {
      for (let i = Math.floor(u * nx) - 1; i <= Math.floor(u * nx) + 1; i++) {
        const [dx, dy] = [(i + 0.25 + (((j % 2) + 2) % 2) * 0.5) / nx - u, (j + 0.5) / ny - v];
        const d = Math.hypot(dx, dy);
        if (d < f1) ([f2, f1, id, bx, by] = [f1, d, (((j % ny) + ny) % ny) * nx + (((i % nx) + nx) % nx), -dx, -dy]);
        else if (d < f2) f2 = d;
      }
    }
    return { d: ((f2 * f2 - f1 * f1) / (2 / nx)) * N, id, x: bx * nx * 2, y: by * nx * 2 }; // texels from its nearest edge; its own place, about -1..1
  };
  const t = ground((u, v, out, x, y) => {
    const p = plate(u, v);
    const own = hash2(p.id, 7, seed);
    const cloud = fbm(u * 8, v * 8, seed + 5, 4, 8);
    const fine = fbm(u * 44, v * 44, seed + 9, 2, 44);
    const [r, a] = [Math.hypot(p.x, p.y), Math.atan2(p.y, p.x)];
    const near = (d: number): number => 1 - smooth(0.02, 0.055, Math.abs(d)); // a cut a texel and a half wide
    const figure = Math.floor(hash2(p.id, 3, seed) * 5);
    const spoke = (n: number, turn: number): number => near(Math.sin(((a - turn) * n) / 2) * r * (2 / n)); // n rays from its heart
    const cut = figure === 0 ? Math.max(near(r - 0.62), near(r - 0.3))
      : figure === 1 ? Math.max(r < 0.8 ? spoke(3, Math.PI / 2) : 0, near(r - 0.8))
        : figure === 2 ? Math.max(r < 0.7 ? spoke(6, 0) : 0, near(r - 0.34 - 0.36 * Math.abs(Math.cos(a * 3)) ** 2))
          : figure === 3 ? near(Math.max(Math.abs(p.y), Math.abs(p.x) * 0.87 + Math.abs(p.y) * 0.5) - 0.56) : 0;
    const wear = smooth(0.38, 0.6, fbm(u * 5, v * 5, seed + 13, 3, 5));
    const crack = own < 0.45 ? 1 - smooth(0.02, 0.06, Math.abs(Math.cos(own * 50) * p.x + Math.sin(own * 50) * p.y + 1.1 * (fbm(u * 10, v * 10, seed + 17, 3, 10) - 0.5))) : 0;
    const on = smooth(1.1, 2.6, p.d - 3 * smooth(0.6, 0.78, fbm(u * 22, v * 22, seed + 19, 3, 22)));
    let c = scaleRgb(mixRgb([0.4, 0.43, 0.43], [0.45, 0.43, 0.46], own), (0.8 + 0.24 * own) * (0.72 + 0.46 * cloud + 0.14 * fine));
    if (hash2(x, y, seed) > 0.992) c = scaleRgb(c, 1.45); // a facet
    c = scaleRgb(c, 1 - 0.42 * cut * wear - 0.5 * crack);
    put(out, mixRgb(scaleRgb([0.24, 0.255, 0.265], 0.75 + 0.5 * fine), c, on));
    return lerp(0.12, 0.7 + 0.1 * own + 0.05 * fine + 0.05 * (own - 0.5) * p.x, smooth(0.6, 3.4, p.d) * (0.6 + 0.4 * on)) - on * (0.2 * cut * wear + 0.26 * crack);
  });
  stones(t, seed, 5, 60, [0.8, 2.6], [[0.5, 0.52, 0.54], [0.4, 0.41, 0.44]], 0.95);
  return settle(t, [0.396, 0.426, 0.418], 1.1, 0.4);
});

/** The Court's: black glass that ran and cooled in ropes, coil laid over coil, cracked in plates by the drumming, ash blown into the cracks. */
export const lava = face('lava', (seed) => {
  const t = ground((u, edge, out, x, y) => {
    const v = (edge + 0.37) % 1; // (so that no crack runs along the tile's own edge)
    const [wu, wv] = [u + 0.12 * (fbm(u * 3, v * 3, seed + 41, 3, 3) - 0.5), v + 0.12 * (fbm(u * 3, v * 3, seed + 43, 3, 3) - 0.5)];
    const lobe = cells(wu, wv, 4, seed + 3, 1);
    const own = hash2(lobe.id, 7, seed);
    const turn = own * TAU;
    const [along, over] = [lobe.dx * Math.cos(turn) + lobe.dy * Math.sin(turn), -lobe.dx * Math.sin(turn) + lobe.dy * Math.cos(turn)];
    const rope = 0.5 + 0.5 * Math.sin((along * (4.5 + 2.5 * own) + over * over * 3.2 + 2.6 * fbm(u * 5, v * 5, seed + 9, 3, 5) + 0.5 * fbm(u * 16, v * 16, seed + 29, 2, 16)) * TAU); // the skin dragged into ropes, bowed the way it ran
    const smoothSkin = smooth(0.4, 0.56, fbm(u * 4, v * 4, seed + 15, 3, 4));
    const seam = lobe.f2 - lobe.f1;
    const plate = cells(u + 0.02 * (fbm(u * 14, v * 14, seed + 51, 2, 14) - 0.5), v + 0.02 * (fbm(u * 14, v * 14, seed + 53, 2, 14) - 0.5), 9, seed + 23);
    const cracked = smooth(0.45, 0.58, fbm(u * 4, v * 4, seed + 27, 3, 4));
    const crack = cracked * (1 - smooth(0.03, 0.09, plate.f2 - plate.f1));
    const grain = fbm(u * 44, v * 44, seed + 5, 2, 44);
    const roped = lerp(power(rope, 0.7), 0.55 + 0.4 * fbm(u * 10, v * 10, seed + 35, 3, 10), smoothSkin);
    let c = scaleRgb(mixRgb([0.33, 0.35, 0.36], [0.42, 0.4, 0.39], hash2(plate.id, 2, seed) * cracked), 0.7 + 0.36 * roped + 0.32 * grain + 0.16 * own);
    if (hash2(x, y, seed) > 0.988 && smoothSkin > 0.4) c = scaleRgb(c, 1.7); // glass
    c = mixRgb(c, scaleRgb([0.42, 0.41, 0.39], 0.8 + 0.4 * grain), 0.5 * smooth(0.62, 0.8, fbm(u * 9, v * 9, seed + 33, 3, 9)));
    put(out, scaleRgb(c, (1 - 0.7 * crack) * (0.55 + 0.45 * smooth(0.02, 0.14, seam))));
    return 0.34 + 0.3 * own * smooth(0, 0.3, seam) + 0.26 * roped + 0.05 * grain + 0.12 * smooth(0, 0.16, seam) - 0.42 * crack;
  });
  stones(t, seed, 5, 90, [0.8, 3], [[0.3, 0.31, 0.33], [0.42, 0.41, 0.4]], 0.9);
  return settle(t, [0.396, 0.426, 0.418], 1.5, 0.6);
});

/** A bracket of fungus lying open at (x, y): ringed from its heart, its rim pale and lobed, its flesh grained outward. */
function bracket(t: GroundTile, x: number, y: number, r: number, id: number, c: Rgb, h: number): void {
  const lobes = Array.from({ length: 11 }, (_, k) => 0.76 + 0.3 * hash2(id, k, 7331));
  const [ox, oy] = [(hash2(id, 21, 7331) - 0.5) * 0.7 * r, (hash2(id, 22, 7331) - 0.5) * 0.7 * r]; // it grew more to one side
  const rings = 2.5 + 3 * hash2(id, 23, 7331);
  about(x, y, r * 1.2 + 2, (i, dx, dy) => {
    const turn = (Math.atan2(dy, dx) / TAU + 1) % 1;
    const k = Math.floor(turn * 11) % 11;
    const f = turn * 11 - Math.floor(turn * 11);
    const e = f * f * (3 - 2 * f);
    const q = Math.hypot(dx, dy) / (r * (lobes[k] + (lobes[(k + 1) % 11] - lobes[k]) * e));
    if (q > 1) {
      if (q < 1 + 2.4 / r && t.h[i] < h) dab(t, i, t.rgb[i * 3] * 0.5, t.rgb[i * 3 + 1] * 0.5, t.rgb[i * 3 + 2] * 0.5, 0.85, -1);
      return;
    }
    const from = Math.hypot(dx - ox, dy - oy) / (r * 1.35);
    const ring = 0.5 + 0.5 * Math.sin(from * rings * TAU);
    const fibre = 0.9 + 0.2 * valueNoise(turn * 90, 0.5, id, 90);
    const l = (0.66 + 0.24 * ring + 0.2 * q) * fibre * (q > 0.88 ? 1.16 : 1);
    dab(t, i, c[0] * l, c[1] * l, c[2] * l, 1, h * (0.72 + 0.24 * q + 0.05 * ring));
  });
}

/** Yuggoth's: beds of fungus over black grit, bracket upon bracket, ringed and lobed, buttons between them and threads running through the soil. */
export const fungus = face('fungus', (seed) => {
  const t = ground((u, v, out, x, y) => {
    const soil = fbm(u * 28, v * 28, seed, 3, 28);
    const bit = cells(u, v, 40, seed + 5);
    const web = 1 - Math.abs(2 * fbm(u * 10, v * 10, seed + 9, 4, 10) - 1);
    let c = ramp([[0.13, 0.1, 0.1], [0.27, 0.21, 0.2]], 0.55 * soil + 0.45 * hash2(bit.id, 1, seed));
    if (web > 0.9) c = mixRgb(c, [0.5, 0.46, 0.4], smooth(0.9, 0.97, web) * 0.8); // the threads it feeds by
    put(out, c, 0.86 + 0.28 * hash2(x, y, seed));
    return 0.08 + 0.12 * soil + 0.1 * clamp01(1 - bit.f1) + (web > 0.9 ? 0.06 : 0);
  });
  const hues: readonly Rgb[] = [[0.66, 0.5, 0.42], [0.72, 0.6, 0.48], [0.56, 0.4, 0.38], [0.6, 0.52, 0.46], [0.7, 0.54, 0.5]];
  const r = drawsOf(seed, 3);
  const bed = (u: number, v: number): number => fbm(u * 3, v * 3, seed + 15, 3, 3);
  const n = 300;
  for (let i = 0; i < n; i++) {
    const [u, v] = [r(i, 1), r(i, 2)];
    const full = bed(u, v);
    if (full < 0.36 + 0.12 * r(i, 3)) continue;
    const size = lerp(20, 4, power(i / n, 0.55)) * (0.6 + 0.8 * full);
    bracket(t, u * N, v * N, size, seed * 97 + i, scaleRgb(hues[Math.floor(r(i, 4) * hues.length)], 0.74 + 0.4 * r(i, 5)), 0.3 + 0.55 * (i / n) + 0.12 * r(i, 6));
  }
  for (let i = 0; i < 420; i++) { // buttons
    const [u, v] = [r(i, 41), r(i, 42)];
    if (bed(u, v) > 0.56) continue;
    const s = 1.1 + 2.1 * r(i, 43) ** 2;
    const c = scaleRgb(hues[Math.floor(r(i, 44) * hues.length)], 0.8 + 0.4 * r(i, 45));
    about(u * N, v * N, s + 1, (k, dx, dy) => {
      const q = Math.hypot(dx, dy) / s;
      if (q < 1) dab(t, k, ...scaleRgb(c, 0.72 + 0.46 * (1 - q * q)), 1, 0.36 + 0.3 * Math.sqrt(1 - q * q));
      else if (q < 1 + 1 / s) dab(t, k, t.rgb[k * 3] * 0.6, t.rgb[k * 3 + 1] * 0.6, t.rgb[k * 3 + 2] * 0.6, 0.8, -1);
    });
  }
  return settle(t, [0.543, 0.432, 0.367], 1.3, 0.45);
});

/** A cord laid from (x, y) the way `flow` runs, `w` wide, round, `len` texels: a tendon, a vein, a root. */
function cord(t: GroundTile, x: number, y: number, a: number, len: number, w: number, c: Rgb, h: number, wander: (x: number, y: number) => number, grain = 0): void {
  let [px, py, ang] = [x, y, a];
  const n = Math.ceil(len / 0.8);
  for (let s = 0; s < n; s++) {
    const v = s / n;
    const half = Math.max(0.4, (w / 2) * Math.min(1, v * 6, (1 - v) * 5));
    ang += wander(px, py) * 0.09;
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    for (let o = -half - 1; o <= half + 1; o += 0.5) {
      const q = Math.abs(o) / half - 1e-6; // (one step stands on the rim itself: it is cord, or a number's last digit said whether it was that or its shadow, 2026-12-23)
      const i = texel(px - dy * o, py + dx * o);
      if (q > 1) {
        if (t.h[i] < h * 0.7) dab(t, i, t.rgb[i * 3] * 0.8, t.rgb[i * 3 + 1] * 0.8, t.rgb[i * 3 + 2] * 0.8, 0.5, -1);
        continue;
      }
      const top = h * (0.62 + 0.38 * Math.sqrt(1 - q * q));
      if (top + 0.03 < t.h[i]) continue;
      const l = (0.64 + 0.44 * (1 - q * q)) * (1 + grain * (hash2(Math.round(o * 2) + 40, Math.floor(s / 9), 611) - 0.5));
      dab(t, i, c[0] * l, c[1] * l, c[2] * l, 1, top);
    }
    px += dx * 0.8;
    py += dy * 0.8;
  }
}

/** The Black Wood's bare places: the sinew of what lies under the leaves, laid in bands, membrane between them, veins and roots running over it alike. */
export const sinew = face('sinew', (seed) => {
  const lie = (u: number, v: number): number => fbm(u * 2, v * 2, seed + 17, 1, 2) * TAU * 0.8;
  const t = ground((u, v, out) => {
    const skin = fbm(u * 12, v * 12, seed, 4, 12);
    const fat = smooth(0.54, 0.7, fbm(u * 6, v * 6, seed + 7, 4, 6));
    const pore = valueNoise(u * 64, v * 64, seed + 3, 64);
    put(out, mixRgb(ramp([[0.34, 0.2, 0.17], [0.56, 0.38, 0.32]], skin), [0.7, 0.6, 0.48], 0.6 * fat), 0.86 + 0.26 * pore);
    return 0.12 + 0.2 * skin + 0.12 * fat;
  });
  const r = drawsOf(seed, 3);
  const wander = (x: number, y: number): number => (valueNoise(x * 0.06, y * 0.06, seed + 71, 0) - 0.5) * 2;
  const calm = (x: number, y: number): number => wander(x, y) * 0.16;
  for (let i = 0; i < 620; i++) {
    const [u, v] = [r(i, 1), r(i, 2)];
    if (fbm(u * 4, v * 4, seed + 27, 3, 4) < 0.44) continue;
    const c = scaleRgb(mixRgb([0.62, 0.42, 0.35], [0.72, 0.6, 0.5], r(i, 5) ** 2), 0.78 + 0.4 * r(i, 6));
    cord(t, u * N, v * N, lie(u, v) + (r(i, 3) - 0.5) * 0.1, lerp(34, 90, r(i, 4)), lerp(1.6, 4.4, power(r(i, 7), 1.5)), c, lerp(0.4, 0.7, r(i, 8)), calm, 0.3);
  }
  for (let i = 0; i < 30; i++) { // veins, forking
    const [x, y, a] = [r(i, 21) * N, r(i, 22) * N, r(i, 23) * TAU];
    const c = scaleRgb([0.36, 0.2, 0.22], 0.85 + 0.4 * r(i, 24));
    cord(t, x, y, a, lerp(40, 90, r(i, 25)), 3, c, 0.82, wander);
    for (let k = 0; k < 3; k++) cord(t, x + Math.cos(a) * 14 * k, y + Math.sin(a) * 14 * k, a + (k % 2 ? 0.8 : -0.8), lerp(16, 34, r(i, 26 + k)), 1.8, c, 0.78, wander);
  }
  for (let i = 0; i < 12; i++) cord(t, r(i, 41) * N, r(i, 42) * N, r(i, 43) * TAU, lerp(50, 110, r(i, 44)), lerp(4, 7, r(i, 45)), scaleRgb([0.36, 0.28, 0.23], 0.8 + 0.4 * r(i, 46)), 0.95, wander, 0.4);
  return settle(t, [0.543, 0.432, 0.367], 1.2, 0.45);
});

/** The mere: still black water, rings meeting rings, a net of thin light where they cross, scum drawn out in threads. */
export const mere = face('mere', (seed) => {
  const r = drawsOf(seed, 1);
  const springs = Array.from({ length: 7 }, (_, i) => [r(i, 1), r(i, 2), 9 + 9 * r(i, 3), r(i, 4)] as const);
  const wrap = (d: number): number => d - Math.round(d);
  const t = ground((u, v, out) => {
    const [wu, wv] = [u + 0.05 * (fbm(u * 5, v * 5, seed + 41, 3, 5) - 0.5), v + 0.05 * (fbm(u * 5, v * 5, seed + 43, 3, 5) - 0.5)];
    let ring = 0;
    for (const [x, y, k, p] of springs) {
      const d = Math.hypot(wrap(wu - x), wrap(wv - y));
      ring += Math.sin((d * k * 2 + p) * TAU) * (1 - smooth(0.1, 0.36, d)) * 0.5;
    }
    const net = (n: number, s: number): number => 1 - Math.abs(2 * fbm(wu * n, wv * n, seed + s, 3, n) - 1);
    const [a, b] = [net(6, 3), net(11, 5)];
    const light = smooth(0.86, 0.99, a) * 0.8 + smooth(0.9, 0.99, b) * 0.45;
    const swell = fbm(u * 4, v * 4, seed + 9, 3, 4);
    const scum = smooth(0.6, 0.72, fbm(u * 5 + 0.5 * fbm(u * 9, v * 9, seed + 19, 2, 9), v * 10, seed + 13, 4, 5, 10));
    let c = ramp([[0.1, 0.12, 0.13], [0.2, 0.235, 0.245], [0.31, 0.355, 0.36]], 0.16 + 0.42 * swell + 0.16 * ring);
    c = mixRgb(c, [0.52, 0.56, 0.54], clamp01(0.5 * light + 0.16 * Math.max(0, ring - 0.4)));
    c = mixRgb(c, [0.25, 0.26, 0.22], 0.3 * scum);
    put(out, c);
    return 0.4 + 0.2 * ring + 0.25 * light + 0.1 * swell;
  });
  const done = settle(t, [0.207, 0.239, 0.247], 0.3, 0.2);
  return done;
});

/** The Cloud Summit's bare rock: split by frost into shards that lie at every tilt, layered along their edges, snow blown into the clefts. */
export const crag = face('crag', (seed) => {
  const t = ground((u, v, out, x, y) => {
    const [wu, wv] = [u + 0.03 * (fbm(u * 8, v * 8, seed + 41, 3, 8) - 0.5), v + 0.03 * (fbm(u * 8, v * 8, seed + 43, 3, 8) - 0.5)];
    const slab = cells(wu, wv, 5, seed + 3, 1);
    const [gapA, ownA] = [slab.f2 - slab.f1, hash2(slab.id, 7, seed)];
    const tilt = slab.dx * (hash2(slab.id, 1, seed) - 0.5) + slab.dy * (hash2(slab.id, 2, seed) - 0.5);
    const turn = ownA * Math.PI;
    const shard = cells(wu + ownA * 0.37, wv, 14, seed + 11, 1, 9);
    const [gapB, ownB] = [shard.f2 - shard.f1, hash2(shard.id, 7, seed)];
    const layer = 0.5 + 0.5 * Math.sin((slab.dx * Math.cos(turn) + slab.dy * Math.sin(turn)) * 46 + 5 * fbm(u * 9, v * 9, seed + 15, 3, 9));
    const grain = fbm(u * 44, v * 44, seed + 5, 3, 44);
    const split = Math.min(smooth(0.03, 0.1, gapA), 0.35 + 0.65 * smooth(0.02, 0.08, gapB));
    const h = 0.42 + 0.24 * ownA + 1.05 * tilt + 0.1 * ownB + 0.05 * layer + 0.08 * grain;
    const height = lerp(0.1, h, split);
    let c = scaleRgb(mixRgb([0.31, 0.32, 0.34], [0.39, 0.37, 0.34], ownA), (0.7 + 0.24 * ownB + 0.16 * layer) * (0.72 + 0.5 * grain));
    c = scaleRgb(c, 0.5 + 0.5 * split);
    const lichen = smooth(0.64, 0.72, fbm(u * 11, v * 11, seed + 23, 4, 11));
    c = mixRgb(c, [0.42, 0.42, 0.32], 0.5 * lichen * split);
    const drift = smooth(0.34, 0.2, height + 0.3 * (fbm(u * 6, v * 6, seed + 31, 4, 6) - 0.5));
    put(out, mixRgb(c, scaleRgb([0.62, 0.68, 0.77], 0.86 + 0.24 * hash2(x, y, seed)), drift));
    return lerp(height, 0.26 + 0.05 * grain, drift);
  });
  stones(t, seed, 5, 110, [0.9, 4.4], [[0.32, 0.33, 0.35], [0.4, 0.38, 0.36], [0.26, 0.27, 0.29]], 0.95);
  return settle(t, [0.34, 0.355, 0.375], 1.35, 0.5);
});

/** The towns' roads: setts a span across laid in rough courses, domed and polished by wheels, some sunk, a few gone and the hole full of dirt, moss and straw between. */
export const setts = face('setts', (seed) => {
  const at = (u: number, v: number): ReturnType<typeof cells> => {
    const [wu, wv] = [u + 0.012 * (fbm(u * 12, v * 12, seed + 41, 2, 12) - 0.5), v + 0.012 * (fbm(u * 12, v * 12, seed + 43, 2, 12) - 0.5)];
    return cells(wu, wv, 12, seed + 3, 0.62, 14);
  };
  const gone = (id: number): boolean => hash2(id, 11, seed) < 0.035;
  const t = ground((u, v, out, x, y) => {
    const s = at(u, v);
    const own = hash2(s.id, 7, seed);
    const gap = s.f2 - s.f1;
    const grain = fbm(u * 48, v * 48, seed + 5, 3, 48);
    const dirtC = scaleRgb(mixRgb([0.15, 0.13, 0.11], [0.23, 0.2, 0.165], grain), 0.8 + 0.4 * hash2(x, y, seed));
    if (gone(s.id)) return put(out, dirtC), 0.12 + 0.1 * grain;
    const dome = Math.sqrt(clamp01((gap - 0.07) * 1.9));
    const on = smooth(0.06, 0.13, gap);
    const worn = smooth(0.35, 0.65, fbm(u * 4, v * 4, seed + 13, 3, 4));
    const base = mixRgb(mixRgb([0.3, 0.32, 0.33], [0.36, 0.34, 0.3], hash2(s.id, 3, seed)), [0.27, 0.28, 0.31], hash2(s.id, 4, seed) * 0.6);
    const pit = valueNoise(u * 90, v * 90, seed + 21, 90) < 0.2 ? 0.8 : 1;
    const c = scaleRgb(base, (0.72 + 0.42 * own) * (0.62 + 0.42 * dome) * (0.82 + 0.32 * grain) * pit * (1 + 0.12 * worn * dome));
    put(out, mixRgb(dirtC, c, on));
    const sunk = hash2(s.id, 5, seed) < 0.14 ? 0.18 : 0;
    return lerp(0.14 + 0.06 * grain, 0.4 + 0.38 * dome + 0.12 * own - sunk + 0.04 * grain + 0.16 * (s.dx * (own - 0.5) + s.dy * (hash2(s.id, 6, seed) - 0.5)), on);
  });
  const joint = (u: number, v: number): boolean => { const s = at(u, v); return s.f2 - s.f1 < 0.1 && fbm(u * 5, v * 5, seed + 31, 3, 5) > 0.5; };
  cushions(t, seed, 4, 1600, [0.22, 0.25, 0.14], 0.4, joint);
  const r = drawsOf(seed, 6);
  for (let i = 0; i < 46; i++) blade(t, r(i, 1) * N, r(i, 2) * N, r(i, 3) * TAU, lerp(5, 13, r(i, 4)), 0.8, (r(i, 5) - 0.5), [0.26, 0.21, 0.13], [0.4, 0.34, 0.21], 0.7, 0.85);
  for (let i = 0; i < 40; i++) stone(t, r(i, 11) * N, r(i, 12) * N, 1 + 1.4 * r(i, 13), 0.8 + r(i, 14), r(i, 15) * 3, seed * 41 + i, scaleRgb([0.35, 0.33, 0.3], 0.8 + 0.4 * r(i, 16)), 0.8);
  return settle(t, [0.276, 0.29, 0.288], 1.4, 0.55);
});
