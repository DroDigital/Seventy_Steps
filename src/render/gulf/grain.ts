/** How bright one of the world's pictures of a stone is, all in all (2027-01-02): what is cut of that stone elsewhere wears its grain, which is the picture beside that. Render only. */

import type { TextureKind } from '../textures';
import { createTexture } from '../worldMaterial';

const known = new Map<TextureKind, number>();

export function brightOf(kind: TextureKind): number {
  let much = known.get(kind);
  if (much === undefined) {
    const px = createTexture(kind, 1).image.data as Uint8Array;
    much = 0;
    for (let i = 0; i < px.length; i += 4) much += 0.3 * px[i]! + 0.59 * px[i + 1]! + 0.11 * px[i + 2]!;
    known.set(kind, much = Math.max(0.02, much / (px.length / 4) / 255));
  }
  return much;
}
