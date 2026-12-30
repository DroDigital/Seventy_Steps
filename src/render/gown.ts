/**
 * What a person's own body has on it that is turned by nothing in the common skeleton (2026-12-29; data/bodyJoints.ts): its own joints, and the long cloth about the legs, a coat
 * that stands on the ground or a skirt that sweeps it (ringCloth.ts), whose bones lie where the cloth does. It hangs from the belt, straight down whatever leans in it, comes a
 * moment after the body, goes over the knees of one who sits and lies on the ground where it is too long. Where nobody has let time go by for it (a preview, a test), it hangs as
 * the figure's two coat joints have it. Render only.
 */

import * as THREE from 'three';
import { BODY_JOINTS, type Ring } from '../data/bodyJoints';
import type { Figure } from './figures';
import { layOnLap, offTheSeat, type Lap, type Seat } from './lapCloth';
import { createRing, dropRing, evenOut, hangColumn, LIMB, stepRing, type RingCloth, type RingFrame } from './ringCloth';

const V = (): THREE.Vector3 => new THREE.Vector3();

/** How much of the way down a column a point hangs of itself, and does not lean as the hips do. */
const FALLS = 1.6;
/** The legs as the cloth meets them, trousers and all: how thick at the hip, the knee and the ankle. */
const LEGS = { hip: 0.115, knee: 0.115, ankle: 0.085, foot: 0.07 } as const;

/** Metres below its wearer's feet the ground is felt at the most: a hem does not go down over the edge of a step like a tongue. */
const EDGE = -0.03;

interface Gown {
  ring: Ring;
  rest: Float32Array; // in the body's frame
  bones: THREE.Object3D[];
  restFrames: THREE.Matrix4[]; // inverted
  measures: Float32Array; // of each bone at rest: how broad and how long the cloth is that it carries
  cloth: RingCloth;
  frame: RingFrame;
  now: Float32Array; // in the world
  live: boolean;
  wall: THREE.Plane | null; // what they sit or stand against, in the figure's frame
  seat: Seat | null; // what they sit on, in the figure's frame, a chair or a bench: the cloth lies on it as a lap does (lapCloth.ts)
}
const gowns = new WeakMap<Figure, Gown>();

/** The joints a body has of its own, made and hung on the figure: for its skin's list (figureSkin.ts `jointsOf`). */
export function ownJoints(f: Figure, body: string): Record<string, THREE.Object3D> {
  const own = BODY_JOINTS[body];
  const out: Record<string, THREE.Object3D> = {};
  if (!own) return out;
  for (const [name, { on, at }] of Object.entries(own.joints ?? {})) {
    const joint = new THREE.Group();
    joint.name = name;
    const parent = (out[on] ?? f[on as 'head']) as THREE.Object3D;
    parent.add(joint);
    f.root.updateMatrixWorld(true);
    parent.worldToLocal(joint.position.set(...at).applyMatrix4(f.root.matrixWorld));
    out[name] = joint;
  }
  if (!own.cloth) return out;
  const { columns, rows } = own.cloth;
  const rest = new Float32Array(3 * columns * rows.length);
  const bones: THREE.Object3D[] = [];
  for (let c = 0; c < columns; c++) {
    const a = ((c + 0.5) / columns) * 2 * Math.PI;
    rows.forEach(([y, side, front, at], k) => {
      const i = 3 * (c * rows.length + k);
      [rest[i], rest[i + 1], rest[i + 2]] = [side * Math.sin(a), y - f.body.position.y, at + front * Math.cos(a)];
      if (k + 1 === rows.length) return;
      const bone = new THREE.Object3D();
      bone.name = `cloth${c}_${k}`;
      bone.position.set(rest[i], rest[i + 1], rest[i + 2]);
      f.body.add(bone);
      bones.push((out[bone.name] = bone));
    });
  }
  const gown: Gown = {
    ring: own.cloth, rest, bones, restFrames: [], measures: new Float32Array(2 * bones.length), now: rest.slice(), live: false, wall: null, seat: null,
    cloth: createRing(rest, columns, rows.length, own.cloth),
    frame: { cut: rest.slice(), limbs: new Float32Array(4 * LIMB), floor: () => 0, wind: [0, 0], time: 0 },
  };
  for (let c = 0; c < columns; c++)
    for (let k = 0; k + 1 < rows.length; k++) {
      gown.restFrames.push(clothFrame(gown, rest, c, k, new THREE.Matrix4(), level, 0.4).invert());
      gown.measures.set(extent, 2 * gown.restFrames.length - 2);
    }
  gowns.set(f, gown);
  return out;
}

