/**
 * What small sculptures are carved from, as numbers alone (2026-12-27; render/carve.ts gives a form its colours): rounded solids run into one
 * another as wax does, cut where they are to be cut, and drawn as one skin. A solid says how far a point is from its surface, less than nothing
 * inside it, and which of its parts have a say near a place: a head has three hundred limbs, and about any one curl of it there are five.
 * `shapeOf` halves the box down to small blocks along that surface only, dropping at every step what has no say there, and puts one point in
 * every cell it passes through. A solid also says how it was made (`said`), so that it can be made again in another thread, where the carving
 * is done (2026-12-28: render/errandCarveWorker.ts). Nothing of Three.js and nothing of the game's: that thread needs neither.
 */

type P3 = readonly [number, number, number];

/** A solid in words: what made it, and with what. */
export type Said = readonly [maker: string, ...from: readonly unknown[]];

export interface Solid {
  /** How far a point is from the surface, less than nothing inside it. */
  at(x: number, y: number, z: number): number;
  /** What of the solid has a say within `r` metres of a point. */
  about(x: number, y: number, z: number, r: number): Near;
  /** How it was made, for `solidOf` (only of what a sculptor made, not of what is left of it about a place). */
  readonly said?: Said;
}

/** A solid within a ball: the same there to the last figure, without the parts that have no say in it, and the least and the most it comes to. */
interface Near {
  solid: Solid;
  low: number;
  high: number;
}

/** An egg about a middle, a half-width each way. */
function eggOf([cx, cy, cz]: P3, rx: number, ry = rx, rz = rx): Solid {
  const least = Math.min(rx, ry, rz);
  const most = Math.max(rx, ry, rz);
  const at = (x: number, y: number, z: number): number => {
    const a = (x - cx) / rx;
    const b = (y - cy) / ry;
    const c = (z - cz) / rz;
    const k = Math.sqrt(a * a + b * b + c * c);
    if (k < 1e-6) return -least;
    const d = a / rx;
    const e = b / ry;
    const f = c / rz;
    return (k * (k - 1)) / Math.sqrt(d * d + e * e + f * f);
  };
  const solid: Solid = {
    at,
    about(x, y, z, r) {
      // `at` is no true distance: outside it says at most as much as there is, and at least `least / most` of it; inside, between the shares
      // `least` and `most` of what `k` lacks of 1. So the bounds are taken from both of them, whichever is nearer.
      const k = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2);
      const far = Math.max((k - 1) * least - r, ((at(x, y, z) - r) * least) / most);
      const low = far > 0 ? far : most * Math.max(-1, k - 1 - r / least);
      const deep = (1 - k) * least - r;
      const high = k > 1 ? Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) * (1 - 1 / k) + r : deep > 0 ? (-deep * least) / most : -deep;
      return { solid, low, high };
    },
  };
  return solid;
}

/** One limb, as the many are kept: where it begins, the way to its end and the square of its length, how thick it is and how much thicker at its end. */
interface Bone { ax: number; ay: number; az: number; ux: number; uy: number; uz: number; l: number; r: number; dr: number; steep: number }

function bone(a: P3, b: P3, ra: number, rb: number): Bone {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = ux * ux + uy * uy + uz * uz || 1e-9;
  return { ax: a[0], ay: a[1], az: a[2], ux, uy, uz, l, r: ra, dr: rb - ra, steep: Math.sqrt(1 + (rb - ra) ** 2 / l) };
}

function fromBone(b: Bone, x: number, y: number, z: number): number {
  const px = x - b.ax;
  const py = y - b.ay;
  const pz = z - b.az;
  const t = Math.min(1, Math.max(0, (px * b.ux + py * b.uy + pz * b.uz) / b.l));
  const dx = px - b.ux * t;
  const dy = py - b.uy * t;
  const dz = pz - b.uz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (b.r + b.dr * t);
}

function limbs(bones: readonly Bone[]): Solid {
  const solid: Solid = {
    at(x, y, z) {
      let d = Infinity;
      for (let i = 0; i < bones.length; i++) d = Math.min(d, fromBone(bones[i]!, x, y, z));
      return d;
    },
    about(x, y, z, r) {
      const from = bones.map((b) => fromBone(b, x, y, z));
      const high = Math.min(...from.map((d, i) => d + r * bones[i]!.steep));
      const kept = bones.filter((b, i) => from[i]! - r * b.steep <= high);
      return { solid: kept.length === bones.length ? solid : limbs(kept), low: Math.min(...from.map((d, i) => d - r * bones[i]!.steep)), high };
    },
  };
  return solid;
}

