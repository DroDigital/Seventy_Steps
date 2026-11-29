import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GAIT_LIFE } from '../src/data/gaitTuning';
import { buildFigure } from '../src/render/figures';
import { applyGaitLife, leanOf, newGaitLife, stepGaitLife, strideLife, type GaitLife } from '../src/render/gaitLife';
import { pose } from '../src/render/poses';
import { cadence, startPhase } from '../src/render/stridePhase';

const DT = 1 / 60;
/** `seconds` of a body going at `speed` along `heading`, facing `yaw` (a function of the seconds gone, or fixed). The most it leaned ahead, back and to each side on the way. */
function go(s: GaitLife, seconds: number, speed: number, heading = 0, yaw: number | ((t: number) => number) = heading, carried = true) {
  const most = { ahead: 0, back: 0, right: 0, left: 0, twist: 0 };
  for (let t = 0; t < seconds - 1e-9; t += DT) {
    const y = typeof yaw === 'number' ? yaw : yaw(t);
    stepGaitLife(s, DT, Math.sin(heading) * speed, Math.cos(heading) * speed, y, carried);
    const l = leanOf(s, y);
    most.ahead = Math.max(most.ahead, l.ahead);
    most.back = Math.min(most.back, l.ahead);
    most.right = Math.max(most.right, l.right);
    most.left = Math.min(most.left, l.right);
    most.twist = Math.abs(s.twist) > Math.abs(most.twist) ? s.twist : most.twist;
  }
  return most;
}

