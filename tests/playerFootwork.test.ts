import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildFigure, type Figure } from '../src/render/figures';
import { cadence, type Ground } from '../src/render/gait';
import { pose } from '../src/render/poses';
import { STILL } from './figureSkinPoses';

function walk(f: Figure, speed: number, phase: number, x: number, z: number, ground?: Ground) {
  pose(f, { ...STILL, speed, stride: phase * 2 * Math.PI, time: phase / cadence(speed), travelX: x, travelZ: z, ground });
}

describe('directional footwork', () => {
  it('plants both boots at ground speed when shuffling either way or diagonally', () => {
    const f = buildFigure('player');
    const diagonal = Math.SQRT1_2;
    for (const speed of [1.4, 2.2, 4.2]) {
      for (const side of [-1, 1]) {
        for (const [x, z] of [[side, 0], [side * diagonal, diagonal], [side * diagonal, -diagonal]]) {
          for (const boot of [f.footR, f.footL]) {
            const track = new THREE.Box3();
            for (let i = 7; i <= 16; i++) {
              const phase = i / 100 + (boot === f.footR ? 0 : 0.5);
              walk(f, speed, phase, x, z);
              const at = boot.localToWorld(new THREE.Vector3(0, -f.ankle, 0.195));
              const travel = speed * phase / cadence(speed);
              track.expandByPoint(at.add(new THREE.Vector3(x * travel, 0, z * travel)));
            }
            expect(track.getSize(new THREE.Vector3()).length(), [speed, x, z].join(',')).toBeLessThan(0.01);
            expect(track.min.y).toBeGreaterThan(0.015);
            expect(track.max.y).toBeLessThan(0.035);
          }
        }
      }
    }
  });

  it('takes weight on the forefoot in retreat and releases from the heel', () => {
    const f = buildFigure('player');
    const sole = (z: number) => f.footR.localToWorld(new THREE.Vector3(0, -f.ankle, z));
    for (const [speed, end] of [[2.2, 0.36], [4.2, 0.245]]) {
      walk(f, speed, 0, 0, -1);
      expect(sole(-0.06).y - sole(0.195).y).toBeGreaterThan(0.04);
      walk(f, speed, end, 0, -1);
      expect(sole(0.195).y - sole(-0.06).y).toBeGreaterThan(0.015);
      expect(sole(-0.06).y).toBeCloseTo(0.02, 2);
    }
  });

  it('sets the whole sole across a grade, keeping the hips steady as support changes', () => {
    const f = buildFigure('player');
    const ground: Ground = (x, z) => 0.2 * x + 0.12 * z;
    const heights: number[] = [];
    for (let i = 0; i < 100; i++) {
      walk(f, 2.2, i / 100, 1, 0, ground);
      heights.push(f.body.position.y);
      if (i % 50 !== 10) continue;
      const boot = i < 50 ? f.footR : f.footL;
      for (const x of [-0.05, 0.05]) {
        for (const z of [-0.06, 0.195]) {
          const p = boot.localToWorld(new THREE.Vector3(x, -f.ankle, z));
          expect(p.y - ground(p.x, p.z)).toBeCloseTo(0.02, 2);
        }
      }
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.04);
  });

  it('recovers without crossing the ankles or snapping the knees through a turn', () => {
    const f = buildFigure('player');
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    const previous = [new THREE.Quaternion(), new THREE.Quaternion()];
    let gap = Infinity, change = 0;
    for (const speed of [2.2, 4.2]) {
      for (let i = 0; i <= 120; i++) {
        const yaw = i * Math.PI / 60;
        walk(f, speed, i * cadence(speed) / 60, Math.sin(yaw), Math.cos(yaw));
        gap = Math.min(gap, f.footL.getWorldPosition(a).x - f.footR.getWorldPosition(b).x);
        for (const [k, knee] of [f.kneeR, f.kneeL].entries()) {
          if (i > 0) change = Math.max(change, knee.quaternion.angleTo(previous[k]));
          previous[k].copy(knee.quaternion);
        }
      }
    }
    expect(gap).toBeGreaterThan(0.13);
    expect(change).toBeLessThan(0.35);
  });
});
