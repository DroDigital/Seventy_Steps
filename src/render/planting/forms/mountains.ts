/**
 * What covers the plateau beyond the Mountains of Madness, where nothing has grown for thirty million years (2027-01-02; docs/FLORA.md, "The Mountains' planting plan"): one family of what wind, frost and time
 * have made in the shapes of growing things. Three strokes: the blade the wind cuts (sastrugi, hoar, the bowed hoods of old ice, splinters of black rock), the feather that grows into the wind (rime), and the
 * five ("the ceaseless five-pointedness": a flower of frost has five rays, and so has a grave). White on white, blue where it is in its own shade, black stone under it. What `bows` points down the wind with its
 * +z, and the rime on it up the wind. Each one unit high. Pure: no Three.js.
 */

import type { V3 } from '../../../core/geom';
import { createRng, hash2, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, pointed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { cells, cloud, clouds, painted, ramp } from '../grain';
import { bearing, cross, plus, unit, v, type Make, type Sprout } from '../sprout';
import { skinned, turned } from '../turned';
import { between, UP } from './handy';

const [DEEP, SHADE, SNOW, WHITE] = [hex('#2c4066'), hex('#6d84ae'), hex('#c2d0e6'), hex('#f3f7fd')];
/**
 * Snow as it lies, which has hardly a colour of its own: the moon gives it its blue, and a lantern its gold. As bright as the ground's own is, and no brighter (it gives back some seven tenths of a light):
 * painted white it was a flat pale shape cut out and laid on the snow, and nothing was to be seen in it.
 */
const [HOLLOW, LAIN, CLEAN] = [hex('#4d5363'), hex('#8b8b8d'), hex('#bdbcba')];
const [BLACKICE, SEA, GLASS] = [hex('#0f1d30'), hex('#2d5672'), hex('#9cc4d4')];
const [NIGHT, BASALT, GREY] = [hex('#121318'), hex('#2e313b'), hex('#6a6f7c')];
const [ASHEN, OCHRE, GOLD] = [hex('#98a096'), hex('#8c5a26'), hex('#d69a45')];
const [WOOD, GRAIN, WORN] = [hex('#231b1a'), hex('#57473f'), hex('#a08c7c')];

const hash = (i: number, j: number): number => hash2(i, j, 311);
const TURN = Math.PI * 2;
const DOWNWIND = v(0, 0, 1);
const ACROSS = v(1, 0, 0);

const SIZES = {
  snow: [256, 256], drifted: [256, 256], ridges: [512, 128], vane: [128, 256], blade: [64, 256], vanes: [256, 256], star: [128, 128], stars: [256, 256], hoar: [256, 256], hoarfrost: [256, 128],
  ice: [256, 256], edge: [128, 128], glaze: [256, 256], rafted: [256, 128], hood: [128, 256], hoods: [256, 256], basalt: [256, 256], rimed: [256, 256], fangs: [128, 256], splinters: [256, 256],
  lichens: [256, 256], film: [128, 256], bark: [128, 256], fan: [256, 256], palms: [256, 256], dots: [256, 256], coat: [128, 256],
} as const;
const SHEET = layOut(SIZES);


/**
 * One vane of rime: a rib, and barbs out of it on both sides, each grown a little farther into the wind than the last, and grown together: it is a solid scale with a toothed edge. (2027-01-02: its barbs
 * were finer than a point of the picture and blue, and were strewn about it as grit; frost is as white as the snow it has grown out of.)
 */
function vaneOn(p: Pen, r: Rng, from: Point, to: Point, wide: number, k: number, bend = 0): void {
  const line = bow(from, to, bend, 9);
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const many = Math.max(5, Math.round(long / 7));
  for (let q = many; q >= 0; q--) for (const s of [-1, 1]) {
    const t = Math.min(0.97, (q + 0.3 * r()) / many);
    const f = t * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(f));
    const [a, b] = [line[i]!, line[i + 1]!];
    const at: Point = [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)];
    const way = Math.atan2(b[0] - a[0], b[1] - a[1]) + s * (0.8 - 0.45 * t) * between(r, 0.8, 1.2);
    const reach = wide * Math.sin(Math.PI * Math.min(1, 0.22 + 0.74 * t)) ** 0.8 * between(r, 0.6, 1.2);
    p.petal(at, way, reach, Math.max((long / many) * 0.72, reach * 0.17), (u, e) => lit(mixed(mixed(HOLLOW, LAIN, 0.2 + 0.7 * t), mixed(LAIN, CLEAN, 0.3 + 0.7 * t), ramp(0, 0.6, u)), k * (e * s > 0 ? 1.05 : 0.86)), s * -0.12, 0.5, 0.5);
  }
  p.stroke(line, pointed(Math.max(2.2, wide * 0.1), 0.3, 0.6), (t, s) => lit(mixed(LAIN, CLEAN, 0.3 + 0.7 * t), k * (1.05 - 0.12 * s)));
}

/** A flower of frost seen from above: five feathers out of one point, and five short ones between. */
function starOn(p: Pen, r: Rng, at: Point, big: number, k: number): void {
  const turn = r() * TURN;
  for (const [n, long, wide, tone] of [[5, 0.6, 0.15, 0.8], [5, 1, 0.24, 1]] as const) for (let q = 0; q < n; q++) {
    const w = turn + (q / 5 + (long < 1 ? 0.1 : 0)) * TURN;
    vaneOn(p, r, at, [at[0] + Math.sin(w) * big * long * between(r, 0.88, 1.04), at[1] + Math.cos(w) * big * long * between(r, 0.88, 1.04)], big * wide, k * tone);
  }
  p.disc(at, big * 0.12, (out) => lit(CLEAN, k * (1.02 - 0.16 * out)));
}

/** Blades of ice standing out of one foot: flat crystals, each with its bright edge. */
function crystals(p: Pen, r: Rng, many: number, foot: number, open: number, long: readonly [number, number], wide: number): void {
  for (let k = 0; k < many; k++) {
    const front = k / many;
    const way = open * (r() * 2 - 1);
    const high = p.h * between(r, long[0], long[1]) * (1 - 0.2 * Math.abs(way));
    const at: Point = [p.w / 2 + foot * (r() * 2 - 1), -3];
    const half = wide * between(r, 0.6, 1.2);
    p.stroke([at, [at[0] + Math.sin(way) * high, at[1] + Math.cos(way) * high]], (t) => half * (t < 0.72 ? 0.7 + 0.42 * t : 1.0 * (1 - t) * 3.6), (t, s) => lit(mixed(mixed(HOLLOW, LAIN, 0.35 + t), mixed(LAIN, CLEAN, t), ramp(0, 0.6, t)), (0.66 + 0.42 * front) * (Math.abs(s) > 0.66 ? 1.2 : s > 0 ? 0.98 : 0.8)));
  }
}

/** What the wind has done to a snow that was laid down in many falls: steps in it, each with its own shade. */
function strataAt(x: number, y: number, salt: number): RGB {
  const h = y * 0.11 + 1.3 * clouds(x, y, 46, salt);
  const f = h % 1;
  return lit(mixed(mixed(HOLLOW, LAIN, 0.34 + 0.5 * f), CLEAN, 0.55 * ramp(0.7, 1, f)), 0.8 + 0.24 * f + 0.1 * cloud(x, y, 4, salt + 3));
}

