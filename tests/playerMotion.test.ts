import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { clipTime, newPose, playerClip, sampleClip } from '../src/render/playerClips';
import { PLAYER_CLIPS } from '../src/data/player/playerClips';
import { buildFigure, type Figure } from '../src/render/figures';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { coatFold, createPlayerCloth } from '../src/render/playerCloth';
import { pose } from '../src/render/poses';
import { cadence } from '../src/render/stridePhase';
import { PLAYER_GRIP_ALONG } from '../src/data/player/playerIndex';
import { idOf } from '../src/render/playerPose';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { STILL } from './figureSkinPoses';

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});
const bone = (f: Figure, name: string) => f.skin!.bones[f.skin!.names.indexOf(name)];
const walk = (f: Figure, speed: number, cycle: number, x = 0, z = 1) => {
  pose(f, { ...STILL, speed, stride: cycle * 2 * Math.PI, time: cycle / cadence(speed), travelX: x, travelZ: z });
};

describe('investigator locomotion', () => {
  it('leaves the free arm relaxed and clear of the lantern through breathing and glances', () => {
    const f = buildFigure('player');
    const wrist = new THREE.Vector3(), pivot = new THREE.Vector3();
    for (let i = 0; i <= 160; i++) {
      pose(f, { ...STILL, time: i / 10 });
      expect(-f.elbowL.rotation.x).toBeGreaterThan(0.10);
      expect(-f.elbowL.rotation.x).toBeLessThan(0.27);
      f.handL.getWorldPosition(wrist);
      f.lantern!.getWorldPosition(pivot);
      expect(wrist.z - pivot.z).toBeGreaterThan(0.07);
      expect(wrist.y - pivot.y).toBeLessThan(0.045);
    }
  });

  it('keeps a level midstance, a small weight shift and the original cadence', () => {
    const f = buildFigure('player');
    const at = new THREE.Vector3();
    const heights: number[] = [];
    for (let i = 0; i < 120; i++) {
      walk(f, 1.4, i / 120);
      heights.push(f.body.position.y);
    }
    const bob = Math.max(...heights) - Math.min(...heights);
    expect(bob).toBeLessThan(0.055);
    expect(bob).toBeGreaterThan(0.03);
    for (const speed of [1.4, 2.2, 4.2, 6.4]) {
      for (const sign of [-1, 1]) {
        const planted: number[] = [];
        for (let i = 9; i <= 17; i++) {
          const phase = i / 100;
          walk(f, speed, phase, 0, sign);
          f.footR.getWorldPosition(at);
          planted.push(at.z + (sign * speed * phase) / cadence(speed));
          expect(Math.abs(at.y - 0.09)).toBeLessThan(0.012);
        }
        expect(Math.max(...planted) - Math.min(...planted)).toBeLessThan(0.012);
      }
    }
  });
  it('keeps the head steady through slow starts, walking, running and sprinting', () => {
    const f = buildFigure('player');
    const at = new THREE.Vector3();
    for (const speed of [0.45, 1.4, 2.2, 3, 4.2, 6.4]) {
      const heights = Array.from({ length: 120 }, (_, i) => {
        walk(f, speed, i / 120);
        return f.head.getWorldPosition(at).y;
      });
      expect(Math.max(...heights) - Math.min(...heights), String(speed)).toBeLessThan(0.04);
    }
  });

  it('rolls off the planted forefoot without dragging the toe', () => {
    const f = buildFigure('player');
    for (const [speed, start, end] of [[1.4, 0.39, 0.53], [4.2, 0.22, 0.31], [6.4, 0.18, 0.26]]) {
      const toe = new THREE.Vector3();
      const track = [];
      for (let i = 0; i <= 16; i++) {
        const phase = start + (end - start) * i / 16;
        walk(f, speed, phase);
        f.footR.localToWorld(toe.set(0, -f.ankle, 0.195));
        track.push(toe.z + speed * phase / cadence(speed));
        expect(Math.abs(toe.y - 0.02)).toBeLessThan(0.012);
      }
      expect(Math.max(...track) - Math.min(...track)).toBeLessThan(0.012);
    }
  });

  it('aligns the toes with the heels on both fitted boots at every detail level', () => {
    const skin = buildFigure('player').skin!;
    expect(skin.fitted).toBe(true);
    for (const { object } of (skin.mesh.parent as THREE.LOD).levels) {
      const p = (object as THREE.Mesh).geometry.attributes.position;
      for (const side of [-1, 1]) {
        const heel: number[] = [], toe: number[] = [];
        for (let i = 0; i < p.count; i++) {
          const x = side * p.getX(i);
          if (x <= 0 || p.getY(i) > 0.075) continue;
          if (p.getZ(i) < -0.02) heel.push(x);
          if (p.getZ(i) > 0.155) toe.push(x);
        }
        const middle = (xs: number[]) => (Math.max(...xs) + Math.min(...xs)) / 2;
        expect(Math.abs(middle(toe) - middle(heel))).toBeLessThan(0.02);
      }
    }
  });

  it('steps sideways without crossing the ankles or reversing a knee', () => {
    const f = buildFigure('player');
    const at = new THREE.Vector3();
    for (const side of [-1, 1])
      for (let i = 0; i < 120; i++) {
        walk(f, 2.2, i / 120, side, 0);
        expect(f.footL.getWorldPosition(at).x - f.footR.getWorldPosition(at).x).toBeGreaterThan(0.085);
        expect(f.kneeR.rotation.x).toBeGreaterThan(0);
      }
  });
  it('preserves every keyed cue and samples finite unit rotations between keys', () => {
    const out = newPose();
    for (const id of Object.keys(PLAYER_CLIPS)) {
      const c = playerClip(id)!;
      for (const t of Object.values(c.marks)) {
        sampleClip(c, t, out);
        for (const [j, tr] of c.tracks.entries()) if (tr) expect(out.q.slice(4 * j, 4 * j + 4)).toEqual(tr.slice(t * 4, t * 4 + 4));
      }
      for (let t = 0.5; t < c.n - 1; t++) {
        sampleClip(c, t, out);
        for (let j = 0; j < c.tracks.length; j++) {
          const length = new THREE.Quaternion().fromArray(out.q, j * 4).length();
          if (!(Math.abs(1 - length) < 0.0001)) throw Error(id + ' joint ' + j + ' @ ' + t);
        }
      }
    }
  });
});

