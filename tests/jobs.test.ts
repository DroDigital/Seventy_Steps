/** Work done side by side before the menu (core/jobs.ts): each piece after those it waits for, and how far it all is told as it goes. */
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { atLatest, doJobs, hold, letGo, slices, still, turn, type Job } from '../src/core/jobs';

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

/** 2026-12-30: at the limit the way was open for the menu, and yet each of the few turns it needs came only after a step of everything else. On a processor forty times slower that was more than two minutes. */
describe('the work stands still while the menu comes', () => {
  afterEach(letGo);
  const soon = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));

  it('gives nobody a turn until it is let go, and then everybody, in the order they asked', async () => {
    const seen: string[] = [];
    hold();
    const all = Promise.all(['a', 'b', 'c'].map((name) => turn().then(() => void seen.push(name))));
    await soon();
    expect(seen).toEqual([]);
    letGo();
    await all;
    expect(seen).toEqual(['a', 'b', 'c']);
  });

  it('begins no piece of work meanwhile, and gives the one that is under way no turn, not one it had asked for before either', async () => {
    const steps: string[] = [];
    const a: Job = { name: 'a', weight: 1, run: async () => {
      steps.push('a 1');
      await turn();
      steps.push('a 2');
    } };
    const b: Job = { name: 'b', weight: 1, after: ['first'], run: () => void steps.push('b') };
    const first = piece('first');
    const { done } = doJobs([a, first.job, b], { made: vi.fn(), failed: vi.fn() });
    await settle();
    hold();
    first.end();
    await soon();
    expect(steps).toEqual(['a 1']);
    letGo();
    await done;
    expect([...steps].sort()).toEqual(['a 1', 'a 2', 'b']);
  });

  it('is what the way being open for the menu begins with (ui/ready.ts)', () => {
    expect(readFileSync('src/ui/ready.ts', 'utf8')).toMatch(/behind = true;\n\s*hold\(\);/);
  });

  it('comes to a stand at the limit by itself, though the timer that would say so is still waiting behind the work', async () => {
    const busy = (ms: number): void => {
      for (const until = performance.now() + ms; performance.now() < until;);
    };
    const steps: string[] = [];
    const open = vi.fn(() => {
      steps.push('the menu');
      hold();
    });
    atLatest(30, open);
    const work = (async () => {
      for (let i = 1; i <= 4; i++) {
        steps.push(`step ${i}`);
        busy(20);
        await turn();
      }
    })();
    await soon();
    await soon();
    expect(steps).toEqual(['step 1', 'step 2', 'the menu']);
    letGo();
    await work;
    expect(steps).toEqual(['step 1', 'step 2', 'the menu', 'step 3', 'step 4']);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('and is told by the timer where nothing asks', async () => {
    const open = vi.fn();
    atLatest(10, open);
    await soon();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('is nothing to wait for otherwise, and may be said twice', async () => {
    expect(still()).toBeUndefined();
    hold();
    const one = still();
    hold();
    expect(still()).toBe(one);
    letGo();
    await one;
    letGo();
    expect(still()).toBeUndefined();
  });

  it('gives each of those that stood still a turn of its own once they are let go, whether they asked before or meanwhile: what came between is heard between them', async () => {
    let task = 0;
    vi.resetModules();
    vi.stubGlobal('MessageChannel', class { // (as a browser has it, each message a task: here they would all be handed out in one)
      port1 = { onmessage: (): void => undefined };
      port2 = { postMessage: (): void => void setTimeout(() => {
        task++;
        this.port1.onmessage();
      }) };
    });
    const jobs = await import('../src/core/jobs');
    const in_: number[] = [];
    const reader = async (): Promise<void> => {
      await jobs.turn();
      in_.push(task);
    };
    const before = [reader(), reader(), reader()];
    jobs.hold();
    const meanwhile = [reader(), reader(), reader()];
    await soon();
    expect(in_).toEqual([]);
    jobs.letGo();
    await Promise.all([...before, ...meanwhile]);
    vi.unstubAllGlobals();
    expect(in_).toHaveLength(6);
    expect(new Set(in_).size, 'of six').toBe(6);
  });

  it('is asked by whatever reads a model, between the file and its opening, for a turn of its own', () => {
    const readers = (readdirSync('src', { recursive: true }) as string[])
      .filter((file) => file.endsWith('.ts'))
      .map((file) => ({ file, source: readFileSync(`src/${file}`, 'utf8') }))
      .filter(({ source }) => source.includes('fetch(') && /parse(Model|Lantern)\(/.test(source));
    expect(readers.length).toBeGreaterThanOrEqual(5); // (the lantern's own among them)
    for (const { file, source } of readers) expect(source, file).toMatch(/await response\.arrayBuffer\(\);\n\s*await turn\(\);\n.*parse(Model|Lantern)\(/);
  });
});
