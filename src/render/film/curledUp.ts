/**
 * How a child of St. Mary's sleeps (2027-01-02, the second review of the ward: laid out on their backs like the grown, they were small old men). The knees are drawn up and have fallen over to the far side,
 * so that under a blanket for the grown there is one short curve and then nothing; the face is turned away with them, into the pillow, and the shoulders have stayed behind, so that the near arm lies flung
 * up beside the head, its hand open by what sits there. And hair that has been slept on: no comb has been in it since it was washed. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import type { Rgb } from '../palette';
import type { Actor } from './filmCast';
import { armOf, bend, legOf, lids, rest } from './filmPoses';
import { hold, spot } from './filmReach';
import { locks, type Ground } from './locks';
import type { Lain } from './pillow';
import { matter } from './setKit';
import { chances } from './wisps';

/** Radians: how far over their hips have gone from the back, how far their shoulders, and how much farther than those the face; the curve of the back along the bed, and that the chin is on the breast; each
 *  leg's hip and knee, the lower one and the upper, and how far that one has sunk down to the bed. */
const CURL = { hips: 1.2, shoulders: 0.46, face: 0.84, curve: 0.18, chin: 0.16, under: [-1.3, 1.6], over: [-1.65, 1.95], sunk: 0.34, foot: 0.45 } as const;
const LOW = { upper: [0.3, 0.02, 0.95], fore: [0.9, 0.06, 0.25] } as const; // the way the arm lies that is under them, across the bed to the side they are turned to, up, and down the bed: along their side, and the forearm before them
const AXIS = 0.17; // metres from the bed to the middle of somebody grown who lies on their side
const SKULL = [0, 0.155, 0.012] as const; // the middle of a head, from where it sits on the neck
const RAISED = 0.22; // radians that the pillow has lifted their head from the line of their back
/** Where the middle of their head is then, in the bed's own frame; and what of the pillow it fills (on its side: no longer than it is broad). */
export const NESTLED = [-0.012, 0.687, -0.708] as const;
export const NEST: Lain = { x: NESTLED[0], z: NESTLED[2], across: 0.068, along: 0.078, shoulders: NESTLED[2] + 0.1, weighs: 0.45 };

/** Which side is up, of one who is turned to the bed's own `to` across it: 1 or -1. */
export const upper = (to: 1 | -1): 'R' | 'L' => (to < 0 ? 'L' : 'R');

const [UP, FRONT, OUT] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [AXES, PELVIS, TRUNK, FACE, ARM] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
/** How a part of them lies on a bed: its upper end gone aside by `aside` from straight up the bed, and its front turned over from the back by `over`, radians; `raised`: and lifted from the bed by so much. */
function lies(to: 1 | -1, aside: number, over: number, out: THREE.Quaternion, raised = 0): THREE.Quaternion {
  UP.set(to * Math.sin(aside) * Math.cos(raised), Math.sin(raised), -Math.cos(aside) * Math.cos(raised));
  FRONT.set(0, 1, 0).addScaledVector(UP, -UP.y).normalize().applyAxisAngle(UP, to * over);
  OUT.crossVectors(UP, FRONT);
  return out.setFromRotationMatrix(AXES.makeBasis(OUT, UP, FRONT));
}

/** Lays them so, turned `to` one side of the bed or the other, the bed's top `on` metres over the floor of their own frame (filmPoses.ts `lie`); `breath`: radians more that the breast is lifted. */
export function curledUp(a: Actor, time: number, on: number, to: 1 | -1, breath: number): Figure {
  const f = rest(a, time);
  for (const j of [f.body, f.torso, f.chest, f.clavL, f.clavR, f.head, f.toeL, f.toeR]) bend(j, [0]);
  f.root.position.set(0, on + AXIS, f.hip);
  f.root.quaternion.copy(lies(to, 0, CURL.hips, PELVIS));
  a.bed = on;
  f.body.position.set(0, f.hip, 0);
  lies(to, CURL.curve, CURL.shoulders, TRUNK);
  f.torso.quaternion.copy(PELVIS).invert().multiply(TRUNK);
  f.torso.rotateX(breath);
  lies(to, CURL.curve + CURL.chin, CURL.shoulders + CURL.face, FACE, RAISED);
  f.head.quaternion.copy(TRUNK).invert().multiply(FACE);
  for (const side of ['R', 'L'] as const) {
    const over = side === upper(to);
    const [[leg, knee, foot], [hip, bent], out] = [legOf(f, side), over ? CURL.over : CURL.under, side === 'R' ? -1 : 1];
    bend(leg, [hip, 0, over ? -out * CURL.sunk : 0]);
    bend(knee, [bent]);
    bend(foot, [CURL.foot]);
  }
  for (const panel of f.skirt) bend(panel, [CURL.over[0] * 0.9]);
  const low = upper(to) === 'R' ? 'L' : 'R';
  const [arm, elbow, hand] = armOf(f, low);
  UP.set(to * LOW.upper[0], LOW.upper[1], LOW.upper[2]).normalize();
  FRONT.set(to * LOW.fore[0], LOW.fore[1], LOW.fore[2]).normalize();
  bend(elbow, [-UP.angleTo(FRONT)]);
  FRONT.addScaledVector(UP, -FRONT.dot(UP)).normalize();
  UP.negate();
  OUT.crossVectors(UP, FRONT);
  arm.quaternion.copy(TRUNK).invert().multiply(ARM.setFromRotationMatrix(AXES.makeBasis(OUT, UP, FRONT)));
  bend(hand, [0]);
  a.hands[low].shape('loose');
  lids(a, 1);
  return f;
}

