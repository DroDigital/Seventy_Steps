/**
 * The set pieces built in code for Red Hook's vaults, the old captain's house, the Whateley farmhouse, the Waite house, the sculptor's
 * tower and the Rue d'Auseil (2026-12-12; render/lore/index.ts gathers them, data/lore/kitsLairsB.ts says their sizes): each a
 * `(p, c) => Piece[]` in its own frame, feet at the origin, its length along x, its front toward +z, drawn to fit the box `p.w`, `p.d`,
 * `p.h` that is its collider. What moves of itself (render/motion.ts `moving`) is a piece of its own. Render only.
 */

import { createRng } from '../../core/rng';
import { lump, stem } from '../propKit';
import { moving, type Move } from '../motion';
import type { Rgb } from '../palette';
import type { Piece, PropMat } from '../propShapes';
import { ball, bar, BONE, bookRuns, BRASS, bx, cy, fuse, GOLD, hoop, IRON, LEAD, MARBLE, mix, mul, OAK, PAPER, PINE, ROPE, rod, turned, WAX, type Geo } from './lairsBKit';
import { layers, pool, type Lobe } from '../spill';
import { tint } from '../meshKit';
import { floorOf } from '../../world/walkOver';
import type { ShapeFn } from './types';

const P = (mat: PropMat, ...geos: Geo[]): Piece => ({ mat, geo: fuse(geos) });
const M = (mat: PropMat, move: Move, ...geos: Geo[]): Piece => ({ mat, geo: moving(fuse(geos), move) });

const BOTTLE_GREEN: Rgb = [0.34, 0.6, 0.42];
const BOTTLE_BROWN: Rgb = [0.6, 0.42, 0.2];
const BOTTLE_CLEAR: Rgb = [0.7, 0.78, 0.8];
const GLASSES: readonly Rgb[] = [BOTTLE_GREEN, BOTTLE_BROWN, BOTTLE_CLEAR, [0.3, 0.42, 0.62]];

/** A glass bottle's body, its foot at (x, y, z), `s` metres tall: the glass alone (glassware), open at nothing. */
const glass = (x: number, y: number, z: number, s: number, r: number, c: Rgb, seg = 12): Geo =>
  turned([[r * 0.86, 0], [r, s * 0.06], [r, s * 0.56], [r * 0.82, s * 0.66], [r * 0.32, s * 0.76], [r * 0.26, s * 0.94], [r * 0.32, s * 0.97], [r * 0.3, s]], x, y, z, c, seg);

/**
 * A bottle of the Terrible Old Man's: the glass, its cork and the lead hung pendulum-wise from a string within it, which swings (a piece
 * of its own). Its foot at (x, y, z).
 */
function leadBottle(x: number, y: number, z: number, s: number, r: number, c: Rgb, k: number): Piece[] {
  const top = y + s * 0.93;
  const len = s * 0.62;
  const swing: Move = { pivot: [x, top, z], axis: [Math.cos(k * 2.4), 0, Math.sin(k * 2.4)], swing: 0.16 + (k % 3) * 0.05, rate: 1.4 + (k % 4) * 0.37, phase: k * 1.9 };
  return [
    P('glassware', glass(x, y, z, s, r, c)),
    P('wood', cy(r * 0.3, r * 0.34, s * 0.09, x, y + s * 0.95, z, [0.52, 0.4, 0.26], 8)),
    M('metal', swing, rod([x, top, z], [x, top - len, z], 0.004, ROPE, 4), turned([[0.001, 0], [r * 0.26, r * 0.12], [r * 0.3, r * 0.4], [r * 0.12, r * 0.62]], x, top - len - r * 0.62, z, LEAD, 8)),
  ];
}

/** The table of peculiar bottles ("The Terrible Old Man"): an old oak table, six great bottles each with its lead, a candle in a dish. */
const bottleTable: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const top = h * 0.52;
  const out: Piece[] = [
    P('wood',
      bx(w * 2, 0.07, d * 2, 0, top - 0.035, 0, OAK), bx(w * 2 - 0.16, 0.14, d * 2 - 0.16, 0, top - 0.14, 0, mul(OAK, 0.8)),
      ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => turned([[0.07, 0], [0.06, 0.08], [0.045, top * 0.3], [0.07, top * 0.45], [0.045, top * 0.7], [0.06, top - 0.07]], sx * (w - 0.14), 0, sz * (d - 0.14), mul(OAK, 0.9), 8))),
      bx(w * 2 - 0.28, 0.05, 0.05, 0, 0.16, 0, mul(OAK, 0.7)), ...[-1, 1].map((sx) => bx(0.05, 0.05, d * 2 - 0.28, sx * (w - 0.14), 0.16, 0, mul(OAK, 0.7)))), // its stretchers, from leg to leg
    P('metal', cy(0.08, 0.09, 0.02, -w * 0.85, top, d * 0.45, BRASS, 10)),
    P('wax', cy(0.03, 0.028, 0.1, -w * 0.85, top + 0.02, d * 0.45, WAX, 8)),
    { mat: 'glow', light: 'lamp', at: [-w * 0.85, top + 0.16, d * 0.45], flame: 0.6, halo: 0.6 },
  ];
  for (let k = 0; k < 6; k++) {
    const x = -w * 0.72 + (k / 5) * w * 1.44;
    const s = (h - top) * (0.78 + ((k * 5) % 3) * 0.1);
    out.push(...leadBottle(x, top, (k % 2 ? -0.12 : 0.1) * d, s, 0.12 + (k % 3) * 0.02, GLASSES[k % 4]!, k));
  }
  return out;
};