const [x, y, z, r, s] = [V(), V(), V(), V(), V()];
const level = new THREE.Quaternion();
const facing = new THREE.Quaternion();
const extent = [0, 0]; // (what `clothFrame` measured: broad, long)

/** The frame of the cloth at a point: along its length, and across it to its neighbours (not over an open front). `faces`: how the body is turned; `wide`: how far apart they are. */
function clothFrame({ ring }: Gown, places: Float32Array, c: number, k: number, out: THREE.Matrix4, faces: THREE.Quaternion, wide: number): THREE.Matrix4 {
  const [columns, rows] = [ring.columns, ring.rows.length];
  const at = (column: number, node: number): number => 3 * (((column + columns) % columns) * rows + node);
  const open = k + 1 >= (ring.open ?? rows);
  const [before, after] = [open && c === 0 ? 0 : c - 1, open && c === columns - 1 ? c : c + 1];
  y.fromArray(places, at(c, k)).sub(r.fromArray(places, at(c, k + 1)));
  extent[1] = y.length();
  y.normalize();
  x.fromArray(places, at(after, k + 1)).sub(r.fromArray(places, at(before, k + 1)));
  x.add(r.fromArray(places, at(after, k))).sub(r.fromArray(places, at(before, k)));
  extent[0] = x.length();
  // a fold may bring its neighbours one over the other: then it is the side it hangs on that says which way it faces
  const a = ((c + 0.5) / columns) * 2 * Math.PI;
  x.multiplyScalar(1 / wide).add(r.set(Math.cos(a), 0, -Math.sin(a)).applyQuaternion(faces).multiplyScalar(0.8));
  x.addScaledVector(y, -x.dot(y)).normalize();
  z.crossVectors(x, y);
  return out.makeBasis(x, y, z);
}

const m = new THREE.Matrix4();

function hang(f: Figure, g: Gown): void {
  const rows = g.ring.rows.length;
  for (let i = 0; i < g.now.length; i += 3) {
    const k = (i / 3) % rows;
    const [right, left] = [f.skirt[0], f.skirt[1]];
    r.fromArray(g.rest, i);
    if (right && left) {
      const side = THREE.MathUtils.smoothstep(g.rest[i], -0.12, 0.12);
      s.copy(r).applyQuaternion(right.quaternion).lerp(x.copy(r).applyQuaternion(left.quaternion), side);
      r.lerp(s, Math.min(1, (FALLS * k) / (rows - 1)));
    }
    r.applyMatrix4(f.body.matrixWorld).toArray(g.now, i);
  }
}

/** The bones of the cloth laid where its points are. */
function lay(f: Figure, g: Gown): void {
  if (!g.live) hang(f, g);
  const { columns, rows } = g.ring;
  const long = rows.length;
  const size = r.setFromMatrixScale(f.root.matrixWorld).clone();
  f.root.getWorldQuaternion(facing);
  for (let c = 0, i = 0; c < columns; c++)
    for (let k = 0; k + 1 < long; k++, i++) {
      clothFrame(g, g.now, c, k, m, facing, 0.4 * size.x);
      // pressed together it is smaller, as crumpled wool is, and does not stick out through its own folds
      // (not along its length where it is sat on: at the corners there one length is shorter than the next, and what lies between two bones of unlike measure goes astray, centimetres off the seat)
      for (let n = 0; n < (g.seat ? 1 : 2); n++) {
        const share = THREE.MathUtils.clamp(extent[n] / (size.x * g.measures[2 * i + n]), 0.35, 1.12);
        for (let e = 0; e < 3; e++) m.elements[4 * n + e] *= share;
      }
      m.multiply(g.restFrames[i]).scale(size);
      g.bones[i].matrixWorld.copy(m).setPosition(s.fromArray(g.now, 3 * (c * long + k)));
    }
}

