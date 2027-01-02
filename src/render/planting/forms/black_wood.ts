/**
 * What grows in the Black Wood (2027-01-02; docs/FLORA.md, "the Black Wood's planting plan"): the wood of "the Black Goat of the Woods with a Thousand Young", and it is a body. Three strokes: the hair (the pelt
 * its ground wears, the manes on its trunks, the beards from its boughs), the horn (ringed horns, hooked briers, roots that stand as ribs), and the teat (bags that hang, clutches that swell, lids that are
 * shut). Black-brown, wine and horn, a little dull flesh. All of it lies and leans toward her grove. Each one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { cells, cloud, clouds, painted, ramp } from '../grain';
import { bearing, cross, plus, rolled, unit, v, type Make, type Sprout } from '../sprout';
import { skinned, turned } from '../turned';
import { among, between, by, dome, shunned, UP, type Tones } from './handful';

const NIGHT = hex('#0c0706');
const PELT: Tones = [hex('#1b110e'), hex('#442b21'), hex('#82604a')];
const GREY: Tones = [hex('#2c221e'), hex('#6b584c'), hex('#b09a87')];
const RUSSET: Tones = [hex('#26120c'), hex('#5f301d'), hex('#a0603c')];
const WINE: Tones = [hex('#1e0d0d'), hex('#45201d'), hex('#7c453b')];
const BRACK: Tones = [hex('#2a150e'), hex('#603624'), hex('#a77349')];
const HUSK: Tones = [hex('#463529'), hex('#84684e'), hex('#bd9f80')];
const [BOG, HORN, PALE, IVORY] = [hex('#2b1c16'), hex('#6d5240'), hex('#b4977a'), hex('#dac5a5')];
const [LIVER, FLESH, FAWN] = [hex('#55261f'), hex('#935a47'), hex('#c69a7f')];
const [CORD, SINEW, TENDON] = [hex('#381612'), hex('#78402f'), hex('#b98a6b')];
const AMBER = hex('#dd9c3c');

const TURN = Math.PI * 2;
const along = (of: Tones, t: number): RGB => (t < 0.5 ? mixed(of[0], of[1], Math.max(0, t) * 2) : mixed(of[1], of[2], Math.min(1, t) * 2 - 1));

const SIZES = {
  pelt: [512, 512], leaves: [512, 512],
  lockA: [256, 512], lockB: [256, 512], mane: [256, 512], beard: [256, 512], frond: [256, 512],
  rib: [64, 512], root: [128, 512], horn: [64, 512], rope: [64, 512], cane: [128, 512],
  ribsfar: [512, 256], ferns: [512, 256], brakes: [512, 256], herd: [512, 256],
  bag: [256, 256], clutch: [256, 256], shut: [256, 256], ajar: [256, 256], twigs: [256, 256], spray: [256, 256], lidsfar: [256, 256], bagsfar: [256, 256],
  leaf: [128, 128], leafB: [128, 128],
} as const;
const SHEET = layOut(SIZES);

/** A lock of hair: a dozen of them that leave their skin apart and lie together at the end; its own shade under it. */
function lock(p: Pen, r: Rng, line: readonly Point[], half: number, of: Tones, k: number, hairs = 9): void {
  const last = line.length - 1;
  const aside = (i: number, off: number): Point => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(last, i + 1)]!];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [line[i]![0] - ((b[1] - a[1]) / d) * off, line[i]![1] + ((b[0] - a[0]) / d) * off];
  };
  p.stroke(line.map(([x, y]): Point => [x + 2, y - 2.5]), (t) => half * Math.min(1, 0.3 + t * 5) * (1.1 - t) + 0.6, () => lit(NIGHT, k), 0.8);
  for (let n = 0; n < hairs; n++) {
    const s = (((n * 5) % hairs) / (hairs - 1)) * 2 - 1;
    const [start, end, own, wide] = [Math.floor(r() * 1.8), last - Math.floor(r() * 2.4), r(), between(r, 1, 2)];
    p.stroke(line.slice(start, Math.max(start + 3, end + 1)).map((_, i): Point => aside(i + start, s * half * (1 - 0.88 * ((i + start) / last) ** 1.3) + (r() - 0.5) * 0.8)), tapered(wide, 0.6), (t) => lit(along(of, 0.16 + 0.8 * t + 0.34 * (own - 0.5)), k * (0.7 + 0.5 * own) * (1 - 0.2 * s)));
  }
}

const coat = (r: Rng): Tones => {
  const x = r();
  return x < 0.62 ? PELT : x < 0.84 ? RUSSET : GREY;
};

/** A line that lies as hair does on a flank: all one way, in a slow swell. */
const flank = (x: number, y: number, long: number, own: number, n = 9): Point[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n;
  const at = y + long * t;
  return [x + 20 * Math.sin(at * 0.0123 + 1) + 9 * Math.sin(at * 0.031 + own) * t + 24 * t * Math.sin(x * 0.024 + 2), at] as Point;
});

/** A leaf that fell long ago and did not rot: a hand with its fingers drawn in, one half in its own shade. */
function deadLeaf(p: Pen, r: Rng, at: Point, turn: number, long: number, of: Tones, k: number, shade = true): void {
  const [curl, lobes, own] = [between(r, -0.6, 0.6), r() < 0.6 ? 1 : 3, r()];
  const layers: readonly (readonly [number, boolean])[] = shade ? [[2.6, true], [0, false]] : [[0, false]];
  for (const [off, dark] of layers) {
    const foot: Point = [at[0] + off, at[1] - off];
    p.stroke(bow([foot[0] - Math.sin(turn) * long * 0.5, foot[1] - Math.cos(turn) * long * 0.5], foot, curl * 0.5, 5), () => 1.1, () => (dark ? lit(NIGHT, k) : lit(of[1], 0.8 * k)));
    for (let n = 0; n < lobes; n++) {
      const s = lobes === 1 ? 0 : (n / (lobes - 1)) * 2 - 1;
      const reach = long * (1 - 0.34 * Math.abs(s)) * (0.9 + 0.2 * ((own * 7.3 + n * 0.37) % 1));
      p.petal(foot, turn + s * 0.62, reach, reach * (lobes === 1 ? 0.15 + 0.16 * own : 0.19), (t, q) => (dark ? lit(NIGHT, k) : lit(along(of, 0.25 + 0.6 * t + 0.2 * own), k * (Math.abs(q) < 0.13 ? 1.18 : q * (s || 1) > 0 ? 1.02 : 0.76) * (Math.abs(q) > 0.84 ? 1.12 : 1))), curl + s * 0.24, 0.55, 0.5);
    }
  }
}
const fallenOf = (r: Rng): Tones => {
  const x = r();
  return x < 0.4 ? BRACK : x < 0.56 ? WINE : x < 0.88 ? RUSSET : HUSK;
};

/** A thorn: broad where it sits, hooked back. */
function thorn(p: Pen, at: Point, way: number, long: number, bend: number, k = 1): void {
  p.petal(at, way, long, long * 0.2, (t, s) => lit(mixed(mixed(HORN, PALE, Math.min(1, t * 2.2)), BOG, ramp(0.74, 1, t)), k * (1.04 - 0.24 * s)), bend, 0.12, 0.9);
}

/** A bag of skin from the side: veined, full below, and its teats. */
function bagFrom(p: Pen, r: Rng, at: Point, big: number, k: number): void {
  const teats = 2 + Math.floor(r() * 1.99);
  for (let n = 0; n < teats; n++) p.petal([at[0] + (n / (teats - 1) - 0.5) * big * 0.9, at[1] - big * 1.35], Math.PI + (n / (teats - 1) - 0.5) * 0.8, big * 0.6, big * 0.13, (t) => lit(mixed(FLESH, LIVER, t), k), 0, 0.1, 0.9);
  p.petal([at[0], at[1] + big * 0.3], Math.PI, big * 2.06, big * 0.84, (t, s) => lit(mixed(mixed(LIVER, FLESH, ramp(0, 0.5, t)), FAWN, 0.66 * ramp(0.3, 0.7, t) * ramp(0.9, 0.1, Math.abs(s + 0.25))), k * (1.02 - 0.34 * Math.abs(s + 0.2))), 0, 0.62, 0.4);
  for (let n = 0; n < 3; n++) p.stroke(bow([at[0] + (n - 1) * big * 0.1, at[1]], [at[0] + (n - 1) * big * 0.6, at[1] - big * 1.2], (r() - 0.5) * 0.5, 6), tapered(big * 0.05, big * 0.02), () => lit(LIVER, 0.94 * k), 0.7);
}

