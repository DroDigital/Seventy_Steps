/**
 * 2026-12-23, the forms the ground's growth is built of (render/groundCover.ts, understory.ts, coverPieces.ts, nearGrass.ts), into a
 * coverBuilder: a blade of grass that tapers and falls over; a tussock of bent cards with blades before it; a fern's arching rosette; the
 * flowers (daisies turned up to the sky, spikes of bells, umbels, each over leaves of its own); a toadstool with a round stem, a domed cap
 * and gills under it; an arching bramble; a fallen leaf curled off the ground; a strap of weed; a rounded stone. Before, a blade was one
 * triangle, a flower four, a toadstool a tent of five and a leaf on the ground a whole spray pressed flat. Colours come in already raised
 * (coverBuilder.ts GAIN). Each draws only from the `rng` it is given.
 */

import type { Rng } from '../core/rng';
import { shade, type Builder } from './coverBuilder';
import { cellUv, quarterUv, type FoliageCell, type QUARTER } from './textureFoliage';

export type Rgb = readonly [number, number, number];
export type V = readonly [number, number, number];
type Skin = 'cap' | 'warty' | 'gills' | 'stem';
const TAU = Math.PI * 2;
const span = (rng: Rng, a: number, b: number): number => a + (b - a) * rng();
const lerpC = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A colour as one plant of its kind has it: a little paler or darker, a little to the straw or to the green. */
export const vary = (rng: Rng, c: Rgb, k = 0.14): Rgb => {
  const [l, w] = [1 + (rng() - 0.5) * 2 * k, (rng() - 0.5) * k];
  return [c[0] * l * (1 + w), c[1] * l, c[2] * l * (1 - w)];
};

/**
 * A blade: a strip from its foot along bearing `a`, `len` long and `w` wide at its broadest, leaving the ground at `lean` radians from
 * upright and falling over by `droop` more along its length, dark at its root and pale at its tip (the atlas's one blade, close to).
 */
export function blade(b: Builder, x: number, y: number, z: number, a: number, len: number, w: number, lean: number, droop: number, low: Rgb, high: Rgb, phase: number, rows = 3): void {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  let [out, up] = [0, 0];
  let last: [number, number] | null = null;
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const th = lean + droop * t;
    if (r) (out += (Math.sin(th - (droop * 0.5) / rows) * len) / rows), (up += (Math.cos(th - (droop * 0.5) / rows) * len) / rows);
    const half = (w / 2) * (0.7 + 1.2 * t) * (1 - t ** 1.7);
    const n: V = [s * (0.2 + 0.5 * t) * 0.7, 0.86, c * (0.2 + 0.5 * t) * 0.7];
    const col = lerpC(low, high, t ** 0.8);
    const sway = 0.18 * len * t * t;
    const flutter = Math.min(1, sway * 5);
    const at = (k: number): V => [x + s * out + c * half * k, y - 0.02 + up, z + c * out - s * half * k];
    if (r === rows) {
      const tip = b.point(at(0), col, cellUv('blade', 0.5, 1), n, sway, flutter, phase);
      b.link(last![0], last![1], tip);
      return;
    }
    const pair: [number, number] = [b.point(at(-1), col, cellUv('blade', 0, t), n, sway, flutter, phase), b.point(at(1), col, cellUv('blade', 1, t), n, sway, flutter, phase)];
    if (last) (b.link(last[0], last[1], pair[1]), b.link(last[0], pair[1], pair[0]));
    last = pair;
  }
}

/** `n` blades about (x, y, z) within `spread`, `h` long, each its own way. */
export function blades(b: Builder, rng: Rng, x: number, y: number, z: number, n: number, h: number, w: number, spread: number, c: Rgb, rows = 3): void {
  const phase = rng();
  for (let i = 0; i < n; i++) {
    const [a, r] = [rng() * TAU, rng() * spread];
    const at = a + (rng() - 0.5) * 1.2;
    const col = vary(rng, c);
    blade(b, x + Math.sin(at) * r, y, z + Math.cos(at) * r, a, h * span(rng, 0.65, 1.2), w * span(rng, 0.75, 1.25), span(rng, 0.05, 0.4), span(rng, 0.3, 1.25), shade(col, 0.5), shade(col, 1.15), phase + i * 0.09, rows);
  }
}

/** The atlas's tussocks: any but its hay stands for any grass. */
export const GRASSES: readonly FoliageCell[] = ['grass', 'grass3', 'grass2'];

