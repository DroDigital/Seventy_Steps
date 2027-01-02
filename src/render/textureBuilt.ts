/**
 * 2026-12-23, what everything built is made of (pure; render/builtPaint.ts), asked: "improve all the textures on all the dungeon outside and inside",
 * the horrors' places, the open world's props: coursed stone, flagstones, planks, brick, cobbles, living rock, plaster on its lath, panelling, tiles,
 * herringbone, clapboards, slates and flesh, each a tile of four metres, 256 texels a side, laid piece by piece. (Stone, flags and planks were a
 * pattern of 64 texels, the same two metres over and over, a plank a metre wide; the rest functions of noise at half the texels.) Bricks, boards and
 * slates are the size they are: a brick a hand's breadth high, a floorboard a foot across, a clapboard five inches to the weather. Each keeps the mean
 * colour it had, so what every kit, prop, house and realm tints it with (data/kits.ts, data/looks.ts) still holds.
 */

import { hash2 } from '../core/rng';
import { bed, at, builtFace, courses, crack, cut, drip, field, grain, knot, lichen, moss, N, nail, owners, piece, set, shade, split, stain, TAU, type Laid } from './builtPaint';
import { about, blade, cells, drawsOf, lerp, power, settle, smooth, stone as boulder, texel, type GroundTile } from './groundPaint';
import { mixRgb, scaleRgb, type Rgb } from './palette';

const MOSS: Rgb = [0.2, 0.25, 0.13];
const PALE_LICHEN: Rgb = [0.52, 0.54, 0.46];
const GOLD_LICHEN: Rgb = [0.5, 0.42, 0.22];
const pick = <T>(list: readonly T[], x: number): T => list[Math.min(list.length - 1, Math.floor(x * list.length))];

/** Mortar: a sandy bed, crumbled out of the joints here and there. */
const mortar = (c: Rgb, dark: Rgb, h: number, gone = 0.82) => (t: GroundTile, i: number): void => {
  const sand = field(90, 90, 2)[i];
  const out = smooth(gone, gone + 0.08, field(8, 8, 3)[i]);
  set(t, i, mixRgb(c, dark, out), 0.78 + 0.4 * sand, lerp(h, 0.02, out) + 0.06 * sand);
};

/** Tooling: the mason's strokes over a face, `n` to a piece, all but one way. */
function tooled(t: GroundTile, p: Laid, n: number, own: Int32Array, k: number, lean: number): void {
  const r = drawsOf(p.id, 3701);
  for (let s = 0; s < n; s++) {
    const [x, y, a, len] = [p.x + (0.08 + 0.84 * r(s, 1)) * p.w, p.y + (0.1 + 0.8 * r(s, 2)) * p.h, lean + (r(s, 3) - 0.5) * 0.5, 2 + 5 * r(s, 4)];
    const l = r(s, 5) < 0.62 ? 1 - k : 1 + k * 0.8;
    for (let q = 0; q < len; q++) {
      const i = texel(x + Math.cos(a) * q, y + Math.sin(a) * q);
      if (own[i] !== p.id) break;
      shade(t, i, l);
      t.h[i] += (l - 1) * 0.35;
    }
  }
}

/** Coursed masonry: squared blocks in courses of unequal height, some a pair of half-courses, tooled within a dressed margin, their arrises knocked, cracked, spalled, run with damp, nitre and moss. */
export const stone = builtFace('stone', (seed) => {
  const t = bed((q, i) => mortar([0.25, 0.25, 0.235], [0.075, 0.08, 0.08], 0.26)(q, i));
  const own = owners();
  const rows = [36, 28, 38, 26]; // (two metres of courses, laid twice over with other blocks: half a tile up, the courses run on: render/siteMaterials.ts)
  const all: Laid[] = [];
  for (const p of courses(seed, [...rows, ...rows], (k) => 4 + Math.floor(hash2(k, 1, seed) * 2.6), 0.42)) {
    const split = hash2(p.id, 5, seed);
    if (p.w > 34 && split < 0.16) { // two low ones where one would not fit
      const low = p.h * (0.42 + 0.16 * hash2(p.id, 6, seed));
      all.push({ ...p, h: low }, { ...p, y: p.y + low, h: p.h - low, id: p.id + 100 });
    } else all.push(p);
  }
  const [fine, mid, broad] = [field(70, 70, 3), field(20, 20, 3), field(5, 5, 3)];
  const r = drawsOf(seed, 40);
  for (const p of all) {
    const tone = 0.76 + 0.44 * r(p.id, 1);
    const c = pick<Rgb>([[0.29, 0.31, 0.315], [0.3, 0.305, 0.29], [0.275, 0.3, 0.3], [0.315, 0.305, 0.28]], r(p.id, 2));
    const [lx, ly] = [(r(p.id, 3) - 0.5) * 0.12, (r(p.id, 4) - 0.5) * 0.1];
    const sunk = r(p.id, 5) < 0.12 ? 0.14 : 0;
    piece(p, { gap: 1.1, round: 3.2, wob: 1, rough: 1.1, chip: 0.16, deep: 4.5 }, (i, fx, fy, d) => {
      const margin = smooth(2.6, 4.2, d); // the dressed margin smooth, the face within it left rough
      const pecked = at(fine, i, p.id * 17, p.id * 31);
      const face = (0.8 + 0.18 * at(mid, i, p.id * 7, p.id * 13) + (0.1 + 0.2 * margin) * (pecked - 0.3));
      const arris = smooth(0, 1.8, d);
      const spall = smooth(0.9, 0.93, at(mid, i, p.id * 41, p.id * 23)) * margin * (r(p.id, 6) < 0.4 ? 1 : 0);
      set(t, i, c, tone * face * (0.7 + 0.3 * arris) * (1 - 0.24 * spall), 0.36 + 0.42 * arris + 0.08 * margin + lx * (fx - 0.5) * 2 + ly * (fy - 0.5) * 2 + 0.07 * (pecked - 0.5) * margin - 0.16 * spall - sunk);
    }, own);
  }
  for (const p of all) {
    tooled(t, p, Math.round((p.w * p.h) / 34), own, 0.13, 1.05 + 0.5 * r(p.id, 7));
    if (r(p.id, 8) < 0.2) crack(t, p.x + p.w * (0.15 + 0.7 * r(p.id, 9)), p.y + p.h - 3, -Math.PI / 2 + (r(p.id, 10) - 0.5) * 1.4, 20 + 26 * r(p.id, 11), p.id * 3 + 1, 0.16, own);
  }
  for (let i = 0; i < N * N; i++) { // the damp in it, and the nitre that blooms where it dries
    const wet = smooth(0.66, 0.92, broad[i]);
    stain(t, i, [0.16, 0.185, 0.165], 0.42 * wet * (own[i] ? 1 : 0.5));
    if (own[i]) stain(t, i, [0.52, 0.54, 0.51], 0.4 * smooth(0.86, 0.98, at(broad, i, 90, 140)) * smooth(0.45, 0.9, at(fine, i, 9, 60)));
  }
  for (let k = 0; k < 16; k++) drip(t, r(k, 20) * N, r(k, 21) * N, 26 + 60 * r(k, 22), 3 + 4 * r(k, 23), r(k, 24) < 0.7 ? [0.13, 0.15, 0.14] : [0.45, 0.47, 0.44], 0.42, k + seed * 50);
  moss(t, seed, 41, 1500, [1, 3.2], MOSS, 0.5, (i, x) => !own[i] && at(broad, i, 30, 200) > 0.62 && x >= 0);
  for (let k = 0; k < 13; k++) lichen(t, r(k, 30) * N, r(k, 31) * N, 2.5 + 6 * r(k, 32) ** 2, r(k, 33) < 0.75 ? scaleRgb(PALE_LICHEN, 0.82) : scaleRgb(GOLD_LICHEN, 0.85), k + 7, own);
  return settle(t, [0.278, 0.294, 0.294], 1.15, 0.35);
});

