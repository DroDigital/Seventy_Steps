import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_WEAPON_ENDS } from '../src/data/player/playerIndex';
import { WEAPON_IDS } from '../src/data/weapons';
import { buildFigure, type Figure } from '../src/render/figures';
import type { Ground } from '../src/render/gait';
import { newSwing, swingLantern } from '../src/render/lanternSwing';
import type { PlayerInput } from '../src/render/playerPose';
import { pose } from '../src/render/poses';
import { cadence } from '../src/render/stridePhase';
import { STILL } from './figureSkinPoses';
import { playedMoves } from './heldPoses';

/** The lowest of a weapon's far corners over the ground beneath it, as the figure holds it. */
function clearance(f: Figure, weapon: string, ground?: Ground): number {
  f.root.updateMatrixWorld(true);
  return Math.min(...PLAYER_WEAPON_ENDS[weapon].map((p) => {
    const at = f.hold!.localToWorld(new THREE.Vector3(...p));
    return at.y - (ground?.(at.x, at.z) ?? 0);
  }));
}
const walk = (f: Figure, weapon: string, speed: number, cycle: number, more: Partial<PlayerInput> = {}) =>
  pose(f, { ...STILL, weapon, speed, stride: cycle * 2 * Math.PI, time: cycle / cadence(speed), travelX: 0, travelZ: 1, ...more });
const slope = (rise: number): Ground => (_x, z) => rise * z;

/** The lowest point of a thing, in the world: every one of its points, or some 400 of them. */
const drawn = new Map<THREE.Object3D, THREE.Vector3[]>();
function lowest(o: THREE.Object3D): number {
  let y = Infinity;
  o.traverse((m) => {
    const g = (m as THREE.Mesh).geometry;
    if (!g) return;
    let points = drawn.get(m);
    if (!points) {
      const p = g.getAttribute('position'), step = Math.max(1, Math.floor(p.count / 400));
      points = [];
      for (let i = 0; i < p.count; i += step) points.push(new THREE.Vector3().fromBufferAttribute(p, i));
      drawn.set(m, points);
    }
    const e = m.matrixWorld.elements;
    for (const p of points) y = Math.min(y, e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]);
  });
  return y;
}

describe('what he holds and the ground (render/weaponGround.ts)', () => {
  it('lays all he has in his hands, and the lantern at his belt, on the ground and not in it, as he rolls, kneels and falls dead', () => {
    const f = buildFigure('player');
    for (const weapon of WEAPON_IDS) {
      for (const { name: played, move, def, frames, at } of playedMoves(weapon)) {
        const swing = newSwing();
        for (let frame = 0; frame < frames; frame++) {
          const time = 1 + frame / 60;
          pose(f, { ...STILL, weapon, move, def, frame, time, fight: 1, draw: 1, ...at(frame) });
          swingLantern(f, swing, time, false, 0);
          f.root.updateMatrixWorld(true);
          const has: [string, THREE.Object3D | null | undefined][] = [['lantern', f.lantern], ['weapon', f.held?.bare ? null : f.arms?.[weapon === 'cane' && f.held?.drawn ? 'cane_drawn' : weapon]], ...Object.entries(f.props ?? {}).filter(([name]) => f.held?.props.includes(name))];
          for (const [name, thing] of has) if (thing) expect(lowest(thing), `${weapon} ${played} @${frame}: ${name}`).toBeGreaterThan(-0.02);
        }
      }
    }
  });

  it('puts no end of a weapon into the floor, whatever he does with it', () => {
    const f = buildFigure('player');
    for (const weapon of WEAPON_IDS) {
      for (const { name: played, move, def, frames, at } of playedMoves(weapon)) {
        for (const fight of [0, 1]) {
          for (let frame = 0; frame < frames; frame++) {
            pose(f, { ...STILL, weapon, move, def, frame, fight, draw: fight, ...at(frame) });
            if (f.held?.bare) continue; // (his hands are full of something else)
            expect(clearance(f, weapon), `${weapon} ${played} @${frame}, fight ${fight}`).toBeGreaterThan(-0.004);
          }
        }
      }
      for (const speed of [0, 0.7, 1.4, 2.2, 3, 4.2, 6.4]) {
        for (const fight of [0, 1]) {
          for (let i = 0; i < 16; i++) {
            walk(f, weapon, speed, i / 16, { fight, guard: false });
            expect(clearance(f, weapon), `${weapon} at ${speed} m/s, fight ${fight}, ${i}/16`).toBeGreaterThan(-0.004);
          }
        }
      }
      for (const kneel of [0.2, 0.5, 0.8, 1]) {
        pose(f, { ...STILL, weapon, kneel, time: 1 });
        expect(clearance(f, weapon), `${weapon} kneeling ${kneel}`).toBeGreaterThan(-0.004);
      }
    }
  });

  it('stands the stick he leans on where the land is, up a slope or down one, and no higher', () => {
    const f = buildFigure('player');
    pose(f, { ...STILL, weapon: 'cane', time: 1 });
    expect(clearance(f, 'cane')).toBeLessThan(0.02);
    for (const rise of [-0.3, -0.15, 0.15, 0.3]) {
      const ground = slope(rise);
      pose(f, { ...STILL, weapon: 'cane', time: 1, ground });
      const c = clearance(f, 'cane', ground);
      expect(c, `rise ${rise}`).toBeGreaterThan(-0.004);
      expect(c, `rise ${rise}`).toBeLessThan(0.03);
    }
  });

  it('keeps an end that only trails out of a rising slope, and leaves the arm alone where nothing is in its way', () => {
    const f = buildFigure('player');
    for (const weapon of WEAPON_IDS) {
      for (const speed of [1.4, 4.2, 6.4]) {
        for (let i = 0; i < 8; i++) {
          for (const rise of [-0.25, 0.25]) {
            walk(f, weapon, speed, i / 8, { ground: slope(rise) });
            expect(clearance(f, weapon, slope(rise)), `${weapon} at ${speed}, rise ${rise}, ${i}/8`).toBeGreaterThan(-0.004);
          }
        }
      }
    }
    walk(f, 'axe', 4.2, 0.3); // the axe rides on his shoulder: no land comes near it
    const [arm, hand] = [f.armR.quaternion.clone(), f.handR.quaternion.clone()];
    walk(f, 'axe', 4.2, 0.3, { ground: () => 0 });
    expect(f.armR.quaternion.angleTo(arm)).toBeLessThan(1e-6);
    expect(f.handR.quaternion.angleTo(hand)).toBeLessThan(1e-6);
  });
});
