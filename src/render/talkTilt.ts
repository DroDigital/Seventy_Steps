/**
 * Room for whoever speaks. The words of a talk stand in the lower part of the picture, and a long list of questions, or the largest captions,
 * used to stand over the speaker's coat and face (2026-12-29). The lens looks a little farther down as such words come, so that the two who
 * talk stand above them, and stays so until the talk is over: it moves once in a talk, not at every line. It turns where it is, and nothing of
 * the simulation knows of it.
 */

import { Vector3, type PerspectiveCamera } from 'three';
import type { Game } from '../systems/components';

export const TALK_TILT = {
  head: 0.23, // of the picture's height: how far above the first of the words the top of the speaker's head stands
  highest: 0.12, // and no nearer than this to the picture's upper edge
  most: 0.3, // radians at the most
  follow: 3.2, // 1/s
} as const;

const RAD = Math.PI / 180;
const at = new Vector3();

/** How far down (radians) the lens has to turn for what stands at `up` (the tangent of its angle over the middle of the picture) to stand above words that begin at `top` (0 the upper edge, 1 the lower). */
export function tiltFor(up: number, top: number, fov: number): number {
  const half = Math.tan((fov * RAD) / 2);
  const want = 1 - 2 * Math.max(TALK_TILT.highest, top - TALK_TILT.head);
  return Math.min(TALK_TILT.most, Math.max(0, Math.atan(want * half) - Math.atan(up)));
}

export interface TalkTilt {
  /** After the camera has been placed: `top` is where the words of the talk begin (1: there are none), `dt` the seconds since the last picture. */
  apply(camera: PerspectiveCamera, g: Game, top: number, dt: number): void;
}

export function createTalkTilt(): TalkTilt {
  let want = 0;
  let now = 0;
  let least = 1; // the highest any words of this talk have begun
  return {
    apply(camera, g, top, dt) {
      const who = g.player.listening;
      const feet = who === null || who === undefined ? undefined : g.ecs.c.transform.get(who)?.pos;
      if (feet && top < 1) {
        least = Math.min(least, top);
        camera.updateMatrixWorld();
        at.set(feet.x, feet.y + (g.ecs.c.body.get(who!)?.height ?? 1.8), feet.z).applyMatrix4(camera.matrixWorldInverse);
        if (at.z < -0.5 && !g.player.glance) want = tiltFor(at.y / -at.z, least, camera.fov); // (a hand that has taken the camera keeps what it found)
      } else [want, least] = [0, 1];
      now += (want - now) * (1 - Math.exp(-TALK_TILT.follow * Math.min(dt, 0.1)));
      if (now > 0.0005) camera.rotateX(-now);
    },
  };
}
