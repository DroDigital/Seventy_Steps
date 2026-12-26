import { afterEach, expect, it, vi } from 'vitest';
import { createAudioEngine } from '../src/render/audio/engine';

/** The world's bed and scores are put by under a film, whose own bed has a bus of its own (render/audio/engine.ts `setAside`). */

afterEach(() => vi.unstubAllGlobals());

it('puts the world’s bed and scores by for a film, and brings them back after it', () => {
  const param = () => ({ value: 1, setTargetAtTime(v: number) { this.value = v; }, setValueAtTime() {}, cancelScheduledValues() {} });
  const node = (): Record<string, unknown> => ({ gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), connect: (n: unknown) => n, disconnect() {} });
  class Context {
    currentTime = 0;
    state = 'running';
    destination = node();
    createGain = node;
    createWaveShaper = node;
    createBiquadFilter = node;
    createDynamicsCompressor = node;
  }
  vi.stubGlobal('AudioContext', Context);
  vi.stubGlobal('addEventListener', () => undefined);
  const e = createAudioEngine(1, { music: 0.8, sfx: 1, ambience: 0.6 });
  e.start();
  const levels = (): number[] => [e.bed, e.score, e.film].map((n) => (n as GainNode).gain.value);
  expect(levels()).toEqual([0.6, 0.8, 0.6]);
  e.setAside(true);
  expect(levels()).toEqual([0, 0, 0.6]);
  e.setHush(0.5);
  expect(levels()[0]).toBe(0); // (a dread felt meanwhile does not bring it back)
  expect(e.hushed).toBe(1);
  e.setHush(0);
  e.setAside(false);
  expect(levels()).toEqual([0.6, 0.8, 0.6]);
});
