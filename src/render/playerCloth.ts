/** Four strips of the investigator's coat, pinned to the animated skirt bones.
 * Each has a stiffer upper fold and a lighter hem. Local spring angles preserve
 * segment lengths. World-space drag and gravity act on the moving rest pose. */
import * as THREE from 'three';
import type { Figure } from './figures';
import { COAT_FOLDS } from './coatFolds';

const { clamp } = THREE.MathUtils;
const v = () => new THREE.Vector3();
const spring = () => ({ angle: 0, speed: 0 });
type Spring = ReturnType<typeof spring>;

// Bilinear lookup of the NeDO equilibrium for one fold. The same trained
// optimizer serves all four panels, mirrored into their own outward frames.
export function coatFold(load: number, intrusion: number, link: 0 | 1) {
  const x = clamp((load + 20) / 4, 0, 13);
  const y = clamp(intrusion / 0.02, 0, 2);
  const i = Math.min(12, Math.floor(x)), j = Math.min(1, Math.floor(y));
  const k = 2 * i + link;
  const a = COAT_FOLDS[j], b = COAT_FOLDS[j + 1];
  const lo = a[k] + (x - i) * (a[k + 2] - a[k]);
  const hi = b[k] + (x - i) * (b[k + 2] - b[k]);
  return (lo + (y - j) * (hi - lo)) * 1e-6;
}

function integrate(s: Spring, torque: number, stiffness: number, damping: number, min: number, max: number, h: number) {
  s.speed += (torque - stiffness * s.angle - damping * s.speed) * h;
  s.angle = clamp(s.angle + s.speed * h, min, max);
  if ((s.angle === min && s.speed < 0) || (s.angle === max && s.speed > 0)) s.speed = 0;
}

/** One solver per actor. Call once after pose blending and placement, never per draw call. */
export function createPlayerCloth(f: Figure) {
  if (!f.skin?.fitted || f.character !== 'player') return;
  const skin = f.skin;
  const bone = (name: string) => skin.bones[skin.names.indexOf(name)];
  const spine = bone('spine');
  const shoulders = [bone('clavicleR'), bone('clavicleL')];
  const panels = ['R', 'L'].flatMap((side, i) =>
    ['Front', 'Back'].map((face, j) => {
      const name = 'coat' + face + side;
      const upper = bone(name);
      return {
        parent: f.skirt[i],
        leg: i ? f.legL : f.legR,
        upper,
        hem: bone(name + 'Hem'),
        side: i ? 1 : -1,
        front: j ? -1 : 1,
        rest: upper.position.clone().add(new THREE.Vector3(0, -0.335, 0)),
        last: v(),
        velocity: v(),
        x: spring(),
        z: spring(),
        tipX: spring(),
        tipZ: spring(),
      };
    }),
  );
  const point = v(),
    velocity = v(),
    drive = v(),
    down = v(),
    arm = v(),
    origin = v();
  const inverse = new THREE.Quaternion(),
    identity = new THREE.Quaternion();
  let timeWas = -Infinity,
    measured = false,
    frozen = false;
  return (time: number, paused = false, sheltered = false) => {
    const dt = time - timeWas;
    if (dt === 0) return;
    timeWas = time;
    if (paused) {
      frozen = true;
      return;
    }
    f.body.getWorldPosition(point);
    const reset = !(dt > 0 && dt <= 0.125) || point.distanceToSquared(origin) > 2.25;
    origin.copy(point);
    const steps = reset ? 0 : Math.ceil(dt * 180);
    const h = steps ? dt / steps : 0;
    for (const panel of panels) {
      const { parent, upper, hem, rest, last, side, front, x, z, tipX, tipZ } = panel;
      parent.updateWorldMatrix(true, false);
      point.copy(rest).applyMatrix4(parent.matrixWorld);
      parent.getWorldQuaternion(inverse).invert();
      down.set(0, -1, 0).applyQuaternion(inverse);
      if (reset) {
        for (const s of [x, z, tipX, tipZ]) s.angle = s.speed = 0;
      }
      if (reset || frozen) velocity.set(0, 0, 0);
      else velocity.subVectors(point, last).divideScalar(dt);
      last.copy(point);
      // A stop carries the cloth forward. Limit abrupt motion from a roll or mount.
      if (measured && !frozen && !reset) drive.subVectors(velocity, panel.velocity).divideScalar(dt).clampLength(0, 32);
      else drive.set(0, 0, 0);
      drive.multiplyScalar(-0.65).addScaledVector(velocity, -3.6).applyQuaternion(inverse);
      panel.velocity.copy(velocity);
      drive.addScaledVector(down, 9.81);
      if (!sheltered) drive.x += 0.52 * Math.sin(2.3 * time + front * 0.4) + 0.24 * Math.sin(4.1 * time + side);
      // Limit inward travel against the thigh. Opposite panels may flare out
      // farther, with the tip lagging the load taken by the upper fold.
      // Measure the thigh in the animated coat frame. The layer over a
      // raised leg lifts at the knee while the hem can still hang down.
      const offset = arm.set(0, -0.27, 0).applyQuaternion(panel.leg.quaternion)
        .add(panel.leg.position).applyQuaternion(inverse.copy(parent.quaternion).invert());
      const intrusion = clamp(front * offset.z, 0, 0.04);
      const tx = drive.z * front;
      const fold = coatFold(tx, intrusion, 0);
      const tip = coatFold(tx, intrusion, 1);
      const tz = clamp(drive.x * side, -20, 26);
      for (let i = 0; i < steps; i++) {
        integrate(x, 315 * fold, 315, 24, -0.055, 0.36, h);
        integrate(z, tz * 2.2, 360, 24, -0.05, 0.17, h);
        integrate(tipX, 156 * tip + 36 * x.angle - 2.4 * x.speed, 156, 14, -0.12, 0.38, h);
        integrate(tipZ, tz * 1.4 + 30 * z.angle - 2 * z.speed, 195, 15, -0.065, 0.19, h);
      }
      upper.rotation.set(-front * x.angle, 0, side * z.angle);
      hem.rotation.set(-front * tipX.angle, 0, side * tipZ.angle);
    }
    measured = !reset && !frozen;
    frozen = false;

    // Distribute twist through the lower back and lift each collar as its
    // arm rises. These deformation bones leave the hand and head tracks intact.
    spine.quaternion.copy(f.torso.quaternion).invert().slerp(identity, 0.68);
    const breath = Math.sin(time * 1.64 + 0.14 * Math.sin(0.63 * time));
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      arm.set(0, -1, 0).applyQuaternion((i ? f.armL : f.armR).quaternion);
      shoulders[i].rotation.set(0, -side * 0.095 * arm.z, side * (0.071 * (1 + arm.y) + 0.013 * breath));
    }
  };
}
