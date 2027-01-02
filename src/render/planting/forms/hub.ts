/**
 * The university's plants (2027-01-01; docs/FLORA.md, "The university's planting plan"): a kept garden let go, in late October. One family: what was clipped round and has outgrown its clipping (box, copper
 * beech, yew, each with long shoots standing out of it), leaves laid flat over one another (ivy, fallen elm and oak), and on thin stems small round things (daisies of many rays, honesty's silver pennies,
 * rose hips, snowberries). Near-black green, old gold and bronze; white and a pale blue for blossoms. Painted on one sheet, and put together one unit high (planting/sprout.ts). Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type Point, type RGB } from '../brush';
import { draped } from '../drape';
import type { Family, Form } from '../family';
import { bearing, plus, stemLine, unit, v } from '../sprout';
import { along, between, crossed, filled, laid, leafOf, round, UP, type Outline, type Tones } from './handy';

const IVY: Tones = [hex('#1a2118'), hex('#455038'), hex('#949c78')];
const BOX: Tones = [hex('#171e13'), hex('#45502f'), hex('#98a26a')];
const YEW: Tones = [hex('#161d16'), hex('#3d4a33'), hex('#a0a87a')];
/** The golden one, which they planted to be cut into shapes: a dark shape is not seen at night at all. */
const GILT: Tones = [hex('#2f331d'), hex('#878a47'), hex('#d9d796')]; // (golden yew is green under its gold: all gold, it was thatch)
const LAWN: Tones = [hex('#2c351d'), hex('#6a7040'), hex('#aaa66c')];
const SEED: Tones = [hex('#403f25'), hex('#857848'), hex('#cdba82')];
/** Little bluestem, which is blue for three weeks and the colour of a fox from October until the snow. */
const FOX: Tones = [hex('#452b1c'), hex('#b07c4a'), hex('#ebcb9a')];
const COPPER: Tones = [hex('#4a2a1b'), hex('#98603c'), hex('#d4a478')];
const EMBER: Tones = [hex('#38201a'), hex('#7c4030'), hex('#b98258')];
const GOLD: Tones = [hex('#77602f'), hex('#bb9a56'), hex('#e8d7a2')];
const SAGE: Tones = [hex('#2b3326'), hex('#5f6a4c'), hex('#a5a982')];
const [PALEGOLD, OLDGOLD, RUSSET, DUN] = [hex('#dcc283'), hex('#b98c3e'), hex('#8f5433'), hex('#6d503a')];
const [WHITE, SHADE, BLUE, DUSKBLUE, EYE] = [hex('#f1eee2'), hex('#b9b8b2'), hex('#a6b9de'), hex('#6c80b0'), hex('#c4923a')];
const [BRONZE, AMBER, WINE, CREAM] = [hex('#a8632f'), hex('#d39b50'), hex('#74302a'), hex('#eddcb2')];
const [HIP, HIPDARK, HIPLIGHT] = [hex('#8c3f2a'), hex('#54281e'), hex('#cf9c6c')];
const [PEARL, PEARLDARK] = [hex('#eae8de'), hex('#a5a598')];
const [STEM, TWIG, BARK] = [hex('#8a7a58'), hex('#5d4c3c'), hex('#453a33')];

const ivyLeaf = leafOf(IVY, 0);
const boxLeaf = leafOf(BOX, 0);
const yewLeaf = leafOf(YEW, 0);
const giltLeaf = leafOf(GILT, 0);
const lawn = leafOf(LAWN, 0);
const seed = leafOf(SEED, 0);
const copper = leafOf(COPPER, 9);
const ember = leafOf(EMBER, 0);
const gold = leafOf(GOLD, 0);
const sage = leafOf(SAGE);

/** A five-lobed leaf from its stalk at `at`, its veins pale: the ivy's, and (three great lobes) the creeper's. */
function lobed(p: Pen, r: Rng, at: Point, turn: number, size: number, paint: Paint, vein: RGB, three = false, lies = true): void {
  const lobes: readonly (readonly [number, number, number])[] = three
    ? [[-0.72, 0.78, 0.24], [0.72, 0.78, 0.24], [0, 1, 0.3]]
    : [[-1.75, 0.44, 0.2], [1.75, 0.44, 0.2], [-0.86, 0.74, 0.22], [0.86, 0.74, 0.22], [0, 1, 0.27]];
  const own = between(r, 0.86, 1.12);
  if (lies) for (const [way, long, wide] of lobes) p.petal([at[0] + 1.5, at[1] - 2], turn + way, size * long * 1.05, size * wide * 1.15, () => [0.05, 0.05, 0.045], 0, 0.36, 0.62);
  for (const [way, long, wide] of lobes) {
    const w = way * own + (r() - 0.5) * 0.14;
    p.petal(at, turn + w, size * long * between(r, 0.92, 1.05), size * wide, paint, 0, 0.36, 0.62);
  }
  if (size > 15) for (const [way, long] of lobes) p.stroke([at, [at[0] + Math.sin(turn + way) * size * long * 0.72, at[1] + Math.cos(turn + way) * size * long * 0.72]], tapered(0.9, 0.3), () => vein, 0.55);
}

const lone = (p: Pen, ...q: Parameters<Pen['petal']>): void => void p.petal(...q);

/** An elm's leaf as it fell: pointed, a little lopsided, its edge toothed. */
function elmLeaf(p: Pen, r: Rng, at: Point, turn: number, long: number, c: RGB, lies = true): void {
  const bend = (r() - 0.5) * 0.4;
  (lies ? laid : lone)(p, at, turn, long, long * 0.3, (t, s) => {
    const vein = Math.abs(((t * 8 - Math.abs(s) * 1.1 + 9) % 1) - 0.5) < 0.14 || Math.abs(s) < 0.07;
    return lit(mixed(c, DUN, 0.55 * Math.max(0, Math.abs(s) - 0.4)), (vein ? 0.8 : 1) * (s > 0 ? 1.06 : 0.88) * (Math.abs(s) > 0.84 && Math.sin(t * 60) > 0 ? 0.6 : 1));
  }, bend, 0.45, 0.4);
}
/** An oak's: round lobes to both sides of its rib. */
function oakLeaf(p: Pen, r: Rng, at: Point, turn: number, long: number, c: RGB, lies = true): void {
  const line = bow(at, [at[0] + Math.sin(turn) * long, at[1] + Math.cos(turn) * long], (r() - 0.5) * 0.24, 10);
  const half = (t: number): number => long * (0.1 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 1.02)) + 0.085 * Math.sin(t * 21)) * Math.min(1, (1 - t) * 9 + 0.2);
  if (lies) p.stroke(line.map(([x, y]) => [x + 1.6, y - 2.2] as const), (t) => half(t) * 1.08, () => [0.05, 0.045, 0.04]);
  p.stroke(line, half, (t, s) => lit(mixed(c, DUN, 0.5 * Math.abs(s) ** 2), (Math.abs(s) < 0.1 ? 1.24 : Math.abs(((t * 3.4 - Math.abs(s) * 0.6 + 9) % 1) - 0.5) < 0.1 ? 1.14 : 1) * (s > 0 ? 1.05 : 0.86)));
}
const fallen = (r: Rng): RGB => {
  const k = r();
  return lit(k < 0.46 ? mixed(OLDGOLD, PALEGOLD, r() * 0.7) : k < 0.78 ? mixed(RUSSET, OLDGOLD, r() * 0.35) : mixed(DUN, RUSSET, r() * 0.5), between(r, 0.78, 1.08));
};
const letFall = (p: Pen, r: Rng, at: Point, turn: number, long: number): void => (r() < 0.62 ? elmLeaf : oakLeaf)(p, r, at, turn, long, fallen(r));

/** A daisy of many narrow rays about a gold eye, seen from before it or (`flat` under 1) from a little above. */
function daisy(p: Pen, r: Rng, c: Point, size: number, body: RGB, edge: RGB, k = 1): void {
  const n = 13 + Math.floor(r() * 5);
  const squash = between(r, 0.62, 1);
  const lean = r() * 6.28;
  for (const ring of [0, 1]) for (let q = 0; q < n; q++) {
    if (r() < 0.06) continue; // (one is gone)
    const a = ((q + ring * 0.5 + (r() - 0.5) * 0.3) / n) * Math.PI * 2;
    const own = size * (ring ? 0.86 : 1) * between(r, 0.84, 1.04) * (1 - (1 - squash) * Math.abs(Math.cos(a - lean)));
    p.petal(c, a, own, size * 0.115, (t) => lit(mixed(edge, body, Math.min(1, t * 1.7)), k * (ring ? 1 : 0.84)), (r() - 0.5) * 0.14, 0.62, 0.5);
  }
  p.disc(c, size * 0.24, (out) => lit(mixed(EYE, DUN, out * 0.7), 1.1 * k), squash);
}

