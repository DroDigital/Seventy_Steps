/** A body in the air through a blow's `aloft` frames (2026-12-04: the Hound's dive): a blade passes beneath it, a shot finds it, and it is drawn up there. */
import { describe, expect, it } from 'vitest';
import { ALOFT } from '../src/data/tuning';
import { ENTITIES } from '../src/data/registry';
import { aloftLift, hoverLift } from '../src/render/aloft';
import { startMove } from '../src/systems/actions';
import { createGame } from '../src/systems/game';
import { strike, type Blow } from '../src/systems/combat';
import { hoverOf } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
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

describe('a body that flies where it is (2026-12-21)', () => {
  const flyers = ENTITIES.map((d) => {
    const g = createGame();
    const e = spawnCreature(g, d.id, { x: 40, z: 40, yaw: 0 });
    return { id: d.id, br: e === null || e === undefined ? undefined : g.ecs.c.brain.get(e) };
  }).filter((f) => hoverOf(f.br) > 0);

  it('is drawn at its hover while it lives, a hand above or below it, and never still', () => {
    expect(flyers.map((f) => f.id)).toEqual(expect.arrayContaining(['night_gaunt', 'shantak', 'haunter_of_the_dark']));
    for (const { id, br } of flyers) {
      const seen = Array.from({ length: 60 }, (_, i) => hoverLift(br, i / 10, 7));
      for (const y of seen) expect(Math.abs(y - hoverOf(br)), id).toBeLessThanOrEqual(0.2); // (Phase 16a drew every living flyer at infinity: nobody saw one)
      expect(Math.max(...seen) - Math.min(...seen), id).toBeGreaterThan(0.3);
    }
  });

  it('bobs no more half a second after it dies, with no leap as it does, and one that goes on the ground is not lifted', () => {
    const { br } = flyers.find((f) => f.id === 'night_gaunt')!;
    expect(hoverLift(br, 0.7, 7, 0)).toBeCloseTo(hoverLift(br, 0.7, 7), 9);
    expect(hoverLift(br, 3, 7, 0.5)).toBe(hoverOf(br));
    expect(hoverLift(br, 3, 7, 40)).toBe(hoverOf(br));
    for (let f = 0; f < 40; f++) expect(Math.abs(hoverLift(br, f / 60, 7, f / 60) - hoverLift(br, (f + 1) / 60, 7, (f + 1) / 60)), `frame ${f}`).toBeLessThan(0.03);
    expect(hoverLift(undefined, 1, 7)).toBe(0);
  });
});
