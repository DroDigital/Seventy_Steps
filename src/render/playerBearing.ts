/**
 * How the investigator bears himself from one moment to the next (2026-12-22): whether he is at his ease or on guard, how far the sword-cane is out of its sheath, how far his
 * boots have come to the guard's stance, and whether he has gone over to stepping backward. Each is a share, 0 to 1, that goes to where the game has it over a moment of its own;
 * the pose is made from them (playerPose.ts). Pure, one for each pilot.
 */

import { clamp } from '../core/geom';

export const BEARING = {
  after: 3.2, // seconds he stays on guard after the last blow given or taken, with no foe locked on
  on: 0.26, // seconds to come on guard...
  off: 0.7, // ...and to stand easy again
  guard: 0.2, // for his boots to come to the guard's stance
  sheathe: 0.8, // for the sword-cane's blade to be put away when the fight is over (a blow or a parry has it out at once, and a guard home: he blocks with the cane whole)
  bare: 0.3, // for it to be out again after a guard, while there is an oil on it
  back: { from: 2.0, to: 1.66, seconds: 0.17 }, // radians off ahead past which he steps backward, and within which he goes forward again; the time to change his feet
  kneel: { down: 0.95, up: 0.85, off: 0.45 }, // seconds to go down before an Elder Sign, to get up from the knee, and to come off it into a walk
} as const;

export interface Bearing {
  until: number; // when the fight is over, if nothing more is done in it
  fight: number;
  guarding: number;
  draw: number; // how far the sword-cane's blade is out: all of it from the first blow of a fight until a guard or the fight's end
  backing: boolean;
  back: number;
}

export const newBearing = (): Bearing => ({ until: -Infinity, fight: 0, guarding: 0, draw: 0, backing: false, back: 0 });

export interface Doing {
  locked: boolean; // a foe is locked on
  engaged: boolean; // he strikes, shoots, parries, guards or is struck, now
  blade: boolean; // what he does now is done with the blade out
  guard: boolean;
  wet?: boolean; // there is a weapon oil on the sword-cane's blade: he keeps it out, for its sheath would wipe it (2026-12-29)
  drawn: boolean; // he is taken back the way he came, his face to it still (a gate that a fight shut on him: systems/gateWalk.ts)
  resting: boolean; // he kneels, rides or is in a scene: the fight is over
  way: number; // radians between where he faces and where he goes
  moving: boolean;
}

const toward = (x: number, to: boolean, dt: number, up: number, down: number): number => clamp(x + (to ? dt / up : -dt / down), 0, 1);

export function stepBearing(b: Bearing, dt: number, time: number, d: Doing): Bearing {
  if (d.engaged) b.until = time + BEARING.after;
  if (d.resting) b.until = -Infinity;
  const wet = !!d.wet && !d.resting;
  const fight = !d.resting && (d.locked || wet || time < b.until);
  b.fight = toward(b.fight, fight, dt, BEARING.on, BEARING.off);
  b.draw = d.blade ? 1 : d.guard ? 0 : toward(b.draw, wet || (fight && b.draw === 1), dt, BEARING.bare, BEARING.sheathe);
  b.guarding = toward(b.guarding, d.guard, dt, BEARING.guard, BEARING.guard);
  const aside = Math.abs(d.way);
  // only one who keeps his face to a foe, or to what will not have him, goes backward: turned loose he turns and runs
  b.backing = d.moving && (d.locked || d.guard || d.drawn) ? aside > (b.backing ? BEARING.back.to : BEARING.back.from) : b.backing && d.moving && aside > BEARING.back.to;
  b.back = toward(b.back, b.backing, dt, BEARING.back.seconds, BEARING.back.seconds);
  return b;
}

/** How far down on his knee he is a moment on: the clip has its own starts and stops, so it is played at one pace. */
export const stepKneel = (k: number, down: boolean, walking: boolean, dt: number): number => toward(k, down, dt, BEARING.kneel.down, walking ? BEARING.kneel.off : BEARING.kneel.up);

/** How much quicker he steps than his pace alone would have him: behind a raised guard, aside and backward his strides are short. */
export const quicker = (guarding: number, back: number, side: number): number => 1 + 0.25 * guarding + 0.18 * back + 0.12 * Math.min(1, Math.abs(side));
