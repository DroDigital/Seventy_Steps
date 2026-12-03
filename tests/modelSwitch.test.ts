/**
 * The creatures' models behind one switch (docs/CREATURE_MODELS.md): sprites until models are asked for, and the quality ladder's
 * rung choosing their detail and shadows. Out of creatureModels.test.ts, which keeps the models themselves.
 */

import { describe, expect, it } from 'vitest';
import { LADDER, MODEL_RUNGS, modelQuality } from '../src/render/autoQuality';
import { MODELS, readModelSwitch } from '../src/render/models/modelSwitch';

describe('the one switch', () => {
  it('sprites, until models are asked for', () => {
    readModelSwitch(new URLSearchParams(''), false);
    expect(MODELS.on).toBe(false);
    readModelSwitch(new URLSearchParams('models'), false);
    expect(MODELS.on).toBe(true);
    readModelSwitch(new URLSearchParams('spawn=ghoul'), true);
    expect([MODELS.on, MODELS.filter]).toEqual([true, 'nearest']);
    readModelSwitch(new URLSearchParams('spawn=ghoul&models=off'), true);
    expect(MODELS.on).toBe(false);
    readModelSwitch(new URLSearchParams('models=bilinear'), false);
    expect([MODELS.on, MODELS.filter]).toEqual([true, 'bilinear']);
    readModelSwitch(new URLSearchParams(''), false);
  });

  it('the quality ladder chooses their detail and their shadows', () => {
    expect(MODEL_RUNGS).toHaveLength(LADDER.length);
    expect(modelQuality(1.6)).toEqual({ detail: 1, shadows: true });
    expect(modelQuality(2)).toEqual({ detail: 1, shadows: true }); // a sharper picture is no lower rung
    expect(modelQuality(0.8).shadows).toBe(false);
    for (let i = 1; i < MODEL_RUNGS.length; i++) expect(MODEL_RUNGS[i].detail).toBeLessThan(MODEL_RUNGS[i - 1].detail);
  });
});