/**
 * A clump as bent cards of the leaf atlas, `n` planes rooted at (x, y, z), `h` tall and `w` wide, each falling a little outward its own
 * way, one of `cells` each, as often mirrored as not; dark at the root and pale at the tips.
 */
export function clump(b: Builder, rng: Rng, x: number, y: number, z: number, h: number, w: number, c: Rgb, cells: FoliageCell | readonly FoliageCell[], n = 2, fall = 0.4, rows = 2): void {
  const a0 = rng() * Math.PI;
  const phase = rng();
  for (let k = 0; k < n; k++) {
    const a = a0 + (k * Math.PI) / n + (rng() - 0.5) * 0.5;
    const hh = h * span(rng, 0.85, 1.15);
    const cell = typeof cells === 'string' ? cells : cells[Math.floor(rng() * cells.length)];
    const [s, co] = [Math.sin(a), Math.cos(a)];
    const out = (rng() < 0.5 ? -1 : 1) * fall * hh * span(rng, 0.4, 1);
    const [lx, lz] = [(rng() - 0.5) * 0.25 * hh, (rng() - 0.5) * 0.25 * hh];
    const col = vary(rng, c, 0.1);
    b.bent([x - s * out * 0.12, y - 0.03, z + co * out * 0.12], [lx, hh * 1.04, lz], [co * w * 0.5, 0, s * w * 0.5], [-s * out, -Math.abs(out) * 0.22, co * out], cell, shade(col, 0.5), shade(col, 1.12), 0.16 * hh, 0.8, phase + k * 0.13, [0, 1, 0], { rows, mirror: rng() < 0.5 });
  }
}

/** A fern: a rosette of fronds from its crown, each rising, arching over and hanging at its tip, the young ones upright at its heart. */
export function fernAt(b: Builder, rng: Rng, x: number, y: number, z: number, c: Rgb): void {
  const n = 7 + Math.floor(rng() * 4);
  const phase = rng();
  const size = span(rng, 0.8, 1.2);
  const cell: FoliageCell = rng() < 0.5 ? 'frond' : 'frond2'; // a shield fern or bracken: one plant is all of a kind
  for (let i = 0; i < n; i++) {
    const heart = i >= n - 2;
    const a = (i / n) * TAU * (heart ? 1.7 : 1) + rng() * 0.5;
    const [s, co] = [Math.sin(a), Math.cos(a)];
    const len = size * (heart ? span(rng, 0.45, 0.6) : span(rng, 0.62, 0.98));
    const tilt = heart ? span(rng, 0.15, 0.4) : span(rng, 0.45, 0.85); // radians from upright, where it leaves the crown
    const arch = heart ? 0.12 : span(rng, 0.35, 0.62);
    const col = vary(rng, c);
    b.bent([x + s * 0.04, y - 0.02, z + co * 0.04], [s * Math.sin(tilt) * len, Math.cos(tilt) * len, co * Math.sin(tilt) * len], [co * len * 0.27, 0, -s * len * 0.27], [s * arch * len * 0.45, -arch * len, co * arch * len * 0.45], cell, shade(col, 0.55), shade(col, 1.12), 0.05 + 0.1 * len, 0.7, phase + i * 0.07, [s * 0.35, 0.9, co * 0.35], { rows: 3, mirror: rng() < 0.5 });
  }
}