function rockAt(x: number, y: number, salt: number): RGB {
  const c = cells(x * 1.5 + 12 * cloud(x, y, 30, salt), y * 0.5 + 300, 21, salt + 1, 0.9);
  const face = 0.68 + 0.5 * ((c.own * 5.3) % 1);
  return lit(mixed(mixed(NIGHT, BASALT, 0.5 + 0.6 * clouds(x, y, 30, salt + 2)), GREY, 0.5 * ramp(0.1, 0.02, c.next - c.near) * ((c.own * 9) % 1)), face * (0.86 + 0.3 * cloud(x, y, 4, salt + 5)));
}

function paint(b: Brush): void {
  const r = createRng(91211);
  b.wither = HOLLOW;
  painted(b, 'snow', (x, y) => { // ribbed along the wind (up the cell), and at the crest (its middle) hard and white
    const rib = clouds(x * 1.1 + 5 * Math.sin(y / 40), y * 0.16, 11, 3);
    return [lit(mixed(mixed(HOLLOW, LAIN, 0.62 + 0.5 * rib), CLEAN, 0.5 * ramp(0.5, 0.85, rib)), 0.9 + 0.14 * cloud(x, y, 5, 7)), 1];
  });
  painted(b, 'drifted', (x, y) => { // the same, cut by the wind: fine ribs, steps across them, and its edges blown out into streaks, so that it lies in the snow about it and not upon it
    const rib = 0.5 + 0.72 * (clouds(x * 1.25 + 7 * Math.sin(y / 46), y * 0.11, 10, 23) - 0.5);
    const step = ramp(0.3, 0.02, (y * 0.021 + 1.1 * clouds(x, y, 40, 25)) % 1);
    const edge = Math.min(x, 255 - x) / 256 - 0.115 * cloud(x * 0.4, y * 0.05, 1, 27) - 0.03 * clouds(x, y * 0.2, 9, 29);
    const tail = (256 - y) / 256 - 0.34 * cloud(x * 0.36, 7, 1, 31) * ramp(0.1, 1, y / 256);
    const nose = y / 256 - 0.02 - 0.22 * cloud(x * 0.42, 19, 1, 37) * ramp(0.3, 0.02, y / 256); // (and its nose is cut into tongues)
    const up = (x < 164 ? x / 164 : (255 - x) / 91) * (1 - 0.5 * ramp(0.5, 1, y / 256)); // (its feet and its tail are of the snow they lie on; its crest, which is at 0.64 of its breadth, is clean)
    const own = mixed(mixed(HOLLOW, LAIN, ramp(0.06, 0.5, up + 0.3 * (rib - 0.5))), mixed(LAIN, CLEAN, rib), ramp(0.3, 0.95, up + 0.5 * (rib - 0.5)));
    return edge < 0 || tail < 0 || nose < 0 ? null : [lit(own, (0.74 + 0.3 * rib + 0.12 * cloud(x, y, 4, 33)) * (1 - 0.18 * step)), 1];
  });
  painted(b, 'ridges', (x, y) => { // ranks of them from the side, one before another: each a long back, hard and white on its crest, and blue under its nose
    for (let rank = 0; rank < 4; rank++) {
      const wide = 128 * (rank % 2 ? 1 : 1.333);
      const u = (x + rank * 71) / wide;
      const own = hash(Math.floor(u) % Math.round(512 / wide), rank);
      const t = u % 1;
      const high = (30 + 74 * own) * (0.5 + 0.16 * rank) * ramp(0, 0.16 + 0.1 * own, t) * (1 - t) ** 0.7 + 6 * cloud(x, rank * 40, 21, 5);
      const at = high - y;
      if (at < 0) continue;
      return [lit(mixed(mixed(HOLLOW, LAIN, ramp(0.02, 0.3, t) * 0.8 + 0.1 * rank), CLEAN, 0.8 * ramp(6, 1, at) + 0.12 * clouds(x * 0.3, y * 2, 12, 9)), 0.8 + 0.07 * rank), 1];
    }
    return null;
  });
  vaneOn(b.pen('vane'), r, [64, -4], [64, 250], 62, 1, 0.02);
  const vanes = b.pen('vanes');
  for (let k = 0; k < 13; k++) {
    const s = (((k * 5) % 13) / 12) * 2 - 1;
    vaneOn(vanes, r, [128 + s * 26, -4], [128 + s * 108, 250 * (1 - 0.34 * s * s) * between(r, 0.74, 1)], between(r, 26, 36), 0.6 + 0.46 * (k / 13), -s * 0.08);
  }
  starOn(b.pen('star'), r, [64, 64], 61, 1.02);
  const stars = b.pen('stars');
  for (let k = 0; k < 34; k++) {
    const [w, d] = [k * 2.399, 106 * Math.sqrt((k + 0.5) / 34)];
    starOn(stars, r, [128 + Math.sin(w) * d, 128 + Math.cos(w) * d], between(r, 17, 27), between(r, 0.84, 1.06));
  }
  // One blade of frost by itself: smooth-edged and pointed, for a toothed one of a few points' breadth is a shred; clear in its one half, in its own shade in the other, and along its middle a bright edge.
  b.pen('blade').petal([32, -2], 0, 258, 27, (t, e) => lit(mixed(mixed(HOLLOW, LAIN, 0.3 + 0.8 * t), CLEAN, Math.abs(e) < 0.13 ? 0.9 : e < 0 ? 0.35 + 0.5 * t : 0.3 * t), (0.94 + 0.1 * cloud(t * 90, e * 6, 5, 21)) * (Math.abs(e) > 0.8 ? 1.08 : 1)), 0, 0.42, 0.9);
  crystals(b.pen('hoar'), r, 46, 62, 0.5, [0.42, 0.98], 7);
  const hoarfrost = b.pen('hoarfrost');
  for (let k = 0; k < 90; k++) {
    const [x, k0] = [r() * 256, 0.62 + 0.46 * (k / 90)];
    const way = between(r, -0.5, 0.5);
    const long = 128 * between(r, 0.4, 0.96) * (1 - 0.35 * (k / 90));
    hoarfrost.stroke([[x, -3], [x + Math.sin(way) * long, Math.cos(way) * long]], (t) => 4.4 * (t < 0.7 ? 0.8 : (1 - t) * 2.7), (t, s) => lit(mixed(mixed(HOLLOW, LAIN, 0.5 + t), CLEAN, ramp(0.3, 1, t)), k0 * (s > 0.5 ? 1.16 : 0.94)));
  }
  painted(b, 'ice', (x, y) => { // old ice, blue from within, with the white of what has cracked in it
    const c = cells(x + 9 * cloud(x, y, 22, 3), y + 9 * cloud(x, y, 22, 5), 58, 7, 0.95);
    const crack = ramp(0.045, 0.01, c.next - c.near);
    const bubble = ramp(0.8, 0.9, cloud(x, y * 0.5, 5, 13)) * ramp(0.5, 0.8, clouds(x + 90, y, 40, 15));
    return [lit(mixed(mixed(SEA, GLASS, 0.28 + 0.75 * clouds(x, y, 60, 9)), WHITE, Math.min(1, 0.85 * crack + 0.5 * bubble + 0.55 * ramp(0.86, 1, y / 256))), 0.86 + 0.2 * ((c.own * 7) % 1)), 1];
  });
  painted(b, 'edge', (x, y) => [lit(mixed(mixed(SEA, GLASS, 0.5 + 0.5 * cloud(x * 0.3, y * 1.3, 12, 3)), WHITE, 0.55 * ramp(0.55, 0.95, y / 128) + 0.3 * ramp(0.7, 0.9, cloud(x, y, 9, 5))), 0.84 + 0.24 * cloud(x, y * 2, 6, 7)), 1]);
  painted(b, 'glaze', (x, y) => { // water that froze without a wind: black, and in it, white, how it broke
    const d = Math.hypot(x - 128, y - 128) / 126 + 0.16 * (cloud(x, y, 30, 41) - 0.5);
    const c = cells(x + 300 + 8 * cloud(x, y, 26, 3), y + 300 + 8 * cloud(x, y, 26, 5), 74, 31, 0.95);
    const crack = ramp(0.03, 0.006, c.next - c.near) * ((c.own * 3.7) % 1);
    return d > 1 ? null : [lit(mixed(mixed(BLACKICE, SEA, 0.16 + 0.5 * clouds(x, y, 70, 33)), SNOW, Math.min(1, 0.6 * crack + 0.3 * ramp(0.62, 0.9, clouds(x + 50, y, 24, 35)))), 0.9 + 0.2 * cloud(x, y, 6, 37)), ramp(1, 0.97, d)];
  });
  const rafted = b.pen('rafted'); // broken plates pushed up one over another, from the side
  for (let k = 0; k < 13; k++) {
    const [x, k0] = [14 + ((k * 89) % 232), 0.66 + 0.4 * (k / 13)];
    const way = between(r, 0.2, 0.95) * (r() < 0.75 ? 1 : -1);
    const long = between(r, 52, 112);
    const half = between(r, 15, 26);
    rafted.stroke(bow([x, -14], [x + Math.sin(way) * long, Math.cos(way) * long], 0, 12), (t) => half * Math.min(1, (1 - t) * 9), (t, s) => lit(mixed(mixed(SEA, GLASS, 0.3 + 0.6 * t), WHITE, s > 0.7 || t > 0.9 ? 0.9 : 0.2 + 0.2 * Math.abs(s)), k0 * (s < -0.8 ? 0.62 : 1)));
  }
  painted(b, 'hood', (x, y) => { // old snow: white and nearly clear along its crest, blue in the hollows, and faint in it the falls it came down in
    const up = y / 256;
    const cups = clouds(x * 1.1, y * 0.5, 15, 51);
    const own = mixed(mixed(HOLLOW, LAIN, 0.34 + 0.5 * cups + 0.34 * up), strataAt(x, y * 0.5, 51), 0.12);
    return [lit(mixed(mixed(own, mixed(SEA, GLASS, 0.7), 0.3 * ramp(0.5, 0.02, up)), CLEAN, 0.75 * ramp(0.84, 0.98, up)), 0.7 + 0.4 * ramp(0, 0.8, up)), 1];
  });
  const ranks = [0.96, 0.8, 0.62, 0.45].map((high, k) => Array.from({ length: 15 }, (_, c) => 250 * high * (c % 2 ? between(r, 0.55, 1) : between(r, 0.22, 0.42)) * (k ? 1 : Math.min(1, 0.2 + Math.min(c, 14 - c) * 0.3)))); // (the same from far off: ranks of them, one before another)
  painted(b, 'hoods', (x, y) => {
    for (let k = 3; k >= 0; k--) {
      const at = ((x + k * 7) / 256) * 13;
      const [c, edge] = [Math.min(13, Math.floor(at)), Math.min(1, Math.min(x, 255 - x) / 30)]; // (past the last of them there was no number, and half the picture was black)
      const tops = ranks[k]!;
      const top = (tops[c]! + (tops[c + 1]! - tops[c]!) * (at - c)) * (0.25 + 0.75 * edge);
      if (y > top) continue;
      const w = y / Math.max(top, 1);
      const lee = tops[c + 1]! > tops[c]! ? 0.84 : 1.04; // one side of every point in its own shade
      return [lit(mixed(mixed(mixed(SEA, GLASS, 0.7), HOLLOW, 0.7 + 0.3 * w), mixed(LAIN, CLEAN, ramp(0.8, 1, w)), 0.2 + 0.75 * w), lee * (0.62 + 0.12 * k + 0.14 * w)), 1];
    }
    return [WHITE, 0];
  });
  painted(b, 'basalt', (x, y) => [rockAt(x, y, 61), 1]);
  painted(b, 'rimed', (x, y) => { // the same rock with what has grown down over it from its crown
    const down = 0.5 + 0.46 * clouds(x, y * 0.3, 34, 71) + 0.1 * cloud(x, y, 7, 73);
    const white = ramp(down - 0.02, down + 0.05, y / 256);
    const c = cells(x, y * 1.5, 9, 75, 0.9);
    return [white > 0.5 ? lit(mixed(HOLLOW, CLEAN, 0.3 + 0.8 * (1 - c.near)), 0.96) : rockAt(x, y, 61), 1];
  });
  const fangs = b.pen('fangs'); // broken slates from the side, white down the edge that looks into the wind
  for (const [x, high, lean, wide, k0] of [[92, 150, 22, 17, 0.84], [30, 120, 16, 15, 0.9], [56, 244, 30, 20, 1.05]] as const) {
    fangs.stroke([[x, -4], [x + lean * 0.4, high * 0.5], [x + lean, high]], (t) => (wide * (1 - 0.42 * t) * (t > 0.62 ? 0.84 : 1)) * Math.min(1, (1 - t) * 16 + 0.3), (t, s) => lit(s < -0.5 + 0.2 * cloud(t * 60, 7, 4, 15) ? mixed(HOLLOW, CLEAN, 0.5 + 0.5 * t) : mixed(NIGHT, GREY, 0.24 + (s > 0.3 ? 0 : 0.16) + 0.2 * cloud(t * 50, s * 6 + 9, 3, 5)), k0));
  }
  const splinters = b.pen('splinters');
  for (let k = 0; k < 26; k++) { // few and broad, for a thin one is a single black point in the snow
    const [w, d] = [r() * TURN, 96 * Math.sqrt(r())];
    const at: Point = [128 + Math.sin(w) * d, 128 + Math.cos(w) * d];
    const way = between(r, -0.7, 0.7) + (r() < 0.5 ? 0 : Math.PI);
    const long = between(r, 26, 54) * (1.1 - 0.5 * (d / 112));
    splinters.stroke([at, [at[0] + Math.sin(way) * long, at[1] + Math.cos(way) * long]], pointed(between(r, 13, 24), 0.45, 0.5), (t, s) => lit(mixed(GREY, LAIN, s > 0.1 ? 0.5 : 0.1), 0.8 + 0.3 * t));
  }
  painted(b, 'lichens', (x, y) => { // rosettes that have met: grey, and here and there one of ochre, pale at the rim where it is young
    const c = cells(x + 428 + 7 * cloud(x + 200, y + 200, 9, 3), y + 428 + 7 * cloud(x + 200, y + 200, 9, 5), 40, 81, 0.95);
    const size = 0.34 + 0.3 * ((c.own * 5.1) % 1);
    const lobed = size * (0.92 + 0.08 * Math.abs(Math.sin(c.way * 9 + c.own * 9)) + 0.1 * cloud(x + 200, y + 200, 4, 87));
    const d = c.near / lobed;
    if (d > 1 || Math.hypot(x, y) > 124 || d < 0.16 * ((c.own * 11) % 1)) return null;
    const [dark, pale] = c.own < 0.34 ? [OCHRE, GOLD] : c.own < 0.5 ? [NIGHT, GREY] : [mixed(BASALT, ASHEN, 0.5), mixed(ASHEN, SNOW, 0.4)];
    return [lit(mixed(dark, pale, 0.3 + 0.7 * ramp(0.4, 1, d)), (0.84 + 0.3 * cloud(x + 200, y + 200, 3.4, 89)) * (1 - 0.3 * ramp(0.16, 0.04, Math.abs((d * 3.4) % 1 - 0.5)) * ramp(0.3, 0.6, d))), 1];
  }, [128, 128], 126);
  painted(b, 'film', (x, y) => {
    const c = cells(x + 300 + 6 * cloud(x, y, 8, 3), y + 300 + 6 * cloud(x, y, 8, 5), 34, 91, 0.95);
    const d = c.near / ((0.4 + 0.3 * ((c.own * 5.1) % 1)) * (0.84 + 0.24 * Math.abs(Math.sin(c.way * 6 + c.own * 9))));
    if (d > 1 || Math.abs(x / 64 - 1) > 0.94 - 0.5 * ramp(0.62, 1, y / 256)) return null;
    const [dark, pale] = c.own < 0.42 ? [OCHRE, GOLD] : [mixed(BASALT, ASHEN, 0.5), mixed(ASHEN, SNOW, 0.3)];
    return [lit(mixed(dark, pale, ramp(0.25, 0.95, d)), 0.84 + 0.3 * cloud(x, y, 3.4, 89)), 1];
  });
  painted(b, 'bark', (x, y) => { // what was a trunk: the scars its leaves left, course on course, and the cracks it got when it was already stone
    const [row, col] = [y / 15, x / 21.34];
    const [fx, fy] = [((col + (Math.floor(row) % 2) * 0.5) % 1) - 0.5, (row % 1) - 0.5];
    const scar = ramp(0.5, 0.28, Math.abs(fx) * 0.9 + Math.abs(fy) * 0.9);
    const split = ramp(0.035, 0.01, Math.abs(((x / 128 + 0.16 * cloud(3, y, 30, 5)) * 2) % 1 - 0.5));
    return [lit(mixed(mixed(WOOD, GRAIN, scar), WORN, 0.6 * scar * cloud(x, y, 22, 7)), (0.84 + 0.3 * fy * scar + 0.2 * cloud(x, y, 4, 9)) * (1 - 0.5 * split)), 1];
  });
  const fan = b.pen('fan'); // one leaf of a fan-palm, in stone: pleated from its foot to its rim, and the rim broken off as slate breaks
  for (let k = 0; k <= 22; k++) {
    const s = (((k * 7) % 23) / 22) * 2 - 1;
    const way = s * 1.16;
    const long = 236 * (1 - 0.16 * s * s) * (r() < 0.3 ? between(r, 0.5, 0.74) : between(r, 0.86, 1));
    fan.stroke(bow([128, 6], [128 + Math.sin(way) * long, 6 + Math.cos(way) * long * 0.98], 0, 14), (t) => (1.6 + 12.5 * t) * Math.min(1, (1 - t) * 11), (t, e) => lit(mixed(mixed(WOOD, GRAIN, 0.3 + 0.7 * t), t > 0.82 ? SNOW : WORN, t > 0.82 ? 0.7 * ramp(0.82, 1, t) : 0.5 * t), (e > 0 ? 1.14 : 0.62) * (0.92 + 0.12 * cloud(t * 40, k, 3, 5))));
  }
  const palms = b.pen('palms');
  palms.stroke(bow([122, -4], [134, 150], 0.05, 6), tapered(13, 9), (t, s) => lit(s < -0.4 ? mixed(SHADE, WHITE, 0.6) : mixed(WOOD, WORN, 0.3 + 0.3 * Math.abs(Math.sin(t * 40))), 1.04 - 0.2 * s));
  for (const [way, long] of [[-1.9, 92], [1.8, 96], [-1.05, 112], [1.0, 108], [0.05, 104]] as const) for (let k = 0; k <= 9; k++) {
    const turn = way + ((k / 9) * 2 - 1) * 0.5;
    palms.stroke(bow([134, 148], [134 + Math.sin(turn) * long * between(r, 0.74, 1), 148 + Math.cos(turn) * long * between(r, 0.74, 1)], 0, 9), (t) => (1 + 6 * t) * Math.min(1, (1 - t) * 7), (t, e) => lit(mixed(mixed(WOOD, WORN, 0.2 + 0.4 * t), SNOW, 0.7 * ramp(0.8, 1, t)), e > 0 ? 1.12 : 0.64));
  }
  painted(b, 'dots', (x, y) => { // a mound of trodden snow, "punched over with groups of dots"
    const c = cells(x + 300, y + 300, 52, 95, 0.7);
    const n = 3 + Math.floor(((c.own * 7.7) % 1) * 4); // (three to six to a group, in rings of their own)
    const ring = Math.abs(c.near - 0.24) < 0.085 && Math.cos(c.way * n + c.own * 9) > 0.5;
    const dot = ring || c.near < 0.07 ? 1 : 0;
    return [lit(mixed(mixed(SNOW, WHITE, clouds(x, y, 30, 97)), DEEP, 0.72 * dot), 0.94 + 0.12 * cloud(x, y, 5, 99)), 1];
  });
  const coat = b.pen('coat'); // rime that has covered a face: feathers over feathers, all out and up
  for (let k = 0; k < 44; k++) {
    const y = -30 + 262 * (1 - k / 44);
    const s = (((k * 5) % 11) / 10) * 2 - 1;
    vaneOn(coat, r, [64 + s * 26, y], [64 + s * 50 + between(r, -6, 6), Math.min(252, y + between(r, 46, 78))], between(r, 14, 20), 0.66 + 0.42 * (k / 44), -s * 0.1);
  }
  b.mottle(0.06);
}