const idolStone: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = createRng(p.seed * 17 + 3);
  const lean = (rng() - 0.5) * 0.08;
  const grey: Rgb = [0.5, 0.49, 0.46];
  const body = turned([[w * 0.95, -0.1], [w, h * 0.1], [w * 0.9, h * 0.5], [w * 0.8, h * 0.8], [w * 0.55, h * 0.95], [w * 0.2, h]], 0, 0, 0, grey, 9).rotateZ(lean);
  const paint: Rgb[] = [[0.56, 0.16, 0.12], [0.2, 0.3, 0.5], [0.66, 0.5, 0.2]];
  const bands: Geo[] = [];
  for (let k = 0; k < 3; k++) bands.push(hoop(w * (0.98 - k * 0.06), 0.035, 0, h * (0.28 + k * 0.17), 0, paint[(k + p.seed) % 3]!, 14).rotateZ(lean));
  const face = [ // a staring face painted on its front, and a crude crown of paint
    ball(w * 0.17, -w * 0.3, h * 0.72, w * 0.78, [0.86, 0.82, 0.66], 0.7, 1), ball(w * 0.17, w * 0.3, h * 0.72, w * 0.78, [0.86, 0.82, 0.66], 0.7, 1),
    ball(w * 0.08, -w * 0.3, h * 0.72, w * 0.9, [0.06, 0.05, 0.05], 1, 0), ball(w * 0.08, w * 0.3, h * 0.72, w * 0.9, [0.06, 0.05, 0.05], 1, 0),
    bx(w * 0.7, h * 0.04, w * 0.2, 0, h * 0.56, w * 0.82, paint[0]!), bx(w * 0.12, h * 0.16, w * 0.2, 0, h * 0.64, w * 0.86, paint[2]!),
  ].map((g) => g.rotateZ(lean));
  return [P('stone', body), P('dressing', ...bands, ...face)];
};

/** One of the vast, ancient, gnarled trees of the captain's yard: a twisted trunk forking into bare limbs, a root or two above ground. */
const gnarledTree: ShapeFn = (p) => {
  const h = p.h;
  const rng = createRng(p.seed * 7 + 11);
  const bark: Rgb = [0.24, 0.21, 0.18];
  const parts: Geo[] = [];
  let [x, y, z, r] = [0, -0.2, 0, p.w * 0.7];
  for (let k = 0; k < 5; k++) { // the trunk, twisting up
    const [nx, nz, ny] = [x + (rng() - 0.5) * 0.5, z + (rng() - 0.5) * 0.5, y + h * 0.11];
    parts.push(stem([x, y, z], [nx, ny, nz], r, r * 0.9, 8, mul(bark, 0.9 + rng() * 0.2)));
    [x, y, z, r] = [nx, ny, nz, r * 0.9];
  }
  const limb = (from: readonly number[], dir: number, rise: number, len: number, rr: number, depth: number): void => {
    const to = [from[0]! + Math.sin(dir) * len, from[1]! + rise, from[2]! + Math.cos(dir) * len];
    parts.push(stem(from, to, rr, rr * 0.6, 6, mul(bark, 0.85 + rng() * 0.3)));
    if (depth > 0) for (let j = 0; j < 2; j++) limb(to, dir + (j ? 0.7 : -0.7) + (rng() - 0.5) * 0.5, rise * (0.5 + rng() * 0.4), len * 0.65, rr * 0.6, depth - 1);
  };
  for (let j = 0; j < 4; j++) limb([x, y, z], j * 1.6 + rng(), h * (0.08 + rng() * 0.08), h * 0.22, r * 0.75, 2);
  for (let j = 0; j < 4; j++) { const a = j * 1.57 + rng(); parts.push(stem([0, 0.25, 0], [Math.sin(a) * p.w * 2.2, -0.12, Math.cos(a) * p.w * 2.2], p.w * 0.35, 0.05, 5, bark)); }
  return [P('wood', ...parts)];
};

/** A sea-chest thrown open on Spanish gold and silver, the old captain's: its lid back, coins heaped and spilled. */
const goldChest: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h * 0.62];
  const rng = createRng(p.seed * 29 + 5);
  const wood: Geo[] = [bx(w * 2, h, d * 2, 0, h / 2, 0, [0.3, 0.2, 0.13]), bx(w * 2, d * 1.6, 0.08, 0, h + d * 0.8 - 0.04, -d - 0.02, [0.28, 0.19, 0.12], 0, -0.25)];
  const iron: Geo[] = [];
  for (const sx of [-0.7, 0, 0.7]) iron.push(bx(0.06, h + 0.014, d * 2 + 0.028, sx * w, h / 2, 0, IRON));
  iron.push(bx(0.16, 0.18, 0.04, 0, h - 0.12, d + 0.02, IRON));
  const coin: Geo[] = [];
  for (let k = 0; k < 70; k++) {
    const inside = k < 50;
    const [x, z] = inside ? [(rng() - 0.5) * w * 1.8, (rng() - 0.5) * d * 1.7] : [(rng() - 0.5) * w * 3, d + 0.1 + rng() * d * 1.2];
    const y = inside ? Math.max(h, h - 0.06 + 0.3 * (0.9 - Math.min(0.9, Math.max(0.5, Math.hypot(x / w, z / d))))) + 0.012 * rng() : 0.012; // on the heap as it falls away to the rim
    coin.push(cy(0.03, 0.03, 0.012, 0, 0, 0, rng() < 0.65 ? GOLD : [0.78, 0.78, 0.8], 7).rotateX(inside ? (rng() - 0.5) * 0.6 : 0).translate(x, y, z)); // (2026-12-22: turned where it lies, not about the chest's foot: some hung over it)
  }
  coin.push(cy(w * 0.9, w * 0.5, 0.12, 0, h - 0.06, 0, mul(GOLD, 0.8), 10).scale(1, 1, d / w));
  return [P('wood', ...wood), P('metal', ...iron), P('metal', ...coin)];
};

/** Lilith's carven golden pedestal ("The Horror at Red Hook"), arabesques in its bands, and on it the phosphorescent pool where she sat. */
const goldPedestal: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const gilt = mul(GOLD, 0.9);
  const body = turned([[w, 0], [w, h * 0.08], [w * 0.88, h * 0.12], [w * 0.88, h * 0.18], [w * 0.62, h * 0.24], [w * 0.5, h * 0.3], [w * 0.46, h * 0.62], [w * 0.56, h * 0.7], [w * 0.74, h * 0.8], [w * 0.8, h * 0.9], [w * 0.8, h * 0.94]], 0, 0, 0, gilt, 16);
  const carving: Geo[] = [];
  for (let k = 0; k < 12; k++) { // the arabesques: a twined band of lobes about the stem, and knots about the cap
    const a = (k / 12) * Math.PI * 2;
    for (let j = 0; j < 3; j++) carving.push(ball(w * 0.08, Math.sin(a + j * 0.26) * w * 0.48, h * (0.36 + j * 0.09) + Math.sin(a * 2) * h * 0.02, Math.cos(a + j * 0.26) * w * 0.48, mul(GOLD, 1.1 - j * 0.1), 1.3, 0));
    carving.push(ball(w * 0.09, Math.sin(a) * w * 0.8, h * 0.88, Math.cos(a) * w * 0.8, mul(GOLD, 1.15), 0.8, 0));
    carving.push(bx(w * 0.1, h * 0.05, w * 0.06, Math.sin(a) * w * 0.9, h * 0.15, Math.cos(a) * w * 0.9, mul(GOLD, 0.7), a));
  }
  carving.push(hoop(w * 0.86, 0.04, 0, h * 0.22, 0, mul(GOLD, 1.2), 24), hoop(w * 0.5, 0.035, 0, h * 0.64, 0, mul(GOLD, 1.2), 20));
  const pool = cy(w * 0.7, w * 0.7, 0.04, 0, h * 0.94, 0, [0.66, 0.86, 0.8], 18);
  return [P('metal', body), P('metal', ...carving), P('glow', pool), { mat: 'glow', light: 'sigil', at: [0, h + 0.6, 0], halo: 1.6 }];
};

