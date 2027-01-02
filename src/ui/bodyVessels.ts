/**
 * What the body's two vessels hold and how it moves in them (docs/HUD.md "The body"; 2026-12-29): the blood, which a blow throws, which leaves a film on the glass where it stood and swells with the heart; and the
 * breath, a mist with a ball riding at its end. Each vessel is as long as what the body can bear, so that a level of Vigour is seen on the screen and not only in a menu. The blood says besides how far one
 * dose of Reagent would bring it, as soon as none of the dose would be wasted; the breath, when a run has left one winded and where it can be taken up again, and what is owed when more was spent than
 * there was. In the quiet walk both slide back into the case. It makes the frames (render/instrument/frames.ts) and touches no page.
 */

import { LINES } from '../data/hudTuning';
import { BLOOD, BREATH, INSTRUMENT, SLIDES } from '../data/instrumentTuning';
import { HURT } from '../data/tuning';
import type { BloodFrame, BreathFrame } from '../render/instrument/frames';
import { reducedMotion } from './menuFx';

export interface BodyState {
  hp: number;
  most: number;
  breath: number; // under nothing while it is owed
  breathMost: number;
  winded: boolean;
  again: number; // the breath at which a run may be taken up again
  dose: number; // the share of full health a dose brings back; 0 while there is none to take
  mends: number; // 0..1: how long a dose taken still works
  balm?: boolean; // wounds close in the lantern's light (oil of olibanum)
  heart: { beats: number; need: number }; // near death: the strokes it has begun, and how near
  bleeds: boolean; // the Unmoored mind wears the body away
  quiet: boolean; // the quiet walk has set in
  room: number; // px the longer of the two may take
}

export interface BodyVessels {
  update(s: BodyState, now: number): { blood: BloodFrame; breath: BreathFrame; lively: boolean };
  /** A blow landed: the liquid is thrown, across the picture (-1..1) and as hard as `force` (0..1) says. */
  struck(x: number, force: number, now: number): void;
  /** Breath was asked for and there was none. */
  outOfBreath(now: number): void;
}

/** How long a vessel is, in the HUD's pixels, for a body that can bear `most`: by the root, so that a grown one is longer and not without end. */
export const lineLength = (of: { px: number; base: number }, most: number): number => Math.round(of.px * Math.sqrt(Math.max(1, most) / of.base));

const { min, max, exp, sin, cos, PI } = Math;
const clamp = (v: number, a = 0, b = 1): number => min(b, max(a, v));

