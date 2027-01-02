/**
 * How a thing comes apart (docs/IMPACT.md §5): as it was put together. Its own drawn triangles are taken into its own frame (x along its
 * breadth, z its depth, y up from its foot) and sorted by its form: a cask into staves, heads and hoops, a crate or a coffin into the boards
 * of its faces with what is nailed to them, a table, a fence or a cross into the beams it was modelled of, a jar or a bottle into shards.
 * What was struck is torn there: a stave, a rail, a table's top parts where the blow landed. A fence's posts and a cross go at the ground,
 * where wood rots, and leave their stumps standing. The same thing struck at the same place always parts in the same way, so that what a
 * first blow started and the last one finished are the same boards. Pure geometry.
 */

import { createRng, hash2, type Rng } from '../../core/rng';
import type { BreakForm } from '../../data/breakables';
import type { KnockMatter } from '../physics/knocks';
import { boxOf, components, eachFace, face, points, sheet, shell, solid, type Box, type Plane, type Tris } from './cut';

/** One lot of a thing's triangles: the mesh they are drawn in (`of`), and what that is made of. */
export interface Part { of: number; mat: string; tris: Tris }

export interface Piece {
  parts: { of: number; tris: Tris }[]; // what is drawn of it, by the mesh each came from
  hulls: number[][]; // the corners of its solids (each a convex one), three floats each
  ring?: { axis: 0 | 1 | 2; mid: [number, number, number]; r: number; wide: number }; // a hoop: hollow, whatever its corners say
  matter: KnockMatter;
  stays?: boolean; // it does not fall: a stump, a mound
}

/** Where the blow landed and which way it went, in the thing's own frame. */
export interface Blow { at: [number, number, number]; dir: [number, number, number] }

export interface Shape { form: BreakForm; what: string; hx: number; hz: number; h: number; round: boolean }

const WOOD = /^(wood|trim|bark|polishedWood)/;
const IRON = /^(metal|iron)/;
const GLASS = /^glassware/;
const GONE = /^(liquid|foot|shadow)/;
const matterOf = (mat: string, form: BreakForm): KnockMatter => (WOOD.test(mat) ? 'wood' : GLASS.test(mat) ? 'glass' : IRON.test(mat) || form === 'cask' ? 'iron' : form === 'jar' || form === 'bottle' || mat === 'bone' ? 'pottery' : 'wood');

const BOARD = 0.022; // metres: a packing-case's boards
const STAVE = 0.028;
const EARTHEN = 0.018;
const TEAR = 0.05; // metres the torn ends stand ragged

const plane = (axis: 0 | 1 | 2, sign: 1 | -1, d: number, torn?: number): Plane => {
  const n: [number, number, number] = [0, 0, 0];
  n[axis] = sign;
  return { n, d, torn };
};
/** Between two values of a coordinate; infinite ends are left out. */
const between = (axis: 0 | 1 | 2, from: number, to: number, tornFrom?: number, tornTo?: number): Plane[] => [
  ...(Number.isFinite(from) ? [plane(axis, -1, -from, tornFrom)] : []),
  ...(Number.isFinite(to) ? [plane(axis, 1, to, tornTo)] : []),
];

