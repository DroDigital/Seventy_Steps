/**
 * Round 125, the leaf atlas (spec §2: generated in code, no file), 2026-12-23 at four times the texels: thirty-two cells of 128 texels
 * (render/foliageCells.ts) in a sheet eight across and four up, cut out where the mist shows through: leaves, needles, fronds, strands and
 * blades with a hard edge, near grey, for the vertex colour to give their hue. The first sixteen keep the places they had in the old square
 * sheet, now its left half, so the library's baked UVs still find them. Its mips are made here and not by the GPU: a texel's colour is the
 * mean of the covered texels under it only (the cut-away ones do not darken the edge of a far crown), and its alpha their share, which the
 * world shader cuts by an ordered dither (shaders/world.ts FOLIAGE), so a far crown keeps as much of itself as it covers, stippled as the
 * PS1's dither is. Pure: no Three.js.
 */

import { canvas, resolve } from './foliageRaster';
import { CELL, drawCell, FOLIAGE_CELLS, QUARTER, WHOLE, type FoliageCell } from './foliageCells';

export { FOLIAGE_CELLS, QUARTER, type FoliageCell };
const [COLS, ROWS] = [8, 4]; // cells across and up
export const ATLAS = [CELL * COLS, CELL * ROWS] as const; // texels across and up
/** Geometry UV units across a cell: the sheet's left half is two units each way, as the whole of the old one was. */
const UNIT = 0.5;
/** A geometry's UVs to the sheet's own (render/worldMaterial.ts `uvScale`, render/foliageShadow.ts). */
export const FOLIAGE_UV = [1 / (UNIT * COLS), 1 / (UNIT * ROWS)] as const;

/** Where in a geometry's UVs a point (u, v) of `cell` lies (0..1 across it, 0 at its foot), a hair inside its edge so no neighbour bleeds in. */
export function cellUv(cell: FoliageCell | number, u: number, v: number): [number, number] {
  const i = typeof cell === 'number' ? cell : FOLIAGE_CELLS.indexOf(cell);
  const [col, row] = [(i % 4) + (i >= 16 ? 4 : 0), Math.floor((i % 16) / 4)];
  const inset = (x: number): number => 0.004 + x * 0.992;
  return [(col + inset(u)) * UNIT, (row + inset(v)) * UNIT];
}
/** The same within one quarter of a cell (a fallen leaf's, a toadstool's cap). */
export function quarterUv(cell: 'litter' | 'skin', which: keyof typeof QUARTER, u: number, v: number): [number, number] {
  const [x, y] = QUARTER[which];
  return cellUv(cell, x + (0.01 + 0.98 * u) / 2, y + (0.01 + 0.98 * v) / 2);
}

/** Each cell's mean light over what it covers: about as bright as the grass the first atlas replaced, the vertex colours raised to show their own (render/coverBuilder.ts GAIN); a cell painted anew is brought to it, so the realms' greens and Octobers lie on it as they did. */
const LIGHT: Readonly<Record<FoliageCell, number>> = {
  broad: 0.293, maple: 0.283, small: 0.288, bare: 0.172, fir: 0.271, spruce: 0.231, pine: 0.262, scale: 0.263, frond: 0.286, strand: 0.275, moss: 0.318, thorn: 0.188, grass: 0.289, reeds: 0.232, growth: 0.24, solid: 0.246,
  broad2: 0.293, maple2: 0.283, small2: 0.288, fir2: 0.271, spruce2: 0.231, pine2: 0.262, grass2: 0.289, grass3: 0.284, frond2: 0.284, herb: 0.28, daisy: 0.36, bell: 0.31, umbel: 0.32, blade: 0.29, litter: 0.3, skin: 0.31,
};

/** A cell's hue laid over its light: the green things neutral, the woody ones warm, the moss and the flesh their own. */
const TINT: Readonly<Partial<Record<FoliageCell, readonly [number, number, number]>>> = {
  bare: [1.06, 0.98, 0.9],
  thorn: [1.04, 0.97, 0.92],
  moss: [0.98, 1.0, 0.96],
  growth: [1.05, 0.95, 0.95],
};

export interface Level {
  data: Uint8Array;
  width: number;
  height: number;
}

let sheet: Level[] | null = null;
/** The atlas as it was made off the page's thread (render/madeAhead.ts), kept unless it was wanted before it came. */
export function keepFoliage(levels: Level[]): void {
  sheet ??= levels;
}
/** The atlas and its mips, made once. */
export const foliageSheet = (): Level[] => (sheet ??= generateFoliage());

/** The atlas and its mips, RGBA8, row 0 at v = 0. */
export function generateFoliage(): Level[] {
  const [W, H] = ATLAS;
  const top = new Float32Array(W * H * 4);
  FOLIAGE_CELLS.forEach((name, i) => {
    const c = canvas(CELL);
    drawCell(name, c);
    const { alpha, light, warm } = resolve(c);
    const whole = WHOLE.has(name);
    let [sum, n] = [0, 0];
    for (let k = 0; k < light.length; k++) if (whole || alpha[k]) (sum += light[k]), n++;
    const gain = LIGHT[name] / Math.max(1e-4, sum / Math.max(1, n));
    const tint = TINT[name] ?? [1, 1, 0.97];
    const [ox, oy] = [((i % 4) + (i >= 16 ? 4 : 0)) * CELL, Math.floor((i % 16) / 4) * CELL];
    for (let y = 0; y < CELL; y++) {
      for (let x = 0; x < CELL; x++) {
        const [k, at] = [((oy + y) * W + ox + x) * 4, y * CELL + x];
        const [l, w] = [light[at] * gain, warm[at]];
        top[k] = l * tint[0] * (1 + 0.13 * w); // a warm texel is turned toward straw and gold, a cool one a little toward blue
        top[k + 1] = l * tint[1] * (1 + 0.02 * w);
        top[k + 2] = l * tint[2] * Math.max(0.1, 1 - 0.32 * w);
        top[k + 3] = whole ? 1 : alpha[at] / 255;
      }
    }
  });
  const levels: { f: Float32Array; w: number; h: number }[] = [{ f: top, w: W, h: H }];
  while (levels[levels.length - 1].w > 1 || levels[levels.length - 1].h > 1) {
    const { f: up, w: uw, h: uh } = levels[levels.length - 1];
    const [w, h] = [Math.max(1, uw >> 1), Math.max(1, uh >> 1)];
    const down = new Float32Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let [r, g, b, a] = [0, 0, 0, 0];
        for (let q = 0; q < 4; q++) {
          const k = (Math.min(uh - 1, y * 2 + (q >> 1)) * uw + Math.min(uw - 1, x * 2 + (q & 1))) * 4;
          const s = up[k + 3];
          r += up[k] * s;
          g += up[k + 1] * s;
          b += up[k + 2] * s;
          a += s;
        }
        const k = (y * w + x) * 4;
        const keep = a > 0 ? 1 / a : 0;
        down[k] = r * keep;
        down[k + 1] = g * keep;
        down[k + 2] = b * keep;
        down[k + 3] = a / 4;
      }
    }
    levels.push({ f: down, w, h });
  }
  return levels.map(({ f, w, h }) => {
    const data = new Uint8Array(f.length);
    for (let k = 0; k < f.length; k++) data[k] = Math.round(Math.min(1, Math.max(0, f[k])) * 255);
    return { data, width: w, height: h };
  });
}
