/**
 * What the thing in the deep does behind the title, beat by beat (2026-12-30; docs/TITLE.md). Its heart keeps the time of the title's theme: a beat to
 * every second bar, where the great hits are, so that it draws in and lights up as they are heard. Twelve beats are one loop, without a seam. In it are
 * four pictures, each made round the words: the bell as a canopy over the name, its hem in the gap over the menu; the eye, with the words in its pupil; from
 * right under it; and the whole of it, small, off to one side. It goes from one to the next as its light fails, and the next beat shows where it has got to.
 * Pure numbers: no canvas (tests/deepScore.test.ts). What it looks like: thing.ts.
 */

import { THEME } from '../../data/playTuning';
import type { Four, Moment, Three, Two } from './moment';

/** Seconds from one beat to the next, how many there are in the loop, and how long that is. */
export const BEAT = THEME.pulse.every;
export const BEATS = 12;
export const LOOP = BEAT * BEATS;
/** Seconds after the menu opens, and its theme begins, that the first beat falls: on the theme's first hit. */
export const FIRST = THEME.hit - THEME.from;

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
/** From 0 to 1, setting out and settling gently (no jolt in its speed, or in how that changes). */
const goes = (v: number): number => ((x) => x * x * x * (x * (x * 6 - 15) + 10))(clamp(v));
const smooth = (a: number, b: number, v: number): number => ((x) => x * x * (3 - 2 * x))(clamp((v - a) / (b - a)));
const fract = (v: number): number => v - Math.floor(v);

/**
 * How many beats the theme has come to, `at` seconds into its track. From its last great hit to the first of the next pass is a little longer than a beat: that one is
 * drawn out. A pass of the loop (`pass` seconds long) comes in at its lead-in (render/audio/themeLoop.ts), which is still the end of the beat before.
 */
export function beatsHeard(at: number, pass: number): number {
  const { hit, pulse: { every, last } } = THEME;
  const beats = (at - hit) / every;
  if (beats >= 0 && beats <= last) return beats;
  const long = pass - last * every; // from the last hit to the next pass's first
  return beats < 0 ? (at - hit) / long : last + (at - hit - last * every) / long;
}

/** Its pulse: by itself from the moment the menu opens, and with the theme wherever that is heard. The page (the name) and the water each keep one, and are told the same. */
export interface Pulse {
  /** Beats since the first (below 0: before it). */
  readonly beats: number;
  /** The menu opened `ago` seconds since. */
  begin(ago: number): void;
  /** The theme is heard, `at` seconds into its track, a pass of which is `pass` seconds long (null: it is not). */
  hear(at: number | null, pass: number): void;
  pass(dt: number): void;
}
/** How fast what it is off the theme by is made good (1/s), and never by more than so much of its own pace. */
const MENDS = { rate: 1.1, most: 0.9 } as const;

export function createPulse(): Pulse {
  let beats = -FIRST / BEAT;
  let heard: { at: number; readonly pass: number } | null = null;
  return {
    get beats() {
      return beats;
    },
    begin: (ago) => void (beats = (ago - FIRST) / BEAT),
    hear: (at, pass) => void (heard = at === null ? null : { at, pass }),
    pass(dt) {
      if (!heard) {
        beats += dt / BEAT;
        return;
      }
      const before = beatsHeard(heard.at, heard.pass);
      heard.at += dt;
      if (heard.at > heard.pass + THEME.hit) heard.at -= heard.pass; // (the next pass of its loop)
      const now = beatsHeard(heard.at, heard.pass);
      const went = fract(now - before + 0.5) - 0.5;
      const off = fract(now - went - beats + 0.5) - 0.5; // (which beat of the theme it is does not matter, only where in it)
      const most = (MENDS.most * dt) / BEAT;
      beats += went + Math.max(-most, Math.min(most, off * (1 - Math.exp(-MENDS.rate * dt))));
    },
  };
}

