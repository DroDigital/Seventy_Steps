/**
 * What the ground's cover is built into (render/groundCover.ts, understory.ts, coverPieces.ts, baseCover.ts, nearGrass.ts): corners
 * gathered into one geometry, lit as the ground is (their normals face up), each with its lean in the wind (aSway: metres at a gust's
 * height, nothing at a blade's foot) and, round 125, its own wind (aWind: render/windKit.ts) and a place in the leaf atlas
 * (render/textureFoliage.ts): a blade or a lump is in its all-covered cell, a card shows a spray, a clump of grass, a frond. A builder
 * for what grows draws each triangle once (its material, `foliage`, is drawn from both sides); one for stones draws both windings.
 * 2026-12-23: a card may be bent over and mirrored (`bent`), and what is round or curved is built a corner at a time (`point`, `link`:
 * render/plantForms.ts), with its own normals and its own place in the atlas.
 */

import * as THREE from 'three';
import { cellUv, type FoliageCell } from './textureFoliage';
import { windAttribute, windBytes } from './windKit';

type Rgb = readonly [number, number, number];
type V = readonly number[]; // (a point: x, y, z)

export const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
export const GAIN = 1.8; // textures average about half brightness: vertex colours are raised to show their own

const fract = (v: number): number => v - Math.floor(v);
/** A scatter in [0, 1) from where a point is (a blade's own phase in the wind). */
const hashAt = (x: number, z: number): number => fract(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);

export class Builder {
  /** `swaying`: a geometry that is blown carries aSway and aWind; one that is not (stones) must not, or it will not merge with the props' (propMeshes.ts). `both`: draw each triangle's two windings (for a material that culls its back faces). */
  constructor(private readonly swaying = false, private readonly both = !swaying) {}
  pos: number[] = [];
  col: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  sway: number[] = [];
  wind: number[] = [];
  index: number[] = [];

  private corner(p: V, col: Rgb, s: number, uv?: readonly [number, number], flutter = 0, phase = 0, n: V = [0, 1, 0]): number {
    this.sway.push(s);
    this.pos.push(p[0], p[1], p[2]);
    this.col.push(col[0], col[1], col[2]);
    this.nor.push(n[0], n[1], n[2]); // lit as the ground is
    if (uv) this.uv.push(uv[0], uv[1]);
    else this.uv.push(...cellUv('solid', fract(p[0] * 0.5), fract(p[1] * 0.5)));
    this.wind.push(...windBytes(phase, 0, flutter, phase * 1.7));
    return this.pos.length / 3 - 1;
  }

  /** 2026-12-23: a corner by itself, for a form built corner by corner: its place, colour, UV (geometry units: `cellUv`) and normal, how far it is blown, how much it flutters and when. Its index, for `link`. */
  point(p: V, c: Rgb, uv: readonly [number, number], n: V, sway = 0, flutter = 0, phase = 0): number {
    return this.corner(p, c, sway, uv, flutter, phase, n);
  }

  /** A face of three corners already laid, counter-clockwise as seen from outside. */
  link(i: number, j: number, k: number): void {
    this.index.push(i, j, k);
  }

  /** A triangle seen from both sides; `sway`: how far each corner is blown (metres: the tip of a blade, nothing at its foot). */
  tri(a: V, b: V, c: V, ca: Rgb, cb: Rgb, cc: Rgb, sway: readonly [number, number, number] = [0, 0, 0]): void {
    const phase = hashAt(a[0], a[2]);
    const flutter = (s: number): number => Math.min(1, s * 4);
    const [i, j, k] = [this.corner(a, ca, sway[0], undefined, flutter(sway[0]), phase), this.corner(b, cb, sway[1], undefined, flutter(sway[1]), phase), this.corner(c, cc, sway[2], undefined, flutter(sway[2]), phase)];
    this.index.push(i, j, k);
    if (this.both) this.index.push(j, i, k);
  }

  /** Round 116: a triangle seen from its front only (wound counter-clockwise as seen), for the closed lumps of the undergrowth. `uv`: its corners' places in a texture of its own (a root's bark), not in the leaf atlas. */
  face(a: V, b: V, c: V, ca: Rgb, cb: Rgb, cc: Rgb, sway: readonly [number, number, number] = [0, 0, 0], uv?: readonly (readonly [number, number])[]): void {
    const phase = hashAt(a[0], a[2]);
    this.index.push(this.corner(a, ca, sway[0], uv?.[0], 0, phase), this.corner(b, cb, sway[1], uv?.[1], 0, phase), this.corner(c, cc, sway[2], uv?.[2], 0, phase));
  }

