/**
 * The page of raw flesh a cut face is drawn with (docs/IMPACT.md §7; built by stumpCap.ts): one for each matter and blood. Across it stand eight stages of the
 * blood coming up in the wound, down it a limb cut through, a neck, what has no bone, and the small things (a bone's side and its end, a sinew, the
 * inside of the skin). Painted here, texel by texel, as a cut limb lies in life. Pure: no Three.js.
 */

import { BLOOD, isWet, type BloodKind } from '../../data/gore';
import type { Matter } from '../../data/impact';
import { CUTAWAY, STUMP, type Cutaway } from '../../data/stumpTuning';
import type { Flesh } from './flesh';

/** The page: `cell` texels to one face, so many stages across, and what lies in its rows. */
export const PAGE = { cell: 32, stages: STUMP.fresh.length, rows: { limb: 0, neck: 1, soft: 2, bits: 3 }, width: 32 * STUMP.fresh.length, height: 128 } as const;
export type FaceRow = 'limb' | 'neck' | 'soft';
export type Bit = 'shaft' | 'end' | 'sinew' | 'inside';
const BITS: Readonly<Record<Bit, readonly [number, number]>> = { shaft: [0, 0], end: [16, 0], sinew: [0, 16], inside: [16, 16] };

/** Where on the page (0..1) a point of a face lies: `x`, `y` from its middle, -1..1 to its edge. */
export const onFace = (row: FaceRow, x: number, y: number): [number, number] => [(16 + 15 * x) / PAGE.width, (PAGE.rows[row] * 32 + 16 + 15 * y) / PAGE.height];
/** The same for one of the small things: `x`, `y` 0..1 across its patch. */
export const onBit = (bit: Bit, x: number, y: number): [number, number] => [(BITS[bit][0] + 1 + 14 * x) / PAGE.width, (PAGE.rows.bits * 32 + BITS[bit][1] + 1 + 14 * y) / PAGE.height];