/** How far it is drawn in, so far into a beat (0..1): quickly, and it lets go slowly; before the next it opens a little wider (below 0). The shaders say the same (thing.ts). */
export function squeeze(beat: number): number {
  const x = fract(beat);
  return smooth(0, 0.13, x) * (1 - smooth(0.17, 0.72, x)) - 0.16 * smooth(0.78, 0.95, x) * (1 - smooth(0.95, 1, x));
}
/** How bright a beat's light is, so far after it came by (in beats): it flares, and what it lit glows on. */
export const flash = (since: number): number => (since < 0 ? 0 : smooth(0, 0.012, since) * (Math.exp(-since * 11) + 0.36 * Math.exp(-since * 2.2)));
/** Beats the light takes from the heart to the hem, and on to the ends of the threads. */
export const RUNS = { hem: 0.1, ends: 0.32 } as const;

/** How it stands: seen from where, as large as what. */
export interface Stance {
  /** How far its hollow is turned to us (radians: 0 it hangs upright, a quarter turn and we look right into it), how far its crown leans to the right, and how far it has turned about itself. */
  readonly tip: number;
  readonly lean: number;
  readonly turn: number;
  /** Where the middle of its hem is seen: aside from the picture's middle and above the place it is hung by, and how wide the hem is to either side (all in halves of the picture's height). */
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  /** By what it is hung: the gap between the name and the menu (0), or the middle of all the words (1). */
  readonly words: number;
  /** How far it is the eye (0..1). */
  readonly eye: number;
  /** How far all of its bell is to be seen (0..1): where the words stand high, it is as much smaller as it must be for its crown not to be cut off. */
  readonly whole: number;
}
const KEYS = ['tip', 'lean', 'turn', 'x', 'y', 'wide', 'words', 'eye', 'whole'] as const;

/** The four pictures. */
const FACING = Math.PI / 2;
const CANOPY: Stance = { tip: -0.012, lean: 0.03, turn: 0.1, x: 0, y: -0.122, wide: 1.1, words: 0, eye: 0, whole: 1 };
const EYE: Stance = { tip: FACING, lean: 0, turn: 0.35, x: 0, y: 0, wide: 1.46, words: 1, eye: 1, whole: 0 };
const UNDER: Stance = { tip: 1.02, lean: -0.1, turn: 0.75, x: 0.04, y: 0.5, wide: 1.5, words: 0, eye: 0, whole: 0 };
const WHOLE: Stance = { tip: -0.1, lean: 0.32, turn: 0.2, x: 1.1, y: 0.22, wide: 0.46, words: 0, eye: 0, whole: 1 };
const AGAIN: Stance = { ...EYE, turn: -0.2 };

/** When it sets out for each (beats into the loop), and when it is there. */
const SCORE: readonly { readonly from: number; readonly to: number; readonly stands: Stance }[] = [
  { from: 0.3, to: 1.04, stands: EYE }, // the second hit shows it
  { from: 3, to: 4.1, stands: UNDER }, // it goes up over us
  { from: 4.85, to: 6.6, stands: WHOLE },
  { from: 7.55, to: 9.04, stands: AGAIN }, // out of the dark at the side, it is there again
  { from: 10.4, to: 11.75, stands: CANOPY },
];

type Loose = Record<(typeof KEYS)[number], number>;
const between = (a: Stance, b: Stance, k: number): Loose => Object.fromEntries(KEYS.map((key) => [key, a[key] + (b[key] - a[key]) * k])) as Loose;

/** How far a beat has carried it along its own way (its crown first): it is thrust on as it draws in, glides, and sinks back until the next. */
export const thrust = (beats: number): number => ((x) => smooth(0, 0.24, x) * (1 - smooth(0.24, 1, x)))(fract(beats));

/** How it stands `beats` after the first one: as the score has it, and never quite still in that. */
export function standsAt(beats: number): Stance {
  const b = fract(beats / BEATS) * BEATS;
  let at: Loose = { ...CANOPY };
  if (beats > 0) for (const { from, to, stands } of SCORE) if (b > from) at = between(at, stands, goes((b - from) / (to - from)));
  const k = (Math.PI * 2 * beats) / BEATS;
  const free = 1 - 0.8 * at.eye; // (an eye holds still)
  at.tip += free * 0.02 * Math.sin(k * 4 + 0.6); // (little: seen from so near, its hem soon stands high before us)
  at.lean += free * 0.045 * Math.sin(k * 3 + 1.9);
  at.turn += free * 0.2 * Math.sin(k * 2);
  at.x += free * 0.03 * Math.sin(k * 5);
  at.y += free * 0.02 * Math.sin(k * 4);
  return at;
}