/** Whateley's crumbling books: a stack of great worm-eaten folios, one open on top (walked over: no collider). */
const folios: ShapeFn = (p) => {
  const rng = createRng(p.seed * 41 + 9);
  const geos: Geo[] = [];
  let y = 0;
  for (let k = 0; k < 4; k++) {
    const [bw, bd, bh] = [p.w * (1.4 + rng() * 0.5), p.d * (1.4 + rng() * 0.5), 0.07 + rng() * 0.05];
    const c: Rgb = mix([0.3, 0.2, 0.14], [0.22, 0.18, 0.12], rng());
    geos.push(bx(bw, bh, bd, (rng() - 0.5) * 0.08, y + bh / 2, (rng() - 0.5) * 0.08, c, (rng() - 0.5) * 0.5));
    geos.push(bx(bw - 0.03, bh - 0.025, bd - 0.05, (rng() - 0.5) * 0.02 + 0.015, y + bh / 2, 0, mul(PAPER, 0.8), 0));
    y += bh;
  }
  geos.push(bx(p.w * 1.6, 0.03, p.d * 1.6, 0, y + 0.015, 0, [0.28, 0.2, 0.14], 0.3), bx(p.w * 0.75, 0.025, p.d * 1.45, -p.w * 0.4, y + 0.04, 0, PAPER, 0.3, 0, 0.06), bx(p.w * 0.75, 0.025, p.d * 1.45, p.w * 0.4, y + 0.04, 0, mul(PAPER, 0.95), 0.3, 0, -0.06));
  return [P('wood', ...geos)];
};

/** The black, tarry ooze the Whateley twin left: a pool of it, glossy, its edge in runnels (flat on the floor: no collider). */
const ooze: ShapeFn = (p) => {
  const rng = createRng(p.seed * 53 + 1);
  const tar: Rgb = [0.05, 0.06, 0.045];
  const lobes: Lobe[] = [];
  for (let k = 0; k < 7; k++) {
    const a = rng() * Math.PI * 2;
    lobes.push({ x: Math.sin(a) * p.w * 0.9, z: Math.cos(a) * p.d * 0.9, r: p.w * (0.3 + rng() * 0.4) });
  }
  return [P('liquid', tint(pool(p.w, p.d, lobes, p.h), tar))]; // (2026-12-22: one skin, render/spill.ts: eight discs laid through one another lay in one another's face, and in the floor's)
};

/**
 * The pen Old Whateley built for the twin when the upper floor would no longer hold it in ("The Dunwich Horror"; 2026-12-22, in place of a
 * whole small barn, roof and all, that had stood in the loft): great posts spiked to the floor, doubled planks from post to post, chains
 * from ring to ring, its front burst outward and the planks of it snapped off short; the filthy straw heaped in it, black where it lay.
 */