/** Has the figure's skin lay its cloth whenever it is drawn. Once, when the figure is made and wears its own body. */
export function wearGown(f: Figure): void {
  const g = gowns.get(f);
  const skin = f.skin;
  if (!g || !skin?.fitted) return;
  for (const b of g.bones) b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
  const hands = skin.grip;
  skin.grip = () => {
    hands?.();
    lay(f, g);
  };
}

const [at, to] = [V(), V()];
let way = new Float32Array(0);
const wall = new THREE.Plane(); // what is at the back of whoever is seen to now, in the world
const [upright, turned, swing] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const euler = new THREE.Euler();
const origin = new WeakMap<Gown, THREE.Vector3>();

/** Where the cut has the cloth, and where the legs are, now. */
function measure(f: Figure, g: Gown): void {
  f.root.updateWorldMatrix(true, true);
  const { cut, limbs, floor } = g.frame;
  const rows = g.ring.rows.length;
  const size = f.root.scale;
  f.body.getWorldQuaternion(turned);
  euler.setFromQuaternion(turned, 'YXZ');
  upright.setFromEuler(euler.set(0, euler.y, 0, 'YXZ'));
  if (way.length !== 3 * (rows - 1)) way = new Float32Array(3 * (rows - 1));
  const legs = { ...LEGS, ...g.ring.legs };
  let l = 0;
  const limb = (from: THREE.Object3D, a: number, end: THREE.Object3D, b: number): void => {
    at.setFromMatrixPosition(from.matrixWorld).toArray(limbs, l);
    to.setFromMatrixPosition(end.matrixWorld).toArray(limbs, l + 4);
    limbs[l + 3] = a * size.x;
    limbs[l + 7] = b * size.x;
    l += LIMB;
  };
  for (const [leg, knee, foot] of [[f.legR, f.kneeR, f.footR], [f.legL, f.kneeL, f.footL]]) {
    limb(leg, legs.hip, knee, legs.knee);
    limb(knee, legs.knee, foot, legs.ankle);
  }
  s.set(1, 0, 0).applyQuaternion(upright);
  const sideOf = s.x * wall.normal.z - s.z * wall.normal.x > 0 ? 1 : -1; // (which way along the wall their left is)
  for (let c = 0; c < g.ring.columns; c++) {
    const first = c * rows;
    at.fromArray(g.rest, 3 * first).applyMatrix4(f.body.matrixWorld).toArray(cut, 3 * first);
    for (let k = 1; k < rows; k++) {
      // each length the way it was cut, and that upright: only near the belt does it lean with the hips
      const i = 3 * (first + k);
      swing.copy(turned).slerp(upright, Math.min(1, (FALLS * k) / (rows - 1)));
      to.fromArray(g.rest, i).sub(r.fromArray(g.rest, i - 3)).multiply(size).applyQuaternion(swing).toArray(way, 3 * k - 3);
    }
    r.set(g.cloth.home[2 * c], 0, g.cloth.home[2 * c + 1]).applyQuaternion(upright);
    const into = g.wall ? r.dot(wall.normal) : 0;
    if (into < 0) { // what faces the wall has no room behind it: its spare length lies along the wall's foot, to its own side of the middle
      r.addScaledVector(wall.normal, -into);
      s.set(wall.normal.z, 0, -wall.normal.x).multiplyScalar(c < g.ring.columns / 2 ? sideOf : -sideOf);
      r.addScaledVector(s, 0.4).normalize();
    }
    hangColumn(cut, first, way, r.x, r.z, limbs, floor);
  }
  if (g.seat) {
    lapped(f, g);
    return;
  }
  at.setFromMatrixPosition(f.body.matrixWorld);
  evenOut(cut, g.ring.columns, rows, g.cloth.open, at.x, at.z);
}

