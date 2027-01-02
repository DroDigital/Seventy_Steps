/**
 * What grows on the Cloud Summit (2027-01-02; docs/FLORA_OUTER.md): "I am falling into the sky!" The plants of the highest mountains there are, which are stranger than any made up: cushions, snow lotus in its own
 * hair, silversword, groundsel in felt; and everything on them that is fine hangs upward, as if the sky were down. Three strokes: the cushion (tight, round, dark at the foot), the felted leaf (folded, pale, turned
 * up at its tip), the hair (a long thread drawn straight up, many of them drawn together as a flame is). Silver felt, pale straw, cold cream, a little dried rose, and rime on whatever is turned to the wind. Each is one unit high. Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { cells, clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';
import { between, by, dome, leaf, plain, stand, UP, type Tones } from './handful';
import type { V3 } from '../../../core/geom';

const FELT: Tones = [hex('#3f3b2f'), hex('#8d8871'), hex('#d9d3bb')];
const HAIR: Tones = [hex('#6f6552'), hex('#b5a78a'), hex('#ece6d4')];
const GRASS: Tones = [hex('#4a4336'), hex('#978a6c'), hex('#dcd2b4')];
const STALK: Tones = [hex('#5a5140'), hex('#94886c'), hex('#cfc6ac')];
const ICE: Tones = [hex('#566069'), hex('#a9b7be'), hex('#eef3f4')];
const [CREAM, ROSE, DARK, TWIG, RIME] = [hex('#efe6cc'), hex('#a4675a'), hex('#2f2a22'), hex('#4a3d2e'), hex('#e6e8e4')];

const SIZES = {
  tassel: [256, 512], tuft: [128, 512], wisp: [32, 512], stalk: [32, 256], catkin: [64, 512], plume: [128, 512], grass: [256, 256], grassy: [256, 256],
  felt: [64, 256], sword: [64, 256], bract: [128, 128], cushion: [256, 256], moss: [256, 256], rosettes: [256, 256], drifted: [256, 256], bloom: [128, 128], bark: [128, 256], spike: [64, 256], beard: [128, 256],
  lotuses: [256, 256], streams: [256, 256], flames: [256, 256], silvers: [256, 256], grounds: [256, 512], ices: [256, 256],
} as const;
const SHEET = layOut(SIZES);

/** A lock of hair: threads out of one foot drawn up together and parting at the end, those behind darker; each waves a little, none as its neighbour. */
function lock(p: Pen, r: Rng, at: Point, high: number, wide: number, n: number, of: Tones, k = 1, thick = 1.5, parts = 0.5, rime = 0): void {
  for (let q = 0; q < n; q++) {
    const front = q / n;
    const s = (r() * 2 - 1) * (0.5 + 0.5 * r());
    const long = high * between(r, 0.55, 1) * (1 - 0.25 * Math.abs(s));
    const [w, a] = [between(r, 0.5, 1.6) * Math.PI, r() * 6];
    const line = Array.from({ length: 13 }, (_, i): Point => {
      const t = i / 12;
      const belly = Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) * (1 - parts) + parts * t;
      return [at[0] + s * wide * belly + Math.sin(a + t * w * 2) * wide * 0.07 * t, at[1] + long * t];
    });
    const own = plain(of, k * (0.62 + 0.5 * front) * between(r, 0.88, 1.1), 0.1, 1);
    const white = rime * Math.max(0, -s * 1.3 + 0.2) * (0.5 + 0.5 * r()); // (the wind is on its left, and what it brings has frozen on)
    p.stroke(line, (t) => thick * (1 - 0.75 * t), (t, e) => mixed(own(t, e), RIME, Math.min(0.8, white * (0.4 + t))));
  }
}
/** A rosette's leaves from the side, all of them turned up at their tips. */
function swords(p: Pen, r: Rng, at: Point, high: number, wide: number, n: number, half: number, k = 1): void {
  for (let q = 0; q < n; q++) {
    const s = ((q * 7) % n) / (n - 1) * 2 - 1;
    const long = high * (1 - 0.35 * Math.abs(s)) * between(r, 0.85, 1.05);
    const line = bow(at, [at[0] + s * wide, at[1] + long], 0.3 * s, 9);
    p.stroke(line, (t) => half * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.8 + 0.4, leaf(FELT, k * (0.66 + 0.4 * (q / n)), 0.08, 1));
  }
}
/** The snow lotus from the side: its papery bracts shut about a dark heart, and the hair of that going up. */
function lotusOn(p: Pen, r: Rng, x: number, y: number, size: number, k: number): void {
  lock(p, r, [x, y + size * 0.5], size * 1.7, size * 0.5, 16, HAIR, k * 0.96, 1.2, 0.35);
  p.disc([x, y + size * 0.62], size * 0.34, (out) => lit(mixed(ROSE, DARK, 0.75 * out), k));
  for (let q = 0; q < 9; q++) {
    const s = ((q * 5) % 9) / 8 * 2 - 1;
    p.petal([x + s * size * 0.16, y], s * 0.7, size * (1.02 - 0.2 * Math.abs(s)) * between(r, 0.9, 1.05), size * 0.26, (t, e) => lit(mixed(mixed(FELT[1], CREAM, Math.min(1, 0.3 + t)), FELT[0], 0.5 * (1 - t) ** 2), k * (Math.abs(e) < 0.1 ? 0.82 : e > 0 ? 1.04 : 0.88) * (0.72 + 0.34 * (q / 9))), -0.34 * s, 0.55, 0.5);
  }
}

