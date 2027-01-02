/**
 * The steel of a weapon, read off its own triangles (2027-01-02, docs/AFFLICTION_LOOKS.md): what an oil lies on, grows from and hangs from. Its faces again, cut fine enough to stand out from the metal, each point told how
 * far along the steel it is, how near to a cutting edge and which way its flat looks; places spread over it evenly; and where a line along it runs. In the weapon's own frame, its point down −y and its edge +z. Render only.
 */

import * as THREE from 'three';

/** One place on the steel. */
export interface SteelPlace {
  at: THREE.Vector3;
  out: THREE.Vector3; // away from the steel, of length 1
  along: number; // 0 where the steel begins at the hand, 1 at its point
  edge: number; // 0 on its back or its ridge, 1 on a cutting edge
}

export interface BladeSteel {
  /** Its skin: `position`, `normal` (its own faces'), `aOut` (the way it is pushed out, one for all that meet at a point, so that it does not tear) and `aOn` (along; edge; metres along; which side, +1 or −1, times one more than how far across). */
  readonly skin: THREE.BufferGeometry;
  readonly long: number; // metres
  readonly twoEdged: boolean;
  /** `n` places spread over it, the same ones every time for one `seed`; `edgy`: how many more of them lie at the edges than on the flats (1: as many to an area). */
  places(n: number, seed: number, edgy?: number): SteelPlace[];
  /** The place `along` it and `across` it (0 its one side, 1 its other, which cuts), on the flat that looks to `side` (+1 or −1). */
  on(along: number, across: number, side: number, out: SteelPlace): SteelPlace;
}

const CUT = 0.014; // metres: no side of a triangle of its skin is longer
const GLOSS = 0.5; // what shines less is wood, horn or cord (tools/player/model_arms.py)
const ROWS = 64;
const COLS = 9;
const KEEN = 0.3; // an edge is this much thinner than the thickest of the blade

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** A row of numbers in 0..1 that is the same for one seed. */
export function seeded(seed: number): () => number {
  let s = (Math.floor(seed * 4294967296) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Corner { p: THREE.Vector3; n: THREE.Vector3 }
type Tri = readonly [Corner, Corner, Corner];

/** The triangles of `geo` that are steel, between `from` and `to` along it. */
function steelOf(geo: THREE.BufferGeometry, from: number, to: number): Tri[] {
  const [p, n, gloss] = ['position', 'normal', 'aSplat'].map((k) => geo.getAttribute(k));
  const at = (i: number): number => (geo.index ? geo.index.getX(i) : i);
  const out: Tri[] = [];
  const count = (geo.index ?? p).count;
  for (let i = 0; i < count; i += 3) {
    const c = [at(i), at(i + 1), at(i + 2)].map((k) => ({ p: new THREE.Vector3().fromBufferAttribute(p, k), n: new THREE.Vector3().fromBufferAttribute(n, k) }));
    const middle = (c[0].p.y + c[1].p.y + c[2].p.y) / 3;
    if ((gloss && gloss.getX(at(i)) < GLOSS) || middle > from - 0.006 || middle < to - 0.01) continue;
    out.push(c as unknown as Tri);
  }
  return out;
}

/** Each of them cut at the middle of its longest side until none is longer than `most`: two that share a side cut it in the same place. */
function finer(tris: readonly Tri[], most: number): Tri[] {
  const out: Tri[] = [];
  const todo = [...tris];
  while (todo.length) {
    const t = todo.pop()!;
    const sides = [0, 1, 2].map((k) => t[k].p.distanceToSquared(t[(k + 1) % 3].p));
    const k = sides.indexOf(Math.max(...sides));
    if (sides[k] <= most * most) {
      out.push(t);
      continue;
    }
    const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]];
    const m: Corner = { p: a.p.clone().add(b.p).multiplyScalar(0.5), n: a.n.clone().add(b.n).normalize() };
    todo.push([a, m, c], [m, b, c]);
  }
  return out;
}

/** A number for a place, to the twentieth of a millimetre, within a metre and a half of the hand. */
const keyOf = (p: THREE.Vector3): number => ((Math.round(p.x * 20000) + 32768) * 65536 + Math.round(p.y * 20000) + 32768) * 65536 + Math.round(p.z * 20000) + 32768;

