/**
 * The cases of books of the films' rooms (2026-12-26, asked for: no crude textures): boards under a cornice, and on them books as they are bound and shelved: round backs with their
 * bands and titles (public/film/spines.jpg, sixteen to the picture), covers that stand a little over the leaves, the dyes of old leather, sets of one binding, some leaning where
 * others are gone and some laid flat. Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../../core/rng';
import type { Rgb } from '../palette';
import { slab, type Kit, type Place } from './setKit';

/** Leather and cloth as they age: calf, morocco, buckram. */
const DYES: readonly Rgb[] = [
  [0.4, 0.2, 0.11], [0.32, 0.14, 0.09], [0.46, 0.29, 0.16], [0.36, 0.085, 0.07], [0.26, 0.06, 0.06], [0.13, 0.17, 0.12], [0.17, 0.21, 0.13],
  [0.1, 0.13, 0.2], [0.13, 0.12, 0.14], [0.2, 0.13, 0.09], [0.55, 0.42, 0.27], [0.24, 0.17, 0.12], [0.3, 0.12, 0.08],
];
const CALF: Rgb = [0.2, 0.13, 0.09];
const LEAVES: Rgb = [0.78, 0.7, 0.54];
const SPINES = 16; // to the picture's breadth
const TILE = 1 / SPINES;

/** How a book is bound, metres. */
export interface Book {
  thick: number;
  tall: number;
  deep: number;
  dye: Rgb;
  spine: number; // which of the picture's
}

/** Quads, each four corners round, their UVs and their colour, as one piece. */
class Sheaf {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  quad(p: readonly THREE.Vector3[], n: readonly THREE.Vector3[], uv: readonly (readonly [number, number])[], c: Rgb): void {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...p[i].toArray());
      this.nrm.push(...n[i].toArray());
      this.uv.push(...uv[i]);
      this.col.push(...c);
    }
  }
  piece(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    for (const [name, a, size] of [['position', this.pos, 3], ['normal', this.nrm, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, size));
    return g;
  }
}

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const ROUND = 6;

/** One book, its spine toward +z, standing at the origin's right; `at` puts it on its shelf. */
function bind(covers: Sheaf, leaves: Sheaf, b: Book, at: THREE.Matrix4): void {
  const turn = new THREE.Matrix3().getNormalMatrix(at);
  const put = (p: THREE.Vector3): THREE.Vector3 => p.applyMatrix4(at);
  const way = (n: THREE.Vector3): THREE.Vector3 => n.applyMatrix3(turn).normalize();
  const { thick: w, tall: h, deep: d, dye, spine } = b;
  const u0 = spine * TILE;
  const bow = Math.min(0.012, w * 0.24);
  // the back, round from joint to joint
  for (let i = 0; i < ROUND; i++) {
    const [a0, a1] = [i / ROUND, (i + 1) / ROUND];
    const at_ = (a: number): [number, number, THREE.Vector3] => {
      const t = (a - 0.5) * 2;
      return [a * w, bow * (1 - t * t), V(t * bow * 4 / w, 0, 1).normalize()];
    };
    const [[x0, z0, n0], [x1, z1, n1]] = [at_(a0), at_(a1)];
    covers.quad([put(V(x0, 0, z0)), put(V(x1, 0, z1)), put(V(x1, h, z1)), put(V(x0, h, z0))], [way(n0.clone()), way(n1.clone()), way(n1.clone()), way(n0.clone())],
      [[u0 + a0 * TILE, 0], [u0 + a1 * TILE, 0], [u0 + a1 * TILE, 1], [u0 + a0 * TILE, 1]], dye);
    covers.quad([put(V(x0, h, z0)), put(V(x1, h, z1)), put(V(x1, h, -0.004)), put(V(x0, h, -0.004))], Array.from({ length: 4 }, () => way(V(0, 1, 0))), [[u0 + 0.02, 0.96], [u0 + 0.03, 0.96], [u0 + 0.03, 0.98], [u0 + 0.02, 0.98]], dye);
  }
  // its boards, plain leather, and between them the leaves, let down a little
  const plain = (n: THREE.Vector3, corners: THREE.Vector3[], c: Rgb, by: Sheaf): void =>
    by.quad(corners.map(put), corners.map(() => way(n.clone())), [[u0 + 0.012, 0.4], [u0 + 0.05, 0.4], [u0 + 0.05, 0.6], [u0 + 0.012, 0.6]], c);
  const board = Math.min(0.0032, w * 0.16);
  const worn: Rgb = [dye[0] * 0.86, dye[1] * 0.86, dye[2] * 0.86];
  plain(V(-1, 0, 0), [V(0, 0, -d), V(0, 0, 0), V(0, h, 0), V(0, h, -d)], worn, covers);
  plain(V(1, 0, 0), [V(w, 0, 0), V(w, 0, -d), V(w, h, -d), V(w, h, 0)], worn, covers);
  for (const x of [0, w - board]) {
    plain(V(0, 1, 0), [V(x, h, 0), V(x + board, h, 0), V(x + board, h, -d), V(x, h, -d)], worn, covers);
    const inside = x === 0 ? board : w - board;
    const n = V(x === 0 ? 1 : -1, 0, 0);
    const [z0, z1] = x === 0 ? [0, -d] : [-d, 0];
    plain(n, [V(inside, h - 0.006, z0), V(inside, h - 0.006, z1), V(inside, h, z1), V(inside, h, z0)], worn, covers);
  }
  const top = h - 0.0045;
  leaves.quad([put(V(board, top, -0.003)), put(V(w - board, top, -0.003)), put(V(w - board, top, -d + 0.004)), put(V(board, top, -d + 0.004))],
    Array.from({ length: 4 }, () => way(V(0, 1, 0))), [[0, 0], [w, 0], [w, d], [0, d]], LEAVES);
}

