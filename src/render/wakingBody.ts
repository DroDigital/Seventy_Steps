/**
 * How he stands when he has walked in his sleep, and how he looks at his own hand (2027-01-02; docs/OUTSIDENESS.md 6.3 and 7.1). As the dark lifts his head
 * is down: he looks at his boots, which are muddy. It comes up slowly, the head before the shoulders. Before a lit door he has a wet rag in his
 * hand: he brings it up, looks at it, turns it over and lets it sink; as he goes, it falls, and lies where it fell. And now and then, when somebody
 * begins to talk to him, he looks at his left hand first, both sides of it, as at something of somebody else's: it is the one out of whose sleeve they come. Laid over the pose he has, joint by
 * joint, none of them at the same time as another; whatever he does himself takes it away. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import type { Figure } from './figures';
import { part } from './figures';
import { tint } from './meshKit';
import { open } from './personActs/touch';
import { muddy } from './stains';

const clamp = (x: number): number => Math.max(0, Math.min(1, x));
const smooth = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));
/** There from `a` to `b`, and gone again from `c` to `d`. */
const between = (t: number, a: number, b: number, c: number, d: number): number => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));

type Turn = readonly [x: number, y: number, z: number];
type Joint = 'torso' | 'head' | 'armL' | 'elbowL' | 'handL' | 'clavL';

const [q, e] = [new THREE.Quaternion(), new THREE.Euler()];
/** Turns a joint by so much of this, over what it does. */
function lean(f: Figure, j: Joint, [x, y, z]: Turn, k: number): void {
  const o = f[j] as THREE.Object3D | undefined;
  if (o && k > 0.001) o.quaternion.multiply(q.setFromEuler(e.set(x * k, y * k, z * k, 'YXZ')));
}
/** Brings a joint so far to this. */
function bring(f: Figure, j: Joint, [x, y, z]: Turn, k: number): void {
  const o = f[j] as THREE.Object3D | undefined;
  if (o && k > 0.001) o.quaternion.slerp(q.setFromEuler(e.set(x, y, z, 'YXZ')), k);
}

/** The hand before his breast, so near that one could read by it. */
const ARM = { arm: [-0.52, -0.2, 0.1], elbow: [-1.78, 0, 0] } as const satisfies Record<string, Turn>;

/** He looks at his left hand, `t` seconds into it: first the back of it, then the palm. It is over after `GLANCE`. */
export const GLANCE = 3.1;
export function lookAtHand(f: Figure, t: number, k = 1): void {
  if (t <= 0 || t >= GLANCE || k <= 0) return;
  const up = between(t, 0.12, 0.85, 2.15, 2.95) * k;
  const fore = between(t, 0.2, 1.0, 2.05, 2.85) * k;
  const turned = smooth((t - 1.15) / 0.55);
  lean(f, 'clavL', [0, 0, -0.05], up);
  bring(f, 'armL', ARM.arm, up);
  bring(f, 'elbowL', ARM.elbow, fore);
  bring(f, 'handL', [0.18 - 0.3 * turned, -1.5 + 2.6 * turned, -0.05], fore);
  open(f, 'L', -0.5 - 1.0 * between(t, 0.7, 1.3, 2.0, 2.6) * k);
  const looks = between(t, 0, 0.5, 2.35, 3.05) * k;
  lean(f, 'torso', [0.07, 0.05, 0], looks);
  lean(f, 'head', [0.44, 0.2, 0.03 + 0.05 * turned], looks);
}

/** What of a waking is to be seen on him now. */
export interface Waking {
  t: number; // seconds since the dark began to lift (under 0: it has not)
  rag: boolean;
  lamp: boolean; // the lantern is in his hand, and out
  still: number; // 1 while he stands where he was found, and to 0 as he does anything
}
let waking: Waking | null = null;
export const setWaking = (w: Waking | null): void => void (waking = w);

/** A cloth wrung out and held by its middle: what hangs from the fist, in folds. */
function ragOf(): THREE.BufferGeometry {
  const [rows, round] = [9, 14];
  const pts: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    const wide = 0.017 + 0.05 * u ** 0.75;
    for (let k = 0; k < round; k++) {
      const a = (k / round) * Math.PI * 2;
      const fold = 1 + 0.42 * u * Math.sin(a * 4 + 1.3 * u) + 0.2 * u * Math.sin(a * 7 + 4);
      const hem = u > 0.5 ? (hash2(k, 3, 0x2a9) - 0.5) * 0.07 * (u - 0.5) * 2 : 0;
      pts.push(Math.cos(a) * wide * fold, 0.03 - 0.25 * u + hem, Math.sin(a) * wide * fold * 0.62);
    }
  }
  for (let i = 0; i < rows; i++) for (let k = 0; k < round; k++) {
    const [a, b] = [i * round + k, i * round + ((k + 1) % round)];
    index.push(a, a + round, b, b, a + round, b + round);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap((_, i) => (i % 3 === 0 ? [pts[i]! * 9, pts[i + 1]! * 9] : [])), 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return tint(geo.toNonIndexed(), [0.4, 0.4, 0.37]);
}
/** The same where it has fallen: flat, and no two folds alike. */
function ragDown(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.34, 0.27, 9, 7).rotateX(-Math.PI / 2);
  const at = geo.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)];
    const rim = Math.min(1, 1.6 - Math.hypot(x / 0.17, z / 0.135));
    at.setXYZ(i, x * (0.8 + 0.2 * Math.sin(z * 31)), Math.max(0.006, 0.014 + 0.026 * Math.max(0, rim) * (0.5 + 0.5 * Math.sin(x * 48 + z * 20)) + 0.012 * hash2(i, 5, 0x2ab)), z * (0.8 + 0.2 * Math.cos(x * 27)));
  }
  geo.computeVertexNormals();
  return tint(geo.toNonIndexed(), [0.38, 0.38, 0.35]);
}

