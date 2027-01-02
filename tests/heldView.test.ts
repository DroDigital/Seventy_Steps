/** The camera while something far taller than he is has the investigator in its hands (2027-01-02, docs/AFFLICTIONS.md §5; systems/heldView.ts): off it, and looking past him at it. */

import { describe, expect, it } from 'vitest';
import { wrapAngle, yawOf } from '../src/core/geom';
import { CAMERA_MODES } from '../src/data/cameraModes';
import { HOLD } from '../src/data/grips';
import { setCameraMode } from '../src/systems/camera';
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

  it('is the hand\'s to turn within that, and stays as it was for one of a man\'s height', () => {
    const big = caught('cthulhu_seize');
    setCameraMode(big.g.camera, 'shoulder');
    big.g.camera.yaw = big.g.camera.prevYaw = toward(big);
    stepGame(big.g, { ...emptyInput(), lookX: -0.5 });
    expect(wrapAngle(big.g.camera.yaw - toward(big))).toBeCloseTo(0.5, 1);

    const s = caught('deep_drag');
    setCameraMode(s.g.camera, 'shoulder');
    const yaw = (s.g.camera.yaw = s.g.camera.prevYaw = wrapAngle(toward(s) + 2.9));
    for (let i = 0; i < 40; i++) stepGame(s.g, emptyInput());
    expect(s.g.player.held).toBeTruthy();
    expect(s.g.camera.yaw).toBeCloseTo(yaw, 5);
    expect(s.g.camera.dist).toBeLessThan(BASE + 0.05);
  });
});