const GATHERINGS = 11;
/** One old volume laid flat somewhere, `p` the middle of what it lies on: its back toward +z, its head toward +x, and its leaves seen on the other three sides: sewn in gatherings none of which was cut
 *  quite like the next, brown with the years and browner outward, between two boards that stand over them. */
export function volume(kit: Kit, p: Place, b: Book): void {
  const { thick: w, tall: h, deep: d, dye } = b;
  const [covers, leaves, rng] = [new Sheaf(), new Sheaf(), createRng(5)];
  const flat = new THREE.Matrix4().makeRotationZ(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-h / 2, w, d / 2));
  bind(covers, leaves, b, flat);
  const turn = new THREE.Matrix3().getNormalMatrix(flat);
  const side = (by: Sheaf, n: THREE.Vector3, corners: readonly THREE.Vector3[], uv: readonly (readonly [number, number])[], c: Rgb): void =>
    by.quad(corners.map((at) => at.applyMatrix4(flat)), corners.map(() => n.clone().applyMatrix3(turn).normalize()), uv, c);
  /** From `x0` to `x1` of its thickness, along the edge before its leaves' ends and along its foot, `back` from where the boards end. */
  const round = (by: Sheaf, x0: number, x1: number, back: number, uv: (long: number) => readonly (readonly [number, number])[], c: Rgb): void => {
    side(by, V(0, 0, -1), [V(x0, back, -d + back), V(x0, h - back, -d + back), V(x1, h - back, -d + back), V(x1, back, -d + back)], uv(h), c);
    side(by, V(0, -1, 0), [V(x0, back, -0.003), V(x0, back, -d + back), V(x1, back, -d + back), V(x1, back, -0.003)], uv(d), c);
  };
  const board = Math.min(0.0032, w * 0.16); // (as `bind` has it)
  const u = b.spine * TILE;
  for (const x of [0, w - board]) round(covers, x, x + board, 0, () => [[u + 0.012, 0.4], [u + 0.05, 0.4], [u + 0.05, 0.42], [u + 0.012, 0.42]], [dye[0] * 1.1, dye[1] * 1.1, dye[2] * 1.1]);
  const each = (w - 2 * board) / GATHERINGS;
  for (let i = 0; i < GATHERINGS; i++) {
    const aged = (0.3 + 0.3 * rng()) * (1 - 0.35 * Math.abs((2 * i + 1) / GATHERINGS - 1));
    const x = board + i * each;
    round(leaves, x, x + each, 0.0045 + 0.002 * rng(), (long) => [[0, x], [long, x], [long, x + each], [0, x + each]], [LEAVES[0] * aged, LEAVES[1] * aged * 0.88, LEAVES[2] * aged * 0.7]);
  }
  kit.put('spines', p, covers.piece());
  kit.put('paper', p, leaves.piece());
}

