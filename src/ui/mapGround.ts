/**
 * The ground of a map's sheet (drawn anew on 2026-12-25: it was blocks of flat colour four metres across): an old survey on vellum, washed by
 * hand with the colour of each realm's own earth. The lie of the land is read at nodes `STEP` metres apart and drawn at `ART_PX`, its form
 * carried smoothly between them (a quadratic spline), so a hill is lit as a hill, by a light from the upper left as maps are; over it the
 * contour lines, every fifth of them heavier, the shore in ink with the engraver's lines out over the water, and the tooth and stains of
 * the skin it is drawn on. Everything is a function of where it lies in the world, so two realms' sheets meet without a seam, their
 * washes running into each other. Made a row at a time, so no frame waits for it (`step`). A sheet is laid out as the map shows it: north
 * up, and +x to the left (mapView.ts).
 */

import type { GroundTexture, RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { coastOf } from '../world/coast';
import { strandAt, surface } from '../world/terrain';
import { chunkOf, chunkRect, nearestLand, rectDistance, regionAt, regionRect, walkableChunk, type Rect } from '../world/worldMap';

export const ART_PX = 0.5; // metres a pixel
export const MARGIN = WORLD.chunk; // metres a sheet goes on past its realm's border, on every side: the coast (2026-12-22)
const STEP = 4; // metres between the nodes the ground is read at
const PAD = 2; // nodes read past the sheet's edge, for the spline and the blurs
const CONTOUR = 6; // metres between contour lines
const HEAVY = 5; // every fifth is heavier
const RELIEF = 2.6; // how much steeper the land is lit than it is

type Rgb = readonly [number, number, number];
/** The wash each kind of ground is laid with, on the vellum. */
const WASH: Readonly<Record<GroundTexture, Rgb>> = {
  grass: [149, 136, 98], mud: [136, 118, 90], sand: [172, 150, 108], snow: [176, 176, 172], slab: [124, 122, 128],
  stone: [114, 126, 119], flesh: [146, 110, 102], water: [96, 102, 130], rot: [122, 114, 86], dirt: [148, 121, 87], gravel: [138, 130, 116], leaves: [154, 116, 72],
};
const SHALLOW: Rgb = [112, 126, 122];
const DEEP: Rgb = [40, 53, 64];
const INK: Rgb = [38, 28, 22];
const SHADE: Rgb = [66, 52, 46]; // what a slope turned from the light goes toward: a cool brown, not black
/** The lines an engraver runs along a coast, metres out from the shore. */
const WATERLINES = [2.4, 5.4, 9.4, 14.6, 21.4, 30] as const;
const OUT = 58; // metres from the shore at which the open sea is no longer drawn

/** The ground a region's sheet covers: its own, and the margin about it. */
export function sheetOf(r: RegionDef): Rect {
  const rc = regionRect(r);
  return { x0: rc.x0 - MARGIN, z0: rc.z0 - MARGIN, x1: rc.x1 + MARGIN, z1: rc.z1 + MARGIN };
}

const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const TILE = 512; // pixels: how far the skin's own grain goes before it repeats
let skin: { grain: Float32Array; stain: Float32Array } | null = null;
/** The vellum: its grain, and the slow stains across it, each about nought and repeating without a seam. */
export function vellum(): { grain: Float32Array; stain: Float32Array } {
  if (skin) return skin;
  let a = 1928;
  const rnd = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const raw = Float32Array.from({ length: TILE * TILE }, () => rnd() * 2 - 1);
  const grain = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) { // (fibres lie a little along the sheet)
      const row = y * TILE;
      grain[row + x] = 0.42 * raw[row + x] + 0.33 * raw[row + ((x + 1) % TILE)] + 0.25 * raw[row + ((x + 2) % TILE)];
    }
  }
  const stain = new Float32Array(TILE * TILE);
  for (const [n, k] of [[4, 0.5], [9, 0.3], [23, 0.2]] as const) {
    const lattice = Float32Array.from({ length: n * n }, () => rnd() * 2 - 1);
    const part = Float32Array.from({ length: TILE }, (_, x) => smooth(0, 1, (x / TILE) * n - Math.floor((x / TILE) * n)));
    const line = new Float32Array(TILE + 1);
    for (let y = 0; y < TILE; y++) {
      const j = Math.floor((y / TILE) * n);
      const [low, high, fv] = [j * n, ((j + 1) % n) * n, part[y]];
      for (let i = 0; i <= n; i++) line[i] = lattice[low + (i % n)] * (1 - fv) + lattice[high + (i % n)] * fv; // (the lattice at this height)
      for (let x = 0; x < TILE; x++) {
        const i = Math.floor((x / TILE) * n);
        stain[y * TILE + x] += k * (line[i] * (1 - part[x]) + line[i + 1] * part[x]);
      }
    }
  }
  return (skin = { grain, stain });
}