const STILL: Make = { flex: 0, flutter: 0 };
type Level_ = 0 | 1 | 2;

/** A block of something: its crown and its four sides, square or not. `X`, `Y`, `Z`: its own right, up and ahead. */
function block(b: Sprout, at: V3, X: V3, Y: V3, Z: V3, half: readonly [number, number, number], of: { crown: string; side: string; k?: number; u?: number }, sides: readonly number[] = [0, 1, 2, 3]): void {
  const k = of.k ?? 1;
  const [hx, hy, hz] = half;
  const from = of.u ?? 0;
  const top = plus(at, Y, hy * 2);
  b.strip([plus(top, Z, -hz), plus(top, Z, hz)], () => hx, X, of.crown, { ...STILL, normal: unit(plus(Y, UP, 0.3)), light: [1.04 * k, 1.04 * k], u: [from, from + 0.5], v: [0.1, 0.1 + 0.5 * (hz / hx)] });
  for (const s of sides) {
    const along = s < 2;
    const sign = s % 2 ? -1 : 1;
    const [N, S, off, wide] = along ? [X, Z, hx, hz] : [Z, X, hz, hx];
    const foot = plus(at, N, sign * off);
    b.strip([foot, plus(foot, Y, hy * 2)], () => wide, S, of.side, { ...STILL, normal: unit(plus(plus(v(0, 0, 0), N, sign), UP, 0.35)), light: [0.72 * k, 0.98 * k], u: [from * 0.5 + 0.12 * s, from * 0.5 + 0.12 * s + 0.4] });
  }
}

