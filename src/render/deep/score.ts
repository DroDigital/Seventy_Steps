/**
 * What the thing in the deep does behind the title, beat by beat (2026-12-30; docs/TITLE.md). Its heart keeps the time of the title's theme: a beat to
 * every second bar, where the great hits are, so that it draws in and lights up as they are heard. Twelve beats are one loop, without a seam. In it are
 * four pictures, each made round the words: the bell as a canopy over the name, its hem in the gap over the menu; the eye, with the words in its pupil; from
 * right under it; and the whole of it, small, off to one side. It goes from one to the next as its light fails, and the next beat shows where it has got to. Into the eye and out of it
 * it turns by a soft beat of its own, on the bar between two hits, and its parts go one after another: it tips its hollow to us, its ribs fray into an iris, the pupil opens in that, and last of all it sees.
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

/** The beats of the loop at which it heaves once more, softly, half way to the next: by these it turns into the eye and out of it. The theme has its lesser hit there, on the bar between two great ones. */
const HEAVES = [0.5, 3.5, 8.5, 10.5] as const;
/** How strong such a heave is against a beat: in how far it draws in and is thrust on, and in the light it sends out. */
export const HEAVE = { draws: 0.5, glows: 0.5 } as const;
/** Beats since it last heaved so (far more than one: it has not). */
export function heaved(beats: number): number {
  if (beats < 0) return 99;
  const b = fract(beats / BEATS) * BEATS;
  const at = HEAVES.filter((h) => h <= b).at(-1);
  return at === undefined || b - at >= 1 ? 99 : b - at;
}
/** How bright its light is, `beats` after the first one: that of the last beat, and of a heave since. */
export const glow = (beats: number): number => (beats < 0 ? 0 : flash(fract(beats)) + HEAVE.glows * flash(heaved(beats)));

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
  /** How far it is spread out for the eye (0..1): its threads laid out about it as lashes, its arms drawn up into it, nothing hanging before us. */
  readonly eye: number;
  /** How far all of its bell is to be seen (0..1): where the words stand high, it is as much smaller as it must be for its crown not to be cut off. */
  readonly whole: number;
  /** How far the ribs of its cup are frayed into the fibres of an iris; how far the pupil stands open in that; and how far it sees, and looks at anything (0..1 each). */
  readonly woven: number;
  readonly open: number;
  readonly sees: number;
}
const KEYS = ['tip', 'lean', 'turn', 'x', 'y', 'wide', 'words', 'eye', 'whole', 'woven', 'open', 'sees'] as const;
type Key = (typeof KEYS)[number];

/** The four pictures. */
const FACING = Math.PI / 2;
const NO_EYE = { eye: 0, woven: 0, open: 0, sees: 0 } as const;
const CANOPY: Stance = { tip: -0.012, lean: 0.03, turn: 0.1, x: 0, y: -0.122, wide: 1.1, words: 0, whole: 1, ...NO_EYE };
const EYE: Stance = { tip: FACING, lean: 0, turn: 0.35, x: 0, y: 0, wide: 1.46, words: 1, whole: 0, eye: 1, woven: 1, open: 1, sees: 1 };
const UNDER: Stance = { tip: 1.02, lean: -0.1, turn: 0.75, x: 0.04, y: 0.5, wide: 1.5, words: 0, whole: 0, ...NO_EYE };
const WHOLE: Stance = { tip: -0.1, lean: 0.32, turn: 0.2, x: 1.1, y: 0.22, wide: 0.46, words: 0, whole: 1, ...NO_EYE };
const AGAIN: Stance = { ...EYE, turn: -0.2 };

/**
 * In what order its parts go on the way from one to the next: when each sets out and when it is there, in shares of that way (all of it, where nothing is said). Nothing waits for what went before to be done.
 * Into the eye: it comes round, and nearer; its ribs fray; the pupil opens; it sees. Out of it: it lets go of what it saw, the pupil shuts, the fibres gather into ribs, and it turns away.
 */
type Order = Partial<Record<Key, readonly [number, number]>>;
const INTO: Order = { tip: [0, 0.94], lean: [0, 0.8], eye: [0, 0.86], whole: [0, 0.7], wide: [0.04, 1], woven: [0.34, 0.94], open: [0.54, 1], sees: [0.9, 1.24] };
const OUT: Order = { sees: [0, 0.2], open: [0.14, 0.54], woven: [0.24, 0.72], tip: [0.24, 1], lean: [0.2, 1], turn: [0.1, 1], eye: [0.2, 0.92], whole: [0.4, 1], wide: [0.2, 1], y: [0.26, 1], words: [0.26, 1], x: [0.2, 1] };

