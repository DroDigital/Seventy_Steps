/**
 * Stone that was hewn and has stood too long (2026-12-26): blocks with their edges worn and here and there a corner gone, no two alike, laid in piers and rings; and what has fallen from them. For the
 * films' places that nobody living built (setGate.ts, setCourt.ts). Render only.
 */

import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { box, tint } from '../meshKit';
import type { Rgb } from '../palette';

export interface Wear {
  ease?: number; // metres its edges have gone
  chips?: number; // the share of its corners that are off
  deep?: number; // metres such a corner takes with it
}

/** A block from corner to corner. */
export function hewn(rng: () => number, lo: readonly number[], hi: readonly number[], c: Rgb, { ease = 0.018, chips = 0.25, deep = 0.16 }: Wear = {}): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  const size = lo.map((v, i) => hi[i] - v);
  const least = Math.min(...size);
  for (const s of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const end = [s & 1, (s >> 1) & 1, s >> 2];
    const off = rng() < chips;
    const cut = size.map((w) => Math.min(0.42 * w, off ? Math.min(deep, least * 0.8) * (0.25 + 0.95 * rng()) : ease * (0.4 + 1.2 * rng())));
    for (let k = 0; k < 3; k++) points.push(new THREE.Vector3(...([0, 1, 2].map((a) => (end[a] ? hi[a] : lo[a]) + (a === k ? 0 : end[a] ? -cut[a] : cut[a])) as [number, number, number])));
  }
  return tint(new ConvexGeometry(points), c);
}

/** A colour a little lighter or darker, by chance. */
const varied = (rng: () => number, c: Rgb, by: number): Rgb => {
  const l = 1 + by * (rng() - 0.5);
  return [c[0] * l, c[1] * l, c[2] * l];
};

/** A square pier about x `x`, `t` thick, from `low` to `high`, in courses of one stone or two; a footing at `foot` and a capital under its top. */
export function pier(rng: () => number, x: number, t: number, low: number, high: number, foot: number, c: Rgb): THREE.BufferGeometry[] {
  const h = t / 2;
  const out: THREE.BufferGeometry[] = [box(t * 0.9, high - low - 0.1 * t, t * 0.9, x, (low + high) / 2, 0, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4])]; // (what is seen in its joints)
  let across = rng() < 0.5;
  for (let y = low; y < high - 0.02;) {
    const top = high - y < t * 1.1 ? high : y + t * (0.52 + 0.34 * rng());
    const seam = (rng() - 0.5) * t * 0.5;
    const cuts = rng() < 0.3 ? [-h, h] : [-h, seam, h];
    const jog = 0.012 * t;
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1] + 0.004 * t, cuts[i] - 0.004 * t];
      const [dx, dz] = [jog * (rng() - 0.5), jog * (rng() - 0.5)];
      const [from, to] = across ? [[x + a + dx, y, -h + dz], [x + b + dx, top - 0.006 * t, h + dz]] : [[x - h + dx, y, a + dz], [x + h + dx, top - 0.006 * t, b + dz]];
      out.push(hewn(rng, from, to, varied(rng, c, 0.34), { ease: 0.022 * t, chips: 0.12, deep: 0.17 * t }));
    }
    across = !across;
    y = top;
  }
  const band = (y0: number, y1: number, wide: number): void => void out.push(hewn(rng, [x - h * wide, y0, -h * wide], [x + h * wide, y1, h * wide], varied(rng, c, 0.2), { ease: 0.026 * t, chips: 0.22, deep: 0.18 * t }));
  band(foot - 0.4, foot + t * 0.5, 1.42);
  band(foot + t * 0.5, foot + t * 0.78, 1.22);
  band(high - t * 0.52, high - t * 0.24, 1.18);
  band(high - t * 0.24, high, 1.38);
  return out;
}