  /** 2026-12-23: a face of a stone, wound outward, with its own normal (half turned up, so the ground's light still finds it) and the stone's own grain laid over it by where it is about `o`, its middle. */
  stoneFace(a: V, b: V, c: V, ca: Rgb, cb: Rgb, cc: Rgb, o: V): void {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const lit = [n[0] / len, n[1] / len + 0.35, n[2] / len];
    const l2 = Math.hypot(lit[0], lit[1], lit[2]);
    const nn = lit.map((q) => q / l2);
    const within = (q: number): number => Math.min(0.96, Math.max(0.04, 0.5 + q * 1.5));
    const grain = (p: V): [number, number] => cellUv('solid', within(p[0] - o[0] + (p[1] - o[1]) * 0.7), within(p[2] - o[2] - (p[1] - o[1]) * 0.6));
    this.index.push(this.corner(a, ca, 0, grain(a), 0, 0, nn), this.corner(b, cb, 0, grain(b), 0, 0, nn), this.corner(c, cc, 0, grain(c), 0, 0, nn));
  }

  /**
   * Round 125: a card of the leaf atlas's `cell` from its foot (where it is held) along `up` to its head, `side` its half-width; its foot
   * coloured `low` and its head `high`; its head blown `sway` metres and fluttering by `flutter`; `n` its normal (up: lit as the ground is).
   */
  card(foot: V, up: V, side: V, cell: FoliageCell, low: Rgb, high: Rgb, sway: number, flutter: number, phase: number, n: V = [0, 1, 0], v0 = 0, v1 = 1): void {
    const at = (s: number, t: number): V => [foot[0] + side[0] * s + up[0] * t, foot[1] + side[1] * s + up[1] * t, foot[2] + side[2] * s + up[2] * t];
    const a = this.corner(at(-1, 0), low, 0, cellUv(cell, 0, v0), flutter * 0.25, phase, n);
    const b = this.corner(at(1, 0), low, 0, cellUv(cell, 1, v0), flutter * 0.25, phase, n);
    const c = this.corner(at(1, 1), high, sway, cellUv(cell, 1, v1), flutter, phase, n);
    const d = this.corner(at(-1, 1), high, sway, cellUv(cell, 0, v1), flutter, phase, n);
    this.index.push(a, b, c, a, c, d);
    if (this.both) this.index.push(b, a, c, c, a, d);
  }

  /**
   * 2026-12-23: a card that bends: `rows` spans from its foot along `up`, carried by `bow` as the square of its height (a tuft falling
   * outward, a frond's arch), so it is seen from above and from its edge too; `mirror`: its cell the other way about, `wide`: its head's
   * breadth against its foot's. Its normals lean the way it bows.
   */
  bent(foot: V, up: V, side: V, bow: V, cell: FoliageCell, low: Rgb, high: Rgb, sway: number, flutter: number, phase: number, n: V = [0, 1, 0], o: { rows?: number; mirror?: boolean; wide?: number } = {}): void {
    const rows = o.rows ?? 2;
    let last: [number, number] | null = null;
    for (let r = 0; r <= rows; r++) {
      const t = r / rows;
      const w = 1 + ((o.wide ?? 1) - 1) * t;
      const c: Rgb = [low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t, low[2] + (high[2] - low[2]) * t];
      const nn = [n[0] + bow[0] * t * 0.9, n[1], n[2] + bow[2] * t * 0.9];
      const len = Math.hypot(nn[0], nn[1], nn[2]);
      const [a, b] = [-1, 1].map((s) => this.corner([0, 1, 2].map((d) => foot[d] + up[d] * t + bow[d] * t * t + side[d] * s * w), c, sway * t * t, cellUv(cell, (s < 0) === !o.mirror ? 0 : 1, t), flutter * (0.25 + 0.75 * t), phase, nn.map((x) => x / len)));
      if (last) this.index.push(last[0], last[1], b, last[0], b, a);
      last = [a, b];
    }
  }

  /** Round 125: a library plant's geometry (render/floraKit.ts) laid in at (x, y, z), its own UVs (a bark's become the atlas's solid cell). */
  merge(g: THREE.BufferGeometry, x: number, y: number, z: number, atlas: boolean): void {
    const [p, n, c, uv, s, w] = ['position', 'normal', 'color', 'uv', 'aSway', 'aWind'].map((k) => g.getAttribute(k));
    const base = this.pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      this.col.push(c.getX(i), c.getY(i), c.getZ(i));
      if (atlas) this.uv.push(uv.getX(i), uv.getY(i));
      else this.uv.push(...cellUv('solid', fract(uv.getX(i) * 0.5), fract(uv.getY(i) * 0.5)));
      this.sway.push(s ? s.getX(i) : 0);
      const wa = w?.array as Uint8Array | undefined;
      if (wa) this.wind.push(wa[i * 4], wa[i * 4 + 1], wa[i * 4 + 2], wa[i * 4 + 3]);
      else this.wind.push(0, 0, 0, 0);
    }
    const idx = g.getIndex()!;
    for (let i = 0; i < idx.count; i++) this.index.push(idx.getX(i) + base);
  }

  geometry(): THREE.BufferGeometry | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setIndex(this.index);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.swaying) {
      g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.sway, 1));
      g.setAttribute('aWind', windAttribute(Uint8Array.from(this.wind)));
    }
    return g;
  }
}
