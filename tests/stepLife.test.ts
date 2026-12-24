import { describe, expect, it, vi } from 'vitest';
import { STEP_VOICE } from '../src/data/footSounds';
import type { AudioEngine } from '../src/render/audio/engine';
import { createFoley } from '../src/render/audio/foley';
import { createStepMood, stepLife } from '../src/render/audio/footing';
import { stepLength } from '../src/render/stridePhase';
import { createSampler, pickTake, type Sampler, type SampleOptions } from '../src/render/audio/sampler';
import { createWorldGame } from '../src/systems/game';
import { findGround, stride } from './footHelpers';

const L = STEP_VOICE.life;
/** A seeded draw, 0..1. */
function dice(seed = 7): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe('no two footfalls alike (2026-11-28)', () => {
  it('of four takes none of the last two is drawn, of three never the last, and a lone one is itself', () => {
    const rand = dice();
    const takes = ['a', 'b', 'c', 'd'];
    const recent: string[] = [];
    for (let i = 0; i < 400; i++) {
      const t = pickTake(takes, recent, rand)!;
      expect(recent).not.toContain(t);
      recent.unshift(t);
      recent.length = Math.min(recent.length, 2);
    }
    let last = ['a', 'b'];
    for (let i = 0; i < 100; i++) {
      const t = pickTake(['a', 'b', 'c'], last, rand)!;
      expect(t).not.toBe(last[0]);
      last = [t, last[0]];
    }
    expect(pickTake(['a', 'b'], ['a', 'b'], rand)).toBe('b');
    expect(pickTake(['a'], ['a'], rand)).toBe('a');
    expect(pickTake(['a', 'b', 'c'], 'c', () => 0.99)).toBe('b'); // (one last take, as it was called before)
    expect(pickTake([], ['a'], rand)).toBeUndefined();
  });

  it('each is a heel and a ball a moment apart, the ball sooner the faster he goes, and together as loud as one step was', () => {
    const rand = dice(11);
    const delays = (speed: number): number[] => Array.from({ length: 200 }, () => stepLife(speed, { bright: 0, ball: 0 }, rand).under!.delay);
    const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean(delays(6.4))).toBeLessThan(mean(delays(1.5)) * 0.6);
    expect(Math.max(...delays(1.5))).toBeLessThan(0.08); // (never a second step: a flam is under a tenth of a second)
    expect(Math.min(...delays(6.4))).toBeGreaterThan(0.01);
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const life = stepLife(4.2, { bright: 2 * rand() - 1, ball: 2 * rand() - 1 }, rand);
      const u = life.under!;
      expect(life.late!).toBeGreaterThanOrEqual(0);
      expect(life.late!).toBeLessThanOrEqual(L.late); // (a frame of the picture: late, never out of step)
      expect(life.tilt!).toBeGreaterThanOrEqual(L.tilt[0]);
      expect(life.tilt!).toBeLessThanOrEqual(L.tilt[1]);
      expect(u.gain).toBeGreaterThanOrEqual(L.ball.gain[0]);
      expect(u.gain).toBeLessThanOrEqual(L.ball.gain[1]);
      expect(u.pitch).toBeGreaterThan(1); // the ball is the lighter of the two
      const power = 10 * Math.log10(u.first ** 2 + u.gain ** 2);
      expect(Math.abs(power)).toBeLessThan(1); // dB about a step alone
      seen.add([life.late, life.tilt, u.gain, u.delay, u.pitch].map((x) => x!.toFixed(3)).join());
    }
    expect(seen.size).toBe(300);
  });

  it("the walk's mood leans the steps: brighter with more ball in one, duller and heavier on the heel in another", () => {
    const mean = (mood: { bright: number; ball: number }, pick: (l: ReturnType<typeof stepLife>) => number): number => {
      const rand = dice(3);
      return Array.from({ length: 300 }, () => pick(stepLife(4.2, mood, rand))).reduce((a, b) => a + b, 0) / 300;
    };
    expect(mean({ bright: 1, ball: 1 }, (l) => l.tilt!)).toBeGreaterThan(mean({ bright: -1, ball: -1 }, (l) => l.tilt!) * 1.2);
    expect(mean({ bright: 1, ball: 1 }, (l) => l.under!.gain)).toBeGreaterThan(mean({ bright: -1, ball: -1 }, (l) => l.under!.gain) * 1.2);
  });

  it('a walk begins as it always was, the left foot the softer, and then its mood wanders: how much softer, which foot, how bright', () => {
    const rand = dice(5);
    const mood = createStepMood();
    const first = mood.at(0, rand);
    expect(first.liltOf(1)).toBe(1);
    expect(first.liltOf(-1)).toBeCloseTo(STEP_VOICE.offFoot);
    expect(mood.at(L.mood.every[0] - 0.5, rand).liltOf(-1)).toBeCloseTo(STEP_VOICE.offFoot); // (held for the first of it)
    const softer = new Set<number>();
    const lilts: number[] = [];
    const brights: number[] = [];
    let before = first.liltOf(-1);
    for (let t = L.mood.every[0]; t < 1200; t += 0.3) {
      const m = mood.at(t, rand);
      const [r, l] = [m.liltOf(1), m.liltOf(-1)];
      expect((r + l) / 2).toBeCloseTo((1 + STEP_VOICE.offFoot) / 2, 9); // the pair keeps between them what it always did: the walk is no louder or softer for its lilt
      expect(Math.max(r, l) - Math.min(r, l)).toBeLessThanOrEqual(L.mood.lilt[1] + 1e-9);
      expect(Math.abs(l - before)).toBeLessThan(0.04); // eased: no step is suddenly another's
      before = l;
      expect(Math.abs(m.bright)).toBeLessThanOrEqual(1);
      if (Math.abs(r - l) > 0.02) softer.add(r < l ? 1 : -1);
      lilts.push(Math.min(r, l));
      brights.push(m.bright);
    }
    expect(softer.size).toBe(2); // the softer foot has been each of them
    expect(Math.max(...lilts) - Math.min(...lilts)).toBeGreaterThan(0.06);
    expect(Math.max(...brights) - Math.min(...brights)).toBeGreaterThan(0.8);
    expect(1 - L.mood.lilt[1]).toBeGreaterThan(0.8); // (the softer foot is never two decibels under the other; the level is the settling's to move, not the mood's)
  });

  it('every footfall the foley plays has a life of its own, and a step that follows a failing mind has none', () => {
    const g = createWorldGame();
    const at = findGround(g, 'mountains', 'snow', 80, 0)!;
    const tr = g.ecs.c.transform.get(g.player.id)!;
    tr.pos = { x: at.x, y: 1, z: at.z };
    tr.prev = { ...tr.pos };
    const played: SampleOptions[] = [];
    const sampler: Sampler = { load: async () => undefined, buffer: () => null, settled: () => true, forget: () => undefined, play: (_set, o = {}) => (played.push(o), true) };
    const foley = createFoley(g, sampler, () => true);
    for (let i = 1; i <= 600; i++) {
      stride(g, 4.2 / 60, 0);
      foley.update(i / 60, () => ({ gain: 1, pan: 0 }), () => undefined);
    }
    expect(played.length).toBeGreaterThanOrEqual(Math.floor(42 / stepLength(4.2)) - 2);
    for (const o of played) expect(o.life?.under).toBeDefined();
    expect(new Set(played.map((o) => o.life!.under!.delay.toFixed(7))).size).toBeGreaterThan(played.length * 0.9);
    expect(new Set(played.map((o) => Math.sign(o.pan!))).size).toBe(2); // each foot to its own side still
  });
});

