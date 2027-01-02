/**
 * The land's sites are planned when they are wanted, a piece at a time (world/placements.ts, 2026-12-30). One file asked for all of them as it was loaded:
 * most of a second before the game had begun to make itself ready, in one piece, and under Rosetta more than six minutes.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('the plan of the land', () => {
  beforeEach(() => vi.resetModules());

  it('is asked for by no file as it is loaded', async () => {
    const files = { ...import.meta.glob('../src/systems/**/*.ts'), ...import.meta.glob('../src/world/**/*.ts'), ...import.meta.glob('../src/data/**/*.ts') };
    expect(Object.keys(files).length).toBeGreaterThan(200);
    await Promise.all(Object.values(files).map((load) => load()));
    expect((await import('../src/world/placements')).layoutStep()).toBe(false); // (it would be whole already)
  });

  it('is the same made in pieces as in one go, and whoever wants it half made has the rest at once', async () => {
    const inOne = (await import('../src/world/placements')).worldLayout();
    vi.resetModules();
    const { layoutStep, worldLayout } = await import('../src/world/placements');
    let steps = 1;
    while (steps < 20 && !layoutStep()) steps++;
    expect(steps).toBe(20); // (there are many of them, and it is not whole yet)
    const half = worldLayout();
    expect(layoutStep()).toBe(true);
    expect(worldLayout()).toBe(half);
    const plain = ({ signs, gates, tomes, arenas, spawns, pads, dream, errors, dungeons }: typeof half): string => JSON.stringify({ signs, gates, tomes, arenas, spawns, pads, dream, errors, dungeons: dungeons.map((d) => [d.layout.def.id, d.parts.length, d.decor, d.outside]) });
    expect(plain(half) === plain(inOne)).toBe(true);
  });
});
