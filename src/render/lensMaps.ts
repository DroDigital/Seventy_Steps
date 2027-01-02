/**
 * When ice and blood reach each place of the lens (2027-01-02; docs/AFFLICTION_LOOKS.md §4): two maps in the cells of a picture of 640 × 360, grown once. Window frost is not a noise with a threshold: a needle
 * shoots in from the edge of the glass, others leave it at sixty degrees on both sides, and others leave those, each later than what it stands on. So each place has the moment it is reached, and as much of the
 * ice is seen as the gauge has moments: it grows in and goes back by the same way. Blood wells at the edge and runs down from above, by the way each run finds. Pure: no Three.js.
 */

import { createRng, hash2, type Rng } from '../core/rng';

export const LENS_MAP = { w: 640, h: 360 } as const;
const { w: W, h: H } = LENS_MAP;
const NEVER = 255;

/** A map as the shader reads it: four bytes a place, its rows from the bottom. `r`: the moment it is reached, 0..254, 255 never. */
export type LensMap = Uint8Array<ArrayBuffer>;

const smooth = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** How far from the middle a place is, in picture heights. */
const fromMiddle = (x: number, y: number): number => Math.hypot(x - W / 2, y - H / 2) / H;

/** How far in ice may come (in cells from the nearest edge): far in the corners, hardly at all above and below the middle, where he stands and what he fights. */
export function iceReach(x: number, y: number): number {
  const across = Math.abs(x - W / 2) / (W / 2);
  const down = Math.abs(y - H / 2) / (H / 2);
  const low = y < H / 2 ? 1 : 0.72; // (cold air lies low)
  const corner = smooth(0.3, 1, across) * smooth(0.05, 1, down);
  return (17 + 44 * smooth(0.45, 0.95, across) + 108 * corner) * (0.45 + 0.55 * Math.max(low, corner * 0.9));
}
const inward = (x: number, y: number): number => Math.min(x, W - 1 - x, y, H - 1 - y);

/**
 * The ice. `g`: how bright its face is (a needle's back most, what leaves it less, by the way it faces); `b`: the moment the grey of hoar between the needles comes; `a`: where in the light it glints, its own at
 * each needle.
 */