/** A round thing's flank: rings of `sides` corners up its `profile` (radius, height, both in metres from the foot at (x, y, z)), leaning to (lx, lz) at its top, in one quarter of the atlas's skins laid once about it (or as seen from above). Coloured by `col` (0 at the foot, 1 at the top). */
export function turned(b: Builder, x: number, y: number, z: number, profile: readonly (readonly [number, number])[], sides: number, skin: Skin, col: (t: number) => Rgb, o: { lean?: readonly [number, number]; sway?: number; above?: boolean; ragged?: (k: number) => number; phase?: number; rigid?: boolean } = {}): void {
  const [lx, lz] = o.lean ?? [0, 0];
  const top = profile[profile.length - 1][1];
  const most = Math.max(...profile.map(([r]) => r));
  let last: number[] | null = null;
  for (const [i, [r, h]] of profile.entries()) {
    const t = i / (profile.length - 1);
    const [r0, h0] = profile[Math.max(0, i - 1)];
    const [r1, h1] = profile[Math.min(profile.length - 1, i + 1)];
    const [nr, ny] = [h1 - h0, r0 - r1]; // square to the profile
    const nl = Math.hypot(nr, ny) || 1;
    const k01 = Math.max(0, h / (top || 1));
    const blown = (o.sway ?? 0) * (o.rigid ? 1 : k01); // (a cap is carried whole by its stem)
    const ring: number[] = [];
    if (r < 1e-4) {
      const id = b.point([x + lx * k01, y + h, z + lz * k01], col(t), o.above ? quarterUv('skin', skin, 0.5, 0.5) : quarterUv('skin', skin, 0.5, t), [0, ny < 0 ? -1 : 1, 0], blown, 0, o.phase ?? 0);
      for (let k = 0; k <= sides; k++) ring.push(id);
    } else {
      for (let k = 0; k <= sides; k++) {
        const a = ((k % sides) / sides) * TAU;
        const rr = r * (o.ragged?.(k % sides) ?? 1);
        const [cx, cz] = [Math.cos(a), Math.sin(a)];
        const uv = o.above ? quarterUv('skin', skin, 0.5 + (cx * r * 0.49) / most, 0.5 + (cz * r * 0.49) / most) : quarterUv('skin', skin, k / sides, t);
        ring.push(b.point([x + lx * k01 + cx * rr, y + h, z + lz * k01 + cz * rr], col(t), uv, [(cx * nr) / nl, ny / nl, (cz * nr) / nl], blown, 0, o.phase ?? 0));
      }
    }
    if (last) {
      for (let k = 0; k < sides; k++) {
        if (profile[i - 1][0] >= 1e-4) b.link(last[k], ring[k + 1], last[k + 1]);
        if (r >= 1e-4) b.link(last[k], ring[k], ring[k + 1]);
      }
    }
    last = ring;
  }
}

/** The caps a toadstool grows: how high its dome stands against its breadth, how far its rim turns in, and its skin. */
const CAPS = [
  { rise: 0.62, rim: 0.94, skin: 'cap' }, // a bun
  { rise: 0.95, rim: 0.86, skin: 'cap' }, // a bell
  { rise: 0.34, rim: 1, skin: 'cap' }, // a parasol
  { rise: 0.55, rim: 0.95, skin: 'warty' }, // an amanita, its veil's scraps on it
] as const;

/** One toadstool: a stem swollen at its foot with a ring on it, a domed cap leaning a little, gills under it. `r` its cap's radius, `h` its stem's height. */
export function toadstool(b: Builder, rng: Rng, x: number, y: number, z: number, h: number, r: number, c: Rgb, stem: Rgb, kind = CAPS[Math.floor(rng() * CAPS.length)], sway = 0): void {
  const [lx, lz] = [(rng() - 0.5) * h * 0.4, (rng() - 0.5) * h * 0.4];
  const w = Math.min(r * 0.26, 0.045);
  const phase = rng();
  const sides = r > 0.09 ? 8 : 6;
  turned(b, x, y - 0.02, z, [[w * 1.5, 0], [w, h * 0.35], [w * 0.8, h + 0.02]], 5, 'stem', (t) => shade(stem, 0.6 + 0.45 * t), { lean: [lx, lz], sway, phase });
  const [cx, cz] = [x + lx, z + lz];
  const rise = r * kind.rise;
  const lobes = Array.from({ length: sides }, () => span(rng, 0.92, 1.08));
  const ragged = (k: number): number => lobes[k];
  turned(b, cx, y + h, cz, [[r * kind.rim, -r * 0.1], [r, r * 0.06], [r * 0.72, rise * 0.68], [r * 0.32, rise * 0.95], [0, rise]], sides, kind.skin, (t) => shade(c, 0.68 + 0.42 * t), { above: true, ragged, sway, phase, rigid: true });
  turned(b, cx, y + h, cz, [[0, r * 0.08], [r * kind.rim, -r * 0.1]], sides, 'gills', (t) => shade(stem, 0.42 + 0.2 * t), { above: true, ragged, sway, phase, rigid: true }); // (seen from below)
}

