/**
 * What the game reads from a file is read once for the whole page, by whoever asks first: while the menu is made ready (ui/ready.ts), by a page of it, or as the world is made (main.ts). Where that failed (a
 * line that was down for a moment) the next to ask has it read again. The drawn creatures and the flames kept the failure instead, and no game could be begun until the page was loaded anew (2026-12-30).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const read = vi.hoisted(() => vi.fn());
vi.mock('../src/render/sprites/reviewed', () => ({ loadReviewedArt: read }));
vi.mock('../src/render/sprites/atlas', () => ({ atlasBuilder: () => ({ step: () => ({ pages: [] }), progress: 1 }) }));

const DOWN = new Error('the line was down');
beforeEach(() => {
  vi.resetModules(); // (a page anew)
  read.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe('the drawn creatures (ui/loading.ts)', () => {
  const ART = { manifest: { entities: {} } };

  it('are read once, however many ask', async () => {
    read.mockResolvedValue(ART);
    const { creatureArt, spriteAtlas } = await import('../src/ui/loading');
    const [a, b, c] = await Promise.all([creatureArt(), spriteAtlas(), creatureArt()]);
    expect([a, b.reviewed, c]).toEqual([ART, ART, ART]);
    expect(await creatureArt()).toBe(a);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('are read again where that failed: the menu was made ready without them, and the game begun from it has them', async () => {
    read.mockRejectedValueOnce(DOWN).mockResolvedValue(ART);
    const { creatureArt, spriteAtlas } = await import('../src/ui/loading');
    const both = [spriteAtlas(), creatureArt()]; // (they wait for the same reading)
    for (const one of both) await expect(one).rejects.toBe(DOWN);
    expect(read).toHaveBeenCalledTimes(1);
    expect((await spriteAtlas()).reviewed).toBe(ART);
    expect(await creatureArt()).toBe(ART);
    expect(read).toHaveBeenCalledTimes(2);
  });
});

describe('the flames (render/fireBook.ts), as the world asks for them (render/assets.ts)', () => {
  it('are read again where that failed, and once they are there no more', async () => {
    const { asset } = await import('../src/render/assets');
    const { FIRE_PAGES_UNIFORM } = await import('../src/render/fireBook');
    const none = FIRE_PAGES_UNIFORM.value;
    vi.stubGlobal('DecompressionStream', class {
      constructor() {
        throw DOWN;
      }
    });
    await expect(asset('fires')).rejects.toBe(DOWN);
    vi.unstubAllGlobals();
    await asset('fires');
    const there = FIRE_PAGES_UNIFORM.value;
    expect(there).not.toBe(none);
    await asset('fires');
    expect(FIRE_PAGES_UNIFORM.value).toBe(there);
  });
});
