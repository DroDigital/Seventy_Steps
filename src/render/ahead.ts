/**
 * Work that would be felt if it were all done in the frame that needs it (how a kind of creature falls, where it can be cut): it is told as a
 * generator, wanted as soon as its subject comes near, and done a little each frame until it is there. Pure.
 */

export interface Ahead<K extends object, T> {
  /** `of` will be needed: it is made a little at a time (`on`). */
  want(of: K): void;
  /** What there is of it: undefined while it is still being made, or was never wanted. */
  get(of: K): T | undefined;
  /** It is needed now: made to its end if it must be. */
  now(of: K): T;
  /** Works for `ms` milliseconds at what is wanted; whether anything is left to do. */
  on(ms: number): boolean;
}

export function createAhead<K extends object, T>(make: (of: K) => Generator<void, T>): Ahead<K, T> {
  const made = new WeakMap<K, { it: T }>();
  const making = new Map<K, Generator<void, T>>();
  const want = (of: K): void => {
    if (!made.has(of) && !making.has(of)) making.set(of, make(of));
  };
  const further = (of: K): void => {
    const step = making.get(of)!.next();
    if (!step.done) return;
    making.delete(of);
    made.set(of, { it: step.value });
  };
  return {
    want,
    get: (of) => made.get(of)?.it,
    now(of) {
      want(of);
      while (!made.has(of)) further(of);
      return made.get(of)!.it;
    },
    on(ms) {
      const until = performance.now() + ms;
      for (const of of making.keys()) while (making.has(of)) {
        further(of);
        if (performance.now() > until) return making.size > 0;
      }
      return false;
    },
  };
}
