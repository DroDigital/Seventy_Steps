import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PLAYER_HANDS } from '../src/data/player/playerHands';
import { PLAYER_HOLD, PLAYER_KNOBS } from '../src/data/player/playerIndex';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS, type WeaponId } from '../src/data/weapons';
import { bonesNow } from '../src/render/figureBones';
import { MOST_TURN } from '../src/render/figureJoints';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { clipOf } from '../src/render/playerClips';
import { createPoseBlend, POSE_BLEND } from '../src/render/poseBlend';
import { pose, type PoseInput } from '../src/render/poses';
import { STILL } from './figureSkinPoses';
import { playedMoves } from './heldPoses';

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

const moves = armedMoves('cane');
const FINGERS = ['index', 'middle', 'ring', 'little'];
const IDENTITY = new THREE.Quaternion();
const bone = (f: Figure, name: string) => f.skin!.bones[f.skin!.names.indexOf(name)];
function action(f: Figure, move: string, frame: number, weapon: WeaponId = 'cane', def = armedMoves(weapon)[move], more: Partial<PoseInput> = {}) {
  pose(f, { ...STILL, weapon, move, def, frame, fight: 1, draw: 1, ...more });
  f.skin!.grip!();
}
/** How far a joint of a finger is from the middle of what is in his right hand, wherever along it. */
function offGrip(f: Figure, name: string): number {
  const at = f.hold!.worldToLocal(bone(f, name).getWorldPosition(new THREE.Vector3()));
  return Math.hypot(at.x, at.z - PLAYER_HOLD.seat[2]);
}
/** How far a finger is closed: the turns of its three joints. */
const curl = (f: Figure, side: string, finger = 'middle') => [0, 1, 2].reduce((s, k) => s + bone(f, finger + side + k).quaternion.angleTo(IDENTITY), 0);

/** The points of his skin that go mostly with one bone, where they are now. */
function skinOf(f: Figure, name: string): THREE.Vector3[] {
  const skin = f.skin!, g = skin.mesh.geometry, bones = bonesNow(skin), out: THREE.Vector3[] = [];
  const four = (key: string, v: number) => {
    const a = g.attributes[key];
    return [a.getX(v), a.getY(v), a.getZ(v), a.getW(v)];
  };
  for (let i = 0; i < g.attributes.position.count; i++) {
    const [index, weight] = [four('aSkinIndex', i), four('aSkinWeight', i)];
    if (skin.names[index[weight.indexOf(Math.max(...weight))]] !== name) continue;
    out.push(new THREE.Vector3(...skinPoint(bones, index, weight, new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i).toArray()).at));
  }
  return out;
}

