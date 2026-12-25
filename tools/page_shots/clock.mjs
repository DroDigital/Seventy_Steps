/**
 * The game's clock taken in hand (2026-12-25): run in the page before the game's own scripts, so that `requestAnimationFrame` and
 * `performance.now` tell a time that only `__clock.tick` moves on once `__clock.take()` is called. A software renderer's frame is most of
 * a second, and the game would then live in slow, uneven steps; by hand every picture of a GIF is exactly as far from the last as it
 * will be shown, however long it took to draw, and nothing is drawn that nobody asked for.
 */
export function installClock() {
  const raf = window.requestAnimationFrame.bind(window);
  const real = performance.now.bind(performance);
  let held = false;
  let now = 0;
  let queue = [];
  let ids = 1;
  window.requestAnimationFrame = (f) => {
    if (!held) return raf((t) => (held ? queue.push([ids++, f]) : f(t)));
    queue.push([ids, f]);
    return ids++;
  };
  const cancel = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (id) => (held ? void (queue = queue.filter(([i]) => i !== id)) : cancel(id));
  performance.now = () => (held ? now : real());
  window.__clock = {
    take() { if (!held) [held, now] = [true, real()]; },
    /** The next frame of the game, `ms` after the last. */
    tick(ms) {
      now += ms;
      const due = queue;
      queue = [];
      for (const [, f] of due) f(now);
      return due.length;
    },
  };
}
