/**
 * The veils of a body that is made of them (the bog-wraith's gown and hood, the vapour in the Shunned House; the creature models' `form`),
 * made soft (2026-12-24, asked for, on the journal's pages: render/beastStage.ts; 2027-01-02 in the dream as well: render/models/modelBatch.ts).
 * They come as flat strips, two points to a row, with straight sides and square ends, and a gown was eight boards.
 * So each is bent about the body, goes on past its sides and its beginning, and is less and less there toward them: one melts into the next
 * and none has an edge. What is wholly there (a slab of a tomb) is left as it is. Pure but for the geometry it is laid back into.
 */

import * as THREE from 'three';
import { FORM_FX } from '../data/formTuning';
import { VEIL_SOLID } from './shaders/formRibbon';

interface Soft { past: number; before: number; closes: number; whole: number; across: number; along: number; bend: readonly [least: number, most: number]; crown: number; cloud: readonly [from: number, to: number]; uneven: number; body: number }
const SOFT: Soft = {
  past: 0.42, // how far a strip goes on past either of its sides, in its own widths
  before: 1, // and past its beginning, in rows...
  closes: 0.85, // ...where it closes over the body, as the top of a hood or a shoulder does: how much of the way in to the line it stands on
  whole: 0.26, // how far from its middle it is as much there as it was: from there on it thins
  across: 10, // the pieces it is cut into from side to side
  along: 3, // and each of its rows
  bend: [0.11, 0.27], // how far its middle stands out from its sides, in its own widths, at the least and at the most
  crown: 0.86, // the height of the middle of its head, as a share of the whole body's: what is over it is bent about that
  cloud: [0.3, 0.85], // metres: a strip as wide as this is no cloth but a vapour, uneven as smoke is...
  uneven: 0.85, // ...by as much as this
  body: 1.2, // how much more of it there is at its middle than the strip it was, for what is thinner toward its sides
};
/**
 * And of what is a vapour altogether, by the kind of it (the form's own `matter`: data/formTuning.ts). Gases over a tomb, a reek, soot: each strip is a
 * wisp beside the next, not a breadth of one gown, and thins all the way from its middle. The Colour is one cloud: its tongues run far into each other.
 */
const AIRY: Soft = { ...SOFT, past: 0.2, whole: 0.02, bend: [0.03, 0.1], uneven: 0.45, body: 1.7 };
const CLOUD: Soft = { ...SOFT, past: 0.9, whole: 0, bend: [0.05, 0.16], uneven: 0.85, body: 0.62 };
/** The wind about what is itself only half there (a flying polyp): threads of it, and never so much that they make a cloud round the body. */
const WIND: Soft = { ...AIRY, body: 0.7 };
const softOf = (kind: string | undefined): Soft => (kind === 'vapour' ? CLOUD : kind === 'wind' ? WIND : kind && kind in FORM_FX.kinds ? AIRY : SOFT);

/** What a point of a strip is made of, as many numbers to a point as `size` says. */
export interface Veils {
  pos: Float32Array; // 3
  nrm: Int8Array; // 4
  uv: Uint16Array; // 2
  shade: Uint8Array; // 3
  bones: Uint8Array; // 4
  weights: Uint8Array; // 4, of 255 together
  part: Uint8Array; // 1
  form: Float32Array; // 3: how much of it is there, how far along its strip it is, and a seed
  index: ArrayLike<number>;
}

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The strips in an index: the first point of each and how many rows it has (two points to a row, two triangles from one to the next). */
export function stripsOf(index: ArrayLike<number>): { first: number; rows: number }[] {
  const strips: { first: number; rows: number }[] = [];
  for (let i = 0; i + 5 < index.length; i += 6) {
    const last = strips.at(-1);
    if (last && index[i] === last.first + (last.rows - 1) * 2) last.rows++;
    else strips.push({ first: index[i]!, rows: 2 });
  }
  return strips;
}

