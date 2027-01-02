/**
 * What stands in the way of a petrifying gaze, laid on a round of bearings about him (2026-12-22; read by shaders/stoneGaze.ts). A solid
 * thing hides a wedge: all that lies between its two edges as he sees them, and past where a look comes out of it. For each bearing the
 * texture has how far inside the nearest wedge's edge it is (outside: less than nothing), how far off a look leaves it, and its top over
 * his eye; what hides a whole person in one row, what he sees over in the other, so a low thing before a tall one does not let light
 * through it. `openTo` is the same test on the wedges themselves, and `openOn` on the texture as the shader reads it: the tests hold both
 * to the rule's own line of sight (world/colliders.ts). And the soft tiling noise the dust is broken by.
 */

import * as THREE from 'three';
import type { V3, XZ } from '../core/geom';
import type { Collider } from '../world/colliders';

/** A solid thing as he sees it: its two edges, metres from his eye (all it hides lies from `a` round to `b`), its top, and how far off a look the way `way` (a unit vector between them) leaves it. */
export interface Shade {
  a: XZ;
  b: XZ;
  top: number;
  leaves(way: XZ): number;
}

/** How many bearings the round is cut in. */
export const BEARINGS = 1024;
const NONE = -9; // so far outside of any shade
const SOFT = 0.12; // radians past a shade's edge its bearings are laid to: its edge is soft
const TAU = Math.PI * 2;
const cross = (u: XZ, w: XZ): number => u.x * w.z - u.z * w.x;
const turned = (a: number): number => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

/** A collider's corners in the xz plane, in order round it. */
function cornersOf(c: Exclude<Collider, { kind: 'cylinder' }>, eye: XZ): XZ[] {
  if (c.kind === 'box') return [[c.min.x, c.min.z], [c.max.x, c.min.z], [c.max.x, c.max.z], [c.min.x, c.max.z]].map(([x, z]) => ({ x: x - eye.x, z: z - eye.z }));
  const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: c.x + i * c.hx * k + j * c.hz * s - eye.x, z: c.z - i * c.hx * s + j * c.hz * k - eye.z }));
}

/** The wedge `c` shades from an eye at `eye`; null if the eye stands in it. */
export function shadeOf(eye: XZ, c: Collider): Shade | null {
  const top = c.kind === 'box' ? c.max.y : c.y1;
  if (c.kind === 'cylinder') {
    const [dx, dz, r] = [c.x - eye.x, c.z - eye.z, c.radius];
    const d = Math.hypot(dx, dz);
    if (d < r + 0.02) return null;
    const [way, half, run] = [Math.atan2(dx, dz), Math.asin(r / d), Math.sqrt(d * d - r * r)];
    const edge = (q: number): XZ => ({ x: Math.sin(q) * run, z: Math.cos(q) * run });
    const leaves = (w: XZ): number => {
      const along = dx * w.x + dz * w.z;
      return along + Math.sqrt(Math.max(0, r * r - (d * d - along * along)));
    };
    return { a: edge(way + half), b: edge(way - half), top, leaves }; // (a bearing turns from +z to +x: the other way from the cross product's)
  }
  const corners = cornersOf(c, eye);
  const sides = corners.map((p, i) => Math.sign(cross(p, corners[(i + 1) % 4])));
  if (sides.every((q) => q >= 0) || sides.every((q) => q <= 0)) return null; // he stands in it
  const heart = { x: (corners[0].x + corners[2].x) / 2, z: (corners[0].z + corners[2].z) / 2 };
  const off = (p: XZ): number => Math.atan2(cross(heart, p), heart.x * p.x + heart.z * p.z);
  const sorted = [...corners].sort((p, q) => off(p) - off(q));
  const leaves = (w: XZ): number => {
    let far = 0;
    corners.forEach((p, i) => {
      const e = { x: corners[(i + 1) % 4].x - p.x, z: corners[(i + 1) % 4].z - p.z };
      const den = cross(w, e);
      if (Math.abs(den) < 1e-9) return;
      const on = cross(p, w) / den;
      if (on > -1e-6 && on < 1 + 1e-6) far = Math.max(far, cross(p, e) / den);
    });
    return far || Math.min(Math.hypot(sorted[0].x, sorted[0].z), Math.hypot(sorted[3].x, sorted[3].z)); // (just past a corner)
  };
  return { a: sorted[0], b: sorted[3], top, leaves };
}

