/**
 * What hangs on the investigator and moves of itself (2026-12-22): the skirts of his coat, a cloth solved in the world about his legs (coatCloth.ts), the scarf's end on his chest
 * and the hat on his head, each on springs. Render only, and one for each figure: called once a frame, after he is posed, eased and placed.
 */
import * as THREE from 'three';
import { COAT, createCoat, dropCoat, LEG, stepCoat, type CoatFrame } from './coatCloth';
import type { Figure } from './figures';

const { clamp, smoothstep } = THREE.MathUtils;
const v = (): THREE.Vector3 => new THREE.Vector3();
interface Spring { angle: number; speed: number }
const spring = (): Spring => ({ angle: 0, speed: 0 });

function integrate(s: Spring, torque: number, stiffness: number, damping: number, min: number, max: number, h: number): void {
  s.speed += (torque - stiffness * s.angle - damping * s.speed) * h;
  s.angle = clamp(s.angle + s.speed * h, min, max);
  if ((s.angle === min && s.speed < 0) || (s.angle === max && s.speed > 0)) s.speed = 0;
}

/** His legs as the cloth meets them: the joint each length begins and ends at, how far ahead of the bone the flesh lies there, and how thick. */
const LEGS = (['R', 'L'] as const).flatMap((s) => [
  { from: `leg${s}`, ahead0: 0.008, r0: 0.104, to: `knee${s}`, ahead1: 0.018, r1: 0.092 },
  { from: `knee${s}`, ahead0: 0.018, r0: 0.092, to: `foot${s}`, ahead1: -0.004, r1: 0.066 },
] as const);

const [point, moved, along, hipsDown, axis] = [v(), v(), v(), v(), v()];
const swing = new THREE.Quaternion();

/** Something hung from a joint by its top, or set on one: it lags, swings and settles. */
interface Hung {
  joint: THREE.Object3D;
  last: THREE.Vector3;
  velocity: THREE.Vector3;
  x: Spring;
  z: Spring;
  lay(drive: THREE.Vector3, h: number): void;
}

