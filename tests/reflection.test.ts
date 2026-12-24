/**
 * The sea's mirror is sized from the picture it is drawn for (2026-12-08: it was a fixed 200 × 113 at every resolution
 * setting, so a low setting paid for more than it showed and a high one was stretched).
 */
import { describe, expect, it } from 'vitest';
import { createReflection } from '../src/render/reflection';
import { worldUniforms } from '../src/render/worldMaterial';

describe('the sea reflection', () => {
  it('is half the picture it is drawn for', () => {
    const reflection = createReflection();
    const image = (worldUniforms.uReflect.value as unknown as { image: { width: number; height: number } }).image;
    reflection.setSize(640, 360);
    expect([image.width, image.height]).toEqual([320, 180]); // the default picture
    reflection.setSize(320, 180);
    expect([image.width, image.height]).toEqual([160, 90]); // a lower resolution setting
  });
});