/** A chrysanthemum: petals over petals, drawn in to its heart. */
function mum(p: Pen, r: Rng, c: Point, size: number, body: RGB, heart: RGB, k = 1): void {
  for (const [q, n, tone] of [[1, 17, 0.72], [0.8, 15, 0.86], [0.58, 12, 1], [0.34, 8, 1.1]] as const) for (let i = 0; i < n; i++) {
    const a = ((i + (r() - 0.5) * 0.4) / n) * Math.PI * 2 + q * 9;
    p.petal(c, a, size * q * between(r, 0.86, 1.05), size * 0.13, (t) => lit(mixed(heart, body, t ** 0.7), k * tone * (0.8 + 0.28 * t)), (r() - 0.5) * 0.3, 0.66, 0.5);
  }
}

const SIZES = {
  turf: [256, 128], turftop: [256, 256], seedA: [256, 256], seedB: [256, 256], foxgrass: [256, 256], leafbed: [256, 256], elmleaf: [128, 128], oakleaf: [128, 128], ivymat: [256, 256], ivyleaf: [128, 128],
  box: [256, 256], boxspray: [128, 128], whip: [64, 256], boxside: [256, 256], yew: [256, 256], yewspray: [128, 256], gilt: [256, 256], giltspray: [128, 256], yewside: [256, 512], cakeside: [256, 512], ballside: [256, 512], beech: [256, 256], beechspray: [128, 128], beechside: [256, 256],
  asterwhite: [256, 256], asterblue: [256, 256], daisywhite: [128, 128], daisyblue: [128, 128], tansy: [256, 256], buttons: [128, 128], mums: [256, 256], mumbronze: [128, 128], mumcream: [128, 128],
  hipcane: [128, 512], hips: [128, 128], snow: [256, 256], honesty: [256, 512], penny: [128, 128], funkia: [128, 256], funkiaside: [256, 128], caps: [256, 128], ivy: [256, 512], creeper: [256, 512], stem: [32, 256], bark: [64, 256],
} as const;
const SHEET = layOut(SIZES);

/** A spray of small leaves off one twig and its side twigs, standing up from the middle of its cell's foot. */
function spray(p: Pen, r: Rng, twigs: number, leaves: number, long: number, wide: number, paint: (k: number) => Paint, span = 1.15): void {
  for (let k = 0; k < twigs; k++) {
    const a = twigs === 1 ? 0 : ((k / (twigs - 1)) * 2 - 1) * span + (r() - 0.5) * 0.3;
    const reach = p.h * between(r, 0.62, 0.95) * (1 - 0.22 * Math.abs(a));
    const line = bow([p.w / 2, 2], [p.w / 2 + Math.sin(a) * reach * (p.w / p.h) * 0.62, 2 + Math.cos(a * 0.8) * reach], a * -0.12, 10);
    p.stroke(line, tapered(p.w / 90, 0.6), () => TWIG);
    for (let i = 1; i <= leaves; i++) {
      const { at, way } = along(line, 0.14 + (0.86 * (i + (r() - 0.5) * 0.6)) / leaves);
      for (const s of [-1, 1]) if (r() > 0.1) laid(p, at, way + s * between(r, 0.5, 1.25), long * between(r, 0.7, 1.15) * (1 - 0.3 * (i / leaves)), wide * between(r, 0.85, 1.15), paint(between(r, 0.72, 1.12) * (0.8 + 0.25 * (i / leaves))));
    }
  }
}

/** What a close-clipped thing is covered with: leaves over leaves, those of this year pale. */
function shell(p: Pen, r: Rng, many: number, long: number, wide: number, paint: ReturnType<typeof leafOf>, dark: RGB, pale: number): void {
  filled(p, (t, s) => lit(dark, 0.85 + 0.2 * Math.sin(t * 40 + s * 9)));
  for (let k = 0; k < many; k++) {
    const front = k / many;
    const own = r() < pale && front > 0.6;
    p.petal([between(r, -4, p.w + 4), between(r, -6, p.h - 2)], (r() - 0.5) * 2.6, long * between(r, 0.7, 1.2), wide * between(r, 0.8, 1.2), own ? paint(between(r, 0.9, 1.15), 0.5, 1) : paint(between(r, 0.55, 0.8) + 0.4 * front, 0.1, 0.62));
  }
}
/** The same seen whole, from beside it: a round, and what stands out of it. */
function shellSide(p: Pen, r: Rng, line: Outline, many: number, long: number, wide: number, paint: ReturnType<typeof leafOf>, dark: RGB, whips: number): void {
  const [cx, h] = [p.w / 2, p.h * 0.88];
  const span = (up: number): number => { // how far it reaches to either side at a height
    let out = 0;
    for (let q = 0; q < 24; q++) {
      const [[o0, u0], [o1, u1]] = [line(q / 24), line((q + 1) / 24)];
      if (u0 <= up && u1 >= up) out = Math.max(out, o0 + (o1 - o0) * ((up - u0) / Math.max(1e-6, u1 - u0)));
    }
    return up < 0.02 ? line(0.02)[0] : out;
  };
  const top = line(1)[1];
  for (let y = 0; y < top * h; y += 2) {
    const out = span(y / h);
    if (out > 0) p.stroke([[cx - out * h * 0.84, y], [cx + out * h * 0.84, y]], () => 2, () => dark);
  }
  for (let k = 0; k < whips; k++) {
    const up = top * between(r, 0.5, 0.98);
    const s = r() < 0.5 ? -1 : 1;
    const a: Point = [cx + s * span(up) * h * 0.85 * r() ** 0.5, up * h];
    const b: Point = [Math.min(p.w - 6, Math.max(6, a[0] + s * between(r, 2, 20))), Math.min(p.h - 3, a[1] + between(r, 18, 46))];
    const twig = bow(a, b, s * -0.1, 6);
    p.stroke(twig, tapered(1.2, 0.5), () => TWIG);
    for (let i = 0; i < 7; i++) for (const q of [-1, 1]) {
      const { at, way } = along(twig, 0.2 + 0.8 * (i / 7));
      p.petal(at, way + q * 0.8, long * 0.8, wide * 0.8, paint(between(r, 0.8, 1.15), 0.4, 1));
    }
  }
  for (let k = 0; k < many; k++) {
    const up = top * (1 - r() ** 1.15);
    const q = (r() * 2 - 1) * 1.03;
    const full = Math.sqrt(Math.max(0, 1 - Math.min(1, q * q)));
    p.petal([cx + q * span(up) * h, up * h], (r() - 0.5) * 2.4 + q * 0.9, long * between(r, 0.7, 1.2), wide * between(r, 0.8, 1.2), paint((0.44 + 0.3 * full + 0.36 * (up / top)) * between(r, 0.82, 1.16), 0.1, r() < 0.14 ? 1 : 0.68));
  }
}

/** The outlines shears gave them. */
const PILLOW: Outline = (t) => [0.5 * Math.sin(Math.min(1, 1.18 - t * 1.18 + 0.0) * (Math.PI / 2)) ** 0.5 * (t < 0.1 ? 0.86 + 1.4 * t : 1), 0.84 * Math.sin(t * (Math.PI / 2)) ** 0.62];
/** A hedge's: upright sides and a flat top, half as broad again as it is high, so that each runs into the next (as broad as high it was a row of balls from above). */
const HEDGE: Outline = (t) => (t < 0.55 ? [0.74 * (t < 0.06 ? 0.88 : 1) * (1 + 0.05 * Math.sin(t * 9)), 0.8 * (t / 0.55)] : [0.77 * (1 - ((t - 0.55) / 0.45) ** 1.9), 0.8 + 0.09 * Math.sin(((t - 0.55) / 0.45) * 1.57)]);
/** A beehive. */
const HIVE: Outline = (t) => [0.31 * (1 - t ** 2.6) ** 0.62 * (t < 0.1 ? 0.84 + 1.6 * t : 1), 0.9 * t ** 0.86];
const CONE: Outline = (t) => [0.27 * (1 - t) ** 0.72 * (t < 0.07 ? 0.8 + 3 * t : 1), 0.93 * t];
/**
 * What was somebody's pride: cushions of leaf on a stem, a hand of bare trunk between each and the next; a ball on a ball; both out of true since nobody came with the shears. Each storey is a round of its own
 * on the bare stem (2027-01-02: drawn as one skin from the foot to the crown they had cones of stretched leaf between thin plates, and were taken for fountains of stone).
 */
