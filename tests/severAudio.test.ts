import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { SEVER_MIX, SEVER_VOICE } from '../src/data/blowSounds';
import { IMPACT_SETS } from '../src/data/impactSamples';
import { SAMPLE_LEVELS } from '../src/data/sampleLevels';
import type { BlowLayer } from '../src/render/audio/blows';
import type { ImpactEar } from '../src/render/audio/impactEar';
import { createSeverAudio, severLayers } from '../src/render/audio/severAudio';
import { severedAt } from '../src/render/models/severings';

const at: V3 = { x: 1, y: 1, z: 2 };
const sets = (l: readonly BlowLayer[]): string[] => l.map((x) => x.set);

function heardBy(): { laid: { layers: readonly BlowLayer[]; gain: number; delay: number }[]; ear: ImpactEar } {
  const laid: { layers: readonly BlowLayer[]; gain: number; delay: number }[] = [];
  const ear = { ready: () => true, metres: () => 1, side: () => 0, lay: (layers: readonly BlowLayer[], _at: V3 | null, o: { gain?: number; delay?: number } = {}) => !!laid.push({ layers, gain: o.gain ?? 1, delay: o.delay ?? 0 }) } as unknown as ImpactEar;
  return { laid, ear };
}

describe('a limb cut through (docs/IMPACT.md §6 and §7: render/audio/severAudio.ts)', () => {
  it('every matter has its own, a bone is heard where there is one, and every take is there and credited by its level', () => {
    for (const matter of Object.keys(SEVER_VOICE) as (keyof typeof SEVER_VOICE)[]) {
      for (const inside of ['one', 'two', 'spine', 'none', 'horn'] as const) for (const across of [0.03, 0.1, 0.4]) {
        const l = severLayers({ matter, inside, across });
        expect(l[0]!.set, `${matter}, ${inside}`).toBe(inside === 'none' ? SEVER_VOICE[matter].soft : inside === 'horn' ? 'severDry' : SEVER_VOICE[matter].bone);
        expect(sets(l).includes('boneCrush'), `${matter}, ${inside}`).toBe(inside === 'spine');
        for (const x of l) {
          expect(x.gain, `${matter}: ${x.set}`).toBeGreaterThan(0.2);
          expect(x.gain, `${matter}: ${x.set}`).toBeLessThanOrEqual(1.4);
          expect(x.pitch, `${matter}: ${x.set}`).toBeGreaterThan(0.5);
          expect(x.pitch, `${matter}: ${x.set}`).toBeLessThan(1.5);
        }
      }
    }
    expect(new Set(Object.values(SEVER_VOICE).map((v) => v.bone)).size).toBe(4);
    for (const id of ['severFlesh', 'severSoft', 'severShell', 'severDry'] as const) for (const f of IMPACT_SETS[id].files) expect(SAMPLE_LEVELS[`sfx/${f}`], f).toBeDefined();
  });

  it('the thicker it is, the lower and the louder, with the weight of the stroke under it', () => {
    const [ear, arm, thigh] = [0.03, 0.1, 0.2].map((across) => severLayers({ matter: 'flesh', inside: 'one', across }));
    expect(ear![0]!.gain).toBeLessThan(arm![0]!.gain);
    expect(arm![0]!.gain).toBeLessThan(thigh![0]!.gain);
    expect(ear![0]!.pitch).toBeGreaterThan(arm![0]!.pitch);
    expect(arm![0]!.pitch).toBeGreaterThan(thigh![0]!.pitch);
    expect(sets(ear!)).not.toContain('blowBody');
    expect(sets(thigh!)).toContain('blowBody');
  });

  it('is heard once, as it is seen; two at one stroke one after the other, the thicker first; and what is long past not at all', () => {
    const { laid, ear } = heardBy();
    const audio = createSeverAudio(ear);
    audio.update(10);
    expect(laid).toEqual([]);
    severedAt({ time: 10, at, matter: 'flesh', inside: 'two', across: 0.08 });
    severedAt({ time: 10, at, matter: 'flesh', inside: 'spine', across: 0.2 });
    audio.update(10.01);
    expect(laid.length).toBe(2);
    expect(sets(laid[0]!.layers)).toContain('boneCrush');
    expect([laid[0]!.gain, laid[0]!.delay]).toEqual([1, 0]);
    expect(laid[1]!.gain).toBeLessThan(1);
    expect(laid[1]!.delay).toBeCloseTo(SEVER_MIX.apart);
    audio.update(10.02);
    expect(laid.length).toBe(2);
    severedAt({ time: 11, at, matter: 'flesh', inside: 'two', across: 0.08 });
    audio.update(14); // (the game was paused, or the picture stood)
    expect(laid.length).toBe(2);
  });
});
