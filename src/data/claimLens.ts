/**
 * The lens in the scene of the thing in the night sky (docs/OUTSIDENESS.md 4.3): where it stands behind the investigator and how it looks up past him, second by second. It is low and some
 * way off, so that he is small in a lower corner and the point stands on the other side of the picture, in the upper third. It never opens: it is the thing that comes nearer.
 * Whether it can stand there at all is world/claimPlace.ts's; render/claimScene.ts plays it. Pure data and arithmetic.
 */

import { CLAIM, course, type Key } from './claimScene';
import { STOPS } from './claimSong';

const DEG = Math.PI / 180;

/** The composition it holds: metres behind him, to the side and up; degrees it is turned past the point, and its own. */
export const CLAIM_LENS = { back: 7.2, side: 0.9, up: 0.95, turn: 7, pitch: 22, fov: 66 } as const;

/** How the lens stands at one moment: `back` a share of the metres it has behind him here (a narrow street has fewer), angles in radians, upward and to the left positive. */
export interface ClaimLens {
  back: number;
  side: number;
  up: number;
  turn: number;
  pitch: number;
  roll: number;
  fov: number; // degrees
}

/**
 * It leans in over the first seconds and goes on leaning, hardly to be seen, while it is sung; it sinks and is drawn up as the thing comes down; it stands stock still while
 * everything does; and when the stars have let go of him it looks down at him, for there is a light on him now.
 */
const PATH: Readonly<Record<'back' | 'side' | 'up' | 'turn' | 'pitch' | 'roll', readonly Key[]>> = {
  back: [[0, 1.06], [6, 1], [34, 0.95], [42, 0.91], [STOPS, 0.88], [60, 0.88], [66.5, 0.66], [72, 0.62]],
  side: [[0, 1], [34, 0.98], [STOPS, 0.92], [60, 0.92], [66.5, 0.8]],
  up: [[0, 1.5], [6, 1], [34, 0.94], [42, 0.78], [STOPS, 0.7], [60, 0.7], [66.5, 1.2], [72, 1.3]],
  turn: [[0, 0.8], [6, 1], [STOPS, 1], [60, 1], [66.5, 0.75]],
  pitch: [[0, 15], [6, 22], [34, 23.5], [42, 26.5], [STOPS, 28.5], [60, 28.5], [66.5, 9], [72, 7]],
  roll: [[0, 0], [30, 0], [42, -1.3], [STOPS, 1.5], [60, 1.5], [66.5, 0]],
};

/** The last picture: the ground at his feet, near, out of which the follow camera rises. Seconds: when it is cut to, in the dark between the last star and the first cricket. */
export const CLAIM_GRASS = { at: 71.4, dark: 0.9, back: 1.9, side: -0.75, up: 0.34, look: 0.06, fov: 52 } as const;

/** How long it takes to lean in, and to go back to the follow camera at the end. */
export const CLAIM_BLEND: readonly [number, number] = [5.6, 2.9];
/** ...and the seconds more that it takes where it has to come all the way round him, from so many radians on: it turns at 42 degrees a second at the quickest, or it would swing. */
export const CLAIM_ROUND = { from: 2, more: 2.4 } as const;

/** The breath of whoever holds it: a hand's breadth at the most, none of it while they have stopped, and none with motion reduced. */
const breath = (t: number): number => 1 - Math.max(0, Math.min(1, (t - STOPS + 0.1) * 6)) * Math.max(0, Math.min(1, (60.4 - t) * 1.2));

/** The lens at `t` seconds of the scene, over the shoulder on `side` (1 right, -1 left). `still`: motion reduced, so it stands where it stands. */
export function claimLensAt(t: number, side: 1 | -1, still = false): ClaimLens {
  const at = still ? 20 : t;
  const b = still ? 0 : breath(t);
  const sway = Math.sin(t * 0.43) * 0.022 + Math.sin(t * 0.71 + 1.3) * 0.012;
  const lift = Math.sin(t * 0.57 + 0.6) * 0.016;
  return {
    back: course(PATH.back, at),
    side: side * (CLAIM_LENS.side * course(PATH.side, at) + sway * b),
    up: CLAIM_LENS.up * course(PATH.up, at) + lift * b,
    turn: side * CLAIM_LENS.turn * course(PATH.turn, at) * DEG,
    pitch: course(PATH.pitch, at) * DEG,
    roll: still ? 0 : side * course(PATH.roll, at) * DEG,
    fov: CLAIM_LENS.fov,
  };
}

/** The way it looks, as a unit vector: `turn` past the point's bearing, `pitch` up. */
export function claimLook(l: Pick<ClaimLens, 'turn' | 'pitch'>): { x: number; y: number; z: number } {
  const yaw = CLAIM.bearing + l.turn;
  const flat = Math.cos(l.pitch);
  return { x: Math.sin(yaw) * flat, y: Math.sin(l.pitch), z: Math.cos(yaw) * flat };
}
