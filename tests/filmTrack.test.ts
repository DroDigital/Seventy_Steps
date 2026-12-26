import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFilmTrack } from '../src/render/audio/filmTrack';
import type { AudioEngine } from '../src/render/audio/engine';

/** 2026-12-26: a scene's sound is one recording that must stay beside the picture, whatever the film's frames do. A WebAudio that only remembers what was asked of it. */
interface Take {
  file: string;
  from: number; // the second of the recording it began at
  at: number; // the audio clock's second it began on
  ends: number;
}

let clock: { currentTime: number };
let takes: Take[];
let film: ReturnType<typeof createFilmTrack>;

const gain = () => ({ value: 1, setValueAtTime(v: number) { this.value = v; }, linearRampToValueAtTime(v: number) { this.value = v; }, cancelScheduledValues() {} });
const node = () => ({ connect: <T>(to: T): T => to, disconnect() {} });

beforeEach(async () => {
  takes = [];
  clock = { currentTime: 100 };
  const ctx = Object.assign(clock, {
    createGain: () => ({ ...node(), gain: gain() }),
    createBufferSource: () => {
      const take: Take = { file: '', from: -1, at: -1, ends: Infinity };
      return {
        ...node(),
        set buffer(b: { file: string }) { take.file = b.file; },
        start(_when: number, from: number) {
          [take.from, take.at] = [from, clock.currentTime];
          takes.push(take);
        },
        stop(at: number) { take.ends = Math.min(take.ends, at); },
      };
    },
    decodeAudioData: async (bytes: { file: string }) => ({ duration: 20, file: bytes.file }),
  });
  vi.stubGlobal('fetch', async (url: string) => ({ ok: true, arrayBuffer: async () => ({ file: url }) }));
  film = createFilmTrack({ ctx, film: node(), onStart: (f: (c: unknown) => void) => f(ctx) } as unknown as AudioEngine);
  await film.load(['train', 'ward']);
});
afterEach(() => void vi.unstubAllGlobals());

const on = (): Take[] => takes.filter((t) => t.ends > clock.currentTime + 0.2);
/** The film goes on for `secs`, a frame at a time, from second `at` of its scene. */
const run = (at: number, secs: number, frame = 1 / 30): number => {
  for (let t = 0; t < secs; t += frame) {
    clock.currentTime += frame;
    film.follow((at += frame));
  }
  return at;
};

describe('the sound of a film\'s scene', () => {
  it('begins with its scene and is left alone while the two keep together', () => {
    film.play('train');
    run(0, 5);
    expect(takes).toHaveLength(1);
    expect(takes[0]).toMatchObject({ from: 0, at: 100 });
    expect(takes[0].file).toContain('film/train');
  });

  it('is taken up again where the film is, once the film has been held', () => {
    film.play('train');
    const at = run(0, 2);
    clock.currentTime += 1; // a frame that took a second, of which the film went on by half
    film.follow(at + 0.5);
    expect(on()).toHaveLength(1);
    expect(on()[0].from).toBeCloseTo(at + 0.5);
  });

  it('is silent while the film waits, and goes on from there', () => {
    film.play('train');
    const at = run(0, 3);
    film.hold(true);
    clock.currentTime += 4;
    expect(on()).toHaveLength(0);
    film.follow(at);
    expect(on()).toHaveLength(0);
    film.hold(false);
    film.follow(at);
    expect(on().map((t) => t.from)).toEqual([at]);
  });

  it('goes on under the next scene where that comes in over it, and is gone where it was passed over', () => {
    film.play('train');
    run(0, 2);
    film.play('ward', true);
    run(0, 0.5);
    expect(on().map((t) => t.file).sort()).toEqual([expect.stringContaining('train'), expect.stringContaining('ward')]);
    film.play('train');
    clock.currentTime += 0.5;
    expect(on().filter((t) => t.file.includes('ward'))).toHaveLength(0);
  });
});
