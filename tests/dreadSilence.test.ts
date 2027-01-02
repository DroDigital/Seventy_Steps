/**
 * No horror calls across the dream into the silence about the thing in the night sky, nor for a good while after it (2027-01-02, docs/OUTSIDENESS.md 4.3; render/audio/dread.ts `AFTER_SILENCE`).
 * In the first recording that was made of the running game afterwards a colossus sang, twenty-three seconds after the last star had gone out, and it was as if the sky had answered.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { ANY_NIGHT } from '../src/data/claimHush';
import { ZONES } from '../src/data/tuning';
import { AFTER_SILENCE, createDread } from '../src/render/audio/dread';
import type { AudioEngine } from '../src/render/audio/engine';
import { CLAIM_QUIET } from '../src/render/claimQuiet';
import { createWorldGame } from '../src/systems/game';

afterEach(() => void Object.assign(CLAIM_QUIET, ANY_NIGHT));

describe('the vast ones, heard from far off', () => {
  it('hold their peace from the moment it sets out until long after it is over, and are heard again then', () => {
    const g = createWorldGame();
    const [id] = [...g.ecs.c.fight].find(([e]) => g.ecs.c.body.get(e)!.height >= ZONES.height)!;
    const at = g.ecs.c.transform.get(id)!.pos;
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    Object.assign(me, { x: at.x + 90, z: at.z });
    const calls: number[] = [];
    let t = 0;
    const dread = createDread({ setHush: () => undefined } as unknown as AudioEngine, g, () => void calls.push(t));
    const hear = (seconds: number): number => {
      const before = calls.length;
      for (const end = t + seconds; t < end; t += 0.1) dread.update(t, false);
      return calls.length - before;
    };
    expect(hear(300)).toBeGreaterThan(2);
    CLAIM_QUIET.calls = 0;
    expect(hear(130)).toBe(0);
    Object.assign(CLAIM_QUIET, ANY_NIGHT);
    expect(hear(AFTER_SILENCE - 1)).toBe(0);
    expect(hear(300)).toBeGreaterThan(2);
  });
});
