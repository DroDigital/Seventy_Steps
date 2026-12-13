/** Contact corrections for the original idle beats. Positions are in chest space unless
 * converted from the face, lap or ground. Only joint rotations and prop transforms change. */
import * as THREE from 'three';
import { TIMING as T } from '../data/actBeats';
import { isPostLean, type ActKind } from '../data/npcActs';
import type { Figure } from './figures';
import type { Ground } from './gait';
import { actProps } from './npcProps';

type Side = 'R' | 'L';
type Pulse = (time: number, period: number, start: number, length: number, edge?: number) => number;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rotation = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const up = v(0, 1, 0),
  down = v(0, -1, 0);
// The curled knuckles sit forward of the wrist line, mirrored across the chest.
const palms = { R: v(0.013, -0.076, 0.042), L: v(-0.013, -0.076, 0.042) };
const contact = (f: Figure, side: Side) => f.skin?.hands?.[side].contact ?? palms[side];
const along = (rotation: THREE.Quaternion, dir = up) => dir.clone().applyQuaternion(rotation);

/** Solve a two-link arm in the plane of the target and the resting elbow.
 * The knuckles extend along the forearm. A pole slightly outside the coat keeps the elbow
 * on its own side as the hand approaches the face. Clamp before the full-extension singularity. */
function reach(f: Figure, side: Side, target: THREE.Vector3, k: number, curl: number, shaft?: THREE.Vector3, point = 0) {
  const arm = side === 'R' ? f.armR : f.armL;
  const elbow = side === 'R' ? f.elbowR : f.elbowL;
  const wrist = side === 'R' ? f.handR : f.handL;
  const control = f.skin?.hands?.[side];
  if (control) {
    control.curl += k * (curl - control.curl);
    control.point = k * point;
    if (shaft) {
      // The visible thumb opening faces out and forward. Turn that opening towards
      // the line of contact, then solve the arm with the resulting palm offset.
      const turn = arm.quaternion.clone().multiply(elbow.quaternion).invert();
      const direction = shaft.clone().normalize().applyQuaternion(turn);
      const opening = v(side === 'R' ? -0.64 : 0.64, 0, 0.768).normalize();
      const dot = direction.dot(opening);
      // A rod has no preferred end. Ease through perpendicular instead of flipping.
      direction.multiplyScalar(dot).addScaledVector(opening, 0.095).normalize();
      const align = new THREE.Quaternion().setFromUnitVectors(opening, direction);
      control.turn.slerp(align, k * 0.84);
      control.contact.copy(control.rest).applyQuaternion(control.turn);
    }
  }
  const link = wrist.position.clone().add(contact(f, side));
  const a = -elbow.position.y,
    b = link.length();
  const axis = target.clone().sub(arm.position);
  const d = THREE.MathUtils.clamp(axis.length(), 0.14, a + b - 0.001);
  axis.normalize();
  const along = (a * a + d * d - b * b) / (2 * d);
  const pole = v(side === 'R' ? -0.44 : 0.44, -1, -0.28);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const upper = pole.multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along))).addScaledVector(axis, along);
  const fore = axis.multiplyScalar(d).sub(upper).normalize();
  const shoulder = new THREE.Quaternion().setFromUnitVectors(down, upper.normalize());
  const bend = new THREE.Quaternion().setFromUnitVectors(link.normalize(), fore.applyQuaternion(shoulder.clone().invert()));
  arm.quaternion.slerp(shoulder, k);
  elbow.quaternion.slerp(bend, k);
  wrist.quaternion.slerp(new THREE.Quaternion(), k);
}

/** Put a point of the prop in the palm. The item stays a child of the hand through transitions. */
function mount(f: Figure, object: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) {
  const wrist = object.parent!,
    elbow = wrist.parent!,
    arm = elbow.parent!;
  object.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).multiply(wrist.quaternion).invert().multiply(turn);
  object.position
    .copy(at)
    .applyQuaternion(object.quaternion)
    .negate()
    .add(contact(f, arm.position.x < 0 ? 'R' : 'L'));
}

function knuckles(f: Figure, side: Side) {
  const wrist = side === 'R' ? f.handR : f.handL;
  const point = contact(f, side).clone();
  for (let joint = wrist; joint !== f.torso; joint = joint.parent! as THREE.Group) {
    point.applyQuaternion(joint.quaternion).add(joint.position);
  }
  return point;
}

/** These objects stay in the hand between acts, too. Counter-rotate the case
 * against the swinging forearm and let the staff tip follow the floor as the
 * left hand travels behind the back. Coordinates are relative to the root. */
