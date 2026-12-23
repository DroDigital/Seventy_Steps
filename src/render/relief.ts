/** Relief in metres for the parallax drawn while the surface relief is off (render/shaders/parallax.ts): opaque masonry alone, its height in its alpha.
 * Keep the original RGBA generator intact for the tools that read opaque textures. */
import { formField } from './reliefForm';
import { texelsOf, type TextureKind } from './textures';

export const RELIEF: Partial<Record<TextureKind, number>> = {
  stone: 0.036, slab: 0.022, brick: 0.018, cobble: 0.04, hewn: 0.012, rubble: 0.04, basalt: 0.03, octa: 0.022, rosette: 0.022, keyed: 0.024, wrack: 0.036, elder: 0.026, frieze: 0.03,
};

/** Writes the kind's own form (2026-12-23: it was guessed from how bright its colour is) into the alpha of its pixels. */
export function packHeight(pixels: Uint8Array, kind: TextureKind, seed: number): void {
  const form = RELIEF[kind] ? formField(kind, seed, texelsOf(kind)) : null;
  form?.forEach((h, i) => { pixels[i * 4 + 3] = Math.round(255 * h); });
}
