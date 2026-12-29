/** Room for whoever speaks: the lens turns down only as far as the words of the talk ask for (render/talkTilt.ts). */
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTalkTilt, TALK_TILT, tiltFor } from '../src/render/talkTilt';
import type { Game } from '../src/systems/components';

const FOV = 60;
const speaker = { pos: { x: 0, y: 0, z: -4 } };
const game = (listening: number | null, glance = false): Game => ({
  player: { listening, glance },
  ecs: { c: { transform: new Map([[7, speaker]]), body: new Map([[7, { height: 1.8 }]]) } },
}) as unknown as Game;
const lens = (): PerspectiveCamera => {
  const camera = new PerspectiveCamera(FOV, 16 / 9, 0.1, 100);
  camera.position.set(0, 1.6, 0);
  camera.lookAt(0, 1.6, -4);
  return camera;
};
/** Where the top of the speaker's head stands in the picture after `s` seconds of a talk whose words begin at `top` (0 the upper edge). */
function headAt(tilt: ReturnType<typeof createTalkTilt>, g: Game, top: number, s = 4): number {
  let camera = lens();
  for (let k = 0; k < s * 60; k++) tilt.apply((camera = lens()), g, top, 1 / 60);
  camera.updateMatrixWorld();
  return (1 - new Vector3(0, 1.8, -4).project(camera).y) / 2;
}

describe('room for whoever speaks', () => {
  it('leaves the picture alone where the words stand low, or nobody stands there', () => {
    const still = headAt(createTalkTilt(), game(null), 1);
    expect(headAt(createTalkTilt(), game(7), 0.75)).toBeCloseTo(still, 5);
    expect(headAt(createTalkTilt(), game(null), 0.2)).toBeCloseTo(still, 5); // (a talk through a door)
  });
  it('raises the speaker over a long list, never past the upper edge', () => {
    expect(headAt(createTalkTilt(), game(7), 0.45)).toBeCloseTo(0.45 - TALK_TILT.head, 2);
    expect(headAt(createTalkTilt(), game(7), 0.05)).toBeGreaterThanOrEqual(TALK_TILT.highest - 0.001);
    expect(tiltFor(-2, 0, FOV)).toBe(TALK_TILT.most);
  });
  it('moves once in a talk and goes back after it', () => {
    const tilt = createTalkTilt();
    const raised = headAt(tilt, game(7), 0.4);
    expect(headAt(tilt, game(7), 0.7)).toBeCloseTo(raised, 3); // a short line after a long list
    expect(headAt(tilt, game(null), 1)).toBeCloseTo(headAt(createTalkTilt(), game(null), 1), 3);
  });
});