const pen: ShapeFn = (p) => {
  const rng = createRng(p.seed * 97 + 41);
  const [w, d] = [p.w - 0.16, p.d - 0.16];
  const wood = (k = 1): Rgb => mul(mix(OAK, [0.26, 0.24, 0.21], rng()), k * (0.8 + rng() * 0.4));
  const timber: Geo[] = [];
  const iron: Geo[] = [];
  const posts: (readonly [number, number, number])[] = [-1, 0, 1].flatMap((e) => [-1, 1].map((f) => [e * w, f * d, p.h * (0.74 + rng() * 0.26)] as const));
  for (const [x, z, h] of posts) {
    const [lx, lz] = [Math.sign(x) * 0.03 * h, z > 0 ? 0.05 * h : -0.01 * h]; // leaning as it was pushed
    timber.push(bar([x, 0, z], [x + lx, h, z + lz], 0.24, 0.24, wood(0.9)), bx(0.42, 0.1, 0.42, x, 0.05, z, wood(0.7)));
    iron.push(bx(0.27, 0.06, 0.27, x + lx * 0.32, h * 0.32, z + lz * 0.32, mul(IRON, 1.1)), hoop(0.07, 0.016, 0, 0, 0, IRON, 8).rotateX(Math.PI / 2).translate(x + lx * 0.55, h * 0.55, z + lz * 0.55 + (z > 0 ? 0.17 : -0.17)));
  }
  const side = (x0: number, z0: number, x1: number, z1: number, high: number, out: readonly [number, number]): void => { // planks from post to post, on the side the thing pushed from
    for (let y = 0.2; y < high; y += 0.29) {
      const [a, b] = [(rng() - 0.5) * 0.05, (rng() - 0.5) * 0.05];
      const bow = 0.02 + 0.04 * rng();
      timber.push(bar([x0 + out[0] * bow, y + a, z0 + out[1] * bow], [x1 + out[0] * bow, y + b, z1 + out[1] * bow], 0.25, 0.06, wood()));
    }
  };
  for (const e of [-1, 1]) side(e * (w - 0.17), -d, e * (w - 0.17), d, 2.0, [e, 0]); // (nailed to the posts' inner faces, proud of them: 2026-12-22, they lay in one plane as the posts lean)
  for (const e of [-1, 1]) side(e * w, -d + 0.17, 0, -d + 0.17, 2.3, [0, -1]);
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { // the front: what is left of each plank, splintered, flung outward
    const y = 0.22 + i * 0.29;
    for (const from of [e * w, e * 0.08]) {
      const len = 0.25 + rng() * (i < 2 ? 1.0 : 0.55);
      const to = from === e * w ? from - e * len : from + e * len;
      timber.push(bar([from, y, d + 0.03], [to, y + (rng() - 0.6) * 0.18, d + 0.05 + len * (0.18 + rng() * 0.22)], 0.24, 0.06, wood()));
      for (let j = 0; j < 2; j++) timber.push(rod([to - Math.sign(to - from) * 0.08, y + (j - 0.5) * 0.12, d + 0.06 + len * 0.26], [to + Math.sign(to - from) * (0.12 + rng() * 0.2), y + (rng() - 0.5) * 0.24, d + 0.1 + len * 0.4], 0.022, wood(1.25), 4, 0.004));
    }
  }
  for (let i = 0; i < 6; i++) { // and those that fell, heaped at its foot
    const a = rng() * Math.PI;
    timber.push(bx(0.24, 0.055, 0.8 + rng() * 0.9, (rng() - 0.5) * w * 1.5, 0.05 + i * 0.055, d + 0.1 - i * 0.05, wood(), a, 0.04 + rng() * 0.05, 0.03));
  }
  for (const [x0, x1, y, drop] of [[-w, 0, 1.5, 0.42], [0, w, 1.36, 0.55]] as const) for (let i = 0; i < 12; i++) { // the chains across the front, slack from ring to ring
    const at = (t: number): [number, number, number] => [x0 + (x1 - x0) * t, y - Math.sin(Math.PI * t) * drop, d + 0.24];
    const [a, b] = [at(i / 12), at((i + 1) / 12)];
    iron.push(i % 2 ? bar(a, b, 0.045, 0.02, mul(IRON, 1.25)) : bar(a, b, 0.02, 0.045, mul(IRON, 1.1)));
  }
  const heap = lump(1, 1, rng, [0.14, 0.12, 0.08], [0.3, 0.25, 0.15], 0.4, { rough: 0.5, floor: 0, seg: 16, rows: 8 }).scale((w - 0.12) * 1.02, 1.15, (d - 0.1) * 1.02).translate(0, -0.03, 0); // the straw it lay in, trodden and fouled (its rim under the floor)
  const straw: Geo[] = [];
  for (let i = 0; i < 46; i++) {
    const [a, q] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 0.86];
    const [x, z, y] = [Math.cos(a) * q * w * 0.92, Math.sin(a) * q * d * 0.92, 0.92 * Math.sqrt(1 - q * q)];
    straw.push(rod([x, y * 0.35, z], [x + (rng() - 0.5) * 0.6, y * 1.25 + 0.12 + rng() * 0.16, z + (rng() - 0.5) * 0.6], 0.012, mul([0.44, 0.36, 0.2], 0.6 + rng() * 0.6), 3, 0.006));
  }
  const tar: Rgb = [0.05, 0.06, 0.045];
  const slime: Geo[] = [ball(0.62, w * 0.2, 0.92, d * 0.2, tar, 0.42, 2)];
  for (let i = 0; i < 9; i++) { // and run down the timbers it leant on
    const [e, z, y] = [rng() < 0.5 ? -1 : 1, (rng() * 2 - 1) * (d - 0.3), 1.2 + rng() * 0.8];
    const len = 0.4 + rng() * 0.9;
    slime.push(bx(0.02, len, 0.06 + rng() * 0.08, e * (w - 0.055), y - len / 2, z, tar), ball(0.05, e * (w - 0.05), y - len, z, tar, 1.4));
  }
  return [P('wood', ...timber), P('metal', ...iron), P('rock', heap), P('wood', ...straw), P('liquid', ...slime)];
};

/** A case of the forbidden books behind a locked brass grille, chained (hung on a wall, its back at -z). */
export function grilleCaseGeos(w: number, d: number, h: number, seed: number): { wood: Geo[]; books: Geo[]; metal: Geo[] } {
  const rng = createRng(seed * 61 + 13);
  const dark: Rgb = [0.18, 0.12, 0.09];
  // (2026-12-22: its sides and back stand between the plinth and the cornice, set in from them: flush, they fought; and its back before whatever the wall behind it is dressed with)
  const side = h - 0.44;
  const wood: Geo[] = [bx(w * 2 - 0.18, side, 0.05, 0, 0.24 + side / 2, -d + 0.13, mul(dark, 0.7)), bx(w * 2 + 0.16, 0.2, d * 2 + 0.08, 0, h - 0.1, 0.04, dark), bx(w * 2 + 0.06, 0.24, d * 2, 0, 0.12, 0, dark)];
  for (const sx of [-1, 1]) wood.push(bx(0.09, side, d * 2 - 0.02, sx * (w - 0.045), 0.24 + side / 2, 0, dark));
  const books: Geo[] = [];
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const y = 0.26 + r * ((h - 0.5) / rows);
    wood.push(bx(w * 2 - 0.18, 0.04, d * 2 - 0.08, 0, y, -0.02, mul(dark, 1.3)));
    books.push(...bookRuns(-w + 0.1, w - 0.1, y + 0.02, -0.06, d * 1.5, (h - 0.5) / rows * 0.9, Math.floor(rng() * 1000)));
  }
  const brass: Geo[] = [];
  for (let k = 0; k <= 10; k++) brass.push(bx(0.025, h - 0.5, 0.025, -w + 0.1 + (k / 10) * (w * 2 - 0.2), 0.25 + (h - 0.5) / 2, d + 0.01, BRASS));
  for (let k = 0; k <= 3; k++) brass.push(bx(w * 2 - 0.18, 0.03, 0.03, 0, 0.26 + (k / 3) * (h - 0.52), d + 0.015, mul(BRASS, 0.85)));
  const iron: Geo[] = [];
  for (let k = 0; k < 9; k++) iron.push(bx(k % 2 ? 0.1 : 0.03, 0.06, k % 2 ? 0.03 : 0.08, -w * 0.5 + k * (w / 8), h * 0.52 - Math.sin((k / 8) * Math.PI) * 0.25, d + 0.05, IRON)); // the chain across it, link by link
  iron.push(bx(0.16, 0.2, 0.08, 0, h * 0.5 - 0.3, d + 0.08, mul(BRASS, 0.7)));
  return { wood, books, metal: [...brass, ...iron] };
}