const made = (part: Part, tris: Tris, form: BreakForm): Piece => ({ parts: [{ of: part.of, tris }], hulls: [points(tris)], matter: matterOf(part.mat, form) });
const join = (a: Piece, b: Piece): void => {
  a.parts.push(...b.parts);
  a.hulls.push(...b.hulls);
};
const middle = (p: Piece): [number, number, number] => {
  const m: [number, number, number] = [0, 0, 0];
  let n = 0;
  for (const h of p.hulls) for (let k = 0; k < h.length; k += 3) {
    for (let a = 0; a < 3; a++) m[a] += h[k + a];
    n++;
  }
  return m.map((v) => v / Math.max(1, n)) as [number, number, number];
};
const gap = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A beam or a board that is solid in the model: parted into planks where it is broad, torn across where it is long and the blow landed on it. */
function timber(part: Part, tris: Tris, { form }: Pick<Shape, 'form'>, blow: Blow, rng: Rng): Piece[] {
  const box = boxOf(tris);
  const order = ([0, 1, 2] as const).slice().sort((a, b) => box.size[b] - box.size[a]);
  const [long, broad] = order;
  const across = box.size[broad] > 0.34 ? Math.min(5, Math.round(box.size[broad] / 0.19)) : 1;
  const out: Piece[] = [];
  for (let i = 0; i < across; i++) {
    const wide = box.size[broad] / across;
    const [from, to] = [box.min[broad] + wide * i, box.min[broad] + wide * (i + 1)];
    const strip = across === 1 ? [] : between(broad, i ? from : -Infinity, i < across - 1 ? to : Infinity);
    const near = blow.at[broad] > from - 0.12 && blow.at[broad] < to + 0.12 && others(box, blow, long, broad) < 0.35;
    const at = blow.at[long] + (rng() - 0.5) * 0.16;
    const snaps = near && box.size[long] > 0.55 && at > box.min[long] + 0.14 && at < box.max[long] - 0.14;
    const torn = Math.min(TEAR + 0.12 * wide, 0.09);
    for (const half of snaps ? [between(long, -Infinity, at, undefined, torn), between(long, at, Infinity, torn)] : [[]]) {
      const t = solid(tris, [...strip, ...half]);
      if (t) out.push(made(part, t, form));
    }
  }
  return out;
}
/** How far the blow landed from a box along the one axis that is neither of two. */
function others(box: Box, blow: Blow, a: number, b: number): number {
  const c = 3 - a - b;
  return Math.max(0, box.min[c] - blow.at[c], blow.at[c] - box.max[c]);
}

/** What is hollow and square: its triangles by the face of the box they belong to, and each face into its boards. */
function boarded(part: Part, tris: Tris, s: Shape, blow: Blow, rng: Rng, thick: number): Piece[] {
  const box = boxOf(tris);
  const faces: Tris[] = [[], [], [], [], [], []];
  const outward: number[] = [0, 0, 0, 0, 0, 0];
  const lots: { side: number; from: number; out: number }[] = [];
  eachFace(tris, (from, mid, n, area) => {
    let [side, best] = [0, Infinity];
    for (let i = 0; i < 6; i++) {
      const axis = i >> 1;
      const away = i & 1 ? box.max[axis] - mid[axis] : mid[axis] - box.min[axis];
      const facing = (i & 1 ? 1 : -1) * n[axis];
      const score = away - 0.25 * Math.max(0, facing);
      if (score < best) [side, best] = [i, score];
    }
    const facing = (side & 1 ? 1 : -1) * n[side >> 1];
    if (facing > 0.3) outward[side] += area;
    lots.push({ side, from, out: facing });
  });
  for (const l of lots) if (l.out > -0.3 || !outward[l.side]) faces[l.side].push(...face(tris, l.from)); // (its own inner wall is made anew: `shell`)
  const out: Piece[] = [];
  faces.forEach((t, i) => {
    if (!t.length) return;
    const axis = (i >> 1) as 0 | 1 | 2;
    const at = boxOf(t);
    const [a, b] = ([0, 1, 2] as const).filter((q) => q !== axis);
    // The boards run the long way of a face; a side's lie level.
    const along = axis === 1 ? (box.size[a] >= box.size[b] ? a : b) : axis === 0 ? 2 : 0;
    const across = (3 - axis - along) as 0 | 1 | 2;
    const n = Math.max(1, Math.min(5, Math.round(at.size[across] / 0.21)));
    const into: [number, number, number] = [0, 0, 0];
    into[axis] = i & 1 ? -1 : 1;
    let nailed: Piece | null = null;
    for (let k = 0; k < n; k++) {
      const wide = at.size[across] / n;
      const wander = (j: number): number => at.min[across] + wide * j + (hash2(i * 9 + j, Math.round(s.h * 100), 3) - 0.5) * wide * 0.3;
      const strip = between(across, k ? wander(k) : -Infinity, k < n - 1 ? wander(k + 1) : Infinity);
      const struck = Math.max(0, at.min[axis] - blow.at[axis], blow.at[axis] - at.max[axis]) < 0.12 && blow.at[across] > at.min[across] + wide * (k - 0.35) && blow.at[across] < at.min[across] + wide * (k + 1.35);
      const where = blow.at[along] + (rng() - 0.5) * 0.14;
      const snaps = struck && at.size[along] > 0.4 && where > at.min[along] + 0.1 && where < at.max[along] - 0.1;
      const halves = snaps ? [between(along, -Infinity, where, undefined, TEAR), between(along, where, Infinity, TEAR)] : [[]];
      for (const half of halves) {
        const board = shell(t, [...strip, ...half], thick, into);
        if (!board) continue;
        const piece = made(part, board, s.form);
        if (nailed && !snaps && rng() < 0.3) { // (two boards that a batten still holds)
          join(nailed, piece);
          nailed = null;
          continue;
        }
        out.push(piece);
        nailed = snaps ? null : piece;
      }
    }
  });
  return out;
}