export function carryBaggage(f: Figure, t: number, stride: number, speed: number, k: number, ground?: Ground) {
  const { bag, staff, cane } = f.loose ?? {};
  if (!f.skin?.hands || !(bag || staff || cane)) return;
  const world = f.torso.quaternion.clone().invert().multiply(f.body.quaternion.clone().invert());
  const sway = Math.sin(stride - 0.48) * Math.min(speed / 2, 1) * (1 - k);
  const floor = (x: number, z: number) => {
    const s = f.root.scale;
    return (ground?.(x * s.x, z * s.z) ?? 0) / s.y;
  };
  if (bag) {
    const swing = 0.14 * sway + 0.018 * Math.sin(t * 1.7);
    gripWhileCarrying(f, 'L', 0.36, k);
    mount(f, bag, v(), world.clone().multiply(rotation(swing, Math.PI / 2, 0.04)));
  }
  if (staff) {
    gripWhileCarrying(f, 'L', 0.21, k);
    const at = knuckles(f, 'L').applyQuaternion(world.clone().invert()).add(f.body.position);
    // Keep the tip outside the robe while the hand swings around the hip.
    const roll = THREE.MathUtils.lerp(-1.08, 1.32, k);
    const direction = v();
    const length = 0.95 * 0.985;
    for (let i = 0; i < (ground ? 3 : 1); i++) {
      const y = at.y - floor(at.x - length * direction.x, at.z - length * direction.z);
      const vertical = THREE.MathUtils.clamp((y - 0.006) / length, 0, 1);
      const spread = Math.sqrt(1 - vertical * vertical);
      direction.set(spread * Math.sin(roll), vertical, spread * Math.cos(roll));
    }
    mount(f, staff, v(), world.clone().multiply(new THREE.Quaternion().setFromUnitVectors(up, direction)));
  }
  if (cane) {
    gripWhileCarrying(f, 'R', 0.23, k);
    const carry = rotation(0.18 * sway, 0, -0.07);
    carry.premultiply(world);
    if (k > 0) {
      const turn = f.armR.quaternion.clone().multiply(f.elbowR.quaternion).multiply(f.handR.quaternion).multiply(cane.quaternion);
      carry.slerp(turn, k);
    }
    // Account for the height change under the actual ferrule after the body
    // has settled. Use the same handle position when the length is adjusted.
    const toRoot = world.clone().invert();
    const at = knuckles(f, 'R').applyQuaternion(toRoot).add(f.body.position);
    const shaft = up.clone().applyQuaternion(carry).applyQuaternion(toRoot);
    const foot = at.clone().addScaledVector(shaft, -0.825 * cane.scale.y);
    const error = floor(foot.x, foot.z) - foot.y;
    if (shaft.y > 0.5 && error > 0) {
      cane.scale.y = Math.max(0.82, cane.scale.y - error / (0.825 * shaft.y));
    }
    mount(f, cane, v(0, -0.062 * cane.scale.y, 0), carry);
  }
}

function gripWhileCarrying(f: Figure, side: Side, curl: number, k: number) {
  const hand = f.skin!.hands![side];
  hand.curl = THREE.MathUtils.lerp(curl, hand.curl, k);
}