/**
 * A ridge the wind has cut: low and broad, in steps, for it goes through the old snow fall by fall; its nose up the wind, steep and hollowed; one flank long, the other short and in its own shade; its
 * outline eaten by the wind, its feet and its tail run out to nothing. (2027-01-02: it was smooth, round and pointed, a log or a cone laid on the snow.)
 */
function ridge(b: Sprout, r: Rng, level: Level_, at: V3, high: number, long: number, wide: number, k = 1): void {
  const [nu, nv] = [[10, 14], [5, 7], [4, 4]][level] as [number, number];
  const own = r() * 9;
  const sway = between(r, -0.3, 0.3);
  const crest = 0.64;
  const falls = between(r, 2.2, 3.6); // (how many falls of snow it goes through)
  const up = (w: number): number => high * ramp(-0.02, 0.07, w) * (1 - w) ** 0.62 * (1 + 0.14 * Math.sin(w * 11 + own) + 0.08 * Math.sin(w * 23 + own * 3));
  const eaten = (w: number, side: number): number => 1 + 0.2 * Math.sin(w * 14 + own + side * 2.1) + 0.13 * Math.sin(w * 31 + own * 2 + side * 4);
  skinned(b, SHEET, nu, nv, (u, w) => {
    const c = u < crest ? u / crest : 1 - (u - crest) / (1 - crest); // (0 at a foot, 1 on the crest)
    const slope = u < crest ? c ** 1.7 : c ** 1.15;
    const fall = slope * falls + 0.3 * Math.sin(w * 7 + own);
    const cut = (Math.floor(fall) + ramp(0.5, 0.95, fall - Math.floor(fall)) - 0.3 * Math.sin(w * 7 + own)) / falls;
    const e = level === 2 ? slope : Math.max(0, mix(slope, cut, 0.62 * ramp(0.02, 0.2, c)));
    const half = wide * (0.3 + 0.82 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * w)) ** 0.7) * eaten(w, u < crest ? 0 : 1);
    const x = (crest - u) * 2 * half + sway * w * w * long * 0.3;
    const over = (1 - w) ** 9 * c * high * 0.7;
    return plus(at, v(x, -0.05 + up(w) * e, -0.14 * long + w * long - over));
  }, { cell: 'drifted', flex: 0, up: 0.4, light: (u, w) => k * (u > crest + 0.01 ? 0.8 + 0.16 * w : 0.92 + 0.14 * (u / crest) ** 2 * (1 - 0.6 * w)) });
}

