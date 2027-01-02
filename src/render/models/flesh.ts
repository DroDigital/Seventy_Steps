/**
 * A creature's mesh as something that can be cut (docs/IMPACT.md §7): its vertices with all they carry, named as the shaders have them
 * (modelBatch.ts), and its faces, skin first and raw ones after. A plane goes through it in the rest pose; of all the rings in which it meets the mesh only
 * the limb's own are cut, and whatever hangs together past them comes off. Each half keeps every vertex of the whole and adds those the cut
 * made, so that a cut costs two copies and a walk over the faces; a half is itself such a mesh and may be cut again. Pure: no Three.js.
 */

import type { V } from '../physics/turns';
import type { CreatureModel } from './modelFormat';
import { vertsOf, type Carried, type Numbers } from './modelVerts';

export interface Flesh {
  readonly verts: number;
  readonly carried: Readonly<Record<string, Carried>>; // (modelVerts.ts)
  readonly index: Uint16Array | Uint32Array;
  readonly raw: number; // from here on in `index` its faces are raw
  readonly weld: Int32Array; // by vertex: the first that stands at the same place (a seam of the page doubles them)
  readonly strong: Uint8Array; // by vertex: the bone that carries most of it
  readonly cut: Uint8Array; // by vertex: which of the cuts it has seen left it raw, counted from one; 0 for skin
  readonly stages: number[]; // by cut: how far its blood has come up on the page now (fleshPage.ts `redden`)
}

/** A vertex made on the edge from `i`, which stays, to `j`, which comes off, `t` of the way. */
export interface Made { i: number; j: number; t: number }
/** The bones that carry something (four), and how much of it each. */
export type Four = readonly [bones: readonly number[], weights: readonly number[]];
/** One of a raw face that stands on no edge of the skin: where, and what carries it. */
export interface Fresh { p: V; by: Four }
/** What a raw face's vertex has of its own, whatever it stands on: its place on the page of raw flesh, the way it faces, and how much light comes to it. */
export interface Laid { uv: readonly [number, number]; n: V; ao: number }

/** The bone that carries most of each vertex. */
function strongest(bones: ArrayLike<number>, weights: ArrayLike<number>, verts: number): Uint8Array {
  const out = new Uint8Array(verts);
  for (let v = 0; v < verts; v++) {
    let most = 0;
    for (let k = 1; k < 4; k++) if (weights[v * 4 + k] > weights[v * 4 + most]) most = k;
    out[v] = bones[v * 4 + most];
  }
  return out;
}

/** Each vertex's twin: the first that stands at the same place. */
function twins(pos: Float32Array, verts: number, box: readonly number[]): Int32Array {
  const out = new Int32Array(verts);
  const first = new Map<number, number>();
  const [x0, y0, z0, x1, y1, z1] = box;
  const step = (v: number, lo: number, hi: number): number => Math.round(((v - lo) / (hi - lo || 1)) * 65535);
  for (let v = 0; v < verts; v++) {
    const key = step(pos[v * 3], x0, x1) + 65536 * (step(pos[v * 3 + 1], y0, y1) + 65536 * step(pos[v * 3 + 2], z0, z1));
    const at = first.get(key);
    if (at === undefined) first.set(key, v);
    out[v] = at ?? v;
  }
  return out;
}

const wholes = new WeakMap<CreatureModel, Flesh>();
/** The model's own mesh at its finest, whole. */
export function fleshOf(model: CreatureModel): Flesh {
  const known = wholes.get(model);
  if (known) return known;
  const lod = model.lods[0];
  const flesh: Flesh = {
    verts: lod.verts, carried: vertsOf(model, 0), index: lod.index, raw: lod.index.length,
    weld: twins(lod.pos, lod.verts, model.box), strong: strongest(lod.bones, lod.weights, lod.verts), cut: new Uint8Array(lod.verts), stages: [],
  };
  wholes.set(model, flesh);
  return flesh;
}

