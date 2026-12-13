/** Reconstruct a travelling gait in the root frame. Keep the clip's upper body,
 * phase and contact cadence. The knees solve against the actual segment lengths. */
import * as THREE from 'three';
import type { Figure } from './figures';
import { blendAt, cadence, type Ground } from './gait';

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const tau = Math.PI * 2;
const hip = new THREE.Vector3(),
  ankle = new THREE.Vector3();
const hinge = new THREE.Quaternion(),
  inverse = new THREE.Quaternion(),
  thigh = new THREE.Quaternion(),
  foot = new THREE.Quaternion();
const angles = new THREE.Euler(0, 0, 0, 'ZXY');
const axisX = new THREE.Vector3(1, 0, 0);

/** Cubic Hermite with matching velocity either side of the planted interval. */
function sweep(t: number, stance: number, length: number, run: number) {
  const u = Math.max(0, (t - stance) / (1 - stance));
  // The heel trails a little longer on a run, before the knee comes through.
  return length * (stance * 0.48 - t + u * u * (3 - 2 * u) - run * 0.062 * Math.sin(Math.PI * u) ** 2);
}

export function travel(f: Figure, speed: number, stride: number, ground?: Ground, side = 0, forward = 1) {
  const { stride: amount, run, sprint } = blendAt(speed);
  if (!amount) return;
  const phase = (((stride / tau) % 1) + 1) % 1;
  const length = Math.min(3.24, speed / cadence(speed));
  const stance = lerp(Math.min(0.54, 0.74 / Math.max(1, length)), 0.295 - 0.048 * sprint, run);
  const a = f.thigh,
    b = f.shin - f.ankle;
  const cycle = Math.cos(2 * tau * (phase - 0.125 * run));
  // Rise over the supporting boot at a walk. At speed, compress on landing
  // and rise in the flight between contacts.
  const height = lerp(0.864 - 0.023 * cycle, 0.836 - 0.017 * sprint - 0.027 * cycle, run);
  const transfer = -(1 - 0.6 * run) * 0.027 * Math.sin(tau * (phase + 0.02));
  f.body.position.x = lerp(f.body.position.x, transfer, amount);
  f.body.position.y = lerp(f.body.position.y, height, amount);
  inverse.copy(f.body.quaternion).invert();
  for (let i = 0; i < 2; i++) {
    const sign = 2 * i - 1;
    const leg = i ? f.legL : f.legR,
      knee = i ? f.kneeL : f.kneeR,
      boot = i ? f.footL : f.footR;
    const t = (phase + 0.5 * i) % 1;
    const u = Math.max(0, (t - stance) / (1 - stance));
    const step = sweep(t, stance, length, run);
    const lift = Math.sin(Math.PI * u) ** 2;
    const toe = smoothstep(t, 0.72 * stance, stance + 0.06) * (1 - smoothstep(u, 0.07, 0.63));
    const heel = 1 - smoothstep(t, 0, 0.085) + smoothstep(u, 0.72, 1);
    // On a retreat the forefoot takes weight first. A side step lands flatter.
    const pitch =
      Math.max(0, forward) * ((0.35 + 0.31 * run) * toe - (0.16 - 0.05 * run) * heel) +
      Math.max(0, -forward) * (0.22 * heel - 0.14 * toe) +
      0.09 * Math.abs(side) * toe;
    const clearance = lift * (0.084 + run * (0.17 + 0.052 * sprint)) * (1 + 0.42 * run * Math.cos(Math.PI * u));
    // Shorten the inward half of a sidestep so the boots cannot cross.
    const across = step * side * sign;
    const x = sign * (0.109 + 0.034 * Math.abs(side) + (across < 0 ? 0.086 * Math.tanh(across / 0.086) : across * 0.8));
    const z = step * forward + sign * 0.055 * side;
    const floor = ground?.(x, z) ?? 0;
    // The rolling sole follows a local slope during stance only. A stair edge
    // should not tip the boot vertically, so reject large height changes.
    const rise = ground ? ground(x, z + 0.14) - floor : 0;
    const slope =
      Math.atan2(rise, 0.14) * (1 - smoothstep(Math.abs(rise), 0.05, 0.1)) * (1 - smoothstep(u, 0, 0.2) + smoothstep(u, 0.8, 1));
    const y = f.hip - a - b + 0.165 * Math.max(0, pitch) + 0.088 * Math.max(0, -pitch) + clearance;
    hip.copy(leg.position).applyQuaternion(f.body.quaternion).add(f.body.position);
    ankle
      .set(x, y + floor, z)
      .sub(hip)
      .applyQuaternion(inverse);
    // Soften the last few centimetres of extension, keeping a slight knee bend.
    const reach = ankle.length();
    const d = clamp(reach - 0.018 * Math.log1p(Math.exp((reach - (a + b - 0.006)) / 0.018)), 0.17, a + b - 0.004);
    const bend = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1));
    const tilt = Math.atan2(ankle.x, -ankle.y);
    const swing = -Math.atan2(ankle.z, Math.hypot(ankle.x, ankle.y)) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
    thigh.setFromEuler(angles.set(swing, 0, tilt, 'ZXY'));
    leg.quaternion.slerp(thigh, amount);
    knee.quaternion.slerp(foot.setFromAxisAngle(axisX, bend), amount);
    foot.setFromEuler(angles.set(pitch - slope, side * 0.22 + sign * 0.045, 0, 'YXZ'));
    foot.premultiply(inverse).premultiply(thigh.multiply(hinge.setFromAxisAngle(axisX, bend)).invert());
    boot.quaternion.slerp(foot, amount);
    f.skirt[i].quaternion.slerp(leg.quaternion, 0.94 * amount);
  }
}