/** Where the flagstones' joints run the whole tile, in texels: a metre apart each way (render/floorInlay.ts lays an inlay's edges on them). */
export const FLAG = 64;

/** Flagstones: a lattice of metre flags, some of them two or three stones, some two flags in one, no two of a tone, trodden smooth and hollow in the middle, broken across, corners gone, grit and moss between. */
export const slab = builtFace('slab', (seed) => {
  const t = bed((q, i) => mortar([0.27, 0.27, 0.245], [0.12, 0.125, 0.115], 0.2, 0.7)(q, i));
  const own = owners();
  const all: Laid[] = [];
  const n = N / FLAG;
  const taken = new Set<number>();
  for (let j = 0; j < n; j++) {
    for (let k = 0; k < n; k++) {
      if (taken.has(j * n + k)) continue;
      const [x, y, id, q, f] = [k * FLAG, j * FLAG, j * n + k + 1, hash2(k, j, seed + 3), hash2(k, j, seed + 4)];
      const at2 = Math.round(FLAG * (0.34 + 0.32 * f));
      if (q < 0.14 && k + 1 < n && !taken.has(j * n + k + 1)) { // two in one, lying across
        taken.add(j * n + k + 1);
        all.push({ x, y, w: FLAG * 2, h: FLAG, id });
      } else if (q < 0.34) all.push({ x, y, w: at2, h: FLAG, id }, { x: x + at2, y, w: FLAG - at2, h: FLAG, id: id + 20 });
      else if (q < 0.54) all.push({ x, y, w: FLAG, h: at2, id }, { x, y: y + at2, w: FLAG, h: FLAG - at2, id: id + 20 });
      else if (q < 0.68) all.push({ x, y, w: at2, h: FLAG, id }, { x: x + at2, y, w: FLAG - at2, h: FLAG - at2, id: id + 20 }, { x: x + at2, y: y + FLAG - at2, w: FLAG - at2, h: at2, id: id + 40 });
      else all.push({ x, y, w: FLAG, h: FLAG, id });
    }
  }
  const [fine, mid, broad] = [field(80, 80, 3), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 50);
  for (const p of all) {
    const tone = 0.84 + 0.24 * r(p.id, 1);
    const c = pick<Rgb>([[0.42, 0.45, 0.442], [0.435, 0.45, 0.43], [0.412, 0.442, 0.44], [0.445, 0.448, 0.42]], r(p.id, 2));
    const [lx, ly] = [(r(p.id, 3) - 0.5) * 0.16, (r(p.id, 4) - 0.5) * 0.16];
    piece(p, { gap: 1.4, round: 3.5, wob: 0.9, rough: 1, chip: 0.14, deep: 6 }, (i, fx, fy, d) => {
      const trod = smooth(0, 16, d) * (0.6 + 0.4 * at(mid, i, p.id * 5, p.id * 9)); // smooth and pale where feet go, grimed at its edges
      const g = at(fine, i, p.id * 17, p.id * 31);
      const vein = 1 - smooth(0, 0.03, Math.abs(at(field(9, 14, 3), i, p.id * 71, p.id * 3) - 0.5));
      const pit = 0.6 * smooth(0.97, 0.99, at(fine, i, p.id * 3, p.id * 43));
      const arris = smooth(0, 2, d);
      set(t, i, c, tone * (0.78 + 0.18 * trod + 0.17 * (g - 0.5) + 0.12 * (at(mid, i, p.id * 23, 7) - 0.5) + 0.06 * vein) * (0.74 + 0.26 * arris) * (1 - 0.3 * pit), 0.3 + 0.44 * arris + lx * (fx - 0.5) * 2 + ly * (fy - 0.5) * 2 - 0.05 * smooth(8, 26, d) + 0.03 * (g - 0.5) - 0.14 * pit);
    }, own);
  }
  for (const p of all) {
    if (r(p.id, 8) < 0.3) crack(t, p.x + p.w * (0.2 + 0.6 * r(p.id, 9)), p.y + 3, Math.PI / 2 + (r(p.id, 10) - 0.5) * 1.1, 30 + 44 * r(p.id, 11), p.id * 5 + 2, 0.24, own, 0.7, 0.4);
    if (r(p.id, 12) < 0.35) for (let s = 0; s < 5; s++) blade(t, p.x + p.w * (0.2 + 0.6 * r(p.id, 40 + s)), p.y + p.h * (0.2 + 0.6 * r(p.id, 50 + s)), r(p.id, 13) * TAU + 0.3 * s, 6 + 12 * r(p.id, 60 + s), 0.7, 0.1, [0.5, 0.52, 0.5], [0.5, 0.52, 0.5], 0, 0, 0.13); // scored by what was dragged over it
  }
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.21, 0.225, 0.2], 0.4 * smooth(0.68, 0.95, broad[i]));
    if (own[i]) stain(t, i, [0.25, 0.19, 0.14], 0.3 * smooth(0.9, 0.97, at(mid, i, 60, 30)));
  }
  moss(t, seed, 51, 1700, [1, 2.8], MOSS, 0.44, (i) => !own[i] && at(broad, i, 100, 20) > 0.55);
  const g = drawsOf(seed, 52);
  for (let k = 0; k < 90; k++) boulder(t, g(k, 1) * N, g(k, 2) * N, 0.8 + 1.2 * g(k, 3), 0.7 + g(k, 4), g(k, 5) * 3, k, [0.36, 0.36, 0.33], 0.5);
  return settle(t, [0.356, 0.382, 0.374], 0.95, 0.3);
});