function paint(b: Brush): void {
  const r = createRng(61331);
  b.wither = hex('#2a1810');
  const pelt = b.pen('pelt');
  for (let n = 0; n < 260; n++) {
    const x = 14 + 484 * ((n * 0.618) % 1);
    const y = -90 + 480 * r();
    lock(pelt, r, flank(x, y, between(r, 150, 250), r() * 9), between(r, 8, 15), coat(r), 0.52 + 0.52 * (n / 260), 8);
  }
  for (const [name, n] of [['lockA', 13], ['lockB', 9]] as const) {
    const p = b.pen(name);
    for (let k = 0; k < n; k++) {
      const s = (((k * 5) % n) / (n - 1)) * 2 - 1;
      lock(p, r, bow([128 + s * 74, -8], [128 + s * 92 + between(r, -14, 14), between(r, 270, 500) * (1 - 0.16 * Math.abs(s))], between(r, -0.14, 0.14), 12), between(r, 13, 23), coat(r), 0.6 + (0.46 * k) / n, 12);
    }
  }
  const beard = b.pen('beard'); // (from the bough, its top, down)
  for (let k = 0; k < 17; k++) {
    const s = (((k * 7) % 17) / 16) * 2 - 1;
    lock(beard, r, bow([128 + s * 62, 514], [128 + s * 58 + between(r, -24, 24), 10 + 250 * r() * Math.abs(s) + between(r, 0, 90)], between(r, -0.07, 0.07), 14), between(r, 11, 20), k % 3 ? PELT : among(r, [GREY, RUSSET]), 0.56 + (0.5 * k) / 17, 11);
  }
  const mane = b.pen('mane'); // what climbs a trunk: cords of it, and the hair that hangs from them
  for (let k = 0; k < 8; k++) {
    const x = 34 + ((k * 3) % 8) * 27;
    const line = Array.from({ length: 21 }, (_, i): Point => [x + 13 * Math.sin(i * 0.52 + k * 1.7) + 5 * Math.sin(i * 1.3 + k), -6 + (i / 20) * 524]);
    mane.stroke(line.map(([a, c]): Point => [a + 3, c - 2]), () => 9, () => lit(NIGHT, 1), 0.9);
    mane.stroke(line, (t) => 6.4 + 2 * Math.sin(t * 19 + k * 2), (t, s) => lit(mixed(mixed(CORD, SINEW, 0.5 + 0.5 * Math.sin(t * 40 + s * 3)), TENDON, 0.8 * ramp(0.5, 0.05, Math.abs(s + 0.3))), 1.04 - 0.34 * Math.abs(s)));
  }
  for (let k = 0; k < 25; k++) {
    const [x, y] = [26 + 204 * r(), 130 + 384 * ((k * 0.618) % 1)];
    lock(mane, r, bow([x, y], [x + between(r, -16, 16), y - between(r, 80, 170)], between(r, -0.1, 0.1), 9), between(r, 8, 16), k % 4 ? PELT : GREY, between(r, 0.72, 1.08), 9);
  }

  const leaves = b.pen('leaves');
  for (let n = 0; n < 330; n++) {
    const [a, d] = [r() * TURN, Math.sqrt(r()) * 228];
    deadLeaf(leaves, r, [256 + Math.sin(a) * d, 256 + Math.cos(a) * d], r() * TURN, between(r, 26, 48), fallenOf(r), 0.5 + 0.52 * (n / 330));
  }
  deadLeaf(b.pen('leaf'), r, [64, 52], 0, 66, WINE, 1.04, false);
  deadLeaf(b.pen('leafB'), r, [64, 52], 0, 66, HUSK, 0.94, false);

  bark(b);
  const cane = b.pen('cane');
  for (let k = 0; k < 17; k++) thorn(cane, [64 + (k % 2 ? 6 : -6), 18 + k * 29], (k % 2 ? 1 : -1) * 1.9, between(r, 36, 52), (k % 2 ? -1 : 1) * 0.55);
  cane.stroke([[64, -4], [64, 516]], (t) => 10 - 3 * t, (t, s) => lit(mixed(mixed(WINE[0], WINE[1], 0.4 + 0.5 * t), FAWN, 0.5 * ramp(0.4, 0.05, Math.abs(s + 0.34))), (1.08 - 0.4 * Math.abs(s + 0.15)) * (0.84 + 0.3 * cloud(t * 50, s * 2 + 9, 1, 4))));
  const spray = b.pen('spray');
  for (const [from, to, n] of [[[128, -4], [136, 236], 7], [[130, 90], [40, 190], 3], [[132, 60], [222, 150], 3]] as const) {
    const line = bow(from as unknown as Point, to as unknown as Point, 0.14, 12);
    spray.stroke(line, tapered(3.6, 1.6), (t, s) => lit(mixed(WINE[1], FAWN, 0.3 * t), 1 - 0.2 * s));
    for (let k = 1; k <= n; k++) {
      const at = line[Math.round((k / n) * 12)]!;
      const s = k % 2 ? 1 : -1;
      if (k < n) thorn(spray, at, s * 2, 14, -s * 0.5);
      deadLeaf(spray, r, [at[0] + s * 14, at[1] + 5], s * between(r, 0.7, 1.5), between(r, 30, 42), k % 4 === 0 ? BRACK : WINE, between(r, 0.84, 1.1));
    }
  }
  fern(b.pen('frond'), r);
  twig(b.pen('twigs'), r, [128, -3], 0.06, 74, 7, 4);
  skins(b, r);
  far(b, r);
  b.mottle(0.12);
}

/** The bark of a root that stands as a rib, a goat's horn, a root twisted on itself. */
function bark(b: Brush): void {
  painted(b, 'rib', (x, y) => {
    const [t, s] = [y / 512, x / 32 - 1];
    const fibre = cloud(x * 2.2, y * 0.16, 3, 5);
    const crack = ramp(0.1, 0.02, Math.abs(((x / 64) * 3 + 0.5 * cloud(y * 0.05, 3, 1, 8)) % 1 - 0.5));
    return [lit(mixed(mixed(mixed(CORD, BOG, 0.5), HORN, ramp(0, 0.2, t)), mixed(PALE, IVORY, ramp(0.4, 0.9, t)), ramp(0.1, 0.55, t + 0.24 * (fibre - 0.5))), (1.08 - 0.4 * Math.abs(s + 0.2)) * (0.78 + 0.4 * fibre) * (1 - 0.4 * crack)), 1];
  });
  painted(b, 'root', (x, y) => { // (u 0.5 is its outer edge, which the weather has worn: bark everywhere else, and in the last quarter what is under that)
    const [t, s] = [y / 512, Math.abs(x / 64 - 1)];
    const wander = (cloud(y, 7, 74, 21) - 0.5) * 22 + (cloud(y, 3, 23, 22) - 0.5) * 6;
    const plate = cells((x + wander + 200) * 1.1, y * 0.2 + 90, 13, 31, 0.9); // its bark, in long plates
    const crack = ramp(0.16, 0.03, plate.next - plate.near);
    const own = plate.own;
    const fibre = cloud((x + wander) * 2.1, y * 0.12, 3, 5);
    const worn = ramp(0.62, 0.1, s + 0.55 * (fibre - 0.5) + 0.3 * (cloud(x, y * 0.5, 26, 9) - 0.5)) * ramp(0.3, 0.66, t + 0.2 * (own - 0.5));
    const bare = Math.max(worn * 0.85, ramp(0.76, 0.96, t + 0.16 * (fibre - 0.5)) * 0.9);
    const bark = mixed(mixed(BOG, SINEW, 0.3 + 0.3 * own), mixed(HORN, mixed(SINEW, FAWN, 0.35), 0.3 + 0.3 * own), 0.15 + 0.75 * fibre * (0.5 + 0.6 * own) + 0.2 * t);
    const wood = mixed(HORN, mixed(PALE, IVORY, ramp(0.5, 1, t) * 0.7), 0.35 + 0.6 * fibre);
    return [lit(mixed(mixed(bark, NIGHT, 0.7 * crack * (1 - bare * 0.7)), wood, bare * 0.9), (0.84 + 0.44 * fibre) * (1.08 - 0.22 * s)), 1];
  });
  painted(b, 'horn', (x, y) => {
    const [t, s] = [y / 512, x / 32 - 1];
    const f = (t * (21 - 4 * t) + 0.24 * Math.cos(s * 1.6) + 0.5 * cloud(x * 0.5, y, 40, 3)) % 1; // (its rings are years, and no two alike)
    const ridge = ramp(0.1, 0.5, f) * ramp(1, 0.66, f);
    return [lit(mixed(mixed(mixed(BOG, HORN, 0.55 + 0.45 * ramp(0, 0.3, t)), PALE, ramp(0.1, 0.55, t) * (0.5 + 0.3 * ridge)), BOG, ramp(0.7, 0.95, t) * 0.8), (1.16 - 0.5 * Math.abs(s + 0.24)) * (0.84 + 0.2 * ridge) * (0.88 + 0.24 * cloud(x * 2, y * 0.3, 3, 9))), 1];
  });
  painted(b, 'rope', (x, y) => {
    const [t, s] = [y / 512, x / 32 - 1];
    const strand = Math.abs(Math.sin((t * 1.7 + (x / 64) * 2 + 0.24 * cloud(x * 0.3, y * 0.4, 20, 3)) * Math.PI * 2)); // (so many cords, drawn out slowly about each other)
    return [lit(mixed(mixed(CORD, SINEW, strand), TENDON, (0.12 + 0.5 * cloud(x, y * 0.3, 16, 6)) * ramp(0.5, 1, strand)), (1.1 - 0.4 * Math.abs(s + 0.2)) * (0.66 + 0.42 * strand ** 0.6)), 1];
  });
}

