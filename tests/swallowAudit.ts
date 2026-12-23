/**
 * What stands inside something else, where no one sees it (2026-12-22): every piece of a place is built as it is drawn, and from its faces rays are let go. One whose
 * faces see nothing but the inside of something is swallowed: the braziers stood inside their columns' capitals, a corner's tower inside the gate's. One whose
 * surface lies under the land is sunk: the rails, the flights of steps and the floors of the monuments lay a finger under the turf. And a fire that is shut in by
 * another thing lights nothing.
 */
import * as THREE from 'three';
import { isWallModel } from '../src/data/models';
import { getRegion, REGIONS } from '../src/data/regions';
import { burnsAt, heartOf } from '../src/render/fireSeat';
import { propJob } from '../src/render/propMeshes';
import type { LightSpot } from '../src/render/worldLights';
import type { Prop } from '../src/world/props';
import { isStair } from '../src/world/walkOver';

export interface Thing { p: Prop; tris: Float64Array; clear: Uint8Array; box: readonly number[]; lights: LightSpot[] }
export interface Swallowed { what: string; how: 'in' | 'under' | 'sealed' | 'twin'; by: string; share: number; at: string }

/** A wall's pieces lap into one another and into the towers at their ends by design, and nothing is lost by it. */
const WALLISH = /^(house_(?!tower)|work_wall|ms_rail_|mp_deck|cs_wall|px_wall|fh_wall|tp_wall|tp_arch|tp_beam|px_slab|px_serpent|px_rib|ms_fence)/;
export const wallish = (p: Prop): boolean => p.kind === 'wall' || p.kind === 'fence' || p.kind === 'ruin' || (!!p.set && (isWallModel(p.set.id) || WALLISH.test(p.set.id)));
/** What the land strews of itself: a bush in the lee of a rock is a bush in the lee of a rock. */
const STREWN = new Set(['bush', 'tree', 'pine', 'rock', 'stump', 'log', 'reed']);
export const nameOf = (p: Prop): string => p.set?.id ?? p.kind;

/** Prop `p` as it is drawn: its triangles in the world, which of them are of clear glass, and its lights. */
export function thing(p: Prop, region: string): Thing {
  const parts: { p: Float64Array; clear: boolean }[] = [];
  let lights: LightSpot[] = [];
  const job = propJob([p], getRegion(region) ?? REGIONS[0]!, (meshes, spots) => {
    lights = spots;
    for (const m of meshes) {
      if (!(m instanceof THREE.Mesh) || (m.material as THREE.Material).visible === false) continue;
      const g = m.geometry as THREE.BufferGeometry;
      const [at, idx] = [g.getAttribute('position'), g.index];
      const n = idx ? idx.count : at.count;
      const out = new Float64Array(n * 3);
      for (let k = 0; k < n; k++) {
        const v = idx ? idx.getX(k) : k;
        out[k * 3] = at.getX(v);
        out[k * 3 + 1] = at.getY(v);
        out[k * 3 + 2] = at.getZ(v);
      }
      parts.push({ p: out, clear: (m.material as THREE.Material).transparent || /glass/.test(m.name) });
    }
  });
  while (!job.next().done);
  const tris = new Float64Array(parts.reduce((s, q) => s + q.p.length, 0));
  const clear = new Uint8Array(tris.length / 9);
  let to = 0;
  for (const q of parts) {
    tris.set(q.p, to);
    if (q.clear) clear.fill(1, to / 9, (to + q.p.length) / 9);
    to += q.p.length;
  }
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < tris.length; i++) {
    const a = i % 3;
    box[a] = Math.min(box[a]!, tris[i]!);
    box[a + 3] = Math.max(box[a + 3]!, tris[i]!);
  }
  return { p, tris, clear, box, lights };
}

const WAYS = Array.from({ length: 24 }, (_, k) => {
  const y = 1 - (2 * (k + 0.5)) / 24;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(k * 2.399963) * r, y, Math.sin(k * 2.399963) * r] as const;
});

