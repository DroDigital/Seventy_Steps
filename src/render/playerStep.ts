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
  // Land closer to the hips at speed. Bring the recovering ankle through
  // early enough that the knee can fold instead of snapping straight behind.
  return length * (stance * lerp(0.45, 0.4, run) - t + u * u * (3 - 2 * u) + run * 0.025 * Math.sin(tau * u) * Math.sin(Math.PI * u) ** 2);
}

export function travel(f: Figure, speed: number, stride: number, ground?: Ground, side = 0, forward = 1) {
  const { stride: amount, run, sprint } = blendAt(speed);
  if (!amount) return;
  const phase = (((stride / tau) % 1) + 1) % 1;
  const length = Math.min(3.24, speed / cadence(speed));
  const stance = lerp(Math.min(0.54, 0.74 / Math.max(1, length)), 0.31 - 0.05 * sprint, run);
  const a = f.thigh,
    b = f.shin - f.ankle;
  const cycle = Math.cos(2 * tau * (phase - 0.14 * run));
  // Rise over the supporting boot at a walk. At speed, compress on landing
  // and rise in the flight between contacts.
  const height = lerp(0.884 - 0.016 * cycle, 0.848 - 0.01 * sprint - (0.015 + 0.003 * sprint) * cycle, run);
  const transfer = -(1 - 0.6 * run) * 0.021 * Math.sin(tau * (phase + 0.02));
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
    const toe = smoothstep(t, 0.69 * stance, stance + 0.075) * (1 - smoothstep(u, 0.11, 0.70));
    const heel = 1 - smoothstep(t, 0, 0.085) + smoothstep(u, 0.72, 1);
    // On a retreat the forefoot takes weight first. A side step lands flatter.
    const pitch =
      Math.max(0, forward) * ((0.46 + 0.45 * run) * toe - (0.16 - 0.05 * run) * heel) +
      Math.max(0, -forward) * (0.22 * heel - 0.14 * toe) +
      0.09 * Math.abs(side) * toe;
    const clearance = lift * (0.052 + run * (0.136 + 0.048 * sprint)) * (1 + 0.42 * run * Math.cos(Math.PI * u));
    // Shorten the inward half of a sidestep so the boots cannot cross.
    const across = step * side * sign;
    const width = lerp(0.089 - 0.015 * run, 0.143, Math.abs(side));
    const x = sign * (width + (across < 0 ? 0.086 * Math.tanh(across / 0.086) : across * 0.8));
    // Pivot about the planted edge rather than rotating through the floor.
    // These are the heel and ball offsets from the fitted ankle, in metres.
    const edge = pitch > 0 ? 0.195 : -0.06;
    const sin = Math.sin(pitch), cos = Math.cos(pitch);
    const roll = edge * (1 - cos) + f.ankle * sin;
    const z = step * forward + sign * 0.055 * side + roll;
    const floor = ground?.(x, z) ?? 0;
    // The rolling sole follows a local slope during stance only. A stair edge
    // should not tip the boot vertically, so reject large height changes.
    const rise = ground ? ground(x, z + 0.14) - floor : 0;
    const slope =
      Math.atan2(rise, 0.14) * (1 - smoothstep(Math.abs(rise), 0.05, 0.1)) * (1 - smoothstep(u, 0, 0.2) + smoothstep(u, 0.8, 1));
    const y = f.hip - a - b + edge * sin - f.ankle * (1 - cos) + clearance;
    hip.copy(leg.position).applyQuaternion(f.body.quaternion).add(f.body.position);
    ankle
      .set(x, y + floor, z)
      .sub(hip)
      .applyQuaternion(inverse);
    // Soften the last few centimetres of extension, keeping a slight knee bend.
    const reach = ankle.length();
    const d = clamp(reach - 0.009 * Math.log1p(Math.exp((reach - (a + b - 0.005)) / 0.009)), 0.17, a + b - 0.004);
    const bend = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1));
    const tilt = Math.atan2(ankle.x, -ankle.y);
    const swing = -Math.atan2(ankle.z, Math.hypot(ankle.x, ankle.y)) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
    thigh.setFromEuler(angles.set(swing, 0, tilt, 'ZXY'));
    leg.quaternion.slerp(thigh, amount);
    knee.quaternion.slerp(foot.setFromAxisAngle(axisX, bend), amount);
    foot.setFromEuler(angles.set(pitch - slope, side * 0.18 + sign * (0.035 - 0.02 * run), 0, 'YXZ'));
    foot.premultiply(inverse).premultiply(thigh.multiply(hinge.setFromAxisAngle(axisX, bend)).invert());
    boot.quaternion.slerp(foot, amount);
    f.skirt[i].quaternion.slerp(leg.quaternion, 0.94 * amount);
  }
}