/** A frond of the black bracken: every side-leaf a claw that bends the way of its tip, rust at the ends, some gone. */
function fern(p: Pen, r: Rng): void {
  for (let k = 0; k < 34; k++) {
    const [t, s] = [0.07 + 0.9 * (Math.floor(k / 2) / 17), k % 2 ? 1 : -1];
    const long = 118 * Math.max(0.3 * (1.2 - t), Math.sin(Math.PI * Math.min(1, 0.24 + t * 0.72)) ** 0.7) * between(r, 0.84, 1.08);
    if (r() < 0.07) continue;
    const from: Point = [128, 6 + t * 492];
    const way = s * between(r, 0.98, 1.2);
    const [of, m] = [r() < 0.3 ? BRACK : WINE, s > 0 ? 0.84 : 1.04];
    const line = bow(from, [from[0] + Math.sin(way) * long, from[1] + Math.cos(way) * long], s * 0.24, 10);
    for (const dark of [true, false]) for (let q = 1; q <= 10; q++) for (const e of [-1, 1]) {
      const at = line[q]!;
      const size = 15 * (1.08 - 0.08 * q) * (long / 116) ** 0.6;
      p.petal(dark ? [at[0] + 1.8, at[1] - 2.2] : at, way + e * 0.86 - s * 0.5 * (q / 10), size, size * 0.27, (g) => (dark ? lit(NIGHT, 0.9) : lit(along(of, 0.3 + 0.34 * (q / 10) + 0.36 * g), m * (e > 0 ? 1.06 : 0.86))), 0, 0.4, 0.7);
    }
    p.stroke(line, tapered(2.3, 1), (g) => lit(mixed(of[1], of[2], 0.3 + 0.5 * g), m));
  }
  p.stroke([[128, -4], [128, 502]], tapered(5, 1.4), (t, s) => lit(mixed(BOG, mixed(WINE[2], FAWN, 0.4), 0.3 + 0.4 * t), 1.06 - 0.3 * s));
}

/** Twigs that go crooked at every joint and end in a hook; here and there a pair of swollen fruit hung under. */
function twig(p: Pen, r: Rng, from: Point, way: number, long: number, half: number, left: number): void {
  const to: Point = [from[0] + Math.sin(way) * long, from[1] + Math.cos(way) * long];
  p.stroke(bow(from, to, between(r, -0.2, 0.2), 6), tapered(half, half * 0.72), (_, s) => lit(mixed(BOG, mixed(HORN, PALE, 0.4), ramp(0.5, -0.2, s) * (0.5 + 0.1 * (4 - left))), 1.06 - 0.2 * s));
  thorn(p, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], way + (r() < 0.5 ? 1.9 : -1.9), 12, 0.4, 0.7);
  if (left <= 0) {
    thorn(p, to, way + 0.2, 17, 1.1, 0.74);
    if (r() < 0.6 && to[1] > 50) bagFrom(p, r, [to[0], to[1] - 8], between(r, 8, 13), between(r, 0.84, 1.04));
    return;
  }
  for (const s of left > 2 || r() < 0.7 ? [-1, 1] : [r() < 0.5 ? -1 : 1]) twig(p, r, to, way + s * between(r, 0.3, 0.86), long * between(r, 0.6, 0.86), half * 0.66, left - 1);
}

/** The skins: of a bag, of the clutches on the ground, of a lid that is shut and of one that is not quite. */
function skins(b: Brush, r: Rng): void {
  painted(b, 'bag', (x, y) => { // (round it, and up from its teats to the stalk)
    const [u, t] = [x / 256, y / 256];
    const vein = Math.min(...[0, 1, 2].map((n) => Math.abs((((u * (3 + 2 * n) + 0.2 * Math.sin(t * (7 + 3 * n) + n * 2) + 0.9 * cloud(x, y, 44, n + 2)) % 1) - 0.5) / (3 + 2 * n))));
    return [lit(mixed(mixed(mixed(FAWN, FLESH, 0.3 + 0.5 * clouds(x, y, 50, 4)), LIVER, ramp(0.45, 1, t) * 0.9 + 0.4 * ramp(0.2, 0, t)), LIVER, 0.36 * ramp(0.01, 0.002, vein)), (0.74 + 0.4 * clouds(x, y, 16, 7)) * (0.88 + 0.16 * Math.abs(Math.sin(t * 34 + 3 * cloud(x, y, 30, 2))))), 1];
  });
  const clutch = b.pen('clutch');
  for (let k = 0; k < 46; k++) {
    const [a, d] = [r() * TURN, Math.sqrt(r()) * 92];
    const [at, big, k0]: [Point, number, number] = [[128 + Math.sin(a) * d, 128 + Math.cos(a) * d], between(r, 9, 17) + 9 * r() ** 2, 0.6 + 0.46 * (k / 46)];
    const way = r() * TURN;
    clutch.disc([at[0] + 2, at[1] - 3], big * 1.08, () => lit(NIGHT, k0));
    clutch.disc(at, big, (out, turn) => lit(mixed(mixed(FAWN, FLESH, ramp(0.1, 0.8, out)), LIVER, ramp(0.7, 1, out) * 0.8 + 0.7 * ramp(0.24, 0.12, out)), k0 * (1.06 - 0.24 * Math.cos(turn - 2.4)) * (0.9 + 0.14 * Math.abs(Math.sin(turn * 4 + way)))));
    clutch.disc([at[0] + Math.sin(way) * big * 0.1, at[1] + Math.cos(way) * big * 0.1], big * 0.11, () => lit(NIGHT, 1));
  }
  for (const [name, gape] of [['shut', 0], ['ajar', 0.12]] as const) { // (drawn head downward: a ball that looks out at one wears it so)
    painted(b, name, (px, py) => {
      const [x, y] = [px / 128 - 1, 1 - py / 128];
      const out = Math.hypot(x, y);
      const line = 0.03 - 0.17 * (1 - Math.min(1, (x / 0.72) ** 2)); // the seam, hung between its two corners
      const inside = Math.abs(x) < 0.72;
      const over = y - line;
      const lift = gape * Math.sqrt(Math.max(0, 1 - (x / 0.66) ** 2));
      if (inside && over < lift && over > -0.03 && lift > 0) {
        const pupil = ramp(0.03, 0.018, Math.abs(over - lift * 0.5)) * ramp(0.3, 0.24, Math.abs(x)); // (a goat's: it lies)
        return [lit(mixed(mixed(mixed(AMBER, LIVER, 0.25), BOG, ramp(0.24, 0.6, Math.abs(x))), NIGHT, pupil), 1.05), 1];
      }
      const seam = inside ? ramp(0.045, 0.012, Math.abs(over - (over > 0 ? lift : 0))) : 0;
      const fold = inside || out < 0.9 ? Math.abs(Math.sin((over > 0 ? over * 9 + 1.2 : over * 17 + 1.2) + 0.9 * cloud(px, py, 40, 3))) : 1;
      const full = ramp(0.62, 0.1, Math.hypot(x * 0.8, over - 0.2));
      const c = mixed(mixed(LIVER, FLESH, 0.3 + 0.6 * full), FAWN, 0.72 * full);
      return [lit(mixed(mixed(c, mixed(BOG, LIVER, 0.3), ramp(0.5, 0.98, out)), NIGHT, 0.95 * seam), (0.66 + 0.42 * fold ** 0.5) * (0.84 + 0.3 * clouds(px, py, 20, 6))), 1];
    });
    const p = b.pen(name);
    if (!gape) for (let k = 0; k < 34; k++) { // its lashes, long, and stuck together
      const x = -0.7 + (k / 33) * 1.4 + between(r, -0.02, 0.02);
      const y = 0.03 - 0.17 * (1 - (x / 0.72) ** 2);
      p.petal([128 + x * 128, 128 - y * 128], 0.7 * x + between(r, -0.2, 0.2), between(r, 24, 58), 1.5, (t) => lit(mixed(NIGHT, BOG, t), 1), x * 0.4, 0.2, 0.8);
    }
    for (let k = 0; k < 40; k++) { // and its brow
      const a = between(r, -1.25, 1.25);
      p.petal([128 + Math.sin(a) * 120, 128 - Math.cos(a) * 116], -a * 0.5 + between(r, -0.2, 0.2), between(r, 30, 58), 2.3, (t) => lit(along(k % 4 ? PELT : GREY, 0.2 + 0.7 * t), between(r, 0.8, 1.1)), 0.1, 0.2, 0.8);
    }
  }
}

