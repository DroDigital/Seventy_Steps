/**
 * What swings across a way (2026-12-31): each dungeon's own (bladeModels.ts), drawn where the simulation has it, to the hand: half a metre every way from the middle
 * of what strikes. It says where it goes by itself: its smear on the air, the dust it drags after it off the floor at the bottom of every pass, and the grit
 * its weight shakes out of the pivot as it stands and turns. Render only.
 */

import * as THREE from 'three';
import { BLADE_LOOK } from '../../data/trapLooksHeavy';
import { bladeAt } from '../../systems/dungeonTraps';
import { unitXZ } from '../../systems/trapHits';
import { BLADES, type BladeFrame } from './bladeModels';
import type { MakeTrap } from './made';
import { smear, toWall } from './sway';
import { bits, dust, dustOf } from './trapFx';

const B = BLADE_LOOK;

export const makeBlades: MakeTrap = (l, s) => {
  const { p } = l;
  const root = new THREE.Group();
  const way = unitXZ(p.from!, p.to!);
  const reach = way.len / 2;
  const high = p.top - p.at.y - B.pivot;
  const long = high - B.middle;
  const frame = new THREE.Group();
  frame.position.y = high;
  frame.rotation.y = Math.atan2(-way.z, way.x); // its x along the swing
  const [still, arm] = [new THREE.Group(), new THREE.Group()];
  frame.add(still, arm);
  root.add(frame);
  const f: BladeFrame = { still, arm, long, over: B.pivot, seed: s.seed % 97, walls: [toWall(l, s, p.at, { x: -way.x, z: -way.z }, 2.6), toWall(l, s, p.at, way, 2.6)] };
  const pose = BLADES[p.form as keyof typeof BLADES](f);
  const trail = smear(long - 0.46, long + 0.46, B.smear.span, B.smear.tone);
  arm.add(trail.mesh);
  const roof = dustOf(s.kit.wall);
  let [was, speed] = [0, 0];
  return {
    root,
    step(m) {
      const { swing } = bladeAt(s.g, p);
      const on = Math.sign(swing - was);
      const quick = Math.sqrt(Math.max(0, 1 - swing * swing)) * on;
      const angle = Math.asin(THREE.MathUtils.clamp((swing * reach) / long, -0.95, 0.95));
      arm.rotation.z = angle;
      pose(angle, quick, m.time, m.dt);
      trail.set(B.smear.there * Math.max(0, Math.abs(quick) - 0.35) / 0.65, on);
      if (m.near && m.dt > 0) {
        if (Math.sign(swing) !== Math.sign(was)) { // the bottom of its pass
          const at = { x: p.at.x, y: p.at.y + 0.04, z: p.at.z };
          s.felt(at, B.felt.by, B.felt.reach);
          for (let i = 0; i < B.wake.puffs; i++) {
            const k = (i - 1) * 0.3;
            dust(s.particles, { x: at.x + way.x * k, y: at.y, z: at.z + way.z * k }, { n: 2, r: 0.22, out: 0.15, up: 0.3, size: 0.24, alpha: 0.26, life: 1.1, color: s.dust, way: { x: way.x * on * B.wake.ahead, y: 0.1, z: way.z * on * B.wake.ahead } });
          }
          bits(s.particles, at, { n: B.wake.grit, r: 0.3, out: 0.3, up: 0.7, size: 0.018, color: s.dust, way: { x: way.x * on * B.wake.ahead, y: 0, z: way.z * on * B.wake.ahead } });
        }
        if (speed && on && on !== speed) { // it stands, and turns: its weight comes on the pivot
          const at = { x: p.at.x, y: p.at.y + high - 0.1, z: p.at.z };
          dust(s.particles, at, { n: B.ends.puffs, r: 0.3, out: 0.12, up: -0.3, size: 0.16, alpha: 0.24, life: 1.4, sink: 0.5, color: roof });
          bits(s.particles, at, { n: B.ends.grit, r: 0.3, out: 0.15, up: 0.1, size: 0.02, color: roof, floor: p.at.y, life: 2 });
        }
      }
      if (on) speed = on;
      was = swing;
    },
    drop: () => trail.drop(),
  };
};