/** A round thing's skin: its staves about its axis, and the boards of its heads. */
function staved(part: Part, tris: Tris, axis: 0 | 1 | 2, s: Shape, blow: Blow, rng: Rng): Piece[] {
  const box = boxOf(tris);
  const [u, v] = ([0, 1, 2] as const).filter((q) => q !== axis);
  const mid = box.mid;
  const r = Math.max(box.size[u], box.size[v]) / 2;
  const [side, low, high]: Tris[] = [[], [], []];
  let outer = 0;
  const walls: { from: number; facing: number }[] = [];
  eachFace(tris, (from, m, n, area) => {
    const off = Math.hypot(m[u] - mid[u], m[v] - mid[v]);
    if (Math.abs(n[axis]) > 0.7 && off < r * 0.72) {
      (m[axis] < mid[axis] ? low : high).push(...face(tris, from));
      return;
    }
    const facing = off > 1e-6 ? (n[u] * (m[u] - mid[u]) + n[v] * (m[v] - mid[v])) / off : 0;
    if (facing > 0.2) outer += area;
    walls.push({ from, facing });
  });
  for (const w of walls) if (w.facing > -0.2 || !outer) side.push(...face(tris, w.from));
  const out: Piece[] = [];
  const n = r > 0.42 ? 14 : 12;
  const turn = hash2(Math.round(s.h * 100), Math.round(r * 100), 9) * 0.3;
  const struck = Math.atan2(blow.at[v] - mid[v], blow.at[u] - mid[u]);
  for (let k = 0; k < n; k++) {
    const [a0, a1] = [((k + turn) / n) * Math.PI * 2, ((k + 1 + turn) / n) * Math.PI * 2];
    const edge = (a: number, sign: number): Plane => {
      const p: [number, number, number] = [0, 0, 0];
      p[u] = -Math.sin(a) * sign;
      p[v] = Math.cos(a) * sign;
      return { n: p, d: p[u] * mid[u] + p[v] * mid[v] };
    };
    const cell = [edge(a1, 1), edge(a0, -1)];
    const am = (a0 + a1) / 2;
    const into: [number, number, number] = [0, 0, 0];
    into[u] = -Math.cos(am);
    into[v] = -Math.sin(am);
    const off = Math.abs(Math.atan2(Math.sin(am - struck), Math.cos(am - struck)));
    const at = blow.at[axis] + (rng() - 0.5) * 0.2;
    const snaps = off < (Math.PI / n) * 2.1 && at > box.min[axis] + 0.12 && at < box.max[axis] - 0.12;
    for (const half of snaps ? [between(axis, -Infinity, at, undefined, TEAR), between(axis, at, Infinity, TEAR)] : [[]]) {
      const stave = shell(side, [...cell, ...half], STAVE, into);
      if (stave) out.push(made(part, stave, s.form));
    }
  }
  for (const [head, sign] of [[low, 1], [high, -1]] as const) {
    if (!head.length) continue;
    const at = boxOf(head);
    const boards = 3;
    const into: [number, number, number] = [0, 0, 0];
    into[axis] = sign;
    for (let k = 0; k < boards; k++) {
      const wide = at.size[u] / boards;
      const board = shell(head, between(u, k ? at.min[u] + wide * k : -Infinity, k < boards - 1 ? at.min[u] + wide * (k + 1) : Infinity), 0.02, into);
      if (board) out.push(made(part, board, s.form));
    }
  }
  return out;
}