/** A limb from `a` to `b`, `ra` thick at the one and `rb` at the other. */
const limbOf = (a: P3, b: P3, ra: number, rb = ra): Solid => limbs([bone(a, b, ra, rb)]);

/** A limb of many joints, its thickness given at the first and the last (or at each). */
function strandOf(points: readonly P3[], r: readonly number[]): Solid {
  const at = (i: number): number => (r.length === points.length ? r[i]! : r[0]! + (r[r.length - 1]! - r[0]!) * (i / (points.length - 1)));
  return limbs(points.slice(1).map((b, i) => bone(points[i]!, b, at(i), at(i + 1))));
}

/** A block with its edges rounded by `r`. */
function blockOf([cx, cy, cz]: P3, w: number, h: number, d: number, r = 0): Solid {
  const at = (x: number, y: number, z: number): number => {
    const a = Math.abs(x - cx) - w + r;
    const b = Math.abs(y - cy) - h + r;
    const c = Math.abs(z - cz) - d + r;
    const p = Math.max(a, 0);
    const q = Math.max(b, 0);
    const s = Math.max(c, 0);
    return Math.sqrt(p * p + q * q + s * s) + Math.min(0, Math.max(a, b, c)) - r;
  };
  const solid: Solid = {
    at,
    about(x, y, z, far) {
      const v = at(x, y, z);
      return { solid, low: v - far, high: v + far };
    },
  };
  return solid;
}

/** The same on both sides of x 0. */
const twinOf = (s: Solid): Solid => ({
  at: (x, y, z) => s.at(Math.abs(x), y, z),
  about(x, y, z, r) {
    const near = s.about(Math.abs(x), y, z, r);
    return x >= r ? near : { ...near, solid: twinOf(near.solid) };
  },
});

/** Solids run into one another over `k` metres. */
function meltOf(k: number, ...all: readonly Solid[]): Solid {
  if (all.length === 1) return all[0]!;
  return {
    at(x, y, z) {
      let d = all[0]!.at(x, y, z);
      for (let i = 1; i < all.length; i++) {
        const e = all[i]!.at(x, y, z);
        const h = Math.max(0, k - Math.abs(d - e)) / k;
        d = Math.min(d, e) - h * h * k * 0.25;
      }
      return d;
    },
    about(x, y, z, r) {
      const first = all[0]!.about(x, y, z, r);
      let kept = [first.solid];
      let { low, high } = first;
      for (let i = 1; i < all.length; i++) {
        const next = all[i]!.about(x, y, z, r);
        if (next.low >= high + k) continue; // it is too far off to touch what came before it
        if (low >= next.high + k) { // or all that came before it is
          kept = [next.solid];
          ({ low, high } = next);
          continue;
        }
        kept.push(next.solid);
        low = Math.min(low, next.low) - k * 0.25;
        high = Math.min(high, next.high);
      }
      return { solid: meltOf(k, ...kept), low, high };
    },
  };
}

/** Solids standing against one another, their joints sharp. */
function heapOf(...all: readonly Solid[]): Solid {
  if (all.length === 1) return all[0]!;
  return {
    at(x, y, z) {
      let d = Infinity;
      for (let i = 0; i < all.length; i++) d = Math.min(d, all[i]!.at(x, y, z));
      return d;
    },
    about(x, y, z, r) {
      const near = all.map((s) => s.about(x, y, z, r));
      const high = Math.min(...near.map((n) => n.high));
      const kept = near.filter((n) => n.low <= high);
      return { solid: heapOf(...kept.map((n) => n.solid)), low: Math.min(...kept.map((n) => n.low)), high };
    },
  };
}

/** `a` with `b` cut out of it, the edge softened over `k` metres. */
const cutOf = (a: Solid, b: Solid, k = 1e-4): Solid => ({
  at(x, y, z) {
    const d = a.at(x, y, z);
    const e = -b.at(x, y, z);
    const h = Math.max(0, k - Math.abs(d - e)) / k;
    return Math.max(d, e) + h * h * k * 0.25;
  },
  about(x, y, z, r) {
    const whole = a.about(x, y, z, r);
    const gone = b.about(x, y, z, r);
    if (whole.low + gone.low >= k) return whole; // the cut does not come so far
    return { solid: cutOf(whole.solid, gone.solid, k), low: Math.max(whole.low, -gone.high), high: Math.max(whole.high, -gone.low) + k * 0.25 };
  },
});