interface Storey {
  readonly wide: number;
  readonly foot: number;
  readonly deep: number;
}
const PLATES: readonly Storey[] = [{ wide: 0.34, foot: 0.17, deep: 0.3 }, { wide: 0.245, foot: 0.53, deep: 0.225 }, { wide: 0.15, foot: 0.81, deep: 0.19 }]; // (as deep as half their breadth, and three: four thin ones were a pagoda, or a fountain's basins)
const BALLS: readonly Storey[] = [{ wide: 0.33, foot: 0.17, deep: 0.47 }, { wide: 0.185, foot: 0.71, deep: 0.28 }];
/** A cushion's outline: drawn in below, full at its rim, rounded over; and a ball's. */
const CUSHION: Outline = (t) => [Math.max(0.02, Math.sin(Math.PI * (0.12 + 0.88 * t)) ** 0.5 * (t < 0.3 ? 0.9 : 1)), t < 0.3 ? 0.1 - 0.33 * t : 1 - (1 - (t - 0.3) / 0.7) ** 1.7];
const BALL: Outline = (t) => [Math.max(0.02, Math.sin(Math.PI * Math.min(0.995, 0.06 + 0.94 * t)) ** 0.72), 0.5 - 0.5 * Math.cos(Math.PI * t)];
const storeyLine = ({ wide, foot, deep }: Storey, line: Outline): Outline => (t) => [line(t)[0] * wide, foot + line(t)[1] * deep];
/** All of them seen as one, for the picture from beside it: between two storeys there is the stem. */
const storeyed = (of: readonly Storey[], line: Outline): Outline => (t) => {
  const k = Math.min(of.length - 1, Math.floor(t * of.length + 1e-6));
  const u = t * of.length - k;
  const at = storeyLine(of[k]!, line)(Math.min(1, Math.max(0, (u - 0.05) / 0.9)));
  return u < 0.05 || (u > 0.95 && k < of.length - 1) ? [0.024, at[1]] : at;
};
const TIERS: Outline = (t) => { // a drum, a handbreadth of bare stem, and a cone that was set on it
  if (t <= 0.5) return [[0.27, 0.31, 0.31, 0.26, 0.09][Math.round(t * 8)]!, [0, 0.14, 0.34, 0.42, 0.44][Math.round(t * 8)]!];
  const q = (t - 0.5) / 0.5;
  return [[0.09, 0.22, 0.19, 0.11, 0.015][Math.round(q * 4)]!, [0.49, 0.53, 0.66, 0.82, 0.93][Math.round(q * 4)]!];
};

