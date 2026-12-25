/** A horror's change of phase is told by its body every time its fight comes to it (render/bossPhaseFx.ts): one met again after a fall or a chase given up is met whole. */

import { afterEach, describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import type { BodyCue } from '../src/data/bodyCues';
import { PHASE_FX } from '../src/data/bossPhaseFx';
import { createBossPhaseFx } from '../src/render/bossPhaseFx';
import { MODEL_STEPS } from '../src/render/models/modelSteps';
import { resetFight } from '../src/systems/bossFight';
import { bossGame, engage } from './bossHelpers';

const ACT = 430; // frames: longer than any change's act
const own = new Set<Entity>();
afterEach(() => {
  for (const id of own) MODEL_STEPS.own.delete(id);
  own.clear();
});

/** The first change of `id`'s phase that has cues told by the frame, gone through by a fight begun `times` times over: how many were let go each time. `between`: whether a picture is drawn between two of them. */
function told(id: string, times: number, between: boolean): number[] {
  const b = bossGame(id);
  engage(b);
  own.add(b.boss);
  MODEL_STEPS.own.add(b.boss);
  let n = 0;
  let time = 0;
  const fx = createBossPhaseFx(b.g, { begin: (_id: Entity, _cue: BodyCue) => void n++, update: () => undefined });
  const phase = PHASE_FX[id]!.find((q) => 'frame' in q)!.into ?? 1;
  return Array.from({ length: times }, (_, go) => {
    n = 0;
    b.fight.frames = 600 + go * 40;
    Object.assign(b.fight, { engaged: true, phase, phasedAt: b.fight.frames });
    for (let f = 0; f < ACT; f++) {
      fx.update((time += 1 / 60));
      b.fight.frames++;
    }
    resetFight(b.g, b.boss, b.fight);
    if (between) fx.update((time += 1 / 60));
    return n;
  });
}

const timed = Object.keys(PHASE_FX).filter((id) => PHASE_FX[id]!.some((q) => 'frame' in q));

describe('the cues of a change of phase', () => {
  it('come again, all of them, in a fight begun anew', () => {
    expect(timed.length).toBeGreaterThan(3);
    for (const id of timed) {
      const [first, second, third] = told(id, 3, true);
      expect(first, id).toBeGreaterThan(0);
      expect([second, third], id).toEqual([first, first]);
    }
  });
  it('come again though no picture was drawn between the two fights', () => {
    const [first, second] = told('edward_hutchinson', 2, false);
    expect(second).toBe(first);
  });
});