/** The makers by the name a solid says it was made with. (A map, so that a name can only ever find one of these.) */
const MAKERS: ReadonlyMap<string, (...from: never[]) => Solid> = new Map<string, (...from: never[]) => Solid>([
  ['egg', eggOf],
  ['limb', limbOf],
  ['strand', strandOf],
  ['block', blockOf],
  ['twin', twinOf],
  ['melt', meltOf],
  ['heap', heapOf],
  ['cut', cutOf],
]);

const isSolid = (x: unknown): x is Solid => typeof x === 'object' && x !== null && 'about' in x;
const isSaid = (x: unknown): x is Said => Array.isArray(x) && typeof x[0] === 'string';

/** A maker whose solids say how they were made. */
const saying = <A extends readonly unknown[]>(maker: string, make: (...from: A) => Solid) => (...from: A): Solid =>
  ({ ...make(...from), said: [maker, ...from.map((x) => (isSolid(x) ? x.said : x))] });

export const egg = saying('egg', eggOf);
export const limb = saying('limb', limbOf);
export const strand = saying('strand', strandOf);
export const block = saying('block', blockOf);
export const twin = saying('twin', twinOf);
export const melt = saying('melt', meltOf);
export const heap = saying('heap', heapOf);
export const cut = saying('cut', cutOf);

/** A solid made again from what it said of itself. */
export function solidOf([maker, ...from]: Said): Solid {
  const make = MAKERS.get(maker);
  if (typeof make !== 'function') throw new Error(`no solid is made as "${maker}"`);
  return make(...(from.map((x) => (isSaid(x) ? solidOf(x) : x)) as never[]));
}

const BLOCK = 4; // cells to a side of the smallest block a solid is thinned for
const SLACK = 1 + 1e-9; // of a ball's radius, for what is lost in the rounding of sums

/** A form as it comes out of the stone: its points three by three, the way each faces, how open it lies (0 deep in a fold, 1 out in the light), and its faces. */
export interface Shape {
  points: Float32Array<ArrayBuffer>;
  normals: Float32Array<ArrayBuffer>;
  open: Float32Array<ArrayBuffer>;
  index: Uint32Array<ArrayBuffer>;
}

/** What is to be carved: the solid, within which box, in cells how many metres across, and how many cells out from a point it is asked whether that lies in a fold. */
export interface Block {
  solid: Said;
  box: readonly [min: P3, max: P3];
  cell: number;
  hollow: number;
}

