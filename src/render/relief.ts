/** Relief in metres. Only repeating opaque masonry uses alpha as a height channel.
 * Keep the original RGBA generator intact for the tools that read opaque textures. */
import { edgePx } from './textureMasonry';
import { TEXTURE_SIZE, type TextureKind } from './textures';

export const RELIEF: Partial<Record<TextureKind, number>> = {
  stone: 0.036, slab: 0.022, brick: 0.018, cobble: 0.04,
};

const clamp = (x: number): number => Math.max(0, Math.min(1, x));

export function packHeight(pixels: Uint8Array, kind: TextureKind): void {
  if (!RELIEF[kind]) return;
  // Stones, flags and setts have dark joints. Normalise against each tile's mean
  // so its tint and seed do not change the depth of a joint.
  const luma = (i: number): number => (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) * 0.25;
  let total = 0;
  for (let i = 0; i < pixels.length; i += 4) total += luma(i);
  const mean = Math.max(1, total * 4 / pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    let h = clamp((luma(i) / mean - 0.44) * 1.32);
    if (kind === 'brick') {
      // Here the mortar is pale. Use the running bond from textureMasonry.brick.
      const y = (Math.floor(i / 4 / TEXTURE_SIZE) + 0.5) * 16 / TEXTURE_SIZE;
      const x = ((i / 4) % TEXTURE_SIZE + 0.5) * 8 / TEXTURE_SIZE + (Math.floor(y) % 2) * 0.5;
      const joint = Math.min(edgePx(x % 1, 16), edgePx(y % 1, 8));
      h = clamp((joint - 0.5) * 0.8) * (0.9 + h * 0.1);
    }
    pixels[i + 3] = Math.round(255 * h);
  }
}
