/**
 * What a planted realm's plants are put together with (2027-01-01; docs/FLORA.md, "Planting a realm"): strips that follow a curve, blossoms that face a way, tufts of bent cards, each corner with its place,
 * its light, its share of the wind and of the plant's own glow. A form is made once, one unit high from its foot, and set down ten thousand times over (render/planting/stamp.ts). Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Cell, RGB, Sheet } from './brush';

export const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const plus = (a: V3, b: V3, k = 1): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
export const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
/** The bearing `yaw` along the ground. */
export const bearing = (yaw: number): V3 => ({ x: Math.sin(yaw), y: 0, z: Math.cos(yaw) });

/** The points of one form in one of its drawings. */
export interface Template {
  readonly count: number;
  readonly index: readonly number[];
  readonly place: readonly number[];
  readonly normal: readonly number[];
  readonly uv: readonly number[];
  /** Red, green, blue (1: as it is painted), and how far it shines of itself. */
  readonly tint: readonly number[];
  /** The bough's reach, the flutter, the bough's phase (shaders/wind.ts); and the lean at a gust's height, of the plant's own. */
  readonly wind: readonly number[];
}

/** How a strip, a card or a blossom is lit and moved. */
export interface Make {
  /** How light it is at its foot and its tip (1: as it is painted). What grows in a crowd is dark at the foot. */
  light?: readonly [number, number];
  tint?: RGB;
  /** How far its foot and its tip shine of themselves. */
  heart?: readonly [number, number];
  /** How far it leans with the whole plant, over what its height gives it. */
  flex?: number;
  /** How far its foot and its tip swing by themselves (0..1), and the phase of it. */
  bough?: readonly [number, number];
  phase?: number;
  /** How its tip shivers (0..1). */
  flutter?: number;
  /** The way it faces the light: by itself out of the plant and up. */
  normal?: V3;
  /** Which part of its cell's width and height it takes. */
  u?: readonly [number, number];
  v?: readonly [number, number];
  /** The half width at which a strip takes the whole of `u`: where it is narrower it takes as much less, and `v` goes by its length and not by its pieces, so that what is drawn on it is nowhere drawn out (a round's crown, where its staves run together). */
  even?: number;
}

/** Metres a point is blown at a gust's height, for each metre it stands over the foot: what bends most is highest. */
const FLEX = 0.13;

export class Sprout implements Template {
  readonly index: number[] = [];
  readonly place: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly tint: number[] = [];
  readonly wind: number[] = [];
  constructor(private readonly sheet: Sheet) {}

  get count(): number { return this.place.length / 3; }

  private cell(name: string): Cell {
    const c = this.sheet.cells[name];
    if (!c) throw new Error(`no cell ${name}`);
    return c;
  }

  private point(p: V3, cu: number, cv: number, cell: Cell, t: number, o: Make): number {
    const { w, h } = this.sheet;
    const inset = 0.75; // (texels: nothing of the cell beside it)
    this.place.push(p.x, p.y, p.z);
    const n = o.normal ?? unit({ x: p.x * 0.9, y: 0.75, z: p.z * 0.9 });
    this.normal.push(n.x, n.y, n.z);
    this.uv.push((cell.x + inset + cu * (cell.w - 2 * inset)) / w, (cell.y + inset + cv * (cell.h - 2 * inset)) / h);
    const mix = (r: readonly [number, number] | undefined, none: number): number => (r ? r[0] + (r[1] - r[0]) * t : none);
    const k = mix(o.light, 1);
    const c = o.tint ?? [1, 1, 1];
    this.tint.push(c[0] * k, c[1] * k, c[2] * k, mix(o.heart, 0));
    const high = Math.abs(p.y); // (what hangs swings most at its end)
    this.wind.push(mix(o.bough, 0), (o.flutter ?? 0) * t, o.phase ?? 0, FLEX * (o.flex ?? 1) * high ** 1.35);
    return this.count - 1;
  }

  /** A strip along `line`, `half` units to each side of it, `side` the way it is broad. Its cell stands on its foot. */
  strip(line: readonly V3[], half: (t: number) => number, side: V3 | ((t: number) => V3), name: string, o: Make = {}): this {
    const cell = this.cell(name);
    const [u0, u1] = o.u ?? [0, 1];
    const [v0, v1] = o.v ?? [0, 1];
    const last = line.length - 1;
    const gone = [0];
    if (o.even) for (let k = 1; k <= last; k++) gone.push(gone[k - 1]! + Math.hypot(line[k]!.x - line[k - 1]!.x, line[k]!.y - line[k - 1]!.y, line[k]!.z - line[k - 1]!.z));
    line.forEach((p, k) => {
      const t = k / last;
      const s = typeof side === 'function' ? side(t) : side;
      const w = half(t);
      const at = v0 + (v1 - v0) * (o.even ? gone[k]! / gone[last]! : t);
      const part = o.even ? Math.min(1, w / o.even) / 2 : 0.5;
      const a = this.point(plus(p, s, -w), u0 + (u1 - u0) * (0.5 - part), at, cell, t, o);
      const b = this.point(plus(p, s, w), u0 + (u1 - u0) * (0.5 + part), at, cell, t, o);
      if (k > 0) this.index.push(a - 2, b - 2, a, a, b - 2, b);
    });
    return this;
  }

  /** A leaf folded along its rib: its two halves, each `half` wide, raised `fold` (radians) over the level, so that it has a breadth from wherever one looks. */
  vee(line: readonly V3[], half: (t: number) => number, side: V3, name: string, fold: number, o: Make = {}): this {
    const last = line.length - 1;
    for (const s of [-1, 1]) {
      const out = { x: side.x * s * Math.cos(fold), y: Math.sin(fold), z: side.z * s * Math.cos(fold) };
      const normal = o.normal ?? unit({ x: -out.x * 0.5, y: 1, z: -out.z * 0.5 });
      this.strip(line.map((p, k) => plus(p, out, half(k / last) / 2)), (t) => half(t) / 2, out, name, { ...o, normal, u: s > 0 ? [0.5, 1] : [0.5, 0] });
    }
    return this;
  }