/** One solver per actor. Call once after pose blending and placement, never per draw call. `floor`: what lies under him, when it is not the ground at his feet. */
export function createPlayerCloth(f: Figure): ((time: number, paused?: boolean, sheltered?: boolean, floor?: number) => void) | undefined {
  const skin = f.skin;
  const coat = skin?.coat;
  if (!skin?.fitted || !coat) return;
  const bone = (name: string): THREE.Object3D => skin.bones[skin.names.indexOf(name)];
  const cloth = createCoat(coat.rest);
  const cut = coat.rest.slice();
  const legs = new Float32Array(LEGS.length * LEG);
  const wind: [number, number, number] = [0, 0, 0];
  const fall: [number, number, number] = [0, -1, 0];
  const frame: CoatFrame = { cut, legs, floor: 0, fall, wind, time: 0 };

  const hung = (name: string, lay: (s: Hung, drive: THREE.Vector3, h: number) => void): Hung => {
    const s: Hung = { joint: bone(name), last: v(), velocity: v(), x: spring(), z: spring(), lay: (d, h) => lay(s, d, h) };
    return s;
  };
  const loose = [
    hung('hat', (s, d, h) => {
      integrate(s.x, d.z, 730, 34, -0.047, 0.047, h);
      integrate(s.z, -d.x, 730, 34, -0.036, 0.036, h);
    }),
    // the scarf's end lies on his chest: it can lift off it, not go into it
    hung('scarf0', (s, d, h) => {
      integrate(s.x, -3.4 * d.z, 260, 17, -0.5, 0.02, h);
      integrate(s.z, 2.8 * d.x, 240, 15, -0.3, 0.3, h);
    }),
    hung('scarf1', (s, d, h) => {
      integrate(s.x, -3.6 * d.z, 150, 11, -0.8, 0.03, h);
      integrate(s.z, 3 * d.x, 150, 10, -0.42, 0.42, h);
    }),
  ];
  const [drive, down, origin, inverse] = [v(), v(), v(), new THREE.Quaternion()];
  let [timeWas, measured, frozen] = [-Infinity, false, false];

  /** Where the cut has the cloth, and where his legs are, now. */
  function measure(): void {
    f.root.updateWorldMatrix(true, true);
    const { rest } = coat!;
    for (let i = 0; i < rest.length; i += 3) point.fromArray(rest, i).applyMatrix4((i / 3) % 5 ? f.body.matrixWorld : f.torso.matrixWorld).toArray(cut, i); // (the top row goes with the belt)
    const hips = f.body.matrixWorld.elements;
    hipsDown.set(-hips[4], -hips[5], -hips[6]).normalize();
    // upright it falls down; heels over head the turn he is in throws it along his legs, or it would hang about his ears and be about his waist when he is up again
    axis.set(0, -1, 0).lerp(hipsDown, smoothstep(1 + hipsDown.y, 0.12, 0.6)).normalize().toArray(fall);
    LEGS.forEach((l, i) => {
      const to = i * LEG;
      point.set(0, 0, l.ahead0).applyMatrix4(f[l.from].matrixWorld).toArray(legs, to);
      legs[to + 3] = l.r0;
      point.set(0, 0, l.ahead1).applyMatrix4(f[l.to].matrixWorld).toArray(legs, to + 4);
      legs[to + 7] = l.r1;
      // which way its left and its front are to the coat: his hips' own, swung as the leg is, whichever way the knee is turned
      along.setFromMatrixPosition(f[l.to].matrixWorld).sub(point.setFromMatrixPosition(f[l.from].matrixWorld)).normalize();
      swing.setFromUnitVectors(hipsDown, along);
      axis.set(hips[0], hips[1], hips[2]).normalize().applyQuaternion(swing).toArray(legs, to + 8);
      axis.set(hips[8], hips[9], hips[10]).normalize().applyQuaternion(swing).toArray(legs, to + 11);
    });
  }

  return (time, paused = false, sheltered = false, floor) => {
    const dt = time - timeWas;
    if (dt === 0) return;
    timeWas = time;
    if (paused) {
      frozen = true;
      return;
    }
    measure();
    frame.floor = (floor ?? f.root.matrixWorld.elements[13]) + 0.012;
    frame.time = time;
    wind[0] = sheltered ? 0 : 0.5 * Math.sin(1.1 * time) + 0.22 * Math.sin(2.7 * time + 1);
    wind[2] = sheltered ? 0 : 0.36 * Math.sin(0.83 * time + 2);
    point.setFromMatrixPosition(f.body.matrixWorld);
    const reset = !(dt > 0 && dt <= 0.125) || point.distanceToSquared(origin) > 2.25;
    origin.copy(point);
    if (reset) dropCoat(cloth, frame);
    else {
      if (frozen) cloth.pin.set(cut), cloth.legs.set(legs); // (what was held still did not move meanwhile)
      stepCoat(cloth, frame, dt);
    }
    coat.now.set(cloth.p);
    coat.live = true;

    // Measure the actual anchors after all posing, including camera-independent root movement and turns, in metres per second.
    const steps = reset ? 0 : Math.ceil(dt * 180);
    const h = steps ? dt / steps : 0;
    for (const s of loose) {
      const { joint, last, velocity, x, z } = s;
      point.setFromMatrixPosition(joint.matrixWorld);
      if (reset) x.angle = x.speed = z.angle = z.speed = 0;
      if (reset || frozen) moved.set(0, 0, 0);
      else moved.subVectors(point, last).divideScalar(dt);
      last.copy(point);
      if (measured && !frozen && !reset) drive.subVectors(velocity, moved).divideScalar(dt).clampLength(0, 32);
      else drive.set(0, 0, 0);
      velocity.copy(moved);
      joint.parent!.getWorldQuaternion(inverse).invert();
      const scarf = joint !== loose[0].joint;
      drive.addScaledVector(moved, scarf ? -1.65 : -0.3).applyQuaternion(inverse);
      if (scarf) {
        drive.addScaledVector(down.set(0, -1, 0).applyQuaternion(inverse), COAT.gravity);
        if (!sheltered) drive.x += 1.15 * Math.sin(2.3 * time);
      }
      for (let i = 0; i < steps; i++) s.lay(drive, h);
      joint.rotation.set(x.angle, 0, z.angle);
    }
    measured = !reset && !frozen;
    frozen = false;
  };
}
