/**
 * The creatures' models behind one switch (docs/CREATURE_MODELS.md): sprites until models are asked for, and the quality ladder's
 * rung choosing their detail and shadows. Out of creatureModels.test.ts, which keeps the models themselves.
 */

import { describe, expect, it } from 'vitest';
import { LADDER, MODEL_RUNGS, modelQuality } from '../src/render/autoQuality';
import { MODELS, readModelSwitch, showsModel } from '../src/render/models/modelSwitch';

describe('the one switch', () => {
  it('an approved creature as its model, the rest their sprites, until every model is asked for', () => {
    const [approved, waiting] = [{ asset: 'ghoul', approved: true }, { asset: 'ghoul' }];
    readModelSwitch(new URLSearchParams(''), false);
    expect([MODELS.on, MODELS.all, showsModel(approved), showsModel(waiting), showsModel(undefined)]).toEqual([true, false, true, false, false]);
    readModelSwitch(new URLSearchParams('models'), false);
    expect([MODELS.all, showsModel(waiting)]).toEqual([true, true]);
    readModelSwitch(new URLSearchParams('spawn=ghoul'), true);
    expect([MODELS.all, MODELS.filter]).toEqual([true, 'nearest']);
    readModelSwitch(new URLSearchParams('spawn=ghoul&models=off'), true);
    expect([MODELS.on, showsModel(approved), showsModel(waiting)]).toEqual([false, false, false]);
    readModelSwitch(new URLSearchParams('models=bilinear'), false);
    expect([MODELS.all, MODELS.filter]).toEqual([true, 'bilinear']);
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
