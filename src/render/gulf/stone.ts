/**
 * What the gulf's rock and its village are laid up of (2027-01-02; render/gulf/edge.ts, crag.ts): triangles with what they are made of and the light that lies on them, which is worked out as they are laid, for
 * nothing out there moves. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';

export type P3 = readonly [number, number, number];
/** The light on a point that faces a way; its fourth is of a window (shaders/gulf.ts). */
export type Lit = (at: P3, facing: P3) => Rgb;

export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Stone {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly hue: number[] = [];
  private readonly lit: number[] = [];

  constructor(private readonly light: Lit) {}

  private point(p: P3, n: P3, hue: Rgb, glow: Rgb | null, out: number): void {
    this.pos.push(...p);
    this.nrm.push(...n);
    this.hue.push(...hue);
    this.lit.push(...(glow ?? this.light(p, n)), out);
  }

  /** A flat face of three or more points, seen from the side its turn is counter-clockwise on. */
  face(pts: readonly P3[], hue: Rgb): void {
    const n = unit(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)));
    for (let i = 1; i + 1 < pts.length; i++) for (const k of [0, i, i + 1]) this.point(pts[k]!, n, hue, null, 0);
  }

  /** A pane of light, that has gone out by `out` of the descent. */
  pane(pts: readonly P3[], glow: Rgb, out: number): void {
    const n = unit(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)));
    for (let i = 1; i + 1 < pts.length; i++) for (const k of [0, i, i + 1]) this.point(pts[k]!, n, [0, 0, 0], glow, Math.max(0.0001, out));
  }

  /** A sheet of rows by columns, its faces turned smoothly into one another; a cell `left` out of it is not laid. */
  sheet(rows: number, cols: number, at: (r: number, c: number) => P3, hue: (r: number, c: number, n: P3) => Rgb, left: (p: readonly P3[]) => boolean = () => false, glow?: (p: P3, n: P3) => Rgb | null): void {
    const pts: P3[] = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) pts.push(at(r, c));
    const id = (r: number, c: number): number => Math.min(rows, Math.max(0, r)) * (cols + 1) + Math.min(cols, Math.max(0, c));
    const normals = pts.map((_, i): P3 => {
      const [r, c] = [Math.floor(i / (cols + 1)), i % (cols + 1)];
      const wraps = Math.hypot(...sub(pts[id(r, 0)]!, pts[id(r, cols)]!)) < 1e-6;
      const [l, q] = wraps && c === 0 ? [cols - 1, 1] : wraps && c === cols ? [cols - 1, 1] : [c - 1, c + 1];
      return unit(cross(sub(pts[id(r + 1, c)]!, pts[id(r - 1, c)]!), sub(pts[id(r, q)]!, pts[id(r, l)]!)));
    });
    const lay = (i: number): void => {
      const [p, n] = [pts[i]!, normals[i]!];
      const h = hue(Math.floor(i / (cols + 1)), i % (cols + 1), n), g = glow?.(p, n);
      const l = this.light(p, n);
      this.point(p, n, h, g ? [l[0] + g[0], l[1] + g[1], l[2] + g[2]] : l, 0);
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const four = [id(r, c), id(r + 1, c), id(r + 1, c + 1), id(r, c + 1)] as const;
      if (left(four.map((i) => pts[i]!))) continue;
      for (const i of [four[0], four[1], four[2], four[0], four[2], four[3]]) lay(i);
    }
  }

  /** A box by its eight corners: `at(x, y, z)` of -1 or 1 each. */
  block(at: (x: number, y: number, z: number) => P3, hue: Rgb, but: readonly string[] = []): void {
    const faces: [string, [number, number, number][]][] = [
      ['+z', [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], ['-z', [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
      ['+x', [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], ['-x', [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
      ['+y', [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], ['-y', [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
    ];
    for (const [name, f] of faces) if (!but.includes(name)) this.face(f.map((c) => at(...c)), hue);
  }

  geometry(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('aHue', new THREE.Float32BufferAttribute(this.hue, 3));
    geo.setAttribute('aLit', new THREE.Float32BufferAttribute(this.lit, 4));
    geo.computeBoundingSphere();
    return geo;
  }
}

/** The light of a fire at `from` on a point that faces a way. */
export function firelight(from: P3, tone: Rgb, reach: number, at: P3, facing: P3, wrap = 0.25): Rgb {
  const to = sub(from, at), d = Math.hypot(...to);
  if (d >= reach) return [0, 0, 0];
  const k = (1 - (d / reach) ** 2) ** 2 * Math.max(0, (dot(unit(to), facing) + wrap) / (1 + wrap)) / (1 + 0.02 * d * d);
  return [tone[0] * k, tone[1] * k, tone[2] * k];
}
