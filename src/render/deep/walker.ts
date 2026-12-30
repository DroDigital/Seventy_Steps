/**
 * Whoever walked into a gate walks on in its window while the land beyond is made (2026-12-30; docs/VEIL.md): where they are there, where in their stride, and which of the
 * pictures of them is seen. While this side of the gate still stands they are where the world has them. From then on they go by this clock: they walk on out into that land; where
 * it is long in the making they stand and wait, their lantern lit; and once it comes they walk the rest of the way, and set the foot down that they will be seen to stand on
 * at the very place, and at the moment, at which the world has them again. Their pictures are taken from the living body on its way in (render/walkSheet.ts), a stride of them from
 * each of a few sides. Places are metres in the room beyond: across from the middle of its gate's threshold, up, and out. Pure numbers (tests/deepWalker.test.ts).
 */

import { mixed } from './gate';
import { clamp, type Four, smooth, type Three, type Two } from './moment';

/** The pictures of one stride. */
export const SLOTS = 32;

/** How their pictures are laid out: the pixels of one, the metres it spans, and from how many sides they are taken: from where the world was seen by, round to where the far one will be. `near`: how far from its middle they reach toward the eye (m). `levels`: as many of each colour as the world shows a body in. */
export interface Sheet {
  readonly cell: Two;
  readonly size: Two;
  readonly near: number;
  readonly views: number;
  readonly levels: number;
}

/** Them, as the world has them: said each frame until nothing of this side stands. */
export interface Walks {
  /** Where their soles are; and where they will stand. */
  readonly at: Three;
  readonly to: Three;
  /** How high the ground there lies, each so many metres (`RISE`) out from the pane. */
  readonly rises: readonly number[];
  /** Where in their stride they are, in strides; how many of them they take a second; and how fast they go (m/s). */
  readonly phase: number;
  readonly hz: number;
  readonly pace: number;
  /** The middle of their picture, over their soles and ahead of them (m); and the way from it to the eye once the far land is seen by it. */
  readonly middle: Two;
  readonly rests: Three;
  /** The lantern's flame, from their soles, and how much of its light it gives; that light, how far it reaches and how it thins; and how far about them the ground is dark (m). */
  readonly wick: Four;
  readonly light: Three;
  readonly reach: Two;
  readonly dark: number;
}
export const RISE = 0.5;

/** The pictures after those of the stride: of them standing; and as the world has them on the far side, before it is let go. */
export type Apart = 'stands' | 'arrived';

/** A picture of them that has come: which, of the stride's or apart from it, where in the stride that is, and where the lantern's flame is in it, from their soles. `tint`: how the far land's light has them against this one's. */
export interface Shot {
  readonly slot: number | Apart;
  readonly phase: number;
  readonly wick: Three;
  readonly tint?: Three;
}

/** What is drawn of them. */
export interface Walk {
  /** The middle of their picture. */
  readonly middle: Three;
  /** The picture of the stride (a slot); how far they have come to a stand (0..1), and to where and how the world has them (0..1). */
  readonly slot: number;
  readonly stands: number;
  readonly arrived: number;
  /** What the light they are in by now makes of the pictures of their stride, which were taken on this side; and of the one of them standing, which was taken in that land's. */
  readonly tint: Three;
  readonly still: Three;
  readonly wick: Four;
  readonly soles: Four;
  readonly light: Three;
  readonly reach: Two;
  readonly rests: Three;
}

/** Seconds after the other place begins to come at which they are where it has them (ui/veil.ts gives them to it then, and their feet back to the player: ui/journeys.ts). */
export const LANDS = 0.74;
/** How fast they go on, and once all of that land is made (m/s): a brisk walk. How soon they come to it (a second). */
const GOES = [2.1, 2.7] as const;
const QUICKENS = 3.5;
/** Metres short of where they will stand that they wait for it, and how hard they slow to that (m/s²). */
const WAITS = 1.7;
const SLOWS = 2.4;
/** Below this they come to a stand (m/s); and in so many seconds. Where in a half stride one boot is under them and the other comes by it: they stop so, and set out from there. */
const STILL = 0.55;
const SETTLES = 0.12;
const PASSES = 0.27;
/** The last of the way, in which they come to rest (s); and the last of that, in which they are seen as they are on the far side: the body that is given back to the world is the one that was seen. */
const LAST = 0.2;
const GIVEN = 0.05;
/** Going faster they step quicker, but not by as much: their strides lengthen. */
const QUICKER = 0.45;
/** How soon they are back where the world has them, after they had gone on (a second). */
const COMES_BACK = 14;

const NOWHERE: Three = [0, 0, 0];

const frac = (x: number): number => x - Math.floor(x);
const wrapped = (x: number): number => x - Math.round(x);

/** Which boot: the right, which comes down as a stride begins, or the left, half a stride on (render/stridePhase.ts). */
export type Boot = 1 | -1;