/** Whether his look, from `eye`, comes to `p` past every shade. */
export function openTo(eye: V3, shades: readonly Shade[], p: V3): boolean {
  const v = { x: p.x - eye.x, z: p.z - eye.z };
  const d = Math.hypot(v.x, v.z);
  return shades.every(({ a, b, top, leaves }) => {
    if (cross(a, v) <= 0 || cross(v, b) <= 0) return true; // beside it
    const far = leaves({ x: v.x / d, z: v.z / d });
    return d <= far || eye.y + (far / d) * (p.y - eye.y) >= top; // before it, or seen over it
  });
}

/** Lays `shades` on the round: four numbers a bearing, in two rows (first what stands higher than `whole`, which hides all of a person). */
export function layRound(shades: readonly Shade[], eyeY: number, whole: number, out = new Float32Array(BEARINGS * 2 * 4)): Float32Array {
  for (let k = 0; k < out.length; k += 4) out.set([NONE, 1e3, -1e3, 0], k);
  const margin = Math.ceil((SOFT / TAU) * BEARINGS);
  for (const { a, b, top, leaves } of shades) {
    const row = top >= whole ? 0 : BEARINGS * 4;
    const [from, wide] = [Math.atan2(b.x, b.z), turned(Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z))]; // from `b`'s bearing up to `a`'s
    const [first, count] = [Math.floor((from / TAU) * BEARINGS) - margin, Math.ceil((wide / TAU) * BEARINGS) + 2 * margin];
    for (let n = 0; n <= count; n++) {
      const way = ((first + n + 0.5) / BEARINGS) * TAU;
      const inside = Math.min(turned(way - from), turned(from + wide - way));
      const held = Math.min(wide, Math.max(0, turned(way - from))) + from; // past its edge: as far off as the edge itself
      const far = leaves({ x: Math.sin(held), z: Math.cos(held) });
      const at = row + ((((first + n) % BEARINGS) + BEARINGS) % BEARINGS) * 4;
      const [had, hadFar] = [out[at], out[at + 1]];
      const nearer = inside > 0 && had > 0 ? far < hadFar : inside > had; // inside of two, the one his look leaves first; outside, the one whose edge is nearest
      if (nearer) out.set([inside, far, top - eyeY, 0], at);
    }
  }
  return out;
}

/** The shader's own reading of a round at a point `p` (`gazeOpen`, its soft edges cut at their middle). */
export function openOn(round: Float32Array, eye: V3, p: V3): boolean {
  const [dx, dz] = [p.x - eye.x, p.z - eye.z];
  const d = Math.hypot(dx, dz);
  const at = Math.floor((((Math.atan2(dx, dz) / TAU) % 1) + 1) * BEARINGS) % BEARINGS;
  return [0, BEARINGS].every((row) => {
    const [inside, far, top] = round.subarray((row + at) * 4, (row + at) * 4 + 3);
    return d <= far || inside <= 0 || ((p.y - eye.y) * far) / d >= top;
  });
}

/** An empty round, as the post pass keeps it (half floats: they are smoothed between two bearings everywhere). */
export function gazeRound(): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint16Array(BEARINGS * 2 * 4), BEARINGS, 2, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  return writeRound(t, layRound([], 0, 0));
}

export function writeRound(t: THREE.DataTexture, round: Float32Array): THREE.DataTexture {
  const to = t.image.data as unknown as Uint16Array;
  for (let i = 0; i < round.length; i++) to[i] = THREE.DataUtils.toHalfFloat(round[i]);
  t.needsUpdate = true;
  return t;
}

/** How often the noise lies side by side in its sheet, which is that much wider than high: a realm's palette lies in its first row (postPass.ts `keepPalette`). */
export const GRAIN_ACROSS = 4;

/** A soft noise that tiles: sixteen cells to a side, eased between, 0..1. */
export function gazeGrain(): THREE.DataTexture {
  const [size, cells] = [128, 16];
  const wide = size * GRAIN_ACROSS;
  const at = (i: number, j: number): number => {
    const s = Math.sin(((i + cells) % cells) * 127.1 + ((j + cells) % cells) * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const data = new Uint8Array(wide * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < wide; x++) {
    const [u, v] = [(x / size) * cells, (y / size) * cells];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j].map((k) => k * k * (3 - 2 * k));
    const n = (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
    data.fill(Math.round(n * 255), (y * wide + x) * 4, (y * wide + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(data, wide, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