export function growIce(seed = 0x1ce5): LensMap {
  const rng = createRng(seed);
  const when = new Float32Array(W * H).fill(9);
  const face = new Float32Array(W * H);
  const glint = new Float32Array(W * H);
  const whose = new Uint8Array(W * H); // which fern has it: where two meet, both stop
  let fernNo = 0;
  const lay = (x: number, y: number, t: number, bright: number, own: number): boolean => {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i < 0 || j < 0 || i >= W || j >= H) return false;
    const at = j * W + i;
    if (whose[at] && whose[at] !== fernNo) return false;
    whose[at] = fernNo;
    if (bright > face[at]!) [face[at], glint[at]] = [bright, own];
    if (t < when[at]!) when[at] = t;
    return true;
  };
  /**
   * A needle from (x, y) along `way`, `long` cells, begun at the moment `t` and `pace` moments a cell, bending so much a cell; what leaves it are its own. They leave it at sixty degrees and lean after it, no two
   * alike: long ones and short by turns, as the wet on the glass fed them.
   */
  const needle = (x: number, y: number, way: number, long: number, t: number, pace: number, bend: number, order: number): void => {
    const own = rng();
    const side = 0.55 + 0.45 * Math.cos(way - 2.1); // (what faces up and to the left is the brighter)
    const next = [2 + rng() * 3, 2 + rng() * 3]; // where the next leaves it, on either side
    const fed = rng() * 100;
    for (let s = 0; s < long; s++) {
      if (s > 2 && inward(x, y) > iceReach(x, y) * (0.72 + 0.56 * lumps(x, y, 24, 71))) return;
      const along = s / long;
      const bright = order === 0 ? 0.3 + 0.7 * side : (order === 1 ? 0.66 : 0.3) * side;
      if (!lay(x, y, t, bright * (1 - 0.45 * along), own) && s > 2) return;
      if (order === 0 && along < 0.5) lay(x + Math.sin(way), y - Math.cos(way), t + pace, 0.5 * side, own); // (its root is two cells thick)
      for (const k of [0, 1]) {
        if (order > 1 || s < next[k]!) continue;
        const turn = k === 0 ? -1 : 1;
        const much = 0.3 + 0.9 * lumps(s, fed + k * 31, order === 0 ? 13 : 5, 41);
        next[k] = s + (order === 0 ? 5 + 5 * rng() : 2 + 1.5 * rng());
        const leaf = order === 0 ? (0.62 * (long - s) * smooth(-0.1, 0.16, along) + 3) * much : Math.min(6, 1 + 0.3 * (long - s)) * (0.5 + 0.5 * much);
        if (leaf > 1.5) needle(x, y, way + turn * (1.05 - 0.12 * rng()), leaf, t + pace, pace * (order === 0 ? 1.5 : 2), -turn * (order === 0 ? 0.011 + 0.01 * rng() : 0) + bend, order + 1);
      }
      x += Math.cos(way);
      y += Math.sin(way);
      way += bend;
      t += pace;
      if (t > 0.985) return;
    }
  };
  const fern = (x: number, y: number, way: number, long: number, at: number, bend = (rng() - 0.5) * 0.034): void => {
    fernNo++;
    needle(x, y, way, long, at, (0.97 - at) / long, bend, 0);
  };
  const corners = [[0, 0, 0], [W - 1, 0, 1], [W - 1, H - 1, 2], [0, H - 1, 3]] as const;
  for (const off of [0.48, 0.14, 0.84]) for (const [x, y, turn] of corners) { // the corners: a fan of them each, the lower the longer
    const way = (turn + off + (rng() - 0.5) * 0.14) * (Math.PI / 2);
    fern(x, y, way, (y === 0 ? 176 : 118) * (off === 0.48 ? 1 : 0.8) * (0.85 + 0.3 * rng()), 0.02 + 0.06 * rng(), (off - 0.48) * -0.02 + (rng() - 0.5) * 0.02);
  }
  const edge = (n: number, place: (k: number) => [number, number, number], long: (k: number) => number): void => {
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5 + (rng() - 0.5) * 0.85) / n;
      const [x, y, way] = place(k);
      fern(x, y, way + (rng() - 0.5) * 1.1, long(k) * (0.4 + 1.1 * rng() ** 1.5), 0.08 + 0.34 * rng());
    }
  };
  const ends = (k: number): number => Math.abs(k * 2 - 1);
  edge(12, (k) => [k * W, 0, Math.PI / 2 + (k - 0.5) * 1.2], (k) => 42 + 90 * ends(k) ** 1.5); // (they lean out toward the corners' own)
  edge(7, (k) => [k * W, H - 1, -Math.PI / 2 - (k - 0.5) * 1.2], (k) => 20 + 70 * ends(k) ** 2);
  edge(5, (k) => [0, k * H, 0.3 - (k - 0.5) * 1.1], (k) => 70 + 40 * ends(k));
  edge(5, (k) => [W - 1, k * H, Math.PI - 0.3 + (k - 0.5) * 1.1], (k) => 70 + 40 * ends(k));

  // Between them the glass goes grey behind their front: from each needle outward, a little later with every cell, and not as far everywhere.
  const hoar = when.slice();
  const from = (at: number, near: number, far: number): void => {
    const t = hoar[near]! + far * (0.014 + 0.05 * hash2(at >> 1, 3, 17) ** 3);
    if (t < hoar[at]!) hoar[at] = t;
  };
  for (let j = 1; j < H; j++) for (let i = 1; i < W - 1; i++) {
    const at = j * W + i;
    from(at, at - 1, 1);
    from(at, at - W, 1);
    from(at, at - W - 1, 1.41);
    from(at, at - W + 1, 1.41);
  }
  for (let j = H - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) {
    const at = j * W + i;
    from(at, at + 1, 1);
    from(at, at + W, 1);
    from(at, at + W + 1, 1.41);
    from(at, at + W - 1, 1.41);
  }
  const out = new Uint8Array(W * H * 4);
  for (let at = 0; at < W * H; at++) {
    out[at * 4] = when[at]! > 1 ? NEVER : Math.round(when[at]! * 254);
    out[at * 4 + 1] = Math.round(Math.min(1, face[at]!) * 255);
    out[at * 4 + 2] = Math.round(Math.min(1, hoar[at]! + 0.05 + 0.25 * (lumps(at % W, Math.floor(at / W), 11, 23) - 0.3)) * 255);
    out[at * 4 + 3] = Math.round(glint[at]! * 255);
  }
  return out;
}

/** Noise as soft as a lump, `across` cells to one. */
function lumps(x: number, y: number, across: number, seed: number): number {
  const [u, v] = [x / across, y / across];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fx, fy] = [smooth(0, 1, u - i), smooth(0, 1, v - j)];
  const at = (a: number, b: number): number => hash2(a, b, seed);
  return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
}