/** Paints a board of `p`, its grain running up it (or, `lying`, across), its knots, its worn edges: `c` its wood. */
function board(t: GroundTile, p: Laid, c: Rgb, o: { gap: number; round?: number; wob?: number; chip?: number; deep?: number; h?: number; lift?: number; tight?: number; lying?: boolean; knots?: boolean; cup?: number }, own?: Int32Array): void {
  const [w, len] = o.lying ? [p.h, p.w] : [p.w, p.h];
  const [fine, mid] = [field(90, 90, 2), field(7, 7, 3)];
  const dark = scaleRgb(c, 0.42);
  piece(p, { gap: o.gap, round: o.round ?? 0.8, wob: o.wob ?? 0.35, rough: 0.35, chip: o.chip ?? 0.08, deep: o.deep ?? 1.6 }, (i, fx, fy, d) => {
    const [a, l] = o.lying ? [fy * w, fx * len] : [fx * w, fy * len];
    const [k, push] = o.knots === false ? [0, 0] : knot(a, l, w, len, p.id);
    const g = grain(a + push, l, p.id, o.tight ?? 1);
    const edge = smooth(0, 1.4, d);
    const across = (a / w - 0.5) * 2;
    const lit = g * (0.72 + 0.28 * edge) * (0.95 + 0.1 * fine[i]) * (0.9 + 0.2 * mid[i]);
    set(t, i, mixRgb(c, dark, 0.82 * k), lit, (o.h ?? 0.62) + (o.lift ?? 0) + 0.24 * (edge - 1) + 0.12 * (g - 1) - (o.cup ?? 0.05) * (1 - across * across) - 0.05 * k);
  }, own);
}

/** The boards of the tile below, as they are laid: where each is, a joist's breadth a sixth of the tile. (render/trueUv.ts cuts a rail or a table's leg out of one.) */
export const plankLay = (seed: number): readonly { x: number; w: number; first: number; second: number; k: number }[] => {
  const r = drawsOf(seed, 60);
  let x = 0;
  return cut(N, 15, 0.36, (i) => r(i, 1)).map((w, k) => {
    const first = Math.floor(r(k, 2) * 6);
    const plank = { x, w, first, second: first + 2 + Math.floor(r(k, 3) * 3), k }; // two boards to its run, butted over two of the six joists
    x += w;
    return plank;
  });
};
export const JOIST = N / 6;

/** Boards: a foot across and less, their ends butted each at its own height over a joist and nailed there, no two of one tree, split from their ends, worn pale along the middle and dark at the seams. */
export const wood = builtFace('wood', (seed) => {
  const t = bed((q, i) => set(q, i, [0.06, 0.045, 0.04], 1, 0.05));
  const own = owners();
  const r = drawsOf(seed, 60);
  for (const { x, w, first, second, k } of plankLay(seed)) {
    [[first, second], [second, first + 6]].forEach(([a, b], half) => {
      const id = k * 2 + half + 1;
      const c = scaleRgb(pick<Rgb>([[0.42, 0.3, 0.245], [0.4, 0.285, 0.235], [0.44, 0.33, 0.27], [0.36, 0.265, 0.23], [0.385, 0.295, 0.255]], r(id, 4)), 0.8 + 0.42 * r(id, 5));
      const p: Laid = { x, y: a * JOIST, w, h: (b - a) * JOIST, id };
      board(t, p, c, { gap: 0.75, lift: (r(id, 6) - 0.5) * 0.12, chip: 0.1, deep: 1.8 }, own);
      for (let j = a; j <= b; j++) { // nailed to each joist it crosses, a pair at its ends
        const y = j === a ? j * JOIST + 3 : j === b ? j * JOIST - 4 : j * JOIST;
        for (const q of j === a || j === b || r(id * 9 + j, 7) < 0.6 ? [0.24, 0.72] : [0.5]) nail(t, x + w * q, y, 3 + 7 * r(id * 9 + j, 8), id * 9 + j);
      }
      for (let s = 0; s < 2; s++) if (r(id, 12 + s) < 0.5) split(t, x + w * (0.25 + 0.5 * r(id, 14 + s)), s ? b * JOIST - 3 : a * JOIST + 3, 12 + 30 * r(id, 16 + s), s ? -1 : 1, id * 11 + s, own);
    });
  }
  const [broad, mid] = [field(4, 4, 3), field(14, 9, 3)];
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.16, 0.12, 0.1], 0.5 * smooth(0.72, 0.95, broad[i]) + 0.35 * smooth(0.93, 0.97, mid[i]));
    if (own[i]) stain(t, i, [0.5, 0.42, 0.35], 0.24 * smooth(0.7, 0.95, at(broad, i, 128, 40)));
  }
  return settle(t, [0.387, 0.281, 0.236], 1.1, 0.35);
});

/**
 * Joinery (2026-12-31): what a door is made of, with no board's joint, end or nail in it, for its parts are cut and fitted one by one (render/houseDoor.ts;
 * the planks above, laid over a door, showed the joints of a floor on it). The left half of the tile is painted wood, the right half bare; the lower half
 * of each is worn, most at its foot, the upper kept: a part takes the quarter it is of (`JOINERY`). Nearly without a colour, so that a door has its own.
 */
export const JOINERY = { painted: 0, bare: 1, worn: 0, kept: 1, half: 1 } as const; // UV units: where each half begins across and up the tile, and its size
export const joinery = builtFace('joinery', () => {
  const [brush, flake, fine, broad] = [field(110, 4, 2), field(72, 30, 2), field(90, 90, 2), field(9, 7, 3)];
  const t = bed((q, i, x, y) => {
    const up = y / (N / 2);
    const worn = up < 1 ? smooth(0, 0.05, up) * (1 - smooth(0.86, 1, up)) : 0;
    const g = grain(x * 1.5, y, 7);
    if (x >= N / 2) { // bare: silvered where it is worn, its grain standing up, split along it
      const check = smooth(0.93, 0.985, at(brush, i, 60, 0)) * (0.45 + 0.55 * worn);
      const c = mixRgb([0.5, 0.43, 0.36], [0.5, 0.485, 0.46], worn * (0.4 + 0.6 * broad[i]));
      set(q, i, c, (0.42 + 0.62 * g) * (0.95 + 0.1 * fine[i]) * (1 - 0.5 * check), 0.6 + 0.3 * (g - 1) - 0.3 * check);
      return;
    }
    const share = worn * lerp(0.4, 0.14, up); // how much of the paint is off: in small chips that gather where it was thin, never a patch of one size with a panel
    const off = smooth(0.985 - share, 1.12 - share, 0.72 * flake[i] + 0.28 * at(broad, i, 40, 9)) * 0.9;
    const lip = off > 0.02 && off < 0.4 ? 1.05 : 1; // its edge curls
    const crazed = smooth(0.95, 0.99, at(brush, i, 17, 90)) * (0.25 + 0.5 * worn);
    const paint = (0.93 + 0.1 * (brush[i] - 0.5) + 0.07 * (fine[i] - 0.5) + 0.12 * (g - 1) + 0.08 * (broad[i] - 0.5)) * (1 - 0.3 * crazed) * lip;
    const c = mixRgb([0.6, 0.595, 0.58], [0.49, 0.44, 0.385], off);
    set(q, i, c, lerp(paint, 0.34 + 0.6 * g, off), 0.7 - 0.12 * off - 0.12 * crazed + 0.04 * (g - 1));
  });
  return settle(t, [0.48, 0.46, 0.43], 1, 0.3);
});