/** Something upright at somebody's back, that their coat does not go through: a place on its face and the way out of it, in the figure's own frame. None: nothing any more. An act says so each frame. */
export function against(f: Figure, at?: THREE.Vector3, out?: THREE.Vector3): void {
  const g = gowns.get(f);
  if (g) g.wall = at && out ? new THREE.Plane().setFromNormalAndCoplanarPoint(out.clone().normalize(), at) : null;
}

const seat: Seat = { x: 0, y: 0, z: 0, yaw: 0, half: 0, ahead: 0 }; // of whoever is seen to now, in the world
const joints = new Float32Array(18);

/** The cloth of one who sits on something, where it lies. */
function lapped(f: Figure, g: Gown): void {
  const { cut } = g.frame;
  const size = f.root.scale.y;
  [f.legR, f.kneeR, f.footR, f.legL, f.kneeL, f.footL].forEach((joint, i) => joint.getWorldPosition(at).toArray(joints, 3 * i));
  const lap: Lap = { columns: g.ring.columns, rows: g.ring.rows.length, down: g.cloth.down, hips: joints, size };
  s.set(0, 0, 1).applyQuaternion(upright);
  layOnLap(cut, lap, seat, s.x, s.z);
}

/** What somebody sits on that has an edge and a drop before it, in the figure's own frame, metres of it: their long coat lies on it and hangs from their knees. None: nothing any more. An act says so each frame. */
export function seated(f: Figure, on?: Seat): void {
  const g = gowns.get(f);
  if (g) g.seat = on ?? null;
}

/** Brings every point of the cloth out of what is at its wearer's back. */
function clear(points: Float32Array): void {
  for (let i = 0; i < points.length; i += 3) {
    const deep = 0.012 - wall.distanceToPoint(at.fromArray(points, i));
    if (deep > 0) at.addScaledVector(wall.normal, deep).toArray(points, i);
  }
}

/** Lets `dt` seconds go by for the long cloth of whoever wears some, once they are posed and placed. `ground`: metres over their own feet, from them (none: level); `wind`: what blows on it, in the world. */
export function stirGown(f: Figure, time: number, dt: number, ground?: (x: number, z: number) => number, wind: readonly [number, number] = [0, 0]): void {
  const g = gowns.get(f);
  if (!g || !f.skin?.fitted) return;
  const { frame, cloth } = g;
  const root = f.root;
  const [sin, cos] = [Math.sin(root.rotation.y), Math.cos(root.rotation.y)];
  frame.floor = (wx, wz) => {
    const [dx, dz] = [wx - root.position.x, wz - root.position.z];
    return root.position.y + Math.max(EDGE, ground?.(dx * cos - dz * sin, dx * sin + dz * cos) ?? 0);
  };
  frame.wind = wind;
  frame.time = time;
  if (g.wall) wall.copy(g.wall).applyMatrix4(root.matrixWorld);
  if (g.seat) {
    const { x, y, z, yaw, half, ahead } = g.seat;
    at.set(x, y, z).applyMatrix4(root.matrixWorld);
    Object.assign(seat, { x: at.x, y: at.y, z: at.z, yaw: yaw + root.rotation.y, half: half * root.scale.x, ahead: ahead * root.scale.z });
  }
  measure(f, g);
  if (g.wall) clear(frame.cut);
  const was = origin.get(g);
  const jumped = !g.live || !was || was.distanceToSquared(root.position) > 1 || dt > 0.25;
  origin.set(g, (was ?? V()).copy(root.position));
  if (jumped) dropRing(cloth, frame);
  else if (dt > 0) stepRing(cloth, frame, dt);
  if (g.wall) clear(cloth.p);
  if (g.seat) offTheSeat(cloth.p, frame.cut, seat);
  g.now.set(cloth.p);
  g.live = true;
}