describe('coat and upper-body deformation', () => {
  it('samples the NeDO response continuously and lifts the front fold over a bent thigh', () => {
    for (const link of [0, 1] as const) {
      expect(coatFold(0, 0, link)).toBe(0);
      expect(coatFold(90, 0.2, link)).toBe(coatFold(32, 0.04, link));
      for (let load = -20; load <= 32; load += 4) {
        for (const knee of [0, 0.02, 0.04]) {
          const a = coatFold(load - 1e-5, knee - 1e-7, link);
          const b = coatFold(load + 1e-5, knee + 1e-7, link);
          expect(Math.abs(a - b)).toBeLessThan(0.00001);
        }
      }
    }
    const f = buildFigure('player'), step = createPlayerCloth(f)!;
    f.legR.rotation.x = -0.3;
    for (let i = 0; i < 90; i++) step(i / 60, false, true);
    expect(bone(f, 'coatFrontR').rotation.x).toBeLessThan(-0.1);
    expect(Math.abs(bone(f, 'coatBackR').rotation.x)).toBeLessThan(0.001);
    expect(Math.abs(bone(f, 'coatFrontL').rotation.x)).toBeLessThan(0.001);
  });

  it('moves the hem on all levels without altering any original joint, including through rolls', () => {
    const f = buildFigure('player'),
      skin = f.skin!;
    const step = createPlayerCloth(f)!;
    for (const { object } of (skin.mesh.parent as THREE.LOD).levels) {
      const geo = (object as THREE.Mesh).geometry,
        indices = geo.attributes.aSkinIndex,
        weights = geo.attributes.aSkinWeight;
      const used = new Set<number>();
      for (let i = 0; i < indices.count; i++)
        for (let j = 0; j < 4; j++) if (weights.getComponent(i, j) > 0.01) used.add(indices.getComponent(i, j));
      for (const b of skin.bones.slice(-13)) expect(used.has(skin.names.indexOf(b.name)), b.name).toBe(true);
    }
    let peak = 0;
    for (let i = 0; i < 48; i++) {
      pose(f, { ...STILL, move: 'roll', def: armedMoves('cane').roll, frame: i });
      const before = bonesNow(skin);
      step(i / 60);
      const after = bonesNow(skin);
      expect(after.slice(0, 18 * 8)).toEqual(before.slice(0, 18 * 8));
      expect(after.every(Number.isFinite)).toBe(true);
      peak = Math.max(peak, Math.abs(bone(f, 'coatBackRHem').rotation.x));
    }
    expect(peak).toBeGreaterThan(0.04);
    expect(peak).toBeLessThanOrEqual(0.38);
  });
  it('keeps the shoulder strap and lamp fastened while the satchel follows the coat, including after a scrub', () => {
    const f = buildFigure('player'), step = createPlayerCloth(f)!;
    const gear = f.skin!.parts.find(mesh => mesh.parent === f.torso)!;
    const { start } = gear.geometry.drawRange, pos = gear.geometry.attributes.position;
    const point = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i);
    let lamp = start, strap = start, bag = start;
    for (let i = start; i < pos.count; i++) {
      if (pos.getX(i) > pos.getX(lamp)) lamp = i;
      if (pos.getY(i) > pos.getY(strap)) strap = i;
      if (pos.getY(i) < pos.getY(bag)) bag = i;
    }
    const pin = point(lamp), corner = point(bag), shoulder = bone(f, 'clavicleL');
    const anchor = point(strap).sub(shoulder.position);
    const def = armedMoves('cane').throw;
    let swing = 0;
    for (let frame = 0; frame < def.frames; frame++) {
      pose(f, { ...STILL, move: 'throw', def, frame });
      step(frame / 60);
      const top = anchor.clone().applyQuaternion(shoulder.quaternion).add(shoulder.position);
      expect(point(strap).applyQuaternion(gear.quaternion).distanceTo(top)).toBeLessThan(1e-6);
      expect(point(lamp).applyQuaternion(gear.quaternion).distanceTo(pin)).toBeLessThan(1e-6);
      swing = Math.max(swing, corner.distanceTo(point(bag)));
    }
    expect(swing).toBeGreaterThan(0.005);
    createPlayerCloth(f)!(0);
    expect(point(bag).distanceTo(corner)).toBeLessThan(1e-6);
    expect(point(lamp).applyQuaternion(gear.quaternion).distanceTo(pin)).toBeLessThan(1e-6);
  });
  it('follows through after a stop, settles, and resets after a teleport', () => {
    const result = [30, 60, 144].map((hz) => {
      const f = buildFigure('player'),
        step = createPlayerCloth(f)!;
      const hem = bone(f, 'coatBackLHem');
      for (let i = 0; i <= hz; i++) {
        f.root.position.z = (4 * i) / hz;
        step(i / hz, false, true);
      }
      const moving = hem.rotation.x;
      step(1, false, true);
      expect(hem.rotation.x).toBe(moving);
      step(1 + 1 / hz, true);
      expect(hem.rotation.x).toBe(moving);
      for (let i = 2; i <= hz * 2; i++) step(1 + i / hz, false, true);
      expect(Math.abs(hem.rotation.x)).toBeLessThan(0.001);
      f.root.position.z += 10;
      step(3 + 1 / hz);
      expect(Math.abs(hem.rotation.x)).toBe(0);
      return moving;
    });
    expect(Math.min(...result)).toBeGreaterThan(0.08);
    expect(Math.max(...result) - Math.min(...result)).toBeLessThan(0.01);
  });
});

