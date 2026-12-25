/**
 * A hovering body is struck where it is drawn (2026-12-08; the author: "the Hitboxes should only be exactly where the body is"):
 * render/creatureViews.ts draws a body `hoverOf` metres above its ground, and systems/hurtParts.ts raises its parts as far, so a
 * blade swung under it at the ground misses and one at its drawn height meets it.
 */
import { describe, expect, it } from 'vitest';
import { hoverOf } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { partsGap, partsNow } from '../src/systems/hurtParts';
import { foePlaces, measureFoe } from './foeRuns';

describe('a hovering body is struck where it is drawn', () => {
  it('the Haunter of the Dark: its parts stand its hover above the ground, as it is drawn', () => {
    for (const id of ['haunter_of_the_dark']) { // (the Light-Being from Algol, also aloft, is bodiless and keeps its capsule: data/hurt/policy.ts)
      const g = createGame();
      const e = spawnCreature(g, id, { x: 40, z: 40, yaw: 0 })!;
      const hover = hoverOf(g.ecs.c.brain.get(e));
      expect(hover, id).toBeGreaterThan(0);
      const lifted = partsNow(g, e)!;
      const caps = Array.from(lifted.caps.slice(0, lifted.n * 7));
      const ys = (c: number[]): number[] => c.flatMap((_, i) => (i % 7 === 1 || i % 7 === 4 ? [c[i]] : []));
      g.ecs.c.brain.get(e)!.hover = 0; // the same body on its ground: its parts stand exactly the hover lower
      const grounded = Array.from(partsNow(g, e)!.caps.slice(0, lifted.n * 7));
      ys(caps).forEach((y, i) => expect(y - ys(grounded)[i], id).toBeCloseTo(hover, 6));
    }
  });

  it('a blade swung at its drawn height meets the Haunter, and one swung under its body at the ground passes under it', () => {
    const g = createGame();
    const e = spawnCreature(g, 'haunter_of_the_dark', { x: 40, z: 40, yaw: 0 })!;
    const parts = partsNow(g, e)!;
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < parts.n; i++) {
      const o = i * 7;
      low = Math.min(low, parts.caps[o + 1] - parts.caps[o + 6], parts.caps[o + 4] - parts.caps[o + 6]);
      high = Math.max(high, parts.caps[o + 1] + parts.caps[o + 6], parts.caps[o + 4] + parts.caps[o + 6]);
    }
    const mid = (low + high) / 2;
    expect(partsGap(g, e, { x: 36, y: mid, z: 40 }, { x: 44, y: mid, z: 40 }, 2)).toBe(0);
    if (low > 0.2) expect(partsGap(g, e, { x: 36, y: low - 0.15, z: 40 }, { x: 44, y: low - 0.15, z: 40 }, 2)!).toBeGreaterThan(0);
  });

  // 2026-12-25: the Mi-Go flew over Yuggoth at two metres, its legs drawn up out of the cane's reach: one took fifty seconds to fell and two could not be beaten.
  it('an ordinary enemy that flies in some realms is no harder to reach in the air than on its feet', () => {
    const flyers = foePlaces().filter((f) => f.flies && f.count === 1);
    expect(flyers.map((f) => f.key)).toContain('mi_go@yuggoth');
    for (const f of flyers) {
      const seconds = (flies: boolean): number => measureFoe({ ...f, flies }, 'masher', 4).reduce((sum, o) => sum + o.seconds, 0) / 4;
      expect(seconds(true), f.key).toBeLessThan(seconds(false) * 1.6);
    }
  });
});
