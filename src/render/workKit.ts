/**
 * What the monuments' built pieces share (render/workShapes*.ts; world/monumentKit.ts stands them): the stone of a piece leaned toward
 * its place's tint, the stuff it is built of, tiled blocks and drums, prisms of any outline, and the lights a piece may hold: a warm
 * window, or a glow in one of the anomaly hues. Every piece is drawn in its own frame, feet at the origin, its length along x, its
 * front toward +z, and fits the box that is its collider. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Piece, PropMat } from './propShapes';

export const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const PALE: Rgb = scaleRgb(BASE.seaGrey, 1.7);
/** The piece's stone: the pale stone leaned toward its place's tint, `k` times as bright. */
export const stone = (p: Prop, k = 1): Rgb => scaleRgb(p.set?.tint ? mixRgb(PALE, p.set.tint, 0.65) : PALE, k);
/** What the piece's body is built of, and the colour laid over that stuff's texture (brick, boards and shingles keep most of their own). */
export const stuffOf = (p: Prop, fallback: PropMat = 'stone'): PropMat => (p.set?.stuff ?? fallback) as PropMat;
export const body = (p: Prop, k = 1, fallback: PropMat = 'stone'): Rgb => {
  const m = stuffOf(p, fallback);
  if (m === 'stone' || m === 'rock' || m === 'slab' || m === 'cobble') return stone(p, k);
  const own: Rgb = m === 'wood' ? [0.62, 0.55, 0.47] : m === 'metal' ? [0.5, 0.5, 0.54] : m === 'bone' ? [0.86, 0.82, 0.72] : [0.9, 0.88, 0.85];
  return scaleRgb(p.set?.tint ? mixRgb(own, p.set.tint, 0.35) : own, k);
};
export const glowOf = (p: Prop): Rgb => ANOMALY[p.set?.glow ?? 'purple']; // a light's own hue: keep windows, flames and eyes stay lit
export const WARM: Rgb = mixRgb(BASE.bone, [1, 0.8, 0.5], 0.6);
export const DARK: Rgb = scaleRgb(BASE.charcoal, 0.6);
export const IRON: Rgb = scaleRgb(BASE.charcoal, 1.7);
export const TIMBER: Rgb = [0.4, 0.33, 0.27];
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** A tiled block: `w` along x, `h` high, `d` deep, its middle at (x, y, z). */
export const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => tileUv(box(w, h, d, x, y, z, c, Math.max(1.8, Math.max(w, h, d) / 6)), Math.max(w, d), h);
/** A drum standing on `y`: `r0` at its foot, `r1` at its top, `sides` round. */
export const drum = (r0: number, r1: number, h: number, sides: number, y: number, c: Rgb, turn = 0): THREE.BufferGeometry =>
  tint(tileUv(new THREE.CylinderGeometry(r1, r0, h, sides, Math.max(1, Math.round(h / 3))).rotateY(turn).translate(0, y + h / 2, 0), Math.PI * (r0 + r1), h), c);
/** A cone standing on `y`. */
export const cone = (r: number, h: number, sides: number, y: number, c: Rgb, turn = 0): THREE.BufferGeometry => tint(tileUv(new THREE.ConeGeometry(r, h, sides).rotateY(turn).translate(0, y + h / 2, 0), r * 6, h), c);

/**
 * An upright prism of any outline (points (x, z) about the origin, turning from +x toward +z), from `y0` to `y1`, its top `taper` times
 * its foot: sides and a top, and a floor when asked. A star's shaft, a gable's triangle laid on its side, a gnomon's fin.
 */
export function prism(outline: readonly (readonly [number, number])[], y0: number, y1: number, taper: number, c: Rgb, floor = false): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const n = outline.length;
  let run = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i]!, outline[(i + 1) % n]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const quad = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0] * taper, y1, b[1] * taper], [a[0] * taper, y1, a[1] * taper]];
    const st = [[run, 0], [run + len, 0], [run + len, y1 - y0], [run, y1 - y0]];
    for (const k of [0, 2, 1, 0, 3, 2]) {
      pos.push(...quad[k]!);
      uv.push(st[k]![0]! / 2, st[k]![1]! / 2);
    }
    run += len;
  }
  for (let i = 1; i < n - 1; i++) { // the top, as a fan
    for (const k of [0, i + 1, i]) {
      pos.push(outline[k]![0] * taper, y1, outline[k]![1] * taper);
      uv.push(outline[k]![0] / 2, outline[k]![1] / 2);
    }
    if (floor) for (const k of [0, i, i + 1]) {
      pos.push(outline[k]![0], y0, outline[k]![1]);
      uv.push(outline[k]![0] / 2, outline[k]![1] / 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return tint(g, c);
}

/** A gable's triangle standing across x: `w` its half breadth, `h` its height, `t` its thickness, its foot on `y`, its middle at z. */
export const gable = (w: number, h: number, t: number, y: number, z: number, c: Rgb): THREE.BufferGeometry =>
  prism([[-w, 0], [0, -h], [w, 0]], -t / 2, t / 2, 1, c, true).rotateX(Math.PI / 2).translate(0, y, z); // (the outline's -z becomes up)

/** A light with no geometry at (x, y, z) of the piece's frame. */
export const lightAt = (kind: NonNullable<Piece['light']>, x: number, y: number, z: number): Piece => ({ mat: 'glow', light: kind, at: [x, y, z] });
/** The pieces gathered by material: stone and whatever else the piece is made of. */
export function gather(groups: Partial<Record<PropMat, THREE.BufferGeometry[]>>, extra: Piece[] = []): Piece[] {
  const out: Piece[] = [];
  for (const [mat, geos] of Object.entries(groups) as [PropMat, THREE.BufferGeometry[]][]) if (geos.length) out.push({ mat, geo: merged(geos) });
  return [...out, ...extra];
}
