import { describe, expect, it } from 'vitest';
import { worldLayout } from '../src/world/placements';

/** The lens of every arrival looks along the line from the horror to the investigator (render/cinemaPlan.ts), and the world stands still while it
 * plays: one that waits with its side to its own gate is met side on (2026-12-23, found on the Terraces of Yaddith). */
describe('a horror of the open world waits facing the way in to its ring', () => {
  const w = worldLayout();
  for (const a of w.arenas) it(a.bosses.join(', '), () => {
    for (const id of a.bosses) {
      const yaw = w.spawns.find((s) => s.id === `boss:${id}`)!.at.yaw;
      expect(Math.sin(yaw) * a.front.x + Math.cos(yaw) * a.front.z, id).toBeGreaterThan(0.99);
    }
  });
});