function build(geo: THREE.BufferGeometry, [nearest, farthest]: readonly [number, number]): BladeSteel {
  const raw = steelOf(geo, nearest, farthest);
  const ys = raw.flatMap((t) => [t[0].p.y, t[1].p.y, t[2].p.y]);
  const [from, to] = ys.reduce(([a, b], y) => [Math.max(a, y), Math.min(b, y)], [-Infinity, Infinity]); // (where it truly begins and ends)
  const long = from - to;
  const row = (y: number): number => Math.min(ROWS - 1, Math.max(0, Math.round(((from - y) / long) * (ROWS - 1))));
  // How far it reaches to either side of its line, all along it.
  const [lo, hi] = [new Float32Array(ROWS).fill(Infinity), new Float32Array(ROWS).fill(-Infinity)];
  const q = new THREE.Vector3();
  for (const t of raw) for (let k = 0; k < 3; k++) {
    const [a, b] = [t[k].p, t[(k + 1) % 3].p];
    const steps = Math.max(1, Math.ceil((a.distanceTo(b) / long) * ROWS * 2));
    for (let i = 0; i <= steps; i++) {
      q.lerpVectors(a, b, i / steps);
      const r = row(q.y);
      lo[r] = Math.min(lo[r], q.z);
      hi[r] = Math.max(hi[r], q.z);
    }
  }
  const has = Array.from({ length: ROWS }, (_, r) => r).filter((r) => hi[r] >= lo[r]);
  for (let r = 0; r < ROWS; r++) if (hi[r] < lo[r]) {
    const near = has.reduce((best, x) => (Math.abs(x - r) < Math.abs(best - r) ? x : best), has[0]);
    [lo[r], hi[r]] = [lo[near], hi[near]];
  }
  const sides = (y: number): readonly [number, number] => {
    const f = clamp01((from - y) / long) * (ROWS - 1);
    const r = Math.min(ROWS - 2, Math.floor(f));
    return [lerp(lo[r], lo[r + 1], f - r), lerp(hi[r], hi[r + 1], f - r)];
  };
  const across = (p: THREE.Vector3): number => {
    const [a, b] = sides(p.y);
    return clamp01((p.z - a) / Math.max(b - a, 1e-4));
  };
  // Where a line down it meets its flats: how thick it is there, and which way that looks.
  const [thick, looks] = [new Float32Array(ROWS * COLS * 2), new Float32Array(ROWS * COLS * 6)];
  const fine = finer(raw, CUT);
  const gap = new Float32Array(ROWS * COLS * 2).fill(Infinity);
  for (const t of fine) for (const c of t) {
    const [r, k, s] = [row(c.p.y), Math.round(across(c.p) * (COLS - 1)), c.p.x >= 0 ? 0 : 1];
    for (let dr = -2; dr <= 2; dr++) for (let dk = -2; dk <= 2; dk++) {
      const [rr, kk] = [r + dr, k + dk];
      if (rr < 0 || rr >= ROWS || kk < 0 || kk >= COLS) continue;
      const i = (rr * COLS + kk) * 2 + s;
      const d = ((from - c.p.y) / long * (ROWS - 1) - rr) ** 2 + (across(c.p) * (COLS - 1) - kk) ** 2;
      if (d >= gap[i]) continue;
      gap[i] = d;
      thick[i] = Math.abs(c.p.x);
      looks.set([c.n.x, c.n.y, c.n.z], i * 3);
    }
  }
  const mid = (ROWS >> 1) * COLS;
  const thickAt = (k: number): number => Math.max(thick[(mid + k) * 2], thick[(mid + k) * 2 + 1]);
  const most = Math.max(...Array.from({ length: COLS }, (_, k) => thickAt(k)));
  const twoEdged = thickAt(0) < most * KEEN && thickAt(COLS - 1) < most * KEEN;
  const edgeAt = (a: number): number => (twoEdged ? Math.abs(a * 2 - 1) : a);

  const n = fine.length * 3;
  const [pos, nor, out, on] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 4)];
  const met = new Map<number, THREE.Vector3>();
  const [e1, e2, face] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const t of fine) {
    face.crossVectors(e1.subVectors(t[1].p, t[0].p), e2.subVectors(t[2].p, t[0].p));
    for (const c of t) {
      const key = keyOf(c.p);
      const way = met.get(key);
      if (way) way.add(face);
      else met.set(key, face.clone());
    }
  }
  for (const v of met.values()) v.normalize();
  const areas = new Float32Array(fine.length);
  fine.forEach((t, i) => {
    areas[i] = e1.subVectors(t[1].p, t[0].p).cross(e2.subVectors(t[2].p, t[0].p)).length() / 2;
    t.forEach((c, k) => {
      const v = i * 3 + k;
      c.p.toArray(pos, v * 3);
      c.n.toArray(nor, v * 3);
      met.get(keyOf(c.p))!.toArray(out, v * 3);
      on.set([(from - c.p.y) / long, edgeAt(across(c.p)), from - c.p.y, (c.n.x >= 0 ? 1 : -1) * (1 + across(c.p))], v * 4);
    });
  });
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  skin.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  skin.setAttribute('aOut', new THREE.BufferAttribute(out, 3));
  skin.setAttribute('aOn', new THREE.BufferAttribute(on, 4));
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (from + to) / 2, 0), long * 0.75);

  const toPlace = (i: number, u: number, v: number): SteelPlace => {
    const [a, b] = u + v > 1 ? [1 - u, 1 - v] : [u, v];
    const mix = (from_: Float32Array, size: number, k: number): number => {
      const [x, y, z] = [0, 1, 2].map((c) => from_[(i * 3 + c) * size + k]);
      return x + (y - x) * a + (z - x) * b;
    };
    return {
      at: new THREE.Vector3(mix(pos, 3, 0), mix(pos, 3, 1), mix(pos, 3, 2)),
      out: new THREE.Vector3(mix(out, 3, 0), mix(out, 3, 1), mix(out, 3, 2)).normalize(),
      along: clamp01(mix(on, 4, 0)),
      edge: clamp01(mix(on, 4, 1)),
    };
  };
  return {
    skin, long, twoEdged,
    places(count, seed, edgy = 1) {
      if (!fine.length) return [];
      const next = seeded(seed);
      const sums = new Float32Array(fine.length);
      let sum = 0;
      for (let i = 0; i < fine.length; i++) {
        const e = (on[i * 12 + 1] + on[i * 12 + 5] + on[i * 12 + 9]) / 3;
        sums[i] = sum += areas[i] * (1 + (edgy - 1) * e * e);
      }
      const one = (): SteelPlace => {
        const want = next() * sum;
        let [a, b] = [0, fine.length - 1];
        while (a < b) {
          const m = (a + b) >> 1;
          if (sums[m] < want) a = m + 1;
          else b = m;
        }
        return toPlace(a, next(), next());
      };
      const taken: SteelPlace[] = [];
      for (let i = 0; i < count; i++) { // (of a few, the one farthest from those there are: none grow out of one another, and none of it lies bare)
        let [best, far] = [one(), -1];
        for (let k = 0; k < 6; k++) {
          const p = one();
          let d = Infinity;
          for (const t of taken) d = Math.min(d, t.at.distanceToSquared(p.at));
          if (d > far) [best, far] = [p, d];
        }
        taken.push(best);
      }
      return taken;
    },
    on(along, a, side, into) {
      const y = from - clamp01(along) * long;
      const [b0, b1] = sides(y);
      const [fr, fk, s] = [clamp01(along) * (ROWS - 1), clamp01(a) * (COLS - 1), side >= 0 ? 0 : 1];
      const [r, k] = [Math.min(ROWS - 2, Math.floor(fr)), Math.min(COLS - 2, Math.floor(fk))];
      const of = (from_: Float32Array, size: number, c: number): number => {
        const v = (dr: number, dk: number): number => from_[(((r + dr) * COLS + k + dk) * 2 + s) * size + c];
        return lerp(lerp(v(0, 0), v(0, 1), fk - k), lerp(v(1, 0), v(1, 1), fk - k), fr - r);
      };
      into.at.set(of(thick, 1, 0) * (s ? -1 : 1), y, lerp(b0, b1, clamp01(a)));
      into.out.set(of(looks, 3, 0), of(looks, 3, 1), of(looks, 3, 2));
      if (into.out.lengthSq() < 1e-6) into.out.set(s ? -1 : 1, 0, 0);
      into.out.normalize();
      into.along = clamp01(along);
      into.edge = edgeAt(clamp01(a));
      return into;
    },
  };
}

const read = new WeakMap<readonly number[], BladeSteel>();

/** The steel of the weapon drawn with `geo`, which lies over `span` along it (data/ailLook.ts `BLADE_SPAN`, one to a weapon). Read once for all who carry one. */
export function bladeSteel(geo: THREE.BufferGeometry, span: readonly [number, number]): BladeSteel {
  return read.get(span) ?? read.set(span, build(geo, span)).get(span)!;
}
