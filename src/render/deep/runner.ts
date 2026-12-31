/**
 * Runs the deep (2026-12-28; docs/TITLE.md, docs/VEIL.md): its two clocks (moment.ts for the title, between.ts for what is seen between two places)
 * and what draws them (picture.ts), a frame at a time, told what happens by the page (ui/deep.ts) and telling it back when the first picture is up,
 * when the seventy stand, and when we have sunk past the title. Once a journey is over it rests until the next. It runs in a worker (deepWorker.ts),
 * where nothing the game prepares on the page can hold it up, or on the page itself where a worker cannot draw.
 */

import { type Begun, createBetween } from './between';
import type { Eye, Pane, PaneLight } from './gate';
import { createClock, type Four, type Two } from './moment';
import { createPace } from './pace';
import { createPicture, type Opening } from './picture';
import type { Swim } from './seventy';
import type { Boot, Sheet, Shot, Walks } from './walker';

export type Told =
  | { readonly size: Two } // of the picture, in its own pixels
  | { readonly kindle: number } // so much of the game is made ready (0..1); on a journey, of the other place
  | { readonly open: Swim['to']; readonly at: number } // the menu opens: `at`, by the wall clock (ms), for the name is lit by the page
  | { readonly title: Four | null; readonly menu: Four | null } // where the name and the menu stand, or a place's name and the line under it
  | { readonly lean: Two; readonly chosen: boolean } // where the chosen line is; whether it was chosen just now
  | { readonly look: Two | null } // the pointer moved there (null: there is none)
  | { readonly hear: number | null; readonly pass: number; readonly at: number } // the title's theme was heard to be so far into its track, a pass of which is so long (s), `at` by the wall clock (ms)
  | { readonly sink: number } // the dream begins: we sink past the title, and journey number so and so begins in the dark under it
  | { readonly begin: Begun; readonly journey: number } // the world begins to come apart
  | { readonly turns: Begun; readonly journey: number } // the journey that is on becomes another, number so and so
  | { readonly back: number } // nothing came of it: the world stands again so many seconds from now
  | { readonly burns: Two } // where the lantern is seen by now: it falls with whoever has it (the picture's pixels)
  | { readonly gate: Opening; readonly lit: PaneLight } // the opening of the gate that is walked into, and what its window is lit by
  | { readonly mouth: Eye; readonly pane: Pane | null; readonly walks: Walks | null } // the eye that gate is seen by now, how its window is, and whoever walks into it; and where the other place is seen from, once that comes (between.ts)
  | { readonly sheet: Sheet } // how the pictures of whoever walks in are laid out
  | { readonly shot: Shot; readonly pixels: Uint8Array } // and one of them, from every side (picture.ts)
  | { readonly given: true } // the world has them again, and shows them
  | { readonly land: ImageBitmap | null } // the picture of the land beyond it, once it is there
  | { readonly stir: true } // the last of it is going
  | { readonly shut: true } // nothing of it stands any more
  | { readonly lift: Two } // the other place comes: where the lantern hangs in it (the picture's pixels)
  | { readonly rest: true } // the world is whole over it
  | { readonly calm: boolean }
  | { readonly hold: boolean } // the clock stands (for a photograph), and is let go by `step`
  | { readonly step: number; readonly id: number; readonly seen: boolean } // so many seconds go by; `seen`: and a picture of it is drawn
  | { readonly end: true };

export type Said =
  | { readonly drawn: true }
  | { readonly whole: number } // every one of the seventy stands: before the menu (0), or on journey number so and so
  | { readonly gone: true } // we have sunk past the title
  | { readonly boot: Boot; readonly far: number; readonly at: number } // whoever walks on in the gate's window set a boot down, so far from the eye (m), `at` by the wall clock (ms)
  | { readonly stepped: number }
  | { readonly failed: string };

/** The wall clock, alike on the page and in a worker (ms). */
export const wall = (): number => performance.timeOrigin + performance.now();