/** What shatters: each shard the part of the skin nearest its own seed, small about the blow and larger away from it. Without `thick` it is glass, as thin as it is drawn. */
function shattered(parts: readonly { part: Part; tris: Tris }[], s: Shape, blow: Blow, rng: Rng, count: number, thick?: number): Piece[] {
  const box = boxOf(parts.flatMap((p) => p.tris));
  const all: { p: [number, number, number]; w: number }[] = [];
  let total = 0;
  for (const { tris } of parts) eachFace(tris, (_, m, __, area) => {
    total += area;
    all.push({ p: [m[0], m[1], m[2]], w: total });
  });
  if (!all.length) return [];
  const on = (): [number, number, number] => {
    const x = rng() * total;
    return all.find((f) => f.w >= x)!.p;
  };
  const reach = Math.max(...box.size);
  const seeds: [number, number, number][] = [];
  for (let k = 0; k < count; k++) {
    // The farthest from the others of a few tries, a try near the blow counting for more.
    let [best, score] = [on(), -1];
    for (let j = 0; j < 7; j++) {
      const p = on().map((c, a) => c + (rng() - 0.5) * box.size[a] * 0.12) as [number, number, number];
      const apart = Math.min(reach, ...seeds.map((q) => gap(p, q)));
      const near = 1 / (0.35 + gap(p, blow.at) / reach);
      if (apart * Math.sqrt(near) > score) [best, score] = [p, apart * Math.sqrt(near)];
    }
    seeds.push(best);
  }
  const out: Piece[] = [];
  seeds.forEach((a, i) => {
    const about = seeds.flatMap((b, j) => (i === j || gap(a, b) < 1e-4 ? [] : [{ b, l: gap(a, b) }])).sort((p, q) => p.l - q.l); // (the nearest first: they take the most away)
    const cell = about.map(({ b, l }): Plane => {
      const u: [number, number, number] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
      return { n: u, d: u[0] * (a[0] + b[0]) / 2 + u[1] * (a[1] + b[1]) / 2 + u[2] * (a[2] + b[2]) / 2 };
    });
    let shard: Piece | null = null;
    for (const { part, tris } of parts) {
      const t = thick ? shell(tris, cell, thick) : sheet(tris, cell);
      if (!t?.length) continue;
      const p = made(part, t, s.form);
      if (shard) join(shard, p);
      else shard = p;
    }
    if (shard) out.push(shard);
  });
  return out;
}

/** Whether a component is the thing's own hollow body and not a board on it. */
const isBody = (b: Box, whole: Box): boolean => Math.min(...b.size) > 0.16 && b.size.filter((v, a) => v > whole.size[a] * 0.55).length >= 2;

/** A hoop's own shape, if a component is one: it goes round `axis`. */
function hoopOf(t: Tris, axis: 0 | 1 | 2, whole: Box): Piece['ring'] | undefined {
  const b = boxOf(t);
  const [u, v] = ([0, 1, 2] as const).filter((q) => q !== axis);
  if (b.size[u] < whole.size[u] * 0.6 || b.size[v] < whole.size[v] * 0.6 || b.size[axis] > whole.size[axis] * 0.4) return undefined;
  return { axis, mid: b.mid, r: (b.size[u] + b.size[v]) / 4, wide: b.size[axis] };
}

