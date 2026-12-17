/** Reconstruct a travelling gait in the root frame. Keep the clip's upper body,
 * phase and contact cadence. The knees solve against the actual segment lengths. */
import * as THREE from 'three';
import type { Figure } from './figures';
import { blendAt, cadence, type Ground } from './gait';

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const tau = Math.PI * 2;
const hip = new THREE.Vector3();
const targets = Array.from({ length: 2 }, () => ({ ankle: new THREE.Vector3(), yaw: 0, pitch: 0, bank: 0 }));
const hinge = new THREE.Quaternion(),
  inverse = new THREE.Quaternion(),
  plane = new THREE.Quaternion(),
  thigh = new THREE.Quaternion(),
  foot = new THREE.Quaternion();
const angles = new THREE.Euler(0, 0, 0, 'ZXY');
const axisX = new THREE.Vector3(1, 0, 0);
const axisY = new THREE.Vector3(0, 1, 0);

/** The boot travels at ground speed through contact, including the instant
 * either side. The two end tangents die away faster on a short shuffle, so
 * the foot can change direction under the body without crossing its mate. */
function sweep(t: number, stance: number, u: number, brake: number) {
  const turn = (1 - u) * u ** brake - u * (1 - u) ** brake;
  return stance * (0.5 + u * u * (3 - 2 * u)) - Math.min(t, stance) + (1 - stance) * turn;
}

/** Give up the tilt at a step or ledge. */
function grade(rise: number) {
  return Math.atan2(rise, 0.14) * (1 - smoothstep(Math.abs(rise), 0.05, 0.1));
}

