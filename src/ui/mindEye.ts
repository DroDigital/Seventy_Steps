/**
 * What the dial shows of the mind (docs/HUD.md "The mind"; 2026-12-29): the eye behind its glass, and the tube about it. One glance says how the mind stands. The eye looks about without end (ui/eyeGaze.ts), and
 * wilder the less is left; it is always on its way to the next of the four and becomes it at the band's floor (ui/eyeChange.ts); a blow draws it, a loss that jolts throws its pupil wide, a lamp calms it.
 * The gas in the tube burns evenly in a whole mind and comes apart with it, and the watch glass goes as the bands do. With *Reduced motion* it looks straight ahead and holds still; what has changed
 * still shows. It makes a frame for whoever paints it (render/instrument/frames.ts) and touches no page.
 */

import { DIVIDES, KINDLES, LOOKS, PUPIL } from '../data/eyeTuning';
import { SANITY } from '../data/tuning';
import type { EyeFrame } from '../render/instrument/eyeBall';
import { EYE_WATCHERS } from '../render/instrument/eyeShaders';
import type { MindFrame, Tint } from '../render/instrument/frames';
import type { Band } from '../systems/components';
import { bandIndex } from '../systems/sanity';
import { BANDS, createEyeChange } from './eyeChange';
import { along, createEyeGaze, type Place } from './eyeGaze';
import { createWatchers } from './eyeWatchers';
import { reducedMotion } from './menuFx';

/** What the dial is told each frame. */
export interface DialState {
  band: Band;
  sanity: number; // 0..1
  ghost: number; // 0..1: what was lost, still draining
  colour: Tint; // the gas's
  calm: number; // 0..1, how far the quiet walk has set in
  beat: number; // 0..1, the heart's swell at death's door
  lamp: boolean; // it is mending by a light
  at: Place | null; // what holds its look (a foe locked on, a blow being wound up): -1..1 across the picture
}

export interface MindEye {
  update(s: DialState, now: number): { eye: EyeFrame; mind: MindFrame; lively: boolean };
  /** A blow landed from that side: it looks there. */
  glance(x: number, y: number, now: number): void;
  /** A loss that jolts. */
  startle(now: number): void;
}

const { min, max, sin, PI } = Math;
const clamp = (v: number, a = 0, b = 1): number => min(b, max(a, v));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** How far the glass is broken: 0 whole, 1 Fractured, 2 deep in it, 3 fallen out. */
export const glassBreaks = (band: Band, sanity: number): number =>
  band === 'unmoored' ? 3 : band === 'fractured' ? (sanity * SANITY.max < (SANITY.bands[1] + SANITY.bands[2]) / 2 ? 2 : 1) : 0;

/** How the gas burns, at the five points of the mind (data/eyeTuning.ts `GAZE.at`): 0 evenly .. 3 it gutters. */
const UNREST = [0, 0.5, 1.45, 2.3, 3];

/** The way the eye rolls right over, for a change that is `k` through: quickest as its back shows, a little too far, and back. */
export function rollOf(k: number): number {
  const e = k < 0.5 ? 4 * k ** 3 : 1 - 4 * (1 - k) ** 3;
  return -2 * PI * (e + 0.05 * sin(PI * clamp((k - 0.76) / 0.24)));
}