/** A troop of toadstools of one kind, the small ones about the great, now and then a ring of them. */
export function toadstools(b: Builder, rng: Rng, x: number, y: number, z: number, c: Rgb, stem: Rgb, size = 1): void {
  const kind = CAPS[Math.floor(rng() * CAPS.length)];
  const ring = rng() < 0.2;
  const n = ring ? 7 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const a = ring ? (i / n) * TAU + rng() * 0.4 : rng() * TAU;
    const out = ring ? span(rng, 0.5, 0.62) : i ? span(rng, 0.1, 0.34) : 0;
    const k = size * (ring ? span(rng, 0.55, 0.85) : i ? span(rng, 0.35, 0.85) : 1.15);
    toadstool(b, rng, x + Math.cos(a) * out, y, z + Math.sin(a) * out, k * span(rng, 0.1, 0.19), k * span(rng, 0.065, 0.105), vary(rng, c), vary(rng, stem, 0.08), kind);
  }
}

/** A flower's stem: a narrow blade standing nearly straight. Its head, where a blossom sits. */
function stalkTo(b: Builder, rng: Rng, x: number, y: number, z: number, h: number, green: Rgb, phase: number): V {
  const [a, lean] = [rng() * TAU, span(rng, 0.03, 0.2)];
  blade(b, x, y, z, a, h * 1.06, 0.022, lean, 0.12, shade(green, 0.55), green, phase, 2);
  return [x + Math.sin(a) * Math.sin(lean + 0.05) * h, y + h * Math.cos(lean + 0.05), z + Math.cos(a) * Math.sin(lean + 0.05) * h];
}

/** A blossom turned up and out: the atlas's daisy, two crossed petals' rows deep by its own cupping (its rim lifted about its heart). */
function blossom(b: Builder, rng: Rng, p: V, r: number, c: Rgb, sway: number, phase: number): void {
  const [a, tilt] = [rng() * TAU, span(rng, 0.15, 0.75)];
  const n: V = [Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt)];
  const u: V = [Math.cos(a), 0, -Math.sin(a)];
  const v: V = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const heart = b.point(p, c, cellUv('daisy', 0.5, 0.5), n, sway, 0.4, phase);
  const cup = r * 0.22;
  const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => b.point([0, 1, 2].map((d) => p[d] + u[d] * s * r + v[d] * t * r + n[d] * cup), shade(c, 1.04), cellUv('daisy', s / 2 + 0.5, t / 2 + 0.5), n, sway, 0.6, phase));
  for (let k = 0; k < 4; k++) b.link(heart, rim[k], rim[(k + 1) % 4]);
}

/** A patch of one flower in its own leaves: by its colour's own roll, daisies, a stand of bells, or umbels. */
export function flowers(b: Builder, rng: Rng, x: number, y: number, z: number, c: Rgb, green: Rgb): void {
  const kind = rng();
  const phase = rng();
  const spot = (r: number): [number, number] => {
    const [a, d] = [rng() * TAU, r * Math.sqrt(rng())];
    return [x + Math.cos(a) * d, z + Math.sin(a) * d];
  };
  if (kind < 0.55) { // daisies and asters, a dozen or so over low leaves
    for (let i = 0; i < 3; i++) {
      const [px, pz] = spot(0.35);
      clump(b, rng, px, y, pz, span(rng, 0.2, 0.3), span(rng, 0.28, 0.4), shade(green, 0.8), i ? 'herb' : 'grass3', 2, 0.5);
    }
    for (let i = 0, n = 6 + Math.floor(rng() * 7); i < n; i++) {
      const [px, pz] = spot(0.5);
      const h = span(rng, 0.2, 0.46);
      blossom(b, rng, stalkTo(b, rng, px, y, pz, h, green, phase + i * 0.11), span(rng, 0.035, 0.062), vary(rng, c, 0.08), 0.18 * h, phase + i * 0.11);
    }
  } else if (kind < 0.8) { // spikes of bells, leaves about their feet
    for (let i = 0, n = 3 + Math.floor(rng() * 3); i < n; i++) {
      const [px, pz] = spot(0.36);
      const h = span(rng, 0.5, 0.95);
      const [a, col] = [rng() * Math.PI, vary(rng, c, 0.08)];
      for (let k = 0; k < 2; k++) b.bent([px, y - 0.02, pz], [0.04 * h, h, 0.03 * h], [Math.cos(a + k * 1.57) * h * 0.22, 0, Math.sin(a + k * 1.57) * h * 0.22], [0.05 * h, 0, 0.04 * h], 'bell', green, shade(col, 0.95), 0.12 * h, 0.5, phase + i * 0.17, [0, 1, 0], { mirror: !!k });
    }
    const [px, pz] = spot(0.2);
    clump(b, rng, px, y, pz, 0.25, 0.4, shade(green, 0.8), 'herb', 2, 0.5);
  } else { // umbels standing over the grass
    for (let i = 0, n = 2 + Math.floor(rng() * 3); i < n; i++) {
      const [px, pz] = spot(0.4);
      const h = span(rng, 0.55, 1.0);
      const [a, col] = [rng() * Math.PI, vary(rng, c, 0.08)];
      for (let k = 0; k < 2; k++) b.bent([px, y - 0.02, pz], [0, h, 0], [Math.cos(a + k * 1.57) * h * 0.32, 0, Math.sin(a + k * 1.57) * h * 0.32], [0.06 * h, 0, 0.03 * h], 'umbel', green, col, 0.13 * h, 0.5, phase + i * 0.17, [0, 1, 0], { mirror: !!k });
    }
  }
}

