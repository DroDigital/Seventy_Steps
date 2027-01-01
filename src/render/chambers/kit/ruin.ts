/**
 * How built things end: the torn edge of a wall with its rubble core between two faces, heaps at its foot, an arch's stones lying in the order they fell, courses that have sunk. A torn wall
 * stands as an opening does, its front face z = 0, its thickness toward -z, its foot y = 0.
 */

import { clamp, dim, lerp, noise2, Parts, PLAIN, stream, type Slot, type Tone, type V2, type V3 } from './mesh';
import { block, loft, lump, stone } from './stone';
import { wall } from './wall';

export interface BrokenWallOptions {
  wide: number;
  high: number; // where it still stands whole
  thick?: number; // (1)
  left?: number; // how high it still is at its left end, and at its right (high: whole)
  right?: number;
  bites?: readonly { x: number; r: number; y?: number }[]; // where its head is bitten down: how broad, and to what height
  course?: number; // (0.34)
  both?: boolean; // its back is drawn too (true)
  ends?: readonly [boolean, boolean]; // its left and right ends are seen ([true, true])
  holes?: readonly (readonly V2[])[]; // openings through its face
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/** How high a torn wall stands at x: it falls in steps, a course at a time, as walls do. */
export function tornHead(o: BrokenWallOptions): V2[] {
  const seed = o.seed ?? 1;
  const r = stream(seed * 401);
  const c = o.course ?? 0.34;
  const a = o.wide / 2;
  const at = (x: number): number => {
    const t = (x + a) / o.wide;
    const [l, q] = [o.left ?? o.high, o.right ?? o.high];
    // it stands whole in the middle and falls away to its low ends in a hollow line
    const slope = Math.min(lerp(l, o.high * 1.6, clamp(t * 1.5) ** 1.5), lerp(q, o.high * 1.6, clamp((1 - t) * 1.5) ** 1.5), o.high);
    const bite = (o.bites ?? []).reduce((s, b) => Math.min(s, lerp(b.y ?? 0, o.high * 1.2, clamp(Math.abs(x - b.x) / b.r) ** 1.7)), o.high);
    const y = Math.min(slope, bite);
    // the lower it has come down, the more evenly it lies
    const ragged = (noise2(x * 0.55, seed, seed, 1) - 0.5) * (y < o.high - 0.05 ? clamp(y * 0.5, 0.3, 1.6) : 0.2);
    return clamp(y + ragged, 0.1, o.high);
  };
  const line: V2[] = [];
  let x = -a;
  let y = Math.round(at(-a) / c) * c;
  line.push([x, Math.max(c * 0.6, y)]);
  while (x < a - 0.05) {
    const w = 0.26 + r() ** 1.6 * 0.95;
    const next = Math.min(a, x + w);
    line.push([next, line[line.length - 1][1]]);
    if (next >= a) break;
    const want = Math.max(c * 0.6, Math.round(at(next + 0.15) / c) * c);
    if (Math.abs(want - y) > 0.01) line.push([next + 0.001, want]);
    y = want;
    x = next;
  }
  return line;
}

export function brokenWall(o: BrokenWallOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 59);
  const t = o.thick ?? 1;
  const c = o.course ?? 0.34;
  const slot = o.slot ?? 'wall';
  const tone = o.tone ?? PLAIN;
  const a = o.wide / 2;
  const head = tornHead(o);
  const other = o.both === false ? head : tornHead({ ...o, seed: seed + 50 }); // the two faces do not break alike
  const headAt = (line: V2[]) => (x: number): number => {
    for (let i = 0; i + 1 < line.length; i++) if (x >= line[i][0] - 1e-6 && x <= line[i + 1][0] + 1e-6) return line[i + 1][0] - line[i][0] < 0.01 ? Math.min(line[i][1], line[i + 1][1]) : lerp(line[i][1], line[i + 1][1], (x - line[i][0]) / (line[i + 1][0] - line[i][0]));
    return line[line.length - 1][1];
  };
  wall(out, { x0: -a, x1: a, y1: headAt(head), kinks: head.map((p) => p[0]), holes: o.holes, slot, tone, cell: 1.2 });
  if (o.both !== false) {
    const back = new Parts();
    wall(back, { x0: -a, x1: a, y1: headAt(other.map(([x, y]): V2 => [-x, y]).reverse()), kinks: other.map((p) => -p[0]), holes: o.holes?.map((h) => h.map(([x, y]): V2 => [-x, y])), slot, tone, cell: 1.2 });
    out.add(back, { at: [0, 0, -t], yaw: Math.PI });
  }
  // The torn top: rubble and mortar between the faces, a little lower in its middle, no step of it level.
  const xs = [...new Set([...head.map((p) => p[0]), ...other.map((p) => p[0])])].sort((p, q) => p - q);
  const rows = 4;
  const skin = (k: number): V3[] => xs.map((x, i): V3 => {
    const [f, b] = [headAt(head)(x + (i ? 1e-5 : 0)), headAt(other)(x + (i ? 1e-5 : 0))];
    const u = k / rows;
    const rough = k === 0 || k === rows ? 0 : (noise2(x * 2.2, u * 3, seed + 9, 0.6) - 0.62) * c * 1.5;
    return [x, Math.max(0.05, lerp(f, b, clamp((u - 0.2) / 0.6)) + rough), -t * u];
  });
  for (let k = 0; k < rows; k++) loft(out, 'core', skin(k), skin(k + 1), { flat: true, facing: () => [0, 1, 0.01], tone });
  (o.ends ?? [true, true]).forEach((seen, s) => {
    if (!seen) return;
    const x = s ? a : -a;
    const top = s ? skin(0).map((_, i) => i).slice(-1)[0] : 0;
    const col = [...Array(rows + 1).keys()].map((k): V3 => skin(k)[top]);
    out.sheet('core').face([[x, -0.05, 0], [x, -0.05, -t], ...col.reverse()], [s ? 1 : -1, 0, 0], tone);
    // toothing: every other course of the faces runs on a little
    const high = Math.min(headAt(head)(x), headAt(other)(x));
    for (let y = 0, i = 0; y + c <= high + 0.01; y += c, i++) for (const z of [0, 1]) {
      if (r() < 0.3) continue;
      const long = 0.16 + r() * 0.26 + (i % 2) * 0.1;
      block(out, [x + (s ? 1 : -1) * (long / 2 - 0.05), y + 0.004, z ? -t + 0.13 : -0.13], [long, c - 0.008, 0.25], { slot, seed: seed * 9 + i * 2 + z + s * 100, bevel: 0.018, rough: 0.02, tone });
    }
  });
  // Stones loose on its head, and those that hang over its edge.
  const n = Math.round(o.wide * 2.6);
  for (let i = 0; i < n; i++) {
    const x = lerp(-a + 0.2, a - 0.2, r());
    const y = Math.min(headAt(head)(x - 0.12), headAt(head)(x + 0.12));
    if (y > o.high - 0.05 && r() < 0.75) continue;
    if (r() < 0.45) block(out, [x, y - 0.03, -0.15 - r() * 0.03], [0.26 + r() * 0.24, c * (0.5 + r() * 0.45), 0.27], { slot, seed: seed * 21 + i, bevel: 0.022, rough: 0.02, tone });
    else lump(out, [x, y - 0.07, -t * (0.3 + r() * 0.4)], [0.18 + r() * 0.25, 0.14 + r() * 0.18, 0.18 + r() * 0.2], seed * 23 + i, { tone });
  }
  return out;
}

