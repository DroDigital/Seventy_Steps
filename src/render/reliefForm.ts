/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): a texture's form as height, 0..1 at each texel, read from the very structure its colour
 * is drawn from and never from its paint (stains, lichen, a painted shadow). Pure: no Three.js.
 *  - the procedural kinds give it from their own fields, a `…Form` beside each colour (textureMasonry, textureGround, textureInterior,
 *    textureLibrary, and textures.ts for rock and flesh);
 *  - a kind drawn from a PS1 pattern (stone, slab, wood; textures.ts `psx`) gives it from the pattern's brightness, smoothed within its edges and with the
 *    light its artist painted in taken out (`patternForm`): the joints are what is dark, but a lit upper edge is not a higher one.
 * Each field is made a row at a time (`formSteps`, a generator that yields after each row), so the atlas can make it over a few frames.
 */
import { drain } from '../core/slicer';
import { PSX_SIZE } from '../data/psxDetail';
import { barkForm } from './textureBark';
import { dirtForm, grassForm, gravelForm, leavesForm, mudForm, rotForm, sandForm, snowForm } from './textureGround';
import { crag, cyclops, flag, fungus, lattice, lava, mere, setts, sinew } from './textureGroundFar';
import { panelForm, plasterForm, tileForm } from './textureInterior';
import { libraryCrestForm, libraryRunnerForm, parquetForm } from './textureLibrary';
import { brickForm, clapboardForm, cobbleForm, shingleForm } from './textureMasonry';
import { fleshForm, PSX_KINDS, psxJoints, psxPattern, psxStart, rockForm, TEXTURE_SIZE, type TextureKind } from './textures';

type Form = (u: number, v: number, seed: number) => number;

const FORMS: Partial<Record<TextureKind, Form>> = {
  cobble: cobbleForm, brick: brickForm, clapboard: clapboardForm, shingle: shingleForm, rock: rockForm, flesh: fleshForm,
  plaster: plasterForm, panel: panelForm, tile: tileForm, parquet: parquetForm, libraryCrest: libraryCrestForm, libraryRunner: libraryRunnerForm,
  dirt: dirtForm, grass: grassForm, mud: mudForm, rot: rotForm, sand: sandForm, snow: snowForm, gravel: gravelForm, leaves: leavesForm, bark: barkForm,
  flag: flag.form, cyclops: cyclops.form, lattice: lattice.form, lava: lava.form, fungus: fungus.form, sinew: sinew.form, mere: mere.form, crag: crag.form, setts: setts.form,
};

/** Which kinds have a form to read. */
export function hasForm(kind: TextureKind): boolean {
  return !!FORMS[kind] || !!PSX_KINDS[kind];
}

const wrap = (i: number, n: number): number => ((i % n) + n) % n;

function percentile(values: Float32Array, p: number): number {
  const sorted = Float32Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))];
}

/** A pattern smoothed within its edges: each texel the mean of its 5 x 5 neighbours, weighted by nearness and by likeness of brightness. */
function* bilateral(src: Float32Array, n: number, space: number, range: number): Generator<void, Float32Array> {
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++, yield) {
    for (let x = 0; x < n; x++) {
      const c = src[y * n + x];
      let [sum, weight] = [0, 0];
      for (let j = -2; j <= 2; j++) {
        for (let i = -2; i <= 2; i++) {
          const s = src[wrap(y + j, n) * n + wrap(x + i, n)];
          const w = Math.exp(-(i * i + j * j) / (2 * space * space) - ((s - c) * (s - c)) / (2 * range * range));
          sum += s * w;
          weight += w;
        }
      }
      out[y * n + x] = sum / weight;
    }
  }
  return out;
}