/** How much of a beat there is between two of the poses that its parts are drawn by (what hangs from it comes after it), and how many of those there are. */
export const LAG = 0.1;
export const LAGS = 7;

/** The hem's half width in the thing's own measure, where its heart is over that, and how long the lens is that sees it: near enough to be under it. */
export const HEM = 0.82;
export const HEART = 0.3;
export const FOCAL = 3;
/** How far a beat carries it, where it is seen a half height wide to either side (farther as it is seen smaller, and swims more freely); and how far down a screen's height of sinking takes us (both in its own measure). */
const THRUST = 0.093;
const DEEP = 1.55;
/** A window narrower than this (width to height) shows all of it smaller, or its sides would be cut off. */
const ROOM = 1.7;
/** How high its crown stands over its hem at the height of a beat, against how wide it is to one side; how much water is left over that (halves of the picture's height); and it is never narrower than so much of the name. */
const CROWN = { high: 0.95, over: 0.035, name: 1.24 } as const;
/** The pupil: how much room it leaves about the words, and about the corners of the name (halves of the picture's height), the least it is, how far a beat's light draws it in; and how far it goes as it looks aside, and the whole eye with it. */
const PUPIL = { room: 0.17, corner: 0.11, least: 0.6, most: 1, narrows: 0.05 } as const;
const LOOKS = { pupil: [0.1, 0.075], iris: [0.03, 0.022], turns: 0.06 } as const;
/** The light that lies on the wet of it: which way from its middle (up to the left), how far out in its pupil, how much room there is between it and the corner of the name (it lies on the iris where the name fills the pupil), and how far it goes with what looks aside. */
const GLINT = { way: [-0.632, 0.775], out: 0.949, room: 0.085, goes: 0.35 } as const;
/** Between two places (between.ts), where it only looks in: how wide it is against what it is told, and its pupil against that. */
const PEERS = { wide: 1.3, pupil: 0.4 } as const;

export interface Poise {
  /** LAGS poses, each LAG of a beat before the last: a turn (nine numbers, a column at a time) and a place, the eye that sees it at the origin and looking down the last axis. */
  readonly turns: Float32Array;
  readonly ats: Float32Array;
  /** On the picture, in halves of its height from its middle: the iris (its middle, how wide), the pupil (its middle, how wide and how high), the light on the wet of it, and its heart. */
  readonly iris: Three;
  readonly pupil: Four;
  readonly glint: Two;
  readonly heart: Two;
  /** How far it has turned into the eye (0..1); and how far it is one, with an iris and a pupil: only as it comes to stand. */
  readonly eye: number;
  readonly looks: number;
}

/** Where its heart is as the menu opens, in the pixels of a picture `w` by `h` (from its top left): the seventy lights are thrown out from there. */
export function heartAt(m: Moment, w: number, h: number): Two {
  const { heart } = poiseOf({ ...m, beats: 0, rise: 1, sunk: 0, looks: false, gaze: [0, 0] }, w / h);
  return [w / 2 + (heart[0] * h) / 2, h / 2 - (heart[1] * h) / 2];
}