export interface HeapOptions {
  wide: number; // x
  deep: number; // z
  high: number;
  stones?: number; // how many (by its size)
  size?: number; // of a large one (0.42)
  against?: boolean; // it leans on a wall at z = 0 and runs out toward +z (true); else it lies free round the origin
  slot?: Slot; // what its worked stones are
  seed?: number;
  tone?: Tone;
}

/** A fall of stone: a bank of rubble, the squared blocks of the wall it came from lying as they rolled, the small stuff run out before it. */
export function heap(o: HeapOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 67);
  const on = o.against !== false;
  const tone = o.tone ?? PLAIN;
  const high = (x: number, z: number): number => {
    const u = Math.abs(x) / (o.wide / 2);
    const v = on ? z / o.deep : Math.abs(z) / (o.deep / 2);
    const q = Math.hypot(u, v) * (0.85 + noise2(x * 0.8, z * 0.8, seed, 1) * 0.35);
    return o.high * clamp(1 - q) ** 0.8 * (0.8 + noise2(x * 1.7, z * 1.7, seed + 5, 0.5) * 0.4) - 0.06;
  };
  const [nx, nz] = [Math.max(5, Math.round(o.wide / 0.4)), Math.max(4, Math.round(o.deep / 0.4))];
  const z0 = on ? 0 : -o.deep / 2;
  const grid = [...Array(nz + 1).keys()].map((k) => [...Array(nx + 1).keys()].map((i): V3 => {
    const x = -o.wide / 2 + (o.wide * i) / nx + (i && i < nx ? (r() - 0.5) * 0.16 : 0);
    const z = z0 + (o.deep * k) / nz + (k && k < nz ? (r() - 0.5) * 0.16 : 0);
    return [x, high(x, z), z];
  }));
  for (let k = 0; k < nz; k++) loft(out, 'core', grid[k], grid[k + 1], { flat: true, facing: () => [0, 1, 0], tone: dim(tone, 0.8) });
  const size = o.size ?? 0.42;
  const n = o.stones ?? Math.round((o.wide * o.deep) / (size * size) * 0.75);
  for (let i = 0; i < n; i++) {
    const far = r() ** 0.7;
    const a = on ? r() * Math.PI : r() * Math.PI * 2;
    const x = Math.cos(a) * far * o.wide * 0.52;
    const z = on ? Math.max(0.12, Math.sin(a) * far * o.deep * 1.06) : Math.sin(a) * far * o.deep * 0.53;
    const y = Math.max(-0.02, high(x, z));
    const s = size * (0.35 + r() * 0.75) * (far > 0.85 ? 0.55 : 1);
    const own = new Parts();
    if (r() < 0.42) {
      block(own, [0, -s * 0.28, 0], [s * (1.1 + r() * 0.6), s * 0.72, s * 0.8], { slot: o.slot ?? 'wall', seed: seed * 71 + i, bevel: 0.022, rough: s * 0.05, tone: dim(tone, 0.95) });
      out.add(own, { at: [x, y + s * 0.1, z], yaw: r() * 6, pitch: (r() - 0.5) * 0.9, roll: (r() - 0.5) * 0.9 });
    } else lump(out, [x, y - s * 0.16, z], [s * (0.7 + r() * 0.5), s * (0.5 + r() * 0.4), s * (0.7 + r() * 0.4)], seed * 73 + i, { tone });
  }
  return out;
}