const mix = (a: number, c: number, t: number): number => a + (c - a) * t;

/** Sastrugi: the one thing the plateau is covered with: several ridges of it in one, side by side and one into the other. */
const sastruga: Form = {
  variants: [8, 4, 3], bows: true, uneven: 0.05,
  make(b, level, r) {
    if (level === 2) {
      ridge(b, r, 2, v(0, 0, 0), 0.95, 9, 2.6, 0.98);
      ridge(b, r, 2, v(4.4, 0, 2.2), 0.8, 8, 2.4, 0.96);
      ridge(b, r, 2, v(-4.2, 0, -1.8), 0.74, 8, 2.4, 0.96);
      return;
    }
    ridge(b, r, level, v(0, 0, 0), 1, between(r, 7.5, 11.5), between(r, 1.7, 2.3));
    const side = r() < 0.5 ? -1 : 1;
    ridge(b, r, level ? 2 : 1, v(between(r, 1.7, 2.6) * side, 0, between(r, 1, 3)), between(r, 0.5, 0.78), between(r, 5, 8), between(r, 1, 1.5), 0.98);
    if (level === 0) ridge(b, r, 1, v(between(r, 1.4, 2.4) * -side, 0, between(r, -1.6, 2)), between(r, 0.3, 0.55), between(r, 3.5, 6), between(r, 0.8, 1.2), 0.98);
  },
};

/** Flowers of frost, as grow in a still night on ice that is new: each of them five feathers. */
const frostflower: Form = {
  variants: [6, 4, 3], uneven: 0.05,
  make(b, level, r) {
    if (level > 0) {
      b.face(v(0, 0.5, 0), UP, level === 1 ? 3.6 : 8, 'stars', { ...STILL, light: [1.04, 1.04] }, r() * 6);
      return;
    }
    for (let k = 0; k < 5; k++) {
      const turn = k * 2.399 + r();
      const at = plus(v(0, between(r, 0.2, 0.5), 0), bearing(turn), k ? between(r, 1.1, 2.4) : 0);
      const big = between(r, 0.8, 1.5) * (k ? 1 : 1.25);
      if (k < 2) b.bloom(at, unit(v((r() - 0.5) * 0.5, 1, (r() - 0.5) * 0.5)), 5, big * 1.1, big * 0.27, 1.08, 'vane', 1, { ...STILL, light: [0.8, 1.16] }, r() * 6);
      else b.face(at, unit(v((r() - 0.5) * 0.8, 1, (r() - 0.5) * 0.8)), big, 'star', { ...STILL, light: [1.08, 1.08] }, r() * 6);
    }
  },
};

/**
 * Hoar: flat crystals that stand out of the snow as the leaves of a small plant do, broad, toothed, the inner ones upright and the outer ones lying over toward the snow: seen from above it is a white
 * rosette with no stalk to it. (2027-01-02: it was a fan of needles on crossed cards, and from a man's height every tuft was three dead twigs, a starfish.)
 */
const hoar: Form = {
  variants: [8, 4, 3], bows: true, uneven: 0.06,
  make(b, level, r) {
    if (level === 2) {
      for (let k = 0; k < 2; k++) {
        const turn = k * 1.57 + r() * 0.6;
        b.card(plus(v(0, -0.05, 0), bearing(turn * 2), 0.3), turn, between(r, 0.74, 1.04), -between(r, 0.05, 0.3), 2.9 * between(r, 0.86, 1.14), 'hoarfrost', 1, { ...STILL, light: [0.9, 1.02] }, (r() - 0.5) * 0.4);
      }
      return;
    }
    const heads = level ? 1 : 1 + Math.floor(r() * 2.6); // one rosette, or two or three grown into each other
    for (let h = 0; h < heads; h++) {
      const at = h ? plus(v(0, -0.04, 0), bearing(r() * TURN), between(r, 0.8, 1.15)) : v(0, -0.04, 0);
      const big = h ? between(r, 0.5, 0.8) : 1;
      const n = level ? 5 : Math.round(6 + 4 * big);
      const own = r() * TURN;
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1); // (0 the innermost)
        const turn = own + k * 2.399 + (r() - 0.5) * 0.5;
        const out = bearing(turn);
        const open = 0.16 + 1.12 * t ** 0.8 + (r() - 0.5) * 0.2; // how far it leans out of the upright
        const long = big * between(r, 0.72, 1.06) * (0.9 + 0.3 * t);
        const foot = plus(at, out, big * (0.03 + 0.16 * t));
        const way = plus(v(0, Math.cos(open), 0), out, Math.sin(open));
        const line = [foot, plus(foot, way, long * 0.55), plus(plus(foot, way, long), UP, -0.1 * long * t)];
        b.vee(line, () => big * (level ? 0.52 : 0.4) * (0.8 + 0.34 * t), bearing(turn + Math.PI / 2), 'blade', 0.3, { ...STILL, light: [0.6 + 0.16 * t, (k % 2 ? 1.26 : 1.02) - 0.06 * t] });
      }
    }
  },
};

/**
 * Rime: what a wind full of cloud builds on a stone, always toward itself: a fan of long flat blades out of the stone's windward side, the highest behind; the stone is bare where the wind does not come,
 * and has a tail of snow behind it there. (2027-01-02: thin barbed sticks were dead twigs at any distance, and broad toothed feathers were popcorn: at a few points' breadth only a smooth edge is an edge.)
 */
