/** Turns all the colours on somebody's own page (the tall man's: filmCast.ts), before anything else is painted on it. Render only. */

import type * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import type { Rgb } from '../palette';

/** `tint`: what each colour becomes. */
export function dyed(skin: FigureSkin, tint: (colour: Rgb) => Rgb): void {
  const texture = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture;
  const rgba = new Uint8Array(texture.image.data as Uint8Array); // (the texture is this figure's; its bytes may be the model's)
  const known = new Map<number, Rgb>();
  for (let i = 0; i < rgba.length; i += 4) {
    const colour = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    let its = known.get(colour);
    if (!its) known.set(colour, (its = tint([rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255]).map((c) => Math.round(255 * Math.min(1, Math.max(0, c)))) as unknown as Rgb));
    [rgba[i], rgba[i + 1], rgba[i + 2]] = its;
  }
  texture.image.data = rgba;
  texture.needsUpdate = true;
}