/** Where on the wall no book is to catch the eye: how far along, and how high its shelf is. */
type Quiet = (x: number, y: number) => boolean;
/** A shelf's books, from `x0` to `x1` on `y`, under `room` metres, their backs near `front`. */
function shelved(covers: Sheaf, leaves: Sheaf, rng: Rng, x0: number, x1: number, y: number, room: number, deep: number, front: number, quiet: Quiet): void {
  const one = (): Book => ({
    thick: 0.02 + 0.042 * rng() ** 1.5, tall: Math.min(room - 0.02, 0.19 + 0.15 * rng()), deep: Math.min(deep, 0.13 + 0.08 * rng()),
    dye: DYES[Math.floor(rng() * DYES.length)].map((c) => Math.min(0.9, c * (1.25 + 0.75 * rng()))) as unknown as Rgb, spine: Math.floor(rng() * SPINES),
  });
  let x = x0;
  while (x < x1 - 0.03) {
    const what = rng();
    if (what < 0.035) { // some were taken out
      x += 0.05 + 0.12 * rng();
      continue;
    }
    if (what < 0.065 && x < x1 - 0.32) { // a few laid flat, one on another
      let up = y;
      const n = 2 + Math.floor(rng() * 3);
      const long = 0.24 + 0.03 * rng();
      for (let i = 0; i < n; i++) {
        const b = { ...one(), tall: long - 0.02 * i };
        if (up + b.thick > y + room) break;
        bind(covers, leaves, b, new THREE.Matrix4().makeRotationZ(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(x + b.tall + 0.006 * rng(), up, front - 0.004 - 0.012 * rng())));
        up += b.thick + 0.0006;
      }
      x += long + 0.012;
      continue;
    }
    const set = rng() < 0.26 ? 3 + Math.floor(rng() * 7) : 1; // the volumes of one work
    const first = one();
    for (let i = 0; i < set && x < x1 - first.thick; i++) {
      const b = set > 1 ? { ...first, thick: first.thick * (0.9 + 0.2 * rng()) } : first;
      const lean = set === 1 && rng() < 0.06 && x < x1 - 0.14 ? 0.1 + 0.14 * rng() : 0.006 * rng();
      const place = new THREE.Matrix4().makeRotationZ(lean);
      place.setPosition(x + b.tall * Math.sin(lean) + 0.0004, y, front - 0.003 - 0.014 * rng() * (set > 1 ? 0.35 : 1));
      if (x + b.tall * Math.sin(lean) + b.thick < x1) bind(covers, leaves, quiet(x + b.thick / 2, y) ? { ...b, dye: CALF } : b, place);
      x += b.thick * Math.cos(lean) + b.tall * Math.sin(lean) + 0.0007;
    }
  }
}

/** Bookcases side by side along x, their backs at z 0, `n` of them, each 2.2 m wide and `h` high. */
export function cases(kit: Kit, p: Place, n: number, h: number, seed: number, tone: Rgb, quiet: Quiet = () => false): void {
  const [wide, deep, plinth] = [2.2, 0.36, 0.14];
  const under: Rgb = [tone[0] * 0.72, tone[1] * 0.72, tone[2] * 0.72];
  const rows = Math.max(3, Math.round(h / 0.42));
  for (let i = 0; i < n; i++) {
    const rng = createRng(seed + i * 7);
    const mid = (i - (n - 1) / 2) * wide;
    const [l, r] = [mid - wide / 2, mid + wide / 2];
    const boards = [
      slab(l, l + 0.055, plinth, h - 0.1, 0, deep, tone), slab(r - 0.055, r, plinth, h - 0.1, 0, deep, tone),
      slab(l + 0.014, l + 0.041, plinth + 0.06, h - 0.16, deep - 0.002, deep + 0.012, tone), slab(r - 0.041, r - 0.014, plinth + 0.06, h - 0.16, deep - 0.002, deep + 0.012, tone), // a fillet up each side
      slab(l + 0.05, r - 0.05, plinth, h - 0.1, 0, 0.02, under, 0),
      slab(l, r, 0, plinth - 0.02, 0, deep + 0.02, tone), slab(l, r, plinth - 0.022, plinth, 0, deep + 0.034, tone, 0.008),
      slab(l, r, h - 0.1, h - 0.05, 0, deep + 0.02, tone), slab(l, r, h - 0.052, h - 0.028, 0, deep + 0.05, tone, 0.01), slab(l, r, h - 0.03, h, 0, deep + 0.075, tone, 0.008),
    ];
    const [covers, leaves] = [new Sheaf(), new Sheaf()];
    const gap = (h - 0.1 - plinth) / rows;
    for (let k = 0; k < rows; k++) {
      const y = plinth + k * gap;
      if (k) boards.push(slab(l + 0.05, r - 0.05, y - 0.024, y, 0.01, deep - 0.012, tone, 0.004));
      shelved(covers, leaves, rng, l + 0.06, r - 0.06, y, gap - 0.03, deep - 0.06, deep - 0.05, quiet);
    }
    kit.put('polish', p, ...boards);
    kit.put('spines', p, covers.piece());
    kit.put('paper', p, leaves.piece());
  }
}