/** The difference across a texel along x (dx 1) or y (dx 0), wrapped: half the step from the texel before to the one after. */
function across(src: Float32Array, n: number, alongX: boolean): Float32Array {
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      out[y * n + x] = alongX
        ? (src[y * n + wrap(x + 1, n)] - src[y * n + wrap(x - 1, n)]) * 0.5
        : (src[wrap(y + 1, n) * n + x] - src[wrap(y - 1, n) * n + x]) * 0.5;
    }
  }
  return out;
}

/**
 * The light an artist paints into a pattern shows as a lean across its joints: the texels on one side of a dark joint brighter than those on
 * the other. A height read from brightness would carry it as a joint that slopes one way. Along each axis the share `k` of the slope taken
 * out is the one that leaves the joints, on average, level across: H - k dH, with k = E[dH] / E[d dH] over the joints (the darkest fifth).
 * Returns the two shares found, for the report.
 */
function* unpaintSteps(h: Float32Array, n: number): Generator<void, { height: Float32Array; k: [number, number] }> {
  const joint = percentile(h, 0.2);
  yield;
  const k: [number, number] = [0, 0];
  let out = h;
  for (const [axis, alongX] of [[0, true], [1, false]] as const) {
    const d = across(out, n, alongX);
    const dd = across(d, n, alongX);
    yield;
    let [a, b] = [0, 0];
    for (let i = 0; i < n * n; i++) if (h[i] <= joint) { a += d[i]; b += dd[i]; }
    const share = Math.abs(b) > 1e-6 ? Math.max(-1.5, Math.min(1.5, a / b)) : 0;
    k[axis] = share;
    out = out.map((v, i) => v - share * d[i]);
    yield;
  }
  return { height: out, k };
}
export const unpaint = (h: Float32Array, n: number): { height: Float32Array; k: [number, number] } => drain(unpaintSteps(h, n));

interface PatternForm { height: Float32Array; k: [number, number] }
const patterns = new Map<string, PatternForm>();

/** A PS1 pattern's form, 0..1 over its 64 x 64 texels: brightness, smoothed within its edges, its painted light taken out, levelled. */
export function* patternSteps(name: string): Generator<void, PatternForm> {
  let found = patterns.get(name);
  if (!found) {
    const pat = psxPattern(name);
    const lum = Float32Array.from(pat, (v) => v / 100);
    const { height, k } = yield* unpaintSteps(yield* bilateral(lum, PSX_SIZE, 1, 0.15), PSX_SIZE);
    yield;
    const [lo, hi] = [percentile(height, 0.05), percentile(height, 0.95)];
    const level = height.map((v) => Math.min(1, Math.max(0, (v - lo) / Math.max(hi - lo, 1e-6))));
    found = { height: level, k };
    patterns.set(name, found);
  }
  return found;
}
export const patternForm = (name: string): PatternForm => drain(patternSteps(name));

/** Texels from `t` to the nearest of `lines` (texel positions of a 128-texel tile, a joint's middle), wrapped about the tile. */
function toLine(t: number, lines: readonly number[]): number {
  let d = Infinity;
  for (const l of lines) {
    const a = Math.abs(t - l) % TEXTURE_SIZE;
    d = Math.min(d, a, TEXTURE_SIZE - a);
  }
  return d;
}

/** How a kind drawn from a PS1 pattern is read: by its brightness alone (the default), or by the joints that run its whole length. */
export interface JointRead {
  width: number; // texels either side of a joint's middle that slope down into it
  faces: number; // the share of the pattern's brightness kept over the faces between (its mottle and grain are mostly paint)
  floor?: number; // 2026-12-21: the share of the width that is the joint's flat floor, a slot with steep walls and not a V (0: a V)
  tilt?: number; // 2026-12-21: how far each face between the joints leans its own way, as a share of the form (a flag laid not quite level)
}