/** The old boxes in the Waite cellar, heaped over the place where the thing was buried: crates and a trunk, the earth turned, a spade. */
const buriedBoxes: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = createRng(p.seed * 71 + 3);
  const earth: Rgb = [0.24, 0.2, 0.16];
  const ground = turned([[w * 1.05, -0.05], [w, 0.05], [w * 0.7, 0.22], [w * 0.3, 0.3], [0.01, 0.31]], 0, 0, 0, earth, 12).scale(1, 1, d / w);
  const wood: Geo[] = [];
  for (let k = 0; k < 6; k++) {
    const [bw, bh, bd] = [0.5 + rng() * 0.5, 0.35 + rng() * 0.4, 0.4 + rng() * 0.4];
    const [x, z] = [(rng() - 0.5) * w * 1.2, (rng() - 0.5) * d * 1.2];
    const y = k < 4 ? 0.18 : 0.18 + 0.55;
    wood.push(bx(bw, bh, bd, x, y + bh / 2, z, mix([0.42, 0.32, 0.22], [0.3, 0.24, 0.18], rng()), rng() * 1.2, (rng() - 0.5) * 0.15, (rng() - 0.5) * 0.15));
  }
  const spade = [rod([w * 0.9, 0.05, -d * 0.4], [w * 0.75, h * 0.9, -d * 0.2], 0.025, [0.4, 0.3, 0.2], 6), bx(0.22, 0.3, 0.03, w * 0.92, 0.12, -d * 0.43, IRON, 0.3, 0.2)];
  const hand = ball(0.07, -w * 0.55, 0.3, d * 0.62, [0.46, 0.5, 0.42], 0.5, 1); // what shows of it: something grey-green, the turned earth not deep enough
  return [P('rock', ground), P('wood', ...wood), P('metal', ...spade), P('bone', hand)];
};

/** The marble head of Hypnos ("Hypnos"): a godlike bearded face, Olympian brow, dense locks waving and poppy-crowned, on a pedestal cut ΥΠΝΟΣ. */
const hypnosHead: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const ped = h * 0.3;
  const stone = mul(MARBLE, 0.96);
  const block: Geo[] = [
    bx(w * 2, ped * 0.14, d * 2, 0, ped * 0.07, 0, mul(stone, 0.86)), bx(w * 1.8, ped * 0.72, d * 1.8, 0, ped * 0.5, 0, stone), bx(w * 1.95, ped * 0.14, d * 1.95, 0, ped * 0.93, 0, mul(stone, 0.92)),
  ];
  // ΥΠΝΟΣ, cut into its front
  const L: Geo[] = [];
  const lh = ped * 0.28;
  const [ly, lz, st] = [ped * 0.5, d * 0.9 + 0.012, 0.05];
  const xs = [-0.9, -0.45, 0, 0.45, 0.9].map((k) => k * w * 0.8);
  const ink: Rgb = mul(stone, 0.42);
  L.push(bar([xs[0]! - lh * 0.3, ly + lh / 2, lz], [xs[0]!, ly, lz], st, 0.02, ink), bar([xs[0]! + lh * 0.3, ly + lh / 2, lz], [xs[0]!, ly, lz], st, 0.02, ink), bx(st, lh / 2, 0.02, xs[0]!, ly - lh / 4, lz, ink)); // Υ
  L.push(bx(lh * 0.7, st, 0.02, xs[1]!, ly + lh / 2, lz, ink), bx(st, lh, 0.02, xs[1]! - lh * 0.3, ly, lz, ink), bx(st, lh, 0.02, xs[1]! + lh * 0.3, ly, lz, ink)); // Π
  L.push(bx(st, lh, 0.02, xs[2]! - lh * 0.3, ly, lz, ink), bx(st, lh, 0.02, xs[2]! + lh * 0.3, ly, lz, ink), bar([xs[2]! - lh * 0.3, ly + lh / 2, lz], [xs[2]! + lh * 0.3, ly - lh / 2, lz], st, 0.02, ink)); // Ν
  for (let k = 0; k < 10; k++) { const [a0, a1] = [(k / 10) * Math.PI * 2, ((k + 1) / 10) * Math.PI * 2]; L.push(bar([xs[3]! + Math.sin(a0) * lh * 0.32, ly + Math.cos(a0) * lh * 0.45, lz], [xs[3]! + Math.sin(a1) * lh * 0.32, ly + Math.cos(a1) * lh * 0.45, lz], st, 0.02, ink)); } // Ο
  L.push(bx(lh * 0.6, st, 0.02, xs[4]!, ly + lh / 2, lz, ink), bx(lh * 0.6, st, 0.02, xs[4]!, ly - lh / 2, lz, ink), bar([xs[4]! - lh * 0.3, ly + lh / 2, lz], [xs[4]!, ly, lz], st, 0.02, ink), bar([xs[4]!, ly, lz], [xs[4]! - lh * 0.3, ly - lh / 2, lz], st, 0.02, ink)); // Σ
  // The head: a long face, the brow, the nose, the smiling lips, the beard in locks, the hair in waves, the poppies of the crown.
  const hh = h - ped;
  const [cy0, R] = [ped + hh * 0.5, Math.min(w, d) * 0.78];
  const head: Geo[] = [
    ball(R, 0, cy0, 0, stone, 1.32, 3), // the skull and face
    cy(R * 0.5, R * 0.6, hh * 0.22, 0, ped + 0.02, -R * 0.1, mul(stone, 0.94), 14), // the neck
    bx(R * 1.05, R * 0.14, R * 0.4, 0, cy0 + R * 0.38, R * 0.78, mul(stone, 1.02)), // the Olympian brow
    bar([0, cy0 + R * 0.34, R * 0.95], [0, cy0 - R * 0.1, R * 1.2], R * 0.2, R * 0.22, stone), // the nose
    ball(R * 0.17, -R * 0.36, cy0 + R * 0.18, R * 0.86, mul(stone, 0.9), 0.55, 1), ball(R * 0.17, R * 0.36, cy0 + R * 0.18, R * 0.86, mul(stone, 0.9), 0.55, 1), // the closed lids of sleep
    bx(R * 0.42, R * 0.06, R * 0.1, 0, cy0 - R * 0.3, R * 1.02, mul(stone, 0.75)), // the curved, smiling lips
    bx(R * 0.12, R * 0.05, R * 0.08, -R * 0.24, cy0 - R * 0.26, R * 1.0, mul(stone, 0.75), 0, 0, 0.5), bx(R * 0.12, R * 0.05, R * 0.08, R * 0.24, cy0 - R * 0.26, R * 1.0, mul(stone, 0.75), 0, 0, -0.5),
  ];
  const rng = createRng(p.seed * 97 + 5);
  for (let k = 0; k < 22; k++) { // the beard in curls
    const a = -1.2 + (k % 11) * 0.24;
    const row = Math.floor(k / 11);
    head.push(ball(R * (0.2 - row * 0.03), Math.sin(a) * R * 0.86, cy0 - R * (0.62 + row * 0.32) + Math.cos(a * 2) * 0.05, Math.cos(a) * R * 0.72 + R * 0.1, mul(stone, 0.92 + rng() * 0.1), 1.3, 1));
  }
  for (let k = 0; k < 26; k++) { // the dense, waving locks
    const a = (k / 26) * Math.PI * 2;
    if (Math.cos(a) > 0.55) continue; // the face is bare
    head.push(ball(R * 0.3, Math.sin(a) * R * 0.98, cy0 + R * 0.7 + Math.sin(k * 1.7) * 0.08, Math.cos(a) * R * 0.92, mul(stone, 0.9 + rng() * 0.12), 1.4, 1));
    head.push(ball(R * 0.24, Math.sin(a) * R * 1.02, cy0 + R * 0.1, Math.cos(a) * R * 0.88, mul(stone, 0.88 + rng() * 0.1), 1.6, 1));
  }
  const crown: Geo[] = [];
  for (let k = 0; k < 14; k++) { // the poppy crown: heads and seed-pods in a wreath
    const a = (k / 14) * Math.PI * 2;
    const onBand = (b: number): [number, number, number] => [Math.sin(b) * R * 0.95, cy0 + R * 1.08 + Math.cos(b) * R * 0.08, Math.cos(b) * R * 0.88];
    const [x, y, z] = onBand(a);
    crown.push(bar(onBand(a), onBand(a + Math.PI / 7), R * 0.09, R * 0.09, mul(stone, 0.96))); // the band it is bound on, clear of his brow and round into the locks
    crown.push(k % 2 ? turned([[0.001, 0], [R * 0.13, R * 0.08], [R * 0.11, R * 0.2], [R * 0.06, R * 0.24]], x, y, z, mul(stone, 1.02), 8) : ball(R * 0.15, x, y + R * 0.05, z, mul(stone, 1.04), 0.6, 1));
    for (let j = 0; j < 4 && k % 2 === 0; j++) crown.push(ball(R * 0.08, x + Math.sin(j * 1.57) * R * 0.12, y + R * 0.08, z + Math.cos(j * 1.57) * R * 0.12, mul(stone, 1.06), 0.4, 0));
  }
  for (const sx of [-1, 1]) { // the wings at the temples, folded back
    for (let j = 0; j < 5; j++) crown.push(bx(R * 0.08, R * (0.22 + j * 0.03), R * (0.7 - j * 0.1), sx * R * (1.02 + j * 0.02), cy0 + R * (0.5 + j * 0.13), -R * (0.15 + j * 0.06), mul(stone, 0.95), sx * 0.25, -0.5 - j * 0.1));
  }
  return [P('stone', ...block), P('dressing', ...L), P('stone', ...head), P('stone', ...crown)];
};