/** What is seen from afar: a rank of each from the side. */
function far(b: Brush, r: Rng): void {
  const ribs = b.pen('ribsfar');
  for (let k = 0; k < 11; k++) { // by pairs, each about a middle of its own; of a pair one goes past the other, or is broken
    const [x, m] = [44 + ((k * 4) % 11) * 42 + between(r, -9, 9), 0.56 + 0.5 * (k / 11)];
    const high = (104 + 96 * Math.abs(Math.sin(x * 0.0165 + 0.7)) + between(r, -18, 26)) * (k < 6 ? 1.08 : 0.84);
    const longer = r() < 0.5 ? -1 : 1;
    for (const s of [-1, 1]) {
      const wide = high * between(r, 0.26, 0.36);
      const own = high * between(r, 0.86, 1.04);
      const over = s === longer ? -0.42 : 0.34;
      const cut = r() < 0.26 ? between(r, 0.46, 0.7) : 1;
      const line = ([[0.82, 0], [1.02, 0.22], [1.04, 0.5], [0.8, 0.8], [0.34, 0.98], [over, over < 0 ? 0.94 : 0.99]] as const).map(([a, c]): Point => [x + s * a * wide, c * own - 3]);
      const line2 = Array.from({ length: 13 }, (_, q) => pointAt(line, (q / 12) * cut));
      ribs.stroke(line2, (t) => 8.6 * (1 - t * cut) ** 0.75 + 1.4 + 4 * Math.max(0, 1 - t * 9), (t, q) => lit(mixed(mixed(BOG, mixed(HORN, SINEW, 0.4), 0.3 + t * cut), PALE, ramp(0.7, 1, t * cut) * 0.5 + 0.34 * ramp(0.2, 0.9, q * s) * ramp(0.25, 0.6, t)), m * (1.04 - 0.3 * Math.abs(q)) * (0.84 + 0.3 * cloud(t * 90, q * 3 + k * 7, 2, 4))));
    }
  }
  const ferns = b.pen('ferns');
  for (let k = 0; k < 40; k++) {
    const [x, m] = [30 + ((k * 17) % 40) * 11.5, 0.5 + 0.52 * (k / 40)];
    const s = r() < 0.5 ? 1 : -1;
    const high = (120 + 86 * Math.abs(Math.sin(x * 0.0143 + 2.1)) + between(r, -20, 20)) * (1 - 0.3 * (k / 40));
    const line: Point[] = [[x, -3], [x + s * 8, high * 0.6], [x + s * 26, high * 0.94], [x + s * 54, high * 0.97], [x + s * 72, high * 0.8]];
    const of = r() < 0.34 ? BRACK : WINE;
    for (const e of [-1, 1]) for (let q = 0; q < 15; q++) {
      const t = 0.24 + (q / 15) * 0.74;
      const at = pointAt(line, t);
      const w = 21 * Math.sin(Math.PI * Math.min(1, (t - 0.16) * 1.2)) ** 0.7;
      ferns.petal(at, s * (t * 1.9 - 0.2) + e * 1.15, w * between(r, 0.8, 1.1), 2.5, (g) => lit(along(of, 0.34 + 0.6 * g), m * (e > 0 ? 1.05 : 0.8)), -e * 0.3);
    }
    ferns.stroke(line, tapered(2.4, 1), (t) => lit(mixed(BOG, FAWN, 0.25 + 0.4 * t), m));
  }
  const brakes = b.pen('brakes');
  for (let k = 0; k < 34; k++) {
    const [x, m] = [34 + ((k * 13) % 34) * 13, 0.52 + 0.5 * (k / 34)];
    const s = r() < 0.5 ? 1 : -1;
    const high = (110 + 104 * Math.abs(Math.sin(x * 0.0151 + 1.2)) + between(r, -18, 18)) * (1 - 0.26 * (k / 34));
    const line: Point[] = [[x, -3], [x + s * 10, high * 0.66], [x + s * 40, high], [x + s * 78, high * 0.74], [x + s * 92, high * 0.24]];
    brakes.stroke(line, tapered(3.3, 1.6), (t, q) => lit(mixed(WINE[1], FAWN, 0.24 + 0.3 * t), m * (1 - 0.24 * q)));
    for (let q = 1; q < 11; q++) {
      const at = pointAt(line, q / 11);
      thorn(brakes, at, (q % 2 ? 1 : -1) * 1.4 - s, 11, 0.4, m);
      if (q > 2 && r() < 0.5) deadLeaf(brakes, r, at, r() * TURN, between(r, 15, 23), r() < 0.7 ? WINE : BRACK, m, false);
    }
  }
  const herd = b.pen('herd'); // horns, all laid back one way
  for (let k = 0; k < 17; k++) {
    const [x, m] = [54 + ((k * 7) % 17) * 26 + between(r, -9, 9), 0.56 + 0.5 * (k / 17)];
    const high = (126 + 90 * Math.abs(Math.sin(x * 0.0139 + 0.2)) + between(r, -34, 26)) * (1 - 0.3 * (k / 17));
    for (let q = 0; q < 5; q++) lock(herd, r, bow([x + (q - 2) * 7, -4], [x + (q - 2) * 9 - 10, between(r, 24, 46)], 0.1, 5), 6, PELT, m, 4);
    const line: Point[] = [[x, 4], [x + 5, high * 0.5], [x - 8, high * 0.86], [x - 34, high], [x - 60, high * 0.86]];
    herd.stroke(line, tapered(7.5, 1.3), (t, q) => {
      const ridge = Math.abs(Math.sin(t * high * 0.24));
      return lit(mixed(mixed(HORN, PALE, 0.2 + 0.4 * ridge), BOG, 0.9 * ramp(0.8, 1, t) + 0.3 * ramp(0.3, 0, t)), m * (1.12 - 0.36 * Math.abs(q + 0.2)));
    });
  }
  const lids = b.pen('lidsfar');
  const bags = b.pen('bagsfar');
  for (let k = 0; k < 15; k++) {
    const [x, m] = [26 + ((k * 4) % 15) * 14.6, 0.62 + 0.44 * (k / 15)];
    const high = between(r, 96, 214) * (k < 8 ? 1 : 0.7);
    lids.stroke(bow([x, -3], [x + 6, high], 0.1, 8), tapered(5, 3.4), (t, s) => lit(mixed(BOG, FLESH, 0.3 + 0.5 * t), m * (1 - 0.3 * s)));
    const big = between(r, 13, 21);
    lids.disc([x + 6, high + 4], big, (out, turn) => lit(mixed(mixed(FAWN, FLESH, ramp(0.1, 0.7, out)), BOG, ramp(0.6, 1, out)), m * (1 - 0.2 * Math.cos(turn - 2.4))));
    lids.stroke([[x + 6 - big * 0.7, high + 5], [x + 6, high - big * 0.24], [x + 6 + big * 0.7, high + 5]], () => 1.6, () => lit(NIGHT, 1));
    for (let q = 0; q < 6; q++) lids.petal([x + 6 + (q - 2.5) * big * 0.34, high + 4 + big * 0.8], (q - 2.5) * 0.3 + 2.6, big * 0.8, 1.8, () => lit(PELT[1], m));
    const top = between(r, 110, 226) * (k < 8 ? 1 : 0.74);
    const s = r() < 0.5 ? 1 : -1;
    const end: Point = [x + s * 26, top * 0.78];
    bags.stroke([[x, -3], [x + s * 2, top * 0.7], [x + s * 12, top * 0.98], end], tapered(3.6, 2.2), (t, q) => lit(mixed(BOG, HORN, 0.3 + 0.6 * t), m * (1 - 0.3 * q)));
    bagFrom(bags, r, end, between(r, 13, 19), m);
  }
}