function paint(b: Brush): void {
  const r = createRng(18901);
  b.wither = mixed(DUN, OLDGOLD, 0.3);
  { // a lawn a fortnight past its last mowing, and the clover in it
    const p = b.pen('turf');
    for (let k = 0; k < 190; k++) { // (even along its foot, thin at both its ends)
      const x = 128 + (r() * 2 - 1) * 120;
      const high = between(r, 34, 92) * (1 - 0.55 * Math.abs((x - 128) / 128) ** 3);
      p.stroke(bow([x, -2], [Math.min(250, Math.max(6, x + (r() - 0.5) * 46)), high], (r() - 0.5) * 0.5, 6), (t) => 2.1 * (1 - t) ** 0.6 + 0.3, lawn(0.66 + 0.42 * (k / 190), 0.05, between(r, 0.55, 1)));
    }
    for (let k = 0; k < 16; k++) {
      const c: Point = [between(r, 12, 244), between(r, 34, 78)];
      p.stroke([[c[0] + (r() - 0.5) * 8, 0], c], () => 0.9, () => lit(LAWN[1], 0.8));
      for (const a of [-1.9, 0.2, 2]) p.petal(c, a + (r() - 0.5) * 0.4, 11, 5, lawn(0.95, 0.25, 0.62), 0, 0.6, 0.5);
    }
    const q = b.pen('turftop');
    for (let k = 0; k < 900; k++) {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 116];
      q.petal([128 + Math.sin(a) * d, 128 + Math.cos(a) * d], r() * 6.28, between(r, 9, 22), 1.9, lawn(between(r, 0.6, 1.02), 0.15, between(r, 0.5, 1)), (r() - 0.5) * 0.6);
    }
    for (let k = 0; k < 9; k++) letFall(q, r, [between(r, 50, 200), between(r, 50, 200)], r() * 6.28, between(r, 15, 21));
  }
  for (const [name, many] of [['seedA', 13], ['seedB', 10]] as const) { // bent-grass gone to seed: a sward, straw over what is still green in it, and over that the stems, each with a haze of seeds
    const p = b.pen(name);
    for (let k = 0; k < 92; k++) {
      const front = k / 92;
      const x = 256 * ((r() + r()) / 2 * 0.5 + r() * 0.5);
      const reach = (r() - 0.32) * 74; // (all of it leans a little the one way)
      const high = between(r, 62, 148) * (1 - 0.25 * front);
      p.stroke(bow([x, -2], [x + reach, high], (reach > 0 ? -1 : 1) * between(r, 0.08, 0.26), 9), (t) => 2.9 * (1 - t) ** 0.6 + 0.35, (r() < 0.3 ? lawn : seed)((0.62 + 0.44 * front) * between(r, 0.84, 1.1), 0.05, between(r, 0.55, 0.92)));
    }
    for (let k = 0; k < many; k++) {
      const x = 14 + 228 * ((k + r()) / many);
      const top: Point = [Math.min(238, x + between(r, 2, 34)), between(r, 138, 226)];
      const line = bow([x - 6, -2], top, -0.07, 14);
      const m = between(r, 0.84, 1.1);
      p.stroke(line, tapered(1.2, 0.6), () => lit(SEED[1], m));
      for (let i = 0; i < 17; i++) { // (each of its branches thinner than a hair, and a grain at the end of it)
        const t = 0.54 + 0.46 * ((i + r() * 0.8) / 17);
        const { at, way } = along(line, t);
        const s = r() < 0.5 ? 1 : -1;
        const long = (40 * (1.04 - t) * 1.6 + 4) * between(r, 0.6, 1.15);
        const turn = way + s * between(r, 0.4, 0.95);
        const end: Point = [at[0] + Math.sin(turn) * long, at[1] + Math.cos(turn) * long];
        p.stroke(bow(at, end, s * -0.15, 4), () => 0.5, () => lit(SEED[1], m * 0.95));
        for (const u of [1, 0.66]) p.petal([at[0] + (end[0] - at[0]) * u, at[1] + (end[1] - at[1]) * u], turn + (r() - 0.5), between(r, 5, 8), 1.6, () => lit(mixed(SEED[2], RUSSET, between(r, 0.1, 0.42)), m * between(r, 0.84, 1.06)));
      }
    }
  }
  { // a bunch of bluestem: stiff from the foot, and each stem's upper half hung with its white hairs
    const p = b.pen('foxgrass');
    const fox = leafOf(FOX, 0);
    for (let k = 0; k < 78; k++) {
      const [front, side] = [k / 78, r() * 2 - 1];
      const long = between(r, 0.58, 0.96) * (1 - 0.24 * side * side) * (1 - 0.34 * front);
      const top: Point = [128 + side * between(r, 54, 112), 256 * long];
      const line = bow([128 + side * 17, -2], top, side * -0.16 - 0.04, 11);
      const paint = fox(between(r, 0.6, 1.04) * (0.68 + 0.4 * front), 0, between(r, 0.72, 1));
      p.stroke(line, (t) => 3 * (1 - t) ** 0.55 + 0.5, (t, s) => lit(paint(t, s), 0.5 + 0.72 * Math.min(1, t * 1.5)));
      if (k % 4 === 1) for (let i = 0; i < 6; i++) {
        const q = along(line, 0.6 + 0.07 * i);
        p.petal(q.at, q.way + (i % 2 ? 0.5 : -0.5), between(r, 7, 12), 1.9, () => lit(mixed(FOX[2], WHITE, 0.4), between(r, 0.72, 0.94)));
      }
    }
  }
  { // what the elms and the oaks let fall, as it lies
    const p = b.pen('leafbed');
    for (let k = 0; k < 470; k++) { // (a heap in the middle, and leaves that lie singly out from it: with a rim to them, a bed of these ended in a line over the paving and showed black holes between)
      const [a, d] = [r() * Math.PI * 2, k % 4 === 0 ? 70 + 42 * r() ** 1.3 : Math.sqrt(r()) * 82];
      const ragged = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7);
      letFall(p, r, [128 + Math.sin(a) * d * ragged, 128 + Math.cos(a) * d * ragged], r() * 6.28, between(r, 16, 27));
    }
  }
  elmLeaf(b.pen('elmleaf'), r, [60, 6], 0.06, 116, mixed(OLDGOLD, PALEGOLD, 0.4), false);
  oakLeaf(b.pen('oakleaf'), r, [66, 5], -0.04, 117, RUSSET, false);
  { // ivy along the ground
    const p = b.pen('ivymat');
    for (let k = 0; k < 9; k++) p.stroke(bow([128, 128], [128 + Math.sin(k * 0.7) * 112, 128 + Math.cos(k * 0.7) * 112], (r() - 0.5) * 0.7, 10), () => 1.3, () => TWIG);
    for (let k = 0; k < 150; k++) {
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * 100];
      lobed(p, r, [128 + Math.sin(a) * d, 128 + Math.cos(a) * d], a + (r() - 0.5) * 2.2, between(r, 19, 31), ivyLeaf(between(r, 0.68, 1.15), 0.2, between(r, 0.6, 0.95)), mixed(IVY[2], PEARL, 0.25));
    }
  }
  lobed(b.pen('ivyleaf'), r, [64, 44], 0, 78, ivyLeaf(1.06, 0.22, 0.9), mixed(IVY[2], PEARL, 0.3), false, false);
  shell(b.pen('box'), r, 1900, 11, 3.5, boxLeaf, lit(BOX[0], 0.75), 0.2);
  spray(b.pen('boxspray'), r, 5, 9, 15, 4.6, (k) => boxLeaf(k, 0.3, 1));
  { // one shoot that no one has cut
    const p = b.pen('whip');
    const line = bow([28, -2], [36, 252], 0.04, 12);
    p.stroke(line, tapered(2, 0.8), () => mixed(TWIG, BOX[1], 0.4));
    for (let k = 0; k < 20; k++) for (const s of [-1, 1]) {
      const { at, way } = along(line, 0.06 + 0.94 * (k / 20));
      if (r() > 0.08) p.petal(at, way + s * between(r, 0.5, 1.05), 24 * (1 - 0.5 * (k / 20)) * between(r, 0.8, 1.1), 5.6 * (1 - 0.3 * (k / 20)), boxLeaf(between(r, 0.85, 1.15), 0.3, 1));
    }
  }
  shellSide(b.pen('boxside'), r, PILLOW, 1100, 12, 3.8, boxLeaf, lit(BOX[0], 0.8), 15);
  for (const [cell, needle, dark] of [['yew', yewLeaf, YEW[0]], ['gilt', giltLeaf, GILT[0]]] as const) { // yew: flat combs of needles, drooping
    const p = b.pen(cell);
    filled(p, (t, s) => lit(dark, 0.75 + 0.2 * Math.sin(t * 31 + s * 7)));
    for (let k = 0; k < 250; k++) {
      const at: Point = [between(r, -6, 262), between(r, 10, 262)];
      const a = Math.PI + (r() - 0.5) * 1.7;
      const long = between(r, 26, 46);
      const m = 0.5 + 0.55 * (k / 250);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
        const t = i / 9;
        p.petal([at[0] + Math.sin(a) * long * t, at[1] + Math.cos(a) * long * t], a + s * 0.85, 9.5 * (1 - 0.4 * t), 1.5, needle(m * (s > 0 ? 1.08 : 0.86), 0.15 + 0.4 * t, 0.55 + 0.45 * t));
      }
    }
  }
  for (const [cell, needle] of [['yewspray', yewLeaf], ['giltspray', giltLeaf]] as const) { // and one comb of it, which has grown out
    const p = b.pen(cell);
    for (const [a, reach] of [[-0.5, 180], [0.52, 190], [-0.16, 226], [0.13, 246]] as const) {
      const line = bow([64, 0], [64 + Math.sin(a) * reach * 0.62, Math.cos(a) * reach], a * -0.1, 10);
      p.stroke(line, tapered(2, 0.7), () => TWIG);
      for (let i = 1; i < 26; i++) for (const s of [-1, 1]) {
        const { at, way } = along(line, i / 26);
        p.petal(at, way + s * 0.95, 24 * (1 - 0.45 * (i / 26)) * between(r, 0.86, 1.1), 2.4, needle(between(r, 0.78, 1.12), 0.2, 0.5 + 0.5 * (i / 26)));
      }
    }
  }
  shellSide(b.pen('yewside'), r, (t) => [CONE(t)[0] * 1.02, CONE(t)[1]], 1900, 15, 2.8, yewLeaf, lit(YEW[0], 0.8), 20);
  shellSide(b.pen('cakeside'), r, storeyed(PLATES, CUSHION), 1900, 15, 2.8, giltLeaf, lit(GILT[0], 0.8), 26);
  shellSide(b.pen('ballside'), r, storeyed(BALLS, BALL), 1900, 15, 2.8, giltLeaf, lit(GILT[0], 0.8), 26);
  shell(b.pen('beech'), r, 1250, 17, 5.8, copper, lit(COPPER[0], 0.5), 0.3);
  spray(b.pen('beechspray'), r, 5, 7, 20, 6.4, (k) => copper(k, 0.2, 1), 1);
  shellSide(b.pen('beechside'), r, PILLOW, 1300, 15, 5.2, copper, lit(COPPER[0], 0.55), 12);
  // (2027-01-02: as white as paper, head by head over the whole of it, a bed of them was the brightest thing in the land after the lantern's flame, and flat. They are of the night they stand in, thinner, and dark down among the stems.)
  for (const [name, one, body, edge] of [['asterwhite', 'daisywhite', lit(WHITE, 0.74), lit(SHADE, 0.66)], ['asterblue', 'daisyblue', lit(BLUE, 0.8), lit(DUSKBLUE, 0.84)]] as const) {
    const p = b.pen(name);
    const heads: Point[] = [];
    for (let k = 0; k < 11; k++) { // stems that branch and branch again, each end a daisy
      const x = 128 + (k - 5) * 10;
      const top: Point = [128 + (k - 5) * 20 + (r() - 0.5) * 20, between(r, 168, 226)];
      const line = bow([x * 0.5 + 64, -2], top, (5 - k) * 0.016, 10);
      p.stroke(line, tapered(2, 0.9), () => lit(mixed(STEM, SAGE[1], 0.5), 0.8));
      for (let i = 0; i < 11; i++) {
        const { at, way } = along(line, 0.12 + 0.7 * (i / 11));
        p.petal(at, way + (i % 2 ? 1 : -1) * between(r, 0.6, 1.3), between(r, 17, 30), 3, sage(between(r, 0.7, 1), 0.1, 0.9), 0, 0.4, 0.3);
      }
      heads.push(top);
      for (let i = k % 2; i < 4; i += k % 2 ? 1 : 2) {
        const { at, way } = along(line, 0.58 + 0.13 * i);
        const s = i % 2 ? 1 : -1;
        const end: Point = [Math.min(242, Math.max(14, at[0] + Math.sin(way + s * 0.8) * between(r, 18, 38))), Math.min(240, at[1] + between(r, 18, 40))];
        p.stroke(bow(at, end, s * -0.15, 5), () => 0.8, () => lit(STEM, 0.85));
        heads.push(end);
      }
    }
    for (const h of heads) daisy(p, r, h, between(r, 8.5, 13.5), body, edge, between(r, 0.62, 1.06) * (0.5 + 0.5 * Math.min(1, h[1] / 205)));
    daisy(b.pen(one), r, [64, 64], 60, body, edge);
  }
  { // tansy, out of some physic garden long ago: leaves like a fern's, and flat heads of buttons, half of them gone brown
    const button = (p: Pen, at: Point, size: number, k: number): void => {
      const own = r();
      const c = own < 0.66 ? mixed(hex('#d6a94a'), hex('#e9c876'), r() * 0.7) : own < 0.86 ? OLDGOLD : mixed(OLDGOLD, DUN, 0.7);
      p.disc([at[0] + 0.8, at[1] - size * 0.5], size * 1.06, () => [0.1, 0.08, 0.05], 0.72);
      p.disc(at, size, (out, turn) => lit(mixed(c, RUSSET, 0.5 * Math.max(0, out - 0.62)), k * (1.06 - 0.2 * Math.max(0, -Math.cos(turn)) * out - (out < 0.3 ? 0.12 : 0))), 0.72);
    };
    const p = b.pen('tansy');
    for (let k = 0; k < 9; k++) {
      const top: Point = [128 + (k - 4) * 24 + (r() - 0.5) * 16, between(r, 168, 222) - 2.4 * Math.abs(k - 4) ** 1.5];
      const line = bow([128 + (k - 4) * 8, -2], top, (4 - k) * 0.018, 10);
      p.stroke(line, tapered(2.1, 1.1), () => lit(mixed(STEM, TWIG, 0.4), 0.85));
      for (let i = 0; i < 9; i++) {
        const { at, way } = along(line, 0.06 + 0.7 * (i / 9));
        const s_ = i % 2 ? 1 : -1;
        const long = between(r, 26, 44) * (1 - 0.3 * (i / 9));
        const leaf = bow(at, [at[0] + Math.sin(way + s_ * 1.15) * long, at[1] + Math.cos(way + s_ * 1.15) * long - 5], s_ * -0.18, 7);
        const tone = sage(between(r, 0.66, 1), 0.1, 0.8);
        p.stroke(leaf, () => 0.9, tone);
        for (let q = 1; q < 8; q++) for (const side of [-1, 1]) {
          const at_ = along(leaf, q / 8);
          p.petal(at_.at, at_.way + side * 1.05, 11 * (1 - 0.5 * (q / 8)), 1.9, r() < 0.12 ? gold(0.8) : tone);
        }
      }
      for (let i = 0; i < 13; i++) { // (all of a head at one height, as on a table)
        const end: Point = [Math.min(246, Math.max(10, top[0] + ((i / 12) * 2 - 1) * 21 + (r() - 0.5) * 5)), Math.min(246, top[1] + between(r, 1, 11) + 6 * (1 - Math.abs((i / 12) * 2 - 1)))];
        p.stroke(bow(along(line, 0.86).at, end, 0.1, 4), () => 0.7, () => lit(STEM, 0.8));
        button(p, end, between(r, 4, 5.8), between(r, 0.84, 1.06));
      }
    }
    const q = b.pen('buttons');
    for (let i = 0; i < 26; i++) {
      const [out, turn] = [54 * Math.sqrt((i + 0.3) / 26), i * 2.4];
      button(q, [64 + Math.sin(turn) * out, 64 + Math.cos(turn) * out * 0.86], between(r, 8, 11), between(r, 0.86, 1.08));
    }
  }
  { // chrysanthemums: a cushion of them
    const p = b.pen('mums');
    for (let k = 0; k < 150; k++) {
      const q = r() * 2 - 1;
      const high = 168 * Math.sqrt(1 - q * q * 0.8) * r() ** 0.7;
      lobed(p, r, [128 + q * 104, high], (r() - 0.5) * 2 + q * 0.6, between(r, 20, 32), sage(between(r, 0.62, 1), 0.1, 0.85), SAGE[1]);
    }
    for (let k = 0; k < 34; k++) {
      const q = ((k * 0.618) % 1) * 2 - 1;
      const top = 200 * Math.sqrt(1 - q * q * 0.72);
      const c: Point = [128 + q * 102, top * between(r, 0.5, 1) + 18];
      const tone = r();
      const [body, heart] = tone < 0.6 ? [mixed(BRONZE, AMBER, r() * 0.6), WINE] : tone < 0.84 ? [AMBER, BRONZE] : [CREAM, AMBER];
      mum(p, r, [c[0], Math.min(238, c[1])], between(r, 12, 18), body, heart, between(r, 0.8, 1.05));
    }
  }
  mum(b.pen('mumbronze'), r, [64, 64], 60, mixed(BRONZE, AMBER, 0.35), WINE);
  mum(b.pen('mumcream'), r, [64, 64], 60, CREAM, AMBER);
  const hip = (p: Pen, at: Point, turn: number, size: number, k: number): void => {
    p.petal(at, turn, size * 1.25, size * 0.5, (t, s) => lit(mixed(mixed(HIP, HIPDARK, Math.max(0, s) * 0.8 + 0.2 * t), HIPLIGHT, s < -0.25 && s > -0.62 && t > 0.2 && t < 0.62 ? 0.7 : 0), k), 0, 0.55, 0.62);
    const end: Point = [at[0] + Math.sin(turn) * size * 1.12, at[1] + Math.cos(turn) * size * 1.12];
    for (const a of [-0.7, -0.2, 0.3, 0.8]) p.petal(end, turn + a, size * 0.46, size * 0.07, () => lit(TWIG, 1.1));
  };
  { // a rose's cane when the roses are gone
    const p = b.pen('hipcane');
    const line = bow([62, -2], [66, 506], 0.03, 24);
    p.stroke(line, tapered(3.4, 1), (_, s) => lit(mixed(TWIG, HIPDARK, 0.35), s > 0 ? 1.15 : 0.85));
    for (let k = 0; k < 30; k++) { // thorns
      const { at, way } = along(line, 0.03 + 0.9 * (k / 30));
      p.petal(at, way + (k % 2 ? 1.9 : -1.9), 9, 1.7, () => lit(HIPDARK, 1.25), 0, 0.2, 0.9);
    }
    for (let k = 0; k < 11; k++) { // leaves of five, half of them gone
      if (r() < 0.24) continue;
      const { at, way } = along(line, 0.12 + 0.84 * (k / 11));
      const s = k % 2 ? 1 : -1;
      const stalk = bow(at, [at[0] + Math.sin(way + s * 1.05) * 46, at[1] + Math.cos(way + s * 1.05) * 46], s * -0.1, 6);
      p.stroke(stalk, () => 0.9, () => TWIG);
      const own = r();
      const leaf = own < 0.5 ? gold : own < 0.92 ? sage : ember;
      for (const [t, side] of [[0.5, -1], [0.5, 1], [0.8, -1], [0.8, 1], [1, 0]] as const) {
        const q = along(stalk, t);
        if (r() > 0.14) laid(p, q.at, q.way + side * 1.05, between(r, 19, 26), 6.6, leaf(between(r, 0.7, 1), 0.15, 0.8));
      }
    }
    for (let k = 0; k < 5; k++) {
      const { at, way } = along(line, 0.44 + 0.56 * (k / 5));
      const s = k % 2 ? 1 : -1;
      for (let q = 0; q < 2 + Math.floor(r() * 2); q++) {
        const end: Point = [at[0] + s * between(r, 12, 34), at[1] + between(r, 2, 26)];
        p.stroke([at, end], () => 0.8, () => lit(TWIG, 1.1));
        hip(p, end, way + s * between(r, 0.2, 1.4), between(r, 12, 16), between(r, 0.82, 1.1));
      }
    }
    const q = b.pen('hips');
    q.stroke(bow([64, 0], [62, 78], 0.05), () => 2, () => TWIG);
    for (const [x, y, a] of [[30, 66, -0.8], [96, 62, 0.9], [46, 88, -0.3], [82, 90, 0.35], [63, 74, 0]] as const) {
      q.stroke(bow([64, 26], [x, y], 0.1), () => 1.3, () => lit(TWIG, 1.15));
      hip(q, [x, y - 4], a, 27, between(r, 0.86, 1.1));
    }
  }
  { // snowberry: thin twigs bowed by white berries, by twos and threes
    const p = b.pen('snow');
    for (let k = 0; k < 11; k++) {
      const a = (k / 10 - 0.5) * 2.7 + (r() - 0.5) * 0.2;
      const long = between(r, 160, 236);
      const line = bow([128 + a * 8, 0], [128 + Math.sin(a) * long * 0.52, Math.cos(a * 0.66) * long], a * -0.2, 12);
      p.stroke(line, tapered(1.8, 0.7), () => lit(TWIG, 0.95));
      for (let i = 1; i < 18; i++) for (const s of [-1, 1]) {
        const { at, way } = along(line, i / 18);
        if (r() < 0.26) continue;
        laid(p, at, way + s * between(r, 0.7, 1.3), between(r, 10, 16), 4.6, (r() < 0.24 ? gold : sage)(between(r, 0.66, 1), 0.1, 0.78), 0, 0.5, 0.5);
      }
      for (const t of [1, between(r, 0.66, 0.86)]) {
        const { at } = along(line, t);
        for (let q = 0; q < 2 + Math.floor(r() * 3); q++) {
          const c: Point = [at[0] + (r() - 0.5) * 18, at[1] - between(r, 0, 12)];
          const size = between(r, 2.9, 4.6);
          p.disc([c[0] + 1, c[1] - 1.6], size * 1.1, () => [0.06, 0.06, 0.055]);
          p.disc(c, size, (out, turn) => lit(mixed(WHITE, SHADE, 0.2 + out * out * 0.8), 0.9 - 0.2 * Math.max(0, -Math.cos(turn)) * out));
        }
      }
    }
  }
  const penny = (p: Pen, r_: Rng, at: Point, turn: number, size: number, k: number): void => { // a pod's silver middle wall, on its frame
    const torn = r_() < 0.16;
    p.petal(at, turn, size * 1.3, size * 0.56, (t, s) => {
      const a = Math.abs(s);
      const seedAt = Math.max(0, 1 - 4 * Math.min(Math.hypot((t - 0.38) * 1.3, (s - 0.34) * 0.6), Math.hypot((t - 0.6) * 1.3, (s + 0.3) * 0.6)) ** 0.9 * 1.6);
      return lit(a > 0.86 || t > 0.97 ? mixed(STEM, TWIG, 0.3) : mixed(mixed(PEARL, PEARLDARK, 0.55 * Math.max(0, s) + 0.3 * t), STEM, 0.5 * seedAt), k);
    }, 0, 0.5, 0.6);
    if (torn) p.petal([at[0] + Math.sin(turn) * size * 0.4, at[1] + Math.cos(turn) * size * 0.4], turn + 0.6, size * 0.7, size * 0.17, () => lit(DUN, 0.5));
  };
  { // honesty: its pods have lost their husks, and what is left is a tree of silver pennies
    const p = b.pen('honesty');
    for (const [x, lean, high] of [[104, -40, 430], [150, 46, 400], [126, 6, 496]] as const) {
      const line = bow([x, -2], [x + lean, high], lean * -0.0012, 16);
      p.stroke(line, tapered(2.8, 1), () => lit(STEM, 0.9));
      for (let i = 0; i < 6; i++) { // a few brown leaves below
        const { at, way } = along(line, 0.06 + 0.06 * i);
        laid(p, at, way + (i % 2 ? 1 : -1) * between(r, 0.8, 1.5), between(r, 34, 52), 13, leafOf([DUN, RUSSET, OLDGOLD], 6)(between(r, 0.6, 0.9), 0.1, 0.8));
      }
      for (let i = 0; i < 7; i++) {
        const { at, way } = along(line, 0.42 + 0.58 * (i / 6.5));
        const s = i % 2 ? 1 : -1;
        const end: Point = [Math.min(232, Math.max(24, at[0] + s * between(r, 30, 60) * (1.15 - 0.6 * (i / 9)))), Math.min(478, at[1] + between(r, 20, 46))];
        const twig = bow(at, end, s * -0.14, 6);
        p.stroke(twig, tapered(1.4, 0.8), () => lit(STEM, 0.95));
        for (const q of [1, 2, 3]) {
          if (r() < 0.2) continue; // (that one has blown away)
          const t = along(twig, 0.25 + 0.25 * q);
          penny(p, r, t.at, way + s * (q === 3 ? 0.9 : q % 2 ? 1.7 : 0.2) + (r() - 0.5) * 0.4, between(r, 17, 24), between(r, 0.84, 1.06));
        }
      }
    }
  }
  penny(b.pen('penny'), createRng(3), [64, 6], 0, 90, 1.02);
  { // a funkia's great ribbed leaf, as gold as it ever gets
    const p = b.pen('funkia');
    p.stroke(bow([62, 2], [68, 252], 0.03), (t) => 58 * Math.min(1, (t * 4.6) ** 0.7) * (1 - t) ** 0.62 * 1.15 + 1.5, (t, s) => {
      const rib = Math.abs(((Math.abs(s) * 4.6) % 1) - 0.5) < 0.13 || Math.abs(s) < 0.05;
      const own = mixed(mixed(SAGE[1], GOLD[1], Math.min(1, t * 3.4 + 0.3)), GOLD[2], 0.55 * t + 0.25 * Math.abs(s));
      return lit(mixed(own, DUN, t > 0.9 || (Math.abs(s) > 0.8 && t > 0.3 && t < 0.72) ? 0.72 : 0), (rib ? 0.76 : 1) * (s > 0 ? 1.06 : 0.86));
    }, 1, { bites: [[112, 120, 9], [108, 136, 6], [20, 170, 7]] });
    const q = b.pen('funkiaside');
    for (let k = 0; k < 20; k++) {
      const x = between(r, 50, 206);
      const a = ((x - 128) / 78) * 1.25 + (r() - 0.5) * 0.4;
      laid(q, [128 + (x - 128) * 0.4, between(r, -4, 20)], a, between(r, 66, 112), between(r, 14, 19), leafOf(GOLD, 0)(between(r, 0.62, 1.05) * (0.75 + 0.3 * (k / 20)), 0.1, 0.95), a * 0.28, 0.5, 0.35);
    }
  }
  { // the ring's mushrooms: buff, each with a knob to its cap, no two upright alike
    const p = b.pen('caps');
    for (let k = 0; k < 9; k++) {
      const x = 22 + k * 26 + (r() - 0.5) * 12;
      const high = between(r, 50, 110) * (k % 3 === 1 ? 0.7 : 1);
      const wide = between(r, 13, 21);
      const tilt = (r() - 0.5) * 0.5;
      const top: Point = [x + tilt * 30, high];
      p.stroke(bow([x, -2], top, tilt * 0.2), tapered(2.8, 2), (_, s) => lit(CREAM, 0.86 - 0.16 * s));
      const m = between(r, 0.96, 1.16);
      p.stroke([[top[0] - wide * Math.cos(tilt), top[1] + wide * Math.sin(tilt) - 2], [top[0] + wide * Math.cos(tilt), top[1] - wide * Math.sin(tilt) - 2]], () => 3.4, (t) => lit(CREAM, (Math.sin(t * 46) > 0 ? 0.5 : 0.74) * m));
      p.stroke([[top[0] - Math.sin(tilt) * 1, top[1] - 1], [top[0] + Math.sin(tilt) * wide * 0.9, top[1] + Math.cos(tilt) * wide * 0.9]], (t) => wide * (1 - t ** 2.2) ** 0.8 * (t > 0.72 ? 0.7 : 1), (t, s) => lit(mixed(mixed(CREAM, AMBER, 0.2), DUN, 0.6 * (1 - t) * Math.abs(s) + (t > 0.72 ? 0.35 : 0)), m * (1.02 - 0.2 * s)));
    }
  }
  for (const name of ['ivy', 'creeper'] as const) { // what goes up walls: leaves laid like slates, each over the one below
    const p = b.pen(name);
    const [thick, size] = name === 'ivy' ? [300, [21, 32]] as const : [210, [27, 42]] as const;
    for (let k = 0; k < 8; k++) p.stroke(bow([14 + k * 33, -2], [26 + ((k * 89) % 206), between(r, 400, 510)], (r() - 0.5) * 0.3, 16), tapered(3.2, 0.9), () => lit(BARK, 0.95));
    for (let k = 0; k < thick; k++) {
      const t = k / thick;
      const y = 496 - 498 * t + (r() - 0.5) * 34;
      const edge = 1 - 0.34 * Math.max(0, y / 512 - 0.4) ** 1.5;
      if (name === 'creeper' && r() < 0.1) continue;
      const x = 128 + (r() * 2 - 1) * 108 * edge * (0.84 + 0.16 * Math.sin(y * 0.041 + 1));
      const turn = Math.PI + (r() - 0.5) * 1.1;
      const own = r();
      const at: Point = [x, y + 16];
      if (name === 'ivy') lobed(p, r, at, turn, between(r, size[0], size[1]), ivyLeaf(between(r, 0.78, 1.34), 0.2, own < 0.12 ? 1 : 0.72), mixed(IVY[2], PEARL, 0.35));
      else lobed(p, r, at, turn, between(r, size[0], size[1]), (own < 0.66 ? ember : own < 0.86 ? copper : sage)(between(r, 0.82, 1.26), 0.15, 0.9), mixed(EMBER[2], CREAM, 0.3), true);
      // Where it has come up into the air it is in flower, as it is in October: small pale balls, each of many.
      if (name === 'ivy' && y > 190 && r() < 0.2) {
        const [fx, fy, ball] = [x + (r() - 0.5) * 26, y + 8 + r() * 14, between(r, 7, 11)];
        for (let n = 0; n < 15; n++) {
          const [a, d] = [n * 2.4, ball * Math.sqrt(n / 15)];
          p.disc([fx + Math.sin(a) * d, fy + Math.cos(a) * d], ball * 0.3, () => lit(mixed(IVY[2], PEARL, 0.55), 1.1 - 0.03 * n * (Math.cos(a) < 0 ? 1 : 0.3)));
        }
      }
    }
  }
  b.pen('stem').stroke([[16, -4], [16, 260]], () => 20, (t, s) => lit(mixed(STEM, SAGE[1], 0.35), (0.96 + 0.1 * Math.sin(t * 50)) * (1.05 - 0.4 * Math.abs(s + 0.25))));
  {
    const p = b.pen('bark');
    filled(p, (_, s) => lit(BARK, 0.9 + 0.2 * Math.sin(s * 40)));
    for (let k = 0; k < 70; k++) p.stroke(bow([r() * 64, r() * 240], [r() * 64, r() * 256], 0.02, 3), () => 1.2, () => lit(BARK, between(r, 0.6, 1.4)), 0.5);
  }
  b.mottle();
}

