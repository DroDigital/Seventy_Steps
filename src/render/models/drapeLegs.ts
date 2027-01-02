/**
 * The legs inside a long garment, and which side of them its cloth belongs on (2026-12-28; modelDrape.ts hangs it). A garment is a ring
 * round both legs, so each line down its cloth (each column, and three more from it to the next) has a side of its own: the way off the
 * garment's axis where it is sewn on. The back of a robe is behind the legs whatever they do, over a calf that is folded up under it, under a thigh
 * that is lifted away from it; the front is before them, and over a thigh that is lifted into it. Until now the cloth was pushed off a leg
 * the way it happened to lie: when a body stopped short, the back of its robe swung on between the legs, was pushed out before them, and
 * hung there for good (ten of the sixteen great adversaries in robes stood so after every run, their skirts ballooned at the knee).
 *
 * A foot on the ground has no such sides: a hem rides up over it from wherever it comes. One lifted off it (kicked back as a body runs) has.
 */

import type { CreatureModel, ModelDrape } from './modelFormat';
import { len3 } from './modelBones';

/** Where down each half of a line the cloth is held off the legs, as shares of that half (above the first of the upper half it is sewn on). */
export const HELD_AT = [0.25, 0.5, 0.75, 1] as const;
const HELD = HELD_AT.length * 2;
export const LINES = 4; // of the cloth from one column to the next, the column's own the first of them. (They were two, and a knee as wide as the cloth between those stood out through the middle of it.)
export const HARD = 0.35; // how far out along its own side a point of the cloth is taken to lie at the least, in leg's widths: what lies in the leg's middle goes out by that side
const THROUGH = [-0.35, 0.25] as const; // ...and from where to where (in those widths) it goes only that way, being on the wrong side, or straight off the leg, being on its own...
export const SLIDES = 0.35; // ...though it slides off sideways by only this share of that: it is one cloth, and lies over the leg

/** A garment's legs: their volumes (bone, two ends at rest, a radius); which lie along the ground at rest (a foot, its toes: more across
 * than up); those that do not, joined end to end from the hip down, leg by leg; how near each leg each held point of each line hangs at rest;
 * and how near each is sewn on. */
export interface Legs { caps: readonly (readonly number[])[]; flat: Uint8Array; legs: readonly (readonly number[])[]; rest: Float32Array; sewn: Float32Array }

/** By line (`LINES` a column): which way it lies from the garment's axis, how far that way the legs reach (cloth further out than that is clear of them all), and by
 * it and each volume of a leg the way out from that volume on its side (unit vectors). By volume: the way it goes, end to end, and one over that squared. */
export interface Homes { out: Float32Array; reach: Float32Array; way: Float32Array; span: Float32Array }
export const createHomes = (): Homes => ({ out: new Float32Array(0), reach: new Float32Array(0), way: new Float32Array(0), span: new Float32Array(0) });

const legSets = new WeakMap<ModelDrape, Legs>();

export function legsOf(model: CreatureModel, d: ModelDrape): Legs {
  let set = legSets.get(d);
  if (!set) {
    const caps = model.parts.flatMap((p) => p.capsules).filter((c) => d.legs.includes(c[0]));
    const flat = Uint8Array.from(caps, (c) => (Math.abs(c[5] - c[2]) < Math.hypot(c[4] - c[1], c[6] - c[3]) ? 1 : 0));
    const ends = (i: number, e: number): readonly number[] => caps[i].slice(1 + e * 3, 4 + e * 3);
    const joined = (i: number, j: number): boolean => i !== j && !flat[j] && ends(i, 1).every((v, r) => Math.abs(v - ends(j, 0)[r]) < 0.01 * model.height);
    const legs = caps.flatMap((_, i) => {
      if (flat[i] || caps.some((__, j) => !flat[j] && joined(j, i))) return []; // (not the first of its leg)
      const down = [i];
      for (let next = caps.findIndex((__, j) => joined(i, j)); next >= 0; next = caps.findIndex((__, j) => joined(down[down.length - 1], j))) down.push(next);
      return [down];
    });
    set = { caps, flat, legs, rest: new Float32Array(0), sewn: new Float32Array(0) };
    atRest(model, d, set);
    legSets.set(d, set);
  }
  return set;
}

/** Lays out which way is out, for each line of a garment and each volume of its legs: `J` its columns' joints, `axis` where its middle is at the hips
 * and its way down, `CAPS` the volumes where they are now (seven each: two ends, and a radius with the cloth's margin in it). */