/** The round head of an arch, of wedges: from `inner` to `outer` metres about (0, y), `deep` through. `gone`: which of them have fallen. */
export function ring(rng: () => number, y: number, inner: number, outer: number, deep: number, count: number, c: Rgb, gone: ReadonlySet<number> = new Set()): THREE.BufferGeometry[] {
  const [mid, step] = [(inner + outer) / 2, Math.PI / count];
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    if (gone.has(i)) continue;
    const key = i === (count - 1) / 2 ? 0.16 * (outer - inner) : 0; // (the keystone stands proud)
    const half = (step * mid) / 2 - 0.006 * mid;
    const [r0, r1, d] = [inner + 0.03 * (rng() - 0.5) - key * 0.4, outer + 0.05 * (rng() - 0.5) + key, deep / 2 + 0.03 * (rng() - 0.5) + key * 0.5];
    const about = Math.PI - (i + 0.5) * step;
    const bent = (g: THREE.BufferGeometry): void => { // (laid straight, and bent to its place)
      const pos = g.getAttribute('position');
      for (let v = 0; v < pos.count; v++) {
        const [a, r] = [about - pos.getX(v) / mid, pos.getY(v)];
        pos.setXYZ(v, Math.cos(a) * r, y + Math.sin(a) * r, pos.getZ(v));
      }
      g.computeVertexNormals();
      out.push(g);
    };
    const thick = outer - inner;
    bent(hewn(rng, [-half, r0, -d], [half, r1, d], varied(rng, c, 0.34), { ease: 0.022 * thick, chips: 0.12, deep: 0.2 * thick }));
    bent(box((step * mid) * 1.02, thick * 0.9, d * 1.8, 0, mid, 0, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4]).toNonIndexed()); // (what is seen in its joints)
  }
  return out;
}

/** A piece broken out of something larger, about its own middle. */
export function rubble(rng: () => number, size: number, c: Rgb): THREE.BufferGeometry {
  const points = Array.from({ length: 15 }, () => new THREE.Vector3(rng() - 0.5, (rng() - 0.5) * 0.72, rng() - 0.5).multiplyScalar(size * (0.7 + 0.6 * rng())));
  return tint(new ConvexGeometry(points), varied(rng, c, 0.4));
}

/** Ground that has cracked: pieces of no one shape about (0, y, 0) as far as `reach`, each some `size` across, with `gap` between them; its top is level but for a hair. */
export function cracked(rng: () => number, reach: number, size: number, gap: number, y: number, c: Rgb): THREE.BufferGeometry[] {
  const n = Math.ceil(reach / size);
  const sites = new Map<string, [number, number]>();
  for (let i = -n - 2; i <= n + 2; i++) for (let j = -n - 2; j <= n + 2; j++) sites.set(`${i},${j}`, [(i + 0.86 * (rng() - 0.5)) * size, (j + 0.86 * (rng() - 0.5)) * size]);
  const out: THREE.BufferGeometry[] = [];
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const [x, z] = sites.get(`${i},${j}`)!;
      if (Math.hypot(x, z) > reach) continue;
      let cell: [number, number][] = [[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([a, b]) => [a * size, b * size]); // (from the middle of the piece)
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          if (!a && !b) continue;
          const [ox, oz] = sites.get(`${i + a},${j + b}`)!;
          const [dx, dz] = [ox - x, oz - z];
          const far = Math.hypot(dx, dz);
          const side = ([px, pz]: [number, number]): number => (px * dx + pz * dz) / far - far / 2 + gap / 2;
          cell = cell.flatMap((p, k): [number, number][] => {
            const q = cell[(k + 1) % cell.length];
            const [s, t] = [side(p), side(q)];
            const kept: [number, number][] = s <= 0 ? [p] : [];
            if (s * t < 0) kept.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
            return kept;
          });
        }
      if (cell.length < 3) continue;
      const [tx, tz, up] = [0.007 * (rng() - 0.5), 0.007 * (rng() - 0.5), y - 0.005 * rng()];
      const ease = 1 - 0.022 / size;
      const points = cell.flatMap(([a, b]) => [new THREE.Vector3(x + a * ease, up + tx * a + tz * b, z + b * ease), new THREE.Vector3(x + a, up - 0.018, z + b), new THREE.Vector3(x + a, up - 0.3, z + b)]);
      out.push(tint(new ConvexGeometry(points), varied(rng, c, 0.5)));
    }
  return out;
}
