/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): switched on, the atlas makes its sets a row at a time within each frame's budget
 * (render/reliefAtlas.ts `reliefTick`), never all at once on the frame a material asks; a layer not yet made is level, so it draws as no
 * relief; and the set made over many frames is the very set made at once.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { holdRelief, layerOf as laidIn, reliefFinish, reliefHeld, reliefIsOn, reliefSlot, reliefStats, reliefTick, reliefUniforms, setRelief } from '../src/render/reliefAtlas';
import { reliefSet } from '../src/render/reliefMaps';
import { generateTexture, RELIEF_SIZE } from '../src/render/textures';

const LAYER = RELIEF_SIZE * RELIEF_SIZE * 4; // (2027-01-01: a photographed ground's form has twice the texels of a painted one's, which is laid in its layer twice as large)
const layerOf = (i: number): Uint8Array => (reliefUniforms.uReliefMaps.value.image.data as Uint8Array).slice(i * LAYER, (i + 1) * LAYER);

describe('surface relief made off the frame (2026-12-20)', () => {
  afterAll(() => setRelief(false));

  it('promises a layer at once and makes it over several frames, each within its budget', () => {
    setRelief(true);
    const made = reliefStats.made;
    const colour = generateTexture('cobble', 31); // as the material's map has it already
    const slot = reliefSlot('cobble', 31, () => colour)!;
    expect(reliefStats.pending).toBe(1);
    expect(reliefStats.made).toBe(made); // asked for, not made on the frame that asked

    const level = layerOf(slot[0]);
    for (let o = 0; o < LAYER; o += 4) expect([level[o], level[o + 1], level[o + 2], level[o + 3]]).toEqual([128, 128, 128, 255]); // (the form at its top: the parallax moves nothing)

    const budget = 1;
    const ticks: number[] = [];
    while (reliefStats.pending > 0 && ticks.length < 10_000) {
      const start = performance.now();
      reliefTick(budget);
      ticks.push(performance.now() - start);
    }
    expect(reliefStats.pending).toBe(0);
    expect(ticks.length).toBeGreaterThan(8); // spread over frames: the set is some tens of milliseconds of work
    const median = [...ticks].sort((a, b) => a - b)[Math.floor(ticks.length / 2)];
    expect(median).toBeLessThan(budget + 2); // a frame's share is its budget and one row's step (the median: a loaded runner's pauses aside)
    expect(layerOf(slot[0])).toEqual(laidIn(reliefSet('cobble', 31, colour)!.data));
  });

  it('keeps a hold until it is let go, so the setting does not take back the debug panel or ?relief (2026-12-21)', () => {
    expect(reliefHeld()).toBe(null);
    holdRelief(false);
    expect([reliefHeld(), reliefIsOn()]).toEqual([false, false]);
    holdRelief(true);
    expect([reliefHeld(), reliefIsOn()]).toEqual([true, true]);
    holdRelief(null); // let go: the switch stays as it was until main.ts follows the setting again
    expect([reliefHeld(), reliefIsOn()]).toEqual([null, true]);
  });

  it('makes nothing while switched off, and the sets asked for so far when switched on', () => {
    setRelief(false);
    const slot = reliefSlot('dirt', 9, () => generateTexture('dirt', 9))!;
    expect(reliefTick(100)).toBe(0);
    expect(reliefFinish()).toBe(0); // (asked at the end of every wait under the veil, whatever the setting)
    expect(reliefStats.pending).toBe(0);
    setRelief(true);
    expect(reliefStats.pending).toBe(1);
    expect(reliefFinish()).toBe(1);
    expect(layerOf(slot[0])).toEqual(laidIn(reliefSet('dirt', 9, generateTexture('dirt', 9))!.data));
  });
});