/** Whether a ray from (ox, oy, oz) along (dx, dy, dz) meets a face of `all` (none of `but`, no clear glass) within `far` metres. */
function rays(all: readonly Thing[]): (ox: number, oy: number, oz: number, d: readonly [number, number, number], far: number, but?: number) => boolean {
  const cells = new Map<number, number[]>();
  const key = (x: number, z: number): number => (x + 32768) * 65536 + z + 32768;
  all.forEach(({ tris, clear }, i) => {
    for (let t = 0; t < tris.length; t += 9) {
      if (clear[t / 9]) continue;
      const [x0, x1] = [Math.floor(Math.min(tris[t]!, tris[t + 3]!, tris[t + 6]!)), Math.floor(Math.max(tris[t]!, tris[t + 3]!, tris[t + 6]!))];
      const [z0, z1] = [Math.floor(Math.min(tris[t + 2]!, tris[t + 5]!, tris[t + 8]!)), Math.floor(Math.max(tris[t + 2]!, tris[t + 5]!, tris[t + 8]!))];
      if ((x1 - x0) * (z1 - z0) > 900) continue; // (a face as wide as a field)
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = key(x, z);
        const list = cells.get(k);
        if (list) list.push(i, t);
        else cells.set(k, [i, t]);
      }
    }
  });
  return (ox, oy, oz, [dx, dy, dz], far, but = -1) => {
    const steps = Math.ceil(far / 0.7);
    let last = NaN;
    for (let s = 0; s <= steps; s++) {
      const k = key(Math.floor(ox + (dx * far * s) / steps), Math.floor(oz + (dz * far * s) / steps));
      if (k === last) continue;
      last = k;
      const list = cells.get(k);
      if (!list) continue;
      for (let q = 0; q < list.length; q += 2) {
        if (list[q] === but) continue;
        const [T, t] = [all[list[q]!]!.tris, list[q + 1]!];
        const [ax, ay, az] = [T[t]!, T[t + 1]!, T[t + 2]!];
        const [ux, uy, uz, vx, vy, vz] = [T[t + 3]! - ax, T[t + 4]! - ay, T[t + 5]! - az, T[t + 6]! - ax, T[t + 7]! - ay, T[t + 8]! - az];
        const [px, py, pz] = [dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx];
        const det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12) continue;
        const [tx, ty, tz] = [ox - ax, oy - ay, oz - az];
        const u = (tx * px + ty * py + tz * pz) / det;
        if (u < 0 || u > 1) continue;
        const [qx, qy, qz] = [ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux];
        const v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const d = (vx * qx + vy * qy + vz * qz) / det;
        if (d > 1e-4 && d < far) return true;
      }
    }
    return false;
  };
}

/** The most of a piece's surface that may be seen for it to count as swallowed; the least of its height that may show over the land, of paving in metres, and of a flight's treads. */
export const SWALLOWED = { seen: 0.06, inside: 0.55, reach: 5, open: 3, proud: 0.03, shown: 0.25, treads: 0.7 } as const;

/** How much of the ground a flight of steps `T` covers shows its treads: what of their faces that look up stands over the land. */
function treadsShown(T: Float64Array, ground: (x: number, z: number) => number): number {
  let [over, all] = [0, 0];
  for (let t = 0; t < T.length; t += 9) {
    const [ux, uz, vx, vz] = [T[t + 3]! - T[t]!, T[t + 5]! - T[t + 2]!, T[t + 6]! - T[t]!, T[t + 8]! - T[t + 2]!];
    const up = (uz * vx - ux * vz) / 2; // (what the face covers on the plan, over nothing if it looks down)
    if (up <= 1e-6) continue;
    all += up;
    const [x, y, z] = [0, 1, 2].map((a) => (T[t + a]! + T[t + 3 + a]! + T[t + 6 + a]!) / 3) as [number, number, number];
    if (y > ground(x, z)) over += up;
  }
  return all ? over / all : 1;
}

