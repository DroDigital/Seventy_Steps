/**
 * The creatures' models behind one switch (docs/CREATURE_MODELS.md): sprites until models are asked for, and the quality ladder's
 * rung choosing their detail and shadows. Out of creatureModels.test.ts, which keeps the models themselves.
 */

import { describe, expect, it } from 'vitest';
import { LAMP_SHADOWS } from '../src/data/fxTuning';
import { LADDER, LAMP_RUNGS, lampQuality, MODEL_RUNGS, modelQuality, PLANT_RUNGS, plantQuality } from '../src/render/autoQuality';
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

  it('and how many lamps throw shadows, and how much of them is drawn afresh in a frame (2026-12-28)', () => {
    expect(LAMP_RUNGS).toHaveLength(LADDER.length);
    expect(lampQuality(1.6)).toEqual({ most: LAMP_SHADOWS.count, budget: LAMP_SHADOWS.budget });
    expect(lampQuality(2.4)).toEqual(lampQuality(1.6));
    for (let i = 1; i < LAMP_RUNGS.length; i++) for (const k of ['most', 'budget'] as const) expect(LAMP_RUNGS[i][k]).toBeLessThan(LAMP_RUNGS[i - 1][k]);
    expect(lampQuality(0.8).most).toBeGreaterThanOrEqual(3); // no fewer than there were before every light threw them
  });

  it('and how far the growth of the land is drawn in full (2027-01-02)', () => {
    expect(PLANT_RUNGS).toHaveLength(LADDER.length);
    expect(plantQuality(1.6)).toEqual({ reach: 1, shadows: true });
    expect(plantQuality(2.4)).toEqual(plantQuality(1.6));
    expect(plantQuality(0.8).shadows).toBe(false);
    for (let i = 1; i < PLANT_RUNGS.length; i++) expect(PLANT_RUNGS[i].reach).toBeLessThan(PLANT_RUNGS[i - 1].reach);
  });
});