const turf: Form = {
  variants: [4, 3, 2], uneven: 0.14,
  make(b, level, r) {
    const half = [2.7, 4.4, 11][level]!;
    if (level < 2) b.face(v(0, 0.16, 0), v((r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2), half * 1.05, 'turftop', { light: [0.86, 0.86], flex: 0 }, r() * 6);
    else b.face(v(0, 0.3, 0), UP, half * 0.8, 'turftop', { light: [0.92, 0.92], flex: 0 }, r() * 6);
    for (let k = 0; k < [3, 2, 2][level]!; k++) b.card(plus(v(0, -0.1, 0), bearing(k * 2.1 + r()), half * 0.34), k * 2.1 + r() * 0.6, between(r, 0.8, 1.1), 0.25, half * 0.72, 'turf', 1, { light: [0.62, 1.04], flutter: 0.05 });
  },
};

const seeding: Form = {
  variants: [5, 3, 2], bows: true, uneven: 0.12,
  make(b, level, r, n) {
    const [cards, half, steps] = [[4, 0.72, 2], [3, 1.1, 2], [2, 2.5, 1]][level] as [number, number, number];
    const own = level === 2 ? 1 : [1, 0.72, 1.16, 0.86, 1.04][n]!; // (no two tussocks of a size: alike, a field of them was a field of pompons)
    for (let k = 0; k < cards; k++) {
      const laid = level < 2 && k === 3 - (n % 2); // (and something of each has gone over, the way the whole of it leans)
      b.card(plus(v(0, -0.05, 0), bearing(k * 2.4), 0.12 * own), laid ? between(r, -0.5, 0.5) : (r() - 0.5) * 0.9 + (k % 2) * 1.57, between(r, 0.84, 1.08) * own * (laid ? 0.74 : 1), laid ? between(r, 0.66, 1) : between(r, 0.3, 0.56), half * (0.45 + 0.55 * own), r() < 0.5 ? 'seedA' : 'seedB', steps, { light: [0.44, 1.14], flutter: level === 0 ? 0.14 : 0 }, k % 2 ? Math.PI / 2 : 0);
    }
  },
};

/** A bunch of it by itself, with the ground bare about it. */
const bluestem: Form = {
  variants: [5, 3, 2], bows: true, casts: true, uneven: 0.1,
  make(b, level, r, n) {
    if (level === 2) {
      crossed(b, r, 2, 0.72, ['foxgrass'], 1, { light: [0.4, 1.06] });
      return;
    }
    const own = [1, 0.8, 1.14, 0.9, 1.04][n]!;
    const cards = level === 0 ? 5 : 3;
    for (let k = 0; k < cards; k++) {
      const yaw = (k / cards) * 6.283 + r() * 0.7;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.05), yaw, between(r, 0.82, 1.06) * own * (k % 2 ? 0.82 : 1), between(r, 0.12, 0.38), (level === 0 ? 0.56 : 0.66) * own, 'foxgrass', level === 0 ? 3 : 2, { light: [0.4, 1.1], flutter: level === 0 ? 0.12 : 0, phase: r() }, (r() - 0.5) * 0.5);
    }
  },
};

