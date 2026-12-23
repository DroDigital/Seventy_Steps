/**
 * The Brassbound Motor Car as it was modelled (docs/MOUNTS.md, tools/mounts/bake_car.py): its body rides on cross springs over two axles
 * that go over the road by themselves (rigSprings.ts); the engine shakes the bonnet, the wings, the screen and the folded hood each their own
 * way (automobileMotion.ts); its fore wheels come round on their king pins, the inner one the more, drawn by the tie rod, by as much as
 * the curve asks, and the hind ones follow; its lamps are lit and lay their light on the road. With no model read, mountAutomobile.ts
 * builds the car in code.
 */
import * as THREE from 'three';
import { createCarDynamics, stepCarDynamics } from './automobileMotion';
import { createHalos } from './halos';
import type { Slab } from './lanternCover';
import type { CreatureModel } from './models/modelFormat';
import { HALO_HEAD, HALO_TAIL, headlightBeams } from './mountAutomobile';
import { group, type MountBuilder } from './mountKit';
import { mountSkin } from './mountModels';
import { hold } from './mountSeats';
import type { ModelledMount } from './mounts';
import { tint } from './meshKit';
import type { Rgb } from './palette';
import { rigFlame } from './rigLamps';
import { CAR, createRigMotion, stepRig, trailing } from './rigSprings';

const GLOSS = [0.75, 38, 0.7] as const; // of what the page says shines: brass, then enamel, then leather
const SEAT_BACK: Slab = Object.freeze({ halfX: 0.6, y0: 1.3, y1: 1.84, z: -0.68 });
const PACE = 1.1; // rad/s a whole `steer` is (mountViews.ts)
const PIN = 0.642, ARM = 0.159; // metres: a king pin from the middle, and its steering arm
const LOCK = 0.62; // radians the fore wheels come round to, at most
const COLUMN = new THREE.Vector3(0, 0.56, -0.83).normalize(); // the way the steering wheel faces: to the driver
const RIM = 0.185;
const CUSHION = 0.46; // metres its seat is over the marker, sat down into its springs
const BASE = CAR.fore.z - CAR.hind.z;
const LENS: Rgb = [1, 0.95, 0.8], CLEAR: Rgb = [0.88, 0.86, 0.78], RUBY: Rgb = [0.72, 0.05, 0.04];

