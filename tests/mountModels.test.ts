/** The modelled wagon and motor car (docs/MOUNTS.md): their wheels stand on the ground and roll, their springs settle, and those aboard hold what they are seen to hold. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { investigator } from '../src/render/investigator';
import { createMount } from '../src/render/mounts';
import { createMountViews } from '../src/render/mountViews';
import { forgetMountModels, loadMountModels } from '../src/render/mountModels';
import { GRIP, poseDriver, poseMate } from '../src/render/mountSeats';
import { ROLLING } from '../src/render/rolling';
import { CAR, createRigMotion, roadLift, stepRig, trailing, WAGON, type RigRide } from '../src/render/rigSprings';
import { createGame } from '../src/systems/game';

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(`public/${url.replace(/^\//, '')}`))));
  await loadMountModels();
  vi.unstubAllGlobals();
});
afterAll(forgetMountModels);

const level = { fl: 0, fr: 0, hl: 0, hr: 0 };
const still = (o: Partial<RigRide> = {}): RigRide => ({ dt: 1 / 60, distance: 0, speed: 0, yaw: 0, cycle: 0, land: level, ...o });

describe.each([['wagon', WAGON], ['car', CAR]] as const)("the %s's springs", (_, rig) => {
  it('stand quiet at rest, and after any shock come back to it', () => {
    const m = createRigMotion(rig);
    stepRig(m, still());
    const rest = { ...m.pose };
    for (let i = 0; i < 60; i++) stepRig(m, still({ distance: i * 0.17, speed: 10.5, yaw: 0.8, land: { fl: 0.3, fr: 0, hl: 0, hr: -0.2 } }));
    expect(Math.abs(m.pose.roll)).toBeGreaterThan(0.01);
    for (let i = 0; i < 300; i++) stepRig(m, still({ distance: 59 * 0.17 }));
    expect(Math.abs(m.pose.heave - rest.heave)).toBeLessThan(0.03);
    expect(Math.abs(m.pose.pitch - rest.pitch)).toBeLessThan(0.02);
    expect(Math.abs(m.heave.v)).toBeLessThan(0.002);
  });

  it('roll the wheels by the road gone over, the outer ones farther in a turn', () => {
    const m = createRigMotion(rig);
    stepRig(m, still());
    let turned = 0, was = 0;
    for (let i = 1; i <= 60; i++) {
      stepRig(m, still({ distance: i * 0.1, speed: 6 }));
      const now = m.pose.spin.hl;
      turned += ((now - was) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      was = now;
    }
    expect(turned * rig.hind.radius).toBeCloseTo(6, 1);
    const [l, r] = [m.pose.spin.hl, m.pose.spin.hr];
    stepRig(m, still({ distance: 6.1, speed: 6, yaw: 1 })); // coming round to the left
    expect(m.pose.spin.hr - r).toBeGreaterThan(m.pose.spin.hl - l);
  });

  it('meet the same road alike whenever they pass, and never leave their numbers', () => {
    for (let d = 0; d < 200; d += 0.37) {
      expect(roadLift(rig, d, 1)).toBe(roadLift(rig, d, 1));
      expect(Math.abs(roadLift(rig, d, -1))).toBeLessThanOrEqual(rig.road + rig.stone);
    }
    const m = createRigMotion(rig);
    for (const dt of [0, 1 / 240, 1 / 30, 0.1, 0.6]) for (const speed of [0, 10.5, 0]) {
      const p = stepRig(m, still({ dt, speed, distance: Math.random() * 900, yaw: 1.1 }));
      for (const v of [p.heave, p.pitch, p.roll, p.tree, ...Object.values(p.spin)]) expect(Number.isFinite(v)).toBe(true);
    }
    expect(trailing(0, 1, 1.2)).toBe(0);
    expect(trailing(8, 1, 1.2)).toBeGreaterThan(0);
  });
});

const wagon = () => createMount('grey');
const car = () => createMount('automobile');
const at = (o: THREE.Object3D): THREE.Vector3 => o.getWorldPosition(new THREE.Vector3());

describe.each([['wagon', wagon, 'grey'], ['car', car, 'automobile']] as const)('the modelled %s', (_, make, id) => {
  it('stands on its four wheels', () => {
    const m = make(), root = m.root;
    m.update({ time: 0, dt: 0, speed: 0 });
    root.updateMatrixWorld(true);
    expect(m.wheels).toHaveLength(4);
    for (const w of m.wheels!) expect(Math.abs(at(w.hub).y - w.radius)).toBeLessThan(0.03);
    expect(m.wheels!.filter((w) => w.hind)).toHaveLength(2);
    expect(m.wheels!.every((w) => w.rubber === (id === 'automobile'))).toBe(true);
  });

  it('burns a flame on each lamp\'s wick, behind clear glass, and it goes with the lamp (rigLamps.ts)', () => {
    const m = make();
    m.update({ time: 0, dt: 0, speed: 0 });
    m.root.updateMatrixWorld(true);
    expect(m.flames).toHaveLength(2);
    for (const f of m.flames) {
      const wick = at(f.at), heart = wick.clone().setY(wick.y + f.tall / 2);
      const [glass, solid]: [THREE.Mesh[], THREE.Mesh[]] = [[], []];
      m.root.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.SkinnedMesh)) ((o.material as THREE.ShaderMaterial).defines?.SURF_GLASS === undefined ? solid : glass).push(o); });
      for (const g of [...glass, ...solid]) (g.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
      const ahead = new THREE.Raycaster(heart, new THREE.Vector3(0, 0, 1), 0, 0.2);
      expect(ahead.intersectObjects(glass).length, 'glass before it').toBeGreaterThan(0);
      expect(ahead.intersectObjects(solid), 'nothing else in front of it').toHaveLength(0);
    }
    const [near, was] = [m.flames[0]!.at, at(m.flames[0]!.at)];
    m.root.position.x += 3;
    m.root.updateMatrixWorld(true);
    expect(at(near).x - was.x).toBeCloseTo(3, 5);
  });

  it('tells the ear how far its wheels have rolled, which is where the stones are heard (rolling.ts, audio/mountAudio.ts)', () => {
    const g = createGame(), f = investigator();
    const view = createMountViews(new THREE.Scene(), g);
    g.player.mount.active = id;
    const tr = g.ecs.c.transform.get(g.player.id)!;
    const second = (from: number): number => {
      for (let i = 0; i < 60; i++) {
        tr.prev.z = tr.pos.z;
        tr.pos.z += 7 / 60;
        f.root.position.set(tr.pos.x, tr.pos.y, tr.pos.z);
        view.place(f, from + i / 60, 1 / 60);
      }
      return ROLLING.gone;
    };
    const was = second(0);
    expect(ROLLING.wheels).toHaveLength(4);
    expect(second(1) - was).toBeCloseTo(7, 1);
  });

  it('has the driver and one who comes along with their hands and feet where they are held', () => {
    const m = make(), root = m.root;
    for (const [t, speed, turn] of [[0, 0, 0], [2.3, 7, 0.6], [4.1, 10.5, -1]] as const) {
      m.update({ time: t, dt: 1 / 60, speed, turn });
      root.updateMatrixWorld(true);
      const driver = investigator(), mate = investigator();
      for (const [f, seat] of [[driver, m.seat], [mate, m.mate.at]] as const) seat.add(f.root);
      poseDriver(driver, m.holds, id, t, speed, turn);
      poseMate(mate, m.mate, t, speed, turn);
      root.updateMatrixWorld(true);
      for (const [f, holds] of [[driver, m.holds], [mate, m.mate]] as const) {
        for (const [spot, hand] of [[holds?.hands?.L, f.handL], [holds?.hands?.R, f.handR]] as const) {
          if (spot) expect(hand!.localToWorld(GRIP.clone()).distanceTo(at(spot)), `hand at ${speed} m/s`).toBeLessThan(0.05);
        }
        for (const [spot, foot] of [[holds?.feet?.L, f.footL], [holds?.feet?.R, f.footR]] as const) {
          if (spot) expect(at(foot!).distanceTo(spot.localToWorld(new THREE.Vector3(0, f.ankle, 0))), `foot at ${speed} m/s`).toBeLessThan(0.06);
        }
      }
      const [a, b] = [at(driver.head), at(mate.head)];
      expect(a.distanceTo(b)).toBeGreaterThan(0.45); // side by side, or one behind: never in one another
      driver.root.removeFromParent();
      mate.root.removeFromParent();
    }
  });
});

it('one who comes along sits sideways in the wagon, behind the driver, and beside the driver in the car', () => {
  const [w, c] = [wagon(), car()];
  for (const m of [w, c]) { m.update({ time: 0, dt: 0, speed: 0 }); m.root.updateMatrixWorld(true); }
  expect(w.mate.sideways).toBe(true);
  expect(at(w.mate.at).z).toBeLessThan(at(w.seat).z - 0.4);
  expect(c.mate.sideways).toBe(false);
  expect(Math.abs(at(c.mate.at).z - at(c.seat).z)).toBeLessThan(0.15);
  expect(at(c.mate.at).x * at(c.seat).x).toBeLessThan(0);
});
