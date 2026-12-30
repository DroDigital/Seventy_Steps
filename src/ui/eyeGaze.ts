/**
 * Where the eye in the dial looks (docs/HUD.md "Always looking about"; 2026-12-29; the numbers are in data/eyeTuning.ts). It looks as eyes do: in leaps that land a little past or short, with holds
 * between them that tremble; and the less is left of the mind the oftener, the farther and the wilder. It stares, it looks twice, it minds what threatens or no longer does; and when nothing holds
 * it any more it rolls right over. It knows the time and the mind and nothing of the page, and takes its chances from the `rng` it is given.
 */

import { GAZE, KINDLES, LOOKS, TURNS } from '../data/eyeTuning';

export interface Place {
  x: number; // -1 left .. 1 right
  y: number; // -1 up .. 1 down
}

export interface GazeState {
  sanity: number; // 0..100
  threat: Place | null; // what threatens: a foe locked on, a blow being wound up
  calm: number; // 0..1, how far the quiet walk has set in
  burns: boolean; // it is the last eye, in which something may kindle
}

export interface Gaze {
  /** Radians. */
  yaw: number;
  pitch: number;
  twist: number;
  /** A turn right over, and the way it goes (an angle in the picture: 0 is over the top toward the player). */
  roll: number;
  over: number;
  /** 0..1: how far it stares; how far the jolt has thrown it; what has kindled in it. */
  stare: number;
  jolt: number;
  kindle: number;
}

export interface EyeGaze {
  update(s: GazeState, now: number): Readonly<Gaze>;
  /** A blow landed from that side: it looks there. */
  glance(x: number, y: number, now: number): void;
  /** A loss that jolts. */
  startle(now: number): void;
  /** It looks at the player until then. */
  pin(until: number): void;
}

const { min, max, hypot, sin, PI } = Math;
const clamp = (v: number, a = -1, b = 1): number => min(b, max(a, v));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** `values`, given at the five points of `GAZE.at`, for a mind of `sanity`. */
export function along(values: readonly number[], sanity: number): number {
  const at = GAZE.at;
  for (let i = 1; i < at.length; i++) if (sanity >= at[i]) return lerp(values[i], values[i - 1], clamp((sanity - at[i]) / (at[i - 1] - at[i]), 0, 1));
  return values[values.length - 1];
}

/** The same for a list of ranges: one of them, picked by `rng`. */
const within = (ranges: readonly (readonly number[])[], sanity: number, rng: () => number): number =>
  lerp(along(ranges.map((r) => r[0]), sanity), along(ranges.map((r) => r[1]), sanity), rng());

const between = ([least, most]: readonly number[], rng: () => number): number => lerp(least, most, rng());

/** A wandering that is never twice the same, -1..1, about `hz` times a second. */
const wander = (t: number, hz: number, seed: number): number => (sin(t * hz * 6.28 + seed) + sin(t * hz * 9.71 + seed * 2.3) * 0.7 + sin(t * hz * 15.3 + seed * 4.1) * 0.45) / 2.15;

