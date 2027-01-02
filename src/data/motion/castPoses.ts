/**
 * How a body goes with each kind of blow that strikes at nothing (docs/BOSS_MOTION.md), as a man's does: a few poses of the trunk in the
 * blow's own time, gone through without a stop (render/models/life/cast.ts). Who fights it sees it from in front, where a body that only
 * leans says little: so it goes down and up, winds and unwinds, lifts its shoulders, and its idle arm swings against the other. A clip is
 * lent only what it is not doing itself. A creature that does one otherwise says so in its own entry (`MotionCasts.poses`, `blows`).
 */

import type { CastKind, MotionPose } from './motionTypes';

export const CAST_POSES: Readonly<Record<CastKind, readonly MotionPose[]>> = {
  // Drawn back onto the far foot and wound away from the arm, the other arm out ahead; the hips go first, the foot across from the arm steps out under them, and all of it goes on after what is thrown.
  throw: [
    { at: 0.5, ahead: -0.032, up: -0.03, aside: -0.012, lean: -6, turn: -24, tilt: -6, nod: 3, cock: 4, raise: 4, off: 14, reach: 30 },
    { at: 0.84, ahead: -0.008, up: -0.032, lean: 1, turn: -11, off: 12, reach: 14 },
    { at: 1, ahead: 0.022, up: -0.022, aside: 0.004, lean: 8, turn: 12, tilt: 2, nod: 0, cock: 0, off: 9, reach: -8 },
    { at: 2, ahead: 0.04, up: -0.038, aside: 0.012, lean: 14, turn: 24, tilt: 6, nod: 3, cock: -3, raise: -2, off: 12, reach: -28 },
    { at: 2.4, ahead: 0.016, up: -0.014, lean: 5, turn: 8, off: 4, reach: -8 },
  ],
  // Braced low against what goes out of it, and turned with it from the one side to the other.
  ray: [
    { at: 0.55, ahead: -0.022, up: -0.028, lean: -5, turn: 14, tilt: 4, raise: 5, off: 10, reach: 6 },
    { at: 1, ahead: 0.014, up: -0.03, lean: 5, turn: 22, tilt: 5, shake: 0.8 },
    { at: 2, ahead: 0.016, up: -0.034, lean: 6, turn: -24, tilt: -6, off: 16, reach: -6, shake: 1.2 },
    { at: 2.3, ahead: 0.01, up: -0.03, lean: 9, turn: -14, tilt: -3, nod: 5, raise: -2 },
  ],
  // It goes down to it, and comes up with it: the chest opened, the head thrown back, strained as long as it rises, and let go.
  call: [
    { at: 0.42, ahead: 0.01, up: -0.055, lean: 13, nod: 12, raise: -4, off: -3, reach: 6 },
    { at: 0.88, ahead: -0.014, up: 0.01, lean: -10, nod: -11, raise: 11, off: 16, reach: 14 },
    { at: 1, ahead: -0.016, up: 0.012, lean: -13, nod: -15, raise: 12, off: 20, reach: 18, shake: 0.8 },
    { at: 2, ahead: -0.014, up: 0.004, lean: -11, nod: -12, raise: 11, off: 18, reach: 14, shake: 1.8 },
    { at: 2.3, ahead: 0.012, up: -0.034, lean: 9, nod: 9, raise: -4, off: 2, reach: 0 },
  ],
  // The breath drawn in, up and back; the cry thrown out ahead with all of the body, down into the knees; emptied, bowed over it; and the next breath.
  cry: [
    { at: 0.7, ahead: -0.024, up: 0.006, lean: -11, nod: -12, raise: 12, off: 8, reach: -10, swell: 0.06 },
    { at: 0.9, ahead: -0.026, up: 0.006, lean: -13, nod: -14, raise: 13, off: 10, reach: -12, swell: 0.065 },
    { at: 1, ahead: 0.01, up: -0.02, lean: 8, nod: -6, raise: 4, off: 20, reach: -14, swell: 0.01, shake: 1.2 },
    { at: 1.25, ahead: 0.036, up: -0.044, lean: 17, nod: 0, raise: 0, off: 26, reach: -22, swell: -0.04, shake: 2.4 },
    { at: 2, ahead: 0.034, up: -0.048, lean: 19, nod: 6, raise: -4, off: 20, reach: -16, swell: -0.05, shake: 1.5 },
    { at: 2.3, ahead: 0.022, up: -0.04, lean: 14, nod: 14, raise: -8, off: 6, reach: 4, swell: -0.035 },
    { at: 2.65, ahead: 0, up: -0.008, lean: -3, nod: -3, raise: 7, swell: 0.02 },
  ],
  // It draws itself up, and looms: the weight comes on slowly, the head sinks between the shoulders, is put forward and laid to one side, and stays there; then it is drawn back.
  stare: [
    { at: 0.3, up: 0.008, lean: -3, nod: -4, raise: 4 },
    { at: 0.9, ahead: 0.022, up: -0.016, lean: 8, turn: 4, nod: 2, cock: 6, raise: 7, off: 6 },
    { at: 2, ahead: 0.05, up: -0.03, lean: 15, turn: 10, nod: 6, cock: 13, raise: 10, off: 10, shake: 0.4 },
    { at: 2.4, ahead: 0.004, up: -0.006, lean: -2, turn: 0, nod: 0, cock: 3, raise: 2, off: 2 },
  ],
  // It reaches for it, takes hold, and hauls with its back and its knees; and again (between 1 and 2 is one heave of it).
  draw: [
    { at: 0.7, ahead: 0.02, up: -0.012, lean: 9, turn: -8, raise: 2, off: 10, reach: 28 },
    { at: 1, ahead: 0.024, up: -0.02, lean: 11, turn: -6, raise: 3, off: 10, reach: 32 },
    { at: 1.55, ahead: -0.034, up: -0.048, lean: -11, turn: 10, nod: -2, off: 14, reach: -6, shake: 0.9 },
    { at: 1.9, ahead: -0.004, up: -0.026, lean: 3, turn: 0, off: 10, reach: 16, shake: 0.2 },
    { at: 2, ahead: -0.03, up: -0.04, lean: -9, nod: 0, reach: -4 },
    { at: 2.5, ahead: 0.008, up: -0.01, lean: 4, nod: 5, off: 2, reach: 0 },
  ],
  // Up, and down with the whole of its weight.
  stamp: [
    { at: 0.6, ahead: -0.012, up: 0.012, lean: -10, nod: -8, raise: 9, off: 10, reach: 8 },
    { at: 0.85, ahead: -0.012, up: 0.014, lean: -12, nod: -10, raise: 11, off: 14, reach: 12 },
    { at: 1, ahead: 0.014, up: -0.055, lean: 15, nod: 7, raise: -5, off: 6, reach: -6 },
    { at: 2, ahead: 0.014, up: -0.042, lean: 11, nod: 5, off: 10, reach: -10 },
    { at: 2.5, up: -0.01, lean: 3, off: 2, reach: 0 },
  ],
  // Gathered in, a shoulder first, and gone; and where it comes out of it, its weight comes down.
  pass: [
    { at: 0.75, ahead: -0.012, up: -0.045, lean: 10, turn: -20, nod: 5, raise: 8, off: -4, reach: 14 },
    { at: 1, ahead: 0.024, up: 0.012, lean: -3, turn: 26, off: 16, reach: -10 },
    { at: 2, up: -0.034, lean: 10, turn: 8, off: 12, reach: -6 },
    { at: 2.4, up: -0.03, lean: 7, off: 5 },
  ],
  // Flung from side to side by what it lets fly, and spent by it (between 1 and 2 is once to and fro).
  storm: [
    { at: 0.7, up: -0.018, lean: -8, nod: -8, raise: 8, swell: 0.04 },
    { at: 1, ahead: 0.004, lean: 3, turn: -8, tilt: -4, swell: 0, shake: 0.9 },
    { at: 1.3, ahead: 0.014, aside: 0.012, turn: 13, tilt: 6, swell: 0.04 },
    { at: 1.8, ahead: 0.004, aside: -0.012, turn: -13, tilt: -6, swell: -0.01 },
    { at: 2, aside: 0, lean: 6, turn: 2, tilt: 0, nod: 0, raise: 2, shake: 0.6 },
    { at: 2.35, up: -0.034, lean: 14, nod: 12, raise: -5, swell: -0.03 },
  ],
};