type Rgb = [number, number, number];
const mix = (a: readonly number[], b: readonly number[], k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const by = (a: readonly number[], k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const hash = (x: number, y: number, s: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const ease = (t: number): number => t * t * (3 - 2 * t);
const noise = (x: number, y: number, s: number): number => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  const [a, b, c, d] = [hash(i, j, s), hash(i + 1, j, s), hash(i, j + 1, s), hash(i + 1, j + 1, s)];
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
};

/** The bundles of muscle in a limb, and in a neck (its front is up): their middles, -1..1. */
const LIMB = [[0.02, 0.5], [0.48, 0.16], [0.34, -0.42], [-0.3, -0.46], [-0.5, 0.12]] as const;
const NECK = [[0.6, 0.3], [-0.6, 0.3], [0.5, -0.3], [-0.5, -0.3], [0.2, -0.66], [-0.2, -0.66], [0, 0.72]] as const;
/** The vessels that are cut across: where, and how wide; the first of each pair an artery, that stands open. */
const PIPES: Readonly<Record<FaceRow, readonly (readonly [x: number, y: number, r: number])[]>> = {
  limb: [[0.16, 0.24, 0.085], [-0.18, 0.2, 0.07]], neck: [[0.36, 0.3, 0.1], [-0.36, 0.3, 0.1], [0.52, 0.12, 0.08], [-0.52, 0.12, 0.08]], soft: [[0.3, 0.1, 0.07], [-0.24, -0.2, 0.07]],
};

/** The bundle of muscle that lies at (x, y) of a face, and how far that is from the seam to the next (so that what is built and what is painted agree). `rag`: how the seam wanders there. */
export function bundleAt(row: FaceRow, x: number, y: number, rag = 0): [which: number, seam: number] {
  let [near, next, which] = [9, 9, 0];
  (row === 'neck' ? NECK : LIMB).forEach(([a, b], k) => {
    const d = Math.hypot(x - a, y - b) + rag;
    if (d < near) [next, near, which] = [near, d, k];
    else if (d < next) next = d;
  });
  return [which, next - near];
}

/** What lies at (x, y) of a face before any blood is on it, and how readily blood lies there (0: the bone and the fat stay pale longest). */
function flesh(row: FaceRow, m: Cutaway, x: number, y: number, u: number, v: number): [rgb: Rgb, takes: number] {
  const s = Math.hypot(x, y);
  const grain = hash(u, v, 3);
  const rag = (noise(u / 3.3, v / 3.3, 5) - 0.5) * 0.09;
  const rind = m.rind * (0.35 + 1.5 * noise(x * 1.9 + 7, y * 1.9 + 3, 31)); // (nowhere as thick as next to it)
  const inner = 1 - rind;
  if (s > 1 - rind * 0.22 + rag * 0.3) return [by(m.skin, 0.8 + 0.3 * grain), 0.45];
  if (s > inner + rag) return [by(mix(m.fat, m.seam, 0.55 * noise(u / 2, v / 2, 9)), 0.78 + 0.36 * noise(u / 1.6, v / 1.6, 1)), 0.36]; // (in small lobes)
  if (s > inner - 0.05 + rag) return [by(m.seam, 0.95 + 0.1 * grain), 0.4];
  if (row === 'soft') { // no bone: strands that run out from one cord in the middle
    if (s < 0.13) return [by(m.hard, 0.95), 0.2];
    const ray = Math.sin(Math.atan2(y, x) * 9 + rag * 30) * 0.5 + 0.5;
    return [mix(by(m.meat, 0.85 + 0.3 * grain), m.pale, 0.55 * ray * (0.4 + 0.6 * s)), 0.55];
  }
  if (row === 'neck') {
    const pipe = Math.hypot(x, y - 0.42); // the windpipe, open, in its ring of gristle
    if (pipe < 0.13) return [[0.03, 0.02, 0.018], 0];
    if (pipe < 0.2) return [by(mix(m.hard, m.seam, 0.35), 0.95 + 0.1 * grain), 0.15];
    if (Math.hypot(x * 0.55, y - 0.15) < 0.06) return [by(m.meat, 0.45), 0.4]; // the gullet, shut to a slit behind it
  }
  const [which, seam] = bundleAt(row, x, y, rag * 0.6);
  if (seam < 0.055) return [by(m.seam, 0.7 + 0.2 * grain), 0.5];
  const tone = 0.82 + 0.3 * hash(which, 1, 8);
  return [by(mix(m.meat, m.pale, 0.62 * grain * noise(u / 1.8, v / 1.8, which + 11)), tone), 0.62];
}

/** Blood over it, as far as it has come up at `stage` (0..1): what the blade drew across it, then from the vessels outward and in the hollows first. */
function bloodied(rgb: Rgb, takes: number, blood: readonly number[], stage: number, well: number, u: number, v: number): Rgb {
  const lies = 0.55 * noise(u / 4.2, v / 4.2, 21) + 0.25 * noise(u / 1.7, v / 1.7, 23) + 0.2 * hash(u, v, 25);
  const drawn = 0.5 * Math.max(0, noise((u + v * 0.3) / 9, (v - u * 0.2) / 1.3, 29) - 0.35); // (in long streaks)
  const deep = stage * 1.3 + takes * 0.42 + well + drawn - 0.5 - lies;
  const [low, mid, most] = [...blood].sort((a, b) => a - b).map(Math.sqrt);
  const k = 0.45 + 0.4 * stage; // a film of it: what lies under shows through, in its colour (its least hue drawn up to the next, or pale fat under red would be orange)
  const stained = rgb.map((c, i) => c * (0.94 + ((Math.sqrt(blood[i]) === low ? low + (mid - low) * 0.75 : Math.sqrt(blood[i])) / (most || 1) - 1) * k)) as Rgb;
  if (deep <= 0) return stained;
  return mix(stained, by(blood, 0.98 - 0.3 * hash(u, v, 27)), Math.min(0.94, 0.35 + deep * 2));
}

const made = new Map<string, Uint8Array>();
/** The page of a matter that bleeds so: RGBA, `PAGE.width` by `PAGE.height`; alpha 0, as nothing of it shines of itself. */
export function fleshPage(matter: Matter, spilt: BloodKind): Uint8Array {
  const key = `${matter}:${spilt}`;
  const had = made.get(key);
  if (had) return had;
  const m = CUTAWAY[matter];
  const out = new Uint8Array(PAGE.width * PAGE.height * 4);
  const blood = BLOOD[spilt === 'none' ? 'dark' : spilt];
  const wet = isWet(spilt);
  const put = (x: number, y: number, rgb: Rgb): void => rgb.forEach((c, k) => { out[(y * PAGE.width + x) * 4 + k] = Math.round(255 * Math.min(1, Math.max(0, c))); });
  for (let c = 0; c < PAGE.stages; c++) {
    const stage = wet ? STUMP.blood[c] : 0;
    const old = c < 6 ? blood : mix(blood, by(blood, 0.5), (c - 5) * 0.4); // (it clots, and darkens)
    for (const row of ['limb', 'neck', 'soft'] as const) for (let v = 0; v < 32; v++) for (let u = 0; u < 32; u++) {
      const [x, y] = [(u - 15.5) / 15, (v - 15.5) / 15];
      const s = Math.max(1, Math.hypot(x, y));
      const [rgb, takes] = flesh(row, m, x / s, y / s, u, v);
      let well = 0;
      let at = rgb;
      for (const [a, b, r] of PIPES[row]) {
        const d = Math.hypot(x - a, y - b);
        well = Math.max(well, 0.75 * stage * (1 - d / 0.55));
        if (d < r) at = d < r * 0.55 ? by(blood, 0.4) : mix(m.pale, m.seam, 0.5);
      }
      put(c * 32 + u, PAGE.rows[row] * 32 + v, wet ? bloodied(at, takes, old, stage, well, u, v) : at);
    }
    for (let v = 0; v < 16; v++) for (let u = 0; u < 16; u++) {
      const [x, y] = [(u - 7.5) / 7, (v - 7.5) / 7];
      const s = Math.hypot(x, y);
      const g = hash(u, v, 41);
      const foot = 1 - v / 15; // (the shaft stands on v 0)
      const shaft = by(m.hard, 0.8 + 0.22 * noise(u / 1.3, v / 5, 43));
      put(c * 32 + u, 96 + v, wet ? mix(shaft, by(old, 1.3), Math.min(0.92, (foot * 1.1 - 0.12 + stage * 0.6) * (0.5 + 0.9 * noise(u / 2, v / 3, 45)))) : by(shaft, 0.75 + 0.25 * (1 - foot)));
      const end = s > 0.62 ? by(m.hard, 0.92 + 0.14 * g) : by(mix(m.marrow, m.fat, 0.3 * g), 0.8 + 0.3 * g);
      put(c * 32 + 16 + u, 96 + v, wet ? mix(end, by(old, 1.25), s > 0.62 ? (0.25 + stage * 0.6) * noise(u / 2.2, v / 2.2, 53) : Math.min(0.9, 0.3 + stage)) : end);
      const sinew = by(mix(m.seam, m.hard, 0.45), 0.85 + 0.3 * noise(u / 1.2, v / 6, 47));
      put(c * 32 + u, 112 + v, wet ? mix(sinew, by(old, 1.4), 0.25 + 0.55 * stage * noise(u / 2, v / 2, 49)) : sinew);
      const inside = by(mix(m.fat, m.skin, 0.4), 0.85 + 0.25 * g);
      put(c * 32 + 16 + u, 112 + v, wet ? mix(inside, by(old, 1.4), 0.3 + 0.6 * stage * noise(u / 2.4, v / 2.4, 51)) : inside);
    }
  }
  made.set(key, out);
  return out;
}

/** Lets the blood of cut `k` (counted from one) of a half come up to stage `to`: its raw face is moved along the page. Whether anything moved. (Never a whole model's: those are its batch's own arrays.) */
export function redden(flesh: Flesh, k: number, to: number): boolean {
  const was = flesh.stages[k - 1];
  if (was === undefined || was === to) return false;
  const at = (stage: number): number => Math.round((stage * 65535) / PAGE.stages);
  const by = at(to) - at(was);
  const uv = flesh.carried.uv.data;
  for (let v = 0; v < flesh.verts; v++) if (flesh.cut[v] === k) uv[v * 2] += by;
  flesh.stages[k - 1] = to;
  return true;
}

/** The stage the blood stands at, so many seconds after the cut. */
export function stageAt(seconds: number): number {
  let k = 0;
  while (k + 1 < STUMP.fresh.length && seconds >= STUMP.fresh[k + 1]) k++;
  return k;
}