/** A hoop as the band it is: some are modelled as solid as a cheese, which nobody sees while the cask is in them. */
function band(t: Tris, { axis, mid }: NonNullable<Piece['ring']>): Tris {
  const [u, v] = ([0, 1, 2] as const).filter((q) => q !== axis);
  const outer: Tris = [];
  eachFace(t, (from, m, n) => {
    if (n[u] * (m[u] - mid[u]) + n[v] * (m[v] - mid[v]) > 0.3 * Math.hypot(m[u] - mid[u], m[v] - mid[v])) outer.push(...face(t, from));
  });
  const inward = (x: number, y: number, z: number): [number, number, number] => {
    const p = [x - mid[0], y - mid[1], z - mid[2]];
    const r = Math.hypot(p[u], p[v]) || 1;
    const d: [number, number, number] = [0, 0, 0];
    d[u] = -p[u] / r;
    d[v] = -p[v] / r;
    return d;
  };
  return shell(outer, [], 0.012, inward) ?? t;
}

/** What a model is that its form alone does not say: `posts`, the breadth of the posts at the corners of a bin; `racked`, casks in a frame. */
const MADE: Readonly<Record<string, { posts?: number; racked?: boolean }>> = { crate: { posts: 0.2 }, kf_barrels: { racked: true } };

const STUMP = [0.05, 0.15] as const; // metres over the ground a post is torn off at

/** The pieces of a thing struck at `blow`: `seed` its own. */
export function comeApart(parts: readonly Part[], s: Shape, blow: Blow, seed: number): Piece[] {
  const rng = createRng((seed * 4294967296) >>> 0);
  const own = parts.filter((p) => !GONE.test(p.mat));
  if (!own.length) return [];
  const whole = boxOf(own.flatMap((p) => p.tris));
  const comps = own.flatMap((part) => components(part.tris).map((tris) => ({ part, tris, box: boxOf(tris) })));
  if (s.form === 'jar') return shattered(own.map((part) => ({ part, tris: part.tris })), s, blow, rng, Math.round(13 + 6 * Math.min(1, s.h)), EARTHEN);
  if (s.form === 'bottle') {
    const glass = own.filter((p) => !WOOD.test(p.mat));
    return [...shattered(glass.map((part) => ({ part, tris: part.tris })), s, blow, rng, 9), ...own.filter((p) => WOOD.test(p.mat)).map((p) => made(p, p.tris, s.form))]; // (and its cork)
  }
  if (s.form === 'fence' || s.form === 'cross') return staked(comps, s, blow, rng);
  const out: Piece[] = [];
  const small: { part: Part; tris: Tris; box: Box }[] = [];
  const how = MADE[s.what];
  const axis = s.round || s.form !== 'cask' ? 1 : s.hx > s.hz ? 0 : 2; // (a cask that is not round to the eye from above lies on its side)
  for (const c of comps) {
    const wood = WOOD.test(c.part.mat);
    const ring = s.form === 'cask' && !how?.racked && !wood ? hoopOf(c.tris, axis, whole) : undefined;
    if (ring) out.push({ ...made(c.part, band(c.tris, ring), s.form), ring });
    else if (s.form === 'cask' && !how?.racked && wood && isBody(c.box, whole)) out.push(...staved(c.part, c.tris, axis, s, blow, rng));
    else if (wood && isBody(c.box, whole) && s.form !== 'table' && s.form !== 'bench') {
      if (how?.posts) out.push(...framed(c.part, c.tris, s, blow, rng, how.posts));
      else if (how?.racked) out.push(...(c.box.size[0] > whole.size[0] * 0.55 ? racked : timber)(c.part, c.tris, s, blow, rng));
      else if (s.form === 'shelf') out.push(...shelved(c.part, c.tris, s, blow, rng));
      else if (s.form === 'coffin') out.push(...cased(c.part, c.tris, s, blow, rng));
      else out.push(...boarded(c.part, c.tris, s, blow, rng, s.form === 'trunk' ? 0.016 : BOARD));
    }
    else small.push(c);
  }
  const boards = out.filter((p) => !p.ring);
  for (const c of small) {
    if (c.part.mat === 'bone') { // (a jug, a basin on a washstand)
      out.push(...shattered([c], s, { at: [c.box.mid[0], c.box.min[1], c.box.mid[2]], dir: [0, -1, 0] }, rng, 6, 0.01));
      continue;
    }
    if (!WOOD.test(c.part.mat)) { // (iron, or the cast ends of a bench: they fall as they are)
      out.push({ ...made(c.part, c.tris, s.form), matter: 'iron' });
      continue;
    }
    if (s.form === 'coffin' && Math.min(...c.box.size) > 0.1) { // (what lies in it)
      out.push(made(c.part, c.tris, s.form));
      continue;
    }
    const long = Math.max(...c.box.size);
    const lone = !boards.length || long > 0.9 || (long > 0.45 && (Math.min(...c.box.size) > 0.075 || rng() < 0.35));
    if (lone) out.push(...timber(c.part, c.tris, s, blow, rng));
    else { // a batten: it stays on the board it was nailed to
      const mate = boards.reduce((a, b) => (gap(middle(b), c.box.mid) < gap(middle(a), c.box.mid) ? b : a));
      join(mate, made(c.part, c.tris, s.form));
    }
  }
  return out;
}