function paint(b: Brush): void {
  const r = createRng(51817);
  b.wither = hex('#77623e');
  b.hand = { bitten: 0.08, browned: 0.22, folded: 0.16, mottled: 0.14 };
  const tassel = b.pen('tassel');
  lock(tassel, r, [128, 2], 330, 62, 60, HAIR, 0.74, 2.6, 0.3, 0.3);
  lock(tassel, r, [128, 2], 506, 96, 46, HAIR, 0.96, 1.9, 0.5, 0.6);
  for (let k = 0; k < 9; k++) lock(tassel, r, [128 + between(r, -26, 26), between(r, 40, 230)], between(r, 150, 260), 13, 8, HAIR, between(r, 0.8, 1.16), 1.5, 0.4, 0.6); // (wisps of it that hold together)
  const tuft = b.pen('tuft'); // a tassel's head: bound at its foot, full over that, and from there on nothing but threads that part, so that the sky is seen through it
  lock(tuft, r, [64, 0], 280, 42, 44, HAIR, 0.92, 2.1, 0.12, 0.4);
  lock(tuft, r, [64, 0], 420, 50, 34, HAIR, 1.1, 1.7, 0.3, 0.8);
  lock(tuft, r, [64, 4], 508, 56, 24, HAIR, 1.2, 1.3, 0.56, 1);
  const wisp = b.pen('wisp'); // one long hair, and two that go part of the way with it
  for (const [s, long, w] of [[0, 508, 2], [-1, 330, 1.5], [1, 250, 1.4]] as const) wisp.stroke(bow([16, 0], [16 + s * 9, long], 0.04 * (s || 1), 12), tapered(w, 0.5), plain(HAIR, 1.05, 0.3, 1));
  const stalk = b.pen('stalk'); // straw in felt, and the scales that are all the leaf it has
  stalk.stroke([[16, -2], [16, 258]], () => 15, (t, s) => lit(mixed(STALK[1], STALK[2], 0.3 + 0.5 * t + 0.3 * Math.sin(s * 5)), (0.94 - 0.22 * s) * (1 + 0.08 * Math.sin(t * 70))));
  for (let k = 0; k < 15; k++) stalk.petal([k % 2 ? 7 : 25, 4 + k * 17], k % 2 ? 0.2 : -0.2, between(r, 20, 30), 6, leaf(STALK, between(r, 0.96, 1.16), 0.2, 1, 0), 0, 0.4, 0.6);
  const catkin = b.pen('catkin'); // a cord of down, its scales seen through it
  for (let k = 0; k < 90; k++) {
    const y = 6 + (k / 90) * 470;
    const s = k % 2 ? 1 : -1;
    const wide = 20 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.8 * (k / 90))) ** 0.7;
    catkin.stroke(bow([32, y], [32 + s * wide * between(r, 0.7, 1.1), y + between(r, 20, 34)], -0.2 * s, 5), tapered(4.4, 0.6), plain(HAIR, between(r, 0.72, 1.12), 0.15 + 0.3 * (k / 90), 1));
  }
  catkin.stroke([[32, 0], [32, 496]], tapered(4, 1), plain(HAIR, 0.7, 0, 0.6));
  const plume = b.pen('plume');
  lock(plume, r, [64, 0], 508, 44, 96, FELT, 1.04, 2.2, 0.3);
  lock(plume, r, [64, 120], 380, 34, 40, HAIR, 1, 1.7, 0.3);
  for (const [name, n, w] of [['grass', 66, 1.9], ['grassy', 120, 1.5]] as const) {
    const p = b.pen(name); // in tufts, each drawn up together to a wisp
    const tufts = Array.from({ length: 7 }, (_, q) => [30 + ((q * 3) % 7) * 33 + between(r, -9, 9), between(r, 150, 246) * (1 - 0.34 * Math.abs(((q * 3) % 7) - 3) / 3)] as const);
    for (let k = 0; k < n * 1.5; k++) {
      const q = Math.floor((k / (n * 1.5)) * 7);
      const [x, high] = tufts[q]!;
      const s = r() * 2 - 1;
      const top = high * between(r, 0.55, 1) * (1 - 0.2 * Math.abs(s));
      p.stroke(Array.from({ length: 9 }, (_, i): Point => [x + s * (7 + 21 * Math.sin(Math.PI * Math.min(1, (i / 8) * 1.1 + 0.06))) * (1 - 0.45 * (i / 8)), -2 + top * (i / 8)]), (t) => w * (1 - t) ** 0.7 + 0.4, plain(GRASS, (0.6 + 0.5 * (q / 7)) * between(r, 0.86, 1.12), 0.05, 1));
    }
  }
  const felt = b.pen('felt');
  felt.petal([32, 0], 0, 254, 27, (t, s) => lit(leaf(FELT, 1, 0.16, 1, 9)(t, s), Math.abs(s) > 0.8 ? 1.16 : 1), 0.02, 0.55, 0.5);
  const sword = b.pen('sword');
  sword.petal([32, 0], 0, 254, 15, (t, s) => lit(leaf(FELT, 1.04, 0.05, 1, 0)(t, s), 1 + 0.12 * Math.sin(s * 9)), 0, 0.3, 0.72);
  const bract = b.pen('bract');
  bract.petal([64, 0], 0, 126, 50, (t, s) => lit(mixed(mixed(FELT[1], CREAM, Math.min(1, 0.25 + 1.1 * t)), ROSE, 0.24 * Math.max(0, Math.abs(s) - 0.5) + 0.3 * (1 - t) ** 3), (Math.abs(((s + 1) * 5) % 1 - 0.5) < 0.12 ? 0.86 : 1) * (s > 0 ? 1.04 : 0.9)), 0.03, 0.6, 0.55);
  // cushions: the same plant at three ages and in three hands, the heads of one the breadth of a nail and of another that of a palm; and one the snow has all but covered
  for (const [name, size, tones, flowers, white] of [['moss', 8.5, [hex('#55533f'), hex('#7f7d60'), hex('#a8a482')], 0, 0.5], ['cushion', 15, [hex('#5c5848'), hex('#8d8871'), hex('#c9c3aa')], 0.95, 0.42], ['rosettes', 30, [hex('#5f5f54'), hex('#929183'), hex('#cfcbbc')], 0.97, 0.34], ['drifted', 17, [hex('#686557'), hex('#98937f'), hex('#dcd7c4')], 0, 1.5]] as const) painted(b, name, (x, y) => {
    const d = Math.hypot(x, y) / 126;
    const [u, w] = [x + 300 + size * 41, y + 300 + size * 17]; // (none of them the next one's cloud)
    const edge = 0.3 * (clouds(u, w, 34, 3) - 0.5) + 0.16 * (clouds(u, w, 9, 23) - 0.5); // (its rim is torn, and lies thin on the ground)
    const cover = ramp(0.93 + edge, 0.85 + edge, d);
    if (cover <= 0) return null;
    const [ux, wx] = [u + size * 0.7 * (clouds(u, w, size * 2.6, 31) - 0.5), w + size * 0.7 * (clouds(u, w, size * 2.6, 37) - 0.5)]; // (no two heads of one size)
    const head = cells(ux, wx, size, 7, 0.8);
    const out = head.near / Math.max(head.next, 1e-3); // 0 in the heart of a head, 1 where it meets the next
    const ring = size > 20 ? Math.floor(out * 3) : 0; // (a broad one shows its leaves, row in row)
    const star = 0.5 + 0.5 * Math.cos(head.way * (size > 20 ? 10 : 7) + head.own * 6 + ring * 3.14);
    const soft = Math.min(1, size / 15);
    const deep = 0.25 + 0.75 * ramp(0.35, 0.7, clouds(u + 400, w + 300, 26, 61)); // (the dark between two heads: here a pit, there nearly grown over)
    const pale = (1 - deep * ramp(0.62, 1, out)) * (1 - 0.3 * soft * ramp(0.1, 0.4, out) * (1 - star)) * (0.62 + 0.4 * ((head.own * 7.3) % 1)) * (1.08 - 0.3 * out * out) * (size > 20 ? 0.84 + 0.16 * ramp(0, 0.5, (out * 3) % 1) : 1);
    const old = ramp(0.62, 0.8, clouds(u + 700, w + 100, 64, 12)); // (a part of it that has died, and is straw)
    let c = mixed(mixed(tones[0], tones[1], 0.18 + pale), tones[2], Math.max(0, pale - 0.6) * 1.3);
    c = mixed(c, mixed(hex('#6d6049'), hex('#a8987a'), pale), 0.6 * old);
    if (flowers && head.own > flowers) c = mixed(c, mixed(ROSE, CREAM, ramp(0.34, 0.1, out)), ramp(0.6, 0.4, out));
    const lies = ramp(0.52, 0.78, clouds(u + 90, w + 40, 60, 51) + 0.3 * white * (0.6 - d * d) + 0.12 * (1 - pale) + 0.2 * Math.max(0, white - 0.6)) * Math.min(0.9, white + 0.2); // rime on the top of it, and snow where it dips
    return [mixed(lit(c, (0.74 + 0.34 * clouds(u, w, 46, 11)) * (1.06 - 0.26 * d * d)), lit(RIME, 0.93 + 0.1 * pale), lies), cover];
  }, [128, 128], 128);
  const bloom = b.pen('bloom'); // a cushion's own flower: five notched petals, the dried rose at their foot
  for (let q = 0; q < 6; q++) bloom.petal([64, 64], (q / 6) * 6.283 + 0.1, 58 * between(r, 0.88, 1.04), 20, (t, s) => lit(mixed(ROSE, CREAM, Math.min(1, t * 1.9)), s > 0 ? 1.04 : 0.88), 0, 0.68, 0.4);
  bloom.disc([64, 64], 10, (out) => lit(mixed(hex('#d8a84c'), TWIG, out * 0.7), 1.05));
  const bark = b.pen('bark'); // the groundsel's trunk in the felt of its dead leaves, all of them standing upward
  bark.stroke([[64, -4], [64, 260]], () => 74, () => DARK);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
    bark.petal([x * 18 + (y % 2) * 9 + between(r, -3, 3), y * 16 - 14 + between(r, -3, 3)], between(r, -0.18, 0.18), between(r, 34, 48), 8.5, leaf([DARK, TWIG, hex('#a8946c')], between(r, 0.8, 1.1), 0, 1, 0), between(r, -0.1, 0.1), 0.4, 0.6);
  }
  const spike = b.pen('spike'); // ice, upside down
  spike.stroke([[32, -4], [32, 250]], (t) => 27 * (1 - t) ** 0.85 + 0.6, (t, s) => lit(mixed(mixed(ICE[0], ICE[1], Math.min(1, t * 1.7)), ICE[2], Math.max(0, t - 0.4) * 1.3), (Math.abs(s + 0.3) < 0.14 ? 1.3 : s > 0.45 ? 0.72 : 0.95) * (1 + 0.1 * Math.sin(t * 46 + s * 2))));
  const beard = b.pen('beard');
  for (let k = 0; k < 9; k++) lock(beard, r, [14 + ((k * 4) % 9) * 12.5, -2 + 18 * (k % 3)], between(r, 130, 250), 17, 15, k % 3 ? FELT : HAIR, 0.8 + 0.3 * (k / 9), 1.6, 0.4);
  far(b, r);
  b.mottle(0.12);
}
/** What is seen from afar: a stand of each from the side, in one picture. */
function far(b: Brush, r: Rng): void {
  const lotuses = b.pen('lotuses');
  for (let k = 0; k < 9; k++) lotusOn(lotuses, r, 28 + ((k * 4) % 9) * 25, between(r, 4, 24), between(r, 58, 84), 0.74 + 0.3 * (k / 9));
  const streams = b.pen('streams');
  for (let k = 0; k < 24; k++) {
    const s = ((k * 11) % 24) / 23 * 2 - 1;
    const top: Point = [128 + s * 104, between(r, 50, 104) * (1 - 0.3 * Math.abs(s))];
    streams.stroke(bow([128 + s * 20, -2], top, 0.16 * s, 7), tapered(2.4, 1.2), plain(STALK, 0.8));
    const m = 0.66 + 0.4 * (k / 24);
    for (let q = 0; q < 2; q++) streams.stroke(bow([top[0] + between(r, -6, 6), top[1] - 4 * q], [top[0] + between(r, -9, 9), top[1] + between(r, 90, 146)], between(r, -0.05, 0.05), 7), (t) => 4.4 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * t)) ** 0.7 + 0.5, plain(HAIR, m * between(r, 0.9, 1.1), 0.15, 1));
  }
  const flames = b.pen('flames');
  for (let k = 0; k < 7; k++) { // seven feet, and from each some stalks that lean apart
    const x = 24 + ((k * 3) % 7) * 34 + between(r, -7, 7);
    const many = 2 + (k % 3);
    const from = between(r, -0.3, 0.3);
    for (let q = 0; q < many; q++) {
      const s = (q / (many - 1)) * 1.7 - 0.85 + from;
      const at: Point = [x + s * between(r, 14, 27), between(r, 50, 122) - 16 * Math.abs(s)];
      flames.stroke(bow([x, -2], at, 0.2 * s, 8), tapered(1.6, 1.1), plain(STALK, 0.8 + 0.1 * (k / 7)));
      lock(flames, r, at, between(r, 84, 134), 10, 13, HAIR, 0.8 + 0.3 * (k / 7), 1.3, 0.5, 0.7);
    }
  }
  const silvers = b.pen('silvers');
  for (let k = 0; k < 9; k++) swords(silvers, r, [26 + ((k * 4) % 9) * 25.5, between(r, -2, 26)], between(r, 110, 190), 44, 15, 4.6, 0.7 + 0.34 * (k / 9));
  const grounds = b.pen('grounds');
  for (const [x, high, lean, m] of [[92, 250, -30, 0.78], [168, 300, 26, 0.84], [126, 200, 4, 1]] as const) {
    const top: Point = [x + lean, high];
    grounds.stroke(bow([128 + (x - 128) * 0.2, -2], top, lean > 0 ? 0.08 : -0.08, 10), tapered(19, 15), (t, s) => lit(mixed(DARK, hex('#8a7852'), 0.5 + 0.5 * Math.sin(t * 80 + s * 3)), m * (1 - 0.3 * s)));
    lock(grounds, r, [top[0], top[1] + 10], 190, 26, 34, FELT, m, 2.3, 0.3);
    swords(grounds, r, [top[0], top[1] - 10], 92, 58, 19, 6.4, m);
  }
  const ices = b.pen('ices');
  for (let k = 0; k < 19; k++) {
    const x = 14 + ((k * 7) % 19) * 12.7;
    ices.stroke([[x, -2], [x + (x - 128) * 0.14, between(r, 70, 250) * (1 - 0.4 * Math.abs(x - 128) / 128)]], (t) => 8.5 * (1 - t) ** 0.9 + 0.4, (t, s) => lit(mixed(ICE[0], ICE[2], t), (Math.abs(s + 0.3) < 0.2 ? 1.2 : s > 0.4 ? 0.74 : 0.96) * (0.8 + 0.24 * (k / 19))));
  }
}

