import { describe, expect, it } from 'vitest';
import { IMPACT_SETS } from '../src/data/impactSamples';
import { fileOf, type SampleSetId } from '../src/data/samples';
import type { AudioEngine } from '../src/render/audio/engine';
import { createImpactEar } from '../src/render/audio/impactEar';
import type { Sampler } from '../src/render/audio/sampler';

describe('the ear of hits and shots (render/audio/impactEar.ts)', () => {
  it('finds the recordings of every set where they lie, sfx or made: from 2026-12-31 to 2027-01-01 it looked for the shot in the wrong folder, and the oscillators were heard', () => {
    for (const [id, set] of Object.entries(IMPACT_SETS)) {
      const loaded = new Set(set.files.map(fileOf));
      const sampler = { buffer: (file: string) => (loaded.has(file) ? {} : null) } as unknown as Sampler;
      const zero = { x: 0, y: 0, z: 0 };
      const ear = createImpactEar({ e: {} as AudioEngine, sampler, listener: zero, right: zero, occlusion: { occludedAt: () => ({}) as never } });
      expect(ear.ready(id as SampleSetId), id).toBe(true);
    }
  });
});
