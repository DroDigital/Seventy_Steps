/**
 * What every part of the kit is made in: `Parts`, a mesh to a material's slot, and the few sums done on points. The kit knows nothing of dungeons: a part takes plain
 * numbers and gives back `Parts`, which are laid where they belong by `add`, joined, shaded (shade.ts) and at last taken as geometries.
 *
 * Metres. y is up. What stands in a wall is drawn with x along the wall, z out of it toward the eye: the wall's face is z = 0, its body behind. What is walked up
 * goes along +z from the origin. A texture's UV is the world's, two metres to the unit (render/trueUv.ts); a wood's grain runs along v.
 */

import * as THREE from 'three';
import { createRng, hash2 } from '../../../core/rng';

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
export type Tone = readonly [number, number, number];

/** What a face is made of; the skin of a place says which surface each slot wears. */
export const SLOTS = [
  'wall', // the wall's own masonry, whose courses its picture has
  'trim', // dressed stone cut in single pieces: voussoirs, mouldings, ribs, drums, steps. Its picture must show no joints
  'floor', // what is trodden
  'web', // between a vault's ribs: small coursed stone, or plaster
  'core', // the rubble and mortar inside a wall, and what is broken
  'timber', // hewn and framed wood
  'board', // sawn boards and joinery
  'plaster',
  'iron',
  'lead', // window cames, flashings
  'glass',
  'roof', // slate, shingle or stone slates
  'brick',
  'rope',
  'rock', // living rock
] as const;
export type Slot = (typeof SLOTS)[number];

const GRAINED: ReadonlySet<Slot> = new Set<Slot>(['timber', 'board', 'rope']);
/** Whether a slot's picture runs along v (a wood's grain, a rope's lay). */
export const grained = (slot: Slot): boolean => GRAINED.has(slot);

/** Metres to a unit of UV. */
export const METRES = 2;

// --- points ---

export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
/** a + b·k */
export const mad3 = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm3 = (a: V3): V3 => {
  const l = len3(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const RAD = Math.PI / 180;

/** A stream of numbers of its own, 0..1, from a seed: the same seed gives the same stone. */
export const stream = (seed: number): (() => number) => createRng(Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995);
/** A smooth value noise over the plane, 0..1, `cell` metres to a wave. */
export function noise2(x: number, y: number, seed: number, cell = 1): number {
  const [u, v] = [x / cell, y / cell];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fu, fv] = [u - i, v - j];
  const [a, b] = [fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)];
  return lerp(lerp(hash2(i, j, seed), hash2(i + 1, j, seed), a), lerp(hash2(i, j + 1, seed), hash2(i + 1, j + 1, seed), a), b);
}
/** ...and through space, by three planes of it. */
export const noise3 = (p: V3, seed: number, cell = 1): number => (noise2(p[0], p[1], seed, cell) + noise2(p[1] + 31.7, p[2], seed + 7, cell) + noise2(p[2] - 17.3, p[0], seed + 13, cell)) / 3;

/** A stone's own tone: a shade lighter or darker than its fellows, and a breath warmer or cooler. */
export function toneOf(r: () => number, vary = 0.12): Tone {
  const k = 1 + (r() - 0.5) * 2 * vary;
  const w = (r() - 0.5) * vary * 0.35;
  return [k * (1 + w), k, k * (1 - w)];
}
export const PLAIN: Tone = [1, 1, 1];
export const dim = (t: Tone, k: number): Tone => [t[0] * k, t[1] * k, t[2] * k];

// --- the mesh ---

