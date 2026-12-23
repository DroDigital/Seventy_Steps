import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildFigure, type Figure } from '../src/render/figures';
import { blendAt, type Ground } from '../src/render/gait';
import { playerClip } from '../src/render/playerClips';
import { BALL, BOOT, HEEL } from '../src/render/playerRig';
import { pose } from '../src/render/poses';
import { cadence } from '../src/render/stridePhase';
import { STILL } from './figureSkinPoses';

const D = Math.SQRT1_2;
/** The ways he may go, to his left and ahead. */
const WAYS = [[0, 1], [1, 0], [-1, 0], [D, D], [-D, D], [D, -D], [0, -1]] as const;
const GAITS = ['walk', 'run', 'sprint'].map((g) => playerClip(`cane.${g}`)!);

function walk(f: Figure, speed: number, phase: number, x: number, z: number, ground?: Ground) {
  pose(f, { ...STILL, speed, stride: phase * 2 * Math.PI, time: phase / cadence(speed), travelX: x, travelZ: z, ground });
}

/** The share of a stride a boot is down at that speed. */
function stance(speed: number): number {
  const w = blendAt(speed);
  return GAITS[0].stance * (1 - w.run) * (1 - w.sprint) + GAITS[1].stance * w.run * (1 - w.sprint) + GAITS[2].stance * w.sprint;
}

describe('directional footwork', () => {
  it('a boot that is down stays where it is, whatever his pace and whichever way he goes', () => {
    const f = buildFigure('player');
    for (const speed of [1.4, 2.2, 3, 4.2, 5.2, 6.4]) {
      for (const [x, z] of WAYS) {
        for (const [k, boot] of [f.footR, f.footL].entries()) {
          const track = new THREE.Box3();
          for (let i = 0; i <= 16; i++) {
            const phase = (0.12 + 0.05 * i) * stance(speed) + 0.5 * k; // from when the sole is laid until the ball is all that is left
            walk(f, speed, phase, x, z);
            const gone = (speed * phase) / cadence(speed);
            track.expandByPoint(boot.localToWorld(BALL.clone()).add(new THREE.Vector3(x * gone, 0, z * gone)));
          }
          const s = track.getSize(new THREE.Vector3());
          const what = [speed, x.toFixed(1), z.toFixed(1), k ? 'left' : 'right'].join(' ');
          expect(Math.hypot(s.x, s.z), `${what}: slides`).toBeLessThan(0.012);
          expect(track.min.y, `${what}: sinks`).toBeGreaterThan(0);
          expect(track.max.y, `${what}: floats`).toBeLessThan(BOOT.ground + 0.025);
        }
      }
    }
  });

  it('comes down on the heel going ahead, on the ball in retreat, and leaves the other way', () => {
    const f = buildFigure('player');
    const tilt = (): number => f.footR.localToWorld(BALL.clone()).y - f.footR.localToWorld(HEEL.clone()).y; // over nought: the toe is the higher
    for (const speed of [1.4, 2.2, 4.2]) {
      const [down, up] = [0, stance(speed) * 0.98];
      const at = (phase: number, z: number): number => (walk(f, speed, phase, 0, z), tilt());
      expect(at(down, 1), `${speed}: ahead, down`).toBeGreaterThan(0.01);
      expect(at(up, 1), `${speed}: ahead, up`).toBeLessThan(-0.08);
      expect(at(down, -1), `${speed}: back, down`).toBeLessThan(-0.08);
      expect(at(up, -1), `${speed}: back, up`).toBeGreaterThan(0.01);
    }
  });

  it('sets the whole sole across a grade', () => {
    const f = buildFigure('player');
    const ground: Ground = (x, z) => 0.2 * x + 0.12 * z;
    for (const [x, z] of [[1, 0], [0, 1], [-1, 0]] as const) {
      for (const [k, boot] of [f.footR, f.footL].entries()) {
        walk(f, 2.2, 0.2 + 0.5 * k, x, z, ground);
        for (const side of [-0.045, 0.045]) {
          for (const corner of [HEEL, BALL]) {
            const p = boot.localToWorld(corner.clone().setX(side));
            expect(p.y - ground(p.x, p.z), `${x} ${z} ${k}`).toBeGreaterThan(-0.005);
            expect(p.y - ground(p.x, p.z), `${x} ${z} ${k}`).toBeLessThan(0.03);
          }
        }
      }
    }
  });

  it('takes a hill without his hips rising and falling with it, up or down, and leans to it', () => {
    const f = buildFigure('player');
    const lean = (): number => new THREE.Vector3(0, 1, 0).applyQuaternion(f.chest!.getWorldQuaternion(new THREE.Quaternion())).z;
    for (const speed of [2.2, 4.2]) {
      const leans: number[] = [];
      for (const grade of [-0.25, 0, 0.25]) {
        const heights: number[] = [];
        let sum = 0;
        for (let i = 0; i < 40; i++) {
          walk(f, speed, i / 40, 0, 1, (_x, z) => grade * z);
          f.root.updateMatrixWorld(true);
          heights.push(f.body.position.y);
          sum += lean() / 40;
        }
        leans.push(sum);
        expect(Math.max(...heights) - Math.min(...heights), `${speed} m/s, a grade of ${grade}`).toBeLessThan(0.085); // (it was a quarter of a metre: the hips went down with every boot that stood lower)
      }
      expect(leans[2]).toBeGreaterThan(leans[1] + 0.05);
      expect(leans[0]).toBeLessThan(leans[1] - 0.03);
    }
  });

  it('keeps his ankles clear of one another and never snaps a knee, going any way and turning through all of them', () => {
    const f = buildFigure('player');
    const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
    const previous = [new THREE.Quaternion(), new THREE.Quaternion()];
    for (const speed of [1.4, 2.2, 4.2]) {
      let [apart, change] = [Infinity, 0];
      for (let i = 0; i <= 120; i++) {
        const yaw = (i * Math.PI) / 60;
        walk(f, speed, (i * cadence(speed)) / 60, Math.sin(yaw), Math.cos(yaw));
        apart = Math.min(apart, f.footL.getWorldPosition(a).distanceTo(f.footR.getWorldPosition(b)));
        for (const [k, knee] of [f.kneeR, f.kneeL].entries()) {
          if (i > 0) change = Math.max(change, knee.quaternion.angleTo(previous[k]));
          previous[k].copy(knee.quaternion);
        }
      }
      expect(apart, `${speed} m/s`).toBeGreaterThan(0.13);
      expect(change, `${speed} m/s`).toBeLessThan(0.5); // radians in a sixtieth of a second, a whole turn about taken in two
    }
  });

  it('has a boot always down at a walk, and leaves the ground between them at a run and more at a sprint', () => {
    const f = buildFigure('player');
    const air = (speed: number): number => {
      let n = 0;
      for (let i = 0; i < 60; i++) {
        walk(f, speed, i / 60, 0, 1);
        n += Math.min(...[f.footR, f.footL].flatMap((boot) => [BALL, HEEL].map((p) => boot.localToWorld(p.clone()).y))) > BOOT.ground + 0.012 ? 1 : 0;
      }
      return n / 60;
    };
    expect(air(1.4)).toBe(0);
    expect(air(2.2)).toBe(0);
    expect(air(4.2)).toBeGreaterThan(0.25);
    expect(air(6.4)).toBeGreaterThan(air(4.2));
  });
});