describe("the investigator's weight as he goes (2026-11-28)", () => {
  it('a start leans him into it and a stop back from it, each once, and he comes to rest', () => {
    const s = newGaitLife();
    go(s, 0.5, 0);
    const start = go(s, 1.2, 4.2);
    expect(start.ahead).toBeGreaterThan(0.06);
    expect(start.ahead).toBeLessThan(0.14);
    expect(start.back).toBeGreaterThan(-0.03); // (it settles: no rocking back and forth)
    expect(Math.abs(leanOf(s, 0).ahead)).toBeLessThan(0.01);
    const stop = go(s, 1.2, 0);
    expect(stop.back).toBeLessThan(-0.06);
    expect(stop.ahead).toBeLessThan(0.03);
    expect(Math.abs(leanOf(s, 0).ahead)).toBeLessThan(0.01);
  });

  it('a sprint taken up leans him less than a start, and nothing leans him past the most', () => {
    const s = newGaitLife();
    go(s, 1, 4.2);
    const faster = go(s, 1, 6.4);
    expect(faster.ahead).toBeGreaterThan(0.02);
    expect(faster.ahead).toBeLessThan(0.08);
    const wild = newGaitLife();
    let worst = 0;
    for (let i = 0; i < 40; i++) worst = Math.max(worst, ...Object.values(go(wild, 0.1, 6.4, i % 2 ? Math.PI : 0)).slice(0, 4).map(Math.abs)); // back and forth at a sprint
    expect(worst).toBeLessThanOrEqual(GAIT_LIFE.lean.most);
  });

  it('a turn to his left banks him left and leaves his shoulders behind his feet, which then come round', () => {
    const s = newGaitLife();
    go(s, 1, 4.2, 0);
    const left = Math.PI / 2; // (yaw grows to his left: his right is (−cos, sin))
    const turn = go(s, 0.3, 4.2, left, (t) => Math.min(left, 12 * (t + DT)));
    expect(turn.left).toBeLessThan(-0.03); // toward the inside of the turn
    expect(turn.right).toBeLessThan(0.02);
    expect(turn.twist).toBeLessThan(-0.2); // the shoulders still face where he came from
    expect(Math.abs(turn.twist)).toBeLessThanOrEqual(GAIT_LIFE.twist.most);
    go(s, 1.2, 4.2, left);
    expect(Math.abs(s.twist)).toBeLessThan(0.01);
    expect(Math.abs(leanOf(s, left).right)).toBeLessThan(0.01);
  });

  it('a strafe begun leans him aside, the way he goes', () => {
    const s = newGaitLife();
    go(s, 0.5, 0, 0, 0);
    const right = go(s, 0.4, 2.2, -Math.PI / 2, 0); // going toward −x, his right, facing +z
    expect(right.right).toBeGreaterThan(0.02);
    expect(Math.abs(right.ahead) + Math.abs(right.back)).toBeLessThan(0.01);
  });

  it("nothing of a move is taken up, it is all let go as one begins, and a body set down elsewhere was not sped up", () => {
    const s = newGaitLife();
    go(s, 1, 4.2);
    expect(s.weight).toBeGreaterThan(0.99);
    const roll = go(s, 0.8, 9, 0, (t) => 8 * t, false);
    expect(s.weight).toBe(0);
    expect(roll.ahead).toBeLessThan(0.02);
    expect(Math.abs(s.twist)).toBeLessThan(0.02);
    const far = newGaitLife();
    go(far, 0.5, 0);
    expect(go(far, 0.2, 400).ahead).toBe(0); // (a journey: a sign travelled to)
    expect(go(far, 0.5, 0).back).toBe(0);
  });

  it('laid on his figure, his boots stay where the stride put them, his head stays nearer level than his chest, and at no weight nothing is touched', () => {
    const f = buildFigure('player');
    const input = { move: null, def: undefined, frame: 0, speed: 4.2, stride: 1.1, guard: false, flinch: 0, rollYaw: 0, time: 2, weapon: 'cane' };
    const at = (o: THREE.Object3D): THREE.Vector3 => (f.root.updateMatrixWorld(true), o.getWorldPosition(new THREE.Vector3()));
    const up = (o: THREE.Object3D): THREE.Vector3 => (f.root.updateMatrixWorld(true), new THREE.Vector3(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())));
    pose(f, input);
    const before = { footR: at(f.footR), footL: at(f.footL), torso: up(f.torso), head: up(f.head), quat: f.torso.quaternion.clone() };
    const s = newGaitLife();
    applyGaitLife(f, s, 0, 4.2, 1.1, 2); // (weight 0: a figure not yet carried)
    expect(f.torso.quaternion.angleTo(before.quat)).toBeLessThan(1e-6);
    go(s, 0.5, 0);
    go(s, 0.3, 4.2); // leaning into a start
    expect(leanOf(s, 0).ahead).toBeGreaterThan(0.05);
    pose(f, input);
    applyGaitLife(f, s, 0, 4.2, 1.1, 2);
    expect(at(f.footR).distanceTo(before.footR)).toBeLessThan(0.012);
    expect(at(f.footL).distanceTo(before.footL)).toBeLessThan(0.012);
    const [chest, head] = [up(f.torso).angleTo(before.torso), up(f.head).angleTo(before.head)];
    expect(chest).toBeGreaterThan(0.04);
    expect(head).toBeLessThan(chest * 0.7);
  });

  it('no stride is the last one again: the shoulders rock and the chest gives at each heel, a little differently every time, and not at a stand', () => {
    const hz = cadence(4.2);
    const peaks: number[] = [];
    for (let stride = 0; stride < 12; stride++) {
      let most = 0;
      for (let i = 0; i < 40; i++) {
        const u = stride + i / 40;
        most = Math.max(most, Math.abs(strideLife(4.2, 2 * Math.PI * u, u / hz).roll));
      }
      peaks.push(most);
    }
    expect(Math.max(...peaks)).toBeLessThan(GAIT_LIFE.stride.roll[1] * (1 + GAIT_LIFE.stride.vary) + 1e-9);
    expect(Math.min(...peaks)).toBeGreaterThan(GAIT_LIFE.stride.roll[1] * (1 - GAIT_LIFE.stride.vary) * 0.9);
    expect(Math.max(...peaks) / Math.min(...peaks)).toBeGreaterThan(1.15);
    expect(strideLife(4.2, 0.9 / 2, 0).nod).toBeGreaterThan(0); // the chest gives just after the heel comes down
    expect(strideLife(4.2, 0.9 / 2 + Math.PI / 2, 0).nod).toBeLessThan(0);
    expect(strideLife(0, 1, 3)).toMatchObject({ roll: 0, nod: 0, stride: 0 });
    expect(Math.abs(strideLife(1.5, 1, 3).roll)).toBeLessThan(Math.abs(strideLife(4.2, 1, 3).roll) + 1e-9); // a walk rocks less than a run
    expect(startPhase(false)).toBeGreaterThan(0);
  });
});
