/**
 * How far out somebody's trunk reaches, with all they wear on it (2026-12-27, asked for: "make sure nothing ever clips through anything", "his arms are tucked in unnaturally"). The
 * investigator's coat, his satchel's strap and his belts stand a hand and a half before his shoulders and half a hand behind them, and a townsman's suit is another shape again: so it is
 * measured on the skin itself as it rests, by the height and by the way round it, and elbows, forearms and hands are kept out of it. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import type { Actor } from './filmCast';

/** Its outline as it rests: in rows up from `LOW`, each the way round it from the front, over the left side. */
interface Outline {
  far: Float32Array; // metres from the middle line
  middle: number; // how far that is before the figure's own
  sleeve: readonly number[]; // metres from the bone of the forearm to the cloth over it, at each of `DOWN`
  head: { at: THREE.Vector3; half: THREE.Vector3 }; // as an egg: its middle, and how far it goes to each side of that
}
/** Places down an arm that are kept out of the trunk, as shares of the forearm from the elbow. */
export const DOWN = [0, 0.3, 0.6, 0.95] as const;

const [ROWS, ROUND, LOW, STEP] = [38, 36, 0.42, 0.03];
const OF_TRUNK = /^(body|torso|chest|scarf|coat|skirt|satchel|holster)/;
const FINE = 0.012; // metres between the places of a face that are measured

function outlineOf(skin: NonNullable<Figure['skin']>): Outline {
  const { names, mesh } = skin;
  const g = mesh.geometry;
  const [pos, joint, weight] = ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => g.getAttribute(n));
  const index = g.index;
  const count = index?.count ?? pos.count;
  const trunk = names.map((n) => OF_TRUNK.test(n));
  const mine = new Int8Array(pos.count).fill(-1);
  const isMine = (i: number): boolean => {
    if (mine[i] < 0) {
      let [best, most] = [0, -1];
      for (let k = 0; k < 4; k++) if (weight.getComponent(i, k) > most) [best, most] = [Math.round(joint.getComponent(i, k)), weight.getComponent(i, k)];
      mine[i] = trunk[best] ? 1 : 0;
    }
    return mine[i] === 1;
  };
  const faces: number[] = [];
  let [front, back] = [-1, 1];
  for (let t = 0; t < count; t += 3) {
    const [i, j, k] = [0, 1, 2].map((n) => index?.getX(t + n) ?? t + n);
    if (!isMine(i) || !isMine(j) || !isMine(k)) continue;
    faces.push(i, j, k);
    if (Math.abs(pos.getY(i) - 1.18) < 0.16) [front, back] = [Math.max(front, pos.getZ(i)), Math.min(back, pos.getZ(i))];
  }
  const middle = (front + back) / 2;
  // the sleeve: how far most of it is from the forearm's bone
  const place = (name: string): THREE.Vector3 => new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[names.indexOf(name)].clone().invert());
  const [elbow, wrist] = [place('elbowR'), place('handR')];
  const long = wrist.clone().sub(elbow);
  const thick: number[][] = DOWN.map(() => []);
  const skull = new THREE.Box3();
  const q = new THREE.Vector3();
  const used = new Set(index ? index.array : Array.from({ length: pos.count }, (_, i) => i));
  for (const i of used) {
    const its = names[Math.round(joint.getX(i))];
    if (its === 'head') skull.expandByPoint(q.fromBufferAttribute(pos, i));
    if (!/^(elbow|fore|arm|upper)\w*R\d*$/.test(its)) continue;
    q.fromBufferAttribute(pos, i).sub(elbow);
    const down = q.dot(long) / long.lengthSq();
    const n = DOWN.findIndex((d) => Math.abs(down - d) < 0.12);
    if (n >= 0) thick[n].push(q.addScaledVector(long, -down).length());
  }
  const sleeve = thick.map((all) => (all.length ? all.sort((x, y) => x - y)[Math.floor(all.length * 0.8)] : 0.045));
  const far = new Float32Array(ROWS * ROUND);
  const [A, B, C, P] = Array.from({ length: 4 }, () => new THREE.Vector3());
  for (let t = 0; t < faces.length; t += 3) {
    [A, B, C].forEach((v, n) => v.fromBufferAttribute(pos, faces[t + n]));
    const n = Math.min(40, Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / FINE)));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      P.copy(A).multiplyScalar(i / n).addScaledVector(B, j / n).addScaledVector(C, (n - i - j) / n);
      const row = Math.floor((P.y - LOW) / STEP);
      if (row < 0 || row >= ROWS) continue;
      const z = P.z - middle;
      const way = Math.floor((Math.atan2(P.x, z) / (2 * Math.PI) + 1) * ROUND) % ROUND;
      const at = row * ROUND + way;
      far[at] = Math.max(far[at], Math.hypot(P.x, z));
    }
  }
  const head = { at: skull.getCenter(new THREE.Vector3()), half: skull.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
  return { far: evened(far), middle, sleeve, head };
}

