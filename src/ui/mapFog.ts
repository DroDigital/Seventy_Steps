/**
 * What of a map's sheet is not known yet (2026-12-25: the chart was cut off square, or by a blur). The ground seen is kept by cells sixteen
 * metres across (systems/exploration.ts); here they become one edge that wanders as an old sheet's burnt or foxed edge does, the ink run
 * together along it, the same for two realms' sheets where they meet. Beyond it lies the bare skin of the chart, dark with age.
 */

import type { RegionDef } from '../data/regions';
import { EXPLORE } from '../data/tuning';
import { knownBy, type Explored } from '../systems/exploration';
import { nearestLand } from '../world/worldMap';
import { sheetOf, TILE, vellum } from './mapGround';

const PX = 4; // metres a pixel of the veil
const PAD = 4; // cells read about the sheet, so what is just past its edge counts
const [HIDDEN, KNOWN] = [0.2, 0.42]; // the share of the ground about a point that is known, at which it begins to show and is wholly shown

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface MapFog {
  /** What shows of the sheet, in its alpha, and the ink run along the edge of that: each `PX` metres a pixel, laid out as the sheet is. */
  readonly mask: HTMLCanvasElement;
  readonly rim: HTMLCanvasElement;
  version: number; // grows as more is known
  update(explored: Explored): void;
}

export function createFog(region: RegionDef): MapFog {
  const rc = sheetOf(region);
  const s = EXPLORE.cell;
  const [cols, rows] = [(rc.x1 - rc.x0) / s + 2 * PAD, (rc.z1 - rc.z0) / s + 2 * PAD];
  const [w, h] = [(rc.x1 - rc.x0) / PX, (rc.z1 - rc.z0) / PX];
  const make = (): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const [mask, rim] = [make(), make()];
  const by = Array.from({ length: cols * rows }, (_, k) => knownBy(rc.x1 - ((k % cols) - PAD + 0.5) * s, rc.z1 - (Math.floor(k / cols) - PAD + 0.5) * s)); // whose ground each cell is known by
  const own = Uint8Array.from({ length: w * h }, (_, p) => (nearestLand(rc.x1 - ((p % w) + 0.5) * PX, rc.z1 - (Math.floor(p / w) + 0.5) * PX)?.region.id === region.id ? 1 : 0)); // (the ink along an edge is laid by one sheet alone, or it is twice as dark where two lie over each other)
  const known = new Uint8Array(cols * rows);
  let [field, spare] = [new Float32Array(cols * rows), new Float32Array(cols * rows)];
  const fog: MapFog = {
    mask,
    rim,
    version: 0,
    update(explored) {
      let changed = !fog.version;
      for (let k = 0; k < known.length; k++) {
        const c = by[k];
        const on = c && explored.get(c.region)?.[c.cell] ? 1 : 0;
        if (on !== known[k]) [known[k], changed] = [on, true];
      }
      if (!changed) return;
      fog.version++;
      field.set(known);
      for (const step of [1, cols, 1, cols]) { // the share known about each cell
        for (let k = 0; k < field.length; k++) spare[k] = 0.25 * (field[k - step] ?? 0) + 0.5 * field[k] + 0.25 * (field[k + step] ?? 0);
        [field, spare] = [spare, field];
      }
      const { grain, stain } = vellum();
      const [mg, rg] = [mask.getContext('2d')!, rim.getContext('2d')!];
      const [mi, ri] = [mg.createImageData(w, h), rg.createImageData(w, h)];
      const [ox, oy] = [-rc.x1 / PX, -rc.z1 / PX];
      const at = (x: number, y: number): number => ((((y + oy) * 5) % TILE) + TILE) % TILE * TILE + ((((x + ox) * 5) % TILE) + TILE) % TILE;
      for (let y = 0; y < h; y++) {
        const v = ((y + 0.5) * PX) / s + PAD - 0.5;
        const [j, fv] = [Math.floor(v), v - Math.floor(v)];
        for (let x = 0; x < w; x++) {
          const u = ((x + 0.5) * PX) / s + PAD - 0.5;
          const [i, fu] = [Math.floor(u), u - Math.floor(u)];
          const k = j * cols + i;
          const share = (field[k] * (1 - fu) + field[k + 1] * fu) * (1 - fv) + (field[k + cols] * (1 - fu) + field[k + cols + 1] * fu) * fv;
          const n = at(x, y);
          const e = share + (share > 0.02 && share < 0.98 ? stain[n] * 0.62 + grain[n] * 0.05 : 0);
          const p = (y * w + x) * 4;
          mi.data[p + 3] = 255 * smooth(HIDDEN, KNOWN, e);
          [ri.data[p], ri.data[p + 1], ri.data[p + 2]] = [26, 17, 12];
          ri.data[p + 3] = own[y * w + x] ? 225 * (1 - smooth(HIDDEN, 0.86, e)) : 0;
        }
      }
      mg.putImageData(mi, 0, 0);
      rg.putImageData(ri, 0, 0);
    },
  };
  return fog;
}

/** The bare chart: old skin gone nearly black, its stains and its fibres still to be seen. */
export function bareChart(): HTMLCanvasElement {
  const { grain, stain } = vellum();
  const tile = Object.assign(document.createElement('canvas'), { width: TILE, height: TILE });
  const g = tile.getContext('2d')!;
  const image = g.createImageData(TILE, TILE);
  for (let k = 0; k < TILE * TILE; k++) {
    const x = k % TILE;
    const y = Math.floor(k / TILE);
    const wide = stain[k] + 0.5 * stain[((y * 2) % TILE) * TILE + ((x * 2) % TILE)];
    const tone = 1 + 0.36 * wide + 0.16 * grain[k];
    const p = k * 4;
    [image.data[p], image.data[p + 1], image.data[p + 2], image.data[p + 3]] = [27 * tone, 23 * tone, 21 * tone, 255];
  }
  g.putImageData(image, 0, 0);
  return tile;
}