/** What a face of a coffin lies in: its own way out, how far off, and how thick the wall is that it is the skin of. */
interface Wall { n: [number, number, number]; d: number; area: number; thick: number }

/** The upright walls of a box of any plan: its outward faces, those that look nearly the same way together. */
function wallsOf(tris: Tris, mid: readonly number[]): Wall[] {
  const outward: Wall[] = [];
  const inner: { n: readonly number[]; m: readonly number[]; area: number }[] = [];
  eachFace(tris, (_, m, n, area) => {
    if (Math.abs(n[1]) > 0.5) return;
    if (n[0] * (m[0] - mid[0]) + n[2] * (m[2] - mid[2]) < 0) {
      inner.push({ n, m, area });
      return;
    }
    const mate = outward.find((w) => (w.n[0] * n[0] + w.n[2] * n[2]) / Math.hypot(...w.n) > 0.96 && Math.abs(w.d / w.area - (n[0] * m[0] + n[2] * m[2])) < 0.1);
    if (mate) {
      for (const a of [0, 2] as const) mate.n[a] += n[a] * area;
      mate.d += (n[0] * m[0] + n[2] * m[2]) * area;
      mate.area += area;
    } else outward.push({ n: [n[0] * area, 0, n[2] * area], d: (n[0] * m[0] + n[2] * m[2]) * area, area, thick: 0 });
  });
  const most = Math.max(0, ...outward.map((w) => w.area));
  const walls = outward.filter((w) => w.area > most * 0.2); // (a bevel goes with the wall next to it)
  for (const w of walls) {
    const l = Math.hypot(w.n[0], w.n[2]);
    w.n = [w.n[0] / l, 0, w.n[2] / l];
    w.d /= w.area;
    let [sum, area] = [0, 0];
    for (const i of inner) {
      const in_ = w.d - (w.n[0] * i.m[0] + w.n[2] * i.m[2]);
      if (w.n[0] * i.n[0] + w.n[2] * i.n[2] > -0.9 || in_ < 0.005 || in_ > 0.35) continue;
      sum += in_ * i.area;
      area += i.area;
    }
    w.thick = area ? sum / area : BOARD;
  }
  return walls;
}