/** A bramble: arching canes in leaf, falling back to the ground about their crown, and a dense heart. */
export function brambleAt(b: Builder, rng: Rng, x: number, y: number, z: number, c: Rgb): void {
  clump(b, rng, x, y, z, span(rng, 0.45, 0.7), span(rng, 0.6, 0.8), c, 'thorn', 2, 0.6);
  const phase = rng();
  for (let i = 0, n = 3 + Math.floor(rng() * 3); i < n; i++) {
    const a = (i / n) * TAU + rng();
    const [s, co] = [Math.sin(a), Math.cos(a)];
    const len = span(rng, 0.6, 1.0);
    const col = vary(rng, c);
    b.bent([x, y - 0.03, z], [s * len * 0.45, len * 0.95, co * len * 0.45], [co * len * 0.3, 0, -s * len * 0.3], [s * len * 0.4, -len * 0.75, co * len * 0.4], 'thorn', shade(col, 0.55), shade(col, 1.15), 0.06 * len, 0.6, phase + i * 0.1, [s * 0.3, 0.92, co * 0.3], { rows: 3, mirror: rng() < 0.5 });
  }
}

const FALLEN = ['oak', 'maple', 'elm', 'birch'] as const satisfies readonly (keyof typeof QUARTER)[];
/** One fallen leaf, `r` its half length, lying `y` high and curled: its sides lifted along its rib, or its tip and stalk. */
export function fallenLeaf(b: Builder, rng: Rng, x: number, y: number, z: number, r: number, c: Rgb, kind: (typeof FALLEN)[number] = FALLEN[Math.floor(rng() * FALLEN.length)]): void {
  const a = rng() * TAU;
  const [s, co] = [Math.sin(a), Math.cos(a)];
  const [curl, long, tip] = [r * span(rng, 0.08, 0.5), rng() < 0.4 ? r * span(rng, 0.1, 0.45) : 0, (rng() - 0.5) * r * 0.5];
  const at = (u: number, v: number): V => [x + (co * u + s * v) * r, y + Math.abs(u) * curl + Math.abs(v) * long + v * tip * 0.5 + 0.012, z + (-s * u + co * v) * r];
  const phase = rng();
  const row = (v: number, k: number): number[] => [-1, 0, 1].map((u) => {
    const n: V = [-(co * u) * 0.5, 0.86, s * u * 0.5];
    return b.point(at(u, v), shade(c, k * (u ? 1.06 : 0.92)), quarterUv('litter', kind, u / 2 + 0.5, v / 2 + 0.5), n, 0, 0.12, phase);
  });
  const [p, q] = [row(-1, 0.86), row(1, 1.04)];
  for (let k = 0; k < 2; k++) (b.link(p[k], p[k + 1], q[k + 1]), b.link(p[k], q[k + 1], q[k]));
}

/** A strap of weed or a ribbon through `pts`, `w` half its breadth at each, its edge ruffled: flat along the ground, or standing (`up`). */
export function strap(b: Builder, pts: readonly V[], w: (t: number) => number, col: (t: number) => Rgb, o: { sway?: number; phase?: number; twist?: number; cell?: 'blade' | 'solid' } = {}): void {
  let last: [number, number] | null = null;
  const n = pts.length - 1;
  for (const [i, p] of pts.entries()) {
    const t = i / n;
    const [q0, q1] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]];
    const [dx, dy, dz] = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
    const flat = Math.hypot(dx, dz);
    const a = (flat > 1e-4 ? Math.atan2(dx, dz) : 0) + (o.twist ?? 0) * t;
    const [sx, sz] = [Math.cos(a), -Math.sin(a)];
    const len = Math.hypot(flat, dy) || 1;
    const nn: V = [(-dy * Math.sin(a)) / len, Math.max(0.3, flat / len), (-dy * Math.cos(a)) / len];
    const sway = (o.sway ?? 0) * t * t;
    const pair = [-1, 1].map((s) => b.point([p[0] + sx * w(t) * s, p[1] + (s > 0 ? 0.2 : 0) * w(t) * (i % 2 ? 1 : -1), p[2] + sz * w(t) * s], col(t), cellUv(o.cell ?? 'blade', s / 2 + 0.5, t), nn, sway, Math.min(1, sway * 4), o.phase ?? 0)) as [number, number];
    if (last) (b.link(last[0], last[1], pair[1]), b.link(last[0], pair[1], pair[0]));
    last = pair;
  }
}