/** Moves them so that the middle of their head is there, in the world. */
export function headTo(a: Actor, there: THREE.Vector3): void {
  const off = spot(a.f.head, ...SKULL).sub(there);
  a.place.position.sub(off);
  a.place.updateMatrixWorld(true);
}

const [ELBOW, CHEST] = [new THREE.Vector3(), new THREE.Quaternion()];
/** Lays the near hand there, `at`, with its palm to `palm`, its fingers along `along` and its elbow toward `elbow` from the shoulder, all in the world; `holds`: how far it is closed, 1: on something. */
export function flung(a: Actor, to: 1 | -1, at: THREE.Vector3, palm: THREE.Vector3, along: THREE.Vector3, elbow: THREE.Vector3, holds = 0): void {
  const side = upper(to);
  a.hands[side].shape('cup', 'clasp', holds);
  (a.f.chest ?? a.f.torso).getWorldQuaternion(CHEST);
  const { x, y, z } = ELBOW.copy(elbow).applyQuaternion(CHEST.invert());
  hold(a, side, { at, palm, along, elbow: [side === 'R' ? x : -x, y, z], firm: 60 }); // (the arm lies on the bed and bears no weight of its own: so it is where it is laid, and nothing else is asked)
}

const MOP = { locks: 820, hairs: 18, broad: 0.006, long: [0.06, 0.12], wide: 0.0014, lift: 0.0085, steps: 9 } as const; // (locks.ts)

/** A head of hair that nobody has combed, over the one they have (hair.ts), in its colour. */
export function tousled(f: Figure, hair: Rgb): void {
  const bones = f.skin?.bones;
  const head = bones?.[f.skin!.names.indexOf('head')];
  const under = head?.children.find((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.geometry.getAttribute('position')?.count > 5000);
  if (!head || !under) return;
  const [pos, nor] = [under.geometry.getAttribute('position'), under.geometry.getAttribute('normal')];
  const box = new THREE.Box3().setFromBufferAttribute(pos as THREE.BufferAttribute);
  const [middle, half] = [box.getCenter(new THREE.Vector3()), box.getSize(new THREE.Vector3()).multiplyScalar(0.5)];
  const whorl = new THREE.Vector3(middle.x + 0.012, box.max.y, middle.z - 0.45 * half.z); // (where it all goes round)
  const chance = chances(77);
  const its = locks(chance, MOP.steps);
  const [p, out, way, q] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const ground: Ground = (at, its) => {
    q.copy(at).sub(middle).divide(half);
    if (q.lengthSq() < 1) at.copy(q.normalize()).multiply(half).add(middle);
    its.copy(at).sub(middle).divide(half).divide(half).normalize();
  };
  const rows = Math.round(Math.sqrt(pos.count / 3.4));
  const columns = pos.count / rows;
  for (let m = 0; m < MOP.locks; m++) {
    const up = (2 / Math.PI) * Math.asin(chance()); // (the rows run up to a point: as many on every finger's breadth)
    const v = Math.min(pos.count - 1, Math.floor(Math.floor(up * rows) * columns + chance() * columns));
    p.fromBufferAttribute(pos, v);
    out.fromBufferAttribute(nor, v);
    way.copy(p).sub(whorl);
    way.y -= 0.03;
    way.addScaledVector(out, -way.dot(out)).normalize();
    const own = Math.sin(p.x * 60 + 2 * Math.sin(p.z * 45)) + Math.sin(p.y * 70 + p.z * 50); // those that lie side by side go nearly the same way, as they were slept on
    way.applyAxisAngle(out, 0.45 + 0.27 * own + 0.3 * (chance() - 0.5));
    const stands = chance() ** 3; // some have been pushed up, and have stayed so
    const light = 0.78 + 0.62 * chance() ** 1.3;
    its.add(p, way, ground, {
      many: MOP.hairs,
      broad: MOP.broad * (0.7 + 0.6 * chance()),
      long: MOP.long[0] + (MOP.long[1] - MOP.long[0]) * chance(),
      wide: MOP.wide,
      curl: 1.1 * (chance() - 0.35),
      lift: MOP.lift * (0.5 + 1.3 * stands),
      ends: 0.2 + 0.4 * stands,
      together: 0.3,
      tone: hair.map((c) => c * light) as unknown as Rgb,
    });
  }
  head.add(new THREE.Mesh(its.done(), matter('hair'))); // (the head throws its shadow: a lock's own on the next left them black)
}