describe('the sampler lays the ball of the foot over the heel', () => {
  function engine() {
    const sources: { buffer: unknown; rate: number; start: ReturnType<typeof vi.fn>; onended: (() => void) | null; detune: { value: number } }[] = [];
    const gains: { value: number }[] = [];
    const filters: { value: number }[] = [];
    const n = () => ({ connect: (x: unknown) => x, disconnect: vi.fn() });
    let made = 0;
    const ctx = {
      currentTime: 10,
      createBufferSource: () => {
        const s = { ...n(), buffer: null as unknown, rate: 0, start: vi.fn(), onended: null as (() => void) | null, detune: { value: 0 }, playbackRate: { set value(v: number) { s.rate = v; } } };
        sources.push(s);
        return s;
      },
      createGain: () => { const g = { value: 1 }; gains.push(g); return { ...n(), gain: g }; },
      createStereoPanner: () => ({ ...n(), pan: { value: 0 } }),
      createBiquadFilter: () => { const f = { value: 0 }; filters.push(f); return { ...n(), type: '', frequency: f }; },
      decodeAudioData: async () => ({ duration: 0.3, id: made++ }),
    };
    const e = { ctx, sfx: n(), playing: 0, detune: 0, onStart: (fn: (c: unknown) => void) => fn(ctx) } as unknown as AudioEngine;
    return { e, sources, gains, filters };
  }

  it('two different takes, the second later, lighter, higher and with its own top end; a room gives back the heel alone', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }));
    const r = engine();
    const sampler = createSampler(r.e, '');
    const set = { files: ['x1', 'x2', 'x3', 'x4'], gain: 0.5, pitch: [1, 1] as const };
    await sampler.load(set.files.map((f) => `sfx/${f}`));
    const life = { late: 0.01, tilt: 0.8, open: 7000, under: { first: 0.9, gain: 0.5, delay: 0.04, pitch: 1.1, tilt: 1.5 } };
    expect(sampler.play(set, { gain: 0.8, lowpass: 3000, life, echoes: [{ delay: 0.2, gain: 0.2 }] })).toBe(true);
    vi.unstubAllGlobals();
    expect(r.sources).toHaveLength(3); // the heel, the ball, the room's answer
    const [heel, ball, back] = r.sources;
    expect(ball!.buffer).not.toBe(heel!.buffer);
    expect(back!.buffer).toBe(heel!.buffer);
    expect(heel!.start).toHaveBeenCalledWith(10.01);
    expect(ball!.start.mock.calls[0]![0]).toBeCloseTo(10.05);
    expect(back!.start.mock.calls[0]![0]).toBeCloseTo(10.21);
    expect(ball!.rate).toBeCloseTo(heel!.rate * 1.1);
    expect(r.gains[0]!.value).toBeCloseTo(0.5 * 0.8 * 0.9);
    expect(r.gains[1]!.value).toBeCloseTo(0.5 * 0.8 * 0.5);
    expect(r.filters.map((f) => f.value)).toEqual([2400, 3600, 2400]); // the ground's top end tilted; the ball's its own; the answer no brighter than the heel
    const again: unknown[] = [];
    for (let i = 0; i < 40; i++) {
      for (const src of r.sources) (src.onended?.(), (src.onended = null)); // (the voices heard out)
      const from = r.sources.length;
      sampler.play(set, { life });
      again.push(r.sources[from]!.buffer);
    }
    for (let i = 2; i < again.length; i++) expect([again[i - 1], again[i - 2]]).not.toContain(again[i]); // no heel of the last two
  });

  it('with nothing to close it a step is given a top end of its own, and a set of one take plays whole and alone', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }));
    const r = engine();
    const sampler = createSampler(r.e, '');
    await sampler.load(['sfx/y1']);
    const life = { tilt: 1.2, open: 7000, under: { first: 0.9, gain: 0.5, delay: 0.04, pitch: 1.1, tilt: 1 } };
    expect(sampler.play({ files: ['y1'], gain: 0.5 }, { life })).toBe(true);
    vi.unstubAllGlobals();
    expect(r.sources).toHaveLength(1);
    expect(r.gains[0]!.value).toBeCloseTo(0.5);
    expect(r.filters.map((f) => f.value)).toEqual([8400]);
  });
});
