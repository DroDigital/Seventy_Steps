/** The sounds drawn in code, each by its name (render/audio/drawnSounds.ts, 2026-12-28): the very drawings, made once, by whichever thread comes first. */
import { describe, expect, it, vi } from 'vitest';
import { HEARTH } from '../src/data/lightSounds';
import { bedTexture, GENERATED_BEDS } from '../src/render/audio/bedTextures';
import { DRAWN_SOUNDS, drawSound, keepSound, RAIN_RATE, soundOf } from '../src/render/audio/drawnSounds';
import { flameTexture } from '../src/render/audio/hearthTexture';
import { dropTexture, washTexture } from '../src/render/audio/rainTexture';
import { engineTexture, wheelTexture } from '../src/render/audio/rideTextures';

describe('the drawn sounds', () => {
  it('are what each player of them used to draw for itself', () => {
    for (const id of GENERATED_BEDS) expect(drawSound(`bed:${id}`)).toEqual([bedTexture(id)]);
    for (const ground of ['dirt', 'road', 'stone', 'water'] as const) expect(drawSound(`wheel:${ground}`)).toEqual([wheelTexture(ground)]);
    for (const n of [1, 2, 3, 4] as const) expect(drawSound(`engine:${n}`)).toEqual([engineTexture(n)]);
    const { rate, seconds } = HEARTH.texture;
    for (const kind of ['fire', 'torch', 'lamp'] as const) expect(drawSound(`flame:${kind}`)).toEqual([flameTexture(HEARTH.flames[kind], rate, seconds, HEARTH.level)]);
    for (const [name, drawn] of [['rain:wash', washTexture(RAIN_RATE, 7, 1)], ['rain:drops', dropTexture(RAIN_RATE, 9, 11, 1)], ['rain:shower', dropTexture(RAIN_RATE, 11, 34, 2)]] as const)
      expect(drawSound(name)).toEqual([drawn.left, drawn.right]);
    expect(DRAWN_SOUNDS).toHaveLength(GENERATED_BEDS.length + 4 + 4 + 3 + 3);
  }, 30_000);

  it('are given as they came, let go of once given, and drawn where they are wanted first', () => {
    const samples = [new Float32Array(3)];
    keepSound('engine:1', samples);
    expect(soundOf('engine:1')).toBe(samples);
    const own = soundOf('engine:1');
    expect(own).not.toBe(samples); // (it lies in the sound card's memory by then: drawn again, should another ask)
    expect(own[0]!.length).toBeGreaterThan(1000);
    soundOf('engine:2');
    const late = [new Float32Array(3)];
    keepSound('engine:2', late); // it comes too late: nobody will want it, and it is not held on to
    expect(soundOf('engine:2')).not.toBe(late);
  });
});

describe('those who play them', () => {
  it('lay them in the sound card\'s memory at the rate they were drawn for', async () => {
    const made: [number, number, number][] = [];
    const node = (): Record<string, unknown> => ({ connect: (to: unknown) => to, start: () => undefined, stop: () => undefined, gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), detune: param() });
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
    const ctx = {
      sampleRate: 44100, currentTime: 0, destination: node(),
      createBuffer: (channels: number, length: number, rate: number) => (made.push([channels, length, rate]), { getChannelData: () => new Float32Array(length), copyToChannel: () => undefined }),
      createGain: node, createBiquadFilter: node, createBufferSource: node, createStereoPanner: node, createOscillator: node, createChannelSplitter: node, createChannelMerger: node, createDelay: node, createWaveShaper: node,
    };
    const { createWeatherBed } = await import('../src/render/audio/weatherBed');
    const engine = { ctx, bed: node(), onStart: (f: (c: unknown) => void) => f(ctx) };
    const sampler = { get: () => null, load: () => Promise.resolve(null), buffer: () => null, onLoad: () => undefined, has: () => false };
    createWeatherBed(engine as never, sampler as never).set('rain', 1, false);
    expect(made.filter(([, , rate]) => rate === RAIN_RATE).map(([channels]) => channels)).toEqual([2, 2, 2]);
  });
});