export interface Ground {
  readonly width: number; // pixels
  readonly height: number;
  readonly image: ImageData;
  /** How many of its rows of pixels are finished: what is above is not, while this is 0 and the ground is being read. */
  readonly drawn: number;
  /** Does the next piece of work, a millisecond or so; false when there is none left. */
  step(): boolean;
  /** The height and the slope of the ground at a point of the sheet (pixels), once it is read: for the marks of what is steep. */
  slopeAt(px: number, py: number): readonly [down: number, across: number, h: number];
}

/** The metres from (x, z), within the land, to the nearest ground that is no land at all; Infinity where there is none near. */
function toBrink(x: number, z: number): number {
  let least = Infinity;
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!walkableChunk(cx + i, cz + j)) least = Math.min(least, rectDistance(chunkRect(cx + i, cz + j), x, z));
  return least;
}

export function createGround(region: RegionDef, make: (w: number, h: number) => ImageData): Ground {
  const rc = sheetOf(region);
  const own = regionRect(region);
  const [width, height] = [(rc.x1 - rc.x0) / ART_PX, (rc.z1 - rc.z0) / ART_PX];
  const image = make(width, height);
  const cols = (rc.x1 - rc.x0) / STEP + 1 + 2 * PAD;
  const rows = (rc.z1 - rc.z0) / STEP + 1 + 2 * PAD;
  const field = (): Float32Array => new Float32Array(cols * rows);
  const [heights, reds, greens, blues, shown, shore, broad] = [field(), field(), field(), field(), field(), field(), field()];
  const xOf = (i: number): number => rc.x1 - (i - PAD) * STEP; // (+x lies to the left)
  const zOf = (j: number): number => rc.z1 - (j - PAD) * STEP;
  const [ground, sand] = [WASH[region.biome.texture], WASH[coastOf(region.id).beach]];

  /** The wash at a node: the mean of the realms' about it, so one runs into the next across their border. */
  function wash(k: number, x: number, z: number, beach: number): void {
    let [r, g, b] = [0, 0, 0];
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const about = regionAt(x + i * 26, z + j * 26);
        const c = about ? WASH[about.biome.texture] : ground;
        [r, g, b] = [r + c[0] / 9, g + c[1] / 9, b + c[2] / 9];
      }
    }
    [reds[k], greens[k], blues[k]] = [r + (sand[0] - r) * beach, g + (sand[1] - g) * beach, b + (sand[2] - b) * beach];
  }

  /** Reads one row of nodes. */
  function read(j: number): void {
    const z = zOf(j);
    for (let i = 0; i < cols; i++) {
      const x = xOf(i);
      const k = j * cols + i;
      heights[k] = surface(x, z);
      const past = rectDistance(own, x, z); // metres out on the sheet's margin: the realm's coast, or nothing
      const near = past ? nearestLand(x, z) : null;
      shown[k] = past && (!near || past - near.off > STEP) ? 0 : 1; // (a node of the next realm's is drawn on its own sheet)
      wash(k, x, z, (past ? (strandAt(x, z)?.beach ?? 0) : 0) * 0.8);
    }
  }

  /** The metres from each node to the shore, over the water less than nought: two passes over the sheet, begun at the nodes the shore runs between. */
  function measureShore(): void {
    const sea = WORLD.seaLevel;
    shore.fill(1e6);
    const wet = (k: number): boolean => heights[k] < sea;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        for (const n of [i + 1 < cols ? k + 1 : -1, j + 1 < rows ? k + cols : -1]) {
          if (n < 0 || wet(n) === wet(k)) continue;
          const [a, b] = [Math.abs(heights[k] - sea), Math.abs(heights[n] - sea)];
          const share = a / (a + b || 1);
          shore[k] = Math.min(shore[k], share * STEP);
          shore[n] = Math.min(shore[n], (1 - share) * STEP);
        }
      }
    }
    const [D, X] = [STEP, STEP * Math.SQRT2];
    const pass = (j: number, i: number, s: 1 | -1): void => {
      const k = j * cols + i;
      const [side, up] = [i - s >= 0 && i - s < cols, j - s >= 0 && j - s < rows];
      let d = shore[k];
      if (side) d = Math.min(d, shore[k - s] + D);
      if (up) {
        d = Math.min(d, shore[k - s * cols] + D);
        if (i > 0) d = Math.min(d, shore[k - s * cols - 1] + X);
        if (i < cols - 1) d = Math.min(d, shore[k - s * cols + 1] + X);
      }
      shore[k] = d;
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pass(j, i, 1);
    for (let j = rows - 1; j >= 0; j--) for (let i = cols - 1; i >= 0; i--) pass(j, i, -1);
    for (let k = 0; k < shore.length; k++) if (wet(k)) shore[k] = -shore[k];
  }

  /** The open sea goes off into the bare skin of the sheet, and so does what of it lies at the land's own border. */
  function fadeSea(): void {
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        if (shore[k] >= 0 || !shown[k]) continue;
        const [x, z] = [xOf(i), zOf(j)];
        const open = 1 - smooth(OUT * 0.35, OUT, -shore[k]);
        const within = rectDistance(own, x, z) ? 0 : smooth(0, 56, toBrink(x, z));
        shown[k] *= Math.max(open, within);
      }
    }
  }

  /** How far each node stands over the land about it, metres: ridges are lighter, and the valleys keep the damp. */
  function weighForms(): void {
    const R = 7; // nodes
    const mean = field();
    const across = field();
    const run = (from: Float32Array, to: Float32Array, n: number, m: number, along: number, over: number): void => {
      for (let q = 0; q < m; q++) {
        let sum = 0;
        const at = (p: number): number => from[clamp(p, 0, n - 1) * along + q * over];
        for (let p = -R; p <= R; p++) sum += at(p);
        for (let p = 0; p < n; p++) {
          to[p * along + q * over] = sum / (2 * R + 1);
          sum += at(p + R + 1) - at(p - R);
        }
      }
    };
    run(heights, across, cols, rows, 1, cols);
    run(across, mean, rows, cols, cols, 1);
    for (let k = 0; k < broad.length; k++) broad[k] = heights[k] - mean[k];
  }

  // One row of pixels is drawn from three rows of nodes, blended down first and then along.
  const [down, steep] = [new Float32Array(cols), new Float32Array(cols)];
  const lines = [reds, greens, blues, shown, shore, broad].map((from) => ({ from, row: new Float32Array(cols) }));
  const [R, G, B, SHOWN, SHORE, BROAD] = lines.map((l) => l.row);

  function shadeRow(y: number): void {
    const { grain, stain } = vellum();
    const v = ((y + 0.5) * ART_PX) / STEP + PAD;
    const mid = Math.round(v);
    const s = v - mid;
    const [w0, w1, w2] = [0.5 * (0.5 - s) ** 2, 0.75 - s * s, 0.5 * (0.5 + s) ** 2];
    const [e0, e1, e2] = [s - 0.5, -2 * s, s + 0.5];
    const [up, here, below] = [(mid - 1) * cols, mid * cols, (mid + 1) * cols];
    for (let i = 0; i < cols; i++) {
      const [a, b, c] = [heights[up + i], heights[here + i], heights[below + i]];
      down[i] = w0 * a + w1 * b + w2 * c;
      steep[i] = (e0 * a + e1 * b + e2 * c) / STEP;
    }
    const j0 = Math.floor(v);
    const fv = v - j0;
    for (const { from, row } of lines) for (let i = 0; i < cols; i++) row[i] = from[j0 * cols + i] * (1 - fv) + from[(j0 + 1) * cols + i] * fv;

    const data = image.data;
    const ty = (((y - Math.round(rc.z1 / ART_PX)) % TILE) + TILE) % TILE * TILE;
    const ox = (((-Math.round(rc.x1 / ART_PX)) % TILE) + TILE) % TILE;
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      const u = ((x + 0.5) * ART_PX) / STEP + PAD;
      const i0 = Math.floor(u);
      const fu = u - i0;
      const seen = SHOWN[i0] * (1 - fu) + SHOWN[i0 + 1] * fu;
      if (seen <= 0.004) {
        data[p + 3] = 0;
        continue;
      }
      const m = Math.round(u);
      const t = u - m;
      const [a0, a1, a2] = [0.5 * (0.5 - t) ** 2, 0.75 - t * t, 0.5 * (0.5 + t) ** 2];
      const h = a0 * down[m - 1] + a1 * down[m] + a2 * down[m + 1];
      const gx = ((t - 0.5) * down[m - 1] - 2 * t * down[m] + (t + 0.5) * down[m + 1]) / STEP;
      const gy = a0 * steep[m - 1] + a1 * steep[m] + a2 * steep[m + 1];
      const off = SHORE[i0] * (1 - fu) + SHORE[i0 + 1] * fu;
      const k = ty + ((x + ox) % TILE);
      const [fine, slow] = [grain[k], stain[k]];
      let [r, g, b] = [0, 0, 0];
      if (off < 0) {
        const d = -off + slow * 1.4; // the hand that drew the lines was not a ruler's
        const deep = smooth(0, 34, d);
        [r, g, b] = [SHALLOW[0] + (DEEP[0] - SHALLOW[0]) * deep, SHALLOW[1] + (DEEP[1] - SHALLOW[1]) * deep, SHALLOW[2] + (DEEP[2] - SHALLOW[2]) * deep];
        let line = 0;
        for (let n = 0; n < WATERLINES.length; n++) line = Math.max(line, clamp(1.35 - Math.abs(d - WATERLINES[n]) / 0.42) * (0.62 - n * 0.085));
        const swell = clamp(1 - Math.abs((((y * ART_PX + slow * 5) % 6) + 6) % 6 - 3) / 0.32) * smooth(30, 46, d) * clamp(slow * 3 + 0.2) * 0.2; // long level strokes over the open water
        const cut = Math.min(0.7, line + swell);
        [r, g, b] = [r + (22 - r) * cut, g + (30 - g) * cut, b + (38 - b) * cut];
      } else {
        const [ex, ey] = [gx * RELIEF, gy * RELIEF];
        const lit = (0.56 * ex + 0.56 * ey + 0.61) / Math.sqrt(1 + ex * ex + ey * ey) / 0.61; // 1 on the level, more toward the light at the upper left
        const form = clamp((BROAD[i0] * (1 - fu) + BROAD[i0 + 1] * fu) * 0.022, -0.17, 0.17);
        const high = clamp((h - WORLD.seaLevel) / 60, 0, 1);
        const tone = (0.9 + 0.16 * high + form) * (0.56 + 0.44 * clamp(lit, 0, 1.75));
        const dark = clamp(1 - lit, 0, 1) * 0.46;
        const pale = clamp(lit - 1, 0, 0.75) * 0.3;
        [r, g, b] = [R[i0] * (1 - fu) + R[i0 + 1] * fu, G[i0] * (1 - fu) + G[i0 + 1] * fu, B[i0] * (1 - fu) + B[i0 + 1] * fu];
        [r, g, b] = [r + (208 - r) * high * 0.16, g + (198 - g) * high * 0.16, b + (178 - b) * high * 0.16];
        [r, g, b] = [r * tone, g * tone, b * tone];
        [r, g, b] = [r + (SHADE[0] - r) * dark, g + (SHADE[1] - g) * dark, b + (SHADE[2] - b) * dark];
        [r, g, b] = [r + (228 - r) * pale, g + (212 - g) * pale, b + (176 - b) * pale];
        const slope = Math.sqrt(gx * gx + gy * gy);
        const q = h / CONTOUR;
        const level = Math.round(q);
        const away = (Math.abs(q - level) * CONTOUR) / Math.max(slope, 0.02) / ART_PX; // pixels from the nearest contour
        const heavy = level % HEAVY === 0;
        const line = clamp(heavy ? 1.55 - away * 0.95 : 1.15 - away) * (heavy ? 0.42 : 0.24) * smooth(0.025, 0.07, slope);
        const wet = clamp(1 - off / 3.2) * 0.22; // the strand is dark where the water leaves it
        const cut = Math.min(0.8, line + wet);
        [r, g, b] = [r + (INK[0] - r) * cut, g + (INK[1] - g) * cut, b + (INK[2] - b) * cut];
      }
      const bank = clamp(1.5 - Math.abs(off + slow * 0.25) / 0.55) * 0.85; // the shore itself, in ink
      [r, g, b] = [r + (INK[0] - r) * bank, g + (INK[1] - g) * bank, b + (INK[2] - b) * bank];
      const paper = 1 + fine * 0.08 + slow * 0.17;
      data[p] = r * paper;
      data[p + 1] = g * paper;
      data[p + 2] = b * paper;
      data[p + 3] = 255 * seen;
    }
  }

  let row = 0;
  let drawn = -1; // -1 until the ground is read and weighed
  return {
    width,
    height,
    image,
    get drawn() {
      return Math.max(0, drawn);
    },
    step() {
      if (row < rows) {
        read(row++);
        return true;
      }
      if (drawn < 0) {
        measureShore();
        fadeSea();
        weighForms();
        vellum();
        drawn = 0;
        return true;
      }
      if (drawn >= height) return false;
      shadeRow(drawn++);
      return drawn < height;
    },
    slopeAt(px, py) {
      const [u, v] = [(px * ART_PX) / STEP + PAD, (py * ART_PX) / STEP + PAD];
      const k = Math.round(v) * cols + Math.round(u);
      return [(heights[k + cols] - heights[k - cols]) / (2 * STEP), (heights[k + 1] - heights[k - 1]) / (2 * STEP), heights[k]];
    },
  };
}
