/**
 * The motor car's own cues (2026-11-28, out of mountAudio.ts): a gear taken going up, a short burble of the exhaust as the foot lifts,
 * the brakes on a real stop. Before, a pop was drawn at even odds on every frame the car slowed fast (a dozen in a third of a second, at
 * every lift of the stick), and the brakes' scrub, groan and thud sounded on every slowing (the car is slowed at 15 m/s² for any reason:
 * systems/mountSteer.ts), with a gear's clunk going down as well. Numbers: data/rideTuning.ts `CAR_CUES`. `accel` is the smoothed one
 * (m/s²), so a display faster than the simulation, whose frames repeat a speed, reads the same.
 */

import { CAR_CUES } from '../../data/rideTuning';
import { EXHAUST_POP, carBrake, gearShift } from '../../data/carSounds';
import { MOUNT_MIX, type Ground } from '../../data/mountSounds';
import { MOUNT_TRAVERSAL } from '../../data/mounts';
import type { Sound } from '../../data/sounds';
import { gearWithHysteresis } from '../automobileMotion';

type Play = (key: string, sound: Sound, o?: { gain?: number; pitch?: number; vary?: number; pan?: number }) => boolean;

export interface CarCues {
  /** One frame of `dt` seconds at `speed` m/s over `ground`, slowing or quickening by `accel` m/s² (smoothed); `share` is the ear's settling of the ride (render/audio/rideEar.ts). */
  update(dt: number, speed: number, accel: number, ground: Ground, share: number): void;
  /** A new ride, or a gap: nothing begun is played late. */
  reset(): void;
}

const between = ([a, b]: readonly [number, number], rand: () => number): number => a + (b - a) * rand();

export function createCarCues(play: Play, rand: () => number = Math.random): CarCues {
  let clock = 0;
  let gear = 0;
  let shiftReady = 0;
  let pull = 0; // seconds of throttle held under way since the last burble
  let rearm = 0;
  let top = 0; // the speed before the slowing now going on
  let braked = false;
  let brakeReady = 0;
  const pops: { at: number; gain: number }[] = [];
  const reset = (): void => {
    [clock, gear, shiftReady, pull, rearm, top, braked, brakeReady] = [0, 0, 0.25, 0, 0, 0, false, 0.4];
    pops.length = 0;
  };
  reset();
  return {
    reset,
    update(dt, speed, accel, ground, share) {
      clock += dt;
      for (let i = pops.length - 1; i >= 0; i--) {
        if (pops[i]!.at > clock) continue;
        const { gain } = pops.splice(i, 1)[0]!;
        play('mount:automobile:pop', EXHAUST_POP, { gain: MOUNT_MIX.pop * gain * share, pitch: 0.9 + 0.2 * rand(), vary: 0.5, pan: rand() * 0.3 - 0.15 });
      }
      const next = speed < 0.3 ? 0 : gearWithHysteresis(gear, speed);
      if (next > gear && accel > 0.5 && speed > 1.4 && clock >= shiftReady) {
        shiftReady = clock + CAR_CUES.shiftGap;
        play('mount:automobile:shift', gearShift(true), { gain: MOUNT_MIX.gearShift * share, pitch: 0.94 + 0.12 * rand(), vary: 0.35, pan: 0.08 });
      }
      gear = next;
      const lifting = accel < CAR_CUES.lift;
      if (!lifting && accel > -1) top = speed;
      if (accel > -0.5 && speed > 4) pull += dt;
      if (accel > -0.5) braked = false;
      if (lifting && pull >= CAR_CUES.pull && clock >= rearm && top > 5) { // the foot lifted after a pull: a few pops, dying away
        pull = 0;
        rearm = clock + CAR_CUES.rearm;
        const count = Math.round(between(CAR_CUES.pops, rand));
        let [at, gain] = [clock + 0.04, 0.9 + 0.2 * rand()];
        for (let k = 0; k < count; k++) {
          pops.push({ at, gain });
          at += between(CAR_CUES.gap, rand);
          gain *= CAR_CUES.fade * (0.85 + 0.3 * rand());
        }
      }
      if (lifting && !braked && top >= CAR_CUES.brakeFrom && speed <= top * CAR_CUES.brakeAt && clock >= brakeReady) { // a stop, not an easing
        braked = true;
        brakeReady = clock + CAR_CUES.brakeGap;
        const load = Math.min(1, top / MOUNT_TRAVERSAL.gallop);
        play('mount:automobile:brake', carBrake(ground), { gain: MOUNT_MIX.carBrake * (0.65 + 0.35 * load) * share, pitch: 0.93 + 0.14 * rand(), vary: 0.35, pan: (rand() - 0.5) * 0.25 });
      }
    },
  };
}