/** Fallen leaves: a low heap of them as they lie, and some that stand on edge. */
const heap = (wide: readonly [number, number, number], loose: number): Form => ({
  variants: [4, 3, 2], uneven: 0.13,
  make(b, level, r) {
    const w = wide[level]!;
    for (const turn of level === 2 ? [0] : [0, 1.57]) {
      const yaw = turn + r();
      const [way, side] = [bearing(yaw), bearing(yaw + Math.PI / 2)];
      const line = [-1, -0.5, 0.06, 0.55, 1].map((t) => plus(v(0, (1 - Math.abs(t) ** 1.8) * (turn ? 0.86 : 1) * between(r, 0.86, 1) - 0.16, 0), way, t * w));
      b.strip(line, () => w, side, 'leafbed', { normal: unit(plus(UP, side, 0.2)), flex: 0, light: [0.96, 0.96] });
    }
    if (level === 0) for (let k = 0; k < loose; k++) {
      const yaw = k * 2.4 + r();
      const out = w * Math.sqrt(r()) * 0.95;
      const size = w * 0.115 * between(r, 0.8, 1.25);
      const at = plus(v(0, (1 - (out / w) ** 1.8) * 0.92 + 0.02, 0), bearing(yaw), out);
      b.face(at, plus(UP, bearing(r() * 6.28), between(r, 0.3, 1.8)), size, r() < 0.6 ? 'elmleaf' : 'oakleaf', { light: [0.9, 1.05], flex: 0, flutter: 0.3, phase: r() }, r() * 6);
    }
  },
});
const leaves = heap([2.5, 4.2, 11.5], 5);
const leafheap = heap([1.55, 1.75, 2.9], 9);