/** The skin of `s` within `box`, in cells `cell` metres across. */
export function shapeOf(s: Solid, box: Block['box'], cell: number, hollow: number): Shape {
  const [min, max] = box;
  const blocks = [0, 1, 2].map((k) => Math.ceil((max[k]! - min[k]!) / cell / BLOCK)) as [number, number, number];
  const [w, h, d] = blocks.map((q) => q * BLOCK) as [number, number, number];
  const row = w + 1;
  const sheet = row * (h + 1);
  const field = new Float64Array(sheet * (d + 1)); // how far each corner of the cells is from the surface...
  const known = new Uint8Array(field.length); // ...where it has been asked for
  const inCell = new Int32Array(field.length).fill(-1); // the point in each cell, if there is one
  const cells: number[] = []; // the cell each point is in
  const [points, normals, opens]: number[][] = [[], [], []];
  const step = cell * 0.5; // how far on either side of a point its slope is read
  const deep = cell * hollow; // and how far out from it whether it lies in a fold

  // Where the surface can be, block by block, and what has a say there.
  const parts: ({ near: Solid; wide: Solid } | undefined)[] = [];
  const divide = (solid: Solid, i: number, j: number, k: number, across: number): void => { // (all in blocks)
    if (i >= blocks[0] || j >= blocks[1] || k >= blocks[2]) return;
    const half = (across * BLOCK * cell) / 2;
    const [x, y, z] = [min[0] + i * BLOCK * cell + half, min[1] + j * BLOCK * cell + half, min[2] + k * BLOCK * cell + half];
    const round = half * Math.sqrt(3);
    const near = solid.about(x, y, z, (round + step) * SLACK);
    if (near.low > 0 || near.high < 0) return;
    const wide = solid.about(x, y, z, (round + deep) * SLACK).solid;
    if (across === 1) parts[i + (j + k * blocks[1]) * blocks[0]] = { near: near.solid, wide };
    else for (let c = 0; c < 8; c++) divide(wide, i + (c & 1 ? across / 2 : 0), j + (c & 2 ? across / 2 : 0), k + (c & 4 ? across / 2 : 0), across / 2);
  };
  divide(s, 0, 0, 0, 2 ** Math.ceil(Math.log2(Math.max(...blocks))));

  const v = new Float64Array(8);
  for (let bk = 0; bk < blocks[2]; bk++) for (let bj = 0; bj < blocks[1]; bj++) for (let bi = 0; bi < blocks[0]; bi++) {
    const part = parts[bi + (bj + bk * blocks[1]) * blocks[0]];
    if (!part) continue;
    const { near, wide } = part;
    for (let k = bk * BLOCK; k <= bk * BLOCK + BLOCK; k++) for (let j = bj * BLOCK; j <= bj * BLOCK + BLOCK; j++) for (let i = bi * BLOCK; i <= bi * BLOCK + BLOCK; i++) {
      const id = i + j * row + k * sheet;
      if (known[id]) continue;
      known[id] = 1;
      field[id] = near.at(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    }
    for (let k = bk * BLOCK; k < bk * BLOCK + BLOCK; k++) for (let j = bj * BLOCK; j < bj * BLOCK + BLOCK; j++) for (let i = bi * BLOCK; i < bi * BLOCK + BLOCK; i++) {
      const id = i + j * row + k * sheet;
      let within = 0;
      for (let c = 0; c < 8; c++) {
        v[c] = field[id + (c & 1) + (c & 2 ? row : 0) + (c & 4 ? sheet : 0)]!;
        if (v[c]! < 0) within++;
      }
      if (within === 0 || within === 8) continue;
      let x = 0;
      let y = 0;
      let z = 0;
      let hits = 0;
      for (let c = 0; c < 8; c++) for (let bit = 1; bit < 8; bit *= 2) {
        if (c & bit) continue;
        const a = v[c]!;
        const b = v[c | bit]!;
        if (a < 0 === b < 0) continue;
        const t = a / (a - b);
        x += (c & 1) + (bit === 1 ? t : 0);
        y += ((c >> 1) & 1) + (bit === 2 ? t : 0);
        z += (c >> 2) + (bit === 4 ? t : 0);
        hits++;
      }
      inCell[id] = cells.length;
      cells.push(id);
      x = min[0] + (i + x / hits) * cell;
      y = min[1] + (j + y / hits) * cell;
      z = min[2] + (k + z / hits) * cell;
      points.push(x, y, z);
      let nx = near.at(x + step, y, z) - near.at(x - step, y, z);
      let ny = near.at(x, y + step, z) - near.at(x, y - step, z);
      let nz = near.at(x, y, z + step) - near.at(x, y, z - step);
      const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= long;
      ny /= long;
      nz /= long;
      const half = deep * 0.35;
      opens.push(Math.min(1, Math.max(0, 0.6 * (wide.at(x + nx * deep, y + ny * deep, z + nz * deep) / deep) + 0.4 * (wide.at(x + nx * half, y + ny * half, z + nz * half) / half))));
      normals.push(nx, ny, nz);
    }
  }

  const index: number[] = [];
  const quad = (a: number, b: number, c: number, e: number, out: boolean): void => {
    const [p, q, r, t] = [inCell[a]!, inCell[b]!, inCell[c]!, inCell[e]!];
    if (Math.min(p, q, r, t) < 0) return;
    if (out) index.push(p, r, q, p, t, r);
    else index.push(p, q, r, p, r, t);
  };
  for (const id of cells) {
    const here = field[id]! < 0;
    const [i, j, k] = [id % row, Math.floor(id / row) % (h + 1), Math.floor(id / sheet)];
    if (j && k && here !== field[id + 1]! < 0) quad(id, id - row, id - row - sheet, id - sheet, !here);
    if (i && k && here !== field[id + row]! < 0) quad(id, id - sheet, id - 1 - sheet, id - 1, !here);
    if (i && j && here !== field[id + sheet]! < 0) quad(id, id - 1, id - 1 - row, id - row, !here);
  }

  return { points: Float32Array.from(points), normals: Float32Array.from(normals), open: Float32Array.from(opens), index: Uint32Array.from(index) };
}