/** When it sets out for each (beats into the loop), and when it is there. */
const SCORE: readonly { readonly from: number; readonly to: number; readonly stands: Stance; readonly order?: Order }[] = [
  { from: 0.38, to: 1.02, stands: EYE, order: INTO }, // the second hit finds it open
  { from: 3.12, to: 4.2, stands: UNDER, order: OUT }, // it goes up over us
  { from: 4.85, to: 6.6, stands: WHOLE },
  { from: 7.6, to: 9.02, stands: AGAIN, order: INTO }, // out of the dark at the side, it is there again
  { from: 10.12, to: 11.8, stands: CANOPY, order: OUT },
];

type Loose = Record<Key, number>;
const ALL = [0, 1] as const;
/** From `a` to `b`, so far on the way there (a share of it, that may be more than all). */
const between = (a: Stance, b: Stance, way: number, order: Order = {}): Loose =>
  Object.fromEntries(KEYS.map((key) => (([sets, there]) => [key, a[key] + (b[key] - a[key]) * goes((way - sets) / (there - sets))])(order[key] ?? ALL))) as Loose;

/** How far a beat has carried it along its own way (its crown first): it is thrust on as it draws in, glides, and sinks back until the next. */
const thrown = (x: number): number => smooth(0, 0.24, x) * (1 - smooth(0.24, 1, x));
export const thrust = (beats: number): number => thrown(fract(beats)) + HEAVE.draws * thrown(clamp(heaved(beats)));

