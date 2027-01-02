/**
 * What stands farther out than a journey waits for (2026-12-28): the sites that touch none of the nine chunks about one are counted by themselves
 * (render/worldScene.ts `farther`), and how far a place keeps from the ground others have taken is told as before, sooner (world/sitePads.ts `clearOf`).
 */
import { describe, expect, it } from 'vitest';
import { createWorldScene } from '../src/render/worldScene';
import { worldLayout } from '../src/world/placements';
import { signPlace } from '../src/systems/checkpoints';
import { clearOf, padDistance } from '../src/world/sitePads';
import { WORLD } from '../src/data/tuning';

describe('the making of the world about an arrival', () => {
  it('tells what is near from what stands farther out, until both are made', () => {
    const { x, z } = signPlace('innsmouth_square')!.rest;
    const world = createWorldScene();
    expect([world.pending, world.waiting(x, z), world.farther(x, z)]).toEqual([0, 0, 0]); // (nothing is asked for yet)
    world.update(x, z, 0);
    const far = world.farther(x, z);
    expect(far).toBeGreaterThan(0);
    expect(world.waiting(x, z) + far).toBeLessThanOrEqual(world.pending); // (the rest are the chunks farther out)
    world.ensureNear(x, z);
    expect(world.waiting(x, z)).toBe(0);
    expect(world.farther(x, z)).toBe(far); // (none of them was made with what is near)
    for (let i = 0; world.pending > 0 && i < 4000; i++) world.update(x, z, 1000);
    expect([world.pending, world.farther(x, z)]).toEqual([0, 0]);
  }, 60_000);

  it('counts none of them near a place that only their mist reaches', () => {
    const { x, z } = signPlace('innsmouth_square')!.rest;
    const world = createWorldScene();
    world.update(x, z, 0);
    const away = x + WORLD.chunk * 40;
    expect(world.waiting(away, z)).toBe(0); // (nothing of that country is asked for)
    expect(world.farther(away, z)).toBeGreaterThanOrEqual(world.farther(x, z));
  }, 60_000);
});

describe('whether a place is clear of ground that is taken', () => {
  it('is what the distance to its edge says, for every place on the map and about each of them', () => {
    const { pads } = worldLayout();
    expect(pads.some((p) => p.kind === 'shape')).toBe(true);
    let [asked, clear] = [0, 0];
    for (const p of pads) {
      const [x, z] = p.kind === 'circle' ? [p.x, p.z] : p.kind === 'rect' ? [(p.rect.x0 + p.rect.x1) / 2, (p.rect.z0 + p.rect.z1) / 2] : [(p.shape.bounds.x0 + p.shape.bounds.x1) / 2, (p.shape.bounds.z0 + p.shape.bounds.z1) / 2];
      for (let i = 0; i < 48; i++) {
        const [way, out] = [i * 2.399963, (i % 12) ** 2 * 1.3];
        for (const m of [0, 1, 5, 14]) {
          const at = [x + Math.cos(way) * out, z + Math.sin(way) * out] as const;
          const is = padDistance(p, ...at) > m;
          if (clearOf(p, ...at, m) !== is) throw new Error(`${p.kind} at ${x}, ${z}: ${at} by ${m}`);
          asked++;
          if (is) clear++;
        }
      }
    }
    expect(asked).toBeGreaterThan(5000);
    expect(clear / asked).toBeGreaterThan(0.2);
    expect(clear / asked).toBeLessThan(0.9);
  });
});
