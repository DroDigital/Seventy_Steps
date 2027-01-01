/**
 * The deep on the page (2026-12-28; docs/TITLE.md, docs/VEIL.md): the black water that is there from the first moment (index.html paints its ground
 * before any script has run), in which the seventy lights come down while the game is made ready, which hangs behind the menu afterwards, and through
 * which we sink once a dream is begun. From then on it lies under the world, asleep and unseen while that is whole: a journey takes the world apart
 * over it, and it is what is seen until the other place stands. It is drawn in a worker (render/deep), on a canvas handed over to it, so that nothing
 * the page is busy with can make it stutter; where a worker cannot draw it, on the page; and where there is no WebGL 2 at all, the ground alone stands.
 * One picture pixel is so many whole pixels of the screen that there are about 360 rows: the game's own grain, and the name's.
 */

import { ABYSS_GROUND } from '../data/abyss';
import { WALKS_ON } from '../data/journeySounds';
import type { Begun } from '../render/deep/between';
import type { Eye, Pane, PaneLight } from '../render/deep/gate';
import type { Opening } from '../render/deep/picture';
import type { Said, Told } from '../render/deep/runner';
import type { Boot, Sheet, Shot, Walks } from '../render/deep/walker';
import { onReducedMotion, reducedMotion } from './menuFx';
import { pictureBox } from './uiScale';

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
  /** The menu opened, at `at` (performance.now()): the seventy are thrown to their places in the name by the thing's first beat. */
  open(spots: readonly Spot[], at: number): void;
  /** Where the name and the menu stand, or a place's name and the line under it: the light is quiet behind them (null: there is none). */
  place(name: DOMRect | null, menu: DOMRect | null): void;
  /** Where the chosen line is (CSS pixels): it is watched, and a new choice sends a ring through the water. */
  lean(x: number, y: number, chosen: boolean): void;
  /** The pointer moved there (CSS pixels): where the thing is an eye, it follows it. Null: there is none (it left the window, or the keys or a pad are used), and it looks at the chosen line. */
  look(at: readonly [number, number] | null): void;
  /** The title's theme is heard `at` seconds into its track, a pass of which is `pass` seconds long (null: it is not): the thing beats with it. */
  hear(at: number | null, pass: number): void;
  /** We sink past the title, and a journey begins in the dark under it: resolves once we are there. It lies over all of the page but the veil's words. */
  sink(): Promise<void>;
  /** A journey is on: from its beginning until the world is whole over it (`rest`). */
  readonly awake: boolean;
  /** The world begins to come apart over it (its places in shares of the game's picture, from the top left); `over`: there is no world, and it lies over the page, or only 'behind' what a scene lays over that (ui/cinemaUi.ts). */
  begin(how: Journey, over?: boolean | 'behind'): void;
  /** The journey that is on becomes another, however much of the world stands yet (whoever dies on the walk into a gate goes through none): what is seen of the one goes out, and the other begins out of that dark. */
  turns(how: Journey): void;
  /** Nothing came of it: the world stands again over it, so many seconds from now, and it is told of that again from now on. */
  back(seconds: number): void;
  /** Where the lantern is seen in the world by now, for as long as that stands (shares of the game's picture, from its top left): it falls with whoever has it. */
  burns(flame: readonly [number, number]): void;
  /** The gate that is walked into, what lights its window, and the picture of the land beyond it, once that is there. */
  gate(opening: Opening, lit: PaneLight, land: Promise<ImageBitmap | null>): void;
  /** The eye that gate is seen by in the world by now, and how its window is: it stands there until nothing else does; and once the other place comes, the eye that sees that, in the room of the gate one comes out of (render/deep/gate.ts). */
  mouth(eye: Eye, pane?: Pane | null, walks?: Walks | null): void;
  /** How the pictures of whoever walks into it are laid out; and one of them (its pixels are given away with it): render/walkSheet.ts takes them, and render/deep/walker.ts has them walk on there. */
  sheet(s: Sheet): void;
  shot(shot: Shot, pixels: Uint8Array): void;
  /** The world has them again, and shows them: they are not drawn here any more. */
  given(): void;
  /** Who hears them walk there: told each boot as it comes down (the right 1, the left -1), and how far from the eye that is (m). */
  treads(heard: (foot: Boot, far: number) => void): void;
  /** The last of the world is going: the first of the seventy lights may set out. */
  stir(): void;
  /** Nothing of the world stands any more. */
  shut(): void;
  /** Every one of the seventy stands on this journey (or nothing can draw them). */
  again(): Promise<void>;
  /** The other place comes over it, the lantern hanging there (shares of the game's picture, from its top left). */
  lift(flame: readonly [number, number]): void;
  /** The world is whole over it, or something else hides it: it is neither drawn nor laid under the picture until the next journey. */
  rest(): void;
  /** Whether it stands still (Settings: Reduced motion; it hears of that itself, but not of what was kept before the page had read it). */
  calm(on: boolean): void;
  /** Takes it off the page and lets go of the graphics card. */
  end(): void;
  /** For a photograph of a moment (tools/title_shots.mjs): the clock stands, and is let go by so many seconds (`seen`: and the picture is drawn). */
  hold(on: boolean): void;
  step(seconds: number, seen?: boolean): Promise<void>;
}

