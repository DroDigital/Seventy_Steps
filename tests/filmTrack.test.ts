import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFilmTrack } from '../src/render/audio/filmTrack';
import { createAudioEngine, type AudioEngine } from '../src/render/audio/engine';

/** 2026-12-26: a scene's sound is one recording that must stay beside the picture, whatever the film's frames do. A WebAudio that only remembers what was asked of it. */
interface Take {
  file: string;
  from: number; // the second of the recording it began at
  at: number; // the audio clock's second it began on
  ends: number;
}

let clock: { currentTime: number; state: AudioContextState };
let takes: Take[];
let film: ReturnType<typeof createFilmTrack>;

const gain = () => ({ value: 1, setValueAtTime(v: number) { this.value = v; }, linearRampToValueAtTime(v: number) { this.value = v; }, cancelScheduledValues() {} });
const node = () => ({ connect: <T>(to: T): T => to, disconnect() {} });

beforeEach(async () => {
  takes = [];
  clock = { currentTime: 100, state: 'running' };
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

  it('waits where a page is let sound nothing yet, and begins where the film is by then', () => {
    clock.state = 'suspended'; // (its clock stands)
    film.play('train');
    for (let at = 0; at < 3; at += 0.1) film.follow(at);
    expect(takes).toHaveLength(0);
    clock.state = 'running';
    film.follow(3);
    expect(on().map((t) => t.from)).toEqual([3]);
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

/** A node of a WebAudio that remembers what it was joined to, and what it was told. */
interface Joined {
  kind: string;
  to: Joined[];
  gain: { value: number };
}

describe('the world\'s sound under a film', () => {
  let engine: AudioEngine;
  let speakers: Joined;
  const param = () => ({ value: 1, setTargetAtTime(v: number) { this.value = v; }, setValueAtTime(v: number) { this.value = v; }, cancelScheduledValues() {} });
  const make = (kind: string): Joined => {
    const made = {
      kind, to: [] as Joined[], gain: param(), frequency: param(), Q: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(),
      connect(next: Joined) {
        made.to.push(next);
        return next;
      },
      disconnect() {},
    };
    return made;
  };
  /** What is gone through on the ways from `from` to the speakers, by kind. */
  const passes = (from: AudioNode | null | undefined): Set<string> => {
    const seen = new Set<Joined>();
    const go = (n: Joined): void => {
      if (seen.has(n)) return;
      seen.add(n);
      n.to.forEach(go);
    };
    go(from as unknown as Joined);
    expect(seen.has(speakers)).toBe(true);
    return new Set([...seen].map((n) => n.kind));
  };
  const levels = (...nodes: (AudioNode | null | undefined)[]): number[] => nodes.map((n) => (n as GainNode).gain.value);

  beforeEach(() => {
    speakers = make('speakers');
    class Context {
      currentTime = 0;
      state = 'running';
      destination = speakers;
      createGain = () => make('level');
      createWaveShaper = () => make('shaper');
      createBiquadFilter = () => make('filter');
      createDynamicsCompressor = () => make('limiter');
    }
    vi.stubGlobal('AudioContext', Context);
    vi.stubGlobal('addEventListener', () => undefined);
    engine = createAudioEngine(1, { music: 0.8, sfx: 0.9, ambience: 0.6 });
    engine.start();
  });

  it('colours the film with nothing that is done to the world: no failing mind, no muffle, no daze, and it does not go under with it', () => {
    for (const world of [engine.sfx, engine.bed, engine.placed, engine.score]) expect([...passes(world)]).toEqual(expect.arrayContaining(['shaper', 'filter']));
    expect([...passes(engine.film)].sort()).toEqual(['level', 'limiter', 'speakers']);
  });

  it('is put by, with what its places sound of and a journey\'s own; the film, the theme and the voices go on', () => {
    const world = (): number[] => levels(engine.bed, engine.placed, engine.score, engine.deep?.node);
    const heard = (): number[] => levels(engine.film, engine.music, engine.speech);
    const [was, on] = [world(), heard()];
    expect([was, on.slice(0, 2)]).toEqual([[0.6, 0.6, 0.8, 0.9], [0.6, 0.8]]);
    engine.setAside(true);
    expect(world()).toEqual([0, 0, 0, 0]);
    engine.setHush(0.5);
    engine.setLevels({ music: 0.8, sfx: 0.9, ambience: 0.6 });
    engine.setHush(0);
    expect(world()).toEqual([0, 0, 0, 0]); // (nothing that is felt or set meanwhile brings it back)
    engine.duck(1); // (a shot's end: what gives way comes back by itself, and the film never did)
    expect(heard()).toEqual(on);
    engine.setAside(false);
    expect([world(), heard()]).toEqual([was, on]);
  });
});