/** Brick: bricks of their true size, five courses to the foot and a half, a course of headers in each eight, from the pale of the kiln's edge to burnt blue, the lime raked and washed out, some repointed, salt, soot, a few spalled or gone. */
export const brick = builtFace('brick', (seed) => {
  const t = bed((q, i) => mortar([0.52, 0.5, 0.45], [0.16, 0.14, 0.13], 0.34, 0.86)(q, i));
  const own = owners();
  const [fine, mid, broad] = [field(100, 100, 2), field(24, 24, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 70);
  const clay: readonly Rgb[] = [[0.47, 0.32, 0.265], [0.44, 0.285, 0.235], [0.5, 0.36, 0.3], [0.41, 0.265, 0.225], [0.46, 0.31, 0.245], [0.36, 0.235, 0.205]];
  for (let row = 0; row < 32; row++) {
    const heads = row % 8 === 7;
    const n = heads ? 32 : 16;
    const w = N / n;
    const off = heads ? w * 0.5 : (row % 2) * w * 0.5 + (r(row, 1) - 0.5) * 1.2;
    for (let k = 0; k < n; k++) {
      const id = row * 40 + k + 1;
      const p: Laid = { x: off + k * w, y: row * 8, w, h: 8, id };
      const pick1 = r(id, 2);
      const burnt = pick1 > (heads ? 0.72 : 0.93);
      const c: Rgb = burnt ? [0.215, 0.185, 0.19] : pick(clay, pick1 / 0.93);
      if (r(id, 3) < 0.006) continue; // gone
      const [lx, sit, spalled] = [(r(id, 4) - 0.5) * 0.12, (r(id, 5) - 0.5) * 0.12, r(id, 6) < 0.05];
      const tone = 0.8 + 0.4 * r(id, 7);
      piece(p, { gap: 0.85, round: 1.4, wob: 0.55, rough: 0.7, chip: 0.1, deep: 2 }, (i, fx, _fy, d) => {
        const g = at(fine, i, id * 17, id * 31);
        const e = smooth(0, 1.5, d);
        const core = spalled ? smooth(0.35, 0.6, at(mid, i, id * 7, id * 3)) : 0;
        set(t, i, mixRgb(c, [0.52, 0.34, 0.26], core * 0.6), tone * (0.8 + 0.3 * g + 0.12 * (at(mid, i, id * 5, 3) - 0.5)) * (0.78 + 0.22 * e), 0.5 + 0.3 * e + lx * (fx - 0.5) * 2 + sit + 0.07 * (g - 0.5) - 0.26 * core);
      }, own);
    }
  }
  for (let k = 0; k < 7; k++) crack(t, r(k, 20) * N, r(k, 21) * N, -Math.PI / 2 + (r(k, 22) - 0.5) * 1.2, 26 + 50 * r(k, 23), k + 400, 0.18, undefined, 0.4, 0.45);
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.13, 0.12, 0.12], 0.5 * smooth(0.68, 0.96, broad[i])); // soot
    stain(t, i, [0.66, 0.64, 0.6], (own[i] ? 0.44 : 0.2) * smooth(0.87, 0.98, at(broad, i, 77, 130)) * smooth(0.35, 0.9, mid[i])); // salt
  }
  for (let k = 0; k < 12; k++) drip(t, r(k, 30) * N, r(k, 31) * N, 24 + 50 * r(k, 32), 3 + 4 * r(k, 33), [0.15, 0.14, 0.13], 0.42, k + 90);
  moss(t, seed, 71, 700, [0.9, 2.2], MOSS, 0.55, (i) => !own[i] && at(broad, i, 10, 200) > 0.78);
  return settle(t, [0.435, 0.365, 0.325], 0.95, 0.3);
});

/** Cobbles off a beach, packed: rounded stones as big as a loaf, each its own colour and grain, a few lost to the earth, grit, moss and straw between them. */
export const cobble = builtFace('cobble', (seed) => {
  const [fine, broad] = [field(80, 80, 3), field(4, 4, 3)];
  const t = bed((q, i) => set(q, i, [0.13, 0.12, 0.105], 0.7 + 0.6 * fine[i], 0.06 + 0.1 * fine[i]));
  const own = owners();
  const wob = field(18, 18, 2);
  const r = drawsOf(seed, 80);
  for (let y = 0, i = 0; y < N; y++) {
    for (let x = 0; x < N; x++, i++) {
      const s = cells((x + 0.5 + 2.4 * (wob[i] - 0.5)) / N, (y + 0.5 + 2.4 * (at(wob, i, 90, 40) - 0.5)) / N, 13, seed + 3, 0.72);
      const gap = s.f2 - s.f1;
      const id = s.id;
      if (gap < 0.11 || r(id, 1) < 0.03) continue;
      const c = pick<Rgb>([[0.31, 0.325, 0.325], [0.325, 0.32, 0.3], [0.285, 0.295, 0.3], [0.345, 0.34, 0.32], [0.295, 0.285, 0.275], [0.3, 0.32, 0.31]], r(id, 2));
      const dome = Math.sqrt(Math.max(0, 1 - power(Math.min(1, s.f1 * 1.45), 2.4)));
      const shoulder = smooth(0.09, 0.4, gap);
      const [tx, ty] = [(r(id, 3) - 0.5) * 0.4, (r(id, 4) - 0.5) * 0.4];
      const band = r(id, 5) < 0.13 ? 0.07 * Math.sin((s.dx * Math.cos(r(id, 6) * 6) + s.dy * Math.sin(r(id, 6) * 6)) * 26) : 0; // some of them banded
      const g = at(fine, i, id * 17, id * 31);
      own[i] = id + 1;
      set(t, i, c, (0.72 + 0.5 * r(id, 7)) * (0.62 + 0.4 * dome + 0.22 * (g - 0.5) + band) * (0.72 + 0.28 * shoulder), 0.14 + shoulder * (0.36 + 0.4 * dome) + s.dx * tx + s.dy * ty + 0.05 * (g - 0.5));
    }
  }
  moss(t, seed, 81, 2200, [0.9, 2.4], MOSS, 0.34, (i) => !own[i] && at(broad, i, 100, 20) > 0.5);
  const g = drawsOf(seed, 82);
  for (let k = 0; k < 150; k++) {
    const [x, y] = [g(k, 1) * N, g(k, 2) * N];
    if (!own[texel(x, y)]) boulder(t, x, y, 0.9 + 1.4 * g(k, 3), 0.8 + g(k, 4), g(k, 5) * 3, k, [0.33, 0.31, 0.28], 0.34);
  }
  for (let k = 0; k < 40; k++) blade(t, g(k, 11) * N, g(k, 12) * N, g(k, 13) * TAU, 5 + 9 * g(k, 14), 0.8, (g(k, 15) - 0.5) * 1.4, [0.25, 0.21, 0.13], [0.4, 0.34, 0.21], 0.4, 0.5, 0.9);
  for (let k = 0; k < 10; k++) lichen(t, g(k, 21) * N, g(k, 22) * N, 2 + 4 * g(k, 23), scaleRgb(PALE_LICHEN, 0.8), k + 60, own);
  return settle(t, [0.276, 0.289, 0.287], 1.3, 0.45);
});

