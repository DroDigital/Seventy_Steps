/** The afflictions', the oils' and a hold's sounds (2026-12-29): each at the level of its class, and one for all there is. */

import { describe, expect, it } from 'vitest';
import { AFFLICTION_IDS, ON_HIM } from '../src/data/afflictions';
import { AIL_BEATS, AIL_ENDS, AIL_MIX, AIL_TAKES, BITES, GRIPS, HOLD_CLOSES, HOLD_ENDS, WRENCH } from '../src/data/ailSounds';
import { EFFECT_SETS } from '../src/data/effectSets';
import { recordedAs } from '../src/data/effectTag';
import { HOLD_STYLES } from '../src/data/holdStyles';
import '../src/data/recordedAs';
import { SAMPLE_SETS } from '../src/data/samples';
import type { Layer, Sound } from '../src/data/sounds';
import { render } from './soundRender';

const at = (sound: Sound, k: number): Sound => sound.map((l): Layer => ({ ...l, gain: l.gain * k }));

function level(name: string, sound: Sound, gain: number, [lo, hi]: readonly [number, number], peak = -5): void {
  const r = render(at(sound, gain));
  expect(r.rms, `${name} is heard`).toBeGreaterThan(lo);
  expect(r.rms, `${name} is not too loud`).toBeLessThan(hi);
  expect(r.peak, `${name} peaks`).toBeLessThan(peak);
}

describe('the afflictions heard', () => {
  it('one taking hold is as plain as a blow, a hurt that wears on is as soft as a footfall, and its end is a breath', () => {
    for (const id of AFFLICTION_IDS) {
      level(`${id} takes hold`, AIL_TAKES[id], AIL_MIX.takes, [-34, -20]);
      level(`${id} ends`, AIL_ENDS[id], AIL_MIX.ends, [-46, -27], -10);
      if (AIL_BEATS[id]) level(`a hurt of ${id}`, AIL_BEATS[id]!, AIL_MIX.beats, [-50, -31], -14);
      expect(!!AIL_BEATS[id], `${id} is heard as it hurts, if it goes on hurting`).toBe(ON_HIM[id].second > 0);
    }
  });

  it('a weak place struck cracks, a blow turned knocks, neither over the blow itself', () => {
    for (const [id, s] of Object.entries(BITES)) level(id, s, AIL_MIX.bite, [-36, -20]);
  });

  it('a hold closes with recordings that are there, for every kind, is wrenched at, and is come out of', () => {
    expect(SAMPLE_SETS.coatStrain).toBeDefined();
    for (const style of HOLD_STYLES) {
      const { grip, gain } = HOLD_CLOSES[style];
      const recording = recordedAs(GRIPS[grip]);
      expect(recording && EFFECT_SETS[recording.id], `${style}: ${grip}`).toBeDefined();
      level(`${style} closes`, GRIPS[grip], gain, [-34, -19]);
    }
    level('a wrench', WRENCH, AIL_MIX.wrench, [-36, -22]);
    for (const [how, s] of Object.entries(HOLD_ENDS)) level(how, s, AIL_MIX.out, [-38, -22]);
  });
});