function span(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const direction = b.clone().sub(a);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.scale.y = direction.length();
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

export function contactPose(f: Figure, kind: ActKind, k: number, t: number, pulse: Pulse) {
  const props = actProps(f);
  if (!props || !k) return;
  const { held, lap, leaf, line } = props;
  const grip = (object: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) => mount(f, object, at, turn);
  const right = (at: THREE.Vector3, curl = -0.38, axis?: THREE.Vector3, point = 0) => reach(f, 'R', at, k, curl, axis, point);
  const left = (at: THREE.Vector3, curl = -0.38, axis?: THREE.Vector3, point = 0) => reach(f, 'L', at, k, curl, axis, point);
  const face = (point: THREE.Vector3) => point.applyQuaternion(f.head.quaternion).add(f.head.position);
  const pelvis = (point: THREE.Vector3) => point.applyQuaternion(f.torso.quaternion.clone().invert());
  const world = f.torso.quaternion.clone().invert().multiply(f.body.quaternion.clone().invert());
  const ground = (point: THREE.Vector3) => point.sub(f.body.position).applyQuaternion(world);

  switch (kind) {
    case 'read': {
      const [period, start, duration] = T.read.turn;
      const progress = THREE.MathUtils.smoothstep(((t % period) + period) % period, start, start + duration);
      // The left hand arrives before the leaf lifts and releases it after
      // it lies flat. Only the paper uses the original page-turn window.
      const turn = pulse(t, period, start - 0.53, duration + 1.06, 0.53);
      const book = rotation(1.02 + 0.025 * Math.sin(t * 1.7)).multiply(rotation(0, Math.PI));
      const center = v(0, 0.381, 0.382);
      const edge = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(book).add(center);
      right(edge(0.116, -0.032, 0.021), -0.23, along(book));
      grip(held[0], v(0.216, -0.092, 0.085), book);
      // A single leaf hinges at the spine. Hide its reset between turns.
      const angle = -0.29 - progress * (Math.PI - 0.58);
      leaf!.rotation.y = angle;
      leaf!.visible = progress > 0 && progress < 1;
      left(
        edge(-0.116, -0.032, 0.021).lerp(edge(0.097 * Math.cos(angle), 0.031, 0.025 - 0.097 * Math.sin(angle)), turn),
        -0.2 - 0.28 * turn,
        along(book),
        turn * 0.75,
      );
      break;
    }
    case 'write': {
      const think = pulse(t, ...T.write.think);
      const book = rotation(1.13 - 0.23 * think).multiply(rotation(0, Math.PI - 0.1));
      const point = (x: number, y: number, z: number) =>
        v(x, y, z)
          .applyQuaternion(book)
          .add(v(0.017, 0.241, 0.374));
      left(point(-0.063, -0.028, 0), -0.27, along(book));
      grip(held[0], v(-0.063, -0.108, 0.066), book);
      const nib = point(0.025 * Math.sin(2.3 * t), 0.013 * Math.sin(t * T.write.stroke), 0.003);
      const pen = rotation(0.49, 0.25, -0.6 + 0.1 * Math.sin(t * T.write.stroke));
      const finger = v(0, 0.097, 0).applyQuaternion(pen).add(nib);
      right(finger.lerp(v(-0.14, 0.47, 0.322), think), 0.31 + 0.07 * Math.sin(t * T.write.stroke), along(pen), 0.25);
      grip(held[1], v(0, -0.051, 0.03), pen);
      break;
    }
    case 'shoulder':
    case 'lounge':
    case 'smoke': {
      const draw = pulse(t, ...T.pipe.draw);
      const tip = face(f.mouth?.position.clone() ?? v(0.004, 0.124, 0.111));
      const pipe = rotation(0.12, -0.49 - 0.16 * draw);
      const hand = v(0, 0, 0.1).applyQuaternion(pipe).add(tip);
      right(
        (isPostLean(kind) ? v(-0.17, 0.416, 0.324) : v(-0.225, 0.222, 0.382)).lerp(hand, draw),
        0.28 + 0.09 * draw,
        along(pipe, v(0, 0, 1)),
      );
      for (const mesh of held) grip(mesh, v(0, 0, 0.106), pipe);
      if (isPostLean(kind)) left(ground(kind === 'shoulder' ? v(0.30, 0.88, 0.29) : v(0.341, 0.844, -0.13)), 0.36, along(world, v(0, 0, 1)));
      else left(pelvis(v(0.164, 0.184, 0.314)));
      break;
    }
    case 'drink': {
      const sip = pulse(t, ...T.drink.sup);
      // The open rim goes to the lips. The bottle swings out as the head tips back.
      const bottle = world.clone().multiply(rotation(-1.57 - 1.73 * sip, 0.28 * sip));
      const hand = face(v(-0.009, 0.097, 0.166)).sub(v(0, 0, 0.154).applyQuaternion(bottle));
      right(pelvis(v(-0.276, 0.205, 0.371)).lerp(hand, sip), -0.24, along(bottle, v(0, 0, 1)));
      grip(held[0], v(0, 0, 0.11), bottle);
      if (f.loose?.pipe) f.loose.pipe.visible = false;
      left(pelvis(v(0.18, 0.196, 0.323)));
      break;
    }
    case 'watch': {
      const listen = pulse(t, ...T.watch.listen),
        away = pulse(t, 13, 11, 2, 0.5);
      const clock = rotation(0.94)
        .multiply(rotation(0, Math.PI))
        .slerp(rotation(0, Math.PI / 2), listen);
      right(
        v(-0.083, 0.388, 0.362)
          .lerp(face(v(-0.156, 0.151, 0.013)), listen)
          .lerp(v(-0.202, 0.184, 0.128), away),
        -0.24,
        along(clock),
      );
      grip(held[0], v(0, -0.033, 0.025), clock);
      left(ground(v(0.333, 0.854, 0.079)), 0.36, along(world, v(0, 0, 1)));
      break;
    }
    case 'map': {
      const point = pulse(t, ...T.map.point);
      const chart = rotation(-0.66 + 0.48 * point, 0, -0.19 * point);
      const edge = (x: number) =>
        v(x, 0, -0.049)
          .applyQuaternion(chart)
          .add(v(0, 0.373 - 0.132 * point, 0.427));
      left(edge(0.193), -0.26, along(chart, v(0, 0, 1)));
      grip(held[0], v(0.023, -0.05, 0.101), chart);
      right(edge(-0.193).lerp(v(-0.255, 0.591, 0.615), point), -0.18, along(chart, v(0, 0, 1)), point * 1.45);
      break;
    }
    case 'whittle': {
      const look = pulse(t, ...T.whittle.look);
      const stroke = (1 - look) * (0.5 + 0.5 * Math.sin(t * T.whittle.stroke));
      const wood = rotation(0.21, -0.205, -1.31);
      const at = v(0.112, 0.238, 0.375);
      left(at, 0.23, along(wood));
      grip(held[1], v(0, -0.02, 0.04), wood);
      const meet = v(0, -0.1 - 0.09 * stroke, 0)
        .applyQuaternion(wood)
        .add(at);
      const wipe = rotation(0.36, 0, -0.69 + 0.17 * stroke);
      right(meet.add(v(0, 0.089, 0).applyQuaternion(wipe)).lerp(v(-0.138, 0.32, 0.351), look), 0.24 + 0.09 * stroke, along(wipe));
      grip(held[0], v(0, 0, 0.03), wipe);
      break;
    }
    case 'polish': {
      const rest = pulse(t, ...T.polish.rest);
      const rub = (1 - rest) * Math.sin(t * T.polish.rub);
      right(pelvis(v(-0.134 + 0.166 * rub, 0.215 + 0.032 * rest, 0.321)), 0.03 + 0.1 * rub, pelvis(v(1, 0, 0)));
      left(pelvis(v(0.219, 0.173, 0.326)), -0.24, pelvis(v(1, 0, 0)));
      // Carry the piece down with the supporting hand as he takes his seat.
      lap!.position.copy(knuckles(f, 'L')).applyQuaternion(f.torso.quaternion).sub(v(0.219, 0.024, 0.004));
      grip(held[0], v(0, -0.006, 0.032), f.torso.quaternion.clone().invert());
      break;
    }
    case 'mend': {
      const pull = pulse(t, ...T.mend.pull);
      const half = 0.087 + 0.084 * pull;
      right(pelvis(v(-half, 0.223 + 0.065 * pull + 0.017 * Math.sin(3.1 * t), 0.336)), 0.32 + 0.16 * pull, pelvis(v(1, 0, 0)));
      left(
        pelvis(v(half, 0.23 + 0.069 * pull + 0.016 * Math.sin(2.7 * t), 0.31 + 0.02 * Math.sin(t * 3.4))),
        0.34 + 0.16 * pull,
        pelvis(v(1, 0, 0)),
      );
      const r = knuckles(f, 'R'),
        l = knuckles(f, 'L');
      // Hold the coil between the hands until it can rest on the knees.
      lap!.position.copy(l).lerp(r, 0.5).applyQuaternion(f.torso.quaternion)
        .add(v(0, -0.051, 0.025)).lerp(v(0, 0.145, 0.286), k);
      span(line![0], pelvis(v(-0.087, 0.026, 0).add(lap!.position)), r);
      span(line![1], r, l);
      span(line![2], l, pelvis(v(0.087, 0.026, 0).add(lap!.position)));
      break;
    }
    case 'gaze':
      left(v(0.109 + 0.16 * (1 - k), 0.003, -0.226), 0.21, v(0.286, 0.957, 0.037));
      right(v(0.021, 0.052, -0.212), -0.18);
      break;
    case 'lean':
    case 'key':
    case 'brood': {
      const cane = f.loose?.cane;
      if (!cane) break;
      const tap = kind === 'lean' ? 0.018 * pulse(t, ...T.lean.tap) * (0.5 + 0.5 * Math.sin(30 * t)) : 0;
      const seated = kind === 'brood';
      const center = seated ? v(-0.286, 0.652, f.body.position.z + 0.328) : kind === 'lean' ? v(-0.046, 0.939 + tap, 0.297) : v(-0.317, 0.888, 0.133);
      const tilt = seated ? -Math.acos(center.y / 0.825) : 0;
      const length = seated ? 1 : (center.y - tap) / 0.825;
      right(ground(center.clone()), 0.21, along(world, v(1, 0, 0)));
      cane.scale.y = 1 + k * (length - 1);
      grip(cane, v(0, -0.062 * cane.scale.y, 0), world.clone().multiply(rotation(tilt)));
      if (kind === 'lean') left(ground(center.clone().add(v(0.059, 0.061, 0))), -0.13, along(world, v(1, 0, 0)));
      if (seated) left(pelvis(v(0.169, 0.173, 0.322)));
      if (kind === 'key') {
        const past = pulse(t, ...T.key.past);
        left(v(0.145, 0.684, 0.349).lerp(v(0.236, 0.214, 0.332), past), 0.43, up, 0.14);
        grip(held[0], v(0, -0.012, 0.03), rotation(0.18, 1.4 * Math.sin(t * T.key.turn) * (1 - past)));
      }
      break;
    }
  }
}