export function layHomes(homes: Homes, set: Legs, n: number, J: Float32Array, axis: readonly number[], CAPS: Float32Array): void {
  const lines = n * LINES;
  const caps = set.caps.length;
  if (homes.out.length < lines * 3) [homes.out, homes.reach] = [new Float32Array(lines * 3), new Float32Array(lines)];
  if (homes.way.length < lines * caps * 3) homes.way = new Float32Array(lines * caps * 3);
  if (homes.span.length < caps * 4) homes.span = new Float32Array(caps * 4);
  const { out, reach, way, span } = homes;
  const [ax, ay, az, dx, dy, dz] = axis;
  for (let c = 0; c < n; c++) {
    const x = J[c * 3] - ax, y = J[c * 3 + 1] - ay, z = J[c * 3 + 2] - az;
    const along = x * dx + y * dy + z * dz;
    unit(out, c * LINES * 3, x - along * dx, y - along * dy, z - along * dz);
  }
  for (let q = 0; q < lines; q++) {
    const [c, w] = [Math.floor(q / LINES), (q % LINES) / LINES];
    if (w === 0) continue;
    const [i, j] = [c * LINES * 3, ((c + 1) % n) * LINES * 3];
    unit(out, q * 3, out[i] + (out[j] - out[i]) * w, out[i + 1] + (out[j + 1] - out[i + 1]) * w, out[i + 2] + (out[j + 2] - out[i + 2]) * w);
  }
  reach.fill(-Infinity, 0, lines);
  for (const leg of set.legs) for (const cap of leg) for (let e = 0; e < 2; e++) {
    const i = cap * 7;
    const x = CAPS[i + e * 3], y = CAPS[i + e * 3 + 1], z = CAPS[i + e * 3 + 2];
    for (let q = 0; q < lines; q++) reach[q] = Math.max(reach[q], x * out[q * 3] + y * out[q * 3 + 1] + z * out[q * 3 + 2] + CAPS[i + 6]);
  }
  for (let cap = 0; cap < caps; cap++) {
    const i = cap * 7;
    let ex = CAPS[i + 3] - CAPS[i], ey = CAPS[i + 4] - CAPS[i + 1], ez = CAPS[i + 5] - CAPS[i + 2];
    span[cap * 4] = ex; span[cap * 4 + 1] = ey; span[cap * 4 + 2] = ez; span[cap * 4 + 3] = 1 / (ex * ex + ey * ey + ez * ez || 1);
    const el = 1 / (len3(ex, ey, ez) || 1);
    ex *= el; ey *= el; ez *= el;
    const down = ex * dx + ey * dy + ez * dz;
    for (let q = 0; q < lines; q++) {
      const [hx, hy, hz] = [out[q * 3], out[q * 3 + 1], out[q * 3 + 2]];
      const h = hx * ex + hy * ey + hz * ez;
      // square to the leg: the line's own side of it as it is, and (for a leg lifted that way) the side that was that side when it hung
      const k = 1 + down;
      unit(way, (q * caps + cap) * 3, k * hx - h * (ex + dx), k * hy - h * (ey + dy), k * hz - h * (ez + dz));
    }
  }
}

function unit(to: Float32Array, o: number, x: number, y: number, z: number): void {
  const l = len3(x, y, z) || 1;
  to[o] = x / l; to[o + 1] = y / l; to[o + 2] = z / l;
}

/** What `besideLeg` found: the point of the leg's middle line nearest the cloth, the way out from it on the cloth's own side, how wide the leg is there;
 * whether the leg goes past there both ways (not over its hip, nor below its ankle); and which way the cloth goes off it, and how far (none: it is clear). */
export const beside = { qx: 0, qy: 0, qz: 0, nx: 0, ny: 0, nz: 0, wide: 0, past: false, ux: 0, uy: 0, uz: 0, by: 0 };