/** A block of marble as it came from the quarry, a face begun in one side of it, the sculptor's chisel and mallet laid on it. */
const marbleBlock: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = createRng(p.seed * 83 + 1);
  const stone = mul(MARBLE, 0.9 + rng() * 0.08);
  const geos: Geo[] = [bx(w * 2, h * 0.94, d * 2, 0, h * 0.47, 0, stone, 0, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.04), bx(w * 1.7, h * 0.1, d * 1.6, 0.05, h * 0.97, -0.05, mul(stone, 1.04), 0.1)];
  if (p.seed % 2 === 0) { // a face half out of it
    const R = Math.min(w, h) * 0.38;
    geos.push(ball(R, 0, h * 0.55, d * 0.95, mul(stone, 1.05), 1.2, 2), bar([0, h * 0.6, d + R * 0.8], [0, h * 0.5, d + R * 1.0], R * 0.2, R * 0.2, stone));
  }
  const tools = [bx(0.03, 0.02, 0.24, w * 0.4, h * 1.03, 0, IRON, 0.4), cy(0.07, 0.07, 0.16, -w * 0.3, h * 1.02, 0.1, [0.5, 0.4, 0.28], 8).rotateZ(Math.PI / 2), bx(0.03, 0.03, 0.3, -w * 0.3, h * 1.04, 0.24, [0.5, 0.4, 0.28])];
  const chips: Geo[] = [];
  for (let k = 0; k < 14; k++) chips.push(ball(0.04 + rng() * 0.05, (rng() - 0.5) * w * 3.4, 0.02, d + rng() * 0.9, stone, 0.5, 0));
  return [P('stone', ...geos, ...chips), P('metal', ...tools)];
};

/** A Greek couch (a kline) with its bolster and a throw, a low table by it with a cup and the vial of the drug. */
const couch: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const stone = mul(MARBLE, 0.9);
  const frame: Geo[] = [bx(w * 2, h * 0.12, d * 1.6, 0, h * 0.42, -d * 0.2, mul(OAK, 1.2))];
  for (const sx of [-1, 1]) for (const sz of [-1, 0.6]) frame.push(turned([[0.06, 0], [0.04, h * 0.1], [0.07, h * 0.2], [0.04, h * 0.36]], sx * (w - 0.12), 0, sz * d * 0.7, mul(OAK, 1.3), 8));
  frame.push(bar([-w, h * 0.48, -d * 0.2], [-w - 0.05, h, -d * 0.2], 0.1, d * 1.5, mul(OAK, 1.2)));
  const cloth: Geo[] = [bx(w * 1.95, h * 0.1, d * 1.5, 0, h * 0.53, -d * 0.2, [0.52, 0.2, 0.18]), cy(0.16, 0.16, d * 1.3, -w + 0.3, h * 0.66, -d * 0.2, [0.62, 0.52, 0.32], 10).rotateX(Math.PI / 2).translate(0, 0, 0)];
  cloth.push(bx(w * 0.9, 0.04, d * 1.2, w * 0.3, h * 0.6, -d * 0.1, [0.3, 0.26, 0.4], 0.1));
  const table = [cy(0.3, 0.3, 0.04, w * 0.7, h * 0.45, d * 0.75, stone, 14), cy(0.05, 0.05, h * 0.45, w * 0.7, 0, d * 0.75, stone, 8)];
  const vessels = [turned([[0.001, 0], [0.04, 0.01], [0.03, 0.05], [0.07, 0.1], [0.07, 0.12]], w * 0.62, h * 0.49, d * 0.7, mul(GOLD, 0.8), 10), turned([[0.03, 0], [0.035, 0.08], [0.012, 0.12], [0.014, 0.15]], w * 0.82, h * 0.49, d * 0.82, [0.5, 0.3, 0.5], 8)];
  return [P('wood', ...frame), P('cloth', ...cloth), P('stone', ...table), P('metal', ...vessels)];
};