/** The faces of one slot. Corners are written once and joined by number, so what is round is smooth and what is cut is sharp by which of them share a corner. */
export class Sheet {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];

  get count(): number {
    return this.pos.length / 3;
  }

  /** A corner; `u` and `v` in metres. */
  corner(p: V3, n: V3, u: number, v: number, c: Tone = PLAIN, shade = 1): number {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.uv.push(u / METRES, v / METRES);
    this.col.push(c[0] * shade, c[1] * shade, c[2] * shade);
    return this.pos.length / 3 - 1;
  }

  /** A triangle, turned so that it is seen from the side its corners' normals look to; one with no breadth is left out. */
  tri(a: number, b: number, c: number): void {
    const { pos: p, nor: n } = this;
    const [ax, ay, az] = [p[a * 3], p[a * 3 + 1], p[a * 3 + 2]];
    const [ux, uy, uz] = [p[b * 3] - ax, p[b * 3 + 1] - ay, p[b * 3 + 2] - az];
    const [vx, vy, vz] = [p[c * 3] - ax, p[c * 3 + 1] - ay, p[c * 3 + 2] - az];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (x * x + y * y + z * z < 1e-14) return;
    const d = x * (n[a * 3] + n[b * 3] + n[c * 3]) + y * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + z * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
    if (d < 0) this.idx.push(a, c, b);
    else this.idx.push(a, b, c);
  }

  /** Four corners in order round. The seam goes the shorter way. */
  quad(a: number, b: number, c: number, d: number): void {
    const { pos: p } = this;
    const span = (i: number, j: number): number => (p[i * 3] - p[j * 3]) ** 2 + (p[i * 3 + 1] - p[j * 3 + 1]) ** 2 + (p[i * 3 + 2] - p[j * 3 + 2]) ** 2;
    if (span(a, c) <= span(b, d)) {
      this.tri(a, b, c);
      this.tri(a, c, d);
    } else {
      this.tri(a, b, d);
      this.tri(b, c, d);
    }
  }

  /** A flat face through points in order round, triangulated; its picture is laid on it at true size from `from`. */
  face(points: readonly V3[], n: V3, c: Tone = PLAIN, shade: number | ((p: V3) => number) = 1, from: V2 = [0, 0], up: V3 | null = null, holes: readonly (readonly V3[])[] = []): void {
    if (points.length < 3) return;
    const v = up ? norm3(mad3(up, n, -dot3(up, n))) : flatUp(n);
    const u = cross3(v, n);
    const all = [points, ...holes].flat();
    const ids = all.map((p) => this.corner(p, n, dot3(p, u) + from[0], dot3(p, v) + from[1], c, typeof shade === 'number' ? shade : shade(p)));
    if (points.length === 3 && !holes.length) this.tri(ids[0], ids[1], ids[2]);
    else if (points.length === 4 && !holes.length && convex(points, n)) this.quad(ids[0], ids[1], ids[2], ids[3]);
    else {
      const flat = (ps: readonly V3[]): THREE.Vector2[] => ps.map((p) => new THREE.Vector2(dot3(p, u), dot3(p, v)));
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat(points), holes.map(flat))) this.tri(ids[i], ids[j], ids[k]);
    }
  }
}

/** The way up a face's picture is laid: up the wall, or on the flat along z. */
const flatUp = (n: V3): V3 => (Math.abs(n[1]) > 0.94 ? norm3(mad3([0, 0, 1], n, -n[2])) : norm3(mad3([0, 1, 0], n, -n[1])));

function convex(q: readonly V3[], n: V3): boolean {
  let sign = 0;
  for (let i = 0; i < q.length; i++) {
    const [a, b, c] = [q[i], q[(i + 1) % q.length], q[(i + 2) % q.length]];
    const d = dot3(cross3(sub3(b, a), sub3(c, b)), n);
    if (Math.abs(d) < 1e-9) continue;
    if (sign && Math.sign(d) !== sign) return false;
    sign = Math.sign(d);
  }
  return true;
}

export interface Place {
  at?: V3;
  yaw?: number; // radians: 0 looks to +z, as everything in the game
  pitch?: number;
  roll?: number;
  scale?: number | V3;
}

/** A place as a matrix. A mirror (one scale under 0) is allowed: the faces are turned back. */
export function placed(p: Place): THREE.Matrix4 {
  const s = p.scale ?? 1;
  const k = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0, 'YXZ'));
  return new THREE.Matrix4().compose(new THREE.Vector3(...(p.at ?? [0, 0, 0])), q, k);
}

/** A mesh to a slot. */
export class Parts {
  readonly sheets = new Map<Slot, Sheet>();

  sheet(slot: Slot): Sheet {
    let s = this.sheets.get(slot);
    if (!s) this.sheets.set(slot, (s = new Sheet()));
    return s;
  }

  /** Lays other parts among these, where `where` says; a slot may be taken for another (`as`). */
  add(other: Parts, where?: Place | THREE.Matrix4, as?: Partial<Record<Slot, Slot>>, tone?: Tone): this {
    const m = where ? (where instanceof THREE.Matrix4 ? where : placed(where)) : null;
    const e = m?.elements;
    const flip = m ? m.determinant() < 0 : false;
    const nm = m ? new THREE.Matrix3().getNormalMatrix(m).elements : null;
    for (const [slot, from] of other.sheets) {
      const to = this.sheet(as?.[slot] ?? slot);
      const base = to.count;
      const { pos, nor, uv, col, idx } = from;
      for (let i = 0; i < pos.length; i += 3) {
        const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
        const [nx, ny, nz] = [nor[i], nor[i + 1], nor[i + 2]];
        if (e && nm) {
          to.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
          const [ax, ay, az] = [nm[0] * nx + nm[3] * ny + nm[6] * nz, nm[1] * nx + nm[4] * ny + nm[7] * nz, nm[2] * nx + nm[5] * ny + nm[8] * nz];
          const l = Math.hypot(ax, ay, az) || 1;
          to.nor.push(ax / l, ay / l, az / l);
        } else {
          to.pos.push(x, y, z);
          to.nor.push(nx, ny, nz);
        }
        if (tone) to.col.push(col[i] * tone[0], col[i + 1] * tone[1], col[i + 2] * tone[2]);
        else to.col.push(col[i], col[i + 1], col[i + 2]);
      }
      for (const x of uv) to.uv.push(x);
      for (let i = 0; i < idx.length; i += 3) to.idx.push(idx[i] + base, idx[i + (flip ? 2 : 1)] + base, idx[i + (flip ? 1 : 2)] + base);
    }
    return this;
  }