/** How much blood wells at a part of the edge, 0..1: in a few places, most of them above, where the brow is. Between them the edge is bare. */
const wellAt = (x: number, y: number): number => smooth(0.5, 0.78, lumps(x, y, 62, 12) * (0.66 + 0.34 * (y / H)) + 0.17 * smooth(0.6, 1, Math.abs(x - W / 2) / (W / 2)) * (y / H));

/** And how far in it comes there, in cells: lumps of it, heaviest in the upper corners. */
function wellReach(x: number, y: number): number {
  const across = smooth(0.35, 1, Math.abs(x - W / 2) / (W / 2));
  const up = y / H;
  return (7 + 8 * up + 34 * across * smooth(0.5, 1, up) + 9 * across) * wellAt(x, y) * (0.15 + 0.95 * lumps(x, y, 25, 5)) * (0.5 + 0.8 * lumps(x, y, 9, 9));
}

/**
 * The blood. `g`: how thick it lies there; `b`: how far down its run a place is, in parts of 64 cells (0: it only wells there); `a`: that run's own number.
 */
export function runBlood(seed = 0xb100d): LensMap {
  const rng: Rng = createRng(seed);
  const when = new Float32Array(W * H).fill(9);
  const thick = new Float32Array(W * H);
  const along = new Uint8Array(W * H);
  const which = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const reach = wellReach(x, y);
    const d = inward(x, y);
    if (d >= reach) continue;
    const at = y * W + x;
    when[at] = 0.12 + 0.84 * (d / reach) ** 0.75;
    thick[at] = Math.sqrt(1 - d / reach) * (0.25 + 0.75 * lumps(x, y, 11, 3)) * (0.8 + 0.2 * lumps(x, y, 4, 4));
  }
  /** A run from (x, y) down, `long` cells, `wide` at its head; it may part in two. */
  const run = (x: number, y: number, long: number, wide: number, begun: number): void => {
    const own = 1 + Math.floor(rng() * 254);
    let [lean, turn] = [(rng() - 0.5) * 0.3, 0];
    for (let s = 0; s < long && y >= 0; s++) {
      if (fromMiddle(x, y) < 0.35) return;
      const share = s / long;
      const drop = Math.max(0, 1 - Math.abs(long - 4 - s) / 4) * (0.8 + 0.5 * wide); // the drop it ends in
      const half = Math.max(0.5, wide * (1 - 0.5 * share)) * (0.8 + 0.4 * lumps(s, own, 9, 2)) + drop;
      const t = begun + (0.97 - begun) * share ** 0.8;
      for (let i = Math.floor(x - half); i <= Math.ceil(x + half); i++) {
        const off = Math.abs(i - x) / (half + 0.35);
        if (off > 1 || i < 0 || i >= W) continue;
        const at = Math.round(y) * W + i;
        if (t < when[at]!) [when[at], along[at], which[at]] = [t, 1 + (s % 64) * 3, own];
        thick[at] = Math.max(thick[at]!, (0.5 + 0.5 * share) * Math.sqrt(Math.max(0, 1 - off * off)));
      }
      if (share > 0.2 && share < 0.6 && rng() < 0.012) run(x, y, (long - s) * (0.5 + 0.4 * rng()), wide * 0.7, t);
      if (rng() < 0.05) turn = (rng() - 0.5) * 0.9; // it finds its way: straight down a while, then aside
      turn *= 0.9;
      lean = lean * 0.94 + turn * 0.3;
      x += lean;
      y -= 1;
    }
  };
  for (let x = 6 + rng() * 10; x < W; x += 9 + rng() * 26) { // from where it wells, and there alone
    const much = wellAt(x, H - 2);
    const out = Math.abs(x / W - 0.5) * 2;
    if (much * (0.4 + out) > 0.3) run(x, H - 1, (26 + 190 * out ** 1.6) * (0.3 + 0.8 * rng()) * much, 0.9 + 1.5 * out * rng(), 0.16 + 0.36 * rng());
  }
  const out = new Uint8Array(W * H * 4);
  for (let at = 0; at < W * H; at++) {
    out[at * 4] = when[at]! > 1 ? NEVER : Math.round(when[at]! * 254);
    out[at * 4 + 1] = Math.round(Math.min(1, thick[at]!) * 255);
    out[at * 4 + 2] = along[at]!;
    out[at * 4 + 3] = which[at]!;
  }
  return out;
}
