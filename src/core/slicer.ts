/**
 * Time-sliced work (spec §3D: chunk generation takes at most 2 ms a frame). A job is a generator
 * that yields between small steps; `run` keeps starting steps, oldest job first, until the budget is
 * spent. Jobs are keyed, so one whose chunk was unloaded before it finished can be cancelled.
 */

export interface Slicer {
  add(key: number, job: Iterator<unknown>): void;
  cancel(key: number): void;
  has(key: number): boolean;
  readonly pending: number;
  /** Runs steps until `budgetMs` has passed (a step already started finishes), the jobs of `first` before any other; returns how many ran. */
  run(budgetMs: number, first?: readonly number[]): number;
  /** Runs one job to its end now, outside the budget (for work that cannot wait). */
  finish(key: number): void;
}

export function createSlicer(now: () => number): Slicer {
  const jobs = new Map<number, Iterator<unknown>>();
  return {
    add: (key, job) => void jobs.set(key, job),
    cancel: (key) => void jobs.delete(key),
    has: (key) => jobs.has(key),
    get pending() {
      return jobs.size;
    },
    run(budgetMs, first = []) {
      const start = now();
      let steps = 0;
      while (jobs.size > 0 && now() - start < budgetMs) {
        const key = first.find((k) => jobs.has(k)) ?? jobs.keys().next().value!;
        steps++;
        if (jobs.get(key)!.next().done) jobs.delete(key);
      }
      return steps;
    },
    finish(key) {
      const job = jobs.get(key);
      if (!job) return;
      while (!job.next().done);
      jobs.delete(key);
    },
  };
}

/** What a sliced search has found, kept under its key: or, where another that ran beside it was there first, what that one kept (2027-01-02: whoever lives there is known by its being the same object). */
export function keepFirst<K, V>(found: Map<K, V>, key: K, out: V): V {
  const had = found.get(key);
  if (had !== undefined) return had;
  found.set(key, out);
  return out;
}

/** A job run to its end at once, its value returned (what a sliced job gives when it cannot wait: a test, a still, a tool). */
export function drain<T>(job: Iterator<unknown, T>): T {
  for (;;) {
    const step = job.next();
    if (step.done) return step.value;
  }
}