  /** Moves every corner by `to`, and turns its normal with it (a leaning wall, a sagging roof, a part wound round a tower). */
  bend(to: (p: V3) => V3): this {
    const h = 1e-3;
    for (const s of this.sheets.values()) {
      for (let i = 0; i < s.pos.length; i += 3) {
        const p: V3 = [s.pos[i], s.pos[i + 1], s.pos[i + 2]];
        const n: V3 = [s.nor[i], s.nor[i + 1], s.nor[i + 2]];
        const [q, dx, dy, dz] = [to(p), to([p[0] + h, p[1], p[2]]), to([p[0], p[1] + h, p[2]]), to([p[0], p[1], p[2] + h])];
        const [a, b, c] = [mul3(sub3(dx, q), 1 / h), mul3(sub3(dy, q), 1 / h), mul3(sub3(dz, q), 1 / h)];
        // A normal goes by the inverse transpose, whose columns are the cross products of the map's own.
        const m = norm3(add3(add3(mul3(cross3(b, c), n[0]), mul3(cross3(c, a), n[1])), mul3(cross3(a, b), n[2])));
        s.pos[i] = q[0];
        s.pos[i + 1] = q[1];
        s.pos[i + 2] = q[2];
        s.nor[i] = m[0];
        s.nor[i + 1] = m[1];
        s.nor[i + 2] = m[2];
      }
    }
    return this;
  }

  /** Multiplies every corner's colour by what `k` says of its place and the way it looks. */
  shade(k: (p: V3, n: V3, slot: Slot) => number | Tone): this {
    for (const [slot, s] of this.sheets) {
      for (let i = 0; i < s.pos.length; i += 3) {
        const t = k([s.pos[i], s.pos[i + 1], s.pos[i + 2]], [s.nor[i], s.nor[i + 1], s.nor[i + 2]], slot);
        for (let c = 0; c < 3; c++) s.col[i + c] *= typeof t === 'number' ? t : t[c];
      }
    }
    return this;
  }

  /** Leaves out every face of which `gone` says so at all three corners (what stands buried in a wall), and the corners nothing uses any more. */
  cull(gone: (p: V3, slot: Slot) => boolean): this {
    for (const [slot, s] of this.sheets) {
      const n = s.count;
      const out = new Uint8Array(n);
      for (let i = 0; i < n; i++) out[i] = gone([s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]], slot) ? 1 : 0;
      const keep: number[] = [];
      for (let i = 0; i < s.idx.length; i += 3) if (!(out[s.idx[i]] && out[s.idx[i + 1]] && out[s.idx[i + 2]])) keep.push(s.idx[i], s.idx[i + 1], s.idx[i + 2]);
      if (keep.length === s.idx.length) continue;
      const to = new Int32Array(n).fill(-1);
      const lay = new Sheet();
      for (const i of keep) {
        if (to[i] < 0) {
          to[i] = lay.count;
          for (const [a, b, size] of [[s.pos, lay.pos, 3], [s.nor, lay.nor, 3], [s.uv, lay.uv, 2], [s.col, lay.col, 3]] as const) for (let k = 0; k < size; k++) b.push(a[i * size + k]);
        }
        lay.idx.push(to[i]);
      }
      this.sheets.set(slot, lay);
    }
    return this;
  }

  get triangles(): number {
    let n = 0;
    for (const s of this.sheets.values()) n += s.idx.length / 3;
    return n;
  }

  /** The geometry of each slot that has any: position, normal, uv and color, indexed. */
  geometries(): Map<Slot, THREE.BufferGeometry> {
    const out = new Map<Slot, THREE.BufferGeometry>();
    for (const [slot, s] of this.sheets) {
      if (!s.idx.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.nor), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(s.uv), 2));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(s.col), 3));
      geo.setIndex(new THREE.BufferAttribute(s.count > 65535 ? new Uint32Array(s.idx) : new Uint16Array(s.idx), 1));
      out.set(slot, geo);
    }
    return out;
  }
}

export const join = (...all: readonly Parts[]): Parts => all.reduce<Parts>((out, p) => out.add(p), new Parts());

/**
 * Winds what was drawn flat before a wall round a tower: x becomes the way round at radius `r` (metres, measured on the wall's face), z still out of the wall.
 * `inside`: the eye stands within the ring, so the wall's face looks to its middle; else it looks outward. The ring's middle is the origin and x = 0 lies at +z's far side
 * (inside: the face at z = -r looks to +z, as an unbent part laid there would).
 */
export function wind(parts: Parts, r: number, inside = true): Parts {
  return parts.bend(([x, y, z]) => {
    const a = x / r;
    return inside ? [Math.sin(a) * (r - z), y, -Math.cos(a) * (r - z)] : [Math.sin(a) * (r + z), y, Math.cos(a) * (r + z)];
  });
}
