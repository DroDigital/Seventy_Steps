/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): a texture's form as height, 0..1 at each texel, read from the very structure its colour
 * is drawn from and never from its paint (stains, lichen, a painted shadow). Pure: no Three.js.
 * A painted kind has it from its tile, where each stone, board and tuft was laid with its height (render/groundPaint.ts, builtPaint.ts); the
 * rest from their own fields, a `…Form` beside each colour. (2026-12-23: stone, flags and planks were read from the brightness of a PS1 pattern.)
 * Each field is made a row at a time (`formSteps`, a generator that yields after each row), so the atlas can make it over a few frames.
 */
import { drain } from '../core/slicer';
import { isScan, SCANS } from '../data/groundScans';
import { scanHeight } from './groundScans';
import { barkForm } from './textureBark';
import { dirtForm, grassForm, gravelForm, leavesForm, mudForm, rotForm, sandForm, snowForm } from './textureGround';
import { libraryCrestForm, libraryRunnerForm } from './textureLibrary';
import { paintedForm, TEXTURE_SIZE, type TextureKind } from './textures';

type Form = (u: number, v: number, seed: number) => number;

const FORMS: Partial<Record<TextureKind, Form>> = {
  libraryCrest: libraryCrestForm, libraryRunner: libraryRunnerForm, bark: barkForm,
  dirt: dirtForm, grass: grassForm, mud: mudForm, rot: rotForm, sand: sandForm, snow: snowForm, gravel: gravelForm, leaves: leavesForm,
};
const formOf = (kind: TextureKind): Form | undefined => (isScan(kind) ? formOf(SCANS[kind].like) : paintedForm(kind) ?? FORMS[kind]);

/** Which kinds have a form to read. */
export const hasForm = (kind: TextureKind): boolean => !!formOf(kind);

/** The form of `kind` with `seed` at each texel of a `size` square texture (row-major, as generateTexture lays its pixels), 0 at its lowest and 1 at its highest, or null. */
export function* formSteps(kind: TextureKind, seed: number, size = TEXTURE_SIZE, invert = false): Generator<void, Float32Array | null> {
  const form = formOf(kind);
  if (!form) return null;
  const out = new Float32Array(size * size);
  const at: Form = isScan(kind) ? (u, v) => scanHeight(kind, u, v, size) ?? form(u, v, seed) : form; // (2026-12-31: a photographed ground has its height in its file)
  for (let y = 0; y < size; y++, yield) for (let x = 0; x < size; x++) out[y * size + x] = at((x + 0.5) / size, (y + 0.5) / size, seed);
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < out.length; i++) {
    if (out[i] < lo) lo = out[i];
    if (out[i] > hi) hi = out[i];
  }
  yield;
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / Math.max(hi - lo, 1e-6);
  yield;
  return invert ? out.map((v) => 1 - v) : out;
}
export const formField = (kind: TextureKind, seed: number, size = TEXTURE_SIZE, invert = false): Float32Array | null => drain(formSteps(kind, seed, size, invert));