/** Where the point `t` of the way from `i` to `j` is. */
export function placeOf(flesh: Flesh, { i, j, t }: Made): V {
  const p = flesh.carried.position.data;
  return [p[i * 3] + (p[j * 3] - p[i * 3]) * t, p[i * 3 + 1] + (p[j * 3 + 1] - p[i * 3 + 1]) * t, p[i * 3 + 2] + (p[j * 3 + 2] - p[i * 3 + 2]) * t];
}

/** Which way the skin faces there (unit). */
export function facingOf(flesh: Flesh, { i, j, t }: Made): V {
  const n = flesh.carried.normal.data;
  const at = (k: number): number => n[i * 4 + k] + (n[j * 4 + k] - n[i * 4 + k]) * t;
  const [x, y, z] = [at(0), at(1), at(2)];
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

/** The four bones that carry most, and their shares, which make one. */
export function fourOf(share: ReadonlyMap<number, number>): Four {
  const best = [...share].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const all = best.reduce((s, [, w]) => s + w, 0) || 1;
  while (best.length < 4) best.push([best[0]?.[0] ?? 0, 0]);
  return [best.map(([b]) => b), best.map(([, w]) => w / all)];
}

/** Which bones carry the point `t` of the way from `i` to `j`, and how much of it each. */
export function carriersOf(flesh: Flesh, { i, j, t }: Made): Four {
  const [bones, weights] = [flesh.carried.aSkinIndex.data, flesh.carried.aSkinWeight.data];
  const share = new Map<number, number>();
  for (const [v, s] of [[i, 1 - t], [j, t]] as const) for (let k = 0; k < 4; k++) {
    const w = weights[v * 4 + k] * s;
    if (w > 0) share.set(bones[v * 4 + k], (share.get(bones[v * 4 + k]) ?? 0) + w);
  }
  return fourOf(share);
}

/** Every raw face is of this part, which no creature has: no wound is laid on it (shaders/skin.ts). */
export const RAW_PART = 63;

/** A half as it is put together: the whole's own vertices, those the cut made after them, and its faces. */
export class HalfFlesh {
  private readonly made: { from: Made | Fresh; laid: Laid | null }[] = [];
  private readonly known = new Map<number, number>();
  readonly skin: number[] = [];
  readonly raw: number[] = [];

  /** `off`: whether it is the half that comes off; `back`: how far the skin draws back from the cut, metres, by the place where it was cut. */
  constructor(readonly whole: Flesh, readonly off: boolean, private readonly back: (p: V) => number) {}

  /** Where on its edge the skin of this half ends, which the blade met at `m`. */
  rim(m: Made): Made {
    const by = this.back(placeOf(this.whole, m));
    const p = this.whole.carried.position.data;
    const share = by / (Math.hypot(p[m.i * 3] - p[m.j * 3], p[m.i * 3 + 1] - p[m.j * 3 + 1], p[m.i * 3 + 2] - p[m.j * 3 + 2]) || 1);
    return { ...m, t: this.off ? 1 - Math.max((1 - m.t) * 0.12, 1 - m.t - share) : Math.max(m.t * 0.12, m.t - share) };
  }

  /** The skin's last vertex on the edge (i, j), which the blade met `t` of the way; the same edge gives the same one. */
  between(i: number, j: number, t: number): number {
    const key = i * this.whole.verts + j;
    let n = this.known.get(key);
    if (n === undefined) this.known.set(key, (n = this.push(this.rim({ i, j, t }), null)));
    return n;
  }

  /** A raw face's vertex, on an edge of the skin or on its own. */
  lay(from: Made | Fresh, laid: Laid): number {
    return this.push(from, laid);
  }

  private push(from: Made | Fresh, laid: Laid | null): number {
    return this.whole.verts + this.made.push({ from, laid }) - 1;
  }

  build(): Flesh {
    const { whole, made } = this;
    const n = whole.verts + made.length;
    const carried: Record<string, Carried> = {};
    for (const [name, c] of Object.entries(whole.carried)) {
      const data = new (c.data.constructor as new (n: number) => Numbers)(n * c.size);
      data.set(c.data);
      carried[name] = { ...c, data };
    }
    const [weld, strong, cut] = [new Int32Array(n), new Uint8Array(n), new Uint8Array(n)];
    weld.set(whole.weld);
    strong.set(whole.strong);
    cut.set(whole.cut);
    const first = new Map<number, number>();
    const carry = (v: number, [bones, weights]: Four): void => {
      let left = 255;
      for (let c = 3; c >= 0; c--) {
        const w = c ? Math.round(weights[c] * 255) : left;
        carried.aSkinIndex.data[v * 4 + c] = bones[c];
        carried.aSkinWeight.data[v * 4 + c] = w;
        left -= w;
      }
      strong[v] = bones[0];
    };
    made.forEach(({ from, laid }, k) => {
      const v = whole.verts + k;
      if ('p' in from) {
        carried.position.data.set(from.p, v * 3);
        carry(v, from.by);
        weld[v] = v;
      } else {
        const { i, j, t } = from;
        for (const name in carried) {
          const { data, size, near } = carried[name];
          const o = (near && t > 0.5 ? j : i) * size;
          for (let c = 0; c < size; c++) data[v * size + c] = near ? data[o + c] : data[o + c] + (data[j * size + c] - data[o + c]) * t; // (a whole number is cut down to one: a 255th at the most)
        }
        carry(v, carriersOf(whole, from));
        const key = whole.weld[i] * whole.verts + whole.weld[j];
        const at = first.get(key);
        if (at === undefined) first.set(key, v);
        weld[v] = at ?? v;
        cut[v] = whole.cut[i] === whole.cut[j] ? whole.cut[i] : 0;
      }
      if (!laid) return;
      cut[v] = whole.stages.length + 1;
      carried.aPart.data[v] = RAW_PART;
      carried.normal.data.set(laid.n.map((x) => Math.round(x * 127)), v * 4);
      carried.uv.data.set(laid.uv.map((x) => Math.round(x * 65535)), v * 2);
      carried.color.data.fill(Math.round(laid.ao * 255), v * 3, v * 3 + 3);
    });
    const corners = this.skin.length + this.raw.length;
    const index = n < 65536 ? new Uint16Array(corners) : new Uint32Array(corners);
    index.set(this.skin);
    index.set(this.raw, this.skin.length);
    return { verts: n, carried, index, raw: this.skin.length, weld, strong, cut, stages: [...whole.stages, 0] };
  }
}

/** A ring in which a cut meets the mesh: points on its edges, each once, turned about its own normal as a right hand has it. */
export interface Ring {
  points: Made[];
  area: number; // square metres, as it is seen along its normal
  closed: boolean;
  middle: V; // of its points, each by the length of ring it stands for
  out: V; // its normal, from what stays to what comes off (unit)
}

/** What a cut does to a mesh: how far past it each vertex is held to lie (above zero: it comes off), and the rings it opens, the limb's own first. */
export interface Parting { far: Float32Array; rings: Ring[]; flat: boolean }

const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Two ways square to `n` and to each other, turned about it as a right hand has it, the first as near the world's up as can be. */
export function planeOf(n: V): [V, V] {
  const up: V = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1];
  const k = dot(up, n);
  const l = Math.hypot(up[0] - n[0] * k, up[1] - n[1] * k, up[2] - n[2] * k);
  const e: V = [(up[0] - n[0] * k) / l, (up[1] - n[1] * k) / l, (up[2] - n[2] * k) / l];
  return [e, cross(n, e)];
}