const feathers: Form = {
  variants: [6, 4, 3], bows: true, uneven: 0.05,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.5, 2.1]) b.card(plus(v(0, -0.04, 0), DOWNWIND, 0.1), turn, 1, -0.24, 0.86, 'vanes', 1, { ...STILL, light: [0.78, 1.06] });
      return;
    }
    // the stone: a broken piece of a bed, five flat sides and a flat head that slants, half sunk in the snow. (It was round and ran up to a point: a field of black cones, seen from behind.)
    const [half, high, lean, own] = [between(r, 0.26, 0.4), between(r, 0.2, 0.4), between(r, -0.04, 0.12), r() * 9];
    const ways = [0, 1, 2, 3, 4].map((c) => (c + between(r, -0.28, 0.28)) * (TURN / 5) + own);
    const outs = ways.map(() => half * between(r, 0.78, 1.24));
    const slant = [between(r, -0.36, 0.36), between(r, -0.1, 0.4)] as const; // (its head falls off to one side and down the wind)
    const side = (a: number): readonly [number, number] => { // how far out its flat side is there, as a straight line between two of its corners
      for (let c = 0; c < 5; c++) {
        const [from, to] = [ways[c]!, c === 4 ? ways[0]! + TURN : ways[c + 1]!];
        const at = from + ((((a - from) % TURN) + TURN) % TURN);
        if (at > to) continue;
        const [p, q] = [outs[c]!, outs[(c + 1) % 5]!];
        return [(p * q * Math.sin(to - from)) / (p * Math.sin(at - from) + q * Math.sin(to - at)), c];
      }
      return [half, 0];
    };
    const on = (a: number, t: number, past: number): V3 => {
      const out = side(a)[0] * (1 - 0.2 * t) * past;
      const [x, z] = [Math.sin(a) * out, Math.cos(a) * out];
      return v(x, -0.08 + (high + 0.08) * t * (1 - slant[0] * (x / half) * t - slant[1] * (z / half) * t), z + lean * t);
    };
    skinned(b, SHEET, level ? 5 : 10, 3, (u, w) => on(-u * TURN, Math.min(1, w * 1.5), w >= 1 ? 0 : 1), { cell: 'basalt', flex: 0, up: 0.1, map: (u, w) => [u * 0.9, w * 0.6], light: (u, w) => (0.9 + 0.8 * w) * (0.84 + 0.3 * hash(side(-u * TURN)[1] + 5, Math.floor(own * 7))) });
    skinned(b, SHEET, level ? 3 : 6, level ? 2 : 3, (u, w) => on(Math.PI + (u - 0.5) * 3.5, 0.02 + 0.97 * w, 1.1 - 0.12 * w), { cell: 'coat', flex: 0, up: 0.7, map: (u, w) => [u, 0.04 + 0.9 * w], light: (_, w) => 0.84 + 0.24 * w });
    ridge(b, r, level ? 2 : 1, v(0, 0, 0.1), between(r, 0.14, 0.2), between(r, 1.3, 1.9), 0.62, 1.04);
    const n = level ? 8 : 19;
    for (let k = 0; k < n; k++) { // a fan of long blades, those behind the highest
      const side = (((k * 5) % n) / (n - 1)) * 2 - 1;
      const back = k / n;
      const way = unit(plus(plus(v(0, 0.5 + 0.8 * back, 0), DOWNWIND, -0.95 + 0.5 * back), ACROSS, side * 0.8 + (r() - 0.5) * 0.16));
      const long = between(r, 0.6, 0.94) * (0.76 + 0.3 * back) * (level ? 1.05 : 1);
      const foot = plus(plus(v(0, high * (0.1 + 0.7 * back), 0), DOWNWIND, -half * (0.7 - 0.9 * back)), ACROSS, side * half * 0.8);
      const line = [foot, plus(foot, way, long * 0.5), plus(plus(foot, way, long), UP, 0.06 * long)];
      b.vee(line, () => (level ? 0.23 : 0.14) * (0.8 + 0.4 * (1 - Math.abs(side))), unit(cross(way, UP)), 'blade', 0.32, { ...STILL, light: [0.56 + 0.1 * back, (k % 2 ? 1.02 : 1.2) + 0.06 * back] });
    }
  },
};

/** Plates of ice that were pushed up against each other and have frozen so. */
const slab: Form = {
  variants: [6, 4, 3], stiff: true, bows: true, casts: true, uneven: 0.04,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.1, 0), turn, 1, 0.1, 1.5, 'rafted', 1, { ...STILL, light: [0.72, 1.05] });
      return;
    }
    const n = level ? 2 : 4;
    for (let k = 0; k < n; k++) {
      const tilt = between(r, 0.35, 1.05) * (k === 3 ? 0.3 : 1);
      const yaw = (r() - 0.5) * 0.9 + (k === 2 ? 2.6 : 0);
      const ahead = bearing(yaw);
      const X = unit(cross(UP, ahead));
      const Z = unit(plus(v(0, Math.sin(tilt), 0), ahead, Math.cos(tilt)));
      const Y = unit(cross(Z, X));
      const long = k ? between(r, 0.4, 0.66) : 0.72;
      const at = plus(plus(v(0, -0.12 + Math.sin(tilt) * long * 0.9, 0), ACROSS, k ? between(r, 0.5, 1.1) * (k % 2 ? 1 : -1) : 0), DOWNWIND, (k - 1) * 0.3);
      block(b, at, X, Y, Z, [between(r, 0.34, 0.6), between(r, 0.05, 0.09), long], { crown: 'ice', side: 'edge', u: r() * 0.5, k: between(r, 0.88, 1.06) });
    }
  },
};

/** "Regular sections of cubes clinging to highest peaks": no frost split these, and no two of them stand askew to each other. */
const cubes: Form = {
  variants: [6, 4, 3], stiff: true, bows: true, casts: true, uneven: 0.04,
  make(b, level, r) {
    const n = [5, 3, 2][level]!;
    const unitOf = level === 2 ? 0.6 : 0.5;
    const place = [[0, 0, 1], [1.02, 0.1, 0.66], [-0.2, 1.04, 0.56], [0.94, 0.9, 0.34], [-0.9, -0.12, 0.42]] as const;
    for (let k = 0; k < n; k++) {
      const [x, z, size] = place[k]!;
      const h = unitOf * size * (k ? between(r, 0.86, 1.1) : 1);
      const at = v(x * (r() < 0.5 && k > 2 ? -1 : 1), k ? -h * between(r, 0.1, 0.7) : -0.04, z);
      block(b, at, ACROSS, UP, DOWNWIND, [h, h, h], { crown: 'snow', side: k % 2 ? 'basalt' : 'rimed', u: (k * 0.17) % 0.5 });
      if (level === 0 && k < 2) turned(b, SHEET, plus(at, UP, h * 2), [[h * 1.25, -0.01], [h * 0.9, h * 0.16], [0, h * 0.22]], 8, { cell: 'snow', disc: true, flex: 0, wave: (a) => 1 - 0.14 * Math.abs(Math.sin(a * TURN * 2)), light: () => 1.06 }); // (snow on it, blown round at the corners)
    }
  },
};

/**
 * Old snow on a height, where the sun of one long day has cut it into blades: walls of it a hand thick, one behind another, each going up in points with low places between, hollowed on both faces
 * as if by a spoon, and all bowed one way. (2027-01-02: they were fat horns, each by itself. Snow that the sun cuts does not stand so: it stands in ranks, thin enough to see the light in.)
 */
