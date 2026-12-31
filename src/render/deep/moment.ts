/**
 * The water's clock before the menu and behind it (2026-12-28; docs/TITLE.md): what is seen at a moment, out of what has happened so far. The page
 * says what happens (so much is made ready, the menu opens, a line is chosen, a choice begins the dream); from then on all of it is time. What is
 * seen between two places, and under the title once we have sunk, has a clock of its own (between.ts). Pure: no canvas, so a test can live
 * through a start in a blink (tests/deepMoment.test.ts), and a picture can be taken of any second.
 */

import type { Door } from './gate';
import { BEAT, createPulse, heartAt, RUNS } from './score';
import { FALL, LIGHT_POINTS, lightsAt, SEVENTY, type Swim } from './seventy';

export type Four = readonly [number, number, number, number];
const FOUR = [0, 1, 2, 3] as const;
export type Three = readonly [number, number, number];
export type Two = readonly [number, number];

export interface Moment {
  t: number; // the water's clock (s)
  beats: number; // the thing's own: beats of its heart since the first (score.ts)
  looks: boolean; // it only looks in, as an eye (between two places); otherwise it does what the score says
  gaze: Two; // where it looks as an eye: to the right and up, 1 as far as it goes
  trails: Two; // and the same of the iris about its pupil, which comes a little after that
  stirs: number; // how far what it follows has roused it (0..1): its iris lights up by that
  rise: number; // how far it has come up: 0 under the picture, 1 where it hangs
  shade: number; // how much of a dark it is in the water before there is any light of it (0..1)
  lit: number; // how far down its lights have come on: 0 none, 1 the bell, 2 to the ends of its threads
  stroke: number; // beats since it answered the choice that begins the dream (far more than one: it has not)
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
  door: Door | null; // a gate in the dark, with the land beyond it in its window
  stair: Four; // the stair into the dream: how many turns down it we are, how far it has turned (turns), how many of its steps are lit, how strong all of it is
  tint: Four; // the colour the seventy are lit in, and how far they take it (0: the violets)
  thread: Two; // the living line under the place's name: how far it is drawn out from its middle, how strong
  onward: Three; // how far we have gone forward, how fast we go (flake lengths), and whether that is what the snow shows (0: it sinks; 1: it comes toward us)
}

/** Water with nothing in it. */
export const still = (): Moment => ({
  t: 0, beats: 0, looks: false, gaze: [0, 0], trails: [0, 0], stirs: 0, rise: 0, shade: 0, lit: 0, stroke: 99, open: 0, sunk: 0, speed: 0, dusk: 0,
  title: [0.5, 0.7, 0.145, 0.095], menu: [0.5, 0.34, 0.12, 0.175], lean: [0.5, 0.36, 99],
  lights: new Float32Array(LIGHT_POINTS * 4), calm: false,
  eye: [0, 0, 1, 1], flame: [0, 0, 0, 1], glow: [1, 0.62, 0.24], door: null, stair: [0, 0, 0, 0], tint: [0, 0, 0, 0], thread: [0, 0], onward: [0, 0, 0],
});

/** When, before the menu, the thing begins to come up in the dark, and when it is there (s): a quick start never sees it. How soon a dark it is, and how soon that is gone once the menu opens: its light finds it where it hangs. */
const COMES = [5, 27] as const;
const DARKENS = 5;
const CLEARS = 0.42;
/** The least seconds between two of the seventy, however quick the work: they are seen to come, one by one. */
const APART = 0.017;
/** Where in a beat it stands where nothing is to move: its light is half down the threads, and no longer glaring; and how long it takes to come up out of the dark there, all of it at once (s). */
const STANDS = 0.26;
const FADES = 1.6;
/** When, after the menu opens, the light grows quiet behind the words: as they come, and not before (s). */
const OPENS = [0.75, 1.7] as const;
/** How fast the quiet behind the words goes after them as a page changes (1/s). */
const FOLLOWS = 4;
/** Seconds of sinking, once a choice is made; and how fast we go by the end of it (screens a second). */
export const SINKS = 1.7;
const FALLS = 3.6;
/** It answers the choice with a stroke of its own, so many times as quick as one of its beats. */
const STROKE = 2.2;
/** The thing's own light goes with it, back up its threads from their ends and out at its crown, and this much of the water's (0..1). */
const DIMS = 0.15;
/** Far down, where we wait for the world: how fast we drift on, how long the fall takes to ease into it (s), and how long the eye to see again (s). */
export const DRIFTS = 0.045;
const EASES = 0.5;
export const SEES = 0.6;
/** How fast we go `down` seconds after the fall's end (between.ts goes on from there). */
export const eased = (down: number): number => DRIFTS + (FALLS - DRIFTS) * Math.exp(-down / EASES);
export const clamp = (v: number): number => Math.min(1, Math.max(0, v));
export const smooth = (a: number, b: number, v: number): number => ((x) => x * x * (3 - 2 * x))(clamp((v - a) / (b - a)));