export const PART = {
  eps: 0.0005, // metres past the plane at which a vertex is held to lie at the least
  beside: 1.35, // a ring no further from the middle of the limb's own than so many times that one's reach is cut with it: a sleeve, a bracelet, a fin
  fades: 0.12, // metres in which a limb's hold on the skin fades out into the body it grows from, for a man's height: what its bones carry is told off there by a distance as the plane's is
  sliver: 0.35, // what is no broader than this share of the limb is not the limb
} as const;

/**
 * Where in the index the triangles begin that come within `reach` of the line through `along`. A limb is tried at a dozen places, and a ring that runs further from it than that is none of its own (`flatParting`):
 * it is enough to follow the field over these, for one that leaves them has a point past `reach` in the last of them.
 */
export function trianglesBy(flesh: Flesh, along: readonly V[], reach: number): Uint32Array {
  const { index } = flesh;
  const pos = flesh.carried.position.data;
  const out = new Uint32Array(index.length / 3);
  let count = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const x = (pos[a] + pos[b] + pos[c]) / 3;
    const y = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3;
    const z = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
    const wide = Math.sqrt(Math.max(apart(pos, a, x, y, z), apart(pos, b, x, y, z), apart(pos, c, x, y, z)));
    for (let k = 1; k < along.length; k++) {
      if (offLine(along[k - 1], along[k], x, y, z) > (reach + wide) ** 2) continue;
      out[count++] = t;
      break;
    }
  }
  return out.slice(0, count);
}
/** How far a vertex is from a point, squared. */
const apart = (pos: Numbers, at: number, x: number, y: number, z: number): number => (pos[at] - x) ** 2 + (pos[at + 1] - y) ** 2 + (pos[at + 2] - z) ** 2;
/** How far a point is from the line between `a` and `b`, squared. */
function offLine(a: V, b: V, x: number, y: number, z: number): number {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const share = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1);
  const k = Math.min(1, Math.max(0, share));
  return (x - a[0] - dx * k) ** 2 + (y - a[1] - dy * k) ** 2 + (z - a[2] - dz * k) ** 2;
}

