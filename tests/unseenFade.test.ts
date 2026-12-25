/**
 * An unseen body comes and goes by the dither (2026-12-12; render/unseenFade.ts, data/fxTuning.ts UNSEEN_FADE): nothing while unseen,
 * eased in as the powder takes, out as the dose wears off, and in again as it dies (the simulation forgets it was unseen); a body
 * with nothing unseen about it is whole, and one game's bodies are not another's.
 */
import { describe, expect, it } from 'vitest';
import { UNSEEN_FADE } from '../src/data/fxTuning';
import { unseenShown } from '../src/render/unseenFade';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';

describe('an unseen body shown', () => {
  it('is nothing unseen, eased in dusted and out as the dose wears off, never at once, and whole when it is forgotten', () => {
    const g = createWorldGame();
    const id = spawnCreature(g, 'ghoul', { x: 0, z: 0, yaw: 0 })!;
    expect(unseenShown(g, id, 0)).toBe(1);
    g.ecs.c.unseen.set(id, { revealed: 0 });
    expect(unseenShown(g, id, 1)).toBe(0);
    g.ecs.c.unseen.set(id, { revealed: 600 });
    const half = unseenShown(g, id, 1 + UNSEEN_FADE.in / 2);
    expect(half).toBeGreaterThan(0.3);
    expect(half).toBeLessThan(0.7);
    expect(unseenShown(g, id, 1 + UNSEEN_FADE.in)).toBeCloseTo(1, 6);
    g.ecs.c.unseen.set(id, { revealed: 0 });
    expect(unseenShown(g, id, 1 + UNSEEN_FADE.in + UNSEEN_FADE.out / 2)).toBeCloseTo(0.5, 5);
    expect(unseenShown(g, id, 9)).toBe(0);
    g.ecs.c.unseen.delete(id); // (it dies: seen whole)
    expect(unseenShown(g, id, 9 + UNSEEN_FADE.in / 2)).toBeLessThan(1);
    expect(unseenShown(g, id, 10)).toBeCloseTo(1, 6);
    const other = createWorldGame();
    expect(unseenShown(other, id, 0)).toBe(1); // another game's body of that id
  });
});