/** Living rock: broken along its beds into planes that lie each its own way, planes upon planes, clefts open along some of their edges and not others, its fresh faces paler, lichen on what stands out and black damp in what is sunk. */
export const rock = builtFace('rock', (seed) => {
  const [fine, mid, broad] = [field(90, 90, 3), field(20, 20, 3), field(5, 5, 3)];
  const [bx, by] = [field(6, 6, 4), field(7, 7, 4)];
  const r = drawsOf(seed, 90);
  /** One size of plane: the height its own plane has here, how near its edge is, whose it is. */
  const planes = (i: number, x: number, y: number, n: number, m: number, what: number, warp: number): readonly [lean: number, edge: number, id: number] => {
    const s = cells((x + 0.5 + warp * (bx[i] - 0.5)) / N, (y + 0.5 + warp * 0.8 * (by[i] - 0.5)) / N, n, seed + what, 1, m);
    return [-(s.dx * (r(s.id, what) - 0.5) + s.dy * (r(s.id, what + 1) - 0.42)) * 2, s.f2 - s.f1, s.id];
  };
  const t = bed((q, i, x, y) => {
    const [lean, edge, id] = planes(i, x, y, 4, 6, 3, 26);
    const [lean2, edge2, id2] = planes(i, x + 19, y + 7, 9, 13, 11, 22);
    const [lean3, , id3] = planes(i, x + 40, y + 3, 24, 34, 21, 10);
    const open = smooth(0.52, 0.72, at(broad, i, 70, 10)); // where the clefts have opened
    const cleft = smooth(0.09, 0.0, edge) * open;
    const ledge = smooth(0.1, 0.0, edge2) * smooth(0.55, 0.8, at(broad, i, 10, 130));
    const bedding = smooth(0.82, 1, Math.abs((((y + 34 * (bx[i] - 0.5) + 14 * lean) / 12.8) % 1 + 1) % 1 - 0.5) * 2) * (r(id, 5) < 0.6 ? 1 : 0.2); // (20 beds to the tile)
    const light = 0.36 * lean + 0.24 * lean2 + 0.1 * lean3 + 0.12 * (r(id, 7) - 0.5) + 0.16 * (r(id2, 8) - 0.5) + 0.1 * (r(id3, 9) - 0.5);
    const c = mixRgb([0.335, 0.36, 0.358], [0.36, 0.352, 0.325], 0.6 * r(id, 9) + 0.4 * r(id2, 10));
    const pit = smooth(0.95, 0.985, at(fine, i, 40, 90));
    set(q, i, c, (0.95 + light + 0.24 * (fine[i] - 0.5) + 0.16 * (mid[i] - 0.5)) * (1 - 0.6 * cleft) * (1 - 0.3 * ledge) * (1 - 0.15 * bedding) * (1 - 0.3 * pit), 0.55 + 0.34 * lean + 0.2 * lean2 + 0.07 * lean3 + 0.08 * (mid[i] - 0.5) + 0.05 * (fine[i] - 0.5) - 0.32 * cleft - 0.12 * ledge - 0.05 * bedding - 0.07 * pit);
  });
  for (let k = 0; k < 12; k++) crack(t, r(k, 20) * N, r(k, 21) * N, r(k, 22) * TAU, 30 + 60 * r(k, 23), k + 700, 0.18, undefined, 0.5, 0.42);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.15, 0.165, 0.155], 0.42 * smooth(0.72, 0.97, broad[i]));
  for (let k = 0; k < 9; k++) drip(t, r(k, 30) * N, r(k, 31) * N, 30 + 60 * r(k, 32), 4 + 5 * r(k, 33), [0.15, 0.165, 0.155], 0.4, k + 120);
  for (let k = 0; k < 26; k++) lichen(t, r(k, 40) * N, r(k, 41) * N, 1.6 + 5 * r(k, 42) ** 2, r(k, 43) < 0.7 ? scaleRgb(PALE_LICHEN, 0.86) : scaleRgb(GOLD_LICHEN, 0.85), k + 200);
  moss(t, seed, 91, 500, [1, 3], MOSS, 0.5, (i) => t.h[i] < 0.4 && broad[i] > 0.6);
  return settle(t, [0.338, 0.357, 0.351], 1.25, 0.55);
});

/** Plaster on lath: a coat laid on in sweeps of the float, yellowed, tide-marked where the wet has come through, crazed and cracked, and fallen in places to the split laths and the dark behind, its broken edge a finger thick. */
export const plaster = builtFace('plaster', (seed) => {
  const [fine, mid, broad, sweep] = [field(90, 90, 2), field(18, 18, 3), field(4, 4, 4), field(14, 30, 2)];
  const r = drawsOf(seed, 100);
  const holes: { x: number; y: number; rx: number; ry: number; k: number }[] = Array.from({ length: 5 }, (_, k) => ({ x: r(k, 1) * N, y: r(k, 2) * N, rx: k < 2 ? 15 + 12 * r(k, 3) : 4 + 6 * r(k, 3), ry: k < 2 ? 11 + 10 * r(k, 4) : 3 + 5 * r(k, 4), k }));
  const wrapped = (d: number): number => d - N * Math.round(d / N);
  const rim = field(20, 20, 3);
  const t = bed((q, i, x, y) => {
    let hole = 9;
    for (const o of holes) hole = Math.min(hole, Math.hypot(wrapped(x - o.x) / o.rx, wrapped(y - o.y) / o.ry) + (at(rim, i, o.k * 40, 9) - 0.5) * 0.75);
    if (hole < 1) {
      const slat = y % 8; // laths an inch and a half across, a finger between
      const lath = Math.floor(y / 8) + (Math.floor(x / 91 + hash2(Math.floor(y / 8), 1, seed)) % 3) * 40;
      const key = at(mid, i, 60, 10); // the plaster's keys, squeezed through and hanging on
      if (slat < 6) set(q, i, [0.33, 0.25, 0.2], (0.55 + 0.45 * grain(slat, x, lath)) * (0.75 + 0.25 * smooth(0, 1.5, Math.min(slat, 6 - slat))) * lerp(0.62, 1, smooth(1, 0.72, hole)), 0.3 + 0.04 * hash2(lath, 2, seed));
      else if (key > 0.62) set(q, i, [0.5, 0.48, 0.42], 0.7 + 0.4 * fine[i], 0.36);
      else set(q, i, [0.06, 0.05, 0.05], 1, 0.04);
      return;
    }
    const float = sweep[i] * 0.6 + at(sweep, i, 128, 70) * 0.4;
    const lip = smooth(1.22, 1, hole); // broken, its sandy brown coat showing at the edge
    const yellow = smooth(0.35, 0.95, broad[i]);
    const c = mixRgb(mixRgb([0.72, 0.71, 0.65], [0.7, 0.655, 0.55], yellow), [0.5, 0.44, 0.36], lip * 0.8);
    set(q, i, c, 0.88 + 0.1 * (fine[i] - 0.5) + 0.12 * (float - 0.5) + 0.1 * (mid[i] - 0.5), 0.8 + 0.06 * (float - 0.5) + 0.03 * fine[i] - 0.1 * lip);
  });
  for (let i = 0; i < N * N; i++) { // the tide marks: a brown line where each wetting dried, faint within it
    if (t.h[i] < 0.6) continue;
    for (const [dx, dy, level] of [[50, 90, 0.82], [170, 20, 0.86]] as const) {
      const f = at(broad, i, dx, dy) + 0.05 * (mid[i] - 0.5);
      stain(t, i, [0.42, 0.32, 0.22], 0.12 * smooth(level, level + 0.1, f) + 0.34 * smooth(0.016, 0.0, Math.abs(f - level)) + 0.2 * smooth(0.012, 0, Math.abs(f - level - 0.05)));
    }
    stain(t, i, [0.26, 0.25, 0.23], 0.26 * smooth(0.72, 1, at(broad, i, 90, 170)));
  }
  for (let k = 0; k < 11; k++) crack(t, r(k, 20) * N, r(k, 21) * N, r(k, 22) * TAU, 26 + 62 * r(k, 23), k + 900, 0.1, undefined, 0.12, 0.6);
  for (const o of holes) for (let s = 0; s < 5; s++) { const a = r(o.k * 9 + s, 30) * TAU; crack(t, o.x + Math.cos(a) * o.rx, o.y + Math.sin(a) * o.ry, a, 10 + 26 * r(o.k * 9 + s, 31), o.k * 9 + s + 950, 0.1, undefined, 0.2, 0.55); }
  for (let k = 0; k < 7; k++) drip(t, r(k, 40) * N, r(k, 41) * N, 30 + 60 * r(k, 42), 3 + 4 * r(k, 43), [0.42, 0.34, 0.24], 0.32, k + 300);
  return settle(t, [0.673, 0.662, 0.605], 0.75, 0.2);
});