export function createBodyVessels(): BodyVessels {
  let last = 0;
  let [was, film, holds] = [-1, 0, 0]; // where the blood stood before the blow, how much of it is still on the glass, when it begins to thin
  let [thrown, force, way] = [-Infinity, 0, 1];
  let stroke = { beats: 0, at: -Infinity, strong: 0 };
  let [low, bleeds, winded, mends, balm] = [0, 0, 0, 0, 0];
  let trail = -1; // where the breath was a moment ago
  let [flow, breathWas] = [0, 0];
  let chest = 0; // turns: a breath in and a breath out
  let refused = -Infinity;
  const out = { blood: 1, breath: 1, quietSince: 0 };
  const toward = (v: number, to: number, step: number): number => (v < to ? min(to, v + step) : max(to, v - step));

  return {
    struck(x, hard, now) {
      const left = force * exp((-BLOOD.rests * (now - thrown)) / 1000);
      [thrown, force, way] = [now, min(1.35, 0.35 + 0.65 * clamp(hard) + left * 0.5), x < 0 ? -1 : 1];
    },
    outOfBreath: (now) => void (refused = now),
    update(s, now) {
      const still = reducedMotion();
      const dt = min(0.1, max(0, (now - last) / 1000));
      const first = last === 0;
      last = now;

      // out of the case, and back into it when there is nothing to be told: the breath first, the blood after it
      if (!s.quiet) out.quietSince = now;
      const back = (after: number): number => (now - out.quietSince > after * 1000 ? dt / SLIDES.back : 0);
      if (first || still) out.blood = out.breath = s.quiet ? 0 : 1;
      else {
        out.breath = clamp(out.breath + (s.quiet ? -back(0) : dt / SLIDES.out));
        out.blood = clamp(out.blood + (s.quiet ? -back(SLIDES.after) : dt / SLIDES.out));
      }
      const slid = (k: number): number => (s.quiet ? k * k * (3 - 2 * k) : 1 - (1 - k) ** 3);

      const [health, breathes] = [lineLength(LINES.health, s.most), lineLength(LINES.breath, s.breathMost)];
      const fit = min(1, s.room / max(health, breathes));
      const [long, reach] = [Math.round(health * fit), Math.round(breathes * fit)];
      const share = clamp(s.hp / (s.most || 1));
      if (was < 0 || share >= was) [was, film, holds] = [share, 0, 0];
      else if (holds === 0 || film === 0) [film, holds] = [1, now + HURT.chipDelay * 1000];
      else if (now > holds) {
        film = max(0, film - BLOOD.thins * dt);
        was = max(share, was - (HURT.chipRate / 100) * 0.35 * dt);
        if (film === 0) [was, holds] = [share, 0];
      }

      const t = (now - thrown) / 1000;
      const swing = still ? 0 : force * exp(-BLOOD.rests * t);
      const turn = 2 * PI * BLOOD.swings * t;
      const slosh = swing > 0.01 ? BLOOD.throws * swing * sin(turn) * way : 0;
      const tilt = swing > 0.01 ? BLOOD.throws * 0.5 * swing * cos(turn * 0.86) * way : 0;

      if (s.heart.need > 0 ? s.heart.beats !== stroke.beats : now - stroke.at > BLOOD.swell.every * 1000) stroke = { beats: s.heart.beats, at: now, strong: s.heart.need > 0 ? 0.42 + 0.58 * s.heart.need : BLOOD.swell.whole };
      const run = ((now - stroke.at) / 1000) * BLOOD.swell.runs - 24;
      const strong = still || share <= 0 ? 0 : stroke.strong * clamp(1.25 - run / (long * 1.1));

      const near = share > 0 && share < HURT.low ? 0.45 + 0.55 * (1 - share / HURT.low) : 0;
      low = first ? near : toward(low, near, dt / 0.6);
      bleeds = toward(bleeds, s.bleeds ? 1 : 0, dt / 0.5);
      mends = toward(mends, s.mends > 0 ? min(1, s.mends * 5) : 0, dt / 0.35);
      balm = toward(balm, s.balm ? 1 : 0, dt / 0.6);
      const fits = s.dose > 0 && s.hp > 0 && share + s.dose <= 1.001; // all of a dose would be to the good

      const breath = s.breath / (s.breathMost || 1);
      const full = clamp(breath);
      if (trail < 0) [trail, breathWas] = [full, full];
      trail = full > trail ? full : full + (trail - full) * exp(-dt / (BREATH.glows / 2));
      flow += (full - breathWas) * reach * 0.06; // the mist goes with its end
      breathWas = full;
      chest += dt * (BREATH.breathes[1] + (BREATH.breathes[0] - BREATH.breathes[1]) * full);
      winded = toward(winded, s.winded ? 1 : 0, dt / 0.18);
      const asks = 1 - (now - refused) / (BREATH.reddens * 1000);
      const start = asks > 0 && !still ? sin(asks * 26) * 3 * asks : 0;

      return {
        blood: {
          out: slid(out.blood),
          length: long,
          full: share,
          was,
          film,
          slosh,
          tilt,
          marks: (LINES.health.mark / s.most) * long,
          would: fits ? share + s.dose : 0,
          mends: still ? 0 : mends,
          balm: still ? 0 : balm,
          low,
          swell: [run, strong],
          bleeds,
        },
        breath: {
          out: slid(out.breath),
          length: reach + start,
          full,
          was: trail,
          film: clamp((trail - full) * 14),
          winded,
          again: s.again / (s.breathMost || 1),
          debt: max(0, -breath),
          refused: clamp(asks),
          flow: still ? 0 : flow,
          tide: still ? 0 : sin(2 * PI * chest),
        },
        lively: !still && (swing > 0.02 || film > 0 || asks > 0 || trail > full + 0.002 || low > 0 || s.mends > 0 || balm > 0 || (out.blood > 0 && out.blood < 1)),
      };
    },
  };
}

/** Where the lower of the vessels ends: the words beside the dial stand under it. */
export const VESSELS_END = INSTRUMENT.breath.y + INSTRUMENT.breath.glass;
