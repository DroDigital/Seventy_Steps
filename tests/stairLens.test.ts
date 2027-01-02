/** The lens on the Stairs of Slumber (2027-01-02; systems/stairLens.ts): it draws back as the walls go, and comes in for a foe, for a talk and under a roof. */

import { beforeAll, describe, expect, it } from 'vitest';
import { SLUMBER } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import { stairLens } from '../src/systems/stairLens';
import { worldLayout } from '../src/world/placements';

const { lens } = SLUMBER.gulf;
const rooms = worldLayout().dungeons.find((d) => d.layout.def.id === 'slumber')!.layout.rooms;

describe('the lens on the stairs', () => {
  let g: Game;
  const stand = (id: string): void => { const r = rooms.find((q) => q.def.id === id)!; Object.assign(g.ecs.c.transform.get(g.player.id)!.pos, { x: r.x, y: r.level + r.rise / 2, z: r.z }); };
  const after = (seconds: number): number => { let out = 0; for (let i = 0; i < seconds * 60; i++) out = stairLens(g, 1 / 60); return out; };
  beforeAll(() => { g = createGame(); });

  it('hangs where it always does in the temple and in the cavern', () => {
    for (const id of ['threshold', 'cavern']) { stand(id); expect(after(20), id).toBe(0); }
  });

  it('is drawn back by degrees, the whole of it once nothing is left about the steps', () => {
    const reach = ['light_2', 'deep_2', 'deep_4', 'deep_9'].map((id) => { stand(id); return after(30); });
    for (let i = 1; i < reach.length; i++) expect(reach[i]!).toBeGreaterThanOrEqual(reach[i - 1]! - 1e-3);
    expect(reach[3]!).toBeCloseTo(lens.back, 2);
    expect(reach[0]!).toBeLessThan(lens.back * 0.3);
  });

  it('goes out slowly and comes in sooner, for whoever is spoken to', () => {
    stand('deep_9');
    after(30);
    g.player.listening = 1 as never;
    expect(after(1)).toBeLessThan(lens.back * 0.2);
    g.player.listening = null;
    expect(after(1)).toBeLessThan(lens.back * 0.5);
  });
});