const hood: Form = {
  variants: [6, 4, 3], stiff: true, bows: true, casts: true, uneven: 0.04,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.57]) b.card(v(0, -0.05, 0), 1.57 + turn, 1.3, 0.06, 0.98, 'hoods', 1, { ...STILL, light: [0.7, 1.05] });
      return;
    }
    const [walls, side] = [level ? 2 : 4, level ? 6 : 10]; // (columns to a face: every other one goes up into a point)
    for (let k = 0; k < walls; k++) {
      const high = k ? between(r, 0.42, 0.86) : 1;
      const at = v(k ? (r() - 0.5) * 0.5 : 0, 0, k ? (k % 2 ? 1 : -1) * (0.17 + 0.15 * k * between(r, 0.8, 1.1)) : 0);
      const [half, thick, own] = [between(r, 0.42, 0.66), between(r, 0.1, 0.14), r() * 9];
      const tallest = 1 + 2 * Math.floor(r() * (side / 2));
      const tops = Array.from({ length: side + 1 }, (_, c) => (c === 0 || c === side ? 0.05 : c === tallest ? 1 : c % 2 ? between(r, 0.42, 0.9) : between(r, 0.16, 0.4)) * high);
      const shifts = tops.map((_, c) => (c === 0 || c === side ? 0 : (r() - 0.5) * 0.9 / side)); // no two points the same way apart
      skinned(b, SHEET, side * (level ? 2 : 4), level ? 3 : 5, (u, w) => {
        const along = u < 0.5 ? 1 - u * 2 : u * 2 - 1; // (down one face and back up the other)
        const c = Math.min(side - 1, Math.floor(along * side));
        const t = along * side - c;
        const mix = (a: readonly number[]): number => a[c]! + (a[c + 1]! - a[c]!) * t;
        const up = tops[c + 1]! > tops[c]! ? t ** 1.7 : 1 - (1 - t) ** 1.7; // (its sides hollow, so that a point is a point)
        const [top, x] = [tops[c]! + (tops[c + 1]! - tops[c]!) * up, along * 2 - 1 + 2 * mix(shifts)];
        const y = top * w;
        const hollow = ((1 - w) ** 1.7 + 0.03) * (0.8 + 0.2 * Math.sin(y * 13 + own + x * 4)) * Math.sqrt(Math.max(0, 1 - (along * 2 - 1) ** 6)); // thin at the crest, and cupped
        return plus(at, v(x * half * (1 - 0.1 * w), -0.06 + y, (u < 0.5 ? 1 : -1) * thick * hollow + 0.34 * high * (y / high) ** 2));
      }, { cell: 'hood', flex: 0, up: 0.3, map: (u, w) => [u, w], light: (_, w) => 0.66 + 0.48 * w });
    }
  },
};

/** A piece the frost has split out of a bed of rock: flat faces that meet in edges, its two broad ones a good deal broader than the rest, notched where a smaller piece has gone, and its head broken off aslant. */
function splinter(b: Sprout, r: Rng, level: Level_, at: V3, high: number, lean: number): void {
  const [half, flat] = [between(r, 0.15, 0.21) * (0.45 + 0.55 * high), between(r, 0.42, 0.62)];
  const turn = between(r, -0.5, 0.5) + (r() < 0.5 ? 0 : 1.2);
  const ways = [-0.14, 0.62, 2.5, 3.4, 4.9].map((w) => w + (r() - 0.5) * 0.3); // (its corners, round it)
  const slant = between(r, 0.1, 0.34) * (r() < 0.5 ? -1 : 1);
  const notch = { side: Math.floor(r() * 5), from: between(r, 0.5, 0.74) };
  const corner = (c: number, w: number): V3 => {
    const k = c % 5;
    const a = ways[k]!;
    const gone = k === notch.side && w > notch.from ? 0.4 : 1;
    const out = half * (1 - 0.56 * w ** 1.5) * gone * (1 + 0.1 * Math.sin(k * 4.1 + w * 5));
    const [x, z] = [Math.cos(a) * out, Math.sin(a) * out * flat];
    const own = high * w * (1 + (w > 0.9 ? slant * (x / half) * 2 : 0));
    return plus(at, v(x * Math.cos(turn) - z * Math.sin(turn), -0.06 + own, x * Math.sin(turn) + z * Math.cos(turn) + lean * high * w ** 1.3));
  };
  const steps = level ? [0, 1] : [0, 0.34, notch.from, notch.from + 0.02, 1];
  for (let c = 0; c < 5; c++) {
    const [u0, tone] = [r() * 0.5, between(r, 0.8, 1.16)];
    skinned(b, SHEET, 1, steps.length - 1, (u, w) => {
      const f = w * (steps.length - 1);
      const i = Math.min(steps.length - 2, Math.floor(f));
      const t = steps[i]! + (steps[i + 1]! - steps[i]!) * (f - i);
      const [p, q] = [corner(c + 1, t), corner(c, t)];
      return plus(p, plus(q, p, -1), u);
    }, { cell: 'basalt', flex: 0, up: 0.2, map: (u, w) => [u0 + u * 0.36, w * 0.9], light: (_, w) => tone * (0.72 + 0.44 * w) });
  }
  const head = [0, 1, 2, 3, 4].map((c) => corner(c, 1));
  const mid = head.reduce((sum, p) => plus(sum, p, 0.2), v(0, 0, 0));
  skinned(b, SHEET, 5, 1, (u, w) => plus(mid, plus(head[4 - (Math.round(u * 5) + 4) % 5]!, mid, -1), (1 - w) * 1.05), { cell: 'snow', flex: 0, up: 1.5, map: (u, w) => [0.3 + 0.2 * u, 0.3 + 0.3 * w], light: () => 1.02 });
  const edge = (w: number): V3 => plus(at, v(0, high * w * 0.99 - 0.05, lean * high * w ** 1.3 - half * (1 - 0.56 * w) * (0.5 + 0.5 * flat))); // (the edge that looks into the wind, and the rime up it: a crust, and out of that the scales)
  b.strip([0, 0.36, 0.7, 1].map(edge), (w) => half * (1 - 0.5 * w) * 0.9, unit(v(1, 0, 0.25 * Math.sin(turn))), 'coat', { ...STILL, normal: unit(v(0, 0.7, -1)), light: [0.84, 1.06], v: [0.04, 0.04 + 0.9 * Math.min(1, high)] });
  const plume = level ? 5 : Math.round(6 + 15 * high);
  for (let q = 0; q < plume; q++) {
    const w = (q + 0.3 + 0.4 * r()) / plume;
    const s = (q % 3) - 1 + (r() - 0.5) * 0.5;
    const foot = plus(plus(edge(w), DOWNWIND, 0.05 + 0.03 * Math.abs(s)), ACROSS, s * half * 0.55 * (1 - 0.5 * w));
    const way = unit(v(s * 0.5, 0.5 + 0.6 * w, -1));
    const long = between(r, 0.11, 0.19) * (0.6 + 0.5 * high) * (0.7 + 0.6 * w);
    b.vee([foot, plus(foot, way, long * 0.5), plus(plus(foot, way, long), UP, 0.1 * long)], () => (level ? 0.15 : 0.1) * (0.6 + 0.6 * high), unit(cross(way, UP)), 'vane', 0.34, { ...STILL, light: [0.8, 1.08] });
  }
}