/** Panelling: four panels across and two up, stiles and rails pegged at their joints, a moulding stepped down to a sunk margin and the field raised out of it, the grain running as the joiner cut each piece. */
export const panel = builtFace('panel', (seed) => {
  const t = bed((q, i) => set(q, i, [0.08, 0.06, 0.05], 1, 0.1));
  const r = drawsOf(seed, 110);
  const [fine, mid, broad] = [field(90, 90, 2), field(9, 9, 3), field(3, 3, 3)];
  const WOOD: Rgb = [0.43, 0.345, 0.3];
  const own = owners();
  const [W, H, stile] = [64, 128, 7]; // half a stile and half a rail at each edge of a panel's cell
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const id = row * 4 + col + 1;
      const [x0, y0] = [col * W, row * H];
      const c = scaleRgb(mixRgb(WOOD, [0.4, 0.3, 0.25], r(id, 1)), 0.86 + 0.26 * r(id, 2));
      const st = scaleRgb(WOOD, 0.86 + 0.2 * r(id, 3));
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = texel(x0 + x, y0 + y);
          const [dx, dy] = [Math.min(x + 0.5, W - x - 0.5), Math.min(y + 0.5, H - y - 0.5)];
          const edge = Math.min(dx, dy);
          const rubbed = 0.94 + 0.12 * fine[i];
          if (edge < stile) { // a stile, or the rail between two
            const rail = dy < stile && dx >= stile;
            const g = rail ? grain(y, x + x0, id * 3 + (y < H / 2 ? 0 : 1) + 300) : grain((x + 32) & 63, y + y0, (x < W / 2 ? col : (col + 1) % 4) + 330);
            const joint = !rail && Math.abs(dy - stile) < 0.6; // the shoulder where a rail meets it
            set(t, i, st, (0.3 + 0.7 * g) * rubbed * (joint ? 0.55 : 1), 0.68 - (joint ? 0.1 : 0) + 0.03 * g);
            continue;
          }
          const m = edge - stile; // in from the frame: a bead, a cove, the sunk margin, the bevel, the raised field
          const g = grain(x, y + y0, id + 350);
          const [k, h] = m < 1.5 ? [1.12, 0.62] : m < 2.5 ? [0.72, 0.46] : m < 4 ? [0.95, 0.36] : m < 5 ? [0.66, 0.26] : m < 8 ? [0.84, 0.26] : m < 12 ? [0.96, lerp(0.3, 0.62, (m - 8) / 4)] : m < 13 ? [1.12, 0.68] : [1, 0.68];
          own[i] = m > 13 ? id : 0;
          set(t, i, m < 4 ? st : c, k * (0.25 + 0.75 * g) * rubbed, h + 0.03 * (g - 1));
        }
      }
      if (r(id, 5) < 0.45) split(t, x0 + 24 + 16 * r(id, 6), y0 + H - 24, 34 + 50 * r(id, 7), -1, id + 1200, own); // a panel split as it dried
      for (const [px, py] of [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]]) for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) shade(t, texel(x0 + px + a, y0 + py + b), 0.7); // its pegs
    }
  }
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.17, 0.13, 0.11], 0.4 * smooth(0.6, 1, broad[i]) + 0.16 * smooth(0.6, 0.9, mid[i]));
    stain(t, i, [0.52, 0.45, 0.39], 0.16 * smooth(0.8, 1, at(broad, i, 90, 60)));
  }
  return settle(t, [0.393, 0.321, 0.284], 1.1, 0.4);
});

/** Tiles: eight-sided ones of a pale body set corner to corner about small dark squares, no two of a firing, crazed, chipped, worn through the glaze where the way runs, a few put back in another's place. */
export const tile = builtFace('tile', (seed) => {
  const [fine, mid, broad] = [field(100, 100, 2), field(14, 14, 3), field(3, 3, 3)];
  const r = drawsOf(seed, 120);
  const P = 32; // an octagon's pitch: half a metre
  const D = 6.2; // half a dot's diagonal
  const own = owners();
  const t = bed((q, i, x, y) => {
    const [px, py] = [((x + 0.5) % P) - P / 2, ((y + 0.5) % P) - P / 2]; // about the octagon's middle
    const [ax, ay] = [Math.abs(px), Math.abs(py)];
    const corner = P - ax - ay; // to the dot's middle, along the diagonal
    const dot = corner < D;
    const [col, row] = [Math.floor(x / P), Math.floor(y / P)];
    const id = dot ? 100 + ((Math.floor((x + P / 2) / P) % 8) + 8 * (Math.floor((y + P / 2) / P) % 8)) : 1 + col + 8 * row;
    const d = dot ? (D - corner) * 0.707 : Math.min(P / 2 - ax, P / 2 - ay, (corner - D) * 0.707);
    const off = r(id, 1) < 0.05;
    const in1 = d - 0.75 - 0.6 * fine[i] - (r(id, 2) < 0.2 ? 5 * smooth(0.82, 1, at(mid, i, id * 37, id * 11)) : 0);
    if (in1 <= 0) {
      set(q, i, [0.24, 0.225, 0.2], 0.75 + 0.5 * fine[i], 0.24);
      return;
    }
    own[i] = id;
    const c: Rgb = dot ? (r(id, 3) < 0.86 ? [0.24, 0.245, 0.26] : [0.4, 0.27, 0.22]) : off ? [0.53, 0.45, 0.37] : mixRgb([0.62, 0.61, 0.56], [0.58, 0.59, 0.57], r(id, 4));
    const e = smooth(0, 1.6, in1);
    const cloud = at(mid, i, id * 7, id * 13);
    const worn = smooth(0.62, 0.95, broad[i]) * (0.4 + 0.6 * cloud);
    const gone = !dot && r(id, 5) < 0.02;
    if (gone) set(q, i, [0.3, 0.28, 0.25], 0.8 + 0.4 * fine[i], 0.12);
    else set(q, i, mixRgb(c, [0.42, 0.4, 0.36], 0.55 * worn), (0.86 + 0.24 * r(id, 6)) * (0.94 + 0.1 * (cloud - 0.5) + 0.05 * (fine[i] - 0.5)) * (0.84 + 0.16 * e), 0.5 + 0.28 * e + 0.1 * (r(id, 7) - 0.5) + 0.05 * ((px / P) * (r(id, 8) - 0.5) + (py / P) * (r(id, 9) - 0.5)) - 0.03 * worn);
  });
  for (let id = 1; id <= 64; id++) if (r(id, 10) < 0.2) crack(t, ((id - 1) % 8) * P + 6 + 20 * r(id, 11), Math.floor((id - 1) / 8) * P + 2, Math.PI / 2 + (r(id, 12) - 0.5), 40, id + 1500, 0.16, own, 0.2, 0.5);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.2, 0.19, 0.17], 0.36 * smooth(0.7, 1, at(broad, i, 60, 128)));
  return settle(t, [0.556, 0.549, 0.505], 0.9, 0.25);
});

