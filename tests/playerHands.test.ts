import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PLAYER_GRIP_ALONG } from '../src/data/player/playerIndex';
import { SIM } from '../src/data/tuning';
import { armedMoves } from '../src/data/weapons';
import { bonesNow } from '../src/render/figureBones';
import { MOST_TURN } from '../src/render/figureJoints';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { playerClip } from '../src/render/playerClips';
import { createPoseBlend, POSE_BLEND } from '../src/render/poseBlend';
import { pose } from '../src/render/poses';
import { STILL } from './figureSkinPoses';

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

const moves = armedMoves('cane');
const bone = (f: Figure, name: string) => f.skin!.bones[f.skin!.names.indexOf(name)];
function action(f: Figure, move: string, frame: number) {
  pose(f, { ...STILL, move, def: moves[move], frame });
  f.skin!.grip!();
}

describe('investigator gloves', () => {
  it('aligns the knuckles with the weapon and tightens the grip for contact', () => {
    const f = buildFigure('player');
    const axis = new THREE.Vector3(...PLAYER_GRIP_ALONG).normalize();
    const local = (name: string) => f.handR.worldToLocal(bone(f, name).getWorldPosition(new THREE.Vector3()));
    const contact = moves.heavy1.hit!.window[0];
    const angles = [0, contact, moves.heavy1.frames - 1].map((frame) => {
      action(f, 'heavy1', frame);
      const knuckles = local('indexR0').sub(local('littleR0')).normalize();
      expect(knuckles.dot(axis)).toBeGreaterThan(0.995);
      return bone(f, 'ringR1').quaternion.angleTo(new THREE.Quaternion());
    });
    expect(angles[1]).toBeGreaterThan(angles[0] + 0.03);
    expect(angles[2]).toBeCloseTo(angles[0], 5);
  });

  it('draws the index finger to the trigger guard at the shot', () => {
    const f = buildFigure('player');
    const skin = f.skin!;
    const g = skin.mesh.geometry;
    const attr = (name: string, v: number) => {
      const a = g.attributes[name];
      return [a.getX(v), a.getY(v), a.getZ(v), a.getW(v)];
    };
    const frame = moves.shoot.shot!.frame;
    action(f, 'shoot', frame);
    const pressed = bone(f, 'indexL0').quaternion.clone();
    const bones = bonesNow(skin);
    const guard = f.handL.localToWorld(new THREE.Vector3(0, -0.1, 0.075));
    let closest = Infinity;
    for (let i = 0; i < skin.own.length; i++) {
      if (skin.names[skin.own[i]] !== 'indexL2') continue;
      const pos = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i);
      const { at } = skinPoint(bones, attr('aSkinIndex', i), attr('aSkinWeight', i), pos.toArray());
      closest = Math.min(closest, pos.fromArray(at).distanceTo(guard));
    }
    expect(closest).toBeLessThan(0.015);
    action(f, 'shoot', frame + 8);
    expect(pressed.angleTo(bone(f, 'indexL0').quaternion)).toBeGreaterThan(0.12);
  });

  it.each(['throw', 'scatter', 'kindle'])('opens through the %s release without flipping the glove web', (move) => {
    const f = buildFigure('player');
    const cue = playerClip(move)!.marks.props;
    const index = bone(f, 'indexL2'), thumb = bone(f, 'thumbL1');
    const a = new THREE.Quaternion(), b = new THREE.Quaternion();
    let worst = 0, last = Infinity;
    for (let frame = 0; frame < moves[move].frames; frame += 0.5) {
      action(f, move, frame);
      worst = Math.max(worst, index.getWorldQuaternion(a).angleTo(thumb.getWorldQuaternion(b)));
      if (Math.abs(frame - cue) > 2) continue;
      expect(Math.abs(index.rotation.y)).toBeLessThan(last);
      last = Math.abs(index.rotation.y);
    }
    expect(worst).toBeLessThan(MOST_TURN);
    expect(Math.abs(index.rotation.y)).toBeGreaterThan(last + 0.08);
  });

  it('turns the sleeve continuously as the helm winds through a half-turn', () => {
    const f = buildFigure('player');
    const sleeve = bone(f, 'forearmRollR');
    const last = new THREE.Quaternion();
    let worst = 0;
    for (let frame = 0; frame < moves.helm.frames; frame++) {
      action(f, 'helm', frame);
      worst = Math.max(worst, last.angleTo(sleeve.quaternion));
      last.copy(sleeve.quaternion);
    }
    expect(worst).toBeLessThan(0.16);
  });

  it.each([30, 60, 144])('unwinds the cuff when a ram interrupts the helm at %i Hz', (hz) => {
    const f = buildFigure('player');
    const sleeve = bone(f, 'forearmRollR');
    const last = new THREE.Quaternion();
    const def = moves.helm;
    const end = Math.ceil(POSE_BLEND.seconds * hz) + 1;
    // The ram can interrupt on either side of the wrist's half-turn.
    // The raised rapier also tests unwinding into a large positive twist.
    const exits = [[32, 'cane', false], [80, 'cane', false], [190, 'cane', false], [496, 'rapier', true]] as const;
    for (const [exit, weapon, guard] of exits) {
      const target = { ...STILL, weapon, guard };
      const blend = createPoseBlend(f);
      for (let i = -1; i <= end; i++) {
        const time = exit / SIM.hz + i / hz;
        const p = i <= 0 ? { ...STILL, move: 'helm', weapon, def, frame: time * SIM.hz, time } : { ...target, time };
        // The hull can coast for a few frames after the ram.
        blend.watch(p.move, p.guard, time, p.frame, weapon, p.def, i / hz > 0.045);
        pose(f, p);
        blend.apply(time);
        f.skin!.grip!();
        if (i > 0) {
          expect(last.angleTo(sleeve.quaternion) * hz, 'exit ' + exit + ', step ' + i).toBeLessThan(36);
          // The cuff and wrist share a seam. They must unwind on the same side.
          expect(sleeve.quaternion.angleTo(f.handR.quaternion)).toBeLessThan(MOST_TURN);
        }
        last.copy(sleeve.quaternion);
      }
      pose(f, { ...target, time: exit / SIM.hz + end / hz });
      f.skin!.grip!();
      expect(last.angleTo(sleeve.quaternion)).toBeLessThan(1e-6);
    }
  });

  it('relaxes the free hand with the stride independently for each player, even on redraw', () => {
    const f = buildFigure('player'), companion = buildFigure('companion');
    const sample = (stride: number) => {
      pose(f, { ...STILL, stride, speed: 5 });
      action(companion, 'roll', 11);
      f.skin!.grip!();
      return bone(f, 'middleL1').rotation.y;
    };
    const forward = sample(1.9);
    expect(Math.abs(forward - sample(1.9 + Math.PI))).toBeGreaterThan(0.1);
    expect(sample(1.9)).toBe(forward);
    expect(bone(companion, 'middleL1').rotation.y).toBeLessThan(forward);
  });
});