/** How a point of the cloth of line `q`, of a garment of `caps` volumes, lies beside `leg` (its volumes from the hip down); `rest`: how near it hangs at rest. */
export function besideLeg(homes: Homes, CAPS: Float32Array, caps: number, leg: readonly number[], q: number, px: number, py: number, pz: number, rest: number): void {
  const { way, span } = homes;
  let best = Infinity, at = 0, t = 0;
  for (let m = 0; m < leg.length; m++) {
    const i = leg[m] * 7, e = leg[m] * 4;
    const ex = span[e], ey = span[e + 1], ez = span[e + 2];
    const x = px - CAPS[i], y = py - CAPS[i + 1], z = pz - CAPS[i + 2];
    let s = (x * ex + y * ey + z * ez) * span[e + 3];
    s = s < 0 ? 0 : s > 1 ? 1 : s;
    const deep = len3(x - ex * s, y - ey * s, z - ez * s) - CAPS[i + 6];
    if (deep < best) {
      best = deep; at = m; t = s;
    }
  }
  const i = leg[at] * 7, e = leg[at] * 4;
  const o = (q * caps + leg[at]) * 3;
  let nx = way[o], ny = way[o + 1], nz = way[o + 2];
  const next = t === 1 ? at + 1 : t === 0 ? at - 1 : -1;
  if (next >= 0 && next < leg.length) { // at a joint: the way out is midway between the two
    const j = (q * caps + leg[next]) * 3;
    nx += way[j]; ny += way[j + 1]; nz += way[j + 2];
    const l = 1 / (len3(nx, ny, nz) || 1);
    nx *= l; ny *= l; nz *= l;
  }
  const wide = CAPS[i + 6];
  const qx = CAPS[i] + span[e] * t, qy = CAPS[i + 1] + span[e + 1] * t, qz = CAPS[i + 2] + span[e + 2] * t;
  const b = beside;
  b.qx = qx; b.qy = qy; b.qz = qz; b.nx = nx; b.ny = ny; b.nz = nz; b.wide = wide; b.by = 0;
  b.past = !((at === 0 && t === 0) || (at === leg.length - 1 && t === 1));
  if (!b.past) return;
  const x = px - qx, y = py - qy, z = pz - qz;
  const out = x * nx + y * ny + z * nz; // how far out on its own side it lies (or less than nothing: it has come through)
  const dd = x * x + y * y + z * z;
  const want = Math.min(wide, rest);
  if (dd - out * out >= wide * wide || (out > 0 && dd >= want * want)) return; // (it hangs past the leg, to one side; or clear of it)
  const own = SLIDES * Math.min(1, Math.max(0, (out / wide - THROUGH[0]) / (THROUGH[1] - THROUGH[0])));
  const far = Math.max(out, HARD * wide) - out * own;
  let ux = x * own + nx * far, uy = y * own + ny * far, uz = z * own + nz * far;
  const ul = 1 / (len3(ux, uy, uz) || 1);
  ux *= ul; uy *= ul; uz *= ul;
  const du = x * ux + y * uy + z * uz;
  b.ux = ux; b.uy = uy; b.uz = uz;
  b.by = Math.max(0, -du + Math.sqrt(Math.max(0, du * du - dd + want * want)));
}

/** How near each leg each held point of each line hangs at rest, and is sewn on: a garment cut to lie closer than the margin lies as it was cut. */
function atRest(model: CreatureModel, d: ModelDrape, set: Legs): void {
  const n = d.columns.length;
  const legs = set.legs.length;
  set.rest = new Float32Array(n * LINES * HELD * legs);
  set.sewn = new Float32Array(n * LINES * legs);
  const [J, F] = [new Float32Array(n * 3), new Float32Array(n * 6)];
  const axis = [0, 0, 0, 0, -1, 0];
  d.columns.forEach(([u, l], c) => {
    J.set(model.bones[u].at, c * 3);
    F.set(model.bones[l].at, c * 6);
    F.set(d.hems[c], c * 6 + 3);
    for (let r = 0; r < 3; r++) axis[r] += model.bones[u].at[r] / n;
  });
  const CAPS = Float32Array.from(set.caps.flatMap((c) => c.slice(1, 8)));
  const homes = createHomes();
  layHomes(homes, set, n, J, axis, CAPS);
  const from = (k: number, q: number, p: readonly number[]): number => {
    besideLeg(homes, CAPS, set.caps.length, set.legs[k], q, p[0], p[1], p[2], 0);
    return Math.hypot(p[0] - beside.qx, p[1] - beside.qy, p[2] - beside.qz);
  };
  for (let q = 0; q < n * LINES; q++) for (let k = 0; k < legs; k++) {
    for (let h = 0; h < HELD; h++) set.rest[(q * HELD + h) * legs + k] = from(k, q, [0, 1, 2].map((r) => pointAt(J, F, q, n, h, r)));
    const [c, w] = [Math.floor(q / LINES), (q % LINES) / LINES];
    set.sewn[q * legs + k] = from(k, q, [0, 1, 2].map((r) => J[c * 3 + r] * (1 - w) + J[((c + 1) % n) * 3 + r] * w));
  }
}

/** Coordinate `r` of held point `h` of line `q`, that lies between its column and the next: joints in `J`, folds and hems in `F`. */
function pointAt(J: Float32Array, F: Float32Array, q: number, n: number, h: number, r: number): number {
  const [c, w] = [Math.floor(q / LINES), (q % LINES) / LINES];
  const c2 = (c + 1) % n;
  const mean = (a: number, b: number): number => a * (1 - w) + b * w;
  const lower = h >= HELD_AT.length;
  const [f, m] = [c * 6 + r, c2 * 6 + r];
  const top = lower ? mean(F[f], F[m]) : mean(J[c * 3 + r], J[c2 * 3 + r]);
  const end = lower ? mean(F[f + 3], F[m + 3]) : mean(F[f], F[m]);
  return top + (end - top) * HELD_AT[h % HELD_AT.length];
}