/** Every ring in which the field `d` changes its side over the mesh, the widest first; over the triangles that begin at `near` alone, where they are told. */
function ringsOf(flesh: Flesh, d: Float32Array, near?: Uint32Array): Ring[] {
  const { index, weld, verts } = flesh;
  const known = new Map<number, number>();
  const made: Made[] = [];
  const links: number[][] = [];
  const pointAt = (i: number, j: number): number => {
    const key = weld[i] * verts + weld[j];
    let n = known.get(key);
    if (n === undefined) {
      n = made.push({ i, j, t: d[i] / (d[i] - d[j]) }) - 1;
      links.push([]);
      known.set(key, n);
    }
    return n;
  };
  const all = near ? near.length : index.length / 3;
  for (let s = 0; s < all; s++) { // (nothing is made for a triangle that the field does not cross: they are most of them)
    const t = near ? near[s] : s * 3;
    const a = index[t];
    const b = index[t + 1];
    const c = index[t + 2];
    const pa = d[a] > 0;
    const pb = d[b] > 0;
    const pc = d[c] > 0;
    if (pa === pb && pb === pc) continue;
    const [o, q, r] = pb === pc ? [a, b, c] : pa === pc ? [b, c, a] : [c, a, b]; // (the one that is alone on its side)
    const [m, n] = d[o] > 0 ? [pointAt(q, o), pointAt(r, o)] : [pointAt(o, q), pointAt(o, r)];
    if (m === n || links[m].includes(n)) continue;
    links[m].push(n);
    links[n].push(m);
  }
  const used = new Uint8Array(made.length);
  const walk = (from: number): number[] => {
    const way: number[] = [];
    for (let k: number | undefined = from; (k = links[k].find((n) => !used[n])) !== undefined; way.push(k)) used[k] = 1;
    return way;
  };
  const rings: Ring[] = [];
  for (let s = 0; s < made.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const there = walk(s);
    const way = [...walk(s).reverse(), s, ...there]; // (an open one is walked both ways)
    if (way.length < 3) continue;
    const at = way.map((n) => placeOf(flesh, made[n]));
    const [sum, middle, past]: [V, V, V] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    let long = 0;
    at.forEach((p, k) => {
      const q = at[(k + 1) % at.length];
      const turn = cross(p, q);
      const w = Math.hypot(...sub(q, p));
      const { i, j } = made[way[k]];
      long += w;
      for (let c = 0; c < 3; c++) {
        sum[c] += turn[c] / 2;
        middle[c] += (w * (p[c] + q[c])) / 2;
        past[c] += flesh.carried.position.data[j * 3 + c] - flesh.carried.position.data[i * 3 + c];
      }
    });
    const area = Math.hypot(...sum);
    if (area < 1e-9) continue;
    const back = dot(sum, past) < 0; // (which way round it was walked is chance: what comes off lies along its normal)
    if (back) way.reverse();
    rings.push({
      points: way.map((n) => made[n]), area, closed: links[way[0]].includes(way[way.length - 1]),
      middle: [middle[0] / long, middle[1] / long, middle[2] / long], out: sum.map((x) => (back ? -x : x) / area) as V,
    });
  }
  return rings.sort((a, b) => b.area - a.area);
}

