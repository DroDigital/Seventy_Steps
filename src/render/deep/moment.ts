/**
 * The water's clock before the menu and behind it (2026-12-28; docs/TITLE.md): what is seen at a moment, out of what has happened so far. The page
 * says what happens (so much is made ready, the menu opens, a line is chosen, a choice begins the dream); from then on all of it is time. What is
 * seen between two places, and under the title once we have sunk, has a clock of its own (between.ts). Pure: no canvas, so a test can live
 * through a start in a blink (tests/deepMoment.test.ts), and a picture can be taken of any second.
 */

import { FALL, LIGHT_POINTS, lightsAt, SEVENTY, type Swim } from './seventy';
import { LOOP } from './thing';

export type Four = readonly [number, number, number, number];
const FOUR = [0, 1, 2, 3] as const;
export type Three = readonly [number, number, number];
export type Two = readonly [number, number];

export interface Moment {
  t: number; // the water's clock (s)
  face: number; // how far the thing has turned to face us: 0 it hangs, 1 it is the eye
  rise: number; // how far it has come up: 0 under the picture, 1 where it hangs
  lit: number; // how far down its lights have come on: 0 none, 1 the bell, 2 to the ends of its threads
  open: number; // how far there is a page to keep quiet behind (0..1)
  sunk: number; // how far we have sunk (screens), and how fast
  speed: number;
  dusk: number; // how much of all light is gone (0..1)
  title: Four; // where the name and the menu stand: middle and half size, 0..1 from the picture's bottom left
  menu: Four;
  lean: readonly [number, number, number]; // the chosen line, and how many seconds ago it was chosen
  lights: Float32Array; // the seventy (render/deep/seventy.ts)
  calm: boolean;
  // between two places (between.ts)
  eye: Four; // where the thing is seen: aside from the picture's middle (shares of its width and height, y up), its size and how bright, each against the title's
  flame: Four; // the lantern's flame: where (the picture's pixels from its top left), how strong, how large
  glow: Three; // the colour it burns in (0..1)
  door: Four; // the light in a far gate's arch: where its middle is (pixels), how near (its size against the arch's own), how strong
  stair: Four; // the stair into the dream: how many turns down it we are, how far it has turned (turns), how many of its steps are lit, how strong all of it is
  tint: Four; // the colour the seventy are lit in, and how far they take it (0: the violets)
  thread: Two; // the living line under the place's name: how far it is drawn out from its middle, how strong
  onward: Three; // how far we have gone forward, how fast we go (flake lengths), and whether that is what the snow shows (0: it sinks; 1: it comes toward us)
}

/** Water with nothing in it. */
export const still = (): Moment => ({
  t: 0, face: 0, rise: 0, lit: 0, open: 0, sunk: 0, speed: 0, dusk: 0,
  title: [0.5, 0.7, 0.145, 0.095], menu: [0.5, 0.34, 0.12, 0.175], lean: [0.5, 0.36, 99],
  lights: new Float32Array(LIGHT_POINTS * 4), calm: false,
  eye: [0, 0, 1, 1], flame: [0, 0, 0, 1], glow: [1, 0.62, 0.24], door: [0, 0, 1, 0], stair: [0, 0, 0, 0], tint: [0, 0, 0, 0], thread: [0, 0], onward: [0, 0, 0],
});

/** When, before the menu, the thing begins to come up in the dark, and when it is there (s): a quick start never sees it. */
const COMES = [5, 27] as const;
/** The least seconds between two of the seventy, however quick the work: they are seen to come, one by one. */
const APART = 0.017;
/** How far into its loop the thing is as the menu opens: it hangs for a while yet, then turns to look (the eye is there some twenty seconds on). */
const OPENS_AT = 24;
/** Seconds its lights take to run from its crown to the ends of its threads. */
const WAKES = 3.4;
/** How fast the quiet behind the words goes after them as a page changes (1/s). */
const FOLLOWS = 4;
/** Seconds of sinking, once a choice is made; and how fast we go by the end of it (screens a second). */
export const SINKS = 1.7;
const FALLS = 3.6;
/** The thing's own light goes with it, back up its threads from their ends and out at its crown, and this much of the water's (0..1). */
const DIMS = 0.15;
/** Far down, where we wait for the world: how fast we drift on, how long the fall takes to ease into it (s), and how long the eye to see again (s). */
export const DRIFTS = 0.045;
const EASES = 0.5;
export const SEES = 0.6;
/** How fast we go `down` seconds after the fall's end. */
export const eased = (down: number): number => DRIFTS + (FALLS - DRIFTS) * Math.exp(-down / EASES);
export const clamp = (v: number): number => Math.min(1, Math.max(0, v));
export const smooth = (a: number, b: number, v: number): number => ((x) => x * x * (3 - 2 * x))(clamp((v - a) / (b - a)));

/** How far it has turned to face us, `c` seconds into its loop. */
export const facing = (c: number): number => ((k) => smooth(0.4, 0.56, k) * (1 - smooth(0.74, 0.92, k)))((((c % LOOP) + LOOP) % LOOP) / LOOP);

export const toward = (a: Four, b: Four, k: number): Four => FOUR.map((i) => a[i] + (b[i] - a[i]) * k) as unknown as Four;

