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
  t: 0, beats: 0, looks: false, gaze: [0, 0], rise: 0, shade: 0, lit: 0, stroke: 99, open: 0, sunk: 0, speed: 0, dusk: 0,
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
 * The eye looks from one thing to the next as eyes do: a moment after it has come about (s), in one quick jump (so many seconds, and as many more for the farthest), and
 * then it holds. Left alone it looks at us again, and in a while back at what it had been looking at (s, and as many more).
 */
const GLANCE = { after: 0.15, takes: [0.04, 0.07], us: [2.2, 2.6], back: [2.4, 4.2] } as const;
/** How far aside from the middle of the words (halves of the picture's height) it looks as far as it can. */
const FARTHEST = [0.95, 0.75] as const;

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
  /** Something moved there (the pointer): the eye looks at it. */
  look(at: Two): void;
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
  let eyes = { from: [0, 0] as Two, to: [0, 0] as Two, went: 1, takes: 1 }; // its last jump: between what, and how long ago it set out
  let next: { readonly to: Two; wait: number; readonly us: boolean } | null = null; // where it looks next, and how soon
  let glances = 0;
  const now = still();
  let [name, page]: [Four, Four] = [now.title, now.menu]; // where the name and the menu stand
  const gone = (): boolean => sinking >= SINKS;
  /** What it looks at, of the picture's shares: as far as it can turn to it. */
  const towards = (at: Two): Two => {
    const middle = (page[1] + name[1]) / 2;
    const [x, y] = [((at[0] - 0.5) * 2 * w) / h / FARTHEST[0], ((at[1] - middle) * 2) / FARTHEST[1]];
    const far = Math.max(1, Math.hypot(x, y));
    return [x / far, y / far];
  };
  const chance = (n: number): number => ((v) => v - Math.floor(v))(Math.sin(n * 12.9898 + 4.1) * 43758.5453);
  const glance = (dt: number): void => {
    eyes.went += dt;
    const k = clamp(eyes.went / eyes.takes);
    const gone = k * k * k * (k * (k * 6 - 15) + 10);
    now.gaze = [eyes.from[0] + (eyes.to[0] - eyes.from[0]) * gone, eyes.from[1] + (eyes.to[1] - eyes.from[1]) * gone];
    if (!next || (next.wait -= dt) > 0 || k < 1) return;
    const { to, us } = next;
    const far = Math.hypot(to[0] - now.gaze[0], to[1] - now.gaze[1]);
    eyes = { from: now.gaze, to, went: 0, takes: GLANCE.takes[0] + GLANCE.takes[1] * Math.min(1, far) };
    const [least, more] = us ? GLANCE.back : GLANCE.us;
    next = { to: us ? towards(aim) : [0, 0], wait: least + more * chance(++glances), us: !us };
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
      const to = towards(at);
      if (Math.hypot(to[0] - eyes.to[0], to[1] - eyes.to[1]) > 0.06) next = { to, wait: Math.min(next?.us === false ? next.wait : GLANCE.after, GLANCE.after), us: false };
    },
    place(title, menu) {
      [name, page] = [title ?? name, menu ?? page];
      if (now.open === 0) [now.title, now.menu] = [name, page]; // (nothing is kept quiet yet: it is simply where they will stand)
    },
    lean(at, chosen) {
      aim = at;
      if (chosen) {
        struck = 0;
        next = { to: towards(at), wait: GLANCE.after, us: false };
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
      if (!now.calm) glance(dt);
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
