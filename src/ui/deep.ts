/**
 * The deep on the page (2026-12-28; docs/TITLE.md): the black water that is there from the first moment (index.html paints its ground before any
 * script has run), in which the seventy lights come down while the game is made ready, which hangs behind the menu afterwards, and through which we
 * sink once a dream is begun, to wait in it far down while the world is made. It is drawn in a worker (render/deep), on a canvas handed over to it, so that nothing the page is busy with can make it stutter; where a worker cannot draw
 * it, on the page; and where there is no WebGL 2 at all, the ground alone stands. One picture pixel is so many whole pixels of the screen
 * that there are about 360 rows: the game's own grain, and the name's.
 */

import { ABYSS_GROUND } from '../data/abyss';
import type { Said, Told } from '../render/deep/runner';

/** A place on the page (CSS pixels), and the second after the opening at which a light is to be there. */
export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly at: number;
}

export interface Deep {
  readonly el: HTMLElement;
  /** So much of the game is made ready (0..1): as many of the seventy come down. */
  kindle(share: number): void;
  /** Every one of the seventy has landed (or, where nothing can be drawn, all is made ready). */
  readonly whole: Promise<void>;
  /** The menu opened, at `at` (performance.now()): the seventy swim to their places in the name, and the thing wakes. */
  open(spots: readonly Spot[], at: number): void;
  /** Where the name and the menu stand: the light is quiet behind them (null: there is none). */
  place(name: DOMRect | null, menu: DOMRect | null): void;
  /** Where the chosen line is (CSS pixels): it is watched, and a new choice sends a ring through the water. */
  lean(x: number, y: number, chosen: boolean): void;
  /** We sink: resolves once it is dark. From there it lies over all of the page but the veil's words, and `kindle` is told how much of the world is made. */
  sink(): Promise<void>;
  /** Whether we have sunk, and there is a picture of the dark down there. */
  readonly stands: boolean;
  /** Every one of the seventy has come again, down there. */
  again(): Promise<void>;
  /** Whether it stands still (Settings: Reduced motion). */
  calm(on: boolean): void;
  /** Takes it off the page and lets go of the graphics card. */
  end(): void;
  /** For a photograph of a moment (tools/title_shots.mjs): the clock stands, and is let go by so many seconds (`seen`: and the picture is drawn). */
  hold(on: boolean): void;
  step(seconds: number, seen?: boolean): Promise<void>;
}

/** The rows a picture has, about: the game's own picture (640 x 360 by default), and the name's pixels. */
const ROWS = 360;

export interface Grid {
  readonly k: number; // screen pixels to one of the picture's
  readonly w: number;
  readonly h: number;
  readonly left: number; // where the picture begins, in screen pixels: it reaches a little past the window's edges where they do not divide
  readonly top: number;
}

/** The picture for a window of `width` x `height` CSS pixels at `dpr`. */
export function gridOf(width: number, height: number, dpr: number): Grid {
  const [dw, dh] = [Math.max(1, Math.round(width * dpr)), Math.max(1, Math.round(height * dpr))];
  const k = Math.max(1, Math.round(dh / ROWS));
  const [w, h] = [Math.ceil(dw / k), Math.ceil(dh / k)];
  return { k, w, h, left: Math.floor((dw - w * k) / 2), top: Math.floor((dh - h * k) / 2) };
}

let made: Deep | null = null;

/** The one deep there is on a page: made when first asked for (boot.ts, before the game itself is loaded). */
export const theDeep = (): Deep => (made ??= createDeep());