/** Herringbone: oak blocks four to one, laid across one another, each its own shade and grain, waxed, trodden pale, a few lifted, one here and there of a darker wood. */
export const parquet = builtFace('parquet', (seed) => {
  const [fine, broad] = [field(90, 90, 2), field(4, 4, 3)];
  const r = drawsOf(seed, 130);
  const S = 8; // a block's width: five inches, and four times as long
  const t = bed((q, i, x, y) => {
    const [cx, cy] = [Math.floor(x / S), Math.floor(y / S)];
    const off = (((cx - cy) % 8) + 8) % 8;
    const lying = off < 4;
    const [left, foot] = lying ? [cx - off, cy] : [cx, cy - (7 - off)];
    const id = ((left + 32) % 32) + 32 * ((foot + 32) % 32) + (lying ? 0 : 1024);
    const [l, a] = lying ? [x + 0.5 - left * S, y + 0.5 - foot * S] : [y + 0.5 - foot * S, x + 0.5 - left * S];
    const d = Math.min(l, 4 * S - l, a, S - a) - 0.45 - 0.35 * fine[i];
    if (d <= 0) {
      set(q, i, [0.2, 0.13, 0.09], 0.8 + 0.4 * fine[i], 0.3);
      return;
    }
    const c = r(id, 1) < 0.07 ? ([0.42, 0.29, 0.21] as const) : mixRgb([0.6, 0.465, 0.36], [0.56, 0.43, 0.33], r(id, 2));
    const e = smooth(0, 1.1, d);
    const g = grain(a * 1.6, l, id, 1.3);
    set(q, i, mixRgb(c, [0.7, 0.55, 0.43], 0.35 * smooth(0.6, 0.95, broad[i])), (0.78 + 0.32 * r(id, 3)) * (0.42 + 0.58 * g) * (0.8 + 0.2 * e), 0.62 + 0.2 * e + 0.12 * (r(id, 4) - 0.5) + 0.05 * (g - 1));
  });
  for (let i = 0; i < N * N; i++) stain(t, i, [0.24, 0.16, 0.12], 0.4 * smooth(0.8, 1, at(broad, i, 90, 30)));
  return settle(t, [0.4, 0.312, 0.243], 0.95, 0.3);
});

/** Clapboards: five inches to the weather, each lapped over the one under it, its paint gone chalky, curled off in flakes to the silver wood, the nails weeping rust, a board split, a board slipped. */
export const clapboard = builtFace('clapboard', (seed) => {
  const t = bed((q, i) => set(q, i, [0.1, 0.1, 0.095], 1, 0.06));
  const own = owners();
  const [fine, flake, broad, long] = [field(90, 90, 2), field(30, 44, 3), field(4, 5, 3), field(12, 60, 3)];
  const r = drawsOf(seed, 140);
  const H = 8;
  for (let row = 0; row < N / H; row++) {
    let x = r(row, 1) * N;
    cut(N, 1 + Math.floor(r(row, 2) * 2.4), 0.5, (k) => r(row * 5 + k, 3)).forEach((w, k) => {
      const id = row * 5 + k + 1;
      const slip = r(id, 4) < 0.05 ? 1.4 : 0;
      const tone = 0.9 + 0.2 * r(id, 5);
      const bare = r(id, 6) < 0.07 ? 0.5 : 0; // replaced, and never painted
      for (let py = 0; py < H; py++) {
        const y = row * H + py; // v up: the butt at a board's foot, thickest there, thinning up under the next
        for (let px = 0.5; px < w - 0.5; px++) {
          const i = texel(x + px, y - slip * (px / w));
          const end = Math.min(px, w - px);
          const fy = (py + 0.5) / H;
          const g = grain(py * 1.4, px + x, id);
          const gone = smooth(0.62, 0.7, 0.55 * at(flake, i, id * 13, 0) + 0.45 * at(broad, i, 40, 0) + bare - 0.12 * fy); // the paint goes at the butt first
          const lap = py === H - 1 ? 0.42 : py === H - 2 ? 0.74 : 1; // under the board above
          const joint = smooth(0, 1.2, end);
          const curl = gone > 0.05 && gone < 0.95 ? 1.12 : 1;
          const c = mixRgb([0.58, 0.585, 0.545], mixRgb([0.37, 0.37, 0.355], [0.4, 0.36, 0.31], r(id, 7)), gone);
          own[i] = id;
          set(t, i, c, tone * lap * (0.55 + 0.45 * joint) * curl * lerp(0.94 + 0.12 * (fine[i] - 0.5), 0.45 + 0.6 * g, gone), 0.92 - 0.62 * fy + 0.05 * (1 - gone) - 0.2 * (1 - joint) + 0.05 * (g - 1) * gone);
        }
      }
      for (let n = 0; n * 26 < w - 6; n++) nail(t, x + 3 + n * 26, row * H + 2, r(id * 9 + n, 8) < 0.4 ? 5 + 16 * r(id * 9 + n, 9) : 0, id * 9 + n, 0.55);
      if (r(id, 10) < 0.2) split(t, x + 3, row * H + 4, 16 + 34 * r(id, 11), 1, id + 1700, own, true);
      x += w;
    });
  }
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.24, 0.26, 0.21], 0.34 * smooth(0.74, 0.98, broad[i])); // mildew
    stain(t, i, [0.3, 0.3, 0.28], 0.18 * smooth(0.7, 1, long[i]));
  }
  for (let k = 0; k < 12; k++) drip(t, r(k, 30) * N, r(k, 31) * N, 26 + 60 * r(k, 32), 3 + 5 * r(k, 33), [0.27, 0.27, 0.24], 0.36, k + 500);
  return settle(t, [0.506, 0.511, 0.474], 0.9, 0.3);
});