const FOOT: readonly [number, number] = [0.5, 1.04];
/** A strand straight up from `at`, a little out of the plumb; drawn up it waves (shaders/ways.ts). */
function strand(b: Sprout, r: Rng, at: V3, long: number, half: number, cell: string, steps: number, o: Make = {}, out = 0.04): void {
  const [a, turn] = [r() * 6.28, r() * 3.14];
  const line = Array.from({ length: steps + 1 }, (_, k) => plus(plus(at, UP, long * (k / steps)), bearing(a), out * long * Math.sin((k / steps) * 3.1)));
  b.strip(line, () => half, bearing(turn), cell, { flex: 0.5, flutter: 1, phase: r(), light: [0.8, 1.1], normal: unit(plus(bearing(turn + 1.57), UP, 0.8)), ...o });
}
/** Leaves round a foot, out and then up. */
function rosette(b: Sprout, r: Rng, n: number, at: V3, out: number, up: number, half: number, cell: string, steps: number, o: Make = {}, folded = true): void {
  const from = r() * 6.28;
  for (let k = 0; k < n; k++) {
    const inner = k / n;
    const yaw = from + k * 2.39996;
    const [reach, high] = [out * (1 - 0.62 * inner) * between(r, 0.85, 1.1), up * (0.5 + 0.5 * inner) * between(r, 0.88, 1.08)];
    const line = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      return plus(plus(at, bearing(yaw), reach * Math.sin(t * 1.5)), UP, high * t ** 1.5);
    });
    const wide = (t: number): number => half * (1 - 0.3 * t);
    const make: Make = { light: [0.46, 1.06], flex: 0.4, ...o };
    if (folded) b.vee(line, wide, bearing(yaw + 1.57), cell, 0.42, make);
    else b.strip(line, wide, bearing(yaw + 1.57), cell, { ...make, normal: unit(plus(UP, bearing(yaw), -0.3)) });
  }
}

