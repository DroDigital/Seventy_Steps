import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import type { FigureSkin } from '../src/render/figureSkin';
import { buildFigure, type Figure } from '../src/render/figures';
import { createPoseBlend, POSE_BLEND, type PoseBlend } from '../src/render/poseBlend';
import { pose, type PoseInput } from '../src/render/poses';
import { STILL } from './figureSkinPoses';
import { place, scriptedGame } from './helpers';

function draw(f: Figure, blend: PoseBlend, p: PoseInput) {
  const frame = blend.watch(p.move, p.guard, p.time, p.frame, p.weapon, p.def);
  pose(f, { ...p, frame });
  blend.apply(p.time);
}

describe('investigator transitions', () => {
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
    const { g, player } = scriptedGame();
    for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
    place(g, player, 0, 0, 0);
    const a = g.ecs.c.actor.get(player)!, tr = g.ecs.c.transform.get(player)!;
    g.player.weapon = 'razor';
    a.moves = armedMoves('razor');
    const scene = new THREE.Scene();
    const views = createActorViews(scene, g);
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