function pointAt(line: readonly Point[], t: number): Point {
  const last = line.length - 1;
  const k = Math.min(last - 1, Math.floor(t * last));
  const f = t * last - k;
  return [line[k]![0] + (line[k + 1]![0] - line[k]![0]) * f, line[k]![1] + (line[k + 1]![1] - line[k]![1]) * f];
}

interface Rod { readonly light?: readonly [number, number]; readonly flex?: number; readonly tint?: RGB; readonly bough?: readonly [number, number]; readonly phase?: number; readonly up?: number; readonly v?: readonly [number, number] }

/** A round thing along a bent line, `half` units through at each part of it. */
function rod(b: Sprout, line: readonly V3[], half: (t: number) => number, sides: number, cell: string, o: Rod = {}): void {
  const last = line.length - 1;
  const shun = shunned(line);
  const at = (t: number): V3 => {
    const k = Math.min(last - 1, Math.floor(t * last));
    return plus(line[k]!, plus(line[k + 1]!, line[k]!, -1), t * last - k);
  };
  const [from, to] = o.light ?? [0.6, 1.05];
  const [v0, v1] = o.v ?? [0, 1];
  skinned(b, SHEET, sides, last, (u, t) => {
    const ahead = unit(plus(at(Math.min(1, t + 0.5 / last)), at(Math.max(0, t - 0.5 / last)), -1));
    const side = unit(cross(ahead, shun));
    const a = -u * TURN; // (this way round it faces outward, and the light falls on it from without)
    return plus(plus(at(t), side, Math.sin(a) * half(t)), cross(ahead, side), Math.cos(a) * half(t));
  }, { cell, flex: o.flex ?? 0.1, up: o.up ?? 0.3, light: (_, t) => from + (to - from) * t, map: (u, t) => [u, v0 + (v1 - v0) * t], ...(o.tint ? { tint: o.tint } : {}), ...(o.bough ? { bough: o.bough } : {}), phase: o.phase ?? 0 });
}

const STILL: Make = { flex: 0.5, flutter: 0.03 };

/** The pelt of the ground, laid toward her, with a lock up here and there as it stands over a spine. */
const pelt: Form = {
  variants: [7, 4, 2], bows: true, uneven: 0.16,
  make(b, level, r) {
    if (level === 2) {
      dome(b, r, 'pelt', 12.5, 0.9, { light: [1, 1] }, false);
      return;
    }
    const wide = by(level, 3.1, 4.8, 0);
    const line = [-1, -0.35, 0.3, 1].map((t) => plus(v(0, 0.5 * (1 - 0.8 * t * t), 0), bearing(0), t * wide * 1.35));
    b.strip(line, () => wide, bearing(1.57 + (r() - 0.5) * 0.5), 'pelt', { light: [0.94, 0.98], normal: unit(v(0, 1, 0.2)), flex: 0 });
    for (let k = 0; k < by(level, 5, 2, 0); k++) {
      const yaw = (r() - 0.5) * 1.2;
      const from = plus(plus(v(0, 0.16, 0), bearing(yaw + 1.57), (r() * 2 - 1) * wide * 0.7), bearing(yaw), -between(r, 0.6, 3.4));
      const [long, high] = [between(r, 2.6, 4.4), between(r, 0.66, 1.02)];
      b.strip([from, plus(plus(from, bearing(yaw), long * 0.28), UP, high * 0.8), plus(plus(from, bearing(yaw), long * 0.64), UP, high * 0.72), plus(plus(from, bearing(yaw), long), UP, -0.02)].slice(0, by(level, 4, 4, 3)), (t) => by(level, 0.95, 1.6, 1) * (1.06 - 0.3 * t), unit(plus(bearing(yaw + 1.57), UP, (r() - 0.5) * 0.4)), k % 2 ? 'lockA' : 'lockB', { light: [0.8, 1.14], normal: unit(plus(UP, bearing(yaw), 0.4)), flex: 0.9, flutter: 0.06 });
    }
  },
};

/** Leaves that came down and did not rot. */
const fallen: Form = {
  variants: [6, 3, 2], uneven: 0.14,
  make(b, level, r) {
    dome(b, r, 'leaves', by(level, 3.6, 5.4, 13), by(level, 0.66, 0.74, 0.9), { light: [0.96, 0.96] }, level === 0);
    for (let k = 0; k < by(level, 6, 0, 0); k++) {
      const turn = k * 2.4 + r();
      const at = plus(v(0, between(r, 0.42, 0.62), 0), bearing(turn), between(r, 0.7, 2.8));
      b.card(at, r() * 6, between(r, 0.3, 0.6), between(r, 0.4, 0.8), 0.55, r() < 0.7 ? 'leaf' : 'leafB', 1, { flex: 0.1, flutter: 0.12, light: [0.8, 1.06], normal: unit(plus(UP, bearing(turn), 0.4)) });
    }
  },
};

/** Roots that run over each other toward the middle of the wood, as sinews do over a bone. */
const sinews: Form = {
  variants: [6, 3, 2], bows: true, uneven: 0.12,
  make(b, level, r) {
    const long = by(level, 9.5, 10, 10.5);
    for (let k = 0; k < by(level, 4, 3, 2); k++) {
      const [side, own, yaw, shift] = [((k * 3) % 4 - 1.5) * between(r, 0.5, 1), r() * 9, (r() - 0.5) * 0.3, (r() - 0.5) * 4];
      const steps = by(level, 10, 6, 4);
      const thick = (k === 0 ? between(r, 0.32, 0.46) : k < 3 ? between(r, 0.16, 0.26) : between(r, 0.07, 0.12)) * by(level, 1, 1.2, 1.7); // (one root, and what winds about it)
      const [sway, turns] = [between(r, 0.7, 1.5), between(r, 2.4, 4)];
      const line = Array.from({ length: steps + 1 }, (_, q) => {
        const t = (q / steps) * 2 - 1;
        const over = (0.94 - thick) * (0.24 + 0.76 * Math.abs(Math.cos(t * turns + own))); // (up over the one beneath it, and down again)
        return plus(plus(v(0, over * (1 - Math.abs(t) ** 4) - 0.1, 0), bearing(yaw), t * long + shift), bearing(yaw + 1.57), side * (1 - 0.45 * t) + sway * Math.sin(t * turns + own) + 0.34 * Math.sin(t * 9 + own * 2));
      });
      rod(b, line, (t) => thick * (0.05 + 0.95 * Math.sin(Math.PI * (0.02 + 0.96 * t)) ** 0.7 * (1 + 0.16 * Math.sin(t * 17 + own))), by(level, 4, 3, 3), 'rope', { light: [0.84, 0.9], flex: 0, up: 0.5 });
    }
  },
};

/** What swells on the ground by dozens. */
const clutch: Form = {
  variants: [6, 3, 2], stiff: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      b.face(v(0, 0.5, 0), UP, 8, 'clutch', { flex: 0, light: [0.96, 0.96] }, r() * 6);
      return;
    }
    b.face(v(0, 0.24, 0), UP, by(level, 2.3, 3, 0), 'clutch', { flex: 0, light: [0.8, 0.8] }, r() * 6);
    const n = by(level, 6, 4, 0);
    for (let k = 0; k < n; k++) {
      const big = k === 0 ? 0.52 : between(r, 0.26, 0.44);
      const at = plus(v(0, big * 0.7, 0), bearing(k * 2.4 + r()), k === 0 ? 0.1 : between(r, 0.72, 1.4));
      turned(b, SHEET, at, [[big * 0.7, -big * 0.74], [big, 0], [big * 0.74, big * 0.66], [big * 0.2, big * 0.92], [0.02, big * 0.8]].slice(level, 5) as [number, number][], by(level, 8, 5, 4), { cell: 'bag', flex: 0, axis: unit(plus(UP, bearing(r() * 6), 0.4)), wave: (a) => 1 + 0.05 * Math.sin(a * TURN * 3 + k), map: (u, t) => [u, t > 0.9 ? 1 : 0.24 + 0.5 * t], light: (_, t) => (t > 0.9 ? 0.2 : 0.46 + 0.42 * t), bough: [0, 0.01], phase: r() });
    }
  },
};