/** The stones of an arch of radius r lying where they came down: still in their order, tipped against each other, the key the last. */
export function fallenVoussoirs(o: { r: number; n?: number; size?: number; deep?: number; seed?: number; slot?: Slot; tone?: Tone }): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 79);
  const n = o.n ?? 9;
  const s = o.size ?? 0.34;
  const d = o.deep ?? 0.5;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI;
    const w = (Math.PI * o.r) / n * 0.94;
    const c: V3[] = [];
    for (let k = 0; k < 8; k++) c.push([(k & 1 ? 0.5 : -0.5) * w * (k & 2 ? 1 + s / o.r : 1), (k & 2 ? 1 : 0) * s, (k & 4 ? 0.5 : -0.5) * d]);
    const own = new Parts();
    stone(own, c, { slot: o.slot ?? 'trim', seed: seed * 83 + i, bevel: 0.02, rough: 0.012, tone: o.tone });
    const out2 = o.r * (0.75 + r() * 0.5);
    const flat = r() < 0.6;
    out.add(own, { at: [-Math.cos(a) * out2, flat ? d / 2 - 0.02 : -0.03, Math.sin(a) * o.r * 0.55 + (r() - 0.5) * 0.5], yaw: a + (r() - 0.5) * 1.4, pitch: flat ? Math.PI / 2 + (r() - 0.5) * 0.3 : (r() - 0.5) * 0.35, roll: (r() - 0.5) * 0.4 });
  }
  return out;
}

/** What has settled: its courses dip where the ground gave, and it leans out. Give it parts drawn flat (an opening, a wall, an arcade) before they are laid in a room. */
export function settled(parts: Parts, o: { dips: readonly { x: number; r: number; by: number }[]; lean?: number; high?: number }): Parts {
  return parts.bend(([x, y, z]) => {
    const dip = o.dips.reduce((s, d) => s + d.by * Math.exp(-(((x - d.x) / d.r) ** 2)), 0);
    const turn = o.dips.reduce((s, d) => s + (d.by * 2 * (x - d.x)) / (d.r * d.r) * Math.exp(-(((x - d.x) / d.r) ** 2)), 0);
    return [x - turn * y * 0.35, y - dip, z + ((o.lean ?? 0) * y) / (o.high ?? 4)];
  });
}
