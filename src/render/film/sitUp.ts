/**
 * Someone who has slept for years sits up in their bed (2026-12-25): the head comes off the pillow first, the back curls after it, the hands push from beside the hips, and once
 * they are up the blanket lies in their lap and a hand goes to their eyes, or to the blanket. It begins as they lie (filmPoses.ts `lie`) and is carried to its end by one number.
 * Render only.
 */

import * as THREE from 'three';
import type { Actor } from './filmCast';
import { alive } from './filmLife';
import { during as ease } from './filmMotion';
import { armOf, bend, lean, legOf, lids, lie } from './filmPoses';
import { necks } from './necks';
import { hold, leanTo, spot, way, type V3 } from './filmReach';

/** `on`: the mattress's height in the sleeper's own metres; `up`: how far they have come; `turn`: where they look then; `shades`: a hand held up between their eyes and the light. */
export function sitUp(a: Actor, time: number, up: number, on: number, lapAt: number, seed: number, turn: number, shades = 0): void {
  const f = lie(a, time, on, seed, true);
  const joints = [f.root, f.body, f.torso, f.head, f.armR, f.armL, f.elbowR, f.elbowL, f.handR, f.handL, f.legR, f.legL, f.kneeR, f.kneeL, f.footR, f.footL];
  const lay = joints.map((j) => [j.position.clone(), j.quaternion.clone()] as const);
  const [first, rise, after] = [ease(up, 0, 0.35), ease(up, 0.12, 0.8), ease(up, 0.62, 1)];
  const back = (-Math.PI / 2) * (1 - rise) - 0.2 * rise + 0.1 * after;
  const tall = f.hip * f.root.scale.y; // (it is all of them that turns, as they lay: they are not made as broad as high, and turned at the hips they grew by a tenth at once)
  f.root.position.set(0, on + 0.13 - 0.01 * rise - tall * Math.cos(back), (f.hip - tall) * (1 - rise) - 0.2 * rise - tall * Math.sin(back));
  f.root.rotation.set(back, 0, 0);
  bend(f.body, [0, 0, 0.03 * Math.sin(seed * 5) * rise]);
  const curl = Math.sin(Math.PI * Math.min(1, up * 1.15)) * 0.34;
  bend(f.torso, [curl + 0.16 * after, 0.1 * Math.sin(seed * 3) * curl]);
  bend(f.head, [0.16 + 0.5 * first * (1 - rise) + 0.12 * after, turn * after, 0.08 * Math.sin(seed * 4) * after]);
  necks(a); // (before a hand goes to the eyes)
  const lap = (s: number): THREE.Vector3 => spot(a.place, s * 0.12, lapAt + 0.012, 0.12);
  leanTo(a, [['R', lap(-1)], ['L', lap(1)]], 0.5 * after);
  const lifted = ease(up, 0.42, 0.72); // the hands leave the bed as the back comes up over them
  for (const [side, s] of [['R', -1], ['L', 1]] as const) {
    const [leg, knee, foot] = legOf(f, side);
    lean(leg, [-(Math.PI / 2 + back) - 0.03 * rise, 0, s * 0.09], first);
    lean(knee, [0.05 + 0.06 * rise], first);
    lean(foot, [0.8, s * 0.25], first);
    const beds = (x: number, y: number, z: number): THREE.Vector3 => spot(a.place, x, y, z);
    const flat: V3 = [0, -1, 0];
    a.hands[side].shape('flat', 'loose', after);
    const [, elbow] = armOf(f, side);
    lean(elbow, [-0.3, 0, 0], first);
    hold(a, side, { at: beds(s * (0.3 - 0.06 * lifted), on + 0.045 + 0.13 * lifted, -0.25 - 0.06 * rise + 0.1 * lifted), palm: flat, along: way(a.place, s * 0.45, 0, 1), elbow: [-0.7, 0.1, -0.9], wrist: 1.2 }, ease(up, 0.02, 0.36) * (1 - after));
    const toEyes = (seed % 3 === 0 && side === 'R') || (seed % 3 === 1 && side === 'L');
    const joint = f.head;
    const before = 1 - after; // (it goes up before the breast, and not through it)
    if (toEyes) hold(a, side, { at: spot(joint, s * (0.03 + 0.25 * before), 0.15, 0.13 + 0.55 * before), palm: way(joint, 0, 0.1, -1), along: way(joint, -s * 0.5, 0.9, 0), elbow: [-0.8, -0.7, 0.3], wrist: 1 }, after);
    else hold(a, side, { at: lap(s), palm: flat, along: way(a.place, -s * 0.7, 0, 1), elbow: [-0.8, -0.5, -0.4] }, after);
    if (shades > 0 && side === 'R') {
      a.hands.R.shape('loose', 'open', shades);
      hold(a, 'R', { at: spot(joint, -0.13, 0.2, 0.27), palm: way(joint, 0.15, 0.2, 1), along: way(joint, 0.5, 0.85, 0.1) }, shades);
    }
  }
  const own = ease(up, 0, 0.12); // (out of the place they lay in)
  if (own < 1) {
    for (const [i, j] of joints.entries()) {
      j.position.lerp(lay[i][0], 1 - own);
      j.quaternion.slerp(lay[i][1], 1 - own);
    }
  }
  lids(a, 0.12 + 0.6 * (1 - first));
  alive(a, time, seed, { head: after });
}