/** Whether the ring goes round the point `at` of the plane square to `out`. */
function about(flesh: Flesh, ring: Ring, at: V, out: V): boolean {
  const [ex, ey] = planeOf(out);
  let round = false;
  const flat = ring.points.map((m) => {
    const r = sub(placeOf(flesh, m), at);
    return [dot(r, ex), dot(r, ey)];
  });
  flat.forEach(([x, y], k) => {
    const [u, v] = flat[(k + flat.length - 1) % flat.length];
    if (y > 0 !== v > 0 && 0 < ((u - x) * (0 - y)) / (v - y) + x) round = !round;
  });
  return round;
}

const reachOf = (flesh: Flesh, ring: Ring, from: V): number => ring.points.reduce((s, m) => Math.max(s, Math.hypot(...sub(placeOf(flesh, m), from))), 0);

/** The limb a cut goes through: which bones are of it (the one that is cut, and all that hang from it), which of those are past the cut whole, half its breadth, how far from the cut its ring may reach, how large the body is (1: a man), and the triangles about the places it is tried at (`trianglesBy`). */
export interface Limb { of(bone: number): boolean; past(bone: number): boolean; r: number; reach: number; size: number; near?: Uint32Array }

/** The limb's own of these rings: the widest that goes round the point `at` of its axis, or that has it hard by; a sliver of something beside it is none. */
function ownOf(flesh: Flesh, rings: readonly Ring[], at: V, out: V, limb: Limb): Ring | undefined {
  const least = Math.PI * (PART.sliver * limb.r) ** 2;
  return rings.find((r) => r.area > least && about(flesh, r, at, out)) ?? rings.find((r) => r.area > least && Math.hypot(...sub(r.middle, at)) < limb.r);
}

/** How far past the plane each vertex lies; of the triangles that begin at `near` alone, where they are told. */
function depths(flesh: Flesh, at: V, out: V, near?: Uint32Array, far: Float32Array = new Float32Array(flesh.verts)): Float32Array {
  const { index } = flesh;
  const pos = flesh.carried.position.data;
  const { eps } = PART;
  const [x, y, z] = at;
  const [nx, ny, nz] = out;
  const lies = (v: number): number => (pos[v * 3] - x) * nx + (pos[v * 3 + 1] - y) * ny + (pos[v * 3 + 2] - z) * nz || eps;
  if (near) for (let s = 0; s < near.length; s++) for (let k = near[s]; k < near[s] + 3; k++) far[index[k]] = lies(index[k]);
  else for (let v = 0; v < far.length; v++) far[v] = lies(v);
  return far;
}

/** What hangs together of a mesh, across every edge that `parted` does not take. */
function clumps(flesh: Flesh, parted: (a: number, b: number) => boolean): (v: number) => number {
  const { verts, index, weld } = flesh;
  const up = weld.slice();
  const root = (v: number): number => {
    while (up[v] !== v) v = up[v] = up[up[v]];
    return v;
  };
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = index[t + k];
    const b = index[k === 2 ? t : t + k + 1];
    if (!parted(a, b)) up[root(a)] = root(b);
  }
  for (let v = 0; v < verts; v++) up[v] = root(v);
  return (v) => up[v];
}

