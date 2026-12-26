/**
 * The gameplay camera's two looks (Settings › Play). `shoulder`, called Default there, hangs close and over the shoulder (it was Tight
 * shoulder until 2026-12-26).
 * Classic, the default before it, is a little lower, further back and narrower than the original (2026-11-27), so the land ahead and the
 * skyline fill the picture rather than the paving at the investigator's feet, and he stands a little left of the middle.
 * Classic frames locked foes by size, moving the lens back and aiming between the investigator and the foe (a tall one at the middle of the
 * band from the investigator's feet to its top, round 104).
 * Every boom stays on the line the picture looks along (`rig.yaw`), which the sticks, the lock, the hurt edge and the minimap read.
 */

import { CAMERA, RENDER } from './tuning';

export type CameraMode = 'shoulder' | 'classic';
/** In the order of the setting's values: 0 is the one over the shoulder, the default, and 1 Classic. */
export const CAMERA_MODE_IDS: readonly CameraMode[] = ['shoulder', 'classic'];

/** How a locked-on foe is framed: its height `H` in metres (clamped to `height`) sets everything. */
export interface FrameTuning {
  follow: number; // 1/s: how fast the framing comes in and goes out (a lock lost, a lock switched)
  height: readonly [least: number, most: number]; // the foe heights the framing scales between (the tallest horror, Cthulhu, is 40 m; round 104 lifted this from 24)
  lead: number; // the share of the way to the foe the lens looks at...
  leadMax: number; // ...at most this many metres
  back: readonly [base: number, perMetre: number, least: number, most: number]; // metres the lens hangs behind the investigator
  aim: readonly [perMetre: number, least: number, most: number]; // the height of the foe the lens looks at, above its feet
  lensUp: readonly [base: number, perMetre: number, least: number, most: number]; // the lens's height above the pivot
  pitchMost: number; // rad: the boom never tilts further than this to get there
  tall: readonly [from: number, to: number]; // the heights between which the lens narrows...
  fovTall: number; // ...to this
  fovMost: number; // degrees: the widest the lens goes to hold a foe that a wall or a near foe leaves little room for (round 104: was the look's own)
}

export interface CameraTuning {
  pivotHeight: number;
  distance: number;
  mountDistance: number; // the boom when the investigator drives a rig
  shoulder: number;
  pitch: number;
  pitchMin: number;
  pitchMax: number;
  lockPitch: number;
  lockLift: number;
  lockPitchMax: number;
  easeOut: number; // m/s the boom grows back after a pull-in
  fov: number; // degrees, vertical
  frame: FrameTuning | null; // null: a lock only turns the boom toward the foe
}

// The original numbers also supply the modes that have not changed.
const BASE: CameraTuning = {
  pivotHeight: CAMERA.pivotHeight,
  distance: CAMERA.distance,
  mountDistance: 8.5,
  shoulder: CAMERA.shoulder,
  pitch: CAMERA.pitch,
  pitchMin: CAMERA.pitchMin,
  pitchMax: CAMERA.pitchMax,
  lockPitch: CAMERA.lockPitch,
  lockLift: CAMERA.lockLift,
  lockPitchMax: CAMERA.lockPitchMax,
  easeOut: CAMERA.easeOut,
  fov: RENDER.fovDeg,
  frame: null,
};

export const CAMERA_MODES: Record<CameraMode, CameraTuning> = {
  classic: {
    ...BASE,
    pivotHeight: 1.55, // the neck, not the crown (1.7): the figure sits a little higher in the picture
    distance: 6, // (5.6) with the narrower lens, the figure is a little larger than before and the perspective flatter
    shoulder: 0.6, // (0.45) off the middle, so what is ahead is not behind him
    pitch: 0.17, // (0.23) the horizon higher, less of the ground before the lens
    fov: 58, // (66) less of the wide lens's stretch at the picture's edges
    frame: {
      follow: 2.5,
      height: [1.6, 40],
      lead: 0.4,
      leadMax: 8,
      back: [4.8, 0.38, 5.6, 20], // round 104: a giant's lens stands back to take in its top with the investigator (was 14)
      aim: [0.42, 1.5, 9],
      lensUp: [2.6, 0.05, 2.65, 3.8], // keep a view down over the investigator when a short foe is close
      pitchMost: 0.48,
      tall: [3, 14],
      fovTall: 64, // a giant widens the lens a little (it narrowed from 66 to this before the lens was 58)
      fovMost: 72,
    },
  },
  shoulder: {
    ...BASE,
    pivotHeight: 1.45,
    distance: 3,
    mountDistance: 6.5,
    shoulder: 0.8, // (the picture was 2.5 m and 0.95 m: a little wider, for the left side the boom does not hang over)
    pitch: 0.06,
    lockPitch: 0.08,
    lockLift: 0.2,
    lockPitchMax: 0.4,
    easeOut: 6,
    fov: 60,
  },
};

/** The look a setting's value names (0: over the shoulder, the default; 1: Classic). */
export const cameraModeOf = (setting: number): CameraMode => CAMERA_MODE_IDS[Math.min(CAMERA_MODE_IDS.length - 1, Math.max(0, Math.round(setting)))]!;