/** How it stands `beats` after the first one: as the score has it, and never quite still in that. */
export function standsAt(beats: number): Stance {
  const b = fract(beats / BEATS) * BEATS;
  let at: Loose = { ...CANOPY };
  if (beats > 0) for (const { from, to, stands, order } of SCORE) if (b > from) at = between(at, stands, (b - from) / (to - from), order);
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
/** The pupil: how much room it leaves about the words, and about the corners of the name (halves of the picture's height), the least it is, how far a beat's light draws it in, and how far it widens as it looks as far aside as it can. */
const PUPIL = { room: 0.17, corner: 0.11, least: 0.6, most: 1, narrows: 0.05, widens: 0.16 } as const;
/** How far it goes then (halves of the picture's height), and the iris about it: the same both ways, so that one can tell by it where it looks. The body does not turn with it: what is seen of that would swing across the whole picture. */
const LOOKS = { pupil: 0.14, iris: 0.04 } as const;
/** An open eye is awake: so much of its iris's own light stays on it between two beats, or nobody could tell then where it looks; and so much comes on as it is roused by what it follows (against 1.15 of a beat). */
const AWAKE = { lies: 0.2, stirs: 0.4 } as const;
/** How deep in its hollow the cup's floor lies, where the pupil opens, against the hem; and how far the pupil has come up out of that when it stands wide open. */
const FLOOR = { deep: 0.4, rises: 0.5 } as const;
/** The light that lies on the wet of it: which way from its middle (up to the left), how far out in its pupil, how much room there is between it and the corner of the name (it lies on the iris where the name fills the pupil), and how far it goes with what looks aside. */
const GLINT = { way: [-0.632, 0.775], out: 0.949, room: 0.085, goes: 0.35 } as const;
/** Between two places (between.ts), where it only looks in: how wide it is against what it is told, and its pupil against that. */
const PEERS = { wide: 1.3, pupil: 0.4 } as const;

export interface Poise {
  /** LAGS poses, each LAG of a beat before the last: a turn (nine numbers, a column at a time) and a place, the eye that sees it at the origin and looking down the last axis. */
  readonly turns: Float32Array;
  readonly ats: Float32Array;
  /** How far it was spread out for the eye in each of them (0..1), the first of them now: what hangs from it is laid out after it. */
  readonly faceds: Float32Array;
  /** On the picture, in halves of its height from its middle: the iris (its middle, how wide), the pupil (its middle, how wide and how high), the light on the wet of it, and its heart. */
  readonly iris: Three;
  readonly pupil: Four;
  readonly glint: Two;
  readonly heart: Two;
  /** How far the iris looks aside of the cup that it lies in (halves of the picture's height), and how far round that is turned, seen from before (radians). */
  readonly aside: Two;
  readonly round: number;
  /** How far it has turned into the eye (0..1), how far its ribs are an iris, and how far there is a pupil in that. */
  readonly eye: number;
  readonly looks: number;
  readonly opens: number;
  /** How much light its iris has of its own, as an eye that sees. */
  readonly awake: number;
}

/** Where its heart is as the menu opens, in the pixels of a picture `w` by `h` (from its top left): the seventy lights are thrown out from there. */
export function heartAt(m: Moment, w: number, h: number): Two {
  const { heart } = poiseOf({ ...m, beats: 0, rise: 1, sunk: 0, looks: false }, w / h);
  return [w / 2 + (heart[0] * h) / 2, h / 2 - (heart[1] * h) / 2];
}

/** How it is seen at a moment, in a picture `aspect` times as wide as high. */
export function poiseOf(m: Moment, aspect: number): Poise {
  const turns = new Float32Array(LAGS * 9);
  const ats = new Float32Array(LAGS * 3);
  const faceds = new Float32Array(LAGS);
  const fit = Math.min(1, aspect / ROOM);
  const [top, foot] = [m.title[1] + m.title[3], m.menu[1] - m.menu[3]];
  const gap = m.title[1] - m.title[3] + m.menu[1] + m.menu[3] - 1;
  const all = top + foot - 1;
  const peers: Stance | null = m.looks ? { ...EYE, x: m.eye[0] * 2 * aspect, y: m.eye[1] * 2, wide: PEERS.wide * m.eye[2] * fit } : null;
  let first: Stance = CANOPY;
  let hangs = 0;
  let tipped = 0;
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
    // about itself, then its hollow to us, then aside
    const columns: Three[] = [
      [cl * ca - sl * st * sa, -sl * ca - cl * st * sa, -ct * sa],
      [sl * ct, cl * ct, -st],
      [cl * sa + sl * st * ca, -sl * sa + cl * st * ca, ct * ca],
    ];
    columns.forEach((c, col) => turns.set(c, n * 9 + col * 3));
    faceds[n] = s.eye;
    const on = (peers ? 0.025 : THRUST / Math.max(0.4, s.wide)) * thrust(beats);
    const axis = turns.subarray(n * 9 + 3, n * 9 + 6);
    const down = (1 - m.rise) * 1.7; // (it has not come up yet)
    ats.set([(x * away) / FOCAL + axis[0]! * on, ((s.y + hung) * away) / FOCAL + axis[1]! * on + m.sunk * DEEP - down, -away + axis[2]! * on], n * 3);
    if (n === 0) [first, hangs, tipped] = [{ ...s, wide, x }, hung, st];
  }
  /** Where a place on its axis is seen, so far over its hem. */
  const seen = (over: number): Two => {
    const [x, y, z] = [0, 1, 2].map((i) => ats[i]! + turns[3 + i]! * over) as [number, number, number];
    return [(x * FOCAL) / -z, (y * FOCAL) / -z];
  };
  const hem = seen(0);
  const k = peers ? first.wide : 1;
  const [gx, gy] = [m.gaze[0] * LOOKS.pupil * k * first.sees, m.gaze[1] * LOOKS.pupil * k * first.sees];
  const aside: Two = [m.trails[0] * LOOKS.iris * k * first.sees, m.trails[1] * LOOKS.iris * k * first.sees];
  const corner = Math.hypot(m.title[2] * 1.8 * aspect, (m.title[1] + m.title[3] * 0.5) * 2 - 1 - hangs); // (its letters reach about so far out, and its first word stands so high)
  const holds = peers ? first.wide * PEERS.pupil : Math.min(PUPIL.most, Math.max(PUPIL.least, top - foot + PUPIL.room, corner + PUPIL.corner), first.wide * 0.8);
  const wider = 1 + PUPIL.widens * Math.hypot(...m.gaze) * first.sees;
  const open = Math.max(1e-3, holds * first.open * wider * (1 - PUPIL.narrows * Math.min(1, flash(fract(m.beats) - 0.02) * 1.4)));
  const out = peers ? holds * GLINT.out : Math.max(holds * GLINT.out, corner + GLINT.room);
  // it opens on the floor of the hollow, and is as much of a circle as that is turned to us; wide open it lies before all of it
  const flat = smooth(0.75, 1, first.open) * smooth(0.8, 1, tipped);
  const floor = seen(FLOOR.deep * (1 - FLOOR.rises * first.open));
  const middle = [floor[0] + (hem[0] - floor[0]) * flat, floor[1] + (hem[1] - floor[1]) * flat] as const;
  const glint = (n: 0 | 1): number => middle[n] + aside[n] + ([gx, gy][n]! - aside[n]) * GLINT.goes + GLINT.way[n] * out * first.open;
  return {
    turns, ats, faceds, heart: seen(HEART), eye: first.eye, looks: first.woven, opens: first.open, awake: peers ? 0 : first.sees * (AWAKE.lies + AWAKE.stirs * m.stirs), aside, round: first.turn + first.lean * tipped,
    iris: [hem[0] + aside[0], hem[1] + aside[1], first.wide],
    pupil: [middle[0] + gx, middle[1] + gy, open * 0.97, open * Math.max(0.05, tipped)],
    glint: [glint(0), glint(1)],
  };
}