/** How the plane (at, out) parts the limb it goes through at `at`, where the ring it opens there is the limb's alone: flat from one side to the other. Null where it runs on into the body, or the limb has grown to something else past it. */
export function flatParting(flesh: Flesh, at: V, out: V, limb: Limb): Parting | null {
  const { verts, weld, strong } = flesh;
  const far = depths(flesh, at, out, limb.near);
  const near = ringsOf(flesh, far, limb.near).filter((r) => reachOf(flesh, r, at) < limb.reach);
  const main = ownOf(flesh, near, at, out, limb);
  if (!main) return null;
  if (limb.near) depths(flesh, at, out, undefined, far);
  const wide = reachOf(flesh, main, main.middle) * PART.beside;
  const rings = [main, ...near.filter((r) => r !== main && reachOf(flesh, r, main.middle) < wide)];
  const cut = new Set<number>();
  for (const r of rings) for (const m of r.points) cut.add(weld[m.i] * verts + weld[m.j]);
  const root = clumps(flesh, (a, b) => far[a] > 0 !== far[b] > 0 && cut.has(far[a] > 0 ? weld[b] * verts + weld[a] : weld[a] * verts + weld[b]));
  const side = new Int8Array(verts); // by clump: 1 comes off, -1 stays
  for (const r of rings) for (const m of r.points) {
    const [i, j] = [root(m.i), root(m.j)];
    if (side[i] === 1 || side[j] === -1 || i === j) return null;
    [side[i], side[j]] = [-1, 1];
  }
  for (let v = 0; v < verts; v++) {
    const r = root(v);
    if (!side[r]) side[r] = limb.past(strong[r]) ? 1 : -1; // (what hangs from neither: a claw, a buckle)
    far[v] = side[r] > 0 ? Math.max(far[v], PART.eps) : Math.min(far[v], -PART.eps);
  }
  return { far, rings, flat: true };
}

/** The same where that cannot be (a shoulder, a hip, a hand grown to a thigh): what the limb's own bones carry past the plane is told off from the rest by how much of it they carry. */
export function boneParting(flesh: Flesh, at: V, out: V, limb: Limb): Parting | null {
  const { verts } = flesh;
  const far = depths(flesh, at, out);
  const { data: bones } = flesh.carried.aSkinIndex;
  const { data: weights } = flesh.carried.aSkinWeight;
  const own = Array.from({ length: 256 }, (_, b) => limb.of(b));
  for (let v = 0; v < verts; v++) {
    let share = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) if (own[bones[k]]) share += weights[k];
    far[v] = Math.min(far[v], (share / 255 - 0.5) * PART.fades * limb.size) || -PART.eps;
  }
  const rings = ringsOf(flesh, far);
  const main = ownOf(flesh, rings, at, out, limb);
  return main ? { far, rings: [main, ...rings.filter((r) => r !== main)], flat: false } : null;
}

/** Parts `flesh` by it: what stays and what comes off, each still open where the blade went, its skin drawn `back` from there. (A parting that was reckoned before another cut of the same blow was made: what that one added stays.) */
export function part(flesh: Flesh, parting: Parting, back: (p: V) => number = () => 0): [stays: HalfFlesh, off: HalfFlesh] {
  const halves: [HalfFlesh, HalfFlesh] = [new HalfFlesh(flesh, false, back), new HalfFlesh(flesh, true, back)];
  let { far } = parting;
  if (far.length < flesh.verts) {
    far = new Float32Array(flesh.verts).fill(-PART.eps);
    far.set(parting.far);
  }
  const { index, raw } = flesh;
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t];
    const b = index[t + 1];
    const c = index[t + 2];
    const pa = far[a] > 0;
    const pb = far[b] > 0;
    const pc = far[c] > 0;
    if (pa === pb && pb === pc) {
      const h = halves[pa ? 1 : 0];
      (t < raw ? h.skin : h.raw).push(a, b, c);
      continue;
    }
    const [o, q, r] = pb === pc ? [a, b, c] : pa === pc ? [b, c, a] : [c, a, b];
    const off = far[o] > 0;
    const edge = (h: HalfFlesh, k: number): number => (off ? h.between(k, o, far[k] / (far[k] - far[o])) : h.between(o, k, far[o] / (far[o] - far[k])));
    const [one, two] = [halves[off ? 1 : 0], halves[off ? 0 : 1]];
    (t < raw ? one.skin : one.raw).push(o, edge(one, q), edge(one, r));
    const [m, n] = [edge(two, q), edge(two, r)];
    (t < raw ? two.skin : two.raw).push(m, q, r, m, r, n);
  }
  return halves;
}
