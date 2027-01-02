/**
 * What time and use have done to parts that stand together: the dark in their corners, the damp at their foot, the soot over a flame, the streaks under a sill. All of it is
 * laid in the colour of their corners, once, after they have been composed: it costs the frame nothing.
 */

import { add3, clamp, lerp, mul3, noise2, noise3, norm3, Parts, smooth, type Slot, type Tone, type V3 } from './mesh';

export interface Weather {
  floor?: number; // y of the ground its foot stands on (0)
  corners?: number; // how dark a closed corner gets: 0 none, 1 black (0.5)
  reach?: number; // metres from which what stands over a place takes its light (1.7)
  damp?: number; // 0..1 at the foot (0.35)
  rise?: number; // metres the damp climbs (0.7)
  flames?: readonly { at: V3; r?: number }[]; // what has burned there for years; r: how broad its soot lies (0.45)
  dust?: number; // 0..1: what lies on everything that looks up (0)
  seed?: number;
}

const THIN: ReadonlySet<Slot> = new Set<Slot>(['glass', 'lead', 'iron', 'rope']);

/** Lays all of it on, and gives the same parts back. */
export function weather(parts: Parts, o: Weather = {}): Parts {
  const dark = o.corners ?? 0.5;
  const open = dark > 0 ? openness(parts, o.reach ?? 1.7) : null;
  const floor = o.floor ?? 0;
  const [damp, rise, seed] = [o.damp ?? 0.35, o.rise ?? 0.7, o.seed ?? 1];
  for (const [slot, s] of parts.sheets) {
    const seen = open?.get(slot);
    for (let i = 0, k = 0; i < s.pos.length; i += 3, k++) {
      const p: V3 = [s.pos[i], s.pos[i + 1], s.pos[i + 2]];
      const ny = s.nor[i + 1];
      let t: Tone = [1, 1, 1];
      if (seen) {
        const d = 1 - dark * (1 - smooth(0.08, 0.92, seen[k]));
        t = [d, d, lerp(d, 1, 0.06)];
      }
      if (damp > 0 && slot !== 'glass' && slot !== 'iron' && ny < 0.8) {
        const h = p[1] - floor;
        const top = rise * (0.45 + 1.1 * noise2(p[0] + p[2] * 0.7, p[2] - p[0] * 0.3, seed + 5, 1.7));
        const wet = h < -0.02 ? 1 : 1 - smooth(top * 0.35, top, h);
        if (wet > 0) t = [t[0] * (1 - damp * wet * 0.62), t[1] * (1 - damp * wet * 0.5), t[2] * (1 - damp * wet * 0.56)];
      }
      for (const f of o.flames ?? []) {
        const up = p[1] - f.at[1];
        if (up < -0.1 || up > 4.5) continue;
        const r = (f.r ?? 0.45) * (0.4 + Math.sqrt(Math.max(0, up)) * 0.62);
        const off = Math.hypot(p[0] - f.at[0], p[2] - f.at[2]) / (r * (0.75 + noise3(p, seed + 9, 0.5) * 0.6));
        const black = Math.exp(-off * off * 1.3) * (1 - smooth(1.6, 4.5, up)) * 0.85;
        t = [t[0] * (1 - black), t[1] * (1 - black * 1.01), t[2] * (1 - black * 1.02)];
      }
      if (o.dust && ny > 0.5 && slot !== 'glass') {
        const d = o.dust * (ny - 0.5) * 2 * (0.5 + 0.5 * noise2(p[0], p[2], seed + 3, 0.9));
        t = [t[0] * lerp(1, 1.16, d), t[1] * lerp(1, 1.14, d), t[2] * lerp(1, 1.1, d)];
      }
      for (let c = 0; c < 3; c++) s.col[i + c] *= t[c];
    }
  }
  return parts;
}

/** Ways to look from a place, the straight ahead oftenest: a spiral over the half round, turned to each face. */
const RAYS: readonly V3[] = [...Array(14).keys()].map((i): V3 => {
  const r = Math.sqrt((i + 0.5) / 14) * 0.96;
  const a = i * 2.39996;
  return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)];
});

/** How much of the room about it every corner sees, 0..1, found in a grid of small cubes that the parts themselves fill. */
function openness(parts: Parts, reach: number): Map<Slot, Float32Array> {
  const [lo, hi]: [number[], number[]] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
  for (const s of parts.sheets.values()) {
    for (let i = 0; i < s.pos.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3], s.pos[i]);
      hi[i % 3] = Math.max(hi[i % 3], s.pos[i]);
    }
  }
  const out = new Map<Slot, Float32Array>();
  if (lo[0] > hi[0]) return out;
  const span = lo.map((a, i) => hi[i] - a);
  const cell = Math.max(0.22, Math.cbrt((span[0] * span[1] * span[2]) / 9e6));
  const n = span.map((l) => Math.ceil(l / cell) + 3);
  const from = lo.map((a) => a - cell * 1.37); // (off the round numbers that floors and walls lie on)
  const full = new Uint8Array(n[0] * n[1] * n[2]);
  const at = (x: number, y: number, z: number): number => {
    const [i, j, k] = [Math.floor((x - from[0]) / cell), Math.floor((y - from[1]) / cell), Math.floor((z - from[2]) / cell)];
    return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : i + n[0] * (j + n[1] * k);
  };
  for (const [slot, s] of parts.sheets) {
    if (THIN.has(slot)) continue;
    const p = s.pos;
    for (let t = 0; t < s.idx.length; t += 3) {
      const [a, b, c] = [s.idx[t] * 3, s.idx[t + 1] * 3, s.idx[t + 2] * 3];
      const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
      const m = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(vx - ux, vy - uy, vz - uz)) / (cell * 0.8)));
      for (let i = 0; i <= m; i++) {
        for (let j = 0; i + j <= m; j++) {
          const [f, g] = [i / m, j / m];
          const q = at(p[a] + ux * f + vx * g, p[a + 1] + uy * f + vy * g, p[a + 2] + uz * f + vz * g);
          if (q >= 0) full[q] = 1;
        }
      }
    }
  }
  const steps = Math.max(2, Math.round(reach / cell));
  for (const [slot, s] of parts.sheets) {
    const seen = new Float32Array(s.count);
    const known = new Map<string, number>();
    for (let i = 0; i < s.count; i++) {
      const w: V3 = [s.nor[i * 3], s.nor[i * 3 + 1], s.nor[i * 3 + 2]];
      const p: V3 = [s.pos[i * 3] + w[0] * cell * 1.3, s.pos[i * 3 + 1] + w[1] * cell * 1.3, s.pos[i * 3 + 2] + w[2] * cell * 1.3];
      const key = `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)},${Math.round(p[2] * 10)},${Math.round(w[0] * 3)},${Math.round(w[1] * 3)},${Math.round(w[2] * 3)}`;
      const old = known.get(key);
      if (old !== undefined) {
        seen[i] = old;
        continue;
      }
      const u = norm3(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [w[2], 0, -w[0]]);
      const v: V3 = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
      let sum = 0;
      for (const r of RAYS) {
        const d = add3(add3(mul3(u, r[0]), mul3(v, r[1])), mul3(w, r[2]));
        let t = 0;
        for (; t < steps; t++) {
          const q = at(p[0] + d[0] * cell * t, p[1] + d[1] * cell * t, p[2] + d[2] * cell * t);
          if (q < 0) {
            t = steps;
            break;
          }
          if (full[q]) break;
        }
        sum += clamp(t / steps) ** 0.7;
      }
      known.set(key, (seen[i] = sum / RAYS.length));
    }
    out.set(slot, seen);
  }
  return out;
}
