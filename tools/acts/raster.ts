/**
 * A small rasteriser for the light table (tools/act_sheet.mjs): triangles with depth, in perspective, a point of the picture taken as it is (the game's own
 * textures are drawn without smoothing too), a lamp, the moon behind and a little of the sky. As the game lights a body, not to the last value: what is
 * judged here is a pose, not a colour. No graphics card. Development only.
 */

import * as THREE from 'three';
import type { Piece } from './surface';

export type Rgb = readonly [number, number, number];

/** Where a picture is taken from: all in metres of the world, less the stage's origin. */
export interface Eye {
  at: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  way: THREE.Vector3;
  focal: number; // picture lines to a metre one metre off
  cx: number; // where the lens's middle is in the picture
  cy: number;
}

export function eyeAt(at: THREE.Vector3, way: THREE.Vector3, focal: number, cx: number, cy: number): Eye {
  const w = way.clone().normalize();
  const right = new THREE.Vector3().crossVectors(w, new THREE.Vector3(0, 1, 0));
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  right.normalize();
  return { at, way: w, right, up: new THREE.Vector3().crossVectors(right, w), focal, cx, cy };
}

/** A point in the picture: across, down, and how far off (0 or less: behind the lens). */
export function project(e: Eye, x: number, y: number, z: number): [number, number, number] {
  const [a, b, c] = [x - e.at.x, y - e.at.y, z - e.at.z];
  const d = a * e.way.x + b * e.way.y + c * e.way.z;
  const k = e.focal / Math.max(d, 1e-3);
  return [e.cx + (a * e.right.x + b * e.right.y + c * e.right.z) * k, e.cy - (a * e.up.x + b * e.up.y + c * e.up.z) * k, d];
}

export class Picture {
  readonly rgb: Uint8Array;
  readonly depth: Float32Array; // one over how far: 0 is nothing
  constructor(readonly w: number, readonly h: number) {
    this.rgb = new Uint8Array(w * h * 3);
    this.depth = new Float32Array(w * h);
  }
  fill(c: Rgb): this {
    for (let i = 0; i < this.rgb.length; i += 3) [this.rgb[i], this.rgb[i + 1], this.rgb[i + 2]] = c as [number, number, number];
    this.depth.fill(0);
    return this;
  }
  copy(p: Picture): this {
    this.rgb.set(p.rgb);
    this.depth.set(p.depth);
    return this;
  }
  dot(x: number, y: number, c: Rgb): void {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.rgb.set(c, (j * this.w + i) * 3);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Rgb): void {
    if (![x0, y0, x1, y1].every(Number.isFinite)) return;
    const n = Math.min(4000, Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))));
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
}

export interface Lamp {
  at: THREE.Vector3;
  color: Rgb;
}
export interface Lights {
  lamps: Lamp[];
  moon: { from: THREE.Vector3; color: Rgb };
  sky: Rgb;
}

/** The light on each point of a piece, times the colour it was given. */
function lit(p: Piece, l: Lights): Float32Array {
  const out = new Float32Array(p.n * 3);
  for (let i = 0; i < p.n; i++) {
    const [x, y, z, a, b, c] = [p.at[i * 3]!, p.at[i * 3 + 1]!, p.at[i * 3 + 2]!, p.normal[i * 3]!, p.normal[i * 3 + 1]!, p.normal[i * 3 + 2]!];
    const moon = Math.max(0, a * l.moon.from.x + b * l.moon.from.y + c * l.moon.from.z);
    const hemi = 0.72 + 0.28 * b;
    let r = l.sky[0] * hemi + l.moon.color[0] * moon;
    let g = l.sky[1] * hemi + l.moon.color[1] * moon;
    let u = l.sky[2] * hemi + l.moon.color[2] * moon;
    for (const lamp of l.lamps) {
      const [dx, dy, dz] = [lamp.at.x - x, lamp.at.y - y, lamp.at.z - z];
      const d = Math.hypot(dx, dy, dz) || 1;
      const k = Math.max(0, (dx * a + dy * b + dz * c) / d + 0.12) / (1 + 0.16 * d * d);
      r += lamp.color[0] * k;
      g += lamp.color[1] * k;
      u += lamp.color[2] * k;
    }
    const glow = p.glow;
    out[i * 3] = (r * (1 - glow) + glow * 1.2) * p.color[i * 3]!;
    out[i * 3 + 1] = (g * (1 - glow) + glow * 1.2) * p.color[i * 3 + 1]!;
    out[i * 3 + 2] = (u * (1 - glow) + glow * 1.2) * p.color[i * 3 + 2]!;
  }
  return out;
}