export interface Walker {
  readonly now: Walk | null;
  /** The boot that came down in the last step of this clock, if one did (the world hears its own while it has them). */
  readonly fell: Boot | null;
  /** Nobody walks: a journey begins; or the world has them again, and shows them. */
  clear(): void;
  /** As the world has them (heard until `free`). */
  told(w: Walks): void;
  shot(s: Shot): void;
  /** The world has them no more. */
  free(): void;
  /** It has them again on this side: nothing came of the way through, and they are where it says from now on (within a moment, for they had gone on meanwhile). */
  back(): void;
  /** It comes: they are at their place `LANDS` seconds from now. */
  lands(): void;
  /** `made`: all of that land is. */
  pass(dt: number, made: boolean): void;
}

export function createWalker(): Walker {
  let w: Walks | null = null;
  let own = false; // they go by this clock
  let left = -1; // seconds until they are at their place (below 0: it does not come yet)
  let [out, pace, phase, stands] = [0, 0, 0, 0];
  let from: Three = [0, 0, 0]; // where the world left them
  let off: Three = NOWHERE; // how far they are yet from where it has them again
  let seenAt: Three | null = null; // ...and where they were seen as it took them back, until it tells of them
  let [ends, last] = [0, 0]; // the phase that they come to rest in; and metres still to go as the last of the way began
  let halt: { readonly far: number; readonly steps: number; readonly phase: number } | null = null; // they slow to wait: from so far off, in so many strides, to rest in that phase
  const taken: (Shot | null)[] = new Array<Shot | null>(SLOTS).fill(null); // the pictures of the stride that have come
  let newest = -1; // the slot of the last of them
  let latest = 0; // ...and its phase: that they were in as they were carried over, and are in there
  let resting: Three | null = null; // the flame, as they stand
  let arrived: Three | null = null; // ...and on the far side
  let tint: Three = [1, 1, 1];
  let now: Walk | null = null;
  let fell: Boot | null = null;

  /** The picture of their last stride that is nearest to a phase; -1: there is none. (Those before it are of a run into the gate, or of a quicker walk: one of them among these is a leap in their step.) */
  const nearest = (at: number): number => {
    const want = Math.floor(frac(at) * SLOTS);
    for (let off = 0; off <= SLOTS / 2; off++) {
      for (const k of [want + off, want - off]) {
        const slot = ((k % SLOTS) + SLOTS) % SLOTS;
        if (taken[slot] && Math.abs(latest - taken[slot]!.phase) < 1) return slot;
      }
    }
    return -1;
  };
  const rise = (z: number): number => {
    const r = w!.rises;
    if (!r.length) return 0;
    const k = clamp(z / RISE / Math.max(1, r.length - 1)) * (r.length - 1);
    const i = Math.min(r.length - 1, Math.floor(k));
    return r[i]! + ((r[i + 1] ?? r[i]!) - r[i]!) * (k - i);
  };
  const rate = (v: number): number => w!.hz * (v / Math.max(0.1, w!.pace)) ** QUICKER * clamp(v / STILL);
  /** How they come to a stand from here: as many strides as it takes by now, or a little more or less, that they end with their boots together. */
  const halts = (far: number): typeof halt => {
    const by = phase + (rate(pace) / Math.max(0.1, pace)) * far;
    const at = Math.round((by - PASSES) * 2) / 2 + PASSES;
    return { far, steps: Math.max(0, at - phase), phase: Math.max(at, phase) };
  };

  /** They go by this clock from now on, in the step they were seen in last. */
  function goes(): void {
    if (own || !w) return;
    own = true;
    if (newest >= 0) phase = latest;
  }

  function place(): void {
    const slot = own ? nearest(phase) : newest; // (while the world has them, as they were seen last: a picture is a frame or two on its way, and that of the stride before is another step)
    if (!w || slot < 0) return void (now = null);
    const seen = taken[slot]!.wick;
    const way = own ? clamp((out - from[2]) / Math.max(0.1, w.to[2] - from[2])) : 0;
    const at: Three = own ? [from[0] + (w.to[0] - from[0]) * smooth(0, 0.8, way), rise(out) + (from[1] - rise(from[2])) * (1 - smooth(0, 1, out - from[2])), out] : [w.at[0] + off[0], w.at[1] + off[1], w.at[2] + off[2]];
    const there = arrived && left >= 0 ? 1 - clamp(left / GIVEN) : 0;
    const wick = own ? mixed(mixed(seen, resting ?? seen, stands), arrived ?? seen, there) : w.wick;
    const lit = mixed([1, 1, 1], tint, smooth(0.15, 1, way));
    now = {
      middle: [at[0], at[1] + w.middle[0], at[2] + w.middle[1]],
      slot, stands: resting ? stands : 0, arrived: there,
      tint: lit, still: [lit[0] / tint[0], lit[1] / tint[1], lit[2] / tint[2]],
      wick: [at[0] + wick[0], at[1] + wick[1], at[2] + wick[2], w.wick[3]],
      soles: [...at, w.dark],
      light: w.light, reach: w.reach, rests: w.rests,
    };
  }

  return {
    get now() {
      return now;
    },
    get fell() {
      return fell;
    },
    clear() {
      fell = null;
      [w, own, left, resting, arrived, now, stands, latest, halt, off, seenAt] = [null, false, -1, null, null, null, 0, 0, null, NOWHERE, null];
      tint = [1, 1, 1];
      last = -1;
      newest = -1;
      taken.fill(null);
    },
    told(as) {
      if (own) return;
      if (seenAt) [off, seenAt] = [[seenAt[0] - as.at[0], seenAt[1] - as.at[1], seenAt[2] - as.at[2]], null];
      w = as;
      from = as.at;
      [out, pace, phase] = [as.at[2], as.pace, as.phase];
      place();
    },
    shot(s) {
      if (s.slot === 'stands') resting = s.wick;
      else if (s.slot === 'arrived') arrived = s.wick;
      else [taken[s.slot], newest, latest] = [s, s.slot, s.phase];
      if (s.tint) tint = s.tint;
    },
    free: goes,
    back() {
      if (!own || !w || left >= 0) return;
      const [x, y, z] = now?.soles ?? w.at;
      seenAt = [x, y, z]; // (how far that is from where they are is known once the world tells of them again: it has told nothing since it was gone, and they walked on)
      [own, stands, halt] = [false, 0, null];
    },
    lands() {
      if (!w || left >= 0) return;
      goes();
      left = LANDS;
      last = -1;
      const steps = rate(Math.max(1, (w.to[2] - out) / (LANDS - LAST / 2))) * LANDS;
      const by = steps + wrapped(latest - phase - steps);
      ends = phase + (by < 0.1 ? by + 1 : by); // (never back)
    },
    pass(dt, made) {
      fell = null;
      if (!w) return;
      if (!own) {
        if (off !== NOWHERE) off = mixed(off, NOWHERE, 1 - Math.exp(-dt * COMES_BACK));
        return;
      }
      const before = Math.floor(phase * 2);
      if (left > 0) {
        const was = left;
        left = Math.max(0, left - dt);
        const far = w.to[2] - out;
        if (left > LAST) {
          pace += (far / (was - LAST / 2) - pace) * (1 - Math.exp(-dt * 14));
          out = Math.min(w.to[2], out + pace * dt);
        } else {
          if (last < 0) last = far / Math.min(1, (was / LAST) ** 2); // (as much as slows to nothing by then)
          out = w.to[2] - Math.min(far, last * (left / LAST) ** 2);
        }
        phase = left > 0 ? phase + ((ends - phase) * Math.min(dt, was)) / was : ends;
        stands = Math.max(0, stands - dt / (SETTLES * 0.6));
      } else if (left < 0) {
        const far = Math.max(0, w.to[2] - WAITS - out);
        const to = Math.min(GOES[made ? 1 : 0], Math.sqrt(2 * SLOWS * far));
        pace += (to - pace) * (1 - Math.exp(-dt * (to < pace ? 12 : QUICKENS)));
        if (far < 0.01) pace = 0;
        out += Math.min(far, pace * dt);
        if (to < GOES[0] && far > 0.05) halt ??= halts(far);
        if (halt) phase = halt.phase - halt.steps * clamp((far - Math.min(far, pace * dt)) / halt.far); // (by the ground they cover: no boot slides)
        else phase += rate(pace) * dt;
        stands = clamp(stands + (pace < STILL && far < 0.3 ? dt : -dt) / SETTLES);
      }
      const after = Math.floor(phase * 2);
      if (after > before) fell = after % 2 === 0 ? 1 : -1;
      place();
    },
  };
}

const dot = (a: Three, b: Three): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Three): Three => mixed([0, 0, 0], a, 1 / Math.max(1e-6, Math.hypot(...a)));

/**
 * Which of the sides that they are pictured from is seen from an eye off this way: 0 the first of `views` (from `first`), up to the last (from `rests`), and what lies between two by how
 * far it is on the way round; an eye that is off that way altogether sees the side it is nearest to.
 */
export function sideSeen(views: number, first: Three, rests: Three, eye: Three): number {
  if (views < 2) return 0;
  const [a, b, d] = [unit(first), unit(rests), unit(eye)];
  const along = dot(a, b);
  const aside = unit([a[0] - b[0] * along, a[1] - b[1] * along, a[2] - b[2] * along]);
  const whole = Math.acos(Math.min(1, Math.max(-1, along)));
  return whole < 1e-3 ? views - 1 : (1 - clamp(Math.atan2(dot(d, aside), dot(d, b)) / whole)) * (views - 1);
}
