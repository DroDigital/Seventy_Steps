import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS, type WeaponId } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import type { FigureSkin } from '../src/render/figureSkin';
import { buildFigure, type Figure } from '../src/render/figures';
import { createPoseBlend, poseJoints, POSE_BLEND, type PoseBlend } from '../src/render/poseBlend';
import { pose, type PoseInput } from '../src/render/poses';
import { STILL } from './figureSkinPoses';
import { place, scriptedGame } from './helpers';

function draw(f: Figure, blend: PoseBlend, p: PoseInput) {
  const frame = blend.watch(p.move, p.guard, p.time, p.frame, p.weapon, p.def);
  pose(f, { ...p, frame });
  blend.apply(p.time);
}

function playerView(weapon: WeaponId = 'cane') {
  const { g, player } = scriptedGame();
  for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  const a = g.ecs.c.actor.get(player)!, tr = g.ecs.c.transform.get(player)!;
  g.player.weapon = weapon;
  a.moves = armedMoves(weapon);
  const scene = new THREE.Scene();
  const views = createActorViews(scene, g);
  return { g, a, tr, scene, views };
}

describe('investigator transitions', () => {
  it('blocks with the intact cane even when a strike or parry has just drawn its blade', () => {
    const { a, scene, views } = playerView();
    let time = 0;
    const check = (move: string | null, guard: boolean, drawn: boolean) => {
      a.move = move;
      a.guard = guard;
      views.update(0, time += 1 / SIM.hz);
      expect(scene.getObjectByName('arm:cane')!.visible).toBe(!drawn);
      expect(scene.getObjectByName('arm:cane_drawn')!.visible).toBe(drawn);
    };
    check(null, true, false);
    for (const move of ['light1', 'parry']) {
      check(move, false, true);
      check(null, false, true); // the normal post-strike hold
      check(null, true, false);
      check(null, false, false); // lowering guard must not bring the blade back
    }
  });

  it.each([30, 60, 144])('settles into the live idle before a roll ends at %i Hz', (hz) => {
    const f = buildFigure('player'), target = buildFigure('player');
    const wrist = new THREE.Vector3(), last = new THREE.Vector3();
    for (const weapon of WEAPON_IDS) for (const rollYaw of [0, -Math.PI / 2, Math.PI]) {
      const def = armedMoves(weapon).roll;
      const end = def.frames - 1;
      const previous = new THREE.Quaternion();
      // Even at rest the view has measured the roll's displacement as speed.
      for (let i = Math.floor((end - 37) * hz / SIM.hz); i >= 0; i--) {
        const frame = end - i * SIM.hz / hz;
        const time = 3.2 + frame / SIM.hz;
        pose(f, { ...STILL, weapon, move: 'roll', def, frame, time, rollYaw, speed: 0.2 });
        f.handR.getWorldPosition(wrist).sub(f.torso.getWorldPosition(new THREE.Vector3()));
        if (frame >= 40) {
          expect(previous.angleTo(f.body.quaternion) * hz).toBeLessThan(19);
          if (!rollYaw) expect(wrist.distanceTo(last) * hz, weapon).toBeLessThan(1.8); // (against his trunk, which is still rising: a walk's own arm swings at 1.4 m/s)
        }
        previous.copy(f.body.quaternion);
        last.copy(wrist);
      }
      pose(target, { ...STILL, weapon, time: 3.2 + end / SIM.hz });
      const rest = poseJoints(target);
      poseJoints(f).forEach((j, i) => expect(j.quaternion.angleTo(rest[i].quaternion), weapon).toBeLessThan(1e-6));
      expect(f.body.position.distanceTo(target.body.position)).toBeLessThan(1e-6);
    }
  });

  it('finishes turning back to the lock target when walking out of the landing early', () => {
    const { a, tr, scene, views } = playerView();
    const def = a.moves.roll;
    a.move = 'roll';
    a.dir.z = -1;
    let time = 0;
    for (let i = 0; i < def.release!; i++) {
      a.frame = i;
      tr.pos.z = -def.motion!.distance / def.motion!.window[1];
      views.update(0, time += 1 / SIM.hz);
    }
    const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
    const body = skin.bones[skin.names.indexOf('body')];
    const last = body.quaternion.clone();
    const ahead = buildFigure('player'); // how he stands, facing it
    pose(ahead, STILL);
    expect(last.angleTo(ahead.body.quaternion)).toBeGreaterThan(2.8);
    a.move = null;
    for (let i = 0; i < 45; i++) { // (and his boots are brought round under him, one and then the other)
      tr.pos.z = i < 4 ? -4.2 / SIM.hz : 0;
      views.update(0, time += 1 / SIM.hz);
      expect(last.angleTo(body.quaternion)).toBeLessThan(0.35);
      last.copy(body.quaternion);
    }
    expect(last.angleTo(ahead.body.quaternion)).toBeLessThan(0.06);
  });

  it('settles the last running step without snapping the elbows and knees through the walking pose', () => {
    const { tr, scene, views } = playerView();
    let time = 0;
    tr.pos.z = 4.2 / SIM.hz;
    for (let i = 0; i < 45; i++) views.update(0, time += 1 / SIM.hz);
    const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
    const keys = ['elbowL', 'elbowR', 'kneeL', 'kneeR'] as const;
    const joints = keys.map(key => skin.bones[skin.names.indexOf(key)]);
    const last = joints.map(j => j.quaternion.clone());
    const most = joints.map(() => 0);
    const go = (seconds: number, seen: (k: number, turn: number) => void): void => {
      for (let i = 0; i < Math.ceil(seconds * SIM.hz); i++) {
        views.update(0, time += 1 / SIM.hz);
        joints.forEach((j, k) => (seen(k, last[k].angleTo(j.quaternion)), last[k].copy(j.quaternion)));
      }
    };
    go(0.8, (k, turn) => void (most[k] = Math.max(most[k], turn))); // what a frame of his stride turns each by
    tr.pos.z = 0;
    const stride = 1.7 * Math.max(most[2], most[3]); // (a boot is brought to the ground a little quicker than it is swung, and no quicker than at a sprint)
    go(POSE_BLEND.settle, (k, turn) => expect(turn, keys[k]).toBeLessThan(k < 2 ? 0.23 : stride));
    const target = buildFigure('player');
    pose(target, { ...STILL, time });
    expect(last[0].angleTo(target.elbowL.quaternion)).toBeLessThan(1e-6);
    expect(last[1].angleTo(target.elbowR.quaternion)).toBeLessThan(0.05); // (he leans on his stick, and goes on doing so while his boots come under him)
    go(0.45, (k, turn) => expect(turn, keys[k]).toBeLessThan(stride)); // the boot that stopped him brought back beside the other
    pose(target, { ...STILL, time });
    expect(last[1].angleTo(target.elbowR.quaternion)).toBeLessThan(1e-6);
    for (const k of [2, 3]) expect(last[k].angleTo(target[keys[k]].quaternion), keys[k]).toBeLessThan(0.35);
  });

  it('discards an unfinished stride when a cutscene takes over during a stop', () => {
    const { g, tr, scene, views } = playerView();
    let time = 0;
    tr.pos.z = 4.2 / SIM.hz;
    for (let i = 0; i < 45; i++) views.update(0, time += 1 / SIM.hz);
    tr.pos.z = 0;
    views.update(0, time += 1 / SIM.hz);
    const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
    const knee = skin.bones[skin.names.indexOf('kneeR')];
    const target = buildFigure('player');
    pose(target, { ...STILL, time });
    expect(knee.quaternion.angleTo(target.kneeR.quaternion)).toBeGreaterThan(0.01);
    for (const active of [true, false]) {
      g.cutscene = active;
      views.update(0, time += 1 / SIM.hz);
      pose(target, { ...STILL, time });
      expect(knee.quaternion.angleTo(target.kneeR.quaternion)).toBeLessThan(1e-4);
    }
  });

  it('carries a raised guard straight into each parry and arrives on the first active frame', () => {
    const f = buildFigure('player'), target = buildFigure('player');
    for (const weapon of WEAPON_IDS) for (const hz of [30, 60, 144]) {
      const def = armedMoves(weapon).parry;
      const cue = def.parry![0];
      const blend = createPoseBlend(f);
      const input = { ...STILL, weapon, guard: true };
      for (let i = -2; i < 0; i++) draw(f, blend, { ...input, time: 1 + i / hz });
      const end = { ...STILL, weapon, move: 'parry', def, frame: cue, time: 1 + cue / SIM.hz };
      pose(target, end);
      const previous = f.handR.quaternion.clone();
      const start = previous.angleTo(target.handR.quaternion);
      let total = 0;
      for (let i = 0; i <= Math.ceil(cue * hz / SIM.hz); i++) {
        const frame = Math.min(cue, i * SIM.hz / hz);
        draw(f, blend, { ...end, frame, time: 1 + frame / SIM.hz });
        const turn = previous.angleTo(f.handR.quaternion);
        expect(turn * hz, weapon).toBeLessThan(90); // rad/s, even for the rapier's wrist turn
        total += turn;
        previous.copy(f.handR.quaternion);
      }
      expect(total, weapon).toBeCloseTo(start, 4);
      expect(f.handR.getWorldPosition(new THREE.Vector3()).distanceTo(target.handR.getWorldPosition(new THREE.Vector3()))).toBeLessThan(1e-6);
    }
  });

  it('retains the running and turning pose on entry but clears it by contact in the game view', () => {
    const { a, tr, scene, views } = playerView('razor');
    const target = buildFigure('player');
    let time = 0;
    for (const move of ['parry', 'light1', 'shoot']) {
      a.move = null;
      tr.pos.z = 4.2 / SIM.hz;
      for (let i = 0; i < 24; i++) {
        tr.prevYaw = tr.yaw = (i - 23) * 0.15;
        views.update(0, time += 1 / SIM.hz);
      }
      const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
      const chest = skin.bones[skin.names.indexOf('torso')];
      const before = chest.quaternion.clone();
      tr.pos.z = 0;
      a.move = move;
      const def = a.moves[move];
      const cue = def.parry?.[0] ?? def.hit?.window[0] ?? def.shot!.frame;
      for (let i = 0; i <= cue; i++) {
        a.frame = i;
        views.update(0, time += 1 / SIM.hz);
        if (!i) expect(before.angleTo(chest.quaternion)).toBeLessThan(0.13);
      }
      pose(target, { ...STILL, weapon: 'razor', frame: cue, move, def, time });
      for (const key of ['body', 'torso', 'head', 'armR', 'elbowR', 'handR', 'armL', 'elbowL', 'handL'] as const) {
        const current = skin.bones[skin.names.indexOf(key)];
        expect(current.quaternion.clone().normalize().angleTo(target[key].quaternion.clone().normalize()), move + ' ' + key).toBeLessThan(1e-6);
      }
    }
  });

  it('eases an equipment change without restarting the travelling gait', () => {
    const f = buildFigure('player'), target = buildFigure('player');
    for (const guard of [true, false]) for (const hz of [30, 60, 144]) {
      const blend = createPoseBlend(f);
      const input = { ...STILL, weapon: 'razor', guard, speed: 2.2 };
      draw(f, blend, input);
      const previous = f.handR.quaternion.clone();
      for (let i = 1; i <= Math.ceil(POSE_BLEND.seconds * hz); i++) {
        const p = { ...input, weapon: 'rapier', time: i / hz, stride: 8 * i / hz };
        draw(f, blend, p);
        pose(target, p);
        if (i === 1) expect(previous.angleTo(f.handR.quaternion)).toBeLessThan(previous.angleTo(target.handR.quaternion) * 0.25);
        expect(f.body.position.distanceTo(target.body.position)).toBeLessThan(1e-6);
        if (!guard) expect(f.armL.quaternion.angleTo(target.armL.quaternion)).toBeLessThan(1e-6);
        for (const key of ['body', 'legL', 'legR', 'kneeL', 'kneeR', 'footL', 'footR'] as const) {
          expect(f[key].quaternion.angleTo(target[key].quaternion)).toBeLessThan(1e-6);
        }
      }
      expect(f.handR.quaternion.angleTo(target.handR.quaternion)).toBeLessThan(1e-6);
    }
  });
});