/** A rounded stone set into the ground: rings of `sides` drawn in to its crown, no two corners at one reach, flat on one shoulder. Wound outward, for the material of stones. */
export function boulder(b: Builder, rng: Rng, x: number, y: number, z: number, r: number, h: number, c: Rgb, sides = 6): void {
  const [turn, long, skew] = [rng() * TAU, span(rng, 1, 1.5), rng() * TAU];
  const rings = [[0.86, -0.12], [1, 0.3], [0.8, 0.72], [0.4, 0.97]] as const;
  const [ks, kc] = [Math.sin(skew), Math.cos(skew)];
  const at = rings.map(([rr, hh]) => Array.from({ length: sides }, (_, k): V => {
    const a = turn + (k / sides) * TAU;
    const q = r * rr * span(rng, 0.86, 1.12);
    const [u, v] = [Math.cos(a) * q * long, Math.sin(a) * q];
    return [x + u * kc - v * ks, y + h * (hh + (rng() - 0.5) * 0.12), z + u * ks + v * kc];
  }));
  const top: V = [x + (rng() - 0.5) * r * 0.3, y + h * span(rng, 0.98, 1.08), z + (rng() - 0.5) * r * 0.3];
  const tone = (i: number): Rgb => shade(c, 0.62 + 0.14 * i);
  const cl = at.map((ring, i) => ring.map(() => shade(tone(i), span(rng, 0.92, 1.08))));
  const face = (p: V, q: V, s: V, cp: Rgb, cq: Rgb, cs: Rgb): void => b.stoneFace(p, q, s, cp, cq, cs, [x, y, z]);
  for (let i = 0; i + 1 < at.length; i++) {
    for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides;
      face(at[i][k], at[i + 1][n], at[i][n], cl[i][k], cl[i + 1][n], cl[i][n]);
      face(at[i][k], at[i + 1][k], at[i + 1][n], cl[i][k], cl[i + 1][k], cl[i + 1][n]);
    }
  }
  const last = at.length - 1;
  for (let k = 0; k < sides; k++) face(at[last][k], top, at[last][(k + 1) % sides], cl[last][k], shade(c, 1.08), cl[last][(k + 1) % sides]);
}

/** A crystal or a splinter: five flat sides drawn in to a point set off its axis, standing from the ground at a lean. */
export function splinter(b: Builder, rng: Rng, x: number, y: number, z: number, r: number, h: number, c: Rgb): void {
  const [lx, lz] = [(rng() - 0.5) * h * 0.9, (rng() - 0.5) * h * 0.9];
  const [turn, neck] = [rng() * TAU, span(rng, 0.55, 0.8)];
  const at = (t: number, k: number, q: number): V => [x + lx * t + Math.cos(turn + k * 1.2566) * r * q, y - 0.03 + h * t, z + lz * t + Math.sin(turn + k * 1.2566) * r * q];
  const tip: V = [x + lx + (rng() - 0.5) * r, y + h, z + lz + (rng() - 0.5) * r];
  for (let k = 0; k < 5; k++) {
    const n = (k + 1) % 5;
    const [low, high] = [shade(c, span(rng, 0.5, 0.75)), shade(c, span(rng, 0.85, 1.2))]; // each facet its own light
    const [p, q, s, t] = [at(0, k, 1), at(neck, k, 0.82), at(neck, n, 0.82), at(0, n, 1)];
    b.stoneFace(p, q, s, low, high, high, [x, y, z]);
    b.stoneFace(p, s, t, low, high, low, [x, y, z]);
    b.stoneFace(q, tip, s, high, shade(high, 1.15), high, [x, y, z]);
  }
}