const groundivy: Form = {
  variants: [4, 3, 2], uneven: 0.1,
  make(b, level, r) {
    const w = [1.9, 3.1, 8.6][level]!;
    b.face(v(0, 0.3, 0), v(((r() - 0.5) * 0.5) / w, 1, ((r() - 0.5) * 0.5) / w), w, 'ivymat', { light: [0.8, 0.86], flex: 0 }, r() * 6);
    const n = [8, 4, 2][level]!;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.4 + r() * 0.8;
      const out = bearing(yaw);
      const size = [0.66, 1.1, 3][level]! * between(r, 0.75, 1.2);
      const at = plus(v(0, between(r, 0.4, 0.78), 0), out, w * Math.sqrt((k + 0.4) / n) * 0.84);
      b.face(at, plus(UP, out, between(r, 0.2, 1.1) / (1 + level)), size, 'ivyleaf', { light: [0.9, 1.12], flex: 0.3, flutter: 0.12, phase: r() }, yaw + Math.PI + (r() - 0.5));
    }
  },
};

const clipped = (cells: { shell: string; spray: string; whip?: string; side: string }, whips: number, out: number, lines: readonly Outline[] = [PILLOW], sideHalf = 0.58): Form => ({
  variants: [Math.max(3, lines.length), lines.length > 1 ? lines.length : 2, 2], casts: true, uneven: 0.1,
  make(b, level, r, n) {
    if (level === 2) {
      crossed(b, r, 2, sideHalf, [cells.side], 1.1, { light: [0.62, 1.08], flex: 0.3 });
      return;
    }
    const line = lines[n % lines.length]!;
    const tall = lines.length > 1;
    round(b, r, {
      line, staves: level === 0 ? (tall ? 9 : 8) : 6, steps: level === 0 ? (tall ? 8 : 4) : tall ? 8 : 3, cell: cells.shell,
      sprays: { cell: cells.spray, many: level === 0 ? (tall ? 34 : 20) : tall ? 14 : 8, size: (level === 0 ? 1 : 1.35) * out },
      ...(cells.whip && level === 0 ? { whips: { cell: cells.whip, many: whips, long: [0.16, 0.34] as const, half: 0.034 } } : {}),
    });
  },
});
const box = clipped({ shell: 'box', spray: 'boxspray', whip: 'whip', side: 'boxside' }, 11, 0.19, [HEDGE], 0.84);
const beech = clipped({ shell: 'beech', spray: 'beechspray', side: 'beechside' }, 0, 0.24);
/** Copper beech that was a hedge once: three or four heads of it grown into each other and over a man, no two as high. */
const beechwild: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.16,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 0.86, ['beechside'], 1.1, { light: [0.6, 1.08], flex: 0.3 });
      return;
    }
    const turn = r() * 6.28;
    for (const [k, big] of [1, 0.78, 0.6, 0.5].entries()) {
      const at = k ? plus(v(0, 0, 0), bearing(turn + k * 2.2 + (r() - 0.5) * 0.7), between(r, 0.3, 0.44)) : v(0, 0, 0);
      const line: Outline = (t) => [PILLOW(t)[0] * (0.8 + 0.1 * Math.sin(t * 8 + k * 2)), PILLOW(t)[1] * 1.12];
      round(b, r, {
        line, at, big: big * between(r, 0.92, 1.06), staves: level === 0 ? 8 : 5, steps: level === 0 ? 4 : 2, cell: 'beech',
        sprays: { cell: 'beechspray', many: Math.round((level === 0 ? 34 : 9) * big), size: level === 0 ? 0.15 : 0.24 },
        ...(level === 0 && k < 2 ? { whips: { cell: 'beechspray', many: 7, long: [0.12, 0.26] as const, half: 0.06 } } : {}),
      });
    }
  },
};
const yew = clipped({ shell: 'yew', spray: 'yewspray', side: 'yewside' }, 0, 0.15, [TIERS, CONE, HIVE], 0.55);

/** Golden yew that was cut into shapes, and has been growing out of them since: it stands higher than a man, on a stem one can see. */
const topiary: Form = {
  variants: [4, 4, 2], stiff: true, casts: true, uneven: 0.13,
  make(b, level, r, n) {
    const plates = n % 2 === 0;
    const lean = bearing(r() * 6.28);
    const out = between(r, 0.02, 0.07);
    if (level === 2) {
      crossed(b, r, 2, 0.55, [plates ? 'cakeside' : 'ballside'], 1.1, { light: [0.62, 1.1], flex: 0.2 });
      return;
    }
    b.tube([plus(v(0, -0.05, 0), lean, -out), v(0, 0.4, 0), plus(v(0, 0.88, 0), lean, out)], (t) => 0.036 - 0.018 * t, level === 0 ? 6 : 3, 'bark', { light: [0.7, 0.9], flex: 0 });
    for (const [k, storey] of (plates ? PLATES : BALLS).entries()) {
      const share = storey.wide / 0.37;
      const up = storey.foot + storey.deep / 2;
      round(b, r, {
        line: storeyLine(storey, plates ? CUSHION : BALL), at: plus(v(0, 0, 0), lean, out * (up - 0.4) * 2 + (r() - 0.5) * 0.03), // (on its stem, and no two quite over one another)
        staves: level === 0 ? 11 : 7, steps: level === 0 ? (plates ? 6 : 7) : 4, cell: 'gilt',
        sprays: { cell: 'giltspray', many: Math.round((level === 0 ? (plates ? 34 : 52) : 9) * share), size: level === 0 ? 0.085 : 0.14, over: plates ? [0.2, 0.86] : [0.12, 0.96] },
        ...(level === 0 ? { whips: { cell: 'whip', many: plates ? 3 : 5, long: [0.08, 0.2] as const, half: 0.026 } } : {}),
      }, { flex: 0.06 + 0.1 * k });
    }
  },
};