describe('weight, follow-through and attention', () => {
  it('lets the weapon swing with a sprint and reverses the free arm in retreat', () => {
    const f = buildFigure('player');
    const neutral = new THREE.Quaternion();
    const world = new THREE.Quaternion();
    for (const weapon of WEAPON_IDS) {
      let bend = 0;
      for (const speed of [1.4, 3, 4.2, 6.4]) {
        for (const [travelX, travelZ] of [[0, 1], [1, 0], [0, -1]]) {
          for (let i = 0; i < 32; i++) {
            pose(f, { ...STILL, weapon, speed, stride: i * Math.PI / 16, travelX, travelZ });
            bend = Math.max(bend, neutral.angleTo(f.handR.quaternion));
          }
        }
      }
      expect(bend, weapon).toBeLessThan(0.86);
      const point = [0, Math.PI].map(stride => {
        pose(f, { ...STILL, stride, speed: 6.4, weapon });
        return new THREE.Vector3(...PLAYER_GRIP_ALONG).applyQuaternion(f.handR.getWorldQuaternion(world));
      });
      expect(point[0].angleTo(point[1]), weapon).toBeGreaterThan(0.25);
    }
    for (const dir of [-1, 1]) {
      const z = [0, 0.5].map(t => {
        walk(f, 1.6, t, 0, dir);
        return f.handL.getWorldPosition(new THREE.Vector3()).z;
      });
      expect(dir * (z[0] - z[1])).toBeGreaterThan(0.18);
    }
  });

  it('keeps the keyed weapon arc throughout every active hit and parry window', () => {
    const f = buildFigure('player'), raw = newPose(), q = new THREE.Quaternion();
    const chain = [f.body, f.torso, f.head, f.armR, f.elbowR, f.handR];
    let lag = 0;
    for (const weapon of WEAPON_IDS) for (const [move, def] of Object.entries(armedMoves(weapon))) {
      const window = def.hit?.window ?? def.parry;
      if (!window) continue;
      const clip = playerClip(idOf(weapon, move))!;
      for (let frame = window[0]; frame <= window[1]; frame += 0.5) {
        sampleClip(clip, clipTime(clip, def, frame), raw);
        pose(f, { ...STILL, move, def, frame, weapon });
        for (const j of [0, 1, 3, 4, 5]) {
          q.fromArray(raw.q, j * 4).normalize();
          expect(q.angleTo(chain[j].quaternion), clip.id + ' @' + frame).toBeLessThan(1e-6);
        }
        lag = Math.max(lag, q.fromArray(raw.q, 8 * 4).normalize().angleTo(f.handL.quaternion));
      }
    }
    expect(lag).toBeGreaterThan(0.05);
  });

  it('looks down to read, flinches at the shot and comes to rest in the held death pose', () => {
    const f = buildFigure('player'), moves = armedMoves('cane');
    const show = (move: string, frame: number) => pose(f, { ...STILL, move, frame, def: moves[move] });
    show('chant', 15);
    expect(f.skin!.gaze!.y).toBeLessThan(-0.002);
    const shot = moves.shoot.shot!.frame;
    show('shoot', shot);
    expect(f.skin!.blink).toBe(0);
    expect(f.skin!.gaze!.length()).toBe(0);
    show('shoot', shot + 3);
    expect(f.skin!.blink).toBe(1);
    show('shoot', shot + 10);
    expect(f.skin!.blink).toBe(0);
    show('death', moves.death.frames - 1);
    expect(f.skin!.blink).toBe(1);
    expect(f.skin!.breathing).toBe(0);
    pose(f, STILL);
    expect(f.skin!.breathing).toBe(1);
  });

  it('keeps the free hand braced against the knee while resting', () => {
    const f = buildFigure('player');
    const wrist = new THREE.Vector3();
    const relative = (time: number) => {
      pose(f, { ...STILL, time, kneel: 1 });
      return f.body.worldToLocal(f.handL.getWorldPosition(wrist)).sub(f.kneeL.position.clone()
        .applyQuaternion(f.legL.quaternion).add(f.legL.position));
    };
    const rest = relative(0).clone();
    expect(rest.length()).toBeLessThan(0.22);
    for (let i = 1; i <= 80; i++) expect(relative(i / 10).distanceTo(rest)).toBeLessThan(0.01);
  });

  it('lets the scarf and hat settle independently and discards momentum on teleport', () => {
    const f = buildFigure('player'), step = createPlayerCloth(f)!;
    const hat = bone(f, 'hat'), scarf = bone(f, 'scarf');
    const at = (i: number, x: number, paused = false) => {
      f.root.position.x = x;
      step(i / 60, paused, true);
      return [hat.rotation.z, scarf.rotation.z];
    };
    at(0, 0);
    at(1, 0);
    const [brim, tail] = at(2, 0.08);
    expect(brim).toBeGreaterThan(0);
    expect(tail).toBeLessThan(-brim);
    expect(at(3, 0.08, true)).toEqual([brim, tail]);
    for (let i = 4; i < 90; i++) at(i, 0.08);
    expect(Math.abs(hat.rotation.z) + Math.abs(scarf.rotation.z)).toBeLessThan(0.0001);
    expect(at(90, 8)).toEqual([0, 0]);
  });
});