/**
 * The eye follows what moves as something so large does: it sets out at once, and softly; the farther behind it is the faster it comes (1/s: near by, and as far off as this and more), so that it is never left
 * behind and never stops on the way; and it comes to rest without going too far. The iris comes after its pupil (1/s).
 */
const FOLLOW = { near: 9, far: 15, off: [0.1, 0.9], iris: 11 } as const;
/** What it follows rouses it: at so quick a look (1/s) wholly, and so quickly (1/s); it calms down far slower. */
const ROUSED = { at: 1.1, up: 4, down: 1.1 } as const;
/** It stays with that for as long as it moves, and so long after (s, and as many more). Then it looks at us for a while, and back at it: left alone it is not dead. Where there is no pointer it looks at the chosen line, and at us more. */
const RESTS = { pointer: { there: [7, 5], us: [1.8, 1.6] }, line: { there: [2.2, 2.6], us: [2.4, 4.2] } } as const;
/** How far before the page it stands (halves of the picture's height): what is so far aside of its middle it turns half a right angle to. */
const BEFORE = 0.85;

export const toward = (a: Four, b: Four, k: number): Four => FOUR.map((i) => a[i] + (b[i] - a[i]) * k) as unknown as Four;

export interface Clock {
  readonly now: Moment;
  /** The picture's size, in its own pixels. */
  size(w: number, h: number): void;
  /** So much of the game is made ready (0..1): as many of the seventy come down. */
  kindle(share: number): void;
  /** The menu opened `ago` seconds since: a breath's hold, and at the thing's first beat the seventy are thrown to the letters. */
  open(to: Swim['to'], ago?: number): void;
  /** The theme is heard, so many seconds into its track, a pass of which is `pass` seconds long (score.ts). */
  hear(at: number | null, pass: number): void;
  place(title: Four | null, menu: Four | null): void;
  lean(at: Two, chosen: boolean): void;
  /** The pointer is there: the eye looks at it, wherever it goes. Null: there is none (it left the window, or the keys are used), and it looks at the chosen line. */
  look(at: Two | null): void;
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
  let swim: { to: Swim['to']; from: Two; seconds: number } | null = null;
  let sinking = -1;
  let aim: Two = [0.5, 0.36];
  let struck = 99;
  const pulse = createPulse();
  let pointer: Two | null = null; // where that is, as far as there is one
  let goes: Two = [0, 0]; // how fast its look is going (1/s)
  let us = true; // it looks at us...
  let rests: number = RESTS.line.us[0]; // ...or at what it follows, for so much longer (s)
  let glances = 0;
  const now = still();
  let [name, page]: [Four, Four] = [now.title, now.menu]; // where the name and the menu stand
  const gone = (): boolean => sinking >= SINKS;
  /** Which way it looks to see a place in the picture (its shares), from the middle of the words, where it is: ever a little farther, out to the last corner. */
  const towards = (at: Two): Two => {
    const middle = name[1] + name[3] + page[1] - page[3] - 1;
    const [x, y] = [((at[0] - 0.5) * 2 * w) / h, at[1] * 2 - 1 - middle];
    const far = Math.hypot(x, y);
    const turns = Math.atan(far / BEFORE) / Math.atan(Math.hypot(w / h, 1 + Math.abs(middle)) / BEFORE) / Math.max(far, 1e-6);
    return [x * turns, y * turns];
  };
  const chance = (n: number): number => ((v) => v - Math.floor(v))(Math.sin(n * 12.9898 + 4.1) * 43758.5453);
  /** It looks at us from now on, or at what it follows, for a while. */
  const turn = (to: 'us' | 'there'): void => {
    us = to === 'us';
    const [least, more] = RESTS[pointer ? 'pointer' : 'line'][to];
    rests = least + more * chance(++glances);
  };
  const watch = (dt: number): void => {
    if ((rests -= dt) < 0) turn(us ? 'there' : 'us');
    const to = us ? ([0, 0] as const) : towards(pointer ?? aim);
    const [x, y] = [now.gaze[0] - to[0], now.gaze[1] - to[1]];
    // a weight on a spring that just does not swing, so many frames as there may be
    const quick = FOLLOW.near + (FOLLOW.far - FOLLOW.near) * smooth(...FOLLOW.off, Math.hypot(x, y));
    const left = Math.exp(-quick * dt);
    const [a, b] = [(goes[0] + quick * x) * dt, (goes[1] + quick * y) * dt];
    goes = [(goes[0] - quick * a) * left, (goes[1] - quick * b) * left];
    now.gaze = [to[0] + (x + a) * left, to[1] + (y + b) * left];
    const after = 1 - Math.exp(-FOLLOW.iris * dt);
    now.trails = [now.trails[0] + (now.gaze[0] - now.trails[0]) * after, now.trails[1] + (now.gaze[1] - now.trails[1]) * after];
    const roused = Math.min(1, Math.hypot(...goes) / ROUSED.at);
    now.stirs += (roused - now.stirs) * (1 - Math.exp(-(roused > now.stirs ? ROUSED.up : ROUSED.down) * dt));
  };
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
      swim = { to, from: heartAt(now, w, h), seconds: ago };
      pulse.begin(ago);
      for (let i = 0; i < SEVENTY; i++) if (since[i] < 0) since[i] = 0; // (opened early: those not yet come go straight to their letters)
    },
    hear: (at, long) => pulse.hear(at, long),
    look(at) {
      const had = pointer;
      pointer = at;
      if (at || had) turn('there');
    },
    place(title, menu) {
      [name, page] = [title ?? name, menu ?? page];
      if (now.open === 0) [now.title, now.menu] = [name, page]; // (nothing is kept quiet yet: it is simply where they will stand)
    },
    lean(at, chosen) {
      aim = at;
      if (chosen) {
        struck = 0;
        if (!pointer) turn('there'); // (where there is one, the line under it is lit as it comes by: it is what is followed)
      }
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
      if (swim && !now.calm) pulse.pass(dt);
      now.beats = now.calm ? STANDS : pulse.beats;
      now.open = smooth(OPENS[0], OPENS[1], o);
      now.eye = [0, 0, 1, now.calm ? smooth(0, FADES, o) : 1];
      now.lit = now.calm ? (o > 0 ? 3 : 0) : now.beats < 0 || !swim ? 0 : Math.min(3, Math.max(now.lit, now.beats < RUNS.hem ? now.beats / RUNS.hem : 1 + (now.beats - RUNS.hem) / RUNS.ends));
      // unlit, it is a dark that comes up in a long wait; that goes back into the dark about it before there is any light
      if (o < 0) [now.rise, now.shade] = now.calm ? [1, 0] : [smooth(COMES[0], COMES[1], now.t), smooth(COMES[0], COMES[0] + DARKENS, now.t)];
      else now.shade = Math.max(0, now.shade - dt / CLEARS);
      if (o >= 0 && now.shade === 0) now.rise = 1;
      if (!now.calm) watch(dt);
      const ease = 1 - Math.exp(-dt * 5);
      const follow = 1 - Math.exp(-dt * FOLLOWS);
      [now.title, now.menu] = [toward(now.title, name, follow), toward(now.menu, page, follow)];
      struck += dt;
      now.lean = [now.lean[0] + (aim[0] - now.lean[0]) * ease, now.lean[1] + (aim[1] - now.lean[1]) * ease, struck];
      if (sinking >= 0) {
        sinking += dt;
        const k = clamp(sinking / SINKS);
        if (!now.calm) now.stroke = (sinking * STROKE) / BEAT;
        now.speed = now.calm ? 0 : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = now.calm ? smooth(0, 0.97, k) : DIMS * smooth(0.3, 0.9, k); // (where nothing moves, only the dark can take it away)
        if (!now.calm) now.lit = Math.min(now.lit, 3 - 2 * smooth(0.3, 0.96, k), k < 0.9 ? 3 : 1 - smooth(0.9, 1, k)); // (its threads' ends draw away above us, not much faster than we fall)
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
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