let screen = new Float32Array(0);

/** Draws a piece. `flat`: in this one colour, without light or picture (a shape). `only`: the triangles whose first point says yes. */
export function draw(pic: Picture, e: Eye, p: Piece, lights: Lights | null, flat?: Rgb, only?: (point: number) => boolean): void {
  if (screen.length < p.n * 3) screen = new Float32Array(p.n * 3);
  const s = screen;
  const { right: R, up: U, way: W, at: A } = e;
  for (let i = 0; i < p.n; i++) {
    const [x, y, z] = [p.at[i * 3]! - A.x, p.at[i * 3 + 1]! - A.y, p.at[i * 3 + 2]! - A.z];
    const d = x * W.x + y * W.y + z * W.z;
    const k = d > 0.05 ? 1 / d : 0;
    s[i * 3] = e.cx + (x * R.x + y * R.y + z * R.z) * e.focal * k;
    s[i * 3 + 1] = e.cy - (x * U.x + y * U.y + z * U.z) * e.focal * k;
    s[i * 3 + 2] = k;
  }
  const light = flat ? null : lit(p, lights!);
  const { w, h, rgb, depth } = pic;
  const image = p.picture;
  for (let t = 0; t < p.index.length; t += 3) {
    const [a, b, c] = [p.index[t]!, p.index[t + 1]!, p.index[t + 2]!];
    if (only && !only(a)) continue;
    const [za, zb, zc] = [s[a * 3 + 2]!, s[b * 3 + 2]!, s[c * 3 + 2]!];
    if (!za || !zb || !zc) continue;
    const xa = s[a * 3]!, ya = s[a * 3 + 1]!, xb = s[b * 3]!, yb = s[b * 3 + 1]!, xc = s[c * 3]!, yc = s[c * 3 + 1]!;
    const area = (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa);
    if (area === 0 || (area > 0 && !p.double)) continue; // (the picture's y goes down: what looks at the lens is wound the other way)
    const [x0, x1] = [Math.max(0, Math.ceil(Math.min(xa, xb, xc) - 0.5)), Math.min(w - 1, Math.floor(Math.max(xa, xb, xc) - 0.5))];
    const [y0, y1] = [Math.max(0, Math.ceil(Math.min(ya, yb, yc) - 0.5)), Math.min(h - 1, Math.floor(Math.max(ya, yb, yc) - 0.5))];
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        const kb = ((px - xa) * (yc - ya) - (py - ya) * (xc - xa)) / area;
        const kc = ((xb - xa) * (py - ya) - (yb - ya) * (px - xa)) / area;
        const ka = 1 - kb - kc;
        if (ka < 0 || kb < 0 || kc < 0) continue;
        const z = ka * za + kb * zb + kc * zc;
        const at = y * w + x;
        if (z <= depth[at]!) continue;
        depth[at] = z;
        if (flat) {
          rgb[at * 3] = flat[0];
          rgb[at * 3 + 1] = flat[1];
          rgb[at * 3 + 2] = flat[2];
          continue;
        }
        const [qa, qb, qc] = [(ka * za) / z, (kb * zb) / z, (kc * zc) / z];
        let [tr, tg, tb] = [255, 255, 255];
        if (image) {
          const u = qa * p.uv[a * 2]! + qb * p.uv[b * 2]! + qc * p.uv[c * 2]!;
          const v = qa * p.uv[a * 2 + 1]! + qb * p.uv[b * 2 + 1]! + qc * p.uv[c * 2 + 1]!;
          const i = Math.min(image.w - 1, Math.floor((u - Math.floor(u)) * image.w));
          const j = Math.min(image.h - 1, Math.floor((v - Math.floor(v)) * image.h));
          const o = (j * image.w + i) * 4;
          [tr, tg, tb] = [image.data[o]!, image.data[o + 1]!, image.data[o + 2]!];
        }
        rgb[at * 3] = Math.min(255, tr * (qa * light![a * 3]! + qb * light![b * 3]! + qc * light![c * 3]!));
        rgb[at * 3 + 1] = Math.min(255, tg * (qa * light![a * 3 + 1]! + qb * light![b * 3 + 1]! + qc * light![c * 3 + 1]!));
        rgb[at * 3 + 2] = Math.min(255, tb * (qa * light![a * 3 + 2]! + qb * light![b * 3 + 2]! + qc * light![c * 3 + 2]!));
      }
    }
  }
}
