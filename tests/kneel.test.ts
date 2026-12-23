import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_HOLD } from '../src/data/player/playerIndex';
import { WEAPON_IDS } from '../src/data/weapons';
import { buildFigure, type Figure } from '../src/render/figures';
import { BEARING } from '../src/render/playerBearing';
import { pose, type PoseInput } from '../src/render/poses';

/** Every joint's rotation and the body's height, as posed. */
function joints(f: Figure): number[] {
  const out: number[] = [f.body.position.y];
  f.root.traverse((o) => void (o !== f.root && out.push(o.rotation.x, o.rotation.y, o.rotation.z)));
  return out;
}

const resting = (kneel: number): PoseInput => ({ move: null, def: undefined, frame: 0, speed: 0, stride: 1.1, guard: false, flinch: 0, rollYaw: 0, time: 3, kneel });
const walking = (kneel: number): PoseInput => ({ move: null, def: undefined, frame: 0, speed: 1.6, stride: 1.1, guard: false, flinch: 0, rollYaw: 0, time: 3, kneel });

describe('kneeling at an Elder Sign (round 15) leaves the walk alone once it is over (round 20: the legs and arms stayed set)', () => {
  it('a kneel eased almost to nothing changes the stride by almost nothing', () => {
    const f = buildFigure('player');
    pose(f, walking(0));
    const striding = joints(f);
    for (const k of [1e-6, 0.001, 0.01]) {
      pose(f, walking(k));
      const eased = joints(f);
      const worst = Math.max(...eased.map((v, i) => Math.abs(v - striding[i])));
      expect(worst, `kneel ${k}`).toBeLessThan(0.05 * Math.max(k * 40, 0.05));
    }
  });

  it('a whole kneel is the same whatever the stride was, one knee to the ground, and the legs swing again when it is gone', () => {
    const f = buildFigure('player');
    const down = (stride: number): number[] => (pose(f, { ...resting(1), stride }), joints(f));
    const at = down(1.1);
    down(4.2).forEach((v, i) => expect(v).toBeCloseTo(at[i], 9)); // not the walk's
    f.root.updateMatrixWorld(true);
    const [kneeR, kneeL] = [f.kneeR, f.kneeL].map((k) => k.getWorldPosition(new THREE.Vector3()));
    expect(kneeR.y).toBeLessThan(0.14); // the right knee on the ground (its joint a shin's breadth over it)...
    expect(kneeR.y).toBeGreaterThan(0.03);
    expect(kneeL.y).toBeGreaterThan(0.38); // ...and the other up before him
    expect(kneeL.z - kneeR.z).toBeGreaterThan(0.3);
    const swing = (k: number): number => {
      const angles = [0, 1, 2, 3, 4, 5].map((i) => (pose(f, { ...walking(k), stride: i }), f.legR.rotation.x));
      return Math.max(...angles) - Math.min(...angles);
    };
    expect(swing(0)).toBeGreaterThan(0.3);
    expect(swing(1e-4)).toBeGreaterThan(swing(0) * 0.9); // a hair of kneel left: the swing is still there
  });
});

describe('getting up from the knee (round 22: a slow rise stages its parts)', () => {
  it('lifts the head first, holds the hands where they rest to half way, and stands the body last', () => {
    for (const weapon of WEAPON_IDS) {
      const [x, y, z] = weapon === 'razor' || weapon === 'rapier' ? [0, 0, 0] : PLAYER_HOLD.centre; // (the middle of what a hand is closed on: a wrist turns about it as he goes down)
      const f = buildFigure('player');
      const at = (k: number) => {
        pose(f, { ...resting(k), weapon });
        f.root.updateMatrixWorld(true);
        return { bow: 1 - new THREE.Vector3(0, 1, 0).applyQuaternion(f.head.getWorldQuaternion(new THREE.Quaternion())).y, y: f.body.position.y, hands: [f.handR.localToWorld(new THREE.Vector3(x, y, z)), f.handL.localToWorld(new THREE.Vector3(-x, y, z))] };
      };
      const [stood, down, half] = [at(0), at(1), at(0.6)];
      expect((half.bow - stood.bow) / (down.bow - stood.bow), `${weapon}: the head`).toBeLessThan(0.45); // well on its way up...
      expect((stood.y - half.y) / (stood.y - down.y), `${weapon}: the body`).toBeGreaterThan(0.75); // ...while the body has hardly begun
      half.hands.forEach((h, i) => expect(h.distanceTo(down.hands[i]), `${weapon}: a hand, ${i ? 'left' : 'right'}`).toBeLessThan(0.02)); // and the hands still rest where they were
      const late = at(0.1);
      expect(late.hands[1].distanceTo(down.hands[1]), `${weapon}: gone from it by the end`).toBeGreaterThan(0.15);
    }
  });

  it('moves every part smoothly through the rise, none of them jumping between one frame and the next', () => {
    const f = buildFigure('player');
    const turns = (): THREE.Quaternion[] => { const out: THREE.Quaternion[] = []; f.root.traverse((o) => void (o !== f.root && o !== f.lantern && out.push(o.quaternion.clone()))); return out; }; // (turned, not as Euler angles: a joint bent past a right angle reads as a folded Euler that changes fast for a small turn; the lantern swings of itself)
    const step = 1 / 60 / BEARING.kneel.up; // what one frame of it takes
    for (const weapon of WEAPON_IDS) {
      let last: { turned: THREE.Quaternion[]; y: number } | undefined;
      for (let k = 1; k >= 0; k -= step) {
        pose(f, { ...resting(k), weapon });
        const now = { turned: turns(), y: f.body.position.y };
        if (last) expect(Math.max(Math.abs(now.y - last.y), ...now.turned.map((q, i) => q.angleTo(last!.turned[i]))), `${weapon} at ${k.toFixed(2)}`).toBeLessThan(0.3);
        last = now;
      }
    }
  });
});
