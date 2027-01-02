/** The camera while something far taller than he is has the investigator in its hands (2027-01-02, docs/AFFLICTIONS.md §5; systems/heldView.ts): off it, and looking past him at it. */

import { describe, expect, it } from 'vitest';
import { wrapAngle, yawOf } from '../src/core/geom';
import { CAMERA_MODES } from '../src/data/cameraModes';
import { HOLD } from '../src/data/grips';
import { REALITY } from '../src/data/tuning';
import { setCameraMode } from '../src/systems/camera';
import { spawnCreature } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { emptyInput } from '../src/core/input';
import { caught, through } from './holdHelpers';

type Scene = ReturnType<typeof caught>;
const toward = ({ g, by }: Scene): number => {
  const [me, it] = [g.player.id, by].map((e) => g.ecs.c.transform.get(e)!.pos);
  return yawOf(it.x - me.x, it.z - me.z);
};
const BASE = CAMERA_MODES.shoulder.distance;

describe('the camera while he is held', () => {
  it('draws back from a horror as tall as a house and comes round to look past him at it, and hangs where it did once he is out of its hands', () => {
    for (const grab of ['cthulhu_seize', 'colossus_grasp', 'hydra_clasp']) {
      const s = caught(grab);
      const rig = s.g.camera;
      setCameraMode(rig, 'shoulder');
      rig.yaw = rig.prevYaw = wrapAngle(toward(s) + 2.9); // (with its back to the lens)
      let [t, still, longest] = [0, 0, 0];
      through(s, undefined, () => {
        if (!s.g.player.held) return;
        t++;
        const off = Math.abs(wrapAngle(rig.yaw - toward(s)));
        if (off < HOLD.view.aside + 0.1) still++;
        longest = Math.max(longest, rig.dist);
        if (t > 60) expect(off, `${grab}: it looks at what has him`).toBeLessThan(HOLD.view.aside + 0.1);
      });
      expect(still, grab).toBeGreaterThan(60);
      expect(longest, `${grab}: it draws back`).toBeGreaterThan(BASE + 0.85 * HOLD.view.back);
      for (let i = 0; i < 150; i++) stepGame(s.g, emptyInput());
      expect(rig.dist, grab).toBeLessThan(BASE + 0.1);
    }
  });

  it('is the hand\'s to turn within that', () => {
    const big = caught('cthulhu_seize');
    setCameraMode(big.g.camera, 'shoulder');
    big.g.camera.yaw = big.g.camera.prevYaw = toward(big);
    stepGame(big.g, { ...emptyInput(), lookX: -0.5 });
    expect(wrapAngle(big.g.camera.yaw - toward(big))).toBeCloseTo(0.5, 1);
  });

  it('steps to the side of the two of them, locked on or not, where one of his own height has him: its hands are seen on him, and not his back', () => {
    for (const grab of ['deep_drag', 'blackman_choke', 'corpse_seize']) for (const locked of [true, false]) {
      const s = caught(grab);
      const rig = s.g.camera;
      setCameraMode(rig, 'shoulder');
      rig.yaw = rig.prevYaw = toward(s);
      s.g.lock.target = locked ? s.by : null;
      for (let i = 0; i < 45; i++) stepGame(s.g, emptyInput());
      expect(s.g.player.held).toBeTruthy();
      expect(wrapAngle(rig.yaw - toward(s)), `${grab} ${locked}`).toBeGreaterThan(HOLD.view.beside[0] - 0.1);
      expect(wrapAngle(rig.yaw - toward(s)), `${grab} ${locked}`).toBeLessThan(HOLD.view.beside[0] + 0.25);
      expect(rig.dist, grab).toBeLessThan(BASE + 0.05);
      if (!locked) continue;
      through(s);
      for (let i = 0; i < 45; i++) stepGame(s.g, emptyInput());
      expect(Math.abs(wrapAngle(rig.yaw - toward(s))), `${grab}: and back onto it`).toBeLessThan(0.15);
    }
    const s = caught('deep_drag'); // from behind what has him, where its back or its wings hide him, it comes round as well; and between the two it is left alone
    setCameraMode(s.g.camera, 'shoulder');
    s.g.camera.yaw = s.g.camera.prevYaw = wrapAngle(toward(s) + 2.9);
    for (let i = 0; i < 45; i++) stepGame(s.g, emptyInput());
    expect(Math.abs(wrapAngle(s.g.camera.yaw - toward(s)))).toBeLessThan(HOLD.view.beside[1] + 0.1);
    const yaw = (s.g.camera.yaw = s.g.camera.prevYaw = wrapAngle(toward(s) + 1.1));
    for (let i = 0; i < 20; i++) stepGame(s.g, emptyInput());
    expect(wrapAngle(s.g.camera.yaw - yaw)).toBeCloseTo(0, 1);
  });

  it('looks at what has him though the lock is on another, and goes back to that one once he is out of its hands', () => {
    for (const [grab, other] of [['hydra_clasp', 'father_dagon'], ['cthulhu_seize', 'star_spawn'], ['deep_drag', 'deep_one']] as const) {
      const s = caught(grab);
      const { g } = s;
      setCameraMode(g.camera, 'shoulder');
      const [me, it] = [g.ecs.c.transform.get(s.me)!.pos, g.ecs.c.transform.get(s.by)!.pos];
      const by2 = spawnCreature(g, other, { x: 2 * me.x - it.x, z: me.z + 7, yaw: Math.PI })!; // (right behind him: the lens, looking there, would hang within a giant)
      expect(by2, other).toBeDefined();
      g.ecs.c.brain.delete(by2);
      g.lock.target = by2;
      g.camera.yaw = g.camera.prevYaw = wrapAngle(toward(s) + Math.PI);
      let t = 0;
      through(s, undefined, () => {
        if (!g.player.held || ++t < 60) return;
        expect(Math.abs(wrapAngle(g.camera.yaw - toward(s))), grab).toBeLessThan(Math.max(HOLD.view.aside, HOLD.view.beside[1]) + 0.15);
        expect(Math.hypot(g.camera.pos.x - it.x, g.camera.pos.z - it.z), `${grab}: outside what has him`).toBeGreaterThan(g.ecs.c.body.get(s.by)!.radius + 1);
      });
      expect(t, grab).toBeGreaterThan(60);
      if (g.lock.target !== by2) continue; // (flung out of its reach)
      for (let i = 0; i < 90; i++) stepGame(g, emptyInput());
      const [a, b] = [s.me, by2].map((e) => g.ecs.c.transform.get(e)!.pos);
      if (g.lock.target === by2) expect(Math.abs(wrapAngle(g.camera.yaw - yawOf(b!.x - a!.x, b!.z - a!.z))), `${grab}: and back onto it`).toBeLessThan(0.3);
    }
  });

  it('keeps the lens out of a flood it would look up through', () => {
    const s = caught('hydra_clasp');
    const { g } = s;
    setCameraMode(g.camera, 'shoulder');
    g.lock.target = s.by; // (so tall a one has the lens as low as it goes)
    const at = g.ecs.c.transform.get(s.me)!.pos;
    let least = Infinity;
    through(s, undefined, () => {
      Object.assign(g.reality, { flood: 1, floodAt: { x: at.x, y: at.y, z: at.z, radius: 40 } });
      if ((g.player.held?.pose.t ?? 0) > 5) least = Math.min(least, g.camera.pos.y);
    });
    expect(least).toBeGreaterThan(at.y - 0.1 + REALITY.floodDepth);
    expect(least).toBeLessThan(at.y + REALITY.floodDepth + 0.3);
  });
});
