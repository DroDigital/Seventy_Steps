/** The crickets close about him before the thing in the night sky comes, and after it (2027-01-02; render/audio/claimCrickets.ts; docs/SOUND.md, "The voice in the night sky"). */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { ANY_NIGHT } from '../src/data/claimHush';
import { CLAIM_PIECES } from '../src/data/claimSound';
import { createClaimCrickets, NEAR } from '../src/render/audio/claimCrickets';
import type { AudioEngine } from '../src/render/audio/engine';
import type { Sampler } from '../src/render/audio/sampler';
import { CLAIM_QUIET } from '../src/render/claimQuiet';

const { file, gain, lasts } = CLAIM_PIECES.near;

/** An ear: the loops that run, and what was asked of their levels (to what, and how quickly). */
function ear() {
  const loops: { on: boolean; at: { start: number; end: number }; level: [to: number, tau: number][] }[] = [];
  const node = <T extends object>(o: T) => ({ ...o, connect: <N,>(n: N): N => n, disconnect: () => undefined });
  const ctx = {
    currentTime: 10,
    createBufferSource: () => {
      const loop = { on: false, at: { start: 0, end: 0 }, level: [] as [number, number][] };
      loops.push(loop);
      return node({ loopStart: 0, loopEnd: 0, start(this: { loopStart: number; loopEnd: number }) { loop.on = true; loop.at = { start: this.loopStart, end: this.loopEnd }; }, stop() { loop.on = false; } });
    },
    createGain: () => {
      const level = loops.at(-1)!.level;
      return node({ gain: { value: 1, setTargetAtTime: (v: number, _at: number, tau: number) => void level.push([v, tau]) } });
    },
  };
  let there = false;
  const sampler = { load: vi.fn(async () => undefined), forget: vi.fn(), buffer: () => (there ? { duration: lasts + 0.05 } : null) };
  const near = createClaimCrickets({ ctx, bed: node({}) } as unknown as AudioEngine, sampler as unknown as Sampler);
  /** So many seconds with so many of them. */
  const goes = (seconds: number, many: (t: number) => number): void => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      CLAIM_QUIET.near = many(t);
      ctx.currentTime += 1 / 60;
      near.update();
    }
  };
  return { loops, sampler, goes, comes: () => void (there = true) };
}

afterEach(() => void Object.assign(CLAIM_QUIET, ANY_NIGHT));

describe('the crickets close about him', () => {
  it('are on no other night, and not even fetched', () => {
    const t = ear();
    t.comes();
    t.goes(30, () => 0);
    expect([t.loops.length, t.sampler.load.mock.calls.length]).toEqual([0, 0]);
  });

  it('draw in by degrees, as soon as their recording is there, and stop as if at a word', () => {
    const t = ear();
    t.goes(1, (s) => s / 10);
    expect(t.sampler.load.mock.calls).toEqual([[[file]]]);
    expect(t.loops).toHaveLength(0);
    t.comes();
    t.goes(9, (s) => 0.1 + s / 10);
    expect(t.loops).toHaveLength(1);
    const [loop] = t.loops;
    expect(loop!.on).toBe(true);
    expect(loop!.at.start).toBeGreaterThan(0); // (past an MP3's padding, at both ends)
    expect(loop!.at.end).toBeLessThan(lasts);
    for (const [to, tau] of loop!.level) expect([to <= gain, tau]).toEqual([true, NEAR.follows]);
    t.goes(0.1, (s) => Math.max(0, 1 - s / 0.08));
    expect(loop!.level.at(-1)).toEqual([0, NEAR.stops]);
  });

  it('are let go some while after the last of them, and fetched anew for another time', () => {
    const t = ear();
    t.comes();
    t.goes(2, () => 1);
    t.goes(NEAR.lingers - 0.5, () => 0);
    expect([t.loops[0]!.on, t.sampler.forget.mock.calls.length]).toEqual([true, 0]);
    t.goes(1, () => 0);
    expect([t.loops[0]!.on, t.sampler.forget.mock.calls]).toEqual([false, [[[file]]]]);
    t.goes(1, () => 0.5);
    expect([t.loops.length, t.loops[1]!.on, t.sampler.load.mock.calls.length]).toEqual([2, true, 2]);
  });
});
