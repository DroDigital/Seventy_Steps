/**
 * Runs the deep (2026-12-28; docs/TITLE.md): the clock (moment.ts) and what draws it (picture.ts), a frame at a time, told what happens by the
 * page (ui/deep.ts) and telling it back when the first picture is up, when the seventy have landed (before the menu, and again far down, where
 * the world is waited for) and when all has gone dark. It runs in a worker (deepWorker.ts), where nothing the game prepares on the page can hold it up, or on the page itself where a worker cannot draw.
 */

import { createClock, type Four, type Two } from './moment';
import { createPicture } from './picture';
import type { Swim } from './seventy';

export type Told =
  | { readonly size: Two } // of the picture, in its own pixels
  | { readonly kindle: number } // so much of the game is made ready (0..1); once all is gone, of the world
  | { readonly open: Swim['to']; readonly at: number } // the menu opens: `at`, by the wall clock (ms), for the name is lit by the page
  | { readonly title: Four | null; readonly menu: Four | null } // where the name and the menu stand
  | { readonly lean: Two; readonly chosen: boolean } // where the chosen line is; whether it was chosen just now
  | { readonly sink: true }
  | { readonly calm: boolean }
  | { readonly hold: boolean } // the clock stands (for a photograph), and is let go by `step`
  | { readonly step: number; readonly id: number; readonly seen: boolean } // so many seconds go by; `seen`: and a picture of it is drawn
  | { readonly end: true };

export type Said = { readonly drawn: true } | { readonly whole: true } | { readonly gone: true } | { readonly stepped: number } | { readonly failed: string };

/** Frames that come this far apart (ms, on the whole) are a machine that cannot keep up: it is let off every other one. */
const SLOW = 26;
const JUDGED = 50; // frames looked at before it is judged

/** The wall clock, alike on the page and in a worker (ms). */
export const wall = (): number => performance.timeOrigin + performance.now();

export function createRunner(canvas: HTMLCanvasElement | OffscreenCanvas, say: (m: Said) => void): (m: Told) => void {
  const picture = createPicture(canvas);
  if (!picture) {
    say({ failed: 'no WebGL2' });
    return () => undefined;
  }
  const clock = createClock();
  const next: (fn: () => void) => void = typeof requestAnimationFrame === 'function' ? (fn) => void requestAnimationFrame(fn) : (fn) => void setTimeout(fn, 16);
  let [sized, held, ended, asked] = [false, false, false, false];
  let last = performance.now();
  let shown = last; // when the last frame came round
  let [frames, spent, skip, odd] = [0, 0, false, false];
  const told = { drawn: false, whole: false, gone: false };
  (canvas as EventTarget).addEventListener('webglcontextlost', () => { // the graphics card was reset, or put away under a machine that slept
    if (ended) return;
    ended = true;
    say({ failed: 'the picture was lost' });
  });
  const tell = (what: keyof typeof told, on: boolean): void => {
    if (!on || told[what]) return;
    told[what] = true;
    say({ [what]: true } as unknown as Said);
  };
  const reached = (): void => {
    tell('whole', clock.whole);
    if (clock.gone && !told.gone) told.whole = false; // (they come again: it is told again)
    tell('gone', clock.gone);
  };
  const draw = (dt: number): void => {
    try {
      clock.pass(dt);
      picture.draw(clock.now);
    } catch (e) {
      ended = true;
      say({ failed: String(e) });
      return;
    }
    tell('drawn', true);
    reached();
  };
  function frame(): void {
    asked = false;
    if (ended || held) return;
    const now = performance.now();
    if (!skip && now - shown < 400) { // (a longer gap is a tab put away)
      spent += now - shown;
      if (++frames === JUDGED) [skip, frames, spent] = [spent / JUDGED > SLOW, 0, 0];
    }
    shown = now;
    odd = !odd;
    if (!skip || odd) {
      draw((now - last) / 1000);
      last = now;
    }
    run();
  }
  function run(): void {
    if (asked || !sized || held || ended) return;
    asked = true;
    next(frame);
  }
  return (m) => {
    if ('size' in m) {
      picture.size(...m.size);
      clock.size(...m.size);
      if (!sized) [sized, last] = [true, performance.now()];
      if (held) picture.draw(clock.now);
    } else if ('kindle' in m) clock.kindle(m.kindle);
    else if ('open' in m) clock.open(m.open, held ? 0 : Math.max(0, wall() - m.at) / 1000);
    else if ('title' in m) clock.place(m.title, m.menu);
    else if ('lean' in m) clock.lean(m.lean, m.chosen);
    else if ('sink' in m) clock.sink();
    else if ('calm' in m) clock.calm(m.calm);
    else if ('hold' in m) [held, last] = [m.hold, performance.now()];
    else if ('step' in m) {
      for (let left = m.step; left > 1e-6 && !ended; left -= 1 / 60) clock.pass(Math.min(left, 1 / 60)); // as many frames as would have been
      if (m.seen) draw(0);
      else reached();
      say({ stepped: m.id });
    } else {
      ended = true;
      picture.end();
    }
    run();
  };
}
