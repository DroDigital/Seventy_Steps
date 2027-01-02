import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { buildFigure } from '../src/render/figures';
import { clipOf } from '../src/render/playerClips';
import { pose, type PoseInput } from '../src/render/poses';
import { cadence } from '../src/render/stridePhase';
import { armRange } from './armRange';
import { STILL } from './figureSkinPoses';
import { playedMoves } from './heldPoses';

/** A blow's quickest frames may ask a hair more of a joint than it gives; nothing he stands, walks or kneels in may. */
const SWUNG = 1.17;
const HELD = 1.02;
const FLAT = 1.6; // ...and an empty palm pressed to the ground with his weight on it goes further back than he could take it

const f = buildFigure('player');
/** Both arms of a run of poses: the worst of each measure, and how many poses had an arm past what it does. */
function worst(n: number, at: (i: number) => PoseInput) {
  const out = { bend: 0, twist: 0, roll: 0, clear: Infinity, past: 0 };
  for (let i = 0; i < n; i++) {
    pose(f, at(i));
    f.root.updateMatrixWorld(true);
    let past = false;
    for (const side of ['R', 'L'] as const) {
      const r = armRange(f, side);
      const palm = side === 'L' && r.bend < FLAT && f.handL.matrixWorld.elements[13] < 0.2;
      if (!palm) out.bend = Math.max(out.bend, r.bend);
      out.twist = Math.max(out.twist, r.twist);
      out.roll = Math.max(out.roll, r.roll);
      out.clear = Math.min(out.clear, r.clear);
      past ||= (!palm && r.bend > 1.06) || r.twist > 1.06 || r.roll > 1.06;
    }
    out.past += +past;
  }
  return out;
}
const going = (speed: number, cycle: number) => ({ speed, stride: cycle * 2 * Math.PI, time: speed ? cycle / cadence(speed) : cycle * 3, travelX: 0, travelZ: 1 });

describe('his arms (tools/player/motion/wrist.py, render/armMix.ts)', () => {
  it.each(WEAPON_IDS)('does nothing with the %s that a man’s wrists and shoulders do not, and puts no hand or elbow through himself', (weapon) => {
    for (const { name: played, move, def, frames, at } of playedMoves(weapon)) {
      for (const [fight, draw] of [[0, 0], [1, 0], [1, 1]]) {
        const w = worst(frames, (frame) => ({ ...STILL, weapon, move, def, frame, time: 1 + frame / 60, fight, draw, ...at(frame) }));
        const name = `${weapon} ${played}, fight ${fight}, drawn ${draw}`;
        for (const k of ['bend', 'twist', 'roll'] as const) expect(w[k], `${name}: ${k}`).toBeLessThan(SWUNG);
        expect(w.past, `${name}: frames past it`).toBeLessThanOrEqual(6);
        expect(w.clear, `${name}: clear of his trunk`).toBeGreaterThan(0.85);
      }
    }
  });

  it.each(WEAPON_IDS)('fires the revolver upright with the %s in his other hand, its barrel on the mark and his elbow under it, and loads it before his belt', (weapon) => {
    const [along, sights, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    const moves = armedMoves(weapon);
    /** How far the gun lies over on its side, degrees (tools/player/model_revolver.py: its barrel runs down its own y, its sights stand to its z). */
    const over = (move: 'shoot' | 'reload', frame: number): number => {
      pose(f, { ...STILL, weapon, move, def: moves[move], frame, time: 1 + frame / 60, fight: 1, draw: 1 });
      f.root.updateMatrixWorld(true);
      along.set(0, -1, 0).transformDirection(f.gun!.matrixWorld);
      sights.set(0, 0, 1).transformDirection(f.gun!.matrixWorld);
      return THREE.MathUtils.radToDeg(sights.angleTo(up.set(0, 1, 0).addScaledVector(along, -along.y)));
    };
    const shot = moves.shoot.shot!.frame;
    const lowered = clipOf(weapon, 'shoot')!.marks.props - 5; // from there on he has it on its way to its holster
    expect(lowered - shot, `${weapon}: he keeps it up a moment after the kick`).toBeGreaterThanOrEqual(12);
    for (let frame = shot - 3; frame <= lowered; frame++) {
      expect(over('shoot', frame), `${weapon} @${frame}: over on its side`).toBeLessThan(12);
      expect(at(f.handL).y - at(f.elbowL!).y, `${weapon} @${frame}: his hand over his elbow`).toBeGreaterThan(0.03);
      expect(at(f.armL).y - at(f.elbowL!).y, `${weapon} @${frame}: his elbow no higher than the kick lifts it`).toBeGreaterThan(frame > shot && frame < shot + 7 ? -0.12 : -0.06);
    }
    over('shoot', shot);
    expect(along.z, `${weapon}: on the mark as it fires`).toBeGreaterThan(0.96);
    const { item } = moves.reload;
    for (let frame = 14; frame <= item! - 4; frame++) {
      expect(over('reload', frame), `${weapon} @${frame}: tipped to be loaded, not over`).toBeLessThan(45);
      expect(at(f.armL).y - at(f.elbowL!).y, `${weapon} @${frame}: that elbow by his ribs`).toBeGreaterThan(0.2);
    }
  });

  it.each(WEAPON_IDS)('holds the %s easily as he stands, goes, raises his guard, kneels and comes from any of them to another', (weapon) => {
    const base = { ...STILL, weapon };
    const easy = (name: string, n: number, at: (i: number) => PoseInput) => {
      const w = worst(n, at);
      for (const k of ['bend', 'twist', 'roll'] as const) expect(w[k], `${weapon} ${name}: ${k}`).toBeLessThan(HELD);
      expect(w.clear, `${weapon} ${name}: clear of his trunk`).toBeGreaterThan(0.95);
    };
    for (const speed of [0, 1.4, 4.2, 6.4]) {
      for (const cycle of speed ? [0, 0.25, 0.5, 0.75] : [0]) {
        const go = { ...base, ...going(speed, cycle) };
        const name = `at ${speed} m/s, ${cycle} of a stride`;
        for (const draw of weapon === 'cane' ? [0, 1] : [0]) {
          easy(`${name}, on guard, drawn ${draw}`, 11, (i) => ({ ...go, fight: i / 10, draw }));
          easy(`${name}, guard raised, drawn ${draw}`, 11, (i) => ({ ...go, fight: 1, draw, guard: true, guarding: i / 10 }));
          easy(`${name}, guard lowered, drawn ${draw}`, 11, (i) => ({ ...go, fight: 1, draw, guarding: 1 - i / 10 }));
        }
        easy(`${name}, kneeling`, 31, (i) => ({ ...go, kneel: i / 30 }));
        if (weapon === 'cane') easy(`${name}, sheathing`, 31, (i) => ({ ...go, draw: 1 - i / 30 }));
      }
    }
    for (let cycle = 0; cycle < 1; cycle += 0.125) for (const fight of [0, 1]) easy(`gathering pace, ${cycle} of a stride, fight ${fight}`, 14, (i) => ({ ...base, ...going(i / 2, cycle), fight }));
  });
});