/** How it is seen at a moment, in a picture `aspect` times as wide as high. */
export function poiseOf(m: Moment, aspect: number): Poise {
  const turns = new Float32Array(LAGS * 9);
  const ats = new Float32Array(LAGS * 3);
  const fit = Math.min(1, aspect / ROOM);
  const [top, foot] = [m.title[1] + m.title[3], m.menu[1] - m.menu[3]];
  const gap = m.title[1] - m.title[3] + m.menu[1] + m.menu[3] - 1;
  const all = top + foot - 1;
  const peers: Stance | null = m.looks ? { ...EYE, x: m.eye[0] * 2 * aspect, y: m.eye[1] * 2, wide: PEERS.wide * m.eye[2] * fit } : null;
  let first: Stance = CANOPY;
  let hangs = 0;
  let far = 1;
  for (let n = 0; n < LAGS; n++) {
    const beats = m.beats - n * LAG;
    const s = peers ?? standsAt(beats);
    const hung = peers ? 0 : gap + (all - gap) * s.words;
    const room = Math.max((1 - CROWN.over - s.y - hung) / CROWN.high, m.title[2] * 2 * aspect * CROWN.name);
    const wide = peers ? s.wide : s.wide * fit * (1 - s.whole * (1 - Math.min(1, room / (s.wide * fit))));
    const x = peers ? s.x : s.x * Math.min(1, aspect / (16 / 9));
    const tip = s.tip - Math.min(0.7, m.sunk * 0.5) * s.eye; // (as we sink it goes on looking down at us)
    const [ct, st] = [Math.cos(tip), Math.sin(tip)];
    const [cl, sl] = [Math.cos(s.lean), Math.sin(s.lean)];
    const [ca, sa] = [Math.cos(s.turn), Math.sin(s.turn)];
    const away = (FOCAL * HEM) / wide;
    // about itself, then its hollow to us, then aside; and last of all a little toward what it looks at
    const columns: Three[] = [
      [cl * ca - sl * st * sa, -sl * ca - cl * st * sa, -ct * sa],
      [sl * ct, cl * ct, -st],
      [cl * sa + sl * st * ca, -sl * sa + cl * st * ca, ct * ca],
    ];
    const [p, u] = [m.gaze[0] * LOOKS.turns * s.eye, m.gaze[1] * LOOKS.turns * s.eye];
    columns.forEach(([a, b, c], col) => {
      const [b2, c2] = [Math.cos(u) * b + Math.sin(u) * c, -Math.sin(u) * b + Math.cos(u) * c];
      turns.set([Math.cos(p) * a + Math.sin(p) * c2, b2, -Math.sin(p) * a + Math.cos(p) * c2], n * 9 + col * 3);
    });
    const on = (peers ? 0.025 : THRUST / Math.max(0.4, s.wide)) * thrust(beats);
    const axis = turns.subarray(n * 9 + 3, n * 9 + 6);
    const down = (1 - m.rise) * 1.7; // (it has not come up yet)
    ats.set([(x * away) / FOCAL + axis[0]! * on, ((s.y + hung) * away) / FOCAL + axis[1]! * on + m.sunk * DEEP - down, -away + axis[2]! * on], n * 3);
    if (n === 0) [first, hangs, far] = [{ ...s, wide, x }, hung, away];
  }
  const axis = turns.subarray(3, 6);
  const deep = -(ats[2]! + axis[2]! * HEART);
  const heart: Two = [((ats[0]! + axis[0]! * HEART) * FOCAL) / deep, ((ats[1]! + axis[1]! * HEART) * FOCAL) / deep];
  const up = first.y + hangs + (m.sunk * DEEP * FOCAL) / far;
  const [gx, gy] = m.gaze;
  const corner = Math.hypot(m.title[2] * 1.8 * aspect, (m.title[1] + m.title[3] * 0.5) * 2 - 1 - hangs); // (its letters reach about so far out, and its first word stands so high)
  const holds = peers ? first.wide * PEERS.pupil : Math.min(PUPIL.most, Math.max(PUPIL.least, top - foot + PUPIL.room, corner + PUPIL.corner), first.wide * 0.8);
  const open = holds * (1 - PUPIL.narrows * Math.min(1, flash(fract(m.beats) - 0.02) * 1.4));
  const k = peers ? first.wide : 1;
  const out = peers ? holds * GLINT.out : Math.max(holds * GLINT.out, corner + GLINT.room);
  const along = (n: 0 | 1): number => LOOKS.iris[n] + (LOOKS.pupil[n] - LOOKS.iris[n]) * GLINT.goes;
  return {
    turns, ats, heart, eye: first.eye, looks: smooth(0.8, 1, first.eye),
    iris: [first.x + gx * LOOKS.iris[0] * k, up + gy * LOOKS.iris[1] * k, first.wide],
    pupil: [first.x + gx * LOOKS.pupil[0] * k, up + gy * LOOKS.pupil[1] * k, open * 0.97, open],
    glint: [first.x + gx * along(0) * k + GLINT.way[0] * out, up + gy * along(1) * k + GLINT.way[1] * out],
  };
}
