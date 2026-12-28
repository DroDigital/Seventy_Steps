import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildFigure } from '../src/render/figures';
import { createMountViews } from '../src/render/mountViews';
import { pose } from '../src/render/poses';
import { SEATS, SITS } from '../src/render/riderPose';
import { STILL } from './figureSkinPoses';
import { createGame } from '../src/systems/game';

describe('mount presentation lifecycle', () => {
  it('seats the rider at the moving mount seat and reuses each model across summons', () => {
    const g = createGame(), scene = new THREE.Scene(), f = buildFigure('player');
    const view = createMountViews(scene, g);
    g.player.mount.active = 'chariot';
    for (let i = 0; i < 6; i++) { f.root.position.set(5, 0, 5); view.place(f, i / 10, 0.1); }
    const mount = scene.getObjectByName('mount-chariot')!;
    const seat = mount.getObjectByName('rider-seat-feet-origin')!;
    expect(f.root.position.distanceTo(seat.getWorldPosition(new THREE.Vector3()))).toBeLessThan(1e-6);
    g.player.mount.active = null;
    for (let i = 0; i < 6; i++) { f.root.position.set(5, 0, 5); view.place(f, 1 + i / 10, 0.1); }
    expect(mount.visible).toBe(false);
    expect(f.root.position.toArray()).toEqual([5, 0, 5]);
    g.player.mount.active = 'chariot'; f.root.position.set(7, 0, 9); view.place(f, 2, 0.1);
    expect(scene.getObjectByName('mount-chariot')).toBe(mount);
    expect(mount.position.toArray()).toEqual([7, 0, 9]);
  });

  it('folds onto the seat during the summon and absorbs the team’s stride through the elbows', () => {
    const g = createGame(), f = buildFigure('player');
    const view = createMountViews(new THREE.Scene(), g);
    g.player.mount.active = 'grey';
    const seated = SEATS.grey.top + SITS; // his hips on the cushion
    const tr = g.ecs.c.transform.get(g.player.id)!;
    tr.pos.z = tr.prev.z + 0.1;
    const takeSeat = (time: number, dt: number, cycle: number) => {
      g.player.mount.phase = cycle;
      pose(f, { ...STILL, time });
      const standing = f.body.position.y;
      view.place(f, time, dt);
      return { standing, height: f.body.position.y, elbow: f.elbowR.rotation.x };
    };
    const half = takeSeat(0.175, 0.175, 0);
    expect(half.height).toBeCloseTo((half.standing + seated) / 2, 6);
    const up = takeSeat(0.35, 0.175, 0.125);
    const down = takeSeat(0.48, 0.13, 0.375);
    expect(up.height - down.height).toBeGreaterThan(0.02);
    expect(down.elbow - up.elbow).toBeGreaterThan(0.08);
    g.player.mount.active = null;
    const descent = takeSeat(0.655, 0.175, 0.375);
    expect(descent.height).toBeCloseTo((descent.standing + down.height) / 2, 6); // (from where the stride last had him)
    g.ecs.c.actor.get(g.player.id)!.move = 'roll';
    const interrupted = takeSeat(0.67, 0.015, 0.375);
    expect(interrupted.height).toBe(interrupted.standing);
  });

  it('clears the model immediately on player death even when the hidden rider stops rendering', () => {
    const g = createGame(), scene = new THREE.Scene(), f = buildFigure('player');
    const view = createMountViews(scene, g);
    g.player.mount.active = 'chariot'; view.place(f, 0.1, 0.1);
    const mount = scene.getObjectByName('mount-chariot')!;
    expect(mount.visible).toBe(true);
    g.events.emit('Died', { entity: g.player.id, killer: null, at: { x: 0, y: 0, z: 0 } });
    expect(g.player.mount.active).toBe(null);
    expect(mount.visible).toBe(false);
  });
});