export function travel(f: Figure, speed: number, stride: number, ground?: Ground, side = 0, forward = 1) {
  const { stride: amount, run, sprint } = blendAt(speed);
  if (!amount) return;
  const phase = (((stride / tau) % 1) + 1) % 1;
  const length = Math.min(3.24, speed / cadence(speed));
  const lateral = Math.abs(side);
  const ahead = Math.max(0, forward);
  const retreat = Math.max(0, -forward);
  // A backpedal takes weight on the toes. A lateral shuffle lifts the
  // trailing foot earlier, with enough room to bring the leading one in.
  const straight = lerp(Math.min(0.54, 0.74 / Math.max(1, length)), 0.31 - 0.05 * sprint, run);
  const onFoot = straight * (1 - 0.2 * retreat);
  const reachAcross = 0.295 + 0.084 * run;
  // Soft limit on the distance covered while planted. As the heading
  // changes, shorten the contact rather than slowing a planted boot.
  const stance = onFoot / (1 + ((onFoot * length * lateral) / reachAcross) ** 4) ** 0.25;
  const width = 0.089 - 0.015 * run + lateral * (0.5 * stance * length + 0.015 * run);
  const a = f.thigh,
    b = f.shin - f.ankle;
  const cycle = Math.cos(2 * tau * (phase - 0.14 * run));
  // Rise over the supporting boot at a walk. At speed, compress on landing
  // and rise in the flight between contacts.
  const height = lerp(0.884 - 0.016 * cycle, 0.848 - 0.01 * sprint - (0.015 + 0.003 * sprint) * cycle, run);
  const transfer = -(1 - 0.6 * run) * 0.021 * Math.sin(tau * (phase + 0.02));
  f.body.position.x = lerp(f.body.position.x, transfer, amount);
  f.body.position.y = lerp(f.body.position.y, height - 0.022 * (lateral + retreat), amount);
  let meanGrade = 0;
  for (let i = 0; i < 2; i++) {
    const sign = 2 * i - 1;
    const target = targets[i];
    const t = (phase + 0.5 * i) % 1;
    const u = Math.max(0, (t - stance) / (1 - stance));
    const across = length * side * sweep(t, stance, u, 11);
    const step = length * (sweep(t, stance, u, 5 + 2 * run + 2 * sprint) - ahead * stance * (0.05 + 0.05 * run + 0.022 * sprint));
    const lift = Math.sin(Math.PI * u) ** 2;
    const toe = smoothstep(t, 0.69 * stance, stance + 0.075) * (1 - smoothstep(u, 0.11, 0.70));
    const heel = 1 - smoothstep(t, 0, 0.085) + smoothstep(u, 0.72, 1);
    const pitch =
      ahead * ((0.46 + 0.45 * run) * toe - (0.16 - 0.05 * run) * heel) +
      retreat * (0.22 * heel - 0.18 * toe) +
      0.09 * lateral * toe;
    const clearance = lift * (0.052 + run * (0.07 + 0.066 * ahead + 0.048 * sprint)) * (1 + 0.32 * run * ahead * Math.cos(Math.PI * u));
    const yaw = side * 0.18 + sign * (0.05 - 0.02 * run + 0.1 * lateral + 0.055 * lift);
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    // Pivot about the planted edge rather than rotating through the floor.
    // These are the heel and ball offsets from the fitted ankle, in metres.
    const edge = pitch > 0 ? 0.195 : -0.06;
    const sin = Math.sin(pitch), cos = Math.cos(pitch);
    const roll = edge * (1 - cos) + f.ankle * sin;
    // A recovering boot swings around the supporting leg.
    const x = sign * (width + 0.025 * lift) + across + roll * sy;
    const z = step * forward + sign * 0.055 * side + roll * cy - 0.052 * lateral * lift;
    const floor = ground?.(x, z) ?? 0;
    // Read the slope along and across the actual boot; free it in the air.
    const contact = 1 - smoothstep(clearance, 0, 0.07);
    const incline = ground ? grade(ground(x + sy * 0.14, z + cy * 0.14) - floor) : 0;
    const bank = ground ? grade(ground(x + cy * 0.14, z - sy * 0.14) - floor) : 0;
    const y = f.hip - a - b + edge * sin - f.ankle * (1 - cos) + clearance;
    hip.copy((i ? f.legL : f.legR).position).applyQuaternion(f.body.quaternion).add(f.body.position);
    target.ankle.set(x, y + floor, z).sub(hip);
    target.yaw = yaw;
    target.pitch = pitch - contact * incline;
    target.bank = contact * bank;
    // Leave enough bend to reach the lower foothold on a grade. Use the
    // average grade over both feet to avoid pumping the hips each step.
    meanGrade += 0.5 * Math.hypot(incline, bank);
  }

  const sink = amount * Math.min(0.08, 0.26 * meanGrade);
  f.body.position.y -= sink;
  inverse.copy(f.body.quaternion).invert();
  for (let i = 0; i < 2; i++) {
    const { ankle, pitch, yaw, bank } = targets[i];
    const leg = i ? f.legL : f.legR,
      knee = i ? f.kneeL : f.kneeR,
      boot = i ? f.footL : f.footR;
    // Bend toward the toes as the pelvis turns independently above them.
    ankle.y += sink;
    ankle.applyAxisAngle(axisY, -yaw);
    // Soften the last few centimetres of extension, keeping a slight knee bend.
    const reach = ankle.length();
    const d = clamp(reach - 0.009 * Math.log1p(Math.exp((reach - (a + b - 0.005)) / 0.009)), 0.17, a + b - 0.004);
    const bend = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1));
    const tilt = Math.atan2(ankle.x, -ankle.y);
    const swing = -Math.atan2(ankle.z, Math.hypot(ankle.x, ankle.y)) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
    thigh.setFromEuler(angles.set(swing, 0, tilt, 'ZXY'));
    hinge.setFromAxisAngle(axisX, bend);
    knee.quaternion.slerp(hinge, amount);
    // Remove the leg's bend from the desired sole angle in the yawed plane.
    hinge.premultiply(thigh).invert();
    foot.setFromEuler(angles.set(pitch, 0, bank, 'XYZ')).premultiply(hinge);
    thigh.premultiply(plane.setFromAxisAngle(axisY, yaw)).premultiply(inverse);
    leg.quaternion.slerp(thigh, amount);
    boot.quaternion.slerp(foot, amount);
    f.skirt[i].quaternion.slerp(leg.quaternion, 0.94 * amount);
  }
}
