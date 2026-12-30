/**
 * Where on the investigator a blow meets him (docs/IMPACT.md §4): his body as it is drawn this frame, a length of him for each limb, and the way the blow comes. What it meets first is the
 * place: a rake across him takes the arm on the side it comes from, a pounce from above his head, a low sweep his shins. Pure but for the figure it reads.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import type { Figure } from './figures';
import type { Zone } from './struckHim';

type Limb = Exclude<Zone, 'back'>;

/** A length of him: from joint to joint in the world, and how thick he is there. `deep`: how much shallower than broad (his trunk is no post). */
export interface BodyPart {
  zone: Limb;
  a: THREE.Vector3;
  b: THREE.Vector3;
  r: number;
  deep: number;
}

type P3 = readonly [number, number, number];
type Joint = 'body' | 'torso' | 'chest' | 'head' | 'armR' | 'elbowR' | 'handR' | 'armL' | 'elbowL' | 'handL' | 'legR' | 'kneeR' | 'footR' | 'legL' | 'kneeL' | 'footL';
const ZERO: P3 = [0, 0, 0];

/** Each: its zone, the joint it begins at and where by that, the one it ends at and where, half its breadth in metres, and how deep it is against that. (public/people/investigator.s7m, measured at rest.) */
const LENGTHS: readonly (readonly [Limb, Joint, P3, Joint, P3, number, number])[] = [
  ['head', 'head', [0, 0.09, 0.02], 'head', [0, 0.17, 0.015], 0.115, 1],
  ['chest', 'chest', [0, 0.08, 0.005], 'chest', [0, 0.21, 0], 0.185, 0.72],
  ['belly', 'body', [0, 0.03, 0.005], 'chest', [0, -0.03, 0.01], 0.17, 0.78],
  ['armR', 'armR', ZERO, 'elbowR', ZERO, 0.062, 1],
  ['armR', 'elbowR', ZERO, 'handR', [0, -0.07, 0], 0.048, 1],
  ['armL', 'armL', ZERO, 'elbowL', ZERO, 0.062, 1],
  ['armL', 'elbowL', ZERO, 'handL', [0, -0.07, 0], 0.048, 1],
  ['legR', 'legR', [0, -0.08, 0.01], 'kneeR', ZERO, 0.092, 1],
  ['legR', 'kneeR', ZERO, 'footR', [0, -0.03, 0.02], 0.066, 1],
  ['legL', 'legL', [0, -0.08, 0.01], 'kneeL', ZERO, 0.092, 1],
  ['legL', 'kneeL', ZERO, 'footL', [0, -0.03, 0.02], 0.066, 1],
];

export interface BodyNow {
  parts: BodyPart[];
  ahead: THREE.Vector3; // the way his ribs face, level
}

export const newBodyNow = (): BodyNow => ({
  parts: LENGTHS.map(([zone, , , , , r, deep]) => ({ zone, a: new THREE.Vector3(), b: new THREE.Vector3(), r, deep })),
  ahead: new THREE.Vector3(0, 0, 1),
});

/** His body as his figure is posed now, in the world. */
export function bodyDrawn(f: Figure, out: BodyNow): BodyNow {
  f.root.updateMatrixWorld(true);
  LENGTHS.forEach(([, from, at0, to, at1], i) => {
    const p = out.parts[i];
    (f[from] as THREE.Object3D).localToWorld(p.a.fromArray(at0));
    (f[to] as THREE.Object3D).localToWorld(p.b.fromArray(at1));
  });
  const e = (f.chest ?? f.torso).matrixWorld.elements;
  out.ahead.set(e[8], 0, e[10]);
  if (out.ahead.lengthSq() < 0.02) out.ahead.set(-e[4], 0, -e[6]).multiplyScalar(e[9] < 0 ? -1 : 1); // (bent over flat: the way the crown of him points)
  out.ahead.normalize();
  return out;
}

/** The way a blow comes: where what strikes him is, which way it goes, half how broad it is; `from` its root, where it has a length (a limb, a blade). */
export interface Coming {
  at: V3;
  dir: V3;
  girth: number;
  from?: V3;
}

export interface Met {
  zone: Zone;
  at: THREE.Vector3; // on him, on the side it came from
  dir: THREE.Vector3;
}

const [p, q, n, dir, near] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const FAR = 0.6; // how squarely a blow must go across him for the limb on the far side to be out of its way (the cosine)
const [REACH, STEPS] = [1.1, 44]; // metres before and behind it that the line of a blow is followed, and in how many steps