  /** A card that stands on `at` and bends over toward `yaw`: `high` and `reach` say where its tip comes to. */
  card(at: V3, yaw: number, high: number, reach: number, half: number, name: string, steps = 2, o: Make = {}, turn = 0): this {
    const out = bearing(yaw);
    const side = bearing(yaw + Math.PI / 2 + turn);
    const line = Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps;
      return { x: at.x + out.x * reach * t ** 1.7, y: at.y + high * (t - 0.12 * t * t * t) * 1.136, z: at.z + out.z * reach * t ** 1.7 };
    });
    return this.strip(line, () => half, side, name, o);
  }

  /** A flat square about `at` that faces `to`: a blossom seen from the front, a leaf on the water. */
  face(at: V3, to: V3, r: number, name: string, o: Make = {}, turn = 0): this {
    const n = unit(to);
    const s0 = unit(Math.abs(n.y) > 0.95 ? { x: 1, y: 0, z: 0 } : cross({ x: 0, y: 1, z: 0 }, n));
    const u0 = cross(n, s0);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const side = unit(plus({ x: s0.x * c, y: s0.y * c, z: s0.z * c }, u0, s));
    const up = cross(n, side);
    return this.strip([plus(at, up, -r), plus(at, up, r)], () => r, side, name, { normal: unit(plus(n, { x: 0, y: 1, z: 0 }, 0.5)), ...o });
  }

  /** A blossom of `n` petals round `axis`, each `long`, opened by `open` (0: shut, 1: flat, more: bent back), bowing out at its tip. */
  bloom(at: V3, axis: V3, n: number, long: number, half: number, open: number, name: string, steps = 3, o: Make = {}, turn = 0): this {
    const a = unit(axis);
    const s0 = unit(Math.abs(a.y) > 0.95 ? { x: 1, y: 0, z: 0 } : cross({ x: 0, y: 1, z: 0 }, a));
    const u0 = cross(a, s0);
    for (let k = 0; k < n; k++) {
      const w = turn + (k / n) * Math.PI * 2;
      const out = plus({ x: s0.x * Math.cos(w), y: s0.y * Math.cos(w), z: s0.z * Math.cos(w) }, u0, Math.sin(w));
      const side = cross(a, out);
      const line: V3[] = [at];
      let p = at;
      for (let i = 1; i <= steps; i++) {
        const t = (i - 0.5) / steps;
        const ang = (Math.PI / 2) * open * (0.35 + 0.95 * t * t + 0.1);
        p = plus(plus(p, a, (Math.cos(ang) * long) / steps), out, (Math.sin(ang) * long) / steps);
        line.push(p);
      }
      this.strip(line, () => half, side, name, { normal: unit(plus(plus(out, a, 0.5), { x: 0, y: 1, z: 0 }, 0.6)), ...o });
    }
    return this;
  }

  /** A round stem along `line`, of `sides` faces. */
  tube(line: readonly V3[], half: (t: number) => number, sides: number, name: string, o: Make = {}): this {
    for (let k = 0; k < sides; k++) {
      const [a, b] = [(k / sides) * Math.PI * 2, ((k + 1) / sides) * Math.PI * 2];
      const mid = bearing((a + b) / 2);
      const near = sides < 3 ? 0 : Math.cos(Math.PI / sides);
      const wide = sides < 3 ? 1 : Math.sin(Math.PI / sides);
      const last = line.length - 1;
      const moved = line.map((p, i) => plus(p, mid, half(i / last) * near));
      this.strip(moved, (t) => half(t) * wide, bearing((a + b) / 2 + Math.PI / 2), name, { normal: unit({ x: mid.x, y: 0.35, z: mid.z }), ...o });
    }
    return this;
  }
}

/** Points along a stem that rises `high` and bows over `reach` toward `yaw`, its head hanging by `droop` of its height. */
export function stemLine(yaw: number, high: number, reach: number, droop = 0, steps = 6, at: V3 = { x: 0, y: 0, z: 0 }): V3[] {
  const out = bearing(yaw);
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    const over = t ** 2.2 * reach;
    const y = high * Math.sin((Math.PI / 2) * Math.min(1, t * 1.12)) - high * droop * Math.max(0, (t - 0.62) / 0.38) ** 2;
    return { x: at.x + out.x * over, y: at.y + y, z: at.z + out.z * over };
  });
}

/** A line that ends rolled up, as a fern's does: `turns` of a coil of the radius `r` after its last point, rolled under toward its foot. */
export function rolled(line: readonly V3[], r: number, turns = 1.1, steps = 7): V3[] {
  const [b, a] = [line[line.length - 1]!, line[line.length - 2]!];
  const along = unit(plus(b, a, -1));
  const level = unit({ x: along.x, y: 0, z: along.z });
  const under = unit(cross(cross(along, { x: 0, y: -1, z: 0 }), along)); // (square to the line, and down)
  const in_ = Math.abs(along.y) > 0.97 ? { x: -level.x, y: 0, z: -level.z } : under;
  const out = [...line];
  const middle = plus(b, in_, r);
  for (let k = 1; k <= steps; k++) {
    const [w, q] = [(k / steps) * turns * Math.PI * 2, r * (1 - 0.62 * (k / steps))];
    out.push(plus(plus(middle, in_, -Math.cos(w) * q), along, Math.sin(w) * q));
  }
  return out;
}