describe('the investigator’s gloves (render/playerHands.ts)', () => {
  it('closes every finger about each weapon’s grip, and tightens for the blow', () => {
    const f = buildFigure('player');
    for (const weapon of WEAPON_IDS) {
      const { hit, frames } = armedMoves(weapon).heavy1;
      const grip = [0, hit!.window[0], frames - 1].map((frame) => {
        action(f, 'heavy1', frame, weapon);
        for (const finger of [...FINGERS, 'thumb']) {
          expect(offGrip(f, `${finger}R${finger === 'thumb' ? 1 : 2}`), `${weapon} @${frame}: ${finger} from the grip’s middle`).toBeLessThan(0.042); // (a joint, a finger's half breadth outside a grip 15 mm round)
        }
        return curl(f, 'R');
      });
      action(f, 'heavy1', hit!.window[0], weapon, { ...armedMoves(weapon).heavy1, hit: undefined });
      expect(grip[1], weapon).toBeGreaterThan(curl(f, 'R') + 0.03); // (than on the same grip were there no blow in it)
      expect(Math.abs(grip[2] - grip[0]), weapon).toBeLessThan(0.02); // (as the weapon lies a little otherwise in his fist)
    }
  });

  it('stands at his ease with his palm on the sword-cane’s knob and his fingers down about it, and takes it into his fist to fight', () => {
    const f = buildFigure('player');
    const knob = new THREE.Vector3(0, PLAYER_KNOBS.cane, PLAYER_HOLD.seat[2]);
    const has = (fight: number) => {
      pose(f, { ...STILL, weapon: 'cane', fight, draw: fight });
      f.skin!.grip!();
      f.root.updateMatrixWorld(true);
      const top = f.handR.worldToLocal(f.hold!.localToWorld(knob.clone()));
      const tips = FINGERS.map((n) => Math.min(...skinOf(f, `${n}R2`).map((p) => f.hold!.worldToLocal(p).y)));
      return { palm: top.distanceTo(new THREE.Vector3(...PLAYER_HOLD.palm)), tips };
    };
    const [ease, ready] = [has(0), has(1)];
    expect(ease.palm).toBeLessThan(0.002);
    for (const y of ease.tips) expect(y).toBeLessThan(PLAYER_KNOBS.cane - 0.012); // (over its top and down its side)
    expect(ready.palm).toBeGreaterThan(0.04);
  });

  it.each([['cane', 'wary'], ['cane', 'guard'], ['axe', 'ready'], ['axe', 'guard']] as const)('has the left hand closed on the %s too, %s', (weapon, how) => {
    const f = buildFigure('player');
    for (let time = 0; time < 2; time += 0.25) {
      pose(f, { ...STILL, weapon, fight: 1, draw: 0, guard: how === 'guard', guarding: how === 'guard' ? 1 : 0, time });
      f.skin!.grip!();
      for (const finger of [...FINGERS, 'thumb']) {
        expect(offGrip(f, `${finger}L${finger === 'thumb' ? 1 : 2}`), `${weapon} ${how}, ${time} s: ${finger} from its middle`).toBeLessThan(weapon === 'axe' ? 0.085 : 0.05); // (an axe's haft curves off the line through his right hand)
      }
      expect(curl(f, 'L'), `${weapon} ${how}`).toBeGreaterThan(1.2);
    }
  });

  it('has its first finger on the revolver’s trigger as it fires, and draws it', () => {
    const f = buildFigure('player');
    const frame = moves.shoot.shot!.frame;
    action(f, 'shoot', frame);
    // where the finger crosses the gun's middle, by the gun's own frame (tools/player/model_revolver.py `TRIGGER`, and the front of its guard's wire)
    const across = () => ['indexL0', 'indexL1', 'indexL2'].flatMap((n) => skinOf(f, n)).map((p) => f.gun!.worldToLocal(p)).filter((p) => Math.abs(p.x) < 0.006);
    const [trigger, wire] = [new THREE.Vector3(0, -0.1335, -0.0245), -0.1545];
    expect(across().length).toBeGreaterThan(4);
    expect(Math.min(...across().map((p) => p.distanceTo(trigger)))).toBeLessThan(0.008);
    expect(Math.min(...across().map((p) => p.y)), 'within the guard').toBeGreaterThan(wire);
    const pressed = bone(f, 'indexL1').quaternion.clone();
    action(f, 'shoot', frame + 9);
    expect(pressed.angleTo(bone(f, 'indexL1').quaternion)).toBeGreaterThan(0.1);
    expect(curl(f, 'L', 'middle')).toBeGreaterThan(1.8); // the others about the stock
    action(f, 'reload', 25);
    expect(across().filter((p) => p.y > wire && p.z > -0.035 && p.z < -0.01), 'laid along the frame while he loads').toHaveLength(0);
  });

  it('parts no finger from the next as it closes on a thing, but the one on a trigger', () => {
    const f = buildFigure('player');
    for (const side of ['R', 'L'] as const) {
      const joints = [`palm${side}`, `thumbBase${side}`, ...FINGERS.flatMap((d) => [0, 1, 2].map((k) => `${d}${side}${k}`)), `thumb${side}0`, `thumb${side}1`].map((n) => bone(f, n));
      for (const [name, turns] of Object.entries(PLAYER_HANDS[side])) {
        joints.forEach((j, i) => j.quaternion.fromArray(turns as number[], 4 * i));
        f.root.updateMatrixWorld(true);
        const at = (finger: string, k: number) => bone(f, `${finger}${side}${k}`).getWorldPosition(new THREE.Vector3());
        for (let i = name.startsWith('gun') ? 2 : 1; i < FINGERS.length; i++) {
          for (const k of [1, 2]) expect(at(FINGERS[i], k).distanceTo(at(FINGERS[i - 1], k)), `${side} ${name}: ${FINGERS[i]} from ${FINGERS[i - 1]}`).toBeLessThan(0.045);
        }
      }
    }
  });

  it.each(['throw', 'scatter', 'kindle'])('opens as %s lets go what it holds, a finger at a time', (move) => {
    const f = buildFigure('player');
    const cue = clipOf('cane', move)!.marks.props;
    let last = Infinity;
    for (let frame = cue - 2; frame <= cue + 2; frame += 0.5) {
      action(f, move, frame);
      const now = curl(f, 'L');
      expect(now, `${move} @${frame}`).toBeLessThanOrEqual(last + 1e-6);
      last = now;
    }
    action(f, move, cue - 4);
    expect(curl(f, 'L')).toBeGreaterThan(last + 0.4);
  });

  it('turns no joint of a glove or sleeve more than the eye can follow in a frame, nor past what a skin will bear, through every move', () => {
    const f = buildFigure('player');
    const names = f.skin!.names.filter((n) => /^(palm|thumb|index|middle|ring|little|shoulder|upper|forearm)/.test(n));
    const bones = names.map((n) => bone(f, n));
    for (const weapon of WEAPON_IDS) {
      for (const { name, move, frames, at: more } of playedMoves(weapon)) {
        const last = bones.map(() => new THREE.Quaternion());
        const palm = new THREE.Vector3();
        for (let frame = 0; frame < frames; frame++) {
          action(f, move, frame, weapon, undefined, more(frame));
          const at = f.handR.worldToLocal(f.handL.getWorldPosition(new THREE.Vector3()));
          const taking = at.distanceTo(palm) > 0.05; // his left hand has left what both had hold of, or come to it, faster than three metres a second: its fingers go as quickly
          palm.copy(at);
          bones.forEach((b, i) => {
            const most = /^(shoulder|upper)/.test(names[i]) ? 1.35 : taking && /L\d?$/.test(names[i]) ? 1.6 : 0.9; // (an arm swings as its clip has it: tests/playerClips.test.ts)
            if (frame) expect(b.quaternion.angleTo(last[i]), `${weapon} ${name} @${frame}: ${names[i]}`).toBeLessThan(most);
            last[i].copy(b.quaternion);
            if (names[i].startsWith('forearm')) expect(b.quaternion.angleTo(IDENTITY), `${weapon} ${name} @${frame}: ${names[i]}`).toBeLessThan(MOST_TURN / 2);
          });
        }
      }
    }
  });

  it.each([30, 60, 144])('unwinds the cuff with the wrist when a ram interrupts the helm at %i Hz', (hz) => {
    const f = buildFigure('player');
    const sleeve = bone(f, 'forearmR');
    const last = new THREE.Quaternion();
    const def = moves.helm;
    const end = Math.ceil((POSE_BLEND.settle + 0.07) * hz) + 1; // (he settles from when the hull stops)
    for (const [exit, weapon, guard] of [[32, 'cane', false], [80, 'cane', false], [190, 'cane', false], [496, 'rapier', true]] as const) {
      const target = { ...STILL, weapon, guard };
      const blend = createPoseBlend(f);
      for (let i = -1; i <= end; i++) {
        const time = exit / SIM.hz + i / hz;
        const p = i <= 0 ? { ...STILL, move: 'helm', weapon, def, frame: time * SIM.hz, time } : { ...target, time };
        blend.watch(p.move, p.guard, time, p.frame, weapon, p.def, i / hz > 0.045); // (the hull can coast for a few frames after the ram)
        pose(f, p);
        blend.apply(time);
        f.skin!.grip!();
        if (i > 0) expect(last.angleTo(sleeve.quaternion) * hz, `exit ${exit}, step ${i}`).toBeLessThan(36);
        last.copy(sleeve.quaternion);
      }
      pose(f, { ...target, time: exit / SIM.hz + end / hz });
      f.skin!.grip!();
      expect(last.angleTo(sleeve.quaternion)).toBeLessThan(1e-6);
    }
  });

  it('relaxes the free hand with the stride, each player’s own, even drawn again', () => {
    const f = buildFigure('player'), companion = buildFigure('companion');
    const sample = (stride: number) => {
      pose(f, { ...STILL, stride, speed: 5 });
      action(companion, 'roll', 11);
      f.skin!.grip!();
      return curl(f, 'L');
    };
    const forward = sample(1.9);
    expect(Math.abs(forward - sample(1.9 + Math.PI))).toBeGreaterThan(0.1);
    expect(sample(1.9)).toBe(forward);
    expect(curl(companion, 'L')).toBeGreaterThan(forward); // (closed through a tumble)
  });
});