/** Erich Zann's iron music-rack with its sheets, and his chair with the viol leaned on it and its bow. */
const violRack: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const iron = mul(IRON, 1.2);
  const rack: Geo[] = [rod([0, 0, 0], [0, h * 0.82, 0], 0.016, iron, 6), bx(0.62, 0.42, 0.02, 0, h * 0.86, 0.02, iron, 0, -0.35)];
  for (let k = 0; k < 3; k++) { const a = k * 2.1; rack.push(rod([0, 0.3, 0], [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], 0.012, iron, 5)); }
  const sheets = [bx(0.5, 0.36, 0.012, 0.02, h * 0.88, 0.05, PAPER, 0.04, -0.35), bx(0.46, 0.34, 0.01, -0.06, h * 0.9, 0.07, mul(PAPER, 0.92), -0.1, -0.35)];
  for (let k = 0; k < 6; k++) sheets.push(bx(0.44, 0.003, 0.01, 0.02, h * 0.82 + k * 0.05, 0.08 + k * 0.02 * 0, [0.2, 0.18, 0.16], 0.04, -0.35));
  const [cx, cz] = [w * 0.55, -d * 0.2];
  const chair: Geo[] = [bx(0.46, 0.05, 0.44, cx, 0.46, cz, [0.32, 0.24, 0.17])];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) chair.push(bx(0.04, 0.46, 0.04, cx + sx * 0.2, 0.23, cz + sz * 0.19, [0.28, 0.2, 0.14]));
  for (const sx of [-1, 1]) chair.push(bx(0.04, 0.6, 0.04, cx + sx * 0.2, 0.76, cz - 0.19, [0.28, 0.2, 0.14]));
  chair.push(bx(0.44, 0.12, 0.03, cx, 0.96, cz - 0.19, [0.3, 0.22, 0.15]));
  const varnish: Rgb = [0.46, 0.22, 0.1];
  const viol: Geo[] = [ // leaned against the chair's seat, its scroll over the back
    turned([[0.001, 0], [0.2, 0.04], [0.22, 0.2], [0.15, 0.32], [0.2, 0.46], [0.18, 0.6], [0.06, 0.64]], 0, 0, 0, varnish, 12).scale(1, 1, 0.4),
    bx(0.05, 0.6, 0.04, 0, 0.9, 0.04, [0.08, 0.06, 0.05]), ball(0.05, 0, 1.24, 0.03, mul(varnish, 0.8), 1.4, 1),
  ].map((g) => g.rotateX(-0.28).translate(cx - 0.45, 0.02, cz + 0.32));
  const bow = rod([cx - 0.8, 0.01, cz + 0.4], [cx - 0.1, 0.02, cz + 0.6], 0.008, [0.3, 0.2, 0.12], 5);
  return [P('metal', ...rack), P('cloth', ...sheets), P('wood', ...chair), P('wood', ...viol, bow)];
};

/** Zann's tiny iron bedstead, its thin mattress and grey blanket. */
const ironBed: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const iron = mul(IRON, 1.1);
  const frame: Geo[] = [];
  for (const sx of [-1, 1]) {
    frame.push(bx(0.04, 1.0, 0.04, sx * w, 0.5, -d, iron), bx(0.04, 0.7, 0.04, sx * w, 0.35, d, iron));
    frame.push(bx(0.03, 0.03, d * 2, sx * w, 0.36, 0, iron));
  }
  for (let k = 0; k < 7; k++) frame.push(bx(0.018, 0.6, 0.018, -w + (k / 6) * w * 2, 0.6, -d, iron), bx(0.018, 0.3, 0.018, -w + (k / 6) * w * 2, 0.5, d, iron));
  frame.push(bx(w * 2 + 0.04, 0.03, 0.03, 0, 0.98, -d, iron), bx(w * 2 + 0.04, 0.03, 0.03, 0, 0.68, d, iron));
  const cloth = [bx(w * 2 - 0.08, 0.1, d * 2 - 0.06, 0, 0.42, 0, [0.6, 0.56, 0.48]), bx(w * 2 - 0.02, 0.05, d * 1.3, 0, 0.5, d * 0.3, [0.36, 0.36, 0.38], 0, 0.04), bx(w * 1.2, 0.08, 0.3, 0, 0.52, -d + 0.25, [0.72, 0.7, 0.64])];
  return [P('metal', ...frame), P('cloth', ...cloth)];
};

/** A dingy washstand with its basin and ewer, a cracked glass over it. */
const washstand: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const wood = [bx(w * 2, 0.05, d * 2, 0, 0.78, 0, PINE), bx(w * 2 - 0.1, 0.6, d * 2 - 0.1, 0, 0.42, -0.02, mul(PINE, 0.7)), bx(w * 2, 0.4, 0.04, 0, 1.0, -d + 0.02, mul(PINE, 0.8))];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wood.push(bx(0.05, 0.8, 0.05, sx * (w - 0.04), 0.4, sz * (d - 0.04), mul(PINE, 0.8)));
  const ware = [turned([[0.001, 0], [0.1, 0.01], [0.17, 0.08], [0.18, 0.1]], -w * 0.25, 0.805, 0.02, [0.84, 0.82, 0.76], 12), turned([[0.07, 0], [0.09, 0.08], [0.06, 0.2], [0.05, 0.26], [0.07, 0.3]], w * 0.5, 0.805, 0, [0.8, 0.78, 0.7], 10)];
  return [P('wood', ...wood), P('bone', ...ware)];
};

