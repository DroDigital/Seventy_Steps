/**
 * The lantern in the limb that has taken it (docs/OUTSIDENESS.md 7.1: "The left arm hangs, and it is they that hold the lantern"): one of the
 * six goes to it where it hangs at his belt, takes it, and holds it out on his left, higher than he ever had it and well clear of him. Where
 * it is held is measured: from either camera and from half a turn about him none of the others ever comes before the flame
 * (tests/playerGrowth.test.ts). Both in the world (growthViews.ts) and on show in a menu (growthShown.ts).
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import type { Growth, GrowthState } from './playerGrowth';

/** Where they hold it: from the middle of his back, toward his left, up and ahead, metres; how long the limb takes to it, and to bring it up, seconds; and which limb it is. */
export const HELD = { at: [0.6, 0.36, 0.12], to: 0.7, up: 1.1, limb: 4, round: 0.03, sag: 0.02, share: 0.8, eager: 1.15 } as const;

const [a, b, to] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** Leads the limb. `held`: 0 to 1 it goes to the lantern, 1 to 2 it brings it up. Before the limbs are laid. */
export function reachLantern(f: Figure, growth: Growth, s: GrowthState, held: number): void {
  const { lantern } = f;
  const own = growth.asks[HELD.limb];
  own.hold = lantern ? smooth(held) : 0;
  s.lamp = lantern ? smooth(held - 1) : 0;
  if (!lantern || held <= 0) return;
  const belt = (lantern.userData.belt ??= lantern.position.clone()) as THREE.Vector3; // (as mountSeats.ts keeps it)
  const yaw = f.root.rotation.y;
  const [left, over, ahead] = HELD.at;
  const sway = s.beat * 0.05;
  f.torso.getWorldPosition(to);
  const [x, y, z] = [left + sway * Math.sin(s.time - 0.5), over + sway * 0.6 * Math.sin(2 * s.time - 0.8), ahead - 0.12 * s.haste];
  to.x += x * Math.cos(yaw) + z * Math.sin(yaw);
  to.y = Math.max(to.y + y, s.floor + 0.42);
  to.z += -x * Math.sin(yaw) + z * Math.cos(yaw);
  f.torso.updateWorldMatrix(true, false);
  b.copy(belt).applyMatrix4(f.torso.matrixWorld);
  own.aim.copy(b).lerp(to, s.lamp);
  own.round = HELD.round;
  own.by.set(0, 1, 0);
  own.reach = HELD.eager;
}

/** ...and once the limb is where it is, the lantern is in it. After they are laid. */
export function hangLantern(f: Figure, growth: Growth, held: number): void {
  const { lantern } = f;
  if (!lantern || held < 1) return;
  growth.at(HELD.limb, HELD.share, a);
  a.y -= HELD.sag;
  lantern.position.copy(lantern.userData.belt as THREE.Vector3).lerp(f.torso.worldToLocal(a), smooth((held - 1) * 4));
  lantern.updateWorldMatrix(false, true);
}