export function createEyeGaze(rng: () => number = Math.random): EyeGaze {
  let from: Place = { x: 0, y: 0 };
  let to: Place = { x: 0, y: 0 };
  let was: Place = { x: 0, y: 0 }; // where it looked before
  let [leapt, takes, over] = [-Infinity, 0.1, 0]; // when the leap began (ms), how long it takes (s), how far past it goes
  let until = 0; // when it looks elsewhere
  let kind: 'look' | 'threat' | 'stare' | 'blow' = 'look';
  let since = 0; // when that began
  let struck: (Place & { until: number }) | null = null;
  let jolted = -Infinity;
  let pinned = -Infinity;
  let rolled = -Infinity;
  let last = 0;
  const out: Gaze = { yaw: 0, pitch: 0, twist: 0, roll: 0, over: 0, stare: 0, jolt: 0, kindle: 0 };

  const placeAt = (now: number): Place => {
    const t = (now - leapt) / 1000;
    if (t < takes) {
      const e = 1 - (1 - t / takes) ** 3;
      return { x: lerp(from.x, to.x, e * (1 + over)), y: lerp(from.y, to.y, e * (1 + over)) };
    }
    const back = over * max(0, 1 - (t - takes) / LOOKS.settles) ** 2;
    return { x: to.x + (to.x - from.x) * back, y: to.y + (to.y - from.y) * back };
  };
  const leap = (place: Place, now: number, s: number): void => {
    const here = placeAt(now);
    if (hypot(here.x - place.x, here.y - place.y) < 0.03) return;
    was = to;
    from = here;
    to = place;
    leapt = now;
    takes = along(GAZE.dart, s) * (0.7 + 0.5 * min(1, hypot(to.x - from.x, to.y - from.y))); // (a farther leap takes longer, though not by as much)
    over = along(GAZE.over, s) * (rng() < 0.2 ? -0.7 : 1); // (now and then it falls short)
  };
  const begin = (next: typeof kind, now: number): void => {
    if (kind !== next) since = now;
    kind = next;
  };

  return {
    glance: (x, y, now) => void (struck = { x: clamp(x), y: clamp(y), until: now + LOOKS.blow * 1000 }),
    startle: (now) => void (jolted = now),
    pin: (end) => void (pinned = end),
    update(state, now) {
      const s = clamp(state.sanity, 0, 100);
      const dt = min(0.1, max(0, (now - last) / 1000));
      last = now;
      if (struck && now > struck.until) struck = null;
      if (now < pinned) {
        if (kind !== 'stare') [until] = [pinned];
        begin('stare', now);
        leap({ x: 0, y: 0 }, now, s);
        until = max(until, pinned);
      } else if (struck) {
        begin('blow', now);
        leap(struck, now, s);
        until = now + 60;
      } else if (now >= until) {
        const [chance, reach] = [rng(), along(GAZE.reach, s)];
        const [stares, twice] = [along(GAZE.stares, s), along(GAZE.twice, s)];
        until = now + within(GAZE.holds, s, rng) * (1 + LOOKS.calm * state.calm) * 1000;
        if (state.threat && rng() < along(GAZE.minds, s)) {
          begin('threat', now);
          leap({ x: clamp(state.threat.x), y: clamp(state.threat.y) }, now, s);
        } else if (chance < stares && kind !== 'stare') {
          begin('stare', now);
          leap({ x: 0, y: 0 }, now, s);
          until = now + between(LOOKS.stare, rng) * 1000;
        } else if (chance < stares + twice && kind === 'look' && hypot(was.x - to.x, was.y - to.y) > 0.12) {
          leap(was, now, s);
          until = now + between(LOOKS.again, rng) * 1000;
        } else {
          begin('look', now);
          let place: Place = { x: 0, y: 0 };
          for (let tries = 0; tries < 6; tries++) {
            const [a, far] = [rng() * 2 * PI, reach * Math.sqrt(0.12 + 0.88 * rng())];
            if (rng() >= LOOKS.home || tries) place = { x: Math.cos(a) * far, y: sin(a) * far * LOOKS.low };
            if (hypot(place.x - to.x, place.y - to.y) >= LOOKS.apart * reach) break;
          }
          leap(place, now, s);
          if (now - rolled > 4000 && rng() < along(GAZE.rolls, s)) {
            rolled = now;
            out.over = (rng() - 0.5) * 1.6 + (rng() < 0.25 ? PI / 2 : 0);
          }
        }
      } else if (kind === 'threat' && state.threat) { // it goes with it
        const near = hypot(state.threat.x - to.x, state.threat.y - to.y);
        if (near > 0.16) leap({ x: clamp(state.threat.x), y: clamp(state.threat.y) }, now, s);
        else [to.x, to.y] = [clamp(state.threat.x), clamp(state.threat.y)];
      }

      const [t, place] = [now / 1000, placeAt(now)];
      const still = kind === 'stare' && now - leapt > 150;
      out.stare = clamp(out.stare + (still ? dt / 0.25 : -dt / 0.12), 0, 1);
      out.jolt = max(0, 1 - (now - jolted) / (LOOKS.jolt * 1000)) ** 1.5;
      const shake = along(GAZE.tremor, s) * (1 - 0.94 * out.stare) + 0.05 * out.jolt;
      out.yaw = (place.x + shake * wander(t, 8.7, 0.3)) * TURNS.yaw;
      out.pitch = -(place.y + shake * wander(t, 7.9, 2.1)) * TURNS.pitch;
      const loose = clamp((30 - s) / 30, 0, 1); // nothing holds it: it swims
      out.twist = 0.1 * place.x * place.y + (0.05 + 0.5 * loose) * wander(t, 0.09, 1.4) * (1 - 0.8 * out.stare);
      out.yaw += 0.14 * loose * wander(t, 0.31, 4) * (1 - out.stare);
      out.pitch += 0.11 * loose * wander(t, 0.27, 5.2) * (1 - out.stare);
      const turn = clamp((now - rolled) / (LOOKS.roll * 1000), 0, 1);
      out.roll = turn < 1 ? (turn * turn * (3 - 2 * turn)) * 2 * PI : 0;
      const lit = state.burns && kind === 'stare' && now - since > KINDLES.after * 1000 && until - now > KINDLES.goes * 1000;
      out.kindle = clamp(out.kindle + (lit ? dt / KINDLES.comes : -dt / KINDLES.goes), 0, 1);
      return out;
    },
  };
}