/** Black bracken: its fronds half opened, clawed, and in the midst of it those still rolled shut. */
const bracken: Form = {
  variants: [6, 4, 2], casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.2, 1.75]) b.card(v(0, -0.06, 0), turn, 1, 0.08, 1.6, 'ferns', 1, { flex: 0.8, flutter: 0.05, light: [0.62, 1.05] });
      return;
    }
    const [n, from] = [by(level, 6, 4, 0), r() * 6];
    for (let k = 0; k < n; k++) {
      const [yaw, high, reach, phase] = [from + (k / n) * TURN + (r() - 0.5) * 0.6, between(r, 0.72, 1), between(r, 0.44, 0.74), r()];
      const line = by(level, [0, 0.24, 0.46, 0.66, 0.84, 1], [0, 0.34, 0.7, 1], [0, 1]).map((t) => plus(plus(v(0, -0.03, 0), UP, high * (1.04 * Math.sin(t * 2.15) ** 0.9)), bearing(yaw), reach * (t ** 1.7 - 0.2 * Math.max(0, t - 0.8))));
      const o: Make = { ...STILL, flex: 0.9, flutter: 0.05, light: [0.46, 1.08], bough: [0, 0.05], phase, normal: unit(plus(UP, bearing(yaw), 0.25)) };
      const wide = between(r, 0.15, 0.2) * by(level, 1, 1.3, 1);
      if (level === 0) b.vee(line, () => wide, bearing(yaw + 1.57), 'frond', 0.34, o);
      else b.strip(line, () => wide, bearing(yaw + 1.57), 'frond', o);
    }
    if (level === 0) for (let k = 0; k < 2; k++) {
      const yaw = r() * 6;
      const high = between(r, 0.5, 0.8);
      rod(b, rolled([v(0, -0.03, 0), plus(v(0, high * 0.6, 0), bearing(yaw), 0.05), plus(v(0, high, 0), bearing(yaw), 0.12)], 0.05, 1.1, 6), (t) => 0.017 * (1 - 0.5 * t), 3, 'rib', { light: [0.6, 1.1], flex: 0.8, v: [0, 0.6] });
    }
  },
};

/** One rib, and it is a root: broad where it stands, drawn out to its end, flat to the beast's side, with a knot or two in it; `whole` or broken off in splinters. Its picture lies with its worn edge outward. */
function rib(b: Sprout, line: readonly V3[], thick: number, steps: number, sides: number, r: Rng, o: { readonly end: number; readonly out: number; readonly whole: boolean }): void {
  const last = line.length - 1;
  const at = (t: number): V3 => {
    const k = Math.min(last - 1, Math.floor(t * last));
    return plus(line[k]!, plus(line[k + 1]!, line[k]!, -1), t * last - k);
  };
  const knots = [between(r, 0.16, 0.4), between(r, 0.5, 0.8)].map((t) => [t, between(r, 0.22, 0.5)] as const);
  const half = (t: number): number => thick * ((1.25 * (1 - t * o.end) ** 0.85 + 0.28) * (o.whole ? 1 - 0.86 * ramp(0.74, 1, t) : 1) + 0.9 * Math.max(0, 1 - t * 9) + knots.reduce((sum, [k, big]) => sum + big * Math.exp(-(((t - k) / 0.045) ** 2)), 0));
  skinned(b, SHEET, sides, steps, (u, t) => {
    const ahead = unit(plus(at(Math.min(1, t + 0.5 / last)), at(Math.max(0, t - 0.5 / last)), -1));
    const long = v(0, 0, 1);
    const off = unit(cross(ahead, long));
    const a = (o.out > 0 ? u : 1 - u) * TURN;
    const q = half(t) * (1 + 0.1 * Math.sin(a * 2 + t * 9));
    return plus(plus(at(t), long, Math.sin(a) * q * 1.3), off, -Math.cos(a) * q * 0.78 * o.out);
  }, { cell: 'root', flex: 0.05, up: 0.25, light: (_, t) => 0.66 + 0.44 * t * o.end, map: (u, t) => [u, t * o.end] });
  if (o.whole) return;
  const [tip, before] = [at(1), at(0.94)]; // (where it broke it has left splinters standing, one of them long)
  const ahead = unit(plus(tip, before, -1));
  const many = sides > 5 ? 3 : 2;
  for (let k = 0; k < many; k++) {
    const off = v(0, 0, ((k + between(r, 0.2, 0.8)) / many - 0.5) * 2.1 * half(1));
    const long = half(1) * (k === 1 ? between(r, 3.4, 6) : between(r, 0.5, 1.8));
    b.strip([plus(plus(tip, off), ahead, -half(1) * 1.8), plus(plus(tip, off, 1.1), ahead, long * 0.4), plus(plus(tip, off, 1.5), ahead, long)], (t) => half(1) * 0.9 * (1 - t) ** 0.7 + 0.001, v(0, 0.3, 1), 'root', { v: [0.3, 0.72], u: [0.2, 0.6], light: [0.8, 1.05], flex: 0 });
  }
}

/** A beast's ribs, and they are roots: pair by pair from one spine, bowed out and bent in overhead, where the one goes by the other or has fallen short of it; some broken. */
function thorax(b: Sprout, r: Rng, level: 0 | 1 | 2, pairs: number, long: number, wide: number): void {
  const [steps, sides] = [by(level, 12, 8, 4), by(level, 7, 5, 3)];
  const back0 = by(level, pairs * 4, 6, 4);
  rod(b, Array.from({ length: back0 + 1 }, (_, k) => (k / back0) * 1.5 - 0.74).map((t) => plus(v(0.045 * Math.sin(t * 6 + 1) + 0.02 * Math.sin(t * 17), 0.012 + 0.04 * Math.cos(t * 2), 0), bearing(0), t * long)), (t) => 0.056 * (wide / 0.36) ** 0.5 * (0.22 + 0.78 * Math.sin(Math.PI * t) ** 0.7) * (level ? 1 : 1 + 0.34 * Math.cos(t * Math.PI * pairs * 4)), by(level, 6, 4, 3), 'root', { light: [0.9, 0.98], flex: 0, up: 0.5 });
  for (let k = 0; k < pairs; k++) {
    const z = pairs < 2 ? 0 : ((k + between(r, -0.14, 0.14)) / (pairs - 1) - 0.5) * long;
    const full = 0.6 + 0.4 * Math.sin(Math.PI * ((k + 0.7) / (pairs + 0.3)));
    const longer = r() < 0.5 ? -1 : 1; // (never tip to tip: of the two, one goes past the middle and the other ends before it)
    for (const s of [-1, 1]) {
      const [high, out, back] = [full * between(r, 0.84, 1.02), wide * (0.8 + 0.2 * full) * between(r, 0.84, 1.16), between(r, 0.02, 0.2) * (long / 0.9)];
      const whole = r() > 0.24;
      const end = whole ? 1 : between(r, 0.36, 0.72);
      const bent = s === longer ? between(r, 2.14, 2.4) : between(r, 1.6, 1.82); // (radians it goes round)
      const [sway, own, aside] = [between(r, 0.008, 0.026), r() * 9, between(r, -0.09, 0.09) * (long / 0.9)];
      const line = Array.from({ length: steps + 1 }, (_, q) => {
        const t = (q / steps) * end;
        const a = -0.42 + t * bent;
        return v(s * (out * Math.cos(a) * (1 - 0.1 * t) + sway * Math.sin(t * 8 + own)), high * ((Math.sin(a) + 0.408) / 1.408) - 0.03, z - back * t * t + aside * Math.sin(t * 2.4) + sway * Math.sin(t * 11 + own * 2));
      });
      const thick = between(r, 0.021, 0.034) * by(level, 1, 1.15, 1.5) * (wide / 0.36) ** 0.5;
      rib(b, line, thick, steps, sides, r, { end, out: s, whole });
      if (level === 2) continue;
      const foot = line[0]!;
      for (let q = 0; q < by(level, 3, 1, 0); q++) { // its rootlets, that hold the ground
        const way = bearing(s * 1.57 + (q - 1) * between(r, 0.7, 1.1) + between(r, -0.3, 0.3));
        const far = between(r, 0.1, 0.22);
        rod(b, [plus(foot, UP, thick * between(r, 2.4, 4.4)), plus(plus(foot, UP, thick * 1.5), way, far * 0.4), plus(plus(foot, UP, thick * 0.5), way, far * 0.75), plus(plus(foot, UP, -0.03), way, far)], (t) => thick * (0.8 - 0.55 * t), by(level, 4, 3, 3), 'root', { light: [0.62, 0.5], flex: 0, v: [0, 0.3] });
      }
      if (level === 0 && r() < 0.5) { // and here and there a thinner one that has left it, and hangs over
        const from = line[Math.round(steps * between(r, 0.3, 0.55))]!;
        const way = between(r, -1, 1) < 0 ? -1 : 1;
        const reach = between(r, 0.12, 0.24);
        rod(b, [from, plus(plus(from, UP, reach * 0.5), v(s * 0.4, 0, way), reach * 0.5), plus(plus(from, UP, reach * 0.56), v(s * 0.3, 0, way), reach), plus(plus(from, UP, reach * 0.1), v(s * 0.1, 0, way), reach * 1.4)], (t) => thick * (0.62 - 0.52 * t), 4, 'root', { light: [0.8, 0.95], flex: 0.1, v: [0.1, 0.6] });
      }
    }
  }
}