/** The same strips, each cut finer, bent about the upright line the body stands on, wider than it was and thinning out toward its sides and its ends. */
export function softened(v: Veils, kind?: string): Veils {
  const soft = softOf(kind);
  const out = { pos: [], nrm: [], uv: [], shade: [], bones: [], weights: [], part: [], form: [], index: [] } as { [k in keyof Veils]: number[] };
  let top = 0;
  for (let i = 1; i < v.pos.length; i += 3) top = Math.max(top, v.pos[i]!);
  for (const { first, rows } of stripsOf(v.index)) {
    const from = out.part.length;
    if (v.form[first * 3]! >= VEIL_SOLID) {
      copy(v, out, first, rows);
      continue;
    }
    const cuts = (rows - 1 + SOFT.before) * SOFT.along;
    for (let k = 0; k <= cuts; k++) row(v, out, soft, first, rows, k / SOFT.along - SOFT.before, top * SOFT.crown);
    const wide = SOFT.across + 1;
    for (let k = 0; k < cuts; k++) for (let c = 0; c < SOFT.across; c++) {
      const a = from + k * wide + c;
      out.index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1);
    }
  }
  return {
    pos: Float32Array.from(out.pos), nrm: Int8Array.from(out.nrm), uv: Uint16Array.from(out.uv), shade: Uint8Array.from(out.shade), bones: Uint8Array.from(out.bones),
    weights: Uint8Array.from(out.weights), part: Uint8Array.from(out.part), form: Float32Array.from(out.form), index: out.index,
  };
}

type Out = { [k in keyof Veils]: number[] };
const SIZE = { pos: 3, nrm: 4, uv: 2, shade: 3, bones: 4, weights: 4, part: 1, form: 3 } as const;

