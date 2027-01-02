/**
 * The page's clocks held, and let go a step at a time, so that a film is as smooth as the game however long a frame takes to draw. It is run in the page before anything of it is
 * (`page.addInitScript(heldClock)`); until `filmClock.hold()` is called there, everything goes as it would. Used by tools/journey_film.mjs and tools/claim_film.mjs.
 *
 *   filmClock.hold()         from now on time passes only by...
 *   await filmClock.frame(ms)  ...so many milliseconds of it: what was due is called, the frame is drawn, and the words on the page move on by as much
 *   await filmClock.painted()  the picture is on the page, and may be taken
 *   noPanel()                takes the sliders of `?debug` away
 */
export function heldClock() {
  const real = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(window), wait: setTimeout.bind(window), clear: clearTimeout.bind(window) };
  let [held, now, id] = [false, 0, 1e6];
  const [timers, frames, moving] = [new Map(), new Map(), new Map()];
  const time = () => (held ? now : real.now());
  performance.now = time;
  window.setTimeout = (fn, ms = 0, ...a) => {
    const n = ++id;
    const t = { at: time() + Math.max(0, ms || 0), fn: () => fn(...a) };
    timers.set(n, t);
    if (!held) t.real = real.wait(() => timers.delete(n) && t.fn(), Math.max(0, ms || 0));
    return n;
  };
  window.clearTimeout = (n) => {
    const t = timers.get(n);
    if (!t) return real.clear(n);
    real.clear(t.real);
    timers.delete(n);
  };
  window.requestAnimationFrame = (fn) => {
    const n = ++id;
    frames.set(n, fn);
    if (!held) real.raf(() => !held && frames.delete(n) && fn(time()));
    return n;
  };
  window.cancelAnimationFrame = (n) => void frames.delete(n);
  const animate = (ms) => { // (the words on the page move by its own transitions)
    for (const a of document.getAnimations()) {
      moving.set(a, moving.has(a) ? moving.get(a) + ms : Number(a.currentTime ?? 0));
      if (moving.get(a) >= a.effect.getComputedTiming().endTime) a.finish();
      else {
        a.pause();
        a.currentTime = moving.get(a);
      }
    }
  };
  window.noPanel = () => { // (the sliders of ?debug, which come with the game)
    for (const d of document.querySelectorAll('body > div')) if (/fx cap/.test(d.textContent)) d.remove();
  };
  window.filmClock = {
    hold() {
      now = time();
      held = true;
      for (const t of timers.values()) real.clear(t.real);
    },
    async frame(ms) {
      now += ms;
      for (const [n, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && timers.delete(n)) t.fn();
      const due = [...frames.values()];
      frames.clear();
      for (const f of due) f(now);
      animate(ms);
      await new Promise((done) => real.raf(() => real.wait(done, 0)));
    },
    painted: () => new Promise((done) => real.raf(() => real.raf(done))),
  };
}