/** A coffin: each of its walls as thick as it is modelled, mitred to the next and in two boards, its floor, and its lid if that is of a piece with it. */
function cased(part: Part, tris: Tris, s: Shape, blow: Blow, rng: Rng): Piece[] {
  const b = boxOf(tris);
  const walls = wallsOf(tris, b.mid);
  const out: Piece[] = [];
  walls.forEach((w, i) => {
    const cell: Plane[] = [{ n: [-w.n[0], 0, -w.n[2]], d: -(w.d - w.thick - 0.004) }];
    walls.forEach((o, j) => {
      if (i === j) return;
      const n = [o.n[0] - w.n[0], o.n[2] - w.n[2]];
      const l = Math.hypot(n[0], n[1]);
      if (l > 1e-3) cell.push({ n: [n[0] / l, 0, n[1] / l], d: (o.d - w.d) / l }); // (nearer to its own face than to any other's)
    });
    const rows = b.size[1] > 0.3 ? 2 : 1;
    const seam = b.min[1] + b.size[1] * (0.5 + (rng() - 0.5) * 0.12);
    for (let k = 0; k < rows; k++) {
      const board = solid(tris, [...cell, ...(rows === 1 ? [] : k ? between(1, seam, Infinity) : between(1, -Infinity, seam))]);
      if (board) out.push(...split(part, board, s, blow, rng));
    }
  });
  // Its floor and its lid lie across it: boards as long as it is.
  const [floor, lid]: Tris[] = [[], []];
  let top = 0;
  eachFace(tris, (from, m, n, area) => {
    if (n[1] < 0.7) return;
    const high = m[1] > b.min[1] + b.size[1] * 0.8;
    if (high) top += area;
    (high ? lid : floor).push(...face(tris, from));
  });
  if (top < b.size[0] * b.size[2] * 0.4) lid.length = 0; // (only the edge of its walls)
  for (const [t, n] of [[floor, 3], [lid, 3]] as const) {
    if (!t.length) continue;
    const at = boxOf(t);
    for (let k = 0; k < n; k++) {
      const wide = at.size[0] / n;
      const board = shell(t, between(0, k ? at.min[0] + wide * k : -Infinity, k < n - 1 ? at.min[0] + wide * (k + 1) : Infinity), 0.03, [0, -1, 0]);
      if (board) out.push(made(part, board, s.form));
    }
  }
  return out;
}

/** A board torn across where the blow landed on it, or whole. */
function split(part: Part, board: Tris, s: Shape, blow: Blow, rng: Rng): Piece[] {
  const b = boxOf(board);
  const long = b.size[0] > b.size[2] ? 0 : 2;
  const at = blow.at[long] + (rng() - 0.5) * 0.14;
  const met = [0, 1, 2].every((a) => blow.at[a] > b.min[a] - 0.14 && blow.at[a] < b.max[a] + 0.14);
  if (!met || b.size[long] < 0.5 || at < b.min[long] + 0.12 || at > b.max[long] - 0.12) return [made(part, board, s.form)];
  return [between(long, -Infinity, at, undefined, TEAR), between(long, at, Infinity, TEAR)].flatMap((half) => {
    const t = solid(board, half);
    return t ? [made(part, t, s.form)] : [];
  });
}

/** A bin of boards on corner posts: the posts, and the boards of its sides between them. */
function framed(part: Part, tris: Tris, s: Shape, blow: Blow, rng: Rng, posts: number): Piece[] {
  const b = boxOf(tris);
  const out: Piece[] = [];
  const [x0, x1, z0, z1] = [b.min[0] + posts, b.max[0] - posts, b.min[2] + posts, b.max[2] - posts];
  const ends = (axis: 0 | 2, from: number, to: number): [Plane[], number][] => [[between(axis, -Infinity, from), 1], [between(axis, to, Infinity), -1]];
  for (const [x, inX] of ends(0, x0, x1)) for (const [z, inZ] of ends(2, z0, z1)) {
    const post = shell(tris, [...x, ...z], posts * 0.7, [inX * Math.SQRT1_2, 0, inZ * Math.SQRT1_2]);
    if (post) out.push(made(part, post, s.form));
  }
  const rest = [...sheet(tris, between(0, x0, x1)), ...ends(0, x0, x1).flatMap(([x]) => sheet(tris, [...x, ...between(2, z0, z1)]))];
  out.push(...boarded(part, rest, s, blow, rng, BOARD));
  return out;
}