export function modelledCar(b: MountBuilder, root: THREE.Group, model: CreatureModel): ModelledMount {
  const rig = new THREE.Group(); // hangs back in a turn, so that the hind wheels roll
  rig.name = 'motor-car';
  root.add(rig);
  const { bones, anchors, at } = mountSkin(b, rig, model, GLOSS);
  const body = new THREE.Group(); // the body's own frame, with the mount's origin
  body.position.set(-at.body[0], -at.body[1], -at.body[2]);
  bones.body.add(body);
  const seat = anchors.seat;
  seat.name = 'rider-seat-feet-origin';

  // the glasses: a lit lens bulging from each lamp's rim
  const glass = (anchor: THREE.Object3D, radius: number, bulge: number, back: number, way: 1 | -1, color: Rgb, lit: number): void => {
    const cap = new THREE.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX((way * Math.PI) / 2).scale(radius, radius, bulge).translate(0, 0, -way * back);
    b.add(anchor, [tint(cap, color)], 'cloth', lit).name = 'lamp-glass';
  };
  for (const s of ['L', 'R'] as const) {
    glass(anchors[`head${s}`], 0.098, 0.02, 0.03, 1, LENS, 0.95);
  }
  glass(anchors.tail, 0.036, 0.012, 0.004, -1, RUBY, 0.8);
  glass(anchors.tailR, 0.036, 0.012, 0.004, -1, RUBY, 0.8);
  // the two by the screen are oil lamps in closed brass cases: a small flame behind a clear bull's eye, seen from before it (rigLamps.ts)
  const flames = (['L', 'R'] as const).map((s, i) => {
    const eye = new THREE.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(0.038, 0.038, 0.024).translate(0, 0, 0.002);
    b.addGlass(anchors[`cowl${s}`], [tint(eye, CLEAR)]).name = 'cowl-glass';
    return rigFlame(group(anchors[`cowl${s}`], 0, -0.026, 0.009), 0.19, 0.3, 'warm', i ? -1 : 1);
  });
  const beams = headlightBeams(bones.bonnet, [anchors.headL.position, anchors.headR.position], 0.095);
  const halos = createHalos(4, 0.5);
  halos.mesh.name = 'automobile-lamp-halos';
  root.add(halos.mesh);
  b.materials.push(beams, halos.mesh.material as THREE.ShaderMaterial);

  // what the driver holds and stands on: the rim, at ten and two, and the pedals
  const [left, up] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -COLUMN.z, COLUMN.y)];
  const rim = (s: 1 | -1): THREE.Object3D => {
    const [c, n] = [Math.cos(0.3), Math.sin(0.3)];
    const out = left.clone().multiplyScalar(s * c).addScaledVector(up, n);
    const along = left.clone().multiplyScalar(-s * n).addScaledVector(up, c);
    return hold(bones.steering, [out.x * RIM, out.y * RIM, out.z * RIM], COLUMN, along);
  };
  const sole = new THREE.Vector3(0, 0.72, -0.69), toes = new THREE.Vector3(0, 0.69, 0.72);
  const pedal = (x: number): THREE.Object3D => hold(body, [x, 0.935, 0.3], sole, toes);
  const feet = { L: pedal(0.42), R: pedal(0.2) };
  const rest = [feet.L.quaternion.clone(), feet.R.quaternion.clone()];
  const press = new THREE.Quaternion();
  const mate = anchors.mate;
  const floor = (x: number): THREE.Object3D => hold(mate, [x, 0.01, 0.66], new THREE.Vector3(0, 0.96, -0.28), new THREE.Vector3(0, 0.28, 0.96));

  const engine = createCarDynamics();
  const motion = createRigMotion(CAR);
  const spot = new THREE.Vector3();
  let [round, hang, throttle, brake] = [0, 0, 0, 0];

  return {
    seat, back: { at: body, slab: SEAT_BACK },
    holds: { hands: { L: rim(1), R: rim(-1) }, feet, top: CUSHION, lamp: { left: -0.28, top: CUSHION } },
    mate: { at: mate, sideways: false, top: CUSHION, hands: { R: hold(body, [-0.6, 1.405, -0.1], new THREE.Vector3(-0.25, 1, 0), new THREE.Vector3(0, 0.12, 1)) }, feet: { L: floor(0.1), R: floor(-0.12) } },
    wheels: (['FL', 'FR', 'RL', 'RR'] as const).map((k) => ({ hub: bones[`wheel${k}`], radius: CAR.fore.radius, half: 0.049, rubber: true, hind: k[0] === 'R' })),
    get brake() { return brake; },
    lamps: [
      { from: anchors.headL, ahead: 3.4, up: 0.15, strength: 1.5, range: 7.5, rgb: HALO_HEAD },
      { from: anchors.headR, ahead: 8.8, up: 0.5, strength: 1.9, range: 10, rgb: HALO_HEAD },
    ],
    flames,
    holdReins() {},
    ride({ time, step, pace, steer, distance, ground }) {
      const pose = stepCarDynamics(engine, { time, dt: step, speed: pace, steer, distance });
      const yaw = steer * PACE;
      brake = pose.brake;
      if (step > 0) {
        // as far round as the curve asks at this speed; standing, as far as the driver turns them
        const asked = Math.max(-LOCK, Math.min(LOCK, Math.atan2(BASE * yaw, Math.max(pace, 2.4))));
        round += (asked - round) * Math.min(1, step * 11);
        hang += (trailing(pace, yaw, -CAR.hind.z) - hang) * Math.min(1, step * 9);
        throttle += (Math.min(1, pace > 0.3 ? 0.35 + 0.06 * pace - pose.brake : 0) - throttle) * Math.min(1, step * 8);
      }
      rig.rotation.y = -hang;
      const [s, c] = [Math.sin(-hang), Math.cos(hang)];
      const land = (x: number, z: number): number => ground?.(x * c + z * s, z * c - x * s) ?? 0;
      const { fore, hind } = CAR;
      const p = stepRig(motion, { dt: step, distance, speed: pace, yaw, cycle: 0, land: { fl: land(fore.x, fore.z), fr: land(-fore.x, fore.z), hl: land(hind.x, hind.z), hr: land(-hind.x, hind.z) } });
      const pitch = p.pitch + pose.pitch, roll = p.roll + pose.roll + pose.vibeRoll;
      bones.body.position.y = at.body[1] + p.heave + pose.heave * 0.6 + pose.vibeY;
      bones.body.rotation.set(pitch, 0, roll);
      // what is hung on it shakes and flutters its own way
      const wind = Math.min(1, pace / 10.5) ** 2;
      bones.bonnet.position.y = at.bonnet[1] - at.body[1] + pose.hoodVibe * 0.6;
      bones.bonnet.rotation.z = pose.vibeRoll * 1.2;
      bones.wings.position.y = -pose.vibeY * 1.1 - p.heave * 0.06;
      bones.wings.rotation.z = -pose.vibeRoll * 1.6;
      bones.screen.rotation.set(-0.012 * wind + pose.vibeY * 1.3 + 0.004 * wind * Math.sin(time * 41), 0, pose.vibeRoll * 0.9);
      bones.hood.rotation.set(-pose.canopyPitch * 0.9 + 0.012 * wind * Math.sin(time * 17.3) * Math.sin(time * 5.1), 0, pose.canopyRoll * 0.5);
      bones.shifter.rotation.x = pose.shifterAngle * 0.7;
      bones.steering.quaternion.setFromAxisAngle(COLUMN, -pose.wheelSpinSteer);

      bones.axleF.position.y = at.axleF[1] + p.fore.y;
      bones.axleF.rotation.z = p.fore.roll;
      bones.axleR.position.y = at.axleR[1] + p.hind.y;
      bones.axleR.rotation.z = p.hind.roll;
      const curve = Math.tan(round) / BASE; // a turn's inner wheel goes the smaller circle, so it comes round the more
      const [inL, inR] = [Math.atan(Math.tan(round) / (1 - curve * PIN)), Math.atan(Math.tan(round) / (1 + curve * PIN))];
      bones.kingFL.rotation.y = inL;
      bones.kingFR.rotation.y = inR;
      bones.tie.position.x = -ARM * Math.sin((inL + inR) / 2);
      bones.wheelFL.rotation.x = p.spin.fl;
      bones.wheelFR.rotation.x = p.spin.fr;
      bones.wheelRL.rotation.x = p.spin.hl;
      bones.wheelRR.rotation.x = p.spin.hr;

      // the feet: the right one bears on its pedal as the car gathers way, the left one goes down for a change of gear or a halt
      const change = engine.shiftAge < 0.34 ? Math.sin((engine.shiftAge / 0.34) * Math.PI) : 0;
      [Math.max(change, pose.brake), throttle].forEach((down, i) => {
        const foot = i ? feet.R : feet.L;
        foot.quaternion.copy(rest[i]).multiply(press.setFromAxisAngle(left, 0.3 * down - 0.1));
      });

      root.updateMatrixWorld(true);
      const ghost = b.materials[0]?.uniforms.uGhost?.value ?? 0, there = Math.max(0, Math.min(1, 1 - ghost));
      beams.uniforms.uFlicker.value = pose.lampFlicker;
      halos.begin();
      const put = (from: THREE.Object3D, radius: number, rgb: Rgb, gain: number): void => {
        from.getWorldPosition(spot);
        if (there > 0.01) halos.put(spot.x, spot.y, spot.z, radius, rgb, gain * there);
      };
      for (const lamp of [anchors.headL, anchors.headR]) put(lamp, 0.42, HALO_HEAD, 0.72 * pose.lampFlicker);
      for (const lamp of [anchors.tail, anchors.tailR]) put(lamp, 0.14 + pose.brake * 0.08, HALO_TAIL, pose.tailGain * 0.7);
      halos.end();
    },
  };
}