/** Slates: courses of split stone of many widths, their butts ragged, blue, grey and plum among each other, moss along the courses, lichen, one slipped and one gone. */
export const shingle = builtFace('shingle', (seed) => {
  const t = bed((q, i) => set(q, i, [0.045, 0.045, 0.05], 1, 0.04));
  const own = owners();
  const [fine, mid, broad] = [field(90, 90, 2), field(18, 18, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 150);
  const H = 16;
  for (let row = N / H - 1; row >= 0; row--) { // from the ridge down, each course over the head of the one below it
    let x = r(row, 1) * N;
    cut(N, 15 + Math.floor(r(row, 2) * 4), 0.42, (k) => r(row * 24 + k, 3)).forEach((w, k) => {
      const id = row * 24 + k + 1;
      if (r(id, 4) < 0.022) { x += w; return; } // gone, and the batten's dark behind it
      const slip = r(id, 5) < 0.035 ? 3 : 0;
      const c = scaleRgb(pick<Rgb>([[0.17, 0.185, 0.2], [0.16, 0.18, 0.185], [0.185, 0.18, 0.195], [0.15, 0.165, 0.185], [0.19, 0.195, 0.19]], r(id, 6)), 0.76 + 0.55 * r(id, 7));
      const lean = (r(id, 8) - 0.5) * 1.4;
      for (let py = -4; py < H; py++) {
        for (let px = 0; px < w; px++) {
          const ragged = 1.6 * fine[texel(x + px, row * H)] + lean * (px / w - 0.5) - slip;
          const up = py - ragged; // from its butt
          if (up < 0 || up > H + 1) continue;
          const i = texel(x + px, row * H + py);
          const side = Math.min(px + 0.5, w - px - 0.5) - 0.6;
          if (side <= 0) continue;
          const [fy, e] = [up / H, smooth(0, 1.2, Math.min(side, up + 0.3))];
          const cleave = at(field(24, 10, 3), i, id * 19, id * 7);
          own[i] = id;
          set(t, i, c, (0.8 + 0.26 * (cleave - 0.5) + 0.2 * (fine[i] - 0.5)) * (0.74 + 0.26 * e) * (1.06 - 0.34 * smooth(0.55, 1, fy)), 0.92 - 0.6 * fy - 0.12 * (1 - e) + 0.05 * (cleave - 0.5) + 0.08 * (r(id, 9) - 0.5));
        }
      }
      x += w;
    });
  }
  moss(t, seed, 151, 1700, [0.9, 2.6], scaleRgb(MOSS, 0.85), 0.8, (i, _x, y) => y % H < 3 && broad[i] > 0.6);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.27, 0.285, 0.27], 0.2 * smooth(0.75, 1, at(broad, i, 128, 60)) * mid[i]);
  for (let k = 0; k < 30; k++) lichen(t, r(k, 30) * N, r(k, 31) * N, 1.6 + 4 * r(k, 32) ** 2, r(k, 33) < 0.7 ? [0.33, 0.35, 0.31] : [0.36, 0.3, 0.17], k + 800, own);
  return settle(t, [0.155, 0.169, 0.179], 1.1, 0.4);
});

/** Flesh: slack folds of it over muscle, wet in its creases, pored, a tree of dark vessels under the skin and the pale cords between, a sore or two. */
export const flesh = builtFace('flesh', (seed) => {
  const [fine, mid, broad, fibre] = [field(100, 100, 2), field(26, 26, 3), field(5, 5, 3), field(12, 44, 3)];
  const [wx, wy] = [field(4, 4, 3), field(6, 6, 2)];
  const r = drawsOf(seed, 160);
  const t = bed((q, i, x, y) => {
    const s = cells((x + 34 * (wx[i] - 0.5)) / N, (y + 26 * (wy[i] - 0.5)) / N, 5, seed + 3, 0.9, 7);
    const crease = s.f2 - s.f1;
    const [id, swell] = [s.id, Math.sqrt(Math.max(0, 1 - Math.min(1, s.f1 * 1.15) ** 2))];
    const deep = smooth(0.22, 0.0, crease);
    const pore = smooth(0.93, 0.975, at(fine, i, 40, 9));
    const c = mixRgb(mixRgb([0.62, 0.5, 0.425], [0.57, 0.42, 0.36], r(id, 1)), [0.36, 0.2, 0.18], 0.75 * deep);
    const strand = fibre[i] - 0.5;
    set(q, i, c, (0.86 + 0.16 * swell + 0.13 * strand + 0.1 * (mid[i] - 0.5) + 0.07 * (fine[i] - 0.5)) * (1 - 0.14 * pore), 0.18 + 0.5 * swell * (1 - deep) + 0.08 * strand + 0.06 * (mid[i] - 0.5) - 0.04 * pore);
  });
  const vessel = (x: number, y: number, a0: number, len: number, w: number, id: number): void => {
    let [px, py, a] = [x, y, a0];
    for (let s = 0; s < len; s++) {
      a += (hash2(id, s, 4001) - 0.5) * 0.5 + 0.06 * Math.sin(s * 0.17 + id);
      px += Math.cos(a);
      py += Math.sin(a);
      const half = w * (1 - 0.7 * (s / len));
      about(px, py, half + 1, (i, dx, dy) => {
        const q = Math.hypot(dx, dy) / (half + 0.4);
        if (q > 1) return;
        stain(t, i, [0.33, 0.2, 0.235], 0.16 * (1 - q * 0.5));
        t.h[i] += 0.03 * (1 - q);
      });
      if (s > 5 && hash2(id, s, 4003) < 0.05 && len > 16) vessel(px, py, a + (hash2(id, s, 4007) < 0.5 ? 0.8 : -0.8), (len - s) * 0.7, half * 0.7, id * 5 + s);
    }
  };
  for (let k = 0; k < 9; k++) vessel(r(k, 10) * N, r(k, 11) * N, r(k, 12) * TAU, 70 + 80 * r(k, 13), 1.9 + r(k, 14), k + 1);
  for (let k = 0; k < 7; k++) { // sores, their rims raised
    const [x, y, s] = [r(k, 20) * N, r(k, 21) * N, 3 + 5 * r(k, 22)];
    about(x, y, s * 1.4, (i, dx, dy) => {
      const q = Math.hypot(dx, dy) / s + (at(mid, i, k * 31, 5) - 0.5) * 0.6;
      if (q >= 1.25) return;
      stain(t, i, q < 0.75 ? [0.27, 0.13, 0.12] : [0.68, 0.54, 0.44], q < 0.75 ? 0.75 : 0.5);
      t.h[i] += q < 0.75 ? -0.16 : 0.08;
    });
  }
  for (let i = 0; i < N * N; i++) stain(t, i, [0.36, 0.28, 0.29], 0.3 * smooth(0.72, 1, broad[i]));
  for (let k = 0; k < 260; k++) shade(t, texel(r(k, 30) * N, r(k, 31) * N), 1.35); // wet
  return settle(t, [0.553, 0.44, 0.374], 1.1, 0.5);
});