/** What a journey begins with (render/deep/between.ts), its places as shares of the game's picture instead of the deep's own pixels. */
export type Journey = Begun;

/** The rows a picture has, about: the game's own picture (640 x 360 by default), and the name's pixels. */
const ROWS = 360;
/** Seconds in which the dark comes over what the deep shows beside the game's picture, where the window is of another shape. */
const NARROWS = 0.5;
/** Where it lies among the page's layers: behind the menu (ui/titleScreen.ts is 5); over all of it but the veil's words, once we have sunk; and under the game's own canvas, which is laid out in the page itself. */
const LIES = { menu: '4', over: '7', under: '-1' } as const;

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
/** Whether there is one. */
export const deepMade = (): boolean => made !== null;

function createDeep(): Deep {
  const el = document.getElementById('deep') ?? document.body.appendChild(document.createElement('div'));
  el.id = 'deep';
  el.style.cssText = `position:fixed;z-index:${LIES.menu};overflow:hidden;pointer-events:none;background:${ABYSS_GROUND}`;
  let canvas: HTMLCanvasElement;
  let grid: Grid;
  let box = { left: 0, top: 0, width: innerWidth, height: innerHeight }; // what it fills: the window, or, under the world, the game's picture
  let within = false; // ...the game's picture
  let send: ((m: Told, give?: Transferable[]) => void) | null = null;
  let stop = (): void => undefined;
  let waiting: Told[] = []; // told before there was anything to hear it, or before the first picture: said again to what is made in its place
  let [drawn, lost, ended, readied] = [false, false, false, false];
  let settle = (): void => undefined;
  const whole = new Promise<void>((resolve) => (settle = resolve));
  let [journey, awake] = [0, false]; // the journey that is on, or was the last (0: none yet)
  let stood = (): void => undefined;
  let again = Promise.resolve();
  let sunk: (() => void) | null = null;
  let trodden = (_foot: Boot, _far: number): void => undefined;
  const steps = new Map<number, () => void>();

  const tell = (m: Told, give?: Transferable[]): void => {
    if (!drawn && !give) waiting.push(m); // (what is given away cannot be said twice)
    send?.(m, give);
  };
  const px = (n: number): string => `${n}px`;
  const fit = (): void => {
    const dpr = devicePixelRatio || 1;
    box = within ? pictureBox(innerWidth, innerHeight) : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    grid = gridOf(box.width, box.height, dpr);
    Object.assign(el.style, { left: px(box.left), top: px(box.top), width: px(box.width), height: px(box.height) });
    Object.assign(canvas.style, { left: px(grid.left / dpr), top: px(grid.top / dpr), width: px((grid.w * grid.k) / dpr), height: px((grid.h * grid.k) / dpr) });
    tell({ size: [grid.w, grid.h] });
  };
  /** It fills the game's picture (`on`), or the window again. */
  const keepWithin = (on: boolean): void => {
    Object.assign(el.style, { transition: '', clipPath: 'inset(0px)' });
    if (within === on) return;
    within = on;
    fit();
  };
  /** A place in the game's picture (shares of it, from its top left), in the deep's own pixels. */
  const at = ([x, y]: readonly [number, number]): [number, number] => {
    const [dpr, picture] = [devicePixelRatio || 1, pictureBox(innerWidth, innerHeight)];
    return [((picture.left + x * picture.width - box.left) * dpr - grid.left) / grid.k, ((picture.top + y * picture.height - box.top) * dpr - grid.top) / grid.k];
  };
  const setOut = (): void => {
    stood(); // (whoever waited for the one before)
    [journey, awake] = [journey + 1, true];
    again = new Promise((resolve) => (stood = resolve));
    if (lost) stood();
    el.style.visibility = 'visible';
  };
  const hear = (m: Said): void => {
    if ('drawn' in m) {
      [drawn, waiting] = [true, []];
      canvas.style.opacity = '1';
    } else if ('whole' in m) {
      if (m.whole === 0) settle();
      else if (m.whole === journey) stood();
    } else if ('gone' in m) {
      el.style.zIndex = LIES.over;
      sunk?.();
    } else if ('boot' in m) {
      if (awake && performance.timeOrigin + performance.now() - m.at < WALKS_ON.late) trodden(m.boot, m.far); // (the page may have been held a while: a step is heard as it is seen, or not at all)
    } else if ('stepped' in m) {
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
    if (readied || journey) settle();
    stood();
    sunk?.();
    for (const done of steps.values()) done();
  };

  function begin(inWorker: boolean): void {
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;image-rendering:pixelated;opacity:0;transition:opacity .7s ease-out';
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    const ready = (to: NonNullable<typeof send>): void => {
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
      ready((m, give = []) => worker.postMessage(m, give));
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
    (r.left + r.width / 2 - box.left) / box.width,
    1 - (r.top + r.height / 2 - box.top) / box.height,
    Math.max(((r.width / 2) * wide) / box.width, least[0]),
    Math.max(r.height / 2 / box.height, least[1]),
  ];
  tell({ calm: reducedMotion() });
  onReducedMotion(() => tell({ calm: reducedMotion() }));
  let id = 0;
  const deep: Deep = {
    el,
    whole,
    kindle(share) {
      if (share >= 1) readied = true;
      tell({ kindle: share });
      if (lost && readied) settle();
    },
    open(spots, when) {
      const dpr = devicePixelRatio || 1;
      tell({ open: spots.map((s) => ({ x: (s.x * dpr - grid.left) / grid.k, y: (s.y * dpr - grid.top) / grid.k, at: s.at })), at: performance.timeOrigin + when });
    },
    place: (name, menu) => tell({ title: name && across(name, 0.72, [0, 0]), menu: menu && across(menu, 0.9, [0.1, 0.12]) }),
    lean: (x, y, chosen) => tell({ lean: [x / innerWidth, 1 - y / innerHeight], chosen }),
    look: (to) => tell({ look: to && [to[0] / innerWidth, 1 - to[1] / innerHeight] }),
    hear: (theme, pass) => tell({ hear: theme, pass, at: performance.timeOrigin + performance.now() }),
    sink: () => new Promise((resolve) => {
      setOut();
      if (lost) {
        el.style.zIndex = LIES.over;
        setTimeout(resolve, 900); // (the menu goes, and the ground stands alone)
        return;
      }
      sunk = resolve;
      tell({ sink: journey });
      setTimeout(resolve, 4000); // (a picture that never came back must not keep the world shut)
    }),
    get awake() {
      return awake && !ended;
    },
    begin(how, over = false) {
      setOut();
      el.style.zIndex = !over ? LIES.under : over === 'behind' ? LIES.menu : LIES.over;
      keepWithin(!over);
      tell({ begin: { ...how, flame: at(how.flame) }, journey });
    },
    turns(how) {
      if (!awake) return deep.begin(how);
      setOut();
      tell({ turns: { ...how, flame: at(how.flame) }, journey });
    },
    back: (seconds) => tell({ back: seconds }),
    burns: (flame) => tell({ burns: at(flame) }),
    gate(opening, lit, land) {
      const mine = journey;
      tell({ gate: opening, lit });
      tell({ land: null });
      void land.catch(() => null).then((picture) => (mine === journey && awake ? picture && tell({ land: picture }) : picture?.close()));
    },
    mouth: (eye, pane = null, walks = null) => tell({ mouth: eye, pane, walks }),
    sheet: (s) => tell({ sheet: s }),
    shot: (shot, pixels) => tell({ shot, pixels }, [pixels.buffer as ArrayBuffer]),
    given: () => tell({ given: true }),
    treads: (heard) => void (trodden = heard),
    stir: () => tell({ stir: true }),
    shut: () => tell({ shut: true }),
    again: () => again,
    lift(flame) {
      el.style.zIndex = LIES.under; // (the game's canvas is over it from here on, and shows nothing yet)
      if (!within) {
        const [picture, to] = [pictureBox(innerWidth, innerHeight), el.style];
        to.transition = `clip-path ${NARROWS}s ease-in-out`;
        to.clipPath = `inset(${px(picture.top)} ${px(picture.left)})`;
      }
      tell({ lift: at(flame) });
    },
    rest() {
      if (!awake) return;
      awake = false;
      stood();
      el.style.visibility = 'hidden';
      tell({ rest: true });
      keepWithin(true);
    },
    calm: (on) => tell({ calm: on }),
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