export function createRunner(canvas: HTMLCanvasElement | OffscreenCanvas, say: (m: Said) => void): (m: Told) => void {
  const picture = createPicture(canvas);
  if (!picture) {
    say({ failed: 'no WebGL2' });
    return () => undefined;
  }
  const title = createClock();
  const journey = createBetween();
  let on: number | null = null; // the journey we are on
  let under = 0; // the journey that begins once we have sunk past the title
  let [w, h] = [640, 360];
  let fallen = false; // we have sunk past the title
  let resting = false; // nothing of it is seen
  const now = () => (on === null ? title.now : journey.now);
  const pass = (dt: number): void => {
    if (on !== null) {
      journey.pass(dt);
      const { tread } = journey;
      if (tread) say({ boot: tread.foot, far: tread.far, at: wall() });
      return;
    }
    title.pass(dt);
    if (!title.gone) return;
    [on, fallen] = [under, true];
    journey.begin({ way: 'title', eye: [0, 0], flame: [w / 2, h / 2], stress: 0 }, title.now);
    journey.shut();
  };
  const next: (fn: () => void) => void = typeof requestAnimationFrame === 'function' ? (fn) => void requestAnimationFrame(fn) : (fn) => void setTimeout(fn, 16);
  let [sized, held, ended, asked] = [false, false, false, false];
  let last = performance.now();
  let shown = last; // when the last frame came round
  const pace = createPace(picture.unaided);
  const finely = (): boolean => held || !(pace.eased || picture.unaided); // (a photograph is the picture as a graphics card draws it, whoever drew it)
  const told = { drawn: false, whole: -1, gone: false };
  (canvas as EventTarget).addEventListener('webglcontextlost', () => { // the graphics card was reset, or put away under a machine that slept
    if (ended) return;
    ended = true;
    say({ failed: 'the picture was lost' });
  });
  const reached = (): void => {
    if (fallen && !told.gone) {
      told.gone = true;
      say({ gone: true });
    }
    const n = on ?? 0;
    if ((on === null ? title.whole : journey.whole) && told.whole !== n) {
      told.whole = n;
      say({ whole: n });
    }
    if (on !== null && journey.over) resting = true; // (its last picture stays: water, and nothing in it)
  };
  const draw = (dt: number): void => {
    try {
      pass(dt);
      picture.draw(now(), finely());
    } catch (e) {
      ended = true;
      say({ failed: String(e) });
      return;
    }
    if (!told.drawn) {
      told.drawn = true;
      say({ drawn: true });
    }
    reached();
  };
  function frame(): void {
    asked = false;
    if (ended || held || resting) return;
    const at = performance.now();
    const due = pace.frame(at - shown);
    shown = at;
    if (due) {
      draw((at - last) / 1000);
      last = at;
    }
    run();
  }
  function run(): void {
    if (asked || !sized || held || ended || resting) return;
    asked = true;
    next(frame);
  }
  return (m) => {
    if ('size' in m) {
      [w, h] = m.size;
      picture.size(w, h);
      title.size(w, h);
      journey.size(w, h);
      if (!sized) [sized, last] = [true, performance.now()];
      if (held) picture.draw(now());
    } else if ('kindle' in m) (on === null ? title : journey).kindle(m.kindle);
    else if ('open' in m) {
      pace.anew(); // (what held it up in the dark was the making of the game)
      title.open(m.open, held ? 0 : Math.max(0, wall() - m.at) / 1000);
    } else if ('title' in m) (on === null ? title : journey).place(m.title, m.menu);
    else if ('lean' in m) title.lean(m.lean, m.chosen);
    else if ('look' in m) title.look(m.look);
    else if ('hear' in m) title.hear(m.hear === null ? null : m.hear + Math.max(0, wall() - m.at) / 1000, m.pass);
    else if ('sink' in m) {
      under = m.sink;
      title.sink();
    } else if ('begin' in m) {
      [on, resting, last] = [m.journey, false, performance.now()];
      journey.begin(m.begin);
    } else if ('turns' in m) {
      if (resting) last = performance.now();
      [on, resting] = [m.journey, false];
      journey.turns(m.turns);
    } else if ('back' in m) journey.back(m.back);
    else if ('burns' in m) journey.burns(m.burns);
    else if ('gate' in m) picture.gate(m.gate, m.lit);
    else if ('land' in m) picture.land(m.land);
    else if ('mouth' in m) journey.mouth(m.mouth, m.pane, m.walks);
    else if ('sheet' in m) {
      picture.sheet(m.sheet);
      journey.sheet(m.sheet);
    } else if ('shot' in m) {
      picture.shot(m.shot.slot, m.pixels);
      journey.shot(m.shot);
    } else if ('given' in m) journey.given();
    else if ('stir' in m) journey.stir();
    else if ('shut' in m) journey.shut();
    else if ('lift' in m) journey.lift(m.lift);
    else if ('rest' in m) resting = true;
    else if ('calm' in m) {
      title.calm(m.calm);
      journey.calm(m.calm);
    } else if ('hold' in m) [held, last] = [m.hold, performance.now()];
    else if ('step' in m) {
      for (let left = m.step; left > 1e-6 && !ended; left -= 1 / 60) pass(Math.min(left, 1 / 60)); // as many frames as would have been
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