/** Splinters of the black rock that the frost has set on end, two or three out of one bed and so all leaning one way, with the wind's white down one side of them. */
const fang: Form = {
  variants: [6, 4, 3], stiff: true, bows: true, casts: true, uneven: 0.05,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.57]) b.card(v(0, -0.04, 0), 1.57 + turn, 1, 0.05, 0.42, 'fangs', 1, { ...STILL, light: [0.8, 1.05] });
      return;
    }
    const lean = between(r, 0.1, 0.34);
    const n = level ? 2 : 4;
    for (let k = 0; k < n; k++) {
      const high = k ? between(r, [0, 0.52, 0.24, 0.14][k]!, [0, 0.78, 0.46, 0.24][k]!) : 1;
      const at = k ? plus(v(0, 0, 0), bearing(k * 2.3 + r()), between(r, 0.15, 0.3)) : v(0, 0, 0);
      splinter(b, r, level, at, high, lean * between(r, 0.8, 1.2));
    }
  },
};

/** What frost has broken off the black rock, lying all one way; two or three of the pieces stand. */
const splinters: Form = {
  variants: [5, 4, 3], bows: true, uneven: 0.06,
  make(b, level, r) {
    b.face(v(0, 0.2, 0), UP, [4, 6, 12][level]!, 'splinters', { ...STILL, light: [0.94, 0.94] }, (r() - 0.5) * 0.5);
    if (level === 0) for (let k = 0; k < 4; k++) {
      const at = plus(v(0, -0.1, 0), bearing(k * 1.9 + r()), between(r, 0.6, 2.6));
      const tip = plus(plus(at, UP, between(r, 0.7, 1.3)), DOWNWIND, between(r, 0.4, 1.2));
      b.strip([at, tip], (t) => 0.34 * (1 - 0.7 * t), bearing(r() * 3), 'basalt', { ...STILL, light: [0.8, 1.3], u: [0.1, 0.4], v: [0, 0.3] });
    }
  },
};

const lichen: Form = {
  variants: [6, 4, 3], uneven: 0.06,
  make(b, level, r) {
    if (level === 0) for (let k = 0; k < 2; k++) {
      const big = between(r, 1.5, 2.4);
      turned(b, SHEET, plus(v(0, -0.2, 0), bearing(r() * 6), k * 2.6), [[big * 1.2, 0], [big * 0.9, 0.9], [0, 1.1]], 6, { cell: 'lichens', disc: true, flex: 0, wave: (a) => 1 + 0.14 * Math.sin(a * TURN * 2 + k), light: (_, t) => 0.8 + 0.3 * t });
    }
    b.face(v(0, 0.3, 0), UP, [4, 6, 12][level]!, 'lichens', { ...STILL, light: [0.98, 0.98] }, r() * 6);
  },
};

/** New ice, black: in the hollows, where no wind comes, and under it nothing one can make out. */
const glaze: Form = {
  variants: [5, 4, 3], uneven: 0.02,
  make(b, level, r) {
    b.face(v(0, 0.5, 0), UP, [13, 20, 38][level]!, 'glaze', { ...STILL, light: [1, 1] }, r() * 6);
  },
};

/** A fan-palm of the Tertiary, where it stood. It has been stone for longer than there have been eyes like ours to see it, and it still has leaves. */
const stonepalm: Form = {
  variants: [6, 4, 3], stiff: true, bows: true, casts: true, uneven: 0.05,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.77]) b.card(v(0, -0.04, 0), turn, 1, 0.05, 0.5, 'palms', 1, { ...STILL, light: [0.74, 1.05] });
      return;
    }
    const crown = r() < 0.74;
    const post = crown ? between(r, 0.56, 0.68) : between(r, 0.7, 0.96);
    const lean = plus(v(0, 0, between(r, 0.02, 0.12)), ACROSS, (r() - 0.5) * 0.1);
    const on = (t: number): V3 => plus(v(0, t * post, 0), lean, t * t);
    b.tube([on(-0.06), on(0.3), on(0.7), on(1)], (t) => 0.075 - 0.02 * t + 0.03 * (1 - t) ** 5, level ? 5 : 8, 'bark', { ...STILL, light: [0.72, 1.06], v: [0, 0.94] });
    if (!crown) turned(b, SHEET, on(0.99), [[0.058, 0], [0.03, between(r, 0.02, 0.07)], [0, 0.02]], 5, { cell: 'bark', flex: 0, light: () => 1.1 });
    const n = crown ? (level ? 4 : 7) : 0;
    for (let k = 0; k < n; k++) { // the leaves that are left, each on its stalk, none of them whole
      const yaw = (k / n) * TURN + (r() - 0.5) * 0.5;
      const rise = k % 2 ? between(r, 0.5, 1.0) : between(r, -0.15, 0.4);
      const way = unit(plus(bearing(yaw), UP, rise));
      const stalk = between(r, 0.09, 0.14);
      const big = between(r, 0.24, 0.33);
      const foot = plus(on(0.98), way, stalk);
      b.strip([on(0.97), foot], () => 0.011, unit(cross(way, UP)), 'bark', { ...STILL, u: [0, 0.2], v: [0, 0.3], light: [0.8, 1] });
      const side = unit(plus(unit(cross(way, UP)), UP, (r() - 0.5) * 0.5));
      b.vee([foot, plus(foot, way, big * 0.55), plus(plus(foot, way, big), UP, -0.05)], () => big * 0.86, side, 'fan', 0.24, { ...STILL, light: [0.8, 1.14] });
    }
    for (let q = 0; q < (level ? 2 : 7); q++) { // rime up its windward side
      const t = between(r, 0.1, 0.96);
      const from = plus(on(t), v((r() - 0.5) * 0.08, 0, -0.05));
      const way = unit(v((r() - 0.5) * 0.6, between(r, 0.1, 0.5), -1));
      b.strip([from, plus(from, way, between(r, 0.08, 0.16))], () => (level ? 0.07 : 0.045), unit(cross(way, UP)), 'vane', { ...STILL, light: [0.86, 1.1] });
    }
  },
};

/** "Their vertically inhumed dead with five-pointed inscribed mounds." */
const starmound: Form = {
  variants: [3, 2, 1], stiff: true, uneven: 0.02,
  make(b, level, r) {
    const wide = between(r, 3.1, 3.6);
    const turn = r();
    const five = (a: number): number => Math.abs((((a + turn) * 5) % 1) * 2 - 1); // (1 on a ridge, 0 between two)
    const rings = level === 2 ? [[wide, -0.06], [wide * 0.3, 0.96], [0, 1]] as const : [[wide, -0.06], [wide * 0.86, 0.3], [wide * 0.5, 0.74], [wide * 0.2, 0.97], [0, 1]] as const;
    turned(b, SHEET, v(0, 0, 0), rings, [30, 20, 10][level]!, { cell: 'dots', disc: true, flex: 0, up: 0.2, wave: (a) => 0.46 + 0.54 * five(a) ** 1.5, light: (u) => 0.8 + 0.3 * five(u) });
  },
};

/** What climbs here: rime, up whatever stands, feather over feather. */
const rimecoat: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'coat', half: [0.3, 0.2], sprays: 3, out: 0.2, part: { u: [0.1, 0.9], v: [0.66, 0.98] } }),
};
/** And on the side the wind does not come to, the last thing that lives. */
const lichencoat: Form = {
  variants: [1, 1, 1],
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell: 'film', half: [0.34, 0.24], sprays: 0, out: 0.02, part: { u: [0, 1], v: [0, 0.2] } }),
};

export const MOUNTAINS_FORMS: Family = {
  region: 'mountains',
  sheet: SHEET,
  paint,
  tones: [[0.95, 0.98, 1.05], [1.03, 1.02, 0.99]],
  forms: { sastruga, frostflower, hoar, feathers, slab, cubes, hood, fang, splinters, lichen, glaze, stonepalm, starmound, rimecoat, lichencoat },
};