interface Rag { held: THREE.Group; down: THREE.Group; swing: THREE.Vector3; was: THREE.Vector3; falls: number; from: THREE.Vector3; ground: number }
let rag: (Rag & { of: Figure }) | null = null;
const [hand, want, away] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const turn = new THREE.Quaternion();
const DOWN = new THREE.Vector3(0, -1, 0);

function makeRag(f: Figure): Rag & { of: Figure } {
  const [held, down] = [new THREE.Group(), new THREE.Group()];
  part(f, held, ragOf(), 'cloth');
  part(f, down, ragDown(), 'cloth');
  f.root.parent?.add(held, down);
  held.visible = down.visible = false;
  return { of: f, held, down, swing: new THREE.Vector3(0, -1, 0), was: new THREE.Vector3(NaN, 0, 0), falls: -1, from: new THREE.Vector3(), ground: 0 };
}
export const ragAway = (): void => {
  if (!rag) return;
  rag.held.removeFromParent();
  rag.down.removeFromParent();
  rag = null;
};

/** Once his pose is made: he looks down, and up; with the rag, at that. */
export function wakeBody(f: Figure): void {
  if (!waking) return;
  const { t, still } = waking;
  const boots = (1 - smooth((t - 1.5) / 1.5)) * still;
  const shoulders = (1 - smooth((t - 1.9) / 1.7)) * still;
  lean(f, 'torso', [0.13, 0, 0], shoulders);
  lean(f, 'head', [0.62, 0, 0.04], boots);
  if (waking.lamp) { // as one carries a lamp that one has forgotten: the arm hangs, and has not quite let it down
    bring(f, 'armL', [-0.16, 0, 0.16], still);
    bring(f, 'elbowL', [-0.42, 0, 0], still);
    open(f, 'L', 0.2);
  }
  if (!waking.rag) return;
  const up = between(t, 1.5, 2.7, 6.4, 8) * still;
  const fore = between(t, 1.6, 2.95, 6.2, 7.8) * still;
  const over = between(t, 4, 4.9, 6.1, 7.4);
  bring(f, 'armL', [-0.4, -0.14, 0.08], up);
  bring(f, 'elbowL', [-1.5, 0, 0], fore);
  bring(f, 'handL', [0.1, -0.9 + 1.1 * over, -0.05], fore);
  const looks = between(t, 1.9, 2.8, 6.0, 7.1) * still;
  lean(f, 'head', [0.5, 0.22, 0.05], looks);
  lean(f, 'torso', [0.06, 0.04, 0], looks);
  open(f, 'L', 0.15);
}

/** His lantern hangs from that hand, and goes back to its hook as he goes. Before it swings (lanternSwing.ts). */
export function wakeLamp(f: Figure): void {
  const { lantern } = f;
  if (!waking?.lamp || !lantern || lantern.userData.stands) return;
  const belt = (lantern.userData.belt ??= lantern.position.clone()) as THREE.Vector3; // (as mountSeats.ts keeps it)
  f.root.updateMatrixWorld(true);
  f.handL.getWorldPosition(hand);
  hand.add(away.set(0, -0.09, 0.01).applyQuaternion(f.handL.getWorldQuaternion(turn)));
  lantern.position.copy(belt).lerp(f.torso.worldToLocal(hand), smooth(waking.still));
  lantern.updateWorldMatrix(false, true);
}

/** And once he is posed for good: the mud is on his boots, and the rag is in his fist, or falls, or lies. `ground`: how high it is under a point. */
export function wakeThings(f: Figure, dt: number, ground: (x: number, z: number) => number): void {
  if (waking?.rag && rag?.of !== f) {
    ragAway();
    rag = makeRag(f);
  }
  if (waking && waking.t <= 0) muddy(f, 1);
  if (!rag || rag.of !== f) return;
  f.root.updateMatrixWorld(true);
  const r = rag;
  f.handL.getWorldPosition(hand);
  hand.add(away.set(0, -0.085, 0.01).applyQuaternion(f.handL.getWorldQuaternion(turn)));
  if (r.falls < 0) {
    if (waking && waking.still > 0.02) { // it hangs from his fist, and swings after it, heavy with water
      if (Number.isNaN(r.was.x)) r.was.copy(hand);
      want.subVectors(r.was, hand).multiplyScalar(dt > 0 ? 0.05 / dt : 0).clampLength(0, 0.6).add(DOWN).normalize();
      r.swing.lerp(want, 1 - Math.exp(-dt * 9)).normalize();
      r.was.copy(hand);
      r.held.position.copy(hand);
      r.held.quaternion.setFromUnitVectors(DOWN, r.swing);
      r.held.visible = true;
      return;
    }
    r.falls = 0;
    r.from.copy(r.held.position);
    r.ground = ground(r.from.x, r.from.z);
  }
  r.falls += dt;
  const y = r.from.y - 0.12 - 4.4 * r.falls * r.falls;
  const lies = y <= r.ground + 0.03;
  r.held.visible = !lies;
  r.down.visible = lies;
  r.held.position.set(r.from.x, y + 0.12, r.from.z);
  r.down.position.set(r.from.x, r.ground, r.from.z);
  if (Math.hypot(hand.x - r.from.x, hand.z - r.from.z) > 45) ragAway();
}