/** Zann's music strewn over the boards: a drift of loose sheets, a few with their staves (walked over: no collider). */
const sheets: ShapeFn = (p) => {
  const rng = createRng(p.seed * 61 + 5);
  const leaves: Geo[] = [];
  const staves: Geo[] = [];
  const n = 5 + Math.floor(rng() * 4);
  const flat = Array.from({ length: n }, () => ({ x: (rng() - 0.5) * p.w * 1.6, z: (rng() - 0.5) * p.d * 1.6, r: 0.18, ry: rng() * Math.PI, c: rng(), stave: rng() < 0.6 }));
  const on = layers(flat); // (2026-12-22: each on those it fell on; they lay in one another's plane, and half of them under the floor)
  flat.forEach(({ x, z, ry, c, stave }, k) => {
    const y = floorOf(p) + 0.005 + on[k]! * 0.0055;
    leaves.push(bx(0.22, 0.004, 0.3, x, y, z, mix(PAPER, [0.78, 0.72, 0.58], c), ry));
    if (!stave) return;
    const [cos, sin] = [Math.cos(ry), Math.sin(ry)];
    for (let l = 0; l < 4; l++) {
      const along = -0.1 + l * 0.065; // a stave across the sheet, in its own frame
      staves.push(bx(0.17, 0.002, 0.006, x + sin * along, y + 0.0035, z + cos * along, [0.2, 0.18, 0.16], ry));
    }
  });
  return [P('wood', ...leaves), P('trim', ...staves)];
};

/** A piece with a room's own light above it, `y` metres over its foot: the moon at Ephraim's window, the Crown at the dreamer's, the void
 *  at Zann's, the storm at the Whateleys' burst gable (the window's geometry is the room's, render/lore/rooms*.ts). */
const withLight = (base: ShapeFn, kind: 'window' | 'sigil', y: number, halo?: number): ShapeFn => (p, c) => [...base(p, c), { mat: 'glow', light: kind, at: [0, y, 0], ...(halo !== undefined && { halo }) }];

/** Ephraim's brass telescope on its tripod, turned on the reef. */
const telescope: ShapeFn = (p) => {
  const h = p.h;
  const legs: Geo[] = [0, 1, 2].map((k) => rod([Math.sin(k * 2.094) * p.w * 0.9, 0, Math.cos(k * 2.094) * p.d * 0.9], [0, h * 0.62, 0], 0.022, [0.24, 0.16, 0.1], 6));
  const brass: Geo[] = [cy(0.05, 0.05, 0.1, 0, h * 0.6, 0, mul(BRASS, 0.8), 10)];
  const [a, b]: [[number, number, number], [number, number, number]] = [[0, h * 0.42 + 0.14, -0.55], [0, h * 0.78 + 0.14, 0.55]]; // balanced on the tripod's head (2026-12-22: it lay a foot over it)
  brass.push(rod(a, b, 0.045, BRASS, 12, 0.06), rod([0, a[1] + 0.02, -0.55], [0, a[1] - h * 0.02, -0.7], 0.03, mul(BRASS, 0.7), 10, 0.03));
  for (const t of [0.2, 0.5, 0.8]) brass.push(rod([0, a[1] + (b[1] - a[1]) * t - 0.012, a[2] + (b[2] - a[2]) * t - 0.012], [0, a[1] + (b[1] - a[1]) * t + 0.012, a[2] + (b[2] - a[2]) * t + 0.012], 0.065, mul(BRASS, 0.7), 12));
  return [P('wood', ...legs), P('metal', ...brass)];
};

/** The sculptor's modelling stand: a turned post on three feet, a board, the clay under a damp cloth. */
const sculptStand: ShapeFn = (p) => {
  const h = p.h;
  const wood: Geo[] = [0, 1, 2].map((k) => bx(0.08, 0.08, p.w * 1.9, Math.sin(k * 2.094) * p.w * 0.45, 0.04, Math.cos(k * 2.094) * p.w * 0.45, OAK, k * 2.094));
  wood.push(turned([[0.06, 0], [0.05, h * 0.3], [0.07, h * 0.32], [0.045, h * 0.7], [0.06, h * 0.86]], 0, 0.08, 0, OAK, 10), cy(p.w * 0.8, p.w * 0.8, 0.05, 0, h * 0.86 + 0.08, 0, mul(OAK, 0.9), 14));
  const clay = ball(p.w * 0.55, 0, h * 0.86 + 0.13 + p.w * 0.4, 0, [0.66, 0.58, 0.5], 1.3, 1);
  const cloth = turned([[p.w * 0.62, 0], [p.w * 0.6, p.w * 0.5], [p.w * 0.4, p.w * 1.1], [0.001, p.w * 1.3]], 0, h * 0.86 + 0.13, 0, [0.7, 0.68, 0.64], 9);
  return [P('wood', ...wood), P('stone', clay), P('cloth', cloth)];
};

/** The boards and laths the thing burst out through, fallen in under the gable (walked over: no collider). */
const splinters: ShapeFn = (p) => {
  const rng = createRng(p.seed * 71 + 3);
  const boards: Geo[] = [];
  const [foot, lean] = [floorOf(p), (): number => (rng() - 0.5) * 0.09]; // (2026-12-22: each lies a little out of true on what is under it: all dead level, they lay in one another's plane and in the floor's)
  for (let k = 0; k < 7; k++) {
    const len = 0.8 + rng() * 1.4;
    boards.push(bx(0.16 + rng() * 0.1, 0.025, len, (rng() - 0.5) * p.w * 1.6, foot + 0.016 + k * 0.006, (rng() - 0.5) * p.d * 1.4, mix(PINE, [0.3, 0.26, 0.2], rng()), rng() * Math.PI, lean(), lean()));
  }
  for (let k = 0; k < 9; k++) boards.push(bx(0.03, 0.02, 0.3 + rng() * 0.5, (rng() - 0.5) * p.w * 1.8, foot + 0.012 + (k % 4) * 0.006, (rng() - 0.5) * p.d * 1.6, mix(PINE, [0.4, 0.34, 0.26], rng()), rng() * Math.PI, lean(), lean()));
  return [P('wood', ...boards)];
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  lb_telescope: withLight(telescope, 'window', 3.0), lb_sculpt_stand: withLight(sculptStand, 'window', 3.6), lb_sheets_sill: withLight(sheets, 'sigil', 3.1, 0.9), lb_splinters: withLight(splinters, 'sigil', 3.0, 0.9),
  lb_bottle_table: bottleTable, lb_idol_stone: idolStone, lb_gnarled_tree: gnarledTree, lb_gold_chest: goldChest,
  lb_gold_pedestal: goldPedestal,
  lb_folios: folios, lb_ooze: ooze, lb_pen: pen,
  lb_buried_boxes: buriedBoxes,
  lb_hypnos_head: hypnosHead, lb_marble_block: marbleBlock, lb_couch: couch,
  lb_viol_rack: violRack, lb_iron_bed: ironBed, lb_washstand: washstand, lb_sheets: sheets,
};

void BONE;