/** Casks lying two by two in a frame, all of one skin: each parted by itself. */
function racked(part: Part, tris: Tris, s: Shape, blow: Blow, rng: Rng): Piece[] {
  const b = boxOf(tris);
  return [[-Infinity, b.mid[0]], [b.mid[0], Infinity]].flatMap(([x0, x1]) => [[-Infinity, b.mid[1]], [b.mid[1], Infinity]].flatMap(([y0, y1]) => {
    const one = sheet(tris, [...between(0, x0, x1), ...between(1, y0, y1)]);
    return one.length ? staved(part, one, 2, s, blow, rng) : [];
  }));
}

/** A case of shelves in one: its two sides, its back, and each shelf. */
function shelved(part: Part, tris: Tris, s: Shape, blow: Blow, rng: Rng): Piece[] {
  const b = boxOf(tris);
  const levels: number[] = [];
  const up = new Map<number, number>();
  eachFace(tris, (_, m, n, area) => {
    if (n[1] > 0.9) up.set(Math.round(m[1] * 50), (up.get(Math.round(m[1] * 50)) ?? 0) + area);
  });
  for (const [y, area] of [...up].sort((p, q) => p[0] - q[0])) if (area > b.size[0] * b.size[2] * 0.3 && y / 50 - (levels.at(-1) ?? -1) > 0.12) levels.push(y / 50);
  const [side, back] = [0.07, 0.05];
  const out: Piece[] = [];
  const lay = (t: Tris | null): void => {
    if (t) out.push(...timber(part, t, s, blow, rng));
  };
  lay(solid(tris, between(0, -Infinity, b.min[0] + side)));
  lay(solid(tris, between(0, b.max[0] - side, Infinity)));
  const middle = solid(tris, between(0, b.min[0] + side, b.max[0] - side));
  if (!middle) return out;
  lay(solid(middle, between(2, -Infinity, b.min[2] + back)));
  const front = solid(middle, between(2, b.min[2] + back, Infinity));
  if (front) for (let k = 0; k < levels.length; k++) lay(solid(front, between(1, k ? levels[k - 1] + 0.03 : -Infinity, k < levels.length - 1 ? levels[k] + 0.03 : Infinity)));
  return out;
}

/** What is driven into the ground: whatever goes down to it is torn off a hand over it, and its stump stays. A cross's mound of stones stays whole. */
function staked(comps: readonly { part: Part; tris: Tris; box: Box }[], s: Shape, blow: Blow, rng: Rng): Piece[] {
  const out: Piece[] = [];
  const mound = comps.filter((c) => !WOOD.test(c.part.mat));
  const from = Math.max(0, ...mound.map((c) => c.box.max[1] * 0.8));
  for (const c of mound) out.push({ ...made(c.part, c.tris, s.form), stays: true });
  for (const c of comps) {
    if (!WOOD.test(c.part.mat)) continue;
    const upright = c.box.size[1] > Math.max(c.box.size[0], c.box.size[2]);
    const at = from + STUMP[0] + rng() * (STUMP[1] - STUMP[0]);
    if (!upright || c.box.min[1] > (s.form === 'fence' ? -0.18 : at - 0.04) || // (a paling was nailed on, and only reaches the ground)
       c.box.max[1] < at + 0.2) {
      out.push(...timber(c.part, c.tris, s, blow, rng));
      continue;
    }
    const torn = Math.min(0.05, STUMP[0]);
    const stump = solid(c.tris, between(1, -Infinity, at, undefined, torn));
    if (stump) out.push({ ...made(c.part, stump, s.form), stays: true });
    const rest = solid(c.tris, between(1, at, Infinity, torn));
    if (rest) out.push(...timber(c.part, rest, s, blow, rng));
  }
  return out;
}