/** What of `props` (a court's or a hall's pieces) is swallowed by another of them, lies under the land (`ground`, none on a built floor), or burns shut in; what the land has strewn of itself (`wild`) is asked nothing. */
export function swallowed(props: readonly Prop[], region: string, ground?: (x: number, z: number) => number, wild = false): Swallowed[] {
  const all = props.map((p) => thing(p, region)).filter((t) => t.tris.length);
  const hits = rays(all);
  const out: Swallowed[] = [];
  const at = (p: Prop): string => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
  all.forEach((A, i) => {
    const { p, tris: T, box: b, lights } = A;
    for (const l of lights) {
      if (!burnsAt(l)) continue;
      const h = heartOf(l);
      const open = WAYS.filter((d) => !hits(h.x, h.y, h.z, d, 3, i)).length;
      if (open < SWALLOWED.open) out.push({ what: nameOf(p), how: 'sealed', by: '', share: open / WAYS.length, at: at(p) });
    }
    if (wild ? !p.set || STREWN.has(p.kind) : STREWN.has(p.kind) && !p.set && p.kind !== 'bush') return;
    const vol = Math.max(1e-3, b[3]! - b[0]!) * Math.max(1e-3, b[4]! - b[1]!) * Math.max(1e-3, b[5]! - b[2]!);
    let [most, who] = [0, ''];
    all.forEach(({ p: q, box: o }, j) => {
      if (j === i) return;
      const lap = [0, 1, 2].map((a) => Math.min(b[a + 3]!, o[a + 3]!) - Math.max(b[a]!, o[a]!));
      if (lap.some((v) => v <= 0)) return;
      const share = lap.reduce((s, v) => s * Math.max(1e-3, v), 1) / vol;
      if (share > most) [most, who] = [share, nameOf(q)];
      const near = wallish(p) ? 0.4 : 0.3 * (Math.min(p.w, p.d || p.w) + Math.min(q.w, q.d || q.w)); // (a wall's pieces lap at their ends)
      if (j > i && p.set && q.set?.id === p.set.id && Math.hypot(p.x - q.x, p.z - q.z) < near && lap[1]! > 0.5 * Math.min(b[4]! - b[1]!, o[4]! - o[1]!) && Math.min(p.h, q.h) > 1.2)
        out.push({ what: nameOf(p), how: 'twin', by: nameOf(q), share: Math.hypot(p.x - q.x, p.z - q.z), at: at(p) });
    });
    if (ground) {
      let top = -Infinity;
      for (let k = 0; k < T.length; k += 3) top = Math.max(top, T[k + 1]! - ground(T[k]!, T[k + 2]!));
      const least = p.laid ? SWALLOWED.proud : Math.max(SWALLOWED.proud, SWALLOWED.shown * Math.abs(p.h));
      if (top < least) out.push({ what: nameOf(p), how: 'under', by: 'the land', share: top, at: at(p) });
      else if (isStair(nameOf(p)) && treadsShown(T, ground) < SWALLOWED.treads) out.push({ what: `the treads of ${nameOf(p)}`, how: 'under', by: 'the land', share: treadsShown(T, ground), at: at(p) });
    }
    if (most < SWALLOWED.inside || wallish(p)) return;
    let [open, tried] = [0, 0];
    const n = T.length / 9;
    const step = Math.max(1, Math.floor(n / 80));
    for (let k = 0; k < n; k += step) {
      const t = k * 9;
      const [ux, uy, uz, vx, vy, vz] = [T[t + 3]! - T[t]!, T[t + 4]! - T[t + 1]!, T[t + 5]! - T[t + 2]!, T[t + 6]! - T[t]!, T[t + 7]! - T[t + 1]!, T[t + 8]! - T[t + 2]!];
      const N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const L = Math.hypot(...N);
      if (L < 1e-9) continue;
      tried++;
      const [x, y, z] = [0, 1, 2].map((a) => (T[t + a]! + T[t + 3 + a]! + T[t + 6 + a]!) / 3 + (N[a]! / L) * 0.01) as [number, number, number];
      if (ground && ground(x, z) > y) continue;
      if (WAYS.some((d) => d[0] * N[0]! + d[1] * N[1]! + d[2] * N[2]! > 0.1 * L && !(ground && d[1] < -0.05) && !hits(x, y, z, d, SWALLOWED.reach))) open++;
    }
    if (tried && open / tried < SWALLOWED.seen) out.push({ what: nameOf(p), how: 'in', by: who, share: open / tried, at: at(p) });
  });
  return out;
}