/** Michaelmas daisies: sheaves that have leaned out of their own weight, and the nearest heads turned to one. */
const aster = (side: string, one: string, size: readonly [number, number] = [0.05, 0.075]): Form => ({
  variants: [4, 3, 2], bows: true, casts: true, uneven: 0.08,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 1.25, [side], 1, { light: [0.26, 1.04] });
      return;
    }
    const n = level === 0 ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.5) / n) * Math.PI * 2;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.05), yaw, between(r, 0.76, 1.02), between(r, 0.2, 0.44), level === 0 ? 0.4 : 0.56, side, level === 0 ? 3 : 2, { light: [0.24, 1.06], bough: [0, 0.08], phase: r(), flutter: 0.06 }, (r() - 0.5) * 0.7);
    }
    if (level === 0) for (let k = 0; k < 7; k++) {
      const yaw = k * 2.4 + r();
      const out = between(r, 0.08, 0.5);
      const at = plus(v(0, between(r, 0.72, 1) - out * 0.42, 0), bearing(yaw), out);
      b.face(at, plus(UP, bearing(yaw), between(r, 0.3, 1.4)), between(r, size[0], size[1]), one, { light: [0.95, 1.05], bough: [0.08, 0.08], phase: r() }, r() * 3);
    }
  },
});

const mums: Form = {
  variants: [4, 3, 2], uneven: 0.1,
  make(b, level, r) {
    if (level === 2) {
      crossed(b, r, 2, 1.25, ['mums'], 1, { light: [0.5, 1.04] });
      return;
    }
    const n = level === 0 ? 6 : 4;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.4) / n) * Math.PI * 2;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.16), yaw, between(r, 0.76, 1), between(r, 0.12, 0.42), level === 0 ? 0.62 : 0.8, 'mums', 2, { light: [0.45, 1.02], flutter: 0.05 }, (r() - 0.5) * 0.5);
    }
    if (level === 0) for (let k = 0; k < 11; k++) {
      const t = (k + 0.5) / 11;
      const yaw = k * 2.4 + r() * 0.5;
      const out = 0.72 * Math.sqrt(t);
      const at = plus(v(0, 0.84 - 0.44 * t * t + (r() - 0.5) * 0.08, 0), bearing(yaw), out);
      b.face(at, plus(UP, bearing(yaw), 0.3 + 1.3 * t), between(r, 0.1, 0.145), r() < 0.76 ? 'mumbronze' : 'mumcream', { light: [0.94, 1.02], bough: [0.04, 0.04], phase: r() }, r() * 3);
    }
  },
};

/** Canes that go up, over, and down to the ground again, strung with hips. */
const hips: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.08,
  make(b, level, r) {
    const n = [8, 5, 4][level]!;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.8) / n) * Math.PI * 2;
      const high = between(r, 0.66, 1.02);
      const line = stemLine(yaw, high, between(r, 0.5, 1.05), between(r, 0.5, 0.95), [7, 5, 3][level]!, plus(v(0, -0.03, 0), bearing(yaw), 0.05));
      const phase = r();
      b.strip(line, () => [0.105, 0.14, 0.24][level]!, bearing(yaw + Math.PI / 2), 'hipcane', { light: [0.5, 1.04], bough: [0, 0.14], phase, flutter: 0.06 });
      if (level === 0) b.strip(line, () => 0.085, v(0, 1, 0), 'hipcane', { light: [0.46, 0.94], bough: [0, 0.14], phase });
      for (let q = 0; q < [2, 1, 0][level]!; q++) {
        const at = line[Math.min(line.length - 1, Math.round(between(r, 0.5, 1) * (line.length - 1)))]!;
        const size = level === 0 ? between(r, 0.05, 0.075) : 0.1;
        const side = bearing(yaw + r() * 3);
        b.strip([plus(at, UP, -size * 1.5), plus(at, UP, size * 0.5)], () => size, side, 'hips', { v: [1, 0], light: [1, 1.04], bough: [0.14, 0.1], phase, normal: unit(plus(UP, bearing(yaw), 0.8)) });
      }
    }
  },
};

const snowberry: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.1,
  make(b, level, r) {
    const n = [7, 4, 2][level]!;
    if (level === 2) {
      crossed(b, r, 2, 0.95, ['snow'], 1, { light: [0.5, 1.04] });
      return;
    }
    for (let k = 0; k < n; k++) {
      const yaw = ((k + r() * 0.6) / n) * Math.PI * 2;
      b.card(plus(v(0, -0.05, 0), bearing(yaw), 0.07), yaw, between(r, 0.72, 1.02), k % 3 ? between(r, 0.26, 0.55) : 0.06, level === 0 ? 0.42 : 0.56, 'snow', level === 0 ? 4 : 2, { light: [0.44, 1.06], bough: [0, 0.12], phase: r(), flutter: 0.1 }, (r() - 0.5) * 0.7);
    }
  },
};

const honesty: Form = {
  variants: [4, 3, 2], casts: true, uneven: 0.07,
  make(b, level, r) {
    const n = [4, 3, 2][level]!;
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.04, 0), bearing(k * 2.2), level === 2 ? 0 : 0.09), k * 1.9 + r(), between(r, 0.78, 1.04), between(r, 0.03, 0.2), [0.26, 0.34, 0.72][level]!, 'honesty', [3, 2, 1][level]!, { light: [0.5, 1.1], bough: [0, 0.07], phase: r(), flutter: 0.16, flex: 1.1 });
    if (level === 0) for (let k = 0; k < 7; k++) {
      const yaw = k * 2.4 + r();
      b.face(plus(v(0, between(r, 0.55, 0.98), 0), bearing(yaw), between(r, 0.08, 0.26)), plus(bearing(yaw + r()), UP, between(r, 0, 0.6)), between(r, 0.035, 0.05), 'penny', { light: [1, 1.12], bough: [0.1, 0.1], phase: r(), flutter: 0.3 }, r() * 6);
    }
  },
};

const funkia: Form = {
  variants: [4, 3, 2], uneven: 0.12,
  make(b, level, r) {
    if (level === 2) {
      b.face(v(0, 0.4, 0), UP, 1.5, 'funkiaside', { light: [0.8, 0.8], flex: 0 }, r() * 6);
      crossed(b, r, 2, 1.7, ['funkiaside'], 1, { light: [0.55, 1.04] });
      return;
    }
    const n = level === 0 ? 11 : 6;
    for (let k = 0; k < n; k++) {
      const yaw = k * 2.4 + r() * 0.5;
      const ring = (k + 0.5) / n; // (the outer ones have gone down)
      const long = between(r, 0.85, 1.25) * (level === 0 ? 1 : 1.2);
      const line = stemLine(yaw, (1 - 0.62 * ring) * between(r, 0.86, 1.04), long * (0.55 + 0.6 * ring), 0.5 + 0.5 * ring, level === 0 ? 5 : 3, v(0, -0.02, 0));
      b.strip(line, (t) => long * (0.1 + 0.24 * Math.min(1, t * 2)), bearing(yaw + Math.PI / 2 + (r() - 0.5) * 0.4), 'funkia', { v: [0.02, 1], light: [0.5, 1.04], flex: 0.5, flutter: 0.1, phase: r() });
    }
  },
};

const ringcaps: Form = {
  variants: [4, 3, 2], uneven: 0.08,
  make(b, level, r) {
    const n = [3, 2, 1][level]!;
    for (let k = 0; k < n; k++) b.card(plus(v(0, -0.04, 0), bearing(k * 2.1 + r()), k ? between(r, 0.6, 1.5) : 0), r() * 3, between(r, 0.7, 1.05), 0, [0.95, 1.15, 2.2][level]!, 'caps', 1, { flex: 0, light: [0.66, 1.06], normal: unit(v(0.2, 1, 0.1)) });
  },
};

const climber = (cell: 'ivy' | 'creeper', half: readonly [number, number], sprays: number, out: number, part: { readonly u: readonly [number, number]; readonly v: readonly [number, number] }): Form => ({
  variants: [1, 1, 1], casts: true, uneven: 0.1,
  make(b) {
    this.drape!(b, [0, 0.34, 0.68, 1].map((t) => v(0, t, 0)), [0, 1, 2, 3].map(() => v(0, 0, 1)), createRng(5));
  },
  drape: draped({ cell, half, sprays, out, part }),
});

export const HUB_FORMS: Family = {
  region: 'hub',
  sheet: SHEET,
  paint,
  tones: [[0.9, 0.94, 1.0], [1.08, 1.02, 0.92]],
  forms: {
    turf, seeding, bluestem, leaves, leafheap, groundivy, box, beech, beechwild, yew, topiary, asterwhite: aster('asterwhite', 'daisywhite'), asterblue: aster('asterblue', 'daisyblue'), tansy: aster('tansy', 'buttons', [0.07, 0.1]), mums, hips, snowberry, honesty, funkia, ringcaps,
    ivy: climber('ivy', [0.38, 0.27], 3.4, 0.19, { u: [0.3, 0.62], v: [0.28, 0.44] }), creeper: climber('creeper', [0.46, 0.33], 2.6, 0.17, { u: [0.3, 0.66], v: [0.28, 0.46] }),
  },
};