/** What nothing was measured at takes after what is by it, and a little of every fold's height is given to its neighbours: an arm lies on cloth, not in each crease of it. */
function evened(far: Float32Array): Float32Array {
  const at = (row: number, way: number): number => far[Math.min(ROWS - 1, Math.max(0, row)) * ROUND + ((way % ROUND) + ROUND) % ROUND];
  const whole = far.slice();
  for (let row = 0; row < ROWS; row++) for (let way = 0; way < ROUND; way++) {
    if (at(row, way) > 0) continue;
    for (let n = 1; n < ROUND / 2; n++) {
      const [l, r] = [at(row, way - n), at(row, way + n)];
      if (l > 0 || r > 0) {
        whole[row * ROUND + way] = l > 0 && r > 0 ? (l + r) / 2 : l + r;
        break;
      }
    }
  }
  far.set(whole);
  const out = far.slice();
  for (let row = 0; row < ROWS; row++) for (let way = 0; way < ROUND; way++) {
    const by = [at(row, way - 1), at(row, way + 1), at(row - 1, way), at(row + 1, way)];
    out[row * ROUND + way] = Math.max(at(row, way), 0.5 * at(row, way) + 0.5 * Math.max(...by));
  }
  return out;
}

const outlines = new Map<string, Outline>();
/** Measures somebody, once: while they are whole (one whose own arm is all that is seen of them has a trunk as well, and keeps it out of it). */
export function measured(who: string, f: Figure): void {
  if (f.skin && !outlines.has(who)) outlines.set(who, outlineOf(f.skin));
}
const known = (a: Actor): Outline => outlines.get((a.place.userData.actor as { who: string }).who)!;

/** How thick somebody's sleeve is at each of `DOWN`: metres from its bone. */
export const sleeveOf = (a: Actor): readonly number[] => known(a).sleeve;

/** Asks how deep a place of the world is in somebody's trunk, metres (below nothing: how far off it), and, `into` a vector, which way is out of it. */
export type Girth = (p: THREE.Vector3, into?: THREE.Vector3) => number;

const WAIST = { from: 0.94, to: 1.1 }; // metres up: under it the trunk goes with the hips, over it with the ribs
const NONE = -1; // ...where there is nothing of it
const BOTH = 0.01; // metres: a place that is as deep in the head as in the trunk, all but that, has something of both ways out

/** Theirs as they are now: the joints' places are taken once, and not again as an arm moves. */
export function girthOf(a: Actor): Girth {
  const { skin, body, chest, torso } = a.f;
  if (!skin) return () => NONE;
  const { far, middle, head } = known(a);
  a.place.updateWorldMatrix(true, false);
  const [low, high] = [body, chest ?? torso].map((j) => {
    j.updateWorldMatrix(true, false);
    return new THREE.Matrix4().copy(skin.inverseBind[skin.names.indexOf(j === body ? 'body' : chest ? 'chest' : 'torso')]).invert().multiply(new THREE.Matrix4().copy(j.matrixWorld).invert());
  });
  const size = high.getMaxScaleOnAxis();
  const back = high.clone().invert();
  const [L, H, E] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  a.f.head.updateWorldMatrix(true, false);
  const skull = new THREE.Matrix4().copy(skin.inverseBind[skin.names.indexOf('head')]).invert().multiply(new THREE.Matrix4().copy(a.f.head.matrixWorld).invert());
  const face = skull.clone().invert();
  const small = Math.min(head.half.x, head.half.y, head.half.z);
  const sits = a.seat !== undefined;
  /** How deep it is in the head. */
  const inHead = (p: THREE.Vector3): number => (1 - E.copy(p).applyMatrix4(skull).sub(head.at).divide(head.half).length()) * (small / size);
  return (p, into) => {
    const up = inHead(p);
    into?.copy(E).divide(head.half).transformDirection(face);
    H.copy(p).applyMatrix4(high);
    if (H.y < WAIST.to) H.lerp(L.copy(p).applyMatrix4(low), 1 - THREE.MathUtils.smoothstep(H.y, WAIST.from, WAIST.to));
    const { x, y } = H;
    const z = H.z - middle;
    const out = Math.hypot(x, z);
    const [row, ends] = [Math.min(ROWS - 1.001, Math.max(0, (y - LOW) / STEP - 0.5)), Math.min(y - LOW - 0.5 * STEP, LOW + (ROWS - 0.5) * STEP - y)]; // (over it and under it there is an end to it, and it comes to that by and by)
    const way = (Math.atan2(x, z) / (2 * Math.PI) + 1) * ROUND - 0.5;
    const [r, w] = [Math.floor(row), Math.floor(way)];
    const [kr, kw] = [row - r, way - w];
    const at = (i: number, j: number): number => far[i * ROUND + ((j % ROUND) + ROUND) % ROUND];
    const here = (at(r, w) * (1 - kw) + at(r, w + 1) * kw) * (1 - kr) + (at(r + 1, w) * (1 - kw) + at(r + 1, w + 1) * kw) * kr;
    const lap = sits ? Math.max(0, 0.98 - y) * 4 : 0; // (whoever sits has their lap there, and hands on it)
    const deep = Math.min(here - out - lap, ends) / size;
    into?.lerp(E.set(out > 1e-4 ? x / out : 0, 0, out > 1e-4 ? z / out : 1).transformDirection(back), THREE.MathUtils.smoothstep(deep - up, -BOTH, BOTH)); // (the way out is from whichever of the two it is deeper in, and between them where it is in both)
    return Math.max(up, deep);
  };
}