const ribs: Form = {
  variants: [5, 3, 2], stiff: true, bows: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0, 1.5]) b.card(v(0, -0.05, 0), turn, 1, 0.02, 1.2, 'ribsfar', 1, { flex: 0, flutter: 0, light: [0.6, 1.06] });
      return;
    }
    thorax(b, r, level, by(level, 4, 4, 0), 1, 0.36);
  },
};
/** The same, of a beast one could walk into. */
const cage: Form = {
  variants: [4, 2, 2], stiff: true, bows: true, casts: true, uneven: 0.06,
  make(b, level, r) {
    thorax(b, r, level, by(level, 7, 7, 6), 1.9, 0.44);
    if (level === 0) for (let k = 0; k < 5; k++) { // (the hair still on its spine)
      const at = plus(v(0, 0.03, 0), bearing(0), (k / 4 - 0.5) * 1.8);
      const yaw = (r() - 0.5) * 1.4;
      b.strip([at, plus(plus(at, UP, 0.11), bearing(yaw), 0.08), plus(plus(at, UP, 0.02), bearing(yaw), 0.26)], () => 0.09, bearing(yaw + 1.57), k % 2 ? 'lockA' : 'lockB', { flex: 0, light: [0.7, 1.1], normal: UP });
    }
  },
};

/** Briers, hooked like horns: they go up, over, and down again to root. */
const briers: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.06, 0), turn, 1, 0.06, 1.5, 'brakes', 1, { flex: 0.4, flutter: 0.03, light: [0.62, 1.05] });
      return;
    }
    for (let k = 0; k < by(level, 5, 3, 0); k++) {
      const [yaw, high, reach, phase] = [k * 2.4 + r(), k === 0 ? 1 : between(r, 0.5, 0.95), between(r, 0.7, 1.2), r()];
      const foot = plus(v(0, -0.04, 0), bearing(yaw + 2), 0.16 * r());
      const line = by(level, [0, 0.16, 0.36, 0.56, 0.78, 1], [0, 0.34, 0.68, 1], [0, 1]).map((t) => plus(plus(foot, UP, high * Math.sin(Math.PI * Math.min(0.97, 0.03 + t * 0.94)) ** 0.8), bearing(yaw + 0.3 * t), reach * t ** 1.2));
      const o: Make = { flex: 0.5, flutter: 0.02, light: [0.6, 1.04], phase };
      for (const up of level === 0 ? [0, 1] : [0]) b.strip(line, (t) => by(level, 0.062, 0.09, 0) * (1 - 0.4 * t), up ? unit(plus(UP, bearing(yaw + 1.57), 0.2)) : bearing(yaw + 1.57), 'cane', o);
      for (let q = 0; q < by(level, 3, 1, 0); q++) {
        const at = line[Math.min(line.length - 2, 2 + q)]!;
        b.card(at, yaw + (q % 2 ? 1.2 : -1.2) + r(), between(r, 0.14, 0.24), between(r, 0.1, 0.2), by(level, 0.15, 0.24, 0), 'spray', 1, { flex: 0.8, flutter: 0.1, light: [0.8, 1.1], bough: [0, 0.03], phase });
      }
    }
  },
};

/** What bears: a stalk bent down by the one bag it has, and its teats nearly at the ground. */
const bearers: Form = {
  variants: [5, 3, 2], stiff: true, casts: true, uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.05, 0), turn, 1, 0.04, 0.95, 'bagsfar', 1, { flex: 0.3, flutter: 0, light: [0.66, 1.05] });
      return;
    }
    for (let k = 0; k < by(level, 3, 2, 0); k++) {
      const [yaw, high, phase] = [k * 2.3 + r(), k === 0 ? 1 : between(r, 0.5, 0.84), r()];
      const foot = plus(v(0, -0.04, 0), bearing(yaw + 2), k === 0 ? 0 : 0.2);
      const big = high * between(r, 0.14, 0.19);
      const line = by(level, [0, 0.24, 0.44, 0.6, 0.72, 0.84, 1], [0, 0.4, 0.66, 0.84, 1], [0, 1]).map((t) => plus(plus(foot, UP, high * Math.sin(t * 2.25) * (1 - 0.06 * t)), bearing(yaw), high * (0.1 * t + 0.42 * t ** 2.6)));
      rod(b, line, (t) => high * (0.036 - 0.016 * t), by(level, 4, 3, 3), 'rib', { light: [0.5, 0.96], flex: 0.3, v: [0, 0.5], bough: [0, 0.03], phase });
      const tip = line[line.length - 1]!;
      const hung = unit(v((r() - 0.5) * 0.2, -1, (r() - 0.5) * 0.2));
      turned(b, SHEET, plus(tip, hung, big * 2.05), ([[0.02, 0.1], [0.74, 0], [1.04, 0.42], [0.96, 0.96], [0.56, 1.46], [0.16, 2.1]] as const).map(([out, up]) => [out * big, up * big] as const), by(level, 9, 6, 4), { cell: 'bag', axis: unit(v(-hung.x, 1, -hung.z)), flex: 0.3, light: (_, t) => 1.04 - (level ? 0.52 : 0.3) * t, wave: (a) => 1 + 0.17 * Math.cos((a + phase) * TURN * 2), bough: [0.05, 0.03], phase });
      if (level === 0) for (let q = 0; q < 3; q++) { // (and the hair of what it hangs from, down over it)
        const out = bearing(q * 2.1 + phase * 6);
        b.strip([plus(plus(tip, UP, 0.02), out, 0.005), plus(plus(tip, hung, big * 0.6), out, big * 0.66), plus(plus(tip, hung, big * 1.5), out, big * 1.1)], () => big * 0.72, unit(cross(UP, out)), 'lockB', { flex: 0.3, light: [0.96, 1.1], normal: unit(plus(out, UP, 0.5)), bough: [0.03, 0.05], phase });
      }
      if (level === 0) for (let q = 0; q < 4; q++) turned(b, SHEET, plus(plus(tip, hung, big * 2.02), bearing(q * 1.57 + 0.5), big * 0.42), [[0.01, -big * 0.56], [big * 0.13, -big * 0.46], [big * 0.24, big * 0.2]], 5, { cell: 'bag', flex: 0.3, map: (u, t) => [u, 0.02 + 0.1 * t], light: () => 0.8, bough: [0.06, 0.05], phase });
    }
  },
};

