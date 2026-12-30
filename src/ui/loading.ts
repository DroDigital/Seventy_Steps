/**
 * Loading (playtest round 10): Continue and New game held the page on black for seconds while the
 * world was made in one piece, the veil unable to draw a frame. Now the world is made in steps
 * (main.ts), a frame drawn between them, so the Elder Sign keeps breathing over the line that fills
 * beneath it. The sprite atlas is drawn a slice at a time; since 2026-12-28 it is whole before the
 * menu opens, with much else (ui/ready.ts).
 */

import { still } from '../core/jobs';
import { atlasBuilder, type AtlasBuilder, type SpriteAtlas } from '../render/sprites/atlas';
import { loadReviewedArt, type ReviewedArt } from '../render/sprites/reviewed';

const FRAME_MS = 28; // atlas drawing per frame while it is waited on
let reviewed: Promise<ReviewedArt> | undefined;
/** The author's drawn creatures, read by whoever asks first; again, where that failed (render/assets.ts `asset`, likewise). */
function artwork(made: (share: number) => void): Promise<ReviewedArt> {
  if (!reviewed) {
    reviewed = loadReviewedArt(made);
    reviewed.catch(() => (reviewed = undefined));
  }
  return reviewed;
}

/** Those, for a page that shows one (ui/beastView.ts): in a game they are there already. */
export const creatureArt = (): Promise<ReviewedArt> => artwork(() => {});

/** Resolves once the next frame has been drawn and shown (the veil with it), so the work after it does not hold that frame back. */
export const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

let atlas: AtlasBuilder | null = null;
const builder = (): AtlasBuilder => (atlas ??= atlasBuilder([]));

/** The sprite atlas, finished a frame's slice at a time; `made` hears how far along it is (0..1). */
export async function spriteAtlas(made: (share: number) => void = () => {}): Promise<SpriteAtlas> {
  const art = await artwork((share) => made(share * 0.85));
  const b = builder();
  for (;;) {
    const done = b.step(FRAME_MS);
    made(0.85 + b.progress * 0.15);
    if (done) return { ...done, reviewed: art };
    await still();
    await nextFrame();
  }
}