/** Lays a strip as it is. */
function copy(v: Veils, out: Out, first: number, rows: number): void {
  const from = out.part.length;
  for (const [k, n] of Object.entries(SIZE) as [keyof typeof SIZE, number][]) for (let i = first * n; i < (first + rows * 2) * n; i++) out[k].push(v[k][i]!);
  for (let i = 0; i < rows - 1; i++) {
    const a = from + i * 2;
    out.index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
}

const [a, b, a1, b1, mid, across, normal, about] = Array.from({ length: 8 }, () => new THREE.Vector3());

/** Lays one row of a strip, `at` rows from its beginning (before it: less than none), its points from side to side. */
function row(v: Veils, out: Out, soft: Soft, first: number, rows: number, at: number, head: number): void {
  const [i, j] = [Math.max(0, Math.min(rows - 2, Math.floor(at))), Math.min(1, Math.max(0, at - Math.min(rows - 2, Math.floor(at))))];
  const f = at < 0 ? at : j; // (before its beginning it goes on the way it came)
  const side = (into: THREE.Vector3, which: 0 | 1, r: number): THREE.Vector3 => curve(v.pos, first + which, rows, r, into);
  side(a, 0, at);
  side(b, 1, at);
  side(a1, 0, at + 0.1).sub(side(mid, 0, at - 0.1));
  side(b1, 1, at + 0.1).sub(side(mid, 1, at - 0.1));
  mid.addVectors(a, b).multiplyScalar(0.5);
  across.subVectors(b, a);
  const wide = Math.max(1e-4, across.length());
  across.divideScalar(wide);
  normal.crossVectors(a1.add(b1), across).normalize();
  about.set(0, Math.min(mid.y, head), 0); // the line it is bent about
  const off = Math.max(1e-3, mid.distanceTo(about));
  if (normal.dot(about.subVectors(mid, about)) < 0) normal.negate();
  const bend = Math.min(soft.bend[1], Math.max(soft.bend[0], wide / (8 * off)));
  const cloud = smooth(...SOFT.cloud, wide);
  const ends = smooth(-SOFT.before, 0.8 + 1.4 * cloud, at) * (1 - smooth(rows - 2.2 - cloud, rows - 1, at));
  const near = [first + i * 2, first + i * 2 + 1, first + i * 2 + 2, first + i * 2 + 3] as const;
  for (let c = 0; c <= SOFT.across; c++) {
    const u = (c / SOFT.across - 0.5) * (1 + 2 * soft.past);
    const s = Math.min(1, Math.max(0, u + 0.5));
    const t = Math.max(0, f);
    const share = [(1 - t) * (1 - s), (1 - t) * s, t * (1 - s), t * s];
    const blend = (of: ArrayLike<number>, n: number, k: number): number => share.reduce((sum, w, p) => sum + w * of[near[p]! * n + k]!, 0);
    const out1 = bend * wide * (1 - 4 * u * u);
    for (const k of ['x', 'y', 'z'] as const) out.pos.push(mid[k] + across[k] * wide * u + normal[k] * out1);
    about.copy(normal).addScaledVector(across, 8 * bend * u).normalize();
    out.nrm.push(Math.round(about.x * 127), Math.round(about.y * 127), Math.round(about.z * 127), 0);
    out.uv.push(Math.round(blend(v.uv, 2, 0)), Math.round(blend(v.uv, 2, 1)));
    for (let k = 0; k < 3; k++) out.shade.push(Math.round(blend(v.shade, 3, k)));
    skin(v, out, near, share);
    out.part.push(v.part[first]!);
    const there = ends * (1 - smooth(soft.whole, 0.5 + soft.past, Math.abs(u))) * (1 - soft.uneven * cloud * puffs(u * 3.1 + first, at * 0.8));
    out.form.push(Math.min(0.95, blend(v.form, 3, 0) * soft.body) * there, blend(v.form, 3, 1), v.form[first * 3 + 2]!);
  }
}

/** A side of a strip `at` rows from its beginning: a smooth line through its points, and before the first of them round and in over the body. */
function curve(pos: Float32Array, point: number, rows: number, at: number, into: THREE.Vector3): THREE.Vector3 {
  const p = (r: number, k: number): number => pos[(point + Math.max(0, Math.min(rows - 1, r)) * 2) * 3 + k]!;
  if (at < 0) {
    const t = Math.min(1, -at / SOFT.before) * (Math.PI / 2);
    const [on, off] = [Math.sin(t) * SOFT.before, 1 - SOFT.closes * (1 - Math.cos(t))];
    return into.set((p(0, 0) + (p(0, 0) - p(1, 0)) * on) * off, p(0, 1) + (p(0, 1) - p(1, 1)) * on, (p(0, 2) + (p(0, 2) - p(1, 2)) * on) * off);
  }
  const i = Math.min(rows - 2, Math.floor(at));
  const t = Math.min(1, at - i);
  return into.set(...([0, 1, 2].map((k) => {
    const [p0, p1, p2, p3] = [p(i - 1, k), p(i, k), p(i + 1, k), p(i + 2, k)];
    return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  }) as [number, number, number]));
}

/** Where a vapour is thin: 0 to 1, in lumps about as large as one of either measure, with smaller ones in them. */
function puffs(x: number, y: number): number {
  const at = (i: number, j: number): number => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const lumps = (u: number, w: number): number => {
    const [i, j] = [Math.floor(u), Math.floor(w)];
    const [s, t] = [smooth(0, 1, u - i), smooth(0, 1, w - j)];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
  return 0.65 * lumps(x, y) + 0.35 * lumps(x * 2.3 + 5, y * 2.3 + 9);
}

/** What a point hangs from: the bones of the four points about it by how near each is, the four that hold it most. */
function skin(v: Veils, out: Out, near: readonly number[], share: readonly number[]): void {
  const held = new Map<number, number>();
  near.forEach((p, i) => {
    for (let k = 0; k < 4; k++) {
      const w = v.weights[p * 4 + k]! * share[i]!;
      if (w > 0) held.set(v.bones[p * 4 + k]!, (held.get(v.bones[p * 4 + k]!) ?? 0) + w);
    }
  });
  const most = [...held].sort((x, y) => y[1] - x[1]).slice(0, 4);
  const all = most.reduce((sum, [, w]) => sum + w, 0);
  const whole = most.map(([, w]) => Math.floor((w / all) * 255));
  whole[0]! += 255 - whole.reduce((sum, w) => sum + w, 0);
  for (let k = 0; k < 4; k++) out.bones.push(most[k]?.[0] ?? 0);
  for (let k = 0; k < 4; k++) out.weights.push(whole[k] ?? 0);
}

/** Makes the veils in a model's geometry soft (`kind`: of what matter they are), and says whether there are any in it (`aForm`, its strips' own attribute). */
export function softenVeils(geo: THREE.BufferGeometry, kind?: string): boolean {
  const of = <T>(name: string): T => geo.getAttribute(name).array as T;
  if (!geo.hasAttribute('aForm')) return false;
  const v = softened({ pos: of('position'), nrm: of('normal'), uv: of('uv'), shade: of('color'), bones: of('aSkinIndex'), weights: of('aSkinWeight'), part: of('aPart'), form: of('aForm'), index: geo.index!.array }, kind);
  const lay = (name: string, array: THREE.TypedArray, size: number, whole = false): void => void geo.setAttribute(name, new THREE.BufferAttribute(array, size, whole));
  lay('position', v.pos, 3);
  lay('normal', v.nrm, 4, true);
  lay('uv', v.uv, 2, true);
  lay('color', v.shade, 3, true);
  lay('aSkinIndex', v.bones, 4);
  lay('aSkinWeight', v.weights, 4, true);
  lay('aPart', v.part, 1);
  lay('aForm', v.form, 3);
  geo.setIndex(Array.from(v.index));
  return true;
}