/** A cushion of one kind: its dome, one that has grown against it, and its flowers. */
const mat = (cell: string, high: number, flowers: boolean): Form => ({
  variants: [5, 4, 2], uneven: 0.16,
  make(b, level, r) {
    dome(b, r, cell, by(level, 1.35, 1.5, 2.1) * between(r, 0.86, 1.1), 0.94 * high, { light: [0.9, 1.04] }, level < 2);
    if (level === 2) return;
    for (let k = by(level, 2, 1, 0); k > 0; k--) {
      const a = r() * 6.28;
      if (k < 2) dome(b, r, cell, between(r, 0.5, 0.8), between(r, 0.5, 0.8) * high, { light: [0.84, 1] }, false);
      if (flowers && level === 0) b.face(plus(v(0, 0.86 * high, 0), bearing(a), between(r, 0.1, 0.5)), plus(UP, bearing(a), 0.3), 0.17, 'bloom', { flex: 0 });
    }
  },
});
const cushion = mat('cushion', 1, true);
const moss = mat('moss', 0.8, false); // (as low as velvet)
const rosettes = mat('rosettes', 1, true);
const drifted = mat('drifted', 0.86, false); // what the snow has left to be seen of one
const grass: Form = {
  variants: [5, 3, 2], uneven: 0.1,
  make(b, level, r) {
    stand(b, r, ['grass', 'grassy'], by(level, 4, 2, 2), by(level, 0.3, 0.38, 0.62), 1, 0.05, by(level, 3, 2, 1), { light: [0.5, 1.06], flutter: 0.7, flex: 0.5 }, by(level, 0.4, 0.4, 0.6));
  },
};
const silver: Form = {
  variants: [4, 3, 2],
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['silvers'], 2, 0.9, 0.95, 0.02, 1, { light: FOOT });
    rosette(b, r, by(level, 30, 13, 0), v(0, 0, 0), 0.7, 0.96, by(level, 0.1, 0.16, 0), 'sword', by(level, 3, 2, 1), {}, false);
  },
};
const lotus: Form = {
  variants: [4, 3, 2],
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['lotuses'], 2, 0.8, 1.05, 0.02, 1, { light: FOOT });
    rosette(b, r, by(level, 7, 4, 0), v(0, 0, 0), 0.62, 0.3, 0.1, 'felt', by(level, 3, 2, 1), {}, level === 0);
    const from = r() * 6.28;
    for (let k = 0; k < by(level, 13, 7, 0); k++) { // the bracts, one row in another: open at their tips, no two alike, and the hair comes out between them
      const inner = k % 2;
      const yaw = from + k * 2.39996;
      const [high, open] = [between(r, 0.4, 0.58) * (inner ? 1.1 : 0.86), between(r, 0.02, 0.15) + (inner ? 0 : 0.08)];
      const line = [0, 0.3, 0.64, 1].map((t) => plus(v(0, 0.03 + high * t, 0), bearing(yaw), (inner ? 0.14 : 0.2) * Math.sin(0.3 + t * 1.9) + open * t * t));
      b.strip(line, (t) => by(level, 0.12, 0.17, 0) * (0.72 + 0.5 * Math.sin(t * 2.8)), bearing(yaw + 1.57), 'bract', { light: [0.44, 1.12], flex: 0.3, normal: unit(plus(bearing(yaw), UP, 0.7)) });
    }
    for (let k = 0; k < by(level, 6, 3, 0); k++) strand(b, r, v((r() - 0.5) * 0.16, 0.26, (r() - 0.5) * 0.16), between(r, 0.62, 0.8), 0.17, 'tassel', by(level, 5, 2, 1));
  },
};
/** A shrub of dark twigs that bend out and up, and off every twig a catkin as long as an arm, hung into the sky. */
const catkins: Form = {
  variants: [4, 3, 2], casts: true,
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['streams'], 2, 0.56, 1.05, 0.04, 2, { light: FOOT, flutter: 0.6 });
    const n = by(level, 9, 6, 0);
    const from = r() * 6.28;
    for (let k = 0; k < n; k++) {
      const yaw = from + k * 2.39996;
      const [out, up] = [between(r, 0.14, 0.44), between(r, 0.26, 0.48)];
      const line = [0, 0.4, 0.75, 1].map((t) => plus(v(0, up * t ** 0.8, 0), bearing(yaw), out * t ** 1.3));
      b.tube(line, tapered(0.014, 0.006), by(level, 3, 2, 2), 'stalk', { light: [0.62, 1], flex: 0.6 });
      for (let q = 0; q < by(level, 2, 1, 0); q++) strand(b, r, line[3 - q]!, between(r, 0.44, 0.62), by(level, 0.034, 0.05, 0), 'catkin', by(level, 5, 3, 1), {}, 0.06);
      if (level === 0) b.card(line[2]!, yaw + 1, 0.16, 0.05, 0.035, 'felt', 2, { light: [0.7, 1.05] });
    }
  },
};
/** Thin stalks of straw out of one foot, each in one soft curve, and on each a tassel that should hang, and stands as a flame does: threads that part, and past them long hairs that go up alone. */
const tassel: Form = {
  variants: [6, 4, 2],
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['flames'], 2, 0.5, 1.04, 0.02, 2, { light: FOOT, flutter: 0.7 });
    const many = level === 0 ? 5 + Math.floor(r() * 2.99) : 4;
    const from = r() * 6.28;
    for (let k = 0; k < many; k++) {
      const yaw = from + k * 2.39996;
      const [high, out] = [k ? between(r, 0.2, 0.46) : 0.5, k ? between(r, 0.1, 0.3) : 0.03];
      const steps = by(level, 6, 3, 1);
      const sway = between(r, -0.05, 0.05);
      const line = Array.from({ length: steps + 1 }, (_, q) => { // out, and then up: it leans from its foot, and its head is drawn upright
        const t = q / steps;
        return plus(plus(v(0, high * t, 0), bearing(yaw), out * Math.sin(t * 1.5)), bearing(yaw + 1.57), sway * Math.sin(t * 3.1));
      });
      b.tube(line, (t) => by(level, 0.0075, 0.009, 0.009) - 0.003 * t, 3, 'stalk', { light: [0.6, 1], flex: 0.75 });
      const top = line[steps]!;
      const long = between(r, 0.4, 0.52) * (k ? 0.9 : 1);
      for (let q = 0; q < by(level, 4, 2, 0); q++) strand(b, r, top, long * between(r, 0.84, 1.06), by(level, 0.056, 0.07, 0), 'tuft', by(level, 6, 3, 1), { light: [0.86, 1.16] }, 0.05);
      if (level === 0) for (let q = 0; q < 2; q++) strand(b, r, plus(top, UP, long * 0.3), long * between(r, 0.8, 1.1), 0.014, 'wisp', 5, { flutter: 1.3 }, 0.12);
    }
    rosette(b, r, by(level, 9, 4, 0), v(0, 0, 0), 0.24, 0.13, 0.04, 'felt', 2, {}, false);
  },
};
const felts: Form = {
  variants: [4, 3, 2],
  make(b, level, r) {
    if (level === 2) return void dome(b, r, 'rosettes', 1, 0.8, { light: [0.9, 1.05] }, true);
    rosette(b, r, by(level, 9, 4, 0), v(0, 0, 0), 0.62, 0.95, by(level, 0.2, 0.27, 0), 'felt', 2, { light: [0.42, 1.08] }, level === 0);
  },
};
/** Groundsel, as tall as a cottage: a trunk in the felt of its dead leaves, parted in two or three, on each a rosette, and out of every rosette its hair goes up. */
const groundsel: Form = {
  variants: [4, 3, 2], casts: true,
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['grounds'], 2, 0.3, 1.02, 0.02, 2, { light: [0.66, 1.06], flutter: 0.5 }, 0.05);
    const arms = 2 + Math.floor(r() * 1.99);
    const from = r() * 6.28;
    for (let k = 0; k < arms; k++) {
      const yaw = from + (k / arms) * 6.28 + (r() - 0.5) * 0.7;
      const [out, high] = [between(r, 0.1, 0.2), between(r, 0.4, 0.58)];
      const line = [0, 0.24, 0.5, 0.78, 1].map((t) => plus(v(0, high * t - 0.02, 0), bearing(yaw), out * Math.sin(Math.min(1.57, t * 1.9))));
      b.tube(line, (t) => 0.038 - 0.006 * t, by(level, 6, 4, 3), 'bark', { light: [0.62, 1], flex: 0.3, v: [0, 1] });
      const top = line[4]!;
      rosette(b, r, by(level, 15, 8, 0), plus(top, UP, -0.03), 0.17, 0.15, by(level, 0.03, 0.044, 0), 'felt', by(level, 4, 2, 1), { light: [0.5, 1.08] }, level === 0);
      for (let q = 0; q < by(level, 4, 2, 0); q++) strand(b, r, plus(top, UP, 0.02), between(r, 0.3, 0.4), 0.05, 'plume', by(level, 6, 3, 1), {}, 0.03);
    }
  },
};
const spikes: Form = {
  variants: [4, 3, 2], uneven: 0.03,
  make(b, level, r) {
    if (level === 2) return void stand(b, r, ['ices'], 2, 0.5, 1, 0, 1, { light: [0.8, 1.06], flex: 0, flutter: 0 });
    const n = by(level, 8, 5, 0);
    for (let k = 0; k < n; k++) {
      const [a, d] = [k * 2.4, 0.36 * Math.sqrt(k / n)];
      const high = k ? between(r, 0.25, 0.75) : 1;
      const at = plus(v(0, -0.03, 0), bearing(a), d);
      b.tube([at, plus(plus(at, UP, high * 0.5), bearing(a), d * 0.12), plus(plus(at, UP, high), bearing(a), d * 0.3)], (t) => (0.035 + 0.045 * high) * (1 - 0.98 * t) + 0.001, by(level, 3, 2, 2), 'spike', { light: [0.84, 1.14], flex: 0, flutter: 0, u: [0.3, 0.62] });
    }
  },
};
const beard: Form = {
  variants: [3, 2, 2],
  make(b, level, r) { stand(b, r, ['beard'], by(level, 3, 2, 2), 0.28, 1, 0.1, by(level, 3, 2, 1), { light: FOOT, flutter: 0.8 }); },
  drape: draped({ cell: 'beard', half: [0.34, 0.16], sprays: 7, out: 0.34, part: { u: [0, 0.5], v: [0.2, 1] } }),
};

export const CLOUD_SUMMIT_FORMS: Family = {
  region: 'cloud_summit', sheet: SHEET, paint,
  forms: { cushion, moss, rosettes, drifted, grass, silver, lotus, catkins, tassel, felts, groundsel, spikes, beard },
  tones: [[1, 0.97, 0.9], [0.9, 0.94, 0.96]] as readonly [RGB, RGB],
};