function createDeep(): Deep {
  const el = document.getElementById('deep') ?? document.body.appendChild(document.createElement('div'));
  el.id = 'deep';
  el.style.cssText = `position:fixed;inset:0;z-index:4;overflow:hidden;pointer-events:none;background:${ABYSS_GROUND}`;
  let canvas: HTMLCanvasElement;
  let grid: Grid;
  let send: ((m: Told) => void) | null = null;
  let stop = (): void => undefined;
  let waiting: Told[] = []; // told before there was anything to hear it, or before the first picture: said again to what is made in its place
  let [drawn, lost, ended, readied, down] = [false, false, false, false, false];
  let settle = (): void => undefined;
  const whole = new Promise<void>((resolve) => (settle = resolve));
  let again = Promise.resolve();
  let sunk: (() => void) | null = null;
  const steps = new Map<number, () => void>();

  const tell = (m: Told): void => {
    if (!drawn) waiting.push(m);
    send?.(m);
  };
  const fit = (): void => {
    const dpr = devicePixelRatio || 1;
    grid = gridOf(innerWidth, innerHeight, dpr);
    Object.assign(canvas.style, { left: `${grid.left / dpr}px`, top: `${grid.top / dpr}px`, width: `${(grid.w * grid.k) / dpr}px`, height: `${(grid.h * grid.k) / dpr}px` });
    tell({ size: [grid.w, grid.h] });
  };
  const hear = (m: Said): void => {
    if ('drawn' in m) {
      [drawn, waiting] = [true, []];
      canvas.style.opacity = '1';
    } else if ('whole' in m) settle();
    else if ('gone' in m) {
      down = true;
      again = new Promise((resolve) => (settle = resolve));
      el.style.zIndex = '8'; // (the veil's own, which comes after it on the page: ui/veil.ts)
      sunk?.();
    }
    else if ('stepped' in m) {
      steps.get(m.stepped)?.();
      steps.delete(m.stepped);
    }
  };
  /** Nothing can draw it: the ground stands alone, and nobody waits for a light. */
  const give = (why: unknown): void => {
    if (ended || lost) return;
    console.warn('The deep is not drawn', why);
    [lost, send] = [true, null];
    canvas.remove();
    if (readied || down) settle();
    sunk?.();
    for (const done of steps.values()) done();
  };

  function begin(inWorker: boolean): void {
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;image-rendering:pixelated;opacity:0;transition:opacity .7s ease-out';
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    const ready = (to: (m: Told) => void): void => {
      send = to;
      const said = waiting;
      waiting = [];
      for (const m of said) tell(m);
    };
    if (inWorker) {
      const worker = new Worker(new URL('../render/deep/deepWorker.ts', import.meta.url), { type: 'module' });
      let failed = false;
      const elsewhere = (why: unknown): void => { // a worker that cannot draw (an older Safari's): the page can
        if (failed || ended) return;
        failed = true;
        worker.terminate();
        if (drawn) return give(why);
        send = null;
        canvas.remove();
        begin(false);
        fit();
      };
      worker.onmessage = ({ data }: MessageEvent<Said>) => ('failed' in data ? elsewhere(data.failed) : hear(data));
      worker.onerror = (e) => elsewhere(e.message);
      stop = () => worker.terminate();
      const off = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: off }, [off]);
      ready((m) => worker.postMessage(m));
      return;
    }
    stop = () => undefined;
    void import('../render/deep/runner').then(({ createRunner }) => {
      if (!ended) ready(createRunner(canvas, (m) => ('failed' in m ? give(m.failed) : hear(m))));
    }).catch(give);
  }

  try {
    begin(typeof Worker !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype);
  } catch (e) {
    give(e);
  }
  fit();
  addEventListener('resize', fit);

  const across = (r: DOMRect, wide: number, least: readonly [number, number]): readonly [number, number, number, number] => [
    (r.left + r.width / 2) / innerWidth,
    1 - (r.top + r.height / 2) / innerHeight,
    Math.max(((r.width / 2) * wide) / innerWidth, least[0]),
    Math.max(r.height / 2 / innerHeight, least[1]),
  ];
  let id = 0;
  const deep: Deep = {
    el,
    whole,
    kindle(share) {
      if (share >= 1) readied = true;
      tell({ kindle: share });
      if (lost && readied) settle();
    },
    open(spots, at) {
      const dpr = devicePixelRatio || 1;
      tell({ open: spots.map((s) => ({ x: (s.x * dpr - grid.left) / grid.k, y: (s.y * dpr - grid.top) / grid.k, at: s.at })), at: performance.timeOrigin + at });
    },
    place: (name, menu) => tell({ title: name && across(name, 0.72, [0, 0]), menu: menu && across(menu, 0.9, [0.1, 0.12]) }),
    lean: (x, y, chosen) => tell({ lean: [x / innerWidth, 1 - y / innerHeight], chosen }),
    sink: () => new Promise((resolve) => {
      if (lost) {
        el.style.transition = 'opacity 1.1s ease-in'; // (over the page's own black)
        el.style.opacity = '0';
        setTimeout(resolve, 1100);
        return;
      }
      sunk = resolve;
      tell({ sink: true });
      setTimeout(resolve, 4000); // (a picture that never came back must not keep the world shut)
    }),
    calm: (on) => tell({ calm: on }),
    get stands() {
      return down && !lost && !ended;
    },
    again: () => again,
    end() {
      if (ended) return;
      tell({ end: true });
      ended = true;
      removeEventListener('resize', fit);
      el.remove();
      setTimeout(stop, 500);
      if (made === deep) made = null;
    },
    hold: (on) => tell({ hold: on }),
    step: (seconds, seen = true) => new Promise((resolve) => {
      if (lost) return resolve();
      steps.set(++id, resolve);
      tell({ step: seconds, id, seen });
    }),
  };
  return deep;
}