export interface Clock {
  readonly now: Moment;
  /** The picture's size, in its own pixels. */
  size(w: number, h: number): void;
  /** So much of the game is made ready (0..1): as many of the seventy come down. */
  kindle(share: number): void;
  /** The menu opened `ago` seconds since: the seventy leave for the letters, and the thing wakes. */
  open(to: Swim['to'], ago?: number): void;
  place(title: Four | null, menu: Four | null): void;
  lean(at: Two, chosen: boolean): void;
  /** The dream begins: we sink. */
  sink(): void;
  calm(on: boolean): void;
  /** Lets `dt` seconds pass. */
  pass(dt: number): void;
  /** Whether every light has landed; and whether we have sunk past all of it, into the dark where they come again (between.ts). */
  readonly whole: boolean;
  readonly gone: boolean;
}

export function createClock(): Clock {
  let [w, h] = [640, 360];
  let share = 0;
  let sent = 0; // how many of the seventy have set out
  let gap = 0; // since the last one did
  const since = new Float64Array(SEVENTY).fill(-1);
  let swim: { to: Swim['to']; seconds: number } | null = null;
  let sinking = -1;
  let aim: Two = [0.5, 0.36];
  let struck = 99;
  const now = still();
  let [name, page]: [Four, Four] = [now.title, now.menu]; // where the name and the menu stand
  const gone = (): boolean => sinking >= SINKS;
  const draw = (): void => lightsAt(now.lights, now.t, since, w, h, swim, now.calm, now.sunk * h);
  return {
    now,
    size(width, height) {
      [w, h] = [width, height];
      draw();
    },
    kindle: (to) => void (share = Math.max(share, clamp(to))),
    open(to, ago = 0) {
      if (swim) return;
      swim = { to, seconds: ago };
      for (let i = 0; i < SEVENTY; i++) if (since[i] < 0) since[i] = 0; // (opened early: those not yet come go straight to their letters)
    },
    place(title, menu) {
      [name, page] = [title ?? name, menu ?? page];
      if (now.open === 0) [now.title, now.menu] = [name, page]; // (nothing is kept quiet yet: it is simply where they will stand)
    },
    lean(at, chosen) {
      aim = at;
      if (chosen) struck = 0;
      if (!swim || swim.seconds < 0.1) now.lean = [at[0], at[1], struck]; // (the first line is simply where it looks)
    },
    sink: () => void (sinking = Math.max(sinking, 0)),
    calm: (on) => void (now.calm = on),
    pass(dt) {
      now.t += now.calm ? 0 : dt;
      gap += dt;
      const wanted = Math.floor(share * SEVENTY + 1e-6);
      while (sent < wanted && gap >= APART && !swim) { // no faster than they can be seen to come, and never all in one frame
        since[sent++] = 0;
        gap = Math.min(gap - APART, APART * 3);
      }
      for (let i = 0; i < SEVENTY; i++) if (since[i] >= 0) since[i] += dt;
      if (swim) swim.seconds += dt;
      const o = swim?.seconds ?? -1;
      now.open = smooth(0, 1.6, o);
      now.lit = now.calm ? (o < 0 ? 0 : 3 * smooth(0, 1.2, o)) : o < 0.35 ? 0 : (2 * (o - 0.35)) / WAKES;
      now.lit = Math.min(3, now.lit);
      now.face = o < 0 || now.calm ? 0 : facing(OPENS_AT + o);
      const risen = now.calm ? 1 : o < 0 ? smooth(COMES[0], COMES[1], now.t) : 1;
      now.rise = o < 0 || now.calm ? risen : 1 - (1 - now.rise) * Math.exp(-dt * 1.25 * smooth(-0.4, 0.9, o)); // (woken before it was there, it comes up the rest of the way at once, slowing as it nears)
      const ease = 1 - Math.exp(-dt * 5);
      const follow = 1 - Math.exp(-dt * FOLLOWS);
      [now.title, now.menu] = [toward(now.title, name, follow), toward(now.menu, page, follow)];
      struck += dt;
      now.lean = [now.lean[0] + (aim[0] - now.lean[0]) * ease, now.lean[1] + (aim[1] - now.lean[1]) * ease, struck];
      if (sinking >= 0) {
        const there = gone();
        sinking += dt;
        const k = clamp(sinking / SINKS);
        const down = Math.max(0, sinking - SINKS); // seconds we have been down there
        now.speed = now.calm ? 0 : there ? eased(down) : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = (now.calm ? smooth(0, 0.97, k) : DIMS * smooth(0.3, 0.9, k)) * (1 - smooth(0, SEES, down)); // (where nothing moves, only the dark can take it away)
        if (!now.calm) now.lit = Math.min(now.lit, k < 0.85 ? 3 - 2 * smooth(0.25, 0.85, k) : 1 - smooth(0.85, 1, k));
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
        if (there) [now.rise, now.lit, now.face] = [0, 0, 0]; // (it hangs far above us)
        else if (gone()) { // we are past them all: they are let go of
          [share, sent, gap, swim] = [0, 0, 0, null];
          since.fill(-1);
        }
      }
      draw();
    },
    get whole() {
      return sent === SEVENTY && since[SEVENTY - 1] >= FALL;
    },
    get gone() {
      return gone();
    },
  };
}
