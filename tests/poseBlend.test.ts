import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_MOVES, type MoveDef } from '../src/data/moves';
import { buildFigure, type Figure } from '../src/render/figures';
import { createPoseBlend, POSE_BLEND, type PoseBlend } from '../src/render/poseBlend';
import { pose, type PoseInput } from '../src/render/poses';

const STILL: PoseInput = { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 0 };
const swing = (frame: number): PoseInput => ({ ...STILL, move: 'light1', def: PLAYER_MOVES.light1 as MoveDef, frame });
const GUARD: PoseInput = { ...STILL, guard: true };

/** Poses the figure through its crossfade at `time`, as actorViews.ts does. */
function draw(f: Figure, blend: PoseBlend, p: PoseInput, time: number): void {
  blend.watch(p.move, p.guard, time);
  pose(f, p);
  blend.apply(time);
}

/** The sword arm as a pose alone would put it. */
function armIn(p: PoseInput): THREE.Quaternion {
  const f = buildFigure('player');
  pose(f, p);
  return f.armR.quaternion.clone();
}

describe('pose crossfade (render/poseBlend.ts)', () => {
  it('eases a swing called off by the guard into the guard, rather than jumping to it', () => {
    const f = buildFigure('player');
    const blend = createPoseBlend(f);
    draw(f, blend, swing(6), 0);
    const [swung, up] = [f.armR.quaternion.clone(), armIn(GUARD)];
    expect(swung.angleTo(up)).toBeGreaterThan(0.3);
    draw(f, blend, GUARD, 1 / 60);
    expect(f.armR.quaternion.angleTo(up)).toBeGreaterThan(0.05);
    expect(f.armR.quaternion.angleTo(up)).toBeLessThan(swung.angleTo(up));
    draw(f, blend, GUARD, 0.2);
    expect(f.armR.quaternion.angleTo(up)).toBeLessThan(1e-6);
  });

  it("eases the pelvis a clip had moved fore and aft back to the new pose's, rather than jumping", () => {
    const f = buildFigure('player');
    const blend = createPoseBlend(f);
    const thrust = PLAYER_MOVES.light3 as MoveDef;
    pose(f, STILL);
    const stands = f.body.position.z;
    draw(f, blend, { ...STILL, move: 'light3', def: thrust, frame: thrust.hit!.window[1] }, 0);
    const off = f.body.position.z;
    expect(Math.abs(off)).toBeGreaterThan(0.1); // at the end of the thrust his pelvis is well behind the root
    draw(f, blend, STILL, 1 / 60);
    const [first, ...later] = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (draw(f, blend, STILL, (1 + i) / 60), f.body.position.z - stands));
    expect(Math.abs(first)).toBeGreaterThan(0.2 * Math.abs(off)); // still most of the way from where it was
    for (let i = 1; i < later.length; i++) expect(Math.abs(later[i])).toBeLessThanOrEqual(Math.abs(later[i - 1]) + 1e-9);
    draw(f, blend, STILL, 0.3);
    expect(Math.abs(f.body.position.z)).toBeLessThan(0.05);
  });

  it('leaves a pose alone while its move goes on', () => {
    const f = buildFigure('player');
    const blend = createPoseBlend(f);
    draw(f, blend, swing(6), 0);
    draw(f, blend, swing(7), 1 / 60);
    expect(f.armR.quaternion.angleTo(armIn(swing(7)))).toBeLessThan(1e-6);
  });

  it("comes out of a roll's full turn the short way, never spinning back", () => {
    const f = buildFigure('player');
    const blend = createPoseBlend(f);
    const roll = PLAYER_MOVES.roll as MoveDef;
    pose(f, STILL);
    const stands = f.body.quaternion.clone();
    draw(f, blend, { ...STILL, move: 'roll', def: roll, frame: roll.frames - 1 }, 0);
    let from = f.body.quaternion.angleTo(stands); // what is left of it as it ends: his guard is a little turned from his ease
    expect(from).toBeLessThan(0.6);
    for (let i = 1; i <= Math.ceil(POSE_BLEND.settle * 60) + 1; i++) {
      draw(f, blend, STILL, i / 60);
      const left = f.body.quaternion.angleTo(stands);
      expect(left, `step ${i}`).toBeLessThan(from + 0.03);
      from = left;
    }
    expect(from).toBeLessThan(0.02);
  });
});
