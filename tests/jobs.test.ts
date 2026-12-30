/** Work done side by side before the menu (core/jobs.ts): each piece after those it waits for, and how far it all is told as it goes. */
import { describe, expect, it, vi } from 'vitest';
import { doJobs, slices, turn, type Job } from '../src/core/jobs';

/** A piece of work that is done when it is told to be. */
function piece(name: string, weight = 1, after: string[] = []) {
  let [end, fail] = [(): void => undefined, (_: unknown): void => undefined];
  let say = (_: number): void => undefined;
  const run = vi.fn((tell: (share: number) => void) => {
    say = tell;
    return new Promise<void>((resolve, reject) => ([end, fail] = [resolve, reject]));
  });
  const job: Job = { name, weight, after, run };
  return { job, run, end: () => end(), fail: (e: unknown) => fail(e), say: (s: number) => say(s) };
}
const settle = async (): Promise<void> => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

describe('the work before the menu', () => {
  it('begins what waits for nothing at once, side by side, and the rest once all they wait for is done', async () => {
    const [a, b, c] = [piece('a'), piece('b'), piece('c', 1, ['a', 'b'])];
    const { done } = doJobs([a.job, b.job, c.job], { made: vi.fn(), failed: vi.fn() });
    await settle();
    expect([a.run, b.run, c.run].map((f) => f.mock.calls.length)).toEqual([1, 1, 0]);
    a.end();
    await settle();
    expect(c.run).not.toHaveBeenCalled();
    b.end();
    await settle();
    expect(c.run).toHaveBeenCalledTimes(1);
    c.end();
    await done;
  });

  it('tells how much of the whole is done by what each piece weighs, never less than before, and exactly 1 at the end', async () => {
    const [a, b] = [piece('a', 3), piece('b', 1)];
    const told: number[] = [];
    const { done } = doJobs([a.job, b.job], { made: (s) => void told.push(s), failed: vi.fn() });
    await settle();
    a.say(0.5);
    a.say(0.2); // (a guess that was too high at first)
    b.end();
    await settle();
    a.say(1.7);
    a.end();
    await done;
    expect(told).toEqual([...told].sort((x, y) => x - y));
    expect(told[0]).toBeCloseTo(0.375);
    expect(told[1]).toBeCloseTo(0.625);
    expect(told.at(-1)).toBe(1);
    expect(new Set(told).size).toBe(told.length);
  });

  it('goes on past a piece that fails, whether at once or later, and says which it was', async () => {
    const failed = vi.fn();
    const [b, c] = [piece('b'), piece('c', 1, ['a', 'b'])];
    const at: Job = { name: 'a', weight: 1, run: () => { throw new Error('no such file'); } };
    const { done } = doJobs([at, b.job, c.job], { made: vi.fn(), failed });
    await settle();
    b.fail('gone');
    await settle();
    expect(c.run).toHaveBeenCalledTimes(1);
    c.end();
    await done;
    expect(failed.mock.calls.map(([name]) => name)).toEqual(['a', 'b']);
  });

  it('notes when each began and was done', async () => {
    let clock = 0;
    const [a, b] = [piece('a'), piece('b', 1, ['a'])];
    const { done, times } = doJobs([a.job, b.job], { made: vi.fn(), failed: vi.fn(), now: () => clock });
    await settle();
    clock = 5;
    a.end();
    await settle();
    clock = 9;
    b.end();
    await done;
    expect(Object.fromEntries(times)).toEqual({ a: { from: 0, to: 5 }, b: { from: 5, to: 9 } });
  });

  it('takes no piece that waits for one that is not there, or not yet named, and no name twice', () => {
    const hears = { made: vi.fn(), failed: vi.fn() };
    const job = (name: string, after: string[] = []): Job => ({ name, weight: 1, after, run: () => undefined });
    expect(() => doJobs([job('a', ['b']), job('b')], hears)).toThrow('a waits for b');
    expect(() => doJobs([job('a'), job('a')], hears)).toThrow('two jobs are called a');
  });
});

describe('long work cut into slices', () => {
  it('goes straight on until its time is spent, then rests, and has its whole time again after', async () => {
    let clock = 0;
    const pause = vi.fn(() => {
      clock += 100; // (what had the thread meanwhile is not counted against it)
      return Promise.resolve();
    });
    const rest = slices(() => 10, pause, () => clock);
    clock = 9;
    expect(rest()).toBeUndefined();
    clock = 10;
    await rest();
    expect(pause).toHaveBeenCalledTimes(1);
    clock += 9;
    expect(rest()).toBeUndefined();
    clock += 1;
    expect(rest()).toBeInstanceOf(Promise);
  });

  it('lets the others have their turn, in the order they asked', async () => {
    const seen: string[] = [];
    await Promise.all(['a', 'b', 'c'].map((name) => turn().then(() => void seen.push(name))));
    expect(seen).toEqual(['a', 'b', 'c']);
  });
});