export function createMindEye(rng: () => number = Math.random): MindEye {
  const gaze = createEyeGaze(rng);
  const change = createEyeChange();
  const watchers = createWatchers(EYE_WATCHERS, rng);
  let last = 0;
  let cracks = -1; // as the glass is, on its way to what it should be
  let lamp = 0;
  let settled = 0; // 0..1: how far the eye that has come is itself (its pupil divides, its feelers are out)
  const divide = { from: 0, to: 0.8, at: 0, takes: 1.6, line: 0.3, turns: 0.2 };
  const winks = watchers.winks;

  return {
    glance: gaze.glance,
    startle: gaze.startle,
    update(s, now) {
      const still = reducedMotion();
      const dt = min(0.1, max(0, (now - last) / 1000));
      last = now;
      const [here, points] = [bandIndex(s.band), s.sanity * SANITY.max];
      const e = change.update(here, points, still, now);
      const changing = e.k > 0;
      const stands = e.k >= 0.5 ? e.worse : e.better; // which of them it is by now
      if (changing) gaze.pin(now + 60);
      else if (now - change.came < LOOKS.pinned * 1000) gaze.pin(change.came + LOOKS.pinned * 1000);
      const last_ = BANDS.length - 1;
      const look = gaze.update({ sanity: points, threat: s.at, calm: s.calm, burns: stands === last_ && !changing }, now);
      settled = clamp(settled + (changing ? -dt / 0.2 : dt / 0.8));
      lamp = clamp(lamp + (s.lamp ? dt / 0.6 : -dt / 0.6));
      if (!still) watchers.update(now);

      // its pupil: as wide as the mind stands, narrower by a lamp, thrown wide by a jolt, wider as it stares, never quite still
      const t = now / 1000;
      const jolt = still ? 0 : look.jolt;
      let pupil = along(PUPIL.at, points) * lerp(1, PUPIL.lamp, lamp) * (1 + 0.22 * (still ? 0 : look.stare));
      if (!still) pupil *= 1 + along(PUPIL.hippus, points) * (sin(t * 2.3) * 0.5 + sin(t * 5.1 + 1) * 0.3 + sin(t * 9.7 + 2) * 0.2);
      pupil = lerp(pupil, PUPIL.wide, jolt * 0.9);
      // and the third one's, which divides and is one again
      if (now - divide.at > divide.takes * 1000) {
        const parted = divide.to > 0.5;
        const [least, most] = DIVIDES.takes;
        Object.assign(divide, { from: divide.to, to: parted ? rng() * 0.3 : 0.75 + rng() * (DIVIDES.most - 0.75), at: now, takes: lerp(least, most, rng()), turns: (rng() - 0.5) * 1.6 });
      }
      divide.line += divide.turns * dt * 0.5;
      const divided = still ? 0.9 : lerp(divide.from, divide.to, smooth(0, 1, (now - divide.at) / (divide.takes * 1000)));

      const third = stands === 2 ? 1 : 0;
      const grown = stands === last_ ? (changing ? smooth(0.55, 0.96, e.k) * (1 + 0.16 * sin(PI * clamp((e.k - 0.8) / 0.2))) : 1) : 0;
      const quiet = 1 - 0.75 * lamp;
      const eye: EyeFrame = {
        time: still ? 1.3 : t,
        better: BANDS[e.better] as EyeFrame['better'],
        worse: BANDS[e.worse] as EyeFrame['worse'],
        creep: e.creep,
        become: e.k,
        way: e.way,
        yaw: still ? 0.08 : look.yaw,
        pitch: still ? 0.04 : look.pitch,
        twist: still ? 0 : look.twist * settled,
        roll: still ? 0 : changing && e.way === 'roll' ? rollOf(e.k) : look.roll,
        over: changing ? 0 : look.over,
        pupil,
        divided: divided * third * settled,
        divides: divide.line,
        window: (stands === last_ ? 0 : third ? 0.62 : 1) * quiet,
        flame: stands === last_ ? 0 : lamp,
        broken: third,
        burn: third * (0.75 + 0.45 * (still ? 0 : look.stare)),
        deep: stands === last_ ? (changing ? smooth(0.6, 1, e.k) : 1) : 0,
        kindle: still ? 0 : look.kindle,
        swell: still ? 1 : 1 + 0.035 * sin(t * 0.9) + 0.02 * sin(t * 2.7 + 1) + 0.17 * look.stare - 0.12 * jolt,
        feel: grown > 0 ? 0.5 + 0.5 * grown : 0.5,
        splay: still ? 0 : max(jolt, 0.55 * look.stare, changing && e.way === 'open' ? smooth(0.7, 0.95, e.k) * (1 - smooth(0.95, 1, e.k) * 0.4) : 0),
        loose: min(1, grown),
        winks,
        stare: still || stands !== last_ ? 0 : look.kindle > 0 ? 1 : clamp(look.stare - KINDLES.after),
        gas: s.colour,
        gasLight: 1,
        beat: s.beat,
      };

      // the watch glass goes with them: it cracks as the eye breaks, and falls out as that opens
      let breaks = glassBreaks(s.band, s.sanity);
      if (changing && e.way === 'break') breaks = e.k > 0.14 ? max(1, breaks) : 0;
      if (changing && e.way === 'open') breaks = e.k > 0.4 ? 3 : 2;
      if (cracks < 0 || still) cracks = breaks;
      cracks = breaks > cracks ? min(breaks, cracks + dt / 0.34) : max(breaks, cracks - dt / 0.9);

      return {
        eye,
        mind: { full: s.sanity, ghost: s.ghost, colour: s.colour, unrest: still ? min(2, along(UNREST, points)) : along(UNREST, points), cracks, beat: s.beat, lamp },
        lively: !still && (changing || jolt > 0.02 || look.roll > 0 || points < 70),
      };
    },
  };
}
