/** A body in the air through a blow's `aloft` frames (2026-12-04: the Hound's dive): a blade passes beneath it, a shot finds it, and it is drawn up there. */
import { describe, expect, it } from 'vitest';
import { ALOFT } from '../src/data/tuning';
import { aloftLift } from '../src/render/aloft';
import { startMove } from '../src/systems/actions';
import { strike, type Blow } from '../src/systems/combat';
import { bossGame, engage } from './bossHelpers';

const blade = (extra: Partial<Blow> = {}): Blow => ({ damage: 10, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, ...extra });

function diving(frame: number) {
  const b = bossGame('the_hound');
  engage(b);
  const a = b.g.ecs.c.actor.get(b.boss)!;
  startMove(a, 'hound_dive');
  a.frame = frame;
  return { ...b, a, window: a.moves.hound_dive.aloft! };
}

describe('the Hound\'s dive (2026-12-04)', () => {
  it('is in the air through its wind-up, and strikes on the ground', () => {
    const { a, window } = diving(0);
    expect(window[0]).toBeGreaterThan(0);
    expect(window[1]).toBeLessThanOrEqual(a.moves.hound_dive.hit!.window[0]);
    expect(window[1] - window[0]).toBeGreaterThanOrEqual(30); // long enough to see it up there, and to shoot it down
  });

  it('lets a blade pass beneath it while it is up, and a shot find it', () => {
    const up = diving(30);
    expect(strike(up.g, up.g.player.id, up.boss, blade())).toBe('dodged');
    expect(strike(up.g, up.g.player.id, up.boss, blade({ ranged: true, interrupts: true }))).toBe('interrupted'); // a shot brings it down
    const down = diving(60);
    expect(strike(down.g, down.g.player.id, down.boss, blade())).not.toBe('dodged');
  });

  it('is drawn up in the air, and down again before it strikes', () => {
    const { a, window } = diving(0);
    const at = (f: number): number => ((a.frame = f), aloftLift(a));
    expect(at(window[0])).toBe(0);
    expect(at(Math.round((window[0] + window[1]) / 2))).toBeCloseTo(ALOFT.height, 5);
    expect(at(window[1] - 1)).toBeLessThan(ALOFT.height / 2);
    expect(at(window[1])).toBe(0);
    for (let f = window[0]; f < window[1]; f++) expect(Math.abs(at(f + 1) - at(f)), `frame ${f}`).toBeLessThan(ALOFT.height / 3); // no leap between frames
  });
});