/** The cell between the joints `lines` (sorted, a repeat of TEXTURE_SIZE) that `t` lies in: its index (the last for the one across the wrap) and where in it, -1..1. */
function cellOf(t: number, lines: readonly number[]): [index: number, at: number] {
  const n = lines.length;
  if (n === 0) return [0, ((t / TEXTURE_SIZE) * 2) - 1];
  let i = n - 1;
  for (let k = 0; k < n; k++) if (lines[k] <= t) i = k;
  const from = t < lines[0] ? lines[n - 1] - TEXTURE_SIZE : lines[i];
  const to = t < lines[0] ? lines[0] : i + 1 < n ? lines[i + 1] : lines[0] + TEXTURE_SIZE;
  return [t < lines[0] ? n - 1 : i, ((t - from) / Math.max(to - from, 1e-6)) * 2 - 1];
}

/** A face's own lean, -1..1 on each axis, from its cell and the seed (the same at either end of a cell across the wrap). */
function leanOf(ix: number, iy: number, seed: number): [number, number] {
  const h = (k: number): number => {
    const x = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7 + k * 19.3) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  };
  return [h(1), h(2)];
}

/**
 * The form of `kind` with `seed` at each texel of a `size` square texture (row-major, as generateTexture lays its pixels), or null. With
 * `joints`, a pattern's form is its faces, flat but for a share of what its brightness reads, sunk along the joints that run its whole
 * length (textures.ts `psxJoints`): a flag's mottle and a plank's knots are painted, its joints are cut.
 */
export function* formSteps(kind: TextureKind, seed: number, size = TEXTURE_SIZE, invert = false, joints?: JointRead): Generator<void, Float32Array | null> {
  const out = new Float32Array(size * size);
  const form = FORMS[kind];
  const pattern = PSX_KINDS[kind];
  if (form) {
    for (let y = 0; y < size; y++, yield) for (let x = 0; x < size; x++) out[y * size + x] = form((x + 0.5) / size, (y + 0.5) / size, seed);
    let [lo, hi] = [Infinity, -Infinity];
    for (let i = 0; i < out.length; i++) {
      if (out[i] < lo) lo = out[i];
      if (out[i] > hi) hi = out[i];
    }
    yield;
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / Math.max(hi - lo, 1e-6);
    yield;
  } else if (pattern) {
    // as psx() lays it: the texture's texel at 128 shows the pattern's ((x + ox) % 64, (y + oy) % 64)
    const { height } = yield* patternSteps(pattern);
    const [ox, oy] = psxStart(pattern, seed);
    const lines = joints && psxJoints(kind, seed);
    for (let y = 0; y < size; y++, yield) {
      for (let x = 0; x < size; x++) {
        const [tx, ty] = [((x + 0.5) / size) * TEXTURE_SIZE, ((y + 0.5) / size) * TEXTURE_SIZE];
        const read = height[((Math.floor(ty) + oy) % PSX_SIZE) * PSX_SIZE + ((Math.floor(tx) + ox) % PSX_SIZE)];
        if (!joints || !lines) {
          out[y * size + x] = read;
          continue;
        }
        const d = Math.min(toLine(tx, lines.x), toLine(ty, lines.y));
        const floor = joints.width * (joints.floor ?? 0);
        const t = Math.min(1, Math.max(0, (d - floor) / Math.max(joints.width - floor, 1e-6)));
        const tilt = joints.tilt ?? 0;
        let lean = 0;
        if (tilt > 0) {
          const [[ix, u], [iy, v]] = [cellOf(tx, lines.x), cellOf(ty, lines.y)];
          const [a, b] = leanOf(ix, iy, seed);
          lean = tilt * (0.5 + 0.25 * (u * a + v * b)); // (0..tilt: a flag's corner up, the one across it down)
        }
        out[y * size + x] = (1 - joints.faces - tilt + joints.faces * read + lean) * t * t * (3 - 2 * t);
      }
    }
  } else return null;
  return invert ? out.map((v) => 1 - v) : out;
}
export const formField = (kind: TextureKind, seed: number, size = TEXTURE_SIZE, invert = false, joints?: JointRead): Float32Array | null =>
  drain(formSteps(kind, seed, size, invert, joints));