/** How far `x` is from the skin of a part (below 0: in it), and the nearest place on its middle line into `near`. */
function gapTo(part: BodyPart, x: THREE.Vector3, ahead: THREE.Vector3): number {
  q.copy(part.b).sub(part.a);
  const t = THREE.MathUtils.clamp(p.copy(x).sub(part.a).dot(q) / Math.max(q.lengthSq(), 1e-9), 0, 1);
  near.copy(part.a).addScaledVector(q, t);
  n.copy(x).sub(near);
  const m = n.length();
  if (m < 1e-6) return -part.r;
  return m - part.r * thick(part, n.divideScalar(m), ahead);
}

/** Of his breadth there, how much he is thick toward `way`. */
function thick(part: BodyPart, way: THREE.Vector3, ahead: THREE.Vector3): number {
  if (part.deep === 1) return 1;
  const c = way.dot(ahead);
  return part.deep / Math.sqrt(part.deep * part.deep * (1 - c * c) + c * c);
}

const BY_LIMB = Object.fromEntries((['armR', 'armL', 'legR', 'legL'] as const).map((z) => [z, LENGTHS.findIndex(([zone]) => zone === z)])) as Readonly<Record<'armR' | 'armL' | 'legR' | 'legL', number>>;
const OTHER = { armR: 'armL', armL: 'armR', legR: 'legL', legL: 'legR' } as const;

/** Whether a limb is on the far side of him from where a blow comes (`dir`): it is the near one that takes it then, though the far one be held out before him and the nearer to what struck. */
function beyond(body: BodyNow, zone: Limb): boolean {
  if (!(zone in OTHER)) return false;
  const limb = zone as keyof typeof OTHER;
  const [own, other] = [body.parts[BY_LIMB[limb]].a, body.parts[BY_LIMB[OTHER[limb]]].a]; // (his shoulders, or his hips)
  const [x, z] = [own.x - other.x, own.z - other.z];
  return dir.x * x + dir.z * z > FAR * Math.hypot(x, z);
}

/** What a blow meets first of him: the zone, the place on his skin, and the way it goes there. */
export function meet(body: BodyNow, blow: Coming, out: Met): Met {
  dir.set(blow.dir.x, blow.dir.y, blow.dir.z);
  if (!(dir.lengthSq() > 1e-9)) dir.copy(body.ahead).negate();
  dir.normalize();
  const at = new THREE.Vector3(blow.at.x, blow.at.y, blow.at.z);
  let [best, gap] = [body.parts[0], Infinity];
  const place = new THREE.Vector3();
  const x = new THREE.Vector3();
  let found = false;
  const before = body.parts.filter((part) => !beyond(body, part.zone));
  for (let i = 0; i <= STEPS && !found; i++) {
    x.copy(at).addScaledVector(dir, REACH * ((2 * i) / STEPS - 1));
    for (const part of before) {
      const g = gapTo(part, x, body.ahead);
      if (g < gap) {
        [best, gap] = [part, g];
        place.copy(near);
        out.at.copy(x); // where it is as it comes to him
      }
    }
    found = gap <= blow.girth;
  }
  // on his skin, on the side the blow comes from
  n.copy(out.at).sub(place);
  if (n.dot(dir) > 0) n.addScaledVector(dir, -n.dot(dir));
  n.addScaledVector(dir, -(best.deep === 1 ? 0.35 : 1) * Math.max(0.02, n.length()));
  q.copy(best.b).sub(best.a);
  if (q.lengthSq() > 1e-9 && best.zone !== 'head') n.addScaledVector(q, -n.dot(q) / q.lengthSq());
  if (n.lengthSq() < 1e-9) n.copy(dir).negate();
  n.normalize();
  out.at.copy(place).addScaledVector(n, best.r * thick(best, n, body.ahead));
  out.dir.copy(dir);
  const trunk = best.zone === 'chest' || best.zone === 'belly';
  out.zone = trunk && dir.dot(body.ahead) > 0.42 && n.dot(body.ahead) < 0.25 ? 'back' : best.zone;
  return out;
}

export const newMet = (): Met => ({ zone: 'chest', at: new THREE.Vector3(), dir: new THREE.Vector3() });

/** The arm that takes a blow on his guard: that nearest its line, his right (the weapon's) sooner than his left; where on it. */
export function heldOff(body: BodyNow, blow: Coming, out: Met): Met {
  meet(body, blow, out);
  const x = new THREE.Vector3().copy(out.at);
  let least = Infinity;
  for (const part of body.parts) {
    if (part.zone !== 'armR' && part.zone !== 'armL') continue;
    const g = gapTo(part, x, body.ahead) + (part.zone === 'armL' ? 0.07 : 0);
    if (g >= least) continue;
    least = g;
    out.zone = part.zone;
    out.at.copy(near).addScaledVector(out.dir, -part.r);
  }
  return out;
}