/** Lids on stalks, and shut; in one of some the edge of what is under it. */
const lids: Form = {
  variants: [7, 4, 2], stiff: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [0.3, 1.8]) b.card(v(0, -0.05, 0), turn, 1, 0.03, 0.9, 'lidsfar', 1, { flex: 0.1, flutter: 0, light: [0.62, 1.05] });
      return;
    }
    const n = by(level, 5, 3, 0);
    for (let k = 0; k < n; k++) {
      const [turn, high] = [k * 2.399 + r(), k === 0 ? 0.84 : between(r, 0.2, 0.72)];
      const big = between(r, 0.13, 0.19) * (0.7 + 0.4 * high);
      const foot = plus(v(0, -0.04, 0), bearing(turn), k === 0 ? 0 : between(r, 0.16, 0.34));
      const look = turn + (r() - 0.5) * 1.4;
      const head = plus(plus(foot, UP, high), bearing(look), 0.06);
      rod(b, [foot, plus(plus(foot, UP, high * 0.55), bearing(look), -0.05), plus(head, bearing(look), -big * 0.3)], (t) => 0.034 * (1.2 - 0.5 * t), by(level, 5, 3, 3), 'rib', { light: [0.44, 0.9], flex: 0.1, v: [0, 0.4] });
      const axis = unit(plus(bearing(look), UP, between(r, -0.1, 0.3)));
      turned(b, SHEET, head, (level === 0 ? [[0.3, -0.92], [0.84, -0.56], [1, 0], [0.84, 0.54], [0.45, 0.88], [0.01, 1]] : [[0.5, -0.8], [1, 0], [0.7, 0.72], [0.01, 1]]).map(([out, up]) => [out! * big, up! * big] as const), by(level, 9, 6, 4), { cell: r() < 0.16 ? 'ajar' : 'shut', disc: 'along', axis, flex: 0.1, light: (_, t) => 0.66 + 0.44 * t });
      if (level === 0) for (const q of [-0.5, 0.5]) b.strip([plus(plus(head, UP, big * 0.86), bearing(look), big * 0.3), plus(plus(head, UP, big * 1.05), bearing(look + 3.1 + q), big * 0.4), plus(plus(head, UP, big * 0.2), bearing(look + 3.1 + q), big * 1.3)], () => big * 0.62, bearing(look + 1.57 + q), 'lockB', { flex: 0.1, light: [0.9, 1.1], normal: unit(plus(UP, bearing(look), -0.4)) });
    }
  },
};

/** Horns, ringed, by pairs out of one tuft, laid back all one way: what bears them has its head toward her. */
const horns: Form = {
  variants: [6, 3, 2], stiff: true, bows: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      for (const turn of [1.57, 0.2]) b.card(v(0, -0.05, 0), turn, 1, 0.02, 1.25, 'herd', 1, { flex: 0, flutter: 0, light: [0.64, 1.05] });
      return;
    }
    for (let k = 0; k < by(level, 2, 1, 0); k++) {
      const [whole, yaw] = [k === 0 ? 1 : between(r, 0.6, 0.84), (r() - 0.5) * 0.5];
      const foot = plus(v(0, -0.05, 0), bearing(r() * 6), k === 0 ? 0 : between(r, 0.6, 0.8));
      const [sweep, apart] = [between(r, 1.35, 1.9), between(r, 0.2, 0.42)];
      for (const s of [-1, 1]) {
        if (r() < 0.1) continue; // (one of a pair is gone, now and then)
        const steps = by(level, 8, 5, 3);
        const high = whole * between(r, 0.94, 1.03);
        const line = Array.from({ length: steps + 1 }, (_, q) => {
          const t = q / steps;
          const a = t * sweep;
          return plus(plus(plus(foot, UP, high * Math.sin(a)), bearing(yaw + Math.PI), high * 0.8 * (1 - Math.cos(a))), bearing(yaw + 1.57), s * whole * (0.085 + apart * t ** 1.2));
        });
        rod(b, line, (t) => whole * (0.1 * (1 - t) ** 0.9 + 0.005), by(level, 6, 4, 3), 'horn', { light: [0.66, 1.1], flex: 0 });
      }
      for (let q = 0; q < by(level, 4, 2, 0); q++) {
        const way = yaw + Math.PI + (q - 1.5) * 1.3;
        b.strip([plus(foot, UP, 0.05), plus(plus(foot, UP, whole * 0.16), bearing(way), whole * 0.12), plus(plus(foot, UP, 0.05), bearing(way), whole * 0.34)], () => whole * 0.12, bearing(way + 1.57), q % 2 ? 'lockA' : 'lockB', { flex: 0.1, light: [0.74, 1.12], normal: unit(plus(UP, bearing(way), 0.3)) });
      }
    }
  },
};

/** The goat-sloe: crooked, hooked at every tip, and its fruit hung under it by pairs. */
const sloes: Form = {
  variants: [5, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    const [n, from] = [by(level, 4, 3, 2), r() * 6];
    for (let k = 0; k < n; k++) {
      const [yaw, high, phase] = [from + (k / n) * TURN + r() * 0.6, between(r, 0.5, 0.72), r()];
      const line = by(level, [0, 0.3, 0.6, 1], [0, 0.5, 1], [0, 1]).map((t) => plus(plus(plus(v(0, -0.04, 0), UP, high * t), bearing(yaw), 0.34 * t ** 1.3), bearing(yaw + 1.57), 0.09 * Math.sin(t * 7 + k)));
      rod(b, line, (t) => 0.034 * (1.2 - 0.66 * t), by(level, 4, 3, 3), 'rib', { light: [0.44, 0.84], flex: 0.3, v: [0, 0.45] });
      const tip = line[line.length - 1]!;
      for (let q = 0; q < by(level, 4, 3, 2); q++) {
        const at = q < 2 ? plus(tip, UP, -0.07) : line[line.length - 2]!;
        b.card(at, yaw + (q - 1.5) * 1.1 + r() * 0.5, between(r, 0.34, 0.46), between(r, 0.12, 0.3), by(level, 0.23, 0.28, 0.36), 'twigs', by(level, 2, 1, 1), { flex: 0.5, flutter: 0.03, light: [0.74, 1.1], bough: [0, 0.03], phase });
      }
    }
  },
};

/** Up a trunk or a stone: cords of it gone over the bark, and the hair that hangs from them. */
const mane: Form = {
  variants: [1, 1, 1], casts: true,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape(b, line, out, r) {
    const last = line.length - 1;
    const across = (k: number): V3 => unit(cross(UP, { x: out[k]!.x, y: 0, z: out[k]!.z }));
    const facing = (k: number): V3 => unit({ x: out[k]!.x, y: Math.max(0, out[k]!.y) + 0.5, z: out[k]!.z });
    const [half, flip] = [between(r, 0.15, 0.24), r() < 0.5];
    for (let k = 0; k < last; k++) {
      const taper = (t: number): number => half * (1 - 0.6 * ((k + t) / last) ** 2);
      const high = Math.min(1, (line[k + 1]!.y - line[k]!.y) / 0.9);
      b.strip([plus(line[k]!, out[k]!, 0.02), plus(line[k + 1]!, out[k + 1]!, 0.02)], taper, across(k), 'mane', { v: [0.04, Math.max(0.3, 0.96 * high)], u: flip ? [1, 0] : [0, 1], normal: facing(k), light: [0.84, 1], flex: 0 });
    }
    for (let k = last; k >= 1; k--) {
      if (r() < 0.34) continue;
      const long = Math.min(line[k]!.y - line[0]!.y + 0.05, between(r, 0.4, 1.1));
      const at = plus(line[k]!, across(k), (r() * 2 - 1) * 0.1);
      const wide = between(r, 0.12, 0.2);
      b.strip([plus(plus(at, UP, -long), out[k]!, 0.1), plus(plus(at, UP, -long * 0.5), out[k]!, 0.12), plus(plus(at, UP, -long * 0.08), out[k]!, 0.08), plus(at, out[k]!, 0.01)], (t) => wide * (1 - 0.3 * t * t), across(k), 'beard', { v: [0.02, 1], light: [1.08, 0.8], flex: 0, bough: [0.12, 0], flutter: 0.06, phase: r(), normal: facing(k) });
    }
  },
};

/** What hangs from the boughs. */
const beards: Form = {
  variants: [4, 4, 4],
  make(b, _level, r) {
    const phase = r();
    for (const turn of [0.3, 1.85]) b.strip([0, 0.35, 0.68, 1].map((t) => v(0, -1 + t, 0)), (t) => 0.11 + 0.06 * t, bearing(turn + r() * 0.3), 'beard', { normal: unit(v(0.2, 1, 0.3)), light: [1.1, 0.78], bough: [0.4, 0], phase, flutter: 0.08, flex: 0.9 });
  },
};

export const BLACK_WOOD_FORMS: Family = {
  region: 'black_wood',
  sheet: SHEET,
  paint,
  tones: [[0.92, 0.95, 0.98], [1.08, 1.02, 0.94]],
  forms: { pelt, fallen, sinews, clutch, bracken, ribs, cage, briers, bearers, lids, horns, sloes, mane, beards },
};
